# Block Spec: announcement-bar (PRD-03)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-11-29. Spec chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Cách đo (ước lượng): đọc pixel từ chính file PNG bằng canvas trong Chromium (Playwright có sẵn trong `tools/`), màu hex là giá trị pixel thật của ảnh (không phải token). Kích thước px là px ẢNH. `Announcement bar-02.png` (1904 px rộng) và `-03.png` (1915 px rộng) là ảnh toàn khung không có thanh editor: GIẢ ĐỊNH DPR 1 và 1 px ảnh = 1 CSS px (1904 ≈ 1920 trừ thanh cuộn). `Announcement bar-01.png` và `-04.png` chụp trong theme editor (khung preview bị scale, thanh editor bên trái ~300 px): số đo của hai ảnh này kém tin cậy. Tên "ước lượng" áp cho mọi số đo bên dưới. Quy rem: 1rem = 16px.

## 1. Tổng quan
- Tên: announcement-bar. Thanh thông báo trên cùng trang, gồm 1 hoặc nhiều thông báo (announcement), có điều khiển điều hướng khi nhiều thông báo, và một cửa sổ modal liệt kê tất cả thông báo.
- Nơi dùng: Header group của trang chủ, nằm TRÊN section Header (cây editor, `Home page.png` và `Announcement bar-01.png`: "Header group" > "Announcement bar" (có block con "Announcement – Hassle-free re…") > "Header"). `Home page.png` và `Header-01.png` còn hiện tên cũ "Countdown timer" ở đúng vị trí đó (xem mục "Bối cảnh Header-01").
- Ảnh tham chiếu, đã đọc: `Sources/Announcement bar-01.png` (editor, thanh 1 thông báo), `-02.png` (thanh nhiều thông báo có điều khiển, toàn khung), `-03.png` (modal danh sách, toàn khung, nền mờ), `-04.png` (panel setting của một block Announcement); ngữ cảnh: `Sources/Home page.png`, `Sources/Header-01.png`.
- Tương quan với nguyên liệu có sẵn (chỉ ghi nhận, không quyết): `docs/codebase-map.md` ghi snippet `carousel` (variant `hero|bar`, controls, pause/play, kích thước nút trong `{% stylesheet %}`) và `overlay-dialog` (nút đóng tròn 2.25rem, modal), đều chưa có nơi gọi production. Chi tiết thiết kế giống/khác ở mục 2.
- Thiếu so với đầu vào chuẩn: không có frame mobile, không có trạng thái hover/focus/tạm dừng/rỗng/lỗi, không có ảnh cho thanh khi chỉ có 1 thông báo trên frame toàn khung (bar-01 chụp trong editor).

## 2. Cây cấu trúc
Cây section (từ ảnh editor): Section "Announcement bar" chứa các block "Announcement" (mỗi block = một thông báo; nút "Add block"; trong ảnh `-01` có 1 block, tên hiển thị "Announcement – Hassle-free re…" tức tiêu đề block lấy từ Heading). Mũi tên mở rộng và biểu tượng của section trùng loại icon của section khác trong group.

### V1. Thanh, MỘT thông báo (`-01`)
- Một thanh ngang tràn rộng. Nội dung căn giữa một dòng: Heading (chữ in hoa, đậm, letter-spacing rộng) rồi Text (chữ thường, regular) cách nhau ~0.5rem; không có mũi tên, nút pause, chevron.
- Không có dấu hiệu liên kết (field Link ở `-04` đang rỗng nên đúng với ảnh).
- Nhãn "Slide" xuất hiện ở góc trên trái thanh trong editor (nhãn hover của editor, tên có thể lấy từ block type): không thuộc thiết kế cho khách. Nút "+" tròn xanh ở giữa đáy thanh cũng là của editor.

### V2. Thanh, NHIỀU thông báo, có điều khiển (`-02`)
Một hàng cao ~36px, nền tối. Từ trái sang phải (tọa độ x trong ảnh 1904 px):
1. Mũi tên trái: glyph ~8x7 px, tâm x≈262 (13.7% từ mép trái, KHÔNG sát mép).
2. Nội dung giữa: một chuỗi "Student sale 20%" (chữ thường, ~99 px rộng, x 881-979) + chevron xuống (glyph ~13x7 px, x 997-1009) ngay bên phải, cách chuỗi ~18 px. Cả nhóm có tâm x≈945 (tâm khung 952): nhóm lệch trái ~7 px so với tâm, do chevron nằm ngoài vùng căn giữa của chuỗi hay do tính từ tâm chuỗi: không xác định.
3. Mũi tên phải: glyph ~8x7 px, tâm x≈1637 (cách mép phải ~267 px, gần đối xứng với mũi tên trái 262 px).
4. Nút pause (hai vạch đứng, glyph ~7x9 px) ở góc phải, tâm x≈1886 (cách mép phải ~18 px). Không thấy nền riêng.
- Hai mũi tên nằm cách nhau ~1375 px quanh tâm: có thể là biên của một container giới hạn rộng; giá trị `--stf-breakpoint-xl` là 1400px nhưng ảnh không xác nhận đó là container: ghi nhận, không kết luận. Pause nằm NGOÀI cặp mũi tên (sát mép trang).
- Chỉ có chuỗi "Student sale 20%" hiển thị: không thấy Heading in hoa như ở V1. Xem Q2.
- Chevron xuống: theo thiết kế ngầm (có trong ảnh bar-02, và modal bar-03 liệt kê toàn bộ thông báo) là nút mở modal. Ảnh KHÔNG cho thấy trực tiếp "chevron mở modal" (không có ảnh trạng thái ngay sau khi bấm); đây là SUY LUẬN từ cặp bar-02 và bar-03, cần designer xác nhận (Q3).

### V3. Modal liệt kê thông báo (`-03`)
- Nền trang phía sau bị mờ (blur rõ, ảnh hero mờ) và tối (phủ đen): thanh thông báo phía trên cũng bị tối (nền #352323 → #261919 ở hàng pixel đầu, tỉ lệ ~0.72, tức lớp phủ đen ~28-30%; khớp mặc định `overlay_backdrop_opacity` = 30). Thanh nằm DƯỚI lớp backdrop, không nổi lên trên.
- Panel trắng, góc vuông, KHÔNG viền, KHÔNG bóng thấy được. Vị trí: x 356-1556 (rộng 1200 px = 62.7% của 1915), y 28-599 (cao 571 px). Cách mép trên 28 px, mép dưới 142 px: modal KHÔNG căn giữa dọc (trùng ghi nhận của `overlay-dialog.md`, Q13 ở đó). Đỉnh modal (y=28) nằm CHỒNG lên thanh (thanh cao ~36 px).
- Nút đóng tròn, ~36 px đường kính, tâm (1530,54), cách mép phải/trên modal ~8 px; nền #F4F4F4, icon X #1A1A1A, nét mảnh ~9-10 px. Đúng như modal announcement ở `overlay-dialog.md` mục 2.
- Cột nội dung: rộng 720 px (x 596-1316), đệm trái/phải 240 px mỗi bên (1200 - 720)/2. Ba mục xếp dọc, giữa các mục có đường kẻ ngang 1 px màu #EBEBEB rộng 720 px (y≈223 và y≈399, tức chu kỳ mục 176 px). Không có kẻ sau mục cuối.
- Mỗi mục (từ trên xuống): Heading chữ in hoa cỡ vừa (cap cao ~13 px, ước lượng font ~1.125rem) → Text chữ thường cỡ nhỏ (~12-13 px, ước lượng ~0.75-0.8125rem, một dòng) → Link "SHOP NOW" chữ in hoa nhỏ (~12-13 px) có gạch chân 1 px #1A1A1A cách chữ ~14 px bên dưới, rộng đúng bằng chữ (64 px).
  - Nhịp dọc (trục chữ, mục 1): đỉnh modal → cap-top heading ≈ 53 px; heading → text ≈ 32 px giữa tâm dòng; text → link ≈ 52 px giữa tâm; gạch chân → đường kẻ ≈ 33 px; đường kẻ → cap-top heading mục kế ≈ 36 px; gạch chân mục cuối → đáy modal ≈ 57 px.
- Nội dung 3 mục (xem mục 8). Cả 3 mục đều có Link "SHOP NOW".
- Modal không có tiêu đề riêng (không có chữ như "Announcements") và không có nút điều khiển nào ngoài nút đóng.

### Giống/khác với nguyên liệu có sẵn (chỉ ghi nhận)
- `carousel` (variant bar): bar-02 có đủ trước/sau/pause nhưng KHÔNG có chấm chỉ báo; mũi tên trái/phải nằm hai bên nội dung (không dồn về một phía), pause tách riêng sát mép phải; có thêm chevron mở modal không thuộc carousel nguyên bản. Khác với slideshow dọc trong `carousel.md` (V3 ở đó). Chỉ báo/thanh tiến trình: không có trong ảnh bar.
- `overlay-dialog` (modal): khớp biến thể "Modal announcement" ở `overlay-dialog.md` (rộng 62.7%, cao 77%, nút đóng 36 px tròn nền #F4F4F4, kẻ #EBEBEB, tiêu đề hoa → mô tả → liên kết gạch chân). Thiết kế KHÔNG có backdrop nào khác ngoài blur + phủ đen đã ghi nhận ở đó.

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Thanh: vùng thông báo (landmark `region` có tên truy cập, hoặc phần tử không phải landmark chính; chưa quyết), mỗi thông báo là một mục; nếu có Link thì chữ là `<a>`; mũi tên/pause/chevron là `<button>` (chỉ icon nên cần tên truy cập); nút chevron mở hộp thoại cần trạng thái mở/đóng.
- Modal: hộp thoại có tên truy cập; ba mục có thể là danh sách (`<ul>`); heading trong mục có mức heading cần chọn; "SHOP NOW" là `<a>`.
- Heading của thông báo trong thanh: dạng chữ in hoa nên là chữ đoạn (không nhất thiết heading); mức heading chưa quyết (Q4).

## 3. Bố cục và responsive
- Chỉ có desktop (~1900 px). Mobile: KHÔNG có ảnh. Chưa biết vị trí/số điều khiển, xuống dòng, cỡ chữ, vị trí modal (Q6). 
- Thanh: full-bleed (tràn hết khung), cao cố định ~36 px (bar-02: pixel hàng 2-37 màu #352323, trên cùng hàng 0-1 là viền ảnh chụp; bar-01: 3-32 = 30 px nhưng ảnh editor đã scale ~0.83-0.9). Chữ căn giữa ngang và dọc.
- Nội dung dài/ngắn: ảnh chỉ có 1 dòng ngắn (V1: ~260 px chữ; V2: ~99 px chữ). Hành vi khi chữ dài hơn thanh (xuống dòng, cắt, cuộn): chưa xác định (Q5).
- Số thông báo: 1 (bar-01), 3 (modal bar-03, chuỗi hiện ở bar-02 là mục thứ 2 trong thứ tự modal). Tối đa: chưa xác định (Q5).
- Modal: rộng 1200 px của 1915 (62.7%), cao 571 (77%), cột nội dung 720 cố định giữa; số px tuyệt đối có thể là cố định hoặc theo %: chưa xác định. Khi 3 mục vượt chiều cao (nhiều thông báo): cuộn trong modal hay modal cao thêm: chưa xác định (Q7).
- Chuyển V1 ↔ V2: chưa rõ có phải theo số thông báo (1 → ẩn điều khiển) (Q1).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (đọc theo dòng tiêu đề; cột `bien_codebase`, `gia_tri_codebase`) và `assets/base.css`. `config/settings_data.json` chỉ có scheme-1 (nền #FFFFFF, chữ #111111) và scheme-2 (nền #111111, chữ #FFFFFF). Ảnh dùng hai màu nâu KHÔNG khớp scheme nào. Token duration/ease có trong `base.css:181-182` (`--stf-duration-base` 0.3s, `--stf-ease-out`) nhưng CHƯA có dòng trong `token-map.csv`.

| Thuộc tính | Giá trị đo từ ảnh (ước lượng) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền thanh V1 (`-01`) | #785C43 (pixel thật, editor) | CHƯA ÁNH XẠ | động theo setting instance (color scheme của section) | không khớp scheme-1/2 |
| Nền thanh V2 (`-02`) | #352323 (pixel thật) | CHƯA ÁNH XẠ | như trên | khác V1; gần scheme-2 (#111111) nhưng ấm hơn. V1 và V2 là hai màu KHÁC nhau (Q8) |
| Chữ/icon trên thanh | #FFFFFF (pixel sáng nhất) | `--stf-scheme-text` (scheme-2 = #FFFFFF) | động theo scheme | khớp nếu thanh dùng scheme tối |
| Chiều cao thanh | ~36 px (bar-02); ~30 px trong editor scale | `--stf-size-36` (2.25rem) | tĩnh riêng block | nếu 1 px ảnh = 1 CSS px |
| Cỡ chữ thanh (Text) | cap/ascender cao ~9 px (bar-02) → ước lượng ~0.8125rem | preset chữ (chưa xác định) | tĩnh (preset) | V1 trông nhỏ hơn (~0.6875-0.75rem trong ảnh editor scale): có thể chỉ do scale. Chưa chọn preset |
| Heading thanh V1 | in hoa, đậm, letter-spacing rộng | preset chữ (chưa xác định); uppercase do CSS? | tĩnh (preset) | field Heading ở `-04` nhập "Hassle-free returns" (chữ thường) nhưng thanh hiện "HASSLE-FREE RETURNS" nên in hoa do CSS (text-transform) hoặc preset |
| Khoảng cách Heading ↔ Text (V1) | ~0.5rem (ước lượng bằng mắt, editor scale) | `--stf-space-8` | tĩnh | |
| Icon mũi tên/chevron/pause | glyph ~8x7 (mũi tên), ~13x7 (chevron), ~7x9 (pause) px → hộp icon ước lượng 0.75rem | `--stf-size-12` (0.75rem); icon kế thừa `--stf-icon-size` (mặc định `--stf-size-20`) | tĩnh riêng block (ghi đè `--stf-icon-size`) | token-map #8 khớp `--stf-size-12`. Vùng chạm thật không thấy |
| Vị trí mũi tên/pause | trái 262, phải 267 từ mép; pause 18 từ mép phải | không có token | tĩnh | ước lượng theo ảnh; px tuyệt đối ở viewport 1904 |
| Khoảng Text ↔ chevron | ~18 px | `--stf-space-16` | tĩnh | ước lượng |
| Backdrop (V3) | đen ~28-30%, blur mạnh | `--stf-overlay-backdrop-opacity` (mặc định 0.30), `--stf-overlay-backdrop-blur` (mặc định 12px) | động toàn cục (đã có biến, token-map #912-913) | số đo ~0.28-0.30 khớp mặc định; blur thật chưa so |
| Màu lớp phủ | đen (suy từ tỉ lệ ~0.72 trên màu #352323) | CHƯA ÁNH XẠ (không có token màu phủ) | | cùng ghi nhận ở overlay-dialog |
| Nền modal | #FFFFFF | `--stf-scheme-bg` (scheme-1; `modal_color_scheme`) | động theo setting (modal_color_scheme, chưa nối) | |
| Chữ modal / icon X | #1A1A1A (pixel tối nhất của chữ nhỏ; màu thật có thể tối hơn) | `--stf-scheme-text` (scheme-1 = #111111) | như trên | lệch #1A1A1A so #111111 có thể chỉ do anti-alias; không kết luận khác |
| Nền nút đóng | #F4F4F4 | CHƯA ÁNH XẠ (gần nhất `--stf-scheme-bg-secondary` = #F9F9F9) | | cùng ghi nhận ở overlay-dialog |
| Nút đóng: kích thước / vị trí | tròn ~36 px / cách mép 8 px | `--stf-size-36`, `--stf-radius-full`, `--stf-space-8` | tĩnh dùng chung nhóm | |
| Kẻ phân cách | 1 px #EBEBEB (y=223, 399) | `--stf-scheme-border` (rgba(17,17,17,0.1) ≈ #E7E7E7 trên trắng) + `--stf-border-thin` | tĩnh | #EBEBEB sáng hơn #E7E7E7 một chút (~alpha 0.08): xấp xỉ, ghi |
| Gạch chân link | 1 px #1A1A1A, cách chữ ~14 px | `--stf-scheme-text` + `--stf-border-thin` | tĩnh | khoảng cách chữ→gạch chân lớn (có thể là padding-bottom hay text-underline-offset): chưa xác định |
| Modal: kích thước | 1200 x 571 / cột 720 / lề trong 240 | không có token kích thước modal (giá trị 1200 trùng số `--stf-breakpoint-lg` 1200px nhưng không phải điểm gãy) | tĩnh | CHƯA ÁNH XẠ |
| Modal: nhịp dọc | 53 / 32 / 52 / 33 / 36 / 57 px (mục 2 V3) | xấp xỉ `--stf-space-32`, `--stf-space-36` (`base.css:117`), `--stf-size-56`; không khớp từng giá trị | tĩnh | không làm tròn: nếu cần, designer chốt |
| Cỡ chữ modal | Heading ~1.125rem; Text/link ~0.75-0.8125rem | preset chữ (chưa xác định) | tĩnh | |
| Thời lượng/easing | không có (ảnh tĩnh) | `--stf-duration-base` 0.3s, `--stf-ease-out` (base.css) | | chưa biết thiết kế dùng giá trị nào (mục 6) |
| Đổ bóng / bo góc | không thấy / modal và nút nhật góc vuông, nút đóng tròn | N/A / `--stf-radius-full` (nút đóng) | | |
| Focus ring | không có trong thiết kế | `:focus-visible` toàn cục base.css (2px `--stf-scheme-text`, offset 2px) | tĩnh toàn theme | trên nền nâu/tối cần scheme text trắng |
| Màu hover | không có | | | |

Setting liên quan trong `docs/design-system/theme-settings.csv` (đọc theo cột `id`, `loai`, `mac_dinh_schema`, `hieu_luc`; cột `bien_css` có `#NAME?` nên bỏ qua): `color_schemes` (dòng 17), `animations_enable` (true, "Chưa nối"), `animations_style` (style_1, "Chưa nối"), `drawer_color_scheme` và `modal_color_scheme` (color_scheme, scheme-1, "Chưa nối"), `overlay_backdrop_blur` (range 0-16, mặc định 12, "Biến CSS"), `overlay_backdrop_opacity` (range 0-60 bước 5, mặc định 30, "Biến CSS"). KHÔNG có dòng nào dành riêng cho announcement bar (grep "announce" = 0): setting cấp section/block do ảnh `-04`.

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Default, 1 thông báo (V1) | Có (`-01`, editor) | không điều khiển |
| Default, nhiều thông báo (V2) | Có (`-02`) | trước/sau, chevron, pause; icon pause = đang chạy |
| Modal mở (V3) | Có (`-03`) | 3 thông báo, nền mờ tối |
| Hover (mũi tên, chevron, pause, Link, nút đóng, "SHOP NOW") | KHÔNG | |
| Focus-visible | KHÔNG (base.css có sẵn ring toàn cục) | trên nâu/tối và trong modal chưa nói |
| Active / pressed | KHÔNG | |
| Disabled (mũi tên ở đầu/cuối nếu không lặp) | KHÔNG | |
| Tạm dừng (icon play) | KHÔNG | chỉ có `assets/play.svg` |
| Tự chạy / dừng (autoplay, dừng khi hover/focus) | KHÔNG thể suy từ ảnh tĩnh | pause ở bar-02 cho thấy đang chạy (hoặc có thể chạy) |
| Chuyển slide (đang chuyển giữa 2 thông báo) | KHÔNG | |
| Rỗng (không có block) | KHÔNG | |
| Modal: loading/lỗi | KHÔNG (nội dung tĩnh, không cần) | |
| Modal: cuộn khi nhiều mục | KHÔNG | Q7 |
| Selected / current | KHÔNG | không có chấm, không có mục "đang xem" đánh dấu trong modal |
| Mobile | KHÔNG | Q6 |
| Forced-colors / reduced-motion | KHÔNG | |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG cho thấy chuyển động nào (kiểu chuyển giữa các thông báo: trượt/mờ/dọc; thời lượng; easing; tự chạy theo giây; vào/ra của modal). Chỉ biết gián tiếp: có nút pause nên thanh chạy tự động; backdrop có blur. Setting `animations_enable`/`animations_style` ("Chưa nối") chưa rõ có áp dụng cho thanh/modal không. Cờ layout: chưa có dữ kiện về thuộc tính animate nên chưa gắn cờ (Q9).

## 7. Tài nguyên
Đối chiếu `assets/` (có sẵn, đủ icon cho thiết kế): `arrow-left.svg`/`arrow-left-small.svg`, `arrow-right.svg`/`arrow-right-small.svg`, `chevron-down.svg`/`chevron-down-small.svg`, `pause.svg`, `play.svg`, `close.svg`/`close-small.svg`. Mũi tên ở bar-02 có vẻ có thân (dạng "←", "→") chứ không phải chevron: khớp `arrow-left/right`, chưa kiểm hình từng file. Chevron xuống ở bar-02 khớp `chevron-down`. Không cần icon mới: không có bảng xuất icon cho người dùng.
- Ảnh: KHÔNG có ảnh trong thanh và modal; không có ứng viên LCP. Thanh nằm đầu trang: chữ của thanh là phần tử văn bản có thể thuộc LCP khi trang rất ít chữ (ghi nhận, không phải ảnh).
- Font/weight: Heading V1 đậm + in hoa + letter-spacing rộng (nhiều weight: tối thiểu regular + đậm/medium); Text regular; modal: heading regular/medium, text regular. Họ chữ sans (body `dm_sans_n4`, heading `instrument_sans_n5` mặc định trong theme-settings.csv dòng 58, 63): chưa xác nhận thiết kế dùng font nào. Mọi nhận định về weight chỉ từ mắt.

## 8. Nội dung và i18n
Chuỗi từ ảnh (nội dung mẫu do merchant nhập, không phải chuỗi giao diện):
- Thanh V1: Heading "Hassle-free returns" (hiện in hoa), Text "30-day postage paid returns", Link rỗng (`-04`).
- Thanh V2: "Student sale 20%".
- Modal, 3 mục (heading in hoa / text / link):
  1. "ENJOY 10% OFF YOUR FIRST ORDER OVER $50." / "Enjoy 10% off your first order of $50 or more. Shop now and find your new favorite." / "SHOP NOW"
  2. "STUDENT SALE 20%" / "Student Sale: Enjoy 20% off your order with a valid student ID. T&Cs apply." / "SHOP NOW"
  3. "FREE SHIPPING & RETURN THIS WEEK." / "Enjoy free shipping and returns on every order this week. Shop your favorites with ease." / "SHOP NOW"
- Panel setting block (`-04`): 3 field: Heading ("Hassle-free returns"), Text ("30-day postage paid returns"), Link ("Paste a link or search", rỗng). Mỗi field có biểu tượng cơ sở dữ liệu (nguồn động / metafield) ở cạnh nhãn. Nút "Remove block" (editor). KHÔNG có field cho: mô tả dài trong modal ("Student Sale: Enjoy 20% off..."), nhãn "SHOP NOW". Khác biệt giữa chữ trong thanh và trong modal ở mục 2 ("Student sale 20%" ngắn so với mô tả dài) cho thấy modal dùng nội dung hay field khác với thanh: không xác định (Q2).
- Chuỗi giao diện cần dịch (suy từ hình, không có chữ trong ảnh): tên truy cập cho nút trước/sau/pause/play, nút chevron mở modal, nút đóng modal, nhãn vùng thanh, nhãn modal; nhãn "SHOP NOW" (nếu là chuỗi cố định thay vì field). Hiện `locales/en.default.json` có khóa `carousel.*` (previous, next, pause, play, go_to_slide, slide_label) theo `codebase-map.md`.
- Độ dài hợp lý (từ ảnh): thanh ~28-60 ký tự một dòng (V1 = 19 + 27 ký tự); modal heading ≤ ~40 ký tự, text ≤ ~85 ký tự một dòng (rộng cột 720).
- Chữ in hoa: heading V1 và modal do CSS (text-transform) hoặc preset; nội dung gốc thường/hỗn hợp ("Student Sale: ..."). Chữ của "STUDENT SALE 20%" trong modal in hoa nhưng cùng nội dung ở thanh V2 là "Student sale 20%" (chữ thường): hai nơi xử lý hoa/thường KHÁC nhau.
- RTL: không có dữ kiện. Mũi tên trái/phải có đảo hay không: chưa biết.

## 9. Setting đề xuất cho merchant (dữ kiện; chưa quyết)
- Có trong ảnh: Heading, Text, Link (mỗi block, có nguồn động) — `-04`.
- Không có trong ảnh (setting cấp section): chọn color scheme thanh, bật điều khiển/mũi tên, tự chạy và thời gian đổi, hiện nút xem tất cả (chevron), chiều cao, sticky. Ảnh không là bảng setting của section nên KHÔNG có dữ kiện: hỏi designer (Q1, Q8, Q9).
- Cố định theo ảnh: modal góc vuông, nút đóng tròn, backdrop blur + phủ đen theo setting toàn cục, thanh full-bleed.
- Lưu ý quyết định đã chốt ở lộ trình (`docs/progress.md` dòng 50): announcement = section block; màu 1 color_scheme/section (không nằm trong ảnh); modal dùng `modal_color_scheme`. Nếu 1 color_scheme/section thì V1 và V2 có nền khác nhau (#785C43 / #352323) cần hai scheme: xem Q8.

## 10. Kiểm tra a11y từ thiết kế
Tỉ lệ tương phản tính bằng Node theo công thức WCAG 2.x trên màu pixel thật (mục 4); chữ nhỏ ngưỡng 4.5, UI 3.
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ/icon trắng #FFFFFF / nền V1 #785C43 | 6.16 | 4.5 (chữ nhỏ), 3 (icon) | Đạt |
| Pixel sáng nhất của chữ V1 #F5F2EF / nền V1 (anti-alias, tham khảo) | 5.52 | 4.5 | Đạt |
| Chữ/icon trắng #FFFFFF / nền V2 #352323 | 14.83 | 4.5 / 3 | Đạt |
| Chữ modal #1A1A1A / #FFFFFF | 17.40 | 4.5 | Đạt |
| Icon X #1A1A1A / nút #F4F4F4 | 15.82 | 3 | Đạt |
| Ranh giới nút đóng #F4F4F4 / modal #FFFFFF | 1.10 | 3 (nếu ranh giới nút là thông tin cần thiết) | TRƯỢT danh nghĩa: nút tròn không viền; icon X đã đủ nhận diện (SC 1.4.11 xét thành phần cần để nhận biết): ghi nhận, cùng vấn đề `overlay-dialog.md` |
| Kẻ phân cách #EBEBEB / trắng | 1.19 | trang trí | Không áp dụng |
| Màu scheme-2 (tham khảo) #FFFFFF / #111111 | 18.88 | | Đạt (nếu dùng scheme-2 thay nâu) |
- Cặp trượt: 1 (danh nghĩa, ranh giới nút đóng); 0 cặp chữ trượt. Bar nền #785C43 chỉ đạt 6.16 với chữ nhỏ: đủ.
- Focus: thiết kế không có dấu hiệu focus. Trên nền #785C43 ring trắng (scheme-text trắng) 6.16:1 đạt; nền trắng của modal ring #111111 17+:1 đạt. Giả định theo token toàn cục, chưa thấy thiết kế.
- Vùng chạm (CSS px, theo giả định DPR 1): glyph mũi tên ~8x7, chevron ~13x7, pause ~7x9 → hộp icon ~12 px; nếu vùng chạm bằng icon thì DƯỚI 24x24 (không đạt). Vùng chạm thật không hiển thị: nếu nút cao bằng thanh (~36 px) và rộng ≥ 24 thì đạt tối thiểu, dưới khuyến nghị 44. Nút đóng modal ~36 px (≥24, dưới 44). Link "SHOP NOW" cao chữ ~12 px, kể cả gạch chân ~25 px chiều cao: có thể ≥24 nếu padding tính vào (Q10). Chevron cạnh chữ nằm sát 18 px: có thể gây chạm nhầm vào chữ.
- Thông tin chỉ dựa vào màu: không. Link trong thanh V1/V2 KHÔNG có dấu hiệu gạch chân hay icon (khác link trong modal có gạch chân): nếu thông báo có Link thì không nhìn thấy dấu hiệu liên kết (SC 1.4.1) (Q4).
- Nội dung tự động chạy: có nút pause (V2): đạt tinh thần SC 2.2.2. Thanh 1 thông báo không có điều khiển (không cần vì không chạy).
- Thông báo tự đổi: thông báo thay đổi chữ không có live region trong thiết kế: chưa nói (Q9).
- Reflow 320px: không có thiết kế mobile; ở 320 px V2 gồm 3 điều khiển + chuỗi, nguy cơ chật (Q6).

## 11. Rủi ro hiệu năng từ thiết kế
- Backdrop blur trên cả viewport khi modal mở (mặc định 12px): chỉ khi mở, tốn GPU trên mobile.
- Nội dung thanh nhiều thông báo luân phiên có thể làm đổi chiều cao thanh (nếu chữ xuống dòng khác nhau): CLS ở đầu trang nếu chiều cao không cố định. Thanh nằm trên cùng nên mọi lệch dồn xuống toàn trang.
- Modal nội dung nhiều mục: danh sách thông báo nhiều có thể phải render dù modal đóng (kích thước DOM); chưa biết thông báo tối đa.
- Nhiều weight font (đậm cho heading V1 + regular): chỉ rủi ro khi font tùy chọn không dùng chung với toàn theme.
- Không có ảnh/video/parallax.

## Bối cảnh Header-01
`Header-01.png` (editor) và `Home page.png` cho thấy section HIỆN TẠI nằm trên Header tên "Countdown timer": một thanh tối (gần đen, trông ~#1C1C1C, KHÔNG đo pixel) chứa "END OF SEASON SOON" + link "LAST CHANCE" (gạch chân) + đồng hồ đếm ngược "99 DAYS : 08 HRS : 56 MIN : 17 SEC". Lộ trình (`docs/progress.md`) quyết: không làm countdown, thay bằng Announcement bar. Chỉ ghi nhận sự thật liên quan: thanh trên Header cũ cao ~44-46 px ảnh editor và link có gạch chân; nền đen khác hai nền nâu của announcement. Phần còn lại của Header (menu, logo "DEV-SOMEHOW", icon) ngoài phạm vi.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (7):
1. Nền thanh V1 #785C43 và V2 #352323 (không khớp scheme-1/2).
2. Nền nút đóng #F4F4F4 (gần `--stf-scheme-bg-secondary` #F9F9F9, không bằng).
3. Màu lớp phủ backdrop (đen suy từ ảnh): không có token (có opacity/blur).
4. Kích thước modal (1200 x 571, cột 720, lề 240) và nhịp dọc 53/32/52/33/36/57 px: không có token kích thước modal; chỉ có xấp xỉ `--stf-space-32/36`, `--stf-size-56`.
5. Preset chữ cho Text thanh, Heading thanh (hoa, đậm, letter-spacing rộng), heading/text/link modal: chưa đối chiếu 4 preset.
6. Kẻ #EBEBEB (gần `--stf-scheme-border` ≈ #E7E7E7, không bằng) và khoảng chữ→gạch chân ~14 px của link.
7. Vị trí tuyệt đối mũi tên (262/267 px) và pause (18 px): không có token; chưa rõ có theo container hay %.

Cặp tương phản trượt: 1 danh nghĩa (ranh giới nút đóng #F4F4F4 trên #FFFFFF = 1.10:1, icon X đạt 15.82:1); 0 cặp chữ trượt.

Câu hỏi (mỗi câu kèm mặc định đề xuất):
1. V1 (không điều khiển) và V2 (có điều khiển) khác nhau do số thông báo (1 so với nhiều)? Section có setting bật/tắt điều khiển và nút xem-tất-cả? Mặc định: theo số thông báo; 1 thông báo thì ẩn mũi tên, pause, chevron.
2. Thanh V2 chỉ hiện "Student sale 20%" (không có Heading in hoa như V1): V2 hiện field nào (Heading, Text hay gộp)? Modal lấy mô tả dài ("Student Sale: Enjoy 20% off...") và nhãn "SHOP NOW" từ đâu (panel `-04` chỉ có Heading/Text/Link)? Mặc định: thêm field mô tả riêng cho modal và nhãn link; nếu không thì modal dùng lại Heading/Text.
3. Chevron cạnh chữ ở V2 là nút mở modal (suy từ bar-02 + bar-03)? Chevron có đổi hướng khi mở? Mặc định: có, mở modal, không đổi hướng.
4. Link của thông báo: cả dòng bấm được hay chỉ một phần? Dấu hiệu link (gạch chân/hover) trên thanh? Heading là heading thật hay chữ đoạn? Mặc định: cả mục là `<a>` có gạch chân khi hover và focus ring; Heading là chữ đoạn.
5. Số thông báo tối đa; chữ dài hơn bề rộng thì xuống dòng, cắt (…), hay cuộn? Mặc định: tối đa 5, xuống dòng, chiều cao thanh theo nội dung dài nhất (không nhảy khi đổi).
6. Layout mobile: V1 xuống dòng hay một dòng? V2 giữ 3 điều khiển hay rút gọn (ẩn mũi tên, chỉ giữ pause/chevron)? Modal full-width mobile? Mặc định: V2 mobile giữ chevron + pause, ẩn mũi tên; modal rộng gần full có lề.
7. Modal: nhiều thông báo vượt chiều cao thì cuộn trong modal? Modal căn trên (cách 28 px, dưới 142 px) hay căn giữa dọc, lệch do ảnh cắt? (trùng Q13 của overlay-dialog). Mặc định: căn giữa dọc, tối đa cao 100% trừ lề, cuộn bên trong.
8. Hai nền nâu (#785C43 V1, #352323 V2) là hai color scheme khác nhau hay cùng một scheme (V1 là bản editor lệch màu)? Mặc định: một scheme nâu tối do merchant chọn; xác nhận hex thật.
9. Chuyển động: kiểu chuyển giữa thông báo (trượt ngang/dọc/mờ), thời lượng, easing, thời gian giữ, có theo `animations_enable`; pause dừng hẳn hay chỉ tới khi bỏ chuột; thông báo mới có đọc tự động (live region) không? Mặc định: trượt ngang 0.3s `--stf-ease-out`, giữ 5s, dừng khi hover/focus/pause, không live region khi đang tự chạy; reduced-motion thì không tự chạy.
10. Vùng chạm các nút icon (~12 px glyph): 44 px hay tối đa chiều cao thanh 36 px? Mặc định: nút cao bằng thanh, rộng 2.25rem; link modal có padding đủ ≥ 24 px cao.
11. Hover/focus/tạm dừng (icon play) của mũi tên, chevron, pause, Link, nút đóng, "SHOP NOW": thiết kế? Mặc định: focus ring toàn cục; hover giảm độ mờ.
12. Preset chữ cho từng chữ (mục Chưa ánh xạ #5) và hoa do CSS; V1 chữ trông nhỏ hơn V2 do scale hay thật (V1 ~0.6875-0.75rem, V2 ~0.8125rem)? Mặc định: cùng một preset nhỏ ~0.8125rem.
13. Nút đóng modal: nền #F4F4F4 trên trắng có cần viền để ranh giới đạt 3:1? Mặc định: giữ như `overlay-dialog` (icon đạt, nút không viền).
14. RTL: đảo mũi tên trái/phải? Mặc định: đảo.
