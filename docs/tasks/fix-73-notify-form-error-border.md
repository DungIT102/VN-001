# FIX-73: viền ô lỗi của form "báo khi có hàng" trượt tương phản

Cỡ S. Lead lập theo quyền tự nhận đề xuất (người dùng, 22:24 2026-12-26, tới 07:00 27-12).

## Dữ kiện
- `snippets/notify-form.liquid:168`: `.notify-form__input[aria-invalid='true']` có viền `var(--stf-border-bold) solid var(--stf-status-danger)`. Màu này trên nền scheme 3 chỉ 1,57:1, scheme 4 là 3,79:1 (đo 2026-12-25 khi làm form liên hệ). WCAG 1.4.11 cần 3:1.
- Hai form khác đã giải quyết: `sections/contact-form.liquid:207-209` (`border: var(--stf-border-bold) solid;`, lấy màu chữ) và `snippets/newsletter-form.liquid:180`. Lý do: `docs/contact-form-liquid.md` mục 1.4.
- `snippets/product-stock.liquid` cũng dùng màu này nhưng chấm màu luôn đi kèm chữ, không phải lỗi.

**Điều phối:** Sửa: `snippets/notify-form.liquid` · Đọc: `sections/contact-form.liquid`, `snippets/newsletter-form.liquid` · Trang thật: có · Chờ: -

| Lựa chọn | Được | Mất |
|---|---|---|
| Viền theo màu chữ (chọn) | Đạt ở mọi scheme, giống hai form kia, bớt byte | Viền lỗi không còn đỏ |
| Đổi token màu lỗi | Giữ màu đỏ | Vùng nền tảng, phải hỏi người dùng |

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| A1 | Viền ô khi `aria-invalid="true"`: ≥ 3:1 với nền ở scheme 1–4; bản cũ FAIL ở scheme 3 | trang thật, gắn thuộc tính và đổi class scheme bằng DOM, không gửi form | css-builder |
| A2 | Lỗi không chỉ báo bằng màu: viền dày 2px và có câu chữ | đọc computed style | css-builder |
| N1 | Ô không đổi kích thước khi chuyển sang lỗi | cùng script, lệch 0 px | css-builder |
| P1 | CSS không tăng | `tools/qa/css-size.cjs` | css-builder |
| R1 | theme check 0 lỗi; chỉ `notify-form.liquid` đổi | theme check, git diff | code-reviewer |

## Lịch sử
- 2026-12-26 23:22: XONG-NỢ-KIỂM. A1 ĐẠT trang thật, 1440, Chromium, Firefox, WebKit: scheme 1 đến 4 là 18,88 / 18,88 / 6,15 / 14,82 (trước: 5,21 / 4,82 / 1,57 / 3,78; bản cũ FAIL ở scheme 3). A2, N1 (lệch 0 px), P1 (2182 còn 2157 B, 644 còn 635 B gzip), R1 ĐẠT. validate_theme VALID, code-reviewer 0 P0, 0 P1, 1 P2 ở script đã sửa. Trạng thái lỗi gắn bằng DOM. Chưa kiểm: lỗi do máy chủ trả về, 375 px, forced-colors, NVDA/VoiceOver, máy thật.
