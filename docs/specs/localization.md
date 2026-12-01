# Block Spec: localization (PRD-06)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-12-01. Spec chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC. Số đo là ước lượng đọc từ ảnh (px ảnh, giả định 1 px ảnh = 1 CSS px cho `Header-01.1.png`; ảnh editor và ảnh sidebar có thể bị scale, kém tin cậy). Màu hex lấy lại từ `docs/specs/site-header.md` (mục D) và `docs/specs/menu-drawer-styles.md` (đã đo pixel), không đo lại.

## 0. Ràng buộc từ người dùng (dữ kiện yêu cầu, không phải giải pháp)
- Tiền tệ, quốc gia, ngôn ngữ PHẢI theo khu vực khách (Shopify Markets). KHÔNG cứng "VND ₫", cờ Việt Nam, "USD", cờ Mỹ. Các ảnh chỉ là MỘT trạng thái mẫu: header = Việt Nam / VND ₫, chân drawer = Mỹ / USD (hai ảnh khác store/dữ liệu mẫu).

## 1. Tổng quan
- Tên: localization. Bộ chọn quốc gia/vùng (kèm tiền tệ) và bộ chọn ngôn ngữ.
- Hai vị trí dùng: (1) Header, phía phải, TRƯỚC cụm icon (account, search, cart), có vạch ngăn dọc giữa bộ chọn và icon; (2) chân panel menu drawer kiểu Sidebar, góc trái dưới (đối diện icon account ở góc phải).
- Comment chừa chỗ đã có: `sections/site-header.liquid:77` ("PRD-06 puts the country/language selector here, before the icons"). Grep `country|currency|flag|localization` trong `sections/ snippets/ blocks/ locales/` chỉ ra đúng dòng đó (chưa có code localization).
- Setting ở panel Header (xem mục 5): "Country/region selector" (Show country/region selector, Show country name, Show country flag) và "Language selector" (Show language selector).

### Nguồn ảnh
| Ảnh | Kích thước (px) | Nội dung | Độ tin cậy |
|---|---|---|---|
| `Sources/Header-01.png` | 1604 x 200 | Editor: cây trái (Header group > Countdown timer, Header), preview thanh countdown + header trong suốt trên ảnh hero. Bộ chọn: cờ + "VND ₫" + chevron + vạch + 3 icon, đang đóng | Thấp (editor, scale) |
| `Sources/Header-01.1.png` | 1291 x 69 | Cắt hàng header (không editor): "MENU" trái, logo giữa, bên phải cờ + "VND ₫" + chevron, vạch, account/search/cart | Trung bình-cao (đã dùng đo ở site-header.md) |
| `Sources/Header-02_Setting.png` | 760 x ~1050 | Panel setting Header, phần đầu (layout, logo, navigation, dropdown style...). KHÔNG có setting localization | Đọc chữ tốt |
| `Sources/Header-03_Setting.png` | 287 x ~910 | Panel setting Header, phần cuối: Country/region selector, Language selector, Transparent header | Đọc chữ tốt |
| `Sources/Drop-down menus style-sidebar-01.png` | 1378 x 1068 | Drawer Sidebar cấp 1 (NEW IN...SALE, Orders...About us). Chân panel: cờ Mỹ + "USD" + chevron trái, icon account phải | Trung bình (xem menu-drawer-styles.md) |
| `Sources/Drop-down menus style-sidebar-02.png` | 1014 x 1068 | Drawer Sidebar cấp con (SALE, thẻ ảnh). Chân panel giống ảnh 01 | Trung bình |

KHÔNG có ảnh trạng thái mở (dropdown/danh sách quốc gia/ngôn ngữ), hover, focus, đang chọn, nhiều/1 nước, mobile, loading. Toàn bộ ảnh ở trạng thái ĐÓNG.

## 2. Cây cấu trúc
### Vị trí 1: Header (Header-01.1)
Từ trái sang phải trong cụm phải (tọa độ x ảnh 1291 px, header thấy trong suốt, chữ/icon trắng):
1. Cờ: x ≈ 1065-1085 (20 px rộng), hiện dạng HÌNH CHỮ NHẬT cờ Việt Nam (đỏ, sao vàng) góc bo nhẹ ở độ phân giải này. Người dùng và `site-header.md` mô tả là "cờ tròn": ảnh không đủ độ phân giải để khẳng định tròn hay chữ nhật bo (Q1).
2. Mã tiền tệ + ký hiệu: "VND ₫" (in hoa, trắng), x 1094-1127, cao chữ hoa ~9 px (y 24-33). KHÔNG có tên nước (setting "Show country name" TẮT). Có ký hiệu tiền tệ "₫" sau mã.
3. Chevron xuống, ngay sau chữ (khoảng cách ~6-8 px, ước lượng), cỡ nhỏ.
4. Vạch ngăn dọc "|": x = 1167, rộng 1 px, màu #D0A395 trên nền #BB7B67 (≈ trắng alpha 0,31), chiều cao không đo (cỡ icon). Cách chevron ~21 px, cách tâm icon account ~29 px.
5. Cụm icon: account, search, cart (thuộc PRD-04/07).
- Language selector: setting BẬT nhưng KHÔNG có phần tử ngôn ngữ nào thấy trong ảnh header (không chữ, không cờ, không nhãn). Chưa biết nó hiện ở đâu/dạng nào, hay không hiện vì chỉ có một ngôn ngữ (Q4).
- Toàn cụm (cờ + VND + chevron) là một phần tử tương tác duy nhất hay cờ/tiền tệ tách? Không biết (suy luận: một nút mở danh sách, vì chỉ có một chevron).

### Vị trí 2: Chân panel drawer Sidebar (sidebar-01/02)
- Dưới kẻ ngang 1 px #EBEBEB suốt bề rộng panel (y=1014 ở ảnh 01, y=1011 ở ảnh 02; chân cao 54 / 57 px, hai ảnh lệch nhau do scale).
- Trái: cờ Mỹ chữ nhật 20x15 (x 18-37) + "USD" (chữ hoa nhỏ, màu tối, x 46-70; cap ~9 px) + chevron xuống nhỏ (sau chữ ~8 px). KHÔNG có ký hiệu "$" (khác header có "₫"): do store/mẫu khác hay do thiết kế khác giữa hai vị trí (Q3). KHÔNG có tên nước.
- Phải: icon account 18x18 (x 439-456), ngoài phạm vi PRD-06 (đã ghi ở menu-drawer-styles.md).
- Panel Sidebar nền trắng (#FFFFFF), chữ tối. Chân dính đáy panel (không trôi theo nội dung cuộn; ảnh 02 có nội dung dài vẫn thấy chân cố định).
- Language selector trong drawer: KHÔNG có trong ảnh.

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
Form gửi đến cart/localization của Shopify; điều khiển mở danh sách là `<button>` (có `aria-expanded`) hoặc `<select>` gốc; mỗi nước là liên kết/nút trong danh sách; cờ là trang trí (`alt=""`) nếu có chữ đi kèm. Cụm trong header nằm trong `<header>`; trong drawer nằm trong dialog drawer.

## 3. Bố cục và responsive
- Desktop (header): cụm bộ chọn nằm sát trái cụm icon, căn giữa dọc với icon, trên cùng hàng với logo/menu. Layout header đang chọn: Desktop layout "Drawer" (chữ MENU trái, logo giữa, icon phải).
- Mobile: KHÔNG có ảnh. Chưa biết bộ chọn có hiện ở header mobile không, hay chỉ ở drawer (Q2). Mặc định: header mobile không hiện, chỉ hiện ở chân drawer (trùng ảnh drawer, vốn là kiểu panel dùng cho mobile).
- Drawer: ảnh Sidebar là bản desktop (panel rộng ~478 px, chồng nền mờ). Bản mobile của panel: không có ảnh.
- Nội dung dài/ngắn: chỉ thấy mã 3 chữ + ký hiệu; "Show country name" TẮT nên tên nước dài (ví dụ "United Kingdom", "Bosnia and Herzegovina") không có ảnh. Số nước nhiều (Markets) chưa có ảnh danh sách (Q5).
- Cố định/co giãn: cờ 20 px cố định; chữ + chevron theo nội dung; vạch ngăn cố định 1 px.
- Khi một thị trường/ngôn ngữ: không có ảnh. Chưa biết ẩn cả cụm và vạch (Q6).
- Setting "Transparent header" có "Text #FFFFFF": màu chữ khi header trong suốt trắng, nên chữ "VND ₫", chevron, vạch dùng màu này (suy luận từ ảnh: chữ trắng).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (đọc theo tiêu đề cột; `bien_codebase`, `gia_tri_codebase`) và `assets/base.css`. `theme-settings.csv` không có dòng nào về country/currency/flag/localization/language (grep = 0); `config/settings_schema.json` cũng 0 kết quả.

| Thuộc tính | Giá trị từ ảnh (ước lượng) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Màu chữ/chevron header (trong suốt) | #FFFFFF | CHƯA ÁNH XẠ (cùng nguồn "Transparent header > Text", site-header.md chưa ánh xạ số 2) | động theo setting instance | không phải `--stf-scheme-text` của scheme-1 (#111111) |
| Màu chữ/chevron header (không trong suốt) | không có ảnh | `--stf-scheme-text` (theo `header_color_scheme`, mặc định scheme-1) | động theo scheme | suy luận, chưa có ảnh |
| Màu chữ/chevron chân drawer | tối trên nền trắng (cảm quan #111-ish; chưa đo pixel) | `--stf-scheme-text` (scheme-1 = #111111) nếu drawer dùng scheme-1 | động theo scheme | cần xác nhận scheme drawer (menu-drawer-styles.md) |
| Màu vạch ngăn dọc (header) | #D0A395 trên #BB7B67 = trắng alpha ≈ 0,31 | CHƯA ÁNH XẠ | tĩnh riêng block | cùng giá trị đã ở site-header.md chưa ánh xạ số 6 |
| Màu kẻ ngang chân drawer | #EBEBEB | CHƯA ÁNH XẠ (cùng giá trị đã ghi ở menu-drawer-styles.md) | tĩnh riêng block | gần `--stf-scheme-line`/border scheme-1 (alpha 0,1 trên trắng = #E7E7E7, không bằng) |
| Độ dày vạch/kẻ | 1 px | giá trị thô `1px` được phép | tĩnh | |
| Rộng cờ | 20 px (header và drawer) | `--stf-size-20` (1.25rem, khớp) | tĩnh riêng block | |
| Cao cờ (drawer) | 15 px | CHƯA ÁNH XẠ | tĩnh riêng block | gần `--stf-size-14`/`--stf-size-16`; tỉ lệ 4:3 = 20x15; không làm tròn |
| Bo góc cờ | không xác định (header trông tròn/bo nhẹ, drawer nhìn chữ nhật gần như vuông góc) | `--stf-radius-full` nếu tròn; còn lại không xác định | tĩnh riêng block | Q1 |
| Khoảng cờ → chữ | header ≈ 9 px (1085 → 1094); drawer ≈ 9 px (37 → 46) | CHƯA ÁNH XẠ | tĩnh riêng block | gần `--stf-size-8` (0.5rem) / `--stf-size-10` (0.625rem); không làm tròn |
| Khoảng chữ → chevron | ≈ 6-8 px | `--stf-size-6` (0.375rem) hoặc `--stf-size-8` (0.5rem), ước lượng | tĩnh riêng block | |
| Cỡ chữ "VND ₫"/"USD" | cap ~9 px, ≈ 0.75-0.8125rem | xấp xỉ `--stf-fs-sm` (0.75rem) hoặc `--stf-fs-md` | preset chữ (chưa chọn 1-4) | chưa chọn preset |
| Độ đậm chữ | regular/medium (mắt) | `--stf-fw-regular` / `--stf-fw-medium` | preset chữ | chưa đo |
| Chữ in hoa | mã tiền tệ in hoa | không có token (mã ISO vốn in hoa) | tĩnh | |
| Chevron | xuống, ~8-10 px | `chevron-down.svg` / `chevron-down-small.svg` có trong `assets/`; kích thước CHƯA ÁNH XẠ | tĩnh | độ dày nét theo `--stf-icon-thin`/`icon_thickness` (nếu cùng bộ icon) |
| Chiều cao chân drawer | 54 / 57 px | CHƯA ÁNH XẠ (menu-drawer-styles.md đã ghi) | tĩnh riêng block | gần `--stf-size-56` (3.5rem): đúng 56 chỉ nằm giữa hai số đo |
| Padding trái chân drawer | 18 px (cờ bắt đầu x=18) | CHƯA ÁNH XẠ | tĩnh | gần `--stf-size-18` (có trong base.css, "Chỉ có trong code"); trùng đúng giá trị 18 (ước lượng) |
| Hover/focus/mở | không có ảnh | N/A | | |
| Panel danh sách mở (nền, bóng, viền, bo) | không có ảnh | không xác định | | Q5 |

Chưa ánh xạ: màu chữ header trong suốt (1), màu vạch ngăn (2), màu kẻ chân drawer (3), cao cờ 15 (4), khoảng cờ→chữ ~9 (5), cao chân drawer 54/57 (6), kích thước chevron (7), preset chữ (8) và toàn bộ panel danh sách mở (9).

## 5. Setting thấy trong ảnh (nguyên văn)
Panel "Header" (Header-03_Setting.png), cuối panel:
| Nhóm | Nhãn | Kiểu | Giá trị thấy | Chữ phụ (nguyên văn) |
|---|---|---|---|---|
| Country/region selector | (tiêu đề nhóm) | | | "To add a country/region, go to your markets settings." ("markets settings" là liên kết) |
| Country/region selector | Show country/region selector | toggle | BẬT | |
| Country/region selector | Show country name | toggle | TẮT | |
| Country/region selector | Show country flag | toggle | BẬT | |
| Language selector | (tiêu đề nhóm) | | | "To add a language, go to your language settings." ("language settings" là liên kết) |
| Language selector | Show language selector | toggle | BẬT | |
| Transparent header | Text | màu | #FFFFFF | "To show a transparent header, add a compatible section (such as slideshow) as the first section." "Learn more" |
| Transparent header | Logo image | ảnh | trống | |

Liên quan (Header-02_Setting.png): "Show arrow for nested menus in drawer" (BẬT) thuộc drawer, không phải localization; "Drop-down menus style" Below/Sidebar (đang Sidebar); "Desktop icon size" 16 px. Không có setting localization nào cho drawer (cờ/tên nước/ngôn ngữ trong drawer): chưa biết chúng dùng chung các toggle header hay độc lập (Q7). Không có setting kiểu hiển thị khi mở (dropdown/modal), không có setting "Show currency code/symbol".

Theo repo: `docs/design-system/theme-settings.csv` và `config/settings_schema.json` KHÔNG có setting country/currency/flag/localization/language (0 kết quả). Setting nằm trong phạm vi section header (theo ảnh), không toàn cục.

## 6. Trạng thái
| Trạng thái | Ảnh | Ghi chú |
|---|---|---|
| Đóng (default) header | CÓ (Header-01, 01.1) | cờ + "VND ₫" + chevron + vạch |
| Đóng (default) drawer | CÓ (sidebar-01, 02) | cờ + "USD" + chevron |
| Mở (danh sách nước/tiền tệ) | KHÔNG có ảnh | chevron hướng lên? panel dạng gì? không biết |
| Hover | KHÔNG | |
| Focus-visible | KHÔNG | dùng focus ring toàn cục base.css |
| Active/pressed | KHÔNG | |
| Đang chọn (mục hiện hành trong danh sách) | KHÔNG | |
| Nhiều nước / một nước | KHÔNG (chỉ có 1 trạng thái "có bộ chọn") | |
| Không có market / bộ chọn tắt | KHÔNG | setting toggle tắt = ẩn (suy luận) |
| Chỉ cờ / chỉ tên / cả hai | CHỈ "cờ + mã tiền tệ" (country name TẮT) | |
| Tắt cờ (Show country flag tắt) | KHÔNG | chữ VND còn lại, khoảng cách? |
| Ngôn ngữ (selector) | KHÔNG | Show language selector BẬT nhưng không thấy gì |
| Loading / lỗi / rỗng | KHÔNG | |
| Mobile | KHÔNG | |

## 7. Chuyển động
Không có thông tin (ảnh tĩnh). Chưa biết hiệu ứng mở danh sách (fade/slide), xoay chevron. Có thể dùng `--stf-duration-base`, `--stf-ease-out` (base.css) nếu cần; gắn cờ: tránh animate height/top/left.

## 8. Tài nguyên
- Cờ: ảnh cờ theo từng nước (Shopify cung cấp cờ qua filter/URL của CDN, không phải asset của theme; tỉ lệ ~4:3 ở drawer, 20 px rộng); không phải SVG của theme. Ứng viên LCP: không (nhỏ, trong header).
- Icon: chevron xuống (đã có `assets/chevron-down.svg`, `chevron-down-small.svg`); không cần xuất thêm trừ khi designer đổi hình (Q8). Bảng xuất icon: không có node Figma (nguồn là ảnh).
- Font/weight: theo preset chữ; một weight regular/medium.

## 9. Nội dung và i18n
- Chuỗi hiển thị: mã tiền tệ + ký hiệu do Shopify (không dịch, theo thị trường), tên nước (nếu bật) do Shopify dịch theo ngôn ngữ; nhãn truy cập (tên nút mở, "Country/region", "Language", "Currency", nhãn danh sách) cần khóa dịch, kể cả `aria-label`.
- Mã tiền tệ + ký hiệu: định dạng "VND ₫" (header). Ký hiệu có thể rỗng/dài tùy tiền tệ; độ dài mã luôn 3 chữ. Tên nước dài: xem Q5.
- Nội dung do merchant nhập: không có (dữ liệu từ Markets). Merchant chỉ bật/tắt (mục 5).
- RTL: không có thông tin (ngôn ngữ RTL sẽ đảo vị trí cờ/chữ/chevron; chưa có thiết kế).

## 10. Kiểm tra a11y từ thiết kế
Tương phản (WCAG, tính bằng node):
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ trắng "VND ₫" #FFFFFF trên nền #BB7B67 (header phải, trên ảnh hero) | 3,42 | 4,5 (chữ nhỏ ~13 px) | TRƯỢT |
| Chevron/cờ-viền trắng trên #BB7B67 (thành phần UI) | 3,42 | 3,0 | ĐẠT (sát) |
| Trắng trên #BE8972 (vùng trái header, chỉ tham chiếu; bộ chọn ở bên phải) | 3,00 | 3,0 | sát ngưỡng |
| Vạch ngăn #D0A395 trên #BB7B67 | 1,52 | 3,0 nếu là thành phần UI | TRƯỢT; vạch là trang trí, không mang thông tin: có thể miễn (Q9) |
| Chữ #111111 (cảm quan) trên #FFFFFF, chân drawer | 18,88 | 4,5 | ĐẠT (cần xác nhận màu thật) |
| Kẻ ngang #EBEBEB trên #FFFFFF | 1,19 | trang trí | không yêu cầu |
Nền header trong suốt: nền thật là ảnh hero (thay đổi theo slide), nên tỉ lệ trên chỉ đúng ở slide mẫu; header trong suốt chưa có đảm bảo tương phản tổng quát. Số cặp trượt trong spec này: 1 (chữ trắng/ảnh hero) chắc chắn + 1 tùy chọn (vạch, nếu coi là UI). Cùng nhóm lỗi "trắng trên ảnh be" của site-header.md.
- Vùng chạm (ước lượng từ ảnh): cụm header cờ 20 + chữ 33 + chevron ~10 + khoảng ≈ 80 x ≈ 15-20 px nội dung: chiều cao chữ nhỏ hơn 24 px nếu không có padding (ngưỡng 24x24 tối thiểu, 44x44 khuyến nghị): cần padding hit area. Drawer: cờ + "USD" + chevron ≈ 68 x ~15 px; chân cao 54: vùng chạm có thể đủ nếu nút chiếm cả chiều cao chân. Chưa có dữ kiện.
- Focus: KHÔNG có dấu hiệu focus trong thiết kế (dùng toàn cục base.css). Thông tin chỉ dựa vào màu: không (cờ + chữ mã). Cờ chỉ là trang trí, chữ mã nói lên nội dung.
- Khi nút chỉ có cờ (cờ BẬT, chữ tiền tệ tắt?): không có chữ, cần nhãn truy cập. Không có ảnh trạng thái này.

## 11. Rủi ro hiệu năng từ thiết kế
- Cờ: mỗi nước là một ảnh từ CDN (nhỏ); danh sách nhiều nước (hơn 100 trong Markets lớn) nạp hết cờ khi mở/render sẽ nặng: chưa biết thiết kế có hiện cờ trong danh sách (Q5).
- Form localization render ở 2 vị trí (header + drawer) nhân đôi DOM và danh sách nước nếu render đầy đủ ở cả hai (đếm node).
- Header sticky/trong suốt: không có blur/backdrop-filter thấy được ở bộ chọn.
- Không nạp muộn nếu danh sách render sẵn trong HTML; chú ý xê dịch bố cục khi cờ/chữ chưa tải (width/height cờ cố định).

## 12. Chưa ánh xạ / Câu hỏi cho designer
Mỗi câu có mặc định là sự thật gần nhất.
1. Cờ tròn hay chữ nhật bo? Ảnh header trông bo nhẹ hoặc tròn ~20 px, ảnh drawer chữ nhật 20x15. Mặc định: header và drawer cùng một kiểu, chữ nhật 20x15 bo nhẹ (theo ảnh drawer, rõ hơn); hỏi lại vì `site-header.md` ghi "cờ tròn".
2. Header mobile có hiện bộ chọn không? Mặc định: không hiện ở header mobile, chỉ ở chân drawer.
3. Chân drawer hiển thị "USD" (không có "$"); header hiển thị "VND ₫" (có "₫"). Hai vị trí khác định dạng có chủ ý không? Mặc định: cùng định dạng "mã + ký hiệu" ở cả hai (khớp header, và ký hiệu theo Markets); nếu designer xác nhận drawer chỉ mã thì bỏ ký hiệu ở drawer.
4. Language selector: BẬT nhưng không thấy ở header. Hiển thị ra sao (chữ "EN"/tên ngôn ngữ, chung nút với quốc gia, riêng nút)? Hiện khi chỉ có một ngôn ngữ không? Mặc định: không có phần tử riêng trong header (ảnh không thấy); nếu chỉ một ngôn ngữ thì ẩn.
5. Trạng thái mở: danh sách dạng gì (dropdown dưới nút, panel, modal), có ô tìm kiếm, cuộn, cờ trong từng dòng, tên nước + mã tiền tệ từng dòng, đánh dấu mục đang chọn, nút "Update"? Tên nước dài xử lý ra sao (cắt, xuống dòng)? Mặc định: không có ảnh nên KHÔNG đặc tả; cần mockup trước task style. Giả định tạm không có ô tìm kiếm.
6. Chỉ một thị trường/ngôn ngữ: ẩn cả cụm và vạch ngăn (không có ảnh)? Mặc định: ẩn cả cụm và vạch.
7. Drawer: cờ/tên nước/ngôn ngữ dùng chung các toggle của header hay có setting riêng? Mặc định: dùng chung toggle "Show country/region selector", "Show country flag", "Show country name", "Show language selector" của header.
8. Chevron: dùng `assets/chevron-down-small.svg` hay vẽ mới? Kích thước ~8-10 px, xoay 180° khi mở? Mặc định: `chevron-down-small.svg`, xoay khi mở.
9. Vạch ngăn dọc: chiều cao, màu cố định (trắng alpha 0,31) hay theo scheme, có ở trạng thái header không trong suốt? Mặc định: 1 px, màu chữ header alpha ≈ 0,3, cao bằng icon; trang trí (`aria-hidden`).
10. Header không trong suốt: màu chữ/vạch lấy từ scheme header nào? Mặc định: `--stf-scheme-text` của `header_color_scheme`.
11. Tương phản chữ "VND ₫" trắng trên ảnh hero = 3,42 (trượt 4,5). Mặc định: thiết kế giữ nguyên, ghi nhận lệch và để merchant chọn màu "Transparent header > Text" hoặc dùng overlay ảnh (không có trong thiết kế).
12. Vùng chạm: nút bộ chọn header cao bao nhiêu (chữ ~13 px)? Mặc định: padding để đủ ≥ 24x24, hướng tới 44 px cao.
13. Cao chân drawer 54 hay 57 (hai ảnh lệch do scale)? Mặc định: 56 px (`--stf-size-56`, nằm giữa hai số đo; cần xác nhận).
14. Khi "Show country flag" tắt và "Show country name" tắt: nút chỉ còn mã tiền tệ; khi tắt cả hai quốc gia + tiền tệ ẩn? Mặc định: nút hiện mã tiền tệ + chevron, luôn có chữ.
