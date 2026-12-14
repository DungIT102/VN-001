# product-info — kế hoạch task (PRD-17b)
Nguồn: `docs/plans/product-info.md` (chốt 12-14), `docs/plans/pre-order-product.md`, spec `pre-order-product.md` §2.3, 2.4, 13.2, `_roadmap.md` 17b, bản đồ @2577d17. 2026-12-14, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a 12-14).

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) JS loader + host; (2) sửa file dùng chung `variant-options`, `quick-view.js`, `quick-view-dialog`; (5) variant động qua SRA.
**Rủi ro perf:** (a) CÓ gián tiếp: block không có ảnh, nhưng đổi biến thể không được nạp lại ảnh LCP gallery · (b) CÓ: loader lúc tải · (c) CÓ: thay vùng info/picker, gallery cuộn · (d) CÓ: stylesheet vào `styles.css` mọi trang (FIX-12) → perf-auditor: **có**.
**Tách:** Task.03 > 1 ngày → 03a (PDP) / 03b (quick view một URL): khác file, khác kịch bản hồi quy.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | 2 block, section, `variant-options` (markup), locale | 1 | `dev` @2577d17 | `feat/PRD-17b-product-info-t01-frame` |
| 02 Style | có | css-builder | stylesheet 4 file | 0,75 | 01 | `…-t02-content-style` |
| 03a PDP | có | js-builder | 2 JS mới, thẻ script | 1 | 02 | `…-t03a-behavior` |
| 03b Quick view | có | js-builder | `quick-view.js`, `quick-view-dialog` | 0,5 | 03a | `…-t03b-behavior` |
| 04 Trạng thái | N/A: tải/lỗi do `product-form.js` có sẵn; ô hết do `variant-options` (Biên bản mđ 2); kế hoạch §2 không gán 04 → AC ở T03a-N2, P3, A1 | — | — | — | — | — |
| 05 i18n | có | liquid-builder | locale | 0,25 | 03b | `…-t05-i18n` |
| 06 / 07 | cấp block | perf- / a11y-auditor | — | 0,5 | 05 | `perf/`, `a11y/PRD-17b-product-info-t06/07` nếu đổi file |
Tổng 4 ngày (ước tính ban đầu, chưa hiệu chỉnh; lộ trình 3–4).
**Fixture:** `templates/product.qa-product-info.json` (gitignored), `?view=qa-product-info`. **P-multi** = P-multi 17r (id 15543187276072: ≥ 2 option, swatch, giá so sánh, có giá trị hết) · **P-ten** `qa-ten-sizes` · **P-single** `qa-one-image` · **P-260** `qa-over-250`; T01 ghi handle vào sổ. Storefront: ≤ 2 AC hoặc 1 trình duyệt mỗi lượt (CLAUDE §13).

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| AC-1 | T01-N1, T01-A1, T02-N1 | N, A |
| AC-2 | T01-N2, T03a-N1, T03a-N2, T03a-A1 | N, A |
| AC-3 | T01-N3 | N |
| AC-4 | T01-P1, T02-P2, T03a-P1, P2, P3, T06-P1, P2 | P |
| AC-5 | T01-A1, T02-A1, T03a-A1, T05-A1, T07-A1, A2 | A |
| AC-6 | T01-N4, T02-N2, T03b-N1, P1, A1 | N, P, A |
Lỗ hổng: không (vế gallery của AC-2 phụ thuộc Câu hỏi 3).

## 2. Thứ tự và phụ thuộc
01 → 02 → 03a → 03b → 05 → (06 ∥ 07). Chỉ cần `dev` @2577d17 (17a, 17r đã merge). Baseline: `docs/perf/main-product-t06.json`, `docs/reports/product-form-core-baseline/`.

## 3. Chi tiết từng task

### Task.01 — Khung (markup, schema, hợp đồng DOM)
- **Mục tiêu:** cột info 2 static block, status, `data-*` (kế hoạch §3–5), noscript select. liquid-builder · 1. **Đầu vào:** kế hoạch §2–5.
- **Làm:** `_product-info` (vendor `p`, `h1`, `product-price`, đường kẻ, `show_vendor`); `_product-variant-picker` (`variant-options`, `data-variant-id`, `data-featured-media-id`, noscript); section: wrapper cột info chứa 2 `data-product-region`, preset `info`/`picker`, `data-*` và status theo kế hoạch §5; `variant-options` tham số PDP (Câu hỏi 5), `span` giá trị trong legend chỉ khi có tham số; khóa tối thiểu.
- **KHÔNG làm:** CSS, `<script>`, form mua (17c), badge/Description/Rating, `templates/product.json`.
- **File được phép sửa:** `blocks/_product-info.liquid`, `blocks/_product-variant-picker.liquid`, `sections/main-product.liquid`, `snippets/variant-options.liquid` (markup, `{% doc %}`), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/pre-order-product.md`, `docs/plans/product-info.md`, `docs/tasks/product-info.md`.
- **LƯU Ý:** (1) Không sửa `templates/product.json`: 17a chứng minh static block render khi JSON không khai `blocks`; 2 block cần `{% doc %}`. (2) Tổ hợp không có biến thể → `selected_or_first_available_variant` = null (Shopify "Support high-variant products") → `data-variant-id` rỗng, không in "0" (Câu hỏi 1). (3) Noscript: `product.variants` cắt 250 (CLAUDE §7); `form="ProductForm-<section.id>"` trỏ form của 17c. (4) Quick view không truyền tham số mới → HTML y nguyên. (5) `h1` cố định (kế hoạch §5); preset không khai lại default. (6) `id_prefix` `MainProduct-<section.id>`: `product-form.js:54` trả focus theo id.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | P-multi: thứ tự vendor → `h1` = `product.title` → `.product-price` → đường kẻ → picker; `show_vendor` tắt (sửa tạm fixture) → 0 vendor | `curl` HTML, đếm selector | functional-qa | HTML | AC-1 |
| AC-T01-N2 | N | `?section_id=<id>&option_values=<ids>` P-multi, 3 tổ hợp: checked = ids; `data-variant-id` khớp `/products/<h>.js`; `data-featured-media-id` = featured media biến thể hoặc rỗng; tổ hợp không tồn tại → `data-variant-id` rỗng, 0 giá "0" | `curl`, so `.js` | functional-qa | log | AC-2 |
| AC-T01-N3 | N | Noscript: số `<option>` = min(biến thể, 250) (P-multi, P-260), chọn sẵn biến thể hiện tại, `form` đúng, có nhãn; P-single 0 fieldset | đọc HTML endpoint | code-reviewer | HTML, đếm | AC-3 |
| AC-T01-N4 | N | `?section_id=quick-view` P-multi: 0 khác `input`/`label`/`legend` so baseline 17r | diff `product-form-core-baseline/p-multi.html` | functional-qa | diff | AC-6 |
| AC-T01-P1 | P | 0 `<script>`, `{% javascript %}`, `{% style %}`, `<img>` mới trong 4 file liquid | grep | code-reviewer | log | AC-4 |
| AC-T01-A1 | A | Đúng 1 `h1`; mỗi option `fieldset`+`legend`; radio `label for`; status `role="status"`; axe 0 mọi mức gồm `duplicate-id*` (1.3.1, 4.1.2) | axe `.main-product` 1440 (mẫu `a11y-main-product.cjs`) | a11y-auditor | JSON | AC-1, 5 |
| AC-T01-R1 | R | Preset trùng default: 0 (`node tools/qa/preset-dupes.cjs`); `shopify_attributes` trên gốc 2 block; theme check 0 error; `validate_theme` sạch; theme dev upload 0 "Failed"; diff ⊆ danh sách | lệnh, `git diff --stat` | code-reviewer | log | DoD |
| AC-T01-R2 | R | `show_vendor` có lý do (kế hoạch §4), 0 trùng nghĩa `settings_schema.json`, nhãn không kỹ thuật, default hiển thị đúng; code sạch §0.5 luật 1–5 không còn P1 | bảng setting + "Luật §0.5 → kết quả" | code-reviewer | bảng | §0.2, §0.5 |
8 AC (3 lớp). **Task xong khi** (mọi task): mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9), cổng lead qua. **Lượt kiểm:** functional-qa (N1+N2; N4), a11y-auditor, code-reviewer.
**Đầu ra:** class `product-info__*`, `product-variant-picker__*`, `main-product__info`; hook `data-*` trên; tham số PDP; khóa.

### Task.02 — Style
- **Mục tiêu:** khớp spec §2.3–2.4 ở 1440; quick view không đổi. css-builder · 0,75. **Đầu vào:** T01.
- **Làm:** cột info trong lưới section; vendor/title/giá/đường kẻ ở `_product-info`; khoảng nhóm ở picker; modifier PDP trong `variant-options` (ô 64×36, gap 12, swatch ngang theo `--stf-card-swatch-radius`, legend 2 màu, chọn, hết, focus).
- **KHÔNG làm:** markup, JS, base.css, CSS `product-price`.
- **File được phép sửa:** `{% stylesheet %}` + `{% comment %}` trên nó trong `blocks/_product-info.liquid`, `blocks/_product-variant-picker.liquid`, `sections/main-product.liquid`, `snippets/variant-options.liquid`.
- **LƯU Ý:** (1) Chữ phụ `--stf-scheme-text-secondary`, viền ô `--stf-input-border`, KHÔNG #74767A/#E6E8EC (Biên bản mặc định 3). (2) Section/block không chọc `.variant-options__*` (§0.5 luật 3). (3) Title dùng class heading có sẵn, bỏ ls âm (Q15), không tự đặt cỡ chữ (CLAUDE §3). (4) CM17 → token gần nhất, lý do trong `{% comment %}`; 0 chú thích trong stylesheet. (5) Đụng lưới thì giữ 47%/47vw (N63).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | P-multi 1440×900 scheme-1: vendor, title, giá, đường kẻ, legend, ô size, swatch lệch spec §2.3–2.4 ≤ 2 px; 7 ô một hàng ở cột 520; 0 lệch P0/P1; 375 (Q2): 0 tràn | rect + ảnh (`preview.cjs`, `settle`) | design-fidelity-qa | ảnh, bảng | AC-1 |
| AC-T02-N2 | N | Quick view P-multi 1440/375 (nghỉ, focus, swatch chọn): lệch rect baseline 17r ≤ 2 px | so `product-form-core-baseline/*-rects.json` | design-fidelity-qa | ảnh, số | AC-6 |
| AC-T02-P1 | P | CSS mới (2 block + phần tăng section và `variant-options`) ≤ 1.800 B min (trần ước tính, chốt sau lần đo đầu); `stylesheet-comments.cjs` 0 | `node qa/css-size.cjs` (từ `tools/`) so `dev` | code-reviewer | số | DoD |
| AC-T02-P2 | P | CLS tải ≤ 0,01 trong `.main-product` 1440/375 chặn font; LCP vẫn là ảnh gallery eager | `node qa/main-product-cls.cjs "<fixture>" 1 3` | perf-auditor | JSON | AC-4 |
| AC-T02-A1 | A | axe 0 mọi mức 1440/375 scheme-1/2, nghỉ + focus radio; chữ phụ ≥ 4,5:1, viền ô và focus ≥ 3:1 bằng công thức trên computed (1.4.3, 1.4.11, 2.4.7); vùng chạm ≥ 24×24 (2.5.8); forced-colors ô chọn có Highlight | axe + `settle`, box, ảnh `forcedColors` | a11y-auditor | JSON, số | AC-5 |
| AC-T02-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc snippet tầng 3 được render (`product-price`), trừ khai báo có chú thích lý do; 0 hard-code (CLAUDE §6) | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | DoD |
| AC-T02-R2 | R | Code sạch §0.5 luật 1–5 không còn P1; diff chỉ trong stylesheet/comment 4 file; theme check 0 error | đọc, `git diff` | code-reviewer | bảng | §0.5 |
**Lượt kiểm:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** modifier `variant-options` cho 17c; byte CSS thật.

### Task.03a — Hành vi PDP (loader + host)
- **Mục tiêu:** đổi biến thể không tải lại trang, nạp lười. js-builder · 1. **Đầu vào:** hook T01.
- **Làm:** loader (defer): ủy quyền `pointerdown`/`focusin`/`change` chỉ khi target trong picker, `import(data-src)` một lần, phát lại `change` đầu; host: `import(data-product-form-src)`, `bindProductForm`, render chỉ thay vùng info/picker, `say` qua status, nghe `product-form:variant-change` → `replaceState` + `go()`; thẻ loader trong section, bỏ khi 1 biến thể.
- **KHÔNG làm:** `product-form.js`, `carousel-slider.js`, `_product-media`, quick view, submit (17c).
- **File được phép sửa:** `assets/main-product-loader.js`, `assets/main-product.js`, `sections/main-product.liquid` (chỉ thẻ script).
- **LƯU Ý:** (0, lead 12-14 từ T01) XÓA dòng `{% # theme-check-disable MissingAsset %}` trong `sections/main-product.liquid` khi tạo `assets/main-product.js`; theme check phải 0 error mà không còn disable. (1) `detail.variantId` = `undefined` ở 17b (`product-form.js:57` đọc form, form có từ 17c) → đọc `data-variant-id` sau render; rỗng → không đổi URL. (2) `go(i)` KHÔNG truyền behavior (`carousel-slider.js:168` tự `instant` khi reduced-motion); `slides.length < 2` hoặc chưa define → bỏ qua (:19). (3) Host tự bind mọi `[data-main-product]` khi module chạy, rebind ở `shopify:section:load` (AbortController); loader phát lại `change` sau `import()`; ghi đầu file. (4) `replaceState` giữ tham số khác (`view`). (5) Scope = wrapper cột info, `aria-busy` không phủ gallery (Câu hỏi 8). (6) Không đụng `productCardQuickAdd` (N62).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03a-N1 | N | P-multi: click và ArrowRight → giá, giá trị legend, lớp hết khớp `/products/<h>.js`; URL có `variant=<id>`, giữ `view`; 0 navigation; carousel `index` = slide `data-media-id` của biến thể (Câu hỏi 3) | Playwright fixture | functional-qa | log | AC-2 |
| AC-T03a-N2 | N | 3 đổi nhanh (route trễ 1 s) → 1 render, kết quả cuối; lỗi mạng → radio về cũ + status lỗi; `shopify:section:load` ×3 → 1 request mỗi lần đổi | `page.route`, đếm request | functional-qa | log | AC-2 |
| AC-T03a-P1 | P | Loader ≤ 500 B gzip; `main-product.js` ≤ 1.500 B gzip (lười, ghi riêng) | `node qa/js-size.cjs ../assets/main-product-loader.js ../assets/main-product.js` (từ `tools/`) | code-reviewer | số | AC-4 |
| AC-T03a-P2 | P | Trước tương tác và sau pointerdown gallery: 0 request `main-product.js`/`product-form.js`; sau focus radio: 1 mỗi file; P-single: 0 request loader | log mạng 1440 | perf-auditor | JSON | AC-4 |
| AC-T03a-P3 | P | Đổi ×3 1440/375 chặn font: CLS ≤ 0,01; ảnh LCP 0 request lại, cùng node `img` | PerformanceObserver (mẫu `main-product-cls-states.cjs`) | perf-auditor | JSON | AC-4 |
| AC-T03a-A1 | A | Sau đổi `activeElement` = radio vừa chọn; status đọc đang tải rồi xóa, lỗi đọc chữ (4.1.3); axe 0 mọi mức sau đổi 1440/375 (`settle`); reduced-motion: cuộn `instant` | MutationObserver, axe, `emulateMedia` | a11y-auditor | JSON | AC-2, 5 |
| AC-T03a-R1 | R | `section:load` ×3: listener không tăng (CDP `getEventListeners`); `product-form.js` diff 0; 0 style inline, 0 dựng markup; code sạch §0.5 luật 1–5 không còn P1; diff ⊆ 3 file | CDP, `git diff`, bảng | code-reviewer | log, bảng | §0.5 |
**Lượt kiểm:** functional-qa (N1+N2), perf-auditor (P2+P3), a11y-auditor, code-reviewer. **Đầu ra:** cách loader ↔ host, byte 2 file, render theo vùng (17c thêm `"buy"`).

### Task.03b — Quick view nạp `product-form.js` một URL
- **Mục tiêu:** một bản module khi trang có cả PDP và quick view (roadmap c). js-builder · 0,5. **Đầu vào:** T03a.
- **Làm:** dialog thêm `data-product-form-src="{{ 'product-form.js' | asset_url }}"`; `quick-view.js` bỏ `import` tĩnh, `import(src)` ngay trong `prefetch`.
- **KHÔNG làm:** đổi hành vi quick view, `product-card.js`, `product-form.js`.
- **File được phép sửa:** `assets/quick-view.js`, `snippets/quick-view-dialog.liquid` (thuộc tính + `{% doc %}`).
- **LƯU Ý:** (1) `import './product-form.js'` (`quick-view.js:5`) ra URL không `?v=` ≠ `asset_url` → hai bản module. (2) Giữ nạp cùng hover-prefetch (17r LƯU Ý 5): mở không thêm vòng chờ. (3) Trang có cả hai: `sections/qa-product-info-qv.liquid` gitignored, KHÔNG stage (Câu hỏi 4).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03b-N1 | N | Lại 17r AC-T03-N1/N2 trên `/collections/qa-test?view=qa-quick-view`: mở, đổi biến thể, Add qty 2 → 1 POST, drawer khớp `/cart.js`, Esc trả focus | `quick-view-t03b-func.cjs`, `CART_VARIANT_IDS` | functional-qa | log | AC-6 |
| AC-T03b-P1 | P | Trang có cả hai: `product-form.js` request đúng 1 lần, 1 URL = `asset_url`; collection: request trước click, lúc tải không đổi | log mạng (mẫu `product-form-core-t03-cls.cjs`) | perf-auditor | JSON | AC-6 |
| AC-T03b-A1 | A | Quick view sau đổi: focus ở radio vừa chọn; axe 0 mọi mức 1440 | `quick-view-t07-a11y.cjs` | a11y-auditor | JSON | AC-6 |
| AC-T03b-R1 | R | `quick-view.js` 0 `from './product-form.js'`; snippet chỉ thêm 1 thuộc tính; theme check 0 error; code sạch §0.5 luật 1–5 không còn P1; diff ⊆ 2 file | grep, `git diff`, bảng | code-reviewer | log | §0.5 |
**Lượt kiểm:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** `data-product-form-src` (17d dùng).

### Task.05 — i18n
- **Mục tiêu:** khóa đủ, 0 chuỗi cứng. liquid-builder · 0,25. **Đầu vào:** T01–T03b. **Làm:** hoàn thiện khóa vendor/noscript/status/schema (chỉ `en.default*.json`). **KHÔNG làm:** khóa `quick_view.*`, `product_card.*`.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`; 4 file liquid của T01 (chỉ thay chuỗi cứng).
- **LƯU Ý:** (P2 dời từ review T01, lead 12-14) (a) `snippets/variant-options.liquid:30` nhánh pdp ghép ": " cứng giữa tên và giá trị → chuyển qua khóa `t` (giữ `span` giá trị), quick view không đổi; (b) `{% doc %}` `blocks/_product-info.liquid:2` ghi "divider line" nhưng đường kẻ là border CSS (T02) → sửa câu doc. (1) `t` tự escape nội suy, không `| escape` (CLAUDE §13). (2) Status đổi biến thể dùng khóa trung tính `products.product.*`, không mượn `quick_view.error` ("Couldn't load this product").

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng trong 4 file liquid và 2 JS mới (JS chỉ đọc `data-*`); mọi khóa có trong locale; theme check 0 lỗi khóa | grep, bảng khóa | code-reviewer | log | DoD |
| AC-T05-A1 | A | Chuỗi ×1,5 (title, vendor, giá trị option, legend) ở 320 px: `scrollWidth ≤ clientWidth` trong `.main-product` (1.4.10) | mẫu `a11y-t05-label-x15.cjs` | a11y-auditor | số, ảnh | AC-5 |
| AC-T05-R1 | R | Diff ⊆ danh sách; JSON hợp lệ; code sạch §0.5 luật 1–5 không còn P1 | lệnh, đọc | code-reviewer | log | §0.5 |
Nhóm P: không áp dụng (chỉ chuỗi). **Lượt kiểm:** a11y-auditor, code-reviewer.

### Task.06 — Perf (cấp block; Lighthouse ở mốc template)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | JS lúc tải product ≤ 7.208 B gzip (6.708 + 500); P-single = baseline; file lười ghi riêng | `js-size.cjs` + log mạng → `docs/perf/product-info-t06.json` | perf-auditor | JSON | AC-4 |
| AC-T06-P2 | P | Đổi ×3, 1440 CPU 4×: tương tác ≤ 200 ms; ghi byte gzip phản hồi SRA (kế hoạch §12) | mẫu `product-form-core-t06-longtask.cjs` | perf-auditor | JSON | AC-4 |

### Task.07 — A11y (cấp block)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 mọi mức: P-multi, P-ten, P-single × 1440/375 × scheme-1/2, nghỉ + sau đổi; Tab vào nhóm, mũi tên, Tab ra (2.1.1, 2.4.3); 400%/320 0 cuộn ngang | axe + `settle`, bàn phím | a11y-auditor | JSON | AC-5 |
| AC-T07-A2 | A | NVDA + VoiceOver: legend "Size: 2XL", giá trị hết đọc "Sold out", status đọc khi đổi | mốc template | người dùng | ghi chú | AC-5 |
- **LƯU Ý T07 (P2 dời từ a11y-auditor T03a, lead 12-14):** khi request đổi biến thể lỗi, radio về cũ nhưng focus ở lại radio vừa bấm (chưa checked) — hành vi của `product-form.js` (dùng chung quick view). Người kiểm NVDA xác nhận có gây nhầm không; nếu có → sửa ở 17c (task được chạm `product-form.js`), không vá ở `main-product.js`. Cùng nợ 17c: `sayInto` lặp `quick-view.js:26` (code-reviewer T03a P2 #2).

## 4. Rủi ro
- SRA trả cả section (gồm gallery): byte đo T06-P2. 17c: noscript `select[name=id]` trùng `[name=id]` ẩn của `product-form` khi JS tắt → 17c xử lý.

## 5. Câu hỏi mở
1. (lead) Tổ hợp không có biến thể (variant null): giá? Mặc định: in "Unavailable" (`products.product.unavailable`), không đổi URL.
2. (lead/người dùng) Không có dấu hiệu nhìn thấy khi đang tải. Mặc định: không thêm; status đọc cho trình đọc.
3. (người dùng) Cần sp có featured media riêng ≥ 2 biến thể. Mặc định: gán ảnh 2 biến thể P-multi; chưa có → vế gallery T03a-N1 CHƯA KIỂM.
4. (lead) Trang có cả PDP và quick view trước 17d: mặc định section `qa-` gitignored trên fixture.
5. (lead) Tên tham số PDP của `variant-options`: mặc định `variant: 'pdp'` (như `carousel`, `overlay-dialog`).
6. (lead) Loader nghe gốc (kế hoạch §6b) vs chỉ kích ở picker (AC-4). Gốc: được đơn giản, mất: vuốt gallery cũng nạp 2 file. Picker: được đúng AC-4, mất: một `closest`. Đề xuất: picker.
7. (lead) 17c cần `product-form.js` cả khi 1 biến thể. Mặc định: bỏ loader ở 1 biến thể trong 17b, 17c xét lại.
8. (lead) Kế hoạch không nêu scope `bindProductForm`: mặc định wrapper cột info.

**Lead quyết 12-14 (G2a):** câu 1, 4, 5, 6 (chỉ picker), 7, 8 theo mặc định. Người dùng "Ok" 12-14: câu 2 theo mặc định (không dấu hiệu tải nhìn thấy). Câu 3: KHÔNG cần ghi store: P-ten `qa-ten-sizes` đã có featured media riêng theo màu (Chocolate → 47270049939752, Black → 47270049808680; /products/qa-ten-sizes.js 12-14) → vế gallery T03a-N1 kiểm trên P-ten.

## Lịch sử
- 2026-12-14: bản đầu.
- 2026-12-14: lead duyệt G2a; quyết câu 1, 4–8 theo mặc định.
