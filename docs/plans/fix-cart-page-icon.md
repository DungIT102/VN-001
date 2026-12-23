# FIX-45: biểu tượng giỏ ở trang giỏ

## Biên bản chốt
- 2026-12-24, người dùng: ở `/cart`, bấm biểu tượng giỏ thì chỉ tải lại trang giỏ, không mở ngăn giỏ. "Chỉ làm theo đề xuất 1 thôi".
- KHÔNG làm: đổi cách thêm nhanh sản phẩm gợi ý ở `/cart` (vẫn theo setting "Action after added", kể cả mở ngăn giỏ). Sản phẩm gợi ý chỉ hiện khi giỏ trống (`sections/main-cart.liquid`, setting `cart_empty_products`).
- Được: không còn hai giỏ chồng nhau. Mất: tải lại cả trang (khách bấm link thật).

## Hiện trạng
Chromium 1440, 2026-12-24: bấm biểu tượng ở `/cart` mở ngăn giỏ, 0 lần tải trang. `assets/cart-drawer.js` nghe click và phím cách trên `[data-cart-drawer-trigger]`; `upgrade()` gắn `role="button"`, `aria-haspopup="dialog"` cho link.

## Cách làm
Trong `assets/cart-drawer.js`: khi trang có `cart-page`, không chặn click hay phím cách của link giỏ và không gắn `role`, `aria-haspopup`; link về `routes.cart_url` chạy tự nhiên. Một file, đường nhanh, js-builder. Không sửa `sections/site-header.liquid` (đang có thay đổi chưa commit của người dùng).

## AC
| ID | Tiêu chuẩn | Cách kiểm | Ai |
|-|-|-|-|
| N1 | `/cart` (có hàng và trống): bấm chuột hoặc Enter ở biểu tượng → đúng 1 lần tải `/cart`, 0 `dialog[open]` | Playwright, 1440 và 375, Chromium và WebKit; code cũ phải FAIL | functional-qa |
| N2 | `/`, collection, sản phẩm: vẫn mở ngăn giỏ như cũ; thêm nhanh ở `/cart` trống không đổi | như trên; `cart-quick-add.cjs empty` | functional-qa |
| A1 | Ở `/cart` là link thường: không `role=button`, không `aria-haspopup`; axe 0 | axe 1440, 375 | a11y-auditor |
| R1 | Chỉ một file JS; editor nạp lại header vẫn đúng ở cả hai loại trang; §0.5 0 P1; theme check 0 error | đọc diff | code-reviewer |
