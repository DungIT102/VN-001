# Block Spec: menu-drawer (PRD-05, header điều hướng: menu drawer)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-11-30. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Ảnh đã đọc: `Menu_drawer.png` (848x1029, RGBA, drawer mở, chính), `Header-01.1.png` (1291x69, header đóng), `Header-03_Setting.png` (panel Navigation nửa dưới). `Header-02_Setting.png`, `Home page.png`: dùng lại mô tả đã ghi ở `docs/specs/site-header.md` mục 9 (không đọc lại). Kế hoạch `docs/plans/site-header.md` (Biên bản): nút `.site-header__menu` `data-site-header-menu` là hook PRD-05; drawer dùng `snippets/overlay-dialog.liquid` + `drawer_color_scheme`.

Cách đo (ước lượng): đọc pixel PNG bằng canvas Chromium (Playwright trong `tools/`). Đơn vị "px ảnh". Màu hex là pixel thật (chữ có viền màu ClearType nên lấy điểm tối nhất; có thể lệch vài đơn vị). Ảnh không có thanh editor (khác `Header-01.png`), nhưng KHÔNG biết nó ở tỉ lệ nào và có bị cắt hay không (xem mục 3 "Quy đổi"). Quy rem: 1rem = 16 px.

## 1. Tổng quan
- Tên: menu-drawer. Drawer điều hướng mở từ nút "MENU" của site-header (PRD-04): panel trượt từ TRÁI, chứa danh sách mục menu cấp 1 chữ lớn in hoa; phần còn lại màn hình là backdrop mờ + blur nội dung trang.
- Nơi dùng: mọi template có site-header (header group). Menu nguồn: setting Navigation của Header: "Menu" (Main menu), "Drawer menu" (picker trống: menu riêng cho drawer nếu có), "Secondary menu" (chỉ hiện ở drawer, KHÔNG có dropdown), "Customer account menu", "Show arrow for nested menus in drawer" (BẬT) (`Header-03_Setting.png`).
- Ảnh drawer chỉ có 3 mục cấp 1: HOME, CATALOG, CONTACT. KHÔNG thấy trong ảnh: cấp con, mũi tên nested, secondary menu, customer account menu, bộ chọn quốc gia/ngôn ngữ, chân drawer.
- Phạm vi PRD-05 gồm cả menu desktop khác (dropdown "Below/Sidebar", mở Hover/Click, mega menu): NGOÀI ảnh drawer; xem site-header.md. Spec này chỉ cover drawer.

## 2. Cây cấu trúc
Từ trên xuống trong panel (x ảnh 0-477):
1. Thanh trên (cao ~60 px ảnh, kẻ dưới 1 px `#E8E8E8` ở y=60): bên trái icon X (đóng, x 27-38, y 24-34, tức 12x11 px ảnh, nét ~1 px) + chữ "MENU" (x 54-89, cap cao 9 px, y 25-33, in hoa, cỡ nhỏ). Bên phải thanh trên KHÔNG có gì (ảnh cho thấy trắng đến x 477 rồi là backdrop). Không có nút tròn bao quanh X (không thấy vòng tròn/nền).
2. Danh sách mục cấp 1, chữ rất lớn in hoa, xếp dọc, căn trái: HOME (cap y 101-132), CATALOG (156-187), CONTACT (211-242). Không có kẻ phân cách, không có mũi tên, không có icon, không có gạch chân.
3. Vùng trống đến đáy ảnh (y 243-1029): không có chân drawer thấy được (secondary menu, account, localization: không có trong ảnh).
4. Phải panel (x 477-848): backdrop mờ (thấy lờ mờ hình slideshow: nền nâu/xanh, chữ trắng bị blur "…ED / …YDAY"), tối hơn nhẹ. Ảnh bị cắt ở x=848 (nội dung trang tiếp tục): không biết bề rộng viewport.
- Ý nghĩa "MENU" ở thanh trên: tiêu đề drawer (nhãn, chữ) hay phần của nút đóng (chữ nằm cạnh X): KHÔNG xác định (Q2).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Dialog modal có tên truy cập "Menu" (ảnh có chữ "MENU" ở thanh trên); `snippets/overlay-dialog.liquid` có sẵn: `<dialog>` + `aria-labelledby` tiêu đề `<h2>` + nút đóng; danh sách mục là `<nav>` có nhãn chứa `<ul>`; mục có cấp con cần nút mở/đóng (`aria-expanded`) tách khỏi liên kết cha (ảnh không có cấp con nên chưa biết mục cha là liên kết hay nút).

### Overlay-dialog có sẵn (sự thật từ `snippets/overlay-dialog.liquid`, không đề xuất)
- Biến thể `drawer-start`: panel dính trái, cao 100%, trượt từ `translateX(-100%)`; từ 48em rộng `min(--stf-size-600 = 37.5rem, 100%)`, dưới 48em rộng 100%. Nền theo `drawer_color_scheme` (class `color-<scheme>`; mặc định `scheme-1`: nền #ffffff, chữ #111111, viền #1111111a, theo `config/settings_data.json`).
- Thanh trên có sẵn: `h2` tiêu đề (có thể ẩn) + nút đóng CUỐI hàng (`margin-inline-start:auto`): 2.25rem (36 px) x 36 px, TRÒN (`--stf-radius-full`), nền `--stf-scheme-bg-secondary`, icon `close`; padding `--stf-space-16` dọc x `--stf-layout-padding` ngang (24 px ≥ 48em, 20 px dưới); kẻ dưới `--stf-border-thin` `--stf-scheme-border` ở biến thể drawer; thân có `overflow-y:auto`, `overscroll-behavior:contain`, `tabindex=0`; chân chỉ render khi có nội dung.
- Backdrop có sẵn: `--stf-overlay-backdrop-color` = đen alpha `overlay_backdrop_opacity` (mặc định 30%) và `backdrop-filter: blur(overlay_backdrop_blur)` (mặc định 12 px). Chuyển động có sẵn: `transform` + `opacity` + backdrop opacity, `--stf-duration-base` (0.3s) `--stf-ease-out`; khóa cuộn `html:has(dialog[data-overlay-dialog]:modal)`; `forced-colors` có viền.
- Khác biệt thiết kế so với có sẵn (sự thật, không giải pháp): (a) thiết kế đặt icon X + chữ "MENU" BÊN TRÁI thanh trên, có sẵn đặt tiêu đề trái và nút đóng phải; (b) thiết kế X không có vòng tròn/nền, có sẵn có vòng tròn nền secondary 36 px; (c) bề rộng panel ảnh 477 px, có sẵn 600 px từ 48em (xem Q1).

## 3. Bố cục và responsive
Số đo (px ảnh; ảnh 848x1029):
| Phần | Đo | Ghi chú |
|---|---|---|
| Panel | rộng 477 (x 0-476, cạnh phải sắc, không bóng thấy được); cao hết khung (đến y 1029) | nền trắng thuần #FFFFFF; bằng 56,3% rộng ảnh |
| Thanh trên | cao 60 (y 0-59), kẻ 1 px ở y=60 (#E8E8E8 = 232) | kẻ chỉ chạy trong panel (phải đến x 477), không kéo qua backdrop; phần backdrop bắt đầu từ y=60 (xem dưới) |
| Icon X | x 27-38, y 24-34 (12x11), tâm y 29 | nét ~1 px, màu tối |
| Chữ "MENU" | x 54-89 (rộng 35), y 25-33 (cap 9), tâm y 29 | gap X → chữ 16 px (ảnh header: 13 px) |
| Mục cấp 1 | cap cao ≈ 32 (HOME 101-132, CATALOG 156-187 có tràn chữ C/O, CONTACT 211-242); bước dòng 55 (101→156→211) | cỡ chữ ước lượng ≈ 44 (cap 0,72-0,73 em, họ chữ dạng grotesque/Inter); line-height ≈ 55 ≈ 1,25 x 44; khoảng trắng giữa hai dòng chữ = 23 |
| Lề trái chữ mục | x 23-25 (HOME 25 vì thân chữ H; CATALOG/CONTACT 23 vì chữ tròn) ≈ 22-23 lề thật | icon X bắt đầu x 27, tức lệch 4 px vào so với chữ mục |
| Bề rộng chữ | HOME 25-137 (113), CATALOG 23-196 (174), CONTACT 23-207 (185) | chữ ngắn nhất ~ 40% bề rộng panel; tracking có vẻ chặt (âm), không đo được |
| Đệm trên danh sách | từ kẻ y=60 đến đỉnh cap HOME y=101 = 41; trừ phần nửa-leading (≈ 11-12) ≈ 29-30 đệm trên hộp dòng đầu | ước lượng |
| Cuối danh sách đến đáy | 243 → 1029: trống | không có gì cuối drawer trong ảnh |
Backdrop: x 477-848, từ y=60 xuống đáy (khoảng y 0-59 phía phải thanh trên ở x>477: NỀN TRẮNG #FFFFFF, KHÔNG phải backdrop mờ: thanh trắng chạy hết bề rộng ảnh ở y<60, đo hdrRight 600,30 và 840,30 = #FFFFFF). Tức thiết kế cho thấy dải trắng cao 60 px kéo suốt trên cùng phía phải panel (có thể là header site-header ĐẶC phía trên backdrop, hoặc ảnh bị ghép; xem Q3). Pixel backdrop mẫu: (113,85,70), (112,98,89), (45,82,85), (10,20,17) (nền ảnh slideshow đã tối + blur); blur nặng thấy được (hình mất nét hoàn toàn, bán kính ước vài chục px ảnh).

Quy đổi px ảnh → CSS (KHÔNG chắc):
- Ảnh có kích thước 848x1029 (tỉ lệ bất thường cho viewport), nội dung trang bị cắt ở mép phải (chữ "…ED/…YDAY" cắt). Khả năng cao là ảnh cắt từ viewport rộng hơn; viewport thật và hệ số scale KHÔNG biết.
- Căn cứ A (1:1): chữ "MENU" trong drawer rộng 35 px, trong `Header-01.1.png` 34 px (x 56-90), cùng cỡ cap 9 px: hai ảnh cùng hệ số. Icon header 16 px khớp setting `icon_size` = 16 (site-header.md): gợi ý 1:1. Khi đó: mục cấp 1 ≈ 44 px CSS, line-height ≈ 55 px (1,25), thanh trên 60 + 1 px, lề chữ ≈ 22-24, panel 477 px CSS.
- Căn cứ B (hệ số 0,795, nếu panel 477 = 600 px CSS của overlay-dialog): chữ mục ≈ 55 px, line-height ≈ 69, thanh trên ≈ 75 px, MENU cap ≈ 11. Mâu thuẫn với căn cứ A (MENU của header 1:1). Không chọn; Q1.
- Giả định dùng trong các bảng dưới: căn cứ A (1:1), ghi rõ là giả định.
Viewport của ảnh: KHÔNG xác định. Rộng ≥ 848 px nếu 1:1 (≥ 48em, tức không phải điện thoại; không có ảnh mobile của drawer): Q1.

Responsive/nội dung dài-ngắn: chỉ thấy 3 mục ngắn, ảnh không cho thấy mục dài (xuống dòng, cắt, cỡ chữ co), nhiều mục (cuộn dọc trong panel), mobile (panel có đầy bề rộng hay còn lề backdrop): KHÔNG có dữ kiện (Q1, Q6).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv`, `docs/design-system/theme-settings.csv`, `assets/base.css`, `snippets/css-variables.liquid`.
Màu panel/chữ/viền khớp `scheme-1` mặc định (settings_data): nền #ffffff, chữ #111111, viền #1111111a (trên nền trắng cho #E8E8E8 = 232 ≈ 255-0,1*(255-17)=231: khớp), `drawer_color_scheme` mặc định `scheme-1` (theme-settings.csv dòng 158, "Chưa nối" ở cột trạng thái nhưng đã có trong css-variables theo overlay-dialog).

| Thuộc tính | Giá trị đo (giả định 1:1) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF | `--stf-scheme-bg` (scheme từ `drawer_color_scheme`, mặc định scheme-1 = #ffffff) | động toàn cục (Theme settings) | khớp |
| Chữ mục + chữ "MENU" + icon X | tối ≈ #1C1C1C (điểm tối nhất của chữ co răng cưa, mục lớn; scheme-1 text #111111) | `--stf-scheme-text` | động toàn cục | khớp scheme-1; đo #1C1C1C lệch #111111 do khử răng cưa/ClearType, không phải màu khác |
| Kẻ dưới thanh trên | 1 px #E8E8E8 | `--stf-border-thin` (1px) + `--stf-scheme-border` | tĩnh dùng chung (overlay-dialog có sẵn) | khớp |
| Cỡ chữ mục cấp 1 | ≈ 44 px (A) | `--stf-fs-6xl` (44 px desktop / 34 px mobile, token-map #95/#67; base.css:268) hoặc, theo B ≈ 55: không khớp (gần `--stf-fs-7xl` 56 desktop) | tĩnh riêng block hoặc preset chữ | ƯỚC LƯỢNG; chưa chọn; preset (Display/Heading) của theme: không chắc mục dùng preset nào (Q4); mobile cũng lật 44→34 nếu dùng token này |
| Line-height mục | ≈ 55 px = 1,25 em (A) | chưa tra bảng lh của preset (`text-style-presets.liquid` khai fw và ls, không thấy lh trong grep) | | CHƯA ÁNH XẠ: Q4 |
| Họ chữ mục | grotesque (giống chữ header) | `--stf-ff-menu` (`type_menu_font`, mặc định body; token-map #126) | động toàn cục | khớp theo nhóm "Header top-level menu" (cùng nhóm chữ menu); xác nhận chưa có |
| Weight mục | mảnh-regular (nét thân ~3 px ở cỡ 44) | `type_menu_weight` (inherit/300-700; mặc định inherit; theme-settings.csv dòng 89) | động toàn cục | |
| In hoa | in hoa | `type_menu_uppercase` (mặc định FALSE; dòng 90) | động toàn cục | ảnh in hoa; theo setting merchant bật mới khớp (cùng ghi chú "MENU" header) |
| Letter-spacing mục | chặt (âm), không đo được | `type_menu_letter_spacing` (dòng 91, mặc định 0, dải âm 2…2 px) hoặc `--stf-ls-tighter-*` | động toàn cục | không rõ có phải tracking âm lớn; Q4 |
| Chữ "MENU" thanh trên | in hoa, cap 9 (≈ 12-13 px), regular/medium | cỡ ≈ `--stf-fs-sm`/`--stf-fs-md` (12/13 px); preset chưa chọn | | giống chữ "MENU" header (site-header chưa ánh xạ số 7); Q2 |
| Icon X: cỡ | 12x11 | khung `--stf-size-16`? (glyph không tràn khung) hoặc `--stf-size-12` (rộng glyph) | tĩnh | glyph X trong khung: không biết; Q2 |
| Icon X: nét | ≈ 1 px | `--stf-icon-thin` (1px; `icon_thickness` thin, theme-settings dòng 2) | động toàn cục | khớp; `assets/close.svg` có sẵn, chưa đối chiếu kích thước X (không đọc file ở lượt này) |
| Gap icon X ↔ "MENU" | 16 px (A) | `--stf-size-16` / `--stf-space-16` | tĩnh | khớp số (nhưng header là 13, bất đối xứng: Q2) |
| Lề trái chữ mục | ≈ 22-23 (A) | `--stf-layout-padding` ≥ 48em = `--stf-pd-tablet` = 24 px (≥ 1200px: `--stf-pd-desktop` 32) | tĩnh dùng chung | gần nhưng không bằng (23 vs 24), có thể do side-bearing chữ; chưa khẳng định |
| Lề trái icon X | 27 | không rõ (padding 24 + 3?) | | CHƯA ÁNH XẠ: icon X cách chữ mục 4 px (23 vs 27); Q2 |
| Cao thanh trên | 60 + 1 kẻ (A) | `--stf-size-60` (3.75rem, base.css:39) khớp số 60; header có sẵn của overlay-dialog = 16+36+16 = 68 + kẻ | tĩnh | khớp số 60 nhưng chưa rõ gồm kẻ hay không; header site-header đã chốt 56 px, drawer 60: hai số khác nhau; Q3 |
| Đệm trên danh sách | ≈ 29-30 (từ kẻ đến hộp dòng đầu) | `--stf-size-28` (1.75rem) hoặc `--stf-size-32`; không làm tròn | | CHƯA ÁNH XẠ: Q4 |
| Khoảng giữa các mục | line-height 55 liên tiếp, không thêm gap (gap = 0 nếu lh 55) hoặc lh nhỏ + gap | không xác định | | cách chia lh/gap/đệm mục: Q4 |
| Rộng panel | 477 px (A) | `--stf-size-600` (37.5rem=600, base.css:52) KHÔNG khớp; 477 không có token (gần `--stf-size-480` 30rem = 480, base.css:95 token-map #31 Khớp, lệch 3 px) | | CHƯA ÁNH XẠ chắc: Q1 |
| Backdrop màu/độ mờ | tối nhẹ + blur lớn (nền nâu 113,85,70 sau blur) | `--stf-overlay-backdrop-color` (đen alpha `overlay_backdrop_opacity` 30%), `--stf-overlay-backdrop-filter` (`overlay_backdrop_blur` 12 px) (css-variables.liquid:309-312; theme-settings dòng 160-161) | động toàn cục | không đối chiếu được giá trị thật từ ảnh (không có ảnh gốc không blur cùng vị trí); blur trong ảnh trông lớn hơn 12 px ảnh? không đo được: Q5 |
| Đổ bóng cạnh panel | không thấy | N/A | | |
| z-index | không đo được | `--stf-z-overlay` (300) / `--stf-z-header` (100) có trong base.css:280-283 | tĩnh toàn theme | dải trắng 60 px phía trên backdrop (xem Q3) liên quan thứ tự lớp header/overlay |
| Thời lượng/easing | KHÔNG có (ảnh tĩnh) | `--stf-duration-base` (0.3s), `--stf-ease-out` (có sẵn trong overlay-dialog) | | mục 6 |

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Drawer mở, 3 mục cấp 1, không cấp con | CÓ (`Menu_drawer.png`) | |
| Drawer đóng | CÓ gián tiếp (`Header-01.1.png`: nút icon 2 vạch + "MENU") | |
| Mục có cấp con (nested): hàng cha, mũi tên (setting "Show arrow for nested menus in drawer" BẬT), mở/đóng cấp con, cách thụt vào, cấp 2/3 | KHÔNG (không có mục nào có con trong ảnh) | Q6 |
| Mũi tên nested (hình, vị trí trái/phải, xoay khi mở) | KHÔNG | chỉ có setting BẬT/TẮT |
| Secondary menu (chỉ hiện ở drawer) | KHÔNG | vị trí (dưới danh sách? chân drawer?), cỡ chữ: Q6 |
| Customer account menu / link tài khoản trong drawer | KHÔNG | |
| Bộ chọn quốc gia/ngôn ngữ trong drawer | KHÔNG | PRD-06 |
| Hover mục / hover nút đóng | KHÔNG | |
| Focus-visible mục / nút đóng | KHÔNG | |
| Active / pressed | KHÔNG | |
| Mục trang hiện tại (current page) | KHÔNG | cả ba mục cùng kiểu, không nhấn |
| Menu rỗng (merchant chưa chọn menu) | KHÔNG | |
| Mobile (điện thoại < 48em) | KHÔNG (ảnh viewport không rõ, không phải điện thoại nếu 1:1) | Q1 |
| Desktop rộng (≥ 1200 px) | KHÔNG | tác động bề rộng panel, cỡ chữ mục |
| Đang tải / lỗi | N/A (menu tĩnh Liquid) | |
| Forced-colors / reduced-motion | KHÔNG | overlay-dialog đã có xử lý forced-colors/motion cho vỏ |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG cho thấy chuyển động nào (mở/đóng panel, hướng trượt từ trái, fade backdrop, hiện từng mục, mở cấp con): KHÔNG XÁC ĐỊNH. Chỉ có dữ kiện gián tiếp: vỏ `overlay-dialog` có sẵn animate `transform` + `opacity` (không gây layout) 0.3s `--stf-ease-out`, panel từ trái dùng `translateX(-100%)`; thiết kế chưa nói có dùng hay có hiệu ứng khác. Hiệu ứng khi mở cấp con (nếu animate chiều cao thì là thuộc tính gây layout): chưa có dữ kiện (Q7). `animations_enable` (theme-settings, "Chưa nối") chưa rõ có áp dụng.

## 7. Tài nguyên
- Icon thấy: X (đóng) ở thanh trên (12x11 px ảnh). `assets/close.svg` có sẵn (dùng bởi overlay-dialog qua `snippets/icon.liquid`); chưa đối chiếu hình/kích thước với ảnh (không đọc file lượt này; ghi CHƯA KIỂM). Mũi tên nested: chưa có hình (không thấy), `assets/chevron-*.svg` có sẵn (site-header.md mục 7): chưa chọn.
- Icon 2 vạch của nút mở: `assets/hamberger.svg` (đã làm ở PRD-04, lệch tỉ lệ so với ảnh Header-01.1: site-header.md mục B); không thuộc drawer.
- Không có ảnh bitmap trong drawer; backdrop là ảnh trang bị blur (không phải asset). Không ứng viên LCP.
- Font: chữ menu `--stf-ff-menu` (body hoặc heading theo `type_menu_font`); một cỡ rất lớn (≈ 44 px) cho mục cấp 1 và một cỡ nhỏ (≈ 12-13 px) cho "MENU". Weight: theo `type_menu_weight` (không biết); không thêm weight ngoài preset nếu khớp.
- Bảng icon cần người dùng xuất SVG: KHÔNG có (dùng icon có sẵn; nếu designer muốn X khác `close.svg` thì Q2).

## 8. Nội dung và i18n
- Chuỗi giao diện: "MENU" (thanh trên: nhãn/tiêu đề; cần dịch; cũng là tên truy cập dialog), tên truy cập nút đóng (đã có khóa `accessibility.close` trong overlay-dialog), nhãn landmark `nav` của drawer, nút mở/đóng cấp con (nếu có), nhãn secondary/account (chưa có chữ trong ảnh).
- Nội dung do merchant nhập: tên mục menu (HOME/CATALOG/CONTACT là tên mục; in hoa là do CSS `type_menu_uppercase` hay do merchant gõ hoa: không biết), tên menu, các cấp con, liên kết.
- Độ dài: ảnh chỉ có 3 từ 4-7 ký tự; chữ 44 px ≈ 25-26 px/ký tự trung bình (CATALOG 174 px / 7 = 25): panel 477 px trừ lề 2x≈23 ≈ 430 px chứa ≈ 17 ký tự chữ hoa trên một dòng; mục dài hơn ≈ 17 ký tự (ví dụ "Collections", "Shipping & Returns" = 18) phải xuống dòng/cắt/co cỡ: thiết kế không nói (Q6).
- RTL: KHÔNG có dữ kiện (panel từ trái hay từ phải khi RTL, X trái hay phải): Q8.

## 9. Setting đề xuất cho merchant (dữ kiện từ `Header-03_Setting.png`, `site-header.md` mục 9)
Setting cấp section Header, đã có trên panel (không có dòng trong `theme-settings.csv`, như các setting section khác):
| Nhóm | Nhãn trên ảnh | Kiểu | Mặc định ảnh | Thuộc drawer? |
|---|---|---|---|---|
| Navigation | Menu | menu picker | Main menu | nguồn mục cấp 1 (mặc định của drawer khi "Drawer menu" trống: không rõ, Q9) |
| Navigation | Drawer menu | menu picker | trống | có (menu riêng cho drawer) |
| Navigation | Secondary menu | menu picker | trống; chú thích "This menu won't show dropdown items and will only be visible in drawer mode." | có |
| Navigation | Customer account menu | menu picker | "Customer acco…" (cắt) | có thể hiện ở drawer: không rõ vị trí |
| Navigation | Drop-down menus style | segmented Below / Sidebar | Sidebar; chú thích: áp dụng khi desktop layout "logo center, navigation inline" | KHÔNG (menu desktop) |
| Navigation | Open dropdown items on… | Hover / Click | Hover; "Click mode is forced on touch devices." | KHÔNG (menu desktop) |
| Navigation | Desktop icon size | range px | 16 | KHÔNG trực tiếp |
| Navigation | Show arrow for nested menus in drawer | toggle | BẬT | có |
Setting toàn cục liên quan có dòng trong `theme-settings.csv`: `drawer_color_scheme` (dòng 158, scheme-1, "Chưa nối" trên bảng nhưng đã dùng trong overlay-dialog), `overlay_backdrop_blur` (160, 12 px), `overlay_backdrop_opacity` (161, 30%), `type_menu_font` / `type_menu_weight` / `type_menu_uppercase` / `type_menu_letter_spacing` (88-91, nhóm "Header top-level menu"). KHÔNG có setting cho: bề rộng panel, cỡ chữ mục (không có `type_menu_size`), khoảng dòng mục, hiện/ẩn kẻ dưới thanh trên, chữ "MENU" ở thanh trên.
Cố định (không có setting trong ảnh): icon X, chữ "MENU" ở thanh trên, hướng trượt từ trái, cấu trúc thanh trên + danh sách.

## 10. Kiểm tra a11y từ thiết kế
Tính bằng Node (công thức WCAG 2.x), màu scheme-1 mặc định: nền #FFFFFF.
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ mục + "MENU" + icon X (#111111) / nền panel #FFFFFF | 18,88 | 4,5 chữ nhỏ; 3 icon; 3 chữ lớn | Đạt |
| Chữ đo được #1C1C1C (điểm tối nhất sau khử răng cưa) / #FFFFFF | 17,04 | 4,5 | Đạt (chỉ tham chiếu đo) |
| Kẻ dưới thanh trên #E8E8E8 / #FFFFFF | 1,23 | (kẻ trang trí, không mang thông tin: không áp 3:1) | Không áp dụng; ghi nhận |
| `text_secondary` #646464 / #FFFFFF (nếu dùng cho secondary/cấp con, chưa thấy trong ảnh) | 5,92 | 4,5 | Đạt (tham khảo, không phải thiết kế) |
- Số cặp tương phản TRƯỢT: 0 (với `drawer_color_scheme` mặc định scheme-1). Scheme khác (merchant đổi) phụ thuộc cặp scheme; không kiểm trong ảnh. Backdrop không chứa chữ cần đọc.
- Vùng chạm (CSS px, giả định 1:1): icon X glyph 12x11 và chữ "MENU" cao 9: nếu vùng chạm chỉ bằng glyph thì < 24x24 (không đạt); kích thước nút đóng thật (và có gồm chữ "MENU" không): KHÔNG có trong thiết kế (overlay-dialog có sẵn 36x36, đạt 24, dưới 44). Mục menu: cao dòng ≈ 55 px, rộng chữ 113-185 px nên vùng chạm mục đủ (nếu cả dòng là liên kết). Nút mở/đóng cấp con: không có thiết kế.
- Focus: thiết kế không có dấu hiệu focus (ring toàn cục `:focus-visible`, 2px `--stf-scheme-text` offset 2px; trên panel trắng chữ #111: 18,88).
- Thông tin chỉ dựa vào màu: không thấy; mục trang hiện tại không được đánh dấu (không có nhấn) nên người dùng không nhận ra trang hiện tại bằng mắt (SC 1.3.1/2.4.8 gợi ý, nêu như quan sát: Q6).
- Kích thước chữ: ≈ 44 px ở viewport lớn; reflow 320 px: mục dài 17+ ký tự chữ hoa có thể tràn nếu panel 100% = 320 px và chữ 44 px (token `fs-6xl` mobile = 34 px); thiết kế mobile chưa có.
- Focus trap/Esc/đóng khi bấm backdrop: không thuộc ảnh; vỏ `<dialog>` modal có sẵn các hành vi đó.

## 11. Rủi ro hiệu năng từ thiết kế
- `backdrop-filter: blur` toàn bộ phần phải màn hình (backdrop mờ nặng): chi phí vẽ trên thiết bị yếu/viewport lớn; blur trong ảnh có vẻ mạnh (hình mất nét hoàn toàn); setting `overlay_backdrop_blur` đã có (0-16 px).
- Chữ ≈ 44 px: nếu font heading/body khác font đang tải, đổi font (swap) có thể làm xê dịch chiều rộng/xuống dòng trong drawer (drawer đóng lúc nạp nên không ảnh hưởng CLS trang).
- Drawer nằm trong header group (mọi trang): markup menu in một lần trên mọi trang (DOM theo số mục nhân cấp con); menu lớn tăng DOM mọi trang.
- Không ảnh/video; không LCP.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (6):
1. Rộng panel 477 px (không khớp `--stf-size-600` của overlay-dialog; gần `--stf-size-480` lệch 3 px): chưa biết giá trị thật.
2. Line-height mục ≈ 55 px (1,25) và cỡ ≈ 44 px: cỡ khớp `--stf-fs-6xl` (desktop) nhưng chưa rõ preset; lh chưa tra token.
3. Đệm trên danh sách ≈ 29-30 px (từ kẻ dưới thanh trên): gần `--stf-size-28`/`--stf-size-32`, không làm tròn.
4. Lề icon X x=27 (so lề chữ mục 23): lệch 4 px chưa giải thích.
5. Cao thanh trên 60 (+1 kẻ): gần `--stf-size-60` nhưng header site-header chốt 56 và overlay-dialog có sẵn 68; chưa rõ.
6. Cỡ chữ "MENU" thanh trên (≈ 12-13) và preset chữ chưa chọn (liên quan chưa ánh xạ số 7 của site-header).
Thêm: Toàn bộ setting Navigation ở mục 9 không có dòng trong `theme-settings.csv` (cùng cấp section Header).

Cặp tương phản trượt: 0. Trạng thái thiếu: nested (cấp con + mũi tên), secondary menu, customer account, hover, focus-visible, active, current page, menu rỗng, mobile, chuyển động.

So sánh nút đóng/chữ "MENU" trong drawer với nút trong header (`Header-01.1.png`), cùng giả định 1:1:
| | Header đóng (Header-01.1) | Drawer mở (Menu_drawer) | Kết luận |
|---|---|---|---|
| Icon | 2 vạch, rộng 16 (x 27-42), cao 5 (y 26-30) | X, rộng 12 x cao 11 (x 27-38, y 24-34) | CÙNG vị trí x bắt đầu (27) và cùng lề; hình/kích thước KHÁC (X nhỏ hơn 4 px chiều rộng, cao hơn) |
| Chữ "MENU" | x 56-90 (rộng 34), cap y 24-32 (cao 9) | x 54-89 (rộng 35), cap y 25-33 (cao 9) | CÙNG cỡ (±1 px) và cùng căn trái gần như; chữ lệch trái 2 px và xuống 1 px |
| Gap icon ↔ chữ | 13 | 16 | KHÁC 3 px (vì icon hẹp hơn; vị trí chữ gần như đứng yên) |
| Tâm dọc | y 28 | y 29 | lệch 1 px (hàng header cao ≈ 56-68, thanh trên drawer 60) |
| Màu | trắng (header trong suốt) | #111111 (scheme drawer) | khác theo scheme |
Kết luận: thiết kế như thể nhãn "MENU" đứng yên và icon đổi từ 2 vạch sang X tại cùng chỗ (hiệu ứng "nút menu biến thành nút đóng"); không có ảnh xác nhận ý đồ này hay có chồng drawer lên đúng vị trí nút header (dải trắng 60 px phía trên backdrop, xem Q3).

Câu hỏi (mỗi câu có mặc định):
1. Ảnh `Menu_drawer.png` chụp ở viewport nào và tỉ lệ nào (ảnh bị cắt ở x=848)? Panel rộng thật bao nhiêu CSS px (477, hay 600 như overlay-dialog), cỡ chữ mục thật (44 hay 55)? Mobile (< 48em): panel đầy bề rộng hay có lề backdrop, cỡ chữ mục? Mặc định: coi ảnh 1:1, panel `min(--stf-size-600 hoặc 480, 100%)`, mobile panel 100%, chữ mục `--stf-fs-6xl` (lật 44→34 theo preset); cần designer xác nhận số.
2. Thanh trên: "MENU" là tiêu đề của dialog (chữ tĩnh) và X là nút đóng riêng, hay cả hai là một nút đóng "X MENU"? Nút đóng có vòng tròn/nền không (ảnh: không, khác 36 px tròn có sẵn)? Cỡ và vùng chạm nút X, gap X ↔ "MENU" (16), có đúng lề 24 hay icon X ở x=27? Mặc định: X là nút đóng trần (không vòng), "MENU" là tiêu đề hiển thị, vùng chạm ≥ 36x36, gap 16, icon theo `close.svg`.
3. Dải trắng cao 60 px chạy hết bề rộng phía trên (kể cả phía phải panel, x 477-848): đó là header site-header vẫn hiện ĐẶC phía trên backdrop (đè lên backdrop) hay thanh trên của drawer kéo dài cả bề rộng? Cao 60 hay 56 (header chốt 56)? Kẻ dưới 1 px chạy suốt hay chỉ trong panel? Mặc định: drawer phủ kín chiều cao như overlay-dialog (backdrop phủ cả vùng header), thanh trên chỉ nằm trong panel, kẻ trong panel; dải trắng phía phải là sai lệch ảnh ghép.
4. Mục cấp 1: preset chữ nào (Display/Heading, cỡ 44?), weight (nét mảnh), tracking âm bao nhiêu, in hoa do setting hay do merchant gõ, line-height 1,25, đệm trên danh sách ≈ 29-30, khoảng giữa mục (0 hay có gap)? Mặc định: `--stf-ff-menu`, weight `type_menu_weight`, uppercase `type_menu_uppercase`, cỡ `--stf-fs-6xl`, lh 1,25 theo preset, đệm trên `--stf-size-28`, gap 0 (cần designer xác nhận).
5. Backdrop: độ tối và blur thật có đúng setting toàn cục (30%, 12 px) hay giá trị khác? Mặc định: dùng `overlay_backdrop_*` toàn cục, không thêm.
6. Mục có cấp con: mũi tên (trái/phải, xoay khi mở), cách mở (bấm mũi tên tách khỏi bấm tên mục, hay bấm cả hàng), thụt vào, cỡ chữ cấp 2/3 (ảnh không có)? Secondary menu và customer account menu: vị trí trong drawer (dưới danh sách? chân drawer?), cỡ chữ, ngăn cách? Mục dài: xuống dòng, cắt, hay co cỡ? Nhiều mục: cuộn? Trang hiện tại có nhấn không? Hover/focus của mục? Menu rỗng? Mặc định: cấp 2 chữ nhỏ hơn (preset body lớn), mũi tên chevron cuối hàng xoay 180 độ khi mở, mục dài xuống dòng, cuộn dọc trong panel, secondary/account ở chân drawer, mục hiện tại `aria-current="page"` kèm nhấn không chỉ bằng màu, menu rỗng thì ẩn nút mở menu.
7. Chuyển động mở/đóng: hướng trượt (từ trái, khớp `drawer-start`), thời lượng/easing, icon header 2 vạch biến thành X hay drawer che nút header, hiện từng mục lần lượt, mở cấp con (trượt vào, hay accordion)? Mặc định: panel trượt từ trái 0,3s `--stf-ease-out` (có sẵn), không hiệu ứng từng mục, cấp con accordion; reduced-motion không chuyển.
8. RTL: panel trượt từ phải, X và chữ "MENU" đảo bên? Mặc định: đảo theo logical properties.
9. Khi "Drawer menu" trống thì dùng "Main menu"? Khi desktop layout là "logo center, navigation inline" (mục không phải drawer ở desktop) thì drawer vẫn cho mobile? Hai menu (Main/Secondary) cùng tồn tại ở desktop "Drawer": mục Secondary nằm đâu? Mặc định: Drawer menu trống thì dùng Main menu; drawer vẫn dùng ở mobile mọi layout.
