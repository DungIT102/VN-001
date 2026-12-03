# Block Spec: cart-drawer (PRD-07, giỏ hàng dạng drawer)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id; người dùng "ok" 2026-11-29). Ngày lập: 2026-12-02. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Ảnh đã đọc: `Cart drawer-01.png` (1597x1013, giỏ RỖNG), `Cart drawer-02.png` (1614x1020, giỏ CÓ 2 dòng), `Cart drawer-03_setting.png` (295x881, panel setting section "Cart drawer", bị cắt ở đáy). Ngữ cảnh: `Home page.png`, `Header-01.png` chỉ tham chiếu qua `docs/specs/site-header.md` (không đọc lại; cart ở header: icon + bong bóng, hook `[data-cart-count]` trong `docs/impact-map.md:41`). Không gọi Figma MCP.

Cách đo: đọc pixel PNG bằng canvas Chromium (Playwright trong `tools/`). Đơn vị "px ảnh"; coi 1:1 = CSS px (căn cứ: panel đo 600 px = đúng `min(--stf-size-600, 100%)` của overlay-dialog, và chữ nhỏ 12 px khớp thang token; vẫn là giả định). Màu hex là pixel thật; chữ nhỏ có răng cưa nên điểm tối nhất của chữ lệch sáng hơn màu thật. Ảnh 01 bị cắt: panel đo 597 px (x 1000-1596), ảnh 02 đủ 600 (x 1008-1607, mép cửa sổ editor ở x 1608-1611). Mọi số đo "ước lượng" nếu không ghi khác.

## 1. Tổng quan
- Tên: cart-drawer. Drawer giỏ hàng trượt từ PHẢI (panel dính mép phải cửa sổ), nằm trong "Overlay group" của editor (cùng Search drawer, Newsletter popup; dưới "Header group"). Nội dung trang phía sau bị mờ + tối (backdrop phủ kín từ mép trên, KHÔNG thấy header đặc phía trên backdrop; khác ảnh menu-drawer).
- Là một SECTION trong Overlay group (cây editor ảnh 01/02: "Cart drawer" > "Add block"): có thể thêm block con (loại block: không biết, xem Q5).
- Nơi dùng: mọi template (nút giỏ ở header, hành động "sau khi thêm vào giỏ" = mở drawer). Ghi chú trên panel setting: "Cart drawer won't appear to your customers if you have set the cart type to Page in the global theme settings." (xem mục 9: setting "cart type" không có trong repo).
- Hai trạng thái có ảnh: giỏ rỗng (01) và giỏ 2 dòng, đã đặt ghi chú/ước tính phí ship thu gọn, có nút checkout (02).
- Panel setting cho thấy các phần có thể BẬT mà ảnh drawer KHÔNG vẽ: cross-sell ("You may also like"), nút View cart, ô đồng ý điều khoản, nhập mã giảm giá: Q3.

## 2. Cây cấu trúc (từ trên xuống, trong panel)
Ảnh 02 (có hàng), toạ độ y px ảnh, panel x 1008-1607:
1. **Thanh trên** cao 72 px + kẻ dưới 1 px (y 72, #E8E8E8): bên TRÁI nút đóng tròn 28x28 (x 1028-1055, y 24-51, nền #EDEDED, icon X nhỏ bên trong); GIỮA (tâm x ≈ 1308 = tâm panel) icon giỏ 16x14 + chữ "CART (2)" (số lượng trong ngoặc; ảnh 01: "CART" không có số). Bên phải thanh trên: trống.
2. **Vùng danh sách dòng hàng** (cuộn; y 73-799): mỗi dòng gồm [ảnh sản phẩm 88 px rộng] [cột chữ] [giá, căn phải ngang hàng tên]:
   - Ảnh: 88x117 (dòng 1), 88x132 (dòng 2): chiều cao KHÁC nhau (tỉ lệ ≈ 3:4 và 2:3), tức ảnh theo tỉ lệ gốc, không cắt về một tỉ lệ cố định (hoặc dữ liệu thử khác nhau: Q6).
   - Tên sản phẩm: chữ in hoa, nhỏ ("PLEATED MIDI DRESS (NEW)", "FIELD JACKET (VARIANT IMAGE BEYOND FIRST 6)"), màu text.
   - Biến thể: dưới tên, in hoa, màu phụ ("EMERALD GREEN / XS", "YELLOW / S"): các giá trị option nối bằng " / ".
   - Giá: góc trên phải của dòng, ngang hàng tên ("89₫", "159₫"; xem mục 8 về tiền tệ).
   - Bộ chỉnh số lượng: khung chữ nhật viền 1 px #E8E8E8, 105x32, ba ô: nút "−" | số (giữa) | nút "+"; không thấy vạch ngăn giữa các ô.
   - KHÔNG thấy: nút/liên kết XÓA dòng, giá gạch (compare-at), giảm giá theo dòng, đơn giá, tổng dòng, thuộc tính tuỳ chỉnh (line properties), gói đăng ký (selling plan), cảnh báo hết hàng/giới hạn: xem mục 5, Q4.
3. **Thanh hành động hai nửa** (y 800-851, kẻ trên và kẻ dưới 1 px #E8E8E8, vạch dọc giữa x 1308 #E8E8E8): nút trái "ORDER NOTE" (icon nhỏ + chữ, icon dạng ô vuông có bút), nút phải "ESTIMATE SHIPPING" (icon nhỏ + chữ, icon dạng hộp), mỗi nút một nửa panel (≈ 300 px), cao 50, chữ in hoa nhỏ, căn giữa trong nửa của mình. Ứng với setting "Show cart note" và "Show shipping estimator". Nội dung SAU khi bấm (ô ghi chú, form ước tính ship): KHÔNG có trong ảnh (Q2).
4. **Chân (cố định đáy panel, y 852-1012)**: dòng "TOTAL" (trái) + "248 VND" (phải, tổng 89+159), nút "CHECKOUT" toàn bề rộng nội dung (536x45, nền tối, chữ trắng in hoa, góc vuông), dòng chữ nhỏ căn giữa màu phụ "TAXES AND SHIPPING CALCULATED AT CHECKOUT" (ứng với "Show taxes/shipping text"). Không có nút "View cart" (setting đang TẮT), không có ô điều khoản (TẮT), không có ô mã giảm giá (TẮT), không có nút thanh toán nhanh (setting toàn cục `cart_accelerated_checkout` mặc định BẬT nhưng ảnh không vẽ).
   - Vùng danh sách và chân tách rời: chân dính đáy, giữa 370 và 800 trống khi ít hàng (ảnh 02): nghĩa là danh sách là vùng cuộn, chân không trôi theo.
5. **Giỏ rỗng (ảnh 01)**: sau thanh trên (có "CART" không số), nội dung căn GIỮA cả ngang lẫn dọc trong vùng còn lại (nhóm chữ+nút: y 495-594, tâm 544 ≈ tâm vùng 74-1012): tiêu đề "YOUR CART IS EMPTY" (chữ lớn in hoa, tracking chặt, cap cao ≈ 20) và nút "CONTINUE SHOPPING" (210x45, nền tối, chữ trắng, góc vuông) cách tiêu đề ≈ 35 px (cap dưới 514 → nút trên 550). Không có chân (không total, không checkout), không có tab note/ship, không có gợi ý sản phẩm/bộ sưu tập (dù setting toàn cục `cart_empty_products`/`cart_empty_collections` có: Q3).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Dialog modal tên truy cập "Cart" (chữ thanh trên); `snippets/overlay-dialog.liquid` có sẵn dùng được cho `drawer-end`; danh sách dòng hàng là `<ul>`/`<li>`; tên sản phẩm là liên kết tới trang sản phẩm (ảnh không cho biết liên kết hay không: Q4); tên + biến thể + giá trong `li`; stepper là `input type=number` hoặc nhóm nút có nhãn; cập nhật số lượng/tổng cần `aria-live` (thông báo "đã cập nhật giỏ"); "ORDER NOTE" và "ESTIMATE SHIPPING" là nút có `aria-expanded` (`<details>` cũng khả thi) vì mở ra nội dung; "CHECKOUT" là nút gửi form `/cart` hoặc liên kết `/checkout`; giỏ rỗng: tiêu đề + liên kết "Continue shopping" (liên kết, không phải nút, vì điều hướng).

### Overlay-dialog có sẵn (sự thật từ `snippets/overlay-dialog.liquid` và `docs/specs/menu-drawer.md` mục 2)
- Biến thể `drawer-end` (mặc định): panel dính phải, rộng `min(--stf-size-600 = 37.5rem = 600 px, 100%)` từ 48em, 100% dưới 48em; nền theo `drawer_color_scheme`; thanh trên có `h2` tiêu đề + nút đóng CUỐI hàng (36x36 tròn, nền `--stf-scheme-bg-secondary`), kẻ dưới `--stf-border-thin`; thân cuộn; `footer` render khi có nội dung; backdrop `overlay_backdrop_opacity` 30% + blur `overlay_backdrop_blur` 12 px; chuyển động `transform`+`opacity` `--stf-duration-base` `--stf-ease-out`.
- Khác biệt thiết kế so với có sẵn (sự thật, không giải pháp): (a) nút đóng ở TRÁI, 28x28 (có sẵn: cuối hàng, 36x36); (b) tiêu đề "CART (n)" và icon giỏ nằm GIỮA tuyệt đối trong panel (có sẵn: tiêu đề trái); (c) nền nút đóng đo #EDEDED, scheme-1 `bg-secondary` là #F9F9F9 (lệch, Q8); (d) thanh trên cao 72+1 (có sẵn: 16+36+16 = 68 + kẻ); (e) panel 600 khớp có sẵn.

## 3. Bố cục và responsive
Số đo (px ảnh 02; panel x 1008-1607):
| Phần | Đo | Ghi chú |
|---|---|---|
| Panel | rộng 600, cao hết khung; nền #FFFFFF; không bóng đổ cạnh thấy được | khớp `--stf-size-600` |
| Thanh trên | cao 72 + kẻ 1 px (#E8E8E8) ở y 72 | |
| Nút đóng | 28x28 tròn, offset trái 20 (x 1028), tâm dọc y 37,5 (giữa thanh trên) | |
| Icon giỏ | 16 rộng x 14 cao, x 1261-1276 | |
| Chữ "CART (2)" | x 1293-1354 (rộng 62), cao 16 gồm ngoặc (cap ≈ 11-12) | khoảng icon → chữ 17; cả cụm (1261-1354) tâm x 1307,5 ≈ tâm panel 1308 |
| Lề ngang nội dung | trái 32 (x 1040), phải 32 (giá kết thúc x 1575; nút checkout x 1040-1575) | = `--stf-size-32`; `--stf-layout-padding` ≥ 1200px cũng 32, 48-1200: 24 (không rõ tuân theo hay cố định: Q8) |
| Đệm trên danh sách | 32 (kẻ y 72 → đỉnh ảnh dòng 1 y 105) | |
| Dòng hàng | ảnh 88 rộng; cột chữ bắt đầu x 1152 (cách ảnh 24); giá căn phải (kết thúc x 1575) | cột chữ căn GIỮA THEO CHIỀU DỌC so với ảnh: dòng 1 ảnh y 105-221 (tâm 163), khối chữ+stepper y 128-201 (tâm 164,5); dòng 2 ảnh 238-369 (tâm 303,5), khối chữ 268-341 (tâm 304,5) |
| Khoảng giữa hai dòng | 16 (221 → 238) | không có kẻ giữa dòng |
| Trong cột chữ | tên cap-top y 128, biến thể y 145 (cách 17), đỉnh stepper y 170 (cách 14 từ đáy chữ biến thể 156) | |
| Stepper | 105x32 (x 1152-1256), viền 1 px #E8E8E8; "−" tâm x 1172,5 (cách mép trái 20,5), số tâm 1203,5, "+" tâm 1235,5 (cách mép phải 20,5); glyph +/- rộng 8 px | góc bo: không xác định (nhìn thẳng); vùng chạm mỗi nút ≈ 32-41 x 32 |
| Thanh hành động | kẻ trên y 800, kẻ dưới y 851, cao 50; hai nửa bằng nhau, vạch giữa x 1308; chữ ORDER NOTE x 1108-1208, ESTIMATE SHIPPING x 1385-1530 (cao chữ 11, icon trong khoảng đó) | gap icon → chữ ≈ 10 |
| Dòng TOTAL | chữ y 883-892 (cap 10), cách kẻ 851 đến cap 32 | "TOTAL" trái x 1040, giá trị phải kết thúc x 1575 |
| Nút CHECKOUT | x 1040-1575 (536 rộng), y 913-957 (45 cao), góc vuông, nền #1C1C1C, chữ trắng, in hoa, căn giữa | cách dòng TOTAL (đáy cap 892) 21 |
| Dòng thuế/ship | chữ y 973-981 (cap 9), x 1161-1453 (rộng 293 cho 41 ký tự), căn giữa, màu phụ (#777777 điểm tối nhất) | cách nút 16; tracking rộng; đáy chữ → đáy panel ≈ 31 |
| Giỏ rỗng (ảnh 01) | tiêu đề cap y 495-514 (≈ 20; cỡ chữ ≈ 28), x 1181-1420; nút 210x45 (x 1195-1405, y 550-594) | căn giữa dọc+ngang |
Responsive/nội dung:
- Chỉ có ảnh DESKTOP (rộng ≥ 1600). KHÔNG có ảnh mobile của drawer: bề rộng panel dưới 48em (có sẵn 100%), cỡ ảnh dòng, lề, chữ: KHÔNG có dữ kiện (Q1).
- Co giãn/cố định (suy từ ảnh): panel rộng cố định 600 (hoặc 100% hẹp); cột chữ co giãn, giá cố định phải; ảnh 88 cố định; chân cố định đáy; danh sách cuộn.
- Nội dung dài: tên dài nhất trong ảnh 308 px (≈ 43 ký tự) vẫn 1 dòng, còn chỗ (tối đa rộng ≈ 395 px đến giá); tên dài hơn xuống dòng/cắt: không biết (Q4). Nhiều hàng: cuộn (suy từ khoảng trống giữa danh sách và chân), chưa thấy ảnh. Nhiều biến thể option: không thấy.

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`), `theme-settings.csv`, `assets/base.css`, `snippets/css-variables.liquid`. Scheme của drawer: `drawer_color_scheme` mặc định `scheme-1` (settings_data: text #111111, text_secondary #646464, bg #FFFFFF, bg_secondary #F9F9F9, border rgba(17,17,17,0.1), button_primary_bg #111111, text #FFFFFF); panel setting hiện thanh chọn scheme riêng cho section (scheme-1 đang chọn): xem mục 9.
| Thuộc tính | Giá trị đo | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF | `--stf-scheme-bg` | động toàn cục/theo scheme | khớp scheme-1 |
| Chữ chính (tên, giá, total, số lượng, tiêu đề, nút đóng icon) | tối nhất #1C1C1C (răng cưa) | `--stf-scheme-text` (#111111) | động theo scheme | lệch 11 đơn vị do răng cưa/ảnh; xem Q7 về nền nút #1C1C1C |
| Chữ phụ (biến thể, dòng thuế/ship) | điểm tối nhất #777777 | `--stf-scheme-text-secondary` (#646464) | động theo scheme | chữ nhỏ mảnh: điểm tối nhất sáng hơn màu thật; coi là khớp (không chắc) |
| Kẻ thanh trên, kẻ hai bên thanh hành động, vạch giữa | #E8E8E8 (1 px) | `--stf-scheme-border` (rgba(17,17,17,0.1) trên trắng = #E7E7E7) + `--stf-border-thin` | tĩnh dùng chung (overlay-dialog có) | xấp xỉ; khung stepper cùng #E8E8E8 |
| Viền khung stepper | #E8E8E8 (1 px) | `--stf-input-border` (#E8E8E8; token-map #367) | động theo scheme | khớp đúng giá trị hơn `--stf-scheme-border` |
| Nền nút đóng | #EDEDED | `--stf-scheme-bg-secondary` = #F9F9F9 | | LỆCH (237 vs 249): CHƯA ÁNH XẠ (Q8) |
| Nút CHECKOUT / CONTINUE SHOPPING nền | #1C1C1C (đặc, không răng cưa) | `--stf-button-primary-bg` (#111111) | động theo scheme | LỆCH 11 đơn vị: trùng `--stf-scheme-shadow` #1C1C1C (token-map #358): không rõ nút dùng màu nào (Q7) |
| Chữ nút | #FFFFFF | `--stf-button-primary-text` | | khớp |
| Cao nút | 45 (đo 44-45 do biên) | `--stf-bh-md` (44) | tĩnh | không chắc 44 hay 45; bh-lg = 48 không khớp |
| Góc bo nút/stepper | 0 (nút kín thẳng, hàng đầu rộng đủ 536 px) | `--stf-radius-*` không dùng | | nút có sẵn của theme (`snippets/button.liquid`) có radius mặc định hay không: chưa kiểm (Q9) |
| Nút đóng: cỡ + bo | 28x28, tròn | `--stf-size-28` + `--stf-radius-full` | tĩnh | khớp; có sẵn overlay-dialog là 36 (`--stf-size-36`) |
| Lề ngang | 32 | `--stf-size-32` hoặc `--stf-pd-desktop` (32) | tĩnh | |
| Khoảng giữa các dòng | 16 | `--stf-size-16` / `--stf-space-16` | tĩnh | |
| Ảnh sản phẩm rộng | 88 | không có token 88 (có `--stf-size-80`, `--stf-size-100`) | | CHƯA ÁNH XẠ |
| Gap ảnh → cột chữ | 24 | `--stf-size-24` / `--stf-space-24` | tĩnh | |
| Gap tên → biến thể | cap-top cách 17 | thuộc line-height: chưa tách | | |
| Gap biến thể → stepper | 14 (từ đáy chữ) | `--stf-size-12` hoặc `--stf-size-16` | | CHƯA ÁNH XẠ chắc |
| Stepper cao/rộng | 32 / 105 | `--stf-size-32` (cao); 105 không có token | | rộng CHƯA ÁNH XẠ (suy ra: 3 ô ≈ 35) |
| Cao thanh hành động | 50 | không có token 50 (`--stf-size-48`, `--stf-size-56`) | | CHƯA ÁNH XẠ |
| Cao thanh trên | 72 + kẻ | `--stf-size-72`? (không tìm trong token-map: có 64, 80) | | CHƯA ÁNH XẠ |
| Đệm trên danh sách | 32 | `--stf-size-32` | | |
| Cỡ chữ tên/biến thể/ship/note tab | cap ≈ 9-10, ≈ 12-13 px | `--stf-fs-sm` (12)/`--stf-fs-md` (12/13) | preset chữ | chưa chọn preset (Q10); nhóm chữ in hoa tracking rộng (dòng thuế) ≈ `--stf-ls-wider-*` |
| Cỡ chữ "CART (n)" | ≈ 16 (cap 11-12) | `--stf-fs-xl` (mobile 16)/`--stf-fs-base` (desktop 16) | | token cùng giá trị 16 ở hai thang, mơ hồ |
| Cỡ chữ TOTAL/giá | cap 10 ≈ 13-14 | `--stf-fs-lg` (14 desktop)/`--stf-fs-md` (13 desktop) | | không chắc |
| Cỡ chữ tiêu đề giỏ rỗng | cap ≈ 20 ≈ 28 | `--stf-fs-5xl` (28 thang nhỏ, 36 thang lớn)/`--stf-fs-4xl` (30 desktop) | | không rõ đang ở thang nào (Q10); tracking âm (tight) |
| Họ chữ | grotesque (cùng theme) | `--stf-ff-body` / `--stf-ff-heading` / `--stf-ff-product-name` / `--stf-ff-product-price` / `--stf-ff-button` | động toàn cục | token tên SP/giá có sẵn (token-map #127-128); chưa rõ ảnh dùng token nào |
| In hoa | tên, biến thể, nhãn, nút, tiêu đề, note | không có setting "uppercase" cho các nhóm này (chỉ `type_menu_uppercase`) | | CHƯA ÁNH XẠ (Q10) |
| Backdrop | tối nhẹ + blur lớn | `--stf-overlay-backdrop-color`, `--stf-overlay-backdrop-filter` | động toàn cục | như menu-drawer, không đối chiếu được |
| Đổ bóng cạnh panel | không thấy | N/A | | |
| Thời lượng/easing | KHÔNG có (ảnh tĩnh) | `--stf-duration-base`, `--stf-ease-out` (có sẵn overlay-dialog) | | mục 6 |
| Lỗi/cảnh báo (suy ra, KHÔNG có trong ảnh) | n/a | `--stf-status-danger` #CE2C31, `--stf-status-warning` #CC4E00 | | chỉ ghi token tồn tại, thiết kế chưa vẽ |
| Bong bóng số lượng ở header | n/a | `cart_bubble_bg` (#111111), `cart_bubble_text` (#FFFFFF) | | ngoài drawer (PRD-04/07 hook); `bien_css` của hai dòng này bị `#NAME?` |
Ghi chú `theme-settings.csv`: cột `bien_css` bị `#NAME?` ở mọi dòng "Biến CSS" (ví dụ dòng 54, 55, 160, 161): không dùng cột này, đã tra `css-variables.liquid` và `token-map.csv` thay; các dòng `cart_*` (128-142) và `drawer_color_scheme` (158) đều ghi "Chưa nối".

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Đóng / mở | Mở thấy ở cả hai ảnh | |
| Giỏ rỗng | CÓ (ảnh 01) | tiêu đề + nút; không gợi ý sản phẩm/bộ sưu tập |
| Có hàng, 1-2 dòng | CÓ (ảnh 02) | |
| Nhiều hàng (cuộn) | KHÔNG | cuộn trong vùng danh sách, chân dính: suy ra, chưa vẽ |
| Mở "Order note" (ô nhập), mở "Estimate shipping" (form quốc gia/tỉnh/mã bưu điện, kết quả, lỗi) | KHÔNG | Q2 |
| Đang tải/cập nhật (đổi số lượng, thêm hàng, xóa, tính ship) | KHÔNG | không có spinner, không mờ dòng, không khóa nút |
| Xóa dòng (nút/liên kết xóa) | KHÔNG | không thấy cách xóa; số lượng về 0? Q4 |
| Lỗi (hết hàng, vượt tồn kho, lỗi mạng khi cập nhật) | KHÔNG | |
| Giới hạn số lượng (tối đa/tối thiểu/bội số), nút "+" tắt khi chạm trần | KHÔNG | |
| Dòng hết hàng/không còn bán | KHÔNG | |
| Giá gạch/giảm giá dòng; mã giảm giá áp dụng (setting "Allow discount application" TẮT) | KHÔNG | khi BẬT: ô mã + danh sách mã chưa thiết kế (Q3) |
| Thanh miễn phí vận chuyển (setting toàn cục `cart_free_shipping_show` mặc định BẬT; panel nói "Free shipping bar can be configured in global cart settings") | KHÔNG thấy ở hai ảnh | có thể do chưa chọn sản phẩm ngưỡng; vị trí/hình dạng chưa thiết kế (Q3) |
| Cross-sell "You may also like" (setting BẬT trong ảnh 03) | KHÔNG thấy trong ảnh drawer | ảnh 02 không có khối này dù Enable cross-sell BẬT (có thể do chưa có gợi ý): Q3 |
| Ô đồng ý điều khoản (setting TẮT); nút View cart (TẮT) | KHÔNG | chỉ có setting |
| Hover/active/focus-visible: tên, ảnh, nút +/−, nút đóng, hai nút hành động, nút checkout, nút continue | KHÔNG | hover nút theo scheme: `--stf-button-primary-bg-hover` #202020 có token, chưa xác nhận dùng |
| Disabled (nút "−" khi số lượng 1? nút checkout khi chưa tick điều khoản) | KHÔNG | |
| Mobile (< 48em) | KHÔNG | Q1 |
| RTL | KHÔNG | |

## 6. Chuyển động
Ảnh tĩnh, không suy ra chuyển động nào của drawer: mở/đóng (hướng trượt phải suy từ vị trí panel), cập nhật số, thêm hàng mới vào danh sách, mở note/ship, đổi tổng: KHÔNG XÁC ĐỊNH (Q11). Dữ kiện gián tiếp: vỏ overlay-dialog có sẵn `translateX` + `opacity` + backdrop opacity, 0.3s `--stf-ease-out`; không gây layout. Nếu note/shipping mở bằng đổi chiều cao thì đó là thuộc tính gây layout (cờ cần lưu ý, thiết kế chưa nói).

## 7. Tài nguyên
- Ảnh bitmap: ảnh sản phẩm từng dòng, rộng 88 px CSS (cao theo tỉ lệ gốc, 117-132 px; tỉ lệ ảnh thay đổi theo dòng: 3:4 và 2:3 quan sát). Không ứng viên LCP (drawer đóng lúc tải trang); ảnh nạp theo dữ liệu giỏ, nên cần chỗ giữ kích thước để không xê dịch.
- Dữ liệu thử có tên "VARIANT IMAGE BEYOND FIRST 6" cho thấy ảnh dòng phải là ảnh của BIẾN THỂ (không chỉ ảnh đầu).
- Icon thấy trong drawer (đối chiếu `assets/`, tất cả viewBox 0 0 24 24; hình CHƯA KIỂM từng file, ảnh quá nhỏ):
| Tên file có sẵn | Vai trò | Kích thước khung trong ảnh | Ghi chú |
|---|---|---|---|
| `close.svg` (+ `close-small.svg`) | nút đóng | glyph ≈ 8-10 px trong nút 28 | có sẵn |
| `cart.svg` / `basket.svg` | icon giỏ ở thanh trên | 16 x 14 | hình giống giỏ đan có quai (giống icon header); file nào khớp: chưa kiểm (Q12) |
| `minus.svg`, `plus.svg` | stepper | glyph 8 px | có sẵn |
| `edit.svg`? | icon "ORDER NOTE" (ô có bút) | ≈ 11-12 px | chưa kiểm |
| `shipping.svg`? / `delivery.svg`? | icon "ESTIMATE SHIPPING" (hộp) | ≈ 11-12 px | chưa kiểm |
| `delete.svg`? | nút xóa dòng (nếu có) | | KHÔNG có trong ảnh |
  Không có node-id; không có file cần người dùng xuất mới nếu các icon có sẵn khớp (cần designer xác nhận: Q12). Thư mục `docs/specs/cart-drawer/assets/` chưa tồn tại.
- Font: một họ sans (theo theme), cỡ nhỏ in hoa (≈ 12-13), cỡ lớn ≈ 28 chỉ ở giỏ rỗng; weight: regular (nét mảnh), nút CHECKOUT có vẻ medium: không chắc.

## 8. Nội dung và i18n
- Chuỗi giao diện NGUYÊN VĂN trong ảnh (viết hoa là hiển thị; không biết in hoa do CSS hay do chuỗi gốc: Q10): "CART", "CART (2)", "YOUR CART IS EMPTY", "CONTINUE SHOPPING", "ORDER NOTE", "ESTIMATE SHIPPING", "TOTAL", "CHECKOUT", "TAXES AND SHIPPING CALCULATED AT CHECKOUT". Từ panel setting: "You may also like" (tiêu đề cross-sell, richtext do merchant sửa, mặc định chuỗi này). Cần thêm khóa dịch, kể cả `aria-label` (nút đóng, nút +/−, "xóa", vùng danh sách, vùng chân, thông báo cập nhật giỏ). Số lượng trong tiêu đề: "CART (n)" (n số mặt hàng hay số dòng: Q4).
- Setting toàn cục `cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link` (text: "Leave blank to use the text from the language file"): chuỗi mặc định ngôn ngữ chính là "YOUR CART IS EMPTY" / "CONTINUE SHOPPING" theo ảnh 01 (suy luận; chưa có khóa cart.* trong `locales/en.default.json`, grep `cart` chỉ ra `accessibility`-nhóm `cart`/`cart_items`).
- TIỀN TỆ (yêu cầu người dùng 2026-12-01: giá theo market, KHÔNG cứng VND/₫): ảnh hiển thị "89₫"/"159₫" (ký hiệu, đặt sau số, không mã) cho giá dòng và "248 VND" (mã) cho TOTAL; hai dòng dùng hai định dạng khác nhau trên cùng một giỏ (dòng: tiền với ký hiệu; total: tiền kèm mã). Định dạng thật (ký hiệu trước/sau, dấu phân cách, số lẻ, có/không mã) phải đi theo tiền tệ và định dạng tiền của market hiện tại; ảnh chỉ là một mẫu cho thị trường Việt Nam, không phải đặc tả. Giá trị mẫu "89₫" (89 đồng) chỉ là dữ liệu thử. Tính tổng, giảm giá, thuế luôn do Shopify trả về, không tự tính. Q13.
- Nội dung do merchant nhập: tên sản phẩm, option, tiêu đề cross-sell (richtext), thông điệp giỏ rỗng (setting), nhãn/liên kết nút giỏ rỗng, ghi chú đơn của khách (nhập ở ô note), sản phẩm/bộ sưu tập gợi ý (setting).
- Độ dài: tên ≤ ≈ 43 ký tự trong ảnh (1 dòng); cột chữ còn ≈ 395 px; dòng thuế/ship 41 ký tự in hoa một dòng (293 px): bản dịch dài hơn có thể xuống dòng (Q4).
- RTL: không có dữ kiện (nút đóng bên trái, panel bên phải: đảo thế nào khi RTL: Q14).

## 9. Setting đề xuất cho merchant (dữ kiện từ `Cart drawer-03_setting.png` + repo)
Panel setting của SECTION "Cart drawer" (nguyên văn nhãn; kiểu suy từ hình; mặc định = trạng thái hiện trên ảnh):
| Nhãn nguyên văn | Kiểu | Mặc định/ảnh | Info nguyên văn |
|---|---|---|---|
| (đoạn đầu) | paragraph | | "Cart drawer won't appear to your customers if you have set the cart type to Page in the global theme settings." và "Free shipping bar can be configured in global cart settings." (liên kết "global cart settings") |
| Color scheme | color_scheme (7 ô: 1 trắng đang chọn, 2 đen, 3 caro trong suốt, 4 xám nhạt, 5 vàng, 6 xám xanh đậm, 7 nâu) + liên kết "Edit scheme" | scheme-1 (ô trắng) | |
| Show cart note | toggle | BẬT | |
| Show shipping estimator | toggle | BẬT | |
| Show taxes/shipping text | toggle | BẬT | |
| Allow discount application | toggle | TẮT | |
| Show terms of service checkbox | toggle | TẮT | "Customers must check the box before proceeding to checkout. Configure your terms of service in your legal settings." (liên kết "legal settings") |
| Show view cart button | toggle | TẮT | |
| Show checkout button | toggle | BẬT | |
| (tiêu đề nhóm) Cross-sell | header + paragraph | | "Cross-sell uses product recommendations, and exclude products already in your cart." (liên kết "product recommendations") |
| Enable cross-sell | toggle | BẬT | |
| Title | richtext (thanh công cụ AI sparkle, Bold, Italic, Link; biểu tượng nguồn động ở góc phải) | "You may also like" | |
Panel bị CẮT ở đáy ngay sau "Title": còn setting nào bên dưới (số lượng gợi ý tối đa, bố cục, mở rộng…) và phần "Add block": KHÔNG biết (Q5).
Đối chiếu repo:
- `config/settings_schema.json` nhóm "Cart" (dòng 1639-1768) có TOÀN CỤC: `cart_note`, `cart_discounts` ("Allow discounts in cart"), `cart_installments`, `cart_accelerated_checkout`, `cart_shipping_calculator`, `cart_gift_wrapping`, `cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`, `cart_empty_collections` (collection_list, limit 8, dòng 1698), `cart_empty_products` (product_list, limit 12, dòng 1704), `cart_action_after_add` (none/drawer/page/checkout/custom, mặc định drawer), `cart_action_custom_link`, `cart_free_shipping_show` (mặc định true), `cart_free_shipping_product` (product). `theme-settings.csv` dòng 128-142 khớp danh sách này, tất cả "Chưa nối".
- Trùng khái niệm giữa setting section (ảnh) và toàn cục (repo): "Show cart note" ↔ `cart_note`; "Show shipping estimator" ↔ `cart_shipping_calculator`; "Allow discount application" ↔ `cart_discounts` (mặc định ảnh TẮT, toàn cục TRUE: mâu thuẫn mặc định); quan hệ (cái nào thắng khi cả hai có) chưa rõ (Q3).
- KHÔNG có trong repo: "cart type" (Page/Drawer; gần nhất là `cart_action_after_add` page/drawer nhưng đó là hành động sau khi thêm, không phải kiểu giỏ); "Show taxes/shipping text"; "Show terms of service checkbox"; "Show view cart button"; "Show checkout button"; "Enable cross-sell"; "Title" cross-sell; Color scheme riêng của section (toàn cục chỉ có `drawer_color_scheme`).
- `theme-settings.csv` cột `bien_css` bị `#NAME?`: đã ghi chú ở mục 4, không đoán.
Cố định (không có setting trong ảnh): hướng trượt phải, nút đóng trái, icon giỏ, thanh hành động hai nửa, bố cục dòng hàng, nhãn chữ (qua locale).

## 10. Kiểm tra a11y từ thiết kế
Tính bằng Node (công thức WCAG 2.x), màu scheme-1 mặc định (nền #FFFFFF):
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ chính #111111 / #FFFFFF | 18,88 | 4,5 | Đạt |
| Chữ phụ #646464 (biến thể, dòng thuế/ship) / #FFFFFF | 5,92 | 4,5 | Đạt |
| Chữ phụ đo được #777777 / #FFFFFF (chỉ tham chiếu: nếu màu thật là #777777) | 4,48 | 4,5 | TRƯỢT sát (0,02): nếu thiết kế thật dùng #777777 thì trượt; theo token `text-secondary` #646464 thì đạt: Q7 |
| Chữ nút #FFFFFF / #111111 (token) | 18,88 | 4,5 | Đạt |
| Chữ nút #FFFFFF / #1C1C1C (đo) | 17,04 | 4,5 | Đạt |
| Icon/glyph X #111111 / nền nút đóng #F9F9F9 (token) | 17,94 | 3 | Đạt |
| Icon X #111111 / #EDEDED (đo) | 16,13 | 3 | Đạt |
| Nền nút đóng #EDEDED / panel #FFFFFF | 1,16 | 3 (SC 1.4.11 nếu nền là dấu hiệu nhận biết nút) | Không đạt, nhưng glyph X (16,13) đã đủ nhận biết: ghi nhận, không tính trượt |
| Viền stepper #E8E8E8 / #FFFFFF | 1,23 | 3 (ranh giới điều khiển) | Không đạt viền; glyph +/− và số đạt 18,88: thông tin vẫn đọc được; ghi nhận |
| Kẻ phân vùng #E8E8E8 / #FFFFFF | 1,23 | không áp (trang trí) | N/A |
| Màu lỗi `--stf-status-danger` #CE2C31 / #FFFFFF (nếu dùng cho thông báo, chưa thiết kế) | 5,21 | 4,5 | Đạt (tham khảo) |
| `--stf-status-warning` #CC4E00 / #FFFFFF (tham khảo) | 4,51 | 4,5 | Đạt sát |
- Số cặp TRƯỢT cứng theo token: 0. Cặp "gần ngưỡng/phụ thuộc đo": 1 (#777777 4,48; chỉ trượt nếu #777777 là màu thật, mâu thuẫn với token). Scheme khác (merchant đổi: ảnh 03 có 7 scheme, gồm vàng, xám xanh, nâu) chưa kiểm, cần đo theo cặp của scheme khi chốt. Giá trị khác không xác định vì CSV `bien_css` hỏng không ảnh hưởng tính này.
- Vùng chạm (CSS px, 1:1): nút đóng 28x28 (đạt 24, dưới 44; có sẵn overlay-dialog 36); nút +/−: ô ≈ 32-41 x 32 (đạt 24, dưới 44); hai nút ORDER NOTE/ESTIMATE SHIPPING 300 x 50 (đạt); CHECKOUT 536 x 45, CONTINUE 210 x 45 (đạt); liên kết tên sản phẩm cao ≈ 12 (nếu chỉ vùng chữ: DƯỚI 24, cần tăng; thiết kế chưa nói); nút xóa: không có.
- Focus: không có dấu hiệu focus trong ảnh (toàn cục `:focus-visible` ring 2px `--stf-scheme-text`, offset 2px).
- Thông tin chỉ dựa vào màu: không thấy. Số lượng: có chữ. Trạng thái lỗi/giới hạn: chưa thiết kế nên chưa kiểm.
- Cần cho trình đọc màn hình (suy từ chức năng): tên truy cập dialog "Cart" (khi n > 0 có kèm số?), thông báo `aria-live` khi đổi số lượng/xóa/cập nhật tổng, nhãn stepper có tên sản phẩm, "−" và "+" là nút có nhãn.
- Chữ nhỏ ≈ 12 px in hoa tracking rộng: chữ phụ 12 px màu #646464, đạt 5,92; reflow 320 px: panel 100% = 320, lề 32 hai bên còn 256 px cho 88 ảnh + 24 gap + cột chữ ≈ 144 px: tên 43 ký tự phải xuống dòng, giá cạnh tên chen chỗ: chưa có thiết kế mobile (Q1).

## 11. Rủi ro hiệu năng từ thiết kế
- Dữ liệu động: danh sách phụ thuộc giỏ, mỗi thao tác (đổi số lượng/xóa/thêm) cần cập nhật, nguy cơ xê dịch bố cục (tổng/giá/ảnh đổi); ảnh 88 px nên đặt chỗ trước (width/height hoặc aspect-ratio), nhưng tỉ lệ ảnh quan sát KHÁC nhau (3:4 vs 2:3): chỗ giữ cần tính theo từng ảnh.
- Cross-sell động (gợi ý sản phẩm nạp sau khi mở): nạp muộn có thể làm chân/danh sách nhảy; tải khi mở lần đầu (roadmap R4: JS nạp lười).
- `backdrop-filter: blur` toàn màn hình khi mở (như overlay-dialog).
- Drawer nằm trong Overlay group, có mặt mọi trang: markup giỏ in sẵn ở mọi trang tăng DOM; giỏ rỗng/có hàng là hai cây khác nhau.
- Ảnh sản phẩm trong giỏ: nhiều dòng = nhiều ảnh, chỉ cần nạp khi mở drawer; không LCP.
- Không có video, parallax; một họ chữ, vài weight.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (11):
1. Nền nút đóng #EDEDED (scheme-1 `bg-secondary` #F9F9F9).
2. Nền nút chính đo #1C1C1C (token `--stf-button-primary-bg` #111111; trùng giá trị `--stf-scheme-shadow`).
3. Rộng ảnh dòng 88 px (không có token).
4. Rộng stepper 105 px (không có token; cao 32 = `--stf-size-32`).
5. Cao thanh hành động 50 px (không có token).
6. Cao thanh trên 72 px (không có token; có 64, 80).
7. Cao nút 45 đo (token `--stf-bh-md` 44, `--stf-bh-lg` 48).
8. Gap biến thể → stepper 14 px (gần `--stf-size-12`/`--stf-size-16`).
9. Preset chữ nào cho: tên, biến thể, nhãn hành động, TOTAL/giá, dòng thuế/ship, "CART (n)", tiêu đề giỏ rỗng (cỡ ≈ 28 hay 30), tracking, in hoa.
10. In hoa: chưa có setting/token cho nhóm chữ ngoài menu.
11. Định dạng tiền tệ trong ảnh ("89₫", "248 VND") không dùng làm đặc tả (theo market).

Cặp tương phản trượt: 0 theo token (1 cặp tham chiếu #777777/#FFFFFF = 4,48 sát ngưỡng, xem mục 10). Trạng thái thiếu: mobile, nhiều hàng/cuộn, mở note, mở ship estimator, đang tải, xóa dòng, lỗi/hết hàng/giới hạn, giảm giá/mã, thanh free shipping, cross-sell, điều khoản, nút view cart, hover/focus/active/disabled, RTL.

Câu hỏi (mỗi câu có mặc định):
1. Mobile: panel 100% bề rộng? Lề 32 hay `--stf-layout-padding` (20 mobile)? Ảnh dòng co (88 → ?), tên dài xuống dòng, giá ở đâu? Mặc định: panel 100% dưới 48em (có sẵn), lề theo `--stf-layout-padding`, ảnh 72-88 giữ tỉ lệ, giá xuống dưới tên khi hẹp.
2. "ORDER NOTE" và "ESTIMATE SHIPPING" mở ra gì (ô textarea trong drawer, form quốc gia/tỉnh/mã bưu điện, kết quả phí ship, lỗi, trạng thái tải)? Mở dạng accordion trong chân hay lớp phủ? Mặc định: accordion mở lên trên dòng TOTAL, mỗi lần một phần; cần designer vẽ.
3. Setting trong panel: cross-sell, view cart, điều khoản, mã giảm giá (đang TẮT) trông thế nào khi BẬT (vị trí, kiểu)? Thanh miễn phí vận chuyển vẽ ở đâu (đầu danh sách?)? Giỏ rỗng có hiện gợi ý sản phẩm/bộ sưu tập (`cart_empty_products`/`collections`) không? Setting section vs toàn cục (`cart_note`, `cart_shipping_calculator`, `cart_discounts`: mặc định ảnh TẮT, toàn cục TRUE): cái nào thắng? Mặc định: setting section quyết định hiển thị trong drawer, toàn cục chỉ giữ cho trang giỏ; cần chủ dự án xác nhận.
4. Dòng hàng: cách XÓA (không thấy nút; số lượng về 0? liên kết "Remove" ẩn trong ảnh?), tên có là liên kết, số trong "CART (n)" là tổng số lượng hay số dòng, giá dòng là đơn giá hay thành tiền (với số lượng > 1), giá gạch/compare-at, giảm giá theo dòng, line properties, selling plan, hết hàng/giới hạn tồn kho/bội số, nút "+" tắt khi chạm trần? Mặc định: tên là liên kết, có nút xóa icon `delete` cạnh stepper hoặc liên kết "Remove", "n" = tổng số lượng, giá dòng = thành tiền, "+" `disabled` khi chạm trần kèm thông báo.
5. Section "Cart drawer" cho "Add block": loại block nào được thêm (ví dụ cross-sell, thanh free shipping, banner)? Phần panel setting dưới "Title" cắt mất: còn setting nào? Mặc định: không có block con ở PRD-07, panel chỉ có các setting đã thấy.
6. Ảnh dòng: tỉ lệ cố định hay theo ảnh gốc (quan sát 3:4 và 2:3), bo góc, viền? Mặc định: theo ảnh gốc, rộng 88, không bo, không viền.
7. Màu: nút chính dùng `--stf-button-primary-bg` (#111111) hay #1C1C1C? Chữ phụ (biến thể, dòng thuế) là `--stf-scheme-text-secondary` #646464 hay #777777 (4,48 trượt)? Mặc định: dùng token (#111111, #646464).
8. Nút đóng nền #EDEDED hay `--stf-scheme-bg-secondary` (#F9F9F9)? Kích thước 28 hay 36 của overlay-dialog? Mặc định: 28x28 tròn, nền `--stf-scheme-bg-secondary`, vùng chạm ≥ 36 nhờ padding.
9. Nút CHECKOUT/CONTINUE góc vuông (bo 0): có phải kiểu nút mặc định của theme (`snippets/button.liquid`)? Hover/disabled/loading của nút? Mặc định: dùng `snippets/button.liquid` nếu radius khớp, nếu không báo `docs/foundation-requests.md`.
10. Preset chữ cho từng phần (mục 12 chưa ánh xạ số 9); chữ in hoa do CSS hay chuỗi; tracking? Mặc định: in hoa bằng `text-transform`, tên SP theo `--stf-ff-product-name`, giá theo `--stf-ff-product-price`, tiêu đề giỏ rỗng `--stf-fs-5xl`.
11. Chuyển động: mở/đóng drawer, thêm dòng (hiện/nhấp nháy), xóa dòng (thu gọn), cập nhật tổng, mở note/ship? Mặc định: chỉ vỏ có sẵn 0,3s `--stf-ease-out`; không animate dòng; `prefers-reduced-motion` tắt.
12. Icon: giỏ thanh trên (`cart.svg` hay `basket.svg`, đồng bộ icon header), "ORDER NOTE" (`edit.svg`?), "ESTIMATE SHIPPING" (`shipping.svg`/`delivery.svg`?), icon xóa? Mặc định: `cart.svg` (cùng header), `edit.svg`, `shipping.svg`, `delete.svg`; designer xác nhận hoặc gửi file SVG mới.
13. Tiền tệ (yêu cầu người dùng 2026-12-01): ảnh dòng "89₫" (ký hiệu), total "248 VND" (mã). Muốn dòng luôn ký hiệu và total luôn kèm mã theo market, hay cùng một định dạng? Mặc định: theo format tiền của shop/market (dòng: `money`, total: `money_with_currency`), không viết cứng ký hiệu/mã.
14. RTL: panel trượt từ trái, nút đóng bên phải? Mặc định: đảo bằng logical properties.
