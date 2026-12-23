# FIX-44: bấm +/− trong ngăn giỏ khi JS giỏ đang tải; con trỏ bị kéo về ô số lượng

## Biên bản chốt
- 2026-12-23, người dùng: "có" → sửa ngay, trước PRD-22, gồm hai lỗi: (1) cú bấm +/− bị mất khi module chưa gắn; (2) focus bị kéo về dòng vừa sửa dù khách đã chuyển sang nút khác. Loại: để tới đợt refactor.
- Cái mất đã nhận: thêm một lượt sửa và kiểm, PRD-22 lùi lại; thêm ít byte ở file nạp mọi trang.
- Lead chọn cách làm (cùng kết quả đã chốt, ít mẹo hơn phát lại sự kiện): loader đổi số trong ô ngay khi bấm, module nhận số cuối. Được: khách thấy số đổi tức thì, bấm 3 lần được +3, module hỏng thì Checkout vẫn gửi đúng số. Mất: khi module hỏng, tổng tiền trong ngăn chưa đổi theo số mới, giống khi gõ tay hiện nay.
- 2026-12-23, lead bổ sung sau lượt js-builder đầu, cùng mục tiêu đã chốt: (a) nút "View cart", "Checkout" ở footer ngăn giỏ có `id`, vì footer cũng bị vẽ lại và focus rơi về `body`; (b) loader giữ cả số gõ tay rồi rời ô không Enter (`change`).
- 2026-12-23, lead bổ sung (liquid-builder phát hiện): ở `/cart`, Checkout nằm trong vùng bị thay nên `hadFocus` kéo focus về dòng vừa sửa dù nút đã có `id`. Luật trong `apply()`, áp dụng cho MỌI control (js-builder đo thấy gõ số rồi Tab sang "+" cũng bị kéo về): focus trả về đúng control khách đang đứng nếu bản vẽ mới còn nó; chỉ về dòng vừa sửa khi focus không ở đâu hoặc control đó đã mất.

## Lỗi và nguyên nhân
1. ĐÚNG LỖI, có từ trước FIX-43 theo đọc code (functional-qa đo trên code có FIX-43, Chromium và WebKit): module bị giữ 3 s, mở ngăn, bấm "+" → 0 `cart/change`, số vẫn 1, không thông báo. Loader không nghe `click` của `[data-quantity-action]`.
2. ĐÚNG LỖI: Enter lúc module bị giữ, rồi chuyển focus sang nút Close → nạp xong thì focus về ô số lượng. `cart-drawer-update.js:298`: `target.force` thắng cả khi khách đã tự chuyển focus. `force` có vì WebKit không đặt focus vào nút khi bấm chuột. Đọc code thì mạng chậm lúc module đã nạp, và bảng giỏ `/cart` (dùng chung module), cũng bị: người kiểm xác nhận trên code cũ.

## Cách làm
- **`assets/cart-drawer.js`** (loader): khi `api` chưa có, bấm `[data-quantity-action]` ngoài `[data-cart-apps]` → `stepUp()`/`stepDown()` trên `[data-quantity-field]` cùng `[data-quantity-input]` (trình duyệt tự giữ trong min, max), ghi vào một `Map` ô → kiểu thao tác cuối (`increase`, `decrease`, `field`), gọi `load()`. Enter cũng ghi vào `Map` này, thay cho `heldField` và sự kiện `keydown` tổng hợp. Module gắn xong: giao từng ô còn trong trang cho module, theo thứ tự.
- **`assets/cart-drawer-update.js`**: `attach()` trả thêm `commit(field, kind)`, đi qua đúng đường `commit` và `update` hiện có; `kind` quyết định focus về nút hay ô. Số cuối bằng số máy chủ (bấm + rồi −) thì không gửi gì.
- Dòng 298: `force` chỉ có tác dụng khi focus đang không ở đâu: không có phần tử active, hoặc phần tử active chứa vùng nội dung giỏ (cùng cách `recoverFocus` của `assets/cart-page.js`). Tính TRƯỚC khi thay HTML.
- Module hỏng: số vẫn đổi trong ô, không gửi `cart/change`, Checkout gửi số đó. Sửa chú thích ở `catch` cho khớp.

## Hợp đồng JS thêm
`attach()` của `cart-drawer-update.js` trả `{ refresh, announce, enqueue, say, commit }`. Chỉ loader ngăn giỏ gọi `commit`. Không sự kiện mới; markup chỉ thêm `id`.

## AC
| Mã | Tiêu chuẩn | Người kiểm |
|-|-|-|
| FIX44-N1 | 1440, giỏ 2 dòng, module giữ 3 s. (a) bấm + một lần: ô hiện 2 trước khi module gắn; sau đó máy chủ 2, đúng 1 `cart/change`. (b) + ba lần: máy chủ 4, 1 `cart/change`. (c) + rồi −: 0 `cart/change`. (d) + ở dòng 1, gõ 3 và Enter ở dòng 2: máy chủ [2, 3], đúng 2 `cart/change`. (e) − khi số là 1: dòng bị xóa. (a) và (d) phải FAIL trên code cũ. Chromium, WebKit | functional-qa |
| FIX44-N2 | Module bị chặn: + hai lần → ô hiện 3, 0 request tài liệu, Checkout gửi 1 `POST /cart` có `updates[]` = 3 | functional-qa |
| FIX44-N3 | Module đã nạp: +, −, Enter mỗi thao tác đúng 1 `cart/change`; mọi ca `cart-apps.cjs enter` cũ PASS | functional-qa |
| FIX44-A1 | Sau thao tác, trễ `cart/change` 1500 ms: khách đã chuyển focus tới "+" cùng dòng, "+" dòng khác, hoặc phần tử NGOÀI vùng nội dung bị thay (nút Close của ngăn; link ở header với `/cart`) → focus ở nguyên đó. Chuyển tới Checkout (footer ngăn giỏ, và `/cart` nơi nút nằm trong vùng bị thay) → focus ở Checkout. Khách không chuyển → focus ở nút vừa bấm, cả WebKit bấm chuột. Ngăn giỏ và `/cart`. Câu live như khi module đã nạp. Ca chuyển focus phải FAIL trên code cũ | functional-qa |
| FIX44-P1 | 0 request, 0 `import()` mới lúc tải; ghi byte min và gzip hai file | code-reviewer |
| FIX44-R1 | Chỉ hai file JS trên và `id` ở `sections/cart-drawer.liquid` (và `blocks/_cart-checkout-button.liquid` nếu cần) đổi; `cart-line-key.cjs`, `cart-after-add.cjs n3`, `cart-discount.cjs`, `cart-apps.cjs form` PASS; `cross-origin-import.cjs cross` 4/4; theme check 0 error, validate_theme sạch; §0.5 0 P1; 0 P0/P1 | functional-qa, code-reviewer |

Test: thêm ca vào `tools/qa/cart-apps.cjs`, chế độ mới `steps`; mọi ca giữ, chặn hay làm chậm đều đếm số lần khớp, 0 thì thoát 2.
Bài học: J2, J5, J7, A1, K3; cập nhật trạng thái J5 khi đóng.
