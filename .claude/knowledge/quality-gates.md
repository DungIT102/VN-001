# Kho tiêu chuẩn chấp nhận của theme-lead: a11y, performance, LCP, CLS

> Người dùng chốt 2026-12-25: theme-lead bàn giao tiêu chuẩn chấp nhận theo từng đầu việc; subagent nhận điều kiện đạt từ lead, file của họ không ghi tiêu chuẩn. CHỈ theme-lead và task-planner dùng file này; không bảo agent thực thi đọc. Ngưỡng gốc: `CLAUDE.md` §1.

## 1. Lead dùng thế nào
Mã tiêu chuẩn bắt đầu bằng Q. Mã không có Q trong ngoặc (J5, C14, H1…) là bài học ở `lessons.md`.
1. Chọn ĐÚNG các dòng việc này chạm tới (thường 3–8 dòng), chép nguyên văn ngưỡng và cách kiểm vào khối "AC của lượt này" kèm mã Q…; không chép cả bảng, không viết "đạt a11y, perf" chung chung.
2. Thêm số riêng của việc: trang, bề rộng, trạng thái, trình duyệt, số đo bản trước. Mỗi việc sửa code luôn có dòng Q0.
3. Dòng không áp dụng mà dễ nhầm thì ghi một câu lý do.
4. Nhận báo cáo: thiếu số đo cho mã nào thì trả lại. Agent trả về HỎI LEAD: xem theme-lead.md mục "Khi subagent hỏi lại".
5. Cùng một mã trượt ở agent kiểm từ 2 lần dù builder báo ĐẠT: sửa ngưỡng hoặc cách đo ở đây.
6. Builder tự đo axe, tương phản, reflow, vùng chạm, focus, ảnh, DOM, CLS lúc tải bằng MỘT lệnh, trang tĩnh không cần lượt trang thật: `node tools/qa/gate.cjs <file.html hoặc /đường-dẫn> <selector>` (selftest Chromium SAI 0, 2026-12-26). SKIP là CHƯA KIỂM; điều nó không chứng minh được ghi ở đầu file, vẫn phải giao agent kiểm. Firefox, WebKit chưa selftest.

| Mã | Cổng chung | Ngưỡng | Cách kiểm |
|---|---|---|---|
| Q0 | Không thụt lùi | mọi số không kém bản trước quá nhiễu đo, kể cả khi vẫn dưới ngưỡng | đo cả hai bản |
| Q00 | Công cụ tĩnh ở file CŨ (`naming`, `stylesheet-comments`, `lessons-check`…) | file mới FAIL=0; file cũ KHÔNG THÊM FAIL so với HEAD (2026-12-26: hai lần lead ghi "FAIL=0" cho file cũ có tên cũ, agent phải hỏi lại) | chạy trên cả hai bản, ghi hai số |

## 2. Việc HTML, Liquid (liquid-builder): LCP, DOM và nền a11y
| Mã | Cổng | Ngưỡng | Cách kiểm |
|---|---|---|---|
| QH1 | Ảnh có thể là LCP | `loading`, `fetchpriority` theo `CLAUDE.md` §7; tối đa MỘT ảnh `fetchpriority="high"` mỗi trang; có sẵn trong HTML máy chủ, không nằm trong `<template>`, không do JS chèn | HTML render |
| QH2 | `sizes` | ảnh tải ≥ 1 và ≤ khoảng 1,5 lần số pixel cần (khung × mật độ), ở 375 mật độ 2–3 và 1440; tính cả ảnh ngang trong khung dọc (C11, H3) | `product-media-requests.cjs` hoặc `currentSrc` |
| QH3 | Giữ chỗ | 100 % ảnh, video, iframe có `width`/`height` hoặc khung `aspect-ratio`; phần tử JS hiện sau tải có chỗ chừa sẵn (C16) | (đọc) |
| QH4 | DOM | không thẻ bọc thừa; block lặp ghi số node mỗi mục; trang > 1.500 node hoặc sâu > 32 cấp thì báo lead | đếm trong HTML |
| QH5 | Liquid | không vòng lặp lồng qua sản phẩm × biến thể; có `limit`; không lọc cả `collection.products` bằng Liquid | (đọc), `shopify theme profile` khi nghi |
| QH6 | Script | `defer` hoặc `type="module"`; chỉ in khi cần; 0 script chặn hiển thị | HTML render |
| QH7 | Tên, vai trò | mọi điều khiển có tên chứa chữ nhìn thấy; 0 `id` trùng với hai instance; heading không nhảy cấp; vùng live có sẵn từ lúc tải | axe 0 vi phạm + (đọc) |
| QH8 | Không JS | nội dung và link dùng được khi tắt JS | mở trang tắt JS |

## 3. Việc CSS (css-builder): CLS, tương phản, reflow
| Mã | Cổng | Ngưỡng | Cách kiểm |
|---|---|---|---|
| QC1 | CLS | block tự gây ≤ 0,01 lúc tải VÀ khi đổi từng trạng thái (mở, đóng, lỗi, rỗng, nạp xong); cả trang ≤ 0,1 | đo `layout-shift`, chặn font để tách nguyên nhân |
| QC2 | Tương phản | chữ ≥ 4,5:1 (chữ lớn ≥ 3:1), viền ô, icon, focus ≥ 3:1, trên MỌI color scheme và mọi trạng thái (hover, lỗi, mờ, đang tải) | tính từ computed style |
| QC3 | Reflow | 320 px và chữ 200 % ở 375: 0 cuộn ngang, 0 chữ bị cắt hay bị phần tử khác đè, kể cả chuỗi dài không dấu cách | so `scrollWidth` từng phần tử, không chỉ của trang (C14) |
| QC4 | Focus | thấy rõ ở mọi điều khiển, không bị header, thanh dính, câu báo nổi che; còn thấy ở `forced-colors`. Hộp thoại và lớp nổi: MỌI điều khiển, cửa sổ cao 600 và 900, chữ 100 % và 200 % | Tab thật + ảnh |
| QC5 | Vùng chạm | ≥ 24×24, mục tiêu 44×44 | đo hộp |
| QC6 | Chuyển động | chỉ `transform`, `opacity`; `prefers-reduced-motion` tắt được; không `transition: all` | (đọc) + giả lập |
| QC7 | Byte CSS | không ngưỡng (bỏ trần 2026-12-28): ghi min và gzip trước, sau; mọi trang đều chịu số byte này vì preview đo được bundle KHÔNG lọc theo trang | `node tools/qa/css-size.cjs` |
| QC8 | LCP | không `opacity: 0`, hiệu ứng hiện dần hay `content-visibility` trên phần tử có thể là LCP; không ảnh nội dung bằng `background-image` | (đọc) |

## 4. Việc JavaScript (js-builder): độ mượt (TBT, INP) và focus
| Mã | Cổng | Ngưỡng | Cách kiểm |
|---|---|---|---|
| QJ1 | Lúc tải | 0 tác vụ > 50 ms do file này ở CPU ×4; phần chỉ cần khi khách bấm thì nạp bằng `import()` | trace hoặc `PerformanceObserver` longtask |
| QJ2 | Khi thao tác | từ bấm tới khung hình kế ≤ 200 ms ở CPU ×4; việc dài thì phản hồi trước, làm sau (H1) | `event` timing hoặc trace |
| QJ3 | CLS | đổi trạng thái không đẩy nội dung ngoài vùng đang thao tác | đo `layout-shift` theo pha |
| QJ4 | LCP | không chèn, thay hay ẩn rồi hiện phần tử có thể là LCP; không `import` tĩnh kéo theo module nặng | (đọc) + tab mạng |
| QJ5 | Focus | sau mỗi thao tác `document.activeElement` đúng chỗ, không bao giờ rơi về `body`; không giật focus khi khách đã đi nơi khác (A4) | Tab thật, ba trình duyệt |
| QJ6 | Thông báo | mỗi kết quả đúng một câu trong vùng live còn hiển thị (A1); lỗi có đường lui (J2) | đọc vùng live |
| QJ7 | Thao tác sớm, nhanh, hỏng | bấm trước khi module sẵn, bấm liên tiếp, mạng chậm, module lỗi, rời trang giữa chừng (J4, J5, J8) đều cho kết quả đúng | ca thử có thể FAIL |
| QJ8 | Vòng đời | gắn, gỡ, gắn lại 2 lần: 1 bộ listener, 0 lỗi console; hai instance độc lập | `custom-elements.md` CE1–CE6 |

## 5. Việc kiểm (agent kiểm)
- Giao đúng các mã builder đã nhận để đo lại độc lập; mã builder ghi CHƯA KIỂM thì kiểm trước; hai bên lệch thì nộp cả hai số kèm điều kiện đo.
- a11y-auditor, mốc trang: Điểm Lighthouse Accessibility = 100 (mục tiêu dự án từ 2026-12-06, `CLAUDE.md` §0; sàn Theme Store là 90): mọi audit a11y của Lighthouse phải đạt và axe 0 vi phạm ở MỌI mức (critical, serious, moderate, minor). Điểm < 100 hoặc còn vi phạm minor = KHÔNG ĐẠT mục tiêu dự án (ghi riêng "vẫn trên sàn Theme Store" nếu ≥ 90).
- perf-auditor, mốc trang: LCP ≤ 2.5 s mọi trang, mobile và desktop, mong muốn < 2.0 s (từ 2026-12-22, `CLAUDE.md` §1; 2,0–2,5 s ghi "đạt, chưa tới mong muốn"; trên 2,5 s thì báo KHÔNG ĐẠT kèm phần tử LCP và phần chia thời gian; trước đợt refactor toàn bộ, mốc này không chặn merge, chỉ chặn khi LCP tăng quá nhiễu đo so với mốc) · CLS ≤ 0.1 · TBT ≤ 200 ms trên phần theme, chặn script Shopify (đại diện lab cho INP; cả trang từng đo 426–583 ms gần như toàn bộ do script Shopify) · JS: KHÔNG có trần byte (`CLAUDE.md` §1), đo bằng `tools/qa/js-size.cjs` và ghi nhận; chỉ báo lỗi khi JS kéo Perf ≤ 90, TBT tăng hoặc có tác vụ > 50 ms, kèm bằng chứng · tối đa 2 resource hint mỗi template · không có request chặn render không cần thiết.
- Lighthouse Performance ≥ 91 trên home, collection, product, mobile và desktop, trung vị 5 lượt (cách chặn script: `testing.md` mục 1); sàn Theme Store 60 và 90 ghi riêng.
