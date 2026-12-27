# FIX-75: header làm trang cuộn ngang ở chữ 200 %

Cỡ S. Mức P1 (WCAG 1.4.4, 1.4.10), `docs/refactor-backlog.md:146`. Người dùng cho phép lead sửa `sections/site-header.liquid` 2026-12-27; phần dàn dòng họ đang có trong file được commit chung.

## Dữ kiện
- Đo 24-12: chữ 200 % ở 375 và 320 px, trang rộng khoảng 400 px. Ẩn header thì 375 hết tràn; 320 vẫn dư 5 px (325), chưa rõ nguồn.
- `sections/site-header.liquid`: `.site-header__menu, .site-header__icon` và `.site-header__account` có `min-width: var(--stf-size-44)`; `.site-header__bar--mobile-logo-center` chia cột `minmax(calc(2 * var(--stf-size-44)), 1fr)` hai bên, nút tìm kiếm dời `margin-inline-start: var(--stf-size-44)`.
- `--stf-size-44` = 2.75rem (`assets/base.css:35`): chữ 200 % thành 88 px, bốn ô là 352 px chưa kể khe và đệm.
- Cửa hàng đang dùng `mobile_layout: logo_center`, `icon_size: 16`, `logo_width_mobile: 70`.
- `sections/site-header.liquid`, `snippets/header-nav.liquid` của người dùng chỉ khác HEAD ở cách dàn dòng (lead so 27-12).

**Hướng lead đề xuất:** một biến trên `.site-header__bar`, `min(var(--stf-size-44), 13.75vw)`, thay cho `--stf-size-44` ở BỀ NGANG của các ô, cột và khoảng dời; chiều cao giữ nguyên. 13,75vw ở 320 px là đúng 44 px nên chữ 100 % không đổi từ 320 px trở lên. Có cách tốt hơn thì nêu, không tự đổi hướng.

**Điều phối (viết):** Sửa: bản nháp `tools/qa/.state/drafts-20261227/fix75/site-header.liquid` · Trang thật: không
**Điều phối (đo):** Sửa: `sections/site-header.liquid` · Trang thật: có · Chờ: phần viết

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện trước khi sửa: chữ gốc 200 % (`html { font-size: 200% }`), 375 và 320 px, `scrollWidth > clientWidth`, in phần tử gây tràn | Playwright, `isMobile` + `hasTouch` | css-builder |
| A1 | Sau khi sửa: header không vượt khung ở 320 và 375 px, chữ 200 %, cả hai `mobile_layout` (`logo_center`, `logo_left_menu_right`), giỏ trống và giỏ có số 99 | cùng script | css-builder, a11y-auditor |
| A2 | Mọi ô bấm trong header ≥ 44×44 ở chữ 100 % và 200 %, không ô nào đè ô khác hay đè logo; logo còn thấy | đo hộp | a11y-auditor |
| A3 | Focus thấy trọn ở từng điều khiển, chữ 200 %, cửa sổ cao 600 và 900; axe 0 vi phạm trong header | Tab thật, axe | a11y-auditor |
| N2 | Chữ 100 %: hộp của mọi phần tử trong header giống bản cũ (lệch 0 px) ở 320, 375, 768, 1440 | so hộp hai bản | css-builder |
| N3 | Nguồn 5 px còn dư ở 320 px khi ẩn header: nêu phần tử, file:dòng; không sửa ngoài phạm vi | cùng script | css-builder |
| P1 | CSS tăng ≤ 80 B nén gọn (gzip); 0 JS; CLS không tăng | `css-size.cjs`, `site-header-cls.cjs` | css-builder |
| R1 | Chỉ đổi `{% stylesheet %}` và chú thích CSS của file; theme check 0 lỗi, không tăng cảnh báo; `validate_theme` sạch | git diff, theme check | code-reviewer |

## Lịch sử
- 2026-12-27: lead lập.
- 2026-12-27, css-builder, trang tĩnh Chromium: N1 tái hiện (375 → 401, 320 → 400; `logo_left*` 424; nguồn `.site-header__icons`, icon giỏ, nút Menu cuối). Hướng lead (chỉ đổi bề ngang ô) TRƯỢT A2 60/432 ca ở 320 px chữ 200 %: link logo 32 px, icon 24 làm nút Menu đè nút tìm kiếm. **Lead duyệt thêm:** (a) `padding-inline: min(var(--stf-layout-padding), 6.25vw)`; (b) cỡ icon không vượt bề ngang ô; (c) ảnh logo được co ở mọi bố cục dưới 48em. Bản đề xuất: A1, A2 432 ca FAIL 0; N2 288 ca lệch 0 px; CSS +43 B nén. Biến `--stf-local-s-site-header-box-width`.
- CSS đã duyệt: `tools/qa/.state/drafts-20261227/fix75/after.css` (sinh bởi `candidate-css.cjs`), so với `before.css`; đo bằng `measure.cjs` cùng thư mục. Hook `path-guard` chặn sửa `.liquid` trong `tools/qa/.state/`: bản nháp Liquid phải nằm trong `sections/` của một thư mục nháp, hoặc nháp CSS như lần này (lỗi lead chọn sai chỗ). Áp vào `sections/site-header.liquid` khi FIX-76 trả lượt cửa hàng.
- CÒN: áp diff và khối CSS notes, R1, CLS, A3, N3, nút tài khoản thật (`<shopify-account>`), chữ 200 % ở 768 trở lên.
- 2026-12-27 09:22, a11y-auditor, trang thật (dừng giữa chừng): 320 px, giỏ trống, nút tài khoản dạng link: chữ 200 % trang 320/320, năm ô ≥ 44×44, không đè; không còn 5 px dư (N3 hết khi có header). CHƯA KIỂM: 375, giỏ có hàng, nút tài khoản sau khi bấm, A3, N2 trang thật, CLS. Lý do: theme dev 9239 mất phiên mật khẩu lúc 09:19:35, tên miền thật trả 429 tới 09:37. Script: `tools/qa/header-text-zoom.cjs` (phần focus, axe chưa chạy lần nào).
- 2026-12-27 09:50, a11y-auditor, theme dev 9239, Chromium (chữ 200 % giả lập bằng html font-size): A1 ĐẠT (320, 375, giỏ trống và giỏ 10 món; trang 320/320, 375/375); A2 ĐẠT (nhỏ nhất 44×44, nút tài khoản thật trước và sau khi bấm, không dịch ô khác); A3 ĐẠT (375, cao 600 và 900; axe 0 ở 320, 375, chữ 100 % và 200 %); N2 768, 1440 ĐẠT; P1 CLS 0,0000 (3 lượt). Nợ: Firefox, WebKit, máy cảm ứng thật, NVDA/VO, editor, giỏ 99 và logo_left_menu_right trên trang thật (trang tĩnh đạt).
- 2026-12-27 13:36, trả nợ Firefox, WebKit (theme dev 9239 và proxy 9242, dev fcb2a0c6, chữ 100 % và 200 %, 320 và 375): A1, A2 ĐẠT (giỏ trống, giỏ 10 món, nút tài khoản thật); A3 focus ĐẠT ở Firefox 5/5; WebKit chỉ Tab tới nút Menu (Safari mặc định bỏ qua link), nút đó và nút tài khoản ĐẠT. Còn nợ: NVDA/VO, máy thật, editor, logo_left_menu_right và giỏ 99 trên trang thật.
