# Kế hoạch đã chốt: main-collection (PRD-16)
Spec `docs/specs/main-collection.md` · bản đồ @8e3e01c §0b · lead ghi 2026-12-10

## 0. Biên bản chốt
- **2026-12-10, người dùng nói "Chốt"** chọn **phương án A**: form GET render phía server, KHÔNG thêm JS. Drawer lọc dùng lại `overlay-dialog`. Kèm 3 mặc định:
  - (1) mỗi trang 24 sản phẩm (ảnh là 36), merchant chỉnh được tới 48;
  - (2) chỉ làm bố cục Drawer, bỏ setting Sidebar;
  - (3) ngoài phạm vi: thanh trượt giá, Highlight product, Quick links, sort "Most relevant".

| Phương án | Được | Mất |
|---|---|---|
| A (chọn) | 0 JS, lọc chạy khi JS lỗi, a11y bằng form/fieldset/select gốc, không có Task.03 | Bấm "Show results" thì tải lại trang; cỡ lưới không nhớ qua trang; sort là `<select>` gốc, không phải dropdown có tick |
| B | lọc tức thì qua Section Rendering API | +1,5–2 KB gzip JS (55–75% phần còn lại, trần 16 KB còn ~2,7 KB), tranh ngân sách với PRD-14 quick-view; thêm T03/T04 |

- **Cái MẤT được chấp nhận:** phải tải lại trang khi áp dụng lọc. Phương án B có thể thêm sau thành task riêng mà không đổi markup.
- **2026-12-10 (tối), người dùng "ok"** sau khi N2 trượt lần 2: (T1) bộ chọn cỡ lưới theo ảnh: glyph trần, đang chọn đặc, không chọn chấm, bỏ khung; glyph phải ≥ 3:1. (D1) dấu −/+ ở summary dời sang T04 (trạng thái mở/đóng). (D2) giữ summary cao 44 px, giảm padding nhóm còn khoảng 16 px (a11y thắng trung thực). P2 (icon lọc, toolbar 76 vs 73, viền ô giá FR-MC-1) ghi nợ, không sửa ở T02b.
- **2026-12-10 (khuya), người dùng "Đồng ý"**: trần CSS section main-collection nâng 3,2 → 3,7 KB minified (T04 đo 3.623 B, +13%: chip, rỗng, Clear all); snippet giữ 4,2 KB.
- **Đã loại:** lọc kiểu Dawn (`facets.js` ~6 KB, dropdown sort tùy biến, thanh trượt 2 tay cầm), vì vượt trần JS.
- **2026-12-10 đổi (người dùng "ok", sau T02a-P2):** trần DOM 1.200 là ước tính sai (áp cho cả trang; thẻ product-card ~46 node, khung trang ~660). Mới: section ≤ 1.200, cả trang ≤ 1.900 (24 thẻ). T06 Performance < 91 thì hạ products_per_page mặc định xuống 16. Được: giữ 24/trang, quyết bằng số Lighthouse thật; Mất: trang nặng hơn, rủi ro dồn T06.
- **Còn mở (designer, không chặn):** D1–D14 của spec, dùng mặc định trong spec §14. Tương phản viền/nền ô nhập scheme 3–4 là lỗi ở token toàn cục, đã ghi FR-MC-1. Block dùng scheme-1 mặc định.

## 1. AC của block
- **B1 Lưới.** Cho trước collection có > 24 sản phẩm. Khi mở `/collections/<handle>` thì lưới `<ul>` có 24 thẻ `product-card`, đúng `columns_desktop` ở ≥ 48em và `columns_mobile` ở 375 px. Có phân trang (`snippets/pagination.liquid`), dòng đếm số sản phẩm, và không có h1 (h1 thuộc banner).
- **B2 Lọc.** Cho trước collection có filter (Search & Discovery). Khi mở drawer, tick giá trị rồi bấm "Show results" thì URL có `filter.*`, lưới và số đếm đúng. Mỗi lọc đang bật có một chip để gỡ. "Clear all" gỡ mọi lọc nhưng giữ sort. Giá trị có count 0 mà chưa chọn thì bị vô hiệu.
- **B3 Sắp xếp.** `<select name="sort_by">` dùng `collection.sort_options`, mặc định là `collection.sort_by` hoặc `collection.default_sort_by`. Áp dụng cùng nút "Show results".
- **B4 Cỡ lưới.** Từ 750 px trở lên: radio "Large/Small" đổi số cột chỉ bằng CSS `:has()`. Small = `columns_desktop` + 1. 0 JS, 0 CLS lúc tải.
- **B5 Perf.**
  - 0 byte JS mới.
  - Thẻ 1 có `fetchpriority=high`, thẻ 1–4 eager, còn lại lazy.
  - `sizes` khớp số cột.
  - CLS ≤ 0,02 cho section.
  - DOM section ≤ 1.200, cả trang ≤ 1.900 với 24 thẻ (Biên bản 2026-12-10).
  - CSS trong trần §8.
  - Lighthouse `/collections/*` ≥ 91 mobile/desktop đo ở T06; Accessibility = 100.
- **B6 A11y.**
  - Không có vi phạm axe nào.
  - Nhóm lọc là `<details>`/`<summary>` chứa `<fieldset>` + `<legend>`.
  - Checkbox, swatch và chip vùng chạm ≥ 24 px.
  - Focus thấy rõ.
  - Đóng drawer thì focus trả về nút mở.
  - Swatch có nhãn chữ.
  - Chip có tên đầy đủ "Remove filter: Color: Red".
  - Reflow 320 px không cuộn ngang.
- **B7 Rỗng.** 0 sản phẩm (sau lọc) thì hiện thông báo kèm link "Clear all" khi đang lọc. Collection rỗng thì không hiện toolbar lọc.
- **B8 Ranh giới.**
  - `theme check` 0 error, validate_theme VALID, theme dev upload 200.
  - Mọi chuỗi qua `t`.
  - Không sửa `product-card`, `pagination`, `overlay-dialog`.
  - `templates/collection.json` thêm section sau banner.

**Issue 5W1H:** khách lọc và sắp xếp sản phẩm trên trang collection (What/Who); trang `/collections/*`, dưới banner PRD-15 (Where); trước mốc template collection (When); để tìm nhanh, không tốn JS (Why); dùng form GET của storefront filtering và các snippet có sẵn (How).

## 2. File và tầng task
| File | Loại | Chủ | Task |
|---|---|---|---|
| `sections/main-collection.liquid` | mới | liquid-builder (markup, schema); css-builder (`{% stylesheet %}`, `{% style %}`) | 01, 02, 04 |
| `snippets/facet-filters.liquid` | mới (tầng 3, dùng lại được cho search) | liquid-builder; css-builder | 01, 02, 04 |
| `templates/collection.json` | sửa: thêm `main` sau `banner` | liquid-builder | 01 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa: `main_collection.*`, `facets.*` | liquid-builder | 01 (tối thiểu), 05 |
| `templates/collection.qa-main-collection.json` | fixture, gitignored | liquid-builder | 01 |
| Dùng lại, KHÔNG sửa: `snippets/product-card.liquid`, `snippets/pagination.liquid`, `snippets/overlay-dialog.liquid`, `snippets/icon.liquid` (`filter.svg`) | | | |
| `docs/main-collection-liquid.md`, `docs/facet-filters-liquid.md`, `docs/impact-map.md` | | doc-writer | C2 |

Không có Task.03. Task.04 làm các trạng thái: chip, rỗng, giá trị count 0 bị vô hiệu, nhóm mở/đóng.

## 3. Cây block
Section nguyên khối, không có block. Preset: không cần, vì section chỉ dùng ở template collection (`enabled_on: templates: [collection]`).

## 4. Schema
**Dùng lại, không thêm setting:**
- thẻ: `card_*` (đã nối trong product-card);
- khoảng cột: `listing_column_gap`;
- bề rộng: `page_width`;
- scheme drawer: `drawer_color_scheme` (overlay-dialog tự đọc).

**Setting mới.** Lý do chung: spec §10 không có setting toàn cục nào cho số cột, phân trang, lọc, sort. Mỗi trang listing cần cấu hình riêng (cùng cách làm với PRD-13).

| id | type | default | ghi chú |
|---|---|---|---|
| `color_scheme` | color_scheme | scheme-1 | như các section khác |
| `products_per_page` | range 8–48 step 4 | 24 | Biên bản (1) |
| `columns_desktop` | range 2–5 | 4 | cùng id với PRD-13 |
| `columns_mobile` | select 1 \| 2 | 2 | |
| `show_card_size_selector` | checkbox | true | |
| `show_filters` | checkbox | true | `info`: lọc cấu hình trong app Search & Discovery |
| `show_sort` | checkbox | true | |
| `show_filter_count` | checkbox | true | |
| `show_filter_group_name` | checkbox | false | chip ghi "Color: Red" thay vì "Red" |
| `filters_open_default` | checkbox | false | `<details open>` |
| `filter_swatch_size` | select small \| large | large | |

Nhóm bằng `header`: Lưới / Bộ lọc. Nhãn viết cho merchant.

## 5. Hợp đồng DOM
- **Gốc:** `<div id="MainCollection-{{ section.id }}" class="main-collection color-{{ scheme }}">`, phát `{% paginate collection.products by products_per_page %}`.
- **Toolbar** `.main-collection__toolbar`:
  - `<p class="main-collection__count">`, chuỗi `t` có số nhiều;
  - nhóm radio cỡ lưới: `<fieldset class="main-collection__size">` có legend ẩn. `name="grid-size-{{ section.id }}"`, value `large`/`small`, nhãn icon có văn bản ẩn. Nhóm này nằm NGOÀI form lọc;
  - nút `<button command="show-modal" commandfor="FacetDrawer-{{ section.id }}" aria-haspopup="dialog">` với icon `filter` và chữ "Filter & sort". Chỉ hiện khi (show_filters và `collection.filters` không rỗng) hoặc show_sort.
- **Chip** `.main-collection__active` (`<ul>`), dưới toolbar: link `value.url_to_remove`, cùng `filter.min_value`/`max_value` cho giá. "Clear all" = `{{ collection.url }}?sort_by={{ collection.sort_by }}`.
- **Lưới:**
  - `<ul class="main-collection__grid" role="list">` > `<li>` > `render 'product-card'` với `id_prefix: section.id`, `loading` (1–4 eager), `fetchpriority` (thẻ 1 high), `sizes` theo số cột.
  - Sau lưới là `render 'pagination', paginate: paginate`.
- **Drawer:** `render 'overlay-dialog', id: 'FacetDrawer-<section.id>', title: t('facets.title'), variant: 'drawer-end'`.
  - `content` = `render 'facet-filters'`. Snippet render `<form id="FacetForm-<section.id>" method="get" action="{{ collection.url }}">` gồm `<select name="sort_by">` (khi show_sort) và các nhóm lọc.
  - `footer` = nút submit `form="FacetForm-…"` "Show results" và link "Clear all".
- **Nhóm lọc trong snippet:**
  - **list:** checkbox `name="{{ value.param_name }}" value="{{ value.value }}"`; `disabled` khi count 0 và chưa chọn.
  - **swatch** (`filter.presentation == 'swatch'`): ô màu/ảnh `value.swatch` kèm nhãn. Class `--swatch-small|large`.
  - **availability:** checkbox dạng switch, chỉ giá trị "In stock".
  - **price_range:** 2 `<input type="number">` với `filter.min_value.param_name` / `max_value`, `max = filter.range_max | money_without_currency`.
  - **Tham số snippet:** `results` (collection), `form_id`, `show_count`, `open_default`, `swatch_size`, `show_sort`.
- **Rỗng:** `.main-collection__empty` `<p>` kèm link Clear all khi đang lọc.

## 6. Hợp đồng CSS
| Nhóm quy tắc | Tầng | File |
|---|---|---|
| toolbar, lưới, cỡ lưới `:has()`, chip, rỗng | 4 | `sections/main-collection.liquid` `{% stylesheet %}` |
| nhóm lọc, checkbox, switch, swatch, ô giá, select sort | 3 | `snippets/facet-filters.liquid` `{% stylesheet %}` |
| `--stf-main-collection-cols-desktop` (mặc định 4), `--stf-main-collection-cols-mobile` (2); chỉ phát khi khác mặc định, neo `#MainCollection-{{ section.id }}` | 5 | `{% style %}` của section |

- **Token:** theo spec §4. Khoảng cột dùng `--stf-…` của `listing_column_gap`. Chữ dùng class preset; không tự đặt font-size. Mục "Chưa ánh xạ" (spec §13): dùng giá trị của overlay-dialog, không tự đặt token.
- **Breakpoint:** theo base.css (48em/75em).
- **Không lặp** reset của base.css. Không animate thuộc tính layout. Tôn trọng `forced-colors`; checkbox/switch giữ input gốc.

## 7. Hợp đồng JS
Không có JS mới. `overlay-dialog.js` (eager sẵn) mở/đóng drawer bằng command/commandfor. `product-card.js` do thẻ tự nạp.

## 8. Ảnh và ngân sách
- **Ảnh:** thẻ 1 `fetchpriority=high`, thẻ 1–4 eager, còn lại lazy. `sizes`: `(min-width: 48em) calc((100vw - 2*pad) / cols_desktop), calc(100vw / cols_mobile)`. Lấy theo cỡ Large để Small không bị mờ.
- **CSS:** section ≤ 3,2 KB min, snippet ≤ 4,2 KB min. Trần ước tính, chốt sau lần đo đầu.
- **JS:** 0.
- **DOM:** ≤ 1.200 node với 24 thẻ.
- **Request mới:** 0 ngoài ảnh. CLS ≤ 0,02.

## 9. Phạm vi ảnh hưởng
- `templates/collection.json` dùng cho mọi `/collections/*` (R3): kiểm lại banner (header trong suốt vẫn bật khi banner là section đầu), skip link, footer.
- Snippet dùng lại, không sửa. Kiểm nhiều instance `product-card` trên trang: id carousel có `id_prefix`.
- `facet-filters` dự kiến dùng cho `main-search` sau này; không đổi search ở PRD-16.

## 10. Kiểm thử
- **URL:** `/collections/all-dresses`, `/collections/best-sellers`, fixture `?view=qa-main-collection` (scheme-2, `columns_desktop` 3, mobile 1, `products_per_page` 8 để có phân trang).
- **Trạng thái cần ép:** có lọc (URL `filter.*`), 0 kết quả, count 0, trang 2, collection không có filter.
- **Viewport:** 375, 768, 1440. Scheme 1 và 2.
- **Trình duyệt:** Chromium + Firefox (WebKit là nợ).

## 11. Rủi ro
- Dev store có thể chưa bật filter trong Search & Discovery. Thiếu dữ liệu thì báo người dùng bật; B2 không được tính ĐẠT khi chưa có.
- DOM 24 thẻ cộng drawer có thể > 1.200: đo ở T02; vượt thì lead bàn lại.
