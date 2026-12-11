# Spec: product-card-hover (mã tạm PRD-08c)

Ngày: 2026-12-11. Người viết: figma-spec-analyst. Chỉ ghi sự thật của thiết kế và câu hỏi mơ hồ; không có giải pháp kỹ thuật, không có AC.

## 1. Tóm tắt

Thiết kế lại thẻ sản phẩm hiện có (`snippets/product-card.liquid`, PRD-08/08b). Nguồn KHÔNG phải Figma: 7 ảnh chụp màn hình và một trang mẫu.

Nguồn (mã dùng trong spec):
- A01 `C:/Users/Le Dung/Desktop/Sources/product-card-new-01.png` (1269x871): lưới 2 thẻ ở trạng thái nghỉ.
- A02a (658x864): hover thẻ "Stand up collar midi dress" vùng 1, thấy 2 icon, vạch ở vùng dưới ảnh.
- A02b (635x851): hover thẻ "Paneled strappy dress", ảnh người mẫu, lưới 5 size XL L M S XS.
- A02c (671x863): hover cùng thẻ A02a ở ảnh khác, vạch ở vùng 4.
- A02d-01 (627x785): thẻ "Paneled strappy dress", ô size thứ 2 đen có 3 chấm (ảnh sản phẩm).
- A02d-02 (636x808): ô size thứ 3 sáng có 3 chấm tối (ảnh người mẫu), 3 chấm lệch độ cao (khung khác của hoạt ảnh).
- A02e (640x847): ô "M" đen, chữ sáng (đã chọn hoặc hover).
- TM: trang mẫu `https://stylist-demo-4qqerxvb.myshopify.com/collections/sale-copy`, đo bằng Playwright (Chromium) ở 1440 và 375, mật khẩu cửa hàng qua biến `DEMO_STORE_PASSWORD` (không ghi vào repo). Đo bằng computed style và ảnh chụp, không chép code.

Quy ước độ tin cậy: "[A]" = ước lượng từ ảnh (điểm ảnh, tỷ lệ ảnh có thể khác 1:1 với CSS px, xem câu hỏi Q1); "[TM]" = đo trên trang mẫu ở 1440 hoặc 375, selector mô tả chung; "[Repo]" = đọc từ repo.

### 1.1 Ràng buộc người dùng đã chốt (không bàn lại)
1. Hover chia vùng ảnh thành tối đa 5 vùng dọc; 1 ảnh thì không chia.
2. Bỏ nút điều hướng ảnh (mũi tên).
3. Hai icon chỉ hiện khi hover: icon trên = quick view; icon dưới = thêm giỏ khi sản phẩm đúng 1 biến thể.
4. 2 đến 10 size: lưới size (mặc định 2 dòng) thay icon dưới; hover ô đổi màu; bấm thêm giỏ và hiện 3 chấm nhảy. Hơn 10 size: chỉ icon quick view.
5. Cảm ứng: icon và lưới luôn hiện, không chia vùng, chỉ ảnh 1.
6. Bàn phím: Tab vào thẻ thì hiện icon hoặc lưới; vùng ảnh trang trí (không tab được).
7. "Size" = option tên "Size" (không phân biệt hoa thường). Có cả màu và size thì lưới size của màu đang chọn hoặc màu đầu còn hàng. Size hết hàng: gạch và không bấm được. Nhiều biến thể nhưng không có Size: chỉ icon quick view.

### 1.2 Phần CHƯA KIỂM
- Lưới size trên TM: trang mẫu dùng cửa sổ nổi (popover) mở khi bấm, KHÔNG phải lưới phủ trên ảnh như thiết kế, nên số đo lưới, màu hover ô, 3 chấm đều chỉ dựa vào ảnh (A02b..A02e). CHƯA KIỂM hành vi thật của lưới.
- Chu kỳ và biên độ hoạt ảnh 3 chấm: chỉ có 2 khung tĩnh (A02d-01, A02d-02), không có video. CHƯA KIỂM chu kỳ.
- Thời lượng, easing của vạch, icon, lưới: thiết kế (ảnh) không nói; chỉ có số của TM (mục 7).
- Trạng thái thành công, lỗi, hết hàng, hơn 10 size, 1 ảnh có hình hay không: KHÔNG có hình trong 7 ảnh; xem mục 6.
- Bàn phím trên TM: thử Tab sau khi focus liên kết tiêu đề, icon vẫn ẩn (opacity 0) ở lần đo; không đủ chắc để kết luận, CHƯA KIỂM. Ràng buộc 6 của người dùng là nguồn chính.
- Không chạy được Figma (không có link Figma); không có token xuất từ Figma cho các giá trị này.

## 2. Cấu trúc thẻ

Thứ tự đọc (từ trên xuống): vùng ảnh (media) rồi vùng thông tin. Nguồn: A01, A02a..e.

### 2.1 Nghỉ (A01)
- Vùng ảnh tỷ lệ 4:5 [TM: aspect-ratio 4/5; A02c cho ra 637x796 = 0.80], nền trùng nền trang, góc vuông [A01, TM radius 0], ảnh sản phẩm đặt giữa, không viền thẻ nhìn thấy.
- Badge giảm giá "-14%" góc trên trái: nền đỏ sẫm, chữ trắng, nhỏ [A01: khoảng 40x20, cách mép trái và trên ≈ 12].
- Không icon, không lưới size, không vạch (A01).
- Vùng thông tin dưới ảnh: tiêu đề IN HOA 12px căn giữa, dòng giá căn giữa; giá sale + giá gốc gạch ngang cùng dòng (A01). Giá gốc gạch: màu nhạt hơn? [A01 không phân biệt rõ, xem Q16].
- Giữa ảnh và vùng thông tin có đường 1px mảnh nhạt (A02b..A02e, y=ảnh dưới; giá trị điểm ảnh 198 trên nền 241). Ở A01 đường này khó thấy.

### 2.2 Hover trên ảnh (A02a, A02c; TM)
- Vùng ảnh chia thành n vùng dọc bằng nhau (n = số ảnh, tối đa 5); mỗi vùng rộng 1/n bề rộng ảnh, cao đủ ảnh [TM 1440: 5 vùng rộng 96 trên ảnh 479; con trỏ pointer].
- Con trỏ ở vùng i: ảnh thứ i hiện (đổi chéo), phần còn lại ẩn [TM: các khung ảnh đổi opacity].
- Vạch chỉ báo: đoạn 1px đậm nằm sát đáy vùng ảnh, rộng đúng vùng i (A02a: x 9..135 trên rộng 637; A02c: x 400..526), màu chữ (đã đo 26,26,26 [A]). Phần còn lại của đáy ảnh có đường 1px nhạt (198,198,198 [A]) chạy suốt bề rộng ≈ rgba(chữ, 0.2) [TM: mỗi vùng có border-bottom 1px màu chữ và opacity 0.2 lúc nghỉ, 1 lúc hover vùng đó].
- Hai icon xếp dọc ở góc phải dưới của ảnh, chỉ hiện khi hover (mục 2.2.1).

#### 2.2.1 Icon (A02a, A02c, TM)
| Mục | Giá trị | Nguồn |
|---|---|---|
| Icon trên | kính lúp (quick view) | A02a, A02b, A02c |
| Icon dưới | dấu "+" (thêm giỏ, chỉ khi 1 biến thể) | A02a, A02c |
| Hộp icon | vuông ≈ 36x36, góc vuông, nền cùng màu nền trang (≈ 241,241,241) | [A] A02c (x 608..643, y 717..752 và 760..795) |
| Khoảng cách giữa 2 hộp | ≈ 8 | [A] A02c (752 đến 760) |
| Cách mép phải và đáy ảnh | ≈ 12 và ≈ 11..12 | [A] A02c (643 đến 655; 795 đến 806) |
| Glyph | nét 1px, kính lúp ≈ 10..11px, màu chữ (26,26,26) | [A] zoom A02c; [TM] svg 13px nét 1px |
| TM | hộp 40x40, inset 12, khoảng cách 8, nền (241,241,241), chữ (26,26,26) | [TM 1440] |
| Hover trên icon | nền chuyển sang màu chữ (26,26,26), glyph sang (241,241,241) | [TM 1440] |
| Khi nghỉ (chưa hover thẻ) | ẩn: opacity 0, lệch xuống 8px | [TM 1440] |

Hộp icon của thiết kế (36) khác trang mẫu (40): thiết kế là nguồn đúng, TM chỉ tham khảo.

### 2.3 Hover có lưới size (A02b, A02d-01, A02d-02, A02e)
- Thẻ 2 đến 10 size: icon dưới (+) được thay bằng lưới size; icon trên (kính lúp) vẫn còn, nằm trên lưới (A02b: glyph cách lưới ≈ 10..12; A02e tương tự).
- Lưới phủ đáy vùng ảnh, rộng suốt bề rộng ảnh (A02b: ô đầu bắt đầu x=0, ô cuối kết thúc x=634 trên rộng 635).
- 5 size trong A02b/A02e = 1 dòng 5 cột; số cột và quy tắc 2 dòng khi nhiều hơn 5: Q3.
- Ô: nền ≈ cùng nền trang (241), chữ IN HOA 12px (cao chữ hoa ≈ 8px) màu chữ, căn giữa, góc vuông, KHÔNG viền [A]. Ô rộng ≈ 120..127, cao ≈ 24..25, cách nhau ≈ 4 [A A02b, A02e]. Ô cách đáy ảnh ≈ 10..12 [A A02d-01: ô kết thúc y=766, đường đáy y=776].
- Ô hover hoặc đã chọn: nền đen (16,16,16), chữ sáng (A02e, nền đen với chữ "M"); chữ đậm hơn? [A: nét chữ trông giống nhau, không chắc, Q4].
- Ô đang thêm (A02d-01, A02d-02): chữ được thay bằng 3 chấm (xem 2.4). Ô khác giữ nguyên chữ.

### 2.4 Đang thêm giỏ: 3 chấm (A02d-01, A02d-02)
- 3 chấm nhỏ vuông ≈ 2px, cách nhau ≈ 6..7px, nằm giữa ô [A zoom].
- Khung A02d-01: 3 chấm cùng độ cao, màu xám sáng trên nền đen (≈ 160..200 trên 16).
- Khung A02d-02: 3 chấm lệch độ cao kiểu sóng từ trái thấp đến phải cao, chấm phải đậm nhất và to nhất; màu tối trên nền ô sáng (≈ 26..100 trên 241).
- Chu kỳ, biên độ thực tế (≈ 3..4px chênh giữa chấm thấp và cao ở A02d-02): ước lượng từ ảnh, không có video. CHƯA KIỂM (Q5).
- Hai khung cho thấy nền ô lúc đang thêm khác nhau (đen A02d-01, sáng A02d-02): Q6.

### 2.5 Đã thêm: không có hình. Q7.

### 2.6 Vùng thông tin (A01, A02, TM)
- Tiêu đề: IN HOA, 12px/18px, 400, căn giữa, màu chữ (26,26,26) [A01; TM: font DM Sans, letter-spacing 1%].
- Giá: 12px/18px, 400, căn giữa; giá sale rồi giá gốc gạch ngang, cách nhau ≈ 6 [A01; TM gap 6].
- Khoảng cách: đường 1px ở đáy ảnh đến tâm chữ tiêu đề ≈ 22..23 (A02e: 772 đến 795), tiêu đề đến giá ≈ 22 giữa hai tâm chữ (A02e 795 đến 817). TM: padding 16 trên/dưới, 32 trái/phải [TM 1440].
- Không thấy trong ảnh: swatch màu, hãng (vendor), đánh giá sao. Q8.
- Ở A02a/A02c giá sale đổi màu đỏ/tím nhạt: đó là hiệu ứng viền màu của mắt (anti-alias dưới điểm ảnh), KHÔNG phải màu thật [A: phát hiện khác nhau giữa A02a đỏ và A02c tím cùng một chữ]. Giá sale dùng màu chữ thường.

## 3. Bố cục 1440 / 375

### 3.1 Số cột và tỷ lệ
- Số cột của lưới danh sách không thuộc spec thẻ. TM 1440: 3 thẻ mỗi hàng (ảnh 479 rộng); TM 375: 1 thẻ mỗi hàng (ảnh 375 rộng) [TM]. A01 cho 2 cột (kích thước màn hình ảnh không rõ). Q1: tỷ lệ chụp ảnh so với CSS px.
- Tỷ lệ ảnh 4:5 [TM; A02c 0.80]; có giữ setting `card_image_ratio` hay cố định 4:5: Q9.
- Đường kẻ giữa các thẻ: A01 cho thấy đường dọc 1px giữa 2 cột và đường ngang trên cùng (màu nhạt). Q10: có phải thuộc lưới hay thẻ.

### 3.2 1440 (có chuột)
- Vùng hover, vạch, icon, lưới theo 2.2 đến 2.4. Hover cần con trỏ thật.
- Thẻ 1 ảnh: không vùng, không vạch (ràng buộc 1). Icon vẫn hiện khi hover (ràng buộc 3).

### 3.3 375 (cảm ứng) [TM 375 chế độ cảm ứng; ràng buộc 5]
- Icon luôn hiện, không dịch, nền (241,241,241) [TM: opacity 1, không transform].
- Không chia vùng: các vùng hover có kích thước 0 [TM].
- Lưới size luôn hiện (ràng buộc 4, 5); thiết kế (ảnh) không có khung cảm ứng cho lưới: kích thước vùng chạm và số cột trên 375 là Q11.
- Chỉ ảnh 1.
- Vạch: không có vì không chia vùng (suy ra từ ràng buộc).

## 4. Thay đổi so với thẻ hiện tại

Đọc `snippets/product-card.liquid` (doc đầu file, markup dòng ~393..468, CSS dòng ~470..957).

| Phần | Hiện tại [Repo] | Thiết kế mới | Ghi chú |
|---|---|---|---|
| Ảnh 2 khi hover | ảnh thứ 2 hiện khi hover (setting `card_secondary_image_hover`) | n vùng, mỗi vùng một ảnh | thay |
| Carousel dọc 3+ ảnh | carousel dọc tối đa 5 slide, mũi tên điều hướng, slide 3..5 trong `<template>` | bỏ mũi tên (ràng buộc 2), thay bằng vùng hover | bỏ điều hướng ảnh |
| Nút "Choose options" (liên kết tới trang hoặc quick view) | nút chữ phủ đáy ảnh | bỏ; thay bằng icon quick view và lưới size | bỏ |
| Nút "Add to cart" (1 biến thể) | nút chữ phủ đáy ảnh | icon "+" | thay |
| Nút "Sold out" disabled khi hết hàng | nút chữ vô hiệu | không có hình | Q12 |
| Quick view | chỉ qua liên kết "Choose options" khi trang in `quick_view` | icon kính lúp riêng (mọi sản phẩm) | thêm; setting `card_quick_view_*` đã có |
| Badge | trên ảnh, vị trí theo setting, inset 8 (mobile) / 16 (desktop) | trên trái, inset ≈ 12 [A01] | giữ; inset khác Q13 |
| Tiêu đề, giá, giá gạch | tiêu đề liên kết phủ cả thẻ, căn theo `card_content_alignment` (mặc định left) | căn giữa, IN HOA | giữ; căn giữa là giá trị setting có sẵn |
| Swatch màu | trong vùng thông tin hoặc góc phải trên ảnh, đổi ảnh khi chọn | không thấy trong ảnh | Q8 |
| Vendor, rating | theo setting | không thấy trong ảnh | Q8 |
| Trạng thái thêm giỏ | trạng thái trong nút + vùng `role=status` | 3 chấm trong ô size | thay |
| Vạch chỉ báo vùng | không có | mới | thêm |
| Lưới size | không có | mới | thêm |

## 5. Ánh xạ token

Đã đọc `docs/design-system/token-map.csv` (932 dòng) theo tiêu đề cột, đối chiếu `assets/base.css`. "Setting" lấy từ `config/settings_schema.json`. Màu scheme mặc định của repo: scheme-1 text #111111, nền #FFFFFF, nền phụ #F9F9F9, border rgba(17,17,17,0.1); scheme-2 text #FFFFFF, nền #111111.

| Thuộc tính | Giá trị thiết kế | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền ảnh/thẻ | #F1F1F1 (241) [A, TM] | CHƯA ÁNH XẠ (CM1) | động toàn cục | role gần nhất `--stf-scheme-bg` / `--stf-scheme-bg-secondary` nhưng giá trị mặc định #FFFFFF / #F9F9F9 khác |
| Màu chữ, glyph, vạch đậm | #1A1A1A (26) [A, TM] | CHƯA ÁNH XẠ giá trị (CM2); role `--stf-scheme-text` (#111111) | động toàn cục | 26 vs 17: khác 9 bậc |
| Đường đáy ảnh nhạt | rgba(26,26,26,0.2) (≈198 trên 241) [A, TM] | CHƯA ÁNH XẠ (CM3); role `--stf-scheme-border` rgba(17,17,17,0.1) | động toàn cục | độ trong suốt 0.2 khác 0.1 |
| Nền ô size chọn/hover | #101010 (16) [A] | CHƯA ÁNH XẠ (CM4); gần `--stf-scheme-bg` của scheme-2 (#111111) hoặc `--stf-scheme-text` của scheme-1 | động theo setting | chọn qua `card_quick_add_color_scheme` hay đảo scheme: Q14 |
| Chữ ô chọn/hover | gần trắng (xem tương phản mục 8) [A] | role `--stf-scheme-text` của scheme-2 (#FFFFFF) | động theo setting | cùng Q14 |
| Badge sale nền | rgb(100,23,35) = #641723 [A01] | `--stf-badge-sale-bg` (#641723, Khớp token-map dòng 330) | động toàn cục | trùng khớp đúng giá trị |
| Badge sale chữ | trắng [A01] | `--stf-badge-sale-text` (#FFFCFC) | động toàn cục | giá trị ảnh gần trắng; xác nhận Q13 |
| Hộp icon | 36x36 [A] | `--stf-size-36` (2.25rem) | tĩnh riêng block | TM dùng 40 = `--stf-size-40` |
| Inset icon (phải, đáy) | ≈ 12 [A] | `--stf-space-12` | tĩnh riêng block | |
| Khoảng cách 2 icon | ≈ 8 [A] | `--stf-space-8` | tĩnh riêng block | |
| Cao ô size | ≈ 24 [A] | `--stf-size-24` | tĩnh riêng block | |
| Khoảng cách giữa ô | ≈ 4 [A] | `--stf-space-4` | tĩnh riêng block | |
| Ô cách đáy ảnh | ≈ 10..12 [A] | `--stf-space-12` nếu 12 | tĩnh riêng block | Q2 |
| Độ dày vạch và đường đáy | 1px [A, TM] | `--stf-border-thin` (1px) | tĩnh riêng block | |
| Bề rộng vùng hover | 1/n bề rộng ảnh | không phải token | tĩnh/động theo số ảnh | |
| Cỡ chữ ô size | 12px [A: cao chữ hoa ≈ 8] | `--stf-fs-md`/`--stf-lh-md` (12 và 18 ở bộ đầu; 13 ở bộ thứ hai của token-map) | preset chữ | desktop token = 13? Q15 |
| Chữ tiêu đề, giá | 12/18, 400, IN HOA [A01, TM] | `--stf-fs-md`/`--stf-lh-md`; font/weight/hoa qua setting `type_card_title_*`, `type_card_price_*` | preset chữ 1..4 | letter-spacing TM 1%: CM8 |
| Padding vùng thông tin | 16 trên/dưới, 32 trái/phải [TM 1440] | `--stf-space-16`, `--stf-space-32` | tĩnh riêng block | ảnh cho cách đáy ảnh đến tâm chữ ≈ 22 (khớp padding 16 + nửa dòng 9) |
| Bo góc | 0 [A, TM] | giá trị thô 0 | | khớp quy tắc "0 được phép" |
| Đổ bóng | không có [A] | không dùng | | |
| Icon glyph | kính lúp ≈ 10..11px nét 1px [A]; TM 13px | CHƯA ÁNH XẠ (CM7) | tĩnh riêng block | kích thước glyph trong hộp 36 |
| 3 chấm | ≈ 2px, cách ≈ 6..7, sóng ≈ 3..4 [A] | CHƯA ÁNH XẠ (CM10) | tĩnh riêng block | |
| Thời lượng chuyển tiếp | TM 0.24s | CHƯA ÁNH XẠ (CM5); `--stf-duration-base` = 0.3s có trong base.css nhưng KHÔNG có trong token-map | tĩnh riêng block | thiết kế (ảnh) không nói |
| Easing | TM cubic-bezier(0.2, 0, 0, 1) | CHƯA ÁNH XẠ (CM6); `--stf-ease-out` = cubic-bezier(0.32,0.72,0,1) có trong base.css, không trong token-map | tĩnh riêng block | |
| Dịch icon lúc ẩn | TM 8px (translateY) | CHƯA ÁNH XẠ (CM9); `--stf-space-8` cùng số | tĩnh riêng block | |
| z-index | | `--stf-z-raised` (base.css; không trong token-map) | | |

Mục "Chưa ánh xạ": 10 (CM1 đến CM10). CM11 (khớp: duration/ease chỉ có trong base.css, không trong token-map) gộp vào CM5/CM6 để báo foundation-requests, nên tổng ghi là 10.

Setting có sẵn liên quan (chỉ liệt kê, không quyết):
- `card_secondary_image_hover` (checkbox, true): có trong `config/settings_schema.json` (dòng 1345); KHÔNG tìm thấy id này trong `docs/design-system/theme-settings.csv` (grep id). Q17.
- `card_image_hover_zones` (checkbox, true, "Chưa nối" trong CSV; schema dòng 1351): đã có setting hover chia vùng.
- `card_quick_add_show` (true), `card_quick_add_color_scheme` (scheme-1), `card_quick_add_icon` (header, icon-plus, icon-cart, icon-bag-*, tote, basket; thiết kế dùng "+").
- `card_quick_view_show` (true), `card_quick_view_color_scheme` (scheme-1), `card_quick_view_icon` (expand, magnifier, eye; mặc định expand, thiết kế dùng magnifier). CSV còn có `card_quick_view_action` (drawer/modal) nhưng schema không có id này: Q17.
- `card_content_alignment` (left/center, mặc định left; thiết kế center), `card_image_ratio` (mặc định adapt), `card_swatches_show`, `card_show_vendor`, `card_show_rating`, `badge_sale_*`, `badge_card_*`, `type_card_title_*`, `type_card_price_*`.

## 6. Trạng thái

Cột "Hình": có hình hay không. "Chưa có" nghĩa là thiết kế (7 ảnh) không minh họa và cần designer.

| Trạng thái | Mô tả đã biết | Hình |
|---|---|---|
| Nghỉ | mục 2.1 | A01 |
| Hover vùng i (nhiều ảnh) | ảnh i hiện, vạch đậm dưới vùng i, 2 icon hiện | A02a (vùng 1), A02c (vùng 4) |
| Hover 1 ảnh | không vùng, không vạch; icon hiện | chưa có hình |
| Icon: hover | TM: nền đảo sang màu chữ; thiết kế không có | chưa có (chỉ TM) |
| Icon: focus-visible | thiết kế không có hình; ràng buộc 6: Tab vào thẻ thì hiện icon | chưa có |
| Icon: active / disabled | không có | chưa có |
| Ô size: nghỉ | nền ≈ nền trang, chữ màu chữ | A02b |
| Ô size: hover | nền đen, chữ sáng | A02e |
| Ô size: focus-visible | không có hình | chưa có |
| Ô size: đang thêm | 3 chấm nhảy, nền đen (A02d-01) hoặc sáng (A02d-02) | A02d-01, A02d-02 (mâu thuẫn, Q6) |
| Ô size: đã chọn | ảnh A02e chỉ rõ đen; không rõ khác hover thế nào | A02e (mơ hồ, Q4) |
| Thêm giỏ thành công | không có hình | chưa có (Q7) |
| Thêm giỏ lỗi | không có hình | chưa có (Q7) |
| Size hết hàng | ràng buộc 7: gạch, không bấm; kiểu gạch, màu chữ: không có hình | chưa có (Q12) |
| Thẻ hết hàng cả sản phẩm | không có hình | chưa có (Q12) |
| 1 ảnh | không chia vùng | chưa có hình |
| Hơn 10 size | chỉ icon quick view | chưa có hình |
| Nhiều biến thể không có Size | chỉ icon quick view | chưa có hình |
| Cảm ứng | icon và lưới luôn hiện, ảnh 1 | TM 375 (không có ảnh thiết kế) |
| Bàn phím | Tab vào thẻ hiện icon/lưới; vùng ảnh trang trí | chưa có hình |
| Đang tải ảnh vùng i | không có hình | chưa có |
| Rỗng (không ảnh) | không có hình | chưa có |

## 7. Chuyển động

Thiết kế (ảnh) không nói gì về thời lượng, easing, hoạt ảnh; mọi số dưới đây là [TM 1440] và chỉ tham khảo:
| Phần | Thuộc tính | Thời lượng | Easing | Kích hoạt | Cờ layout |
|---|---|---|---|---|---|
| Đổi ảnh theo vùng | opacity (đổi chéo giữa khung ảnh) | 0.24s | cubic-bezier(0.2,0,0,1) | con trỏ vào vùng i | không |
| Vạch chỉ báo | opacity (1px viền của vùng) | 0.24s | cubic-bezier(0.2,0,0,1) | con trỏ vào vùng i | không |
| Hiện hai icon | opacity và dịch dọc 8px (transform) | 0.24s | cubic-bezier(0.2,0,0,1) | hover thẻ | không |
| 3 chấm nhảy | không rõ (ảnh cho thấy lệch dọc, có thể transform) | CHƯA KIỂM | CHƯA KIỂM | bấm ô size | CHƯA KIỂM |
| Đổi màu ô size | nền, màu chữ | TM không áp dụng (TM dùng popover) | | hover ô | màu = chỉ vẽ lại |

- Reduced-motion: thiết kế không nói gì. TM: khi bật reduce thì thời lượng rút về ≈ 0 (đo 1e-5 s), không có hoạt ảnh. Hoạt ảnh 3 chấm khi reduce: Q5.
- Không thấy thuộc tính layout (width/height/top/left/margin) trong số đo TM.

## 8. Tương phản (WCAG, tính bằng công thức)

Màu lấy từ điểm ảnh (A) nên là ước lượng; scheme repo từ token-map. Ngưỡng: chữ 4.5, thành phần UI và glyph 3.

| Cặp | Tỷ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ size (26,26,26) trên nền ô (241) | 15.41 | 4.5 | đạt |
| Chữ ô chọn: (241) trên (16) | 16.85 | 4.5 | đạt |
| Chữ ô chọn: trắng trên (16) | 19.03 | 4.5 | đạt |
| Chữ ô chọn: (26) trên (16) (nếu giữ màu chữ thường) | 1.09 | 4.5 | TRƯỢT (chỉ khi chữ không đổi màu; ảnh cho thấy chữ sáng) |
| Icon kính lúp, "+" (26) trên hộp (241) | 15.41 | 3 | đạt |
| Icon trên ảnh sáng (232) | 14.20 | 3 | đạt |
| 3 chấm xám sáng (160) trên ô đen (16) | 7.28 | 3 | đạt |
| 3 chấm tối (26) trên ô sáng (241) | 15.41 | 3 | đạt |
| 3 chấm xám (100) trên ô sáng (241), chấm nhạt nhất A02d-02 | 5.24 | 3 | đạt |
| Vạch đậm (26) trên nền (241) | 15.41 | 3 | đạt |
| Đường đáy nhạt (198) trên (241) | 1.51 | 3 | trượt, nhưng là đường trang trí tạo track (vạch đậm mang thông tin); ghi nhận |
| Tiêu đề, giá (26) trên nền (241) | 15.41 | 4.5 | đạt |
| Chữ badge trắng trên #641723 | 12.44 | 4.5 | đạt |
| Chữ badge #FFFCFC trên #641723 | 12.19 | 4.5 | đạt |
| Scheme-1 repo: chữ #111111 trên #FFFFFF | 18.88 | 4.5 | đạt |
| Scheme-1 chữ phụ #646464 trên #FFFFFF / #F9F9F9 | 5.92 / 5.62 | 4.5 | đạt |
| Scheme-2 chữ trắng trên #111111 | 18.88 | 4.5 | đạt |
| Ranh giới ô size / hộp icon (241) trên ảnh sáng (232) | 1.08 | 3 (1.4.11) | TRƯỢT |
| Ranh giới ô size / hộp icon (241) trên da (210,177,144) | 1.78 | 3 | TRƯỢT |
| Ranh giới ô size (241) trên ảnh tối (63,50,46) | 10.89 | 3 | đạt |
| Ô chọn (16) trên ảnh da | 9.45 | 3 | đạt |
| Chữ size hết hàng: (26) alpha 0.5 trên (241) | 3.22 | 4.5 (disabled được miễn) | không có hình; nếu làm nhạt 0.4 thì 2.46, 0.6 thì 4.38 |
| Chữ phụ #646464 trên (241) | 5.24 | 4.5 | đạt |

Cặp trượt: 2 (ranh giới ô size / hộp icon trên ảnh sáng 1.08 và trên da 1.78; chữ của ô có tương phản riêng 15.41 nên chữ vẫn đọc được, nhưng ranh giới ô và hộp icon không có viền) cộng 1 cặp có điều kiện (chữ ô chọn nếu không đổi màu) và 1 đường trang trí (1.51).

Vùng chạm (CSS px, ước lượng):
- Hộp icon ≈ 36x36 [A] (TM 40x40): đạt tối thiểu 24, dưới khuyến nghị 44.
- Ô size cao ≈ 24, rộng ≈ 120 [A]: chiều cao đúng ngưỡng 24 (không còn dư khoảng cách; giữa ô cách 4 thì khoảng đệm cho 2.5.8 thỏa), dưới 44. Ở 375 với 2 dòng, cao vẫn ≈ 24: Q11.
- Vùng ảnh i: cả ảnh, trang trí.

Dấu hiệu focus: thiết kế không có hình focus-visible cho icon hay ô size (Q18). TM: icon có viền 1px màu sáng (241) offset 1 khi focus (cùng màu nền, khó thấy trên ảnh sáng; không dùng làm chuẩn).
Thông tin chỉ dựa vào màu: ô đang hover/chọn chỉ đổi màu nền (chưa có dấu hiệu khác); size hết hàng có gạch (không chỉ dựa màu).

## 9. Tài nguyên, nội dung, hiệu năng

### 9.1 Ảnh
- Tỷ lệ 4:5 (xem 3.1). Ảnh vùng 1 (ảnh đầu) là ứng viên LCP khi thẻ nằm đầu danh sách.
- Hover vùng i cần ảnh 2..5; nạp khi nào là việc của bước bàn luận. Nếu nạp sẵn: tối đa 5 ảnh mỗi thẻ cho mọi thẻ trong lưới (TM: 5 phần tử ảnh mỗi thẻ có sẵn trong DOM, 31 thẻ = 152 ảnh) [TM].

### 9.2 Icon (SVG)
Người dùng tự xuất. Bảng đề xuất tên file (node-id: không có vì không có Figma):
| Tên file | Khung | Dùng ở |
|---|---|---|
| `search-magnifier.svg` (kính lúp) | ≈ 12..14px, nét 1px | icon quick view (setting `card_quick_view_icon` đã có magnifier) |
| `plus.svg` ("+") | ≈ 10..12px, nét 1px | icon thêm giỏ (setting `card_quick_add_icon` đã có `icon-plus`) |
Kiểm `docs/specs/product-card-hover/assets/`: thư mục chưa tạo, không có file nào để kiểm (đã không kiểm).

### 9.3 Font, weight
- Font DM Sans [TM computed; A01 phù hợp], weight 400, IN HOA, 12px cho tiêu đề, giá, nhãn size. Badge ≈ 11px, đậm vừa [A01, không chắc].

### 9.4 i18n và nội dung
- Chuỗi cần dịch: nhãn aria cho icon quick view (có tên sản phẩm), icon thêm giỏ, mỗi ô size (có tên sản phẩm và size), trạng thái "đang thêm", "đã thêm", lỗi, "hết hàng" cho ô size (ngoài gạch phải có chữ cho trình đọc), mô tả nhóm lưới size. Độ dài nhãn size tối đa hợp lý: ≈ 4..6 ký tự (XL, 2XL, 36, 36.5); size dài hơn thế (ví dụ "One size", "Extra large") chưa có thiết kế: Q3.
- Nội dung merchant nhập: tên option "Size" và các giá trị size; thứ tự giá trị = thứ tự trong sản phẩm (A02b: XL, L, M, S, XS giảm dần; Q3).
- RTL: thiết kế không nói; vạch chạy theo thứ tự vùng, icon ở "góc phải dưới": cần quyết cho RTL (Q19).

### 9.5 Rủi ro hiệu năng từ thiết kế
- Mỗi thẻ cần tới 5 ảnh để chia vùng: số request ảnh và dung lượng nhân 5 nếu nạp sớm (xem 9.1).
- Hover chia vùng cần JS hoặc CSS chỉ để điều khiển hiện ảnh; chi phí DOM: n phần tử vùng mỗi thẻ (TM: 5 vùng và 5 khung ảnh mỗi thẻ).
- Lưới size và icon cần dữ liệu biến thể và tồn kho trong HTML của mỗi thẻ (đến 10 ô mỗi thẻ), tăng kích thước HTML danh sách.
- Hoạt ảnh 3 chấm: nên chỉ dùng transform/opacity; ghi nhận vì không có cờ layout.
- Không blur/backdrop-filter trong thiết kế.

## 10. Setting đề xuất cho merchant (sự thật nhu cầu cấu hình, chưa chọn giải pháp)

| Nhu cầu | Setting toàn cục có sẵn | Ghi chú |
|---|---|---|
| Bật/tắt hover chia vùng | `card_image_hover_zones` | đã có, mặc định true |
| Ảnh 2 khi hover (hành vi cũ) | `card_secondary_image_hover` | khi vùng bật thì còn ý nghĩa? Q17 |
| Bật thêm giỏ (icon "+", lưới size) | `card_quick_add_show` | |
| Màu icon "+" và lưới | `card_quick_add_color_scheme` | |
| Loại icon "+" | `card_quick_add_icon` (có `icon-plus`) | |
| Bật quick view, màu, loại icon | `card_quick_view_show`, `card_quick_view_color_scheme`, `card_quick_view_icon` (có `magnifier`) | |
| Căn giữa tiêu đề và giá | `card_content_alignment` (center) | |
| Ngưỡng 10 size, số dòng 2, tên option "Size" | không có setting | cố định theo ràng buộc người dùng; Q3 hỏi cấu hình |
Chưa thấy lý do cần setting cấp block mới từ thiết kế này.

## 11. Rủi ro a11y từ thiết kế (cần quyết ở bàn luận)
- Hover chia vùng không dùng được bằng bàn phím và cảm ứng: ràng buộc 6 coi vùng ảnh là trang trí; thông tin ảnh 2..5 chỉ có ở hover (không có cách khác trên cảm ứng, theo ràng buộc 5). Ghi nhận là mất thông tin có chủ đích.
- Hai tầng thông tin tương tác chồng trên ảnh, cạnh nhau (icon trên, lưới dưới): khoảng hở ≈ 10..12 giữa icon và lưới (A02b, A02e).
- Ô size 24px cao, dưới 44.

## 12. Chưa ánh xạ / Câu hỏi cho designer

### 12.1 Chưa ánh xạ (10)
CM1 nền #F1F1F1; CM2 màu chữ #1A1A1A (khác #111111); CM3 đường rgba(26,26,26,0.2); CM4 nền ô chọn #101010; CM5 thời lượng 0.24s; CM6 easing cubic-bezier(0.2,0,0,1); CM7 kích thước glyph icon ≈ 10..13px; CM8 letter-spacing 1%; CM9 dịch 8px lúc ẩn icon; CM10 kích thước và hoạt ảnh 3 chấm.

### 12.2 Câu hỏi (kèm đề xuất mặc định)
1. Tỷ lệ chụp A01..A02e so với CSS px (A02c: ảnh 637 rộng, hộp icon 36, inset 12 suy ra 1:1)? Mặc định: coi 1:1; các số "≈" đều theo giả định này.
2. Khoảng cách ô size đến đáy ảnh (đo ≈ 10..12): đúng 12?
3. Số cột lưới size: mặc định 5 cột mỗi dòng (A02b/A02e có 5 ô một dòng), tối đa 10 size = 2 dòng? Size dài ("One size") xử lý thế nào (cắt, thu nhỏ, xuống dòng)? Thứ tự ô theo thứ tự option của sản phẩm hay luôn XL..XS?
4. Ô hover và ô "đã chọn" có khác nhau không (A02e)? Nếu thêm giỏ chỉ một thao tác (bấm là thêm) thì "đã chọn" không có ý nghĩa: mặc định bỏ trạng thái đã chọn.
5. 3 chấm: chu kỳ, biên độ, số khung; reduced-motion thì thay bằng gì? Mặc định: không chuyển động, chữ "…" hoặc 3 chấm tĩnh.
6. Ô đang thêm: nền đen với chấm sáng (A02d-01) hay nền sáng với chấm tối (A02d-02)? Mặc định: giữ nền đen như ô hover.
7. Sau khi thêm thành công và khi lỗi: ô trả về chữ size? có thông báo? icon "+" thành dấu tích? Mặc định: trả về chữ size, thông báo qua vùng đọc màn hình, lỗi hiện dòng chữ nhỏ.
8. Swatch màu, vendor, đánh giá sao: bỏ hay giữ (không thấy trong ảnh)? Mặc định: giữ theo setting hiện có, vị trí cũ.
9. Tỷ lệ ảnh: cố định 4:5 hay vẫn theo `card_image_ratio`?
10. Đường kẻ dọc và ngang giữa các thẻ trong A01 thuộc lưới hay thẻ?
11. Ở 375: kích thước ô size (cao 24 hay lớn hơn 44), số cột (5 hay ít hơn), lưới 2 dòng ở 375 có che quá nhiều ảnh không? Mặc định: giữ 24 cao, 5 cột.
12. Size hết hàng: kiểu gạch (đường chéo hay ngang), độ nhạt chữ; thẻ hết hàng cả sản phẩm hiện gì (badge "Sold out" có giữ không, icon "+" ẩn)? Mặc định: gạch ngang, chữ nhạt (tối thiểu 4.5:1 nếu có thể bấm được, disabled được miễn).
13. Badge: inset ≈ 12 (hiện tại 8 mobile, 16 desktop) và màu chữ trắng thuần hay #FFFCFC của token? Mặc định: dùng token `--stf-badge-sale-*`, inset theo thẻ hiện tại.
14. Màu ô size và icon: dùng đúng 2 scheme của setting (quick add / quick view) hay đảo màu scheme nền? Mặc định: ô nghỉ dùng `--stf-scheme-bg`/`--stf-scheme-text` của scheme chọn; ô hover đảo.
15. Cỡ chữ ô size 12px ở cả desktop (token desktop = 13)? Mặc định: dùng preset sẵn có (13 desktop) trừ khi designer yêu cầu 12 cố định.
16. Giá gốc gạch: màu chữ chính hay nhạt hơn?
17. `card_secondary_image_hover` (hành vi ảnh 2) còn cần khi đã có hover chia vùng? `card_quick_view_action` có trong CSV nhưng không có trong schema: bổ sung hay bỏ? (Việc của foundation-requests, không phải designer.) Mặc định: ghi vào `docs/foundation-requests.md` nếu cần.
18. Focus-visible cho icon và ô size: kiểu vòng (màu, độ dày, khoảng cách)? Mặc định: vòng 2px màu chữ với viền nền, nhìn rõ trên mọi ảnh (cặp ≥ 3:1).
19. RTL: icon và vạch có đảo bên không? Mặc định: icon ở góc cuối dòng, vạch chạy theo hướng đọc.
20. Cạnh ô size/hộp icon trên ảnh sáng chỉ cách 1.08:1..1.78:1: thêm viền hoặc đổ bóng nhẹ để ranh giới thấy được, hay chấp nhận vì chữ trong ô đã đọc được? Mặc định: chấp nhận cho chữ (đạt 15.41), thêm viền 1px màu chữ độ mờ vừa nếu designer đồng ý.

## 13. Tổng kết

- Chưa ánh xạ: 10.
- Cặp màu trượt: 2 (ranh giới ô/hộp icon trên ảnh sáng 1.08 và trên da 1.78) + 1 có điều kiện (chữ ô chọn nếu không đổi màu 1.09) + 1 đường trang trí nhạt (1.51).
- Trạng thái chưa có hình: icon hover (chỉ TM), focus-visible, thành công, lỗi, hết hàng (size và thẻ), 1 ảnh, hơn 10 size, nhiều biến thể không có Size, cảm ứng, bàn phím, đang tải, rỗng.
- Việc chặn cổng G1: câu hỏi 4, 5, 6, 7, 12, 14, 18, 20 và tập CM1..CM4 cần quyết trước khi chốt.
