# facet-filters.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/facet-filters.liquid`
Liên quan: [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [facet-sort-liquid.md](facet-sort-liquid.md) · [collection-facets-js.md](collection-facets-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in `<form method="get">` gồm một nhóm thu gọn cho mỗi bộ lọc (checkbox, ô màu/ảnh, công tắc "In stock", thanh giá và hai ô giá). Viết tay. Sắp xếp đã chuyển sang `facet-sort` (PRD-22); form chỉ giữ `sort_by` bằng input ẩn. Từ PRD-35, `snippets/facet-dialogs.liquid:115` render nó vào bảng lọc; `main-collection` không còn gọi trực tiếp. CSS tầng 3.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. Không generator.
- Tên tham số lọc (`filter.v.*`, `filter.p.*`) do Shopify đặt, snippet chỉ in lại `value.param_name`, `filter.min_value.param_name`. **Không tự đặt tên `name` cho input.**
- Snippet có `{% doc %}` ở đầu: giữ đồng bộ với bảng mục 2 khi đổi tham số.
- **Chỉ `snippets/facet-dialogs.liquid` gọi nó** trong production (Grep `render 'facet-filters'`, 2026-12-27). Fixture `sections/qa-facet-filters.liquid` (gitignored) cũng gọi. Xem mục 6.

## 1. Vì sao là form GET (tóm lược)
Xem [main-collection-liquid.md](main-collection-liquid.md) mục 1. Phần riêng của snippet:
- **Form không có script và không có nút submit.** Nút ở đáy bảng gắn `form="<form_id>"`; sai id thì nút không gửi gì, không báo lỗi.
- **`autocomplete="off"`** để trình duyệt không khôi phục ô cũ khi tải lại hoặc Back: loader coi mọi khác biệt với markup là thao tác của khách ([collection-facets-js.md](collection-facets-js.md) mục 3). Đừng bỏ.
- **`<details>` + `<fieldset>` + `<legend>`** đặt tên nhóm cho trình đọc màn hình.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `results` | object | có | — | `collection`, hoặc `search` sau khi đã tìm. Với `search`, form đổi cách gửi: xem mục 3 |
| `form_id` | string | có | — | id của form, cũng là tiền tố id input |
| `show_count` | boolean | không | không in | In "(n)" sau mỗi giá trị |
| `open_default` | boolean | không | không mở | Mở mọi nhóm; nhóm có lựa chọn luôn mở |
| `swatch_size` | string | không | `small` | `small` hoặc `large` |

**Tên cũ đã bỏ:** `show_filters`, `show_sort`. Truyền vào không báo lỗi, chỉ không có tác dụng. Section nay tự quyết có render hay không (`show_filters`) và dùng `facet-sort` cho sắp xếp.

## 3. Đầu ra và quy tắc theo kiểu lọc
```
form#<form_id>.facet-filters[method=get][action=results.url | routes.search_url][autocomplete=off][data-facets-form]
├─ input[hidden][name=q], [name=type]?, [name="options[prefix]"]   (chỉ khi results.performed)
├─ input[hidden][name=view]            (khi template.suffix khác rỗng)
├─ input[hidden][name=sort_by][data-facets-sort-input]  (disabled khi URL không có sắp xếp)
└─ details.facet-filters__group[data-filter=<param_name>][open?]
   └─ summary + fieldset > legend(ẩn) + (danh sách | thanh giá + ô giá)
```
| Kiểu | Markup | Lưu ý |
|---|---|---|
| list | `ul > li > input[type=checkbox] + label` | `name = value.param_name` |
| swatch | thêm `span.facet-filters__swatch` | Luôn có nhãn chữ; lựa chọn không có swatch vẫn thẳng cột (`--empty`) |
| availability | checkbox `--switch` | Chỉ in giá trị `1` ("In stock") |
| price_range | xem dưới | |

**Khi `results` là `search` (PRD-35).** Form GET chỉ gửi những gì có trong form, nên từ khóa phải nằm trong input ẩn. Snippet nhận ra trang tìm kiếm bằng `results.performed`.

| Chỗ khác collection | Vì sao | `facet-filters.liquid` |
|---|---|---|
| `action` là `routes.search_url` | `search` không có `url` | dòng 30–31 |
| Input ẩn `q`, `options[prefix]=last` | Giữ từ khóa và kiểu tìm | dòng 40, 45 |
| Input ẩn `type`, chỉ khi `results.types.size < 3` | Đủ ba loại là mặc định khi URL không có `type` | dòng 41–44 |
| `sort_by` bị `disabled` khi bằng `default_sort_by` | `search.sort_by` không bao giờ trống; không tắt thì lần lọc nào cũng gửi kèm `sort_by=relevance` | dòng 27–34 |

`results.terms | escape` không bị escape hai lần: đã đo trên cửa hàng (`docs/tasks/search-facets.md:188`).

**Checkbox:** `checked` khi `value.active`; `disabled` khi `count == 0` và chưa chọn.

**Thanh giá (PRD-22).** `div.facet-filters__range[data-facets-range][data-highest-price][data-currency]` có thuộc tính `hidden`, JS mới mở. Hai `input[type=range]` 0–100 **không có `name`**, mỗi cái có nhãn và `aria-valuetext` là giá đã định dạng (`data-facets-thumb="min|max"`). Hai ô số mới là thứ được gửi. Dòng gợi ý có `data-facets-price-hint`. Thanh chỉ in khi `filter.range_max > 0`.

**Ô giá.** Giá trị Shopify là đơn vị nhỏ nhất nên chia `100.0`; đuôi ".0" được cắt. Chưa kiểm với tiền tệ có phần lẻ (store VND).

## 4. CSS (tầng 3, trong `{% stylesheet %}` của snippet)
Chú thích "vì sao" nằm trong `{% comment %}` ngay trên thẻ, không nằm trong CSS gửi đi.

| Nhóm | Class | Vì sao viết vậy |
|---|---|---|
| Nhóm lọc | `.facet-filters__group`, `__summary`, `__fieldset` | summary cao 44 px, bỏ marker mặc định |
| Dấu −/+ | `__summary::before`, `::after` | Hai thanh; thanh dọc xoay phẳng khi mở, chỉ `transform`. Xoay quanh mép trên để thanh 1 px nằm trọn điểm ảnh ở màn 1x |
| Checkbox | `.facet-filters__input` | `appearance: none`, 24 × 24 px, dấu tick bằng `clip-path`; nhãn cao ≥ 32 px |
| Bị khóa | `.facet-filters__input:disabled` + nhãn | Màu secondary, `cursor: not-allowed` |
| Công tắc | `.facet-filters__input--switch` | 32 × 24 px (cao 24 để chính input là vùng chạm), núm trượt bằng `transform`; `:dir(rtl)` đảo chiều |
| Số đếm | `.facet-filters__count` | Chảy theo chữ nên tên dài xuống dòng không tạo cột riêng; màu secondary |
| Ô màu | `.facet-filters__swatch`, `--large`, `--empty` | 24 px hoặc 32 px; `--empty` giữ chỗ để chữ thẳng hàng; `forced-color-adjust: none` giữ màu thật |
| Ảnh ô màu | `.facet-filters__swatch-image` | `height: 100%` ghi đè `img { height: auto }` của base.css |
| Thanh giá | `.facet-filters__range`, `__range-input` | Hai `input[type=range]` chồng một ô lưới, chỉ tay kéo nhận con trỏ; đoạn đã chọn vẽ bằng `linear-gradient` ở `::before`; vòng focus chuyển sang tay kéo |
| Ô giá | `.facet-filters__price`, `__price-field`, `__price-input`, `__price-hint` | Lưới 2 cột, ô cao 44 px |
| Forced colors | `@media (forced-colors: active)` | Đổi sang `CanvasText`, `Highlight`, `GrayText`; số đếm của ô bị khóa cùng màu nhãn |

**Nút chỉnh công khai** (file ngoài được đặt):

| Biến | Tác dụng | Mặc định | Ai đặt |
|---|---|---|---|
| `--stf-facet-filters-from` | Điểm đầu đoạn đã chọn trên thanh giá | 0% | `assets/collection-facets.js` |
| `--stf-facet-filters-to` | Điểm cuối | 100% | `assets/collection-facets.js` |

`--stf-local-facet-filters-side` là biến nội bộ: hướng của gradient, đổi theo `:dir(rtl)`.

**Tên cũ đã bỏ:** `.facet-filters__sort`, `.facet-filters__select`. Sắp xếp nay ở `facet-sort`; CSS viết tay theo tên cũ không báo lỗi, chỉ không ăn.

**Bẫy.**
- Trong `overlay-dialog`, `--stf-scheme-*` là của `drawer_color_scheme`, không phải scheme của section.
- Hai luật `::-webkit-slider-thumb` và `::-moz-range-thumb` không gộp được; `box-sizing` phải khai riêng vì reset của base.css không tới pseudo-element.
- `.facet-filters__range-input` cần `background: none`, nếu không nền input của base.css che mất rãnh.
- Viền và nền ô nhập tương phản kém ở scheme 3–4 (`FR-MC-1` trong `docs/foundation-requests.md`, ghi nhận ở PRD-16).
- Giá trị `--swatch` đi qua `style` inline với `| escape`.

## 5. Khả năng truy cập
Số đo (Chromium + Firefox, báo cáo nghiệm thu): axe 0 vi phạm ở 4 trạng thái × 1440/375 px; 320 px không cuộn ngang; focus ring 17,9–18,9:1; forced-colors đã kiểm. Ngoài báo cáo: NVDA/VoiceOver **CHỜ NGƯỜI**.

| Hạng mục | Cách đạt |
|---|---|
| Tên nhóm | `legend` ẩn trong `fieldset` |
| Nhãn input | `label for` đúng id; ô giá có nhãn "From"/"To" |
| Swatch | luôn kèm chữ, ảnh `alt=""` (trang trí) |
| Vùng chạm | checkbox 24 px, nhãn ≥ 32 px, summary và ô giá 44 px |
| Disabled | màu + `cursor`, **không** chỉ màu (thuộc tính `disabled`) |

**Nợ kiểm (chưa ĐẠT):** checkbox list, swatch, boolean, tên nhóm bật; store dev chỉ có 2 filter (availability, giá).

## 6. Nơi gọi (Grep 2026-12-27)
| Nơi gọi | Loại | Ghi chú |
|---|---|---|
| `snippets/facet-dialogs.liquid:115` | production | trong `capture fd_panel_content` → `overlay-dialog`. Trang dùng: `sections/main-collection.liquid:218` |
| `sections/main-search.liquid`, qua `facet-dialogs` | **đang ở nháp PRD-35** | chưa vào `dev` |
| `sections/qa-facet-filters.liquid` | fixture gitignored | `form_id: 'FacetForm-qa'`, `swatch_size: 'large'` |
| `snippets/facet-filters.liquid` | ví dụ trong `{% doc %}` | không tính |

## 7. Hiệu năng
| Hạng mục | Số đo | Điều kiện |
|---|---|---|
| CSS của snippet | 5.761 B minified | tự đo: esbuild `--minify` trên khối `stylesheet`, 2026-12-24. Mốc PRD-16: 3.964 B |
| JS của snippet | 0 | Thanh giá và lọc tại chỗ do `collection-facets.js` lo ([collection-facets-js.md](collection-facets-js.md)) |
| Ảnh ô màu | `loading="lazy"`, hiển thị 36 × 36, tải bản rộng 72 | theo code |
| DOM của section | chưa đo lại | PRD-16 đo tối đa 1.147 với 24 thẻ |
| Lighthouse trang collection | Perf 93 mobile / 95 desktop, A11y 100, LCP 2778 / 1206 ms, CLS 0 / 0,0006 (2026-12-24, trung vị 5 lượt, theme dev qua proxy, `BLOCK=theme`); trước PRD-22: 93 / 95, 2768 / 1184 ms, tức trong nhiễu. LCP mobile còn trên 2,5 s, xử lý ở đợt refactor | T06 |

Nhóm lọc nhiều giá trị làm DOM tăng theo số giá trị.

## 8. Trạng thái biên
| Trạng thái | Hành vi |
|---|---|
| `results.filters` rỗng | Không có `<details>`; form chỉ còn input ẩn |
| URL không có sắp xếp | Input ẩn `sort_by` bị `disabled` nên không gửi `sort_by` rỗng (ở `/search`: không gửi kiểu mặc định) |
| Nhóm có lựa chọn hoặc có giá đang lọc | Luôn `open` |
| Availability khác `1` | Bỏ qua. URL có `filter.v.availability=0` mất tham số đó ở lần lọc kế |
| Giá trị count 0, chưa chọn | `disabled` |
| Lựa chọn màu không có swatch | `--empty` giữ chỗ, chữ vẫn thẳng hàng |
| `range_max` bằng 0 | Không in thanh giá; hai ô số vẫn in |
| Chưa có JS | Thanh giá ẩn (`hidden`); dùng hai ô số |
| Tiền tệ có phần lẻ | **Chưa kiểm** (store VND) |

## 9. Phạm vi ảnh hưởng
Đổi class, tham số, `form_id`, `data-facets-*`, `data-filter` hoặc tên input: kiểm bảng lọc, lọc tại chỗ (module ghép theo `data-filter` và `name=value`), đường lui không JS. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `theme check --path .` → 0 error.
2. `/collections/all`, mở bảng: không có ô sắp xếp; có các nhóm lọc.
3. Tick "In stock": URL có `filter.v.availability=1`, không tải lại trang.
4. Tắt JS: thanh giá ẩn, hai ô số còn; bấm "Show results" gửi form.
5. Gõ giá tối đa: URL có tham số giá; ô hiện lại đúng số, không có ".0".
6. `node tools/qa/collection-facets-price-a11y.cjs` (từ `tools/`): 0 FAIL; vùng chạm ≥ 24 px.
7. `?view=qa-main-collection`: form có `input[name=view]`.
8. Từ `tools/`: `node qa/collection-facets.cjs nojs --width 375`, rồi `parity` → 0 FAIL; lặp với 1440. Cần đặt `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`. Sau Task.01a đã đạt trên Chromium; WebKit, Firefox, theme editor **chưa kiểm** (`docs/tasks/search-facets.md:195`).
9. Khi `main-search` vào `dev`: `node tools/qa/search-facets.cjs nojs` → 0 FAIL; URL sau khi lọc còn `q` và `options[prefix]=last`.

## Câu hỏi mở
- Cách xử lý tiền tệ không có 2 chữ số thập phân ở ô giá: chưa xác minh; cần chủ dự án xác nhận store có dùng không.
- Lý do chỉ in giá trị `1` của availability (bỏ "Out of stock"): code ghi rõ nhưng lý do thiết kế chưa thấy trong Biên bản; cần hỏi theme-lead/designer.
- Hai section lọc trên một trang dùng chung URL: giới hạn đã ghi, chưa thử.

Cập nhật tài liệu này khi: thêm kiểu lọc, đổi `{% doc %}` (tham số), đổi cách tính giá `range_max`, đổi nút chỉnh công khai của thanh giá, thêm nơi gọi, hoặc khi `main-search` vào `dev`.
