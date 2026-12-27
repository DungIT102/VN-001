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
## 4. Trạng thái hiện tại (lead THAY tại chỗ; cập nhật 2026-12-27 08:27)
- theme check 0 lỗi, 6 cảnh báo cũ. `dev` đã có PRD-19, 20a, 20b, 21a, **PRD-22 (lọc, sắp xếp collection)**, FIX-37 đến FIX-45, đều XONG-NỢ-KIỂM (`git log dev`).
- **PHẠM VI (người dùng 2026-12-25):** chỉ làm home, collection, product, cart. Section, block cần trang khác (blog, bài viết, 404, liên hệ…) TẠM NGƯNG, không tự mở lại. Tối 25-12 người dùng mở lại và CHỐT riêng 404, about, contact, FAQ, trang chính sách (PRD-31, docs/plans/store-pages.md; xây sau PRD-28, 29, 30).
- **TIẾP TỤC TỪ ĐÂY (2026-12-27 08:27):** đứng ở `dev`; việc làm trước và 4 câu chờ người dùng: dòng ĐIỂM DỪNG ở `docs/progress.md`. Theme dev và proxy đang tắt, Shopify CLI cần đăng nhập lại. Đã merge FIX-69, 4 block nối 14 Theme settings, FIX-70, FIX-71, FIX-73, FIX-74 (nợ: NVDA/VoiceOver, máy thật). Việc còn lại đều chờ người dùng, xem bảng Hàng đợi ở `docs/progress.md`: header tràn ở 401 px, FIX-72 (dùng bản nháp hay giữ nợ), 2 trang chính sách, sản phẩm thử cho E24.
- **Điều phối (người dùng duyệt 2026-12-26):** tối đa 3 luồng, một luồng dùng cửa hàng, một luồng git; `tools/qa/streams.cjs` (claim, release, next) giữ hàng đợi; `docs/plans/stream-dispatch.md`.
- **Bật lại môi trường:** so JSON store với máy trước (quyền ở `docs/progress.md`); `node tools/qa/theme-dev-start.cjs` (cổng 9239; mật khẩu qua env `STORE_PASSWORD`, `SHOPIFY_FLAG_STORE_PASSWORD`, hỏi người dùng); từ `tools/` `H2=1 node qa/gzip-proxy.mjs 9242`. Shopify nhận file bình thường từ 25-12 18:07 (đợt chặn trước đó: `docs/reports/handoff-2026-12-26-truoc-khi-rut.md`).
- **Code ở hai thư mục:** thư mục chính (còn sổ, luật, `tools/qa/` và 12 file của người dùng chưa commit) và `../VN-003-product` (PRD-30, PRD-31). Không xóa, không git clean.
- **Luật mới 2026-12-25 (người dùng yêu cầu):** design hoặc ảnh phải qua bước đối chiếu thành phần có sẵn (figma-spec-analyst mục 13, architecture.md); section có JS viết bằng custom element light DOM (`.claude/knowledge/custom-elements.md`); luồng song song đăng ký bằng `tools/qa/streams.cjs`.
- **Luật chia 4 lớp (người dùng duyệt 2026-12-26):** `CLAUDE.md` chỉ còn phần luôn nạp; luật theo loại việc ở `.claude/knowledge/rules/`; `node tools/qa/brief.cjs` in gói luật + bài học + AC cho từng lượt giao. Sửa luật xong: `agents-lint.cjs` và `brief.cjs check` ra FAIL=0. Chi tiết: `docs/plans/rules-layers.md`.
- `.claude/knowledge/testing.md`: luật mở trang thật và đo, tách khỏi `CLAUDE.md` 2026-12-25; điều phối, đường nhanh, nợ kiểm, ngân sách CSS nằm ở `.claude/knowledge/workflow.md`.
- **NỐI CHROME: 12-24 18:52 ĐÃ NỐI ĐƯỢC trong phiên mới, KHÔNG cần sửa registry.** Chỉ đọc phần sau nếu mất nối lại. Chẩn đoán 18:42: tiện ích nối vào cầu nối của Claude Desktop (`chrome-native-host.exe` trong `Packages\Claude_…`), kể cả khi Claude Desktop ĐÃ tắt và Chrome đã mở lại. Đề xuất, CHƯA được người dùng đồng ý, chưa thử: `reg export` rồi `reg delete` khóa `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.anthropic.claude_browser_extension`, mở lại Chrome, `/chrome`; thử app xong thì khôi phục từ file `.reg`. Người dùng đồng ý mới làm. Kiểm đang nối vào đâu: xem tiến trình `chrome-native-host` thuộc thư mục nào.
- **Chưa nối Chrome thì không dừng việc** (người dùng 12-24): ghi ca cần theme editor vào `docs/tasks/editor-debts.md` (E22–E26 đã có sẵn cho FIX-53, 54, 51, 49, 20d), làm tiếp; nối được Chrome thì thử hết hàng còn trống.
- **Theme editor thật (12-24):** đã đi hết E1–E21 bằng Chrome, không Save, mọi thay đổi thử đã Undo (`docs/tasks/editor-debts.md`). Tìm ra FIX-52 (chọn slide không nhảy), FIX-53, ảnh không theo màu (FIX-54). Fixture của `outfits` cất ở `tools/qa/.state/parked/`, trả lại `templates/` sau khi merge.
- **SAU KHI KHỞI ĐỘNG LẠI MÁY (12-24, người dùng reset máy):** (1) bật theme dev: xóa `.lock`, đổi tên `.json` trong `.shopify/dev/` (điều kiện ở "Quyền đã cấp"), đủ cờ `--theme 193003979048 --theme-editor-sync --reconciliation-strategy=keep-local --port 9239 --ignore "templates/index.qa-slideshow*.json"`; (2) proxy WebKit: từ `tools/` `H2=1 node qa/gzip-proxy.mjs 9242`; (3) mật khẩu qua env `STORE_PASSWORD`, `SHOPIFY_FLAG_STORE_PASSWORD`, hỏi người dùng nếu chưa có; (4) so 12 file của người dùng với `tools/qa/.state/resume-20261224/sha1.json` (bản sao lưu ở `user/` cạnh đó); (5) trang thử H3: `/?view=qa-home-h3-outfits`. File tạm của H3 ở `resume-20261224/h3/`.
- **Mô hình vận hành (người dùng "ok" 2026-12-26):** `docs/plans/operating-model.md`; bước 1 đã vào luật (opus + high cho theme-lead, figma-spec-analyst, task-planner, refactor; task-planner chế độ C cho refactor; cỡ việc S, M, L). Bước 2 xong: `theme-lead.md` chỉ giữ phần dùng mỗi lượt, phần theo lúc ở `.claude/knowledge/lead-*.md`; sổ còn 13 KB; `.claude/settings.json` đặt `theme-lead` làm agent mặc định (cần phiên thường: `claude --agent <tên>` hoặc bỏ dòng `agent`). Bản gốc nguyên văn: `docs/reports/theme-lead-full-20261226.md`, `docs/reports/progress-history-2026-12-26.md` (chỉ trên máy lead).
- **Việc nhỏ còn treo:** xóa hai khối Custom Liquid thử (Cart page, Cart drawer) trong theme editor; `sections/qa-facet-filters.liquid` còn truyền `show_sort` (cảnh báo theme check, file thử).
- **CHỜ người dùng thử:** ô nhập trên iPhone (FIX-41); chữ định dạng trong theme editor (FIX-40). Rà bảo mật lượt đầu XONG (`docs/security-audit.md`).
- **Thứ tự người dùng chốt:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`) → test, sửa cho chuẩn → refactor toàn bộ, CHỈ khi người dùng ra lệnh.
- **Subagent mới `security-engineer`** (2026-12-23): bảo mật front end, tri thức ở `.claude/knowledge/security.md`; tham gia đợt refactor; đã chạy security-pass-1.
- **Sổ bài học** (người dùng yêu cầu 2026-12-23): `.claude/knowledge/lessons.md`, lỗi theme đã gặp kèm luật và cách rà; mọi subagent viết, kiểm code đọc phần của mình; đợt refactor phải rà hết mục `CHƯA RÀ`.
- **Chuẩn đặt tên** CLAUDE §5.1: file mới theo ngay (`node tools/qa/naming.cjs check …`), từ mơ hồ tra `docs/naming-glossary.md`.
- **Store dev đã đặt (người dùng duyệt 2026-12-23):** 4 setting Cart, sản phẩm mốc `free-shipping-threshold-international`, phí ship VN 30.000₫ (miễn phí từ 2,5 triệu) và quốc tế 520.000₫ (miễn phí từ 5 triệu). Chờ: cổng thanh toán có nút ví.
- **CHỜ NGƯỜI:** iPhone, NVDA/VoiceOver, theme editor, menu 3 cấp, nghe video có cần phụ đề, banner cookie trên store thật. Nợ từng block: `docs/progress.md`.
- LCP mobile trang sản phẩm 2,57–2,64 s: xử lý ở đợt refactor, trước đó chỉ cấm làm chậm thêm.
- **App Shopify Subscriptions** đã cài trên store dev (12-24, người dùng đồng ý) để thử khối app; tìm ra FIX-50 (`docs/plans/fix-app-selling-plan.md`).
- **Trước `dev` → `staging`:** gỡ app Shopify Subscriptions; xóa dữ liệu `qa-test`, bộ sưu tập `qa-empty`, giảm giá "QA product discount", mã `QA-ORDER` (20.000₫ cho cả đơn), mã `QA-ORDER-2` (10.000₫), gói định kỳ "QA subscription", trang mẫu About us, FAQs (lead tạo 12-26, chữ mẫu), hai chính sách mẫu Terms of service và Shipping policy PHẢI thay bằng bản thật, theme UNPUBLISHED #193039761704.
- Theme dev 193003979048, cổng 9239: lead tự tắt trước mỗi merge rồi bật lại, không phải hỏi (người dùng cho phép 2026-12-23). Thay đổi chưa commit ở `config/settings_data.json`, `sections/*-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/*.json` là của người dùng: để nguyên.
- Metafield không đi theo theme: `docs/_product-variant-picker-liquid.md` mục 2.2. Thử form liên hệ phải dùng domain thật + `preview_theme_id`.
- Lịch sử: `docs/reports/progress-history-2026-12-23.md` (chỉ có trên máy lead), `git log -- docs/handoff.md`.

## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md`, `.claude/knowledge/rules/lead.md`, file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
