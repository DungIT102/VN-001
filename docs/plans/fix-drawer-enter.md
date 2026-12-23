# FIX-43: Enter ở ô số lượng trong ngăn giỏ sang thanh toán khi JS giỏ chưa sẵn

## Biên bản chốt
- 2026-12-23, người dùng: "Làm theo đề xuất" → **cách A**: chặn Enter, chờ module nạp xong rồi tự cập nhật số lượng. Làm sau khi commit T03 của PRD-21a.
- Loại: B, chỉ chặn Enter (khách nhấn mà không thấy gì xảy ra); C, để tới đợt refactor (khách mạng chậm vẫn gặp).
- Cái mất đã nhận: thêm ít byte vào file nạp mọi trang; module hỏng hẳn thì Enter không làm gì, khách vẫn dùng được nút Checkout và số vừa gõ vẫn gửi theo form.

## Lỗi và nguyên nhân
ĐÚNG LỖI, có trước PRD-21a (functional-qa, Chromium và WebKit): `cart-drawer-update.js` đang tải hoặc bị chặn, gõ số rồi Enter → `POST /cart` có `checkout`.
Enter trong ô là gửi ngầm: trình duyệt dùng nút submit mặc định của form, ở đây là Checkout, nên `event.submitter.name === 'checkout'` và điều kiện ở handler `submit` của `assets/cart-drawer.js` cho qua. Khi module đã nạp thì `cart-drawer-update.js:509` chặn Enter trước đó.

## Cách làm
- Chỉ sửa `assets/cart-drawer.js`. Loader nghe `keydown` Enter ở `[data-quantity-field]` khi module chưa gắn: `preventDefault()`, giữ thao tác CUỐI, gọi `load()`, module gắn xong thì phát lại trên ô đó nếu ô còn trong trang. Cùng cách với `onIntent` và `hold` của `assets/cart-page.js`.
- Module đã gắn thì loader đứng ngoài, không xử lý hai lần. Module hỏng: Enter vẫn bị chặn, không phát lại.
- Không nhận ô nằm trong `[data-cart-apps]`: đó là ô của ứng dụng.
- Không tách module chung với `cart-page.js`: thêm request trên mọi trang (§0.5 luật 6); ghi vào `docs/refactor-backlog.md`.
- Sửa câu chú thích của handler `submit` cho đúng.

## AC
| Mã | Tiêu chuẩn | Người kiểm |
|-|-|-|
| FIX43-N1 | Ngăn giỏ 2 dòng, 1440. Module bị giữ 3 s: gõ 2 rồi Enter → 0 request tài liệu, ngăn còn mở; module nạp xong thì số lượng = 2 trên máy chủ, đúng 1 `cart/change`. Module bị chặn: 0 request tài liệu, ngăn còn mở, nút Checkout vẫn gửi đúng 1 `POST /cart` có số vừa gõ. Chromium và WebKit. Code cũ phải FAIL cả hai ca | functional-qa |
| FIX43-N2 | Module đã nạp: Enter cập nhật đúng 1 lần (1 `cart/change`), không lặp | functional-qa |
| FIX43-P1 | 0 request thêm, 0 import mới lúc tải; ghi số byte tăng | code-reviewer |
| FIX43-A1 | Sau khi phát lại, focus ở ô số lượng hoặc nơi module vẫn đặt khi Enter bình thường; thông báo live giống khi module đã nạp | functional-qa |
| FIX43-R1 | Chỉ `assets/cart-drawer.js` đổi; `cart-apps.cjs form` và `enter`, `cart-line-key.cjs`, `cart-after-add.cjs n3` vẫn PASS; theme check 0 error, validate_theme sạch; 0 P0/P1 | functional-qa, code-reviewer |

Test: ca `qty-no-module` của `tools/qa/cart-apps.cjs enter` đổi từ ghi nhận sang chấm, thêm ca `qty-slow-module`, đếm số lần chặn module (0 lần thì thoát 2).
Bài học (loại máy bắt được): thêm một dòng vào `lessons.md` khi đóng FIX, dấu hiệu `submitter` trong `assets/*.js`.
