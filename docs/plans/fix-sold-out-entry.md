# FIX-51: mở thẳng link biến thể hết hàng thì app gói định kỳ có thể hỏng (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-24, người dùng: "Hãy làm luôn 3 đề xuất với Opus đi" (đề xuất 3: thử xác nhận trước, đúng là lỗi mới sửa).
- Nghi vấn từ đọc code: khi khối Buy buttons bật "Notify me" và biến thể đầu trang hết hàng, `_product-buy-buttons.liquid` không in form mua, nên không có ô `name="id"` để app gắn vào lúc tải. Khách đổi sang cỡ còn hàng: khối app có thể đứng yên, giỏ nhận hàng mua một lần.
- 2026-12-24, TÁI HIỆN ĐƯỢC (functional-qa, Chromium, 2 lượt): `tools/qa/product-app-sold-entry.cjs`; app của Shopify ném lỗi lúc gắn vì thiếu form (notify bật) hoặc thiếu ô `id` (notify TẮT), khối app đứng ở cỡ cũ, giỏ nhận mua một lần. Phạm vi gồm cả notify tắt.
- 2026-12-24, lead chốt theo quyền trong ngày, thay hướng ở mục 2: `product-form` in ô `id` ẩn, `disabled` ở nhánh hết hàng (chỉ form trang sản phẩm và quick view có biến thể); `_product-buy-buttons` luôn render `product-form`, bọc `<div hidden>` khi form Notify thay chỗ. KHÔNG đặt `hidden` lên `<form>` (main-product.js giữ phần tử form của lần tải đầu). Được: sửa cả hai trường hợp, không đổi logic JS. Mất: thêm ít DOM ẩn khi hết hàng.

## 1. Bước 1: tái hiện (bắt buộc, TRƯỚC khi sửa)
Mở rộng `tools/qa/product-app-selling-plan.cjs` thêm ca vào bằng `?variant=<hết hàng>` rồi đổi sang biến thể còn hàng. KHÔNG tái hiện được: dừng, báo đã thử gì, không sửa.

## 2. Hướng sửa (khi đã tái hiện)
Máy chủ in sẵn một form mua ẩn có ô `id` ngay cả khi form "Notify me" thay chỗ, để app gắn vào và `main-product.js` giữ lại phần tử form này khi biến thể còn hàng quay lại. Builder kiểm lại và báo nếu có cách gọn hơn.
File: `blocks/_product-buy-buttons.liquid`, `snippets/product-form.liquid`, `assets/main-product.js`. Cần file khác thì dừng, báo lead.

## 3. AC
- N1 Ca tái hiện: bản cũ FAIL, bản mới PASS ở Chromium, Firefox, WebKit: chọn gói, đổi sang cỡ còn hàng, giỏ nhận đúng biến thể và đúng gói đang hiện.
- N2 Biến thể hết hàng: không có nút mua nào bấm được hay focus được; form "Notify me" gửi như cũ; không gửi được biến thể hết hàng vào giỏ.
- N3 15 ca cũ của FIX-50 vẫn PASS; hết hàng → còn hàng → hết hàng nhiều lần, thanh mua dính, Buy it now: như cũ.
- A1 Form ẩn không lọt vào thứ tự Tab, không có tên trong cây trợ năng; axe 0; 0 `id` trùng.
- P1 CLS không tăng; 0 request thêm.
- R1 theme check 0 error, `validate_theme` sạch; diff trong ba file trên và script kiểm.

## 4. Kết quả (2026-12-24)
- N1 ĐẠT: product-app-sold-entry.cjs, notify bật và tắt, Chromium, Firefox, WebKit (bản cũ trượt 2 ca). N2, A1 ĐẠT (Chromium): form mua hết hàng không gửi id, 0 id trùng, axe 0, Tab không vào phần ẩn. N3 ĐẠT: product-app-selling-plan.cjs 15 ca ở ba trình duyệt; 14 ca giữ nguyên, ca "về còn hàng" đổi kỳ vọng change từ 1 sang 2 vì nay lần đổi sang biến thể hết hàng cũng báo cho app. P1: CLS không đổi (0; 0,0348). R1: theme check 0 error, validate_theme sạch, code-reviewer 0 P0/P1.
- Đổi hành vi kèm theo: số lượng khách đã chọn được giữ khi đi qua biến thể hết hàng (trước về 1 khi notify bật).
- Nợ: app thật trong editor (E24); quick view với app gói định kỳ (quick-view.js thay cả form, có từ trước).
