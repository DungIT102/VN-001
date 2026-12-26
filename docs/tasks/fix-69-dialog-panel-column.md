# FIX-69: hộp thoại tràn ngang ở chữ 200 %
Cỡ S+ (snippet dùng chung `overlay-dialog`, không JS, không LCP). Lead lập 2026-12-26.

**Lỗi (có từ trước, đo 2026-12-26, Chromium, 375 px, chữ 200 %):** ngăn tìm kiếm có nội dung rộng 493 trong hộp thoại 401; nút Close ở x 381–453, ngoài màn hình 375. Tái hiện: `search-a11y-fix-probe.cjs` (thoát 1).
**Nguyên nhân:** `.overlay-dialog__panel` (`snippets/overlay-dialog.liquid:168`) là grid không khai cột, cột `auto` bị nội dung kéo giãn (C10).
**Sửa:** `grid-template-columns: minmax(0, 1fr)`.

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| N1 | Lệnh tái hiện: trước FAIL, sau dialog.scrollWidth ≤ clientWidth ở cao 600 và 900 | css-builder (tĩnh), a11y-auditor |
| A1 | Mọi nơi gọi overlay-dialog, 375 và 320, cao 600 và 900, chữ 100 % và 200 %: nút Close trong khung hộp thoại, 0 cuộn ngang, 0 chữ bị cắt | a11y-auditor |
| A2 | axe: 0 vi phạm mới trong hộp thoại đang mở | a11y-auditor |
| R0 | Chữ 100 %, 375 và 1440: hộp của panel, header, body, Close ở mọi nơi gọi lệch 0 px so với bản trước | css-builder, code-reviewer |
| N2 | Popup nhận tin, chữ 200 %, 320 và 375 × cao 600 và 900: ô email và nút gửi cuộn tới được và hiện trọn khi focus; nút Close hiện lúc mới mở; 0 cuộn ngang | css-builder (tĩnh), a11y-auditor |
| R1 | Đúng 1 khai báo ở panel chung, tối đa 4 khai báo riêng cho popup; theme check 0 error; validate_theme sạch; ghi chú trong comment | code-reviewer |

Ngoài phạm vi: header trang rộng 401/375 (site-header, file người dùng); viền focus bị cắt cạnh dưới ở mép ngăn (P2, refactor-backlog).

## Lịch sử
- 2026-12-26: mở việc.
- 2026-12-26 18:41: css-builder vòng 1: một khai báo đạt N1, R0 (tĩnh, ba trình duyệt), nhưng popup nhận tin ở 200 %, cao 600: tiêu đề xuống dòng chiếm 568/536 px, body còn 64 px, ô email bị che. Lead chọn A: riêng popup, panel cuộn cả khối. Mất: Close cuộn theo nội dung khi tràn (Esc vẫn đóng); chấp nhận vì biểu mẫu dùng được quan trọng hơn. Placeholder "Search products" bị cắt trong ô nhập ở 200 %: không tính vào A1 (ô có nhãn riêng). Vòng 2 đang làm. A1 thử trang thật: newsletter-popup và search-drawer bắt buộc; cart-drawer, localization-form, menu-drawer hai kiểu, _gallery-image nên thử.
- 2026-12-26 19:02: css-builder vòng 2: popup cuộn cả DIALOG (không phải panel, vì trên Chromium focus đầu rơi vào panel thay vì Close). R0, R1, axe tĩnh ĐẠT; N2 11/12, hụt Firefox 375x900 (ô email cắt 8 px). Lead cho khai báo thứ 4 scroll-padding-block-end (a11y đứng trước), lead đo lại R0, N2, axe. P2 ghi nợ: tabindex=0 của body popup là điểm dừng Tab gần như thừa. A1 trang thật thêm: focus đầu vào Close, Firefox 375x900 chữ 200 % ô email, con lăn chuột trên chữ popup.
- 2026-12-26 19:14: code-reviewer: R1, C1 ĐẠT; R0 KHÔNG ĐẠT (P1): popup CÓ ẢNH ở 1440x600 và 1366x640, chữ 100 %: thanh cuộn chuyển sang dialog, header rộng 480 thành 465, Close trôi khi cuộn. Script r0 PASS vì không có ca ảnh, headless ẩn thanh cuộn. Lead chọn B: 4 khai báo popup chỉ dưới 48em. Vòng 3. Nơi gọi phải thử trang thật và dòng impact-map: theo báo cáo rà (13 lượt gọi; popup có và không ảnh; quick-view 375 chữ 200 % có thể còn tràn từ trước).
- 2026-12-26 19:29: vòng 3 xong ở nháp: 4 khai báo popup trong @media (width < 48em). Trang tĩnh ba trình duyệt: R0 (có ca popup có ảnh; vòng 2 FAIL 15 px, bản mới 0), N1, N2 12/12 có con lăn, axe 72/72, callers 36/36. theme check 0 error, validate_theme VALID. Còn: code-reviewer rà lại diff, a11y trang thật.
- 2026-12-26 19:39: code-reviewer rà lại vòng 3: 0 P0/P1, R0 và R1 ĐẠT. Nợ P2 chỉ ở script tĩnh (scratchpad, dùng một lần): n2 trên Firefox không bắt được khi gỡ overflow-y (Chromium bắt được), suite gõ sai thoát 0, một ca in SKIP thay vì FAIL. Phải sửa trước nếu đưa vào tools/qa. Đang chạy: a11y trang thật.
- 2026-12-26 19:51: a11y-auditor trang thật: A1 112/112 ca ĐẠT (Chromium, 375 và 320, chữ 100 và 200 %; popup, search, giỏ, menu Below, lọc, sắp xếp, localization ở footer, announcement, zoom ảnh, gallery, quick-view), axe 0; bản cũ ở 200 % đẩy Close ra ngoài ở popup, search, localization, gallery (320). A2 ĐẠT Chromium, Firefox. Chưa kiểm: size-chart, product-videos, menu Sidebar, trạng thái lỗi của popup, WebKit trang thật. P2 mới: Chromium chữ 200 % thêm một điểm dừng Tab trên chính dialog (có viền focus, không bẫy). FIX-69 XONG, chờ commit.
- 2026-12-26 20:22: commit 94ac21a2 (fix/fix-69-dialog-panel-column), 855d0628 (docs/fix-69-dialog-panel-column), chưa merge. A1 ghi mọi nơi gọi: size-chart, product-videos, menu Sidebar chưa thử trang thật, lead chạy bù ở lượt trang thật kế tiếp, TRƯỚC khi merge.
- 2026-12-26 20:30: lead chạy bù A1 trang thật (Chromium, 375 và 320, cao 600 và 900, chữ 100 và 200 %): product-videos 8/8, menu Sidebar 8/8, axe 0. size-chart: Close 8/8 trong khung, axe 0, nhưng thân hộp cuộn ngang (554/345 ở 375; 1106/345 ở 200 %), Y HỆT bản cũ: chỉ bảng số đo rộng hơn khung (0 chữ ngoài bảng), phím mũi tên cuộn tới cột cuối 8/8 (Chromium, Firefox). Đọc đúng chữ 0 cuộn ngang thì size-chart KHÔNG đạt; WCAG 1.4.10 miễn cho bảng dữ liệu và thiết kế ghi sẵn ở size-chart.liquid. Đã báo người dùng.
- 2026-12-26 20:30: người dùng "Đồng ý": bảng cỡ được cuộn ngang bảng số đo (ngoại lệ của A1), A1 ĐẠT, FIX-69 được merge vào dev cùng 4 block kia.
