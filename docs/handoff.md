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
## 4. Trạng thái hiện tại (lead THAY tại chỗ; cập nhật 2026-12-23)
- `dev` @b6bb87b (chưa kể commit handoff). theme check 0 lỗi, 5 cảnh báo cũ. Không có việc dở trong code.
- **PRD-19 `product-page-plus` XONG-NỢ-KIỂM**, đủ 5 đợt a–e đã merge (`docs/plans/product-page-plus.md`). 19d: hàng video "See it in action", "Style it with", thanh mua dính.
- **FIX-37 giá theo đơn vị XONG-NỢ-KIỂM 12-23** (Theme Store mục 8). 19e: tab gợi ý / đã xem, section "Shop more"; ngoại lệ tải ảnh ghi ở CLAUDE §7. **VIỆC KẾ:** không còn đợt xây nào đang mở; chờ người dùng chọn việc.
- **LCP mobile:** trang sản phẩm thử 2,57 s, có đủ 19d 2,64 s; cổng 2,5 s xử lý ở đợt refactor toàn bộ. Trước đó chỉ cấm làm chậm thêm quá nhiễu đo.
- **Đợt refactor toàn bộ CHƯA mở**, chỉ người dùng mở. Subagent `refactor` đã chạy thử; ứng viên ở `docs/refactor-backlog.md`.
- **CHỜ NGƯỜI:** iPhone thật, NVDA/VoiceOver, theme editor; menu 3 cấp; nghe 5 video `Video-inaction` xem có cần phụ đề; banner cookie trên store thật. Nợ từng block: bảng trong `docs/progress.md`.
- **Trước `dev` → `staging`:** xóa sản phẩm và dữ liệu `qa-test`, theme UNPUBLISHED #193039761704.
- Theme dev 193003979048, cổng 9239, người dùng tự bật/tắt; TẮT trước mỗi merge. Thay đổi chưa commit ở `config/settings_data.json`, `sections/*-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/*.json` là của người dùng: để nguyên.
- Metafield không đi theo theme: định nghĩa và cách nhập ở `docs/_product-variant-picker-liquid.md` mục 2.2. Thử form liên hệ phải dùng domain thật + `preview_theme_id`.
- Trạng thái cũ hơn: `docs/reports/progress-history-2026-12-23.md` (chỉ có trên máy lead) và `git log -- docs/handoff.md`.

## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md` (§0, §3, §9, §11–13), file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
