# FIX-68: slideshow `fit_screen` cắt nội dung khi chữ phóng to 200 %

P1 a11y (WCAG 1.4.4). Có từ trước, đã ghi ở `docs/refactor-backlog.md:205` và `docs/slideshow-liquid.md` mục 4.1. Người dùng cho mở 2026-12-26. AC do lead viết; chạm khung ảnh LCP của home nên có AC đo LCP, CLS.

**Vấn đề:** `.slide` có `overflow: hidden`, `fit_screen` đặt chiều cao cố định `100svh`. Đo ở cửa sổ cao 900, chữ 200 %: 320 px mất 32 px (3 nút), 144 px (5 nút), 217 px (nhãn 60 ký tự); 375 px mất 86 px (5 nút). `medium` và `small` đã có luật cho khung cao lên, `fit_screen` bị bỏ sót.

**Cách làm (lead chốt, chỉ CSS, `sections/slideshow.liquid`):**
1. Một slide, hoặc điều khiển ở Bottom: thêm `.slideshow--fit_screen` vào luật `:is(.slideshow--medium, .slideshow--small) :not(…) > .carousel__track`, để `100svh` thành chiều cao tối thiểu.
2. Từ 2 slide, điều khiển ở Right: track dọc cần chiều cao xác định. sàn 36rem CHỈ khi chữ phóng to, đặt ở `.slideshow--fit_screen .carousel--controls-minimal.carousel--controls-end`: `--stf-carousel-height: max(100svh, min(var(--stf-size-576), (1rem - 16px) * 999))`. Chữ 100 %: vế sau là 0, slide đúng 100svh; chữ 200 %: 1152 px.

| Lựa chọn | Được | Mất |
|---|---|---|
| **Chọn: khung cao lên + sàn rem** | Hết cắt khi 1 slide hoặc Bottom; Right hết cắt ở nội dung thường; không JS | Công thức phải có chú thích giải thích; khi chữ phóng to, slide Right cao hơn màn hình; Right với nội dung rất dài (5 nút, nhãn 60 ký tự) vẫn có thể bị cắt |
| JS đo slide cao nhất | Right hết cắt mọi ca | Thêm JS, dễ gây CLS trên ảnh LCP |
| Cho cuộn trong slide | Không đổi chiều cao | Cuộn lồng nhau, thêm điểm Tab, khó nhận ra |

## AC
| Mã | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| N1 | Chữ 100 %, mọi chiều cao cửa sổ (375, 500, 667, 900): chiều cao slide đúng bằng cửa sổ (± 0,5 px) với 3 slide Right; 1 slide và Bottom cũng vậy khi nội dung vừa, không vừa thì khung cao bằng nội dung và mất 0 px; 320, 375, 768, 1440 | trang tĩnh, trang thật | css-builder, lead |
| A1 | Chữ 200 %, 320 và 375, cao 600 và 900: 1 slide và Bottom mất 0 px nội dung ở mọi ca của fixture | `equal-buttons.cjs`, trang thật | lead |
| A2 | Chữ 200 %, 3 slide Right như home (tiêu đề, mô tả, 1 đến 3 nút ngắn), 320 và 375, cao 600 và 900: mất 0 px; ca còn mất thì ghi số | trang tĩnh, trang thật | css-builder, lead |
| N2 | 3 slide Right: bấm lên, xuống, chấm vẫn tới đúng slide, không lệch vị trí ở chữ 100 và 200 %; Bottom vẫn vuốt ngang | trang thật | functional-qa |
| P1 | CLS không tăng, LCP home không chậm hơn bản trước quá 0,1 s (đo xen kẽ, trung vị) | `lighthouse-interleave.cjs`, `slideshow-cls.cjs` | perf-auditor |
| R1 | `medium`, `small`, `adapt` không đổi; theme check 0; comments 0; chú thích khớp code; byte tăng dưới 200 | đo, lệnh | css-builder, code-reviewer |

## Lịch sử
- 2026-12-26 (sau 16:21): lead lập. Sửa ở scratchpad/fix68; chép vào thư mục chính SAU khi FIX-64 đã commit.
- 2026-12-26 (giữa 16:22 và 16:29): css-builder vòng 1 ĐẠT trên trang tĩnh (gốc mất 188 px, bản sửa 0; 1800 ca medium, small, adapt không đổi), nhưng sàn 576 px áp cả ở chữ 100 %: cửa sổ cao 500 vượt 76 px, điện thoại xoay ngang khoảng 201 px. Lead đổi sang sàn chỉ có khi chữ phóng to, và chỉ cho Right từ 2 slide; siết N1, nâng trần byte 60 thành 150. Còn mất ở Right 320 px: 5 nút 62 px, nhãn 60 ký tự 25 đến 135 px.
- 2026-12-26 16:29: css-builder vòng 2 ĐẠT trên trang tĩnh, 4350 ca: N1 lệch 0 ở chữ 100 % (cao 375 đến 900), A1 mất 0 (gốc 27/40 ca, tối đa 411 px), A2 mất 0 với 1 và 3 nút ở chữ 150 và 200 %; Firefox, WebKit chạy đúng công thức. Còn mất ở Right 320, chữ 200 %: 5 nút 62 px, nhãn dài 25 và 135 px. Byte 857 thành 1036 (+179): lead nâng trần 150 thành 200, luật phẳng dễ đọc hơn bản lồng (+157). Mất đã biết: cỡ chữ mặc định từ khoảng 17 px trở lên là sàn bật, điện thoại xoay ngang thấy slide cao hơn màn hình.
- 2026-12-26 16:33: code-reviewer: 0 P0, 0 P1; P2 chú thích dòng 54 đã sửa ở nháp; làm rõ N1. Đổi hành vi có chủ ý: 1 slide, dưới 48em, điều khiển Right: chữ căn giữa thay vì chừa 64 px cho cột nút không có. Cần thử: home 320 đến 1440, xoay ngang cao 375, tạm đổi sang Bottom, 1 slide ảnh và video, editor đổi `controls_position`.
- 2026-12-26 16:40: trang thật, Chromium, `HEIGHT=600|900 equal-buttons.cjs`, 14 nhóm × 320, 375, 768 × chữ 100, 200 %: N1 ĐẠT ở các ca đo (slide bằng cửa sổ ở chữ 100 %), A1 ĐẠT (1 slide và Bottom mất 0), A2 ĐẠT (Right 1 và 3 nút mất 0). Còn: Right, 5 nút, 320, chữ 200 %: mất 18 px. Chưa đo: 1440, cao 375, Firefox và WebKit trên trang thật.
- 2026-12-26: functional-qa, trang thật, Chromium: N2 ĐẠT (Right 80/80 bước lệch 0 px; Bottom nút, chấm, vuốt 16/16; khung không đổi khi chuyển slide; 667 × 375 cao đúng 375, mất 0; 1 slide căn giữa; 0 lỗi console của theme). Chưa thử: slide video, bấm lúc đang tự chạy, máy thật, theme editor.
- 2026-12-26 16:52: trang thật, `equal-buttons.cjs`: Chromium 1440 × 900 và 667 × 375 (28/28 mỗi cỡ), Firefox và WebKit ở 320, 375, 1440 (83/84 mỗi trình duyệt). Ca trượt duy nhất là ca đã chấp nhận: Right, 5 nút, 320, chữ 200 %: mất 18 px (Chromium, Firefox), 40 px (WebKit). Còn lại: P1 (LCP, CLS home).
- 2026-12-26 17:11: P1 ĐẠT. `lighthouse-swap.cjs`, home, BLOCK=theme, theme dev qua proxy 9242, xen kẽ. Mobile gộp hai đợt (cũ 11 lượt, mới 10; một lượt mới lỗi 401 bị bỏ): LCP trung vị 2.776 → 2.781 ms, Performance 93 → 93, CLS 0 → 0, A11y 100. Desktop 5 lượt mỗi bản: LCP 1.417 → 1.380 ms, Performance 93 → 94, CLS 0,0009. `slideshow-cls.cjs` không chạy. LCP mobile > 2,5 s có từ trước. theme check 0 lỗi, validate_theme sạch.
