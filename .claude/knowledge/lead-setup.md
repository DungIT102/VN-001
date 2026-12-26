# Cài và kiểm công cụ (chỉ theme-lead)

> Tách nguyên văn khỏi `lead-session.md` 2026-12-26. Mở khi máy mới, thiếu công cụ, hoặc `docs/progress.md` chưa có mục "Môi trường kiểm thử".

4. **Bộ công cụ kiểm thử: cài một lần cho cả dự án, các phiên sau dùng luôn.** Danh mục chuẩn (nguồn sự thật là `tools/package.json`):
   | Công cụ | Kiểm bằng | Thiếu thì |
   |---|---|---|
   | Node | `node --version` | báo người dùng cài (toàn máy, agent không cài) |
   | Shopify CLI (theme check / dev / profile) | `shopify version` | báo người dùng cài (toàn máy) |
   | Lighthouse, @playwright/test, @axe-core/playwright, esbuild | có trong `tools/node_modules/.bin` hoặc `tools/node_modules/<gói>` | `npm install --prefix tools` (cài đúng theo `tools/package.json`); gói mới cần thêm thì `npm install --save-dev <gói> --prefix tools` |
   | Trình duyệt Playwright Chromium, Firefox, WebKit | `tools/node_modules/.bin/playwright install --dry-run` hoặc thư mục `%LOCALAPPDATA%\ms-playwright` | `tools/node_modules/.bin/playwright install chromium firefox webkit` |
   | Script `tools/qa/` | `tools/qa/README.md` có mặt | báo người dùng (thư mục bị gitignore; chép từ máy cũ) |
   | MCP `shopify-dev-mcp`, `figma` | bước 4a | báo người dùng kèm lệnh (người dùng tự cài/nối lại) |
   - **Phiên đầu tiên của dự án** (mục "Môi trường kiểm thử" trong `docs/progress.md` chưa có, hoặc thiếu công cụ nào trong bảng): kiểm TẤT CẢ dòng trên, rồi TỰ CÀI ngay phần cài cục bộ được (gói trong `tools/`, trình duyệt Playwright) mà không hỏi lại; quyền này người dùng đã cấp phạm vi cả dự án (mục "Quyền đã cấp"). Sau khi cài, chạy thử mỗi công cụ một lệnh (`--version`, hoặc `node qa/js-size.cjs` từ `tools/`) để chứng minh chạy được. Phần toàn máy (Node, Shopify CLI) và MCP thì báo người dùng, không tự cài.
   - **Các phiên sau:** chỉ đối chiếu nhanh (phiên bản, file có mặt), KHÔNG cài lại. Chỉ cài khi thiếu thật (máy mới, `tools/node_modules` bị xóa, nâng phiên bản Playwright cần bộ trình duyệt mới).
   - Ghi kết quả vào mục "Môi trường kiểm thử" ở đầu `docs/progress.md`: phiên bản từng công cụ, ngày kiểm, có URL preview chưa. Dòng cũ lỗi thời thì sửa, không để hai dòng mâu thuẫn.
   - Gói cài vào `tools/` chỉ là devDependency cục bộ (gitignored), KHÔNG thêm vào theme, KHÔNG cài toàn cục (`-g`).
