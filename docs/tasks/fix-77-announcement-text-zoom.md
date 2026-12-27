# FIX-77: thanh thông báo ép chữ thành một từ mỗi dòng ở chữ 200 %

Cỡ S. WCAG 1.4.4, 1.4.10. Người dùng đồng ý sửa 2026-12-27; tên cửa hàng cắt "DEV…" trong header thì GIỮ NGUYÊN (đủ tên phải tăng chiều cao header).

## Dữ kiện
- a11y-auditor 27-12, trang thật 320 px, chữ 200 %: tiêu đề "Only Today Sale Up to 80%" mỗi dòng một từ, TODAY bị bẻ "TOD / AY", thanh cao khoảng 287 px.
- `sections/announcement-bar.liquid`, `{% stylesheet %}` dòng 127–291. Dưới 48em: slide là lưới `size-24 | minmax(0, 1fr) | size-24`; thanh nhiều thông báo thêm hai cột `size-36` (`.carousel--bar:has(> .carousel__controls)`, cột trái rỗng để cân nút dừng); một thông báo có mũi tên dùng `padding-inline: size-36`. Các token là rem: chữ 200 % ăn 240 px trong 320.
- Lưới gốc và nút của carousel: `snippets/carousel.liquid:352-383` (chỉ đọc; nhiều section dùng chung).
- Cửa hàng: 3 thông báo, autoplay bật, 5 giây.

**Hướng lead đề xuất:** như FIX-75, giới hạn BỀ NGANG cột và nút theo khung: `min(var(--stf-size-36), 11.25vw)` và `min(var(--stf-size-24), 7.5vw)` (ở 320 px đúng bằng 36 và 24 px, nên chữ 100 % không đổi). Cột chữ thành 200 px. Có cách tốt hơn thì nêu, không tự đổi hướng.

**Điều phối (viết):** Sửa: `tools/qa/.state/drafts-20261227/fix77/` (nháp CSS) · Trang thật: không
**Điều phối (đo):** Sửa: `sections/announcement-bar.liquid` · Trang thật: có · Chờ: phần viết, FIX-75, FIX-76

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện trên trang tĩnh trước khi sửa: 320 px, chữ 200 %, đúng tiêu đề trên: số dòng, chiều cao, từ bị bẻ | Playwright, `isMobile` + `hasTouch` | css-builder |
| A1 | Chữ 200 %, 320 và 375 px, ba trạng thái (3 thông báo; 1 thông báo có mũi tên; 1 thông báo không mũi tên): không từ nào ≤ 8 ký tự bị bẻ, không cuộn ngang, chiều cao thanh giảm ≥ 40 % ở ca N1 | cùng script | css-builder, a11y-auditor |
| A2 | Mũi tên và nút dừng ≥ 24×24 ở chữ 100 % và 200 %, không đè nhau, không đè chữ; icon không tràn khỏi nút | đo hộp | css-builder, a11y-auditor |
| A3 | Focus của mũi tên, nút dừng, link thấy trọn ở chữ 200 %; axe 0 vi phạm trong thanh | Tab thật, axe | a11y-auditor |
| N2 | Chữ 100 % ở 320, 375, 768, 1440: hộp mọi phần tử lệch 0 px so với bản cũ, cả ba trạng thái | so hộp hai bản | css-builder |
| P1 | CSS ≤ +60 B gzip; 0 JS; CLS không tăng | `css-size.cjs`, đo CLS trên trang thật | css-builder, a11y-auditor |
| R1 | Chỉ đổi `{% stylesheet %}` và CSS notes; không sửa `carousel.liquid`; theme check 0 lỗi, `validate_theme` sạch; 0 P0/P1 | git diff | code-reviewer |

## Lịch sử
- 2026-12-27 09:26: lead lập.
- 2026-12-27 09:31, css-builder, trang tĩnh Chromium, 3 font: N1 tái hiện (320: 280 px, 7 dòng, bẻ từ); sau sửa 120 px, 3 dòng, không bẻ; A1, A2 ĐẠT trên trang tĩnh; N2 36 ca lệch 0 px; CSS +55 B gzip. Lead đã áp vào section (khớp after.css), theme check 0 lỗi, validate_theme sạch. Dưới 320 px mũi tên hẹp hơn 24 px (tính, chưa đo): chấp nhận, ngoài phạm vi hỗ trợ 320. CÒN: code-reviewer; trang thật A1, A2, A3, CLS.
- 2026-12-27 09:32, code-reviewer: 0 P0/P1, 1 P2 (câu CSS notes về nút dừng) đã sửa. naming +1 dòng N4 là `--stf-carousel-button-size`, biến công khai của carousel, hợp lệ.
- 2026-12-27 09:50, a11y-auditor, theme dev 9239, Chromium: A1 ĐẠT (3/3 slide, 0 từ bẻ; cao 123 px ở 320, 82 px ở 375); A2 ĐẠT (nhỏ nhất 24×36, nút dừng 36×36); axe 0 (320, 375, 768); CLS 0,0000. A3 trượt ở nút dừng (vòng focus cắt khoảng 4 px bên phải, có từ trước): lead thêm `.carousel__pause` vào luật vòng focus nằm trong, đo lại 375x900 chữ 200 %: 6/6 điểm Tab trọn. Nợ: Firefox, WebKit, NVDA/VO, focus và axe khi chỉ có 1 thông báo.
- P1: CSS tổng +66 B gzip (818 → 884), VƯỢT trần 60 B do lead đặt 6 B vì thêm vòng focus nút dừng; lead chấp nhận (a11y trước).
- 2026-12-27 13:36, trả nợ Firefox, WebKit (theme dev 9239 và proxy 9242, dev fcb2a0c6, chữ 100 % và 200 %, 320 và 375): A1, A2, A3 ĐẠT, axe 0. Cao 123 px ở 320; ở 375: Firefox 123 px, WebKit 82 px (ngắt dòng khác nhau). Còn nợ: NVDA/VO, máy thật, focus và axe khi chỉ có 1 thông báo.
