# Block Spec: countdown-timer (PRD-05c)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-12-01. Spec chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Cách đo (ước lượng): đọc pixel từ chính file PNG bằng canvas trong Chromium (Playwright trong `tools/`). Màu hex là giá trị pixel thật của ảnh (không phải token). Kích thước px là px ẢNH. Ảnh 1 là ảnh toàn khung không có thanh editor: GIẢ ĐỊNH 1 px ảnh = 1 CSS px (1904 ≈ 1920 trừ thanh cuộn). Ảnh 2 chụp trong theme editor (preview bị scale ~0.9, thanh editor hai bên): số đo ảnh 2 kém tin cậy, chỉ dùng cho panel setting. Quy rem: 1rem = 16px.

## 1. Tổng quan
- Tên: countdown-timer ("Countdown timer" trong cây editor). Thanh thông báo đếm ngược thời gian tới một ngày hết hạn, kèm heading và một nút/link.
- Loại: SECTION mới trong Header group (cùng nhóm `announcement-bar`, `site-header`). Trong ảnh 2, cây editor: "Header group" > "Countdown timer" (đang chọn, nằm TRÊN "Header") > "Header" > "Add Mega menu" / "Add section". Section KHÔNG có block con (không có "Add block" dưới nó, khác Slideshow). Dòng "Countdown timer" cũng xuất hiện ở cuối danh sách "Template" (ảnh 2, dưới "Testimonials"): section có thể thêm vào template trang chủ ngoài Header group (xem Q12).
- Ghi chú của chủ dự án (tên file ảnh 2): BỎ phần color scheme ở đầu panel; setting của section chỉ lấy từ "Heading" trở xuống. Ảnh 2 vẫn còn thấy phần đáy của bộ chọn scheme (4 ô "Aa", nút "Edit scheme") ở đầu panel: đó là phần bị loại, không đưa vào bảng setting.

### Nguồn ảnh
| Ảnh | Kích thước (px) | Nội dung | Độ tin cậy số đo |
|---|---|---|---|
| `Sources/Countdown timer.png` | 1904 x 150 | Thanh countdown (42 px trên cùng) + đoạn đầu Header phía dưới (nền ảnh hero), toàn khung, không editor | Cao (giả định DPR 1) |
| `Sources/Countdown timer-bỏ phần color schema ở trên đầu đi chỗ setting chỉ lấy từ heading trở xuống thôi.png` | 1898 x 906 | Theme editor: cây section trái, preview giữa (thanh + hero), panel setting phải ("Countdown timer") | Thấp cho số đo preview; panel đọc chữ tốt |

## 2. Cây cấu trúc
Một thanh ngang tràn khung, nền tối, chữ trắng, MỘT hàng chiều cao ~42 px, bố cục "Split" (ảnh 1 và preview ảnh 2). Từ trái sang phải (tọa độ x ảnh 1, rộng 1904):
1. Nhóm trái: Heading "END OF SEASON SOON" (chữ in hoa, trắng, độ đậm vừa/regular; x 27-168, rộng ~141 px) rồi Button style "Link" "LAST CHANCE" (chữ in hoa, trắng, có GẠCH CHÂN; x 194-283, rộng ~89 px). Khoảng cách Heading → nút ~26 px.
2. Nhóm phải: đồng hồ đếm ngược một dòng, x 1638-1874 (rộng ~236 px), gồm 4 cặp "số + nhãn" ngăn bởi dấu hai chấm: `99 DAYS : 01 HRS : 47 MIN : 46 SEC`.
   - Số (`99`, `01`, `47`, `46`): trắng, ĐẬM (bold), luôn 2 chữ số (có số 0 đứng đầu: "01").
   - Nhãn (`DAYS`, `HRS`, `MIN`, `SEC`): trắng, regular, in hoa, cùng cỡ với số; viết tắt cố định "HRS", "MIN", "SEC" (không phải HOURS/MINUTES/SECONDS).
   - Dấu ":" đậm, cách nhãn trước ~10 px và số sau ~10 px (gần đối xứng); số cách nhãn của nó ~4 px.
3. Lề trái ~27 px (heading bắt đầu x=27), lề phải ~30 px (nhóm timer kết thúc x=1874; pixel x=1903 là viền ảnh). Hai lề lệch nhau 3 px: không rõ có phải cùng giá trị (Q10).
- Không có icon, không có ảnh, không có nút đóng, không có nền riêng cho từng ô số (các số không có khung/ô/viền): đồng hồ là chữ thuần.
- Hai ảnh đồng nhất về cấu trúc. Trong ảnh 1 số là `99 DAYS : 01 HRS : 47 MIN : 46 SEC`, ảnh 2 là `99 : 01 : 48 : 58` (hai lần chụp khác thời điểm).
- Ngày hiển thị luôn `99` dù ngày hết hạn trong panel là 2030-07-03 12:00 (cách hôm chụp 2026-11/12 hơn 1.300 ngày): thanh cho thấy số ngày bị CHẶN ở 99 (suy luận từ ảnh; giờ/phút khớp thời gian còn lại tới 12:00 trong ngày: ~1 giờ 47 phút). Chưa có dữ kiện "giới hạn 99" là chủ ý hay giới hạn hiển thị 2 chữ số (Q4).

### Bố cục Center
Panel có setting "Layout" với hai lựa chọn "Center" và "Split"; ảnh chỉ cho thấy Split (đang chọn). Bố cục Center: KHÔNG có ảnh. Chỉ có thể nói Center khác Split (Q2).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Thanh là vùng thông báo (landmark `region` có tên truy cập, hay không phải landmark: chưa quyết); Heading là chữ đoạn hay heading thật: chưa quyết (richtext, xem mục 8). Nút "Last chance" là `<a>` (có Link). Đồng hồ là một nhóm giá trị thay đổi từng giây: có thể là phần tử `time`; nếu cập nhật giá trị mỗi giây thì không nên là live region (nguy cơ đọc liên tục): cần quyết (Q9).

## 3. Bố cục và responsive
- Chỉ có desktop (~1900 px). Mobile: KHÔNG có ảnh. Chưa biết: số dòng, xuống dòng, cỡ chữ, nhãn rút gọn, thứ tự heading/nút/timer, có ẩn nút hay timer (Q6).
- Thanh: full-bleed (tràn hết khung), chiều cao ~42 px (pixel nền #1C1C1C từ y=0 đến y=41 trong ảnh 1; ảnh 2 thanh cao 38 px sau scale ~0.9, khớp 42). Nội dung căn giữa dọc, nhóm trái dính lề trái, nhóm phải dính lề phải (Split). Container: heading cách mép 27 px chứ không theo container 1400 px (chưa xác nhận có container giới hạn): thanh ở 1904 px rộng chạy sát mép (Q10).
- Nội dung dài/ngắn: Heading là richtext nhiều dòng được (field có thanh công cụ B/I/link): ảnh chỉ có 1 dòng ngắn (18 ký tự). Heading dài hơn chỗ trống: chưa xác định (Q5).
- Chiều cao thanh khi không có heading hoặc không có nút hoặc timer ẩn: không có dữ kiện.
- Thanh nằm đầu trang, sát trên Header: không có khe hở giữa thanh và Header (pixel y=42 chuyển thẳng sang nền Header #BB7B67 trong ảnh 1, đó là nền ảnh hero trong suốt của Header).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (đọc theo dòng tiêu đề; cột `bien_codebase`, `gia_tri_codebase`) và `assets/base.css`. Cột `bien_css` của `docs/design-system/theme-settings.csv` có nhiều ô `#NAME?` (hỏng khi xuất từ Excel): ghi nhận, KHÔNG dùng cột đó để suy tên biến.

`config/settings_data.json` đang có 4 scheme: scheme-1 (nền #FFFFFF, chữ #111111), scheme-2 (nền #111111, chữ #FFFFFF), scheme-3 (nền #785C43, chữ #FFFFFF, `text_secondary` #FFFFFFCC), scheme-4 (nền #352323). Có setting toàn cục `header_color_scheme` (mặc định scheme-1) và `announcement_color_scheme` (mặc định scheme-3) trong `config/settings_schema.json` (dòng 445-452). KHÔNG có `countdown_color_scheme` (grep = 0 trong schema và settings_data).

| Thuộc tính | Giá trị đo từ ảnh (ước lượng) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền thanh | #1C1C1C (pixel thật, ảnh 1) | CHƯA ÁNH XẠ | động theo setting (scheme nối từ Theme settings Colors, theo FIX-SCHEME) | không khớp nền scheme nào: scheme-2 #111111 (gần nhất), scheme-3 #785C43. #1C1C1C chỉ trùng GIÁ TRỊ của `--stf-scheme-shadow` (scheme-1) nhưng khác nghĩa (Q1) |
| Chữ, gạch chân link, nhãn, số | #FFFFFF (pixel sáng nhất) | `--stf-scheme-text` (scheme-2/scheme-3 = #FFFFFF) | động theo scheme | khớp nếu thanh dùng scheme có chữ trắng |
| Chiều cao thanh | ~42 px | CHƯA ÁNH XẠ | tĩnh riêng block | gần `--stf-size-40` (2.5rem) và `--stf-size-44` (2.75rem), không bằng; không làm tròn |
| Lề trái / lề phải | ~27 / ~30 px | CHƯA ÁNH XẠ | tĩnh riêng block | gần `--stf-size-28` (1.75rem) / `--stf-size-32`; 27 và 30 không bằng token nào. Chưa biết có phải cùng giá trị (Q10) |
| Khoảng Heading → nút | ~26 px | CHƯA ÁNH XẠ | tĩnh riêng block | gần `--stf-size-24` / `--stf-size-28` |
| Khoảng quanh dấu ":" | ~10 px mỗi bên | `--stf-size-10` (0.625rem) | tĩnh riêng block | ước lượng, khớp số |
| Khoảng số → nhãn | ~4 px | `--stf-size-4` (0.25rem) | tĩnh riêng block | ước lượng; có thể chỉ là khoảng trắng của chữ |
| Cỡ chữ (heading, nút, số, nhãn) | chiều cao chữ hoa ~9-10 px → ước lượng 0.75-0.8125rem (cùng một cỡ cho cả 4 loại) | xấp xỉ `--stf-fs-sm` (0.75/0.75rem) hoặc `--stf-fs-md` (0.75/0.8125rem) | preset chữ (chưa xác định) | không khớp chắc chắn; chưa chọn preset 1-4 (Q8) |
| Độ đậm | số đậm (bold); heading, nhãn, nút regular/medium (mắt) | `--stf-fw-bold` (700), `--stf-fw-regular` (400) / `--stf-fw-medium` (500) | preset chữ | chỉ từ mắt; chưa đo weight thật |
| Chữ in hoa | tất cả chữ trong thanh in hoa | không có token (text-transform) | tĩnh | nội dung merchant nhập "End of season soon" (panel) hiện in hoa nên in hoa do CSS |
| Letter-spacing | không đo được (chữ nhỏ, 1x) | CHƯA ÁNH XẠ | | chưa biết có dùng `--stf-ls-wider-*` hay không (Q8) |
| Nút "Link" (gạch chân) | gạch chân chữ trắng, không nền, không viền | `--stf-scheme-text` | tĩnh | độ dày gạch chân ~1 px, khoảng cách tới chữ không đo được (hạ tầng chữ 13 px) |
| Nút "Outline" / "Solid" | KHÔNG có ảnh | không xác định | | chỉ thấy tên 2 lựa chọn trong panel (mục 5) |
| Bo góc / đổ bóng / viền | không có (thanh, nút Link) | N/A | | Outline/Solid có bo góc? không rõ |
| Thời lượng / easing | không có | `--stf-duration-base` (0.3s), `--stf-ease-out` (base.css; chưa có dòng token-map) | | ảnh tĩnh |
| Focus ring | không có trong thiết kế | `:focus-visible` toàn cục base.css | tĩnh toàn theme | |

Phần color scheme ở đầu panel đã bị loại theo ghi chú của chủ dự án: màu lấy từ Theme settings Colors (xem hàng đầu).

## 5. Setting trong ảnh panel (ảnh 2, panel phải, tiêu đề "Countdown timer")
Chỉ thấy tới "Connect with heading" (panel bị cắt ở đáy ảnh: có thể còn setting bên dưới, ví dụ lề/padding: chưa xác định, Q11). Phần đầu panel (bộ chọn color scheme + "Edit scheme") bị loại theo ghi chú. Biểu tượng "cơ sở dữ liệu" (nguồn động/metafield) hiện ở bên phải nhãn của Heading, Expiration date, Button Text, Button Link.

| Nhóm | Nhãn (nguyên văn) | Kiểu control (từ hình) | Giá trị đang hiển thị | Info nguyên văn | Ghi chú |
|---|---|---|---|---|---|
| (đầu) | Heading | Richtext (thanh công cụ: nút gợi ý AI/sparkle, Bold, Italic, Link) + ô nhập | "End of season soon" | không có | có icon nguồn động |
| (đầu) | Layout | Segmented 2 lựa chọn | "Center" / "Split"; đang chọn Split (nền trắng) | không có | mặc định thật không rõ: giá trị hiển thị có thể khác mặc định |
| Timer | (tiêu đề nhóm) "Timer" | Tiêu đề nhóm | | "Expiration date is calculated from the store primary timezone." (cụm "store primary timezone" là liên kết gạch chân) | |
| Timer | Expiration date | Text 1 dòng | "2030-07-03 12:00" | "Use the format YYYY-MM-DD HH:MM (hours and minutes are optional)" | có icon nguồn động |
| Timer | When timer expires... | Select | "Leave timer at zero" (các lựa chọn khác KHÔNG thấy) | không có | nhãn xuống 2 dòng |
| Timer | Show inline timer | Toggle | Bật | không có | ý nghĩa "inline" không giải thích (Q3) |
| Button | (tiêu đề nhóm) "Button" | Tiêu đề nhóm | | | |
| Button | Text | Text 1 dòng | "Last chance" | không có | icon nguồn động |
| Button | Link | Chọn URL (ô có icon, mũi tên ngoài) | "All Products" | không có | icon mở link ngoài + icon nguồn động ở nhãn |
| Button | Button style | Segmented 3 lựa chọn | "Outline" / "Solid" / "Link"; đang chọn Link | không có | khớp ảnh 1 (nút là chữ gạch chân) |
| Button | Connect with heading | Toggle | Bật | không có | ý nghĩa không giải thích (Q3); bị cắt ở đáy ảnh |

Đối chiếu `docs/design-system/theme-settings.csv`: không có dòng nào cho countdown (grep "countdown" = 0). Setting id, mặc định, kiểu của section này không có trong bảng: id đặt sau theo quy ước, mặc định cần chủ dự án xác nhận (không bịa).

## 6. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Đang đếm, bố cục Split, bật timer | Có (ảnh 1, 2) | số ngày chặn ở 99 |
| Bố cục Center | KHÔNG | chỉ có tên lựa chọn |
| Hết giờ ("Leave timer at zero") | Một phần: chỉ có TÊN lựa chọn trong select; KHÔNG có ảnh trạng thái `00 : 00 : 00 : 00` | các lựa chọn khác của "When timer expires..." không thấy |
| Hết giờ, lựa chọn khác (ẩn thanh, thay nội dung...) | KHÔNG | không thấy danh sách option |
| Chưa cấu hình ngày (Expiration date rỗng) | KHÔNG | |
| Ngày sai định dạng | KHÔNG | info chỉ nói "hours and minutes are optional" |
| Ngày trong quá khứ khi tải trang | KHÔNG | |
| Tắt "Show inline timer" | KHÔNG (không thấy ảnh) | không rõ hiện/ẩn cái gì |
| Tắt "Connect with heading" | KHÔNG | |
| Button style Outline / Solid | KHÔNG (chỉ Link có ảnh) | |
| Không có nút (Text/Link rỗng) | KHÔNG | |
| Không có heading | KHÔNG | |
| Hover / focus-visible / active của nút | KHÔNG | |
| Mobile | KHÔNG | |
| Đang tải / lỗi | KHÔNG | không cần với nội dung tĩnh; số đếm khi JS chưa chạy (trước tick đầu): chưa biết hiển thị gì |
| Reduced-motion / forced-colors | KHÔNG | |

## 7. Chuyển động
Ảnh tĩnh: KHÔNG cho thấy chuyển động. Chỉ biết gián tiếp: các số đếm thay đổi (giây giảm); hai ảnh có giây khác nhau. Kiểu cập nhật số (đổi tức thời / lật / mờ), độ trễ nhịp (1 s), hiệu ứng khi hết giờ, hiệu ứng vào/ra của thanh: không có dữ kiện. Chưa gắn cờ layout vì chưa biết thuộc tính animate; lưu ý khoảng chữ số có thể đổi bề rộng khi số đổi (chữ số không cùng độ rộng) gây dịch nhóm phải: chưa biết thiết kế dùng chữ số cùng độ rộng hay độ rộng cố định cho ô số (Q9).

## 8. Tài nguyên, nội dung và i18n
- Ảnh/icon: KHÔNG có ảnh, KHÔNG có icon trong thanh. Không có ứng viên LCP (chữ của thanh là văn bản). Không cần xuất SVG.
- Font/weight dùng: regular (heading, nhãn, nút) + bold (số): tối thiểu 2 weight, họ chữ sans theo theme (body `dm_sans_n4`, heading `instrument_sans_n5` mặc định trong `theme-settings.csv`; `settings_data.json` hiện heading `abril_fatface_n4`, body `dm_sans_n4`): thiết kế KHÔNG xác nhận dùng font nào cho thanh (ảnh trông là sans); chưa kiểm họ chữ (Q8).
- Nội dung merchant nhập: Heading (richtext, có B/I/link), Expiration date (text), Button Text, Button Link (URL), lựa chọn "When timer expires...".
- Chuỗi mẫu trong ảnh (nội dung merchant): Heading "End of season soon"; Button "Last chance"; Link "All Products".
- Chuỗi giao diện cần dịch (suy từ hình): nhãn đơn vị "DAYS", "HRS", "MIN", "SEC" (hiển thị in hoa, nguồn chữ gốc có thể thường); tên truy cập của đồng hồ/vùng thanh; nhãn setting và các lựa chọn của select/segmented; thông báo khi hết giờ (nếu có). Số ngày/giờ/phút/giây không có dạng số nhiều trong ảnh: "99 DAYS", "01 HRS" (kể cả "01 HRS", không có "01 HR"): không có biến thể số ít.
- Độ dài hợp lý (từ ảnh): heading ~18 ký tự, nút ~11 ký tự; nhóm timer cố định ~236 px.
- Múi giờ: panel nói "Expiration date is calculated from the store primary timezone." tức ngày hết hạn tính theo múi giờ chính của cửa hàng, không theo múi giờ người xem (đây là chữ trong ảnh, không phải suy luận). Cách hiển thị cho khách ở múi giờ khác: không có dữ kiện.
- RTL: không có dữ kiện (thứ tự số/nhãn/nhóm trái-phải khi RTL: chưa biết).

## 9. Setting đề xuất cho merchant (dữ kiện; chưa quyết)
- Có trong ảnh (xem mục 5): Heading, Layout (Center/Split), Expiration date, When timer expires..., Show inline timer, Button Text/Link/Button style, Connect with heading.
- Bị loại theo ghi chú: color scheme của section (màu từ Theme settings Colors).
- Không thấy trong ảnh (có thể nằm bên dưới panel hoặc không có): lề/padding, sticky, ẩn trên mobile, hành vi nút đóng, tự ẩn. Không có dữ kiện (Q11).
- Cố định theo ảnh: định dạng 4 cặp DAYS/HRS/MIN/SEC, số 2 chữ số, chữ in hoa, thanh full-bleed chiều cao ~42 px.

## 10. Kiểm tra a11y từ thiết kế
Tỉ lệ tính bằng Node theo công thức WCAG 2.x trên màu pixel thật và màu scheme của `settings_data.json`.
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ trắng #FFFFFF / nền thanh #1C1C1C | 17.04 | 4.5 (chữ nhỏ ~12-13 px) | Đạt |
| Gạch chân link trắng / nền #1C1C1C | 17.04 | 3 (UI) | Đạt |
| Tham khảo: #FFFFFF / scheme-2 #111111 | 18.88 | 4.5 | Đạt |
| Tham khảo: #FFFFFF / scheme-3 #785C43 | 6.16 | 4.5 | Đạt |
| Tham khảo: `text_secondary` scheme-3 #FFFFFFCC trên #785C43 (đã trộn) | 4.62 | 4.5 | Đạt sát ngưỡng (nếu nhãn dùng màu phụ; ảnh cho thấy nhãn trắng, không phụ) |
| Tham khảo: #FFFFFF / scheme-4 #352323 | 14.83 | 4.5 | Đạt |
- Cặp trượt: 0.
- Focus: thiết kế KHÔNG có dấu hiệu focus. Ring toàn cục base.css (2px `--stf-scheme-text`, offset 2px) trắng trên #1C1C1C = 17.04 nếu scheme chữ trắng.
- Vùng chạm (CSS px, giả định DPR 1): nút "LAST CHANCE" chữ cao ~10 px, rộng ~89 px; vùng chạm thật chưa biết: nếu chỉ bằng chữ thì dưới 24 px chiều cao (không đạt SC 2.5.8, trừ ngoại lệ khoảng cách); thanh cao 42 px cho phép vùng chạm đủ 24 và gần 44 (Q7). Heading có link (richtext có nút link) cũng cùng vấn đề.
- Thông tin chỉ dựa vào màu: không. Link "Last chance" có gạch chân (khác announcement-bar).
- Nội dung thay đổi theo thời gian: số đếm đổi mỗi giây không có điều khiển dừng. SC 2.2.2 (Pause, Stop, Hide) áp cho nội dung tự cập nhật hiển thị song song với nội dung khác hơn 5 giây, trừ khi là một phần của hoạt động thiết yếu hoặc đồng hồ đếm thời gian thật (ngoại lệ "essential"): chưa có dữ kiện thiết kế muốn cho dừng/ẩn (Q9). Đọc màn hình: không có dữ kiện live region.
- Reflow 320px: không có thiết kế mobile; ở 320 px gồm heading + nút + timer ~236 px rộng chưa biết xếp thế nào (Q6).
- Cỡ chữ ~12-13 px: nhỏ; cộng zoom 200% chưa kiểm.

## 11. Rủi ro hiệu năng từ thiết kế
- Cập nhật từng giây: có thể gây reflow nhỏ nếu bề rộng chữ số đổi (CLS/layout nhỏ ở nhóm phải); chiều cao thanh cố định 42 px nên không dịch trang.
- Thanh nằm trên cùng mọi trang (Header group): mọi lệch chiều cao dồn xuống toàn trang; chưa biết số dòng trên mobile (rủi ro CLS nếu xuống dòng sau khi JS chạy).
- Số hiển thị khi JS chưa chạy: có thể thấy giá trị thô/rỗng rồi nhảy (CLS/nhấp nháy): chưa biết thiết kế muốn render phía server hay giữ chỗ.
- Hai weight (regular, bold) của font chữ: rủi ro chỉ khi khác font toàn theme.
- Không có ảnh/video/blur/parallax.

## 12. Chưa ánh xạ / Câu hỏi cho designer

Chưa ánh xạ (5):
1. Nền thanh #1C1C1C (không khớp nền scheme-1..4; chỉ trùng giá trị `--stf-scheme-shadow` của scheme-1).
2. Chiều cao thanh ~42 px (không bằng `--stf-size-40`/`--stf-size-44`).
3. Lề ngang ~27 px (trái) và ~30 px (phải), và khoảng Heading → nút ~26 px (không bằng token).
4. Preset chữ cho heading, nút, số, nhãn (cỡ ~0.75-0.8125rem, bold cho số): chưa đối chiếu 4 preset; letter-spacing chưa đo.
5. Kiểu nút Outline và Solid (nền, viền, bo góc, kích thước): không có ảnh.

Cặp tương phản trượt: 0.

Điều KHÔNG có dữ kiện (không đoán): mobile; bố cục Center; hành vi hết giờ ngoài tên "Leave timer at zero" và danh sách option còn lại; trạng thái chưa cấu hình ngày; ẩn/hiện thanh theo thời điểm; cách xử lý ngày quá khứ; múi giờ người xem (chỉ biết ngày tính theo múi giờ chính của cửa hàng); hover/focus; chuyển động của số; nút Outline/Solid; setting dưới "Connect with heading".

Câu hỏi (mỗi câu có mặc định đề xuất, là sự thật gần nhất của ảnh, không phải giải pháp):
1. Nền #1C1C1C của thanh là scheme nào (scheme-2 là #111111, scheme-3 #785C43)? Mặc định: thanh dùng scheme có chữ trắng; hex #1C1C1C trong ảnh là màu cũ trước khi nối scheme; không thêm token mới.
2. Bố cục Center trông thế nào (heading, nút, timer cùng giữa một hàng hay xếp dọc; thứ tự)? Mặc định: một hàng, heading + nút + timer cách đều, căn giữa, cùng cỡ chữ như Split.
3. "Show inline timer" và "Connect with heading" nghĩa là gì? (inline = timer cùng hàng với heading, tắt thì timer xuống dưới? Connect = nút đi liền heading / cả heading bấm được?) Mặc định (theo ảnh): bật inline = timer cùng hàng; bật Connect = nút đứng sát heading ở nhóm trái (như ảnh 1).
4. Số ngày hiển thị chặn ở 99: chủ ý (giới hạn 2 chữ số) hay do ảnh chụp? Ngày > 99 thì sao (có thêm chữ số, hay mãi 99)? Mặc định: hiển thị tối đa 99 ngày, đúng ảnh.
5. Heading dài hơn chỗ trống (kể cả mobile): xuống dòng, cắt, hay thu cỡ chữ? Mặc định: xuống dòng, chiều cao thanh theo nội dung, không dưới 42 px.
6. Layout mobile: heading, nút, timer xếp thế nào (một hàng cuộn, hai hàng, ẩn nút hoặc nhãn DAYS/HRS...)? Mặc định: hai hàng (heading + nút / timer), giữ nhãn, căn giữa; nếu 320 px không vừa thì giảm khoảng cách trước khi bỏ nhãn.
7. Vùng chạm nút "Last chance" và link trong Heading: cao bằng thanh 42 px hay chỉ bằng chữ? Mặc định: padding dọc đủ để vùng chạm ≥ 24 px, khuyến nghị cao thanh.
8. Preset chữ và font (số bold, nhãn regular, hoa, letter-spacing)? Mặc định: một preset chữ nhỏ cho cả thanh; số bold; hoa do CSS; letter-spacing theo preset (không đo được).
9. Chuyển động và hỗ trợ: số cập nhật mỗi giây không hiệu ứng? Có cần tạm dừng/ẩn (SC 2.2.2)? Chữ số cùng độ rộng (tabular) để không dịch nhóm phải? Có đọc cho trình đọc màn hình không? Mặc định: cập nhật tức thời mỗi giây, không hiệu ứng, chữ số cùng độ rộng, không live region.
10. Lề ngang: 27 và 30 px là cùng một giá trị (container) hay hai giá trị khác nhau? Thanh có giới hạn rộng theo container 1400 px hay luôn sát mép? Mặc định: một lề ngang bằng nhau, sát mép như ảnh 1 (không giới hạn rộng).
11. Ngoài các setting thấy trong panel (cắt ở "Connect with heading"), còn setting nào bên dưới (lề, sticky, ẩn mobile, nút đóng)? Mặc định: không có thêm.
12. Section chỉ dùng trong Header group hay cũng thêm được vào template (ảnh 2 có dòng "Countdown timer" ở cuối "Template")? Mặc định: chỉ Header group (dòng trong Template là do editor hiển thị cùng loại section).
13. Hành vi hết giờ: ngoài "Leave timer at zero", các lựa chọn còn lại là gì (ẩn thanh, ẩn timer...)? Trạng thái `00 : 00 : 00 : 00` trông thế nào? Mặc định: giữ thanh, timer hiển thị `00` ở cả 4 ô.
14. Ngày rỗng hoặc sai định dạng hoặc đã qua khi tải trang: hiện gì? Mặc định: ngày rỗng thì không hiển thị timer; ngày đã qua thì áp dụng hành vi "When timer expires..." ngay.
15. Múi giờ: ngày tính theo múi giờ chính của cửa hàng (đúng chữ panel); khách ở múi giờ khác thấy cùng thời điểm tuyệt đối hết hạn (không đổi giờ)? Mặc định: đúng như chữ trong panel, mốc tuyệt đối tính theo múi giờ cửa hàng.
