# Spec: pre-order-product (mã tạm PRD-17; dự kiến 17a gallery+zoom, 17b product info+variant picker, 17c buy button, 17d related products)

Ngày: 2026-12-12. Người viết: figma-spec-analyst. Chỉ ghi sự thật của thiết kế và câu hỏi mơ hồ; không có giải pháp kỹ thuật, không có AC.

## 1. Tổng quan và nguồn ảnh

Nguồn KHÔNG phải Figma: 10 ảnh chụp màn hình (đọc bằng Read) trong `C:/Users/Le Dung/Desktop/sources/`. Đây là ảnh chụp TRÌNH SOẠN THẢO THEME của một theme tham chiếu (thanh trên ghi "Updated copy of Snow", cửa hàng "Store default", template "pre-order"; tên cửa hàng DEV-SOMEHOW): màn hình xem trước nằm giữa, cột cây section bên trái, bảng setting bên phải. Vì vậy số đo của vùng xem trước là ước lượng từ ảnh; vùng xem trước rộng ≈ 1294 px (x 300..1594) trong ảnh 1914 px, nên số "ước lượng từ ảnh (px)" bên dưới giả định 1 điểm ảnh = 1 CSS px (câu hỏi Q1). Màu lấy bằng cách đọc điểm ảnh (RGB thật của ảnh, sai số nén nhỏ; chữ nhỏ bị anti-alias nên màu chữ là điểm tối nhất tìm được).

QUAN TRỌNG: KHÔNG ảnh nào cho thấy trạng thái pre-order (không nhãn "Pre-order", không ngày giao dự kiến, không badge, không đổi chữ nút). Sản phẩm trong ảnh là hàng có sẵn (nút "ADD TO CART" và "BUY IT NOW"). "pre-order" chỉ là tên template/theme trong thanh editor. Xem mục 5 và Q1 của mục 12.

| Mã | File | Kích thước ảnh (px) | Nội dung | Thuộc nhóm |
|---|---|---|---|---|
| P01 | pre-order-01.png | 1914x854 | Trang sản phẩm desktop (editor): gallery carousel + thumbnails, vendor, tiêu đề, giá, picker màu và size, số lượng, 2 nút mua; bảng setting "Product page" bên phải (nửa trên) | 17a, 17b, 17c |
| P02 | pre-order-02.png | 293x797 | Bảng setting "Product page" với dropdown "Desktop media layout" mở (4 lựa chọn) | 17a |
| P03 | pre-order-03.png | 288x791 | Cùng bảng, dropdown "Desktop carousel controls" mở (5 lựa chọn) | 17a |
| P04 | pre-order-04.png | 277x777 | Cùng bảng, dropdown "Mobile controls" mở (5 lựa chọn) | 17a |
| P05 | pre-order-05-zoom.png | 1604x899 | Như P01 nhưng con trỏ ở nút zoom: hiện nhãn "ZOOM" cạnh dấu "+"; không có bảng setting | 17a |
| P06 | pre-order-06-zoom.png | 1303x886 | Zoom mở: toàn màn hình nền trắng, ảnh người mẫu ở giữa (bị cắt trên dưới), nút đóng, nút trước, nút sau | 17a |
| P07 | pre-order-Buy button setting.png | 1901x835 | Block "Buy buttons" được chọn; bảng setting của block | 17c |
| P08 | pre-order-variant picker setting.png | 1912x817 | Block "Variant picker" được chọn; bảng setting của block | 17b |
| P09 | pre-order-Related products.png | 1913x785 | Section "Related products" 4 thẻ; thẻ thứ 3 ở trạng thái hover ("CHOOSE OPTIONS"); bảng setting section | 17d |
| P10 | pre-order-Related products_setting header.png | 1908x872 | Block con "Section header" của Related products được chọn; bảng setting block; thẻ thứ 2 ở hover; chân trang "trust icons" lộ phần trên | 17d |

Không có ảnh MOBILE nào (S1): xem Q2. Nơi dùng: template trang sản phẩm (`product`), thứ tự khối trong cây section (P01 cột trái): Vendor, Title, Badges, Price, Rating, Payment installments, Separator, Description, Variant picker, Buy buttons; sau đó section Related products (có block con Section header). Trong P01 chỉ thấy hiển thị: vendor, title, price, separator (đường kẻ), variant picker, buy buttons (Badges, Rating, Payment installments, Description không hiện trong ảnh, có thể vì rỗng hoặc ẩn; Q3).

Phần chung quanh (header trang có "MENU", logo DEV-SOMEHOW, bộ chọn tiền tệ "USD $", icon tài khoản/tìm kiếm/giỏ; chân trang trust icons) đã có spec riêng (`site-header.md`, `trust-icons.md`), ngoài phạm vi spec này.

## 2. Cấu trúc và thứ tự đọc

### 2.1 Vùng gallery (17a) [P01, P05, P06]
Thứ tự: khung media (ảnh hiện tại) rồi dải thumbnails rồi nút zoom.
- Khung media: nền #EFF1F5 (239,241,245), góc vuông, ước lượng x 330..910 (580 rộng), y 117..811 (694 cao), tức 580x694 (tỷ lệ ≈ 0.836, gồm cả dải thumbnails nằm BÊN TRONG khung, không phải riêng bên dưới). Ảnh sản phẩm (nền trắng/packshot) đặt giữa, không phủ kín khung (ảnh người mẫu trong P06 thì phủ khung zoom).
- Thumbnails: 5 ô dọc chân khung, mỗi ô ≈ 58x72 (tỷ lệ ≈ 4:5), cách nhau ≈ 8, bắt đầu cách mép trái khung ≈ 28 và nằm đè lên đáy ảnh (đúng với setting "Thumbnails (over)"). Ô đang chọn có gạch chân đậm #181A1E ≈ 2px dưới ô (ước lượng), các ô khác không gạch.
- Nút zoom: ở góc phải dưới khung, glyph "+" nét mảnh ≈ 17 px, cách mép phải ≈ 48, cách đáy ≈ 47 [P01]. Khi con trỏ vào: hiện thêm nhãn chữ IN HOA "ZOOM" bên phải dấu "+" [P05].
- Mũi tên ở giữa ảnh [P07]: vòng tròn sáng ≈ 46 chứa mũi tên phải, nằm giữa ảnh (x ≈ 637, y ≈ 311), chỉ thấy ở P07 (con trỏ đang ở vùng ảnh). Không rõ là nút điều hướng hay con trỏ tùy biến (Q4).
- Không thấy trong ảnh: số trang, chấm, vạch ("Lines", "Dots", "Numbers") vì layout hiện dùng thumbnails.

### 2.2 Zoom mở [P06]
Toàn màn hình nền trắng (255,255,255). Ảnh người mẫu căn giữa, rộng ≈ 711 (x 297..1008 trong 1303), cao hơn khung nhìn (bị cắt cả trên lẫn dưới: ảnh đã phóng, vì "Max zoom level 3"). Ba nút tròn:
- Đóng: tròn ≈ 48, nền #EDEDED, glyph "x" mảnh, ở góc trên phải (x 1225..1273, y 27..75).
- Trước: tròn ≈ 48, nền #EDEDED (237), mũi tên trái mảnh, giữa chiều cao bên trái (x 36..84, y 420..468).
- Sau: tròn ≈ 58, nền #1C1C1C (28), mũi tên phải màu #C7C7C7 (199), giữa chiều cao bên phải (x 1216..1274, y 415..473). Lớn hơn và tối hơn nút trước: nhiều khả năng là trạng thái hover/focus/active của nút này (Q5).
Không thấy: thanh thumbnails, số trang, nền mờ phủ trang, chú thích. Không rõ cách zoom (phóng bằng click, kéo để di chuyển?) Q6.

### 2.3 Vùng thông tin (17b) [P01]
Cột phải x 1000..1520 (520 rộng), căn trái (setting "Text alignment" = trái). Thứ tự dọc (y trong P01):
1. Vendor "DEV-SOMEHOW": IN HOA, ≈ 12 px, màu xám #74767A (y ≈ 144).
2. Title "FLORAL HALTERNECK MIDI DRESS": IN HOA, phông đậm hẹp, ≈ 40..44 px, xuống 2 dòng với khoảng cách dòng ≈ 38 px (nhỏ hơn cỡ chữ: line-height < 1), letter-spacing âm ≈ -0.03em; màu #181A1E (y 165..242).
3. Giá "2.300.000đ": ≈ 20 px, màu chữ, không giá gạch, không badge (y ≈ 261).
4. Đường kẻ ngang 1 px màu #E6E8EC suốt 520 (y ≈ 300).
5. Variant picker (xem 2.4) từ y ≈ 331 đến ≈ 516.
6. Buy buttons (xem 2.5) từ y ≈ 544 đến ≈ 642.
Khoảng cách: giá đến đường kẻ ≈ 30..40; đường kẻ đến "COLOR:" ≈ 31..36; "SIZE" hàng cuối đến hàng số lượng ≈ 28; số lượng đến BUY IT NOW ≈ 8.

### 2.4 Variant picker [P01, P08]
- Nhóm "COLOR": nhãn "COLOR:" (xám #74767A, IN HOA ≈ 12 px, letter-spacing rộng) + giá trị đang chọn "BROWN & ORANGE FLORAL" (màu chữ #181A1E). Dưới là 1 swatch hình chữ nhật ngang (ảnh vải) ≈ 64x24, gạch chân đậm ≈ 2px khi đang chọn. Chỉ có 1 màu trong ảnh.
- Nhóm "SIZE": nhãn "SIZE:" + giá trị "2XL". Các nút vuông (block selector, kiểu Outline): 2XL, XL, L, M, S, XS, XXS, 3XL (8 giá trị), mỗi nút ≈ 64x36, cách nhau ≈ 12 ngang và dọc; 7 nút một hàng (7x64 + 6x12 = 520 = bề rộng cột), nút thứ 8 (3XL) xuống hàng 2 ở trái.
- Nút đang chọn (2XL): viền đậm #181A1E ≈ 2px, chữ #181A1E.
- Nút không chọn: viền 1px rất nhạt #E6E8EC, chữ xám #686A6E ≈ 13 px, nền trùng nền trang.
- Nút không khả dụng "M": chữ nhạt #7B7D81 có gạch ngang giữa chữ [P01]; viền như nút không chọn.
- Không thấy: link/nút "Size chart" (dù setting "Size chart page" có), ảnh biến thể trong nút (setting "Show variant image for options" để trống), dropdown.
- P08: khi block được chọn trong editor, vùng picker được khung viền xanh và nhãn "Variant picker" (đây là phần của editor, không thuộc thiết kế).

### 2.5 Buy buttons [P01, P07]
- Hàng 1: ô số lượng (stepper) ≈ 120x45: viền 1px #181A1E, nền trùng nền trang, "−" xám nhạt (đang ở mức tối thiểu 1, trông vô hiệu), "1" giữa, "+" đậm; kế bên nút "ADD TO CART" ≈ 391x45 (x 1129..1520), nền #181A1E, chữ IN HOA ≈ 12..13 px màu #F7F9FD, đậm vừa, căn giữa. Khoảng cách giữa ô số lượng và nút ≈ 9 (ước lượng 8).
- Hàng 2: nút "BUY IT NOW" ≈ 520x45 (x 1000..1520), cách hàng 1 ≈ 8, cùng nền và chữ với "ADD TO CART".
- Góc vuông cả ba. Không thấy: nút thanh toán động (PayPal/Apple Pay) dù "Show dynamic checkout button" bật (ở đây "BUY IT NOW" có thể chính là nút đó; Q7), form quà tặng, "Pre-order" hoặc "Sold out" cho nút.
- P07: block được chọn thì khung viền xanh bao cả 2 hàng; một dải trắng 8 px giữa 2 hàng nút nhìn thấy (là khoảng cách).

### 2.6 Related products (17d) [P09, P10]
- Section nền #EFF1F5 (239,241,245) kể cả vùng quanh (P09 secbg = 239,241,245), có tiêu đề section ở trên: "RELATED PRODUCTS" IN HOA, ≈ 40 px, đậm hẹp như title sản phẩm, căn trái ở x ≈ 332, màu #181A1E (từ block con Section header, "Heading" richtext).
- Lưới 4 cột x 311..1584 (≈ 1273): mỗi thẻ ≈ 309 rộng, khoảng hở ≈ 12; ảnh ≈ 309x386 (4:5); vùng thông tin ≈ 309x80 dưới ảnh, nền #EAEBEE (234,235,238), tối hơn ảnh một chút (theo setting "Stack products" bật, thẻ có hai vùng nền liền nhau).
- Vùng thông tin căn trái: tiêu đề IN HOA ≈ 12 px màu #181A1E ("QA OVER 250 VARIANTS"), giá "50đ" xám #6C6E71, hàng đánh giá 5 sao màu be (232,208,170) + "(0.0)" màu chữ.
- Swatch màu: các chấm tròn ≈ 20 chồng nhau ở góc phải trên của ảnh, chấm cuối là viên thuốc "+22" nền xám nhạt (thẻ 1: 4 chấm + "+22"; thẻ 2: 2 chấm; thẻ 3: 2 chấm; thẻ 4: không có).
- Hover thẻ [P09 thẻ 3, P10 thẻ 2]: hiện nút "CHOOSE OPTIONS" nền #F7F9FD chữ #181A1E IN HOA, ≈ 278x44, nằm đáy ảnh với lề ngang ≈ 16 và lề đáy ≈ 16; ảnh đổi sang ảnh thứ hai (P10: thẻ 2 thành ảnh người mẫu; P09: thẻ 3 là ảnh người mẫu). Đây là kiểu thẻ hiện tại (trước thiết kế PRD-08c `product-card-hover.md`), không có icon quick view, không có lưới size, không có vạch vùng ảnh (Q8).
- Dòng/nút "view all": setting bật nhưng KHÔNG thấy trong ảnh (Q9).

## 3. Bố cục và responsive

Chỉ có desktop. Không có ảnh mobile (Q2).
- Hai cột trang sản phẩm: media ≈ 47% (580/1234, khớp setting "Product media width (desktop)" = 47%), khoảng hở giữa cột ≈ 90, cột thông tin ≈ 520. Lề trái trang ≈ 30 (x 330 so với mép 300).
- Cột thông tin cao ≈ 520 so với media ≈ 694: nội dung ngắn hơn media; không rõ cột thông tin có dính khi cuộn (sticky) không (Q10).
- Thanh "sticky add to cart" bật trong setting nhưng không có hình (Q11).
- "Add spacing between header" bật: khoảng cách giữa header và nội dung ≈ 8..10 (phần trên cùng ảnh P01).
- Điểm gãy, hành vi khi nội dung dài (tiêu đề > 2 dòng, > 8 size, nhiều màu): không có hình; xem Q12.
- Lưới Related: 4 cột desktop (setting "Products per row (desktop)" = 4), mobile 1 (setting "(mobile)" = 1); số thẻ 4 (setting "Dynamic recommendations count" = 4).
- Tỷ lệ ảnh: thẻ liên quan 4:5 (309x386 = 0.80); thumbnails ≈ 4:5 (58x72 = 0.806); khung media 580x694 ≈ 0.836 (không phải tỷ lệ ảnh; ảnh bên trong theo ảnh gốc, Q13).

## 4. Ánh xạ token

Đã đọc `docs/design-system/token-map.csv` (934 dòng, cột `bien_codebase`/`gia_tri_codebase`) và đối chiếu `assets/base.css`. Màu scheme mặc định của repo: scheme-1 nền #FFFFFF, nền phụ #F9F9F9, chữ #111111, chữ phụ #646464, border rgba(17,17,17,0.1); scheme-2 nền #111111, chữ #FFFFFF. Các màu đo được từ ảnh (theme tham chiếu có palette riêng hơi xanh lam) KHÔNG trùng giá trị token mặc định nào, nên ghi "Chưa ánh xạ" kèm role gần nhất, không làm tròn.

| Thuộc tính | Giá trị ảnh (ước lượng) | Token / vai trò | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền trang | #F7F9FD (247,249,253) | CHƯA ÁNH XẠ (CM1); role `--stf-scheme-bg` (#FFFFFF) | động toàn cục (scheme) | |
| Nền khung media, section Related | #EFF1F5 (239,241,245) | CHƯA ÁNH XẠ (CM2); role `--stf-scheme-bg-secondary` (#F9F9F9) | động toàn cục | cùng giá trị cho thẻ Related |
| Nền vùng thông tin thẻ Related | #EAEBEE (234,235,238) | CHƯA ÁNH XẠ (CM3) | động theo setting (Stack products) | |
| Chữ chính, nền nút mua, viền ô chọn, gạch chân | #181A1E (24,26,30) | CHƯA ÁNH XẠ (CM4); roles `--stf-scheme-text` (#111111), `--stf-button-primary-bg` (#111111) | động toàn cục | |
| Chữ trên nút mua | #F7F9FD | CHƯA ÁNH XẠ (CM5); role `--stf-button-primary-text` (#FFFFFF) | động toàn cục | trùng giá trị nền trang |
| Chữ phụ (vendor, nhãn COLOR/SIZE) | #74767A (116,118,122) | CHƯA ÁNH XẠ (CM6); role `--stf-scheme-text-secondary` (#646464) | động toàn cục | |
| Chữ size không chọn | #686A6E (104,106,110) | CHƯA ÁNH XẠ (CM7) | | gần CM6 |
| Chữ size hết hàng | #7B7D81 (123,125,129) + gạch ngang | CHƯA ÁNH XẠ (CM8) | | |
| Giá thẻ Related | #6C6E71 (108,110,113) | CHƯA ÁNH XẠ (CM9) | | |
| Sao đánh giá | #E8D0AA (232,208,170) | CHƯA ÁNH XẠ (CM10); role `--stf-scheme-*` rating (scheme field `rating` #111111, không tìm thấy tên biến trong token-map) | động toàn cục | màu be, không phải màu chữ |
| Viền ô size không chọn, đường kẻ ngang | #E6E8EC (230,232,236) | CHƯA ÁNH XẠ (CM11); role `--stf-scheme-border` (rgba(17,17,17,0.1)) | động toàn cục | |
| "−" vô hiệu trong stepper | #B9BBBF (185,187,191) | CHƯA ÁNH XẠ (CM12) | | |
| Nút zoom: nền | #EDEDED (237,237,237) (close, prev); #1C1C1C (28,28,28) (next) | CHƯA ÁNH XẠ (CM13, CM14) | | nền trắng 255 của lớp zoom |
| Glyph nút trước/đóng/sau | #2A2A2A, #161616, #C7C7C7 | CHƯA ÁNH XẠ (CM15) | | |
| Nền nút "CHOOSE OPTIONS" | #F7F9FD | CHƯA ÁNH XẠ (trùng CM1) | | giống nền trang |
| Khoảng cách 8, 12, 16, 24, 32, 48 | các khoảng ước lượng ở mục 2 | `--stf-space-8`, `-12`, `-16`, `-24`, `-32`, `-48` | tĩnh riêng block | số 9 (stepper-nút) coi là 8 (Q1); 28, 30, 36, 90, 47 xem Chưa ánh xạ CM17 |
| Cao nút mua, ô số lượng | ≈ 45 | `--stf-size-44` (2.75rem) / `--stf-size-48`; setting toàn cục `button_input_height` (lg 44, xl 48) | tĩnh riêng block hoặc động toàn cục | 45 nằm giữa 44 và 48 (Q14) |
| Nút size | ≈ 64x36 | `--stf-size-64`, `--stf-size-36` | tĩnh riêng block | |
| Swatch màu | ≈ 64x24 | `--stf-size-64`, `--stf-size-24` | tĩnh riêng block | |
| Thumbnail | ≈ 58x72 | CHƯA ÁNH XẠ (CM16); gần `--stf-size-56` x `--stf-size-72` (72 không có trong bảng size) | tĩnh riêng block | |
| Nút zoom (đóng, trước) / (sau) | ≈ 48 / ≈ 58 | `--stf-size-48`; 58 CHƯA ÁNH XẠ (gần `--stf-size-56`/`-60`) | tĩnh riêng block | |
| Độ dày viền | 1px; 2px (chọn, gạch chân) | `--stf-border-thin`; `--stf-border-bold` | tĩnh riêng block | |
| Bo góc | 0 (nút, ô, thẻ, khung media, thumbnail); tròn 100% (nút zoom, chấm swatch) | thô `0`; `--stf-radius-full` | | theo setting `radius_buttons` / `radius_inputs` / `radius_product_cards` (theme tham chiếu đang "square") |
| Đổ bóng | không có | không dùng | | |
| Chữ title | IN HOA, ≈ 40..44, lh ≈ 38, ls âm | `--stf-fs-6xl` (34 mobile/44 desktop) gần nhất; lh và ls CHƯA ÁNH XẠ (CM18) | preset chữ 1..4 (heading) | line-height < cỡ chữ không khớp `--stf-lh-6xl` (52) |
| Chữ giá | ≈ 20 | `--stf-fs-2xl` (18/20) | preset chữ | |
| Chữ nhãn, vendor, nút | ≈ 12..13, IN HOA | `--stf-fs-md` (12/13), `--stf-lh-md` | preset chữ | ls rộng ≈ 0.05em: `--stf-ls-wider-*` không chốt được (CM18) |
| Chữ size | ≈ 13 | `--stf-fs-md` / `--stf-fs-lg` (13/14) | preset chữ | |
| Heading Related | ≈ 40, IN HOA | `--stf-fs-6xl` gần nhất | preset chữ | setting block "Heading size" = Large |
| Thời lượng/easing (hiện nhãn ZOOM, chuyển ảnh, mở zoom) | không có trong ảnh | `--stf-duration-base` (0.3s) và `--stf-ease-out` có trong `base.css:181-182` nhưng KHÔNG có trong token-map | | ảnh không nói (CM19) |

Chưa ánh xạ: 19 mục (CM1..CM19; CM17 = các khoảng 28/30/36/47/90 và lề trang 30 không có token đúng số, `--stf-space-28`, `-36`, `-100` có trong bảng nhưng 30, 47, 90 thì không).

Setting liên quan đã có (chỉ liệt kê): `button_input_height`, `radius_buttons`, `radius_inputs`, `radius_product_cards`, `radius_blocks`, `card_color_scheme`, `card_swatch_width`, `card_swatch_shape`, `card_swatch_rounded`, `card_image_ratio`, `card_quick_add_*`, `card_quick_view_*`, `page_width`, `type_heading_uppercase`, `drawer_color_scheme`, `modal_color_scheme`, `badge_preorder_show`, `badge_preorder_bg`, `badge_preorder_text` (xem mục 9).

## 5. Trạng thái

Cột "Hình": có hình hay không. "Chưa có" nghĩa là 10 ảnh không minh họa và cần designer.

| Thành phần | Trạng thái | Mô tả đã biết | Hình |
|---|---|---|---|
| Sản phẩm (cả trang) | Có hàng (bình thường) | như mục 2 | P01 |
| Sản phẩm | PRE-ORDER | không có hình nào: chữ nút, nhãn, ngày dự kiến, badge, cảnh báo hết hàng-đặt-trước | chưa có (Q1) |
| Sản phẩm | Hết hàng cả sản phẩm | không có | chưa có |
| Sản phẩm | Không có ảnh / 1 ảnh | không có (thumbnails khi 1 ảnh, zoom khi 1 ảnh) | chưa có |
| Gallery | Mặc định | ảnh 1, thumbnail 1 có gạch chân | P01 |
| Gallery | Đổi ảnh (chọn thumbnail khác) | không có hình (hiệu ứng chuyển cũng không) | chưa có |
| Thumbnail | hover, focus-visible, active, disabled | không có hình | chưa có |
| Nút zoom | Nghỉ ("+" nét mảnh) | P01 | P01 |
| Nút zoom | Hover (hiện chữ "ZOOM") | P05 | P05 |
| Nút zoom | focus-visible | không có | chưa có |
| Zoom | Đóng | khung media bình thường | P01 |
| Zoom | Mở | nền trắng toàn màn hình, 3 nút | P06 |
| Zoom | Trước/Sau nút: nghỉ (sáng, 48) vs hover/focus? (tối, 58) | chỉ thấy khung nút sau tối to, nút trước sáng nhỏ | P06 (mơ hồ, Q5) |
| Zoom | Nút trước khi ở ảnh đầu / nút sau khi ở ảnh cuối | không có (ẩn, vô hiệu?) | chưa có |
| Zoom | Đang phóng ở mức 3 so với mức 1 (di chuyển) | ảnh bị cắt, không có chỉ báo | P06 (suy ra), Q6 |
| Zoom | focus-visible các nút, đóng bằng Esc, giữ/phục hồi focus | không có | chưa có |
| Zoom | Ảnh video / mô hình 3D | setting nói "Zoom won't show video or 3D models"; không có hình | chưa có |
| Picker màu | Nghỉ / đang chọn (gạch chân 2px) | swatch ảnh vải có gạch chân | P01 |
| Picker màu | hover, focus-visible, không khả dụng | không có | chưa có |
| Ô size | Nghỉ, đang chọn (viền 2px đậm), không khả dụng (gạch ngang + chữ nhạt) | đủ 3 trong P01 | P01 |
| Ô size | hover, focus-visible, disabled bàn phím | không có | chưa có |
| Ô size | Kiểu "Fill" (đã chọn nền đặc) / "Dropdown" | chỉ có tên trong setting P08, không hình | chưa có |
| Picker | Swatch "Small" vs "Large" | P08 setting "Large" đang chọn, không có hình "Small" | P08 |
| Picker | "Hide sold out variants" bật | không có | chưa có |
| Picker | "Separate options by border" bật | không có | chưa có |
| Picker | Có Size chart | không có link trong hình | chưa có |
| Số lượng | Nghỉ (1, "−" nhạt vô hiệu) | P01 | P01 |
| Số lượng | hover, focus, giá trị > 1, tối đa theo tồn kho | không có | chưa có |
| ADD TO CART | Nghỉ | nền đặc tối, chữ sáng | P01 |
| ADD TO CART | hover, focus-visible, active | không có (scheme có `button_primary_bg_hover` #202020) | chưa có |
| ADD TO CART | Đang thêm (loading), thành công, lỗi (hết tồn), disabled (chưa chọn đủ option, hết hàng) | không có | chưa có |
| BUY IT NOW | Nghỉ | | P01 |
| BUY IT NOW | hover/focus/disabled/loading | không có | chưa có |
| Thanh sticky add to cart | Hiện khi cuộn | không có hình (setting bật) | chưa có |
| Related | Nghỉ (4 thẻ) | P09 thẻ 1,2,4 | P09, P10 |
| Related | Hover thẻ ("CHOOSE OPTIONS", ảnh 2) | P09 thẻ 3, P10 thẻ 2 | P09, P10 |
| Related | focus-visible thẻ, rỗng (không có gợi ý), đang tải, thẻ hết hàng | không có | chưa có |
| Related | "View all" | không có | chưa có |
| Editor | khung xanh, nhãn block, thanh "Ask for changes" | thuộc editor, bỏ qua | P07, P08 |

## 6. Chuyển động

Ảnh tĩnh nên KHÔNG có thông tin về thời lượng, easing, kích hoạt. Chỉ quan sát được kết quả cuối:
- Nhãn "ZOOM" xuất hiện khi hover nút zoom (P05): thuộc tính chưa biết (opacity? width? gây layout nếu "ZOOM" làm nút rộng ra; chưa kiểm).
- Mở/đóng zoom, đổi ảnh trước/sau, chuyển thumbnail, phóng 1x tới 3x: không có hình chuyển tiếp.
- Setting "Enable media autoplay" tắt, "Enable video looping" bật: chỉ áp dụng cho video; không có video trong ảnh.
- Reduced-motion: không nói. Gắn cờ: nếu nhãn ZOOM mở rộng bằng width thì gây layout; nếu phóng bằng thay đổi kích thước thay vì transform thì gây layout (không xác định, Q6).

## 7. Tài nguyên

- Ảnh: gallery 5 ảnh (ảnh 1 packshot nền trắng, ảnh 2..5 người mẫu); thumbnails 4:5. Ứng viên LCP: ảnh 1 của gallery (khung 580x694, lớn nhất đầu trang trên desktop).
- Icon (SVG), người dùng tự xuất vào `docs/specs/pre-order-product/assets/` (thư mục chưa có, không có file nào để kiểm). Bảng tên đề xuất (không có node-id vì không có Figma):

| Tên file | Khung ước lượng | Dùng ở |
|---|---|---|
| `plus.svg` | ≈ 17px, nét mảnh | nút zoom (nghỉ); cũng dùng cho "+" của stepper (≈ 10px) nếu cùng nét |
| `minus.svg` | ≈ 10px | stepper "−" |
| `close.svg` | ≈ 16px | nút đóng zoom |
| `arrow-left.svg`, `arrow-right.svg` | ≈ 16px | nút trước/sau của zoom và (nếu) mũi tên giữa ảnh |
| `star.svg` | ≈ 14px | đánh giá sao thẻ Related (có thể đã có) |

Kiểm repo: `assets/` đã có `snippets/icon.liquid` (đọc `assets/<name>.svg`); tên cụ thể các SVG chưa đối chiếu (không có trong phạm vi).
- Font: DM Sans (body) và Instrument Sans (heading) là giá trị mặc định của repo; title ảnh trông là phông đậm hẹp, không chắc là hai font đó (Q15). Weight: title/nút đậm vừa; nhãn thường. IN HOA ở vendor, title, nhãn, nút, tên thẻ.

## 8. Nội dung và i18n

Chuỗi cần dịch (thấy trong ảnh hoặc suy ra từ setting): "COLOR:", "SIZE:" (tên option do merchant đặt, đang là "Color"/"Size"), "ADD TO CART", "BUY IT NOW", số lượng ("−", "+", nhãn cho trình đọc), "ZOOM", nhãn aria cho nút đóng/trước/sau, nhãn aria thumbnails, "RELATED PRODUCTS" (nội dung merchant sửa được, mặc định dịch), "CHOOSE OPTIONS", "(0.0)" (đánh giá), "+22" (số màu còn lại), "Size chart" (setting có, không hiện), trạng thái "sold out"/"unavailable" cho ô size (ngoài gạch phải có chữ cho trình đọc), thông báo thêm giỏ/lỗi (không có hình).
Độ dài: title tối đa 2 dòng trong ảnh (cột 520); chưa có hình cho 3+ dòng. Nhãn size ≤ 3 ký tự; tên size dài ("One size") chưa có hình (Q12).
Nội dung merchant nhập: title, mô tả (block Description), tên option và giá trị, heading/subheading/content/button text/link của Section header, ảnh/video gallery.
RTL: không nói (Q16).

## 9. Setting đề xuất cho merchant (phân loại sự thật; không quyết)

Đối chiếu `docs/design-system/theme-settings.csv` (162 dòng, cũ so với repo: thiếu `type_*` nhiều id, `card_*` có) và `config/settings_schema.json` (grep id). Nhãn phân loại: "đã có toàn cục (id)" / "biểu diễn được bằng color scheme (trường scheme)" / "chưa có toàn cục". Không có id nào trong schema chứa `sticky`, `zoom`, `gallery`, `carousel`, `media_width`, `variant`, `size_chart`, `related` ngoài `collection_recommendations`/`product_recommendations` (cart rỗng, không liên quan).

### 9.1 Buy buttons [P07]

| Tên trên ảnh | Kiểu | Giá trị trong ảnh | Đối chiếu |
|---|---|---|---|
| Show dynamic checkout button | toggle | bật | gần nghĩa `cart_accelerated_checkout` (checkbox, mặc định true) nhưng phạm vi là giỏ hàng, không phải trang sản phẩm: chưa có toàn cục cho PDP |
| Show recipient information form for gift cards | toggle | bật | chưa có toàn cục |
| Show quantity selector | toggle | bật | chưa có toàn cục |
| Add spacing around selector | toggle | bật (info: khi nút bo tròn luôn thêm khoảng cách) | chưa có toàn cục (liên quan `radius_buttons`) |
| Button style | segmented Outline / Solid | Solid | chưa có toàn cục; màu biểu diễn được bằng color scheme: Solid = `button_primary_*`, Outline = `button_secondary_*` (scheme có secondary text, text hover, bg hover; không có secondary border/bg) |
| Add to cart background | chọn màu ("Select") | chưa chọn | biểu diễn được bằng color scheme: `color_schemes.button_primary_bg` (scheme áp cho block) |
| Add to cart color | chọn màu | chưa chọn | `color_schemes.button_primary_text` |
| Buy now button background | chọn màu | chưa chọn | `color_schemes.button_primary_bg` (hoặc secondary) |
| Buy now button color | chọn màu | chưa chọn | `color_schemes.button_primary_text` (hoặc secondary) |

Ghi chú: 4 ô "Select" ở P07 dùng bộ chọn màu theo biến của theme tham chiếu (không phải ô hex); trong ảnh cả hai nút cùng màu (nền #181A1E, chữ #F7F9FD) và ô chọn trống, tức màu đến từ mặc định/scheme (Q17).

### 9.2 Variant picker [P08]

| Tên trên ảnh | Kiểu | Giá trị | Đối chiếu |
|---|---|---|---|
| Hide sold out variants | toggle | tắt | chưa có toàn cục |
| Separate options by border | toggle | tắt | chưa có toàn cục (màu viền: `color_schemes.border`) |
| Selector style | segmented Block / Dropdown | Block | chưa có toàn cục |
| Swatch selector style | select (giá trị "Swatch"; info: "Color swatch shape can be configured in global theme settings") | Swatch | đã có toàn cục MỘT PHẦN cho thẻ sản phẩm: `card_swatch_shape` (circle/square/portrait/landscape), `card_swatch_rounded`; phạm vi hiện là thẻ, chưa nối cho PDP (Q18) |
| Swatch selector size | segmented Small / Large | Large | chưa có toàn cục cho PDP; gần `card_swatch_width` (xs..xl, cho thẻ); `facet-filters` có tham số `swatch_size` small/large (snippet, không phải setting) |
| Block selector style | segmented Outline / Fill | Outline | chưa có toàn cục (kiểu); màu: viền/nền/chữ biểu diễn được bằng `color_schemes.input_border`, `input_bg`, `input_text`, `text` |
| Show variant image for options | text (danh sách tên option, phân cách bằng dấu phẩy) | để trống | chưa có toàn cục (là nhu cầu theo sản phẩm/instance) |
| Size chart page | page picker | chưa chọn | chưa có toàn cục (nội dung merchant, mỗi instance một trang) |

### 9.3 Related products: section [P09] và block Section header [P10]

| Tên trên ảnh | Kiểu | Giá trị | Đối chiếu |
|---|---|---|---|
| Color scheme | color_scheme (7 ô: 1 sáng chọn, 1 tối, 1 trong suốt/trống, xám sáng, vàng, xám đậm, nâu) | ô đầu (sáng) | biểu diễn được bằng color scheme (đây chính là picker scheme; scheme-1/2 của repo); toàn cục gần nghĩa: `card_color_scheme` (cho thẻ) |
| Stack products | toggle | bật | chưa có toàn cục (nghĩa chưa rõ, Q19) |
| Dynamic recommendations count | range | 4 | chưa có toàn cục |
| Products per row (mobile) | segmented 1 / 2 | 1 | chưa có toàn cục (main-collection đã có cột mobile ở section, không phải toàn cục; chưa đọc lại) |
| Products per row (desktop) | range | 4 | chưa có toàn cục |
| Show view all button | toggle | bật | chưa có toàn cục |
| Custom CSS | ô thu gọn | đóng | chưa có toàn cục (cần quyết có nên có; Q20) |
| Section header: Subheading | richtext | trống | nội dung merchant, không phải toàn cục; kiểu chữ: `type_subheading_*` đã có |
| Heading | richtext | "Related products" | nội dung merchant; kiểu chữ: `type_heading_*` đã có |
| Content | richtext (có chọn cỡ, danh sách) | trống | nội dung merchant |
| Button text | text | trống | nội dung merchant |
| Button link | url | trống | nội dung merchant |
| Button style | segmented Outline / Solid / Link | Outline | chưa có toàn cục (snippet `button` có `style` solid/outline/soft; `text-link` có sẵn); màu: `button_primary_*`/`button_secondary_*` |
| Text alignment | segmented trái/giữa/phải | trái | chưa có toàn cục (`card_content_alignment` chỉ cho thẻ: left/center) |
| Heading size | select | Large | chưa có toàn cục; cỡ chữ theo scale `--stf-fs-*` |
| Heading icon | select | None | chưa có toàn cục |
| Show scrolling heading | toggle | tắt | chưa có toàn cục |
| Visibility ("Visible if certain conditions are met") | điều kiện hiển thị block | có | tính năng của editor, không phải setting theme |

### 9.4 Setting cấp trang sản phẩm thấy ở P01..P04 (17a, và 17c "sticky")

| Tên trên ảnh | Kiểu | Giá trị | Đối chiếu |
|---|---|---|---|
| Allow transparent header | toggle | tắt (info: bỏ khoảng ngang, tránh nền bận) | chưa có toàn cục (có fixture `sections/qa-transparent-ready.liquid` trong repo, chưa đọc) |
| Add spacing between header | toggle | bật | chưa có toàn cục |
| Show sticky add to cart | toggle | bật | chưa có toàn cục |
| Product media width (desktop) | range % | 47 | chưa có toàn cục |
| Text alignment | segmented | trái | chưa có toàn cục |
| Desktop media layout | select: Grid, Grid 2x2, Grid 2x2 (first highlighted), Carousel [P02] | Carousel | chưa có toàn cục |
| Desktop carousel controls | select: Lines, Dots, Numbers, Thumbnails (under), Thumbnails (over) [P03] | Thumbnails (over) | chưa có toàn cục |
| Mobile controls | select: Lines, Dots, Numbers, Thumbnails, None [P04] | Lines | chưa có toàn cục |
| Enable media autoplay | toggle (info: video tự tắt tiếng) | tắt | chưa có toàn cục |
| Enable video looping | toggle | bật | chưa có toàn cục |
| Image zoom: Enable | toggle (info: không zoom video/3D) | bật | chưa có toàn cục |
| Image zoom: Max zoom level | range | 3 | chưa có toàn cục |

Pre-order (liên quan 17c/17a, chỉ thấy ở repo, không ở ảnh): `badge_preorder_show`, `badge_preorder_bg`, `badge_preorder_text` đã có toàn cục (token `--stf-badge-preorder-bg` #63635E, `--stf-badge-preorder-text` #FDFDFC).

Nhận xét sự thật: gần như mọi setting của ảnh thuộc nhóm "chưa có toàn cục"; phần màu (nút, ô size, viền, chữ phụ, nền) đều có vai trò sẵn trong color scheme (text, text_secondary, background, background_secondary, border, button_primary_*, button_secondary_*, input_*, rating), nhưng giá trị mặc định của repo khác giá trị đo được (mục 4).

## 10. Tương phản (WCAG, tính bằng công thức, màu đọc từ ảnh)

Ngưỡng: chữ 4.5, chữ lớn (≥ 24 px hoặc ≥ 18.5 px đậm) 3, thành phần UI và viền focus 3. Chữ nhỏ bị anti-alias nên màu là điểm tối nhất tìm được; màu thật có thể đậm hơn một chút (tỷ lệ thật ≥ tỷ lệ ghi).

| Cặp | Tỷ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ chính #181A1E trên nền trang #F7F9FD (title, giá, "COLOR" giá trị) | 16.53 | 4.5 | đạt |
| Vendor, nhãn "COLOR:"/"SIZE:" #74767A trên #F7F9FD (≈ 12 px) | 4.32 | 4.5 | TRƯỢT (ước lượng, sát ngưỡng) |
| Chữ size không chọn #686A6E trên #F7F9FD | 5.14 | 4.5 | đạt |
| Chữ size hết hàng "M" #7B7D81 trên #F7F9FD | 3.91 | 4.5 (không khả dụng được miễn) | trượt nhưng được miễn; có thêm gạch ngang |
| Viền ô size không chọn #E6E8EC trên #F7F9FD | 1.16 | 3 (ranh giới UI) | TRƯỢT (chữ trong ô vẫn đọc được nhưng ô gần như vô hình) |
| Viền/gạch chân ô đang chọn #181A1E trên #F7F9FD | 16.53 | 3 | đạt |
| Chữ "ADD TO CART" / "BUY IT NOW" #F7F9FD trên #181A1E | 16.53 | 4.5 | đạt |
| Viền ô số lượng #181A1E trên nền trang | 16.53 | 3 | đạt |
| "−" vô hiệu #B9BBBF trên nền trang | 1.82 | 4.5 (disabled được miễn) | trượt nhưng được miễn |
| Đường kẻ ngang #E6E8EC trên nền trang | 1.16 | trang trí | không áp dụng |
| Nền khung media #EFF1F5 trên nền trang | 1.07 | trang trí | không áp dụng |
| Nhãn "ZOOM"/glyph "+" (≈ #494B4F) trên nền media #EFF1F5 | 7.73 | 3 / 4.5 | đạt |
| Tên thẻ Related #181A1E trên #EAEBEE | 14.62 | 4.5 | đạt |
| Giá thẻ Related #6C6E71 trên #EAEBEE (12..13 px) | 4.29 | 4.5 | TRƯỢT (ước lượng, sát ngưỡng) |
| "(0.0)" #1F2125 trên #EAEBEE | 13.52 | 4.5 | đạt |
| Sao #E8D0AA trên #EAEBEE | 1.26 | 3 (đồ họa mang thông tin) | TRƯỢT (điểm số có chữ "(0.0)" đi kèm nên thông tin không chỉ dựa vào sao) |
| "CHOOSE OPTIONS" #181A1E trên #F7F9FD | 16.53 | 4.5 | đạt |
| Zoom: glyph nút trước #2A2A2A trên #EDEDED | 12.26 | 3 | đạt |
| Zoom: glyph nút sau #C7C7C7 trên #1C1C1C | 10.08 | 3 | đạt |
| Zoom: glyph nút đóng #161616 trên #EDEDED | 15.46 | 3 | đạt |
| Zoom: nền nút trước #EDEDED trên nền trắng | 1.17 | 3 (ranh giới) | trượt nhưng glyph xác định được nút (đạt 12.26) |
| Zoom: nền nút sau #1C1C1C trên nền trắng | 17.04 | 3 | đạt |
| Chữ/glyph trên ảnh người mẫu (nút zoom nằm trên nền trắng, không trên ảnh) | n/a | | không áp dụng |

Cặp trượt cần quyết: 4 (vendor/nhãn 4.32; giá thẻ Related 4.29; viền ô size 1.16; sao 1.26). Ngoài ra 3 cặp trượt nhưng được miễn hoặc có thay thế (size hết hàng, "−", nền nút trước zoom).
Light/dark và các scheme khác: ảnh chỉ có một scheme (sáng); scheme tối và các scheme 3..7 trong picker của P09 không có hình, nên chưa tính (Q21).

Vùng chạm (CSS px, ước lượng):
- Ô size ≈ 64x36, swatch ≈ 64x24, thumbnail ≈ 58x72, nút ADD/BUY ≈ 391..520 x 45, ô số lượng: nút "−"/"+" mỗi nút ≈ 40x45; nút zoom "+": vùng chạm không đo được (glyph ≈ 17; Q22), nút đóng/trước ≈ 48, nút sau ≈ 58, "CHOOSE OPTIONS" ≈ 278x44. Tối thiểu 24x24 đạt hết (swatch cao 24 đúng ngưỡng); khuyến nghị 44x44: ô size (36 cao) và swatch (24 cao) dưới 44.
Dấu hiệu focus: không có hình focus-visible cho bất kỳ phần tử nào (Q23). Thông tin chỉ dựa vào màu: ô size đang chọn dùng viền dày hơn (không chỉ màu), hết hàng có gạch ngang; swatch đang chọn có gạch chân; sao đánh giá nhạt cần chữ "(0.0)".

## 11. Rủi ro hiệu năng từ thiết kế

- Gallery carousel 5+ ảnh: số ảnh nạp sớm, ứng viên LCP là ảnh 1 (khung 580x694); thumbnails nhân thêm 5 ảnh nhỏ ngay vùng trên màn hình đầu.
- Zoom "max level 3": ảnh phóng 3 lần cần ảnh độ phân giải cao (rộng ≥ 3 x 580 = 1740 px) khi mở; nạp lúc mở hay nạp sẵn là quyết định bàn luận.
- Related products: 4 thẻ có ảnh 2 (hover) và nhiều swatch: ảnh hover nạp thêm; giống các rủi ro đã ghi ở `product-card-hover.md` mục 9.
- Picker: tới 8 ô size + swatch ảnh (ảnh vải nhỏ); `product.variants` tối đa 250 (rủi ro dữ liệu).
- Dính (sticky) add to cart và có thể media sticky: tác động cuộn/CLS khi xuất hiện thanh (không có hình).
- Không thấy blur/backdrop-filter, parallax, video trong ảnh.
- Ảnh người mẫu trong zoom bị cắt trên/dưới: mở zoom có thể gây dịch bố cục nếu khóa cuộn trang (không đo được).

## 12. So sánh với thành phần đã có (mức quan sát, không phải giải pháp)

| Phần thiết kế | Thành phần repo gần nhất | Giống | Khác |
|---|---|---|---|
| Thẻ sản phẩm Related | `snippets/product-card.liquid` | 4:5, swatch chồng + "+N" góc phải trên, tiêu đề IN HOA, nút "Choose options" đè đáy ảnh khi hover, ảnh 2 khi hover | vùng thông tin nền tối hơn ảnh ("stack products", căn trái, có rating); chưa thấy icon quick view/lưới size của PRD-08c |
| Stepper số lượng | `snippets/quantity-input.liquid` (tham số `stepper`, `min`, `max`, dùng ở `cart-line-item`) | 3 phần "−" số "+" | kích thước ≈ 120x45, viền 1px, đặt cạnh nút ADD (trong giỏ khác ngữ cảnh) |
| Nút ADD TO CART / BUY IT NOW | `snippets/button.liquid` (style solid/outline/soft; `blocks/button.liquid`) | solid tối, chữ IN HOA | cặp nút + stepper cùng hàng; BUY IT NOW rộng 100% |
| Zoom fullscreen với nút đóng/trước/sau | `snippets/overlay-dialog.liquid` (variant modal/popup) và `snippets/carousel.liquid` (có mũi tên, dots) | dialog modal toàn màn hình; mũi tên | nền trắng phủ kín không có tiêu đề; 3 nút tròn; chưa có thumbnails trong zoom |
| Gallery carousel + thumbnails | `snippets/carousel.liquid` (variant hero/bar, `show_dots`, điều khiển) | carousel nhiều slide | thumbnails nằm đè đáy ảnh, gạch chân active; chế độ Grid/Grid 2x2 không có hình |
| Quick view | `sections/quick-view.liquid`, `docs/specs/quick-view.md` | có thể chứa picker/nút mua tương tự | không thấy trong ảnh (không nhắc) |
| Section header Related | `blocks/text-link.liquid`, `snippets/text-link.liquid`, `snippets/button.liquid` | tiêu đề + nút Outline/Solid/Link | tiêu đề + subheading + content richtext + icon + "scrolling heading" (chạy chữ) chưa có tương đương đã biết |
| Picker block/swatch | `snippets/facet-filters.liquid` (swatch small/large, ảnh swatch) | swatch ảnh | picker PDP: nút Outline/Fill, dropdown, ảnh biến thể |

(Đối chiếu dựa vào `docs/codebase-map.md` và tên file trong `snippets/`, `blocks/`, `sections/`; không đọc lại toàn bộ mã.)

## 13. Chưa ánh xạ / Câu hỏi cho designer và người dùng

### 13.1 Chưa ánh xạ (19)
CM1 nền trang #F7F9FD; CM2 nền media/section #EFF1F5; CM3 nền thông tin thẻ #EAEBEE; CM4 chữ/nút/viền #181A1E; CM5 chữ nút #F7F9FD; CM6 chữ phụ #74767A; CM7 chữ size #686A6E; CM8 chữ size hết hàng #7B7D81; CM9 giá thẻ #6C6E71; CM10 sao #E8D0AA; CM11 viền nhạt #E6E8EC; CM12 "−" vô hiệu #B9BBBF; CM13 nền nút zoom #EDEDED; CM14 nền nút sau zoom #1C1C1C; CM15 glyph zoom (#2A2A2A, #161616, #C7C7C7); CM16 thumbnail 58x72; CM17 khoảng 28/30/36/47/90 và lề 30; CM18 title lh ≈ 38 và letter-spacing âm, ls rộng ≈ 0.05em của nhãn; CM19 duration/easing (có trong `base.css`, không trong token-map).

### 13.2 Câu hỏi (mỗi câu có đề xuất mặc định)
1. Thiết kế pre-order không có hình: chữ nút (Pre-order / Add to cart), badge, ngày giao dự kiến, thông báo, trạng thái của "BUY IT NOW" (ẩn?) khi sản phẩm pre-order và khi hết hàng. Mặc định: nút ADD đổi thành "PRE-ORDER", ẩn BUY IT NOW (dùng dynamic checkout không hợp), badge dùng `badge_preorder_*`, chưa có dòng ngày; chặn G1 cho 17c.
2. Không có ảnh mobile: gallery (Mobile controls "Lines"), picker, nút mua (sticky), Related 1 cột. Mặc định: yêu cầu ảnh mobile từ designer trước khi chốt 17a..17d; không đoán.
3. Block Badges, Rating, Payment installments, Description, Vendor/Title/Price đều có trong cây nhưng chỉ thấy vendor, title, giá: có hiển thị khi có dữ liệu? Mặc định: chỉ thể hiện những khối có trong ảnh.
4. Vòng tròn mũi tên giữa ảnh (P07) là gì (con trỏ tùy biến, nút điều hướng, hay nút mở zoom)? Mặc định: coi là con trỏ tùy biến chỉ ở hover chuột, không làm.
5. Nút sau zoom (tối, 58) khác nút trước (sáng, 48): hover/focus hay thiết kế mặc định? Mặc định: trạng thái hover/focus (nghỉ = sáng 48 như nút trước).
6. Cách zoom: nhấn mở lightbox rồi phóng mức 1..3 bằng click/lăn chuột/kéo, hay chỉ mở ảnh lớn? Có thumbnails/số trang trong zoom? Mặc định: lightbox một ảnh, phóng bằng click, kéo để di chuyển, nút trước/sau đổi ảnh.
7. "BUY IT NOW" là nút thanh toán động của Shopify hay nút tự dựng? Có nút ví (PayPal/Apple Pay) hiện không? Mặc định: coi là nút do theme dựng, màu theo scheme.
8. Related products dùng thẻ hiện tại (Choose options) hay thẻ mới PRD-08c (icon, lưới size, vùng ảnh)? Mặc định: dùng thẻ sản phẩm chung của theme (kể cả khi đổi).
9. "Show view all button" bật nhưng không thấy nút (và Button text trống): vị trí và chữ? Mặc định: nút Outline dưới lưới, căn giữa, chỉ hiện khi có chữ.
10. Cột thông tin có dính khi cuộn (sticky) không? Mặc định: không dính.
11. Thanh sticky add to cart: hình dạng, thông tin chứa (ảnh nhỏ, tên, giá, nút), ngưỡng hiện, mobile? Mặc định: chờ hình; không làm nếu không có.
12. Nội dung dài/ngắn: title 3+ dòng, nhiều giá trị size (> 8, > 14), tên size dài, nhiều màu: xuống hàng? cuộn ngang? Mặc định: xuống hàng, ô co giãn theo chữ, tối thiểu 64.
13. Tỷ lệ khung media (ảnh nền trắng 580x694 ≈ 0.836 gồm thumbnails): cố định hay theo ảnh đầu tiên? Mặc định: theo ảnh 1 (adapt).
14. Cao nút mua ≈ 45: lấy từ `button_input_height` (44 lg hay 48 xl, repo mặc định xl 48)? Mặc định: theo setting toàn cục.
15. Font title/heading: đúng font heading của theme (Instrument Sans)? Hình dạng chữ là đậm hẹp, ls âm. Mặc định: dùng preset heading, bỏ ls âm trừ khi designer yêu cầu.
16. RTL: stepper, thumbnails, mũi tên zoom đảo? Mặc định: theo hướng đọc.
17. 4 ô màu nút (ADD/BUY) ở P07 là chọn màu theo biến của theme tham chiếu: có giữ 4 lựa chọn này không, hay dùng màu theo color scheme của block? Mặc định: theo scheme (`button_primary_*`), không thêm 4 setting.
18. Swatch PDP (shape/size) dùng chung với `card_swatch_*` hay tách? Mặc định: dùng chung shape, size riêng chỉ khi designer cần.
19. "Stack products" nghĩa gì (xếp vùng thông tin liền sát ảnh như ảnh, hay xếp dọc 1 cột)? Mặc định: hiểu như ảnh (ảnh + thông tin liền khối, khác nền).
20. "Custom CSS" của section có giữ không? Mặc định: không (Theme Store, a11y/perf).
21. Dark/scheme khác cho PDP (scheme 3..7 trong picker): chỉ cần scheme-1 và scheme-2 của repo? Mặc định: chỉ scheme có sẵn, màu đo được ánh xạ bằng scheme chứ không thêm màu cố định.
22. Vùng chạm nút zoom "+" (glyph 17): đệm bao nhiêu? Mặc định: ≥ 44x44.
23. Focus-visible cho thumbnail, swatch, ô size, stepper, nút mua, nút zoom và nút zoom lightbox: kiểu vòng (màu, độ dày, offset)? Mặc định: vòng 2px màu chữ, offset 2, đạt ≥ 3:1.
24. Viền ô size không chọn #E6E8EC chỉ 1.16:1: chấp nhận (chữ đạt 5.14) hay làm viền đậm tới ≥ 3:1 (ví dụ `--stf-input-border` #8D8D8D trên nền trắng 3.45)? Mặc định: viền đạt 3:1 theo WCAG 1.4.11.
25. Chữ phụ #74767A (4.32) và giá thẻ #6C6E71 (4.29) sát dưới 4.5: chấp nhận hay đổi sang `--stf-scheme-text-secondary` #646464 (5.92 trên #FFFFFF)? Mặc định: dùng token scheme.
26. Sao #E8D0AA (1.26): giữ màu be hay đậm hơn? Mặc định: đậm hơn (≥ 3:1) hoặc dùng `rating` của scheme.
27. Nhãn "ZOOM" có hiện cho người dùng bàn phím/cảm ứng (chỉ hover?) và nút có tên truy cập? Mặc định: hiện cả khi focus; có `aria-label`.
28. Hiệu ứng, thời lượng, easing (hiện ZOOM, đổi ảnh, mở/đóng zoom, thanh sticky): ảnh không nói. Mặc định: opacity/transform, `--stf-duration-base`, `--stf-ease-out`, rút về 0 khi reduced-motion.

## 14. Tổng kết

- Nguồn: 10/10 ảnh đã mô tả (bảng mục 1); không có ảnh mobile (Q2).
- Chưa ánh xạ: 19 (CM1..CM19).
- Cặp màu trượt tương phản: 4 (vendor/nhãn 4.32; giá thẻ Related 4.29; viền ô size 1.16; sao 1.26), cộng 3 trượt nhưng được miễn hoặc có thay thế.
- Trạng thái chưa có hình: pre-order (toàn bộ), hết hàng cả sản phẩm, 1 ảnh/không ảnh, mọi hover/focus-visible/active/disabled (ngoại trừ nút zoom hover), loading/lỗi/thành công của nút mua, sticky add to cart, zoom (đầu/cuối, di chuyển, Esc), Related (rỗng, view all), mobile cả 4 phần.
- Việc chặn cổng G1: Q1 (pre-order), Q2 (mobile), Q4..Q7, Q11, Q23 và CM1..CM6/CM11 (palette không khớp token mặc định), Q24..Q26 (tương phản).
