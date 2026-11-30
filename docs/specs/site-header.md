# Block Spec: site-header (PRD-04, header khung)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-11-30. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC. Tên `site-header` đã chốt ở lộ trình (tránh trùng `blocks/header.liquid` dùng class `.header`).

Cách đo (ước lượng): đọc pixel từ PNG bằng canvas Chromium (Playwright trong `tools/`). Ảnh `Header-01.png` (1604x200) và `Home page.png` là ảnh chụp TRONG theme editor: thanh editor trái ~300 px, vùng preview ~1300 px bị scale (hệ số không biết) nên mọi số px là px ẢNH, kém tin cậy; màu hex là pixel thật của ảnh. `Header-02_Setting.png` và `-03_Setting.png` là panel setting (không đo). Không có ảnh toàn khung 1920 px, không có ảnh mobile. Quy rem: 1rem = 16px.

## 1. Tổng quan
- Tên: site-header. Header toàn trang: logo, điều hướng (menu), bộ chọn quốc gia/tiền tệ, ba icon (account, search, cart).
- Nơi dùng: Header group của trang chủ (cây editor `Home page.png`: "Header group" > thanh thông báo (hiện nhãn cũ "Countdown timer" = announcement-bar) > "Header" (có nút "Add Mega menu" dưới nó, tức block con kiểu Mega menu) > "Add section"). Header nằm DƯỚI thanh thông báo, ngay trên slideshow của template. `Home page.png` còn cho thấy "Overlay group" (Cart drawer, Search drawer, Newsletter popup) và "Template" > "Slideshow" (ngữ cảnh PRD-07/09/10/11, ngoài phạm vi).
- Ảnh tham chiếu đã đọc: `Sources/Header-01.png` (header đè slideshow, trong suốt, desktop, editor), `Header-02_Setting.png` (panel Header, nửa trên), `Header-03_Setting.png` (panel Header, nửa dưới), `Home page.png` (cây section).
- Phạm vi PRD-04: KHUNG (logo, icon, sticky, ẩn khi cuộn, trong suốt). Điều hướng (menu, dropdown, drawer) = PRD-05; localization = PRD-06; số lượng giỏ = PRD-07. Phần đó chỉ ghi vị trí/cấu trúc để khung chừa chỗ.
- Thiếu so với đầu vào chuẩn: KHÔNG có frame mobile (chỉ có tên layout mobile trong setting), không có header ở trạng thái đã cuộn / ẩn / không trong suốt (nền đặc), không có hover/focus, không có bong bóng số lượng giỏ trong ảnh, không có ảnh header dạng "logo giữa" hay drawer.

## 2. Cây cấu trúc
Quan sát được ở `Header-01.png`, một hàng ngang, đè lên ảnh slideshow (ảnh nền be/nâu nhạt, có hình họa tiết). Từ trái sang phải (x trong ảnh 1604 px, preview bắt đầu ~x 302):
1. Trái: chữ "MENU" (in hoa, trắng, x ≈ 341-392). Bị nhãn "Image" của editor che một phần đầu chữ ("MENU" hiện thành "ᴍENU"). Ý nghĩa: nút mở menu drawer hay link menu: KHÔNG xác định (thuộc PRD-05; Q3). Không thấy icon hamburger, chỉ chữ.
2. Giữa: logo dạng CHỮ "DEV-SOMEHOW" (in hoa, trắng, đậm vừa, x 893-1006, rộng ~113 px ảnh, cao chữ ~11 px ảnh; tâm x ≈ 950, trùng tâm preview 949). Không thấy ảnh logo (panel setting ghi Image = "Default logo", 280x80 px recommended) nên đây là logo chữ mặc định hoặc ảnh logo dạng chữ trắng: không xác định (Q2).
3. Phải, theo thứ tự: (a) bộ chọn quốc gia/tiền tệ: cờ tròn nhỏ (Việt Nam, x ≈ 1367-1387, rộng ~20 px) + "VND ₫" (x ≈ 1395-1430) + chevron xuống (x ≈ 1440-1447); (b) vạch phân cách dọc mảnh (x ≈ 1468, mờ); (c) icon account (người, tâm x ≈ 1497); (d) icon search (kính lúp, tâm x ≈ 1530); (e) icon cart (túi/giỏ, tâm x ≈ 1562). Khoảng cách tâm icon ≈ 32-33 px ảnh. Mép phải icon cuối ≈ x 1570, mép phải preview ≈ 1594 (khoảng ~24 px).
- Cặp nhãn editor KHÔNG thuộc thiết kế: nhãn xanh "Image" (góc trái, y 50-76) và nút "+" xanh (giữa mép trên, tâm 949,49), viền xanh chọn section (y 46-48 và 105-107).
- Không thấy trong ảnh: bong bóng số lượng giỏ, nút ngôn ngữ riêng (setting có "Show language selector" bật nhưng không thấy chữ ngôn ngữ trong ảnh), mega menu mở, dropdown mở, menu drawer mở.
- Setting cho thấy cấu trúc có thể có thêm (không hiện trong ảnh): "Logo image" khác khi trong suốt, "Secondary menu", "Customer account menu", "Drawer menu", "Main menu".

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Landmark `<header>` (banner) bao hàng; logo là `<a href="/">` (nếu ảnh thì cần `alt`; ở trang chủ có thể cần quyết heading, Q2); menu chính là `<nav>` có nhãn (PRD-05); ba icon là `<a href>` tới `/account`, `/search`, `/cart` (lộ trình, mục 5.3) có tên truy cập vì chỉ có icon; cart cần chỗ cho số lượng (đọc được bằng chữ).
- Skip link (lộ trình dự kiến) đặt trước header.

## 3. Bố cục và responsive
- Chỉ có desktop (editor ~1300 px preview). Mobile KHÔNG có ảnh. Setting nêu hai lựa chọn: "Mobile layout" = "Logo left, navigation…" (nhãn cắt dở, đang chọn) và "Desktop layout" = "Drawer" (đang chọn). Nhãn đầy đủ và các giá trị còn lại của hai select: không đọc được (Q1). Setting "Drop-down menus style" nhắc "logo center, navigation inline" là một layout desktop KHÁC (không được chọn ở ảnh).
- Layout desktop đang chọn "Drawer" khớp ảnh: "MENU" (kích hoạt drawer) bên trái, logo giữa, tiện ích bên phải. Mobile "Logo left, navigation…": vị trí logo, menu, icon trên mobile KHÔNG có ảnh.
- Chiều cao hàng header trong editor: viền chọn từ y 46 đến 107, vùng trong ≈ 57-58 px ảnh (ước lượng, preview bị scale; giá trị CSS px chưa xác định, Q4). Header tràn hết bề rộng (full-bleed), nền trong suốt, nội dung cách mép trái ~39 px ("MENU" x 341 so với mép preview 302) và mép phải ~24 px (ảnh editor, không đối xứng, nghi là do chữ "MENU" lệch hoặc thanh cuộn: Q4).
- Logo: setting "Image width" = 85 px (desktop), "Mobile image width" = 70 px; ảnh khuyến nghị 280 x 80 px .png. Giá trị 85 và 70 là số trong ô slider (px). Chữ logo trong ảnh rộng ~113 px ảnh: không khớp 85 (do scale hoặc đây là logo chữ khác): không kết luận.
- Icon size: setting "Desktop icon size" = 16 px (slider, giá trị 16, dải min thấy ở đầu thanh; giá trị mobile: KHÔNG có setting riêng trong ảnh). Glyph icon trong ảnh: khoảng 13-16 px ảnh.
- Sticky: setting "Enable sticky header" = BẬT. "Hide on scroll" = BẬT. Hành vi cuộn xuống/lên, ngưỡng, và vị trí khi có thanh thông báo phía trên (header dính ở top:0 hay dưới thanh thông báo, thanh thông báo có dính không): KHÔNG có ảnh (Q5).
- Khi trong suốt: header đè lên ảnh slideshow (mép trên slideshow = mép trên header, không có khoảng trống), chữ và icon trắng. Khi cuộn qua ảnh (hết vùng slideshow) header chuyển nền gì: KHÔNG có ảnh (Q6).
- Nội dung dài/ngắn: logo chữ dài, menu nhiều mục (desktop layout "Drawer" chỉ hiện chữ "MENU"), bộ chọn quốc gia có thể hiện tên nước (setting "Show country name" TẮT, "Show country flag" BẬT): ảnh chỉ có trạng thái cờ + mã tiền tệ.

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`, `gia_tri_codebase`) và `assets/base.css`. Ảnh `Header-01.png` đo pixel: nền slideshow dưới header ≈ #B29888 (178,152,136) vùng trái/giữa, ≈ #B38A7B (179,138,123) vùng phải (ảnh slideshow, KHÔNG phải màu header). Chữ/icon: #FFFFFF. Setting "Transparent header > Text" = #FFFFFF.

| Thuộc tính | Giá trị đo / setting | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền header khi trong suốt | trong suốt (thấy ảnh) | `transparent` (giá trị thô cho phép? `0`/`inherit`/`currentColor` là danh sách thô cho phép; `transparent` không có trong danh sách) | tĩnh riêng block | CHƯA ÁNH XẠ (Q6): không có token màu "trong suốt" |
| Nền header khi KHÔNG trong suốt (đã cuộn / template khác) | KHÔNG có ảnh | `--stf-scheme-bg` (suy đoán) | động theo scheme | CHƯA CÓ THIẾT KẾ: Q6 |
| Chữ/icon khi trong suốt | #FFFFFF (pixel và setting) | `--stf-scheme-text` chỉ khi scheme = scheme-2 (#FFFFFF); setting riêng "Transparent header > Text" là một màu tự do | động theo setting instance | setting màu ngoài scheme: không có dòng trong `theme-settings.csv` (grep header/transparent = 0): CHƯA ÁNH XẠ |
| Chữ/icon khi không trong suốt | KHÔNG có ảnh | `--stf-scheme-text` | động theo scheme | Q6 |
| Chữ "MENU" | in hoa, regular/medium, cỡ nhỏ (cap cao ~8-9 px ảnh) | preset chữ MENU: `--stf-ff-menu` (token-map #126, setting `type_menu_font`), `type_menu_weight`, `type_menu_uppercase`, `type_menu_letter_spacing` (theme-settings.csv dòng 89-92: "Header top-level menu"; uppercase mặc định FALSE) | động toàn cục (Theme settings) | ảnh có in hoa: khớp nếu merchant bật `type_menu_uppercase`; mặc định theme là TẮT. Cỡ chữ chưa xác định (không có `type_menu_size` trong dòng đã đọc) |
| Logo chữ "DEV-SOMEHOW" | in hoa, đậm vừa, ~1.0-1.125rem ước lượng | chưa chọn: có thể là ảnh (không phải chữ) | | Q2 |
| Chữ "VND ₫" | in hoa mã tiền tệ + ký hiệu, cỡ nhỏ ~0.75-0.8125rem ước lượng | preset chữ (chưa xác định) | tĩnh | thuộc PRD-06 |
| Logo width | desktop 85 px, mobile 70 px (setting) | không có token; là setting range | động theo instance (setting của section header) | không có dòng `theme-settings.csv` (setting section, như `announcement-bar`) |
| Icon size | 16 px desktop (setting); mobile không rõ | `--stf-size-16` (1rem, token-map #10); biến icon `--stf-icon-size` mặc định `--stf-size-20` (`codebase-map` mục snippet `icon`) | động theo instance (ghi đè `--stf-icon-size`) | giá trị 16 khớp `--stf-size-16` |
| Độ dày nét icon | không đo (icon mảnh, nét ~1 px ảnh) | `icon_thickness` thin/regular/bold (theme-settings.csv dòng 2: mặc định thin 1px) ; `icon_sharpness` (dòng 3, mặc định FALSE) | động toàn cục | icon trông mảnh: khớp mặc định `thin`, chưa xác nhận |
| Khoảng cách giữa icon | tâm-tâm ≈ 32-33 px ảnh; khoảng hở giữa glyph ≈ 16-17 px ảnh | gần `--stf-space-16` (khoảng hở) / `--stf-size-32` (tâm-tâm) | tĩnh | ước lượng, preview scale |
| Khoảng cách cờ/tiền tệ ↔ icon | vạch phân cách ở x ≈ 1468 (cách chevron ~21 px, cách icon account ~29 px tâm) | không token | tĩnh | PRD-06 |
| Vạch phân cách dọc | 1 px, trắng mờ (trên ảnh), cao ~14 px ảnh | `--stf-border-thin` (1px); màu: CHƯA ÁNH XẠ (trắng alpha thấp khi trong suốt) | tĩnh | màu pixel không đo được chắc (ảnh nền biến thiên) |
| Padding ngang container header | trái ~39 px, phải ~24 px ảnh (không đối xứng) | `--stf-gutter` (1rem), `--stf-gutter-md` (1.25rem), `--stf-gutter-lg` (2rem); container `--stf-container-*` (xs..xl 320-1336 px); `page_width` mặc định 1410 (theme-settings.csv dòng 93) | tĩnh / động toàn cục (page_width) | ảnh header tràn hết, không rõ có giới hạn bề rộng container: Q4 |
| Chiều cao hàng | ~57-58 px ảnh (editor scale) | gần `--stf-size-56` (3.5rem) hoặc `--stf-size-60` (3.75rem); không chọn | tĩnh riêng block | CHƯA ÁNH XẠ (không làm tròn), Q4 |
| Bong bóng số lượng giỏ | KHÔNG có trong ảnh. Setting toàn cục có: `cart_bubble_bg` (mặc định #111111), `cart_bubble_text` (#FFFFFF) (theme-settings.csv dòng 55, 56) | các dòng setting đó | động toàn cục | kích thước/vị trí: chưa xác định (PRD-07, Q8) |
| z-index | không đo được | KHÔNG có token (`codebase-map` mục 7.1: 0 khai báo z-index/--stf-z-*) | động toàn cục (cần nền tảng) | CHƯA ÁNH XẠ; xem `docs/foundation-requests.md` dự kiến |
| Đổ bóng / viền dưới | KHÔNG thấy (trong suốt) | N/A | | khi nền đặc: không có thiết kế (Q6) |
| Thời lượng/easing | KHÔNG có (ảnh tĩnh) | `--stf-duration-base` (0.3s), `--stf-ease-out` (base.css:181-182) có nhưng chưa vào token-map | | mục 6 |
| Focus ring | KHÔNG có trong thiết kế | `:focus-visible` base.css (outline `--stf-border-bold` solid `--stf-scheme-text`, offset 2px) | tĩnh toàn theme | trong suốt trên ảnh: màu ring phải theo màu chữ header (Q9) |

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Default, desktop, trong suốt đè slideshow | CÓ (`Header-01.png`, editor) | |
| Sticky bật | CHỈ setting (BẬT) | không có ảnh: header dính top thế nào khi có thanh thông báo (Q5) |
| Ẩn khi cuộn xuống / hiện khi cuộn lên | CHỈ setting (BẬT) | không ảnh, không ngưỡng, không chuyển động |
| Đã cuộn, nền đặc (không còn trong suốt) | KHÔNG | Q6 |
| Header trên trang KHÔNG có slideshow đầu trang (nền đặc) | KHÔNG | setting nói "add a compatible section (such as slideshow) as the first section" cho trong suốt; trang khác: không ảnh |
| Logo khác khi trong suốt | CHỈ setting ("Logo image" khi trong suốt, nút Select, "Use the same dimensions as main logo") | không ảnh logo |
| Màu chữ khi trong suốt | Có (#FFFFFF) | |
| Mobile (mọi biến thể) | KHÔNG | Q1 |
| Hover (logo, menu, icon, cờ/tiền tệ) | KHÔNG | |
| Focus-visible | KHÔNG | Q9 |
| Active | KHÔNG | |
| Cart có số lượng / cart rỗng | KHÔNG (không có bong bóng) | PRD-07, Q8 |
| Cart đang cập nhật (loading) | KHÔNG | |
| Menu mở (drawer / dropdown / mega) | KHÔNG | PRD-05 |
| Dropdown country/language mở | KHÔNG | PRD-06 |
| Layout desktop khác (logo center, navigation inline), mobile khác | KHÔNG | chỉ tên option trong setting |
| Selected / current page | KHÔNG | |
| Forced-colors / reduced-motion | KHÔNG | |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG cho thấy chuyển động. Chỉ biết gián tiếp qua setting "Hide on scroll" BẬT: header ẩn khi cuộn (kiểu chuyển: trượt lên? mờ? thời lượng, easing, ngưỡng cuộn cuộn-xuống và cuộn-lên: không có). Chuyển nền trong suốt sang đặc khi cuộn: không có (nhưng "Transparent header" gợi ý có chuyển đổi trạng thái). Cờ layout: chưa có dữ kiện về thuộc tính animate nên chưa gắn cờ (Q7). Setting `animations_enable` ("Chưa nối") chưa rõ có áp dụng cho header không.

## 7. Tài nguyên
- Icon trong ảnh: account (hình người, nét mảnh), search (kính lúp), cart (dạng túi/giỏ xách có quai cong, nét mảnh), chevron xuống (cạnh VND), cờ Việt Nam (tròn). Đối chiếu `assets/`: `account.svg` (+ `account-2.svg`, `account-3.svg`), `search.svg`, `cart.svg`, `bag.svg`, `bag-classic.svg`, `bag-modern.svg`, `tote-bag-circle.svg`, `tote-bag-modern.svg`, `chevron-down.svg`/`-small.svg`, `close.svg`. `codebase-map` ghi thêm `hamberger`. Hình icon cart/account trong ảnh khớp file nào: CHƯA KIỂM từng file (ảnh quá nhỏ). Không có icon mới cần xuất theo ảnh; cần designer chốt kiểu icon cart (Q8). Không có bảng xuất SVG cần giao người dùng.
- Cờ quốc gia: ảnh/SVG cờ (Shopify cung cấp cờ qua filter; không phải asset của theme): PRD-06.
- Logo: ảnh `.png`, 280 x 80 px khuyến nghị (setting). Logo trên màn hình đầu: có thể là LCP-candidate chỉ khi trang rất ít nội dung; ứng viên LCP của trang chủ là ảnh slideshow phía dưới (PRD-11), không phải header.
- Ảnh logo thứ hai cho chế độ trong suốt: setting "Logo image" (Select + nguồn động), ghi chú dùng cùng kích thước logo chính.
- Font: chữ MENU dùng `--stf-ff-menu` (body hoặc heading theo `type_menu_font`); logo chữ nếu là text dùng heading hay body: không xác định.

## 8. Nội dung và i18n
Chuỗi do merchant nhập: logo (ảnh), tên menu, tên mục menu. Chuỗi giao diện hiện trong ảnh: "MENU" (nhãn; có thể là tên block hay chuỗi cố định: Q3). Cần dịch (suy từ ảnh/setting, không có chữ trong ảnh): tên truy cập cho link account, search, cart, logo (nếu ảnh); tên truy cập cho nút/link "MENU"; nhãn landmark header và nav; chuỗi số lượng giỏ đọc được ("N items"); nhãn bộ chọn quốc gia. Mã tiền tệ và ký hiệu "VND ₫" lấy từ Shopify (localization). Độ dài hợp lý: logo chữ ≤ ~16 ký tự trong ảnh; "MENU" 4 ký tự. RTL: không có dữ kiện; vị trí menu/icon đảo hay không: chưa biết (Q10).

## 9. Setting đề xuất cho merchant (dữ kiện từ ảnh `_Setting`; chưa quyết)
Đối chiếu `docs/design-system/theme-settings.csv` (162 dòng; đọc theo cột `id`): KHÔNG có dòng nào dành riêng cho header (grep `header_|sticky|transparent|logo` trong cột id = 0). Chỉ các setting TOÀN CỤC liên quan đã có dòng: `type_menu_font`/`type_menu_weight`/`type_menu_uppercase`/`type_menu_letter_spacing` (dòng 89-92, nhóm "Header top-level menu", Biến CSS), `icon_thickness` (2), `icon_sharpness` (3), `cart_bubble_bg` (55), `cart_bubble_text` (56), `page_width` (93), `favicon` (17, không liên quan). Các setting dưới đây là setting CẤP SECTION `Header` do ảnh, KHÔNG có trong `theme-settings.csv` (như `announcement-bar`), liệt kê đủ theo ảnh:

| Nhóm | Nhãn trên ảnh | Kiểu quan sát | Giá trị mặc định (ảnh) | Dòng CSV |
|---|---|---|---|---|
| (đầu) | Enable sticky header | checkbox/toggle | BẬT | không có |
| (đầu) | Hide on scroll | toggle | BẬT | không có |
| (đầu) | Mobile layout | select | "Logo left, navigation…" (cắt) | không có |
| (đầu) | Desktop layout | select | "Drawer" | không có |
| Logo | Image | image_picker (nguồn động) | "Default logo", 280 x 80 px recommended | không có |
| Logo | Image width | range + ô số, đơn vị px | 85 | không có |
| Logo | Mobile image width | range + ô số, px | 70 | không có |
| Navigation | Menu | menu picker | "Main menu" | không có |
| Navigation | Drawer menu | menu picker (Select, trống) | trống | không có |
| Navigation | Secondary menu | menu picker (trống); chú thích: "This menu won't show dropdown items and will only be visible in drawer mode." | trống | không có |
| Navigation | Customer account menu | menu picker | "Customer acco…" (cắt) | không có |
| Navigation | Drop-down menus style | segmented: Below / Sidebar | Sidebar (đang chọn); chú thích: điều khiển cách dropdown mở trên desktop khi desktop layout là "logo center, navigation inline" | không có |
| Navigation | Open dropdown items on… | segmented: Hover / Click | Hover; chú thích: "Click mode is forced on touch devices." | không có |
| Navigation | Desktop icon size | range + ô số, px | 16 | không có |
| Navigation | Show arrow for nested menus in drawer | toggle | BẬT | không có |
| Country/region selector | Show country/region selector | toggle | BẬT | không có |
| Country/region selector | Show country name | toggle | TẮT | không có |
| Country/region selector | Show country flag | toggle | BẬT | không có |
| Language selector | Show language selector | toggle | BẬT | không có |
| Transparent header | Text | color | #FFFFFF | không có |
| Transparent header | Logo image | image_picker (Select + nguồn động), "Use the same dimensions as main logo." | trống | không có |
- Ghi chú trên panel: "To show a transparent header, add a compatible section (such as slideshow) as the first section." Tức trong suốt phụ thuộc section đầu trang; không có toggle bật/tắt "transparent" riêng trong ảnh (có thể nằm ở phía dưới ảnh bị cắt, hoặc tự động theo section đầu tiên): Q6.
- Panel còn phần cuộn DƯỚI "Transparent header > Logo image" không thấy (ảnh cắt ở đó): có thể còn setting (ví dụ màu nền, scheme, padding): Q11.
- Cố định (không có setting trong ảnh): ba icon account/search/cart; vị trí logo giữa (desktop layout "Drawer").
- Quyết định đã chốt ở lộ trình: tên `site-header`; icon là `<a href>` tới /search, /account, /cart khi chưa có drawer; PRD-04 cấp hook bong bóng giỏ.

## 10. Kiểm tra a11y từ thiết kế
Tính bằng Node theo WCAG 2.x. Nền giả định = pixel ảnh slideshow dưới header (chỉ đại diện, ảnh slideshow thật có thể sáng hơn/tối hơn ở các vùng khác; còn hai hàng pixel mẫu).
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ/icon trắng #FFFFFF / nền ảnh #B29888 (vùng trái-giữa) | 2.71 | 4.5 (chữ nhỏ MENU, VND, logo chữ cỡ nhỏ), 3 (icon, UI) | TRƯỢT cả chữ (4.5) lẫn icon (3) |
| Chữ/icon trắng #FFFFFF / nền ảnh #B38A7B (vùng phải, icon account/search/cart, VND) | 3.07 | 3 (icon), 4.5 (chữ) | Icon: đạt sát ngưỡng (3.07); chữ VND: TRƯỢT |
| Chữ/icon #111111 / #B29888 (nếu header trong suốt dùng chữ tối) | 6.96 | 4.5 | Đạt (tham khảo, không phải thiết kế) |
| Chữ/icon #111111 / #B38A7B | 6.15 | 4.5 | Đạt (tham khảo) |
| Chữ/icon trắng / nền header đặc scheme-2 #111111 | 18.88 | 4.5 | Đạt (tham khảo; không có thiết kế nền đặc) |
- Số cặp TRƯỢT: 3 (chữ trắng trên nền ảnh sáng: #FFFFFF/#B29888 = 2.71 cho chữ và icon; #FFFFFF/#B38A7B = 3.07 cho chữ). Đây là vấn đề của thiết kế "trong suốt, chữ trắng trên ảnh" với ảnh slideshow be sáng; kết quả phụ thuộc ảnh thật merchant chọn. Chữ trắng không có lớp phủ tối (overlay) trong thiết kế. Q9.
- Pixel nền lấy tại vài điểm (x 600-1300, y 60-100); ảnh có nhiều vùng nhạt hơn nên giá trị tệ nhất có thể thấp hơn 2.71. Không đo toàn ảnh.
- Focus: thiết kế không có dấu hiệu focus. Ring toàn cục dùng `--stf-scheme-text`; trên header trong suốt phải đạt ≥ 3:1 so với nền ảnh (không đo được vì ảnh).
- Vùng chạm (CSS px, giả định 1 px ảnh = 1 CSS px, không chắc): icon glyph ~13-16 px, khoảng cách tâm ~32-33 px; nếu vùng chạm bằng glyph thì dưới 24x24 (không đạt); nếu nút rộng 32 và cao bằng hàng (~58) thì đạt tối thiểu 24, dưới 44. "MENU": chữ cao ~9 px, rộng ~51 px; cao vùng chạm chưa biết. Logo: vùng chạm theo ảnh (rộng ≥ 70 px, cao thiết kế logo 80 px ảnh khuyến nghị). Vùng chạm thật không có trong thiết kế (Q4).
- Thông tin chỉ dựa vào màu: không thấy; cart số lượng chưa có thiết kế.
- Sticky che focus (SC 2.4.11 Focus Not Obscured): header dính che phần tử đang focus khi cuộn bằng bàn phím; thiết kế không nói (cần `scroll-padding` bằng chiều cao header; nêu ra như rủi ro, không phải giải pháp).
- Ẩn khi cuộn: header ẩn khi cuộn xuống; nếu phần tử trong header đang focus thì header phải hiện lại (SC 2.4.11 và 2.4.3); không có trong thiết kế.
- Icon chỉ có hình, không chữ: cần tên truy cập (ghi ở mục 2/8).
- Reflow 320 px: không có ảnh mobile; ở layout mobile "Logo left, navigation…" không rõ.

## 11. Rủi ro hiệu năng từ thiết kế
- Header trong suốt đè slideshow: cần biết ảnh LCP (slideshow) đứng sau header; header nằm trong header group nạp mọi trang (CSS/JS mọi trang).
- Header sticky + ẩn khi cuộn: JS cuộn (lộ trình ước ~0,6 KB) nạp mọi trang; CLS nếu header đổi chiều cao khi chuyển trạng thái (trong suốt ↔ đặc, logo khác kích thước: setting cho phép logo trong suốt khác ảnh nhưng dùng cùng kích thước); header trong suốt không chiếm chỗ (đè slideshow) thì nội dung dưới trang cần bù chỗ khi header không trong suốt, nếu bù sai gây xê dịch bố cục.
- Hai ảnh logo (thường + trong suốt): thêm một ảnh nạp ở màn hình đầu; resource hint ≤ 2/template (lộ trình R3) dễ vượt nếu preload logo.
- `backdrop-filter` blur: không thấy trong ảnh header (không rủi ro từ ảnh).
- Số lượng giỏ cập nhật động (PRD-07): vùng bong bóng cần giữ chỗ.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (9):
1. Nền header trong suốt: không có token màu "trong suốt" (`transparent` không thuộc danh sách giá trị thô cho phép).
2. Chữ/icon trong suốt: setting màu riêng "Transparent header > Text" (#FFFFFF), không phải scheme; không có dòng trong `theme-settings.csv`.
3. Chiều cao hàng ~57-58 px ảnh (xấp xỉ `--stf-size-56`/`--stf-size-60`, không khớp chắc).
4. Padding ngang trái ~39 / phải ~24 px ảnh (không khớp token nào chắc; gần `--stf-gutter-lg` 2rem / `--stf-gutter-md` 1.25rem).
5. z-index (header, dropdown, trong suốt đè slideshow): không có thang token.
6. Màu vạch phân cách dọc (trắng mờ trên ảnh).
7. Preset chữ cho "MENU", logo chữ, "VND ₫" (chưa đối chiếu 4 preset; MENU có nhóm setting `type_menu_*` nhưng không có size).
8. Kích thước/vị trí bong bóng số lượng giỏ (không có ảnh; chỉ có màu `cart_bubble_bg/text`).
9. Toàn bộ setting section Header ở mục 9 không có dòng trong `theme-settings.csv` (21 setting).

Cặp tương phản trượt: 3 (chữ/icon trắng trên ảnh slideshow be: 2.71 và 3.07; chữ nhỏ cần 4.5).

Câu hỏi (mỗi câu có mặc định đề xuất):
1. Nhãn đầy đủ và các giá trị của "Mobile layout" ("Logo left, navigation…" là gì) và "Desktop layout" (Drawer, logo center navigation inline, và gì nữa)? Có ảnh mobile cho từng layout? Mặc định: chỉ làm hai layout đang chọn ở ảnh; mobile giữ logo trái + nút menu + ba icon, cần ảnh để chốt.
2. Logo trong ảnh là ảnh hay chữ ("DEV-SOMEHOW")? Ở trang chủ logo là `h1` hay link thường? Mặc định: ảnh `alt` = tên cửa hàng, nếu không có ảnh thì chữ; không phải heading.
3. "MENU" bên trái là link/nút văn bản (không icon hamburger)? Chữ cố định hay lấy từ tên menu? Mobile có icon hamburger? Mặc định: nút `<button>` chữ cố định, dịch được.
4. Chiều cao hàng header (px thật, không phải ảnh editor), padding ngang đối xứng, vùng chạm icon (24/32/44), header có giới hạn bề rộng theo `page_width` hay tràn? Mặc định: 3.5rem, padding đối xứng `--stf-gutter-lg` desktop, vùng chạm 2.75rem, tràn hết.
5. Sticky khi có thanh thông báo phía trên: thanh thông báo có cuộn đi (header dính top:0) hay cả hai dính (header dính dưới thanh)? Ngưỡng ẩn/hiện khi cuộn (px)? Hiện lại ngay khi cuộn lên? Mặc định: thanh thông báo cuộn đi, header dính top:0; ẩn khi cuộn xuống quá chiều cao header, hiện khi cuộn lên bất kỳ.
6. Trạng thái header khi KHÔNG trong suốt (đã cuộn qua slideshow, và trang không có slideshow đầu): nền (scheme nào), chữ/icon, viền dưới/bóng, có chuyển cảnh? Trong suốt có toggle riêng hay tự động theo section đầu trang? Mặc định: nền `--stf-scheme-bg`, chữ `--stf-scheme-text`, viền dưới `--stf-border-thin` `--stf-scheme-border`, không bóng; trong suốt tự động khi section đầu tương thích.
7. Chuyển động: kiểu ẩn/hiện (trượt lên, mờ), thời lượng, easing, chuyển nền trong suốt sang đặc; có tôn trọng `animations_enable` không? Mặc định: trượt bằng `transform` 0.3s `--stf-ease-out`; nền đổi tức thì hoặc 0.3s; reduced-motion thì không chuyển.
8. Icon cart: kiểu nào (cart, bag, bag-classic, bag-modern, tote)? Bong bóng số lượng: vị trí, kích thước, hiện khi 0 không, tràn 99+? Mặc định: icon `cart` hiện có, bong bóng góc trên phải, ẩn khi 0 (PRD-07 chốt).
9. Chữ/icon trắng trên ảnh slideshow be: tương phản 2.71-3.07 trượt. Có lớp phủ tối (gradient/overlay) dưới header, hay merchant tự chịu? Màu focus ring trên nền ảnh? Mặc định: gradient tối nhẹ trên cùng ảnh (cần nối với slideshow PRD-11) hoặc ghi cảnh báo cho merchant; ring theo màu chữ header.
10. RTL: đảo vị trí menu/icon? Mặc định: đảo bằng logical properties.
11. Phần panel Header bị cắt dưới "Transparent header > Logo image": còn setting nào (màu nền, scheme, padding, đường viền, kích thước cart bubble)? Mặc định: không có thêm; dùng scheme của section.
12. Bộ chọn quốc gia/ngôn ngữ ở ảnh chỉ có cờ + "VND ₫" (country name TẮT, language BẬT nhưng không thấy chữ ngôn ngữ): trạng thái ngôn ngữ trên header, vạch phân cách dọc sau nó, hành vi khi merchant chỉ có một thị trường/ngôn ngữ (ẩn cả cụm)? Mặc định: ẩn cả cụm và vạch khi chỉ có một lựa chọn (PRD-06).
13. Các block con hiện thấy ("Add Mega menu" ở cây editor): chỉ ghi nhận; có block nào khác trong header ngoài Mega menu? Mặc định: chỉ Mega menu (PRD-05).

## Cập nhật 2026-11-30 từ Header-01.1.png

Nguồn: `Sources/Header-01.1.png` (PNG 1291x69, ảnh editor, không Figma). Ảnh này KHÔNG còn nhãn "Image" che đầu trái, nên có icon menu bên trái chữ "MENU": SỬA mục 2 điểm 1 ("không thấy icon hamburger") và Q3 (phần "không icon hamburger") là sai do bị che. Số đo đọc từ pixel (canvas Chromium, ngưỡng sáng > 225), đơn vị px ẢNH. Pixel các vạch là trắng thuần #FFFFFF, cạnh sắc không khử răng cưa; nền tại đó #BE8972 (190,137,114) bên trái, #BB7B67 (187,123,103) bên phải. Hàng pixel y=0 là viền xanh editor (25,90,232), còn lại nền ảnh slideshow.

### A. Icon menu (trái)
| Thuộc tính | Giá trị đo (px ảnh) | Ghi chú |
|---|---|---|
| Dạng | 2 vạch ngang song song, không có vạch thứ ba | pixel sáng chỉ ở hàng y=26 và y=30 |
| Rộng | 16 (x 27-42) | hai vạch cùng độ dài |
| Khoảng cách hai vạch | 4 tâm-tâm (3 hàng trống giữa) | chiều cao tổng của glyph 5 (y 26-30) |
| Độ dày nét | 1 (mỗi vạch đúng 1 hàng pixel đặc) | |
| Gap icon ↔ chữ "MENU" | 13 hàng trống (icon kết thúc x=42, chữ bắt đầu x=56) | chữ MENU x 56-90, y 24-32 |
| Căn dọc | tâm icon y=28; tâm chữ MENU y=28; logo y 22-33 (tâm 27,5); account y 21-33 (tâm 27) | căn tâm với chữ và các icon phải |
| Màu | trắng #FFFFFF, cùng màu chữ "MENU" (cả hai pixel đọc 255,255,255) | |
| Vị trí x | icon bắt đầu x=27 từ mép ảnh | ảnh này không có thanh editor trái nên khác số đo cũ (39 px); không so sánh trực tiếp |

Quy đổi sang CSS px (KHÔNG chắc; hai căn cứ cho kết quả khác nhau, nêu cả hai):
- Căn cứ 1, theo chiều cao hàng đã chốt 56 px CSS: ảnh cao 69 px, trừ hàng viền xanh y=0 thì hàng ≈ 68 px ảnh (giả định ảnh chỉ gồm đúng hàng header; mép dưới hàng thật không xác định). Hệ số ≈ 56/68 = 0,82. Khi đó: icon rộng ≈ 13,2 px; khoảng cách hai vạch ≈ 3,3 px; gap icon-chữ ≈ 10,7 px; nét ≈ 0,82 px.
- Căn cứ 2, theo icon bên phải (setting `icon_size` = 16 px): glyph account 14x13, search 13x13 px ảnh (glyph có đệm trong khung 16) khớp hệ số ≈ 1,0. Nét 1 px sắc, pixel nguyên, không khử răng cưa cũng gợi ý ảnh ở tỉ lệ 1:1. Khi đó: icon rộng 16; khoảng cách vạch 4; gap 13; nét 1.
- Hai căn cứ mâu thuẫn (nếu 1:1 thì hàng header ≈ 68 px, không phải 56 đã chốt). Chưa kết luận hệ số; xem Q-A1.

### B. Đối chiếu bộ icon trong `assets/`
`assets/hamberger.svg`: `width=24 height=24 viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, không khai `stroke-width` (mặc định 1 đơn vị viewBox), 2 path: `M2 7H22` và `M2 17H22` (mỗi vạch dài 20, cách nhau 10).
- Số vạch: KHỚP (2 vạch ngang).
- Tỉ lệ: KHÔNG KHỚP. Ảnh: khoảng cách vạch / chiều dài vạch = 4/16 = 0,25. SVG: 10/20 = 0,5. SVG hiển thị ở khung 16 px: vạch dài 13,3, cách 6,7; ở khung 24: dài 20, cách 10. Ảnh có vạch dài 16 và cách 4 (hoặc theo căn cứ 1: 13,2 và 3,3) nên SVG hiện có không tái tạo đúng ảnh ở kích thước khung nào.
- Nét: ảnh 1 px sắc; SVG 1 đơn vị viewBox (0,67 px ở khung 16, co theo khung). Màu `currentColor` KHỚP với "cùng màu chữ".
- Chưa rõ `hamberger.svg` có phải bản chủ dự án định dùng cho icon menu: Q-A2.

### C. Ánh xạ token (đối chiếu `docs/design-system/token-map.csv`, `assets/base.css`)
| Thuộc tính | Giá trị | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Kích thước icon menu (căn cứ 2) | 16 px (vạch dài 16) | `--stf-size-16` (token-map: size-400 = 16, Khớp, base.css:26) | tĩnh riêng block, hoặc động theo setting "Desktop icon size" nếu dùng chung với ba icon phải | khớp setting = 16 và icon phải. Theo căn cứ 1 (13,2 px) KHÔNG có token: chưa ánh xạ |
| Độ dày nét | 1 px | `--stf-icon-thin` (token-map: icon-thick-thin = 1px, Khớp, base.css:167); setting toàn cục `icon_thickness` (mặc định thin, theme-settings.csv dòng 2) | động toàn cục | khớp mặc định thin; merchant đổi regular/bold thì nét đổi |
| Khoảng cách hai vạch | 4 px tâm-tâm | không token | nằm trong hình icon (path SVG) | xem mục B |
| Gap icon ↔ chữ "MENU" | 13 px (căn cứ 2) hoặc ≈ 10,7 px (căn cứ 1) | CHƯA ÁNH XẠ | tĩnh riêng block | hai bên là `--stf-size-12` (12) và `--stf-size-14` (14); không làm tròn |
| Màu icon | #FFFFFF (header trong suốt) | cùng nguồn màu chữ trong suốt (chưa ánh xạ số 2, mục 12) | động theo setting instance | `currentColor` |
| Căn dọc | căn tâm với chữ MENU | không có token | tĩnh riêng block | |

So với icon phải: setting `icon_size` = 16 (mặc định theo ảnh setting); glyph ảnh account/search 13-14 px nằm trong khung 16. Icon menu đo rộng 16 = đúng bằng cả khung 16, tức vẽ tràn sát mép khung, khác `hamberger.svg` (vạch dài 20/24 với đệm 2/24 mỗi bên).

### D. Chi tiết khác thấy trong ảnh (ngoài phạm vi PRD-04, chỉ ghi)
- Chấm trên icon giỏ: chấm trắng đặc tròn nhỏ ở góc trên phải glyph giỏ, 4x4 px ảnh (x 1266-1269, y 18-21), không có số bên trong. Quyết định của người dùng: GIỮ bong bóng số lượng giỏ (thuộc PRD-07: hình dạng, kích thước, màu, hiển thị khi 0 chốt ở đó). Sự thật cần ghi: chấm trắng #FFFFFF, KHÔNG trùng `cart_bubble_bg` mặc định #111111; không rõ nó là chấm báo "có hàng" hay bong bóng chưa hiện số (Q-A3). Cập nhật mục 5 và Q8: "không có bong bóng trong ảnh" nay là "có một chấm tham chiếu 4x4".
- Bộ chọn quốc gia (PRD-06): cờ Việt Nam tròn (đỏ, sao vàng) x ≈ 1065-1085; "VND ₫" x 1094-1127, y 24-33; chevron xuống ngay sau chữ.
- Vạch ngăn dọc "|" (PRD-06): x=1167, rộng 1 px, màu #D0A395 (208,163,149) trên nền #BB7B67, tương ứng trắng alpha ≈ 0,31 ((208-187)/(255-187)); chiều cao không đo. Không có token cho màu (đã ở chưa ánh xạ số 6).
- Cụm icon phải: account x 1189-1202, search x 1221-1233, cart x 1253-1269 (gồm cả chấm); tâm ≈ 1195,5 / 1227 / 1261 (cách nhau ≈ 31,5-34). Logo chữ "DEV-SOMEHOW" x 591-704 (rộng 114), tâm 647,5 (tâm ảnh 645,5, lệch 2 px).
- Tương phản trắng #FFFFFF trên nền mới (tính theo WCAG): trái #BE8972 = 2,99 (icon menu, chữ MENU: chữ nhỏ TRƯỢT 4,5; icon 2,99 trượt sát ngưỡng 3); phải #BB7B67 = 3,42 (icon phải đạt 3; chữ VND trượt 4,5). Không đổi số cặp trượt đã ghi ở mục 12 (đều thuộc nhóm "trắng trên ảnh be").

### E. Câu hỏi cho designer (bổ sung; mỗi câu có mặc định)
- Q-A1: Chiều cao hàng header thật (CSS px) và ảnh `Header-01.1.png` ở tỉ lệ nào (1:1 hay đã scale)? Hai căn cứ cho hệ số 0,82 hoặc 1,0. Mặc định: coi ảnh 1:1 cho icon (khung 16, vạch dài 16, cách 4, nét 1, gap 13), giữ hàng 56 px đã chốt; cần designer xác nhận.
- Q-A2: Icon menu dùng bản vẽ nào: hamburger 2 vạch dài 16 cách 4 theo ảnh, hay `assets/hamberger.svg` hiện có (dài 20, cách 10 trong khung 24)? Mặc định: xuất SVG mới khớp ảnh (viewBox vuông 16, hai vạch cách 4) nếu designer xác nhận; nếu không thì dùng `hamberger.svg` và ghi nhận lệch.
- Q-A3: Chấm trắng trên icon giỏ là chấm báo "có hàng" hay bong bóng số (người dùng quyết giữ bong bóng số)? Kích thước, vị trí, màu bong bóng có số (2 chữ số, 99+) và khi giỏ rỗng? Mặc định: bong bóng góc trên phải dùng `cart_bubble_bg`/`cart_bubble_text`, ẩn khi 0 (PRD-07 chốt).
- Q-A4: Gap icon ↔ "MENU" (13 hoặc ≈ 10,7 px) không có token; designer muốn 12 (`--stf-size-12`) hay 14 (`--stf-size-14`)? Mặc định: 12, sau khi designer xác nhận; không tự làm tròn.
- Q-A5: Mobile có icon menu cùng dạng, và có chữ "MENU" cạnh icon không? Ảnh mới không có mobile (bổ sung cho Q1, Q3). Mặc định: chỉ icon (kèm tên truy cập) trên mobile; cần ảnh.
