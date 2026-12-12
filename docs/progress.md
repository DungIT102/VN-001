# Sổ tiến độ (có commit từ 2026-12-06 qua nhánh chore/handoff-<ngày>, CLAUDE.md §11)

## Môi trường kiểm thử (kiểm 2026-11-29)
| Công cụ | Trạng thái |
|---|---|
| Node / npm | v24.21.0 / 12.2.1 |
| Shopify CLI | 5.2.1 (kiểm 2026-12-07; Theme Check 4.1.0) · MCP 2026-12-07: shopify-dev-mcp Connected + learn_shopify_api OK; figma "Disabled for this project" (không cần: dự án dùng Sources/) |
| tools/ (`tools/package.json`) | lighthouse 13.6.0 · @playwright/test 1.65.1 · @axe-core/playwright 4.14.1 · esbuild 0.28.2 |
| Trình duyệt Playwright | chromium-1255 (159), firefox-1572, webkit-2388 |
| tools/qa/ | CÓ (lập 2026-11-29): preview, axe/a11y/focus/behavior/CLS/longtask/lighthouse cho dialog — xem tools/qa/README.md |
| MCP figma | Connected, `whoami` OK (dự án hiện dùng ảnh Sources/, không Figma) |
| MCP shopify-dev-mcp | Connected; `learn_shopify_api` OK; `validate_theme` chạy được (2026-11-29, phiên 2) |
| Preview | 2026-12-10: theme dev chạy nền `--theme 192303628584 --port 9239 --store-password "$STORE_PASSWORD"` (`export STORE_PASSWORD=…` TRƯỚC, không `VAR=x cmd "$VAR"`); /, /collections/* = 200 sau resync merge PRD-16. Proxy hay rơi /password → dùng `tools/qa/preview.cjs`. Editor: https://dev-somehow.myshopify.com/admin/themes/192303628584/editor?hr=9239 |
| theme check | `.theme-check.yml` bỏ qua Sources/, tools/, docs/ → 22 file 0 offense |

## Quyền đã cấp
(Quyền phạm vi hẹp của block đã XONG chuyển sang docs/reports/progress-history-2026-12-09.md, Grep "Quyền".)
| Quyền | Phạm vi | Ngày |
|---|---|---|
| Agent sửa `config/settings_schema.json`, `config/settings_data.json` (+ khóa locale schema) | CHỈ block product-card PRD-08: thêm card_secondary_image_hover, card_show_vendor, card_title_max_lines, card_show_rating; mở rộng option card_swatch_position (người dùng "ok"); settings_data: card_swatch_position=image_top_right, card_image_ratio=portrait_4_5 (người dùng "ok" 2026-12-09) | 2026-12-09 |
| Cài công cụ kiểm thử cục bộ vào `tools/` | cả dự án | (theo theme-lead.md) |
| Lead tự dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) KHI ĐỦ: PID trong bản ghi không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án (người dùng "ok") | 2026-12-04 |
| Chạy `shopify theme dev` nền (store dev-somehow, port 9239) | cả dự án | 2026-11-29 |
| Ghi nợ kiểm (CLAUDE.md 12.4) | cả dự án | 2026-11-29 |
| Tạo/xóa sản phẩm thử tag `qa-test` (+ collection `qa-test`) trên store dev-somehow (tools/qa/qa-products.mjs) | mốc template (PRD-08c, PRD-14) | 2026-12-11 · ĐÃ TẠO 6 sp + /collections/qa-test (sp qa lọt cả best-sellers) · kết quả trả nợ: progress-history-2026-12-11.md · XÓA trước dev→staging: `node qa/qa-products.mjs delete --store dev-somehow.myshopify.com` (từ tools/) |
| Agent xóa setting `card_quick_view_action` khỏi `config/settings_schema.json` + khóa locale schema đi kèm (chỉ phần này) | block quick-view PRD-14 (Task.03c) | 2026-12-11 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |

## Trạng thái repo (2026-12-06)
- `dev` @ad0b087 (2026-12-12: merge FIX-17; trước đó e1e0461 handoff 12-12b, c1e6337 PRD-17r). theme check 0 error (6 warning cũ). Điểm dừng chung: FIX-17 XONG → FIX perf quick-view mở + cart-drawer Add (CHỜ BÀN LUẬN/CHỐT) → 17a · chưa commit: progress, handoff, refactor-backlog, tools/qa README + carousel-controls-rects.cjs (gom handoff sau). Worktree baseline: KHÔNG mở trên `dev` (chặn switch dev, 12-12). Theme dev 192303628584 cổng 9239. Resync: MSYS_NO_PATHCONV=1 (Git Bash đổi "/,/cart" thành C:).
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- Lịch sử: docs/reports/progress-history-*.md.
- **Yêu cầu dài hạn của người dùng (2026-12-12): ĐỢT REFACTOR TOÀN BỘ.** Khi code đã ổn VÀ người dùng đã tự test thực tế, yêu cầu chỉnh sửa và xác nhận ổn hết, người dùng sẽ yêu cầu lead đọc lại toàn bộ code + logic và refactor tối ưu toàn theme. Lead CHỜ người dùng ra lệnh (không tự mở đợt này). Trong lúc làm, ghi ứng viên refactor (lặp code, P2 dời, module nên gộp/tách, setting thừa) vào `docs/refactor-backlog.md` ngay khi phát hiện, để đợt refactor có sẵn danh sách.

## Lỗi lặp (theme-lead.md: từ lần thứ 2 → phân tích, đề xuất, khắc phục)
| Dấu hiệu | Số lần | Nơi gặp | Nguyên nhân gốc | Giải pháp | Trạng thái |
|---|---|---|---|---|---|
| Theme dev log "Failed to delete file assets/<x>.js.tmp.<pid>.<hash> from remote theme" (file tạm của công cụ ghi atomic bị upload lên theme dev rồi xóa hụt) | 1 (≈10 file tạm, PRD-17r T03 js-builder, 09:03) | theme dev 192303628584 | công cụ Write/Edit ghi file tạm cạnh file đích; theme dev đồng bộ cả file tạm | chưa: local 0 file tạm, trang 200; file rác có thể còn trên theme dev (không được tham chiếu) | theo dõi; lần 2 → đề xuất `.shopifyignore` mẫu `*.tmp.*` |
| `stylesheet-comments.cjs` in `files=0 … loi=0` (ĐẠT giả) khi chạy từ `tools/` | 2 | PRD-17r T02 (code-reviewer, css-builder) | script quét theo thư mục hiện tại; AC task ghi "node qa/stylesheet-comments.cjs" cạnh lệnh css-size chạy từ tools/; script không báo lỗi khi 0 file | lead chạy lại từ gốc: 40 file 0 chú thích (ĐẠT thật); đề xuất: script tự định vị gốc theme theo vị trí file + exit 1 khi files=0; sửa câu AC trong task | người dùng "ok" 12-12: câu AC T02-P1 đã sửa (lead, ghi chú lịch sử); script đã sửa 12-12 (SC1–SC4 ĐẠT: tự định vị gốc / `--root`, 0 file → exit 1) | ĐÃ KHẮC PHỤC, theo dõi |
| Axe báo vi phạm giả do kịch bản đo (fade chưa xong; phần tử dưới header dính/ngoài viewport) | 3 | PRD-08b T01, T03, T07 | script đo ngay sau tương tác / chèn-gỡ phần tử phụ sau focus | settle() (12-10) + luật đo lại ở vị trí nghỉ CLAUDE §13 (12-10) | đã khắc phục, theo dõi |
| Agent kiểm hết 30 lượt KHÔNG báo cáo dù môi trường tốt (functional-qa PRD-11 T03, 2026-12-… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| tools/qa/preset-dupes.cjs không tồn tại (MODULE_NOT_FOUND) dù code-reviewer.md:23 và liqui… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Storefront 429 với Playwright (`/cart/*.js`), agent thăm dò đến hết 30 lượt… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Proxy 9239 mất phiên mật khẩu (302 /password) / agent thiếu STORE_PASSWORD | 6 | PRD-13 T06, PRD-14 T03a | shell subagent không kế thừa biến | prompt chứa giá trị mật khẩu (không ghi file); lead curl trước mỗi lượt | theo dõi · chi tiết progress-history-2026-12-11.md |
| Preview online chặn Playwright (429 request đầu, 403) | 6 | PRD-14 T02a/T02b/T03a/T06; PRD-08c T06 (12-11: 403 liên tục từ lượt B#6, chỉ 6A/5B hợp lệ) | chống bot của storefront online | agent không gọi preview online; kiểm tay hoặc nợ kiểm | 12-11 người dùng ok: lighthouse-ab.mjs PACE_MS 30 s + ABORT_AFTER 2 + START (chạy tiếp, gộp) — theo dõi |
| Lighthouse desktop `/collections/all` ERRORED_DOCUMENT_REQUEST lượt 2–3 (lượt 1 đạt) | 2 | mốc template đo nền + chẩn đoán 12-11 | chưa rõ; mobile cùng trang 5/5 không lỗi → nghi khác biệt cấu hình desktop (storage reset/cookie mật khẩu) | đề xuất: thử 1 lần với disableStorageReset hoặc đăng nhập lại mỗi lượt | ĐÃ SỬA, CHỜ XÁC NHẬN LẦN 2 (12-11: KEEP_STORAGE=1 + đăng nhập lại → 5/5 hợp lệ) |
| Theme dev 500 mọi trang "Failed to upload sections/sedXXXX" | 3 (lần 3: FIX-15 liquid-builder, snippets/sedMp67m8, 12-11; phải kill+khởi động lại theme dev) | sau css-builder/liquid-builder | builder dùng sed -i trong thư mục theme | lead probe trang + grep log Failed; khởi động lại theme dev; hook git-guard.mjs chặn sed/perl -i (người dùng ok 12-12, test 9/9) | ĐÃ KHẮC PHỤC 12-12, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Mô tả PR sai (trailer, tick ô chưa có số liệu, Rủi ro hồi quy lấy từ Biên bản) | 3 (lần 3: PRD-17r t02 tick ô trình đọc màn hình chưa chạy) | PRD-08b, PRD-14 T03a, PRD-17r t02 | git-branch-manager đọc Biên bản thay vì diff | prompt ghi rõ "Rủi ro hồi quy chỉ mô tả từ git diff của commit" | đang áp dụng · chi tiết progress-history-2026-12-11.md |
| Mô tả PR: git-branch-manager "chưa đọc Biên bản" dù lead đưa đường dẫn; mã AC rút sai (`AC… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Sau switch/merge: group/template upload TRƯỚC section mới → "does not refer to an existing… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Theme dev khởi động lỗi "Another `shopify theme dev` is already running" — bản ghi `.shopi… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Theme dev trả 401 {"error":"unauthorized"} mọi trang (/cart.js vẫn 200), log không lỗi, sau ~15 phút chạy | 1 | PRD-16 T02b P2 (2026-12-10 21:16) | chưa rõ (nghi token CLI/phiên storefront hết hạn) | khởi động lại theme dev; lead probe trang (không chỉ /cart.js) trước mỗi lượt | theo dõi; lần 2 → phân tích |
| Dừng tác vụ Bash nền không tắt theme dev (node con giữ cổng) | 2 | khởi động lại theme dev | Bash nền chỉ là vỏ | kiểm `netstat -ano` cổng 9239, taskkill đúng PID (cần quyền) | đã ghi theme-lead.md |
| doc-writer hết 25 lượt KHÔNG báo cáo | 1 | PRD-14 C2 | giao 11 file một lượt | C2 ≤ 5 file mỗi lượt, ghi trần lượt trong prompt | đang áp dụng · chi tiết progress-history-2026-12-11.md |
| Script tools/qa/preset-dupes.cjs được agent file tham chiếu nhưng chưa có | 2 | AC Preset trùng default | agent file nhắc công cụ chưa tạo | lead viết script + dòng README | người dùng ok 2026-12-04; CHƯA viết · chi tiết: progress-history-2026-12-06.md |
| Đo byte JS lệch giữa agent (module vs classic; `tools/qa/js-size.cjs` được 3 file agent th… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |

## Bảng block
| id | PRD | loại | đường | T01 | T02 | T03 | T04 | T05 | T06 | T07 | vòng sửa | nợ kiểm | ngày | ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fix-carousel-overflow | FIX-17 | XONG 12-12 · đầy đủ gọn, 1 task T02 (css) 9/9 AC ĐẠT, 0 vòng sửa, không nợ · code 56af291 · docs 4873f1e · merge dev @ad0b087 (theme check 0 error, trang 200) · controls hero `max-inline-size:100%; flex-wrap:wrap; justify-content:center` (+59 B) · người dùng "ok" 12-12: giữ bố cục 320 (Next hàng riêng), trần CSS carousel 3.550 B (Biên bản) · đã biết: cột dọc end/start có thể tràn khi slideshow thấp; annbar 375 Tab chỉ Pause · chi tiết progress-history-2026-12-12.md |
| pre-order-product (cụm) | PRD-17 | DỪNG-CÓ-CHỦ-ĐÍCH (FIX-17 XONG; chờ FIX perf quick-view/cart-drawer — chưa bàn luận) · 17r product-form-core XONG-NỢ-KIỂM (merge dev @c1e6337) → FIX carousel-controls-overflow → FIX perf quick-view/cart-drawer → 17a → 17b → 17c → 17d · kế hoạch docs/plans/pre-order-product.md, lộ trình docs/tasks/_roadmap.md (ghi chú lead a–g) · chi tiết: progress-history-2026-12-12.md (Grep "pre-order-product") |
| product-form-core | PRD-17r | XONG-NỢ-KIỂM 12-12 · đầy đủ · T01 a61b867 · T02 6a6b81c · T03 1874f9b · T04 N/A · T05 1af179c · T06/T07 không đổi file (AC ĐẠT) · docs 5249c6d · merge dev @c1e6337 · vòng sửa: T01 1 (P2), T02 1 (P2 chú thích), T06-P2 đổi AC (người dùng) · nợ: AC-T07-A2 NVDA/VoiceOver CHỜ NGƯỜI (mốc template) · báo cáo docs/reports/product-form-core.md |
| overlay-dialog | PRD-01 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "overlay-dialog") |
| carousel | PRD-02 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "carousel") |
| announcement-bar | PRD-03 | XONG-NỢ-KIỂM · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "announcement-bar") |
| site-header | PRD-04 | XONG-NỢ-KIỂM · đã merge dev · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "site-header") |
| menu-drawer | PRD-05 | XONG-NỢ-KIỂM · merge dev @60f76d3 · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "menu-drawer") |
| cart-drawer | PRD-07 | XONG-NỢ-KIỂM · merge dev @dcf77c2 · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "cart-drawer") |
| slideshow | PRD-11 | XONG-NỢ-KIỂM · merge dev @f63bbcd · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "slideshow") |
<!-- PRD-08 mang theo: hover đổi 2 ảnh đầu (người dùng 2026-12-03), swatch; thay search-result-card -->
| search-drawer | PRD-09 | XONG-NỢ-KIỂM · merge dev @06a60bf · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "search-drawer") |
| newsletter-popup | PRD-10 | XONG-NỢ-KIỂM · merge dev @1fd522c · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "newsletter-popup") |
| fix-drawer-below | FIX-06 | XONG · merge dev @e837e3d · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-drawer-below") |
| fix-scroll-reset | FIX-08 (người dùng duyệt mở 2026-12-06) | HỦY · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-scroll-reset") |
| fix-header-transparent | FIX-07 (đề xuất) | DỪNG-CHỜ-NGƯỜI (người dùng tự kiểm lại sau) · chẩn đoán 2026-12-05: index.json không bật transparent_header; JS chỉ đổi nền khi cuộn qua hết slideshow · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-header-transparent") |
| trust-icons | PRD-12a (Footer group) | XONG-NỢ-KIỂM · merge dev @e98f0af · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "trust-icons") |
| fix-skip-link | FIX-09 | XONG-NỢ-KIỂM 2026-12-06 · merge dev @05f24b0 · nợ mốc template (375, axe sau Accept/Decline, NVDA/VO) · chi tiết progress-history-2026-12-11.md |
| site-footer | PRD-12b | XONG-NỢ-KIỂM 2026-12-07 · merge dev @4c3f8dc · nợ: social, editor, NVDA/VoiceOver · chi tiết docs/reports/progress-history-2026-12-09.md (Grep "site-footer") |
| fix-button-attrs | FIX-10 | XONG, merge dev @8d10ed3 · chi tiết progress-history-2026-12-09.md |
| main-list-collections | PRD-13 | XONG-NỢ-KIỂM · merge dev @4b36993 · nợ: AC-T01-N3, AC-T05-N2 (editor), AC-T07-A2 (NVDA/VO) CHỜ NGƯỜI · LH /collections mobile 93 / desktop 100, A11y 100 · chi tiết progress-history-2026-12-09.md (Grep "main-list-collections") |
| product-card | PRD-08 | XONG-NỢ-KIỂM · merge dev @5db000a (docs @60037dc) · nợ: AC-T01-N2/A1, AC-T02-N1/A1, AC-T05-A1 (thiếu dữ liệu mẫu), WebKit; CHỜ NGƯỜI AC-T01-N3, AC-T07-A2 · câu hỏi mở: ratio 4:5/trần 5 ảnh; chữ 13/20 + màu giá (designer) · chi tiết progress-history-2026-12-09.md (Grep "PRD-08 | snippet") |
| product-card-swatch | PRD-08b | XONG-NỢ-KIỂM · merge dev @6522654 · nợ mốc template · chi tiết: progress-history-2026-12-11.md (Grep "product-card-swatch") |
| collection-banner | PRD-15 | XONG-NỢ-KIỂM 2026-12-10 · merge dev @c2e72bb (chuỗi ef9d260 t01 → 46826d1 t02 → 01c76af t05 → 4c3a15b fix header trong suốt → b770f0a docs) · B1–B7 ĐẠT · báo cáo docs/reports/collection-banner.md (máy lead) · chi tiết progress-history-2026-12-10.md |
| main-collection | PRD-16 | XONG-NỢ-KIỂM · merge dev @cc63cb8 · nợ dữ liệu store, NVDA/VO, designer D1–D14 · chi tiết: progress-history-2026-12-11.md (Grep "main-collection") |
| quick-view | PRD-14 | XONG-NỢ-KIỂM · merge dev @22fe035 · nợ AC-T02a-N1 vế 3, AC-T03a-N3, AC-T07-A2 NVDA/VO, theme editor; collection mobile Perf ≥ 91 → mốc template · chi tiết: progress-history-2026-12-11.md (Grep "quick-view") |
| fix-swatch-images | FIX-11 | HỦY 2026-12-11 (gộp vào PRD-08c; baseline + script giữ lại) · chi tiết: progress-history-2026-12-11.md | — |
| product-card-hover | PRD-08c (mã tạm) | XONG-NỢ-KIỂM 12-11 · merge dev @fa51f81 · nợ dữ liệu đã trả 12-11 (AC-T06-P3 đóng có ghi chú, người dùng A) · chờ người dùng: FR-PCH-1, NVDA/VO, designer · số đo mốc template: docs/reports/template-baseline-20261211.md, template-diag-20261211.md · sửa tiếp: FIX-13, FIX-14 · chi tiết: progress-history-2026-12-11.md |
| fix-swatch-first | FIX-16 | XONG 12-12 · chi tiết: progress-history-2026-12-12.md (Grep "fix-swatch-first") |
| fix-swatch-default | FIX-15 | XONG 12-12 · chi tiết: progress-history-2026-12-12.md (Grep "fix-swatch-default") |
| fix-card-buttons | FIX-14 | XONG 12-11 · merge dev @fd0e0d7 (code 945d5d2) · ô size 32px, nút bỏ viền → shadow-sm, swatch chỉ viền khi chọn, size hết hàng mờ · 7/7 AC ĐẠT, 1 vòng sửa, không nợ · P2 + số đo: docs/reports/fix-card-buttons/, progress-history-2026-12-11.md · tài liệu XONG (nhánh docs/fix-13-14-card-docs, merge dev; câu hỏi designer: vòng swatch chưa chọn, ô size chỉ bóng trên ảnh trắng) · Điểm dừng: XONG, đã commit handoff → product page phiên sau |
| fix-size-grid | FIX-13 | XONG 12-11 · merge dev @94b9143 (code fabfb68) · lưới cách mép 12px, 5 ô đều căn theo card_content_alignment · 6/6 AC ĐẠT, không nợ · chi tiết: progress-history-2026-12-11.md |
| stylesheet-comments | FIX-12 | XONG 12-11 · merge dev @380ed32 (code c5e3538) · T01 6/6, T06 4/4 ĐẠT, không nợ · styles.css transfer 24.694→13.851 B (−43,9%), Perf riêng theme home 98, collection 98 mobile · báo cáo docs/reports/stylesheet-comments.md |
| collection-pages (lộ trình) | PRD-13 → PRD-08 → PRD-08b → PRD-15 → PRD-16 → PRD-14 → PRD-08c → mốc template (tất cả XONG/XONG-NỢ-KIỂM, merge dev) · KẾ: product page (cần spec + bàn luận chốt) | quyết định PRD-08 (setting card_*) và lý do đổi thứ tự: progress-history-2026-12-09.md, -12-10.md |
| fix-hover | FIX-HOVER | XONG · merge dev @60f76d3 · chi tiết progress-history-2026-12-09.md |
| localization | PRD-06 | XONG-NỢ-KIỂM · merge dev @0ddf648 · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "localization") |
| countdown-timer | PRD-05c | XONG-NỢ-KIỂM · merge dev @395327a · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "countdown-timer") |
| menu-drawer-styles | PRD-05b | XONG-NỢ-KIỂM · đã ở dev (e7869b9 là tổ tiên dev) · có nợ kiểm mốc template · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "menu-drawer-styles") |
| fix-02 | FIX-02 | XONG · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fix-02") |
| fr-tokens | FR-TOKENS | XONG · chi tiết: docs/reports/progress-history-2026-12-06.md (Grep "fr-tokens") |
| fix-01 | FIX-01 | XONG · merge dev · chi tiết progress-history-2026-12-09.md |

## Nhật ký
- Lộ trình trang chủ, fix-hover, fix-01, chi tiết T03/T04 product-card: progress-history-2026-12-09.md (mục "Chuyển từ sổ").
- Chi tiết: docs/reports/progress-history-*.md (tra bằng Grep).

