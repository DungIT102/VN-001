# Block Spec: product-card (PRD-08)

Nguồn: 8 ảnh PNG ngoài repo `C:\Users\Le Dung\Desktop\sources\` (KHÔNG Figma), ngày 2026-12-09: `product-card-00` (2 thẻ), `-01` (hover ADD TO CART), `-01.setting` (panel + lưới 3 thẻ), `-02` (CHOOSE OPTIONS), `-02.setting` (panel swatch/rating/badge), `-03` (quick view), `-03.setting` (panel quick buy), `-04` (điều khiển dọc). Số đo px ẢNH (±2), giả định 1:1 CSS px, tin cậy thấp. KHÔNG có ảnh mobile. Chỉ sự thật + câu hỏi.

## 1. Tổng quan
Thẻ sản phẩm cho trang collection (PRD-16), search drawer (nay `snippets/search-result-card.liquid`, không CSS), có thể cross-sell. Chưa có file `product-card`. Card thấy ảnh có nền xám nhạt, không rõ scheme (D1).

## 2. Cây cấu trúc
1. Ảnh chính (ảnh 2 khi hover); badge (ảnh không có); swatch góc trên phải trong ảnh; điều khiển ảnh (04, mục 8).
2. Nút trượt lên đáy ảnh: "ADD TO CART" (không biến thể) / "CHOOSE OPTIONS" (nhiều biến thể, mở quick view 03).
3. Info ngoài ảnh, căn trái: vendor (tắt trong ảnh), tiêu đề in hoa, giá, rating sao + "(0.0)".
Gợi ý ngữ nghĩa: `<li>`; tiêu đề là liên kết phủ thẻ; nút là `<button>`; sao cần chữ thay thế.

## 3. Bố cục (desktop)
| Thuộc tính | Đo | Tin cậy |
|---|---|---|
| Thẻ (01.setting) | ~384 rộng; ảnh 384x480 (4:5); info ~165 cao | trung bình |
| Khoảng cách thẻ | ~12 | thấp |
| Info | padding trái ~24, trên ~14; chữ ~12-13 | thấp |
| Nút hover (01) | cao ~44, lề ~16/bên, cách đáy ảnh ~16 | trung bình |
| Swatch | tròn ~16-20, chồng nhau, "+N", cách mép ~16 | thấp |
| Bo/viền/bóng | 0 / không / không | cao |
| Điều khiển 04 | pause tròn ~32, mũi tên ~10 | thấp |
Tiêu đề dài: ảnh 01.setting (title max lines = 0) tiêu đề 3 và 6 dòng, từ dài không dấu cách vỡ giữa chữ; thẻ cùng hàng giãn cùng chiều cao. Mobile: chưa xác định (D2).

## 4. Ánh xạ token
| Thuộc tính | Ảnh | Token | Tầng gợi ý |
|---|---|---|---|
| Nền ảnh/info | ~#EFF0F4 / ~#EAEAEC | `--stf-scheme-bg` / `--stf-scheme-bg-secondary` (giá trị scheme chưa đối chiếu, D1) | động toàn cục |
| Chữ tiêu đề, rating | ~#222 | `--stf-scheme-text` | động toàn cục |
| Chữ giá | ~#6B-77 xám | `--stf-scheme-text-secondary` | động toàn cục |
| Nút quick add | ~#F6F7FB | `--stf-scheme-bg` của `card_quick_add_color_scheme` | động toàn cục |
| Badge | không thấy | `--stf-badge-sale-bg/-text`, `--stf-badge-soldout-bg/-text` | động toàn cục |
| Swatch | tròn ~16-20 | `--stf-card-swatch-width/-height/-radius` | động toàn cục |
| Tỉ lệ ảnh / căn / bo | 4:5 / trái / 0 | `--stf-card-image-aspect-ratio` / `--stf-card-content-align` / `--stf-card-radius-factor` | động toàn cục |
| Chữ | ~12-13 | `--stf-fs-md`, `--stf-fs-lg`; preset type_card_title_*, type_card_price_* | preset |
| Padding info | 24 / 14 | `--stf-space-24` / `--stf-space-12` | tĩnh block |
| Nút 44, lề 16 | | `--stf-size-44`, `--stf-space-16` | tĩnh block |
| Pause ~32 | | `--stf-size-32`, `--stf-radius-full` | tĩnh |
| Overlay quick view | đen ~50% | `--stf-overlay-backdrop-opacity` (đối chiếu, D5) | tĩnh |
| Focus | không có trong ảnh | `:focus-visible` toàn cục | toàn cục |

## 5. Trạng thái
| Trạng thái | Trong ảnh? | Mô tả |
|---|---|---|
| Default | Có (00) | ảnh 1, info, swatch |
| Hover | Có (01, 02) | ảnh 1 -> 2, nút trượt lên |
| Focus-visible | Không có trong ảnh | D3 |
| Sale | Không có trong ảnh | panel có "Show discount badge" |
| Sold out | Không có trong ảnh | panel có "Show sold out badge" |
| Nhiều biến thể | Có (02, 03) | quick view: Color, Size, số lượng, ADD TO CART, BUY IT NOW, VIEW DETAILS; size hết gạch ngang |
| Không có ảnh 2 | Không có trong ảnh | U1 |
| Đang thêm giỏ | Không có trong ảnh | D3 |
| Lỗi | Không có trong ảnh | D3 |
Quick view: modal ~965 rộng, ảnh trái, nút đóng vuông viền đen ~28.

## 6. Chuyển động
Ảnh chỉ thấy trạng thái cuối. Theo người dùng: đổi ảnh, nút trượt lên (transform/opacity, không layout); thời lượng/easing chưa có (gợi ý `--stf-duration-base`, `--stf-ease-out`). Tôn trọng `prefers-reduced-motion`.

## 7. Tài nguyên
Ảnh 4:5, 2 ảnh/thẻ (ảnh 2 tải trễ); ứng viên LCP: thẻ đầu trang collection. Icon (người dùng xuất; không Figma nên không node-id): `arrow-up`, `arrow-down` (CHƯA có, carousel chỉ có `arrow-up-right`), `pause` (có), `close`.

## 8. Điều khiển ảnh (04) so với carousel
Giống: cột dọc mép phải; thứ tự mũi tên lên / chỉ báo dọc / pause tròn / mũi tên xuống; icon trắng; `carousel.liquid` hero có `controls_position` dọc và `.carousel__pause` dùng icon `pause` (`docs/specs/carousel.md`). Khác: nằm trên ảnh sáng, nhỏ hơn (pause ~32, mũi tên ~10), gắn một thẻ; ảnh không cho biết hiện khi nào, bao nhiêu ảnh (D4). Chưa đọc kỹ `carousel-slider.js`.

## 9. Nội dung và i18n
Dịch: "Add to cart", "Choose options", "Quick view", nhãn mũi tên/pause, "(n.n)", "Sold out", sale, "+N", "View details". Merchant nhập: tên, vendor, giá, ảnh, tag badge.

## 10. So setting với `config/settings_schema.json`
| Setting trong ảnh | Id | Trạng thái | Ghi chú |
|---|---|---|---|
| Color scheme | `card_color_scheme` | CÓ SẴN | |
| Style (Subheading) | không | THIẾU | U3 |
| Image size 4:5 | `card_image_ratio` | CÓ SẴN | option `portrait_4_5` |
| Secondary image on hover | `card_secondary_image_hover` | THIẾU (QUYẾT thêm) | khác `card_image_hover_zones` |
| Show vendor | `card_show_vendor` | THIẾU (QUYẾT thêm) | |
| Info position (Outside) | không | THIẾU | U4 |
| Horizontal alignment | `card_content_alignment` | CÓ SẴN | |
| Title max lines | `card_title_max_lines` | THIẾU (QUYẾT thêm) | 0 = không cắt |
| When price varies (min price) | `card_show_price_range` | KHÁC NGHĨA | checkbox vs select (U5) |
| Show color swatches | `card_swatches_show` | CÓ SẴN | |
| Tight swatches | không | THIẾU | U6 |
| Swatch Inside/Outside + Top right | `card_swatch_position` | KHÁC NGHĨA | có top/bottom; QUYẾT thêm "trên ảnh, góc trên phải" |
| Show product rating | `card_show_rating` | THIẾU (QUYẾT thêm) | |
| Show if no reviews; rating as Average | không | THIẾU | U7 |
| Badges Alignment | `badge_card_position` | CÓ SẴN | |
| Show vertically | `badge_card_direction` | CÓ SẴN | |
| Show sold out badge | `badge_soldout_show` | CÓ SẴN | |
| Discount badge, Percentage/Saving | `badge_sale_show`, `badge_sale_type` | CÓ SẴN / KHÁC NGHĨA | text/percentage/amount |
| Show quick buy | `card_quick_add_show` | CÓ SẴN | |
| Show size selector | không | THIẾU | U8 |
| Quick view (`card_quick_view_*`), quick add icon (`card_quick_add_icon`) | có | CÓ SẴN | ảnh dùng nút chữ, không icon; chờ bàn luận |
THIẾU: 9 dòng (4 đã quyết thêm, 5 chưa quyết: Style, Info position, Tight, rating-if-none/rating-as, size selector). Có sẵn nhưng ảnh không thấy: `card_show_price`, `card_show_compare_price`, `card_swatches_max`, `card_swatch_width/shape/rounded`, `badge_card_size`.

## 11. Tương phản (WCAG, Node; màu ước từ ảnh, không đo pixel)
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Tiêu đề/rating #222 / #EAEAEC | 13,24 | 4.5 | Đạt |
| Giá #777 / #EAEAEC | 3,73 | 4.5 | TRƯỢT (#6B6B6B: 4,44 vẫn trượt) |
| Sao #EBD3A8 / #EAEAEC | 1,21 | 3 | TRƯỢT (có "(0.0)" chữ) |
| Chữ nút #222 / #F6F7FB | 14,86 | 4.5 | Đạt |
| Nút #F6F7FB / ảnh #EFF0F4 | 1,06 | 3 | TRƯỢT (ảnh #C9C9C9: 1,55) |
| Swatch trắng / #EFF0F4 | 1,14 | 3 | TRƯỢT |
| Swatch nâu #A0522D / #EFF0F4 | 4,93 | 3 | Đạt |
| Pause icon trắng / #555 | 7,46 | 3 | Đạt |
| Nền pause #555 / ảnh #D8D8D8 | 5,23 | 3 | Đạt |
| Mũi tên trắng / ảnh #D8D8D8 | 1,43 | 3 | TRƯỢT |
Trượt: 5 cặp. Vùng chạm: nút ~44 đạt; swatch ~16-20 TRƯỢT 24x24; mũi tên chưa rõ; pause ~32 đạt. Focus: không có trong ảnh.

## 12. Rủi ro hiệu năng
Ảnh 2 gấp đôi ảnh mỗi thẻ; quick view nạp biến thể; tiêu đề không giới hạn dòng làm chiều cao hàng nhảy; cần tỉ lệ cố định tránh CLS.

## 13. Chưa ánh xạ (3)
1. Màu sao ~#EBD3A8. 2. Icon mũi tên/pause trắng cố định trên ảnh. 3. Nền pause ~#555 bán trong suốt.

## 14. Câu hỏi (mặc định kèm theo)
**Cho designer**
- D1. Scheme thật của card (nền ~#EFF0F4/#EAEAEC)? MĐ: scheme-1, đo lại pixel.
- D2. Mobile: số cột, nút có luôn hiện? MĐ: 2 cột, nút luôn hiện.
- D3. Focus, đang thêm, lỗi, sale, sold out, không ảnh 2? MĐ: focus toàn cục; đang thêm = disabled + `aria-live`; badge token có sẵn.
- D4. Điều khiển 04 hiện khi nào, ở ảnh nào? MĐ: hover/focus-within và > 2 ảnh.
- D5. Viền nút/swatch trắng, màu giá và sao đạt tương phản? MĐ: viền `--stf-input-border`, giá `--stf-scheme-text`, sao đậm hơn.

**Cho người dùng**
- U1. Không có ảnh 2: MĐ giữ ảnh 1.
- U2. Cảm ứng: MĐ bỏ hover, nút luôn hiện (`hover: hover`).
- U3. "Style: Subheading": MĐ bỏ, dùng `type_card_title_*`.
- U4. Info "Inside image": MĐ chỉ Outside.
- U5. Giá khi khác biến thể: MĐ giữ `card_show_price_range` checkbox, "from <min>".
- U6. "Tight swatches": MĐ không thêm.
- U7. "Show if no reviews"/"rating as": MĐ không thêm; ẩn rating khi không có đánh giá (không nội dung giả).
- U8. Size selector: MĐ không thêm (đưa vào quick view).
- U9. `card_quick_view_*`, `card_quick_add_icon`: MĐ modal như ảnh 03, không icon.
- Đã quyết: thêm `card_secondary_image_hover`, `card_show_vendor`, `card_title_max_lines`, `card_show_rating`; mở rộng `card_swatch_position`.
