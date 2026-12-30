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
## 4. Trạng thái hiện tại (≤ 15 dòng, chỉ TRỎ tới nơi giữ trạng thái; rút 2026-12-28)
> Bản đầy đủ trước khi rút, nguyên văn: `docs/reports/handoff-2026-12-28-truoc-khi-rut.md` (chỉ có trên máy lead).
- **Đang làm gì, dừng ở đâu, làm gì tiếp:** `docs/queue.md`. Kết quả từng AC: cuối Lịch sử của file trong `docs/tasks/`.
- **Quyền đã cấp, lỗi lặp, trạng thái từng block, dữ liệu thử phải xóa:** `docs/progress.md`.
- **Phạm vi và thứ tự người dùng chốt:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`) → test, sửa → refactor CHỈ khi người dùng ra lệnh.
- **Đã chốt 27-12, không hỏi lại:** FIX-80 câu lỗi trong thanh dính (+341 B CSS) · FIX-81 H2 · FIX-82 tự nhận theo cấu trúc, tên ≤ 8 ký tự, ô 56 px (+860 B) · FIX-83 câu lỗi dưới ảnh (+227 B) · PRD-36 chỉ tải khi mở ngăn, lỗi về sau khi đóng ngăn vẫn được đọc.
- **Bật môi trường:** so JSON store với máy (`tools/qa/.state/resume-20261228/cmp-store.cjs <thư mục đã kéo về>`), rồi trong Bash: `powershell.exe -NoProfile -Command '$env:STORE_PASSWORD=[Environment]::GetEnvironmentVariable("STORE_PASSWORD","User"); node tools/qa/theme-dev-start.cjs --urls "/,/search?q=qa,/collections/all"'`. Proxy WebKit, Lighthouse: từ `tools/` `H2=1 node qa/gzip-proxy.mjs 9242`. "PID còn sống": xem PID là gì trước.
- **PRD-37 (29-12):** trang chủ và góp ý vòng 2 đến 4 đã lên theme review 193390805288 (chưa publish), nợ kiểm ở `docs/tasks/home-feedback-4.md`. **Vòng 5 và tải sẵn đang dở, chưa commit, chưa lên `dev-test`:** đọc `docs/plans/round5-remaining.md`. Nháp `../VN-003-home10` CÒN code chưa ghép (S03, V03, P01, P03): KHÔNG xóa.
- **Hai thư mục nháp cũ, KHÔNG xóa, không git clean:** `../VN-003-blog` (FIX-79 đến 83, PRD-33, 34, 36) và `../VN-003-product` (đã merge). Bản sao: `tools/qa/.state/resume-20261228/draft/`.
- **File của người dùng, để nguyên:** `config/settings_data.json`, `sections/*-group.json`, `templates/*.json`, `snippets/header-nav.liquid`, `.vscode/`, `up-places-*.png`.
- **CHỜ NGƯỜI:** iPhone (FIX-41), NVDA/VoiceOver, chữ định dạng trong editor (FIX-40), menu 3 cấp, banner cookie trên store thật, nút ví (chưa có cổng thanh toán).
- **Trước `dev` → `staging`:** gỡ app Shopify Subscriptions; xóa dữ liệu `qa-test`, `qa-empty`, giảm giá "QA product discount", `QA-ORDER`, `QA-ORDER-2`, gói "QA subscription", trang mẫu About us, FAQs, theme #193039761704; thay hai chính sách mẫu bằng bản thật.
- **Việc nhỏ còn treo:** hai khối Custom Liquid thử (Cart page, Cart drawer); `sections/qa-facet-filters.liquid` còn truyền `show_sort`.
- **Chrome:** nối bằng `/chrome`; ca theme editor ở `docs/tasks/editor-debts.md`; chẩn đoán khi mất nối: bản đầy đủ, dòng "NỐI CHROME".
- Metafield không đi theo theme (`docs/_product-variant-picker-liquid.md` 2.2). Thử form liên hệ phải dùng domain thật + `preview_theme_id`.

## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md`, `.claude/knowledge/rules/lead.md`, file này, rồi `docs/queue.md` (điểm dừng, dở dang, hàng đợi) và `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block).
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
