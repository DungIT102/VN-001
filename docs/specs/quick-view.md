# Block Spec: quick-view (PRD-14)

Nguồn: 2 ảnh PNG ngoài repo `C:\Users\Le Dung\Desktop\Sources\` (KHÔNG Figma): `product-card-03.png` (1045x712, modal) và `product-card-03.setting.png` (panel Theme settings). KHÔNG có: ảnh mobile, ảnh drawer, ảnh mọi trạng thái ngoài "mở". Số đo px ảnh (±2), giả định 1:1 CSS px; màu đo từ pixel (chữ mảnh khử răng cưa nên chỉ gần đúng). Chỉ sự thật + câu hỏi.

## 1. Tổng quan
Cửa sổ xem nhanh mở từ nút "CHOOSE OPTIONS" của product-card (collection, home...). Chọn Color, Size, số lượng; thêm giỏ, mua ngay, hoặc sang trang sản phẩm. Ảnh là modal giữa màn hình, trang sau tối và mờ.

## 2. Cây cấu trúc
1. Cột trái: ảnh sản phẩm (carousel, 12 vạch chỉ báo ngang đáy, vạch 1 đang chọn).
2. Cột phải: vendor "DEV-SOMEHOW" > tiêu đề 2 dòng in hoa > giá "2.300.000₫" > vạch kẻ > Color (nhãn + tên "CHOCOLATE BROWN", 2 ô màu chữ nhật) > Size (nhãn + "2XL", 8 ô: 2XL XL L M S / XS XXS 3XL) > stepper (− 1 +) + ADD TO CART > BUY IT NOW (full rộng) > liên kết VIEW DETAILS.
3. Nút đóng góc trên phải.
Gợi ý ngữ nghĩa: `<dialog>` modal có tên; tiêu đề `h2`; Color/Size là radiogroup (fieldset+legend); ADD TO CART là submit form `/cart/add`; VIEW DETAILS là `<a>`; đóng là `<button>` có nhãn. Có sẵn: `snippets/overlay-dialog.liquid` (variant modal), `quantity-input.liquid`, `carousel.liquid`.

## 3. Bố cục (desktop; mobile KHÔNG có trong ảnh)
| Phần | Đo | Tin cậy |
|---|---|---|
| Modal | x 80..1045 (965), y 67..690 (623); mép phải trùng mép ảnh, có thể bị cắt (D1) | trung bình |
| Cột trái (ảnh) | 483 x 603, nền xám nhạt; dải 20px dưới thuộc nền modal; khung sáng ~347 x 525 chứa ảnh, không lấp đầy cột | thấp |
| Vạch chỉ báo | 12 vạch, y 629, đang chọn ~20 rộng, còn lại ~14, cao 2-3, khe ~6 | thấp |
| Cột phải | rộng 482; lề trái 48 (x 611), phải ~48 (x 997) | trung bình |
| Vendor / giá | chữ ~11-12 xám in hoa / ~20 | trung bình |
| Tiêu đề | bước dòng 37, chữ ~34-36, in hoa, giãn chữ âm, nhẹ | thấp |
| Vạch kẻ | y 276, rộng 386, 1px | cao |
| Nhịp dọc | giá→vạch ~39, vạch→Color 36, ô màu→Size ~34, size→stepper 28 | thấp |
| Ô màu | 64 x ~25, khe 16; chọn: gạch chân 2px | trung bình |
| Ô size | 64 x 36, bước 76 (khe 12), 5 ô/hàng, khe dọc ~13, xuống hàng | trung bình |
| Stepper / ADD TO CART | 120 x 45 / 258 x 45, khe 8; viền 1px dark / nền dark | trung bình |
| BUY IT NOW | 386 x 44, nền dark, cách trên 8 | trung bình |
| VIEW DETAILS | y 653, chữ ~12 in hoa, gạch chân, trái | trung bình |
| Nút đóng | 28 x 28 vuông, viền đen ~1-2px, bo 0-2, icon ~10, cách mép phải ~20, trên ~21 | trung bình |
Cột trái ~50%. Nội dung dài, cuộn: không có trong ảnh (D2). Nền sau: tối ~45% (#8D8F93 trên nền sáng), có vẻ blur.

## 4. Ánh xạ token
Màu đo: nền modal #F7F9FD, cột ảnh #EFF1F5, đậm #181A1E, viền ô size #E6E8EC, xám phụ #74767A. Scheme-1 thật (`config/settings_data.json:32-46`, token-map 352-357) là #111/#FFF, phụ #646464, nền phụ #F9F9F9: lệch (D3).
| Thuộc tính | Ảnh | Token | Tầng gợi ý |
|---|---|---|---|
| Nền modal / cột ảnh | #F7F9FD / #EFF1F5 | `--stf-scheme-bg` / `--stf-scheme-bg-secondary` | động toàn cục (scheme của setting quick view/modal) |
| Chữ, nền nút, chữ nút | #181A1E, #FFFFFF | `--stf-scheme-text`, `--stf-button-primary-bg`, `--stf-button-primary-text` | như trên |
| Chữ phụ | #74767A | `--stf-scheme-text-secondary` | như trên |
| Viền ô size, vạch kẻ | #E6E8EC | `--stf-input-border`, `--stf-scheme-border` | như trên |
| Backdrop | đen ~45%, blur | `--stf-overlay-backdrop-opacity`, `--stf-overlay-backdrop-blur` | động toàn cục |
| Padding cột phải | 48 | `--stf-space-48` | tĩnh block |
| Khoảng cách | 8, 12, 16, 24, 28, 32, 36 | `--stf-space-8/-12/-16/-24/-28/-32/-36` | tĩnh block |
| Ô size, ô màu rộng | 64 x 36 | `--stf-size-64`, `--stf-size-36` | tĩnh block |
| Cao nút/stepper | 44-45 | `--stf-size-44` (`--stf-bh-md`) | tĩnh block |
| Nút đóng | 28 | `--stf-size-28` | tĩnh |
| Viền 1 / 2 | | `--stf-border-thin` / `--stf-border-bold` | tĩnh |
| Bo | 0; nút đóng 0-2 | `--stf-radius-3xs` (nếu có bo) | tĩnh |
| Chữ | tiêu đề ~34-36; giá ~20; thân ~12; nút ~12 đậm | `--stf-fs-5xl`, `--stf-fs-2xl`, `--stf-fs-sm`, `--stf-ff-button`, `--stf-fw-button` | preset (số preset: D5) |
| Thời lượng/easing | không có trong ảnh | `--stf-duration-base`, `--stf-ease-out` (có `base.css:181-182`, KHÔNG có trong token-map) | |
Ô màu và màu swatch: dữ liệu merchant, không token.

## 5. Trạng thái
Có trong ảnh: mở (biến thể Chocolate Brown/2XL chọn sẵn, số lượng 1); ô màu chọn (gạch chân 2px, hiện tên màu); ô size chọn (viền đậm 2px); ô size hết hàng S, XXS (chữ gạch ngang, viền và chữ nhạt); "−" nhạt khi số lượng 1.
Không có trong ảnh: đóng, hover, focus-visible (nút đóng viền đen đậm có thể là focus, D7), active, đang tải, lỗi thêm giỏ, sản phẩm 1 biến thể, sản phẩm hết hàng hoàn toàn, ô màu hết hàng, sau khi thêm giỏ (cart drawer: xem `Cart drawer-01.png`, chưa đối chiếu), dạng drawer.

## 6. Chuyển động
Không có trong ảnh (mở/đóng, đổi ảnh, chuyển carousel, đổi ảnh theo màu). Token có sẵn: `--stf-duration-base`, `--stf-ease-out`. Cần `prefers-reduced-motion`; không animate layout.

## 7. Tài nguyên
12 ảnh sản phẩm trong modal, không phải LCP của trang. Icon (người dùng xuất SVG; không Figma): `close` (có `assets/close.svg`), `minus`, `plus` (có). Font theme: tiêu đề nhẹ, nhãn/nút đậm.

## 8. Nội dung và i18n
Dịch: "Color", "Size", "Add to cart", "Buy it now", "View details", nhãn đóng, "Quantity", tăng/giảm, "Sold out", thông báo đang tải/lỗi (ảnh không có). In hoa do CSS. Merchant nhập: vendor, tiêu đề, giá, tên option, ảnh, màu swatch. Giá theo định dạng tiền shop. Tiêu đề dài, RTL: không có trong ảnh.

## 9. Setting
| Setting | Id, kiểu, mặc định | Trạng thái | Trích |
|---|---|---|---|
| Show quick view | `card_quick_view_show` checkbox true | CÓ SẴN | schema :1585; CSV 123 |
| Quick view color | `card_quick_view_color_scheme` scheme-1 | CÓ SẴN | schema :1591; CSV 124 |
| Quick view action | `card_quick_view_action` select drawer/modal, mặc định drawer | CÓ SẴN, ảnh là modal (D8) | schema :1597; CSV 125 |
| Quick view icon | `card_quick_view_icon` select expand/magnifier/eye, expand | CÓ SẴN, ảnh dùng nút chữ | schema :1613; CSV 126 |
| Quick add show/scheme/icon | `card_quick_add_show`, `_color_scheme`, `_icon` | CÓ SẴN | schema :1525-1537; CSV 120-122 |
| Backdrop, modal scheme | `overlay_backdrop_opacity` (0-60, 30), `overlay_backdrop_blur` (0-16, 12), `modal_color_scheme` | CÓ SẴN | schema ~1960-1980; CSV 159-161 |
| "Show quick buy" (bật) | không có id trùng nhãn (có "Show quick add") | nhãn khác (D10) | ảnh setting |
| "Show product size selector" (tắt; "Only shown if the product has only one option called Size") | không có | MỚI (chưa có); thuộc THẺ, không phải modal | = spec product-card U8 |
Ảnh panel dừng ở "Quick buy": không thấy action, icon, quick view. Mâu thuẫn: ảnh quick view là modal, mặc định CSV/schema là drawer.

## 10. Tương phản (WCAG, Node)
| Cặp | Tỉ lệ | Ngưỡng | KQ |
|---|---|---|---|
| Chữ #181A1E / #F7F9FD | 16,53 | 4,5 | Đạt |
| Vendor, nhãn #74767A / #F7F9FD | 4,32 | 4,5 | TRƯỢT |
| Chữ ô size #686A6E / #F7F9FD | 5,14 | 4,5 | Đạt |
| Chữ ô size hết hàng #6A6C70 / #F7F9FD | 4,99 | 4,5 | Đạt (disabled được miễn) |
| "−" tối thiểu #B9BBBF / #F7F9FD | 1,82 | 4,5 | TRƯỢT (miễn nếu disabled) |
| Chữ nút #FFF / #181A1E | 17,42 | 4,5 | Đạt |
| Viền ô size #E6E8EC / #F7F9FD | 1,16 | 3 | TRƯỢT |
| Viền ô size hết hàng #F1F3F7 | 1,05 | 3 | TRƯỢT (disabled) |
| Viền chọn, stepper, nút đóng | 16,53 / 16,53 / 18,20 | 3 | Đạt |
| Ô màu #8A4C2B, #020408 / nền | 6,33 / 19,47 | 3 | Đạt |
| Vạch chưa chọn #ADAFB3 / #EFF1F5 | 1,94 | 3 | TRƯỢT |
| Vạch đang chọn #181A1E / #EFF1F5 | 15,41 | 3 | Đạt |
Với scheme-1 thật: chữ #111/#FFF 18,88; phụ #646464/#FFF 5,92 (/#F9F9F9 5,62); nút 18,88: Đạt. `--stf-input-border` #E8E8E8/#FFF 1,23 và `--stf-scheme-border` 1,24: TRƯỢT (viền ô size trượt ở cả hai bộ màu).
Trượt: 4 cặp có ý nghĩa (nhãn phụ ở màu ảnh, viền ô size, vạch chưa chọn, "−" nếu không disabled), +1 chỉ disabled.
Vùng chạm: nút đóng 28 (đạt 24, dưới 44); ô size 64x36 và ô màu 64x~25 đạt 24 (sát); nút 44-45 đạt; VIEW DETAILS chỉ cao chữ ~14: TRƯỢT 24 nếu không nới vùng bấm; vạch chỉ báo cao 2-3: TRƯỢT nếu bấm được (D9). Focus: chỉ nút đóng có thể là focus. Không chỉ dựa vào màu: ô màu có gạch chân + tên; size hết hàng có gạch ngang.

## 11. Rủi ro hiệu năng, a11y
12 ảnh: chỉ tải khi mở, lười, tỉ lệ cố định tránh CLS. Dữ liệu biến thể/form nạp khi mở, không nhân DOM mọi thẻ. Backdrop blur tốn GPU. Cần nhốt focus, trả focus, khóa cuộn, live region khi thêm giỏ, nút disabled khi hết hàng. Mobile chưa có thiết kế.

## 12. Chưa ánh xạ (3)
1. Chiều rộng modal 965, cao cột ảnh 603 (không token; `overlay-dialog--modal` hiện `min(--stf-size-1200, 100% - inset)`; `base.css:57` size-1200 = 75rem nhưng token-map dòng 18 ghi 48: mâu thuẫn, U3).
2. Ô màu chữ nhật 64 x ~25 (không có `--stf-size-26`; thẻ có `--stf-card-swatch-width/-height`, giá trị trong modal khác).
3. Viền/chữ ô size hết hàng #F1F3F7, vạch chưa chọn #ADAFB3.

## 13. Câu hỏi (mặc định)
**Designer**
- D1. Mobile: bố cục? Mép phải modal có bị cắt? MĐ: 1 cột, ảnh trên, đóng góc phải; không cắt (965).
- D2. Nội dung dài cuộn ở đâu? MĐ: chỉ cột phải.
- D3. Scheme của modal (#F7F9FD/#181A1E) khác scheme-1? MĐ: dùng scheme-1.
- D4. Nút đóng: vuông 28 viền đen (ảnh) hay tròn 36 nền phụ (overlay-dialog hiện có)? MĐ: theo ảnh, vùng chạm 44.
- D5. Preset chữ cho tiêu đề, giá, nhãn, nút? MĐ: như bảng 4.
- D6. Ô size hết hàng bấm được hay disabled? MĐ: disabled, gạch ngang.
- D7. Hover, focus, active, đang tải, lỗi? Nút đóng viền đen là focus? MĐ: focus toàn cục; đang tải = nút disabled + live region.
- D8. Modal (ảnh) hay drawer (mặc định setting)? MĐ: modal; drawer cùng nội dung 1 cột.
- D9. Đổi ảnh: vạch bấm được, vuốt, mũi tên? Chọn màu đổi ảnh? MĐ: vuốt + vạch bấm được (24px); chọn màu đổi ảnh đầu.
- D10. "Show quick buy" / "size selector" ứng với id nào? MĐ: đổi nhãn `card_quick_add_show`; size selector không thêm.
- D11. Sản phẩm 1 biến thể, hết hàng: BUY IT NOW và nút? MĐ: 1 biến thể ẩn Color/Size; hết hàng: "Sold out" disabled, ẩn BUY IT NOW.
**Người dùng**
- U1. Đổi mặc định `card_quick_view_action` thành `modal`? MĐ: có (foundation request).
- U2. Sau thêm giỏ: đóng modal, mở cart drawer? MĐ: có.
- U3. Ghi foundation-requests mâu thuẫn `size-1200` (token-map 48 vs base.css 75rem)? MĐ: có.
