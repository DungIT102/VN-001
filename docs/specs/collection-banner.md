# Block Spec: collection-banner (PRD-15)

## 1. Nguồn
5 ảnh PNG ngoài repo `C:\Users\Le Dung\Desktop\Sources\` (KHÔNG Figma): `collection banner-01` (giao diện, desktop, editor Shopify), `-02_setting`, `-03_setting` (panel section), `collection page-01` (ngữ cảnh: banner ĐÃ ẨN/không thấy, chỉ thấy lưới), `collection page-02_setting` (panel "Collection page", không thuộc banner). Số đo = px ảnh (±2). Ảnh 01 rộng 1605; preview ~1296 px (302→1598), hiểu là viewport desktop (tin cậy trung bình). KHÔNG có mobile, KHÔNG có ảnh banner có ảnh nền.
Tổng quan: section đầu template collection (`Template > Collection banner`, đứng trên section "Collection page"): tiêu đề collection + mô tả, tuỳ chọn ảnh nền. Template `collection.json` chưa có.

## 2. Cấu trúc phần tử (ảnh 01, chế độ không ảnh)
1. Tiêu đề "T-SHIRTS" (tên collection), in hoa, căn giữa; gợi ý `<h1>`.
2. Mô tả collection ("Show collection description" bật), in hoa, căn giữa, 5 dòng, rộng ~570; gợi ý đoạn richtext (`collection.description`).
3. (Chế độ ảnh, KHÔNG có trong ảnh) ảnh nền + chữ đè lên ảnh.
4. "Quick navigation > Menu" (panel 03): chọn menu liên kết nhanh; info: "won't show dropdown items. To show images, add links to collections, products or blog posts". Ảnh 01 không hiện thanh liên kết nào (menu chưa chọn?) => giao diện của nó: không có trong ảnh.

## 3. Bố cục và kích thước (ảnh 01, chế độ plain)
| Thuộc tính | Đo | Tin cậy |
|---|---|---|
| Banner | 1296 x ~260 (y 163→423) | cao |
| Tiêu đề: cap-height ~43, cách mép trên banner ~50 | cỡ ước ~56-60 | TB |
| Mô tả: đầu chữ ~y 293, dòng cách ~16.7, 5 dòng | font ước 12-13 | thấp |
| Tiêu đề → mô tả | ~38 (đáy chữ 256 → đỉnh chữ 293) | TB |
| Mô tả → đáy banner | ~50 | TB |
| Khối chữ | giữa ngang; rộng mô tả ~570 (~44% banner) | TB |
| Bo góc, viền, bóng | không có (viền xanh là outline editor) | cao |
Plain: chiều cao do nội dung. Chế độ ảnh: hint 2500x900 = 2,78:1 (~467 cao ở 1296). Mobile, điểm gãy: KHÔNG có trong ảnh (Q1).

## 4. Ánh xạ token
Viewport desktop (type-t = 432 → `--stf-type-m` 0). Cột gốc theo `token-map.csv`.
| Thuộc tính | Giá trị ảnh | Token | Tầng gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền / chữ (plain) | #FFFFFF / #111111 | `--stf-scheme-bg` / `--stf-scheme-text` (base.css:292-293) | động toàn cục | scheme-1 `settings_data.json:32` |
| Tiêu đề "X-Large" | cỡ ước 56 | `--stf-fs-7xl` 56 desktop / 42 mobile (csv dòng 67, 95), `--stf-lh-7xl`; class `.heading-7xl` (base.css:599) | động theo setting | khớp "X-Large" chưa chắc: Q3; 6xl=44, 8xl=70 |
| Mô tả | ước 12-13, pitch ~17 | `--stf-fs-sm` 12 / `--stf-lh-sm` 18 hoặc `--stf-fs-md` 13 / `--stf-lh-md` 20 | tĩnh | không chắc |
| In hoa | tiêu đề và mô tả đều hoa | `type_heading_uppercase` (mặc định FALSE, theme-settings.csv:60); mô tả hoa: chưa rõ nguồn | | Q4 |
| Padding dọc | ~50 | `--stf-space-48` (csv 214, = `--stf-size-48`) | tĩnh | ±2 |
| Tiêu đề → mô tả | ~38 | `--stf-space-40` (gần nhất; 38 chưa khớp chính xác) | tĩnh | CHƯA ÁNH XẠ #3 |
| Chữ trên ảnh | trắng (suy, không có ảnh) | `--stf-color-on-media` (base.css:273) | tĩnh | CHƯA XÁC NHẬN |
| Overlay | không có giá trị | `--stf-color-scrim` rgb(0 0 0/.7) (base.css:274) hiện dùng cho header | | CHƯA ÁNH XẠ #1 |
| Rộng giới hạn nội dung | ~570 mô tả | không có token | | CHƯA ÁNH XẠ #2 |

## 5. Biến thể theo setting (đọc từ panel)
| Biến thể | Trong ảnh? |
|---|---|
| Layout = Background image (đang chọn) và "Plain" (suy từ "Fallback to plain when no image is used") | Plain thấy ở 01 (collection T-Shirts không có ảnh); Background image CÓ ẢNH: không có trong ảnh |
| Content position = Middle center | Thấy kết quả (chữ giữa ngang). Các vị trí khác (trái/phải/trên/dưới): không có trong ảnh; danh sách option không mở |
| Heading size = X-Large | Thấy; các cỡ khác: không có trong ảnh |
| Overlay scheme = ô trong suốt (ca-rô) chọn | Hiểu là "không overlay / không scheme"; cơ chế overlay: không có trong ảnh (Q2) |
| Image: upload, mặc định lấy ảnh collection | không có trong ảnh |

## 6. Trạng thái
| Trạng thái | Giao diện |
|---|---|
| Default (không ảnh, mô tả 5 dòng, tiêu đề ngắn) | thấy (01) |
| Có ảnh | không có trong ảnh |
| Không ảnh | thấy (plain), đúng với ghi chú "fallback" |
| Không mô tả | không có trong ảnh (toggle tắt: không thấy) |
| Mô tả dài / tiêu đề dài | 5 dòng đã thấy; dài hơn và tiêu đề dài: không có trong ảnh |
| Header trong suốt (toggle bật, "only applies when first section") | không thể hiện: ở plain header trắng solid. Đã có cơ chế: `data-transparent-header-ready` (`sections/slideshow.liquid:20-21`) + CSS `site-header.liquid:276` |

## 7. Chuyển động: không có trong ảnh.

## 8. Tài nguyên
Ảnh = `collection.image` hoặc upload (2500x900 .jpg). Có ảnh ở đầu trang = ứng viên LCP; plain: LCP là chữ. Font theo preset. Icon: không có.
Tái dùng (Grep): `snippets/slide-frame.liquid`, `blocks/_slide-image.liquid` (overlay_color/opacity :114-126), `sections/slideshow.liquid` (transparent_header :138, ratio :74), `blocks/_collection-card.liquid` (heading_size :194), `sections/main-list-collections.liquid` (image_ratio :141), `.heading-*` (base.css:532-737).

## 9. Nội dung và i18n
Tên collection, mô tả richtext của merchant (có thể chứa liên kết/ảnh), menu quick navigation. Không có chuỗi cố định trong ảnh. RTL/`dir`: không có. In hoa nên đặt bằng CSS.

## 10. Setting đọc từ ảnh (02, 03; panel có thể còn dòng bên dưới Quick navigation)
| Nhãn | Kiểu, mặc định thấy | Trạng thái |
|---|---|---|
| Allow transparent header | checkbox, bật; info "only applies when this section is the first one" | MỚI cho section (tương tự `transparent_header` `sections/slideshow.liquid:138`); không có setting toàn cục |
| Layout | select: Background image / (Plain) | MỚI |
| Show collection description | checkbox, bật | MỚI |
| Heading size | select, X-Large | MỚI (`_collection-card` có `heading_size` 3xl/4xl/5xl, dòng 194-200, khác tập giá trị) |
| Content position | select, Middle center | MỚI |
| Background image scheme (Overlay) | color_scheme picker, "trong suốt" | CÓ SẴN kiểu: `color_schemes` (settings_schema.json:245, theme-settings.csv:18); nhưng panel hiện 7 scheme, theme có 4 (`settings_data.json:32,62,92,122`: Q5) |
| Image | image_picker, mặc định = ảnh collection; 2500x900 | MỚI (kiểu) |
| Image size | select, Original image ratio | MỚI (tương tự `image_ratio` `main-list-collections.liquid:141`) |
| Quick navigation > Menu | link_list, rỗng | MỚI |
Toàn cục liên quan: `color_schemes`, `type_heading_uppercase` (schema :595), `page_width` (:1096), `animations_enable` (:1910). Không có setting toàn cục về chiều cao/overlay.

## 11. Tương phản (WCAG, Node)
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| #111111 / #FFFFFF (tiêu đề, mô tả plain, scheme-1) | 18,88 | 4.5 | Đạt |
| Chữ phụ #646464 / #FFFFFF (nếu dùng `--stf-scheme-text-secondary`) | 5,92 | 4.5 | Đạt |
| Chữ trắng đè ảnh | PHỤ THUỘC ẢNH VÀ OVERLAY | 4.5 (mô tả) / 3 (tiêu đề >= 24 px) | NGUY CƠ |
Trường hợp xấu nhất (ảnh trắng #FFFFFF, chữ trắng, overlay đen): tỉ lệ 1:1 nếu overlay 0. Overlay đen tối thiểu để chữ trắng đạt: 4.5:1 cần alpha >= 0,54 (nền hiệu dụng <= #777777); 3:1 (tiêu đề lớn) cần alpha >= 0,42 (<= #959595). Với `--stf-color-scrim` alpha 0,7 đạt 4.5 trên mọi ảnh (xấu nhất: nền #4D4D4D, 8,52:1). Overlay 0 (ô trong suốt đang chọn): TRƯỢT với mọi ảnh sáng.

## 12. Rủi ro perf/a11y
- Ảnh 2500 px đầu trang: LCP; cần `sizes`/`widths`, width/height hoặc `aspect-ratio` (CLS).
- Richtext merchant: h1 duy nhất, thứ tự heading, tương phản liên kết.
- Heading 56 px dễ tràn khi tiêu đề dài/320 px.

## 13. Chưa ánh xạ (3)
| # | Giá trị | Vị trí |
|---|---|---|
| 1 | Overlay (màu/độ mờ banner) | chế độ ảnh; gần nhất `--stf-color-scrim` |
| 2 | Rộng tối đa mô tả ~570 (≈ 44% / ~36rem) | khối chữ |
| 3 | Khoảng tiêu đề → mô tả ~38 | giữa tiêu đề và mô tả |

## 14. Câu hỏi cho designer (kèm mặc định)
1. Mobile/tablet: cỡ tiêu đề, mô tả, padding, chiều cao ảnh? Mặc định: stack giữa, token mobile của `fs-7xl` (42).
2. "Background image scheme" hoạt động thế nào (tô overlay bằng màu nền scheme? hay chỉ màu chữ)? Ô ca-rô = "không overlay"? Mặc định: overlay đen `--stf-color-scrim`, alpha chỉnh được, mặc định đạt 4.5:1 (alpha >= 0,54).
3. Các mức "Heading size" và ánh xạ X-Large? Mặc định: X-Large = `--stf-fs-7xl`.
4. Chữ hoa: do setting `type_heading_uppercase` hay riêng banner? Mô tả có hoa không? Mặc định: theo setting toàn cục; mô tả không ép hoa.
5. Panel hiện 7 scheme, theme có 4: dùng đúng `color_schemes` toàn cục? Mặc định: có.
6. Ảnh nền: `alt` trang trí (rỗng) hay mô tả? Mặc định: trang trí.
7. Chiều cao banner (Original ratio hay min-height), option khác của Content position, hover/focus liên kết mô tả, Quick navigation trông thế nào, trạng thái không mô tả/tiêu đề dài.

## 15. Đọc không chắc
Cỡ chữ (từ cap-height), padding ~50, scheme "trong suốt", ngữ nghĩa Overlay, option Content position, dòng dưới Quick navigation.
