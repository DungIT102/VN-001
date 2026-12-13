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
## 4. Trạng thái hiện tại (lead THAY tại chỗ; cập nhật 2026-12-13)
- **Việc kế tiếp:** (1) PRD-17 pre-order product page ĐÃ CHỐT 12-12 (phương án A, `docs/plans/pre-order-product.md`; spec `docs/specs/pre-order-product.md`, ảnh `C:/Users/Le Dung/Desktop/sources/pre-order-*.png`); thứ tự 17r → **17a gallery/zoom (KẾ, cần task-planner)** → 17b info/variant → 17c buy buttons → 17d related ("pre-order" chỉ là tên trang chi tiết, KHÔNG có trạng thái pre-order). 17r XONG-NỢ-KIỂM @c1e6337. 12-12/13 XONG không nợ: FIX-17 carousel @ad0b087; FIX-18 nhường 1 frame trước mở cart drawer (long task Add −21–25%) @b2f37ee; FIX-19 trình đọc màn hình báo "Added to cart. Your cart has N items." sau Add (refresh lỗi → im lặng, người dùng ok 12-13) @74b836b — NVDA/VO CHỜ NGƯỜI (3 bước trong `docs/plans/fix-cart-added-announce.md` / báo cáo). Mở quick view ~165–196 ms vẫn còn → `docs/refactor-backlog.md`. Theme A/B 192388989224 chứa dev@d06b200. Luật CLAUDE §1: ngân sách JS = JS nạp lúc tải ≤ 16 KB gzip (lười ghi riêng). (2) doc-writer lô FIX-15+16 còn tồn. (3) Yêu cầu dài hạn 12-12: đợt đọc lại + refactor toàn bộ CHỈ khi người dùng ra lệnh; ứng viên ghi `docs/refactor-backlog.md`. PDP: "Buy it now" = `payment_button`. `.shopifyignore` (bỏ *.tmp.* của công cụ ghi atomic) có trong git từ 12-13.
- 12-12: FIX-15 (chọn sẵn swatch theo ảnh) rồi FIX-16 THAY logic (người dùng): thẻ ≥ 2 màu chọn sẵn màu biến thể mặc định (khớp lưới size), 1 màu không viền; Biên bản `docs/plans/product-card-hover.md`. Hook `.claude/hooks/git-guard.mjs` nay chặn `sed -i`/`perl -i` (lỗi lặp theme dev 500). Theme dev chạy lại bằng tác vụ nền mới (cổng 9239).
- Nhánh nền `dev` (FIX-16 merge, xem `git log`; trước đó FIX-14 @fd0e0d7, FIX-13 @94b9143). theme check 0 error (6 warning cũ). FIX-13/14 (CSS thẻ sản phẩm: lưới size cách mép 12px, 5 ô đều cao 32px, nút bỏ viền → shadow-sm, swatch chỉ viền khi chọn, size hết hàng mờ) XONG, không nợ; Biên bản trong `docs/plans/product-card-hover.md`. Dữ liệu thử 12-11 trên store: 6 sp tag `qa-test` + `/collections/qa-test` (tạo/xóa: `node tools/qa/qa-products.mjs`; cần `shopify store auth`); XÓA trước dev → staging (cũng lọt smart collection best-sellers).
- PRD-14 quick-view XONG-NỢ-KIỂM (merge @22fe035): 12-11 đã trả AC-T02a-N1 ca hết hàng; còn AC-T02a-N1 ca 3 (không có dữ liệu tổ hợp thiếu biến thể), AC-T03a-N3, AC-T07-A2 NVDA/VO, theme editor thật.
- PRD-08c product-card-hover XONG-NỢ-KIỂM (merge @fa51f81): 12-11 đã trả AC-T01b-N1, AC-T02a-N1, AC-T02b-N2, AC-T02b-A1, >250 biến thể; AC-T06-P3 (hover CPU ×4, 4–5 long task 50–83 ms) người dùng chấp nhận nợ (A); còn AC-T07-A2 NVDA/VO, editor thật, Firefox/WebKit cảm ứng, scheme khác. Lighthouse desktop /collections/all noplat Perf 100 (KEEP_STORAGE=1 sửa lỗi lặp, chờ xác nhận lần 2).
- FIX-12 stylesheet-comments XONG (merge @380ed32): chú thích CSS chuyển ra `{% comment %}` trên thẻ stylesheet (luật mới CLAUDE §3), styles.css −43,9% truyền tải. Mục tiêu Perf mới (CLAUDE §1, 12-11): tính trên phần theme (Lighthouse chặn script Shopify, env BLOCK của tools/qa/lighthouse-store.mjs); riêng theme mobile home 98 / collection 98; gần store thật home ~88 / collection ~92 (tham khảo). Chưa có templates/product.json. Việc kế: mốc template trả nợ kiểm các block.
- PRD-16 XONG-NỢ-KIỂM: nợ dữ liệu store (filter list/swatch, collection rỗng, giá trị count 0), NVDA/VO CHỜ NGƯỜI; chuyển PRD-08: TBT mobile 188–257 ms, 48 thẻ script lặp mỗi thẻ; LCP banner all-dresses sát 2,5 s. Báo cáo docs/reports/main-collection.md (máy lead).
- PRD-15/13/08/08b XONG-NỢ-KIỂM: chờ NVDA/VO, designer (D1–D7 PRD-15, D1–D14 PRD-16), FR-CB-1, FR-MC-1 (`docs/foundation-requests.md`).
- Chờ người dùng: FIX-07 header trong suốt (DỪNG-CHỜ-NGƯỜI); FR-FIX06-1 (`info`/default của `type_menu_uppercase`) và các FR khác trong `docs/foundation-requests.md` (chủ dự án). FIX-08 (scrollY về 0) đã HỦY: là bẫy đo, ghi ở `CLAUDE.md` §13.
- Nợ kiểm dồn mốc template (trước `dev` → `staging`): PRD-11 (xem dòng slideshow trong sổ), FIX-06 (WebKit, NVDA/VoiceOver, Lighthouse, đo lại trần JS tổng `menu-drawer.js`).
- Theme dev: `export STORE_PASSWORD=…` TRƯỚC rồi chạy lệnh; prompt subagent dùng storefront phải chứa giá trị (shell con không kế thừa biến), không ghi vào file.
- Luật mới 2026-12-06: triết lý `CLAUDE.md` §0; merge vào `dev` tự động khi block xong; git-branch-manager phải đọc Biên bản và chép nguyên văn mã AC; sau switch/merge chạy `tools/qa/theme-dev-resync.cjs`; 2026-12-10: đo sau tương tác gọi `settle()` của `tools/qa/preview.cjs` trước axe/computed/ảnh (§13); sổ và quy trình có trong git (mục 3); 2026-12-11: code sạch/module hóa/phân tách trách nhiệm `CLAUDE.md` §0.5 (kế hoạch mục 6b, AC R §0.5 mỗi task builder, code-reviewer mục C2).
## 5. Bắt đầu phiên đầu tiên
1. Đọc `CLAUDE.md` (§0, §3, §9, §11–13), file này, rồi `docs/progress.md` (mục "Quyền đã cấp", "Lỗi lặp", bảng block, dòng "Điểm dừng").
2. Đối chiếu `git branch --show-current` và `git status --short` với "Điểm dừng"; lệch thì hỏi người dùng, không đoán.
3. Nói với Claude Code: "Tiếp tục" — lead làm tiếp từ task đầu tiên chưa XONG.
4. Quyền ghi "cả dự án" trong `docs/progress.md` đã được người dùng cấp, không hỏi lại; quyền "chỉ phiên này" thì hỏi lại.

## 6. Tài liệu tra cứu
`docs/specs/`, `docs/plans/` (Biên bản chốt: vì sao chọn), `docs/tasks/` (AC từng task), `docs/<tên-file>.md` (tài liệu từng file theme), `docs/impact-map.md` (file dùng chung ảnh hưởng đâu), `docs/foundation-requests.md` (việc nền tảng chờ chủ dự án), `docs/design-system/*.csv` (token và theme setting, nguồn sự thật).
