# main-collection — kế hoạch task (PRD-16)
Nguồn: `docs/specs/main-collection.md`, `docs/plans/main-collection.md` (chốt 2026-12-10, phương án A). 2026-12-10, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2: (1) 0 JS đạt; TRƯỢT (2) `collection.json` dùng chung mọi `/collections/*`, (3) 11 setting và > 3 trạng thái, (4) thẻ 1–4 là LCP, (5) dữ liệu collection động.
**Rủi ro perf:** (a) CÓ: thẻ 1–4 (§8) · (b) không: 0 JS mới (§7) · (c) CÓ: chip, rỗng, cỡ lưới, DOM drawer · (d) không; `collection.json` chỉ nạp ở `/collections/*` → perf-auditor: **có** (T02a-P2, T02b-P2, T04-P1, T06).
**Tách:** T01, T02 gộp thì 1,5–2 ngày (> trần): tách 01a section/01b snippet, 02a Liquid/02b CSS. Được diff gọn, mất +2 nhánh và lượt review (chấp nhận). T04 một task, 2 agent nối tiếp.

| Task | Áp dụng | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|
| 01a Khung section | có | liquid-builder | 0,75–1 | `dev` @8e3e01c | `feat/PRD-16-main-collection-t01a-frame` |
| 01b Khung snippet | có | liquid-builder | 0,75 | 01a | `…-t01b-frame-facets` |
| 02a Nội dung | có | liquid-builder | 0,5 | 01b | `…-t02a-content` |
| 02b Style | có | css-builder | 0,75–1 | 02a | `…-t02b-style` |
| 03 Hành vi | N/A: 0 JS (Biên bản, §7) | — | — | — | — |
| 04 Trạng thái | có | liquid-builder → css-builder | 0,75–1 | 02b | `…-t04-states` |
| 05 i18n | có | liquid-builder | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (a, c) | perf-auditor | 0,5 | 05 | `perf/PRD-16-main-collection-t06` (nếu đổi file) |
| 07 A11y | cấp block | a11y-auditor | 0,5 | 05 | `a11y/…-t07` (như trên) |
Tổng 4,75–5,5 ngày; ước tính ban đầu, chưa hiệu chỉnh.

## 1. AC block → AC task
| AC block | AC task |
|---|---|
| B1 lưới, phân trang, đếm | T01a-N1, T02a-N2, T02b-N1 |
| B2 lọc, chip, Clear all, count 0 | T01b-N1, T01b-N3, T02a-N1, T04-N1, T04-N3 |
| B3 sắp xếp | T01b-N2, T02a-N1 |
| B4 cỡ lưới, 0 CLS | T02b-N1, T02b-P2 |
| B5 perf | mọi AC nhóm P (T01a…T06) |
| B6 a11y | mọi AC nhóm A (T01a…T07) |
| B7 rỗng | T01a-N2, T04-N2 |
| B8 ranh giới | T01a-R1..R3, T01b-R1, T02a-R1, T02b-R2, T04-R2, T05-N1..N2, T05-R1 |
Lỗ hổng: không (B2/B7 cần dữ liệu, §5 câu 4).

## 2. Thứ tự và phụ thuộc
01a → 01b → 02a → 02b → 04 → 05 → 06 ∥ 07. PRD-15 đã merge vào `dev` (c2e72bb). FR-MC-1 không chặn (scheme-1).
**KHÔNG sửa:** 4 snippet dùng lại (kế hoạch §2), banner, vùng nền tảng (CLAUDE §4).
**Fixture** `templates/collection.qa-main-collection.json` (không stage): banner + main, scheme-2, cột 3/1, 8/trang, `?view=qa-main-collection`. T01b xem snippet qua `sections/qa-facet-filters.liquid` tạm (gitignored). Template thật: `all-dresses` (banner ảnh), `best-sellers` (plain).
**Storefront:** theo CLAUDE §13 (≤ 2 AC/lượt, `preview.cjs`, `settle()`, resync sau switch).
**B2 cần filter bật trong Search & Discovery.** Chưa có: AC lọc CHƯA KIỂM, báo lead; KHÔNG dựng dữ liệu giả.

## 3. Chi tiết từng task
### Task.01a — Khung section
- **Mục tiêu:** section theo schema §4, DOM §5 (toolbar, lưới), template, fixture. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** kế hoạch §3–5, §9; codebase-map 0b.
- **Làm:** 11 setting, `enabled_on` collection, không `presets`; gốc `#MainCollection-{{ section.id }}` + `{% paginate %}`; toolbar; `ul>li>render 'product-card'` (`product`, `id_prefix`); `collection.json` thêm `main` sau `banner`; khóa `t:` tối thiểu.
- **KHÔNG làm:** CSS; ảnh và drawer (02a); chip, rỗng (04); snippet lọc (01b).
- **File được phép sửa:** `sections/main-collection.liquid` (ngoài thẻ CSS), `templates/collection.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/main-collection.md`, `docs/plans/main-collection.md`, `docs/tasks/main-collection.md`. Fixture: tạo, không stage.
- **LƯU Ý riêng:**
  1. Không h1: banner đã có (codebase-map N47).
  2. Count dùng `products_count` (đã lọc), qua `t` + `count:`. "Rỗng" là `all_products_count == 0` (Shopify docs `collection`).
  3. Radio cỡ lưới NGOÀI form, `name` theo `section.id`, `large` checked; icon có chữ ẩn, vùng chạm dễ < 24 px (D14).
  4. Nút lọc: (`show_filters` và `collection.filters.size > 0`) hoặc `show_sort`, và không rỗng. `paginate` ≤ 50 (Shopify docs).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01a-N1 | N | Fixture: số `li` = min(8, `products_count`); count khớp; 0 h1 trong section, 1 h1/trang | `preview.cjs`, đếm HTML | code-reviewer | HTML | B1 |
| AC-T01a-N2 | N | Tắt lọc + sort → 0 nút lọc; tắt chọn cỡ → 0 fieldset; collection rỗng → 0 nút lọc | 3 biến thể | code-reviewer | HTML | B7 |
| AC-T01a-P1 | P | 0 `<script>`, 0 `{% javascript %}` | grep | code-reviewer | grep | B5 |
| AC-T01a-A1 | A | Fieldset có `legend`, 2 radio có tên (1.3.1, 4.1.2); 0 id trùng/trang | HTML + đếm id | code-reviewer | log | B6 |
| AC-T01a-R1 | R | Diff ⊆ danh sách; 0 CSS; theme check 0 error; `validate_theme` sạch (MCP lỗi = nợ); theme dev 0 "Failed"; 2 URL 200 | lệnh, log | code-reviewer | log | B8 |
| AC-T01a-R2 | R | Preset trùng default: N/A, section không có `presets` (kế hoạch §3); template 0 khóa trùng default | `node tools/qa/preset-dupes.cjs` (SKIP) + đọc | code-reviewer | log | B8 |
| AC-T01a-R3 | R | 11 setting có lý do (§4); 0 trùng nghĩa `settings_schema.json`; nhãn/`info` không từ kỹ thuật; `range` ≥ 3 bước | bảng setting → toàn cục | code-reviewer | bảng | B8 |
**Task xong khi** (mọi task): mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9; ngân sách kế hoạch §8) đạt, cổng lead qua. **Lượt kiểm:** code-reviewer. **Đầu ra:** class §5, id gốc, `name` radio, handle collection rỗng.

### Task.01b — Khung snippet `facet-filters`
- **Mục tiêu:** form GET + sort + 4 kiểu nhóm lọc (§5). **Agent:** liquid-builder · 0,75. **Đầu vào:** T01a; kế hoạch §5.
- **Làm:** `{% doc %}` 6 tham số; form GET `action="{{ results.url }}"`; `select[name=sort_by]`; `details>summary` + `fieldset>legend`; 4 kiểu.
- **KHÔNG làm:** gọi từ section (02a), `disabled`/`open` (04), CSS.
- **File được phép sửa:** `snippets/facet-filters.liquid` (ngoài `{% stylesheet %}`), `locales/en.default.json`. `sections/qa-facet-filters.liquid`: tạo, không stage.
- **LƯU Ý riêng:**
  1. Ô giá: `range_max`, `min_value.value`, `max_value.value` | `divided_by: 100.0` (lead duyệt 2026-12-10: store VND định dạng 2.800.000 làm `money_without_currency | replace` trượt regex; chia cent không phụ thuộc định dạng tiền).
  2. Swatch: `value.swatch.color`/`.image`, nil → chỉ nhãn; màu qua custom property inline.
  3. Id có tiền tố `form_id` + `param_name | handleize` (`main-search` dùng lại); escape `value`; không đọc `section.settings`.
  4. Sort: lặp `results.sort_options`, `selected` = `sort_by | default: default_sort_by` (Shopify docs); không "Most relevant".
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01b-N1 | N | Mỗi filter → 1 `details`; input đúng kiểu, `name` = `param_name`. Không có filter: CHƯA KIỂM | HTML fixture | code-reviewer | HTML | B2 |
| AC-T01b-N2 | N | Số `option` = `sort_options.size`; đúng 1 `selected`; 0 `relevance` | HTML, có/không `?sort_by=` | code-reviewer | HTML | B3 |
| AC-T01b-N3 | N | `max` ô giá khớp `^\d+(\.\d+)?$`; giữ giá trị khi URL có `filter.v.price.gte` | HTML | code-reviewer | HTML | B2 |
| AC-T01b-P1 | P | 0 script; ≤ 5 node mỗi giá trị lọc | đếm HTML | code-reviewer | số | B5 |
| AC-T01b-A1 | A | Mỗi input có `label[for]`; swatch có nhãn chữ (1.4.1); `fieldset>legend` (1.3.1); 0 id trùng | HTML + script | code-reviewer | log | B6 |
| AC-T01b-R1 | R | Diff ⊆ 2 file; có `{% doc %}`; 0 `section.`; 0 CSS; theme check 0 error; `validate_theme` sạch | lệnh, grep | code-reviewer | log | B8 |
**Lượt kiểm:** code-reviewer. **Đầu ra:** class `facet-filters__*`, mẫu id, khóa `facets.*`.

### Task.02a — Nội dung (Liquid)
- **Mục tiêu:** tham số ảnh thẻ, phân trang, drawer. **Agent:** liquid-builder · 0,5. **Đầu vào:** T01a/b; doc `product-card:12–16`, `overlay-dialog:6–14`.
- **Làm:** `loading`, `fetchpriority`, `sizes` cho thẻ; `render 'pagination'`; `capture` content (`facet-filters`) + footer (submit, Clear all khi có lọc); `render 'overlay-dialog'` id `FacetDrawer-{{ section.id }}`.
- **KHÔNG làm:** CSS, sửa 3 snippet dùng lại, chip/rỗng.
- **File được phép sửa:** `sections/main-collection.liquid` (ngoài thẻ CSS), `locales/en.default.json` (khóa `facets.title`, `facets.show_results`, `facets.clear_all`; lead thêm 2026-12-10 vì T01b chuyển 3 khóa này sang 02a).
- **LƯU Ý riêng:**
  1. LCP theo vị trí thẻ, KHÔNG theo `section.index` (CLAUDE §7); thẻ không tự có quy tắc 4 eager (codebase-map 0b).
  2. `sizes` không đọc `var()`: ghi px token padding kèm chú thích; breakpoint khớp CSS (§5 câu 1); theo Large.
  3. Submit ở footer, ngoài form: cần `form="…"`. `render` có scope riêng: truyền `results: collection` + 4 cờ. DOM: §4.1.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02a-N1 | N | Tick 1 giá trị → "Show results": URL có `filter.*`, count và lưới đổi; đổi sort → URL có `sort_by` | Playwright 1440/375, fixture | functional-qa | log URL, ảnh | B2, B3 |
| AC-T02a-N2 | N | Có `pagination`; link trang 2 giữ `sort_by` | Playwright, fixture | functional-qa | HTML | B1 |
| AC-T02a-P1 | P | Đúng 1 `fetchpriority="high"` (thẻ 1); thẻ 1–4 eager, ≥ 5 lazy | đếm HTML | code-reviewer | số | B5 |
| AC-T02a-P2 | P | DOM all-dresses (24 thẻ + drawer): section ≤ 1.200, cả trang ≤ 1.900 (Biên bản 2026-12-10) | `querySelectorAll('*')` sau tải, 1440 | perf-auditor | số | B5 |
| AC-T02a-P3 | P | `sizes` khớp §8 cho 4/2, 3/1, 5/2 | đọc + HTML | code-reviewer | bảng | B5 |
| AC-T02a-A1 | A | Dialog có tên = `facets.title`; Esc/nút X → focus về nút mở (2.4.3) | Playwright Chromium | a11y-auditor | `activeElement` | B6 |
| AC-T02a-R1 | R | Diff chỉ section ngoài CSS; 0 dòng đổi ở 3 snippet dùng lại; theme check 0 error | `git diff --stat` | code-reviewer | log | B8 |
**Lượt kiểm:** code-reviewer; functional-qa; perf-auditor; a11y-auditor. **Đầu ra:** `sizes`, số DOM, id drawer/form.

### Task.02b — Style (CSS)
- **Mục tiêu:** CSS tầng 3/4/5 (§6) cho trạng thái mặc định. **Agent:** css-builder · 0,75–1. **Đầu vào:** T02a; spec §3–5, §11.
- **Làm:** lưới theo `--stf-main-collection-cols-*`, gap `listing_column_gap`; Small qua `:has()`; toolbar; CSS snippet; `{% style %}` 2 biến.
- **KHÔNG làm:** markup; chip, rỗng, disabled (04); base.css.
- **File được phép sửa:** `sections/main-collection.liquid` (CHỈ `{% stylesheet %}`, `{% style %}`), `snippets/facet-filters.liquid` (CHỈ `{% stylesheet %}`), `docs/foundation-requests.md` (chỉ FR mới của PRD-16).
- **LƯU Ý riêng:**
  1. `:has()` neo trong `.main-collection`, không `body:has()`; Large mặc định → 0 CLS.
  0b. (a11y-auditor T02a P1, 2026-12-10) axe target-size ở 375 trên `.facet-filters__summary` (chưa có CSS): summary min-height ≥ 2.75rem (44px), cả hàng bấm được; đo lại axe 375 trong drawer mở.
  0. (dời từ code-reviewer T01a P2, 2026-12-10) radio cỡ lưới bị ẩn: mỗi `label.main-collection__size-option` ≥ 24×24 px (D14); selector dùng `.main-collection__size`, vì thẻ có fieldset swatch riêng.
  2. `{% style %}` chỉ khi khác 4/2, neo `#MainCollection-{{ section.id }}`, 0 `:root`.
  3. Giữ input gốc; forced-colors: viền switch/swatch `CanvasText`; swatch trắng cần viền `1px`.
  4. Viền ô nhập `--stf-input-border` (D5); scheme 3–4 là FR-MC-1, không vá cục bộ. Chưa ánh xạ (spec §13): theo `overlay-dialog`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02b-N1 | N | Cột: all-dresses 4@1440, 2@375; fixture 3, 1; Small@1440 → 5 (fixture 4); @375 không đổi | `grid-template-columns` | design-fidelity-qa | bảng | B1, B4 |
| AC-T02b-N2 | N | Toolbar, drawer so ảnh spec 01, 03: 0 lệch P0/P1 (scheme-1, 1440/375) | ảnh, computed | design-fidelity-qa | ảnh, bảng | B1, B2 |
| AC-T02b-P1 | P | Section ≤ 3,2 KB, snippet ≤ 4,2 KB min (trần ước tính, chốt sau lần đo đầu); 0 animate thuộc tính layout | `node qa/css-size.cjs` + đọc | code-reviewer | byte | B5 |
| AC-T02b-P2 | P | CLS section ≤ 0,02 lúc tải (chặn font), 375/1440; Large↔Small ×3: shift không input = 0 | PerformanceObserver, tách `hadRecentInput` | perf-auditor | JSON | B4, B5 |
| AC-T02b-A1 | A | Scheme 1–2: chữ ≥ 4.5:1 (1.4.3); viền checkbox/switch/ô giá ≥ 3:1 (1.4.11); focus ≥ 3:1 | computed + công thức | a11y-auditor | bảng số | B6 |
| AC-T02b-A2 | A | axe 0 vi phạm mọi mức (trang + drawer, 375/1440); radio, checkbox, swatch ≥ 24×24 (2.5.8); 320 px không cuộn ngang (1.4.10) | Playwright + axe | a11y-auditor | JSON | B6 |
| AC-T02b-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (§7 Reset, §8 Kiểu chữ) hoặc snippet tầng 3 được render, trừ có chú thích; 0 hard-code (grep hex, px) | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | DoD tầng |
| AC-T02b-R2 | R | Diff chỉ trong 3 thẻ CSS (+FR); `{% style %}` chỉ custom property; theme check 0 error | `git diff` | code-reviewer | log | B8 |
8 AC: 3 thẻ CSS, 2 file. **Lượt kiểm:** code-reviewer; design-fidelity-qa; perf-auditor; a11y-auditor. **Đầu ra:** biến cột, byte CSS.

### Task.03 — N/A
0 JS (Biên bản, §7): lọc bằng form GET, drawer dùng `overlay-dialog.js` có sẵn.

### Task.04 — Trạng thái
- **Mục tiêu:** chip, rỗng, count 0 vô hiệu, nhóm mở/đóng. **Agent:** liquid-builder → css-builder (cùng nhánh) · 0,75–1. **Đầu vào:** T02b.
- **Làm:** chip (`url_to_remove`), Clear all (§5 kế hoạch), `.main-collection__empty`, `disabled`, `<details open>`; CSS (marker chỉ `transform`).
- **KHÔNG làm:** JS, đổi setting id, sửa snippet dùng lại.
- **File được phép sửa:** `sections/main-collection.liquid`, `snippets/facet-filters.liquid`, `locales/en.default.json`.
- **LƯU Ý riêng:**
  000000. (dfqa T02b N2 D1, người dùng ok 2026-12-10) summary nhóm lọc: bỏ tam giác mặc định (`list-style: none` + `::-webkit-details-marker`), dấu −/+ ở mép phải (pseudo-element, mở = −), chỉ `transform`/`opacity` nếu có chuyển động; forced-colors hiển thị được.
  00000. (code-reviewer T02b vòng 2 P2, 2026-12-10) css-builder xóa `text-decoration: underline` thừa ở `.main-collection__clear` (section:~233); liquid-builder bỏ `@param open_default` không dùng trong `{% doc %}` facet-filters:10 (theme check UnusedDocParam) hoặc dùng nó cho `<details open>`.
  0000. (code-reviewer T02b P2, 2026-12-10) (a) liquid-builder thêm class preset `body-md` cho `.main-collection__filter-button` và gốc `.facet-filters`, css-builder bỏ `font-size/line-height: var(--stf-fs-md/--stf-lh-md)` (section:252–262, facet-filters:170); (b) thumb switch dùng `inset-inline-start` + đảo translate theo `:dir(rtl)` (facet-filters:253–260); (c) bỏ `min-height` trùng ở `.facet-filters__item`, giữ ở label.
  000. (functional-qa T02a P1, lead 2026-12-10) form lọc làm mất `?view=` khi submit (alternate template rơi về mặc định): thêm `<input type="hidden" name="view" value="{{ template.suffix }}">` khi `template.suffix` khác rỗng (Liquid không đọc được query). AC kiểm: submit trên `?view=qa-main-collection` giữ view. Làm ĐẦU task vì T04 kiểm trên fixture.
  00. (dời từ T02a, lead 2026-12-10) facet-filters chưa có tham số `show_filters`: section tắt show_filters thì drawer vẫn in nhóm lọc. Thêm tham số `show_filters` (mặc định true) vào snippet và truyền từ section; AC kiểm: tắt show_filters → 0 `details.facet-filters__group`.
  0. (dời từ code-reviewer T01b P2, 2026-12-10) facet-filters.liquid:84,101,138 thêm `| escape` cho `param_name` (metafield do merchant đặt); :149 màu swatch thêm `| escape`; :91,108 giá trị ô giá hiện "13.0" (tùy chọn bỏ ".0", nợ P2). Giữ `step=any`.
  1. `disabled` CHỈ khi `count == 0` và chưa chọn: input đã chọn mà disabled thì không được gửi, lọc mất. Kế hoạch thắng spec D14 (`aria-disabled`).
  2. Tên chip luôn "Remove filter: Color: Red" qua `t`, kể cả khi tắt tên nhóm; `t` tự escape (CLAUDE §13).
  3. Chip giá: `min | default: 0`, `max | default: range_max` (Shopify docs). `all_products_count == 0` → không toolbar lọc; `products_count == 0` sau lọc → thông báo + Clear all (B7). Nhóm đang có lọc tự mở: §5 câu 5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | URL 2 lọc + giá → 3 chip; bấm 1 chip gỡ đúng param; Clear all còn mỗi `sort_by`. Thiếu filter: CHƯA KIỂM | Playwright, fixture | functional-qa | log URL | B2 |
| AC-T04-N2 | N | Giá `gte` > max → `__empty` + Clear all, 0 `li`, 0 phân trang; collection rỗng → thông báo, 0 nút lọc | Playwright | functional-qa | HTML, ảnh | B7 |
| AC-T04-N3 | N | count 0 chưa chọn → `disabled`; count 0 đã chọn → checked, không disabled; `filters_open_default` bật → mọi `details[open]` | HTML 3 tổ hợp | code-reviewer | HTML | B2 |
| AC-T04-P1 | P | CLS section ≤ 0,02 lúc tải với 3 chip và với rỗng, 375/1440, chặn font | PerformanceObserver | perf-auditor | JSON | B5 |
| AC-T04-A1 | A | Tên chip đúng khi tên nhóm bật/tắt (4.1.2); chip ≥ 24×24 (2.5.8); axe 0 vi phạm: chip, rỗng, drawer có disabled | `getByRole` + axe | a11y-auditor | JSON | B6 |
| AC-T04-R1 | R | Lặp tầng thấp: CSS mới 0 khai báo lặp base.css (§7, §8) hoặc snippet tầng 3, trừ có chú thích; tổng ≤ 3,7/4,2 KB (section nâng 2026-12-10, Biên bản) | bảng + `css-size.cjs` | code-reviewer | bảng, byte | DoD tầng |
| AC-T04-R2 | R | Diff ⊆ 3 file; theme check 0 error; `validate_theme` sạch | lệnh | code-reviewer | log | B8 |
**Lượt kiểm:** code-reviewer; functional-qa; perf-auditor; a11y-auditor. **Đầu ra:** class trạng thái, khóa chip.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25. **Đầu vào:** khóa T01a–T04.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/main-collection.liquid`, `snippets/facet-filters.liquid` (2 file sau chỉ đổi chuỗi `t`).
- **LƯU Ý riêng:** (1) chỉ có `en` (codebase-map §1); (2) count `one`/`other`; tên sort/filter do Shopify trả; (3) không đổi khóa đã dùng.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Thiếu khóa `t:`/`t`: 0; editor 0 khóa thô | script đối chiếu khóa | code-reviewer | log | B8 |
| AC-T05-N2 | N | 0 chuỗi hiển thị cứng (text, legend, `placeholder`) | grep | code-reviewer | grep | B8 |
| AC-T05-A1 | A | `aria-label`, chữ ẩn radio, tên chip qua `t` (4.1.2) | grep | code-reviewer | file:dòng | B6 |
| AC-T05-R1 | R | Diff ⊆ 4 file, section/snippet chỉ đổi chuỗi; JSON hợp lệ; theme check 0 error | `git diff` | code-reviewer | log | B8 |
Nhóm P: không áp dụng (chỉ chuỗi). **Lượt kiểm:** code-reviewer.

### Task.06 — Perf (cấp block)
perf-auditor · 0,5; 2 lượt.
- **LƯU Ý (dời từ code-reviewer T01a P2):** mỗi thẻ in lại `<script>` product-card.js + carousel-slider.js (product-card.liquid:461–463, carousel.liquid:113–115): 24 thẻ = 48 thẻ script, ~+48 node DOM. Đo phần này trong DOM ≤ 1.200; sửa nếu cần là việc của PRD-08 (FIX riêng), không sửa trong PRD-16.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | best-sellers, all-dresses, mobile + desktop, trung vị 3: Performance ≥ 91, Accessibility = 100 | `qa/lighthouse-store.mjs` | perf-auditor | JSON | B5 |
| AC-T06-P2 | P | best-sellers: LCP = thẻ 1, không lazy, High; all-dresses LCP ≤ 2,5 s (§5 câu 3); 0 byte JS mới | trace; `git diff --stat dev -- assets` | perf-auditor | số | B5 |
| AC-T06-P3 | P | DOM ≤ 1.200; CLS ≤ 0,02; 0 resource hint mới; `theme profile` 0 điểm nóng mới > 50 ms | đếm, profile | perf-auditor | số | B5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5; mỗi lượt 1 trình duyệt (Chromium, Firefox). T06/T07 không đổi file thì không nhánh.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Bàn phím: radio → nút lọc → select, summary, checkbox, giá → submit → chip; Esc trả focus (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11); axe 0 ở 4 trạng thái | Playwright 1440/375 | a11y-auditor | JSON + log | B6 |
| AC-T07-A2 | A | 400%/320 px không cuộn ngang; forced-colors: switch, checkbox, swatch, chip, focus thấy được | emulate | a11y-auditor | ảnh | B6 |
| AC-T07-A3 | A | NVDA/VoiceOver đọc legend, count, chip, giá trị vô hiệu | nghe | người dùng | ghi chú | B6 (CHỜ NGƯỜI) |

## 4. Rủi ro (kèm mặc định)
1. DOM > 1.200 (§11): đo ở T02a-P2; vượt thì lead bàn lại.
2. CSS vượt trần ≤ 20%: lead chốt lại (CLAUDE §14).

## 5. Câu hỏi mở (lead trả lời 2026-12-10, G2a DUYỆT)
1. (lead) B1 990 px, B4 750 px, §8 990px trái §6 (base.css 48em). Mặc định: 48em; AC đo 375/1440. → LEAD: theo mặc định, 48em (kế hoạch đã sửa).
2. (lead) Thêm `replace: ','` cho ô giá (Shopify docs)? Mặc định: thêm; tiền thập phân dấu phẩy → P2. → LEAD: thêm.
3. (lead/người dùng) all-dresses: banner và thẻ 1 cùng `high`. Mặc định: giữ, T06-P2 đo. → LEAD: giữ; section không đọc được setting của banner; T06 đo, lệch LCP thì bàn lại.
4. (người dùng) Dev store có filter S&D, collection ≥ 25 sản phẩm, collection rỗng? Mặc định: thiếu → CHƯA KIỂM, nợ kiểm (quyền 2026-11-29). → đã nhờ người dùng bật filter.
5. (lead) Nhóm đang lọc tự mở khi `filters_open_default` tắt? Mặc định: có. → LEAD: có (nhóm có giá trị đang chọn luôn open).

## Lịch sử thay đổi
- 2026-12-10: tạo mới, DỰ THẢO (task-planner).
- 2026-12-10: lead duyệt G2a; trả lời câu hỏi mở 1–5 (mục 5).
- 2026-12-10: AC-T02a-P2 đổi trần DOM (người dùng "ok"): section ≤ 1.200, trang ≤ 1.900; T06 < 91 thì mặc định 16/trang. Lead sửa trực tiếp (thay task-planner, thay đổi 1 dòng).
- 2026-12-10: T01b lệch được lead duyệt: (a) ô giá chia 100.0 thay money_without_currency (LƯU Ý 1 sửa); (b) loại mọi sort chứa "relevan" (store trả most-relevant), sort trống/relevance → selected = default_sort_by hoặc option đầu; (c) availability nhận diện qua param_name filter.v.availability, chỉ giá trị 1.
- 2026-12-10: AC-T04-R1 trần section 3,2 → 3,7 KB (người dùng "Đồng ý"; lead sửa trực tiếp, 1 dòng).
