# FIX-45: trang giỏ không mở ngăn giỏ

## Biên bản chốt
- 2026-12-24, người dùng: ở `/cart`, bấm biểu tượng giỏ thì chỉ tải lại trang giỏ, không mở ngăn giỏ. "Chỉ làm theo đề xuất 1 thôi".
- KHÔNG làm: đổi cách thêm nhanh sản phẩm gợi ý ở `/cart` (vẫn theo setting "Action after added", kể cả mở ngăn giỏ). Sản phẩm gợi ý chỉ hiện khi giỏ trống (`sections/main-cart.liquid`, setting `cart_empty_products`).
- 2026-12-24 (sau khi lead đính chính sản phẩm gợi ý chỉ hiện khi giỏ trống), người dùng: "làm theo cả 2 đề xuất 1 và 2". THAY dòng "KHÔNG làm" ở trên: thêm nhanh ở `/cart` khi setting là "Open cart drawer" thì trang giỏ tự cập nhật tại chỗ, có thông báo, không mở ngăn. Các giá trị setting khác giữ nguyên.
- Được: không còn hai giỏ chồng nhau. Mất: tải lại cả trang (khách bấm link thật).

## Hiện trạng
Chromium 1440, 2026-12-24: bấm biểu tượng ở `/cart` mở ngăn giỏ, 0 lần tải trang. `assets/cart-drawer.js` nghe click và phím cách trên `[data-cart-drawer-trigger]`; `upgrade()` gắn `role="button"`, `aria-haspopup="dialog"` cho link.

## Cách làm
Trong `assets/cart-drawer.js`: khi trang có `cart-page`, không chặn click hay phím cách của link giỏ và không gắn `role`, `aria-haspopup`; link về `routes.cart_url` chạy tự nhiên. 

Trong `assets/product-card.js`, `afterAdd`: trang có `cart-page` và action là `drawer` thì đi nhánh `stay` sẵn có (như action `page`); `cart-page.js` đã tự vẽ lại, thông báo và đưa focus về `[data-cart-items]` ở nhánh này. Áp dụng cho mọi thẻ sản phẩm trên `/cart`, kể cả section merchant tự thêm.

Hai file, đường nhanh, js-builder. Không sửa `sections/site-header.liquid` (đang có thay đổi chưa commit của người dùng).

## AC
| ID | Tiêu chuẩn | Cách kiểm | Ai |
|-|-|-|-|
| N1 | `/cart` (có hàng và trống): bấm chuột hoặc Enter ở biểu tượng → đúng 1 lần tải `/cart`, 0 `dialog[open]` | Playwright, 1440 và 375, Chromium và WebKit; code cũ phải FAIL | functional-qa |
| N2 | `/`, collection, sản phẩm: vẫn mở ngăn giỏ như cũ; thêm nhanh ở các trang này vẫn theo setting | như trên; `cart-quick-add.cjs collection` | functional-qa |
| N3 | `/cart` trống, setting "Open cart drawer": thêm nhanh → 0 `dialog[open]`, 0 lần tải trang, món mới, tổng và số trên biểu tượng khớp `/cart.js`; POST lỗi thì báo lỗi như cũ | sửa `cart-quick-add.cjs empty` theo hành vi mới; Chromium, WebKit, 1440, 375; code cũ phải FAIL | functional-qa |
| A2 | Sau thêm nhanh: vùng live đọc đúng 1 lần, focus vào danh sách giỏ, không rơi về `body` | Playwright, chỉ bàn phím | a11y-auditor |
| A1 | Ở `/cart` là link thường: không `role=button`, không `aria-haspopup`; axe 0 | axe 1440, 375 | a11y-auditor |
| R1 | Chỉ hai file JS; editor nạp lại header vẫn đúng ở cả hai loại trang; §0.5 0 P1; theme check 0 error | đọc diff | code-reviewer |

- 2026-12-24, lead (quyền tự chủ 24-12), bổ sung khi viết code: (1) ở `/cart`, action không có URL hợp lệ cũng đi nhánh `stay`; (2) `cart-page.js` chưa chạy hoặc hỏng, hoặc trang giỏ không vẽ lại được (module hỏng, fetch section lỗi) thì tải lại trang đúng một lần. Được: món vừa thêm luôn hiện ra. Mất: đụng thêm `assets/cart-page.js` (3 file thay vì 2); lần tải lại không có câu đọc "đã thêm". Nợ: action `none` khi `cart-page.js` chưa chạy; Firefox có thể đè cú bấm sang trang khác trong lúc `import()` (backlog 12-24).
- 2026-12-24, kết quả trang thật: N1–N3 ĐẠT (Chromium 1440, 375; WebKit 1440), N4 đường hỏng ĐẠT (Chromium, WebKit 1440), A1, A2 ĐẠT. **A2 hiểu là (lead):** đúng một lần đọc KẾT QUẢ "đã thêm"; câu "đang thêm" của thẻ không tính. Nợ: NVDA/VoiceOver, theme editor thật, Firefox; sau lần tải lại ở đường hỏng không có câu đọc "đã thêm" (P2).
