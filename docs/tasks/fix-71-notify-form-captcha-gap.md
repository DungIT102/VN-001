# FIX-71: khe hCaptcha ở form "báo khi có hàng"

Cỡ S. Lead lập theo quyền tự nhận đề xuất (người dùng, 22:24 2026-12-26, tới 07:00 27-12).

## Dữ kiện
- Shopify chèn `div.h-captcha` (rộng 0, cao 0) làm con cuối của form liên hệ vài giây sau khi khách focus ô nhập. Đo thật ở FIX-70.
- `snippets/notify-form.liquid:149-152`: `.notify-form__form` là grid, `gap: var(--stf-space-8)`. Suy từ code: thêm một hàng rỗng, form cao thêm 8 px. Đo thật: 320 từ 114 lên 122 px, 1440 từ 124 lên 132 px.
- `sections/contact-form.liquid`: `<form>` không phải grid hay flex, nên không có khe. Chỉ cần đo để xác nhận, không sửa.
- Hai file `sections/qa-contact*.liquid` là file thử, ngoài phạm vi.

**Điều phối:** Sửa: `snippets/notify-form.liquid` · Đọc: `snippets/newsletter-form.liquid`, `sections/contact-form.liquid` · Trang thật: có · Chờ: FIX-70 (dùng lại cách đã chọn)

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện TRƯỚC khi sửa: ghi chiều cao form trước và 8 giây sau khi focus ô email, bản cũ. Không lệch thì DỪNG, không sửa, báo KHÔNG TÁI HIỆN | trang thật, sản phẩm hết hàng, 320 và 1440 | css-builder |
| N2 | Sau khi sửa: ô, nút, form lệch 0 px, 320 và 1440 | cùng script | css-builder |
| N3 | Form liên hệ: ô, nút, form lệch 0 px (chỉ đo) | cùng script | css-builder |
| A1 | hCaptcha vẫn nạp (có iframe hcaptcha), không `display: none`, không `visibility: hidden`; thứ tự Tab không đổi | trang thật | css-builder |
| P1 | CSS tăng ≤ 60 B nén | `tools/qa/css-size.cjs` | css-builder |
| R1 | theme check 0 lỗi; chỉ `notify-form.liquid` đổi; không gửi form | theme check, git diff | code-reviewer |

## Lịch sử
- 2026-12-26 23:08: css-builder: N1 tái hiện (form cao thêm 8 px ở 320 và 1440), N2, N3, A1, P1 (+16 B nén), R1 ĐẠT ở Chromium; N2 cả Firefox. validate_theme VALID. code-reviewer: 0 P0, 0 P1, 2 P2 ở script (chế độ old phải ghim mã commit thay vì HEAD; script newsletter phải kiểm CSS cửa hàng trả về đúng bản mới).
- 2026-12-26 23:12: WebKit: N2 ĐẠT 320 và 1440 (lead, qua proxy 9242). Hai góp ý P2 của code-reviewer đã sửa: chế độ old ghim commit cb195b6d.
- 2026-12-26 23:22: FIX-73 sửa tiếp cùng file: viền ô lỗi.
