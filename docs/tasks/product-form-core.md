# product-form-core — kế hoạch task (PRD-17r)
Nguồn: `docs/specs/pre-order-product.md`, `docs/plans/pre-order-product.md` (chốt 12-12), `docs/codebase-map.md` 6b/7, `docs/tasks/quick-view.md`. 2026-12-12, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) JS; (2) sửa file PRD-14 + tạo 3 snippet dùng chung; (5) variant động qua SRA. Kế hoạch §12: dễ hồi quy.
**Rủi ro perf:** (a) không: ảnh quick view chỉ tải sau ý định · (b) không: JS lúc tải không đổi · (c) CÓ: đổi biến thể/đang thêm; CSS dời chỗ có thể đổi kích thước · (d) không: không chạm file nạp mọi trang → perf-auditor cấp block: **có** (T03-P2, T06).
**Tách/gộp:** T02 chỉ style (nội dung chuyển nguyên ở T01); không cần NNa/NNb.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 00 Baseline | đo | functional-qa | `docs/reports/` (sổ) | 0,25 | `dev` @d06b200 | — |
| 01 Khung + markup | có | liquid-builder | 3 snippet, quick-view.liquid (markup) | 0,75–1 | 00 | `refactor/PRD-17r-product-form-core-t01-frame` |
| 02 Style | có (chỉ style) | css-builder | `{% stylesheet %}` 3 snippet + section | 0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `assets/product-form.js`, `assets/quick-view.js` | 1 | 02 | `…-t03-behavior` |
| 04 Trạng thái | N/A: trạng thái tải/lỗi/đang thêm/hết đã có (PRD-14), chuyển nguyên ở T02/T03, AC ở T03-N3/P2/A1; pre-order thuộc 17c | — | — | — | — | — |
| 05 i18n | có | liquid-builder | `locales/en.default.json` | 0,25 | 03 | `…-t05-i18n` |
| 06 Perf | cấp block (c) | perf-auditor | — | 0,25 | 05 | `perf/PRD-17r-product-form-core-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-17r-product-form-core-t07` nếu đổi file |
Tổng 3,5–4 ngày (ước tính ban đầu, chưa hiệu chỉnh).

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| B1 (17r: SRA, không JS vẫn POST) | T01-N2, T03-N1 | N |
| B2 (17r: Sold out disabled, CLS) | T01-N1, T03-N3, T03-P2 | N, P |
| B5 (17r: JS lúc tải, file lười) | T03-P1, T06-P1 | P |
| B6 (17r: axe, vùng chạm, tương phản) | T02-A1, T03-A1, T07-A1 | A |
| B7 hồi quy quick view | T01-N1, T02-N1, T03-N1, T03-N2, T03-N3, T03-R1 | N, R |
B3, B4: của 17a, 17d. Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
00 → 01 → 02 → 03 → 05 → (06 ∥ 07). Chỉ cần `dev` @d06b200; không chờ block chưa merge.
**Task.00 (functional-qa, trước khi sửa):** fixture `/collections/qa-test?view=qa-quick-view` (`templates/collection.qa-quick-view.json`), ghi handle 3 sp: **P-multi** (≥ 2 option, có giá so sánh, ≥ 1 giá trị hết), **P-single** (1 biến thể), **P-soldout** (hết toàn bộ). Lưu vào `docs/reports/product-form-core-baseline/`: HTML `<url>?section_id=quick-view` của 3 sp và của P-multi với `&option_values=` một tổ hợp khác; ảnh dialog 1440×900, 375×812 (nghỉ, radio focus, swatch, hết). Số đã đo 12-12: `quick-view.js` 4,914 min / 1,979 gzip; CSS section 6,129 / 1,572. Thiếu loại nào: AC tương ứng CHƯA KIỂM.
**Giữa t01 và t03 quick view hỏng một phần** (class đổi trước khi CSS chuyển; Add không khớp `[data-quick-view-form]` nên submit thường): chấp nhận, chỉ merge nhánh cuối.

## 3. Chi tiết từng task

### Task.01 — Khung + markup (3 snippet)
- **Mục tiêu:** chuyển giá, fieldset, form mua (`sections/quick-view.liquid:84–174`) vào 3 snippet có `{% doc %}`; HTML endpoint tương đương. liquid-builder · 0,75–1. **Đầu vào:** Task.00; kế hoạch §6b.
- **Làm:** `product-price` (product, variant); `variant-options` (product, form_id, id_prefix; radio mang `form="{{ form_id }}"` + `data-option-input`); `product-form` (product, variant, show_quantity, show_dynamic, form_id, id_prefix; form `id=form_id` + `data-product-form`, render `quantity-input`); class BEM theo tên snippet (`product-price__*`, `variant-options__*`, `product-form__*`); quick-view gọi 3 snippet, giữ vendor, `h2#QuickViewTitle-<id>`, carousel, View details; khóa locale mới `products.product.*` bản tối thiểu.
- **KHÔNG làm:** CSS, JS, pre-order/`payment_button` (17c), `product-card.liquid` (Câu hỏi 3), xóa khóa `quick_view.*` (T05).
- **File được phép sửa:** `snippets/product-price.liquid`, `snippets/variant-options.liquid`, `snippets/product-form.liquid`, `sections/quick-view.liquid` (markup), `locales/en.default.json`, `docs/specs/pre-order-product.md`, `docs/plans/pre-order-product.md`, `docs/tasks/product-form-core.md`.
- **LƯU Ý:** (1) Không snippet nào in title → không cần tham số mức heading; quick view giữ `h2` (kế hoạch §5–7), PDP `h1` ở 17b. (2) `id_prefix` phải tái tạo đúng `name="quick-view-option-<pos>"`, `id="QuickView-<product.id>-<pos>-<i>"`: `quick-view.js:113` trả focus theo id. (3) Fieldset nằm NGOÀI form (PDP tách block picker/nút) nên radio cần `form=`; đường kẻ của `.quick-view__form` cũ cần wrapper của section (T02 style). (4) `product-form` thêm `form_id`, `id_prefix` ngoài §6b (Câu hỏi 4). (5) Swatch inline chỉ khai custom property (`--stf-variant-options-swatch*`), CLAUDE §3.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | HTML endpoint 3 sp + P-multi `option_values` tương đương baseline | So Task.00: (type, id, name, value, checked, disabled) mọi `input`, (name, disabled, chữ) mọi nút, text giá, id `h2`: 0 khác ngoài class/hook mới ở Làm | functional-qa | diff JSON | B2, B7 |
| AC-T01-N2 | N | Cho JS tắt, khi bấm Add trên endpoint P-multi, thì POST `/cart/add` thêm đúng `[name=id]` | Playwright `javaScriptEnabled:false`, `/cart.js` trước/sau: +1 dòng, variant khớp | functional-qa | log | B1 |
| AC-T01-P1 | P | 0 `<script>`, 0 `{% javascript %}` trong 3 snippet; số `img` eager trong endpoint = 1; HTML endpoint ≤ baseline + 5% | grep, đếm byte | code-reviewer | log | DoD tầng |
| AC-T01-A1 | A | Mỗi option `fieldset`+`legend`; radio có `label for`; giá trị hết có chữ ẩn "Sold out"; 0 id trùng khi dialog mở (1.3.1, 4.1.2) | đọc HTML + axe rule `duplicate-id*` trên dialog mở 1440 | code-reviewer | file:dòng, log | B6 |
| AC-T01-R1 | R | Diff ⊆ danh sách; `{% doc %}` khớp tham số thật; `theme check --path .` 0 error; `validate_theme` sạch 4 file liquid; theme dev upload 0 "Failed" | `git diff --stat`, lệnh | code-reviewer | log | DoD |
| AC-T01-R2 | R | Code sạch: §0.5 luật 1–5 không còn P1 (một trách nhiệm/snippet; 0 luật style trong Liquid; chỉ đọc tham số; 0 markup giá/option/form còn trong section; lồng ≤ 3 cấp) | đọc code, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
Schema: không áp dụng AC "Preset trùng default" và 6c (0 schema mới; schema quick-view chỉ `name`, không đổi).
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE §9), cổng của lead qua. **Lượt kiểm:** functional-qa, code-reviewer.
**Đầu ra:** class BEM 3 snippet; hook `data-product-form`, `data-option-input`, `form=`; khóa `products.product.*`; danh sách luật CSS cần chuyển.

### Task.02 — Style
- **Mục tiêu:** chuyển luật của markup đã tách sang snippet sở hữu (tầng 3), quick view như baseline. css-builder · 0,75. **Đầu vào:** T01. **Làm:** luật giá → `product-price`; option/radio/swatch/hết/focus/forced-colors → `variant-options`; form/nút/`data-loading`/stepper trong form → `product-form`; section giữ luật dialog + bố cục 2 cột + wrapper chứa đường kẻ; ngữ cảnh khác nhau chỉnh qua custom property `--stf-product-form-*` (khai trong section), không selector chọc class snippet.
- **KHÔNG làm:** markup, JS, `quantity-input`, base.css.
- **File được phép sửa:** `snippets/product-price.liquid`, `snippets/variant-options.liquid`, `snippets/product-form.liquid`, `sections/quick-view.liquid` (chỉ `{% stylesheet %}` và `{% comment %}` trên nó).
- **LƯU Ý:** (1) Chú thích "vì sao" chuyển theo selector vào `{% comment %}` trên thẻ của file mới (CLAUDE §3). (2) `[aria-busy] .quick-view__media` giữ ở section. (3) Snippet tầng 3 chỉ vào bundle khi được render: CSS snippet KHÔNG chứa `.quick-view*` để PDP dùng được (§0.5 luật 3). (4) Section sát trần 6,144 B (`quick-view.liquid:186`): không thêm luật mới.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Quick view 1440×900, 375×812, scheme mặc định: lệch so ảnh Task.00 ≤ 2 px (vị trí, kích thước) cho giá, legend, radio, swatch, stepper, Add, Buy, đường kẻ; ở nghỉ, checked, hết, focus-visible; 0 lệch P0/P1 | chụp + `getBoundingClientRect` (`preview.cjs`, `settle`) | design-fidelity-qa | ảnh cặp, bảng số | B7 |
| AC-T02-N2 | N | 0 selector `.quick-view` hoặc `[data-quick-view` trong `{% stylesheet %}` của 3 snippet; section 0 selector `.product-price__`/`.variant-options__`/`.product-form__` | grep | code-reviewer | log | B7, §0.5 |
| AC-T02-P1 | P | CSS tổng (section + 3 snippet) ≤ 7,050 B min / 1,810 B gzip (baseline +15%; trần ước tính, chốt sau lần đo đầu); `node tools/qa/stylesheet-comments.cjs` (từ GỐC theme; files > 0) 0 chú thích | `node qa/css-size.cjs ../sections/quick-view.liquid ../snippets/product-price.liquid ../snippets/variant-options.liquid ../snippets/product-form.liquid` (từ `tools/`) | code-reviewer | số | DoD tầng |
| AC-T02-A1 | A | Dialog mở 1440 và 375: axe 0 vi phạm mọi mức ở nghỉ và khi radio focus; focus ring radio ≥ 3:1 (1.4.11, 2.4.7); forced-colors: swatch có viền, radio chọn có Highlight | axe + `settle`, đo tương phản bằng công thức, ảnh `forcedColors:'active'` | a11y-auditor | JSON, ảnh, số | B6 |
| AC-T02-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc của snippet tầng 3 được render (`quantity-input`), trừ khai báo có chú thích lý do; 0 giá trị hard-code (CLAUDE §6) | bảng khai báo ↔ dòng base.css; grep màu/px thô | code-reviewer | bảng, log | DoD |
| AC-T02-R2 | R | Code sạch §0.5 luật 1–5 không còn P1 (CSS ở đúng nhà; 0 luật trùng giữa section và snippet); diff ⊆ 4 file; theme check 0 error | đọc, `git diff --stat` | code-reviewer | bảng | DoD (§0.5) |
Xong/DoD như T01 + trần P1. **Lượt kiểm:** design-fidelity-qa, a11y-auditor, code-reviewer.
**Đầu ra:** custom property `--stf-product-form-*` (tên + mặc định) cho 17b/17c; luật trạng thái `data-loading`, `aria-busy` đã ở nhà mới.

### Task.03 — Hành vi (`assets/product-form.js`)
- **Mục tiêu:** tách đổi biến thể, stepper, submit giỏ (`quick-view.js:85–194`) thành module dùng chung; hành vi quick view không đổi. js-builder · 1. **Đầu vào:** T01 hook, T02. **Làm:** `product-form.js` ES module theo hợp đồng ở LƯU Ý (1); `quick-view.js` giữ prefetch/open/close/render/installStyle/loadCarousel/cache, `import` tĩnh product-form.js, gọi `bindProductForm` một lần mỗi phiên mở.
- **KHÔNG làm:** sửa `product-card.js`, `cart-drawer*.js`; cập nhật `?variant=`/ảnh PDP (17b); pre-order (17c); loader PDP (17b).
- **File được phép sửa:** `assets/product-form.js`, `assets/quick-view.js`.
- **LƯU Ý:** (1) **Hợp đồng (đối chiếu `quick-view.js` @d06b200):** `export bindProductForm(scope, { signal, sectionUrl(optionValues), render(html), say(key, text), opener, onAdded })`; đọc `form[data-product-form]`, `input[data-option-input]`, `[data-quantity-field]`, `[data-quantity-action]`, nút `name="return_to"`; trạng thái: `aria-busy` trên scope khi chờ biến thể, `data-loading` + `aria-disabled="true"` trên Add; phát `product-form:variant-change` (bubbles, detail `{ variantId }`) sau render thành công (17b nghe). (2) Thêm giỏ qua `window.productCardQuickAdd.add()/drawer()` như hiện nay; KHÔNG phát `cart:refresh` (cart-drawer sẽ refresh 2 lần, `product-card.js:3`); không có `productCardQuickAdd` hoặc drawer → submit thường (Câu hỏi 1). (3) Giữ: abort phản hồi cũ, `restoreChecked`, giữ số lượng, trả focus radio, xóa trường option khỏi `formdata`, chặn submit khi chờ. (4) Chữ trạng thái chỉ từ `data-*` (§0.5 luật 2). (5) `import` tĩnh: tải cùng hover-prefetch, không thêm vòng chờ. (6) P2 dời từ code-reviewer T01 (12-12): chú thích `quick-view.js:178` ("radios sit inside the cart form") sai sau khi radio ra ngoài form và gắn bằng `form=` → sửa khi đụng file.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Lại AC-T03b-N1 (PRD-14), P-multi: chuột/mũi tên đổi option → giá, ảnh đầu, `[name=id]`, View details khớp `/products/<h>.js`; 3 đổi nhanh (trễ 1 s) → chỉ phản hồi cuối | Playwright `page.route`, fixture Task.00 | functional-qa | log | B1, B7 |
| AC-T03-N2 | N | Lại T03b-N2/N3: Add qty 2 → đúng 1 POST `add.js`, dialog đóng, drawer khớp `/cart.js`, Esc → focus nút mở thẻ; Buy it now → `/checkout`, 0 POST; gỡ `cart-drawer` → `/cart` | Playwright, seed `CART_VARIANT_IDS` | functional-qa | log, URL | B7 |
| AC-T03-N3 | N | Lại T04-N2 + vế biến thể T04-N1: trễ 2 s → `aria-busy` + status loading, Add bị chặn; 422 → status failed, Add bấm lại được; lỗi mạng khi đổi → radio về lựa chọn cũ | Playwright `page.route` | functional-qa | log, ảnh | B2, B7 |
| AC-T03-P1 | P | JS lúc tải collection không đổi (diff 0 ngoài 2 file); lười: `quick-view.js` + `product-form.js` ≤ 2,200 B gzip tổng (đề xuất, chờ xác nhận, Câu hỏi 2), ghi riêng từng file | `node qa/js-size.cjs ../assets/quick-view.js ../assets/product-form.js` (từ `tools/`), `git diff --stat` | code-reviewer | số | B5 |
| AC-T03-P2 | P | CLS trang = 0: mở/đóng ×3, đổi biến thể ×3, Add → drawer, 1440/375, chặn font, tách `hadRecentInput`; trước ý định 0 request `product-form.js` (chạy lại T03a-P2) | PerformanceObserver (mẫu `cart-drawer-t04-cls.cjs`), log mạng | perf-auditor | JSON | B2, B5 |
| AC-T03-A1 | A | Sau đổi biến thể focus ở radio vừa chọn; stepper Enter/Space (2.1.1); status đọc loading/lỗi (4.1.3); tên dialog = tiêu đề (4.1.2); axe 0 mọi mức ở đang tải và lỗi | `activeElement`, MutationObserver, axe + `settle` | a11y-auditor | JSON | B6 |
| AC-T03-R1 | R | Mở ×5 + `shopify:section:load` ×3: listener không tăng; `product-form.js` 0 chuỗi `quick-view`/`QuickView`; `quick-view.js` 0 hàm changeVariant/stepQuantity/submitForm/dropOptionFields; diff ⊆ 2 file | CDP `getEventListeners`, grep | code-reviewer | log | B7, DoD |
| AC-T03-R2 | R | Code sạch: §0.5 luật 1–5 không còn P1 (một trách nhiệm/file; 0 style inline, 0 dựng markup; chỉ qua hợp đồng LƯU Ý 1; hàm ≤ ~40 dòng, lồng ≤ 3 cấp) | đọc code, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
8 AC (lý do: hồi quy PRD-14 ở 3 lớp). Xong/DoD như T01 + trần P1. **Lượt kiểm:** functional-qa (≤ 2 AC/lượt, CLAUDE §13), perf-auditor, a11y-auditor, code-reviewer.
**Đầu ra:** chữ ký `bindProductForm`, sự kiện, byte từng file cho 17b/17c.

### Task.05 — i18n
- **Mục tiêu:** khóa trung tính, xóa khóa mồ côi. liquid-builder · 0,25. **Đầu vào:** T01, T03.
- **Làm:** hoàn thiện `products.product.*`; xóa `quick_view.{sale_price,regular_price,option_label,sold_out,add_to_cart,buy_it_now}` nếu grep 0 nơi dùng. Chỉ có `en.default.json` (không locale khác).
- **KHÔNG làm:** khóa `product_card.*` (trùng nghĩa, Câu hỏi 3), `en.default.schema.json`.
- **File được phép sửa:** `locales/en.default.json`; `snippets/product-price.liquid`, `snippets/variant-options.liquid`, `snippets/product-form.liquid` (chỉ thay chuỗi cứng).
- **LƯU Ý:** (1) Filter `t` tự escape giá trị nội suy: `option_label` không thêm `| escape` (CLAUDE §13). (2) Giữ `quick_view.{title,loading,error,view_details}` (còn dùng).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi hiển thị cứng trong 3 snippet và `product-form.js`; mọi khóa dùng có trong `en.default.json`; 0 khóa vừa chuyển còn mồ côi | grep literal + đối chiếu khóa; `theme check` 0 lỗi khóa | code-reviewer | log, bảng khóa | DoD tầng |
| AC-T05-A1 | A | Chữ ẩn (giá sale/regular, "Sold out") qua `t`; chuỗi dài 1,5× (option_label, nút) ở 320 px: 0 cuộn ngang trong dialog (1.4.10) | thay text tạm bằng DOM, `scrollWidth ≤ clientWidth` | a11y-auditor | số, ảnh | B6 |
| AC-T05-R1 | R | Diff ⊆ danh sách; JSON hợp lệ; theme check 0 error; code sạch §0.5 luật 1–5 không còn P1 | lệnh, đọc | code-reviewer | log, bảng | DoD (§0.5) |
Ghi chú: tràn ngang 7 px ở 320 px trong dialog do `.carousel--hero .carousel__controls { width: max-content }` (`snippets/carousel.liquid:216`) là lỗi có sẵn từ PRD-14 → block FIX carousel riêng (người dùng "ok" 12-12); AC-T05-A1 chấm phần i18n.
Nhóm P: không áp dụng (chỉ chuỗi). Xong/DoD như T01. **Lượt kiểm:** a11y-auditor, code-reviewer. **Đầu ra:** bảng khóa cho 17b/17c.

### Task.06 — Perf (cấp block; Lighthouse ở mốc template)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Ghi `docs/perf/`: JS lúc tải collection = baseline; 2 file lười ghi riêng | `js-size.cjs` | perf-auditor | JSON | B5 |
| AC-T06-P2 | P | Không hồi quy: trung vị long task lớn nhất mỗi pha (mở quick view, đổi biến thể ×3, Add) không vượt baseline `dev`@d06b200 quá 20% và không thêm long task mới; tương tác của form (đổi biến thể) ≤ 200 ms; 1440, CPU 4× | A/B hai theme (baseline 192388989224 vs 192303628584), `tools/qa/product-form-core-t06-longtask.cjs` (PerformanceObserver `longtask`), ≥ 2 lượt/theme xen kẽ | perf-auditor | `docs/perf/prd17r-t06-ab.json` | B5 |
Ghi chú: long task mở quick view (~180–196 ms) và Add/cart-drawer (~200–219 ms @CPU×4) có sẵn trước 17r → block FIX perf riêng (sau FIX carousel, trước 17a), ngoài phạm vi 17r.

### Task.07 — A11y (cấp block)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 vi phạm mọi mức: quick view nghỉ, Tab hết vòng, đổi biến thể, lỗi; 1440/375 + zoom 400% không cuộn ngang; vùng chạm radio/stepper ≥ 24×24 (2.5.8) | axe + `settle`, đo box | a11y-auditor | JSON | B6 |
| AC-T07-A2 | A | NVDA + VoiceOver: legend đọc "Tên: giá trị", status đọc khi đổi | mốc template | người dùng | ghi chú | B6 |
Ghi chú: khi kiểm zoom 400%/320 px, tràn 7 px của carousel (xem ghi chú Task.05) là lỗi đã biết, ghi "đã biết → FIX carousel", không tính KHÔNG ĐẠT cho 17r; mọi tràn khác vẫn tính.

## 4. Rủi ro và điểm cần người quyết
- `window.productCardQuickAdd` (`product-card.js:8`) chưa có trên PDP: Câu hỏi 1.
- Kế hoạch §6b (form "có/hết/pre-order") ↔ yêu cầu hành vi quick view không đổi: pre-order dời 17c.

## 5. Câu hỏi mở
1. (lead → người dùng) Luồng thêm giỏ dùng chung cho PDP đặt ở `cart-drawer.js` (phương thức công khai) hay `product-form.js`? Mặc định: chưa đổi ở 17r.
2. (lead) Trần lười quick-view.js + product-form.js = 2,200 B gzip (baseline 1,979 + ~10% phí tách module)? Mặc định: 2,200.
3. (lead) `product-card.liquid` dùng `product-price` và khóa `product_card.sale_price/regular_price`? Mặc định: không ở 17r, ghi nợ §0.5 luật 4 (P2).
4. (lead) Chấp nhận `product-form` có thêm tham số `form_id`, `id_prefix` ngoài §6b? Mặc định: có (cần cho `form=` và id `quantity-input`).
5. (lead) Class preset của giá cố định (`body-2xl`/`body-md`) hay tham số? Mặc định: cố định, 17b xét lại.

## Lịch sử
- 2026-12-12: bản đầu.
- 2026-12-12: AC-T06-P2 đổi sang tiêu chí không hồi quy (A/B) + tương tác ≤ 200 ms; ghi chú tràn carousel 7 px → FIX riêng (người dùng chốt).
- 2026-12-12 (lead): AC-T02-P1 vế gzip đo trên CSS GỘP của 4 khối stylesheet (Shopify gộp thành một styles.css), không cộng gzip từng file: trước 1.619 B → sau 1.692 B (+4,5%, ≤ 1.810). Cộng gzip từng file (2.205 B) đội do header nén, không phản ánh tải thật. Vế min giữ cách đo `css-size.cjs` (6.422 B ≤ 7.050).
