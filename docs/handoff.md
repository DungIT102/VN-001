# Bàn giao dự án theme (đọc đầu tiên khi bạn là người/tài khoản Claude mới)

> Cửa vào duy nhất cho người tiếp nhận (`CLAUDE.md` §0.4). Lead (agent chính) cập nhật mục 4 "Trạng thái hiện tại" mỗi khi block đổi trạng thái, có quyền/quyết định mới hoặc luật đổi. KHÔNG ghi bí mật vào file này.

## 1. Dự án là gì
Theme Shopify Online Store 2.0 (theme block, HTML/CSS trước, JS khi thật cần). Mục tiêu cốt lõi: Lighthouse **Accessibility = 100**, **Performance > 90** (home, collection, product; mobile và desktop), WCAG 2.2 AA. Quy trình: lead (Claude Code, vai `theme-lead`) bàn với người dùng → chốt → giao subagent theo task 7 tầng → kiểm chứng theo AC → git cục bộ (merge vào `dev` tự động khi block xong; người dùng tự push và merge lên nhánh cao hơn).

## 2. Dựng môi trường trên máy mới
| Bước | Lệnh / việc | Ghi chú |
|---|---|---|
| Node, Shopify CLI | cài toàn máy; `node --version`, `shopify version` | CLI ≥ 5.2 |
| Đăng nhập store | `shopify auth login` | store `dev-somehow.myshopify.com` |
| Mật khẩu storefront | đặt biến môi trường `STORE_PASSWORD` (hỏi chủ dự án) | không ghi vào file |
| Công cụ kiểm thử | `npm install --prefix tools`, rồi `tools/node_modules/.bin/playwright install chromium firefox webkit` | chỉ cài cục bộ vào `tools/` |
| MCP | `shopify-dev-mcp` (bắt buộc); `figma` (tùy chọn, dự án hiện dùng ảnh `Sources/`) | kiểm bằng `claude mcp list`, nối lại qua `/mcp` |
| Theme dev | `export STORE_PASSWORD=…` rồi `shopify theme dev --path . --store dev-somehow.myshopify.com --theme <id theme dev của bạn> --port 9239 --store-password "$STORE_PASSWORD"` | mỗi người một theme dev riêng; ghi id vào `docs/progress.md` |

## 3. File có và không có trong git (phương án A, áp 2026-12-06)
**Có trong git từ nhánh `chore/handoff-tracking` (đã merge vào `dev`):** `CLAUDE.md`, `.gitignore`, `.claude/` (agent, hook, `settings.json`, `knowledge/`; KHÔNG `settings.local.json`), `tools/package.json`, `tools/package-lock.json`, `tools/qa/*.cjs`, `*.mjs`, `README.md`, `docs/progress.md`, `docs/codebase-map.md`, `docs/handoff.md`. Người tiếp nhận: `git switch dev` là có đủ quy trình; rồi `npm install --prefix tools` và `tools/node_modules/.bin/playwright install chromium firefox webkit`.
**Vẫn KHÔNG có trong git (chép từ máy cũ nếu cần):** `docs/reports/`, `docs/perf/`, `docs/tasks/_roadmap.md`, fixture `templates/index.qa*.json`, `sections/qa-*.liquid`, `Sources/` (ảnh thiết kế), `tools/qa/.auth/` và `.state/` (phiên đăng nhập, cầu dao 429: KHÔNG chép, tự tạo lại), ảnh/JSON kết quả trong `tools/`.
**Sổ đi theo git:** lead commit `docs/progress.md` + `docs/codebase-map.md` (+ thay đổi quy trình) ở nhánh `chore/handoff-<YYYYMMDD>` tách từ `dev` tại điểm dừng an toàn rồi merge vào `dev`. Trước khi bàn giao, người đang làm phải làm bước này, nếu không sổ mới nhất chỉ nằm trên máy họ.
**Không `git switch` sang nhánh tạo trước mốc handoff** trên thư mục đang làm (git gỡ CLAUDE.md/.claude/sổ khỏi cây hoặc từ chối switch): dùng `git worktree add ../VN-003-review <nhánh>`.
## 4. Trạng thái hiện tại (lead THAY tại chỗ; cập nhật 2026-12-10)
- Nhánh nền `dev` @c2e72bb (PRD-15 collection-banner merge 2026-12-10) trên @6522654 (PRD-08b): mọi block tới PRD-11, FIX-06, PRD-12a, FIX-09, PRD-12b, FIX-10, PRD-13, PRD-08, PRD-08b, PRD-15. `templates/collection.json` mới (hiện chỉ có banner).
- Lộ trình trang collection (người dùng "ok" 2026-12-09, đổi thứ tự 2026-12-10): PRD-13 → PRD-08 → PRD-08b → PRD-15 collection-banner (XONG-NỢ-KIỂM) → KẾ: PRD-16 main-collection (chưa spec; ảnh Sources/collection page-01…05) → PRD-14 quick-view (spec đã có, DỪNG-CÓ-CHỦ-ĐÍCH) → mốc template. PRD-15 chờ: NVDA/VO + forced-colors, designer D1–D7, FR-CB-1 (`docs/foundation-requests.md`), store cần mô tả collection để trả nợ kiểm. Quyết định và quyền (config cho PRD-08) ở dòng collection-pages và mục Quyền đã cấp của docs/progress.md. PRD-13 main-list-collections XONG-NỢ-KIỂM, merge dev @4b36993 (nợ: editor visible_if + khóa thô, NVDA/VoiceOver). Theme dev: `export STORE_PASSWORD=…` TRƯỚC rồi chạy lệnh; prompt subagent dùng storefront phải chứa giá trị (shell con không kế thừa biến), không ghi vào file.
- Chờ người dùng: FIX-07 header trong suốt (DỪNG-CHỜ-NGƯỜI); FR-FIX06-1 (`info`/default của `type_menu_uppercase`) và các FR khác trong `docs/foundation-requests.md` (chủ dự án). FIX-08 (scrollY về 0) đã HỦY: là bẫy đo, ghi ở `CLAUDE.md` §13.
- Nợ kiểm dồn mốc template (trước `dev` → `staging`): PRD-11 (xem dòng slideshow trong sổ), FIX-06 (WebKit, NVDA/VoiceOver, Lighthouse, đo lại trần JS tổng `menu-drawer.js`).
- PRD-08 product-card XONG-NỢ-KIỂM, merge dev @5db000a (chuỗi 917eb2e..dd3f1d6 + docs 60037dc); báo cáo docs/reports/product-card.md (máy lead); nợ: dữ liệu mẫu hết hàng/rating/≥6 ảnh/"+N", WebKit; CHỜ NGƯỜI: editor, NVDA/VO; quy ước nơi gọi thẻ: eager 4 thẻ đầu, fetchpriority high thẻ 1 (PRD-16 theo); quick add chờ cart-drawer refresh rồi mới mở (B sửa cart-drawer xét ở PRD-14). ĐANG LÀM: PRD-08b product-card-swatch (docs/plans/product-card-swatch.md, docs/tasks/product-card-swatch.md): T01 @1027943, T02 @6ddac48 (trần CSS 10.650 B, Biên bản 12-10), T03 @4c276e1, T04 @ed9e9e9 XONG; kế T06 perf-auditor, rồi T07 (LƯU Ý target-size), C2, merge dev; sau đó PRD-14. Theme dev cổng 9239, agent dùng storefront cần env STORE_PASSWORD.
- PRD-08b product-card-swatch XONG-NỢ-KIỂM, merge dev @6522654; báo cáo docs/reports/product-card-swatch.md (máy lead); CHỜ NGƯỜI: NVDA/VO (kịch bản docs/reports/product-card-swatch-t07-pr.md), designer (kiểu đã chọn, ô tròn vs 16×24, thẻ +4/+6 px do tiêu đề 24 px). Việc kế: PRD-14 quick-view (cần link Figma + bàn luận chốt). Luật mới 12-10: CLAUDE §13 "Axe partially obscured do kịch bản đo".
- Luật mới 2026-12-06: triết lý `CLAUDE.md` §0; merge vào `dev` tự động khi block xong; git-branch-manager phải đọc Biên bản và chép nguyên văn mã AC; sau switch/merge chạy `tools/qa/theme-dev-resync.cjs`; 2026-12-10: đo sau tương tác gọi `settle()` của `tools/qa/preview.cjs` trước axe/computed/ảnh (§13); sổ và quy trình có trong git (mục 3).
## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md` (§0, §3, §9, §11–13), file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
