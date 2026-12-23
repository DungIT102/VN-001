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
- theme check 0 lỗi, 5 cảnh báo cũ. `dev` đã có PRD-19, FIX-37, FIX-38, mô tả sản phẩm và **giỏ hàng G1** (PRD-20a), mã giảm giá + sau khi thêm (PRD-20b, merge cuối 12-23, xem `git log dev`), đều XONG-NỢ-KIỂM.
- **TIẾP TỤC TỪ ĐÂY (12-24):** đứng ở nhánh `feat/PRD-22-collection-facets-t01-02-frame-style` (khung và giao diện bộ lọc, XONG-NỢ-KIỂM, chưa merge). `dev` đã có PRD-21a, FIX-42/43/44. Thứ tự: (1) trả nợ T01-02 (a11y-auditor, design-fidelity-qa); (2) code-reviewer rà JS nháp ở `../VN-003-collection/assets/collection-facets*.js`, quyết có tách `facet-price.js`; (3) chép 03a, 03b vào thư mục chính, kiểm trang thật, rồi 04, 06, 07, C2, merge; (4) FIX-45 `docs/plans/fix-cart-page-icon.md`; (5) PRD-20c `docs/tasks/cart-tools-c.md`, bắt đầu bằng t00 gỡ ô mã giảm giá. Chi tiết, nợ: hàng PRD-22 trong `docs/progress.md`.
- **Hạn mức:** Sonnet hết hạn mức tuần, có lại 18:00 27-12. Theme dev và gzip-proxy ĐÃ TẮT cuối phiên 12-24: bật lại, so JSON store với máy trước.
- **Việc nhỏ còn treo:** xóa hai khối Custom Liquid thử (Cart page, Cart drawer) trong theme editor; rút gọn `CLAUDE.md` (sau PRD-22) và `docs/progress.md` về ≤ 15 KB; `sections/qa-facet-filters.liquid` còn truyền `show_sort` (cảnh báo theme check, file thử).
- **VIỆC KẾ, theo thứ tự, đều ĐÃ CHỐT:** (FIX-41 iPhone phóng to ô nhập đã xong, chờ người dùng thử iPhone) (FIX-40 SEC-05 đã xong: setting rich text in qua `safe-rich-text`, chờ người dùng gõ thử trong theme editor) **PRD-21a** khối ứng dụng (`docs/plans/app-blocks.md`) → PRD-20c, 20d (`docs/plans/cart-tools.md`) → trang chủ H1–H4 (`docs/plans/reference-home-cart.md`). Rà bảo mật lượt đầu XONG (`docs/security-audit.md`), đã sửa SEC-02, 03, 04 (FIX-39).
- **Thứ tự người dùng chốt:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`) → test, sửa cho chuẩn → refactor toàn bộ, CHỈ khi người dùng ra lệnh.
- **Subagent mới `security-engineer`** (2026-12-23): bảo mật front end, tri thức ở `.claude/knowledge/security.md`; tham gia đợt refactor; đã chạy security-pass-1.
- **Sổ bài học** (người dùng yêu cầu 2026-12-23): `.claude/knowledge/lessons.md`, lỗi theme đã gặp kèm luật và cách rà; mọi subagent viết, kiểm code đọc phần của mình; đợt refactor phải rà hết mục `CHƯA RÀ`.
- **Chuẩn đặt tên** CLAUDE §5.1: file mới theo ngay (`node tools/qa/naming.cjs check …`), từ mơ hồ tra `docs/naming-glossary.md`.
- **Store dev đã đặt (người dùng duyệt 2026-12-23):** 4 setting Cart, sản phẩm mốc `free-shipping-threshold-international`, phí ship VN 30.000₫ (miễn phí từ 2,5 triệu) và quốc tế 520.000₫ (miễn phí từ 5 triệu). Chờ: cổng thanh toán có nút ví.
- **CHỜ NGƯỜI:** iPhone, NVDA/VoiceOver, theme editor, menu 3 cấp, nghe video có cần phụ đề, banner cookie trên store thật. Nợ từng block: `docs/progress.md`.
- LCP mobile trang sản phẩm 2,57–2,64 s: xử lý ở đợt refactor, trước đó chỉ cấm làm chậm thêm.
- **Trước `dev` → `staging`:** xóa dữ liệu `qa-test`, giảm giá "QA product discount", mã `QA-ORDER` (20.000₫ cho cả đơn), mã `QA-ORDER-2` (10.000₫), gói định kỳ "QA subscription", theme UNPUBLISHED #193039761704.
- Theme dev 193003979048, cổng 9239: lead tự tắt trước mỗi merge rồi bật lại, không phải hỏi (người dùng cho phép 2026-12-23). Thay đổi chưa commit ở `config/settings_data.json`, `sections/*-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/*.json` là của người dùng: để nguyên.
- Metafield không đi theo theme: `docs/_product-variant-picker-liquid.md` mục 2.2. Thử form liên hệ phải dùng domain thật + `preview_theme_id`.
- Lịch sử: `docs/reports/progress-history-2026-12-23.md` (chỉ có trên máy lead), `git log -- docs/handoff.md`.

## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md` (§0, §3, §9, §11–13), file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
