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
| Tạo sp thử `qa-six-sizes`, `qa-seven-sizes` (tag `qa-test`) qua tools/qa/qa-products.mjs (người dùng chạy create) | block product-card-refine PRD-08d (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-18 |
| Cài công cụ kiểm thử cục bộ vào `tools/` | cả dự án | (theo theme-lead.md) |
| Lead tự dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) KHI ĐỦ: PID trong bản ghi không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án (người dùng "ok") | 2026-12-04 |
| Chạy `shopify theme dev` nền (store dev-somehow, port 9239) | cả dự án | 2026-11-29 |
| Ghi nợ kiểm (CLAUDE.md 12.4) | cả dự án | 2026-11-29 |
| Tạo/xóa sản phẩm thử tag `qa-test` (+ collection `qa-test`) trên store dev-somehow (tools/qa/qa-products.mjs) | mốc template (PRD-08c, PRD-14) | 2026-12-11 · ĐÃ TẠO 6 sp + /collections/qa-test (sp qa lọt cả best-sellers) · kết quả trả nợ: progress-history-2026-12-11.md · XÓA trước dev→staging: `node qa/qa-products.mjs delete --store dev-somehow.myshopify.com` (từ tools/) |
| Tạo sp thử `qa-no-media`, `qa-video` (tag `qa-test`) trên dev-somehow qua tools/qa/qa-products.mjs | block main-product PRD-17a (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-13 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Sửa đúng 1 dòng `snippets/css-variables.liquid:177` (`grid_gap` none: '0' → '0px') | block settings-audit-fixes FIX-33 (người dùng "ok") | 2026-12-18 |
| Thêm đúng 1 dòng `"info": "t:info.<khóa>"` cho setting `page_width` vào `config/settings_schema.json` | block settings-audit-fixes FIX-33 (người dùng "có") | 2026-12-18 |
| Đẩy bản `dev` đã commit + `config/settings_data.json` THỬ (bản trong scratchpad, không phải file của người dùng) lên theme UNPUBLISHED MỚI "VN-003 settings-audit" #193039761704 (tạo 12-18, người dùng "cho phép"; 192388989224 đã không còn) để kiểm theme setting; agent tự đổi setting và đo qua preview_theme_id | block settings-audit FIX-32 (người dùng "Có… hãy tự setting và kiểm tra") | 2026-12-18 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |

## Trạng thái repo
- `dev` (12-18, đã merge PRD-08d @8dd59af). theme check 0 lỗi, 6 cảnh báo (LiquidComplexity product-card 123 chấp nhận). `site-header.liquid`, `header-nav.liquid` có thay đổi định dạng chưa commit của người dùng (VS Code): giữ, không commit. hide_on_scroll: người dùng TẮT ở header của mình, mặc định schema GIỮ BẬT (không hỏi lại). Theme dev 192980091176 cổng 9239, **người dùng tự bật/tắt**. Fixture `index.qa-slideshow*.json` làm mọi trang 500 → theme dev chạy kèm `--ignore "templates/index.qa-slideshow*.json"`. 9 JSON (`*-group.json`, `templates/*`) là của người dùng: không commit, không hoàn tác.
- **Quyết định 2026-12-17 (người dùng): BỎ mọi trần byte JS**; cổng là A11y = 100, Perf > 90. Các số "trần JS" còn trong sổ/docs cũ chỉ là số đo tham khảo.
- Quyết định 2026-12-14 (người dùng "ok"): trần `docs/codebase-map.md` 16 KB (codebase-mapper.md); gọn sổ: chi tiết lỗi lặp + bảng block cũ chuyển nguyên văn sang progress-history-2026-12-14.md (Grep "gọn sổ").
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- **Quyết định 2026-12-18 (người dùng "ok"):** thứ tự PRD-08d product-card-refine → PRD-11d slideshow-controls mọi viewport (minimal + Controls position cả mobile) → đợt kiểm setting (functional-qa bật/tắt thật; nối 4 radius, favicon, card_quick_add_icon, card_quick_view_icon). Setting CHƯA CÓ đối tượng áp dụng thì GIỮ, kiểm khi code đối tượng đó: back_to_top_*, animations_*, cart_* (11), badge_new_show/period, badge_preorder_show, badge_custom_*, badge_sale_in_price, search_empty_collection, màu badge hot/new/preorder.
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14, 12-15, 12-17: firefox nojs treo) | ≤ 2 AC/lượt, AC nhiều vế = 1 AC/lượt, trần ~22 lượt; prompt ghi NGUYÊN lệnh đo; mọi lệnh script có `timeout 110` |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (7; lần 7: PRD-11d T06-P2 12-18, lead không có biến trong phiên; `lighthouse-store-cookie.mjs` không dùng phiên đã lưu; chuỗi BLOCK chưa ghi ở đâu) → 12-18 ĐÃ KHẮC PHỤC (người dùng chọn A): script dùng phiên đã lưu khi thiếu mật khẩu + `BLOCK=theme|near` cố định; thử 1 lượt OK; theo dõi | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt |
| Preview online chặn Playwright 429/403 (7, 12-16: trang xác minh của Shopify) | KHÔNG vượt, không gọi online. Đo Lighthouse qua theme dev: chạy nền `node qa/gzip-proxy.mjs` (9240 → 9239, vì theme dev không nén) rồi `STORE_URL=http://127.0.0.1:9240 node qa/lighthouse-store-cookie.mjs` (tự mang cookie, lượt nào cũng lạnh, CART_VARIANT_IDS seed giỏ). Số là CẬN DƯỚI (TTFB ~1,1 s) |
| Lighthouse desktop /collections/all ERRORED_DOCUMENT_REQUEST (2) → KEEP_STORAGE=1 | 12-16 lead phát hiện giải pháp cũ SAI phụ: KEEP_STORAGE=1 khiến Lighthouse không xóa cache HTTP → lượt 2+ là lượt NÓNG (điểm cao giả; PRD-17c product mobile 100 thật ra lượt lạnh 93). Đã sửa: lighthouse-store.mjs tự xóa cache qua CDP; cách đo mới dưới đây |
| Theme dev `--theme-editor-sync` (script dev-sync) ghi đè file theme JSON bằng bản cũ sau merge: switch dev tải bản cũ lên rồi kéo ngược về (2 lần: 12-17 en.default.schema.json; 12-18 merge PRD-08d: settings_schema + 2 locale, 1 s sau merge) | Phát hiện đúng (git-branch-manager thấy ở M3), người dùng git restore. GIẢI PHÁP CŨ KHÔNG ĐỦ (chỉ phát hiện, không ngăn) → 12-18 người dùng "ok" phương án A: dừng theme dev trước mỗi merge vào dev (CLAUDE §13). ĐÃ KHẮC PHỤC, theo dõi ở merge PRD-11d |
| Theme dev 500 / Failed upload (sed -i, tmp, group trước section) | hook chặn sed/perl -i; .shopifyignore *.tmp.*; theme-dev-resync.cjs sau switch/merge — theo dõi |
| Theme dev GET 500 tài liệu chính chập chờn ~1/12 (12-15 FIX-01; trước đó "Failed to render section on Hot Reload 500" lúc sửa dở) (1) | script đo ghi status tài liệu, loại lượt != 200 rồi chạy bù; lần 2 → phân tích |
| Theme dev 401 mọi trang (1) | khởi động lại theme dev; probe trang; lần 2 → phân tích |
| Dừng Bash nền không tắt theme dev (2) | netstat -ano cổng 9239, dừng đúng PID |
| Mô tả PR sai (3) | prompt: "Rủi ro hồi quy chỉ mô tả từ git diff của commit" |
| task-planner hết lượt (1) / doc-writer hết lượt (1) | prompt ghi trần lượt, ghi file trước; C2 ≤ 5 file/lượt |
| Long task giả do Playwright waitForFunction/evaluate khi đang đo (1, 12-16) | Không gọi evaluate/waitForFunction trong cửa sổ đo; dùng sleep (mẫu qa/main-cart-trace.cjs) |
| Đo sai do giả lập (3, PRD-06b) | 375/320: `isMobile` + `hasTouch`; chờ 300 ms sau khi đóng dialog; WebKit LUÔN qua HTTPS: `H2=1 node qa/gzip-proxy.mjs 9242`, `QA_BASE=https://127.0.0.1:9242` (đăng nhập trượt thì chạy lại 1 lần) |

## Bảng block (chi tiết từng block: progress-history-*.md, Grep id)
| id | PRD | trạng thái · merge dev · nợ / chờ người |
|---|---|---|
| product-card-refine | PRD-08d | XONG-NỢ-KIỂM 12-18 · merge dev 8dd59af · nợ: NVDA/VO/TalkBack, máy chạm thật, Firefox/WebKit (mốc template) · chi tiết: progress-history-2026-12-18 |
| slideshow-controls-all | PRD-11d | XONG-NỢ-KIỂM 12-18 · merge dev 327d1be · nợ AC-T07-A2 iPhone (Right vuốt dọc cuộn trang, Bottom vuốt ngang, VoiceOver) · chi tiết: progress-history-2026-12-18 |
| pre-order-product (cụm) | PRD-17 | 17a, 17b, 17c, 17d XONG · kế hoạch docs/plans/pre-order-product.md · 17d XONG-NỢ-KIỂM, merge dev ac646fe, handoff c6c3d17 |
| fix-motion (cụm) | FIX-23/24/25 | XONG-NỢ-KIỂM 12-17 · merge dev 8d936f8 · nợ iPhone thật, editor, NVDA/VO · P2: Tab carousel ~1 s sau khi chuyển |
| fix-header-shadow | FIX-22 | XONG 12-17 · merge dev 0dce8f3 · chưa kiểm Firefox/WebKit, editor, NVDA/VO |
| localization-dropdown | PRD-06b | XONG-NỢ-KIỂM 12-17 · merge dev aed262e · nợ: `language_code` và nhóm ngôn ngữ thật (store 1 ngôn ngữ), WebKit đổi quốc gia + nút Menu mobile, editor, NVDA/VO, bàn phím ảo · token viền ô tìm scheme 3 (FR-NP-1/FR-MC-1) |
| fix-slide-mobile-image | FIX-26 | XONG 12-17 · sizes 75vw dưới 48em; FIX-27: thêm cỡ 2800 cho Mac Retina (docs/plans/fix-slide-mobile-image.md) · ảnh trên store chỉ 2000 px, chưa có Mobile image: người dùng thay ảnh thì đo lại |
| shopify-account | PRD-04b | XONG-NỢ-KIỂM 12-17 · merge dev e98120e · rủi ro Theme Store người dùng CHẤP NHẬN (plan §0) · nợ: avatar đã đăng nhập, tắt tài khoản ở cửa hàng, iPhone, editor, NVDA/VO |
| fix-below-solid-header | FIX-28 | XONG 12-17 · chỉ CSS, header có nền khi dialog Below mở · Chromium + WebKit ĐẠT · không nợ (Firefox chưa chạy) |
| slideshow-controls | PRD-11c | XONG-NỢ-KIỂM 12-18 · merge dev 70c7dbd (0f5f24c, 0f53d6f, docs 7591234) · Lighthouse / mobile 93, desktop 95, A11y 100 · nợ: NVDA/VO, editor thật, iPhone thật, Firefox; người dùng nhìn nhịp dot (T07-A2) · báo cáo docs/reports/slideshow-controls.md · Điểm dừng: không còn việc dở |
| header-layouts | PRD-04c | XONG-NỢ-KIỂM 12-17 · merge dev d05ab47 (25c59f3, 9231bf4, 35ec1a4, docs 190eeb7) · Lighthouse có menu ngang: mobile 93, desktop 94, A11y 100 · nợ: menu 3 cấp thật (T01-N3, chờ người dùng tạo menu), Firefox tắt JS, editor, NVDA/VO · báo cáo docs/reports/header-layouts.md · **Điểm dừng: hết block → KẾ: kiểm menu thật khi người dùng tạo xong · nhánh dev · chưa commit: chỉ 9 JSON của người dùng** |
| fix-script-redeclare | FIX-29 | XONG 12-17 · merge dev (git log, Refs: FIX-29) · 13 script sạch, không nợ (chỉ Chromium) · docs/plans/fix-script-redeclare.md |
| moc-template | — | DỪNG-CÓ-CHỦ-ĐÍCH 12-18 (người dùng ưu tiên PRD-08d, 11d) · trước đó ĐANG-LÀM 12-17 · M1–M3 XONG, M4: docs/reports/template-milestone-20261216.md · Lighthouse phần theme (mobile/desktop): home 93/95, /collections/all 93/95, product 96/97, A11y 100 · nợ LCP mobile: home và collection 2,9 s, product 2,6 s (mốc 2,5) · WebKit ĐẠT trừ site-header-transparent N2 (cần hide_on_scroll bật) · **Điểm dừng: KẾ sản phẩm thiếu tổ hợp, FIX-09 · nhánh dev** |
| fix-banner-mobile-image | FIX-21 | XONG 12-16 · merge dev 8db9099 (code f2a3436, docs 62ee3ab) · sizes banner 75vw dưới 48em, người dùng chốt A · nợ: LCP mobile > 2,5 s |
| main-cart | PRD-18 | XONG-NỢ-KIỂM 12-16 · merge dev 7a66f35 · AC-T01b-N3 (editor), NVDA/VO, WebKit (docs/reports/main-cart.md) |
| fix-swatch-url | FIX-20 | XONG 12-15 · merge dev 6a0438f (code 8ca77a0, docs 23acd9c), handoff 49bed4c · không nợ · 3 P2 → refactor-backlog · script tools/qa/swatch-url-check.cjs |
| product-recommendations | PRD-17d | XONG-NỢ-KIỂM 12-15 · merge dev ac646fe · nợ AC-T03-04-N4 / AC-17d-6 (editor thật), T02-N2 count 10 · CHỜ NGƯỜI NVDA/VO (docs/reports/product-recommendations.md) · trần JS file 660 / product 7.870 B gz, CSS 1.050 B min · 6 câu hỏi mở C2 chờ người dùng |
| product-buy-buttons, product-info, main-product, product-form-core, FIX-19 | PRD-17c/17b/17a/17r, FIX-19 | XONG / XONG-NỢ-KIỂM 12-12…12-14 · nợ chi tiết: progress-history-2026-12-18.md (Grep id) · NVDA/VO |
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
| fix-slide-parent-align | FIX-30 | XONG 12-18 · merge dev d5e77ea · chi tiết: progress-history-2026-12-18 |
| settings-wiring | FIX-31 | XONG-NỢ-KIỂM 12-18 · merge dev 61f3a7c · nợ: SVG eye/tote-bag-minimal, ánh xạ basket, pill textarea (designer), favicon tab + NVDA/VO · chi tiết: progress-history-2026-12-18 |
| settings-audit | FIX-32 | XONG 12-18 · chỉ kiểm, 99 setting đo thật: 93 ĐẠT, 2 một phần, 2 trượt (→ FIX-33), 3 chưa có dữ liệu/đối tượng · kết quả docs/reports/settings-audit.md · theme UNPUBLISHED #193039761704 "VN-003 settings-audit" còn trên store (chờ người dùng quyết xóa) · chi tiết: progress-history-2026-12-18 |
| settings-audit-fixes | FIX-33 | XONG 12-18 · t01-02 e0cfc19, t05 a2c8038, docs d5138ec · merge dev b91a16a · theme check 0 error · nợ (phạm vi, không phải AC): menu desktop theo fw/ls làm cùng PRD-04c; .overlay-dialog__title không theo setting menu (P2); menu cấp 2 chưa đo; vệt mép dưới lưới → refactor-backlog · báo cáo docs/reports/settings-audit-fixes.md · chi tiết: progress-history-2026-12-18 |
| fix-scroll-reset / fix-swatch-images | FIX-08 / FIX-11 | HỦY |
