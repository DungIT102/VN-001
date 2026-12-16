# Block Spec: main-cart (PRD-18, trang giỏ hàng `/cart`)

Nguồn: ẢNH PNG `C:/Users/Le Dung/Desktop/sources/Card-template.png` (1896x891, chụp theme editor, tên file "Card" nhưng là Cart). KHÔNG dùng Figma, không có node-id. Ngày lập: 2026-12-15. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không giải pháp kiến trúc, không AC.

Người dùng nói: tất cả block con trong ảnh KHÔNG có setting (ảnh không chụp panel setting nào; chỉ có cây editor).

Cách đo: đọc pixel PNG bằng canvas Chromium (Playwright trong `tools/`), quét cạnh theo hàng/cột. Đơn vị "px ảnh"; coi 1:1 = CSS px (giả định: ảnh có thanh editor trái rộng 299, vùng trang 299-1895 = 1597 px; DPR 1 là giả định). MỌI số đo, cỡ chữ, màu dưới đây là ƯỚC LƯỢNG TỪ ẢNH RASTER (không có Figma, không có số thật), trừ khi ghi khác. Chữ nhỏ có răng cưa nên điểm tối nhất của chữ sáng hơn màu thật.

LƯU Ý MÀU (quan trọng cho mọi hex bên dưới): vùng section đang chọn trong editor bị phủ một lớp xanh nhạt của editor. Bằng chứng: nền trang đo #F7F9FD (không phải trắng), nền nút CHECKOUT #181A1E, trong khi thanh trên và footer (không bị phủ) đo đúng #1C1C1C. Ánh xạ tuyến tính từ cặp trắng→#F7F9FD và #111111→#181A1E cho hệ số ≈ 0,937 + hằng; tôi "gỡ phủ" các màu đo bằng hệ số đó và ghi cả hai (đo thô / ước lượng gốc). Đây là giả định (Q3).

## 1. Tổng quan
- Tên: main-cart. Trang giỏ hàng `/cart`, một SECTION tên "Cart" trong nhóm "Template" của editor (`templates/cart.json` khóa `main`). Nằm giữa "Header group" (Countdown timer, Header) và "Footer group" (Trust icons, Footer); "Overlay group" có Cart drawer, Search drawer, Newsletter popup.
- Cây editor (ảnh): Cart > block con **Totals**, **Cart note**, **Checkout button**, **Payment methods**, kèm "Add block". Tức section có THEME BLOCK con (biểu tượng khung chấm = block); thứ tự block trong cây: Totals, Cart note, Checkout button, Payment methods. Block con "Estimate shipping" và bảng dòng sản phẩm KHÔNG có trong cây block (có thể là phần cố định của section: Q1).
- Nơi dùng: `templates/cart.json` (chỉ một section `main-cart`, `settings: {}`).
- Ảnh chỉ có MỘT trạng thái: giỏ có 1 dòng (1 sản phẩm, số lượng 1), Estimate shipping thu gọn, desktop ~1896. Không có mobile, tablet, giỏ trống.
- Panel Cart drawer ở cây editor cho thấy page cart và drawer là hai thứ riêng (xem `docs/specs/cart-drawer.md`).

## 2. Cây cấu trúc (từ trên xuống; px ảnh)
Vùng trang x 299-1895 (1597 rộng); nội dung chính x 474-1721 (≈1248 rộng, lề trái 175 / phải 174).
1. **Tiêu đề trang** "CART": cỡ lớn, căn GIỮA trang (tâm x ≈ 1098 = tâm vùng trang), cap y ≈ 196-233 (cao ≈ 37), chữ hoa, tracking chặt, weight regular/medium. Cách mép trên section (y 107) ≈ 90; đáy tiêu đề → hàng tiêu đề bảng ≈ 70.
2. **Hai cột** (hàng, căn đỉnh khác nhau: cột trái bắt đầu chữ PRODUCT y ≈ 304, khung phải bắt đầu y 283):
   - **Cột trái (bảng giỏ)**: x 474-1246 (772 rộng):
     a. Hàng tiêu đề cột: "PRODUCT" (trái, x 474), "QUANTITY" (x 951-1017, tâm ≈ 984), "TOTAL" (căn PHẢI, kết thúc x 1246); chữ hoa nhỏ, tracking rộng. Kẻ dưới y 338, 1 px.
     b. **Dòng sản phẩm** (y 371-481): ảnh 88x110 (x 474-561; tỉ lệ ≈ 4:5), nền ảnh placeholder xám nhạt (ảnh thật là túi xách trắng nhỏ giữa khung); cột chữ bắt đầu x 585 (cách ảnh 24): tên "SEASHELL CLUTCH BAG" (hoa, màu text) trên "PEARL IVORY" (hoa, màu phụ, biến thể); căn GIỮA dọc so với ảnh (cap tên y 412-422, biến thể y 430-440, tâm ≈ 426 ≈ tâm ảnh 426). Cột số lượng: khung stepper viền 1 px 105x32 (x 876-980, y 410-441) ba ô "−" | "1" | "+"; ngay bên phải 28 px (tâm x ≈ 1009) nút thùng rác (icon trash ≈ 14x16). Cột TOTAL: "2.400.000₫" căn phải kết thúc x 1246, tâm dọc 426.
     c. Kẻ dưới dòng y 513 (cách đáy ảnh 481 là 32; cách đỉnh ảnh 371 từ kẻ 338 cũng 32-33).
     d. **ESTIMATE SHIPPING** (thu gọn): hàng cao 71 (kẻ trên 513, kẻ dưới 584), icon hộp nhỏ (x 473-486) + chữ hoa "ESTIMATE SHIPPING" (x 502), chevron xuống ở mép phải (x ≈ 1240). Căn giữa dọc (tâm y 549).
   - **Cột phải (khung tóm tắt)**: khung x 1306-1721 (416 rộng), y 283-669 (386 cao), viền 1 px, nền cùng nền trang (không thấy nền khác), góc vuông. Đệm trong ≈ 40 (x 1347 = 1306+41). Từ trên xuống:
     a. "SUBTOTAL" (trái) + "2.400.000₫" (phải, kết thúc x 1680): chữ hoa nhỏ, cap y ≈ 326-335.
     b. "TOTAL" (trái) + "2.400.000 VND" (phải): dòng liền ngay dưới (cách ≈ 14); "TOTAL" có vẻ đậm hơn "SUBTOTAL" hơn kém không rõ (Q9).
     c. "TAXES AND SHIPPING CALCULATED AT CHECKOUT": chữ hoa nhỏ, màu phụ, căn TRÁI (x 1347-1664), y ≈ 371-382. (Ở drawer cùng câu căn GIỮA; ở đây căn trái.)
     d. **ORDER NOTE**: textarea x 1347-1680 (334 rộng) x y 406-496 (91 cao), viền 1 px (nhạt hơn kẻ dòng), nền cùng nền trang, góc vuông; chữ gợi "ORDER NOTE" (hoa, màu hơi đậm hơn chữ phụ) đặt ở góc trên trái, đệm ≈ 16 trái / 14 trên (x 1363, cap y 421-431); góc dưới phải có tay nắm resize của trình duyệt (resize mặc định). Không thấy nhãn riêng ngoài chữ trong ô (chữ là nhãn nổi hay placeholder: Q8).
     e. **CHECKOUT**: nút x 1347-1681 (335 rộng) x y 517-562 (45 cao), nền tối (#181A1E đo; gốc #111111 ước lượng), chữ trắng/sáng hoa, căn giữa, weight medium, góc vuông. Cách textarea 21, cách đáy khung tóm tắt (logo) xem dưới.
     f. **Payment methods**: nhãn "WE ACCEPT" (hoa nhỏ, màu phụ, căn GIỮA khung, tâm x ≈ 1514, cap y ≈ 586-594) cách nút 22; dưới là hàng 6 logo thẻ x 1380-1648 (cao 24, rộng ≈ 38 mỗi logo, khoảng cách ≈ 8): VISA, Mastercard, American Express, PayPal, Diners Club, Discover (theo hình); căn giữa khung; từng logo là thẻ có viền/nền riêng (VISA nền xanh đậm, MC nền tối, Amex nền xanh, PayPal/Diners/Discover nền sáng). Logo y ≈ 606-630; đáy khung 669 (cách ≈ 39).
3. **Trust icons** và Footer nằm dưới section (ngoài phạm vi block).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Trang có một `h1` "Cart". Bảng giỏ có hàng tiêu đề cột (PRODUCT / QUANTITY / TOTAL): có thể là `<table>` thật (thead + tbody, ba cột dữ liệu) hoặc danh sách `<ul>` với lưới; hàng chữ tiêu đề cột tồn tại thấy được trên desktop, nên cần tên truy cập cho cột nếu dùng danh sách. Khung tóm tắt là vùng (`aside` hoặc `section` có tên) chứa Totals + note + nút Checkout + Payment methods; nằm trong cùng `<form action=/cart method=post>` hay không là câu hỏi giải pháp (không ghi quyết định).
- Tên sản phẩm là liên kết; stepper là `input type=number` + hai nút có nhãn; thùng rác là nút/liên kết có nhãn "Remove <tên>"; "ESTIMATE SHIPPING" có chevron nên là điều khiển mở/đóng (`<details>`/nút `aria-expanded`); "CHECKOUT" là nút submit; "ORDER NOTE" là `textarea` có nhãn.

## 3. Bố cục và responsive
Số đo (px ảnh, ước lượng):
| Phần | Đo | Ghi chú |
|---|---|---|
| Vùng trang | x 299-1895 (1597) | phần còn lại là panel editor |
| Nội dung | x 474-1721 (≈1248), lề 175/174 | co giãn? giới hạn cố định? Q5 |
| Cột trái | 772 (x 474-1246) | ≈ 65% của (1248−60) |
| Khoảng giữa hai cột | 60 (1246 → 1306) | = `--stf-size-60` |
| Khung tóm tắt | 416 rộng (gồm viền) x 386 cao | ≈ 35%; code hiện dùng `--stf-size-480` |
| Đệm khung tóm tắt | 40 (+1 viền) trên/trái/phải/dưới | `--stf-space-40` |
| Tiêu đề trang | cap ≈ 37, căn giữa | cỡ ≈ 52-56 (không chắc: Q12) |
| Hàng tiêu đề cột | chữ cap ≈ 9; kẻ dưới y 338 | cách đỉnh ảnh dòng 33 |
| Ảnh dòng | 88 x 110, tỉ lệ ≈ 4:5 | cùng 88 với drawer (không token 88) |
| Gap ảnh → chữ | 24 | `--stf-space-24` |
| Khoảng trên/dưới dòng | 32 / 32 (kẻ 338 → ảnh 371; ảnh 481 → kẻ 513) | |
| Stepper | 105 x 32, viền 1 px; "−" tâm x 897, số tâm 928, "+" tâm 960 | cùng 105x32 với drawer |
| Thùng rác | tâm x 1009 (cách stepper 29) | vùng chạm không đo được (icon ≈ 14x16) |
| Cột QUANTITY | tiêu đề tâm x 984; khung stepper tâm x 928, cụm stepper+rác x 876-1025 (tâm ≈ 950) | tiêu đề KHÔNG thẳng tâm với stepper (lệch 56 / 34): Q10 |
| Hàng Estimate shipping | cao 71, kẻ trên/dưới 1 px | |
| Textarea | 334 x 91, viền 1 px, góc vuông | có tay nắm resize |
| Nút CHECKOUT | 335 x 45 | gần `--stf-bh-md` 44: không chắc |
| Logo thanh toán | 38 x 24 mỗi logo, gap ≈ 8, hàng căn giữa | |
- Responsive: chỉ có ảnh DESKTOP ≥ 1600. KHÔNG có dữ kiện tablet/mobile: hai cột xếp chồng thế nào, khung tóm tắt dính (sticky) hay không, hàng tiêu đề cột có ẩn trên mobile không, ảnh dòng co không, thứ tự (tóm tắt trên/dưới bảng): Q4.
- Co giãn/cố định (suy từ ảnh): cột trái co giãn (tên dài xuống dòng, giá/tổng cố định phải), khung phải rộng cố định ≈ 416; hàng sản phẩm cao theo ảnh 110.
- Nhiều dòng: chưa thấy; kẻ dưới mỗi dòng cho thấy mỗi dòng có đường kẻ riêng (đường 513 là kẻ dưới dòng 1 và là kẻ trên của Estimate shipping: dùng chung hay hai kẻ: không phân biệt được).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`), `config/settings_data.json`, `assets/base.css`. Mọi giá trị trong bảng là ƯỚC LƯỢNG TỪ ẢNH RASTER, không có Figma.
Scheme: ảnh cho thấy scheme sáng (nền trắng sau khi gỡ lớp phủ editor, chữ ≈ #111111) = khớp scheme-1; section color scheme riêng của trang cart không rõ (Q3).
| Thuộc tính | Giá trị đo (thô → ước lượng gốc) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền trang/section | #F7F9FD → #FFFFFF | `--stf-scheme-bg` | động theo scheme | khớp scheme-1 (xem lưu ý lớp phủ) |
| Chữ chính (tiêu đề, tên SP, giá, SUBTOTAL, TOTAL, tiêu đề cột, ESTIMATE SHIPPING, chữ nút nền sáng) | #181A1E → #111111 | `--stf-scheme-text` | động theo scheme | |
| Chữ phụ (PEARL IVORY, TAXES AND SHIPPING…, WE ACCEPT) | điểm tối nhất #74767A → ≈ #737373 | `--stf-scheme-text-secondary` (#646464) | động theo scheme | điểm tối nhất của chữ mảnh sáng hơn thật; coi khớp token (không chắc: Q7) |
| Chữ "ORDER NOTE" trong textarea | điểm tối nhất #5C5E62 → ≈ #5A5A5A | không rõ: `--stf-scheme-text-secondary` (#646464) hoặc `--stf-input-text` (#111111)? | | tối hơn chữ phụ một chút; là placeholder hay nhãn: Q8 |
| Kẻ dòng, kẻ hàng tiêu đề, kẻ Estimate, viền khung tóm tắt, viền stepper | #E6E8EC → ≈ #EDEDED | `--stf-scheme-border` (rgba(17,17,17,0.1) = #E7E7E7 trên trắng) + `--stf-border-thin` | động theo scheme | xấp xỉ (lệch ≈ 6 đơn vị) |
| Viền textarea | #DBDDE1 → ≈ #E1E1E1 | `--stf-input-border` | động theo scheme | LƯU Ý: token-map ghi Figma #E8E8E8 nhưng `settings_data.json:50` scheme-1 `input_border` = #8D8D8D: thiết kế khớp giá trị Figma (nhạt), KHÔNG khớp giá trị settings_data hiện hành (Q6) |
| Viền stepper | #E6E8EC → ≈ #EDEDED / #E8E8E8 | `--stf-input-border` (Figma #E8E8E8) hoặc `--stf-scheme-border` | | cùng vấn đề #8D8D8D; ảnh nhạt hơn textarea một chút (Q6) |
| Nền nút CHECKOUT | #181A1E → #111111 | `--stf-button-primary-bg` | động theo scheme | khớp (khác drawer, nơi đo #1C1C1C chưa kết luận) |
| Chữ nút CHECKOUT | #F7F9FD → #FFFFFF | `--stf-button-primary-text` | | |
| Nền ảnh placeholder | #EFF1F5 → ≈ #F6F6F6 | `--stf-scheme-bg-secondary` (#F9F9F9) | | lệch 3 đơn vị; có thể là ảnh thật (nền ảnh sản phẩm), không phải token (Q11) |
| Nền khung tóm tắt | cùng nền trang | `--stf-scheme-bg` | | không thấy nền khác (không dùng bg-secondary) |
| Rộng cột hai bên / tỉ lệ | 772 : 416, gap 60 | gap `--stf-size-60`; tỉ lệ cột CHƯA ÁNH XẠ | | |
| Khoảng giữa hai cột | 60 | `--stf-size-60` | tĩnh riêng block | không có `--stf-space-60` (space có 56, 64) |
| Đệm khung tóm tắt | 40 | `--stf-space-40` | tĩnh riêng block | |
| Khoảng dòng (trên/dưới) | 32 | `--stf-space-32` | | |
| Gap ảnh → chữ | 24 | `--stf-space-24` | | |
| Gap giữa các khối trong khung tóm tắt | 14-22 (TOTAL→taxes ≈ 14, taxes→note 22, note→checkout 21, checkout→WE ACCEPT 22, logo→đáy 39 gồm đệm) | gần `--stf-space-16`/`--stf-space-20`/`--stf-space-24` | | CHƯA ÁNH XẠ chắc (không rõ gap đều 20 hay 24: Q12) |
| Ảnh dòng rộng | 88 | không có token 88 (`--stf-size-80`, `--stf-size-100`) | | CHƯA ÁNH XẠ (đã là 88 trong `cart-line-item`) |
| Stepper cao | 32 | `--stf-size-32` | | |
| Stepper rộng | 105 | không có token | | CHƯA ÁNH XẠ |
| Cao hàng Estimate shipping | 71 | không có token (64, 80) | | CHƯA ÁNH XẠ |
| Rộng khung tóm tắt | 416 | không có token (`--stf-size-480`, 384) | | CHƯA ÁNH XẠ |
| Cao textarea | 91 | không có token (80, 100) | | CHƯA ÁNH XẠ (có thể là `rows` mặc định của trình duyệt cộng đệm) |
| Cao nút CHECKOUT | 45 | `--stf-bh-md` (44) | tĩnh | không chắc 44 hay 45 (bh-lg 48 không khớp) |
| Logo thanh toán | 38 x 24, gap 8 | không có token 38; gap `--stf-space-8` | | CHƯA ÁNH XẠ rộng 38; logo là SVG ngoài (`payment_type_svg_tag`: cùng footer `sections/site-footer.liquid:146`)? khớp hình thức? Q13 |
| Góc bo nút/textarea/stepper/khung | 0 (thẳng) | không dùng `--stf-radius-*` | | |
| Họ chữ | sans (cùng theme) | `--stf-ff-body`; tiêu đề trang `--stf-ff-heading`; giá `--stf-ff-product-price`; tên SP `--stf-ff-product-name`; nút `--stf-ff-button` | động toàn cục | chưa rõ ảnh dùng token nào |
| Cỡ chữ tiêu đề "CART" | cap ≈ 37 → ≈ 52-56 | `--stf-fs-7xl` (56 desktop) hoặc `--stf-fs-8xl` (mobile 52 / desktop 70)? | preset chữ | CHƯA ÁNH XẠ chắc (Q12); tracking chặt ≈ `--stf-ls-tighter-*` |
| Cỡ chữ tiêu đề cột, tên SP, biến thể, SUBTOTAL/TOTAL, giá, nhãn Estimate, taxes, WE ACCEPT, ORDER NOTE | cap ≈ 9-10 → ≈ 12-13 | `--stf-fs-sm` (12) / `--stf-fs-md` (12 mobile, 13 desktop) | preset chữ (`body-sm`/`body-md`) | chưa chọn preset từng chỗ (Q12) |
| In hoa, tracking rộng | toàn bộ chữ ngoài số | `text-transform: uppercase` (code đã dùng); tracking ≈ `--stf-ls-wider-*` | | không có setting "uppercase" chung (như spec cart-drawer) |
| Weight | tiêu đề trang regular/medium; CHECKOUT medium | `--stf-fw-regular`, `--stf-fw-medium` | | không chắc |
| Tiền tệ | "2.400.000₫" (dòng, subtotal), "2.400.000 VND" (TOTAL) | theo market (`money` vs `money_with_currency`) | | cùng hiện tượng hai định dạng như drawer; định dạng thật theo market, không phải đặc tả |
| Đổ bóng | không thấy | N/A | | |
| Backdrop/overlay | N/A (không phải overlay) | | | |
| Lỗi/cảnh báo (KHÔNG có trong ảnh) | n/a | `--stf-status-danger` #CE2C31 tồn tại | | thiết kế chưa vẽ |

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Có hàng, 1 dòng, số lượng 1, Estimate thu gọn | CÓ (ảnh) | duy nhất |
| Mobile / tablet (hai cột → ?) | KHÔNG | Q4 |
| Giỏ trống | KHÔNG | tiêu đề CART vẫn hiện? nội dung/nút? gợi ý sản phẩm (`cart_empty_*` toàn cục)? Q14 |
| ESTIMATE SHIPPING khi MỞ | KHÔNG | nội dung (quốc gia/tỉnh/mã bưu điện), nút "Calculate", kết quả phí ship, lỗi, đang tải: Q15 |
| Đang cập nhật số lượng (bấm −/+, gõ số, rồi cập nhật tổng) | KHÔNG | tự cập nhật hay có nút "Update"? loading, khóa nút, thông báo: Q16 |
| Lỗi vượt tồn kho / không đủ hàng / số lượng tối đa | KHÔNG | vị trí, màu, chữ; "+" tắt khi chạm trần?: Q17 |
| Xóa dòng (thùng rác) | KHÔNG | xác nhận? hiệu ứng? hoàn tác? sau khi xóa hết → giỏ trống |
| Số lượng về 0 qua "−" | KHÔNG | "−" ở số lượng 1: tắt (như drawer `aria-disabled`) hay xóa dòng?: Q17 |
| Giảm giá theo dòng, giá gạch, mã giảm giá, tổng giảm | KHÔNG | không có ô mã giảm giá, không có dòng "Discount"; Q18 |
| Nhiều dòng (≥ 2), danh sách dài | KHÔNG | kẻ giữa dòng có không; tổng, cuộn: Q18 |
| Dòng nhiều option, tên rất dài, không có ảnh, có line properties, selling plan | KHÔNG | |
| Order note: có giá trị nhập, đang gõ, lưu khi nào (bấm Checkout? tự lưu?) | KHÔNG | Q8 |
| Hover: tên (liên kết), −/+, thùng rác, ESTIMATE SHIPPING, CHECKOUT, logo | KHÔNG | |
| Focus-visible (mọi điều khiển, textarea) | KHÔNG | toàn cục: ring 2px `--stf-scheme-text`, offset 2px (base.css) |
| Active, disabled (CHECKOUT khi lỗi/đang gửi) | KHÔNG | |
| Estimate shipping: chevron xoay khi mở | KHÔNG | ảnh chỉ có chevron hướng xuống (thu gọn) |
| RTL | KHÔNG | |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG có dữ kiện về chuyển động nào (mở/đóng Estimate shipping, xóa dòng, đổi số lượng, cập nhật tổng, loading nút): Q19. Dữ kiện gián tiếp: mở/đóng Estimate shipping bằng đổi chiều cao là thuộc tính gây layout (cờ cần lưu ý, thiết kế chưa nói); chevron xoay (transform) là khả dĩ.

## 7. Tài nguyên
- Ảnh bitmap: ảnh dòng 88 x 110 (tỉ lệ ≈ 4:5, khác 3:4 / 2:3 trong drawer: ảnh theo tỉ lệ gốc hay khung cố định 4:5, Q11). Không ứng viên LCP đáng kể: chữ "CART" lớn là phần tử LCP có khả năng (tiêu đề trang), ảnh dòng dưới màn hình đầu hay trong màn hình đầu (y 371): ảnh 88x110 nhỏ.
- Icon (đối chiếu `assets/`, viewBox 0 0 24 24; hình CHƯA KIỂM từng file):
| Tên file có sẵn (dự đoán) | Vai trò | Khung trong ảnh | Ghi chú |
|---|---|---|---|
| `minus.svg`, `plus.svg` | stepper | glyph ≈ 8 px | có sẵn (drawer đang dùng, `snippets/quantity-input.liquid:35,58`) |
| `delete.svg` | thùng rác | ≈ 14 x 16 | `snippets/cart-line-item.liquid:63` đã dùng icon tên `delete`; hình có giống thùng rác trong ảnh: chưa kiểm |
| `shipping.svg`/`delivery.svg`? | icon hộp ở ESTIMATE SHIPPING | ≈ 13 x 14 | chưa kiểm; trùng icon "ESTIMATE SHIPPING" của drawer |
| `chevron-down.svg`? | chevron mép phải hàng Estimate | ≈ 10 x 6 | chưa kiểm tên file |
| logo thanh toán | VISA, MC, Amex, PayPal, Diners, Discover | 38 x 24 | hình giống bộ `payment_type_svg_tag` của Shopify; footer hiện đã dùng `payment_type_svg_tag` (`sections/site-footer.liquid:142-146`) khi `show_payment_icons` (PRD-12a). Hình trong ảnh: thẻ có nền màu thương hiệu (VISA xanh đậm đặc, MC nền tối, Amex xanh dương, PayPal/Diners/Discover nền sáng), trông giống bộ logo Shopify; so khớp chắc chắn cần chụp footer thật: Q13 |
  Không có node-id; không có file SVG cần người dùng xuất nếu icon có sẵn khớp (cần designer xác nhận: Q13). Thư mục `docs/specs/main-cart/assets/` chưa tồn tại.
- Font: một họ sans theo theme (preset hiện hành); chữ hoa nhỏ; weight regular + medium (nút). Một cỡ lớn cho tiêu đề trang.

## 8. Nội dung và i18n
- Chuỗi NGUYÊN VĂN trong ảnh (hiển thị hoa; không biết hoa do CSS hay chuỗi gốc, Q12): "CART", "PRODUCT", "QUANTITY", "TOTAL" (cột và dòng tổng), "SEASHELL CLUTCH BAG", "PEARL IVORY", "SUBTOTAL", "TOTAL", "TAXES AND SHIPPING CALCULATED AT CHECKOUT", "ORDER NOTE", "CHECKOUT", "WE ACCEPT", "ESTIMATE SHIPPING". Cây editor: "Totals", "Cart note", "Checkout button", "Payment methods", "Add block", "Cart".
- Khóa locale có sẵn (`locales/en.default.json`): `cart.page.title` "Cart" (:100), `cart.page.update` "Update cart" (:101), `cart_drawer.note_label` "Order note" (:80), `cart_drawer.taxes_shipping` (:83), `cart_drawer.total`, `cart_drawer.checkout`, `cart.line.remove` "Remove {{ product }}" (:107), `cart.line.decrease/increase/quantity` (dùng trong `quantity-input.liquid:33,38,56`). KHÔNG thấy khóa có sẵn cho: "Product"/"Quantity" làm tiêu đề cột, "Subtotal", "We accept", "Estimate shipping" (chưa kiểm khóa drawer cho "estimate shipping": `grep estimate` trong locales không trả; drawer của PRD-07 có thể chưa làm phần này), và chuỗi trạng thái (lỗi, đang tải).
- Cần thêm khóa dịch cả `aria-label`, tên vùng, thông báo cập nhật giỏ.
- Nội dung merchant nhập: tên SP, option, ghi chú đơn của khách (textarea), logo thanh toán là cài đặt cửa hàng Shopify (`shop.enabled_payment_types`), không phải merchant nhập trong block. Cây editor cho thấy các block (Totals, Cart note, Checkout button, Payment methods) KHÔNG có setting (người dùng).
- TIỀN TỆ: ảnh hiển thị "2.400.000₫" (dòng và Subtotal: ký hiệu sau số, dấu chấm nghìn) và "2.400.000 VND" (TOTAL kèm mã). Giữ nguyên hướng spec cart-drawer: định dạng theo market (không cứng ₫/VND); ảnh chỉ là mẫu thị trường Việt Nam. Tính tổng, thuế, giảm giá do Shopify trả về, không tự tính.
- Độ dài: tên SP trong ảnh 150 px (19 ký tự) 1 dòng; cột chữ còn ≈ 290 px đến stepper (x 876): tên dài hơn xuống dòng; câu "TAXES AND SHIPPING…" 41 ký tự chiếm 317 px của 334 px khung: bản dịch dài hơn phải xuống dòng.
- RTL: không có dữ kiện (Q20).

## 9. Setting đề xuất cho merchant
Dữ kiện: người dùng nói TẤT CẢ block con (Totals, Cart note, Checkout button, Payment methods) KHÔNG có setting; ảnh không cho thấy panel setting của section "Cart". Đối chiếu repo:
- `config/settings_schema.json` nhóm Cart có toàn cục: `cart_note` (:1672), `cart_discounts` (:1678), `cart_shipping_calculator` (:1696), `cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`, `cart_empty_collections`, `cart_empty_products`, `cart_accelerated_checkout`, `cart_installments`, `cart_gift_wrapping`, `cart_free_shipping_*`, `cart_action_after_add`. `theme-settings.csv` ghi các dòng này "Chưa nối" (spec cart-drawer §9).
- Khái niệm trong ảnh có setting toàn cục trùng: Cart note ↔ `cart_note` (code `main-cart.liquid:27` đang ẩn/hiện bằng nó); Estimate shipping ↔ `cart_shipping_calculator`; Payment methods ↔ không có setting cart riêng (footer có `show_payment_icons` ở section footer, không phải toàn cục). Câu hỏi: block Cart note / Estimate shipping có tôn trọng `cart_note` / `cart_shipping_calculator` khi "không có setting"? Q2.
- Cố định theo người dùng: không có setting ở block. Section "Cart" có/không có setting (ví dụ color scheme): ảnh không cho thấy (Q3).
- Không đề xuất setting mới trong spec này.

## 10. Kiểm tra a11y từ thiết kế
Tính bằng Node (công thức WCAG 2.x). Màu: ước lượng gốc từ ảnh đã gỡ lớp phủ editor (giả định: Q3) và màu token scheme-1; có thêm cặp đo thô (có lớp phủ) để đối chiếu; scheme-2 (nền tối) tính tham khảo vì trang cart có thể dùng scheme khác.
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ chính #111111 / #FFFFFF (tên, giá, tổng, tiêu đề cột) | 18,88 | 4,5 | Đạt |
| Chữ phụ token #646464 / #FFFFFF (PEARL IVORY, TAXES AND SHIPPING…, WE ACCEPT) | 5,92 | 4,5 | Đạt |
| Chữ phụ ước lượng từ điểm tối nhất #737373 / #FFFFFF (nếu màu thật là #737373) | 4,74 | 4,5 | Đạt sát (0,24); theo token thì 5,92 |
| Chữ phụ đo thô #74767A / #F7F9FD (có lớp phủ) | 4,32 | 4,5 | TRƯỢT nếu đây là màu thật: nhưng là điểm tối nhất của chữ mảnh bị răng cưa và lớp phủ; không phải kết luận (Q7) |
| Chữ "ORDER NOTE" ≈ #5A5A5A / #FFFFFF (điểm tối nhất; placeholder/nhãn) | 6,90 | 4,5 | Đạt |
| Chữ "ORDER NOTE" đo thô #5C5E62 / #F7F9FD | 6,16 | 4,5 | Đạt |
| Chữ nút CHECKOUT #FFFFFF / #111111 | 18,88 | 4,5 | Đạt |
| Chữ nút đo thô #F7F9FD / #181A1E | 16,53 | 4,5 | Đạt |
| Nút CHECKOUT #111111 / nền trang #FFFFFF (ranh giới điều khiển) | 18,88 | 3 | Đạt |
| Viền textarea ước lượng ≈ #E1E1E1 / #FFFFFF | 1,31 | 3 (SC 1.4.11 ranh giới ô nhập) | TRƯỢT: không có dấu hiệu nhận biết khác của ô (không nền khác); ghi nhận |
| Viền stepper ước lượng ≈ #E8E8E8 / #FFFFFF | 1,23 | 3 | TRƯỢT viền; glyph −/+ và số (18,88) đủ đọc, nhưng ranh giới điều khiển nhập số chỉ dựa vào viền nhạt |
| Viền stepper/textarea nếu dùng giá trị settings_data hiện hành `input_border` #8D8D8D / #FFFFFF | 3,32 | 3 | Đạt (hai giá trị mâu thuẫn: Q6) |
| Kẻ dòng/viền khung tóm tắt ≈ #EDEDED / #FFFFFF | 1,17 | không áp (trang trí) | N/A |
| Icon thùng rác/chevron/icon hộp ≈ #111111 / #FFFFFF | 18,88 | 3 | Đạt |
| Nền ảnh placeholder ≈ #F6F6F6 / #FFFFFF | 1,08 | không áp (ảnh) | N/A |
| Scheme-2 (nếu dùng): chữ #FFFFFF / #111111 | 18,88 | 4,5 | Đạt |
| Scheme-2: chữ phụ rgba(255,255,255,0.8) = #CFCFCF / #111111 | 12,12 | 4,5 | Đạt |
| Scheme-2: viền ô nhập rgba(255,255,255,0.4) = #707070 / #111111 (settings_data `#ffffff66`) | 3,81 | 3 | Đạt |
| Màu lỗi `--stf-status-danger` #CE2C31 / #FFFFFF (tham khảo, chưa thiết kế) | 5,21 | 4,5 | Đạt |
- Số cặp TRƯỢT cứng: 2 (viền textarea 1,31; viền stepper 1,23), cả hai thuộc SC 1.4.11 (ranh giới ô nhập) và chỉ khi dùng giá trị Figma nhạt; không trượt nếu dùng `settings_data` #8D8D8D. Cặp chữ phụ: không trượt theo token (5,92); 1 cặp "đo thô" 4,32 chỉ là nhiễu đo, ghi nhận.
- Vùng chạm (CSS px, 1:1, ước lượng): stepper mỗi ô ≈ 32-40 x 32 (đạt 24, dưới 44); thùng rác: icon ≈ 14x16, vùng chạm không đo được (cần ≥ 24x24: Q16); hàng ESTIMATE SHIPPING cao 71 (đạt) nếu cả hàng là vùng bấm; CHECKOUT 335 x 45 (đạt); liên kết tên sản phẩm cao ≈ 12 (dưới 24 nếu chỉ vùng chữ: thiết kế chưa nói; code hiện kéo dài 24 bằng `::after`, `cart-line-item.liquid` css note).
- Focus: không có dấu hiệu focus trong ảnh. Thông tin chỉ dựa vào màu: không thấy. Textarea chỉ có chữ "ORDER NOTE" nằm trong ô: nếu là placeholder thì biến mất khi gõ, cần nhãn thật (Q8).
- Cần cho trình đọc màn hình (suy từ chức năng): cột tiêu đề (PRODUCT/QUANTITY/TOTAL) gắn với ô dữ liệu; tên stepper kèm tên SP; thông báo `aria-live` khi đổi số lượng/xóa/cập nhật tổng/lỗi tồn kho; Estimate shipping `aria-expanded`.
- Reflow 320 px: chưa có thiết kế mobile (Q4); khung 416 + gap 60 + cột trái không vừa 320.

## 11. Rủi ro hiệu năng từ thiết kế
- Dữ liệu động: số lượng/tổng/ảnh đổi sau mỗi thao tác → nguy cơ xê dịch bố cục; ảnh 88 x 110 nên đặt chỗ trước (tỉ lệ ≈ 4:5 quan sát; tỉ lệ ảnh thật theo từng ảnh: Q11).
- Hàng Estimate shipping mở ra (nếu đổi chiều cao) và kết quả phí ship nạp muộn (gọi mạng) có thể đẩy nội dung xuống: chưa thiết kế (Q15).
- Textarea có resize: người dùng kéo giãn có thể làm khung tóm tắt (cao 386) thay đổi chiều cao; có cần khóa resize: Q8.
- Logo thanh toán: 6 SVG inline x 38x24 (nhỏ); nếu là `payment_type_svg_tag` thì cùng chi phí footer (hiển thị ở cả hai nơi trên cùng trang: footer có thể đã in cùng bộ).
- Tiêu đề trang cỡ lớn có thể là LCP (chữ, không ảnh); font heading preset: swap font có thể gây CLS (FR-21).
- Không có video, parallax, blur.

## 12. Hiện trạng codebase (đối chiếu ảnh với `sections/main-cart.liquid` + `snippets/cart-line-item.liquid`; chỉ ghi sự thật)
Đã có và khớp ảnh:
- `<h1>` tiêu đề "Cart": `sections/main-cart.liquid:19` (chuỗi `cart.page.title`).
- Danh sách dòng `<ul role="list">` render `cart-line-item` cho mỗi `cart.items`: `main-cart.liquid:22-26`; dòng có ảnh 88 + tên (liên kết, in hoa) + biến thể (in hoa, màu phụ, các option nối " / ") + giá dòng `final_line_price` + stepper/ô số lượng + liên kết xóa icon `delete` + dòng lỗi `role="alert"`: `snippets/cart-line-item.liquid:22-69` (ảnh :24-43 rộng 88 với `widths: '88, 176'`; tên :45; biến thể :46-48; xóa :58-64; giá :67; lỗi :68). Ô số lượng 105x32 (32+40+32+2 viền) với viền `--stf-input-border`: `snippets/quantity-input.liquid:71-75,81,85` (cùng kích thước ảnh).
- Ghi chú đơn `<textarea name="note">` có nhãn "Order note", điều kiện `settings.cart_note`: `main-cart.liquid:27-32`; khung `border: var(--stf-border-thin) solid var(--stf-input-border)` đệm `--stf-space-8`: `:71-74`.
- Tổng "TOTAL" + `money_with_currency` + dòng "taxes and shipping calculated at checkout" in hoa, màu phụ: `main-cart.liquid:34-38,81-91`. Nút CHECKOUT `name="checkout"` (`render 'button'`): `:41`.
- Giỏ trống: thông điệp + nút từ `settings.cart_empty_*`: `:45-50` (ảnh không có trạng thái này).
- Tên khóa `cart.page.*` cho trang (docs: `docs/main-cart-liquid.md:22,30-38`).
Khác ảnh:
- Bố cục: code là MỘT cột (`display: grid` toàn bộ form `:63-69`; chân `.main-cart__footer` rộng `min(100%, --stf-size-480)` đẩy sang phải bằng `margin-inline-start: auto` `:76-79`); ảnh là HAI cột (bảng 772 + khung tóm tắt 416, gap 60). Khung tóm tắt có viền 1 px và đệm 40: code không có viền/đệm cho footer.
- Chiều rộng nội dung: `.main-cart` = `min(100% - 2*--stf-layout-padding, --stf-size-1200)` (`:55`) = tối đa 1200; ảnh ≈ 1248 (ước lượng; lệch 48: Q5).
- Hàng tiêu đề cột PRODUCT / QUANTITY / TOTAL: KHÔNG có trong code.
- "SUBTOTAL" riêng: KHÔNG có (code chỉ có "TOTAL" `:34-37`, dùng `cart.total_price`); ảnh có SUBTOTAL (ký hiệu ₫) rồi TOTAL (kèm VND).
- Nút −/+: code KHÔNG in (main-cart không truyền `stepper`, `main-cart.liquid:24`; `quantity-input.liquid:8,27` mặc định false; lý do: −/+ cần JS, `docs/main-cart-liquid.md:22`); ảnh CÓ −/+.
- Nút xóa: code là liên kết `<a href=item.url_to_remove>` icon `delete` (`cart-line-item.liquid:58-64`), ảnh là thùng rác bên phải stepper: có khớp hình hay không chưa kiểm; vị trí: code đặt trong `.cart-line-item__actions` cùng hàng stepper (:49-65, khoảng cách `--stf-space-8` :142), ảnh cách stepper 29.
- Nút "Update cart" (outline) cạnh Checkout: code CÓ (`main-cart.liquid:40`); ảnh KHÔNG có nút "Update" (Q16).
- Cột QUANTITY/TOTAL: trong code ô số lượng nằm TRONG cột chữ dưới tên (`.cart-line-item__actions`, :49-65, margin-top 12), giá nằm cột phải (`:67`); ảnh đặt tên | số lượng | tổng thành ba cột ngang cùng hàng, căn dọc giữa. Mobile trong code: giá dưới tên (`cart-line-item.liquid:73` note); chưa có thiết kế mobile cho trang.
- Giá dòng: code `final_line_price` (thành tiền dòng); ảnh cột TOTAL (cùng ý nghĩa); đơn giá: không có cả hai.
- ESTIMATE SHIPPING (hàng thu gọn, chevron): KHÔNG có trong `main-cart.liquid`; `settings.cart_shipping_calculator` toàn cục tồn tại nhưng không được dùng ở file này (grep: không có tham chiếu trong `main-cart.liquid`).
- Payment methods ("WE ACCEPT" + logo): KHÔNG có trong `main-cart.liquid`.
- Order note: code ẨN khi `settings.cart_note` tắt, nhãn là `<label>` hiển thị trên textarea (`:29`, chữ "Order note", `rows="3"`); ảnh: chữ "ORDER NOTE" nằm TRONG ô, không có nhãn riêng thấy được; nằm trong khung tóm tắt, trên nút CHECKOUT; code đặt note DƯỚI danh sách dòng, trên chân.
- Thứ tự khối: code = dòng → note → footer(total, taxes, buttons); ảnh = [bảng: dòng → estimate shipping] | [tóm tắt: subtotal, total, taxes, note, checkout, payment].
- Block: `main-cart.liquid` KHÔNG khai block (`"settings": []`, không `blocks`, `:107-112`); cây editor ảnh có 4 block con (Totals, Cart note, Checkout button, Payment methods) và "Add block". Section không có preset/block hiện nay; `templates/cart.json` chỉ `{"type":"main-cart","settings":{}}` không có `blocks` (`templates/cart.json:3-6`).
- Màu/giá trị đã dùng: viền stepper/textarea `--stf-input-border` (cùng token; xem Q6 về #8D8D8D); chữ phụ `--stf-scheme-text-secondary` (`:89`, `cart-line-item.liquid:131`).
- Tiền tệ: code dùng `money_with_currency` cho dòng và total (`cart-line-item.liquid:67`, `main-cart.liquid:36`) = cả hai kèm mã; ảnh dòng là ký hiệu "₫" không mã (một mẫu định dạng khác ở dòng) (Q21).

## 13. Chưa ánh xạ (tất cả là ƯỚC LƯỢNG từ ảnh raster)
Số mục chưa ánh xạ: 10.
1. Rộng khung tóm tắt ≈ 416 (token gần: `--stf-size-384`, `--stf-size-480`).
2. Tỉ lệ cột bảng : khung ≈ 772 : 416 (65 : 35 của vùng trừ gap 60).
3. Ảnh dòng rộng 88 (không có token 88; đã dùng literal trong code).
4. Stepper rộng 105 (không có token; cao 32 = `--stf-size-32`).
5. Cao hàng ESTIMATE SHIPPING ≈ 71 (token gần 64, 80).
6. Cao textarea ≈ 91 (token gần 80, 100).
7. Rộng logo thanh toán 38 (không có token; cao 24 = `--stf-size-24`).
8. Cỡ tiêu đề "CART" ≈ 52-56 (token gần `--stf-fs-7xl` 56 desktop / `--stf-fs-8xl` 52 mobile; cần preset chữ rõ).
9. Rộng nội dung ≈ 1248 (token gần `--stf-size-1200`/`--stf-container-xl` 1336 hoặc `--stf-container-lg` 1136; không khớp).
10. Cao nút CHECKOUT 45 (token `--stf-bh-md` 44).
Giá trị CÓ ánh xạ nhưng chỉ xấp xỉ: nền #F6F6F6 ảnh ≈ `--stf-scheme-bg-secondary` (#F9F9F9, lệch 3); viền kẻ ≈ `--stf-scheme-border`; viền ô nhập: giá trị Figma `--stf-input-border` #E8E8E8 vs `settings_data` #8D8D8D (mâu thuẫn, Q6); gap khối trong khung tóm tắt 14-22.
Preset chữ từng chỗ chưa chọn; in hoa (không có setting).

## 14. Câu hỏi cho designer / người dùng (mỗi câu có mặc định)
1. Section "Cart" có những block nào ngoài 4 block thấy ở cây editor? "Estimate shipping" và bảng dòng sản phẩm là phần cố định của section hay block (ảnh không liệt kê chúng trong cây block)? Mặc định: bảng dòng + Estimate shipping cố định; 4 block thấy được là block con kéo thả.
2. Cart note và Estimate shipping có phụ thuộc `cart_note` / `cart_shipping_calculator` toàn cục (đang là điều kiện hiển thị trong code) dù block "không có setting"? Mặc định: ẩn khi setting toàn cục tắt, không thêm setting block.
3. Trang cart có color scheme riêng của section; vùng xanh nhạt trong ảnh (#F7F9FD) là lớp phủ chọn section của editor chứ không phải màu thiết kế? Mặc định: lớp phủ editor; nền = `--stf-scheme-bg` (trắng), chữ `--stf-scheme-text`, scheme-1.
4. Tablet và mobile: hai cột xếp chồng thế nào (khung tóm tắt trên/dưới bảng, sticky không), hàng tiêu đề cột ẩn không, ảnh dòng 88 co không, stepper/rác xuống dưới tên? Mặc định: một cột dưới 48em (768), bảng trước, khung tóm tắt sau; ẩn hàng tiêu đề cột (nhãn đọc qua `visually-hidden`); không sticky.
5. Chiều rộng nội dung ≈ 1248 (code đang tối đa 1200): cố định 1200 hay khác? Mặc định: giữ `--stf-size-1200` theo token.
6. Viền textarea/stepper: giá trị thiết kế nhạt (≈ #E1E1E1/#E8E8E8, tương phản 1,31/1,23, trượt 1.4.11) hay lấy `input_border` #8D8D8D từ settings_data (3,32)? Mặc định: dùng `--stf-input-border` theo settings_data (đạt 3:1), báo designer lệch thị giác.
7. Chữ phụ (PEARL IVORY, taxes, WE ACCEPT): đúng `--stf-scheme-text-secondary` #646464 (5,92)? Mặc định: có.
8. "ORDER NOTE" trong textarea là placeholder hay nhãn nổi? Textarea có chỉnh kích thước (resize) không (ảnh có tay nắm)? Lưu ghi chú khi nào (khi bấm Checkout / tự lưu)? Mặc định: `<label>` thật hiển thị cùng chữ "ORDER NOTE" + placeholder trống, `resize: vertical` hoặc khóa resize.
9. SUBTOTAL và TOTAL: weight khác nhau không? SUBTOTAL dùng định dạng "₫" và TOTAL dùng "VND" cố ý (khác biệt do market)? Mặc định: hai dòng cùng weight; định dạng tiền theo market, không cố định.
10. Tiêu đề cột QUANTITY (tâm x 984) lệch tâm so với cụm stepper (≈ 950) và khung stepper (928): căn trái cột hay căn giữa? Mặc định: căn giữa cột QUANTITY theo cụm stepper + rác.
11. Ảnh dòng: khung cố định 4:5 (88x110) hay theo tỉ lệ gốc (drawer 3:4 và 2:3)? Có bo góc/viền? Nền #F6F6F6 là placeholder hay nền ảnh? Mặc định: theo ảnh gốc, 88 rộng, không bo/viền (như drawer).
12. Preset chữ cho từng phần (tiêu đề trang cỡ 52 hay 56, tiêu đề cột, tên, biến thể, tổng, taxes, WE ACCEPT, nút); chữ hoa bằng CSS hay chuỗi; tracking? Mặc định: tiêu đề trang `heading-7xl`, còn lại `body-sm`/`body-md` hoa bằng `text-transform`.
13. Logo thanh toán: dùng bộ logo `payment_type_svg_tag` giống footer (hình có vẻ trùng) và cố định 6 logo theo `shop.enabled_payment_types`, hay merchant chọn? Có hiện khi footer đã hiện cùng bộ? Mặc định: cùng nguồn với footer, 38x24 gap 8.
14. Giỏ trống: tiêu đề "CART" còn không, thông điệp, nút, gợi ý sản phẩm/bộ sưu tập (`cart_empty_products`/`collections`)? Mặc định: giữ tiêu đề + thông điệp + nút như code hiện có.
15. ESTIMATE SHIPPING khi mở: trường (quốc gia, tỉnh, mã bưu điện), nút tính, kết quả (danh sách phương thức + giá), lỗi, đang tải? Mở dạng accordion đẩy nội dung xuống? Mặc định: accordion trong cột trái; designer cần vẽ.
16. Đổi số lượng: cập nhật tự động hay có nút "Update cart" (code hiện có, ảnh không); thùng rác có vùng chạm ≥ 24, nhãn "Remove <tên>"; trạng thái loading? Mặc định: không nút Update khi có JS, nút Update giữ dưới dạng dự phòng không JS.
17. Lỗi vượt tồn kho/tối đa: vị trí, màu (`--stf-status-danger`), chữ; "−" ở số lượng 1 tắt hay xóa dòng; "+" tắt khi chạm trần? Mặc định: thông báo dưới dòng, "−" `aria-disabled` ở số lượng 1 (như drawer), "+" tắt khi chạm trần.
18. Nhiều dòng (kẻ giữa dòng, cuộn), giảm giá dòng/giá gạch, mã giảm giá ở khung tóm tắt (dòng Discount), selling plan, line properties? Mặc định: kẻ dưới mỗi dòng, không giảm giá/mã trong thiết kế này.
19. Chuyển động: mở/đóng Estimate shipping, xóa dòng, cập nhật tổng? Mặc định: chỉ transform/opacity ngắn, tắt khi `prefers-reduced-motion`.
20. RTL: khung tóm tắt đổi bên? Mặc định: logical properties.
21. Dòng sản phẩm hiện "2.400.000₫" (không mã), TOTAL hiện "VND": giữ hai định dạng khác nhau hay cùng một (code hiện cả hai kèm mã)? Mặc định: dòng/subtotal `money`, total `money_with_currency`.
22. Logo thanh toán và nhãn "WE ACCEPT" căn GIỮA khung trong khi taxes căn TRÁI: đúng ý thiết kế? Mặc định: đúng theo ảnh.
