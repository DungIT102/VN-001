# Spec: product-buy-buttons (PRD-17c, cụm PRD-17 `docs/specs/pre-order-product.md`)

Chỉ ghi sự thật thiết kế. Nguồn là ẢNH, không có Figma. Không giải pháp kiến trúc, không AC. Spec cụm đã có (mục 2.5, 5, 9.1, 9.4, 10, 13) nên chỉ tham chiếu.
design-system: chỉ có CSV, không có .xlsx (không lệch).

## 1. Tổng quan và nguồn ảnh
- Tên: Buy buttons (tên block trong editor). Dùng ở: `templates/product.json` (trang sản phẩm), nằm dưới Variant picker, trên Related products. Block cuối cùng của cột thông tin.
- Ảnh: `Sources/buy button.png` (B1, mới, nguồn chính, 1908x942, editor theme tham chiếu, trang sản phẩm "Chiffon halter midi dress", block đang chọn); `pre-order-Buy button setting.png` (P07, panel setting, sản phẩm "Floral halterneck midi dress"); `pre-order-01.png` (P01).
- B1 và P07 cùng thiết kế nút và panel setting; B1 chỉ khác sản phẩm (SAVE 17%, giá giảm, 1 size hết hàng). Chỉ có desktop.

## 2. Cấu trúc và thứ tự đọc
1. Hàng 1: ô số lượng (stepper) rồi nút "ADD TO CART" (cùng hàng, stepper bên trái).
2. Hàng 2: nút "BUY IT NOW" (full rộng hàng).
3. Không thấy trong ảnh (setting có bật): nút thanh toán động (ví), form thông tin người nhận quà.
Gợi ý ngữ nghĩa: một `<form>`; stepper = ô số kèm 2 `<button>`; ADD = submit; BUY IT NOW = button hoặc payment button (Q3). Chữ nút IN HOA, đậm vừa, căn giữa. Khung xanh là của editor, bỏ qua.

## 3. Bố cục và responsive (px đọc từ ảnh B1; quy đổi rem /16)
Cột thông tin rộng ≈ 520 (x 1000..1520), khối nút dùng đủ bề rộng cột.
| Phần tử | Vị trí/kích thước (px) | rem | Ghi chú |
|---|---|---|---|
| Stepper | x 1000..1120 = 120 x 44 (y 637..681) | 7.5 x 2.75 | viền 1px, nền trùng nền trang; nút "−" ≈ 40 rộng, "1" giữa, "+" ≈ 40 |
| ADD TO CART | x 1129..1518 = ≈ 390 x 44 | 2.75 cao | co giãn, chiếm phần còn lại của hàng |
| BUY IT NOW | x 1000..1518 = 518 x 44 (y 690..733) | 2.75 cao | full rộng |
| Khoảng ngang stepper-ADD | ≈ 9 | | đề xuất 8 |
| Khoảng dọc hàng 1-2 | ≈ 9 (y 681..690) | | đề xuất 8; dải này nhìn trắng hơn nền trang |
| Khoảng trên block (từ picker size) | ≈ 30 (y 607..637) | | |
- Góc vuông cả 3 phần tử (0). Không đổ bóng.
- Chỉ 1 khung desktop. Mobile, điểm gãy, chữ nút dài, stepper nhiều chữ số: không có trong thiết kế.
- "Add spacing around selector" bật = hai khoảng 9 trên; hình khi tắt không có.

## 4. Ánh xạ token
Màu đọc từ ảnh, chữ nhỏ bị anti-alias nên là ước lượng. Token scheme của repo (css-variables.liquid:333-339, token-map dòng 359-385): `--stf-button-primary-text/-bg/-text-hover/-bg-hover`, `--stf-button-secondary-text/-text-hover/-bg-hover`.
| Thuộc tính | Giá trị ảnh | Token / vai trò | Tầng gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền ADD, BUY | #181A1E | CHƯA ÁNH XẠ (CM4); role `--stf-button-primary-bg` (#111111 ở scheme-1) | động toàn cục (scheme) | khác 0x07 mỗi kênh |
| Chữ ADD, BUY | #F7F9FD | CHƯA ÁNH XẠ (CM5); role `--stf-button-primary-text` (#FFFFFF) | động toàn cục | |
| Nền stepper | #F7F9FD (nền trang) | CHƯA ÁNH XẠ (CM1); role `--stf-scheme-bg` | động toàn cục | |
| Viền stepper | 1px #181A1E | `--stf-border-thin`; màu CM4 | tĩnh riêng block | dùng chữ chính, không phải viền nhạt |
| Chữ "1", glyph "+" | #181A1E | CM4; role `--stf-scheme-text` | động toàn cục | |
| Glyph "−" (min) | #B9BBBF | CHƯA ÁNH XẠ (CM12) | | |
| Cao nút và stepper | ≈ 44 | `--stf-bh-md` (44) = `--stf-size-44`; hoặc `--stf-bh` theo setting `button_input_height` | tĩnh / động toàn cục | ảnh 44 (spec cụm ghi 45) |
| Rộng stepper | 120 | `--stf-size-120` (có trong token-map) | tĩnh riêng block | |
| Khoảng 8 | 9 đo được | `--stf-space-8` | tĩnh riêng block | không làm tròn ngầm: ghi Q4 |
| Khoảng trên block | ≈ 30 | CHƯA ÁNH XẠ (CM17) | | khoảng do block liền kề quyết |
| Bo góc | 0 | thô `0`; role setting `radius_buttons`, `radius_inputs` (theme tham chiếu "square") | động toàn cục | |
| Chữ nút | ≈ 12..13 IN HOA, đậm vừa | `--stf-fs-md` + `--stf-ff-button`, `--stf-fw-button` | preset chữ | ls ≈ 0.05em CHƯA ÁNH XẠ (CM18) |
| Hover nền (có trong scheme) | không có hình | `--stf-button-primary-bg-hover` (#202020) | động toàn cục | |
Đã ánh xạ: 10 (cao, rộng stepper, bo góc, border-thin, 8, chữ nút, hover, 3 role). Chưa ánh xạ: 6 (CM1, CM4, CM5, CM12, CM17 khoảng 30, CM18 ls). Không có giá trị thô nào ngoài mục này.

## 5. Trạng thái (B1/P07 chỉ cho thấy trạng thái nghỉ)
| Thành phần | Trạng thái | Hình |
|---|---|---|
| ADD TO CART | nghỉ | B1: nền đặc tối, chữ sáng |
| ADD TO CART | hover | không có trong thiết kế (scheme có `button_primary_bg_hover`) |
| ADD TO CART | focus-visible | không có trong thiết kế |
| ADD TO CART | disabled / Sold out (hết hàng, chưa chọn đủ option) | không có trong thiết kế |
| ADD TO CART | đang thêm (loading) / thành công / lỗi (hết tồn, lỗi mạng) | không có trong thiết kế |
| BUY IT NOW | nghỉ | B1 |
| BUY IT NOW | hover, focus-visible, active, disabled, loading | không có |
| Stepper | nghỉ giá trị 1 ("−" xám nhạt, trông vô hiệu) | B1 |
| Stepper | hover, focus-visible, giá trị > 1, đạt max (tồn kho), đạt min | không có (min chỉ suy ra từ "−" xám) |
| Block | ví hiện / form quà tặng / Outline / tắt stepper | không có |
Mọi ô "không có": mặc định ở Q9, Q10.

## 6. Chuyển động, 7. Tài nguyên
Chuyển động: không có trong ảnh (Q6). Tài nguyên: glyph "−"/"+" nét mảnh ≈ 10 px; font `--stf-ff-button`, 1 weight; không ảnh, không LCP.

## 8. Nội dung và i18n
Chuỗi thấy: "ADD TO CART", "BUY IT NOW" (Q5). Cần mà ảnh không thấy: "Sold out", nhãn truy cập tăng/giảm/số lượng. Chuỗi dài chưa có hình. RTL: không có hình.

## 9. Setting thấy ở ảnh (phân loại, không quyết)
| Tên trên ảnh | Kiểu | Giá trị | Loại |
|---|---|---|---|
| Show dynamic checkout button | toggle | bật | gần `cart_accelerated_checkout` (phạm vi giỏ), chưa có toàn cục cho PDP |
| Show recipient information form for gift cards | toggle | bật | chưa có toàn cục |
| Show quantity selector | toggle | bật (info: tự ẩn nếu mọi biến thể hết hàng, còn ít nhất 1 biến thể thì luôn hiện để trang không dịch) | chưa có toàn cục |
| Add spacing around selector | toggle | bật | chưa có toàn cục (liên quan `radius_buttons`) |
| Button style | segmented Outline / Solid | Solid | chưa có toàn cục; màu qua scheme: Solid = `button_primary_*`, Outline = `button_secondary_*` |
| Add to cart background / color | chọn màu | trống ("Select") | biểu diễn được bằng scheme (`button_primary_bg`, `button_primary_text`) |
| Buy now button background / color | chọn màu | trống | scheme (`button_primary_*` hoặc `button_secondary_*`) |
Ô màu trống mà nút vẫn tối: màu đến từ scheme; hai nút cùng cặp màu. 7 dòng setting đều chưa có toàn cục; 4 ô màu quy về scheme được (Q7).
Đối chiếu `theme-settings.csv`: đã có `button_input_height`, `radius_buttons`, `radius_inputs`; không có setting nào trùng 9 mục trên.

## 10. Tương phản (WCAG, công thức, tính bằng node; 0 cặp UI/chữ trượt trừ ghi chú)
| Cặp | Tỷ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ ADD/BUY #F7F9FD trên #181A1E | 16.53 | 4.5 | đạt |
| Cùng cặp theo token repo scheme-1 #FFFFFF / #111111 | 18.88 | 4.5 | đạt |
| Hover (scheme-1) #FFFFFF / #202020 | 16.29 | 4.5 | đạt (suy ra từ token, không có hình) |
| Nền nút #181A1E trên nền trang #F7F9FD | 16.53 | 3 (UI) | đạt |
| Viền stepper, chữ "1", glyph "+" #181A1E trên #F7F9FD | 16.53 | 3 / 4.5 | đạt |
| Glyph "−" vô hiệu #B9BBBF trên #F7F9FD | 1.82 | 4.5 (disabled được miễn) | trượt nhưng được miễn; stepper vẫn có viền; trạng thái chỉ dựa vào màu xám nhạt, nên cần thêm `disabled`/`aria-disabled` |
| Outline #111111 trên #F7F9FD | 17.92 | 4.5 | đạt |
| Scheme-2 primary #111111 trên #FFFFFF | 18.88 | 4.5 | đạt |
Cặp trượt cần quyết: 0 (chỉ 1 cặp được miễn). Vòng focus: nếu viền 2px #181A1E sát nút cùng màu thì 1.00 so với nút, 16.53 so với nền: phải đặt cách nút (offset), nếu không mất (Q8).
Vùng chạm: "−"/"+" ≈ 40x44 (dưới 44 chiều ngang), ADD 390x44, BUY 518x44; đạt 24x24. Focus: không có hình. Chỉ dựa vào màu: "−" ở min.

## 11. Rủi ro hiệu năng từ thiết kế
Ví/payment button và form quà tặng nạp muộn có thể dịch bố cục; ảnh không có chỗ chờ. Đổi chữ nút (Sold out, đang thêm) cần kích thước không đổi.

## 12. Khác/bổ sung so với spec cụm mục 2.5/9.1
| Hạng mục | Spec cụm | Ảnh B1 |
|---|---|---|
| Cao nút/stepper | ≈ 45 | ≈ 44 (khớp `--stf-bh-md`; thu hẹp Q14 spec cụm) |
| Rộng ADD/BUY, khoảng | 391/520, 8..9 | 390/518, 9 (không khác) |
| Khoảng trên block | không ghi | ≈ 30 từ picker size |
| Ngữ cảnh | sản phẩm có hàng, 1 màu ảnh vải | thêm: sản phẩm có giảm giá, 1 size hết hàng ("M" gạch ngang); nút KHÔNG đổi theo hết một size |
| Panel setting | P07 | giống hệt |
Mâu thuẫn với Biên bản 12-12: KHÔNG có (ảnh không có chữ PRE-ORDER, không ẩn BUY IT NOW, nút giữ "ADD TO CART"/"BUY IT NOW"). Chỉ cần lưu ý: Biên bản 12-12 dòng 17 nói BUY IT NOW = `payment_button` của Shopify; ảnh vẽ nút đặc tối vuông, ví không hiện: kiểu dáng và độ khớp với `payment_button` chưa kiểm được (Q3).

## 13. Chưa ánh xạ
CM1 #F7F9FD; CM4 #181A1E; CM5 (#F7F9FD chữ nút); CM12 #B9BBBF; CM17 (≈ 30); CM18 (ls ≈ 0.05em). Tổng 6; đã ánh xạ 10.

## 14. Câu hỏi (mỗi câu có mặc định)
1. Mobile (stepper có thu hẹp không, nút full rộng, sticky add to cart)? Mặc định: stepper cố định 120, ADD co giãn, BUY full rộng, chờ ảnh mobile.
2. Chữ nút dài: xuống hàng hay cắt? Mặc định: một dòng, cao cố định.
3. BUY IT NOW là `payment_button` của Shopify (ví hiện theo cấu hình cửa hàng, không chỉnh được hình dạng hoàn toàn) hay nút tự dựng như ảnh? Mặc định: theo Biên bản (payment_button), kiểu dáng gần nhất có thể; ghi lệch cho designer.
4. Khoảng 9 hay 8? Mặc định: 8.
5. Chữ nút viết hoa ở nguồn hay chuyển bằng CSS? Mặc định: chuyển bằng CSS (theo `type_heading_uppercase`/preset) để chuỗi dịch giữ bình thường.
6. Chuyển động hover/active/loading? Mặc định: màu nền sang `--stf-button-primary-bg-hover`, `--stf-duration-base`, giảm khi reduced-motion.
7. Giữ 4 ô màu nút hay theo scheme? Mặc định: theo scheme, không thêm 4 setting (như Q17 spec cụm).
8. Vòng focus (màu, độ dày, offset) cho 3 phần tử và 2 nút stepper? Mặc định: 2px `--stf-scheme-text`, offset 2.
9. Thiết kế disabled/Sold out, loading, lỗi (hết tồn khi thêm), "−" khi min, "+" khi đạt tồn? Mặc định: Sold out = nút ADD disabled chữ "Sold out" cùng kích thước, BUY IT NOW ẩn hoặc disabled (cần chốt); "−" `disabled` ở min 1; thông báo lỗi `aria-live` dưới nút.
10. Outline: nền trang, viền 1px chữ, hover đảo theo scheme? Mặc định: như vậy.
11. Khi mọi biến thể hết hàng: stepper ẩn (info nói vậy) nhưng nút Sold out vẫn hiện? Mặc định: có.
