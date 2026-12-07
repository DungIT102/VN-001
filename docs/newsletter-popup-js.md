# newsletter-popup.js — lý do, giải pháp, ưu nhược điểm

File: `assets/newsletter-popup.js` (2.245 B raw, doc-writer đo 2026-12-07; 1.460 B (1460) minified; 735 B gzip, sau Task.03b @ae1a2c3. Trước 03b: 2.077 B raw, 1.382 B min, 693 B gzip)
Liên quan: [newsletter-popup-liquid.md](newsletter-popup-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/newsletter-popup.md` §7

Custom element `<newsletter-popup>` (viết tay, classic script). Section in thẻ `<script src defer>` ngay trong khối `if popup_visible`, nên chỉ trang có popup mới tải. Nó làm ba việc: mở popup sau `load` + delay, nhớ việc khách đã đóng/đăng ký (`localStorage`), và mở/đóng theo chọn section trong theme editor. Không `fetch`: form gửi thường.

## 0. Trước khi sửa tay
Nguồn sự thật: file này + thuộc tính `data-*` do section in. Không generator, không minify trong repo (số byte min đo bằng công cụ ngoài). Hợp đồng với section: đổi tên `data-*` hoặc id `NewsletterPopup-*` phải sửa cả hai file.
**Trần byte:** 1,5 KB min (trước 1,4 KB, người dùng "b. ok", Biên bản T04). Task.03b đưa file lên 1.460 B min (+78 B, đúng ước tính "+~80 B" của Biên bản 2026-12-06 "Chốt cách 1"), nên người dùng nâng trần lên 1,5 KB ("Đồng ý" 2026-12-07, Biên bản site-footer). Vượt thêm thì hỏi lại, không tự nới.

## 1. Hợp đồng
| Mục | Giá trị |
|---|---|
| Tên thẻ | `newsletter-popup` (`customElements.get(...) ||` bảo vệ nạp trùng) |
| Thuộc tính (đọc từ `dataset`) | `data-section-id`, `data-delay` (giây), `data-show-once` (`"true"`/`"false"`), `data-design-mode` (`"true"` trong editor), `data-posted` (`success`/`error`, chỉ có sau khi gửi form) |
| Phần tử bên trong | đúng 1 `<dialog>` (`querySelector('dialog')`) |
| Sự kiện nghe | `close` trên dialog; `load` (cửa sổ); `shopify:section:select`/`deselect` (document, chỉ design mode); một lần `close` (capture) hoặc `focusout` trên document khi hoãn mở |
| Sự kiện phát | Không |
| Khóa `localStorage` | `stf-newsletter-dismissed` = `Date.now() + 2592e6` (30 ngày = 2.592.000.000 ms); `stf-newsletter-subscribed` = `1` |

**Ràng buộc literal id (Task.03b):** JS so `location.hash` với chuỗi cứng `#NewsletterPopup-Form`. Chuỗi này phải khớp id form popup = `id_prefix: 'NewsletterPopup'` trong `sections/newsletter-popup.liquid` + `-Form` do snippet `newsletter-form` ghép. Đổi `id_prefix` mà quên sửa JS thì **không báo lỗi**: popup coi mọi lần gửi là "của form khác" và không mở. Hash của form footer là `#Footer-<section.id>-Form`.

Hàm `nlStore(k, v)`: có `v` thì `setItem`, không thì `getItem`; thêm tiền tố `stf-newsletter-`; bọc `try/catch` (chế độ riêng tư/bị chặn lưu trữ thì trả `undefined`, không throw). **Bẫy:** vì dùng `v ?` để chọn ghi/đọc, không thể ghi giá trị falsy (`0`, `''`); hiện chỉ ghi `1` và dấu thời gian nên không gặp.

## 2. Vòng đời
```
connectedCallback
 ├─ design mode?  → nghe select/deselect (signal) → return (KHÔNG hẹn giờ, KHÔNG ghi nhớ)
 ├─ posted?       → success: ghi subscribed; gỡ thuộc tính open
 │                  other = posted && location.hash && hash != '#NewsletterPopup-Form'
 │                  other → return (KHÔNG showModal, KHÔNG nghe close, KHÔNG hẹn giờ)
 │                  hash rỗng hoặc #NewsletterPopup-Form → showModal()
 ├─ nghe 'close'  → show_once: ghi dismissed = now + 30 ngày
 └─ posted? return : (đã load? hẹn giờ : đợi 'load' một lần) → hẹn giờ delay*1000 → tryOpen

tryOpen
 ├─ show_once và (subscribed hoặc dismissed > now) → thôi
 ├─ có 'dialog:modal' khác đang mở → đợi sự kiện 'close' (capture) rồi tryOpen lại
 ├─ phần tử đang focus là input/textarea/select → đợi 'focusout' rồi tryOpen lại
 └─ openNow

openNow: clearTimeout; nếu còn trong DOM và chưa mở thì showModal()
disconnectedCallback: clearTimeout + AbortController.abort()
```
- **Dọn dẹp:** mọi listener của phần tử dùng chung một `AbortController` (`this.ac`); `abort()` trong `disconnectedCallback`; `setTimeout` được `clearTimeout`. Editor nạp lại section → phần tử cũ dọn sạch, phần tử mới tự kết nối.
- **Hash (Task.03b, @ae1a2c3, `assets/newsletter-popup.js` khối `other`):** action form có `#<form id>` nên sau khi gửi URL mang hash của đúng form đã gửi.

| Điều kiện (`posted` có giá trị) | Hành vi |
|---|---|
| hash rỗng | như cũ: `showModal()` |
| `#NewsletterPopup-Form` | như cũ: `showModal()` |
| hash khác (ví dụ `#Footer-<id>-Form`) | gỡ `open`, không mở; `success` vẫn ghi `stf-newsletter-subscribed`=1; `return` sớm nên không nghe `close`, không hẹn giờ |

  Kiểm: functional-qa ĐẠT nhánh success và A1 (`docs/reports/site-footer-t03b/chromium.json`); nhánh lỗi (`error` với hash footer) còn nợ kiểm.
- **Sau khi gửi (`posted`):** không hẹn giờ (popup mở ngay). Sự kiện `close` vẫn được nghe, nên đóng popup thành công cũng ghi `dismissed` khi `show_once` bật.
- **`close` chung:** `close` không nổi bọt, nên bản "đợi modal khác đóng" nghe ở pha capture trên `document`. Sau đó `setTimeout(tryOpen)` (0 ms) để trình duyệt xử lý xong việc trả focus của modal đó.

## 3. Quyết định: hoãn mở khi modal khác mở hoặc đang gõ
- **Vấn đề.** Popup tự mở có thể cướp focus khi khách đang gõ (ô tìm kiếm) hoặc chồng lên drawer giỏ/tìm kiếm đang mở.
- **Giải pháp.** `tryOpen` kiểm `dialog:modal` và `document.activeElement.matches('input,textarea,select')`; nếu có thì chờ sự kiện một lần rồi kiểm lại. Đây là mặc định của lead (kế hoạch §12), người dùng "ok" giữ đủ hành vi này khi nới trần JS lên 1,3 KB (Biên bản T03).
- **Ưu.** Không ngắt thao tác đang làm. **Nhược.** Tốn ~vài chục byte (so với trần 1,4 KB); popup có thể hiện ngay khi khách rời ô nhập (`focusout`), kể cả khi họ chỉ nhấn Tab sang ô khác. Cái này là suy ra từ code, chưa có kịch bản kiểm riêng.
- **Cách khác.** Bỏ hoãn, luôn mở: loại vì chồng dialog/cướp focus; lý do chi tiết ngoài kế hoạch §12 chưa được ghi nhận.

## 4. Theme editor
- Có `data-design-mode="true"`: nghe `shopify:section:select` (mở ngay, bỏ delay/ghi nhớ) và `deselect` (đóng) với `e.detail.sectionId == data-section-id`. Không có hẹn giờ tự mở trong editor.
- **Chưa kiểm trong editor thật** (AC-T03-N4, CHỜ NGƯỜI). Hành vi sau khi editor nạp lại section (có tự chọn lại hay không) chưa xác minh.
- Trong editor `request.design_mode` bỏ qua điều kiện trang/khách (xem [newsletter-popup-liquid.md](newsletter-popup-liquid.md) mục 2).

## 5. Byte và cách đo
| Hạng mục | Giá trị | Nguồn |
|---|---|---|
| Raw | 2.245 B | `wc -c assets/newsletter-popup.js` (doc-writer, 2026-12-07; trước 03b: 2.077 B) |
| Gzip của raw | 935 B | `gzip -c` rồi đếm byte (doc-writer, 2026-12-07; trước 03b: 881 B) |
| Minified | 1.460 B | báo cáo Task.03b (trước: 1.382 B) |
| Minified + gzip | 735 B | báo cáo Task.03b (trước: 693 B) |
| Trần | 1,5 KB min | 1,4 KB (Biên bản T04) → 1,5 KB (người dùng 2026-12-07, Biên bản site-footer); đo 1.460 B |
Quy tắc kiểm: chạy `js-size.cjs` trong `tools/qa/` (xem `tools/qa/README.md`); chỉ tải ở `/` (0 request ở `/search`, `/cart`).

## 6. Đã kiểm
| Hạng mục | Kết quả |
|---|---|
| Mở sau delay, focus, Esc/X/nền, nhớ 30 ngày | ĐẠT Chromium + Firefox; WebKit CHƯA KIỂM (proxy mất phiên mật khẩu) |
| Esc trả focus về link trước đó | ĐẠT (T07-A1) |
| `?customer_posted=true` mở ≤ 1 s, ghi subscribed | ĐẠT (giả lập, 0 POST thật) |
| Editor select/deselect | CHỜ NGƯỜI |
| CLS | 0 (18/18 lượt) |

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Kho `localStorage` trống, mở `/`: sau 5 s `document.querySelector('#NewsletterPopup').matches(':modal')` = `true`.
2. Đặt `stf-newsletter-dismissed = Date.now() + 1e10` rồi tải lại: không mở sau 40 s.
3. Đóng popup (Esc): `stf-newsletter-dismissed` ≈ `Date.now() + 2.592.000.000` (30 ngày; sai lệch vài giây).
4. Mở drawer giỏ trước khi hết 5 s: popup chỉ mở sau khi drawer đóng.
5. Đang focus ô tìm kiếm khi hết 5 s: popup chờ `focusout`.
6. `/?customer_posted=true`: popup mở ≤ 1 s; `stf-newsletter-subscribed = '1'`.
7. Gỡ phần tử khỏi DOM: không còn timer/listener (không lỗi console). Min ≈ 1.460 B (mốc Task.03b).
8. `/search?q=a`: 0 request `newsletter-popup.js`.
9. `/?customer_posted=true#NewsletterPopup-Form`: popup mở ≤ 1 s (hành vi cũ giữ nguyên).
10. `/?customer_posted=true#Footer-<section.id>-Form`: popup KHÔNG mở (`:modal` = `false`, không có thuộc tính `open`); `stf-newsletter-subscribed = '1'` nếu là nhánh success.

Cập nhật tài liệu này khi: đổi tên khóa `localStorage` hoặc thời hạn 30 ngày (cập nhật cả script QA khác), đổi `data-*`, đổi trần byte, hoặc kiểm xong editor thật.
