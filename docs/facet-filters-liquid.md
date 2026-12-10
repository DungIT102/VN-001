# facet-filters.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/facet-filters.liquid`
Liên quan: [main-collection-liquid.md](main-collection-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in `<form method="get">` gồm ô sắp xếp và một nhóm thu gọn cho mỗi bộ lọc của collection (checkbox, ô màu/ảnh, công tắc "In stock", hai ô giá). Viết tay, không JS. Section `main-collection` render nó vào `content` của `overlay-dialog`. Tầng CSS 3 (snippet có `{% stylesheet %}` riêng, tự gom vào bundle khi trang có snippet).

## 0. Trước khi sửa tay
- Nguồn sự thật: file. Không generator.
- Tên tham số lọc (`filter.v.*`, `filter.p.*`) do Shopify đặt, snippet chỉ in lại `value.param_name`, `filter.min_value.param_name`. **Không tự đặt tên `name` cho input.**
- Snippet có `{% doc %}` ở đầu: giữ đồng bộ với bảng mục 2 khi đổi tham số.
- Hiện **chỉ `sections/main-collection.liquid` gọi nó** trong production (Grep `render 'facet-filters'`). Fixture `sections/qa-facet-filters.liquid` (gitignored) cũng gọi. Dự kiến dùng lại cho `main-search` sau này; PRD-16 không đổi search.

## 1. Vì sao là form GET không JS (tóm lược)
**Vấn đề, Giải pháp, Ưu, Nhược, Cách khác:** xem [main-collection-liquid.md](main-collection-liquid.md) mục 1 (cùng một quyết định). Phần riêng của snippet:
- **Nó chỉ in form, không có nút submit.** Nút "Show results" nằm ở `footer` của `overlay-dialog` và gắn `form="<form_id>"`. Đây là hợp đồng của kế hoạch (§5: `footer` = nút submit `form="FacetForm-…"` + link Clear all); lý do chi tiết chưa được ghi nhận, cần hỏi theme-lead. Giá phải trả: `form_id` phải khớp giữa hai nơi; sai id thì nút bấm không gửi gì, không báo lỗi.
- **`<details>` + `<fieldset>` + `<legend>`.** `<summary>` là tiêu đề nhìn thấy; `<legend class="visually-hidden">` đặt tên nhóm cho trình đọc màn hình (summary không tự đặt tên cho fieldset).

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `results` | collection | có | — | Collection (hoặc kết quả tìm kiếm) có `filters`, `sort_options`, `url`, `sort_by`, `default_sort_by` |
| `form_id` | string | có | — | id duy nhất của form; còn là tiền tố của mọi id input (`<form_id>-sort_by`, `<form_id>-<param>-<n>`) |
| `show_filters` | boolean | không | true | `false` (so sánh đúng `== false`) thì bỏ các nhóm lọc, chỉ còn select. Bỏ trống = in nhóm lọc |
| `show_count` | boolean | không | không in | In " (n)" sau mỗi giá trị |
| `open_default` | boolean | không | không mở | Mở mọi nhóm; nhóm có lựa chọn **luôn mở** bất kể tham số này |
| `swatch_size` | string | không | `small` | `small` hoặc `large`; thêm class `facet-filters__swatch--<size>` |
| `show_sort` | boolean | không | không in | In `<select name="sort_by">` |

Section truyền: `results: collection`, `form_id: 'FacetForm-<section.id>'`, `show_filters`, `show_count: section.settings.show_filter_count`, `show_sort`, `swatch_size: section.settings.filter_swatch_size`, `open_default: section.settings.filters_open_default`.

**Bẫy.** `show_filters` kiểm bằng `== false`; `show_sort`/`show_count`/`open_default` kiểm bằng độ đúng (truthy). Quên truyền `show_sort` thì không có ô sắp xếp; quên `show_filters` thì vẫn in nhóm lọc.

## 3. Đầu ra và quy tắc theo kiểu lọc
```
form#<form_id>.facet-filters[method=get][action=results.url]
├─ input[hidden][name=view]            (khi template.suffix khác rỗng)
├─ div.facet-filters__sort > label + select[name=sort_by]
└─ details.facet-filters__group[data-filter=<param_name>][open?]
   └─ summary + fieldset > legend(ẩn) + (danh sách | ô giá)
```
| Kiểu | Điều kiện | Markup | Lưu ý |
|---|---|---|---|
| list | mặc định | `ul > li > input[type=checkbox] + label` | `name = value.param_name`, `value = value.value` |
| swatch | `filter.presentation == 'swatch'` và `value.swatch` có | thêm `span.facet-filters__swatch` trước chữ | Màu qua `style="--swatch: …"`; ảnh `image_tag` 36×36, `alt=""`, `loading=lazy`. **Luôn có nhãn chữ** (không chỉ màu) |
| availability | `filter.param_name == 'filter.v.availability'` | cùng checkbox, thêm `--switch` | **Chỉ in giá trị `1`** ("In stock"); giá trị "Out of stock" bị bỏ |
| price_range | `filter.type == 'price_range'` | 2 `<input type=number>` + dòng gợi ý | xem dưới |

**Trạng thái của checkbox:**
| Trạng thái | Markup | Lý do |
|---|---|---|
| Đang chọn | `checked` | `value.active` |
| `value.count == 0` và chưa chọn | `disabled` | Chọn sẽ ra 0 sản phẩm. Điều kiện là `elsif` nên giá trị **đang chọn** mà count 0 vẫn được bỏ chọn |
| Còn lại | không thuộc tính | |

Input `disabled` **không được gửi** khi submit.

**Sắp xếp:** `ff_sort_current = results.sort_by | default: results.default_sort_by`. Các sort có chữ `relevan` (relevance, most-relevant) bị **bỏ khỏi danh sách** vì collection không có "liên quan"; nếu sort hiện tại là loại đó (hoặc rỗng) thì chọn sẵn option đầu còn lại, để luôn đúng một option `selected`.

**Ô giá.** `max` và `placeholder` là số trong đơn vị chính, lấy bằng `filter.range_max | divided_by: 100.0` (ví dụ số trong code: `2800000.0`; Shopify trả đơn vị nhỏ nhất, chia 100 ra đơn vị chính). Giá trị hiện có cũng chia `100.0`. **Vì sao không dùng `money_without_currency | replace: ','`:** chú thích trong code nói cách đó hỏng khi định dạng tiền dùng "." làm dấu nghìn (`2.800.000`). Hai điểm cần biết:
- **Lệch kế hoạch:** kế hoạch (§5) ghi `money_without_currency`; code dùng chia 100.0. Tin code.
- **Giả định:** chia 100 chỉ đúng với tiền tệ 2 chữ số thập phân. Tiền tệ 0 hoặc 3 chữ số (ví dụ JPY): **chưa xác minh**; cần hỏi lead nếu store dùng.
- Param giá rỗng vẫn gửi trong URL khi để trống (báo cáo, rủi ro P2).

**`view` hidden input.** Khi `template.suffix` khác rỗng (template phụ như `collection.qa-…json`) form phải mang `view=<suffix>` để kết quả lọc không rơi về template mặc định. Liquid không đọc được query string nên dùng `template.suffix`.

## 4. CSS (tầng 3, trong `{% stylesheet %}` của snippet)
| Nhóm | Class | Ghi chú |
|---|---|---|
| sort | `.facet-filters__sort`, `.facet-filters__select` | chung luật ô nhập với ô giá, cao 44 px |
| nhóm | `.facet-filters__group`, `__summary`, `__fieldset` | summary cao 44 px, bỏ marker mặc định |
| dấu −/+ | `__summary::before/::after` | hai thanh; thanh dọc xoay 90° khi đóng, chỉ `transform` |
| checkbox | `.facet-filters__input` | `appearance: none`, 24 × 24 px, dấu tick bằng `clip-path`; vùng chạm nhãn ≥ 32 px |
| disabled | `.facet-filters__input:disabled` + nhãn | màu secondary, `cursor: not-allowed` |
| switch | `.facet-filters__input--switch` | 32 × 24 px, núm trượt bằng `transform`; `:dir(rtl)` đảo chiều |
| swatch | `.facet-filters__swatch(--large)` | 24 px / 32 px; viền để ô trắng không mất |
| giá | `.facet-filters__price`, `__price-field`, `__price-hint` | lưới 2 cột |
| forced-colors | `@media (forced-colors: active)` | đổi sang màu hệ thống (`CanvasText`, `Highlight`, `GrayText`) |

**Bẫy.**
- **`facet-filters` đọc `--stf-scheme-*` và `--stf-input-border`:** nằm trong `overlay-dialog` thì scheme là `drawer_color_scheme`, không phải scheme của section.
- `.facet-filters__swatch-image { height: 100% }` ghi đè luật `img { height: auto }` của base.css (có chú thích trong code).
- Viền và nền ô nhập tương phản **kém ở scheme 3–4**: lỗi token toàn cục, đã ghi `FR-MC-1` trong `docs/foundation-requests.md`; block dùng scheme-1 mặc định.
- Giá trị `--swatch` đi qua `style` inline với `| escape`.

## 5. Khả năng truy cập
Số đo (Chromium + Firefox, báo cáo nghiệm thu): axe 0 vi phạm ở 4 trạng thái × 1440/375 px; 320 px không cuộn ngang; focus ring 17,9–18,9:1; forced-colors đã kiểm. Ngoài báo cáo: NVDA/VoiceOver **CHỜ NGƯỜI**.

| Hạng mục | Cách đạt |
|---|---|
| Tên nhóm | `legend` ẩn trong `fieldset` |
| Nhãn input | `label for` đúng id; ô giá có nhãn "From"/"To" |
| Swatch | luôn kèm chữ, ảnh `alt=""` (trang trí) |
| Vùng chạm | checkbox 24 px, nhãn ≥ 32 px, summary/select/ô giá 44 px |
| Disabled | màu + `cursor`, **không** chỉ màu (thuộc tính `disabled`) |

**Nợ kiểm (chưa ĐẠT):** checkbox list, swatch, boolean, tên nhóm bật; store dev chỉ có 2 filter (availability, giá).

## 6. Nơi gọi (Grep 2026-12-10)
| Nơi gọi | Loại | Ghi chú |
|---|---|---|
| `sections/main-collection.liquid` | production | trong `capture mc_drawer_content` → `overlay-dialog` |
| `sections/qa-facet-filters.liquid` | fixture gitignored | `form_id: 'FacetForm-qa'`, `swatch_size: 'large'` |
| `snippets/facet-filters.liquid` | ví dụ trong `{% doc %}` | không tính |

## 7. Hiệu năng
CSS snippet 3.964 B minified (trần 4,2 KB, Biên bản). 0 JS. Ảnh swatch: `loading="lazy"`, 36 × 36. Một nhóm lọc dài (nhiều giá trị) làm DOM tăng; DOM section đo tối đa 1.147 với 24 thẻ (trần 1.200). Số đo từ `docs/reports/main-collection.md`.

## 8. Trạng thái biên
| Trạng thái | Hành vi |
|---|---|
| `results.filters` rỗng | không có `<details>`; form chỉ còn select (nếu `show_sort`) |
| `results.sort_options` rỗng | không in select |
| Nhóm có lựa chọn | luôn `open`, kể cả `open_default` = false |
| Giá trị availability khác `1` | bỏ qua |
| Giá trị count 0, chưa chọn | `disabled` (**nợ kiểm**: store không có dữ liệu) |

## 9. Phạm vi ảnh hưởng
Đổi tên class/tham số/`form_id`, hoặc khóa `facets.*`: kiểm `main-collection` (ngăn kéo, nút "Show results", URL kết quả). Dùng thêm cho `main-search`: kiểm lại `action` (`results.url`) và `view`. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `theme check --path .` → 0 error.
2. `/collections/best-sellers`, mở ngăn kéo: có "Sort by" (select) + nhóm availability và giá; không có option chứa "relevan".
3. Tick "In stock", bấm "Show results": URL có `filter.v.availability=1`; chip hiện; nhóm "Availability" mở sẵn khi đóng/mở lại ngăn kéo.
4. Nhập giá tối đa nhỏ hơn giá max của store: URL có tham số giá tối đa (tên do Shopify đặt, lấy từ `filter.max_value.param_name`); mở lại ngăn kéo thì ô hiện đúng số đã nhập (chia 100.0 ngược lại với giá trị Shopify lưu).
5. `?view=qa-main-collection`: form có `input[name=view]`; kết quả vẫn ở template phụ.
6. CSS min ≤ 4,2 KB (hiện 3.964 B). Không thêm JS.
7. Tab qua summary → select → ô giá: focus ring thấy rõ; Space/Enter mở/đóng `details`.

## Câu hỏi mở
- Cách xử lý tiền tệ không có 2 chữ số thập phân ở ô giá: chưa xác minh; cần chủ dự án xác nhận store có dùng không.
- Lý do chỉ in giá trị `1` của availability (bỏ "Out of stock"): code ghi rõ nhưng lý do thiết kế chưa thấy trong Biên bản; cần hỏi theme-lead/designer.
- Dấu −/+ summary (D1 Biên bản) dời sang T04 và nay đã có trong code; chưa có báo cáo riêng kiểm hành vi mở/đóng ngoài số đo chung.

Cập nhật tài liệu này khi: thêm kiểu lọc, đổi `{% doc %}` (tham số), đổi cách tính giá `range_max`, thêm nơi gọi (main-search), hoặc thêm JS lọc tức thì (phương án B).
