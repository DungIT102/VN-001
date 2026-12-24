# FIX-49: form viết tay → `{% form %}` (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-24, người dùng: "chốt phương án B" (đổi sang `{% form %}`).
- Bối cảnh: từ 17:36 ngày 24-12 Shopify từ chối tải lên file có `<form … action=…>` viết tay ("Invalid request"); `{% form %}` được nhận. Trang yêu cầu Theme Store không bắt buộc dùng thẻ này; đây là cách Shopify hướng dẫn.
- **Đính chính của lead:** bảng trình người dùng ghi 8 file, thực tế đổi được 5. Tìm kiếm và bộ lọc là form GET, `{% form %}` không có loại tương ứng.

| File | Đổi thành | Làm ở |
|---|---|---|
| `snippets/product-set.liquid` | `{% form 'product' %}` | PRD-25 T01-02 (cùng commit của block) |
| `snippets/product-card.liquid` | `{% form 'product', product %}` | FIX-49 |
| `snippets/product-card-sizes.liquid` | `{% form 'product' … %}` | FIX-49 |
| `sections/cart-drawer.liquid` | `{% form 'cart', cart %}` | FIX-49 |
| `sections/main-cart.liquid` | `{% form 'cart', cart %}` | FIX-49 |
| `sections/main-search.liquid`, `sections/search-drawer.liquid`, `snippets/facet-filters.liquid` | GIỮ `<form>` | không đổi |

- Mất: thêm input ẩn (`form_type`, `utf8`, `product-id`) ở mỗi thẻ sản phẩm; phải kiểm lại thêm nhanh và giỏ hàng.
- 3 file giữ `<form>`: bản đang có trên store vẫn chạy, nhưng còn bị chặn thì không cập nhật được.

## 1. Thứ tự
Sau commit T01-02 của PRD-25, trước Task.03-04. Nhánh `fix/FIX-49-form-tag` tách từ `dev` (0 file trùng với PRD-25).

## 2. Lưu ý
1. `{% form %}` tự đặt `id` (`product_form_<id>`, `cart_form`): phải truyền `id` duy nhất. Một sản phẩm có thể hiện nhiều lần trên trang, nên id thẻ sản phẩm không được chỉ dựa vào `product.id`.
2. `{% form %}` tự đặt `class`: truyền class cũ. Giữ `novalidate`, `data-product-card-form`, `CartDrawer-Form`, `MainCart-Form-<section.id>` (nút, ghi chú nối bằng thuộc tính `form`).
3. `product-card-sizes` không nhận `product`; lưới cỡ in một lần rồi lấy bản sao cho từng màu.
4. `product-card.js`, `cart-page.js` nhận form theo `data-product-card-form`; request không được đổi ngoài input ẩn mới.

## 3. AC
- N1 Thêm nhanh (dấu "+", lưới cỡ, đổi màu rồi chọn cỡ): đúng biến thể, 1 POST; có JS và tắt JS; ba trình duyệt (FN).
- N2 Giỏ hàng và ngăn giỏ: đổi số lượng, xóa, ghi chú, Checkout; có JS và tắt JS (trang giỏ) (FN).
- N3 Mua ngay, thêm từ trang sản phẩm, quick view không đổi (FN).
- P1 CLS không đổi; byte HTML trang collection trước và sau: ghi số (FQ). Giao diện 0 khác ở 1440, 375.
- A1 0 `id` trùng trong trang có một sản phẩm lặp lại; axe 0 ở home, collection, `/cart`, ngăn giỏ mở (AA).
- R1 0 `<form` có `action` trong 5 file; theme check 0 error; `validate_theme` sạch; CSS, JS 0 đổi (CR).

## 4. Kết quả (2026-12-24, 3 file còn lại: `product-card-sizes`, `cart-drawer`, `main-cart`)
- HTML sinh ra: cả hai loại có `method="post"`, `accept-charset="UTF-8"`, `enctype="multipart/form-data"`; giỏ giữ `action="/cart"` và `novalidate`, lưới cỡ giữ `action="/cart/add"`.
- Input ẩn: giỏ thêm `form_type`, `utf8` ở đầu form; lưới cỡ thêm hai ô đó ở đầu và `product-id`, `section-id` ở cuối.
- Không truyền `class` cho form giỏ thì Shopify đặt `class="shopify-cart-form"` (ngăn giỏ); theme không có luật nào dùng class này.
- Id lưới cỡ: `SizeGrid-<id_prefix>-<product.id>-<số thứ tự>` (0 = màu lúc tải, 1 trở đi = từng màu), nên duy nhất khi `id_prefix` khác nhau, kể cả lưới chờ trong `<template>`.
- Byte HTML (thô / gzip): `/collections/all` 438102 → 443782 (+5680) / 60491 → 60773 (+282); `/` 263912 → 265078 / 46244 → 46204 (số của `/` lệch vì fixture dưới đây mất một lưới).
- `{% form 'product' %}` không có product thì in "Liquid error: product form must be given a product". Fixture `sections/qa-product-card-hover.liquid` (không commit) gọi thiếu tham số, đã sửa cùng ngày; `/` không còn "Liquid error".
- Nhánh chồng lên FIX-51 thay vì tách từ `dev`, vì FIX-54 đã sửa `product-card`.
- Kiểm: thêm nhanh, giỏ có JS và tắt JS đạt ở Chromium, Firefox, WebKit (thêm nhanh khi tắt JS: Chromium); 0 id trùng, axe 0; hộp trang collection, /cart, ngăn giỏ không đổi; code-reviewer 0 P0/P1.
- `cart-sheets.cjs note` WebKit lúc đạt lúc trượt ở ca máy chủ báo lỗi 500 tức thì, bấm X: form cũ cũng trượt, không do FIX-49 (docs/refactor-backlog.md).
