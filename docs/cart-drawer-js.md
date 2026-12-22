# cart-drawer.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-drawer.js`
Liên quan: [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Custom element `<cart-drawer>` (PRD-07). Nó là phần JS NHỎ chạy ở mọi trang: mở drawer khi bấm icon giỏ, trả focus khi đóng, và nạp lười module cập nhật giỏ ([cart-drawer-update-js.md](cart-drawer-update-js.md)). Viết tay, không sinh bằng script. Người đọc nó: trình duyệt (thẻ `<script defer>` ở `layout/theme.liquid`) và `sections/cart-drawer.liquid` (markup của thẻ).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có generator, không có bản minified trong repo (Theme Store cấm file minified).
- Tên thuộc tính/sự kiện mà `sections/cart-drawer.liquid`, `sections/site-header.liquid` và `cart-drawer-update.js` phụ thuộc: xem mục 2. Đổi là gãy mà **Liquid/JS không báo lỗi**.
- **Cập nhật 2026-12-23:** listener `cart:refresh` (trong `connectedCallback`) có MỘT bên phát: `assets/cart-page.js`, ở trang `/cart`. Khi nghe `cart:updated` có `detail.source` bằng `id` của chính `<cart-page>` (trang vừa đổi số lượng hay xóa dòng thành công, qua `cart-drawer-update.js`), nó gọi `document.dispatchEvent(new Event('cart:refresh'))` để drawer và bong bóng số lượng ở header cập nhật theo. **Đừng bỏ listener:** không có nó thì sau khi sửa giỏ ở `/cart`, drawer và số ở header giữ dữ liệu cũ, và không có lỗi nào báo. Riêng `assets/product-card.js` KHÔNG phát sự kiện này mà gọi thẳng `drawer.load()`, `api.refresh()`, `open()` (Biên bản C1-FIX2, tránh tải đôi; [product-card-js.md](product-card-js.md)); đổi chữ ký `load()`/`open()` là gãy quick add.

## 1. Vì sao tách đôi: file nhỏ mọi trang + module nạp lười
- **Vấn đề.** Kế hoạch gốc cho một file JS ≤ 3,5 KB min. Sau T03b, logic cập nhật giỏ đo **6.427 B min** (Biên bản 2026-12-03, T03b) — vượt trần, và phần lớn trang không bao giờ mở giỏ.
- **Giải pháp** (người dùng "ok", Biên bản T03b): `assets/cart-drawer.js` (mọi trang, mở/đóng, ≤ 2 KB min) + `assets/cart-drawer-update.js` (ES module, tải bằng `import()` khi mở drawer lần đầu hoặc khi có `cart:refresh`, ≤ 5 KB min; sau đổi thành 5,5 KB ở T04). URL module lấy từ thuộc tính `data-update-src` trên `<cart-drawer>` vì `asset_url` chỉ dùng được trong Liquid.
- **Ưu:** 0 request module trước khi mở (đã đo T03b-P1); JS mọi trang giữ nhỏ; khớp quyết định lộ trình "JS cart nạp lười qua overlay:open".
- **Nhược:** hai file phải khớp hợp đồng `attach(el, signal)`; lần mở đầu có độ trễ tải module (drawer vẫn mở ngay, nút −/+ chưa chạy tới khi module về); tải hỏng thì **không thử lại** (xem mục 4).
- **Cách khác đã cân nhắc:** (1) một file duy nhất ~6,4 KB: vượt trần 3,5 KB. (2) Render client từ `/cart.js` (loại từ Biên bản §0: lặp markup, tiền sai market, JS nặng). (3) Không JS, mỗi +/− tải lại trang: loại từ Biên bản §0 (phương án B).

## 2. Hợp đồng
| Mục | Giá trị | Ai dùng | Ghi chú |
|---|---|---|---|
| Tên thẻ | `cart-drawer` | `sections/cart-drawer.liquid` | Bọc `<dialog>` của `overlay-dialog`; mỗi trang 1 instance (overlay-group) |
| `data-update-src` | URL `cart-drawer-update.js` | `load()` | Thiếu → `load()` trả `null`, drawer vẫn mở/đóng |
| `data-section-id` | `section.id` | `cart-drawer-update.js` | Không đọc ở file này |
| `data-cart-drawer-trigger` | trên link giỏ header | click/keydown ủy quyền trên `document` | Thêm ở `sections/site-header.liquid`; nhiều link cùng thuộc tính cũng chạy |
| Sự kiện nhận | `click`, `keydown` (Space), `shopify:section:load`, `cart:refresh`, `close` (trên dialog), `submit` | — | Mọi listener gắn với một `AbortController` |
| Sự kiện phát | không | — | Không phát sự kiện riêng; `overlay:open`/`overlay:close` do `overlay-dialog.js` phát |
| Phương thức | `open(trigger)`, `close()`, `load()`, `upgrade()` | — | `load()` trả Promise của `attach(...)` (`{ refresh }`) hoặc `null` |

## 3. Hành vi từng phần
| Phần | Làm gì | Vì sao (nguồn) |
|---|---|---|
| `upgrade()` | Đặt `role="button"` + `aria-haspopup="dialog"` cho mọi `[data-cart-drawer-trigger]` | Kế hoạch §5: link giỏ nâng cấp thành nút khi có JS; không JS thì vẫn là link tới `/cart` |
| Click | `closest(trigger)`; bỏ qua nếu đã `preventDefault`, chuột không phải trái, hoặc có Meta/Ctrl/Shift/Alt; ngược lại `preventDefault()` + `open()` | Chuột giữa/Ctrl+click vẫn mở `/cart` trong tab mới (comment trong code) |
| Keydown Space | `preventDefault()` + `open()` trên phần tử `[data-cart-drawer-trigger]` | `role="button"` kích hoạt bằng Space; Enter đã đi qua click của link |
| `shopify:section:load` | gọi lại `upgrade()` | Editor nạp lại header → link mới mất `role` (comment trong code) |
| `cart:refresh` | `load()` rồi `api.refresh()` | Bên phát: `assets/cart-page.js` sau khi `/cart` tự đổi giỏ (mục 0). Product-card không dùng, nó gọi `load()` + `refresh()` trực tiếp |
| `close` trên dialog | `setTimeout` một tác vụ rồi `trigger.focus()` nếu focus còn ở `body`/trong dialog | WebKit đặt focus SAU sự kiện `close`; handler khác đã chuyển focus thì không giành lại |
| `submit` | `preventDefault()` trừ khi `submitter.name === 'checkout'` | Enter trong ô số/ghi chú không được kích nút Checkout, kể cả khi module chưa tải (comment trong code) |

**Bẫy.** Trả focus ở đây là DỰ PHÒNG chồng lên cơ chế của `overlay-dialog.js` (FIX-02: trả focus về đúng nút đã mở, [overlay-dialog-js.md](overlay-dialog-js.md) mục 2b). Cả hai cùng chạy; `activeElement` đã ở chỗ hợp lệ thì file này không làm gì.

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: tạo `AbortController`, tìm `dialog`, gắn listener. Không có `<dialog>` thì thoát sớm.
- `disconnectedCallback`: `abort()` gỡ MỌI listener một lần; đặt `pending = null` để element mới (editor nạp lại section) `attach` lại — module được trình duyệt cache nên không tải lại.
- Chống định nghĩa hai lần: bọc bằng `if (!customElements.get('cart-drawer'))`.
- **`import()` hỏng bị nuốt** (`.catch(() => null)`) và `pending` giữ `null`: không retry. Hệ quả: nếu mạng lỗi đúng lúc mở lần đầu, −/+/xóa không chạy tới khi tải lại trang; drawer vẫn mở/đóng. Lý do chọn "không retry" chưa được ghi nhận, cần hỏi js-builder/lead.
- Trong editor: thử gỡ/gắn lại — 0 rồi 1 bộ listener, mở 1 lần (T03a-R1 ĐẠT). Kiểm trong theme editor thật: CHỜ NGƯỜI (T03a-N2, kịch bản `docs/reports/cart-drawer-t03a-n2.md`).

## 5. Byte
| Phiên bản | Số đo | Điều kiện |
|---|---|---|
| Raw | 4.056 B | `wc -c` 2026-12-03 |
| Minified (esbuild `--minify`) | 1.933 B | tự đo lại 2026-12-03, khớp báo cáo nghiệm thu |
| Minified + gzip -9 | 797 B | tự đo |
| Trần | ≤ 2 KB min | Biên bản T03b |

JS mọi trang toàn theme: 7,7 KB min (báo cáo T06; trần 16 KB). Khi trang có carousel và drawer đã mở: ≈ 17,6 KB, vượt best practice 16 KB cấp theme (P2 trong báo cáo, chưa quyết).

## 6. Kiểm thử đã chạy (báo cáo nghiệm thu `docs/reports/cart-drawer.md`)
| AC | Kết quả |
|---|---|
| T03a-N1 mở/đóng 9/9 chu kỳ | ĐẠT Chromium, Firefox; **WebKit nợ** |
| T03a-A1 focus vào nút Close, trả icon | ĐẠT |
| T07-A1 Esc trả focus 16/16 | ĐẠT Chromium + Firefox |
| T03a-R1 gỡ/gắn lại | ĐẠT |
| T03a-N2 theme editor | CHỜ NGƯỜI |

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `esbuild assets/cart-drawer.js --minify` → ≈ 1.933 B (trần 2.048 B).
2. Trang bất kỳ, chưa bấm gì: Network có `cart-drawer.js`, **không có** `cart-drawer-update.js`.
3. Bấm icon giỏ ở 1440 và 375: dialog mở (`:modal`), focus ở nút Close, tiêu đề "Cart (n)". Esc → focus về link giỏ.
4. Ctrl+click icon giỏ: mở `/cart` ở tab mới, drawer KHÔNG mở.
5. Tab tới icon giỏ, nhấn Space: drawer mở, trang không cuộn.
6. Gỡ `<cart-drawer>` khỏi DOM rồi gắn lại: bấm icon giỏ mở đúng một lần.
7. `dispatchEvent(new CustomEvent('cart:refresh'))` khi drawer đóng: có đúng 1 request `?sections=<id>`.
7b. Thêm giỏ từ thẻ sản phẩm (PRD-08): đúng 1 request `?sections=<id>` (không tải đôi), rồi drawer mở với giỏ khớp `/cart.js`.
8. Gõ Enter trong ô số lượng: không chuyển tới trang Checkout.

Cập nhật tài liệu này khi: đổi tên thẻ/thuộc tính ở mục 2, đổi hợp đồng `attach`, thêm sự kiện phát, hoặc byte vượt 2 KB min.

## Câu hỏi mở
- Vì sao `import()` hỏng không retry? Lý do chưa được ghi nhận (hỏi js-builder/lead).
- Ngân sách JS toàn theme khi trang có carousel + drawer đã mở ≈ 17,6 KB > 16 KB: chủ dự án quyết chấp nhận hay giảm.
