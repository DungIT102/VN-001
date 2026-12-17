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
| Preview | Theme dev 192980091176, cổng 9239, NGƯỜI DÙNG tự bật/tắt (lead không tự khởi động); probe `/` và `/cart.js` = 200 trước khi đo. Lighthouse: lead chạy nền `H2=1` gzip-proxy (https 9242) |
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
- `dev` @e98120e (2026-12-17, merge FIX-23/24/25 + PRD-04b). theme check 0 error ở HEAD; cây làm việc còn 1 lỗi `image_priority` ở index.json chưa commit của người dùng (hết khi Save trong editor). Người dùng đã TẮT hide_on_scroll trong header của mình; mặc định schema GIỮ BẬT (người dùng quyết 12-17, không hỏi lại). Worktree baseline: KHÔNG mở trên `dev`. Theme dev 192980091176 cổng 9239, **người dùng tự bật/tắt** (12-17; 192303628584 không còn). Resync: MSYS_NO_PATHCONV=1. Fixture `index.qa-slideshow*.json` upload lỗi (store thiếu `hero-video-mobile.mp4`) làm mọi trang 500 → chạy kèm `--ignore "templates/index.qa-slideshow*.json"`. 9 JSON (`*-group.json`, `templates/*`) là chỉnh sửa theme editor của người dùng: không commit, không hoàn tác.
- **Quyết định 2026-12-17 (người dùng): BỎ mọi trần byte JS**; cổng là A11y = 100, Perf > 90. Các số "trần JS" còn trong sổ/docs cũ chỉ là số đo tham khảo.
- Quyết định 2026-12-14 (người dùng "ok"): trần `docs/codebase-map.md` 16 KB (codebase-mapper.md); gọn sổ: chi tiết lỗi lặp + bảng block cũ chuyển nguyên văn sang progress-history-2026-12-14.md (Grep "gọn sổ").
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14; 12-15 perf-auditor T06-P1: lead ghi "không dùng preview online" → đo qua proxy 9239, mất cookie, agent tự viết lighthouse-store-cookie.mjs, hết 30 lượt) | ≤ 2 AC/lượt, AC lớn nhiều vế = 1 AC/lượt, trần ~22 lượt ghi trong prompt; lead tự soát prompt · 12-15 thêm: prompt Lighthouse ghi NGUYÊN lệnh đo đã dùng ở block trước (lighthouse-store.mjs mặc định storefront online + preview_theme_id, PACE 20 s), không để agent tự chọn đường đo |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (6) | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt |
| Preview online chặn Playwright 429/403 (7, 12-16: trang xác minh của Shopify) | KHÔNG vượt, không gọi online. Đo Lighthouse qua theme dev: chạy nền `node qa/gzip-proxy.mjs` (9240 → 9239, vì theme dev không nén) rồi `STORE_URL=http://127.0.0.1:9240 node qa/lighthouse-store-cookie.mjs` (tự mang cookie, lượt nào cũng lạnh, CART_VARIANT_IDS seed giỏ). Số là CẬN DƯỚI (TTFB ~1,1 s) |
| Lighthouse desktop /collections/all ERRORED_DOCUMENT_REQUEST (2) → KEEP_STORAGE=1 | 12-16 lead phát hiện giải pháp cũ SAI phụ: KEEP_STORAGE=1 khiến Lighthouse không xóa cache HTTP → lượt 2+ là lượt NÓNG (điểm cao giả; PRD-17c product mobile 100 thật ra lượt lạnh 93). Đã sửa: lighthouse-store.mjs tự xóa cache qua CDP; cách đo mới dưới đây |
| Theme dev 500 / Failed upload (sed -i, tmp, group trước section) | hook chặn sed/perl -i; .shopifyignore *.tmp.*; theme-dev-resync.cjs sau switch/merge — theo dõi |
| Theme dev GET 500 tài liệu chính chập chờn ~1/12 (12-15 FIX-01; trước đó "Failed to render section on Hot Reload 500" lúc sửa dở) (1) | script đo ghi status tài liệu, loại lượt != 200 rồi chạy bù; lần 2 → phân tích |
| Theme dev 401 mọi trang (1) | khởi động lại theme dev; probe trang; lần 2 → phân tích |
| Dừng Bash nền không tắt theme dev (2) | netstat -ano cổng 9239, dừng đúng PID |
| Agent kiểm ghi đè tools/qa/README.md (2) | ĐÃ KHẮC PHỤC 12-15: luật CLAUDE §14, agent nộp dòng README, lead nối. Theo dõi |
| Popup newsletter chặn click trong script kiểm (2) | ĐÃ KHẮC PHỤC 12-15: `openPreview({ noPopup: true })`. Theo dõi |
| Mô tả PR sai (3) | prompt: "Rủi ro hồi quy chỉ mô tả từ git diff của commit" |
| task-planner hết lượt (1) / doc-writer hết lượt (1) | prompt ghi trần lượt, ghi file trước; C2 ≤ 5 file/lượt |
| Axe vi phạm giả do kịch bản đo (4: lần 4 PRD-17d T02, cuộn tâm SECTION cao 2112 px → thẻ 1 lọt dưới header dính) | settle() + đo lại ở vị trí nghỉ (CLAUDE §13); 12-14 người dùng "ok": vị trí nghỉ = cuộn CHÍNH phần tử bị báo về giữa (CLAUDE §13 đã thêm) · ĐÃ KHẮC PHỤC, theo dõi |
| Long task giả do Playwright waitForFunction/evaluate khi đang đo (1, 12-16) | Không gọi evaluate/waitForFunction trong cửa sổ đo; dùng sleep (mẫu qa/main-cart-trace.cjs) |
| Đo sai do giả lập (3, PRD-06b 12-17): hở 15 px ở 375; focus trả về "trượt" ở WebKit; WebKit rớt về /password | 375/320 dùng `contextOptions: { isMobile: true, hasTouch: true }`; chờ 300 ms sau khi đóng dialog; WebKit: cookie phiên Secure không gửi qua http nên tải lại là về /password (chẩn đoán 12-17) → LUÔN chạy WebKit qua HTTPS: `H2=1 node qa/gzip-proxy.mjs 9242`, `QA_BASE=https://127.0.0.1:9242` (lần đầu có thể trượt đăng nhập, chạy lại 1 lần) |
| AC hiểu hai cách, lead ghi "cách hiểu" sau khi đo (5, PRD-17d T02–T03-04) | ĐÃ KHẮC PHỤC 12-15 (người dùng "ok" U1–U3): CLAUDE §9 "AC một nghĩa / tái hiện / diff có lý do" + task-planner 6c1, code-reviewer, theme-lead · theo dõi từ block sau |
| tools/qa/preset-dupes.cjs chưa có (2) | ĐÃ CÓ (kiểm 12-14) |
| lead đưa mã AC không có trong docs/tasks cho git-branch-manager (AC-F*, AC-T04-P2/R2/R3) | 2 | 17c fix + T04 | AC thêm ngoài kế hoạch không ghi vào tasks trước khi giao | trước khi giao B3: Grep mã AC trong docs/tasks; AC mới ghi vào tasks (lịch sử) trước | ĐÃ ÁP DỤNG (lead, 12-14) |

## Bảng block (chi tiết từng block: progress-history-*.md, Grep id)
| id | PRD | trạng thái · merge dev · nợ / chờ người |
|---|---|---|
| pre-order-product (cụm) | PRD-17 | 17a, 17b, 17c, 17d XONG · kế hoạch docs/plans/pre-order-product.md · 17d XONG-NỢ-KIỂM, merge dev ac646fe, handoff c6c3d17 |
| fix-motion (cụm) | FIX-23/24/25 | XONG-NỢ-KIỂM 12-17 · merge dev 8d936f8 (9131532, 30352c3, bf749f0, docs 1352427) · mức ưu tiên ảnh tự quyết; header trong suốt chỉ ở vị trí gốc; slide trượt bằng CSS · nợ iPhone thật, editor, NVDA/VO · P2 có sẵn: Tab tới link slide ngoài khung trong ~1 s sau khi chuyển thì index chưa theo · script image-priority, site-header-transparent (mục N2 cần hide_on_scroll BẬT), header-tab-scroll, carousel-glide |
| fix-header-shadow | FIX-22 | XONG 12-17 · merge dev 0dce8f3 (code 6079a77, docs 7cec3c2) · 14 AC ĐẠT, 0 vòng sửa, chỉ Chromium 1440/375 · chưa kiểm Firefox/WebKit, editor, NVDA/VO · 2 P2 → refactor-backlog (forced-colors ranh giới header; long task newsletter-popup) · script tools/qa/site-header-shadow*.cjs, site-header-cls-p1.cjs |
| localization-dropdown | PRD-06b | XONG-NỢ-KIỂM 12-17 · merge dev aed262e · nợ: `language_code` và nhóm ngôn ngữ thật (store 1 ngôn ngữ), WebKit đổi quốc gia + nút Menu mobile, editor, NVDA/VO, bàn phím ảo · token viền ô tìm scheme 3 (FR-NP-1/FR-MC-1) |
| fix-slide-mobile-image | FIX-26 | XONG 12-17 · sizes 75vw dưới 48em; FIX-27: thêm cỡ 2800 cho Mac Retina (docs/plans/fix-slide-mobile-image.md) · ảnh trên store chỉ 2000 px, chưa có Mobile image: người dùng thay ảnh thì đo lại |
| shopify-account | PRD-04b | XONG-NỢ-KIỂM 12-17 · merge dev e98120e (f0adcbb, docs 4e325fe) · component nạp khi rê/Tab/bấm (account-loader.js 1.038 B gz); đã đăng nhập thì in ngay · rủi ro Theme Store người dùng CHẤP NHẬN (plan §0, có cách đổi lại) · nợ: avatar đã đăng nhập (cần tài khoản thử), tắt tài khoản ở cửa hàng, WebKit/iPhone, editor, NVDA/VO · Firefox chuột 1/14 lượt focus ở body, không tái hiện · CSS header ~5.150 B min · script shopify-account.cjs |
| fix-below-solid-header | FIX-28 | XONG 12-17 · chỉ CSS, header có nền khi dialog Below mở · Chromium + WebKit ĐẠT · không nợ (Firefox chưa chạy) |
| header-layouts | PRD-04c | CHỜ-CHỐT-GIẢI-PHÁP 12-17 · ảnh mẫu ở C:/Users/Le Dung/Desktop/Sources (Desktop layout*, Mobile layout*, Open dropdown items on...) KHÔNG phải VN-003/Sources · 3 bố cục desktop inline + 3 mobile + setting Hover/Click; lead đã trình phương án |
| moc-template | — | ĐANG-LÀM 12-17 · M1–M3 XONG, M4: docs/reports/template-milestone-20261216.md · THEME 12-17 (proxy HTTP/1 9240, trung vị): home mobile 93 (sau FIX-26) desktop 95; /collections/all 93 / 95; product 96 / 97; A11y 100 mọi ô · home 98 hôm 12-16 là khi slideshow CHƯA có ảnh, không so được · nợ LCP mobile: home 2,9 s, collection 2,9 s, product 2,6 s (mốc 2,5) · **Điểm dừng: FIX-27 merge → KẾ: sản phẩm thiếu tổ hợp; WebKit 12-17 ĐẠT: shopify-account 27/27, carousel-glide mọi mục, site-header-transparent trừ 2 mục N2 cần hide_on_scroll bật (CHƯA KIỂM); main-cart main, cart-drawer mở/đóng, nút cỡ product-card (product-card-size-add.cjs), localization dropdown cũng ĐẠT WebKit, FIX-09 · nhánh dev · chưa commit: chỉ 9 JSON của người dùng** |
| fix-banner-mobile-image | FIX-21 | XONG 12-16 · merge dev 8db9099 (code f2a3436, docs 62ee3ab) · sizes banner 75vw dưới 48em, người dùng chốt A · nợ: LCP mobile > 2,5 s |
| main-cart | PRD-18 | XONG-NỢ-KIỂM 12-16 · merge dev 7a66f35 · AC-T01b-N3 (editor), NVDA/VO, WebKit (docs/reports/main-cart.md) |
| fix-swatch-url | FIX-20 | XONG 12-15 · merge dev 6a0438f (code 8ca77a0, docs 23acd9c), handoff 49bed4c · không nợ · 3 P2 → refactor-backlog · script tools/qa/swatch-url-check.cjs |
| product-recommendations | PRD-17d | XONG-NỢ-KIỂM 12-15 · merge dev ac646fe · nợ AC-T03-04-N4 / AC-17d-6 (editor thật), T02-N2 count 10 · CHỜ NGƯỜI NVDA/VO (docs/reports/product-recommendations.md) · trần JS file 660 / product 7.870 B gz, CSS 1.050 B min · 6 câu hỏi mở C2 chờ người dùng |
| product-buy-buttons | PRD-17c | XONG-NỢ-KIỂM 12-14 · merge dev 42ffb95 · nợ AC-T04-N4, AC-T04-A2 (cần sản phẩm gift card) · NVDA/VO |
| product-info | PRD-17b | XONG-NỢ-KIỂM 12-14 · @07575a7 · nợ AC-T01-N2 (tổ hợp không tồn tại, thêm sp vào qa-products.mjs), NVDA/VO |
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
