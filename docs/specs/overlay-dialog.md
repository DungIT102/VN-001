# Block Spec: overlay-dialog (PRD-01)

Nguồn thiết kế: ẢNH PNG trong `Sources/` (không dùng Figma theo quyết định của chủ dự án; không có node-id). Ngày lập: 2026-11-29. Spec chỉ ghi SỰ THẬT quan sát được và câu hỏi; không có giải pháp kỹ thuật, không có AC.

Lưu ý đo đạc: mọi ảnh trừ `Announcement bar-03.png` chụp trong theme editor (có thanh bên trái ~290-300 px, đã loại khỏi số đo) và bị scale (nút đóng đo 28 px ở ảnh editor, 36 px ở ảnh Announcement; tỉ lệ ~0.78). Số px dưới đây là px ảnh, chỉ là ƯỚC LƯỢNG. Tỉ lệ theo viewport đáng tin hơn px tuyệt đối. Màu hex đọc bằng canvas từ chính ảnh (chính xác theo ảnh, nhưng ảnh có thể đã qua nén/màu hiển thị).

## 1. Tổng quan
- Tên: overlay-dialog. Thành phần nền dùng chung cho mọi lớp phủ (người dùng nêu: snippet + CSS tầng 3 + JS nhỏ; đó là mô tả của chủ dự án, chưa phải quyết định của spec).
- Nơi dùng (suy ra từ cây Overlay group trong editor): Cart drawer, Search drawer, Newsletter popup, Announcement bar (modal danh sách thông báo). Theo `Sources/Home page.png` các section này nằm trong "Overlay group" của home.
- Ảnh tham chiếu: `Sources/Cart drawer-01.png` (giỏ rỗng), `Cart drawer-02.png` (có 2 sản phẩm), `Cart drawer-03_setting.png` (setting), `Search-01.png` (rỗng), `Search-02.png` (có kết quả, đang cuộn), `Newsletter Popup-01.png`, `Newsletter Popup-02.png` (setting), `Announcement bar-03.png` (modal giữa). Chưa đọc: `Announcement bar-01/02/04`, `Header-*`, `Search-03_setting`, `slideshow_02` (ngoài phạm vi yêu cầu).

## 2. Các biến thể quan sát được

| Biến thể | Vị trí | Rộng (px ảnh / % khung preview) | Cao | Nút đóng |
|---|---|---|---|---|
| Drawer giỏ hàng | Mép PHẢI, cao full viewport | ~600 / 1312 = 45.7% (cart-02); ~597 / 1309 = 45.6% (cart-01) | full (từ đỉnh đến đáy preview) | tròn, góc TRÊN TRÁI của header |
| Drawer tìm kiếm | Mép PHẢI, full cao | ~600 / 1312 = 45.7% (search-01); ~598 / 1317 (search-02) | full | tròn, góc TRÊN PHẢI của header |
| Popup newsletter | Góc DƯỚI TRÁI (cách mép trái preview ~28 px, mép dưới ~23 px), không backdrop-click rõ | 480 / 1291 = 37.2% | ~403 (tự co theo nội dung) | tròn, trong góc trên phải panel |
| Modal announcement | Giữa NGANG; lệch dọc: cách mép trên 28 px, cách mép dưới 142 px (không chính giữa dọc) | 1200 / 1915 = 62.7% | 571 / 741 = 77% | tròn, sát góc trên phải (ngoài vùng nội dung) |

- Drawer TRÁI: không có ảnh nào cho thấy. Chưa biết (câu hỏi Q1).
- Quy ra rem gần nhất (nếu 1 px ảnh = 1 CSS px, chưa chắc): drawer ~37.5rem (600), popup ~30rem (480), modal ~75rem (1200). Nếu scale 0.78 thì px thật lớn hơn ~1.28 lần (drawer ~770, popup ~615, modal ~1540 ở viewport ~1680). Cần designer xác nhận số thật (Q2).
- Mobile: KHÔNG có ảnh nào. Chưa biết.

## 3. Cấu trúc vùng (cây đọc)
1. Lớp nền (backdrop) phủ toàn trang, gồm cả header trang (header cũng bị mờ).
2. Panel:
   - Cart drawer (cart-02): HEADER cố định (cao ~68 px, kẻ dưới 1 px) -> BODY cuộn (danh sách dòng hàng, padding ngang 32 px) -> FOOTER cố định gồm: hàng 2 ô nút "ORDER NOTE | ESTIMATE SHIPPING" (cao ~51 px, kẻ trên và kẻ dưới, vạch dọc giữa) -> hàng TOTAL (nhãn trái, giá trị phải) -> nút CHECKOUT full-width (nền #1C1C1C, cao ~45 px) -> dòng chú thích nhỏ căn giữa. Body trống rộng khoảng giữa thân và footer khi ít hàng: footer dính đáy.
   - Cart rỗng (cart-01): không footer; header + khối căn giữa dọc/ngang: tiêu đề "YOUR CART IS EMPTY" + nút "CONTINUE SHOPPING" (nền #1C1C1C, ~210x45).
   - Search drawer: HEADER (cao ~68-74 px, kẻ dưới 1 px) gồm icon kính lúp + ô nhập (placeholder "SEARCH FOR..." hoa, màu xám) + nút đóng ở phải; BODY cuộn: tab "PRODUCTS / COLLECTIONS / PAGES" (tab đang chọn gạch chân) rồi lưới 2 cột thẻ sản phẩm (gap ngang ~12 px, padding ngang 32 px). Có thanh cuộn dọc của trang hiển thị bên phải panel (search-02) và ảnh bị cắt ở đáy: nội dung dài cuộn bên trong panel.
   - Popup newsletter: không header kẻ; nút đóng trên phải; padding trong ~48 px; heading lớn hoa, 2 dòng; đoạn mô tả hoa; ô email viền 1 px (#DDDDDD), cao ~42; nút SUBSCRIBE full width (#1C1C1C, cao ~45); chú thích pháp lý hoa, xám.
   - Modal announcement: không header; nút đóng ở góc trên phải; cột nội dung giữa rộng ~720 / 1200 (padding trái/phải ~240 px mỗi bên), 3 mục xếp dọc ngăn bởi đường kẻ 1 px (#EBEBEB, rộng 720); mỗi mục: tiêu đề hoa (cỡ lớn) -> mô tả câu thường (cỡ nhỏ) -> liên kết "SHOP NOW" hoa, gạch chân.
- Ngữ nghĩa HTML gợi ý (dữ kiện cho bàn luận): mỗi panel là hộp thoại có tên truy cập (tiêu đề "CART", ô tìm kiếm, "SIGNUP FOR OUR NEWSLETTER"); nút đóng là `<button>`; Search có tab (tablist hay danh sách liên kết: chưa biết).

## 4. Bố cục và responsive
- Chỉ có desktop. Mobile: chưa biết (Q3). Hành vi nội dung dài: cart-02 và search-02 cho thấy body cuộn trong panel còn header/footer đứng yên (footer chỉ thấy ở cart).
- Điểm gãy token có sẵn: `--stf-breakpoint-sm` 768, `--stf-breakpoint-lg` 1200 (token-map #220, #222). Không có điểm gãy riêng cho overlay trong ảnh.
- Co giãn: panel drawer cao full, rộng ~45.7% (cố định hay co?: chưa biết). Popup co theo chiều cao nội dung.

## 5. Bảng ánh xạ token

Phát hiện: `snippets/css-variables.liquid` đã sinh `--stf-overlay-backdrop-blur` (`{{ settings.overlay_backdrop_blur }}px`, dòng 309) và `--stf-overlay-backdrop-opacity` (`divided_by: 100.0`, dòng 310). Settings `drawer_color_scheme`, `modal_color_scheme` (color_scheme, mặc định scheme-1), `overlay_backdrop_blur` (range 0-16 bước 1, mặc định 12), `overlay_backdrop_opacity` (range 0-60 bước 5 %, mặc định 30) có trong `docs/design-system/theme-settings.csv` dòng 159-162 (trạng thái cột cuối: blur/opacity "Biến CSS"; 2 scheme "Chưa nối"). `base.css:285` đã có `dialog,[popover]{margin:auto;color:inherit;background-color:var(--stf-scheme-bg)}`, `:focus-visible` (outline 2px solid scheme-text, offset 2px, dòng 441) và khối `prefers-reduced-motion` (dòng 450).

| Thuộc tính | Giá trị đọc từ ảnh | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF (scheme-1 mặc định) | `--stf-scheme-bg` | động theo setting (drawer_color_scheme / modal_color_scheme, class `color-<id>`) | Newsletter có color scheme riêng trong editor (Newsletter-02 "Edit scheme") |
| Chữ panel | #1C1C1C | `--stf-scheme-text` | như trên | tương phản 17.04:1 trên trắng |
| Chữ phụ (chú thích, ghi chú variant) | xám; popup: #909090 đo ở một điểm | `--stf-scheme-text-secondary` (scheme-1 = #646464 theo token-map #353) | như trên | #909090 chỉ là điểm đo ảnh, có thể là anti-alias: xem Q10 |
| Đường kẻ header/footer | 1 px #E8E8E8 | `--stf-scheme-border` (rgba(17,17,17,0.1), token-map #357) + `--stf-border-thin` 1px | tĩnh dùng chung nhóm | #E8E8E8 khớp xấp xỉ rgba(17,17,17,.1) trên trắng; chưa xác nhận |
| Kẻ phân cách mục modal | 1 px #EBEBEB | `--stf-scheme-border` (gần đúng) | tĩnh | lệch nhẹ #EBEBEB so với #E8E8E8: Q10 |
| Viền ô email | 1 px #DDDDDD | `--stf-input-border` (scheme-1 = #E8E8E8 theo token-map #367) | tĩnh | #DDDDDD != #E8E8E8: Chưa ánh xạ chắc chắn |
| Nền ô email | trắng | `--stf-input-bg` | tĩnh | |
| Nút chính (CHECKOUT, SUBSCRIBE, CONTINUE SHOPPING) | nền #1C1C1C, chữ trắng hoa | `--stf-button-primary-bg`, `--stf-button-primary-text` | thuộc nút, không thuộc overlay | cao ~45 px, không bo góc (góc vuông) |
| Nền nút đóng | #EDEDED (drawer, popup); #F4F4F4 (modal announcement) | chưa có | - | xem Chưa ánh xạ. Gần nhất `--stf-scheme-bg-secondary` = #F9F9F9 (không bằng) |
| Icon nút đóng (X) | #1C1C1C | `--stf-scheme-text` | | |
| Hình dạng nút đóng | tròn | `--stf-radius-full` | tĩnh dùng chung nhóm | |
| Kích thước nút đóng | 28 px (editor) / 36 px (modal) => ~1.75 / 2.25 rem | không có token kích thước icon-button | | Q4: một cỡ hay hai |
| Panel bo góc | không bo (góc vuông ở cả 4 biến thể) | - (`--stf-radius-*` có nhưng không dùng) | | popup ảnh: 4 góc vuông |
| Đổ bóng panel | không thấy | - | | chưa biết |
| Khoảng cách | drawer: padding ngang 32 px; nút đóng cách mép 20 px (trái/phải) hoặc 20 px (popup); popup padding 48 px; modal nút đóng cách mép 8 px; gap lưới search 12 px | `--stf-space-32`, `--stf-space-20`, `--stf-space-48`, `--stf-space-8`, `--stf-space-12` (token-map #203-213; đều tồn tại) | tĩnh | số px là ảnh scale: chưa chắc khớp. `--stf-space-48` có (token-map #213) |
| Backdrop blur | blur mạnh, thấy rõ | `--stf-overlay-backdrop-blur` (default 12px) | động toàn cục (Theme settings, đã sinh biến) | cỡ blur thật chưa đối chiếu với 12px |
| Backdrop độ tối | tối rõ rệt (nền trang tối đi) | `--stf-overlay-backdrop-opacity` (default 0.30) | động toàn cục | màu lớp phủ (đen?) chưa biết: Chưa ánh xạ |
| Chữ tiêu đề drawer | "CART", "CART (2)" hoa, cỡ nhỏ (~15 px ảnh), căn giữa kèm icon giỏ | preset chữ chưa xác định | | Q5 |
| Chữ empty state | "YOUR CART IS EMPTY" hoa, ~24 px ảnh | preset chữ chưa xác định | | |
| Heading popup | hoa, ~36 px ảnh, dòng sát nhau, 2 dòng | preset chữ chưa xác định | | letter-spacing/leading chặt |
| Heading mục modal | hoa, ~17 px; mô tả thường ~12 px; link hoa gạch chân | preset chưa xác định | | |
| Chữ nút / nhãn | hoa, ~12-13 px | preset chưa xác định | | |
| z-index | không thể suy | không có token | | |
| Thời lượng/easing | không có | không có token (`grep stf-duration/ease/motion` không ra trong base.css) | | xem mục 7 |

Ghi chú tiêu đề hoa: toàn bộ tiêu đề/nhãn trong overlay đều hoa; không rõ là text-transform (CSS) hay do nội dung nhập: Q5.

## 6. Trạng thái

| Trạng thái | Thấy trong ảnh? | Mô tả |
|---|---|---|
| Đóng | Không | không có ảnh đóng; chỉ biết trang nền bình thường (Home page.png) |
| Mở | Có | tất cả biến thể |
| Mở + nội dung ngắn | Có | cart-01 (rỗng), search-01 (rỗng) |
| Mở + nội dung dài cuộn | Một phần | search-02 (cuộn, có thanh cuộn, đáy bị cắt), cart-02 (2 dòng, body còn dư) |
| Rỗng | Có | cart-01 (khối giữa), search-01 (chỉ ô nhập, body trắng, không dòng gợi ý) |
| Loading (tìm kiếm, cart cập nhật) | Không | Q6 |
| Lỗi | Không | Q6 |
| Hover nút đóng | Không | Q7 |
| Focus-visible nút đóng | Không | nền tảng có `:focus-visible` outline 2px scheme-text offset 2px (`base.css:441`); thiết kế chưa nói có dùng cho nút đóng tròn không: Q7 |
| Active | Không | Q7 |
| Disabled | Không | |
| Selected | Có (tab search "PRODUCTS" gạch chân) | không thấy trạng thái chưa chọn khác ngoài màu chữ nhạt hơn |
| Forced-colors | Không | Q8 |
| Reduced-motion | Không (ảnh tĩnh) | nền tảng đã có quy tắc chung `base.css:450`; cách áp cho overlay: Q9 |
| Mobile | Không | Q3 |

## 7. Chuyển động
Ảnh tĩnh: CHƯA BIẾT (hướng trượt vào của drawer, popup, thời lượng, easing, thứ tự backdrop và panel, hiệu ứng đóng). Cờ: nếu designer mô tả animate width/height/top/left/margin thì ghi nhận là gây layout (hiện chưa có dữ kiện). Setting toàn cục liên quan: `animations_enable` (true) và `animations_style` (style_1..3) (theme-settings.csv dòng 154-155, "Chưa nối"): chưa rõ overlay có tuân theo không (Q9).

## 8. Tài nguyên
- Icon (SVG): nút đóng X (nét mảnh, ~10 px trong khung tròn), icon giỏ trong header cart (outline), kính lúp trong search, 2 icon nhỏ ở ORDER NOTE / ESTIMATE SHIPPING, +/- số lượng. Chưa có file SVG trong `docs/specs/overlay-dialog/assets/` (không xuất từ Figma lần này).

| Tên file đề xuất | Dùng ở | Khung | Nguồn node |
|---|---|---|---|
| close.svg | nút đóng (mọi biến thể) | 28 / 36 px (ảnh) | không có node-id (nguồn là ảnh) |
| cart.svg (basket) | header cart | ~16 px | như trên |
| search.svg | header search | ~16 px | như trên |
- Ảnh LCP: không. Overlay mặc định ẩn nên không là LCP. Ảnh trong overlay (sản phẩm cart ~88x118, ảnh search ~255x318 lưới) nằm dưới màn hình đầu/không hiển thị lúc tải.
- Font/weight: một họ chữ sans, weight thường ở body và đậm vừa ở nhãn nút (không đo được chính xác từ ảnh).

## 9. Nội dung và i18n
- Chuỗi cố định cần dịch: "CART", "CART (n)", "YOUR CART IS EMPTY", "CONTINUE SHOPPING", "ORDER NOTE", "ESTIMATE SHIPPING", "TOTAL", "CHECKOUT", "TAXES AND SHIPPING CALCULATED AT CHECKOUT", "SEARCH FOR...", "PRODUCTS", "COLLECTIONS", "PAGES", nhãn đóng (nút X chỉ có icon: cần tên truy cập).
- Nội dung merchant nhập: heading/text/button text/secondary text newsletter (richtext, theo Newsletter-02), ảnh newsletter (không hiện trong popup 480 px của Newsletter-01; Newsletter-02 nói ảnh 1000x1000 khuyến nghị: popup có/không ảnh: Q11), các mục announcement (tiêu đề, mô tả, link).
- Độ dài: tên sản phẩm dài ngắt giữa từ (search-02: "OVERSIZEDDROPSHOULDERHEAVY..." xuống dòng, thẻ cao hơn thẻ bên cạnh; tên cart dài xuống dòng, giá cố định bên phải).
- RTL: không có dữ kiện.

## 10. Setting đề xuất cho merchant (chỉ đối chiếu, chưa quyết)
- Toàn cục có sẵn: `drawer_color_scheme`, `modal_color_scheme`, `overlay_backdrop_blur`, `overlay_backdrop_opacity`.
- Theo section (từ ảnh setting): cart drawer có color scheme riêng, các công tắc cart note/shipping estimator/taxes text/discount/terms/view cart/checkout, cross-sell; newsletter có delay (5 s), chỉ home, ẩn cho tài khoản, hiện một lần, ảnh, chữ. Cart-03 hiển thị chọn scheme ở cấp section nên có thể ghi đè `drawer_color_scheme`: Q12.
- Cố định (theo ảnh): hình dạng nút đóng tròn, panel không bo góc, kẻ 1 px.

## 11. Kiểm tra a11y từ thiết kế
Tính bằng công thức WCAG trên màu đọc từ ảnh:

| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Icon X #1C1C1C trên nền nút #EDEDED | 14.56:1 | 3:1 (UI) | Đạt |
| Icon X #1C1C1C trên nền nút #F4F4F4 (modal) | 15.49:1 | 3:1 | Đạt |
| Chữ #1C1C1C / panel #FFFFFF | 17.04:1 | 4.5:1 | Đạt |
| Chữ phụ #646464 / #FFFFFF (token scheme-1) | 5.92:1 | 4.5:1 | Đạt |
| Chữ nhỏ #909090 / #FFFFFF (điểm đo popup, chưa chắc là màu chữ thật) | 3.19:1 | 4.5:1 | TRƯỢT nếu đúng là màu chữ (chữ ~12 px, không phải chữ lớn). Chưa kết luận: Q10 |
| Nền nút đóng #EDEDED / panel #FFFFFF (ranh giới nút) | 1.17:1 | 3:1 (nếu ranh giới nút là thông tin cần thiết) | TRƯỢT, nút tròn không có viền. Có thể bỏ qua nếu icon X đủ nhận diện (SC 1.4.11 xét thành phần cần để nhận diện; icon X 14.56:1 đạt). Ghi nhận, hỏi designer: Q7 |
| Nền nút đóng #F4F4F4 / #FFFFFF | 1.10:1 | 3:1 | như trên |
| Viền ô email #DDDDDD / #FFFFFF | 1.36:1 | 3:1 (viền input nhận diện) | TRƯỢT. Số cặp trượt chắc chắn: 3 (ranh giới nút đóng x2 gộp 1, viền email, chữ #909090 chưa chắc) |
| Đường kẻ #E8E8E8 / trắng | 1.23:1 | trang trí, không yêu cầu | Không áp dụng |

- Vùng chạm nút đóng: 28 px (editor, ảnh scale ~0.78) tương đương ~36 CSS px; 36 px ảnh modal ~ có thể ~46 px thật nếu scale đúng. Chưa biết kích thước CSS thật; cả hai đều >= 24, chưa chắc đạt khuyến nghị 44 (Q2/Q4).
- Dấu hiệu focus trong thiết kế: không có. Thông tin chỉ bằng màu: tab "PRODUCTS" chọn bằng gạch chân (không chỉ màu).
- Khoá cuộn nền, bẫy focus, Esc, trả focus: không thể suy từ ảnh (Q9).

## 12. Rủi ro hiệu năng từ thiết kế
- Backdrop blur 12 px mặc định (backdrop-filter toàn viewport): tốn GPU, đặc biệt trên mobile; blur áp cả header trang.
- Search body có ảnh lưới (4+ ảnh sản phẩm) nạp muộn: thẻ có chiều cao khác nhau (tên dài) gây xê dịch bố cục nếu ảnh chưa có chỗ.
- Drawer cart nạp dòng hàng động; footer cố định không được đẩy nội dung.
- Popup newsletter hiện sau delay (5 s trong setting): có thể gây CLS nếu chiếm layout (popup là lớp phủ, ghi nhận).

## Chưa ánh xạ
1. Nền nút đóng #EDEDED (drawer, popup) và #F4F4F4 (modal): không có token (gần nhất `--stf-scheme-bg-secondary` #F9F9F9, không bằng).
2. Màu lớp phủ backdrop (màu gốc của lớp tối, đen hay màu khác): không có token; chỉ có độ mờ (`--stf-overlay-backdrop-opacity`) và blur.
3. Kích thước nút đóng (28 hay 36 px ảnh) và kích thước panel: drawer ~600 px (45.7%), popup ~480 px, modal ~1200 px (62.7%): không có token kích thước; không tự đặt tên.
4. Viền ô email #DDDDDD (khác `--stf-input-border` #E8E8E8).
5. Header drawer cao ~68 px, footer cart ~51 px hàng nút phụ, nút ~45 px: có thể ứng với `--stf-bh` (button height) nhưng chưa xác nhận; không có token chiều cao header overlay.
6. Preset chữ cho tiêu đề drawer/popup/modal, nhãn nút, tab, chú thích: chưa đối chiếu với 4 preset (cần designer chỉ preset số).
7. z-index, thời lượng/easing, đổ bóng panel (nếu có): không có token (không có trong base.css).
8. Vị trí popup góc dưới trái: khoảng cách mép (~28/23 px ảnh): không rõ khớp `--stf-space-*` nào.

## Câu hỏi cho designer (kèm mặc định đề xuất; mặc định là câu hỏi, không phải quyết định)
1. Có drawer đặt bên TRÁI (ví dụ menu mobile) không? Mặc định: chỉ phải (như cart/search).
2. Kích thước thật (px CSS) của drawer, popup, modal ở viewport desktop tham chiếu nào? Mặc định: drawer ~45.7% viewport, tối đa ~37.5rem; popup ~30rem; modal ~62.7% viewport.
3. Mobile: drawer full width? popup góc dưới trái có thành bottom sheet/giữa? modal full? Mặc định: drawer full width, popup và modal rộng gần full có lề.
4. Nút đóng một cỡ hay hai (28 và 36 px ảnh)? Mặc định: một cỡ ~2.25rem (36), đủ vùng chạm.
5. Tiêu đề hoa là text-transform hay nội dung người dùng nhập? Preset chữ nào cho tiêu đề drawer, empty state, heading popup, heading modal, nhãn? Mặc định: preset do designer chỉ định, hoa do CSS.
6. Trạng thái loading (tìm kiếm, cập nhật giỏ), lỗi (không có kết quả, lỗi mạng): thiết kế? Mặc định: chưa có, cần ảnh.
7. Hover/active/focus-visible của nút đóng tròn, và viền cho nút tròn nền #EDEDED trên trắng (1.17:1)? Mặc định: focus = outline nền tảng `:focus-visible` (2px scheme-text, offset 2px); hover tối nền một bậc.
8. Chế độ forced-colors: nút đóng tròn không viền sẽ mất ranh giới. Mặc định: dùng viền hệ thống trong forced-colors.
9. Chuyển động: hướng/thời lượng/easing của drawer, popup, modal, backdrop; có theo `animations_enable`/`animations_style`; reduced-motion thì không animate hay fade? Đóng bằng Esc/click backdrop/khóa cuộn nền? Mặc định: drawer trượt ngang + backdrop fade ~0.3 s, reduced-motion thì tắt trượt.
10. Màu chữ nhỏ trong popup (#909090 đo được = 3.19:1) và viền email #DDDDDD (1.36:1): đúng màu thiết kế? Mặc định: dùng `--stf-scheme-text-secondary` (5.92:1) và `--stf-input-border`; đề nghị tăng viền ô nhập nếu cần 3:1.
11. Popup newsletter: có ảnh (setting nói 1000x1000) hiển thị ở đâu? Popup chỉ ở góc dưới trái hay có biến thể giữa? Mặc định: ảnh không hiển thị trong ảnh Newsletter-01 nên coi là tùy chọn.
12. Section cart-03 có chọn color scheme riêng: ưu tiên `drawer_color_scheme` toàn cục hay setting section? Mặc định: setting section nếu đặt, không thì toàn cục.
13. Modal announcement lệch dọc (trên 28 px, dưới 142 px): chủ ý (căn trên) hay do ảnh cắt? Mặc định: căn giữa dọc, tối đa cao 100% trừ lề.
14. Tab search: kiểu chưa chọn, trạng thái "không có kết quả" từng tab, số cột lưới khi panel hẹp? Mặc định: 2 cột như ảnh.

## Sai lệch giữa ảnh (để biết)
- Header cart ~68 px vs search ~68-74 px (ảnh khác scale nhẹ: 1614 / 1619 px rộng).
- Nút đóng: cart ở trái, search ở phải, popup/modal ở góc trên phải: vị trí nút đóng KHÔNG thống nhất giữa các biến thể (ghi nhận, hỏi Q4 nếu muốn thống nhất).
