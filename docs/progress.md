# Sổ tiến độ (có commit từ 2026-12-06 qua nhánh chore/handoff-<ngày>, CLAUDE.md §11)

## Môi trường kiểm thử (kiểm 2026-11-29)
| Công cụ | Trạng thái |
|---|---|
| Node / npm | v24.21.0 / 12.2.1 |
| Shopify CLI | 5.2.1 (Theme Check 4.1.0) |
| tools/ (`tools/package.json`) | lighthouse 13.6.0 · @playwright/test 1.65.1 · @axe-core/playwright 4.14.1 · esbuild 0.28.2 |
| Trình duyệt Playwright | chromium-1255 (159), firefox-1572, webkit-2388 |
| tools/qa/ | CÓ (lập 2026-11-29): preview, axe/a11y/focus/behavior/CLS/longtask/lighthouse cho dialog — xem tools/qa/README.md |
| MCP figma | Connected, `whoami` OK (dự án hiện dùng ảnh Sources/, không Figma) |
| MCP shopify-dev-mcp | Connected; `validate_theme` chạy được (2026-12-23) |
| Preview | Theme dev 193003979048, cổng 9239, NGƯỜI DÙNG tự bật/tắt (lead không tự khởi động); probe `/` và `/cart.js` = 200 trước khi đo. Lighthouse: lead chạy nền `H2=1` gzip-proxy (https 9242) |
| theme check | `.theme-check.yml` bỏ qua Sources/, tools/, docs/ → 22 file 0 offense |

## Subagent refactor (2026-12-22)
Agent `.claude/agents/refactor.md` + luật `.claude/knowledge/refactor.md`. **Đợt refactor CHƯA mở**, chờ lệnh người dùng. Chạy thử chế độ 1 XONG 12-22 (8 file, 22 vấn đề, 12 đã đối chiếu code), đã sửa hướng dẫn theo kết quả (người dùng "ok"). Chi tiết: progress-history-2026-12-23.md.

## Quyền đã cấp
(Quyền phạm vi hẹp của block đã XONG chuyển sang docs/reports/progress-history-2026-12-09.md, Grep "Quyền".)
| Quyền | Phạm vi | Ngày |
|---|---|---|
| Tạo 6 định nghĩa metafield (sản phẩm/biến thể) và dữ liệu mẫu (tag qa-test, Page size chart mẫu, 5 video ĐÃ có trong Files của store, tên bắt đầu Video-inaction, người dùng tự tải lên: chỉ gắn vào metafield, không tải lại) CHỈ trên store dev-somehow | block product-page-plus PRD-19 (người dùng "Oke chốt") · dữ liệu mẫu XÓA cùng lô qa-test trước dev→staging | 2026-12-22 |
| Lead tự tắt/bật theme dev cổng 9239 khi merge (người dùng đi ngủ, hỏi "tự bật tắt theme dev luôn không"): chỉ dừng đúng PID đang nghe 9239 sau khi kiểm dòng lệnh là theme dev; bật lại: `shopify theme dev --store dev-somehow --theme-editor-sync --port 9239`; sao lưu + so sha1 file người dùng trước/sau | chỉ đêm 2026-12-23 | 2026-12-23 |
| Tạo sp thử `qa-unit-price` (tag `qa-test`) qua tools/qa/qa-products.mjs | block unit-price FIX-37 (người dùng "Ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-23 |
| CLI store auth dev-somehow có thêm scope write_content, read_files (người dùng tự xác thực) | block product-page-plus PRD-19 | 2026-12-22 |
| Tạo sp thử `qa-missing-combo` (tag `qa-test`, 2 màu × 3 cỡ thiếu Black/L) qua tools/qa/qa-products.mjs --only | mốc template (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-20 |
| Tạo sp thử `qa-six-sizes`, `qa-seven-sizes` (tag `qa-test`) qua tools/qa/qa-products.mjs (người dùng chạy create) | block product-card-refine PRD-08d (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-18 |
| Cài công cụ kiểm thử cục bộ vào `tools/` | cả dự án | (theo theme-lead.md) |
| Lead tự dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) KHI ĐỦ: PID trong bản ghi không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án (người dùng "ok") | 2026-12-04 |
| Chạy `shopify theme dev` nền (store dev-somehow, port 9239) | cả dự án | 2026-11-29 |
| Ghi nợ kiểm (CLAUDE.md 12.4) | cả dự án | 2026-11-29 |
| Tạo/xóa sản phẩm thử tag `qa-test` (+ collection `qa-test`) trên store dev-somehow (tools/qa/qa-products.mjs) | mốc template (PRD-08c, PRD-14) | 2026-12-11 · ĐÃ TẠO 6 sp + /collections/qa-test (sp qa lọt cả best-sellers) · kết quả trả nợ: progress-history-2026-12-11.md · XÓA trước dev→staging: `node qa/qa-products.mjs delete --store dev-somehow.myshopify.com` (từ tools/) |
| Tạo sp thử `qa-no-media`, `qa-video` (tag `qa-test`) trên dev-somehow qua tools/qa/qa-products.mjs | block main-product PRD-17a (người dùng "ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-13 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` mới (settings_data = bản đã commit trên dev) lên theme UNPUBLISHED #193039761704 "VN-003 settings-audit" và chạy theme dev riêng cổng 9250 (không --theme-editor-sync) để đo | mốc template (người dùng "Đồng ý") | 2026-12-20 |
| Đẩy bản `dev` mới lên theme A/B UNPUBLISHED 192388989224 (chỉ theme này, để đo A/B Lighthouse T06) | cả dự án | 2026-12-02 |

## Trạng thái repo
- `dev` @a8ef406 (12-23, đã merge PRD-19d). `docs/codebase-map.md` đã cập nhật @957e8cc (chưa commit, đi cùng handoff kế). theme check 0 lỗi, 5 cảnh báo UnusedDocParam cũ. `site-header.liquid`, `header-nav.liquid` có thay đổi định dạng chưa commit của người dùng (VS Code): giữ, không commit. hide_on_scroll: người dùng TẮT ở header của mình, mặc định schema GIỮ BẬT (không hỏi lại). Theme dev 193003979048 cổng 9239, **người dùng tự bật/tắt**. Fixture `index.qa-slideshow*.json` làm mọi trang 500 → theme dev chạy kèm `--ignore "templates/index.qa-slideshow*.json"`. 9 JSON (`*-group.json`, `templates/*`) là của người dùng: không commit, không hoàn tác.
- **Quyết định 2026-12-17 (người dùng): BỎ mọi trần byte JS**; cổng là A11y = 100, Perf > 90. Các số "trần JS" còn trong sổ/docs cũ chỉ là số đo tham khảo.
- Quyết định 2026-12-14 (người dùng "ok"): trần `docs/codebase-map.md` 16 KB (codebase-mapper.md); gọn sổ: chi tiết lỗi lặp + bảng block cũ chuyển nguyên văn sang progress-history-2026-12-14.md (Grep "gọn sổ").
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- **Luật mới 2026-12-22 (người dùng):** LCP ≤ 2,5 s mọi trang, mong muốn < 2,0 s (thay quyết định 12-20), setting thân thiện 6 điểm (CLAUDE §0.2), CSS viết sẵn trạng thái còn JS chỉ chuyển (§6), lead phải phản biện (theme-lead 2b), quy trình refactor toàn bộ (theme-lead). Người dùng chốt: LCP xử lý ở đợt refactor toàn bộ (thiết kế lại hệ thống); trước đó chỉ cấm làm chậm thêm, vẫn merge. LCP mobile: collection 2,85–3,01 s, product 2,46–2,64 s; home 1,90 s và desktop đạt.
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14, 12-15, 12-17: firefox nojs treo; 12-20 perf-auditor subset: dựng công cụ + 15 lượt LH trong 1 lượt, dữ liệu đủ, lead tổng hợp) | ≤ 2 AC/lượt, AC nhiều vế = 1 AC/lượt, trần ~22 lượt; prompt ghi NGUYÊN lệnh đo; mọi lệnh script có `timeout 110`; 12-20 "ok": lượt dựng công cụ đo (script/proxy mới) tách khỏi lượt chạy đo (CLAUDE §13) |
| Popup newsletter tự mở che nút / cướp focus khi kiểm drawer (12-15 PRD-18 T03a; 12-20 mốc template: cart-drawer WebKit 7/9, search-drawer timeout) | ĐÃ KHẮC PHỤC 12-20: env `QA_NO_POPUP=1` (preview.cjs) cho mọi script không kiểm popup; lead ghi vào prompt mọi lượt kiểm storefront; README tools/qa |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (8; lần 8: 12-22 chính theme dev bị đẩy về /password → người dùng khởi động lại) | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt; script Lighthouse dùng phiên đã lưu, `BLOCK=theme|near` |
| Preview online chặn Playwright 429/403 (7, 12-16: trang xác minh của Shopify) | KHÔNG vượt, không gọi online. Đo Lighthouse qua theme dev: chạy nền `node qa/gzip-proxy.mjs` (9240 → 9239, vì theme dev không nén) rồi `STORE_URL=http://127.0.0.1:9240 node qa/lighthouse-store-cookie.mjs` (tự mang cookie, lượt nào cũng lạnh, CART_VARIANT_IDS seed giỏ). Số là CẬN DƯỚI (TTFB ~1,1 s) |
| Theme dev `--theme-editor-sync` ghi đè file JSON bằng bản cũ sau merge (2: 12-17, 12-18) | dừng theme dev trước mỗi merge vào dev (CLAUDE §13). ĐÃ KHẮC PHỤC: không tái diễn ở các merge sau, gồm 12-22 (so sha1 trước/sau) |
| Theme dev 500 / Failed upload (sed -i, tmp, group trước section) | hook chặn sed/perl -i; .shopifyignore *.tmp.*; theme-dev-resync.cjs sau switch/merge — theo dõi |
| Theme dev GET 500 tài liệu chính chập chờn ~1/12 (12-15 FIX-01; trước đó "Failed to render section on Hot Reload 500" lúc sửa dở) (1) | script đo ghi status tài liệu, loại lượt != 200 rồi chạy bù; lần 2 → phân tích |
| Dừng Bash nền không tắt theme dev (2) | netstat -ano cổng 9239, dừng đúng PID |
| Lead giao git-branch-manager lệnh hook cấm (12-22: netstat) → merge dừng, tốn một lượt (1) | lead tự kiểm cổng 9239 và ghi kết quả vào prompt, không giao agent git kiểm |
| Mô tả PR sai (3) | prompt: "Rủi ro hồi quy chỉ mô tả từ git diff của commit" |
| task-planner (1), doc-writer (1), codebase-mapper (1, 12-23: 40 lượt, chưa ghi gì) hết lượt | prompt ghi trần lượt, ghi file trước; C2 ≤ 5 file/lượt; mapper: lead đưa sẵn danh sách file mới, ghi theo từng mục |
| Đo sai do giả lập (3, PRD-06b) | 375/320: `isMobile` + `hasTouch`; chờ 300 ms sau khi đóng dialog; WebKit LUÔN qua HTTPS: `H2=1 node qa/gzip-proxy.mjs 9242`, `QA_BASE=https://127.0.0.1:9242` (đăng nhập trượt thì chạy lại 1 lần) |

## Bảng block (chi tiết từng block: progress-history-*.md, Grep id)
| id | PRD | trạng thái · merge dev · nợ / chờ người |
|---|---|---|
| mobile-real-device | FIX-34 | **XONG** 12-22 · merge dev 9f2c7bc · người dùng xác nhận trên iPhone 8 Plus · nợ: NVDA/VO, theme editor · docs/reports/mobile-real-device.md |
| product-page-plus | PRD-19 | **ĐANG-LÀM (5 đợt a–e, docs/plans/product-page-plus.md)** · 19a merge 056650c, FIX-35 + 19b 0fd5789, 19c + FIX-36 3a6fb74, **19d a8ef406 (12-23)**: đều XONG-NỢ-KIỂM · báo cáo docs/reports/product-page-plus-{c,d}.md · 19d mobile: Perf 95, A11y 100, CLS 0, LCP 2,64 s (> 2,5 s, để đợt refactor; +68–74 ms so với trang không có 19d) · nợ: T01a-N3 (Shipping policy, giá gồm thuế), T01a-N5 (19c gửi thật bản có kiểu dáng), Firefox/WebKit phần còn lại, pickup nhiều điểm, khung xem trước link · 19d: T02-N2/N3/A1/A2, T03a-A1, T03b-N3 đã qua cổng nhưng số đo không lưu · CHỜ NGƯỜI: iPhone, NVDA/VO, theme editor, nghe 5 video `Video-inaction` (có lời thoại thì cần phụ đề) · **Điểm dừng: 19d merge xong, FIX-37 merge xong → 19e: cách làm đã ghi ở kế hoạch §0 (12-23), kế: task-planner viết docs/tasks/product-page-plus-e.md · nhánh dev · chưa commit: file của người dùng** |
| pre-order-product (cụm) | PRD-17 | 17a, 17b, 17c, 17d XONG · kế hoạch docs/plans/pre-order-product.md · 17d XONG-NỢ-KIỂM, merge dev ac646fe, handoff c6c3d17 |
| localization-dropdown | PRD-06b | XONG-NỢ-KIỂM 12-17 · merge dev aed262e · nợ: `language_code` và nhóm ngôn ngữ thật (store 1 ngôn ngữ), WebKit đổi quốc gia + nút Menu mobile, editor, NVDA/VO, bàn phím ảo · token viền ô tìm scheme 3 (FR-NP-1/FR-MC-1) |
| shopify-account | PRD-04b | XONG-NỢ-KIỂM 12-17 · merge dev e98120e · rủi ro Theme Store người dùng CHẤP NHẬN (plan §0) · nợ: avatar đã đăng nhập, tắt tài khoản ở cửa hàng, iPhone, editor, NVDA/VO |
| slideshow-controls | PRD-11c | XONG-NỢ-KIỂM 12-18 · merge dev 70c7dbd · nợ: NVDA/VO, editor, iPhone, Firefox, nhịp dot (T07-A2) · docs/reports/slideshow-controls.md |
| header-layouts | PRD-04c | XONG-NỢ-KIỂM 12-17 · merge dev d05ab47 · nợ: menu 3 cấp thật (T01-N3, chờ người dùng tạo menu), Firefox tắt JS, editor, NVDA/VO · báo cáo docs/reports/header-layouts.md |
| moc-template | — | ĐANG-LÀM 12-20 · Lighthouse (phần theme): mobile 98/92/92/95, desktop 99/94/94/98, A11y 100 cả 8 ô ⇒ cổng ĐẠT · **Biên bản 12-20 (B):** chấp nhận LCP mobile collection/product 2,6–2,85 s, đo lại trên store thật · nợ agent XONG hết · CHỜ NGƯỜI: FIX-09 banner cookie (store thật), theme editor, NVDA/VO · trước dev→staging: xóa sp qa-test + theme audit #193039761704 · chi tiết docs/reports/template-milestone-20261220.md, progress-history-2026-12-22.md · **Điểm dừng: chờ người dùng · nhánh dev** |
| main-cart | PRD-18 | XONG-NỢ-KIỂM 12-16 · merge dev 7a66f35 · AC-T01b-N3 (editor), NVDA/VO (WebKit ĐẠT 12-20) (docs/reports/main-cart.md) |
| product-recommendations | PRD-17d | XONG-NỢ-KIỂM 12-15 · merge dev ac646fe · nợ AC-T03-04-N4 / AC-17d-6 (editor thật), T02-N2 count 10, NVDA/VO · 6 câu hỏi mở C2 chờ người dùng · docs/reports/product-recommendations.md |
| product-buy-buttons, product-info, main-product, product-form-core, FIX-19 | PRD-17c/17b/17a/17r, FIX-19 | XONG / XONG-NỢ-KIỂM 12-12…12-14 · nợ chi tiết: progress-history-2026-12-18.md (Grep id) · NVDA/VO |
| product-card-hover | PRD-08c | XONG-NỢ-KIỂM · @fa51f81 · FR-PCH-1, NVDA/VO, designer |
| quick-view | PRD-14 | XONG-NỢ-KIỂM · @22fe035 · AC-T03a-N3 (AC-T02a-N1 vế 3 ĐẠT 12-20), NVDA/VO, editor, collection mobile Perf ≥ 91 |
| main-collection | PRD-16 | XONG-NỢ-KIỂM · @cc63cb8 · dữ liệu store, NVDA/VO, designer D1–D14 |
| product-card-mobile HỦY; fix-motion FIX-23/24/25, slideshow-controls-all PRD-11d, collection-banner PRD-15, product-card-swatch PRD-08b, product-card PRD-08, main-list-collections PRD-13, site-footer/trust-icons PRD-12b/12a | — | XONG-NỢ-KIỂM, đã merge dev · nợ (iPhone, editor, NVDA/VO, WebKit thẻ, designer): progress-history-2026-12-23.md (Grep id) |
| slideshow, newsletter-popup, search-drawer, cart-drawer, menu-drawer(+styles), localization, countdown-timer, site-header, announcement-bar, carousel, overlay-dialog | PRD-11,10,09,07,05,05b,06,05c,04,03,02,01 | XONG-NỢ-KIỂM, đã merge dev · nợ mốc template |
| FIX-01/02/06/09/10, FIX-HOVER, FR-TOKENS | FIX | XONG (FIX-09: 12-20 ĐẠT khi banner ẩn; CHỜ NGƯỜI banner hiện/Accept/Decline trên store thật) |
| FIX-20/21/22/26–30/32/33 | FIX | XONG, không nợ (FIX-08/11 HỦY) · chi tiết docs/reports/progress-history-2026-12-20.md |
| unit-price | FIX-37 | **XONG-NỢ-KIỂM 12-23** · code 3054681, docs ec5f891 · 10/10 AC (Chromium), docs/reports/unit-price.md · nợ: Firefox, WebKit, NVDA/VO, theme editor, > 250 biến thể |
| settings-wiring | FIX-31 | XONG-NỢ-KIỂM 12-18 · merge dev 61f3a7c · nợ: SVG eye/tote-bag-minimal, ánh xạ basket, pill textarea (designer), favicon tab + NVDA/VO · chi tiết: progress-history-2026-12-18 |
