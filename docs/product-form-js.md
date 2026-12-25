# product-form.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-form.js`
Liên quan: [product-form-liquid.md](product-form-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [quick-view-js.md](quick-view-js.md) · [product-card-js.md](product-card-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [impact-map.md](impact-map.md)

Module ES (không phải custom element, không có biến toàn cục) gắn hành vi cho vùng mua hàng: đổi biến thể bằng Section Rendering API, nút −/+ số lượng, gửi giỏ. Nơi sở hữu markup gọi (từ PRD-17b, 2026-12-14: `assets/quick-view.js` và `assets/main-product.js`; từ PRD-20d thêm `assets/cart-line-edit.js`; xem mục 5b) `bindProductForm(scope, options)` một lần mỗi phiên mở. Viết tay, nạp lười (nằm ngoài ngân sách 16 KB JS lúc tải).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật (không minify trong repo).
- Chữ trạng thái KHÔNG nằm trong JS: host phải đặt `data-<key>` lên vùng status (`snippets/quick-view-dialog.liquid`, xem [quick-view-liquid.md](quick-view-liquid.md), đặt `data-loading`, `data-error`, `data-adding`, `data-failed`).
- Thêm khóa `say` mới thì thêm `data-<khóa>` tương ứng, nếu không vùng status rỗng (không báo lỗi).
- Hợp đồng đã đối chiếu với `quick-view.js` @d06b200.

## 1. Giao diện công khai
```js
import { bindProductForm, fetchHtml } from './product-form.js';
```
| Export | Chữ ký | Việc |
|---|---|---|
| `bindProductForm` | `(scope, { signal, sectionUrl, render, say, opener, onAdded })` | gắn mọi listener vào `scope`; mọi thứ chết theo `signal` |
| `fetchHtml` | `(url, signal)` | `fetch` rồi `res.text()`; không ok thì reject bằng mã trạng thái |
| `productSectionUrl` (PRD-20d) | `(href, sectionId, optionValues)` | URL lấy một section của sản phẩm. Có `optionValues` thì bỏ `variant` và đặt `option_values` |
| `installStyle` (PRD-20d, dời từ `quick-view.js`) | `(root, doc)` | chép CSS gửi kèm section vào `root`, một thẻ duy nhất. Trang không có sẵn CSS của section nó không in |

| Tùy chọn | Bắt buộc | Ý nghĩa |
|---|---|---|
| `signal` | có | `AbortSignal` của phiên; abort thì gỡ listener và hủy request đang chờ |
| `sectionUrl(optionValues)` | có | trả URL section; `optionValues` là chuỗi id giá trị đã chọn, nối bằng `,` |
| `render(html)` | có | host thay markup bằng HTML mới |
| `say(key, text)` | có | báo trạng thái; không có `key` = xóa |
| `opener` | có | phần tử mở cart drawer (trả focus khi đóng) |
| `onAdded()` | có | chạy sau khi thêm giỏ, trước khi mở drawer (quick view đóng dialog, xóa cache). FIX-18: sau `onAdded`, `add` nhường 1 frame + 1 task rồi mới `drawer.open`; lỗi `onAdded` bị nuốt. Xem [product-card-js.md](product-card-js.md) mục 2.5 |

| Khóa `say` | Khi nào | `text` |
|---|---|---|
| `loading` | đang chờ biến thể, hoặc submit bị chặn vì đang chờ | — |
| `adding` | POST Add đang chạy, hoặc submit bị chặn vì đang thêm | — |
| `failed` | Add bị từ chối | `error.description` của server (có thể rỗng) |
| `added` (PRD-20b) | đã thêm và trang ở lại (`outcome` = `stay`); đồng thời bỏ `hidden` của `[data-product-form-added]` nếu có | — |
| `error` | request biến thể lỗi, giữ nội dung cũ | — |

## 2. Hook DOM nó đọc
| Hook | Dùng để |
|---|---|
| `input[data-option-input]` | radio option (change, `:checked`, `defaultChecked`) |
| `[data-quantity-field]`, `[data-quantity-input]`, `[data-quantity-action]` (`increase`/`decrease`) | ô số và nút −/+ (từ [quantity-input](quantity-input-liquid.md)); `syncMinState` đọc `[data-quantity-action=decrease]` và thuộc tính `aria-disabled` (mục 5c) |
| `form[data-product-form]` | form mua; `[name=id]` để đọc `variantId` |
| nút `name="return_to"` | Buy it now: submit bình thường, không qua JS |
| `[type="submit"]:not([name="return_to"])` | nút Add nhận `data-loading` + `aria-disabled` |
| `[data-product-form-added]` (PRD-20b) | dòng "Added to cart" nhìn thấy, `aria-hidden`; chỉ PDP in |

Trạng thái JS đặt: `aria-busy="true"` trên `scope` khi chờ biến thể; `data-loading` + `aria-disabled="true"` trên Add khi đang thêm (CSS ở [product-form-liquid.md](product-form-liquid.md)). Dùng `aria-disabled` thay vì `disabled` để giữ focus trên nút.

## 3. Sự kiện
| Sự kiện | Hướng | Chi tiết |
|---|---|---|
| `product-form:variant-change` | phát | `CustomEvent` trên `scope`, `bubbles: true`, `detail: { variantId }`, sau khi swap thành công. Người nghe: `main-product.js`, `sticky-buy.js`. Từ FIX-51 `variantId` có cả khi biến thể hết hàng (ô `[name=id]` vẫn in, `disabled`); chỉ `undefined` khi tổ hợp không tồn tại. **Bẫy:** có `variantId` không có nghĩa là mua được. |
| `change` / `input` / `click` / `submit` / `formdata` | nhận | trên `scope`, gắn bằng `{ signal }`; `input` (17c) chỉ lọc `QUANTITY_FIELD` và gọi `syncMinState` |
| Thêm giỏ | gọi | `window.productCardQuickAdd.add(form.action + '.js', new FormData(form), opener, onAdded)`; **không** phát `cart:refresh` (cart-drawer sẽ refresh hai lần) |

Nếu không có `productCardQuickAdd` hoặc `drawer()` trả `null`, hoặc bấm Buy it now: submit bình thường.

**PRD-20b: kết quả của `add()`** ([product-card-js.md](product-card-js.md) mục 2.9). `reportAdded`: `drawer` không làm gì (ngăn giỏ tự báo); `leave` gọi `say()` rỗng; `stay` gọi `say('added')` và hiện dòng chữ. Đầu mỗi lần thêm và khi đổi biến thể thì ẩn dòng đó. `onAdded` chính là `beforeOpen`, nên với `stay` nó KHÔNG chạy: quick view giữ hộp thoại mở. Host cần `data-added` trên vùng status.

## 4. Vòng đời và dọn dẹp
Không có `connectedCallback`. Tuổi thọ = `signal` của host:
- Mọi listener thêm với `{ signal }`; khi `abort` event, request biến thể đang chờ bị hủy và `aria-busy` bị gỡ.
- Đổi biến thể liên tiếp: request cũ bị `abort()`, chỉ phản hồi cuối được áp dụng.
- Theo task T03-R1: mở x5 + `shopify:section:load` x3, listener không tăng (đã ĐẠT, báo cáo `product-form-core.md`).
- Trong theme editor: host (quick-view) không nằm trong template, nên chưa xác minh hành vi editor với PDP (17b).

Hành vi chi tiết: chặn submit khi đang chờ hoặc đang thêm và `say` lý do; giữ số lượng qua lần swap (đọc muộn, vì stepper có thể đã đổi); giữ focus ở control khách đang đứng (mục 5d); loại trường radio khỏi `formdata`; **lỗi mạng trả radio về `defaultChecked`** (markup server mang `checked`, nên đó là lựa chọn tốt cuối cùng).

## 5. Quyết định chính: một module dùng chung, nạp lười
**Vấn đề.** Logic đổi biến thể/số lượng/giỏ nằm trong `quick-view.js`; PDP cần cùng logic. Nhân đôi vi phạm §0.5 luật 4.
**Giải pháp.** Tách thành module hàm (`bindProductForm`) nhận host, URL, `render` và `say` qua tham số; host giữ phần riêng (prefetch, mở/đóng, cache, carousel). Thêm giỏ dùng lại `productCardQuickAdd` (Biên bản chốt 12-12: không chuyển vào product-form.js).
**Ưu.** Một nguồn logic; JS lúc tải collection 7.496 B gzip = baseline; CLS 0 mọi pha (T03-P2); long task A/B không hồi quy.
**Nhược.** (1) `quick-view.js` `import './product-form.js'` tĩnh nên là hai request tuần tự: **+1 RTT** sau quick-view.js; cân nhắc ở 17b. (2) URL import không `?v=`: cache cũ sau deploy (`docs/refactor-backlog.md`; đề xuất 17b `import(src)` với `data-product-form-src`). (3) `bindProductForm` dài 83 dòng, vượt ~40 dòng §0.5 luật 5 (ghi backlog, giữ vì trần byte). (4) Phụ thuộc `window.productCardQuickAdd` do `product-card.js` đặt: không có thì quay về submit thường.
**Cách khác đã cân nhắc.** PDP viết riêng: loại (nhân đôi logic, ~+4 KB JS). Đưa luồng thêm giỏ vào `cart-drawer.js` hoặc product-form.js: kế hoạch ghi "chưa đổi ở 17r", sau đó người dùng chốt dùng lại `product-card.js` (12-12). Phương án C không JS: loại như ở [product-form-liquid.md](product-form-liquid.md) mục 4.

## 5b. Người nạp và bản module duy nhất (PRD-17b, 2026-12-14)
| Người nạp | Cách nạp | Khi nào |
|---|---|---|
| `assets/main-product.js` (PDP) | `await import(document.querySelector('[data-main-product]').dataset.productFormSrc)`; host này chính nó được `main-product-loader.js` nạp lười ở ý định đầu tiên trong vùng chọn biến thể (`pointerdown`, `focusin`, `change`) | trang sản phẩm có ≥ 2 biến thể |
| `assets/quick-view.js` | `import(dataset.productFormSrc)` của `[data-quick-view-root]`, bắt đầu ở prefetch đầu tiên | collection có quick view |
| `assets/cart-line-edit.js` (PRD-20d) | `import(new URL(root.dataset.productFormSrc, location.href))`, URL in ở `snippets/cart-line-edit-dialog.liquid` | mở bút chì của một dòng giỏ |

Hai URL đầu đều là `{{ 'product-form.js' | asset_url }}` (`sections/main-product.liquid`, `snippets/quick-view-dialog.liquid`) nên trình duyệt chạy MỘT bản module mỗi trang. Đo T03b-P1: trang có cả hai, `product-form.js` request đúng 1 lần, 1 URL (`docs/reports/product-info.md` AC-6).
- Nhược (1) và (2) ở mục 5 (import tĩnh +1 RTT, không `?v=`) **đã được xử lý bằng thay import tĩnh bằng `import(src)`**; phần +1 RTT còn lại là fetch tuần tự sau import ([quick-view-js.md](quick-view-js.md) mục 2.9).
- PDP truyền `bindProductForm` chỉ `signal`, `sectionUrl`, `render`, `say`; **không** truyền `opener`, `onAdded` (17c thêm vùng `buy`). `product-form:variant-change` được `main-product.js` nghe: cập nhật `?variant=` rồi bắn `change` trên ô `id` cho app ([main-product-js.md](main-product-js.md) mục 1.6).
- **P2 dời 17c** (`docs/reports/product-info.md`): (a) khi request lỗi, `bindProductForm` trả radio về `defaultChecked` nhưng focus có thể ở radio chưa checked; (b) `sayInto` lặp ở `quick-view.js` và `main-product.js`; (c) ~~PDP chưa có đường thêm giỏ~~ **đã xử lý ở 17c**: `main-product.js` nạp `product-card.js` (URL `data-product-card-src`) trước khi bind, nên `window.productCardQuickAdd` có khi PDP gọi `bindProductForm` ([main-product-js.md](main-product-js.md) mục 1.1b). PDP vẫn không truyền `opener`/`onAdded` (đọc code `main-product.js`); cách `add` xử lý thiếu hai tham số này chưa kiểm ở tài liệu này, hỏi lead nếu cần.
- Theme editor với PDP: `main-product.js` bind lại ở `shopify:section:load` (đọc code); chưa xác minh bằng kiểm thử.

## 5c. `syncMinState`: nút "−" ở mức tối thiểu (PRD-17c T04)
- **Vấn đề.** Thiết kế đòi nút "−" mờ khi số lượng đã bằng mức tối thiểu, nhưng nút `disabled` thật mất focus (WCAG 2.4.3). Quick view và giỏ dùng cùng `quantity-input` không được đổi hành vi.
- **Giải pháp** (Biên bản 12-14, phương án A, người dùng "ok"): `quantity-input` in `aria-disabled` ở trạng thái đầu khi được truyền tham số mới (giỏ không truyền); `product-form.js` giữ trạng thái đồng bộ:
```js
const syncMinState = (field) => {
  const decrease = field.closest('[data-quantity-input]')?.querySelector('[data-quantity-action=decrease]');
  if (decrease?.hasAttribute('aria-disabled')) decrease.setAttribute('aria-disabled', +field.value <= (+field.min || 1));
};
```
  Gọi từ `setQuantity` (sau khi gán `value`) và từ listener `input` trên `QUANTITY_FIELD`.
- **Ưu.** Nút giữ focus; **chỉ chạm nút đã mang sẵn `aria-disabled`**: markup giỏ và quick view không có thuộc tính này nên không đổi (kiểm hồi quy giỏ + quick view là AC của T04). Tăng 56 B gzip lười (1.050 → 1.106; cả thay đổi 17c ở file này).
- **Nhược.** Hợp đồng ngầm với markup: ai bỏ `aria-disabled` khỏi `quantity-input` thì mờ không bao giờ cập nhật, không báo lỗi. `|| 1` là mức tối thiểu mặc định khi `field.min` rỗng/0.
- **Cách khác.** `disabled` thật: loại vì mất focus (2.4.3), theo Biên bản. Phương án thứ hai (gắn `aria-disabled` cho mọi nút "−" kể cả giỏ) không được ghi trong Biên bản; tôi không suy diễn.

## 5d. `keepFocus`: focus sau khi đổi tùy chọn (PRD-20d, 2026-12-25)
- **Vấn đề.** Bản cũ luôn đưa focus về radio vừa đổi. Mạng chậm, khách đã Tab sang nút khác thì bị kéo ngược lại.
- **Giải pháp.** Gọi `keepFocus(scope, radio)` ngay TRƯỚC khi thay markup, chạy hàm nó trả về SAU khi thay:

| Focus lúc phản hồi về | Sau khi thay markup |
|---|---|
| Control ngoài `scope`, còn trong trang (nút X, header) | để yên |
| Control ngoài `scope` nhưng `render()` cũng thay mất (thư viện ảnh) | radio vừa đổi |
| Control trong `scope` có `id` | control cùng `id` |
| Control trong `scope` không `id` | control cùng thẻ, cùng class đầu, cùng vị trí, chỉ khi số lượng trước và sau bằng nhau |
| Không ở đâu (`body`, dialog), hoặc control mới bị khóa | radio vừa đổi |

- **Ưu.** Áp cho cả ba nơi dùng: trang sản phẩm, quick view, hộp thoại sửa dòng giỏ. **Nhược.** Thêm logic; control không `id` dựa vào vị trí nên đổi thứ tự markup thì focus về radio.

## 6. Byte và kiểm
Sau PRD-20d (`js-size.cjs`, 2026-12-25): `product-form.js` raw 10.019 B, minified 3.458 B, gzip 1.567 B; `quick-view.js` gzip 1.098 B. Bảng dưới là số cũ.

| Đối tượng | Đo | Nguồn |
|---|---|---|
| `product-form.js` | **2.302 B minified / 1.106 B gzip** (đo 2026-12-14, báo cáo `product-buy-buttons.md` T06; trước 17c: 1.050 B gzip). Nguồn có chú thích: 6.427 B raw, 2.432 B gzip (tôi đo) | báo cáo T06 |
| `quick-view.js` | 1.150 B (minified + gzip) | như trên |
| Tổng lười | 2.200 B = trần kế hoạch (AC-T03-P1) | như trên |
| JS lúc tải collection | 7.496 B gzip = baseline | như trên |

Kiểm lại (từ `tools/`): `node qa/js-size.cjs ../assets/quick-view.js ../assets/product-form.js`.

## Câu hỏi mở
- +1 RTT do nạp tuần tự: có gộp/nạp song song ở 17b? Cần chủ dự án quyết (đã nêu ở lượt giao).
- Hành vi trong theme editor khi PDP dùng module: chưa xác minh (17b).
- Tách `bindProductForm` khi có dư byte (backlog).

## Tự kiểm tra / Checklist khi sửa
1. Đổi biến thể 3 lần liên tiếp nhanh: chỉ 1 phản hồi áp dụng; `aria-busy` gỡ; không rời đi thì radio vừa chọn giữ focus, đã Tab sang control khác thì focus ở nguyên đó (`node qa/cart-line-edit.cjs pick`, các ca `focus-*`).
2. Bấm + để số lượng = 2, rồi đổi biến thể: số lượng vẫn là 2.
3. Add qty 2: đúng 1 POST `/cart/add.js`, drawer mở, focus trả về `opener` khi đóng.
4. Buy it now: điều hướng `/checkouts/...`, không qua JS.
5. Chặn mạng khi đổi biến thể: radio trả về giá trị ban đầu, `say('error')`.
6. Đóng quick view: 0 request treo, listener không tăng sau mở x5.
7. Số hiện hành ở đầu mục 6; không còn trần byte JS. Lịch sử sau 17c: `product-form.js` ≈ 1.106 B gzip (trần 2.200 B tổng lười của `quick-view.js` + file này cần đo lại: 1.150 + 1.106 = 2.256 B nếu `quick-view.js` không đổi, **vượt 2.200 của kế hoạch cũ; chưa có xác nhận trần mới**); mọi tương tác của form <= 200 ms ở CPU x4.
8. `product-form.js` 0 chuỗi `quick-view`/`QuickView`; 0 chuỗi hiển thị cứng.

Cập nhật tài liệu này khi: đổi chữ ký `bindProductForm`, thêm khóa `say`, đổi hook `data-*`, đổi sự kiện, đổi cách nạp (17b đã đổi 2026-12-14) hoặc 17c nối thêm giỏ cho PDP.
