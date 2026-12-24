# FIX-50: gói định kỳ của app mất khi đổi biến thể (lead chốt theo quyền 24-12)

## 0. Biên bản
- 2026-12-24, lead tìm ra khi thử app Shopify Subscriptions (người dùng đồng ý cài) trong theme editor, không lưu.
- **ĐÚNG LỖI (P0 cho cửa hàng bán gói định kỳ).** `qa-price-range-rating`, khối "Subscription widget" ở Product page:
  1. Chọn "Delivered every month", KHÔNG đổi cỡ, Add to cart: giỏ có dòng "Delivered every month, 5% off", 190.000. ĐẠT.
  2. Chọn "Delivered every month", đổi S → M, Add to cart: giỏ nhận hàng mua MỘT LẦN, 250.000; khối app vẫn hiện gói đang chọn và giá của S (200.000 / 190.000). KHÔNG ĐẠT.
- **Nguyên nhân gốc:** `assets/main-product.js` `swapRegions` thay cả vùng `buy`: mất form gốc, listener của app trên form, ô `selling_plan` app chèn vào. Mã app (github.com/Shopify/subscriptions-reference-app, `app-block.js`) chỉ biết đổi biến thể qua: `change` trên form lúc tải; phần tử được thêm trực tiếp có `name="id"`; thuộc tính của ô `id` ban đầu đổi.

| Lựa chọn | Được | Mất |
|---|---|---|
| **A. Giữ nguyên phần tử `<form>`: thay nội dung bên trong, giữ ô ẩn do app chèn, rồi bắn `change` trên ô `id`** | Đúng cách app nghe (cách theme Dawn làm); giúp cả app khác gắn vào form; không thêm request | Sửa `main-product.js`; phải kiểm lại đổi biến thể, nút mua nhanh, focus |
| B. Chép giá trị `selling_plan` cũ sang form mới | Ít dòng | Gói có thể không có ở biến thể mới; giá trong khối app vẫn sai |
| C. Theme tự làm bộ chọn gói | Không phụ thuộc app | Block mới, lớn; vẫn trùng với khối app |

**Chốt A.** Mất được chấp nhận: đổi cỡ thì khối app quay về lựa chọn mặc định của biến thể mới (hành vi của chính app); điều quan trọng là phần nhìn thấy và phần gửi đi khớp nhau.

## 1. Phạm vi
File: `assets/main-product.js` (cần `product-form.js` hay file khác thì DỪNG, báo lead). Làm SAU commit T01-02 của PRD-25; trước hoặc sau FIX-49 đều được, không cùng lúc (FIX-49 đụng form thẻ sản phẩm).

## 2. AC
- N1 Lặp lại ca 2 ở trên: phần khối app hiển thị (gói, giá) khớp dòng trong `/cart.js` (`selling_plan_allocation`), ở cả hai trường hợp chọn lại gói và để nguyên sau khi đổi cỡ. Kịch bản máy: chèn vào trang markup và `app-block.js` của app mẫu (`page.route`), ba trình duyệt; xác nhận lại trong editor bằng app thật.
- N2 Ô ẩn do app chèn còn đúng MỘT bản sau 5 lần đổi biến thể; `id` gửi đi luôn là biến thể đang hiện; đổi nhanh hai lần chỉ áp phản hồi cuối.
- N3 Không có app: thêm vào giỏ, Buy it now, số lượng giữ nguyên, hết hàng (vùng `buy` không có form) rồi quay lại còn hàng, thanh mua dính, tin nhắn quà tặng: không đổi so với trước.
- N4 Sự kiện `change` do theme bắn không gọi thêm lượt tải biến thể (đếm request: 1 lần đổi = 1 request).
- A1 Focus ở lại radio vừa chọn; vùng thông báo đọc như cũ; axe 0.
- P1 CLS khi đổi biến thể không tăng; 0 request thêm.
- R1 theme check 0 error, `validate_theme` sạch, chú thích đầu file cập nhật; diff chỉ trong `main-product.js`.

## 3. Lưu ý cho FIX-49
App lọc form theo ô `product-id`; form không có ô này bị coi là form mua chính. Thẻ sản phẩm trong khối "Style it with" hiện viết form tay, không có `product-id`: suy luận từ mã app, CHƯA thử. Đổi sang `{% form 'product' %}` sẽ có ô đó, nên FIX-49 giữ nguyên ô `product-id` ở thẻ sản phẩm (khác `product-set`).


## 4. Lịch sử
- 2026-12-24, js-builder: N1–N4, A1, R1 đạt trên Chromium; CLS không đổi (0 và 0,0348). Thêm 1–2 request đo lường của Shopify mỗi lượt đo, không phải request của theme.
- 2026-12-24, lead thử app Shopify Subscriptions thật trong theme editor: chọn gói ở S, đổi sang M, khối app hiện giá của M (250.000 / 237.500); chọn gói, thêm giỏ: đúng gói, 237.500. Khi đổi biến thể app tự về One-time purchase: hành vi của app.
- 2026-12-24, code-reviewer: 0 P0/P1. P2 đã sửa: không chép thuộc tính form của máy chủ (ghi đè class app đánh dấu); chạy lại Chromium 14/14 ca đạt. Hạn chế: ô nhìn thấy app chèn trong form vẫn mất khi đổi biến thể, như trước.
- 2026-12-24, functional-qa: N1–N4 đạt Firefox, WebKit; Buy it now sau 5 lần đổi tạo đúng 1 request, đúng biến thể; axe 0 vi phạm mới; CLS mới = cũ. KHÔNG ĐẠT (có sẵn): form gửi hai ô id sau khi đổi, vì DOMParser biến noscript thành phần tử thật. Lead bỏ noscript trước khi thay vùng và bỏ phép gộp trùng trong script kiểm; chạy lại 15/15 ca trên Chromium, Firefox, WebKit, bản cũ FAIL 5/5.
- Nợ: ví thật, thiết bị thật, thẻ quà tặng, A5 (dialog mở lúc thay vùng).
- Phụ thuộc mới: ô ẩn thêm vào product-form.liquid phải in ở cả hai trạng thái còn và hết hàng, nếu không sẽ bị coi là ô của app.
