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
| Preview | Theme dev 193003979048, cổng 9239, lead tự bật/tắt khi cần (mục Quyền); probe `/` và `/cart.js` = 200 trước khi đo. Lighthouse: lead chạy nền `H2=1` gzip-proxy (https 9242) |
| theme check | `.theme-check.yml` bỏ qua Sources/, tools/, docs/ → 22 file 0 offense |

## Subagent refactor (2026-12-22)
Agent `.claude/agents/refactor.md` + luật `.claude/knowledge/refactor.md`. **Đợt refactor CHƯA mở**, chờ lệnh người dùng. Chạy thử chế độ 1 XONG 12-22 (8 file, 22 vấn đề, 12 đã đối chiếu code), đã sửa hướng dẫn theo kết quả (người dùng "ok"). Chi tiết: progress-history-2026-12-23.md.

## Quyền đã cấp
(Quyền phạm vi hẹp của block đã XONG chuyển sang docs/reports/progress-history-2026-12-09.md, Grep "Quyền".)
| Quyền | Phạm vi | Ngày |
|---|---|---|
| Tạo mã thử `QA-ORDER-2` −10.000₫ và cho `QA-ORDER` dùng chung với mã theo đơn khác (store dev) | ĐÃ LÀM, xóa trước dev → staging | 2026-12-23 |
| Ghi TẠM một metafield mẫu vô hại vào sp qa-test để thử accordion | ĐÃ DÙNG, đã xóa 12-23; lần sau hỏi lại | 2026-12-23 |
| Tạo 6 định nghĩa metafield (sản phẩm/biến thể) và dữ liệu mẫu (tag qa-test, Page size chart mẫu, 5 video ĐÃ có trong Files của store, tên bắt đầu Video-inaction, người dùng tự tải lên: chỉ gắn vào metafield, không tải lại) CHỈ trên store dev-somehow | block product-page-plus PRD-19 (người dùng "Oke chốt") · dữ liệu mẫu XÓA cùng lô qa-test trước dev→staging | 2026-12-22 |
| Lead TỰ tắt/bật theme dev cổng 9239 khi công việc cần, KHÔNG hỏi lại (người dùng: "cần tắt hay bật theme dev hãy tự làm không phải hỏi lại"). Chỉ dừng đúng PID của lệnh theme dev này, so sha1 file người dùng trước/sau, so JSON store với máy trước khi bật (cách bật: progress-history-2026-12-23.md, Grep "Lead tự tắt/bật") | cả dự án | 2026-12-23 |
| Tạo sp thử `qa-unit-price` (tag `qa-test`) qua tools/qa/qa-products.mjs | block unit-price FIX-37 (người dùng "Ok") · XÓA cùng lô qa-test trước dev→staging | 2026-12-23 |
| CLI store auth dev-somehow: người dùng tự cấp scope sản phẩm, kho, nội dung, file, shipping, discounts, purchase_options. Đổi dữ liệu store vẫn hỏi từng việc | cả dự án | 2026-12-23 |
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
| Đẩy bản `dev` (kèm cài đặt hiện tại của người dùng) lên theme UNPUBLISHED #193039761704 "VN-003 settings-audit" để đo so sánh trước/sau, ghi đè nội dung cũ của theme đó; chỉ theme này (thay 192388989224 đã bị xóa) | cả dự án (người dùng "Ok, làm tiếp nhé") | 2026-12-23 |

## Trạng thái repo
- `dev`: xem `git log`; đã merge PRD-19, FIX-37, FIX-38, PRD-20a, FIX-39, PRD-20b, FIX-41. `docs/codebase-map.md` cập nhật @957e8cc (chưa có FIX-37, 19e, FIX-38, mô tả sản phẩm, PRD-20a). theme check 0 lỗi, 5 cảnh báo cũ. 12 file của NGƯỜI DÙNG (config/settings_data, `*-group.json`, `templates/*.json`, `site-header.liquid`, `header-nav.liquid`): không commit, không hoàn tác. hide_on_scroll: người dùng tắt ở header của mình, schema giữ bật. Theme dev 193003979048 cổng 9239.
- **Quyết định 2026-12-17 (người dùng): BỎ mọi trần byte JS**; cổng là A11y = 100, Perf > 90. Các số "trần JS" còn trong sổ/docs cũ chỉ là số đo tham khảo.
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- **Luật 2026-12-22 (người dùng):** LCP ≤ 2,5 s, mong muốn < 2,0 s, xử lý ở đợt refactor; trước đó chỉ cấm làm chậm thêm (đo: collection 2,85–3,01 s, product 2,46–2,64 s, home 1,90 s). Setting thân thiện §0.2; hiệu ứng §6.
- **2026-12-23 (người dùng):** chuẩn đặt tên CLAUDE §5.1 (file mới theo ngay, file cũ chờ refactor). Lead tự nêu phản biện (theme-lead 2b1). Rà Theme Store: CHƯA sẵn sàng nộp, 29 mục (`docs/refactor-backlog.md`, lộ trình `docs/plans/theme-store-gaps.md`). Subagent `security-engineer` (12-23): lượt đầu theo docs/tasks/security-pass-1.md, người dùng đã đồng ý. **Thứ tự CHỐT:** làm ĐỦ phần còn thiếu → test, sửa cho chuẩn → refactor chỉ khi người dùng ra lệnh. Đang làm: giỏ hàng G1 → G2 → trang chủ H1–H4 (`docs/plans/reference-home-cart.md`).
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14, 12-15, 12-17: firefox nojs treo; 12-20 perf-auditor subset: dựng công cụ + 15 lượt LH trong 1 lượt, dữ liệu đủ, lead tổng hợp) | ≤ 2 AC/lượt, AC nhiều vế = 1 AC/lượt, trần ~22 lượt; prompt ghi NGUYÊN lệnh đo; mọi lệnh script có `timeout 110`; 12-20 "ok": lượt dựng công cụ đo (script/proxy mới) tách khỏi lượt chạy đo (CLAUDE §13) |
| Popup newsletter tự mở che nút / cướp focus khi kiểm drawer (12-15 PRD-18 T03a; 12-20 mốc template: cart-drawer WebKit 7/9, search-drawer timeout) | ĐÃ KHẮC PHỤC 12-20: env `QA_NO_POPUP=1` (preview.cjs) cho mọi script không kiểm popup; lead ghi vào prompt mọi lượt kiểm storefront; README tools/qa |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (8; lần 8: 12-22 chính theme dev bị đẩy về /password → người dùng khởi động lại; lần 9: 12-23 01:39, ngay sau khi lead mở Playwright không qua preview.cjs, nghi là nguyên nhân, chưa chứng minh) | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt; script Lighthouse dùng phiên đã lưu, `BLOCK=theme|near` |
| Preview online chặn Playwright 429/403 (8; lần 8: 12-23 lead quên luật, chạy lighthouse-ab.mjs và so request thẳng lên store) | KHÔNG gọi online. Một bản: gzip-proxy + `lighthouse-store-cookie.mjs` qua theme dev. So trước/sau: `git archive dev` ra scratchpad + JSON người dùng, theme dev thứ hai cổng 9250 trên #193039761704, mỗi vế một gzip-proxy (9243, 9242), đo xen kẽ; request: `theme-requests-ab.cjs http://127.0.0.1:9250 http://127.0.0.1:9239` |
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
| product-page-plus | PRD-19 | **XONG-NỢ-KIỂM 12-23, đủ 5 đợt**, merge dev tới b6bb87b · docs/reports/product-page-plus-{c,d,e}.md · mobile Perf 96, A11y 100, LCP 2,57 s · nợ agent và CHỜ NGƯỜI: progress-history-2026-12-23.md (Grep "product-page-plus") |
| pre-order-product (cụm) | PRD-17 | 17a, 17b, 17c, 17d XONG · kế hoạch docs/plans/pre-order-product.md · 17d XONG-NỢ-KIỂM, merge dev ac646fe, handoff c6c3d17 |
| moc-template | — | ĐANG-LÀM 12-20 · Lighthouse (phần theme): mobile 98/92/92/95, desktop 99/94/94/98, A11y 100 ⇒ cổng ĐẠT · nợ agent XONG hết · CHỜ NGƯỜI: FIX-09 banner cookie (store thật), theme editor, NVDA/VO · docs/reports/template-milestone-20261220.md |
| product-buy-buttons, product-info, main-product, product-form-core, FIX-19 | PRD-17c/17b/17a/17r, FIX-19 | XONG / XONG-NỢ-KIỂM 12-12…12-14 · nợ chi tiết: progress-history-2026-12-18.md (Grep id) · NVDA/VO |
| localization-dropdown PRD-06b, shopify-account PRD-04b, slideshow-controls PRD-11c, header-layouts PRD-04c, main-cart PRD-18, product-recommendations PRD-17d, product-card-hover PRD-08c, quick-view PRD-14, main-collection PRD-16 | — | XONG-NỢ-KIỂM, đã merge dev · nợ chung: NVDA/VO, theme editor, iPhone, dữ liệu store (menu 3 cấp, nhiều ngôn ngữ), designer · nguyên văn từng block: progress-history-2026-12-23.md (Grep id) |
| product-card-mobile HỦY; fix-motion FIX-23/24/25, slideshow-controls-all PRD-11d, collection-banner PRD-15, product-card-swatch PRD-08b, product-card PRD-08, main-list-collections PRD-13, site-footer/trust-icons PRD-12b/12a | — | XONG-NỢ-KIỂM, đã merge dev · nợ (iPhone, editor, NVDA/VO, WebKit thẻ, designer): progress-history-2026-12-23.md (Grep id) |
| slideshow, newsletter-popup, search-drawer, cart-drawer, menu-drawer(+styles), localization, countdown-timer, site-header, announcement-bar, carousel, overlay-dialog | PRD-11,10,09,07,05,05b,06,05c,04,03,02,01 | XONG-NỢ-KIỂM, đã merge dev · nợ mốc template |
| FIX-01/02/06/09/10, FIX-HOVER, FR-TOKENS | FIX | XONG (FIX-09: 12-20 ĐẠT khi banner ẩn; CHỜ NGƯỜI banner hiện/Accept/Decline trên store thật) |
| FIX-20/21/22/26–30/32/33 | FIX | XONG, không nợ (FIX-08/11 HỦY) · chi tiết docs/reports/progress-history-2026-12-20.md |
| fix-ios-input-zoom | FIX-41 | **XONG-NỢ-KIỂM 12-23**, merge dev (xem `git log dev`) · docs/plans/fix-ios-input-zoom.md · N1 (77 dòng ≥ 16px), N2, N3 (lệch 0), A1, R1 ĐẠT (Chromium giả lập iOS), 1 vòng sửa · lead mở rộng sang `quantity-input` (4.5ch), người dùng chưa phản hồi · nợ: ô người nhận thẻ quà tặng, preset chữ khác · CHỜ NGƯỜI: N4 iPhone thật |
| fix-cart-file-link | FIX-39 | **XONG-NỢ-KIỂM 12-23** (SEC-02, 03, 04), merge dev (xem `git log dev`) · code bc9b90d · docs/plans/fix-cart-file-link.md · nợ: Firefox, WebKit, NVDA/VO, cảm ứng, trang bảng size thật |
| fix-video-focus | FIX-38 | XONG-NỢ-KIỂM 12-23 · nhánh fix/fix-38-video-focus, merge dev ee9875b · docs/plans/fix-video-focus.md · nợ: Firefox, WebKit, video tải lên thật, iPhone, NVDA/VO, editor |
| product-description | PRD-19 F08 | XONG-NỢ-KIỂM 12-23 · code 6bc0a91, docs 6263c89, merge dev ee9875b · nợ: Firefox, WebKit, đổi giá biến thể, NVDA/VO, iPhone, editor |
| reference-home-cart | PRD-20 | ĐANG-LÀM · G1 XONG, security-pass-1 XONG (docs/security-audit.md) → **G2 ĐÃ-CHỐT 12-23** (docs/plans/cart-tools.md: A + 3 mặc định; PRD-20b mã giảm giá + sau khi thêm → 20c vận chuyển → 20d sửa biến thể; merge từng phần) · **20b XONG-NỢ-KIỂM 12-23**, merge dev (xem `git log dev`), mọi task và nợ: docs/tasks/cart-tools-b.md, docs/reports/cart-tools-b.md · nợ: Back từ BFCache, so request với dev, câu `replaced`, Buy it now trên /fr thật, Firefox, WebKit phần còn lại, cảm ứng, editor · CHỜ NGƯỜI: NVDA/VO (T07-A4) · sau G2: H1 → H2 → H3 → H4 · docs/plans/reference-home-cart.md · **SEC-05 đã rõ 12-23** (người dùng nối thử: editor ghi `.value` → P1; FIX-40 ĐÃ-CHỐT cách A: docs/plans/fix-rich-text-metafield.md, làm sau khi 20b merge và **FIX-41** (iPhone phóng to ô nhập, ĐÃ-CHỐT 12-23, được sửa ĐÚNG một luật trong base.css: docs/plans/fix-ios-input-zoom.md), rồi **PRD-21a khối ứng dụng ĐÃ-CHỐT 12-23** docs/plans/app-blocks.md, rồi 20c) · **Điểm dừng (12-23): 20b merge dev 1cbc597, FIX-41 xong và merge dev → kế tiếp FIX-40 (bước đầu: task-planner lập docs/tasks; S1 cần người dùng cho phép ghi metafield thử) → PRD-21a → 20c → 20d · chưa commit: file của người dùng, .vscode/ · script đo 20b: `tools/qa/.state/prd-20b/`, mốc cùng giỏ `t07-before-samecart.json` (CART_VARIANT_IDS=68913452089640,68913452056872,68913452024104)** |
| cart-essentials | PRD-20a (G1) | **XONG-NỢ-KIỂM 12-23**, merge dev (xem `git log dev`) · code afbe05d, 5bc6fbb, 5dc7ea0, b124c13 · `/cart` mobile Perf 96, desktop 99, A11y 100, không chậm hơn trước · nợ: nút ví (store chưa có cổng), Firefox, WebKit ngoài thêm nhanh, forced-colors, NVDA/VO (nghe "Added to cart" một hay hai lần), iPhone, editor · số đo: docs/tasks/cart-essentials.md (Lịch sử) |
| unit-price | FIX-37 | **XONG-NỢ-KIỂM 12-23** · code 3054681, docs ec5f891 · 10/10 AC (Chromium), docs/reports/unit-price.md · nợ: Firefox, WebKit, NVDA/VO, theme editor, > 250 biến thể |
| settings-wiring | FIX-31 | XONG-NỢ-KIỂM 12-18 · merge dev 61f3a7c · nợ: SVG eye/tote-bag-minimal, ánh xạ basket, pill textarea (designer), favicon tab + NVDA/VO · chi tiết: progress-history-2026-12-18 |
