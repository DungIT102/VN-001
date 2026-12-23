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
- theme check 0 lỗi, 5 cảnh báo cũ. PRD-19, FIX-37 đã ở `dev`. **FIX-38** (video khuất không còn nhận focus) và **mô tả sản phẩm** (F08) XONG-NỢ-KIỂM.
- **VIỆC KẾ: giỏ hàng G1** `cart-essentials` (PRD-20a): `docs/plans/cart-essentials.md`, `docs/tasks/cart-essentials.md` đã duyệt; bắt đầu từ T01-02a. Sau đó G2, rồi trang chủ H1–H4 theo `docs/plans/reference-home-cart.md` (đã chốt, 11 section mới).
- **Thứ tự người dùng chốt:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`) → test, sửa cho chuẩn → refactor toàn bộ, CHỈ khi người dùng ra lệnh.
- **Chuẩn đặt tên** CLAUDE §5.1: file mới theo ngay (`node tools/qa/naming.cjs check …`), từ mơ hồ tra `docs/naming-glossary.md`.
- **Chờ người dùng trên store:** setting Cart (thanh miễn phí vận chuyển, gợi ý giỏ trống); 2 giảm giá tự động, 1 gói định kỳ, 1 cổng ví.
- **CHỜ NGƯỜI:** iPhone, NVDA/VoiceOver, theme editor, menu 3 cấp, nghe video có cần phụ đề, banner cookie trên store thật. Nợ từng block: `docs/progress.md`.
- LCP mobile trang sản phẩm 2,57–2,64 s: xử lý ở đợt refactor, trước đó chỉ cấm làm chậm thêm.
- **Trước `dev` → `staging`:** xóa dữ liệu `qa-test`, theme UNPUBLISHED #193039761704.
- Theme dev 193003979048, cổng 9239: TẮT trước mỗi merge, hỏi người dùng mỗi lần. Thay đổi chưa commit ở `config/settings_data.json`, `sections/*-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/*.json` là của người dùng: để nguyên.
- Metafield không đi theo theme: `docs/_product-variant-picker-liquid.md` mục 2.2. Thử form liên hệ phải dùng domain thật + `preview_theme_id`.
- Lịch sử: `docs/reports/progress-history-2026-12-23.md` (chỉ có trên máy lead), `git log -- docs/handoff.md`.

## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md` (§0, §3, §9, §11–13), file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
