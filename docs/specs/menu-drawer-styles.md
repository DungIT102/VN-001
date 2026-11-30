# Block Spec: menu-drawer-styles (PRD-05b, kiểu drawer Below / Sidebar)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không node-id). Ngày lập: 2026-12-01. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC. Mở rộng snippet `menu-drawer` của PRD-05 (xem `docs/specs/menu-drawer.md`, `docs/plans/menu-drawer.md` mục 0, `snippets/menu-drawer.liquid`, `docs/menu-drawer-liquid.md`).

Ảnh đã đọc (kích thước px ảnh):
| Ảnh | Cỡ | Panel rộng | Nội dung |
|---|---|---|---|
| `Drop-down menus style-below-01.png` | 1888x1012 | 475 | Below, cấp 1; header vẫn hiện phía trên |
| `Drop-down menus style-below-02.png` | 1913x798 | 477 | Below, cấp con (BACK, NEWS, 3 mục con) |
| `Drop-down menus style-sidebar-01.png` | 1378x1068 | 478 | Sidebar, cấp 1 + secondary + chân panel |
| `Drop-down menus style-sidebar-02.png` | 1014x1068 | 479 | Sidebar, cấp con "SALE" + thẻ ảnh + chân panel |
| `Header-02_Setting.png`, `Header-03_Setting.png` | panel setting | | setting "Drop-down menus style" + "Show arrow for nested menus in drawer" |

Cách đo: đọc pixel PNG bằng canvas Chromium (Playwright trong `tools/`), kéo bbox theo ngưỡng chênh màu; số "px ảnh". Màu là pixel thật (chữ khử răng cưa nên lấy điểm tối nhất, có thể sáng hơn màu thật với chữ mảnh nhỏ). Quy ước đổi sang CSS: xem mục 3 "Quy đổi". Quy rem: 1rem = 16 px.

## 1. Tổng quan
- Tên: menu-drawer-styles. Hai kiểu trình bày của drawer điều hướng (cùng nút mở "MENU", cùng nguồn menu của PRD-05), chọn bằng setting "Drop-down menus style" (Below / Sidebar, mặc định ảnh: Sidebar; Biên bản đặt tên id `drawer_style`). Cả hai kiểu là DRILL-DOWN: bấm mục có con thì panel thay nội dung bằng danh sách con kèm nút quay lại (khác accordion `<details>` hiện tại).
- Below: panel rộng ~476 px nằm DƯỚI header (header còn hiện, nút MENU đổi thành X + "MENU"), chữ cấp 1 rất lớn in hoa. Giống ảnh `Menu_drawer.png` của PRD-05 (cấp 1, dải trắng 60 px phía trên backdrop chính là header: giải đáp một phần câu Q3 của spec cũ cho kiểu Below).
- Sidebar: panel rộng ~478 px CAO TOÀN KHUNG (từ y=0), có logo + nút X tròn ở đầu panel, header bị backdrop che; mục chữ vừa in hoa, kẻ ngang, secondary menu chữ nhỏ, chân panel (tiền tệ + account).
- Nơi dùng: mọi template có site-header (header group), như PRD-05. Menu nguồn: cùng setting Navigation (Menu, Drawer menu, Secondary menu, Customer account menu, "Show arrow for nested menus in drawer" BẬT trong ảnh).
- LƯU Ý ảnh sidebar-01/02 là ảnh tham chiếu của theme khác (logo "Savvy", cờ USD, font họ DM Sans-like, ảnh nền sáng); ảnh below-01/02 có chữ "DEV-SOMEHOW", cờ VND (theme của dự án). Hình dạng chữ ở Sidebar không dùng để khẳng định font.
- NGOÀI phạm vi theo Biên bản (2026-11-30, `docs/plans/menu-drawer.md` dòng 12): (a) thẻ ảnh khuyến mãi ở cấp con Sidebar (sidebar-02) thuộc mega menu PRD sau; (b) tiền tệ (cờ + "USD" + mũi tên) và icon account ở chân panel Sidebar thuộc PRD-06. Hai phần này vẫn được ghi ở mục 2/3 như dữ kiện để biết chỗ chừa, KHÔNG được tính vào phạm vi PRD-05b.

## 2. Cây cấu trúc
### 2A. Kiểu Below
Cấp 1 (`below-01`): header site-header vẫn hiện ĐẶC ở y 0-55 (nút "X MENU" ở trái, logo giữa, tiền tệ + account + search + cart ở phải: thuộc PRD-04/06, không đổi). Panel bắt đầu dưới header:
1. Kẻ ngang 1 px #E8E8E8 ở y=56, CHỈ trong bề rộng panel (không kéo qua backdrop).
2. Danh sách mục: HOME, CATALOG, CONTACT, COLLECTIONS. Chữ rất lớn, in hoa, căn trái, không kẻ giữa các mục, không icon (trừ mục có con).
3. Mục có con (COLLECTIONS): sau chữ một mũi tên PHẢI "→" (glyph 30x30), cách chữ 20 px, ngay trong dòng (không đẩy sát mép phải panel).
4. Backdrop từ y=56 xuống đáy, phải panel (x>475).
Cấp con (`below-02`): header giữ nguyên (vẫn "X MENU"), panel:
1. Nút "← BACK": viên (pill) nền xám nhạt, mũi tên trái + chữ BACK in hoa, nhỏ, ở trên cùng danh sách.
2. Tên mục cha ("NEWS"): chữ nhỏ XÁM in hoa, không phải liên kết (không thấy gạch chân/mũi tên).
3. Mục con: DRESSES, T-SHIRTS, JACKETS: chữ nhỏ in hoa, tracking rộng, tối (gần đen).
4. Không thấy: mục "tất cả/xem hết" của mục cha, cấp 3, secondary menu, account, kẻ ngang trong panel.
- Hai ảnh Below KHÔNG cho biết chữ cha ở cấp con là NEWS (ảnh cấp 1 không có mục NEWS: ảnh chụp từ hai menu dữ liệu khác nhau). Không suy ra "COLLECTIONS có con là DRESSES, T-SHIRTS, JACKETS".

### 2B. Kiểu Sidebar
Cấp 1 (`sidebar-01`), từ trên xuống trong panel (x 0-477, cao hết khung 1068):
1. Hàng đầu: logo ("Savvy", chữ viết, cao 35, rộng 89, x 18-107, y 6-41) bên TRÁI; nút đóng X trong vòng tròn bên PHẢI (đường kính 36, x 434-469, y 6-41, nền xám rất nhạt, glyph X 10x10). Không kẻ dưới hàng này. Nút X ở BÊN PHẢI (khác Below: X bên trái trong header).
2. Danh sách mục cấp 1: NEW IN, BEST SELLERS, DRESSES (có ›), LOOKBOOK, SALE (có ›). Chữ vừa in hoa, căn trái x=19, bước dòng 40 px. Mục có con: chevron phải "›" (glyph 7x12) ở mép phải panel (x 449-455, cách mép phải 23).
3. Kẻ ngang 1 px #EBEBEB (235) suốt bề rộng panel ở y=274.
4. Secondary menu: Orders, Profile, Blogs, Contact, About us: chữ nhỏ KHÔNG in hoa, mixed case, bước 40, x=18. Không có chevron.
5. Vùng trống đến chân (y 477-1013).
6. Chân panel: kẻ ngang 1 px #EBEBEB ở y=1014 (suốt bề rộng); dưới kẻ: trái = cờ (20x15) + "USD" + mũi tên xuống; phải = icon account (18x18). (NGOÀI phạm vi, PRD-06.)
Cấp con (`sidebar-02`, "SALE"):
1. Hàng đầu giữ nguyên (logo + X tròn; lệch 3 px lên so với sidebar-01: logo/vòng tròn y 3-38 thay vì 6-41).
2. Hàng tiêu đề cấp con: chevron trái "‹" (7x12, x 21-27) + "SALE" in hoa (x 43-73, cap 11) đóng vai nút quay lại và tiêu đề (không có nút BACK dạng viên). Gap ‹ → chữ = 16.
3. Kẻ ngang 1 px #EBEBEB ở y=103 (suốt bề rộng).
4. Mục con: "Shop all sale", "Last chance": mixed case (không in hoa), chữ nhỏ, bước 40, x=19. "Shop all sale" là mục "xem tất cả" trỏ về chính mục cha (suy từ chữ, không chắc).
5. Thẻ ảnh khuyến mãi (NGOÀI phạm vi): hàng ngang các thẻ ảnh dọc, thẻ 1 x 0-350 (rộng 351) y 208-735 (cao 528, tỉ lệ ≈ 2:3), gap 12, thẻ 2 bắt đầu x=363 và bị CẮT ở mép panel (cuộn ngang, hoặc tràn); thẻ chạm sát mép trái panel (không lề). Chữ trắng đậm căn giữa đáy thẻ ("PARTY SAVE 20%", "BEA…").
6. Chân panel như cấp 1 (kẻ ở y=1011, thấp hơn 3 px so với sidebar-01: y=1014; chiều cao chân 57 so với 54, xem Q).
- Không thấy: cấp 3, hiệu ứng chuyển cảnh, ảnh hover.

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Giữ dialog modal `<dialog>` + tên truy cập "Menu". Danh sách vẫn `<nav>` có nhãn chứa `<ul>`. Mục có con ở drill-down cần nút (`<button>`, `aria-expanded` hoặc tương đương) vì bấm mục KHÔNG điều hướng; chữ cha ở cấp con (NEWS/SALE) là tiêu đề/nhãn của danh sách con; nút BACK là `<button>`, tên truy cập nên chứa tên cấp đang quay về. Khi panel đổi nội dung, quản lý focus và thông báo cho trình đọc màn hình (ảnh không cho hướng dẫn nào).
- Ở Below, nút X nằm trong header (không phải trong panel): ảnh không cho biết đó là cùng một nút mở/đóng (đổi icon) hay hai nút; ở Sidebar nút X nằm trong panel.

## 3. Bố cục và responsive
### Quy đổi px ảnh sang CSS (giả định, KHÔNG chắc)
- Panel ở cả hai kiểu rộng 475-479 px ảnh ở ba cỡ ảnh khác nhau (1378, 1888, 1913, 1014 px rộng) tức KHÔNG tỉ lệ theo bề rộng viewport (25% hay 35% lệch hẳn): gợi ý bề rộng CỐ ĐỊNH ≈ 476-479 px, rất gần `--stf-size-480` (30rem = 480). Giả định dùng trong các bảng: 1:1 (1 px ảnh = 1 CSS px), có thể lệch ±1-9% (dữ kiện: chữ "MENU" ở header rộng 36-37 px ảnh trong below-01/02 so với 34-35 px trong `Header-01.1.png` của PRD-04: tỉ lệ ≈ 1,06; cap chữ mục cấp 1 Below 33 so với 32 của `Menu_drawer.png`: ≈ 1,03). Header cao 56 ở below-01, 58 ở below-02 (cùng tỉ lệ lệch).
- Bốn ảnh KHÔNG cùng viewport: mọi số của Below và Sidebar chỉ so với nhau như ước lượng.

### 3A. Below (px ảnh; below-01/below-02)
| Phần | Đo | Ghi chú |
|---|---|---|
| Panel | rộng 475 (01) / 477 (02), nền #FFFFFF; từ y=57 (dưới kẻ) đến đáy | cạnh phải sắc, không bóng thấy |
| Header phía trên | cao 56 (01) / 58 (02), kẻ 1 px #E8E8E8 chỉ trong panel (y=56 / 58) | khớp 56 đã chốt ở site-header; backdrop bắt đầu ngay dưới header |
| Lề trái nội dung | chữ mục cấp 1 x 20-22; pill BACK x=21; chữ cấp con x=21 | ≈ 20-22 (side-bearing) |
| Cấp 1: mục | cap 33 (HOME 97-129), bước dòng 55-56 (97, 152, 207, 263); chữ rộng HOME 20-136, CATALOG 20-194, CONTACT 20-205, COLLECTIONS 20-287 | ≈ 44 px, lh ≈ 55 (như `Menu_drawer.png`) |
| Đệm trên danh sách | kẻ y=56 đến đỉnh cap HOME y=97: 41 | như spec PRD-05 (41) |
| Mũi tên → | glyph 30x30 (x 307-336, y 264-293), căn giữa cap chữ (tâm y 278,5 so với 279), gap chữ → mũi tên 20, nét ≈ 2 px (ước từ hình) | hộp icon suy ra ≈ 36 px nếu dùng `arrow-right.svg` (đường vẽ 20/24 của hộp) |
| Pill BACK | x 21-94 (74 rộng), y 94-120 (27 cao), bo tròn hoàn toàn, nền #EDEDED (237) | mũi tên ← ≈ 10-12 px trong pill, chữ "BACK" x ≈ 51-85, cap 9-10 (≈ 12 px), đệm trong ≈ 10 mỗi bên (ước từ hình, không đo từng điểm) |
| Khoảng kẻ → pill | 58 (kẻ) đến 94: 36 | |
| Pill → "NEWS" | 120 đến cap NEWS y 146: 26 | |
| "NEWS" | cap 146-154 (9), x 22-57, xám | ≈ 12 px, tracking dương |
| Mục con | cap 177-185/186 (9-10), bước 27 (177, 204, 231); chữ in hoa tracking rộng; x 21-79 | ≈ 12 px; khoảng "NEWS" → DRESSES 31 |
| Cuối danh sách → đáy | trống | không chân panel |
Backdrop: từ y=56 xuống đáy, x>475; màu mẫu (113,84,70), (112,99,90): ảnh slideshow tối + blur nặng (như PRD-05).

### 3B. Sidebar (px ảnh; sidebar-01/sidebar-02)
| Phần | Đo | Ghi chú |
|---|---|---|
| Panel | rộng 478 (01) / 479 (02), cao hết khung (1068), nền #FFFFFF; không bóng | từ y=0, đè lên cả vùng header |
| Hàng logo + X (01) | logo x 18-107, y 6-41; vòng tròn x 434-469 (36), y 6-41, margin phải 9 (478-469), margin trên 6 | ở 02: y 3-38, vòng tròn x 435-470 (margin phải 9): lệch 3 px so với 01 |
| Vòng tròn X | 36x36, nền #F4F4F4 (244, đo 4 điểm), glyph X 10x10 (x 447-456, y 19-28) | gần với nút đóng có sẵn của overlay-dialog (36x36 tròn) nhưng nền đo được #F4F4F4, scheme có sẵn #F9F9F9 |
| Mục cấp 1 | cap 16 (NEW IN 68-83), bước 40 (68, 108, 148, 188, 228), x=19, regular, in hoa | ≈ 22-23 px; lh ≈ 40 tức ≈ 1,75 (nếu 23 px) |
| Chevron › | glyph 7x12 (x 449-455, y 150-161 và 230-241), cách mép phải panel 23 | căn giữa dọc theo cap chữ |
| Đệm trên danh sách | đáy vòng tròn y=41 đến đỉnh cap y=68: 27 | |
| Kẻ giữa menu chính và secondary | y=274, 1 px #EBEBEB (235), suốt bề rộng panel; cap SALE đáy y=243 → kẻ: 31; kẻ → cap Orders y=307: 33 | |
| Secondary | cap 10 (Orders 307-316), bước 40 (307, 347, 387, 428, 467), x=18, mixed case | ≈ 14 px (cỡ ước từ cap 10 nếu họ chữ tỉ lệ 0,7) |
| Chân panel | kẻ y=1014 (01) / 1011 (02), #EBEBEB; chân cao 54 (01) / 57 (02); cờ 20x15 (x 18-37), "USD" cap 9 (x 46-84), icon account 18x18 (x 439-456) | NGOÀI phạm vi (PRD-06) |
| Cấp con: hàng "‹ SALE" | chevron ‹ 7x12 x 21-27, "SALE" x 43-73, cap 11 (y 73-83), gap 16 | ≈ 15 px; kẻ dưới y=103 |
| Mục con | "Shop all sale" cap 13 (có chữ cao, y 124-136), "Last chance" y 164-173; bước 40; x=19 | ≈ 14 px |
| Thẻ ảnh (NGOÀI phạm vi) | x 0-350, y 208-735 (351x528), gap 12 | không đo thêm |
Backdrop Sidebar: phủ cả vùng header ở trên (header hiện mờ ở y<70: dải xám nhạt cao ~65, chữ "Menu" blur), màu mẫu (121,119,117), (131,131,131) (ảnh nền sáng, blur nặng, độ tối thấp hơn ảnh Below).

### Responsive / nội dung dài-ngắn
KHÔNG có ảnh mobile của hai kiểu. Không có dữ kiện: mobile (panel 100% hay còn lề backdrop), tên mục dài (xuống dòng/cắt/co cỡ), nhiều mục (cuộn dọc; Sidebar: chân dính đáy hay cuộn theo; Below: panel có chân hay không), viewport thấp, cấp 3, RTL, mục không có kẻ ngang/secondary (kẻ có vẫn hiện?). Hỏi ở mục 12.

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv`, `assets/base.css`, `docs/design-system/theme-settings.csv`. Màu theo `drawer_color_scheme` (mặc định scheme-1: nền #ffffff, chữ #111111, `text_secondary` #646464, `background_secondary` #F9F9F9, viền #1111111a). Giả định 1:1 và chỉ scheme-1 sáng; dark/scheme khác chưa có thiết kế.

### 4A. Below
| Thuộc tính | Giá trị đo | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF | `--stf-scheme-bg` | động toàn cục | khớp |
| Chữ mục cấp 1 | tối nhất #1C1C1C (28) | `--stf-scheme-text` (#111111) | động toàn cục | lệch do khử răng cưa, không phải màu khác (cùng ghi chú spec PRD-05) |
| Cỡ/lh/in hoa/họ chữ mục cấp 1 | ≈ 44 px, lh ≈ 55, in hoa | `.heading-6xl` (`--stf-fs-6xl` 44 desktop / 34 mobile; lh `--stf-lh-6xl` 52 desktop / 40 mobile; `--stf-ff-menu`; `type_menu_*`) | tĩnh riêng block (đã có ở accordion) | cỡ khớp; lh 52 so 55 đo: lệch 3 (tới nay đã ghi ở PRD-05) |
| Kẻ dưới header | 1 px #E8E8E8 | `--stf-border-thin` + `--stf-scheme-border` (≈ #E7E7E7 trên trắng) | tĩnh | khớp (E8 = 232, tính 231) |
| Mũi tên → | 30x30 glyph, nét ≈ 2 px | icon `arrow-right` (24x24, viewBox 0 0 24 24, path 2-22) | tĩnh | kích thước hộp ≈ 36 = `--stf-size-36`: SUY RA, chưa chắc; nét: `--stf-icon-*` theo `icon_thickness` (chưa đo nét chính xác) |
| Gap chữ → mũi tên | 20 | `--stf-size-20` | tĩnh | khớp số |
| Pill BACK: hình | 74x27, bo tròn hoàn toàn | `--stf-radius-full` | tĩnh | khớp |
| Pill BACK: nền | #EDEDED (237) | KHÔNG khớp: `--stf-scheme-bg-secondary` = #F9F9F9 (249), `Gray/4` = #E8E8E8 chỉ là viền | | CHƯA ÁNH XẠ (1) |
| Pill BACK: chữ | in hoa, cap 9-10, tối #1C1C1C | cỡ `--stf-fs-sm` (12) hoặc `--stf-fs-md` (13); `--stf-scheme-text` | tĩnh riêng block | preset chưa chọn (Q) |
| Pill BACK: kích thước | cao 27, đệm ngang ≈ 10 | `--stf-size-28` (28) gần 27 nhưng không bằng; không làm tròn | | CHƯA ÁNH XẠ (2) |
| "NEWS" (tên cha, xám) | tối nhất #777777 (119) | `--stf-scheme-text-secondary` = #646464 | động toàn cục | KHÔNG khớp màu đo (119 vs 100); điểm tối nhất của chữ mảnh 12 px có thể sáng hơn màu thật; mặc định dùng token (Q), CHƯA ÁNH XẠ (3) nếu designer chốt #777777 |
| Chữ mục con | ≈ 12 px, in hoa, tracking dương, #1C1C1C | `--stf-fs-sm`; `--stf-scheme-text`; tracking: `--stf-ls-text-body-sm` / `--stf-ls-wide-*` chưa tra | tĩnh | tracking chưa đo được (CHƯA ÁNH XẠ 4) |
| Bước dòng mục con | 27 | không có token khớp (`--stf-size-28`) | | CHƯA ÁNH XẠ (5), gộp với cách chia lh/gap/min-height |
| Khoảng giữa các nhóm | kẻ→pill 36, pill→NEWS 26, NEWS→mục 31 | 36 = `--stf-size-36`; 26 chưa; 31 chưa | | CHƯA ÁNH XẠ (6): 26 và 31 không bằng token size nào |
| Rộng panel | 475-479 | `--stf-size-480` (30rem, khớp sau cùng hệ số ≈ 0,99) | tĩnh | gợi ý, không phải khớp chính xác (Q) |
| Header phía trên | 56 | `--stf-size-56` | tĩnh | khớp với site-header đã chốt |
| Backdrop | tối + blur lớn | `--stf-overlay-backdrop-color`, `--stf-overlay-backdrop-filter` (`overlay_backdrop_*`) | động toàn cục | như PRD-05 |
| z-index | header trên backdrop ở Below; backdrop trên header ở Sidebar | `--stf-z-header` (100), `--stf-z-overlay` (300) | tĩnh toàn theme | khác nhau giữa hai kiểu: xem mục 12 (Q) |

### 4B. Sidebar
| Thuộc tính | Giá trị đo | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền panel | #FFFFFF | `--stf-scheme-bg` | động toàn cục | khớp |
| Chữ mục + logo + icon | tối nhất #1A1A1A (26) | `--stf-scheme-text` | động toàn cục | như trên |
| Mục cấp 1: cỡ | cap 16 ≈ 22-23 px, in hoa, regular | gần `--stf-fs-3xl` (24 desktop / 20 mobile) hoặc `--stf-fs-2xl` (20 / 18); `.heading-3xl` / `.heading-2xl` có sẵn | tĩnh riêng block | không có token 22-23; CHƯA ÁNH XẠ (7); font ảnh khác theme (Q) |
| Mục cấp 1: bước dòng 40 | 40 | `--stf-lh-3xl` (28 desktop) + gap? hoặc `--stf-size-40` (min-height) | | CHƯA ÁNH XẠ (8): cách chia lh/gap/min-height không xác định |
| Secondary | cap 10 ≈ 14 px, mixed case, bước 40 | `--stf-fs-lg` (14) / `.body-lg`; `--stf-scheme-text` (không xám) | tĩnh | cỡ khớp ước; chữ KHÔNG xám (#1A1A1A) khác Below "NEWS" |
| Hàng "‹ SALE": cỡ | cap 11 ≈ 15 px | giữa `--stf-fs-lg` (14) và `--stf-fs-xl` (18) | | CHƯA ÁNH XẠ (9) |
| Mục con cấp con | ≈ 14 px mixed case, bước 40 | `--stf-fs-lg` | tĩnh | |
| Kẻ ngang | 1 px #EBEBEB (235) | `--stf-border-thin` + `--stf-scheme-border` (#E7E7E7 tính) | tĩnh | lệch 4 mức so tính (231): CHƯA ÁNH XẠ (10) nếu designer chốt EBEBEB; ngoài ra bước tới #E8E8E8 của Below |
| Vòng tròn X | 36x36, nền #F4F4F4, glyph 10 | `--stf-radius-full`; nền KHÔNG khớp `--stf-scheme-bg-secondary` (#F9F9F9); icon `close` / `close-small` | tĩnh | CHƯA ÁNH XẠ (11): nền #F4F4F4 (cùng loại với pill #EDEDED nhưng giá trị khác) |
| Chevron › / ‹ | 7x12 glyph | `assets/chevron-left.svg` (24x24, path 6,4-16,2 x 2-22); KHÔNG có `chevron-right.svg` (chỉ left/up/down + small) | tĩnh | hộp ≈ 14-16 (`--stf-size-16`) suy ra; › cần xoay `chevron-left` hoặc asset mới: Q |
| Lề trái | 18-19 | `--stf-layout-padding` ≥ 48em = 24; ≥ 1200: 32 | | KHÔNG khớp (≈ 18-19 vs 24): CHƯA ÁNH XẠ (12); gần `--stf-size-20` (Below 20-22) |
| Lề phải chevron | 23 | gần `--stf-size-24` / 20 | | CHƯA ÁNH XẠ gộp (12) |
| Rộng panel | 478-479 | `--stf-size-480` | tĩnh | như Below; không khớp `--stf-size-600` đang dùng ở overlay-dialog |
| Logo trong panel | 89x35 | setting logo của Header (`Image width` 85 px, mobile 70) | động toàn cục (setting section) | 89 vs 85 chưa khớp; logo trong ảnh khác theme; logo cũng hiện ở header: Q |
| Kẻ + chân panel (PRD-06) | 54-57 cao | NGOÀI phạm vi | | không ánh xạ |
| Thẻ ảnh (mega menu) | 351x528, gap 12 | NGOÀI phạm vi | | không ánh xạ |
| Backdrop | nhẹ hơn Below | `overlay_backdrop_*` | động toàn cục | như trên |

## 5. Trạng thái
| Trạng thái | Below | Sidebar |
|---|---|---|
| Panel mở, cấp 1 | CÓ (below-01) | CÓ (sidebar-01) |
| Cấp con (drill-down) | CÓ (below-02, 1 cấp) | CÓ (sidebar-02, 1 cấp) |
| Cấp 3 (con của con) | KHÔNG | KHÔNG |
| Mục có con vs mục không có con | CÓ (COLLECTIONS có →) | CÓ (DRESSES, SALE có ›) |
| Mũi tên khi tắt "Show arrow for nested menus in drawer" | KHÔNG (cách nhận biết mục có con khi tắt: không có dữ kiện) | KHÔNG |
| Đang chuyển cảnh giữa hai cấp (trượt/fade, hướng) | KHÔNG | KHÔNG |
| Mục trang hiện tại | KHÔNG | KHÔNG |
| Hover mục / BACK / X / thẻ | KHÔNG | KHÔNG |
| Focus-visible | KHÔNG | KHÔNG |
| Active / pressed | KHÔNG | KHÔNG |
| Disabled | N/A | N/A |
| Mobile (< 48em) | KHÔNG | KHÔNG |
| Desktop rộng ≥ 1200 | KHÔNG | KHÔNG |
| Secondary menu / account menu | KHÔNG (không có trong ảnh Below) | Secondary CÓ (Orders…); Customer account menu: CÓ icon account ở chân (PRD-06) nhưng không biết có nằm trong "Customer account menu" setting |
| Mục "xem tất cả" của mục cha | KHÔNG | CÓ ("Shop all sale", suy từ chữ) |
| Menu rỗng / cha không có con ở cấp con | KHÔNG | KHÔNG |
| Quay lại khi đang ở cấp con và đóng drawer rồi mở lại (về cấp 1 hay giữ cấp) | KHÔNG | KHÔNG |
| Forced-colors, reduced-motion | KHÔNG | KHÔNG |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG cho biết chuyển động nào (chuyển từ cấp 1 sang cấp con, hướng trượt vào/ra, fade, thời lượng; panel mở/đóng; hiện từng mục). KHÔNG XÁC ĐỊNH, không đoán. Dữ kiện gián tiếp: overlay-dialog có sẵn animate `transform` + `opacity` 0,3 s `--stf-ease-out`; ở Sidebar panel che header (backdrop phủ cả header), ở Below header đứng yên. Khi panel đổi nội dung nếu animate thuộc tính layout (width/height/margin) thì cần gắn cờ: chưa có dữ kiện (Q).

## 7. Tài nguyên
Icon thấy trong ảnh đối chiếu `assets/*.svg` (có sẵn, tất cả bắt đầu `<svg`, viewBox `0 0 24 24`, `stroke=currentColor`, `fill=none`, 0 màu cố định; đã đọc `arrow-right.svg`, `arrow-left.svg`, `chevron-left.svg`, các file khác chỉ xác nhận tên có trong thư mục):
| Icon trong thiết kế | Vị trí | Glyph đo | File có sẵn | Ghi chú |
|---|---|---|---|---|
| → (mũi tên phải lớn) | Below cấp 1, sau mục có con | 30x30 | `arrow-right.svg` (path 2-22, nét vuông `stroke-linecap=square`) | hộp ≈ 36 suy ra; `arrow-right-small.svg` cũng có (chưa so) |
| ← (mũi tên trái) | Below cấp con, trong nút BACK | ≈ 10-12 | `arrow-left.svg` / `arrow-left-small.svg` | chưa đo glyph chính xác |
| › (chevron phải) | Sidebar cấp 1, mục có con | 7x12 | KHÔNG có `chevron-right.svg` (chỉ `chevron-left`, `chevron-up`, `chevron-down` + small) | cần xoay `chevron-left` hoặc asset mới (Q); không tải Figma |
| ‹ (chevron trái) | Sidebar cấp con, hàng "‹ SALE" | 7x12 | `chevron-left.svg` (path 6,4-16,2 x 2-22) | khớp hình |
| X (đóng) | Below: header (12x11) / Sidebar: vòng tròn (10x10) | | `close.svg`, `close-small.svg` | Sidebar glyph 10 nhỏ hơn X của Below (12): chưa rõ cùng file hay khác |
| Account, cờ, mũi tên xuống | Sidebar chân panel | 18x18, 20x15 | `account*.svg`, `chevron-down.svg` | NGOÀI phạm vi (PRD-06) |
- Bảng icon cần xuất từ Figma: KHÔNG (không có Figma; dùng icon có sẵn). Chỉ cần chốt `chevron-right` (Q).
- Ảnh bitmap: Sidebar cấp con có thẻ ảnh khuyến mãi lớn (351x528 mỗi thẻ, 2:3): NGOÀI phạm vi (mega menu), nhưng ghi nhận là rủi ro LCP/ảnh nếu sau này đưa vào drawer. Below và phần trong phạm vi: không ảnh (logo ở Sidebar là ảnh/SVG của site, 89x35).
- Font: chữ mục cấp 1 Below ≈ 44 px (`--stf-ff-menu`); Below mục con và BACK ≈ 12 px; Sidebar mục ≈ 22-23 px, secondary ≈ 14, tiêu đề cấp con ≈ 15. Số cỡ chữ khác nhau giữa hai kiểu (ít nhất 3 cỡ mỗi kiểu); weight đều mảnh-regular; không thấy bold ngoại trừ caption thẻ ảnh (ngoài phạm vi).

## 8. Nội dung và i18n
- Chuỗi giao diện mới cần dịch: "BACK" (nút quay lại ở Below), nhãn truy cập cho nút quay lại ở Sidebar (hàng "‹ SALE" chỉ có tên mục), nhãn mở cấp con (mục có con thành nút), nhãn nhóm/landmark của danh sách con, thông báo đổi cấp (nếu có), "Shop all <tên>" (chữ "Shop all sale" ở Sidebar: có thể do merchant nhập trong menu hoặc do theme sinh; ảnh không cho biết), nhãn logo.
- Nội dung do merchant nhập: tên mục và cấp con, tên cha ("NEWS"/"SALE"), thẻ ảnh (ngoài phạm vi). In hoa: Below cấp 1 và mục con, Sidebar cấp 1 là hoa; Sidebar secondary và mục con mixed case: không biết do CSS (`type_menu_uppercase` áp mọi mục? ảnh cho thấy áp ở cấp 1 nhưng không áp ở cấp con/secondary) hay do merchant gõ.
- Độ dài: Below panel ≈ 476 px, chữ cấp 1 ≈ 25 px/ký tự (CATALOG 7 ký tự = 174 px): ≈ 17 ký tự hoa trên một dòng (như PRD-05) cộng thêm mũi tên 20 + 30 = 50 px nếu mục có con: ≈ 15 ký tự. Sidebar ≈ 12-13 px/ký tự (NEW IN 6 ký tự + dấu cách = 77 px; BEST SELLERS 12 ký tự = 151 px): ≈ 30+ ký tự trên một dòng trước chevron (chừa 23+7+gap).
- RTL: KHÔNG có dữ kiện (Below: X và mũi tên đảo bên; Sidebar: X tròn bên phải thành trái, › thành ‹, ‹ thành ›, ← thành →, panel trượt từ phải).

## 9. Setting đề xuất cho merchant
Dữ kiện từ `Header-02_Setting.png`, `Header-03_Setting.png` (đã đọc lượt này):
| Nhãn trên ảnh | Kiểu | Mặc định ảnh | Ghi chú |
|---|---|---|---|
| Drop-down menus style | segmented Below / Sidebar | Sidebar | info: "Control how drop-down menus are open on desktop when desktop layout is set to 'logo center, navigation inline'." |
| Open dropdown items on… | Hover / Click | Hover | "Click mode is forced on touch devices." (menu desktop inline, ngoài phạm vi) |
| Desktop layout | select | Drawer | ảnh setting chụp ở desktop layout "Drawer" (không phải inline) nhưng setting Drop-down menus style vẫn hiển thị và chọn Sidebar |
| Show arrow for nested menus in drawer | toggle | BẬT | đã có ở PRD-05 (`show_nested_arrow`) |
- XUNG ĐỘT thông tin (cần designer xác nhận): chú thích của "Drop-down menus style" nói áp dụng cho menu mở trên desktop ở layout "logo center, navigation inline"; nhưng bộ ảnh `Drop-down menus style-*.png` vẽ drawer (panel có nút X/MENU, BACK) và Biên bản chốt PRD-05b gán nó cho drawer (`drawer_style`). Không rõ setting này (a) chỉ điều khiển drawer, (b) chỉ điều khiển dropdown của menu desktop inline, hay (c) cả hai (Q).
- KHÔNG có dòng trong `theme-settings.csv` cho setting này (setting cấp section Header, như các setting Navigation khác; `grep drawer` chỉ thấy `drawer_color_scheme` dòng 159 và `card_quick_view_action`).
- Cố định (không có setting trong ảnh): bề rộng panel, cỡ chữ từng cấp, có hay không kẻ, thẻ ảnh (mega menu), mũi tên → (Below) vs › (Sidebar), nút BACK dạng viên vs hàng "‹ tên".

## 10. Kiểm tra a11y từ thiết kế
Tính bằng Node, công thức WCAG 2.x; màu scheme-1 (nền #FFFFFF, chữ #111111).
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ #111111 / nền #FFFFFF | 18,88 | 4,5 | Đạt |
| Chữ #111111 / pill BACK nền #EDEDED | 16,13 | 4,5 | Đạt |
| Icon X #111111 / nền vòng tròn #F4F4F4 (Sidebar) | 17,17 | 3 (icon) | Đạt |
| "NEWS": màu ĐO #777777 / #FFFFFF | 4,48 | 4,5 (chữ nhỏ 12 px) | TRƯỢT (sát ngưỡng 0,02), chỉ nếu màu thật là #777777; màu đo là điểm tối nhất của chữ mảnh khử răng cưa nên thật có thể tối hơn |
| "NEWS": token `--stf-scheme-text-secondary` #646464 / #FFFFFF | 5,92 | 4,5 | Đạt |
| #646464 / #EDEDED (nếu dùng secondary trên pill) | 5,05 | 4,5 | Đạt (tham khảo) |
| Nền pill #EDEDED / nền panel #FFFFFF (ranh giới thành phần UI) | 1,17 | 3 nếu pill là thông tin duy nhất của "nút" | Không đạt nếu cần nhận biết bằng viền nền; nhưng nút có chữ "BACK" + mũi tên nên vẫn nhận ra bằng chữ (SC 1.4.11 không áp dụng khi có nhãn chữ đủ tương phản); nêu như quan sát |
| Vòng tròn X nền #F4F4F4 / #FFFFFF | 1,10 | 3 (ranh giới) | như trên: glyph X đạt tương phản; ranh giới nền vòng tròn không (quan sát) |
| Kẻ #E8E8E8 / #EBEBEB trên trắng | 1,23 / 1,19 | trang trí, không áp dụng | N/A |
- Số cặp tương phản TRƯỢT: 1 (có điều kiện: "NEWS" nếu #777777 là màu thật; 0 nếu dùng `text-secondary`). Scheme tối / scheme khác chưa có thiết kế.
- Vùng chạm (CSS px, giả định 1:1): Below cấp 1 mục cao ≈ 55 (đạt 44); Below BACK 74x27 (đạt 24, dưới 44); Below mục con bước 27 (đạt 24, chồng nhau nếu vùng chạm bằng hàng: không dưới 24); Sidebar mục bước 40 (đạt 24, dưới 44); Sidebar vòng tròn X 36x36 (đạt 24, dưới 44); chevron 7x12 chỉ là glyph, vùng chạm của nút không có trong thiết kế (nếu cả hàng là nút thì đủ); hàng "‹ SALE" nút quay lại cao ≈ 40 (suy).
- Focus: thiết kế KHÔNG có dấu hiệu focus. Thông tin chỉ dựa vào màu: mục có con ở Sidebar/Below nhận biết bằng mũi tên (hình, không chỉ màu) khi setting BẬT; khi setting TẮT không còn dấu hiệu (Q). "NEWS" xám phân biệt với mục con bằng màu VÀ vị trí/nghĩa (nhãn tĩnh), mục con không có chỉ báo "liên kết" (không gạch chân/mũi tên).
- Bàn phím và đọc màn hình: thiết kế không nói thứ tự focus khi đổi cấp, nơi focus nhảy về khi bấm BACK, Esc ở cấp con (đóng drawer hay lùi một cấp), cách thông báo đổi cấp: Q.
- Reflow 320 px: chữ cấp 1 Below 44 px (mobile token 34 px), mục có con kèm mũi tên 30 px trong panel 100%: chưa có thiết kế mobile.

## 11. Rủi ro hiệu năng từ thiết kế
- `backdrop-filter: blur` toàn khung (như PRD-05); Sidebar blur cả header sticky (một lớp thêm ở vùng header).
- Drill-down cần thay nội dung panel: nếu mọi cấp được in sẵn trong DOM thì DOM tăng theo số mục (cùng quy mô accordion); nếu nạp mới theo cấp thì cần dữ kiện về nạp muộn (thiết kế không nói). Thiết kế không có trạng thái "đang tải", nên giả định nội dung có sẵn.
- Thẻ ảnh Sidebar (ngoài phạm vi): hai ảnh lớn 351x528 trong panel ẩn: nếu đưa vào sau này, ảnh trong drawer đóng phải lazy, không là ứng viên LCP.
- Chiều cao thay đổi khi chuyển cấp (Below: danh sách 4 mục so 3 mục con + BACK): nếu panel co giãn theo nội dung, dịch chuyển bố cục trong drawer (không ảnh hưởng CLS trang vì drawer đóng lúc nạp). Chữ ≈ 44 px đổi font gây xê dịch như PRD-05.
- Logo ở Sidebar là ảnh thứ hai (logo header và logo drawer): thêm một request/ảnh nếu khác file.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (12, đánh số gộp theo mục 4):
1. Nền pill BACK #EDEDED (không khớp `--stf-scheme-bg-secondary` #F9F9F9).
2. Kích thước pill BACK 74x27 / đệm ngang ≈ 10 (gần `--stf-size-28`, không làm tròn).
3. Màu "NEWS" #777777 đo vs `--stf-scheme-text-secondary` #646464 (nếu designer chốt #777777).
4. Tracking dương của chữ in hoa nhỏ (mục con Below, BACK, NEWS): chưa tra token ls tương ứng.
5. Bước dòng mục con Below 27 (không có token size 27/28 khớp; gộp cách chia lh/gap).
6. Khoảng Below: pill → NEWS 26, NEWS → mục con 31 (không bằng token size nào).
7. Cỡ chữ Sidebar cấp 1 ≈ 22-23 px (không có `--stf-fs-*` khớp: 2xl 20, 3xl 24 desktop).
8. Bước dòng Sidebar 40 (cách chia lh/gap/min-height).
9. Cỡ chữ hàng "‹ SALE" ≈ 15 px (giữa `--stf-fs-lg` 14 và `--stf-fs-xl` 18).
10. Kẻ Sidebar #EBEBEB vs `--stf-scheme-border` (≈ #E7E7E7).
11. Nền vòng tròn X Sidebar #F4F4F4 (không khớp `--stf-scheme-bg-secondary`).
12. Lề ngang Sidebar 18-19 và lề phải chevron 23 (không khớp `--stf-layout-padding` 24/32).
Thêm: `chevron-right.svg` chưa có trong `assets/`; setting "Drop-down menus style" không có dòng trong `theme-settings.csv`.

Cặp tương phản trượt: 1 (có điều kiện, "NEWS" #777777). Trạng thái thiếu: hover, focus-visible, active, mục hiện tại, cấp 3, chuyển cảnh, mobile, desktop rộng, mũi tên TẮT, menu rỗng, RTL, reduced-motion, forced-colors.

Câu hỏi (mỗi câu có mặc định):
1. Setting "Drop-down menus style" điều khiển drawer, dropdown desktop inline, hay cả hai? (info text nói desktop inline; ảnh và Biên bản nói drawer). Mặc định: chỉ điều khiển KIỂU drawer (`drawer_style`, default Sidebar như ảnh); menu desktop inline là PRD khác.
2. Below: nút "X MENU" nằm trong header (header còn hiện, panel bắt đầu ngay dưới header cao 56, kẻ chỉ trong panel) có đúng không, và có là cùng nút mở (đổi icon) hay một nút đóng riêng? Sidebar: backdrop che cả header, logo + X tròn nằm trong panel. Mặc định: đúng như ảnh; Below dùng header đứng yên, Sidebar panel full-height.
3. Bề rộng panel: cố định 480 (khớp `--stf-size-480`) cho cả hai kiểu, hay %? Mobile: panel 100% hay còn lề? Mặc định: `min(--stf-size-480, 100%)`, mobile 100%.
4. Cỡ chữ từng cấp ở mỗi kiểu (Below 44 / 12; Sidebar ≈ 22-23 / 14 / 15) có thuộc preset nào (Heading hay Body), và Sidebar cấp 1 có chọn `--stf-fs-3xl` (24) hay 2xl (20)? Mặc định: Below giữ `.heading-6xl` (cấp 1) + `.body-sm` hoa (con); Sidebar `.heading-3xl` (cấp 1) + `.body-lg` (secondary, con) + `.heading-xl` (tiêu đề cấp con).
5. In hoa: do `type_menu_uppercase` áp mọi mục hay chỉ cấp 1 (Sidebar mục con/secondary không hoa)? Mặc định: setting áp cấp 1 và tiêu đề; mục con/secondary Sidebar mixed case; Below mục con hoa (theo ảnh).
6. Nền pill BACK (#EDEDED) và vòng tròn X (#F4F4F4) có thể thay bằng `--stf-scheme-bg-secondary` (#F9F9F9) không? Mặc định: dùng `--stf-scheme-bg-secondary` (lệch nhẹ), ghi nhận lệch.
7. Màu "NEWS": #777777 hay `text-secondary` (#646464)? Mặc định #646464 (tương phản 5,92).
8. Chuyển cảnh giữa cấp 1 và cấp con: trượt ngang hay fade, thời lượng, easing? Panel đổi chiều cao khi sang cấp con? Mặc định: không animate layout, `transform`/`opacity` 0,3 s `--stf-ease-out`, reduced-motion không chuyển.
9. Esc ở cấp con: đóng drawer hay lùi một cấp? Khi bấm BACK/"‹ tên" focus về mục cha vừa mở? Khi mở lại drawer về cấp 1? Mặc định: Esc đóng drawer, BACK trả focus về mục cha, mở lại về cấp 1.
10. Cấp 3: drill tiếp (cấp con của cấp con có BACK về cấp 2) hay phẳng? Mặc định: drill tiếp tối đa 3 cấp như PRD-05.
11. Mục "Shop all <tên>" ở Sidebar: theme tự sinh (liên kết đến chính mục cha) hay merchant nhập trong menu? Và ở Below mục cha có thể bấm (đến trang) hay chỉ là nhãn "NEWS"? Mặc định: không sinh; mục cha có URL thì thêm một mục "xem tất cả" chỉ khi merchant chọn (cần chốt) — nếu chưa chốt thì mục cha chỉ là nhãn.
12. Mũi tên khi setting "Show arrow for nested menus in drawer" TẮT: mục có con nhận biết thế nào? Below dùng →, Sidebar dùng › (Sidebar chevron-left xoay; chưa có `chevron-right.svg`): dùng icon có sẵn xoay hay xuất asset mới? Mặc định: xoay `chevron-left`, bỏ mũi tên khi TẮT (mục vẫn là nút).
13. Sidebar: logo trong panel dùng logo header (`Image width` 85/70) hay riêng? Chân panel (tiền tệ + account) chừa chỗ ở PRD-05b không? Cao chân 54 hay 57? Mặc định: logo dùng setting logo của header; chân panel là PRD-06 (chưa render), panel không chừa chỗ.
14. Lệch giữa sidebar-01 và sidebar-02 (logo/X cao 3 px so nhau; chân panel 54 và 57): lỗi ảnh hay hai trạng thái khác nhau? Mặc định: lỗi ảnh, dùng cùng một vị trí.
15. Lề ngang Sidebar 18-19 so Below 20-22 so `--stf-layout-padding` 24: giá trị thật? Mặc định: `--stf-layout-padding` cho cả hai.
16. Focus-visible, hover, trang hiện tại cho BACK, mục, X, mục có con: thiết kế riêng hay dùng chung gạch chân của PRD-05? Mặc định: dùng chung gạch chân và vòng focus toàn cục.
