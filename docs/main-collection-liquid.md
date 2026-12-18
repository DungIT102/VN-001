# main-collection.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-collection.liquid`
Liên quan: [facet-filters-liquid.md](facet-filters-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [collection-banner-liquid.md](collection-banner-liquid.md) · [collection-json.md](collection-json.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Section lưới sản phẩm của trang `/collections/<handle>` (PRD-16): dòng đếm, bộ chọn cỡ lưới, nút "Filter & sort", chip lọc đang bật, lưới thẻ, phân trang, ngăn kéo lọc. Viết tay, nằm trong `templates/collection.json` ngay sau section `collection-banner`. Không có JS riêng: lọc và sắp xếp là một `<form method="get">` do `snippets/facet-filters.liquid` in ra, ngăn kéo là `overlay-dialog` có sẵn.

## 0. Trước khi sửa tay
- Nguồn sự thật: file này. Không có generator nào ghi đè nó.
- Kế hoạch đã chốt: `docs/plans/main-collection.md` (Biên bản chốt 2026-12-10). Báo cáo nghiệm thu: `docs/reports/main-collection.md`. Đối chiếu hai file này khi nghi ngờ lý do.
- **Hai chỗ code khác kế hoạch (tin code):** (1) "Clear all" giữ cả `sort_by` lẫn `view` (kế hoạch chỉ nói `sort_by`); (2) giá tối đa của ô nhập giá chia `100.0` thay vì `money_without_currency` (xem [facet-filters-liquid.md](facet-filters-liquid.md) mục 3).
- Section dùng `snippets/product-card.liquid`, `snippets/pagination.liquid`, `snippets/overlay-dialog.liquid`, `snippets/icon.liquid`; PRD-16 **không sửa** các file đó.

## 0b. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section nguyên khối, không có block, không preset |
| Nơi dùng | Chỉ `templates/collection.json` (`enabled_on.templates = ["collection"]`) |
| Mã PRD | PRD-16 |
| JS | 0 byte mới. `assets/overlay-dialog.js` (nạp sẵn) mở/đóng ngăn kéo; `product-card.js` do thẻ tự nạp |
| CSS đo (minified) | section 3.622 B (trần 3,7 KB, nâng từ 3,2 KB ở Biên bản); snippet `facet-filters` 3.964 B (trần 4,2 KB). Nguồn: báo cáo nghiệm thu |
| DOM đo | section 1.147 / 1.120 node (2 collection), cả trang tối đa 1.842 (trần 1.200 / 1.900) |

## 1. Vì sao form GET phía server, không JS
**Vấn đề.** Trang collection cần lọc theo thuộc tính, sắp xếp, đổi cỡ lưới. Làm kiểu Dawn (`facets.js` ~6 KB, dropdown sort tùy biến, thanh trượt giá) vượt ngân sách JS 16 KB của dự án (CLAUDE.md §1).

**Giải pháp (Biên bản chốt 2026-12-10, người dùng "Chốt" phương án A).** Một `<form method="get" action="{{ collection.url }}">` chứa `<select name="sort_by">` và các nhóm `filter.*`. Nút "Show results" nằm ở chân ngăn kéo, ngoài form, gắn bằng `form="FacetForm-<section.id>"`. Bấm thì trình duyệt tải trang mới với query `?filter.v.…&sort_by=…`; Shopify trả lưới đã lọc. Ngăn kéo dùng `overlay-dialog` (`variant: 'drawer-end'`), nút mở dùng `command="show-modal" commandfor="FacetDrawer-<section.id>"`.

**Ưu điểm.**
- 0 JS mới, lọc vẫn chạy khi JS lỗi.
- a11y bằng phần tử gốc: `form`, `fieldset`/`legend`, `select`, `details`/`summary`.
- Không có Task.03 (hành vi).

**Nhược điểm (cái giá thật).**
- Bấm "Show results" thì **tải lại cả trang**.
- Cỡ lưới Large/Small không nhớ qua trang (radio chỉ sống trong trang).
- Sort là `<select>` gốc, không phải dropdown có dấu tick.
- Hợp đồng DOM/URL phụ thuộc cách Shopify đặt tên tham số (`filter.v.*`, `filter.p.*`): đổi tên `name` input là hỏng lọc, không báo lỗi.

**Cách khác đã cân nhắc (chép từ Biên bản chốt).**
| Phương án | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): form GET, 0 JS | 0 JS, lọc chạy khi JS lỗi, a11y gốc, không Task.03 | Tải lại trang khi áp dụng; cỡ lưới không nhớ; sort là select gốc | Có (perf, a11y, ngân sách JS) |
| B: JS + Section Rendering API, lọc tức thì | Không tải lại trang | +1,5–2 KB gzip JS (55–75% phần còn lại, trần 16 KB còn ~2,7 KB), tranh ngân sách với PRD-14 quick-view; thêm T03/T04 | Không (JS) |
| Lọc kiểu Dawn | Quen thuộc | ~6 KB JS; vượt trần | Không |

Cái MẤT được chấp nhận: phải tải lại trang khi áp dụng lọc. Phương án B có thể thêm sau thành task riêng mà không đổi markup (Biên bản).

## 2. Setting
Mọi setting là cấp section, đọc trong file này nên hiệu lực là **Ngay** (đổi là thấy). Lý do chung có setting riêng: không có setting toàn cục nào cho số cột, phân trang, lọc, sort (plan §4). Dùng lại setting toàn cục, không thêm mới: `card_*` (qua product-card), `listing_column_gap` (qua `--stf-product-grid-gap`), `page_width`, `drawer_color_scheme` (overlay-dialog tự đọc).

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Bảng màu của section | color_scheme, **scheme-1** | class `color-<scheme>` trên `.main-collection` | Ngay |
| `products_per_page` | Số sản phẩm mỗi trang | range 8–48, bước 4, **24** | `{% paginate collection.products by … %}` | Ngay |
| `columns_desktop` | Số cột từ 48em | range 2–5, **4** | `--stf-main-collection-cols-desktop` (chỉ phát khi ≠ 4); `sizes` của ảnh | Ngay |
| `columns_mobile` | Số cột dưới 48em | select `1` / **`2`** (chuỗi) | `--stf-main-collection-cols-mobile` (chỉ phát khi ≠ `'2'`); `sizes` | Ngay |
| `show_card_size_selector` | Hiện bộ chọn Large/Small | checkbox, **true** | `.main-collection__size` (chỉ thấy ≥ 48em) | Ngay |
| `show_filters` | In các nhóm lọc trong ngăn kéo | checkbox, **true** | `mc_has_facets`, tham số `show_filters` của snippet | Ngay |
| `show_sort` | In ô sắp xếp | checkbox, **true** | tham số `show_sort` của snippet; điều kiện hiện nút "Filter & sort" | Ngay |
| `show_filter_count` | In "(n)" sau mỗi giá trị lọc | checkbox, **true** | tham số `show_count` của snippet | Ngay |
| `show_filter_group_name` | Chip ghi "Color: Red" thay vì "Red" | checkbox, **false** | chip lọc đang bật | Ngay |
| `filters_open_default` | Mở sẵn mọi nhóm lọc | checkbox, **false** | tham số `open_default` của snippet | Ngay |
| `filter_swatch_size` | Cỡ ô màu | select **`large`** / `small` | tham số `swatch_size` của snippet | Ngay |

Có hai `header` nhóm: "Product grid" và "Filter and sort" (`main_collection.settings.header_grid`, `header_filters`). Chuỗi nhãn ở [en-default-schema-json.md](en-default-schema-json.md) mục 1j.

**Bẫy.**
- `columns_mobile` là `select` (chuỗi `'1'`/`'2'`), còn `columns_desktop` là `range` (số). Code so `!= 4` và `!= '2'`; đổi kiểu thì điều kiện sai, biến vẫn phát thừa, không lỗi.
- Schema `range` cần ≥ 3 bước (CLAUDE.md §13): `columns_desktop` có 4 bước, `products_per_page` có 11. Muốn chỉ 2 giá trị thì dùng `select`.
- `show_filters` bật nhưng `collection.filters` rỗng (chưa cấu hình trong app Search & Discovery) thì `mc_has_facets = false`: không có nhóm lọc. Nút vẫn hiện nếu `show_sort` bật.

## 3. Cấu trúc HTML
```
div#MainCollection-<id>.main-collection.color-<scheme>
└─ {% paginate collection.products by products_per_page %}
   ├─ [collection.all_products_count > 0]
   │  ├─ div.main-collection__toolbar
   │  │  ├─ p.main-collection__count            (t: products_count, số nhiều)
   │  │  ├─ fieldset.main-collection__size      (2 radio grid-size-<id>, legend ẩn)
   │  │  └─ button[command=show-modal][commandfor=FacetDrawer-<id>]
   │  ├─ ul.main-collection__active[role=list]  (chip, chỉ khi đang lọc)
   │  ├─ ul.main-collection__grid > li.main-collection__item > product-card
   │  │  hoặc div.main-collection__empty       (0 kết quả sau lọc)
   │  ├─ snippet pagination                     (khi có sản phẩm)
   │  └─ snippet overlay-dialog#FacetDrawer-<id> (content = facet-filters, footer = Apply + Clear all)
   └─ [else] div.main-collection__empty         (collection rỗng thật)
```
| Thẻ | Vì sao |
|---|---|
| `<ul role="list">` > `<li>` cho lưới và chip | Trình đọc màn hình đọc "danh sách n mục". `role="list"` giữ ngữ nghĩa vì base.css reset `list-style` |
| `<fieldset>` + `<legend class="visually-hidden">` cho cỡ lưới | Radio cùng nhóm được đặt tên; nhóm này nằm **ngoài** form lọc (không gửi lên server) |
| `<button command="show-modal" commandfor>` | Mở `<dialog>` bằng HTML thuần, không `onclick`. `aria-haspopup="dialog"` báo loại popup |
| Chip là `<a href=value.url_to_remove>` | Gỡ lọc = đổi URL, không cần JS. `aria-label` = "Remove filter: Color: Red" (`facets.remove_filter`) |
| Không có `<h1>` | `<h1>` thuộc `collection-banner` (plan B1) |

**Bẫy: `view=`.** Khi trang chạy template phụ (`template.suffix` khác rỗng, ví dụ `?view=qa-main-collection`), mọi URL do section dựng ("Clear all", URL gỡ chip) phải mang `view=`, nếu không khách bị đẩy về template mặc định. Liquid không đọc được query string nên code dùng `template.suffix`. URL gỡ chip của Shopify thường đã có `view=`; code chỉ nối thêm khi thiếu.

## 4. CSS
| Tầng | Nhà | Nội dung |
|---|---|---|
| 1 (base.css) | `assets/base.css` | reset `ul[role=list]`, `visually-hidden`, token `--stf-*`, class chữ `body-md` (dùng lại, không định nghĩa lại) |
| 2a | `snippets/css-variables.liquid` | `--stf-product-grid-gap`, `--stf-layout-padding`, màu scheme |
| 3 | `snippets/facet-filters.liquid` | nhóm lọc, checkbox, switch, swatch, ô giá, select ([facet-filters-liquid.md](facet-filters-liquid.md)) |
| 4 | `{% stylesheet %}` của file này | toolbar, cỡ lưới `:has()`, lưới, chip, rỗng, nút Apply/Clear, forced-colors |
| 5 | `{% style %}` của file này | `--stf-main-collection-cols-desktop`, `--stf-main-collection-cols-mobile`, neo `#MainCollection-<id>`, chỉ phát khi khác mặc định (4 và `'2'`) |

**Cầu nối:** `{% style %}` khai `--stf-main-collection-cols-*`; `{% stylesheet %}` đọc `var(--stf-main-collection-cols-mobile, 2)` rồi gán vào biến cục bộ `--stf-mc-cols` của `.main-collection__grid`.

**Cỡ lưới bằng CSS thuần.** Từ 48em, `.main-collection:has(.main-collection__size-input[value='small']:checked) .main-collection__grid` đặt `--stf-mc-cols: calc(var(--stf-main-collection-cols-desktop, 4) + 1)`. Ví dụ: `columns_desktop` = 4 → Large 4 cột, Small 5 cột. Dưới 48em bộ chọn bị ẩn (`display: none`) vì Small không đổi gì ở đó.

**Chọn cột bằng radio:** radio vẫn là input gốc (`appearance: none`, phủ kín nhãn, `position: absolute; inset: 0`), nên có focus ring và click đúng. Trạng thái chọn thể hiện bằng **hình** (glyph đặc so với viền), không chỉ màu (Biên bản 2026-12-10 tối, T1).

**Bẫy.**
- Không dùng `:nth-child` đếm con của wrapper vì `{% style %}` phát thẻ `<style>` anh em (CLAUDE.md §13). Lưới ở đây dùng `ul`, an toàn.
- `margin` (không phải `padding`) cho `.main-collection__active`, vì `ul[role='list']` trong base.css reset padding.
- `color: inherit` ở chip/nút Clear để thắng luật màu thẻ `a` của base.css (có chú thích trong code).
- Chip `min-height` 44 px, nút lọc 44 px (vùng chạm ≥ 24 px, khuyến nghị 44).
- `sizes` cần px cứng, không đọc được `var()`: `64px`/`48px`/`40px` = 2 × lề trang (32/24/20). Đổi token lề trang trong base.css thì sửa tay `sizes` (code có chú thích).

## 5. Ảnh và ưu tiên tải
| Thẻ | `loading` | `fetchpriority` |
|---|---|---|
| 1 | `eager` | `high` |
| 2–4 | `eager` | (rỗng) |
| ≥ 5 | `lazy` | (rỗng) |

`sizes` lấy theo cỡ **Large** (số cột nhỏ hơn → ảnh lớn hơn) để khi chuyển Small ảnh không bị mờ. Ba nhánh: `(min-width: 75em)`, `(min-width: 48em)`, mặc định (mobile). Quyết định bằng chỉ số vòng lặp trong section, không dùng `section.index` (CLAUDE.md §7).

## 5b. Quick view (PRD-14, 2026-12-11)
Section làm hai việc thêm, cả hai do MỘT setting toàn cục `card_quick_view_show` (Ngay):
| Chỗ trong file | Code | Ý nghĩa |
|---|---|---|
| Vòng lặp thẻ | `render 'product-card', …, quick_view: settings.card_quick_view_show` | "Choose options" thêm `data-quick-view` ([product-card-liquid.md](product-card-liquid.md) mục 2) |
| Ngay sau `</ul>` lưới | `{%- if settings.card_quick_view_show -%}{%- render 'quick-view-dialog', scheme: settings.card_quick_view_color_scheme.id -%}{%- endif -%}` | In vỏ quick view MỘT lần mỗi trang ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)) |
Nhánh drawer đã bỏ (Biên bản 2026-12-11): quick view luôn modal, không còn `card_quick_view_action`. Vỏ nằm ngoài `<ul>` nên không thêm `<li>` vào lưới. Vỏ chỉ in khi lưới có sản phẩm (nằm trong nhánh `collection.products.size > 0`); trang rỗng không có vỏ. **Bẫy:** truyền `quick_view` mà quên in vỏ (hoặc ngược lại) làm quick view không mở nhưng không lỗi.

## 6. JavaScript
Không có JS riêng. Lý do: xem mục 1. Ngăn kéo do `assets/overlay-dialog.js` (đã nạp ở `layout/theme.liquid`); đóng ngăn kéo trả focus về nút mở (kiểm ở T07, mục 8).

## 7. Khóa locale dùng
| Khóa | Giá trị (en) | Dùng ở |
|---|---|---|
| `main_collection.products_count` (`one`/`other`) | `{{ count }} product(s)` | dòng đếm, truyền `count: collection.products_count` |
| `main_collection.filter_and_sort` | `Filter & sort` | chữ nút mở ngăn kéo |
| `main_collection.empty` | `There are no products in this collection yet.` | collection rỗng thật |
| `main_collection.empty_filtered` | `No products match your filters.` | 0 kết quả sau lọc |
| `main_collection.grid_size.legend` / `.large` / `.small` | `Product grid size` / `Large` / `Small` | legend ẩn, chữ ẩn 2 radio |
| `facets.title` | `Filters` | tên ngăn kéo khi có nhóm lọc |
| `facets.sort_by` | `Sort by` | tên ngăn kéo khi chỉ có sort; nhãn select (trong snippet) |
| `facets.show_results` | `Show results` | nút Apply |
| `facets.clear_all` | `Clear all` | nút Clear, chip Clear, link ở trạng thái rỗng |
| `facets.active_filters` | `Active filters` | `aria-label` của danh sách chip |
| `facets.remove_filter` | `Remove filter: {{ filter }}: {{ value }}` | `aria-label` chip |
| `facets.price_chip` | `{{ min }} - {{ max }}` | chữ chip giá |

Khóa `facets.price_from`, `price_to`, `price_highest` do snippet dùng. Danh sách đầy đủ: [en-default-json.md](en-default-json.md) mục 1o.

**Bẫy.** Chip nối chuỗi "nhãn: giá trị" bằng dấu `:` ngay trong markup, không qua khóa dịch (báo cáo, rủi ro P2, chỉ ảnh hưởng khi thêm ngôn ngữ khác). `t` đã escape giá trị nội suy: không thêm `| escape` sau `t` (CLAUDE.md §13).

## 8. Khả năng truy cập
| Hạng mục | Kết quả (nguồn: báo cáo nghiệm thu, Chromium + Firefox) |
|---|---|
| axe | 0 vi phạm ở 4 trạng thái × 1440/375 px; Lighthouse Accessibility = 100 (4 lần đo) |
| Bàn phím | Tab order đúng; Esc đóng ngăn kéo và trả focus về nút mở |
| Focus ring | tương phản 17,9–18,9:1 |
| Reflow | 320 px không cuộn ngang |
| forced-colors | có khối `@media (forced-colors: active)` cho radio cỡ lưới, nút Apply, chip |
| NVDA / VoiceOver | **CHỜ NGƯỜI** (AC-T07-A3), chưa kiểm |

**Nợ kiểm (chưa ĐẠT):** checkbox list/swatch và tên nhóm khi bật (store dev chỉ có 2 filter: availability, giá).

## 9. Hiệu năng (đo ở T06, proxy `preview_theme_id`, Lighthouse 13.6, trung vị 3 lần)
| Trang | Mobile | Desktop | A11y |
|---|---|---|---|
| `/collections/best-sellers` (56 sp) | 93 | 99 | 100 |
| `/collections/all-dresses` (39 sp) | 92 | 99 | 100 |

- Mục tiêu dự án: ≥ 91. **Biên 1–2 điểm.** Lần chạy lạnh mobile 78–89; cần đo ≥ 10 lần ở mốc template.
- LCP: best-sellers = thẻ 1 (eager, high). all-dresses = ảnh banner, 2,41 s mobile (trần 2,5 s, cách ~90 ms), do `collection-banner.liquid` (ảnh 2500×3750), ngoài phạm vi section này.
- CLS: 0 (lúc tải và đổi Large ↔ Small × 6 lần).
- TBT mobile 188–257 ms: do 48 thẻ `<script>` lặp trong product-card/carousel và render product-card × 24 (51–73 ms Liquid). Việc của PRD-08, không phải của section này.
- Nếu T06 sau này < 91: Biên bản quy định hạ `products_per_page` mặc định xuống 16.

## 10. Trạng thái biên
| Trạng thái | Hiển thị | Đã kiểm |
|---|---|---|
| Collection rỗng thật (`all_products_count = 0`) | chỉ `main_collection.empty`, không toolbar | **Nợ** (store không có collection rỗng) |
| Lọc ra 0 sản phẩm | toolbar + chip + `empty_filtered` + link Clear all, không phân trang | ĐẠT |
| Không có filter nào trong Search & Discovery | không nhóm lọc; nút hiện nếu `show_sort` | ĐẠT (availability + giá là 2 filter có sẵn) |
| 1 trang duy nhất | `pagination` không in nav | ĐẠT (xem [pagination-liquid.md](pagination-liquid.md)) |
| Trang 2 | giữ `sort_by` và `filter.*` | ĐẠT |
| Chip giá khi `gte > max` | hiện max của collection | **Biết trước (P2)** |
| 3 chip trở lên, count 0, `filters_open_default` có list filter | — | **Nợ** (thiếu dữ liệu store) |

## 11. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `templates/collection.json` (R3, mọi `/collections/*`) | banner vẫn là section đầu của `main` (header trong suốt), skip link, footer |
| `snippets/facet-filters.liquid` | xem [facet-filters-liquid.md](facet-filters-liquid.md) |
| `product-card`, `pagination`, `overlay-dialog`, `icon` | chỉ dùng, không sửa; đổi tham số của chúng thì kiểm `/collections/*`. Nhiều thẻ trên một trang: `id_prefix: section.id` giữ id carousel duy nhất |
| `snippets/quick-view-dialog.liquid`, `sections/quick-view.liquid`, `assets/quick-view.js` (PRD-14) | Section này in vỏ và truyền `quick_view`; đổi tên tham số `scheme`/`quick_view` thì kiểm `/collections/*` mở quick view ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)) |
| `assets/grid-2.svg`, `grid-3.svg`, `filter.svg`, `close-small.svg` | đọc qua `render 'icon'`; đổi tên file thì `icon` rơi về `arrow-right.svg` (xem [impact-map.md](impact-map.md)) |

## 12. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; theme dev upload HTTP 200/302.
2. `/collections/best-sellers` (56 sp) ở 1440 px với mặc định: lưới `<ul>` có **24** thẻ, **4** cột; có phân trang (3 trang); không có `<h1>` trong section.
3. Đổi `columns_desktop` thành 3, `columns_mobile` thành 1, `products_per_page` thành 8: ≥ 48em 3 cột, 375 px 1 cột, 8 thẻ mỗi trang. Mặc định (4 và 2) thì DOM không có thẻ `<style>` của section.
4. Radio Small ở ≥ 750 px: 5 cột (khi Large là 4); dưới 750 px bộ chọn không hiện; CLS = 0.
5. Mở ngăn kéo, đổi "Sort by" sang một kiểu khác, bấm "Show results": URL có `sort_by=…`, lưới đổi thứ tự. Esc đóng, focus về nút "Filter & sort".
6. Bật lọc "In stock": 1 chip, `aria-label` dạng "Remove filter: <tên nhóm>: In stock"; "Clear all" bỏ lọc nhưng giữ `sort_by`.
7. `?view=qa-main-collection` (fixture): mọi link Clear all/gỡ chip còn `view=qa-main-collection`.
8. Ép 0 kết quả (giá tối thiểu rất cao): thấy "No products match your filters." và link "Clear all"; không có nav phân trang.
9. Đo CSS min: section ≤ 3,7 KB (hiện 3.622 B). JS mới = 0 B.
10. axe 0 vi phạm ở vị trí nghỉ (sau `settle()`, xem CLAUDE.md §13).
11. (PRD-14) `card_quick_view_show` bật: đúng 1 `[data-quick-view-root]` ngoài `<ul>`, và mọi thẻ nhiều biến thể có `a[data-quick-view]`; tắt: 0 vỏ, 0 `data-quick-view`. `/collections/all`: bấm "Choose options" mở modal, Esc trả focus về nút (C1-I1).

## Câu hỏi mở
- **Lưu ý:** hai điểm designer đã ghi nợ P2 (icon lọc, toolbar cao 76 px so với 73 px trong thiết kế, viền ô giá, FR-MC-1) và D2 (summary cao 44 px thay vì kích thước thiết kế, giảm padding nhóm còn ~16 px: a11y thắng trung thực) là lựa chọn của người làm đã được người dùng "ok" (Biên bản 2026-12-10 tối). Cần designer xác nhận lại hoặc chấp nhận chính thức.
- D1–D14 của spec (`docs/specs/main-collection.md` §14) dùng mặc định trong spec; chưa có xác nhận của designer.
- Dấu −/+ ở summary nhóm lọc: chuyển sang T04 (Biên bản). Code hiện có dấu −/+ trong `facet-filters` (xem tài liệu snippet).
- Ngôn ngữ khác ngoài `en`: chưa có file `locales/` nào khác, nên chuỗi nối "nhãn: giá trị" và "(count)" chưa được dịch (xem mục 7).

## 13. FIX-33 (2026-12-18): viền lưới khi gap = none, bỏ biến menu khỏi count/nhãn lọc

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (mục 1 F1, mục 3 F5b, dòng "ok phương án B"); báo cáo `docs/reports/settings-audit-fixes.md`. Mục này THÊM, không đổi số mục cũ.

**Thay đổi (3 việc, đều trong file này):**
| Việc | Cách làm (tên thật trong code) |
|---|---|
| Viền ngăn thẻ | Liquid gán class `main-collection__grid--bordered` lên `<ul class="main-collection__grid">` CHỈ khi `settings.listing_column_gap == 'none'`. CSS: `.main-collection__grid--bordered > .main-collection__item` có `border-inline-end` + `border-block-end` 1px `var(--stf-border-thin)` màu `--stf-scheme-border`; `clip-path: inset(...)` trên `<ul>` cắt vệt viền ở mép phải và mép dưới |
| `.main-collection__count`, `.main-collection__filter-button` | Bỏ `text-transform: var(--stf-tt-menu, none)` và `letter-spacing: var(--stf-ls-menu, normal)`; cố định `text-transform: uppercase`. Hai phần tử này KHÔNG còn đọc `--stf-tt-menu`/`--stf-ls-menu` |
| `--stf-product-grid-gap` | Vẫn đọc ở `.main-collection__grid { gap }`; giá trị none nay là `0px` (xem [css-variables-liquid.md](css-variables-liquid.md) mục 1c) |

**Vì sao mỗi ô chỉ vẽ 2 đường (cuối và dưới):** hai thẻ kề nhau dùng CHUNG một đường (không viền đôi); `clip-path` cắt đường ở mép ngoài (cột cuối, hàng cuối). Đây là lựa chọn "viền chỉ giữa thẻ" trong câu hỏi mở 2–5 của task (Biên bản dòng 2).

**Lý do:** theme-settings.csv dòng 127 ghi "If set to none, a border will be added" (Biên bản mục 1). Count/nhãn lọc: người dùng chốt tách khỏi setting menu, giữ giao diện mặc định (store đang bật `type_menu_uppercase`) (Biên bản mục 3 và dòng "ok phương án B").

**Ưu / nhược:**
| | Ưu | Nhược |
|---|---|---|
| Class modifier chỉ khi none | Gap khác: 0 byte viền chạy, DOM không đổi | Điều kiện Liquid lặp ở 2 section + css-variables (P2, FR trong `docs/foundation-requests.md`) |
| `clip-path` cắt mép ngoài | Mép ngoài sạch bằng pixel (đo) | **Mép dưới lưới cao lẻ hiện vệt 243–249/255 (P2, đo trong báo cáo)**; `clip-path` chừa `-space-16` ở trái/trên để không cắt vòng focus/hover của thẻ |
| Count/nhãn lọc cố định uppercase | Đổi setting menu không làm hai thứ này lệch | Merchant tắt uppercase menu thì count/nhãn lọc VẪN in hoa (đo N3: uppercase/normal cả khi tắt uppercase + ls 2) |

**Cách khác đã cân nhắc:**
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Viền ở MỌI giá trị gap | Đồng nhất | Trái csv (chỉ none) | Không: lý do ngoài csv chưa được ghi nhận |
| Chỉ none (chọn) | Đúng csv, 0 chi phí ở gap khác | Phải có class điều kiện | Có |

**Lưu ý lệch code/báo cáo:** báo cáo ghi "`--stf-product-grid-border-width` nay được đọc ở main-collection", nhưng Grep `var(--stf-product-grid-border-width` trong `sections snippets blocks assets` KHÔNG thấy; CSS dùng thẳng `var(--stf-border-thin)` (chú thích trong file: "Same condition as --stf-product-grid-border-width"). Biến chỉ được in ở `css-variables.liquid`. Tin code.

**Số đo (báo cáo; theme UNPUBLISHED qua theme dev, Chromium, 375/1440):** gap none: 1px giữa thẻ kề, mép ngoài sạch; gap xs/md: 0 viền, clip-path none; hover cột cuối không bị cắt; axe 5 tag 0 vi phạm; 320px không cuộn ngang; CSS +1082 B toàn block (trần 1200 B); CLS collection = 0.

**Kiểm:** đặt `listing_column_gap` = none, mở `/collections/all` ở 1440: giữa hai thẻ kề đúng 1px, cột cuối không có viền phải. Đổi sang xs: computed `border-inline-end-width` = 0px, `clip-path` = none.

Cập nhật tài liệu này khi: đổi id setting hoặc khóa `main_collection.*`/`facets.*`, đổi cách in vỏ Quick view (PRD-14, mục 5b; PRD-08c đổi điểm mở sang icon) hoặc thêm JS lọc (phương án B), đổi tham số gọi `facet-filters`/`product-card`/`pagination`/`overlay-dialog`, đổi token lề trang (ảnh hưởng `sizes`), hoặc có số đo mốc template mới.
