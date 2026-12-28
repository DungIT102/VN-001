# main-collection.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-collection.liquid`
Liên quan: [facet-buttons-liquid.md](facet-buttons-liquid.md) · [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [facet-sort-liquid.md](facet-sort-liquid.md) · [collection-facets-js.md](collection-facets-js.md) · [collection-facets-update-js.md](collection-facets-update-js.md) · [product-card-liquid.md](product-card-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [collection-banner-liquid.md](collection-banner-liquid.md) · [collection-json.md](collection-json.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Section lưới sản phẩm của trang `/collections/<handle>` (PRD-16, sửa lớn ở PRD-22): thanh công cụ, lưới thẻ, phân trang. Từ PRD-35 (2026-12-27), hai nút Filter và sắp xếp nằm ở `facet-buttons`, bảng lọc và menu sắp xếp nằm ở `facet-dialogs`; section tính dữ liệu rồi gọi hai snippet đó. Viết tay, nằm trong `templates/collection.json` sau `collection-banner`. Từ PRD-22 lọc và sắp xếp không tải lại trang; form GET và link sắp xếp vẫn là đường lui khi không có JS.

## 0. Trước khi sửa tay
- Nguồn sự thật: file này. Không có generator nào ghi đè nó.
- Kế hoạch đã chốt: `docs/plans/main-collection.md` (PRD-16) và `docs/plans/collection-facets-live.md` (PRD-22). Chỗ khác nhau thì PRD-22 mới hơn. Phần tách snippet: `docs/tasks/search-facets.md` Task.01a (PRD-35).
- **Sửa chip, nút Show, hai nút mở hay CSS của chúng thì mở snippet, không mở file này:** [facet-buttons-liquid.md](facet-buttons-liquid.md), [facet-dialogs-liquid.md](facet-dialogs-liquid.md). Số dòng trong tài liệu này là của bản 2026-12-27.
- **JS chọn phần tử bằng `data-facets-*`.** Đổi tên thuộc tính là gãy lọc tại chỗ mà không báo lỗi (bảng ở mục 3).
- "Clear all" giữ cả `sort_by` lẫn `view`. URL đó do section dựng (`main-collection.liquid:33-43`), dùng cho link ở dòng rỗng (`:207`) và truyền cho `facet-dialogs` (`:224`).

## 0b. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, gốc là custom element `<collection-facets>`; không block, không preset |
| Nơi dùng | `templates/collection.json` |
| Mã PRD | PRD-16, PRD-22, PRD-35 (tách snippet) |
| JS | `collection-facets.js` (`defer`) và `collection-facets-update.js` (nạp lười) |
| Snippet gọi thẳng | `facet-buttons` (`:112`), `facet-dialogs` (`:218`), `product-card`, `pagination`, `quick-view-dialog`, `icon`. `facet-filters`, `facet-sort`, `overlay-dialog` nay do `facet-dialogs` gọi |
| CSS | Riêng file này 2.471 B min, 735 B gzip (`css-size.cjs`, 2026-12-27); cộng hai snippet mới là 5.938 B min. Lịch sử PRD-22, trước khi tách: trần thêm +5,5 KB min (lead 12-24) cho 4 file; sổ task ghi 16.203 B min sau FX2, chưa gồm thanh chạy của Task.04 |
| DOM | PRD-22: trần tăng ≤ 120 node so với mốc; số đo cuối chưa ghi |

## 1. Vì sao form GET phía server, và lọc tại chỗ đặt trên nó
**Vấn đề.** Khách lọc và sắp xếp nhiều lần; mỗi lần tải lại trang làm mất bảng lọc đang mở. PRD-16 chọn form GET không JS để tiết kiệm JS; PRD-22 (người dùng "ok" 2026-12-23, phương án A) thêm lớp lọc tại chỗ.

**Giải pháp.** Giữ form GET (`facet-filters`) và link sắp xếp (`facet-sort`), cả hai in qua `facet-dialogs`. `collection-facets.js` chặn thao tác, module xin HTML section ở URL mới và thay vùng kết quả ([collection-facets-js.md](collection-facets-js.md)).

| Phương án (Biên bản 12-23) | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): lọc tại chỗ, form GET làm đường lui | Đúng video mẫu; vẫn chạy khi JS hỏng | Thêm JS; phải kiểm focus, Back, mạng chậm | Có. Nếu trang collection chậm đi rõ thì bàn lại |
| B: chỉ đổi giao diện, vẫn tải lại | Không thêm JS | Không đúng video | Không |

**Ba điểm khác video, đã nhận:** nút "Show N products" ở đáy bảng; nền chỉ phủ tối, không làm nhòe; lựa chọn count 0 giữ màu chữ đủ tương phản.

**Không JS:** nút Show gửi form (chữ "Show results"), link sắp xếp đi theo `href`, chip là link gỡ lọc.

## 2. Setting
Mọi setting là cấp section, đọc trong file này nên hiệu lực là **Ngay** (đổi là thấy). Lý do chung có setting riêng: không có setting toàn cục nào cho số cột, phân trang, lọc, sort (plan §4). Dùng lại setting toàn cục, không thêm mới: `card_*` (qua product-card), `listing_column_gap` (qua `--stf-product-grid-gap`), `page_width`, `drawer_color_scheme` (overlay-dialog tự đọc).

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Bảng màu của section | color_scheme, **scheme-1** | class `color-<scheme>` trên `.main-collection` | Ngay |
| `products_per_page` | Số sản phẩm mỗi trang | range 8–48, bước 4, **24** | `{% paginate collection.products by … %}` | Ngay |
| `columns_desktop` | Số cột từ 48em | range 2–5, **4** | `--stf-main-collection-cols-desktop` (chỉ phát khi ≠ 4); `sizes` của ảnh | Ngay |
| `columns_mobile` | Số cột dưới 48em | select `1` / **`2`** (chuỗi) | `--stf-main-collection-cols-mobile` (chỉ phát khi ≠ `'2'`); `sizes` | Ngay |
| `show_card_size_selector` | Hiện bộ chọn Large/Small | checkbox, **true** | `.main-collection__size` (chỉ thấy ≥ 48em) | Ngay |
| `show_filters` | In các nhóm lọc trong ngăn kéo | checkbox, **true** | `mc_has_facets`: có thì section đặt `mc_drawer_id`; trống thì hai snippet không in nút Filter và bảng lọc (`:70-77`) | Ngay |
| `show_sort` | In nút và menu sắp xếp | checkbox, **true** | `mc_show_sort`: có thì section đặt `mc_sort_id`; trống thì không có nút và menu sắp xếp (`:78-80`) | Ngay |
| `show_filter_count` | In "(n)" sau mỗi giá trị lọc | checkbox, **true** | tham số `show_count` của `facet-dialogs` (`:227`) | Ngay |
| `show_filter_group_name` | Chip ghi "Color: Red" thay vì "Red" | checkbox, **false** | tham số `show_group_name` của `facet-dialogs` (`:228`) | Ngay |
| `filters_open_default` | Mở sẵn mọi nhóm lọc | checkbox, **false** | tham số `open_default` của `facet-dialogs` (`:229`) | Ngay |
| `filter_swatch_size` | Cỡ ô màu | select **`small`** / `large` | tham số `swatch_size` của `facet-dialogs` (`:230`) | Ngay |

Có hai `header` nhóm: "Product grid" và "Filter and sort" (`main_collection.settings.header_grid`, `header_filters`). Chuỗi nhãn ở [en-default-schema-json.md](en-default-schema-json.md) mục 1j.

**Bẫy.**
- `columns_mobile` là `select` (chuỗi `'1'`/`'2'`), còn `columns_desktop` là `range` (số). Code so `!= 4` và `!= '2'`; đổi kiểu thì điều kiện sai, biến vẫn phát thừa, không lỗi.
- Schema `range` cần ≥ 3 bước (CLAUDE.md §13): `columns_desktop` có 4 bước, `products_per_page` có 11. Muốn chỉ 2 giá trị thì dùng `select`.
- `show_filters` bật nhưng `collection.filters` rỗng (chưa cấu hình trong app Search & Discovery) thì `mc_has_facets = false`: không có nhóm lọc. Nút vẫn hiện nếu `show_sort` bật.


**Cỡ lưới (PRD-22, người dùng chốt 12-23).** Hai cỡ là **3 cột và N cột** (N = `columns_desktop`); N = 3 thì 3 và 4; N = 2 thì 2 và 3. Large = ít cột hơn; trang mở ở N. Biểu tượng theo số cột (`grid-2`, `grid-3`, `grid-4`; 5 cột dùng `grid-4`). Không thêm setting nào ở PRD-22.

## 3. Cấu trúc HTML và hợp đồng `data-facets-*`
```
collection-facets#MainCollection-<id>[data-section-id][data-update-src]
└─ paginate
   ├─ [có sản phẩm trong collection]
   │  ├─ p.visually-hidden[role=status][data-facets-status=page]
   │  ├─ div.main-collection__toolbar
   │  │  ├─ render facet-buttons     nút Filter, nút sắp xếp
   │  │  ├─ fieldset.main-collection__size (radio [data-columns])
   │  │  └─ p[data-facets-count]
   │  ├─ div.main-collection__results[data-facets-results][data-sizes-large][data-sizes-small]  (lưới + phân trang, hoặc dòng rỗng)
   │  ├─ render quick-view-dialog    (ngoài vùng thay: sống qua các lần cập nhật, có cả khi 0 kết quả)
   │  └─ render facet-dialogs        bảng lọc, menu sắp xếp (cũng ngoài vùng thay)
   └─ [collection rỗng thật] dòng "empty"
```
HTML bên trong hai snippet: [facet-buttons-liquid.md](facet-buttons-liquid.md) mục 3, [facet-dialogs-liquid.md](facet-dialogs-liquid.md) mục 3.

**Section phải làm gì cho hai snippet.** Truyền cùng `mc_drawer_id` và `mc_sort_id` cho cả hai (`:113`, `:115`, `:220-221`), đặt `--stf-od-anchor` (`:258`), đặt class `main-collection__results` lên vùng kết quả (`:161`). Thiếu một việc thì không có lỗi nào báo ra.

| `data-*` | Vai trò | In ở |
|---|---|---|
| `data-facets-results`, `-count` | Vùng module thay nội dung, chữ | file này `:162`, `:155` |
| `data-facets-selected`, `-sort-label` | Số đang lọc, tên kiểu sắp xếp | `facet-buttons.liquid:25`, `:43` |
| `data-facets-apply`, `-apply-label` | Nút đáy bảng và nhãn của nó | `facet-dialogs.liquid:125`, `:127` |
| `data-facets-active`, `data-facets-chip` | Khối chip, link gỡ lọc | `facet-dialogs.liquid:102`, `:84` |
| `data-facets-clear` | Link "Clear all" | file này `:207` (dòng rỗng); `facet-dialogs.liquid:107` |
| `data-facets-status="page\|drawer"` | Hai vùng live | `page`: file này `:109`; `drawer`: `facet-dialogs.liquid:95` |
| `data-facets-form`, `data-facets-sort` | Form lọc, danh sách link sắp xếp | `facet-filters.liquid:38`, `facet-sort.liquid:48` |
| `data-sizes-large`, `data-sizes-small` | Hai chuỗi `sizes` JS gán cho ảnh khi đổi cỡ lưới | file này `:164-165` |

Module đòi các vùng `results, count, active, form, selected, sort-label, sort, apply-label` phải có trong phản hồi (nếu trang đang có). Thiếu thì tải lại trang.

**Bẫy: `view=`.** Trên template phụ (`template.suffix`), "Clear all", URL gỡ chip, link sắp xếp và form đều phải mang `view=`. Mỗi thứ thêm ở một nơi: "Clear all" ở file này (`:40-43`), chip ở `facet-dialogs.liquid:67-74`, link sắp xếp ở `facet-sort.liquid:36-39`, form ở `facet-filters.liquid:48`.

## 4. CSS
| Tầng | Nhà | Nội dung |
|---|---|---|
| 1 | `assets/base.css` | reset, `visually-hidden`, token, class chữ |
| 2a | `snippets/css-variables.liquid` | khoảng cách lưới, lề trang, màu scheme |
| 3 | `facet-buttons`, `facet-dialogs`, `facet-filters`, `facet-sort`, `overlay-dialog` | xem tài liệu từng snippet |
| 4 | `{% stylesheet %}` của file này | gốc `display: block`, thanh công cụ, số sản phẩm, cỡ lưới `:has()`, lưới, dòng rỗng (`:278-406`) |
| 5 | `{% style %}` | `--stf-main-collection-cols-desktop`, `--stf-main-collection-cols-mobile`, `--stf-od-anchor` (khi có sắp xếp) |

CSS của hai nút mở: [facet-buttons-liquid.md](facet-buttons-liquid.md) mục 4. CSS của chip, nút Show và vùng kết quả (thanh chạy khi đang tải, giữ chiều cao, biến `--stf-main-collection-results-hold`): [facet-dialogs-liquid.md](facet-dialogs-liquid.md) mục 4. Vì sao không làm mờ kết quả: [collection-facets-update-js.md](collection-facets-update-js.md) mục 2.

| Biến | Ai đặt | Tác dụng |
|---|---|---|
| `--stf-od-anchor` | `{% style %}` của file này (`:258`), giá trị `--MainCollectionSort-<id>` | Neo menu sắp xếp dưới nút |

**Class dùng chéo file.** Tên `main-collection__*` không còn nghĩa là CSS nằm ở đây. Hai chỗ phụ thuộc nhau:
- File này ẩn số sản phẩm dưới 48em khi có nút Filter, dựa vào class của `facet-buttons` (`:364-368`).
- Vạch ngăn trước nút cỡ lưới của file này lại nằm ở `facet-buttons.liquid:100-105`.

**Bẫy.** `sizes` không đọc được `var()`: px lề trang viết tay (20/24/32). Đổi token lề thì sửa cả chuỗi.

## 5. Ảnh và ưu tiên tải
| Thẻ | `loading` | `fetchpriority` |
|---|---|---|
| 1 | `eager` | `high` |
| 2–4 | `eager` | (rỗng) |
| ≥ 5 | `lazy` | (rỗng) |

`sizes` máy chủ in (`mc_sizes`) tính theo **số cột mặc định** N (`columns_desktop`), vì trang mở ở N. Ba nhánh: `(min-width: 75em)` là `calc((100vw - 64px) / N)`, `(min-width: 48em)` là `calc((100vw - 48px) / N)`, còn lại `calc((100vw - 40px) / <columns_mobile>)`. Ví dụ mặc định (4 và 2): chia 4, 4, 2. Khi khách đổi cỡ lưới, JS gán `data-sizes-large` hoặc `data-sizes-small` cho ảnh. Quyết định bằng chỉ số vòng lặp trong section, không dùng `section.index` (CLAUDE.md §7).

## 5b. Quick view (PRD-14; chỗ in vỏ đổi ở PRD-22)
Section làm hai việc, cả hai theo MỘT setting toàn cục `card_quick_view_show` (Ngay):

| Chỗ trong file | Code | Ý nghĩa |
|---|---|---|
| Vòng lặp thẻ | `quick_view: settings.card_quick_view_show` trong `render 'product-card'` | "Choose options" thêm `data-quick-view` ([product-card-liquid.md](product-card-liquid.md)) |
| Ngay sau `div[data-facets-results]` | `render 'quick-view-dialog', scheme: settings.card_quick_view_color_scheme.id` | In vỏ MỘT lần mỗi trang ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)) |

- **Vỏ nằm ngoài vùng kết quả** để sống qua các lần thay lưới, và được in cả khi lọc ra 0 sản phẩm (trang mở ở 0 kết quả rồi bỏ lọc vẫn xem nhanh được). Chỉ collection rỗng thật mới không có vỏ.
- Quick view luôn là modal; không còn `card_quick_view_action` (Biên bản 2026-12-11).
- **Bẫy:** truyền `quick_view` mà quên in vỏ (hoặc ngược lại) thì quick view không mở và không báo lỗi.

## 6. JavaScript
| File | Nạp khi | Việc |
|---|---|---|
| `assets/collection-facets.js` | lúc tải, `defer` | listener, trạng thái form, thanh giá, đường lui |
| `assets/collection-facets-update.js` | khi khách chạm lọc hoặc sắp xếp | xin HTML, thay vùng, URL, focus, vùng live |

Chi tiết: [collection-facets-js.md](collection-facets-js.md), [collection-facets-update-js.md](collection-facets-update-js.md). Đóng mở dialog và trả focus về nút mở do `overlay-dialog.js`.

## 7. Khóa locale dùng
| Khóa | Giá trị (en) | Dùng ở |
|---|---|---|
| `main_collection.products_count` (`one`/`other`) | `{{ count }} product(s)` | dòng đếm, truyền `count: collection.products_count` |
| `facets.filter`, `facets.selected_count` | `Filter`, `{{ count }} selected` | nút Filter (`facet-buttons`), đầu bảng (`facet-dialogs`) |
| `facets.show_products` (`one`/`other`) | `Show {{ count }} product(s)` | nút đáy khi có JS; section dịch (`:82`) rồi truyền cho `facet-dialogs` |
| `facets.price_slider_min` / `_max` | `Minimum price` / `Maximum price` | nhãn hai tay thanh giá (trong snippet) |
| `main_collection.empty` | `There are no products in this collection yet.` | collection rỗng thật |
| `main_collection.empty_filtered` | `No products match your filters.` | 0 kết quả sau lọc |
| `main_collection.grid_size.legend` / `.large` / `.small` | `Product grid size` / `Large` / `Small` | legend ẩn, chữ ẩn 2 radio |
| `facets.title` | `Filters` | tên bảng lọc |
| `facets.sort_by` | `Sort by` | tên menu sắp xếp, chữ ẩn trong nút |
| `facets.show_results` | `Show results` | nút đáy khi chưa có JS |
| `facets.clear_all` | `Clear all` | link trong bảng lọc (`facet-dialogs`), link ở dòng rỗng (file này) |
| `facets.active_filters` | `Active filters` | `aria-label` của danh sách chip |
| `facets.remove_filter` | `Remove filter: {{ filter }}: {{ value }}` | `aria-label` chip |
| `facets.price_chip` | `{{ min }} - {{ max }}` | chữ chip giá |

Trong bảng trên, section chỉ tự dùng `main_collection.*`, `facets.show_products` và `facets.clear_all` (dòng rỗng). Các khóa `facets.*` còn lại do snippet dùng.

Khóa `facets.price_from`, `price_to`, `price_highest` do snippet dùng. Danh sách đầy đủ: [en-default-json.md](en-default-json.md) mục 1o.

**Bẫy.** Chip nối chuỗi "nhãn: giá trị" bằng dấu `:` ngay trong `facet-dialogs.liquid:63-65`, không qua khóa dịch (báo cáo, rủi ro P2, chỉ ảnh hưởng khi thêm ngôn ngữ khác). `t` đã escape giá trị nội suy: không thêm `| escape` sau `t` (CLAUDE.md §13).

## 8. Khả năng truy cập
Số đo PRD-22 (a11y-auditor, 2026-12-24): chữ thấp nhất 5,92:1; viền ô 3,32:1; focus 18,88:1; link sắp xếp và chip cao 44 px; 320 px không cuộn ngang; forced-colors sáng và tối đạt. Thanh giá đạt ở 1440, 375, 320, forced-colors, axe 0.

| Hạng mục | Cách đạt |
|---|---|
| Số kết quả được đọc | Hai vùng live, module ghi đúng một vùng theo chỗ đang mở |
| Focus sau cập nhật | Ô giữ node cũ; chip, thẻ: [collection-facets-update-js.md](collection-facets-update-js.md) mục 5 |
| Đang tải | `aria-busy` trên vùng kết quả và thanh chạy; axe khi chờ 0 vi phạm (1440, 375) |
| "Clear all" ở dòng rỗng | Focus về nút Filter |
| Thay cho kéo thanh giá | Hai ô số (WCAG 2.5.7) |

**Chưa kiểm:** NVDA/VoiceOver (người kiểm), trọn luồng bàn phím và zoom 400% ở Task.07, theme editor thật, Safari/iPhone thật, Firefox, tương phản khi chờ ở scheme 2–4 trên trang thật.

## 9. Hiệu năng
| Hạng mục | Trạng thái |
|---|---|
| Lighthouse sau PRD-22 (LCP, Perf, A11y) | Perf 93 mobile / 95 desktop, A11y 100, LCP 2778 / 1206 ms, CLS 0 / 0,0006 (2026-12-24, trung vị 5 lượt, theme dev qua proxy, `BLOCK=theme`); trước PRD-22: 93 / 95, 2768 / 1184 ms, tức trong nhiễu. LCP mobile còn trên 2,5 s, xử lý ở đợt refactor |
| CLS khi lọc, trang thật Chromium | cao nhất 0,0162 (1440), 0,0728 (375), trừ ca đóng bảng sớm rồi cuộn tới chân lưới: 0,759 / 0,96 (đã chấp nhận) |
| JS lúc tải | +1 request (`collection-facets.js`) |

Số Lighthouse cũ (PRD-16, proxy `preview_theme_id`, trung vị 3 lần): best-sellers 93 mobile / 99 desktop; all-dresses 92 / 99; A11y 100. Đó là số TRƯỚC PRD-22.

## 10. Trạng thái biên
| Trạng thái | Hiển thị | Đã kiểm |
|---|---|---|
| Collection rỗng thật (`all_products_count = 0`) | Chỉ `main_collection.empty`; không toolbar, không vỏ quick view | **Nợ** (PRD-16: store không có collection rỗng) |
| Lọc ra 0 sản phẩm | Toolbar, chip, `empty_filtered`, link "Clear all" (chỉ khi đang lọc), không phân trang | ĐẠT (PRD-16; PRD-22 ca `zero`) |
| Đang chờ kết quả | Lưới cũ còn bấm được, thanh chạy ở mép trên; link phân trang trỏ trang 1 của bộ lọc mới | ĐẠT Chromium, WebKit |
| Phản hồi lỗi hoặc quá 10 s | Tải lại cả trang ở URL mới | ĐẠT Chromium (`http500`; `hang` đo ở bản trước bản cuối) |
| Đóng bảng lọc trước khi kết quả về rồi cuộn tới chân lưới | CLS 0,759 (1440), 0,96 (375) | Chấp nhận (lead) |
| Không có filter trong Search & Discovery | Không nhóm lọc; nút sắp xếp hiện nếu `show_sort` | ĐẠT (PRD-16) |
| Chỉ 1 trang | `pagination` không in nav | ĐẠT (PRD-16) |
| Trang 2 | Giữ `sort_by` và `filter.*` | ĐẠT (PRD-16) |
| Chip giá khi `gte > max` | Chữ chip gồm giá khách nhập và max của collection | **Biết trước (P2, PRD-16)** |

## 11. Phạm vi ảnh hưởng
| Đụng tới | Cần kiểm lại |
|---|---|
| `templates/collection.json` (mọi `/collections/*`) | banner vẫn là section đầu, skip link, footer |
| `facet-buttons`, `facet-dialogs` | nút mở đúng hộp thoại, chip, "Clear all", nút Show; `/search` (`main-search`) cũng dùng; PRD-35 chưa commit, chưa vào `dev` |
| `facet-filters`, `facet-sort` (gọi qua `facet-dialogs`) | form, link sắp xếp, lọc tại chỗ |
| `overlay-dialog` (biến thể `--compact`, `dropdown`) | bảng lọc, menu sắp xếp, mọi dialog khác |
| `product-card`, `quick-view-dialog` | lưới sau cập nhật: xem nhanh, thêm nhanh, swatch |
| `collection-facets*.js` | toàn bộ lọc, sắp xếp, Back |

Hai section lọc trên một trang **không được hỗ trợ**. Xem [impact-map.md](impact-map.md).

## 12. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; theme dev upload HTTP 200/302.
2. `/collections/all` ở 1440 px mặc định: Filter, sắp xếp, cỡ lưới, số sản phẩm; lưới 4 cột; Large → 3 cột.
3. Dưới 48em: không có nút cỡ lưới.
4. Tick một lựa chọn: 0 lần tải trang, bảng vẫn mở, URL và số sản phẩm đổi.
5. Chọn kiểu sắp xếp: menu đóng, lưới đổi, lọc giữ nguyên.
6. Tắt JS: nút đáy ghi "Show results", lọc và sắp xếp vẫn chạy bằng tải trang.
7. `?view=qa-main-collection`: mọi link còn `view=`.
8. Ép 0 kết quả: thấy "No products match your filters." và "Clear all".
9. `node tools/qa/collection-facets-layout.cjs` và `collection-facets-states.cjs` (chạy từ `tools/`): 0 FAIL.
10. axe 0 vi phạm ở vị trí nghỉ: trang, bảng mở, menu mở.

## Câu hỏi mở
- **Lưu ý:** hai điểm designer đã ghi nợ P2 (icon lọc, toolbar cao 76 px so với 73 px trong thiết kế, viền ô giá, FR-MC-1) và D2 (summary cao 44 px thay vì kích thước thiết kế, giảm padding nhóm còn ~16 px: a11y thắng trung thực) là lựa chọn của người làm đã được người dùng "ok" (Biên bản 2026-12-10 tối). Cần designer xác nhận lại hoặc chấp nhận chính thức.
- D1–D14 của spec (`docs/specs/main-collection.md` §14) dùng mặc định trong spec; chưa có xác nhận của designer.
- Nhóm "Active filters" rỗng cao 0 px khi nhận focus (P2 ghi backlog, a11y-auditor 2026-12-24).
- Ngôn ngữ khác ngoài `en`: chưa có file `locales/` nào khác, nên chuỗi nối "nhãn: giá trị" và "(count)" chưa được dịch (xem mục 7).

## 13. FIX-33 (2026-12-18): viền lưới khi gap = none, bỏ biến menu khỏi count/nhãn lọc

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (mục 1 F1, mục 3 F5b, dòng "ok phương án B"); báo cáo `docs/reports/settings-audit-fixes.md`. Mục này THÊM, không đổi số mục cũ.

**Thay đổi (3 việc, lúc làm đều trong file này; từ PRD-35 luật của `.main-collection__filter-button` ở `facet-buttons.liquid:65-67`):**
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

**Sau PRD-22:** phần viền lưới giữ nguyên. Chữ in hoa cố định nay áp cho `.main-collection__count`, `.main-collection__filter-button`, `.main-collection__chip` và `.main-collection__active-clear`. Luật của `__count` ở file này (`:292-295`), của `__filter-button` ở `facet-buttons.liquid:65-67`, của hai class còn lại ở `facet-dialogs.liquid:234-242`. Nút sắp xếp không in hoa (theo ảnh mẫu 05).

**Lưu ý lệch code/báo cáo:** báo cáo FIX-33 ghi "`--stf-product-grid-border-width` nay được đọc ở main-collection", nhưng Grep `var(--stf-product-grid-border-width` trong `sections snippets blocks assets` KHÔNG thấy; CSS dùng thẳng `var(--stf-border-thin)` (chú thích trong file: "Same condition as --stf-product-grid-border-width"). Biến chỉ được in ở `css-variables.liquid`. Tin code.

**Số đo lúc làm FIX-33 (báo cáo; theme UNPUBLISHED qua theme dev, Chromium, 375/1440):** gap none: 1px giữa thẻ kề, mép ngoài sạch; gap xs/md: 0 viền, clip-path none; hover cột cuối không bị cắt; axe 5 tag 0 vi phạm; 320px không cuộn ngang; CSS +1082 B toàn block (trần 1200 B); CLS collection = 0.

**Kiểm:** đặt `listing_column_gap` = none, mở `/collections/all` ở 1440: giữa hai thẻ kề đúng 1px, cột cuối không có viền phải. Đổi sang xs: computed `border-inline-end-width` = 0px, `clip-path` = none.

Cập nhật tài liệu này khi: đổi id setting hoặc khóa `main_collection.*`/`facets.*`, đổi `data-facets-*`, đổi chỗ in vỏ quick view (mục 5b), đổi tham số gọi `facet-buttons`/`facet-dialogs`/`product-card`/`pagination`, đổi token lề trang (ảnh hưởng `sizes`), hoặc có số đo mốc template mới.
