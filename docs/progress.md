# Sổ tiến độ (có commit từ 2026-12-06 qua nhánh chore/handoff-<ngày>, CLAUDE.md §11)

## Môi trường kiểm thử (kiểm 2026-11-29)
| Công cụ | Trạng thái |
|---|---|
| Node / npm | v24.21.0 / 12.2.1 |
| Shopify CLI | 5.2.1 (Theme Check 4.1.0) |
| tools/ (`tools/package.json`) | lighthouse 13.6.0 · @playwright/test 1.65.1 · @axe-core/playwright 4.14.1 · esbuild 0.28.2 |
| Trình duyệt Playwright | chromium-1255 (159), firefox-1572, webkit-2388 |
| MCP shopify-dev-mcp | Connected; `validate_theme` chạy được (2026-12-23) |
| Preview | Theme dev 193003979048, cổng 9239, lead tự bật/tắt khi cần (mục Quyền); probe `/` và `/cart.js` = 200 trước khi đo. Lighthouse: lead chạy nền `H2=1` gzip-proxy (https 9242) |

## Subagent refactor (2026-12-22)
Agent `.claude/agents/refactor.md` + luật `.claude/knowledge/refactor.md`. **Đợt refactor CHƯA mở**, chờ lệnh người dùng.

## Quyền đã cấp
(Quyền phạm vi hẹp của block đã XONG chuyển sang docs/reports/progress-history-2026-12-09.md, Grep "Quyền".)
| Quyền | Phạm vi | Ngày |
|---|---|---|
| TỰ CHỦ khi người dùng vắng: "trong ngày 24/12/2026 mọi đề xuất của bạn đều được chấp nhận", "bạn sẽ tự chủ tất cả" → lead tự chốt theo đề xuất của mình, ghi Biên bản "lead chốt theo quyền 24-12". Dùng Chrome đang đăng nhập dashboard Shopify của người dùng để thêm metafield, đổi setting, mở theme để thử (store dev-somehow). Lead tự giữ giới hạn: không push, không mở refactor (chờ lệnh riêng), không đụng đơn hàng, khách hàng, thanh toán, theme khác; ghi lại mọi dữ liệu đã thêm để dọn | HẾT HẠN cuối ngày 24-12-2026 | 2026-12-24 |
| Chạy subagent bằng Opus (Sonnet hết hạn mức tới 27-12): CHỈ ba lượt kiểm `outfits` Task.01-02a: rà CSS (ĐÃ DÙNG), FN Firefox + WebKit (ĐÃ DÙNG), a11y (còn). Việc khác, gồm builder sửa lỗi, hỏi lại | block home-h3, ba lượt | 2026-12-24 |
| Cài app Shopify Subscriptions (của Shopify, miễn phí) vào store dev-somehow, đúng các quyền đã trình (xem dữ liệu khách, chủ cửa hàng; sửa khách, sản phẩm, đơn, hợp đồng định kỳ, metaobject; xem báo cáo, theme). Màn hình cài đòi thêm quyền: DỪNG, hỏi lại. GỠ app trước dev→staging | một lần, app này | 2026-12-24 |
| Chạy subagent bằng Opus cho FIX-50: một lượt js-builder, một lượt code-reviewer, một lượt functional-qa (người dùng "ok"). ĐÃ DÙNG HẾT cả ba. Thêm lượt nào hỏi lại | block fix-app-selling-plan, ba lượt | 2026-12-24 |
| Dùng Chrome đã nối để TRẢ LUÔN các mục kiểm còn nợ mà trước chưa làm được (người dùng yêu cầu): chủ yếu theme editor thật. Trong phạm vi quyền Chrome đã ghi; không Save trừ khi ca thử cần, và phải trả lại như cũ | các block còn nợ | 2026-12-24 |
| Theme SẼ nộp Theme Store: mọi tính năng mới tra quy định trước khi trình | cả dự án | 2026-12-24 |
| Đợt refactor (chưa mở): theme mới ở thư mục riêng `refactor-project` (HỎI tên, vị trí, theme thử trước khi tạo), không ghi đè file cũ; tạo file mới tên chuẩn; người dùng duyệt phương án TRƯỚC, bảng file SAU (refactor.md 8c) | cả dự án | 2026-12-23 |
| Tối đa 2 luồng không trùng file; luồng 2 viết code ở worktree nháp, commit chính thức ở thư mục chính (CLAUDE.md 12.5 mục 1) | cả dự án | 2026-12-23 |
| Dùng Chrome đang đăng nhập của người dùng: CHỈ theme editor của theme 193003979048 (thêm/xóa khối thử, Save), giỏ hàng, đọc console/network; KHÔNG theme khác, đơn hàng, khách hàng, cài đặt cửa hàng | cả dự án, trong phạm vi nêu; chờ kết nối `claude --chrome` | 2026-12-23 |
| Mã thử `QA-ORDER-2`, `QA-ORDER` (store dev) | ĐÃ TẠO, xóa trước dev → staging | 2026-12-23 |
| 6 định nghĩa metafield và dữ liệu mẫu PRD-19 trên store dev-somehow (5 video có sẵn trong Files: chỉ gắn, không tải lại) | ĐÃ TẠO · XÓA cùng lô qa-test trước dev→staging | 2026-12-22 |
| Lead TỰ tắt/bật theme dev cổng 9239, KHÔNG hỏi lại. Chỉ dừng đúng PID của lệnh này, so sha1 file người dùng trước/sau, so JSON store với máy trước khi bật (cách bật: progress-history-2026-12-23.md, Grep "Lead tự tắt/bật") | cả dự án | 2026-12-23 |
| Tạo sp thử `qa-unit-price`, `qa-missing-combo`, `qa-six-sizes`, `qa-seven-sizes`, `qa-no-media`, `qa-video` (tag `qa-test`, tools/qa/qa-products.mjs) | ĐÃ TẠO · XÓA cùng lô qa-test trước dev→staging | 2026-12-13…23 |
| CLI store auth dev-somehow: người dùng tự cấp scope sản phẩm, kho, nội dung, file, shipping, discounts, purchase_options. Đổi dữ liệu store vẫn hỏi từng việc | cả dự án | 2026-12-23 |
| Cài công cụ kiểm thử cục bộ vào `tools/` | cả dự án | (theo theme-lead.md) |
| Lead tự dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) KHI ĐỦ: PID trong bản ghi không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án (người dùng "ok") | 2026-12-04 |
| Chạy `shopify theme dev` nền (store dev-somehow, port 9239) | cả dự án | 2026-11-29 |
| Ghi nợ kiểm (CLAUDE.md 12.4) | cả dự án | 2026-11-29 |
| Sản phẩm thử tag `qa-test` + collection `qa-test` (tools/qa/qa-products.mjs) | ĐÃ TẠO · XÓA trước dev→staging: `node qa/qa-products.mjs delete --store dev-somehow.myshopify.com` (từ tools/) | 2026-12-11 |
| Bộ sưu tập rỗng `qa-empty` trên store dev (thử tab trống, PRD-24; quyền tự chủ 24-12) | ĐÃ TẠO · XÓA trước dev→staging: `node qa/qa-empty-collection.mjs delete` (từ tools/) | 2026-12-24 |
| Merge CỤC BỘ vào `dev` (git-branch-manager "kiểm merge" → CẦN → "merge"; lead theme check sau; không main/staging/production; nợ kiểm không chặn) | cả dự án (người dùng "ok" 3 mặc định) | 2026-12-03 |
| Merge vào `dev` TỰ ĐỘNG: lead tự khởi động khi block XONG/XONG-NỢ-KIỂM (+ C2) hoặc FIX snapshot nhánh cuối, không chờ người dùng yêu cầu; vẫn chỉ `dev`, không push | cả dự án (người dùng "cho phép các subagent có thể merge… không phải chạy tay") | 2026-12-06 |
| Đẩy bản `dev` lên theme UNPUBLISHED #193039761704 "VN-003 settings-audit" để đo so sánh, ghi đè nội dung cũ; chỉ theme này | cả dự án | 2026-12-23 |

## Trạng thái repo
- `dev`: xem `git log`. `docs/codebase-map.md` cập nhật @957e8cc (chưa có FIX-37 trở đi). 12 file của NGƯỜI DÙNG (config/settings_data, `*-group.json`, `templates/*.json`, `site-header.liquid`, `header-nav.liquid`): không commit, không hoàn tác. hide_on_scroll: người dùng tắt ở header của mình, schema giữ bật.
- Bỏ mọi trần byte JS (người dùng 12-17); cổng là A11y = 100, Perf > 90.
- Luật storefront: mỗi lúc MỘT agent; proxy QA_BASE; seed giỏ bằng variant id cố định; tiền tệ/múi giờ theo Shopify Markets.
- LCP ≤ 2,5 s (mong muốn < 2,0 s) xử lý ở đợt refactor; trước đó chỉ cấm làm chậm thêm (đo: collection 2,85–3,01 s, product 2,46–2,64 s, home 1,90 s).
- Rà Theme Store: CHƯA sẵn sàng nộp, 29 mục (`docs/refactor-backlog.md`, lộ trình `docs/plans/theme-store-gaps.md`). **Thứ tự CHỐT 12-23:** làm ĐỦ phần còn thiếu → test, sửa cho chuẩn → refactor chỉ khi người dùng ra lệnh.
- Bài học: `.claude/knowledge/lessons.md` + `tools/qa/lessons-check.cjs` (`scan` chỉ báo phát hiện mới; mốc 28).
- **Yêu cầu dài hạn (2026-12-12): ĐỢT REFACTOR TOÀN BỘ** khi người dùng ra lệnh (lead không tự mở). Ghi ứng viên vào `docs/refactor-backlog.md` ngay khi phát hiện.

## Lỗi lặp (từ lần 2 → phân tích, đề xuất, khắc phục; chi tiết: progress-history-*.md, Grep dấu hiệu)
| Dấu hiệu | Trạng thái / luật đang áp dụng |
|---|---|
| Hết hạn mức tuần Sonnet 12-24 00:3x (có lại 18:00 27-12): code-reviewer dừng giữa chừng | Subagent mặc định Sonnet có thể lỗi 429 tới lúc đó; người dùng CHƯA duyệt chạy subagent bằng Opus. Commit cuối phiên dùng git-branch-manager với haiku |
| `git commit` bị "Permission … has been denied" | luật deny khớp chữ "pull…" trong nội dung commit. ĐÃ KHẮC PHỤC: tránh từ bắt đầu bằng push/pull |
| LEAD giao thiếu tình huống (FIX-44: 3 lượt) | ĐÃ KHẮC PHỤC 12-24: task-planner 6f, js-builder 1b; theo dõi |
| LEAD sửa CSS sau lượt đo mà không đo lại (P0 H1b, 12-24, lần 1) | bài học C9; mọi sửa CSS của lead phải đo lại đúng số đó |
| LEAD ghi luật trước khi hỏi rõ ý người dùng (12-23, 12-24: luật tên file refactor sửa 4 lần) | yêu cầu hiểu được hai cách thì hỏi trước rồi mới ghi |
| XUNG ĐỘT: PRD-20b có ô nhập mã giảm giá, Theme Store cấm | ĐÃ GỠ ở PRD-20c t00 (ebef696). Luật mới: theme-lead 2b2, compliance-auditor chế độ một tính năng |
| Agent kiểm hết lượt không báo cáo (tái diễn 12-14, 12-15, 12-17: firefox nojs treo; 12-20 perf-auditor subset: dựng công cụ + 15 lượt LH trong 1 lượt, dữ liệu đủ, lead tổng hợp) | ≤ 2 AC/lượt, AC nhiều vế = 1 AC/lượt, trần ~22 lượt; prompt ghi NGUYÊN lệnh đo; mọi lệnh script có `timeout 110`; 12-20 "ok": lượt dựng công cụ đo (script/proxy mới) tách khỏi lượt chạy đo (CLAUDE §13) |
| Popup newsletter tự mở che nút / cướp focus khi kiểm drawer (12-15 PRD-18 T03a; 12-20 mốc template: cart-drawer WebKit 7/9, search-drawer timeout) | ĐÃ KHẮC PHỤC 12-20: env `QA_NO_POPUP=1` (preview.cjs) cho mọi script không kiểm popup; lead ghi vào prompt mọi lượt kiểm storefront; README tools/qa |
| Proxy 9239 mất phiên mật khẩu / subagent thiếu STORE_PASSWORD (8; lần 8: 12-22 chính theme dev bị đẩy về /password → người dùng khởi động lại; lần 9: 12-23 01:39, ngay sau khi lead mở Playwright không qua preview.cjs, nghi là nguyên nhân, chưa chứng minh) | prompt chứa giá trị mật khẩu (không ghi file); lead curl /cart.js + trang trước mỗi lượt; script Lighthouse dùng phiên đã lưu, `BLOCK=theme|near` |
| Preview online chặn Playwright 429/403 (8) | KHÔNG gọi online. Một bản: gzip-proxy + `lighthouse-store-cookie.mjs`. So trước/sau: theme dev thứ hai cổng 9250 trên #193039761704, mỗi vế một gzip-proxy (9243, 9242), đo xen kẽ (cách làm: progress-history-2026-12-24.md, Grep "9250") |
| Theme dev `--theme-editor-sync` ghi đè file JSON bằng bản cũ sau merge (2: 12-17, 12-18) | dừng theme dev trước mỗi merge vào dev (CLAUDE §13). ĐÃ KHẮC PHỤC: không tái diễn ở các merge sau, gồm 12-22 (so sha1 trước/sau) |
| Theme dev 500 / Failed upload (sed -i, tmp, group trước section) | hook chặn sed/perl -i; .shopifyignore *.tmp.*; theme-dev-resync.cjs sau switch/merge — theo dõi |
| Theme dev GET 500 tài liệu chính chập chờn ~1/12 (12-15 FIX-01; trước đó "Failed to render section on Hot Reload 500" lúc sửa dở) (1) | script đo ghi status tài liệu, loại lượt != 200 rồi chạy bù; lần 2 → phân tích |
| Dừng Bash nền không tắt theme dev (2) | netstat -ano cổng 9239, dừng đúng PID |
| Lead giao git-branch-manager lệnh hook cấm (12-22: netstat) → merge dừng, tốn một lượt (1) | lead tự kiểm cổng 9239 và ghi kết quả vào prompt, không giao agent git kiểm |
| Tải lên theme dev báo "Invalid request", mọi trang 500 (2: 12-24 chiều, 12-24 17:36) | Đo 17:50–17:54: Shopify từ chối file có thẻ `<form … action=…>` viết tay (cả `cart_add_url` lẫn `search_url`); `{% form %}`, form không có action, file chữ 50 KB được nhận. `carousel.liquid` không có form cũng bị từ chối lúc 17:43, chưa rõ vì sao. Cùng file `product-set` được nhận lúc 17:33 ⇒ bộ lọc phía Shopify đổi theo thời điểm. 7 file cũ của theme cũng có thẻ này. Người dùng chốt đổi sang `{% form %}` ở mọi form có loại tương ứng (FIX-49; `product-set` ở PRD-25). Form tìm kiếm, bộ lọc: chờ Shopify |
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
| FIX-31, 37, 38, 39, 40, 41, 44, 45, product-description (PRD-19 F08) | FIX | XONG-NỢ-KIỂM 12-18…12-24, đã merge dev · nợ chung: Firefox, WebKit một phần, theme editor, NVDA/VO; FIX-41 chờ iPhone thật; FIX-31 chờ designer · nguyên văn: progress-history-2026-12-24.md (Grep id) |
| reference-home-cart | PRD-20 | ĐANG-LÀM · docs/plans/reference-home-cart.md · giỏ hàng, H1, H2 đã merge dev · **kế, ĐÃ-CHỐT:** H3 (`outfits`, `shoppable-gallery`) → H4 · **20d CHỜ NGƯỜI DÙNG** (docs/tasks/cart-tools-d.md câu 1) · hai khối Custom Liquid thử còn trong `overlay-group.json`, `cart.json` · CART_VARIANT_IDS=68913452089640,68913452056872,68913452024104 |
| cart-tools | PRD-20c | **XONG-NỢ-KIỂM 12-24**, merge dev 64157b7 · docs/tasks/cart-tools-c.md mục 7 · nợ: ghi chú từ /cart trên WebKit, Firefox, checkout thật, editor, iPhone, NVDA/VO · **CHỜ NGƯỜI DÙNG: ước tính vận chuyển (T03b), rủi ro Theme Store, đề xuất không xây** · `enqueue`, `runJob`, `TOOL_FORM` giữ cho 20d |
| home-h1 | PRD-23, FIX-46 | **XONG-NỢ-KIỂM 12-24**, merge dev a5383b5 · docs/tasks/home-h1{,b,c}.md · 6 section · Lighthouse mobile 92–93, desktop 94–96, A11y 100 · nợ: theme editor, NVDA/VO, iPhone (video), WebKit một phần, popup FIX-46 trang thật |
| home-h2 | PRD-24 | **XONG-NỢ-KIỂM 12-24**, đã merge dev (git log) · docs/tasks/home-h2.md mục 6 (quyết định, số đo) · `collection-tabs` 33e6426, c36428e; `shop-the-image` 07631b7; docs ed965d5 · Lighthouse vị trí 3: mobile 92–93, desktop 93–94, A11y 100 · nợ: theme editor, NVDA/VO, iPhone, sản phẩm chọn tay đều ẩn, quick view đang mở khi đổi tab · LCP mobile 2,8–2,9 s: đợt refactor |
| fix-card-price-zoom | FIX-48 | **XONG 12-24**, đã merge dev (git log) · docs/plans/fix-card-price-zoom.md · Chromium, Firefox, WebKit 0 giá bị che ở chữ 200 % · còn P2 nút cỡ, tên bị cắt: backlog |
| fix-form-tag | FIX-49 | **ĐÃ-CHỐT 12-24** (người dùng chốt phương án B) · docs/plans/fix-form-tag.md · 4 file: product-card, product-card-sizes, cart-drawer, main-cart; tìm kiếm và bộ lọc giữ form thường · làm SAU commit T01-02 của PRD-25, trước T03-04 |
| fix-app-selling-plan | FIX-50 | **XONG-NỢ-KIỂM 12-24** · nhánh fix/FIX-50-app-selling-plan 5b47923, merge `dev` 12-24 · docs/plans/fix-app-selling-plan.md (mục 4: số đo) · đủ ba lượt Opus đã duyệt · 15/15 ca Chromium, Firefox, WebKit; app thật trong editor đạt · nợ: ví thật, thiết bị thật, thẻ quà tặng (ô người nhận), dialog mở lúc thay vùng; tài liệu `main-product-js.md`, impact-map (doc-writer, gom với lô sau) · **CHỜ NGƯỜI DÙNG: FIX-51** (mở thẳng biến thể hết hàng thì trang không có form hoặc ô id, app gói định kỳ có thể hỏng; rà code, chưa thử): làm ngay bằng ba lượt Opus, hay sau 27-12 (mặc định) |
| home-h3 | PRD-25 | **ĐANG-LÀM 12-24** (lead chốt theo quyền trong ngày) · docs/plans/home-h3.md, docs/tasks/home-h3.md (ĐÃ DUYỆT, D1–D11) · **Điểm dừng (mới nhất):** T01-02a đã commit cb1b732, ghi chú editor ef7d463 ở nhánh `docs/PRD-25-home-h3-editor-notes` (nhánh cuối, Task.03-04 xếp chồng lên đây), chưa merge `dev`; thử theme editor đạt (docs/tasks/editor-debts.md E13); kế: FIX-49 → Task.03-04, chờ model cho builder. **Trước đó:** làm tiếp 17:30 sau reset máy (theme dev, proxy 9242 đã bật; 12 file người dùng khớp sha1; JSON store khớp máy; `validate_theme` sạch 5 file, chạy lại sau lượt sửa CSS). Task.01-02a: code xong (18:13, `product-set` dùng `{% form %}`, trang xem thử 200, F1–F5 đo lại đạt, `validate_theme` sạch). FQ Chromium: N1, N2, N4, P1 ĐẠT; P1 phải sửa: ô chọn cỡ cắt chữ ở 320 và ở chữ 200 % (css-builder). CR rà nhỏ: 1 P1 escape ĐÃ SỬA; đã gỡ `product-id` (form không JS và `/cart/add.js` đủ 4 món). Ô chọn ĐÃ SỬA (Chromium tự đo: chữ 100 % ở 320–1440 hết cắt, axe 0, CSS 2.049 B; chữ 200 % ở 320/375 còn cắt tên cỡ dài vì select không xuống dòng: AA xét 1.4.4). **12-24 18:40 TIẾP TỤC**, theme dev và proxy đã bật lại (JSON store khớp máy). CR rà CSS ô chọn XONG (Opus): 0 P0, 1 P1, 3 P2, CHƯA SỬA, danh sách ở docs/tasks/home-h3.md Lịch sử. FN XONG (Opus): N3 ĐẠT Chromium, WebKit; N4 ĐẠT Firefox, WebKit; nợ: Firefox tắt JS (Playwright crash). **12-24 19:00 người dùng nói TIẾP TỤC**; Chrome ĐÃ NỐI được (không cần sửa registry); theme dev, proxy 9242 đang chạy. Lead chốt ngưỡng 19em. F1 (`sizes`), F2 (`@supports`, 19em) ĐÃ SỬA bằng builder Haiku, lead đo lại: 360/375/390/768 hiện đủ tên cỡ, theme check 0 error, `validate_theme` sạch 6 file; nhánh ảnh NGANG của `sizes` CHƯA KIỂM (store không có ảnh sản phẩm ngang). A1 ĐẠT. **T01-02a XONG, commit cb1b732** (nợ: Firefox tắt JS, `sizes` ảnh ngang, editor, NVDA/VO, iPhone). Kế: FIX-50 (sửa trên cây này, chuyển nhánh từ `dev` lúc commit); FIX-49; Task.03-04. App Shopify Subscriptions ĐÃ CÀI; khối app nhận đúng ở Product page; tìm ra FIX-50 · nhánh `feat/PRD-25-home-h3-t01-02-outfits` · còn thay đổi chưa commit: có (outfits, _outfit, product-set, button, 2 locale, plan, task) |
| collection-facets-live | PRD-22 | **XONG-NỢ-KIỂM 12-24**, merge dev 9e5e072 · docs/tasks/collection-facets-live.md mục 5 · nợ: theme editor thật (người dùng cho ghi nợ), Safari/iPhone, NVDA/VO, Firefox, F5 collection rỗng, tiền tệ có phần lẻ · Chrome không nối được: tiện ích nối với Claude Desktop → thoát hẳn Claude Desktop, mở lại Chrome, /chrome |
| cart-essentials | PRD-20a (G1) | **XONG-NỢ-KIỂM 12-23**, đã merge dev · docs/tasks/cart-essentials.md (Lịch sử) · nợ: nút ví (store chưa có cổng), Firefox, WebKit, NVDA/VO, iPhone, editor |
