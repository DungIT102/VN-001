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
| Preview | 2026-12-09: theme dev chạy lại, /cart.js, /, /collections = 200, 0 Failed (lần 1 lỗi "Incorrect store password" do lead viết `VAR=x cmd "$VAR"` — shell mở rộng biến TRƯỚC khi gán → mật khẩu rỗng; đúng: `export STORE_PASSWORD=…` rồi chạy). Log: output tác vụ Bash nền của phiên; 2026-12-03: theme dev chạy nền `--theme 192303628584 --port 9239 --store-password …` (mật khẩu chỉ qua env); proxy http://127.0.0.1:9239 hay rơi /password → dùng `tools/qa/preview.cjs`. Editor: https://dev-somehow.myshopify.com/admin/themes/192303628584/editor?hr=9239 |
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
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |

## Trạng thái repo (2026-12-06)
- `dev` @f98ce83 (2026-12-09: handoff lộ trình collection; trước đó PRD-12b, FIX-10). theme check 0 error. Theme dev 192303628584 cổng 9239. Resync: MSYS_NO_PATHCONV=1 (Git Bash đổi "/,/cart" thành C:).
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- Lịch sử: docs/reports/progress-history-*.md.

## Lỗi lặp (theme-lead.md: từ lần thứ 2 → phân tích, đề xuất, khắc phục)
| Dấu hiệu | Số lần | Nơi gặp | Nguyên nhân gốc | Giải pháp | Trạng thái |
|---|---|---|---|---|---|
| Agent kiểm hết 30 lượt KHÔNG báo cáo dù môi trường tốt (functional-qa PRD-11 T03, 2026-12-… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| tools/qa/preset-dupes.cjs không tồn tại (MODULE_NOT_FOUND) dù code-reviewer.md:23 và liqui… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Storefront 429 với Playwright (`/cart/*.js`), agent thăm dò đến hết 30 lượt… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Proxy 9239 mất phiên mật khẩu (302 /password) / agent thiếu STORE_PASSWORD | 5 | sau WebKit/checkout; PRD-13 T06 (lead viết "export STORE_PASSWORD="$STORE_PASSWORD"" — shell subagent không kế thừa biến) | cookie Secure qua http; prompt thiếu env STORE_PASSWORD | MỌI prompt agent dùng storefront nêu env STORE_PASSWORD; chỉ Chromium/Firefox qua proxy; lead curl trước mỗi lượt | đang theo dõi · chi tiết: progress-history-2026-12-06.md |
| Theme dev 500 mọi trang "Failed to upload sections/sedXXXX" | 2 | sau css-builder | builder dùng sed -i trong thư mục theme | lead probe trang + grep log Failed; khởi động lại theme dev; đề xuất hook chặn sed -i | đã ghi theme-lead.md · chi tiết: progress-history-2026-12-06.md |
| Mô tả PR sai (Co-Authored-By trong PR; tick ô chưa có số liệu)… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Mô tả PR: git-branch-manager "chưa đọc Biên bản" dù lead đưa đường dẫn; mã AC rút sai (`AC… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Sau switch/merge: group/template upload TRƯỚC section mới → "does not refer to an existing… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Theme dev khởi động lỗi "Another `shopify theme dev` is already running" — bản ghi `.shopi… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |
| Dừng tác vụ Bash nền không tắt theme dev (node con giữ cổng) | 2 | khởi động lại theme dev | Bash nền chỉ là vỏ | kiểm `netstat -ano` cổng 9239, taskkill đúng PID (cần quyền) | đã ghi theme-lead.md |
| Script tools/qa/preset-dupes.cjs được agent file tham chiếu nhưng chưa có | 2 | AC Preset trùng default | agent file nhắc công cụ chưa tạo | lead viết script + dòng README | người dùng ok 2026-12-04; CHƯA viết · chi tiết: progress-history-2026-12-06.md |
| Đo byte JS lệch giữa agent (module vs classic; `tools/qa/js-size.cjs` được 3 file agent th… | — | — | — | — | đã khắc phục, theo dõi · chi tiết: progress-history-2026-12-06.md |

## Bảng block
| id | PRD | loại | đường | T01 | T02 | T03 | T04 | T05 | T06 | T07 | vòng sửa | nợ kiểm | ngày | ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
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
| fix-skip-link | FIX-09 | XONG-NỢ-KIỂM 2026-12-06 · merge dev @05f24b0 (nhánh fix/FIX-09-skip-link-landmark-t01 @a4e8a2d) · nguyên nhân: banner cookie Shopify #shopify-pc__banner chèn đầu body → bọc skip-link trong <nav aria-label="Skip links"> · 4/4 AC ĐẠT (axe 0 ×6, Tab+Enter Chromium/FF) · theme check 0 error, resync 200 · nợ: storefront thật, WebKit, Tab 375, axe sau Accept/Decline, NVDA/VO · báo cáo docs/reports/fix-skip-link.md |
| site-footer | PRD-12b | XONG-NỢ-KIỂM 2026-12-07 · merge dev @4c3f8dc · nợ: social, editor, NVDA/VoiceOver · chi tiết docs/reports/progress-history-2026-12-09.md (Grep "site-footer") |
| fix-button-attrs | FIX-10 | XONG, merge dev @8d10ed3 · chi tiết progress-history-2026-12-09.md |
| main-list-collections | PRD-13 | section + static block _collection-card + snippet pagination + templates/list-collections.json | đầy đủ | XONG-NỢ-KIỂM (N3) | XONG | N/A | N/A | XONG (không đổi file) | XONG | XONG | T01: 1, T02: 2, T06: 1 (AC sửa) | AC-T01-N3, AC-T05-N2 (editor), AC-T07-A2 (NVDA/VO) — CHỜ NGƯỜI | 2026-12-09 | XONG-NỢ-KIỂM · t01 @93d85c5, t02 @4f2f398, docs @6b9217c, merge dev @4b36993 · Biên bản: chốt A; CSS 3,45 KB; gap listing_column_gap; overlay 45%; fetchpriority chỉ thẻ 1 (B) · LH /collections trung vị 3: mobile 93 / desktop 100, A11y 100 · P2 dời: scroll-margin, ô 40 px, eager mobile · chi tiết progress-history-2026-12-09.md · **Điểm dừng: C1 XONG (G5) @dd3f1d6 → C2 doc-writer + impact-map → nhánh docs/PRD-08-product-card → merge dev → chore/handoff · nhánh fix/PRD-08-drawer-open-after-refresh · chưa commit: sổ (progress, handoff, codebase-map, tools/qa README + 16 script), docs/plans/product-card-swatch.md (PRD-08b)** |
| product-card | PRD-08 | snippet + assets/product-card.js + config card_* (+ carousel.liquid landmark, track role=group) | đầy đủ | XONG-NỢ-KIỂM @917eb2e | XONG-NỢ-KIỂM @b82d2b2 | XONG @0102304 | XONG @6b87add | XONG-NỢ-KIỂM @5bd53a5 | XONG @56d782b | XONG (không nhánh; A2 CHỜ NGƯỜI) | T01 1; T02 3; T04 1+CSS 2; T06a 1; C1: FIX1 track tên @08af97f, FIX2 drawer mở sau refresh @dd3f1d6 (C1-I1 trượt 1 lần) | AC-T01-N2, AC-T01-A1, AC-T02-N1, AC-T02-A1, AC-T05-A1 (thiếu dữ liệu mẫu: hết hàng, rating, ≥6 ảnh, "+N"), WebKit chức năng; CHỜ NGƯỜI: AC-T01-N3 editor, AC-T07-A2 NVDA/VO (tên track lặp tên thẻ); P2 nút kẹt khi mạng chết (người dùng giữ) | 2026-12-09 | **XONG-NỢ-KIỂM**, merge dev @5db000a (docs @60037dc) · báo cáo reports/product-card.md · CSS 9.085/9.100 B · JS 734 B gzip · câu hỏi mở: lý do ratio 4:5/trần 5 ảnh; chữ 13/20 + màu giá (designer); DOM/thẻ đo ở mốc template · chi tiết progress-history-2026-12-09.md |
| product-card-swatch | PRD-08b (tạm) | snippet product-card + product-card.js (chọn màu lọc ảnh 1–2) | chưa xếp | | | | | | | | | | 2026-12-09 | ĐÃ-CHỐT · Biên bản docs/plans/product-card-swatch.md · kế tiếp: task-planner (opus) → T01 · **Điểm dừng: chưa bắt đầu → task-planner · nhánh dev · chưa commit: plan-swatch** |
| collection-pages (lộ trình) | PRD-13 → PRD-08 product-card → PRD-08b product-card-swatch (ĐÃ-CHỐT 12-09) → PRD-14 quick-view → PRD-15 collection-banner → PRD-16 main-collection → mốc template (người dùng "ok" 2026-12-09) | quyết định PRD-08: thêm card_secondary_image_hover, card_show_vendor, card_title_max_lines, card_show_rating, mở rộng card_swatch_position; card_quick_view_*/card_quick_add_icon quyết khi bàn PRD-08; đo JS trước PRD-14/16 · chi tiết progress-history-2026-12-09.md |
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

