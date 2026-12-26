# FIX-64a: nút "Add to cart" không tràn khỏi form ở chữ 200 %

Cỡ S, AC do lead viết. Tách từ FIX-64 (2026-12-26): phần `button.liquid` và gỡ bản vá vẫn chờ PRD-31, vì `contact-form` nằm trong đó.

## Hiện trạng
- Trang thật, Chromium, chữ 200 %: `.product-form__submit` ở x 298..364, form hết ở 265 (cửa sổ 320) và 320 (cửa sổ 375). WCAG 1.4.4, P1.
- Lưới `grid-template-columns: auto minmax(0, 1fr)` ở `snippets/product-form.liquid` (khối `stylesheet`, luật `.product-form`): cột 1 là ô số lượng, lớn theo chữ, chiếm hết hàng.
- Nút dùng cột 2 nhờ `.product-form .quantity-input ~ .product-form__actions .product-form__submit { grid-column: auto; }`.
- Nơi gọi: `blocks/_product-buy-buttons.liquid:37`, `sections/quick-view.liquid:141`. Mỗi nơi đặt cỡ ô số lượng riêng qua `--stf-product-form-quantity-height`, `--stf-product-form-quantity-button-width`.

## Phạm vi
Chỉ khối `stylesheet` và ghi chú CSS của `snippets/product-form.liquid`. CSS thuần, không JS, không setting mới, không đổi HTML. Header (`site-header.liquid`) là file người dùng đang sửa: KHÔNG đụng.

## AC
| Mã | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| N1 | Chữ 200 %, cửa sổ 320 và 375, trang sản phẩm và xem nhanh: nút Add to cart, Sold out, Buy it now nằm trọn trong form (mép phải nút ≤ mép phải form + 0,5 px), chữ nút không bị cắt | Playwright đo `getBoundingClientRect`, `scrollWidth ≤ clientWidth` | functional-qa |
| N2 | Chữ 100 % ở 320, 375, 768, 1440: toạ độ ô số lượng, Add to cart, Buy it now lệch 0 px so trước, cả trang và xem nhanh | đo trước và sau cùng script | functional-qa |
| N3 | Đổi sang biến thể hết hàng rồi về: nút Sold out và Add to cart cùng chỗ, CLS ≤ 0,01, ở chữ 100 % và 200 % | cùng script | functional-qa |
| A1 | Chữ 200 %: ô số lượng và nút không chồng nhau, thứ tự nhìn thấy khớp thứ tự Tab, vùng chạm ≥ 24 px | cùng script | functional-qa |
| R1 | Chỉ đổi một file; class và tên biến cũ giữ nguyên; theme check 0 lỗi, validate_theme sạch; CSS tăng ≤ 250 B | `git diff --stat`, `css-size.cjs` | code-reviewer |
| R2 | Chromium, WebKit, Firefox | N1, N2 | functional-qa |

## Lịch sử
- 2026-12-26 14:25, css-builder XONG (`flex` + `flex-wrap`, nút `flex: 1 1 var(--stf-size-80)`; loại `@container` vì phải đoán bề rộng ô số lượng và biến form thành khung chứa quanh ví). N1, N2, A1 ĐẠT Chromium; N1, A1 ĐẠT Firefox, WebKit; so A/B luật cũ, mới ở chữ 100 % lệch 0 px Chromium, Firefox, WebKit. CSS 4.213 → 4.168 B. **N3:** vị trí nút ĐẠT; vế CLS ≤ 0,01 KHÔNG ĐẠT, tối đa 0,0224, số trước và sau y hệt (nguồn: khối dưới form nhảy khi hàng Buy it now mất ở biến thể hết hàng). Lead đặt ngưỡng mà không đo code cũ trước (đúng lỗi Q00). Quyết: FIX này nhận "không tăng so trước"; lỗi cũ vào backlog P2, không bỏ; vẫn dưới cổng CLS 0,1.
- 2026-12-26 14:28, code-reviewer RÀ NHỎ: 0 P0/P1, 2 P2 (backlog); R1 ĐẠT, theme check 283 file 0 lỗi, validate_theme VALID. R2 ĐẠT. **QUA GT**, chờ tài liệu rồi commit.
- Đổi hình ở thẻ quà tặng (chữ 100 %): Add to cart từ 122 px (rơi vào cột 1) thành đủ bề ngang form: sửa luôn lỗi cũ; đo bằng markup chèn, sản phẩm thật CHƯA KIỂM.
- 2026-12-26 13:52: lead lập, theo phát hiện của a11y-auditor ở PRD-30. Quyền: người dùng đi ngủ, cho lead chọn theo đề xuất; FIX-64 đã được duyệt 25-12.
