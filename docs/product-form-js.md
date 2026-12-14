# product-form.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-form.js`
Liên quan: [product-form-liquid.md](product-form-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [quick-view-js.md](quick-view-js.md) · [product-card-js.md](product-card-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [impact-map.md](impact-map.md)

Module ES (không phải custom element, không có biến toàn cục) gắn hành vi cho vùng mua hàng: đổi biến thể bằng Section Rendering API, nút −/+ số lượng, gửi giỏ. Nơi sở hữu markup gọi (từ PRD-17b, 2026-12-14: `assets/quick-view.js` và `assets/main-product.js`; xem mục 5b) `bindProductForm(scope, options)` một lần mỗi phiên mở. Viết tay, nạp lười (nằm ngoài ngân sách 16 KB JS lúc tải).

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
| `error` | request biến thể lỗi, giữ nội dung cũ | — |

## 2. Hook DOM nó đọc
| Hook | Dùng để |
|---|---|
| `input[data-option-input]` | radio option (change, `:checked`, `defaultChecked`) |
| `[data-quantity-field]`, `[data-quantity-input]`, `[data-quantity-action]` (`increase`/`decrease`) | ô số và nút −/+ (từ [quantity-input](quantity-input-liquid.md)) |
| `form[data-product-form]` | form mua; `[name=id]` để đọc `variantId` |
| nút `name="return_to"` | Buy it now: submit bình thường, không qua JS |
| `[type="submit"]:not([name="return_to"])` | nút Add nhận `data-loading` + `aria-disabled` |

Trạng thái JS đặt: `aria-busy="true"` trên `scope` khi chờ biến thể; `data-loading` + `aria-disabled="true"` trên Add khi đang thêm (CSS ở [product-form-liquid.md](product-form-liquid.md)). Dùng `aria-disabled` thay vì `disabled` để giữ focus trên nút.

## 3. Sự kiện
| Sự kiện | Hướng | Chi tiết |
|---|---|---|
| `product-form:variant-change` | phát | `CustomEvent` trên `scope`, `bubbles: true`, `detail: { variantId }`, sau khi swap thành công (17b sẽ nghe). `variantId` rỗng/undefined nếu markup mới hết hàng (không có `[name=id]`). |
| `change` / `click` / `submit` / `formdata` | nhận | trên `scope`, gắn bằng `{ signal }` |
| Thêm giỏ | gọi | `window.productCardQuickAdd.add(form.action + '.js', new FormData(form), opener, onAdded)`; **không** phát `cart:refresh` (cart-drawer sẽ refresh hai lần) |

Nếu không có `productCardQuickAdd` hoặc `drawer()` trả `null`, hoặc bấm Buy it now: submit bình thường.

## 4. Vòng đời và dọn dẹp
Không có `connectedCallback`. Tuổi thọ = `signal` của host:
- Mọi listener thêm với `{ signal }`; khi `abort` event, request biến thể đang chờ bị hủy và `aria-busy` bị gỡ.
- Đổi biến thể liên tiếp: request cũ bị `abort()`, chỉ phản hồi cuối được áp dụng.
- Theo task T03-R1: mở x5 + `shopify:section:load` x3, listener không tăng (đã ĐẠT, báo cáo `product-form-core.md`).
- Trong theme editor: host (quick-view) không nằm trong template, nên chưa xác minh hành vi editor với PDP (17b).

Hành vi chi tiết: chặn submit khi đang chờ hoặc đang thêm và `say` lý do; giữ số lượng qua lần swap (đọc muộn, vì stepper có thể đã đổi); trả focus radio theo `id`; loại trường radio khỏi `formdata`; **lỗi mạng trả radio về `defaultChecked`** (markup server mang `checked`, nên đó là lựa chọn tốt cuối cùng).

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

Cả hai URL đều là `{{ 'product-form.js' | asset_url }}` (`sections/main-product.liquid`, `snippets/quick-view-dialog.liquid`) nên trình duyệt chạy MỘT bản module mỗi trang. Đo T03b-P1: trang có cả hai, `product-form.js` request đúng 1 lần, 1 URL (`docs/reports/product-info.md` AC-6).
- Nhược (1) và (2) ở mục 5 (import tĩnh +1 RTT, không `?v=`) **đã được xử lý bằng thay import tĩnh bằng `import(src)`**; phần +1 RTT còn lại là fetch tuần tự sau import ([quick-view-js.md](quick-view-js.md) mục 2.9).
- PDP truyền `bindProductForm` chỉ `signal`, `sectionUrl`, `render`, `say`; **không** truyền `opener`, `onAdded` (17c thêm vùng `buy`). `product-form:variant-change` được `main-product.js` nghe: cập nhật `?variant=` và chuyển carousel (`go()`).
- **P2 dời 17c** (`docs/reports/product-info.md`): (a) khi request lỗi, `bindProductForm` trả radio về `defaultChecked` nhưng focus có thể ở radio chưa checked; (b) `sayInto` lặp ở `quick-view.js` và `main-product.js`; (c) vẫn đọc `window.productCardQuickAdd` (do `product-card.js` đặt): Grep 2026-12-14: PDP chưa render `snippets/product-form.liquid` và `main-product.liquid` không nạp `product-card.js`, nên PDP chưa có đường thêm giỏ ở 17b; cách 17c cấp `productCardQuickAdd` cho PDP chưa quyết, hỏi lead.
- Theme editor với PDP: `main-product.js` bind lại ở `shopify:section:load` (đọc code); chưa xác minh bằng kiểm thử.

## 6. Byte và kiểm
| Đối tượng | Đo | Nguồn |
|---|---|---|
| `product-form.js` | 1.050 B (minified + gzip) | báo cáo `product-form-core.md` (B5) |
| `quick-view.js` | 1.150 B (minified + gzip) | như trên |
| Tổng lười | 2.200 B = trần kế hoạch (AC-T03-P1) | như trên |
| JS lúc tải collection | 7.496 B gzip = baseline | như trên |

Kiểm lại (từ `tools/`): `node qa/js-size.cjs ../assets/quick-view.js ../assets/product-form.js`.

## Câu hỏi mở
- +1 RTT do nạp tuần tự: có gộp/nạp song song ở 17b? Cần chủ dự án quyết (đã nêu ở lượt giao).
- Hành vi trong theme editor khi PDP dùng module: chưa xác minh (17b).
- Tách `bindProductForm` khi có dư byte (backlog).

## Tự kiểm tra / Checklist khi sửa
1. Đổi biến thể 3 lần liên tiếp nhanh: chỉ 1 phản hồi áp dụng; `aria-busy` gỡ; radio vừa chọn giữ focus.
2. Bấm + để số lượng = 2, rồi đổi biến thể: số lượng vẫn là 2.
3. Add qty 2: đúng 1 POST `/cart/add.js`, drawer mở, focus trả về `opener` khi đóng.
4. Buy it now: điều hướng `/checkouts/...`, không qua JS.
5. Chặn mạng khi đổi biến thể: radio trả về giá trị ban đầu, `say('error')`.
6. Đóng quick view: 0 request treo, listener không tăng sau mở x5.
7. Byte lười <= 2.200 B gzip tổng; `product-form.js` ~1.050 B; mọi tương tác của form <= 200 ms ở CPU x4.
8. `product-form.js` 0 chuỗi `quick-view`/`QuickView`; 0 chuỗi hiển thị cứng.

Cập nhật tài liệu này khi: đổi chữ ký `bindProductForm`, thêm khóa `say`, đổi hook `data-*`, đổi sự kiện, đổi cách nạp (17b đã đổi 2026-12-14) hoặc 17c nối thêm giỏ cho PDP.
