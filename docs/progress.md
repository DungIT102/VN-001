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
| Preview | 2026-12-14: khởi động lại phiên mới (probe /cart.js + PDP qa 200). 2026-12-13: theme dev chạy nền (lead) `--theme 192303628584 --port 9239 --store-password "$STORE_PASSWORD"` (export trước; không redirect log vì hook chặn `>`: log = output tác vụ nền); /, /cart.js, /collections/all 200. Proxy rơi /password → tools/qa/preview.cjs. MCP 12-13 Connected (shopify-dev-mcp, figma). Editor: https://dev-somehow.myshopify.com/admin/themes/192303628584/editor?hr=9239 |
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
| Tạo sp thử `qa-no-media`, `qa-video` (tag `qa-test`) trên dev-somehow qua tools/qa/qa-products.mjs | block main-product PRD-17a (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-13 |
| Agent xóa setting `card_quick_view_action` khỏi `config/settings_schema.json` + khóa locale schema đi kèm (chỉ phần này) | block quick-view PRD-14 (Task.03c) | 2026-12-11 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |

## Trạng thái repo
- `dev` @ff00c79 (2026-12-14: merge handoff 3636246; trước đó 07575a7 merge PRD-17b). theme check 0 error (5 warning cũ). Probe /cart.js 200, / 200. Worktree baseline: KHÔNG mở trên `dev`. Theme dev 192303628584 cổng 9239. Resync: MSYS_NO_PATHCONV=1.
- Quyết định 2026-12-14 (người dùng "ok"): trần `docs/codebase-map.md` 16 KB (codebase-mapper.md); gọn sổ: chi tiết lỗi lặp + bảng block cũ chuyển nguyên văn sang progress-history-2026-12-14.md (Grep "gọn sổ").
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14; 12-15 perf-auditor T06-P1: lead ghi "không dùng preview online" → đo qua proxy 9239, mất cookie, agent tự viết lighthouse-store-cookie.mjs, hết 30 lượt) | ≤ 2 AC/lượt, AC lớn nhiều vế = 1 AC/lượt, trần ~22 lượt ghi trong prompt; lead tự soát prompt · 12-15 thêm: prompt Lighthouse ghi NGUYÊN lệnh đo đã dùng ở block trước (lighthouse-store.mjs mặc định storefront online + preview_theme_id, PACE 20 s), không để agent tự chọn đường đo |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (6) | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt |
| Preview online chặn Playwright 429/403 (6) | không gọi preview online; lighthouse-ab.mjs PACE_MS 30 s + ABORT_AFTER 2 |
| Lighthouse desktop /collections/all ERRORED_DOCUMENT_REQUEST (2) | KEEP_STORAGE=1 + đăng nhập lại; CHỜ XÁC NHẬN LẦN 2 |
| Theme dev 500 / Failed upload (sed -i, tmp, group trước section) | hook chặn sed/perl -i; .shopifyignore *.tmp.*; theme-dev-resync.cjs sau switch/merge — theo dõi |
| Theme dev GET 500 tài liệu chính chập chờn ~1/12 (12-15 FIX-01; trước đó "Failed to render section on Hot Reload 500" lúc sửa dở) (1) | script đo ghi status tài liệu, loại lượt != 200 rồi chạy bù; lần 2 → phân tích |
| Theme dev 401 mọi trang (1) | khởi động lại theme dev; probe trang; lần 2 → phân tích |
| Dừng Bash nền không tắt theme dev (2) | netstat -ano cổng 9239, dừng đúng PID |
| Mô tả PR sai (3) | prompt: "Rủi ro hồi quy chỉ mô tả từ git diff của commit" |
| task-planner hết lượt (1) / doc-writer hết lượt (1) | prompt ghi trần lượt, ghi file trước; C2 ≤ 5 file/lượt |
| Axe vi phạm giả do kịch bản đo (4: lần 4 PRD-17d T02, cuộn tâm SECTION cao 2112 px → thẻ 1 lọt dưới header dính) | settle() + đo lại ở vị trí nghỉ (CLAUDE §13); 12-14 người dùng "ok": vị trí nghỉ = cuộn CHÍNH phần tử bị báo về giữa (CLAUDE §13 đã thêm) · ĐÃ KHẮC PHỤC, theo dõi |
| AC hiểu hai cách, lead ghi "cách hiểu" sau khi đo (5, PRD-17d T02–T03-04) | ĐÃ KHẮC PHỤC 12-15 (người dùng "ok" U1–U3): CLAUDE §9 "AC một nghĩa / tái hiện / diff có lý do" + task-planner 6c1, code-reviewer, theme-lead · theo dõi từ block sau |
| tools/qa/preset-dupes.cjs chưa có (2) | ĐÃ CÓ (kiểm 12-14) |
| lead đưa mã AC không có trong docs/tasks cho git-branch-manager (AC-F*, AC-T04-P2/R2/R3) | 2 | 17c fix + T04 | AC thêm ngoài kế hoạch không ghi vào tasks trước khi giao | trước khi giao B3: Grep mã AC trong docs/tasks; AC mới ghi vào tasks (lịch sử) trước | ĐÃ ÁP DỤNG (lead, 12-14) |

## Bảng block (chi tiết từng block: progress-history-*.md, Grep id)
| id | PRD | trạng thái · merge dev · nợ / chờ người |
|---|---|---|
| pre-order-product (cụm) | PRD-17 | 17a, 17b, 17c, 17d XONG · kế hoạch docs/plans/pre-order-product.md · 17d XONG-NỢ-KIỂM, merge dev ac646fe, handoff c6c3d17 |
| fix-swatch-url | FIX-20 | XONG 12-15 · merge dev 6a0438f (code 8ca77a0, docs 23acd9c) · không nợ · 2 vòng builder (vòng 1 LiquidComplexity 121 → chỉ số mảng, 120) · 3 P2 → refactor-backlog · C2 lead tự sửa 3 chỗ tài liệu · B3 lượt 1 bị cắt do hạn mức 5 giờ · script mới tools/qa/swatch-url-check.cjs · **Điểm dừng: FIX-20 XONG, merge dev 6a0438f → commit handoff → block kế: chưa chọn (hỏi người dùng) · nhánh dev · còn thay đổi chưa commit: có (sổ/quy trình, gom handoff)** |
| product-recommendations | PRD-17d | XONG-NỢ-KIỂM 12-15 · merge dev ac646fe (docs c206ffe, code cuối e8292a5) · nợ AC-T03-04-N4 / AC-17d-6 (theme editor thật), T02-N2 count 10 (API < 10) · CHỜ NGƯỜI NVDA/VO (checklist docs/reports/product-recommendations.md) · trần JS file 660 / product 7.870 B gz, CSS 1.050 B min · P2: ảnh adapt, API < limit co lại, thẻ nhiều dòng; plans dòng 15 dính 2 mục Biên bản (tách khi sửa plan kế) · 6 câu hỏi mở C2 chờ người dùng · nhật ký: reports/progress-history-2026-12-15.md · bài học: KHÔNG nhắc trailer/model khi giao git-branch-manager; Git Bash đổi "/" thành C:/ trong tham số → MSYS_NO_PATHCONV=1 cho theme-dev-resync --urls |
| product-buy-buttons | PRD-17c | XONG-NỢ-KIỂM 12-14 · merge dev 42ffb95 (docs f348859) · nợ AC-T04-N4, AC-T04-A2 (cần sản phẩm gift card) · CHỜ NGƯỜI: AC-T07-A2 NVDA/VO (checklist docs/reports/product-buy-buttons.md), forced-colors thật, CLS ví hydrate thật (store chưa bật thanh toán) · loader KHÓA 7.211/7.220 B gz · CSS 1.988/2.050 · LH THEME product 100/100 · câu hỏi mở C2 chờ người dùng · docs/reports/product-buy-buttons.md |
| product-info | PRD-17b | XONG-NỢ-KIỂM 12-14 · @07575a7 · nợ AC-T01-N2 (tổ hợp không tồn tại, thêm sp vào qa-products.mjs), AC-T07-A2 NVDA/VO · P2 → 17c: focus radio khi lỗi, sayInto lặp quick-view.js:26, noscript select trùng name=id, SRA trả cả gallery 3,7 KB gz · P2 carousel dot tràn 6 px ở 320 px · câu hỏi mở C2 chờ người dùng · docs/reports/product-info.md |
| main-product | PRD-17a | XONG 12-14 · @729fd19 · CHỜ NGƯỜI NVDA/VO · xóa sp qa-no-media/qa-video trước staging |
| product-form-core | PRD-17r | XONG-NỢ-KIỂM 12-12 · @c1e6337 · NVDA/VO |
| FIX-19 fix-cart-added-announce | FIX-19 | XONG 12-13 · @74b836b · NVDA/VO |
| FIX-18 / FIX-17 / FIX-16 / FIX-15 / FIX-14 / FIX-13 / FIX-12 | FIX | XONG 12-11…12-13 · không nợ |
| product-card-hover | PRD-08c | XONG-NỢ-KIỂM · @fa51f81 · FR-PCH-1, NVDA/VO, designer |
| quick-view | PRD-14 | XONG-NỢ-KIỂM · @22fe035 · AC-T02a-N1 vế 3, AC-T03a-N3, NVDA/VO, editor, collection mobile Perf ≥ 91 |
| main-collection | PRD-16 | XONG-NỢ-KIỂM · @cc63cb8 · dữ liệu store, NVDA/VO, designer D1–D14 |
| collection-banner | PRD-15 | XONG-NỢ-KIỂM · @c2e72bb |
| product-card-swatch | PRD-08b | XONG-NỢ-KIỂM · @6522654 |
| product-card | PRD-08 | XONG-NỢ-KIỂM · @5db000a · thiếu dữ liệu mẫu, WebKit, NVDA/VO, designer |
| main-list-collections | PRD-13 | XONG-NỢ-KIỂM · @4b36993 · editor, NVDA/VO |
| site-footer / trust-icons | PRD-12b / 12a | XONG-NỢ-KIỂM · @4c3f8dc / @e98f0af |
| slideshow, newsletter-popup, search-drawer, cart-drawer, menu-drawer(+styles), localization, countdown-timer, site-header, announcement-bar, carousel, overlay-dialog | PRD-11,10,09,07,05,05b,06,05c,04,03,02,01 | XONG-NỢ-KIỂM, đã merge dev · nợ mốc template |
| FIX-01/02/06/09/10, FIX-HOVER, FR-TOKENS | FIX | XONG (FIX-09 nợ mốc template) |
| fix-header-transparent | FIX-07 | DỪNG-CHỜ-NGƯỜI (người dùng tự kiểm lại) |
| fix-scroll-reset / fix-swatch-images | FIX-08 / FIX-11 | HỦY |
