# Block Spec: main-collection (PRD-16)

## 1. Nguồn, tổng quan
PNG ngoài repo `C:\Users\Le Dung\Desktop\Sources\` (KHÔNG Figma): `collection page-01` (1904x873, trang, editor), `-02_setting` (281x881), `-03_filter` (347x877), `-04_filter` (341x517), `-05_sort` (367x442), tham khảo `Collection-list-03_pagination` (1886x820, của PRD-13). Số "~" = px ảnh, ±3; ảnh 01 preview x 302→1895 (~1593, coi là desktop); ảnh 03-05 là ảnh cắt, không biết tỉ lệ so với CSS px.
Section thân template collection (dưới Collection banner PRD-15): toolbar, lưới, lọc, sắp xếp, phân trang. Thẻ = `snippets/product-card.liquid` (có sẵn). Ảnh 01: collection "T-Shirts", 3 sản phẩm.
Ảnh KHÔNG có: mobile, tablet, sidebar, rỗng/lỗi/đang tải, chip đang lọc, nút Apply/Clear, phân trang của collection, load more.

## 2. Cấu trúc (thứ tự đọc)
1. Toolbar (ảnh 01, y ~74→147): trái "3 PRODUCTS" (đếm, hoa); phải: bộ chọn cỡ lưới (2 icon: 2x2 đặc = chọn, lưới chấm = không), vạch dọc, nút "FILTER & SORT" (icon 3 vạch + chữ hoa). Gợi ý: đếm trong live region, nhóm nút `aria-pressed`, `<button>` mở dialog.
2. Drawer "FILTERS" (03, 04): tiêu đề, nút đóng tròn, các nhóm có tiêu đề + nút thu/mở ("−"). Gợi ý `<dialog>`, `<details>`/`aria-expanded`, `<fieldset>`.
3. Sắp xếp (05): trigger "Date, new to old" + chevron, panel 9 mục, mục chọn có tick. Ảnh 05 hiện sort cạnh 3 icon cỡ lưới; ảnh 01 gộp vào "FILTER & SORT" (D1).
4. Lưới `ul` thẻ; hàng thiếu thẻ để trống (ảnh 01: 3 thẻ trong lưới 4 cột).
5. Phân trang: ảnh 01 không có. Tham khảo PRD-13: "1" ô đen đặc chữ trắng, "2" trơn, ">" ô viền mảnh; ~40x40, giữa ~8, căn giữa, cách lưới ~50.
6. Rỗng: ảnh không có.

## 3. Bố cục
| Hạng mục | Desktop (01) | Tablet / Mobile |
|---|---|---|
| Cột | 4 (setting desktop = 4; thẻ rộng ~384) | ảnh không có; setting mobile = 2 (info: 3 cột → ẩn thông tin sản phẩm) |
| Khoảng cột | ~12 | ảnh không có |
| Biên lưới | ~10 mỗi bên | |
| Toolbar | cao ~73, chữ cách mép ~26 (khác lưới 10: D2), sát đỉnh lưới | |
| Ảnh thẻ | 384x480 = 4:5 (khớp `card_image_ratio` portrait_4_5) | |
| Thẻ | cao ~643 (ảnh 480 + chữ ~163); thẻ cùng hàng cao bằng nhau | |
| Tiêu đề thẻ | không cắt dòng (thẻ 2 hiện 6 dòng): D3 | |
| Đáy | ~60 dưới thẻ | |
Drawer lọc rộng ảnh 347 (ảnh cắt, rộng thật không rõ, neo trái/phải không rõ). Panel sort rộng ~321, mục cao ~38. Điểm gãy: ảnh không có (base.css dùng 48em/75em).

## 4. Token (tên đã Grep trong `token-map.csv`)
| Thuộc tính | Ảnh | Token | Tầng gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền / chữ | #FFF / #111 | `--stf-scheme-bg` / `--stf-scheme-text` | động toàn cục | scheme-1 |
| Chữ phụ (count, placeholder) | xám | `--stf-scheme-text-secondary` | động toàn cục | |
| Đường kẻ nhóm | ~#E5E5E5, 1 | `--stf-scheme-border`, `--stf-border-thin` | tĩnh | |
| Viền, nền, chữ ô nhập/checkbox | | `--stf-input-border` / `--stf-input-bg` / `--stf-input-text` | tĩnh | viền checkbox trông đậm hơn #8D8D8D (D5) |
| Hover mục sort, nền nút đóng | ~#F0F0F0 | `--stf-input-bg-hover` hoặc `--stf-scheme-bg-secondary` | tĩnh | bg-secondary s1 = #F9F9F9 (D6) |
| Ô phân trang chọn | #111 / trắng | `--stf-scheme-accent` / `--stf-scheme-bg` | tĩnh nhóm | |
| Chữ toolbar, nhóm, sort | ~12-13 | `--stf-fs-sm` (12) hoặc `--stf-fs-md` (13), `--stf-lh-sm/md` | tĩnh | "FILTERS" ~14-16: `--stf-fs-lg` hoặc `--stf-fs-base`, không chắc |
| Checkbox, swatch lọc | ~24 | `--stf-size-24` | tĩnh | |
| Nút đóng tròn | ~36 | `--stf-size-36`, `--stf-radius-full` | tĩnh | |
| Ô phân trang | ~40, giữa ~8 | `--stf-size-40`, `--stf-space-8` | tĩnh nhóm | |
| Bo góc checkbox, ô giá, phân trang | 0 | không có | | |
| Khoảng cột lưới | ~12 | `--stf-space-12` (= `listing_column_gap` sm) | động toàn cục | mặc định schema `xs` = 8 (D4) |
| Nhịp hàng lọc, checkbox→chữ | 32, ~12 | `--stf-space-32`, `--stf-space-12` | tĩnh | |
| Padding nhóm lọc | ~30 | `--stf-space-32` (gần nhất) | tĩnh | lệch ~2 |
| Bóng, bo panel sort | nhẹ, ~4 | `--stf-shadow-md`, `--stf-radius-2xs` | tĩnh | gần đúng, chưa xác nhận |
| Chuyển động, nền mờ drawer | ảnh không có | `--stf-duration-base`, `--stf-ease-out`, `--stf-color-scrim` chỉ có ở base.css (181, 182, 274), KHÔNG có trong token-map | | Chưa ánh xạ #1, #2 |
Nền thẻ trong ảnh 01 xám ~#EBEBED (cả ảnh lẫn chữ) trong khi `card_color_scheme` mặc định scheme-1 trắng: chưa rõ nguồn (D7).

## 5. Bộ lọc (03, 04)
Hiển thị: drawer (setting "Desktop layout" = Drawer; sidebar, mobile: ảnh không có). Tiêu đề "FILTERS" hoa, nút X tròn.
| Nhóm | Kiểu | Chi tiết |
|---|---|---|
| Availability | switch | "In stock only", tắt |
| Size | checkbox list | 8 mục "Double extra small (XXS) (3)"…; "Medium", "Extra large" gạch chân một phần (D8) |
| Color | swatch + nhãn + count | ô vuông ~24, màu thật, 1 cột dọc |
| Price | khoảng giá | thanh 2 tay cầm vuông ~24, dòng ~2 đen; 2 ô nhập placeholder "$ 0", "$ 69.00" |
| Dress occasion, Sleeve length type, Brand (04) | checkbox list | metafield, dữ liệu khác collection T-Shirts |
Đếm: có, số trong ngoặc, màu phụ (setting bật). Tên nhóm kiểu câu, không hoa. Nút Apply/Clear, chip đang lọc, "N results": ảnh không có (D9). Setting "Show group name" ám chỉ chip có tên nhóm.
Trạng thái: nhóm mở, chưa chọn: thấy. Nhóm đóng, đã chọn, count 0/vô hiệu, hover/focus: ảnh không có.

## 6. Sắp xếp (05)
Trigger chữ thường + chevron lên khi mở; panel trắng, bóng, không viền. 9 option theo thứ tự: Featured, Most relevant, Best selling, Alphabetically A-Z, Alphabetically Z-A, Price low to high, Price high to low, Date old to new, Date new to old (tick, chọn). "Alphabetically, A-Z" đang hover (nền xám). "Most relevant" chỉ hợp lệ cho tìm kiếm Shopify (D10).

## 7. Trạng thái
Thấy: default toolbar + lưới 3 thẻ; drawer nhóm mở chưa chọn; sort mở, 1 hover, 1 chọn; nút cỡ lưới chọn/không. KHÔNG có: hover/focus-visible/active/disabled của nút lọc, checkbox, swatch, ô giá, phân trang; đang tải khi lọc; rỗng; lỗi; nhóm đóng; chip; trang đầu/cuối của phân trang; load more.
Chuyển động: ảnh không có. Cờ: tránh animate width/height drawer hoặc nhóm.

## 8. Tài nguyên
Ảnh thẻ 4:5, 4 ảnh hàng đầu desktop là ứng viên LCP. Icon cần xuất (chưa có; tên gợi ý): `filter`, `grid-2`, `grid-dots`, `chevron-down`, `minus`, `plus`, `close`, `check`. Font theo preset.

## 9. Nội dung, i18n
Chuỗi: "PRODUCTS" (đếm, số nhiều), "FILTER & SORT", "FILTERS", "Availability", "In stock only", "Price", "$ 0" (tiền tệ theo shop), 9 tên sort, nhãn thu/mở. Tên nhóm và giá trị lọc do Shopify/merchant. RTL: ảnh không có.

## 10. Setting (ảnh -02; dòng csv = stt+1)
| Nhãn | id gợi ý | Kiểu | Mặc định | Đã có toàn cục? |
|---|---|---|---|---|
| Products per page | `products_per_page` | range | 36 | không (PRD-13 có `rows_per_page` cấp section) |
| Products per row (mobile) | `columns_mobile` | range | 2 | không (PRD-13: select 1\|2 cấp section) |
| Products per row (desktop) | `columns_desktop` | range | 4 | không (PRD-13: range 2-5 cấp section) |
| Show product card size selector | `show_card_size_selector` | checkbox | bật | không |
| Quick links > Select | `quick_links_menu` | link_list | rỗng | không (PRD-15 có "Quick navigation", cùng ý) |
| Highlight product | (không điều khiển, mô tả metafield) | — | — | không (D12) |
| Desktop layout | `filter_layout` | select Sidebar\|Drawer | Drawer | không |
| Show sort by | `show_sort` | checkbox | bật | không |
| Show filters (+ "Customize filters") | `show_filters` | checkbox | bật | không |
| Show group name | `show_filter_group_name` | checkbox | tắt | không |
| Show filter values count | `show_filter_count` | checkbox | bật | không |
| Open filters by default | `filters_open_default` | checkbox | tắt | không |
| Swatch selector size | `filter_swatch_size` | select Small\|Large | Large | không (`card_swatch_width`, csv dòng 114, là swatch trên thẻ) |
Toàn cục dùng được (§0.2): `listing_column_gap` (csv 128, mặc định xs), `page_width` (csv 93), `card_color_scheme` (108), `card_image_ratio` (109), `card_swatches_*` (112-117), `card_show_*` (118-120). `card_*` trong CSV ghi "Chưa nối"; codebase-map N37: 6 id chưa có nơi đọc. Không có setting toàn cục cho lọc, sort, số cột, số sản phẩm/trang. "Customize filters" trỏ cấu hình admin (Search & Discovery): D13. Ảnh cắt y=881: có thể còn setting bên dưới.

## 11. Tương phản (WCAG, Node; alpha pha lên nền scheme từ `settings_data.json`)
| Cặp | s1 #111/#FFF | s2 #FFF/#111 | s3 #FFF/#785C43 | s4 #FFF/#352323 | Ngưỡng |
|---|---|---|---|---|---|
| Chữ / nền | 18,88 | 18,88 | 6,16 | 14,83 | 4.5 đạt |
| Chữ phụ / nền | 5,92 | 12,12 | 4,62 | 9,99 | 4.5 đạt |
| Chữ / nền ô nhập | 18,88 | 18,88 | 18,88 | 18,88 | đạt |
| Chữ phụ / nền ô nhập | 5,92 | 12,12 | 14,16 | 12,72 | đạt |
| Viền ô nhập / nền ô nhập | 3,32 | 3,81 | 3,81 | 3,81 | 3 đạt |
| Viền ô nhập / nền trang | 3,32 | 3,81 | **1,24** | **2,99** | 3: TRƯỢT s3, s4 |
| Nền ô nhập / nền trang | 1,00 | 1,00 | 3,07 | **1,27** | s1/s2 không phụ thuộc fill; s4 trượt |
Scheme 3-4 đang dùng `input_bg` #111 và `input_border` #FFFFFF66 (như s2). Đường kẻ nhóm (`border`) 1,24-1,36: trang trí. Hover sort #F0F0F0: chữ 16,57, chữ phụ 5,19 (đạt). Ô phân trang chọn: 18,88 (đạt).
Ước từ ảnh (không đo pixel): placeholder xám ~#AAA / trắng ≈ 2,32 (trượt; dùng `--stf-scheme-text-secondary` thì 5,92); viền ô giá ~#DDD ≈ 1,4 (trượt; `--stf-input-border` 3,32); giá thẻ ~#8A8A8A / #EBEBED ≈ 2,9 (thẻ có sẵn, báo PRD-08).
Số cặp trượt: 3 theo token (viền s3, viền s4, nền ô s4) + 3 theo ảnh (ước).
Vùng chạm: checkbox/swatch 24 (đạt tối thiểu, dưới 44; nên cho cả hàng ~32 clickable), nút đóng ~36, phân trang 40, mục sort ~38, icon cỡ lưới ~18 (vùng chạm không đo, nguy cơ < 24, D14). Focus: ảnh không có; base.css có outline `--stf-border-bold` solid `--stf-scheme-text`. Không chỉ dựa vào màu: ô phân trang có đặc + chữ, swatch có nhãn, cỡ lưới đặc/rỗng (cần `aria-pressed`).

## 12. Rủi ro hiệu năng
4 ảnh 4:5 đầu trang (LCP, cần `sizes`); 36 thẻ/trang kèm carousel/swatch (DOM, `product-card.js` eager); lọc không tải lại cần live region và tránh CLS; drawer nhiều nhóm/giá trị; đổi cỡ lưới client-side gây CLS.

## 13. Chưa ánh xạ (5)
1 thời lượng/easing mở drawer, sort, nhóm (token chỉ ở base.css); 2 nền mờ drawer (`--stf-color-scrim` chỉ ở base.css:274); 3 rộng drawer (~347 ảnh cắt); 4 biên lưới ~10; 5 padding ngang toolbar ~26 (gần nhất `--stf-space-24`).

## 14. Câu hỏi cho designer
D1. 01: toolbar 2 icon cỡ lưới + "FILTER & SORT" gộp; 05: sort riêng + 3 icon. Hai layout (Drawer/Sidebar) hay một? Mặc định: Drawer gộp, Sidebar sort riêng; 3 icon (2, 3, 4).
D2. Lề toolbar ~26 vs lưới ~10: chủ ý? Mặc định: cả hai `--stf-pd-desktop`.
D3. Tiêu đề thẻ có cắt dòng? Mặc định: theo `card_title_max_lines`.
D4. Khoảng cột ~12: theo `listing_column_gap` (mặc định 8)? Mặc định: có.
D5. Viền checkbox: `--stf-input-border`? Mặc định: có.
D6. Hover sort/nền nút đóng: `--stf-scheme-bg-secondary` (#F9F9F9 nhạt hơn)? Mặc định: có.
D7. Nền thẻ xám ~#EBEBED: scheme nào? Mặc định: theo `card_color_scheme`.
D8. Gạch chân "Medium", "Extra large": lỗi hay hover? Mặc định: không gạch.
D9. Drawer có Apply/Clear/"Show N results"; lọc áp dụng ngay không; chip đang lọc ở đâu? Mặc định: áp dụng ngay, chip dưới toolbar, "Clear all" cuối drawer.
D10. "Most relevant" có hiện ở collection? Mặc định: ẩn.
D11. Chữ hoa toolbar theo setting nào? Mặc định: `type_menu_uppercase`.
D12. "Highlight product": giao diện, metafield, vị trí? Mặc định: ngoài phạm vi PRD-16.
D13. Phụ thuộc Search & Discovery: dùng `collection.filters` và ẩn nút khi rỗng? Mặc định: có.
D14. Mobile/tablet (cột, toolbar, drawer, sort, phân trang hay load more), trạng thái hover/focus/đóng/chọn/count 0/tải/rỗng/lỗi, vùng chạm icon cỡ lưới. Mặc định: mobile 2 cột, drawer toàn màn hình, phân trang số, count 0 = mờ + `aria-disabled`.

## 15. Câu hỏi cho chủ dự án / lead
U1. Mục 10 toàn là setting cấp section (không có toàn cục): chấp nhận theo §0.2 (như PRD-13)?
U2. CSV theme-settings cần xuất lại (card_* "Chưa nối", codebase-map nói khác)?
U3. Dùng `snippets/pagination.liquid` (PRD-13), và chuẩn hóa với `main-search` (N35)?
U4. "Quick links" (PRD-16) và "Quick navigation" (PRD-15): một component hay hai?
U5. Đổi số cột client-side (card size selector) có nằm trong ngân sách JS ≤ 16 KB?
