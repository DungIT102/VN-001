# product-recommendations — kế hoạch task (PRD-17d)
Nguồn: `docs/plans/product-recommendations.md` (Biên bản chốt 2026-12-14), spec `pre-order-product.md` §2.6, §3, §9.3, §10–13, codebase-map §13 @194a119, Shopify Dev (Product Recommendations API reference, tra 12-14). 2026-12-14, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a 12-14).

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) có JS (`assets/product-recommendations.js`); (2) sửa `templates/product.json` (mọi PDP); (3) 3 trạng thái đổi giao diện (ẩn chờ, có thẻ, rỗng/lỗi) + nạp lại editor; (5) nạp dữ liệu product động (API). Tiêu chí (4) đạt (ảnh thẻ lazy) nhưng không đủ.
**Rủi ro perf (cấp block):** (a) ảnh LCP KHÔNG: thẻ chèn sau khi cuộn, `loading: 'lazy'` (kế hoạch §5, §8) · (b) JS lúc tải CÓ: module `defer` + IO, trần template product 7.211 → ≤ 7.870 B gz · (c) CÓ: chèn lưới cao vài trăm px; PDP ngắn (`qa-no-media`, 1440) có thể đặt section trong màn hình đầu · (d) CÓ: `{% stylesheet %}` gộp vào `styles.css` mọi trang (FIX-12); `templates/product.json` chạm mọi PDP → perf-auditor cấp block: **có**.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section (markup, schema), `templates/product.json`, locale | 0,5 | `dev` @194a119 | `feat/PRD-17d-product-recommendations-t01-frame` |
| 02 Nội dung + style | có | liquid-builder + css-builder | section (nhánh `performed?`, `{% stylesheet %}`, `{% style %}`) | 0,75 | 01 | `…-t02-content-style` |
| 03-04 Hành vi + trạng thái (gộp) | có | js-builder | `assets/product-recommendations.js` | 0,75 | 02 | `…-t03-04-behavior-states` |
| 05 i18n | có (chỉ `en`) | liquid-builder | locale, chuỗi section | 0,25 | 03-04 | `…-t05-i18n` |
| 06 / 07 | cấp block (rủi ro b, c, d) | perf- / a11y-auditor | — | 0,5 | 05 | `perf/`, `a11y/PRD-17d-product-recommendations-t06/07` nếu đổi file |
Tổng 2,75 ngày (ban đầu, chưa hiệu chỉnh).

**Gộp 03+04** (Được: 1 nhánh, 1 lượt kiểm, không tách giả một file JS · Mất: diff lớn hơn): rỗng/lỗi = giữ `hidden` (không CSS mới, kế hoạch §5, §7), editor = vòng đời JS; vẫn ≤ 1 ngày. Tách thì T04 gần rỗng mà thêm lượt storefront. **Đề xuất: gộp.**
**Fixture:** `templates/product.qa-product-recommendations.json` (gitignored, KHÔNG stage), `/products/qa-three-options?view=qa-product-recommendations`: `main` + A (mặc định 4/4/"1", scheme-1) + B (2/2/"2", scheme-2); count 10 / cột 5: sửa fixture khi kiểm.
**Rủi ro dữ liệu:** store dev ít sp → API `related` có thể trả < N hoặc 0. T01 đo `/recommendations/products.json?product_id=<id>&limit=10` cho `qa-three-options`, `qa-one-image`, `qa-no-media`, ghi số vào báo cáo. Rỗng/lỗi luôn kiểm được (sp 0 gợi ý, `page.route` 404/abort). Được nợ kiểm (quyền 11-29) khi API < N: T02-N2 vế count 10, T03-04-N1 vế "đúng N". Không nợ: R, P đọc code, rỗng/lỗi.
**Storefront:** mỗi lượt ≤ 2 AC hoặc 1 trình duyệt, trần ~22–24; mở qua `tools/qa/preview.cjs`, `settle()` trước axe/đo (CLAUDE §13).

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| AC-17d-1 | T01-N1, T02-N1, T02-N2, T03-04-N1 | N |
| AC-17d-2 | T01-N1, T03-04-N2 | N |
| AC-17d-3 | T01-P1, T02-P1, T02-P2, T03-04-P1, T03-04-P2, T06-P1, T06-P2 | P |
| AC-17d-4 | T01-A1, T02-A1, T03-04-A1, T05-A1, T07-A1, T07-A2 | A |
| AC-17d-5 | T03-04-N3 | N |
| AC-17d-6 | T03-04-N4 | N |
Lỗ hổng: AC-17d-4 vế "`aria-labelledby` trỏ heading header-text" không làm được trong phạm vi (xem §4 mục 1); AC-17d-5 vế quick view phụ thuộc Câu hỏi 2.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03-04 → 05 → (06 ∥ 07). Chỉ cần `dev` @194a119 (17a–17c đã merge). Dùng lại nguyên trạng `product-card` (snippet + JS), `header`, `header-text`.

## 3. Chi tiết từng task
**Task xong khi** (mọi task): mọi AC ĐẠT kèm bằng chứng (hoặc nợ kiểm được phép ở §0), DoD tầng theo CLAUDE §9 đạt, cổng lead qua.

### Task.01 — Khung (section, schema, template, fixture)
- **Mục tiêu:** section rỗng `hidden` có hợp đồng DOM §5, schema 4 setting, đặt sau `main` trên PDP. liquid-builder · 0,5. **Đầu vào:** kế hoạch §3–5.
- **Làm:** gốc `<section>` đúng kế hoạch §5 (`id`, `data-product-recommendations`, `data-url` = `routes.product_recommendations_url` + `product_id`, `limit`, `section_id`, `intent=related`; `data-product-card-src` = `'product-card.js' | asset_url`; `hidden`); schema 4 setting (§4); preset + `templates/product.json` (sau `main`); fixture; khóa tối thiểu; đo số gợi ý (§0).
- **KHÔNG làm:** nhánh `recommendations.performed?` (02), CSS, `<script>` (03-04), sửa `product-card*`, `header*`, `main-product*`.
- **File được phép sửa:** `sections/product-recommendations.liquid`, `templates/product.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/pre-order-product.md`, `docs/plans/product-recommendations.md`, `docs/tasks/product-recommendations.md`. Fixture `templates/product.qa-product-recommendations.json` tạo nhưng không stage.
- **Rủi ro perf:** (a) không ảnh · (b) 0 JS · (c) `hidden` = 0 px · (d) chưa CSS; `product.json` chạm mọi PDP (đo ở T06).
- **LƯU Ý:** (1) Preset chỉ khai giá trị khác default: `header.show_buttons: false`; `header_text`: `heading` "Related products", `subheading` "", `description` "". KHÔNG khai `alignment: left` (default `blocks/header.liquid:95` đã là `left`; kế hoạch §3 ghi trùng, đã báo lead). Chữ mẫu đặt ở `default` của block con; preset chỉ ghi khác biệt. (2) Header static: preset `"header": {"static": true, …, "blocks": {"header_text": {"static": true, …}}}`, schema section không khai `blocks` (CLAUDE §13); `templates/product.json` ghi cùng giá trị, thiếu thì PDP hiện "Heading"/"Subheading". (3) Theme dev upload 0 "Failed"; sau đổi nhánh chạy `theme-dev-resync.cjs` (template lên trước section, CLAUDE §13). (4) API 404 khi `section_id` sai (Shopify Dev): dùng `section.id`, không tự ghép. (5) Khóa nhãn dùng lại `t:main_collection.settings.columns_*` nếu cùng nghĩa (§0.5-4).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `curl` fixture (tải thường): mỗi instance đúng 1 `section[data-product-recommendations][hidden]`, `id` khác nhau, `data-url` chứa `product_id=<id>`, `limit=4`/`limit=2`, `section_id=` = id section, `intent=related`; 0 `<ul>`/heading bên trong | grep HTML, đếm | functional-qa | HTML | AC-17d-1, AC-17d-2 |
| AC-T01-N2 | N | `/products/qa-three-options` (template thường): section xuất hiện ngay sau `.main-product` (thứ tự `shopify-section`) | grep thứ tự | functional-qa | HTML | AC-17d-1 |
| AC-T01-P1 | P | 0 `<script>`, `{% javascript %}`, `<img>` trong file; khung tải thường ≤ 3 node | grep + đếm HTML | code-reviewer | log | AC-17d-3 |
| AC-T01-A1 | A | Gốc là `<section>`; 0 id trùng trên trang fixture (2 instance); `heading_tag` header-text = h2 (PDP đã có h1) (1.3.1) | `curl` + đếm id | code-reviewer | HTML | AC-17d-4 |
| AC-T01-R1 | R | Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs sections/product-recommendations.liquid`); `theme check --path .` 0 error; theme dev upload 0 "Failed"; `validate_theme` sạch; diff ⊆ danh sách | lệnh, `git diff --stat` | code-reviewer | log | DoD |
| AC-T01-R2 | R | 3 setting mới (`products_to_show`, `columns_desktop`, `columns_mobile`) có lý do ở kế hoạch §4; 0 trùng nghĩa `settings_schema.json`; nhãn/info không kỹ thuật; thêm section mới hiện đúng P09 (4 thẻ, 4 cột); §0.5 luật 1–5 không còn P1 | bảng setting ↔ toàn cục; bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | §0.2, §0.5 |
**Lượt kiểm:** functional-qa (N1+N2), code-reviewer. **Đầu ra:** hook `[data-product-recommendations]`, `data-url`, `data-product-card-src`, id `ProductRecommendations-<section.id>`, 4 setting id, khóa tối thiểu, số gợi ý mỗi sp thử.

### Task.02 — Nội dung + style
- **Mục tiêu:** phản hồi API in header + lưới thẻ đúng cột. liquid-builder (Liquid) + css-builder (CSS) · 0,75. **Đầu vào:** T01.
- **Làm:** khi `recommendations.performed?` và `products_count > 0`: header static + `__grid` theo kế hoạch §5 (`product-card` với `id_prefix: section.id`, `sizes` theo cột, `loading: 'lazy'`); 0 sp: không in gì; CSS theo kế hoạch §6 (`{% style %}` chỉ khi khác default).
- **KHÔNG làm:** JS, CSS thẻ (tầng 3 của snippet), `main-collection`, base.css.
- **File được phép sửa:** `sections/product-recommendations.liquid`.
- **Rủi ro perf:** (a) ảnh thẻ lazy, không `fetchpriority` · (b) 0 JS · (c) lưới chỉ có trong phản hồi · (d) stylesheet vào `styles.css` mọi trang: ≤ 0,4 KB.
- **LƯU Ý:** (1) Không đặt `display` lên gốc `.product-recommendations` (dù `base.css:456` có `[hidden]{display:none !important}`, giữ `hidden` là nguồn duy nhất); lưới đặt trên `__grid`. (2) `sizes` theo cột (768 px): logic giống `main-collection.liquid:176–177` → ghi P2 (§0.5-4, kế hoạch §6 đã nhận), không sửa main-collection. (3) Không truyền `quick_view` (Câu hỏi 2). (4) Link thẻ có `pr_*` do Shopify thêm (Shopify Dev): giữ `product.url`. (5) [P2 dời từ T01 code-reviewer] `data-url` in `&` thô (section:8/16): thêm `| escape` khi in (dataset tự giải mã); `columns_*` phải được dùng ở T02 (cầu nối `--stf-pr-cols-*`).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Mở trực tiếp `/recommendations/products?product_id=<qa-three-options>&limit=4&section_id=<A>&intent=related`: header "Related products" + `ul[role=list]` có số `<li>` = min(4, số gợi ý); sp 0 gợi ý: 0 `<ul>`, 0 heading | `curl` 2 sp | functional-qa | HTML | AC-17d-1 |
| AC-T02-N2 | N | Fixture, phản hồi chèn tay (`preview.cjs` + innerHTML): 1440 cột = `columns_desktop` (4; 2; 5), 375 cột = `columns_mobile` (1; 2), khe = `--stf-product-grid-gap` ±1 px, tiêu đề trái; so P09 0 lệch P0/P1; count 10 → 10 thẻ (nợ kiểm nếu API < 10) | rect + ảnh, `settle` | design-fidelity-qa | ảnh, bảng | AC-17d-1 |
| AC-T02-P1 | P | CSS block ≤ 400 B min (trần ước tính, chốt sau đo đầu); `stylesheet-comments.cjs` 0; `{% style %}` 0 dòng khi setting = default; mọi `<img>` thẻ `loading=lazy`, 0 `fetchpriority=high` | `node qa/css-size.cjs ../sections/product-recommendations.liquid`; grep phản hồi | code-reviewer | số, log | AC-17d-3 |
| AC-T02-P2 | P | DOM section ngoài thẻ ≤ 60 node (`section *` − Σ`[data-product-card] *`); `sizes` khớp độ rộng thẻ thật ±10% ở 1440 cột 4 và 375 cột 1 | evaluate trên fixture sau chèn | design-fidelity-qa | số | AC-17d-3 |
| AC-T02-A1 | A | Sau chèn, scheme-1 và scheme-2: axe trong section 0 vi phạm mọi mức (1.4.3, 1.3.1); 320 px scrollWidth = 320 (1.4.10) | axe giới hạn section, `settle` | a11y-auditor | JSON | AC-17d-4 |
| AC-T02-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc CSS `product-card` tầng 3, trừ khai báo có chú thích lý do; 0 hard-code (§6) | bảng khai báo ↔ dòng | code-reviewer | bảng | DoD |
| AC-T02-R2 | R | §0.5 luật 1–5 không còn P1 (Liquid không chứa luật style; không chọc class `product-card__*`); theme check 0 error; diff chỉ file trên | đọc, lệnh | code-reviewer | bảng | §0.5 |
**Lượt kiểm:** functional-qa (N1), design-fidelity-qa (N2+P2), a11y-auditor, code-reviewer. **Đầu ra:** `.product-recommendations__grid`, `--stf-pr-cols-*`, byte CSS thật.

### Task.03-04 — Hành vi + trạng thái (IO, fetch, chèn, rỗng/lỗi, editor)
- **Mục tiêu:** cuộn gần → fetch một lần → chèn; rỗng/lỗi giữ ẩn; chịu editor. js-builder · 0,75. **Đầu vào:** `data-url`, `data-product-card-src` (T01), phản hồi (T02).
- **Làm:** theo kế hoạch §7 (custom element hoặc `[data-product-recommendations]`, ghi lý do); không có `__grid` trong phản hồi → giữ `hidden`; `<script type="module" src defer>` trong section; chờ `load` (hoặc `document.readyState === 'complete'`) rồi mới `observe`.
- **KHÔNG làm:** focus, `aria-live`, `product-card.js`, CSS, Liquid khác.
- **File được phép sửa:** `assets/product-recommendations.js`, `sections/product-recommendations.liquid` (chỉ thẻ `<script>` và thẻ gốc).
- **Rủi ro perf:** (a) không · (b) CÓ: ≤ 660 B gz · (c) CÓ: chèn ngoài viewport · (d) không.
- **LƯU Ý:** (1) Phần tử `hidden` không có hộp → IO không bao giờ báo giao: quan sát phần tử bao có hộp (`.shopify-section` cao 0 vẫn được IO báo), không quan sát gốc `hidden`. (2) `<script>` đặt NGOÀI gốc; module cùng URL chạy MỘT lần cho n instance → xử lý mọi instance và instance editor thêm sau. (3) `<script>` trong HTML chèn không chạy: `import()` URL `data-product-card-src` (trùng URL `main-product.liquid:14` → một instance module, `window.productCardQuickAdd` chặn đăng ký trùng, `product-card.js:8`). (4) 404/422/mạng/`!ok`: nuốt lỗi, 0 `console.error` (Shopify Dev: 404 khi section/product không tồn tại, 422 thiếu `product_id`). (5) Không `innerHTML` chuỗi tự dựng (§0.5-2): dùng nội dung phần tử từ `DOMParser`. (6) [P2 dời từ T01] static block `header` nằm trong nhánh `performed?` → ở tải thường editor không thấy block header trong cây; T03-04-N4 kiểm editor ghi rõ hành vi này (sau khi JS chèn có hiện không), doc-writer ghi ở C2.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-04-N1 | N | Fixture 1440 + 375: cuộn tới section → A hiện header + N thẻ (N = min(setting, số gợi ý); đúng N là nợ kiểm nếu API < N), B hiện ≤ 2 thẻ độc lập; `hidden` gỡ | Playwright `mouse.wheel`, đếm | functional-qa | log, ảnh | AC-17d-1 |
| AC-T03-04-N2 | N | `page.route` trả 404, 422, abort mạng, và sp 0 gợi ý: section vẫn `hidden`, cao 0, 0 tiêu đề, 0 lỗi console | 4 kịch bản, `console` listener | functional-qa | log | AC-17d-2 |
| AC-T03-04-N3 | N | Sau chèn: swatch đổi ảnh, quick add thêm vào giỏ (drawer mở); `product-card.js` request đúng 1 lần, `customElements`/listener không trùng (bấm quick add 1 lần → `/cart.js` +1) | network log + `/cart.js` | functional-qa | log | AC-17d-5 |
| AC-T03-04-N4 | N | Editor: đổi `products_to_show`, sửa heading header → section nạp lại vẫn hiện gợi ý; sau 3 lần nạp lại, 1 cuộn → đúng 1 fetch/instance, 1 quick add → `/cart.js` +1 | editor + network | functional-qa | log, ảnh | AC-17d-6 |
| AC-T03-04-P1 | P | `product-recommendations.js` ≤ 660 B gz; 0 đọc-ghi layout xen kẽ | `node qa/js-size.cjs ../assets/product-recommendations.js`, đọc | code-reviewer | số | AC-17d-3 |
| AC-T03-04-P2 | P | 375 không cuộn: 0 request `/recommendations/`; cuộn tới cách section ≤ 1 viewport: đúng 1/instance; cuộn tiếp: 0 thêm; không trên đường LCP: request đầu bắt đầu SAU `loadEventStart` VÀ SAU `responseEnd` của ảnh LCP (Resource Timing của URL ảnh trong entry `largest-contentful-paint`), fixture gốc không đệm, 375 và 1440, ≥ 3 lần mỗi cỡ, mọi lần. Không tính: mốc vẽ LCP (`startTime`/renderTime, có thể sau `load` do giải mã) | network + Resource Timing + `largest-contentful-paint` | perf-auditor | log | AC-17d-3 |
| AC-T03-04-A1 | A | Sau chèn: `document.activeElement` không đổi, 0 `aria-live`/`role=status` mới; Tab từ phần tử cuối `.main-product` vào thẻ đầu theo thứ tự DOM (2.4.3, 4.1.3) | script Tab | a11y-auditor | log | AC-17d-4 |
| AC-T03-04-R1 | R | §0.5 luật 1–5 không còn P1 (không style inline, không markup tự dựng, không chọc `product-card__*`); `AbortController` hủy IO + fetch khi gỡ; theme check 0 error; diff ⊆ danh sách | đọc, lệnh | code-reviewer | bảng | §0.5, DoD |
**Lượt kiểm:** functional-qa (N1+N2; N3; N4), perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** hợp đồng JS thật (cách gắn, sự kiện), byte gz.

### Task.05 — i18n
- **Mục tiêu:** 0 chuỗi cứng; khóa đủ. liquid-builder · 0,25. **Đầu vào:** T01–T03-04.
- **Làm:** rà chuỗi cứng section; hoàn thiện khóa schema; chuỗi dài 1,5×. KHÔNG thêm `aria-label` cho `<section>` (Biên bản 12-14).
- **KHÔNG làm:** dịch ngôn ngữ khác (repo chỉ `en`), sửa `header*`.
- **File được phép sửa:** `sections/product-recommendations.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`.
- **Rủi ro perf:** (a)–(d) không: chỉ chuỗi.
- **LƯU Ý:** (1) Filter `t` tự escape nội suy, không `| escape` (CLAUDE §13). (2) Mọi khóa `t:` schema tồn tại (khóa thiếu → editor hiện khóa thô). (3) [P2 dời từ T03-04 code-reviewer vòng 2] `sections/product-recommendations.liquid:48` bỏ `defer` thừa trên `<script type="module">` (module mặc định đã defer; chỉ khi task này đụng file đó).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi hiển thị cứng trong `sections/product-recommendations.liquid` (markup + `aria-*` + nhãn/info/name schema); mọi khóa `t`/`t:` của file có trong `en.default.json`/`en.default.schema.json`. Không tính: giá trị nội dung preset (`heading: "Related products"`, quy ước repo như `trust-icons`), chú thích `{% comment %}` | grep + so khóa | code-reviewer | bảng | DoD |
| AC-T05-A1 | A | Gốc `<section>` KHÔNG có `aria-label`/`aria-labelledby` (Biên bản 12-14), trong section có đúng 1 `h2` khác rỗng; heading dài 1,5× (nhân chữ h2 bằng `page.evaluate` sau khi section hiện, instance A của `/products/qa-three-options?view=qa-product-recommendations`, không sửa file) ở 320: `document.documentElement.scrollWidth ≤ clientWidth` (1.4.10, 4.1.2) | CDP AX + đo | a11y-auditor | log | AC-17d-4 |
| AC-T05-R1 | R | theme check 0 error; JSON locale hợp lệ; diff chỉ 3 file | lệnh | code-reviewer | log | DoD |
**Lượt kiểm:** code-reviewer, a11y-auditor.

### Task.06 — Rà soát perf (cấp block)
perf-auditor · `/products/qa-three-options` + fixture; đổi file thì nhánh `perf/…-t06`. **Rủi ro perf:** (a) không · (b), (c), (d) có (§0).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | JS lúc tải template product ≤ 7.870 B gz (tổng `js-size.cjs` các `<script src>` theme lúc tải); Lighthouse hồ sơ THEME (`lighthouse-store.mjs`, BLOCK) mobile + desktop, trung vị ≥ 5 lần: Perf ≥ 91 | lệnh | perf-auditor | summary JSON | AC-17d-3 |
| AC-T06-P2 | P | CLS cuộn hết trang (chặn font) 1440/375 trên `qa-three-options` và `qa-no-media`: trang ≤ 0,1, shift do chèn section ≤ 0,001 | script CLS mới `tools/qa/product-recommendations-cls.cjs` | perf-auditor | JSON | AC-17d-3 |

### Task.07 — Rà soát a11y (cấp block)
a11y-auditor · fixture sau chèn, scheme-1/2, 1440/375/320; đổi file thì nhánh `a11y/…-t07`. **Rủi ro perf:** (a)–(d) không đổi gì (chỉ rà a11y).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe toàn trang 0 vi phạm mọi mức; Lighthouse A11y = 100 (cùng lượt T06 hoặc axe); forced-colors có viền focus thẻ (ảnh) | axe + ảnh | a11y-auditor | JSON, ảnh | AC-17d-4 |
| AC-T07-A2 | A | Bàn phím trọn luồng: Tab qua mọi thẻ, quick add, ra footer; 400% không cuộn ngang; NVDA/VoiceOver: CHỜ NGƯỜI | script + người | a11y-auditor | log | AC-17d-4 |

## 4. Rủi ro và điểm cần người quyết
1. **Mâu thuẫn AC-17d-4:** `aria-labelledby` trỏ heading không làm được (`blocks/header-text.liquid:35` không in `id`, file KHÔNG ĐỘNG) → Câu hỏi 1.
2. **Kế hoạch §3 preset `alignment: left` trùng default** (`blocks/header.liquid:95`) → bỏ khỏi preset/template.
3. PDP ngắn đặt section trong màn hình đầu → chèn gây CLS thấy được: T06-P2 đo `qa-no-media`; vượt thì lead bàn.

## 5. Câu hỏi mở
1. Tên landmark: `aria-label` qua `t` hay sửa `header-text` in id (ngoài phạm vi)? Người dùng. Mặc định: `aria-label`.
2. Quick view trên thẻ gợi ý: PDP không in `quick-view-dialog`. Người dùng. Mặc định: không truyền `quick_view` (không icon), AC-17d-5 hiểu là swatch + quick add.
3. Thêm ≥ 10 gợi ý thủ công (Search & Discovery) cho `qa-three-options`? Người dùng. Mặc định: không; AC count 10 thành nợ kiểm nếu API < 10.
4. Khoảng đệm trên/dưới section (spec không ghi số): Lead. Mặc định: token khoảng section như `main-collection`.

## Lịch sử thay đổi
- 2026-12-14: tạo bản DỰ THẢO.
- 2026-12-14 lead duyệt G2a: Câu hỏi 1–3 theo mặc định (đã ghi Biên bản kế hoạch, chuyển người dùng, đổi được); §4.1 `aria-label` qua `t`; §4.2 bỏ `alignment: left`; Câu hỏi 4: token khoảng section như `main-collection`. Trạng thái: ĐÃ DUYỆT.
- 2026-12-14 lead: AC-T02-N1 vế "sp 0 gợi ý" không có dữ liệu thật (64 sp store dev đều có gợi ý; id sai trả 404) → chứng minh bằng đọc code nhánh `products_count > 0` (code-reviewer T02) + T03-04-N2 (`page.route` trả section rỗng); không tính nợ.
- 2026-12-14 người dùng "ok" sau T02-A1 vòng 1 (axe target-size `a.product-card__title` 375 cột 1 bị che, gốc ở snippet): T02 THÊM file được phép sửa `snippets/product-card.liquid` (chỉ sửa phần gây che tiêu đề; css-builder, liquid-builder nếu gốc ở markup); thêm AC-T02-A2: axe 0 vi phạm trên thẻ ở `/collections/all` 375 và 1440 (cột mặc định) + fixture recommendations 375 cột 1 (hồi quy snippet), người kiểm a11y-auditor; code-reviewer rà blast radius snippet (impact-map ở C2). BỎ `aria-label` + khóa `product_recommendations.label` (section thường, h2 đủ điều hướng; AC-17d-4 và AC-T01-A1 hiểu "gốc `<section>` không aria-label"). AC-T02-A1 vế reflow đọc là `scrollWidth ≤ clientWidth`.
- 2026-12-14 lead (vòng 2): css-builder chẩn đoán target-size là artifact đo (script cuộn tâm section rec_a cao ~2112 px, thẻ 1 lọt 8,5 px dưới header dính; cuộn chính tiêu đề về giữa → 0 vi phạm) → `snippets/product-card.liquid` KHÔNG đổi; AC-T02-A2 N/A (không có thay đổi snippet để hồi quy). AC-T02-A1 đo lại với vị trí nghỉ = cuộn phần tử bị báo về giữa.
- 2026-12-15 lead (người dùng "ok" B): T03-04-P2 vế 4 trượt trên fixture 1440 (fetch trước LCP 332 ms, section cách đáy viewport 41 px) → JS chờ `load` rồi mới quan sát; trần file 600 → 640, product 7.800 → 7.850 B gz (Biên bản 12-15).
- 2026-12-15 lead (người dùng "Có", CLAUDE §14 vượt ≤ 20% sau đo đầu): vòng 2 đo 647 B gz → trần file 640 → 660, product 7.850 → 7.870 B gz; 2 P2 vòng 1 (closest null, Map→WeakMap) bỏ vì byte.
- 2026-12-15 lead (người dùng "ok" A, AC trượt 2 lần §12.3): T03-04-P2 vế 4 vòng 2 trượt 1/3 lần ở 1440 (load 1571, request 1581, LCP vẽ 1724); ảnh LCP eager (`_product-media.liquid:58`) tải xong trước `load` → AC sai mốc (vẽ ≠ tải); sửa vế 4 = sau `load` + sau `responseEnd` ảnh LCP; code không đổi.
- 2026-12-14 lead (T03-04 vòng 1): AC-T03-04-N2 "0 lỗi console" hiểu là 0 `console.*` do theme + 0 `pageerror`/`unhandledrejection`; dòng "Failed to load resource" Chromium tự ghi cho fetch 404/422/abort là log trình duyệt, không tính (theme không tắt được). AC-T03-04-P2 vế "không cuộn: 0 request": fixture thật có section ở top ≈ 941 px (< 2 viewport) nên IO rootMargin 100% bắn lúc tải là đúng thiết kế; perf-auditor chứng minh trên trang có khoảng đệm > 2 viewport trước section (chèn bằng `page.route` tài liệu, không sửa theme).
- 2026-12-15 lead (T03-04 B2): AC-T03-04-A1 vế "0 `aria-live`/`role=status` mới" hiểu là JS/section không thêm live region; 6 `div.product-card__status[role=status]` rỗng đến từ `snippets/product-card.liquid` (vùng thông báo thêm giỏ có sẵn của thẻ, hợp đồng 4.1.3), không tính. Kết quả: focus giữ nguyên, Tab Buy it now → thẻ đầu rec_a, 0 tabindex dương (1440, 375) → ĐẠT. AC-T03-04-N3 ĐẠT (1 request product-card.js do import()). AC-T03-04-P2 vế 1–3 ĐẠT; vế 4 fixture 1440 request trước LCP 332 ms → chờ người dùng quyết (A chấp nhận / B chờ `load`).
- 2026-12-14 lead (CLAUDE §14, vượt ≤ 20% sau đo đầu): AC-T02-P1 trần CSS 400 → 420 B min (đo 402 B sau thêm margin tiêu đề→lưới `--stf-space-44`, sửa P1 DFQ vòng 1); báo người dùng.
- 2026-12-15 lead (U1, trước giao T05): AC-T05-A1 bỏ vế "tên truy cập qua t" (mâu thuẫn Biên bản 12-14 đã BỎ aria-label) → gốc không aria-label + 1 h2; reflow đọc scrollWidth ≤ clientWidth. AC-T05-N1 ghi rõ phạm vi và Không tính (nội dung preset, comment). "Làm" bỏ nhãn landmark.
