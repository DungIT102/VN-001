# tools/qa: script kiểm thử dùng lại

**KHÔNG đọc cả `README-detail.md` (hơn 140 KB). Tìm bằng lệnh, rồi đọc đúng mục cần:**
```
node tools/qa/find.cjs cart focus              # mục có đủ các từ (tên block, loại phép đo, mã PRD), mỗi mục một dòng
node tools/qa/find.cjs outfits-a11y.cjs --full # tham số, env, ca đối chứng của một script
```
Từ hay dùng: axe, focus, cls, rect, contrast, longtask, nojs, webkit, tên block, `PRD-xx`, `FIX-xx`. Cú pháp cuối cùng nằm ở chú thích đầu mỗi script.

## Quy tắc chung
- Mật khẩu storefront chỉ qua env `STORE_PASSWORD`, không ghi vào file. Git Bash thêm `MSYS_NO_PATHCONV=1`.
- Mở trang qua `preview.cjs` (`openPreview`, `settle`, cầu dao 429). Script không kiểm popup: đặt `QA_NO_POPUP=1`.
- Chromium, Firefox: `QA_BASE=http://127.0.0.1:9239`. **WebKit phải qua HTTPS:** chạy nền `H2=1 node qa/gzip-proxy.mjs 9242`, rồi `QA_BASE=https://127.0.0.1:9242`.
- Sau git switch hoặc merge khi theme dev chạy: `theme-dev-resync.cjs`.
- Mỗi ca có bản phá (`BREAK=…`) để chứng minh máy đo bắt được lỗi; thoát 0 đạt, 1 trượt, 2 không đo được.

## Script tĩnh, chạy từ gốc repo, không cần storefront
`naming.cjs check <đường dẫn>` · `comment-lines.cjs check|apply|restore` (rút ghi chú cho bản nộp, trả lại sau khi push) · `stylesheet-comments.cjs` · `lessons-check.cjs for <file> | scan` · `css-size`, `js-size.cjs` (từ `tools/`) · `cross-origin-import.cjs`, `script-redeclare.cjs` · `theme-graph.cjs`

## Script viết cho giao diện cũ: sửa rồi mới dùng (tra 2026-12-28)
`gallery-a11y`, `outfits-a11y`, `outfits-nojs`, `outfits-resilience`, `outfits-errors`, `video-player`, `video-player-auto`, `shop-the-image-focus`, `localization-search-a11y`, `localization-search-fn` (ca N2), `slideshow-controls-touch`. Sửa xong script nào thì xóa tên ở đây.

## Thêm script mới
Lưu `tools/qa/<tên>.cjs`, đầu file ghi cách chạy và tham số. Nối MỘT dòng vào cuối `README-detail.md`, dạng `` - `tên.cjs <tham số>` : PRD-xx, đo gì, kiểu BREAK ``, bằng Edit. Agent kiểm không có Edit: nộp dòng đó trong báo cáo, lead nối. Không dùng Write lên hai file README.
