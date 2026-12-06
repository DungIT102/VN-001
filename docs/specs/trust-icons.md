# Block Spec: trust-icons (PRD-12a)

Nguồn: ẢNH PNG ngoài repo, `C:\Users\Le Dung\Desktop\Sources\` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-12-06. Spec chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Cách đo: đọc pixel từ chính file PNG bằng canvas trong Chromium (Playwright trong `tools/`); hex là giá trị pixel thật của ảnh (không phải token). Mọi số px là px ẢNH, "đo trên ảnh". Ảnh giao diện đều chụp TRONG theme editor (khung preview có thanh editor bên trái và khung được thu nhỏ), nên GIẢ ĐỊNH 1 px ảnh = 1 CSS px và số đo kém tin cậy (±2 px). Quy rem: 1rem = 16px.

Ảnh đã đọc (kích thước WxH):
| Ảnh | WxH | Nội dung |
|---|---|---|
| `Footer group.png` | 276x137 (hiển thị) | cây editor "Footer group": Add section, Trust icons, Footer |
| `Footer-Trust icons_01.png` | 1596x725 | editor, section Trust icons chọn, 4 cột, phần Footer phía dưới |
| `Footer-Trust icons_02.png` | 297x277 (hiển thị) | cây editor: Trust icons > Add Item (4/4), 4 Item |
| `Footer-Trust icons_01.1_setting.png` | 295x262 | panel setting của SECTION (bị cắt đáy) |
| `Footer-Trust icons_03__Items-setting.png` | 1877x892 | editor + panel setting của block Item (đầy đủ) |
| `FOOTER_01.png` (bối cảnh) | 1608x489 | phần Footer bên dưới, block Newsletter đang chọn |

## 1. Tổng quan
- Tên: trust-icons. Một dải ngang gồm 4 mục "tin cậy" (Item) cạnh nhau: tiêu đề + mô tả ngắn, căn giữa; có ô để đặt icon (icon có sẵn hoặc ảnh tùy chọn) nhưng trong cả 4 ảnh Icon = "None" nên KHÔNG có ảnh nào cho thấy icon hiển thị ra sao.
- Nơi dùng: Footer group (`sections/footer-group.json`, mới), vị trí ĐẦU group, nằm TRÊN section "Footer" (`Footer group.png`: Add section → Trust icons → Footer). Template: không áp dụng (group toàn site). `layout/theme.liquid` chưa render footer group (`docs/codebase-map.md` mục 0, "Thiếu: footer group").
- Cấu trúc editor: section "Trust icons" > nút "Add Item (4/4)" (xám, hết chỗ thêm: giới hạn 4 Item) > 4 block "Item – <heading>": Worldwide delivery, Fast shipping, Customer service, Secure payment (`_02.png`). Tên hiển thị của block lấy từ Heading.
- Thiếu so với đầu vào chuẩn: KHÔNG có frame mobile; KHÔNG có ảnh có icon; không có hover/focus; không có trạng thái rỗng. Xem mục 12.

## 2. Cây cấu trúc
Section Trust icons (nền một color scheme, chọn ở setting section) chứa 1 đến 4 Item, từng Item là một cột. Từ trên xuống trong mỗi Item (căn giữa ngang):
1. (Icon / ảnh tùy chọn) — KHÔNG thấy trong ảnh; vị trí so với tiêu đề (trên / dưới / bên trái) KHÔNG xác định (Q1). Setting Item có Icon, Custom icon, Icon width, Mobile icon width.
2. Heading: chữ in hoa, đậm vừa, trắng. Nội dung gõ vào là "Worldwide delivery" (chữ thường hỗn hợp) nhưng hiển thị "WORLDWIDE DELIVERY": in hoa do CSS/preset, không phải do nội dung.
3. Content (mô tả): chữ in hoa, regular, xám nhạt, tối đa 2 dòng trong ảnh. Nội dung gõ "Receive your order anywhere in the world." hiển thị in hoa.
- Giữa các cột có đường kẻ đứng 1 px. Không có tiêu đề section, không có nút, không có liên kết trong ảnh; panel Item KHÔNG có field Link.

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Dải là nội dung phụ trợ (không phải landmark chính; có thể là danh sách `<ul>` gồm 4 mục `<li>`, vì là tập hợp các mục ngang hàng); nằm trong vùng footer (`contentinfo` của layout, nếu footer group nằm trong `<footer>`).
- Heading của Item: chữ ngắn dạng nhãn, mức heading chưa quyết (Q5). Icon trang trí: ẩn với trình đọc màn hình nếu heading đã mô tả (Q6). Không có tương tác nên không có nút/liên kết.

## 3. Bố cục và responsive
Đo trên ảnh `_01.png` (1596x725; vùng preview từ x=296 đến 1589, tức ~1293 px rộng):
- Desktop: 4 cột bằng nhau, full-bleed (tràn hết vùng preview, không thấy lề ngoài), mỗi cột ~322 px (ranh giới cột x=618, 942, 1267; các cột 322/323/324/321 px). Đường kẻ đứng 1 px #333333 giữa các cột (3 đường), KHÔNG có đường kẻ ở mép trái/phải ngoài.
- Chiều cao dải: ~191 px (y=81 đến 272 trong `_01.png`); `_03.png` đo ~193 px (y=243 đến 436). Nội dung có chiều cao ~108 px (heading + mô tả 2 dòng) nên đệm trên ≈ đệm dưới ≈ 64-68 px (heading cap-top y=147, dòng mô tả cuối kết thúc y≈204, đáy y=272).
- Nhịp dọc trong một cột (đo `_01.png` cột 1): heading cao chữ in hoa ~9-10 px (ước font ~13px); từ đáy heading (y=156) đến đỉnh dòng mô tả 1 (y≈178) ≈ 22 px; hai dòng mô tả cách nhau (pitch) ≈ 17 px; chữ mô tả cao ~9 px.
- Căn: heading và mô tả căn GIỮA ngang trong cột và gần giữa dọc. Đệm ngang trong cột không đo được (mô tả xuống dòng ở ~265 px rộng trên cột 322 px, tức lề trong ≥ ~28 px mỗi bên; ước lượng).
- Đường kẻ ngang 1 px #333333 ở đáy dải (y≈436 trong `_03.png`, y=33 trong `FOOTER_01.png`) ngăn dải với Footer; trong `_03.png` có thêm một đường 1 px #333333 ở ĐỈNH dải (y=242), chưa biết có phải viền trên của section hay lớp biên của editor (Q8).
- Nội dung dài/ngắn: ảnh chỉ có mô tả 1-2 dòng (31-45 ký tự/dòng); khi mô tả dài hơn hay Item cao không đều: chưa xác định (Q4). Số Item: 4 (tối đa 4 theo "Add Item (4/4)"); số Item thấp hơn (1-3): cột chia lại hay giữ độ rộng 1/4: chưa xác định (Q3).
- Mobile: KHÔNG có ảnh. Chỉ biết Item có setting "Mobile icon width" = 20 px (nhỏ hơn desktop 24 px) nên có phiên bản mobile của icon. Số cột mobile, kẻ phân cách, điểm gãy: chưa xác định (Q2).
- Phần co giãn so với cố định: các cột chia đều; độ rộng icon 20/24 px cố định theo setting; điểm gãy không có dữ kiện (base.css có `--stf-breakpoint-sm` 768px, `--stf-breakpoint-md` 1024px: chỉ tham chiếu).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`) và `config/settings_data.json` (4 scheme: scheme-1 trắng, scheme-2 #111111, scheme-3 #785c43, scheme-4 #352323). Cột "tầng" là gợi ý, chưa quyết.

| Thuộc tính | Giá trị đo từ ảnh | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền dải | #1c1c1c (pixel thật; trùng nền Footer bên dưới) | CHƯA ÁNH XẠ | động theo setting instance (color scheme) | Scheme được chọn trong editor là ô tối thứ 2; `--stf-scheme-bg` scheme-2 = #111111, KHÔNG bằng #1c1c1c. Xem Q7 |
| Chữ heading | #ffffff | `--stf-scheme-text` (scheme-2/3/4 = #ffffff) | động theo scheme | khớp |
| Chữ mô tả | #a4a4a4 (pixel đặc nhất) = trắng 60% trên #1c1c1c (255x0.6 + 28x0.4 = 164 = 0xa4) | `--stf-scheme-text-secondary` = rgba(255,255,255,0.8) → #d2d2d2 trên #1c1c1c: KHÔNG khớp | động theo scheme | độ mờ 0.6 không có token (chỉ có 0.8): CHƯA ÁNH XẠ |
| Đường kẻ đứng/ngang | #333333 = trắng 10% trên #1c1c1c | `--stf-scheme-border` (scheme-2: rgba(255,255,255,0.1)) + `--stf-border-thin` | tĩnh | khớp đúng giá trị tính được |
| Đệm trên/dưới dải | ~64-68 px | `--stf-space-64` (4rem) xấp xỉ | tĩnh | ước lượng, không làm tròn: designer chốt |
| Khoảng heading → mô tả | ~22 px giữa mép chữ (tâm-tâm ~31 px) | xấp xỉ `--stf-space-24`/`--stf-space-16`+line-height | tĩnh | không đủ dữ kiện; CHƯA ÁNH XẠ |
| Cỡ chữ heading | cao chữ in hoa ~9-10 px → ước ~13px | `--stf-fs-md` (mobile 12 / desktop 13) hoặc `--stf-fs-sm` (12) | tĩnh (preset) | preset chữ chưa xác định; có setting "Heading style: Heading / Subheading" (mục 9) |
| Cỡ chữ mô tả | cao chữ ~9 px → ước ~12-13px; pitch dòng ~17 px | `--stf-fs-sm`/`--stf-fs-md`; line-height `--stf-lh-sm` (18) hoặc `--stf-lh-xs` (16): 17 không khớp cả hai | tĩnh (preset) | CHƯA ÁNH XẠ chính xác |
| Letter-spacing (cả hai) | rộng nhìn thấy (chữ in hoa giãn) | `--stf-ls-wider-*` (token-map #55-64) chưa xác định bậc | tĩnh | không đo được |
| Trọng lượng chữ | heading đậm vừa (medium/semibold), mô tả regular | `--stf-fw-medium`/`--stf-fw-semibold`, `--stf-fw-regular` | tĩnh (preset) | chỉ từ mắt |
| In hoa | heading + mô tả hiển thị in hoa dù nội dung gõ thường | setting `type_heading_uppercase`, `type_body_uppercase`, `type_subheading_uppercase` đều mặc định FALSE | tĩnh/động | chưa rõ cái nào áp dụng (Q9) |
| Độ rộng icon desktop / mobile | 24 px / 20 px (setting mặc định thấy ở panel) | `--stf-size-24` / `--stf-size-20` | động theo setting block | khớp token-map #11-12 |
| Màu icon | KHÔNG có (chưa có icon hiển thị) | `--stf-scheme-text` (suy đoán, chưa thấy) | | Q1 |
| Bo góc / đổ bóng | không có | N/A | | cột và dải vuông góc, không bóng |
| Focus ring | không có trong thiết kế (cũng không có phần tử tương tác) | `:focus-visible` toàn cục base.css | | chỉ áp dụng nếu Item có liên kết (Q10) |

Setting toàn cục liên quan trong `docs/design-system/theme-settings.csv` (đọc theo dòng tiêu đề; cột `bien_css` có `#NAME?` nên bỏ qua): `color_schemes` (dòng 17), `icon_thickness`, `icon_sharpness` (Biến CSS: độ dày/góc nét icon), `page_width` (1410), `type_heading_*`, `type_body_*`, `type_subheading_*`, `theme_style` (preset chữ 1-4).

## 5. Trạng thái
| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Default, 4 Item có heading + mô tả, không icon | Có (`_01`, `_03`) | |
| Default, Item CÓ icon (icon có sẵn / ảnh tùy chọn) | KHÔNG | Icon = "None" ở cả 4 Item (Q1) |
| Link / hover / focus-visible / active | KHÔNG | Item không có field Link; không có dấu hiệu tương tác trong ảnh (Q10) |
| Rỗng (không có Item) | KHÔNG | không có ảnh; dải còn hiện hay ẩn: chưa xác định (Q3) |
| Item thiếu heading hoặc thiếu mô tả | KHÔNG | cả hai đều có trong 4 Item (Q4) |
| Item thiếu icon/ảnh | CÓ MỘT PHẦN | cả 4 Item hiện không icon là trạng thái "None" (không khoảng trống rõ ràng cho icon); chưa biết layout khi có icon |
| Item ẩn (con mắt, editor) | Có trong editor | `_02.png`: biểu tượng mắt/ thùng rác của editor trên Item đang rê chuột; không phải thiết kế khách |
| Loading / lỗi | KHÔNG áp dụng | nội dung tĩnh |
| Mobile | KHÔNG | Q2 |
| Forced-colors / reduced-motion | KHÔNG | không có chuyển động trong ảnh |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG có dữ kiện chuyển động nào (hover, hiện khi cuộn, vào/ra). Setting toàn cục `animations_reveal_on_scroll` ("Chưa nối") chưa rõ có áp dụng. Không gắn cờ layout (không có dữ kiện).

## 7. Tài nguyên
- Icon: setting "Icon" (select, mặc định "None") là danh sách icon có sẵn; ảnh KHÔNG mở dropdown nên KHÔNG biết danh sách lựa chọn (Q1). Đối chiếu `assets/` (SVG inline qua snippet `icon`, `codebase-map.md` dòng 74): có sẵn `delivery.svg`, `gift-box.svg`, `help.svg`, `info.svg`, `check-tick-or-done.svg`, `home.svg`, `location.svg`, `email.svg`,… Không có file nào tên theo "secure payment/fast shipping/customer service" rõ ràng (`delivery.svg` hợp "worldwide/fast shipping"); danh sách icon của thiết kế chưa biết nên KHÔNG liệt kê bảng xuất icon (chưa có thiết kế icon).
- Custom icon (image_picker): gợi ý trong panel "128 x 128px .png or .svg recommended. Replaces default icon." Tức ảnh do merchant tải lên, nếu có sẽ THAY icon có sẵn. Tỉ lệ 1:1.
- Không có ảnh nền, không ứng viên LCP (dải nằm cuối trang, chữ).
- Font: chữ sans in hoa, hai trọng lượng (medium/semibold + regular). Họ chữ theo theme (body `dm_sans_n4`, heading `instrument_sans_n5` mặc định trong theme-settings.csv): chưa xác nhận thiết kế dùng font nào.

## 8. Nội dung và i18n
Chuỗi mẫu (nội dung merchant, không phải chuỗi giao diện; nhập thường, hiển thị in hoa):
1. Worldwide delivery / Receive your order anywhere in the world.
2. Fast shipping / Super fast shipping in 48 hours.
3. Customer service / We are available from Monday to Friday to answer your questions.
4. Secure payment / Your payment information is processed securely.
- Độ dài hợp lý từ ảnh: heading 13-18 ký tự một dòng; mô tả 38-70 ký tự, tối đa 2 dòng trong cột ~322 px.
- Chuỗi giao diện cần dịch (suy từ editor, không có chữ trong ảnh khách): tên section/block ("Trust icons", "Item") và nhãn setting (xem mục 9); nếu Item được đọc như danh sách thì nhãn truy cập của danh sách (Q6).
- Heading và Content là trường văn bản có định dạng (toolbar: bold, italic, link, nút AI) và có biểu tượng cơ sở dữ liệu (nguồn động/metafield) ở cạnh nhãn.
- RTL: không có dữ kiện; vì căn giữa nên ít ảnh hưởng; vị trí icon (Q1) có thể cần đảo.

## 9. Setting đề xuất cho merchant (dữ kiện từ 2 ảnh setting; chưa quyết)
Đối chiếu với `theme-settings.csv`: "toàn cục có sẵn" = setting trùng nghĩa ở Theme settings.

### Setting section (`_01.1_setting.png`, 295x262, ảnh bị cắt đáy: có thể còn setting bên dưới "Heading style", KHÔNG biết, Q11)
| Nhãn nguyên văn | Kiểu (đoán) | Mặc định thấy | Toàn cục có sẵn trùng nghĩa |
|---|---|---|---|
| Color scheme (+ liên kết "Edit scheme") | color_scheme | ô tối thứ 2 (đen) được chọn; ảnh có 7 ô: trắng, đen, trong suốt (ca-rô), xám nhạt, vàng, olive tối, nâu | `color_schemes` (dòng 17), cùng kiểu như `drawer_color_scheme`/`modal_color_scheme`. Local `settings_data.json` chỉ có 4 scheme, ảnh hiện 7 (Q7) |
| Heading style (nút phân đoạn: "Heading" / "Subheading") | select (2 lựa chọn) | "Heading" | KHÔNG có setting riêng "heading style" nào; có nhóm `type_subheading_*` (font/size/weight/uppercase/letter spacing), `type_heading_*`. Ý nghĩa của hai lựa chọn: preset chữ heading hay subheading cho tiêu đề Item (suy luận; Q9) |

### Setting block Item (`_03__Items-setting.png`, đầy đủ, kết thúc bằng "Remove block")
| Nhãn nguyên văn | Kiểu (đoán) | Mặc định thấy | Toàn cục có sẵn trùng nghĩa |
|---|---|---|---|
| Icon | select | None (các lựa chọn khác không thấy) | không có (không có "icon set" toàn cục; có `icon_thickness`/`icon_sharpness` chỉ cho nét icon) |
| Custom icon (hint: "128 x 128px .png or .svg recommended. Replaces default icon."; có nút "Select" + biểu tượng nguồn động) | image_picker | rỗng | không có |
| Icon width | range, đơn vị px | 24 | không có (`--stf-icon-size` mặc định `--stf-size-20` ở base.css, chỉ là biến CSS; không là setting) |
| Mobile icon width | range, đơn vị px | 20 | không có |
| Heading (toolbar B/I/link/AI + biểu tượng nguồn động) | inline_richtext (đoán; toolbar chỉ B, I, link) | "Worldwide delivery" | không có |
| Content (cùng toolbar) | inline_richtext hoặc richtext (đoán: hộp một dòng) | "Receive your order anywhere in the world." | không có |
- Min/max/bước của hai range: KHÔNG đọc được (thanh trượt; ước từ vị trí thumb: 20 → 24 cách ~7 px nên bước nhỏ, giá trị tối thiểu có vẻ ≥ 10-16 px, tối đa có thể 48-64 px: không chắc, Q12). Lưu ý `CLAUDE.md` §13: range phải có ≥ 3 bước.
- KHÔNG có field Link/URL trong Item. Giới hạn 4 Item (nút Add Item hiện "4/4" khi đủ).
- Cố định theo ảnh: dải 4 cột chia đều, kẻ #333333 (white 10%), chữ in hoa, căn giữa.

## 10. Kiểm tra a11y từ thiết kế
Tỉ lệ tính bằng Node theo công thức WCAG 2.x. Ngưỡng: chữ nhỏ 4.5, chữ lớn/UI 3. Chữ ~12-13px là chữ nhỏ (4.5).
| Cặp | Hex đo | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|---|
| Heading / nền dải (ảnh) | #ffffff / #1c1c1c | 17.04 | 4.5 | Đạt |
| Mô tả / nền dải (ảnh) | #a4a4a4 / #1c1c1c | 6.84 | 4.5 | Đạt |
| Đường kẻ / nền (ảnh) | #333333 / #1c1c1c | 1.35 | trang trí (không mang thông tin) | Không áp dụng |
| Tham khảo theo token scheme-2: `--stf-scheme-text` / bg | #ffffff / #111111 | 18.88 | 4.5 | Đạt |
| Tham khảo: `--stf-scheme-text-secondary` (0.8) / bg scheme-2 | #cfcfcf / #111111 | 12.12 | 4.5 | Đạt |
| Tham khảo: mô tả mờ 0.6 / scheme-2 | #a0a0a0 / #111111 | 7.22 | 4.5 | Đạt |
| Tham khảo scheme-3 (#785c43): chữ trắng | #ffffff / #785c43 | 6.16 | 4.5 | Đạt |
| Tham khảo scheme-3: `text-secondary` 0.8 | #e4ded9 / #785c43 | 4.62 | 4.5 | Đạt (sát ngưỡng) |
| Tham khảo scheme-3: mô tả mờ 0.6 (nếu dùng độ mờ như ảnh) | #c9beb4 / #785c43 | 3.37 | 4.5 | TRƯỢT |
| Tham khảo scheme-4 (#352323): mô tả mờ 0.6 | #aea7a7 / #352323 | 6.27 | 4.5 | Đạt |
| Tham khảo scheme-1 (nền trắng): mô tả xám `text-secondary` | #646464 / #ffffff | 5.92 | 4.5 | Đạt |
| Icon / nền | không có icon trong ảnh | n/a | 3 | KHÔNG đo được (Q1) |
- Cặp trượt TRONG ảnh: 0. Cặp trượt có điều kiện: 1 (mô tả mờ 0.6 nếu merchant chọn scheme-3 nâu; chỉ xảy ra khi CSS dùng độ mờ 0.6 thay token `text-secondary`).
- Vùng chạm: Item không có phần tử tương tác trong ảnh, nên không áp dụng; nếu Item có liên kết (Q10) cả cột ~322x191 px lớn.
- Focus: thiết kế không có (không tương tác).
- Thông tin chỉ dựa vào màu: không. Chữ cỡ nhỏ (~12-13px) in hoa, giãn chữ: dễ đọc; zoom 200-400%: cột có thể xuống dòng nhiều (reflow 320px phụ thuộc layout mobile, Q2).

## 11. Rủi ro hiệu năng từ thiết kế
- Không ảnh/video lớn trong ảnh; Custom icon là ảnh 128x128 (hoặc SVG) nhỏ: rủi ro thấp; nằm cuối trang nên không LCP.
- Ảnh icon cần kích thước cố định (24/20 px) để tránh xê dịch bố cục.
- Chữ in hoa hai trọng lượng: dùng chung font toàn theme, không thêm font.
- Không blur/backdrop-filter/parallax.

## 12. Chưa ánh xạ / Câu hỏi mở

### Chưa ánh xạ (5)
1. Nền dải #1c1c1c (không khớp scheme-2 #111111 hay scheme nào local).
2. Độ mờ chữ mô tả 60% (#a4a4a4 trên #1c1c1c): token chỉ có `text-secondary` 80%.
3. Đệm dải ~64-68 px và khoảng heading → mô tả ~22 px: gần `--stf-space-64`, không khớp chắc.
4. Preset chữ heading/mô tả (cỡ ~13/~12-13 px, line-height ~17 px, letter-spacing, weight): chưa đối chiếu 4 preset; 17 px không khớp `--stf-lh-sm` (18) hay `--stf-lh-xs` (16).
5. Min/max/bước của Icon width và Mobile icon width.

### Câu hỏi cho designer / người dùng (mỗi câu kèm mặc định đề xuất)
1. Icon hiển thị thế nào khi có (icon có sẵn hoặc Custom icon)? Vị trí so với heading (trên heading, căn giữa?), màu icon, khoảng cách icon → heading, danh sách lựa chọn của "Icon" (select) gồm những icon nào? Mặc định: icon căn giữa phía trên heading, màu `--stf-scheme-text`, cách heading `--stf-space-16`; danh sách lấy từ icon SVG có sẵn trong `assets/`.
2. Layout mobile (không có ảnh): số cột (1, hay 2x2), có kẻ phân cách, đệm, cỡ chữ? Mặc định: 2 cột x 2 hàng, kẻ ngang/đứng 1 px `--stf-scheme-border`, đệm `--stf-space-32`.
3. Số Item tối đa 4: có bắt buộc đủ 4? Khi 1-3 Item cột chia đều toàn bề rộng hay giữ độ rộng 1/4? Khi 0 Item: ẩn cả dải? Mặc định: chia đều toàn bề rộng, ẩn dải khi 0 Item.
4. Mô tả/ heading dài hơn cột: xuống dòng, hay cắt? Item thiếu heading hoặc thiếu mô tả vẫn hiển thị? Các cột căn cao đều hay theo nội dung? Mặc định: xuống dòng, cột cao bằng nhau, Item thiếu trường nào thì bỏ trường đó.
5. Heading của Item là heading thật (mức nào) hay chữ nhãn? Mặc định: chữ nhãn (không thêm mức heading để khỏi chen vào dàn ý trang).
6. Icon có trang trí (ẩn khỏi trình đọc) hay có nhãn riêng? Mặc định: trang trí, `alt=""`/`aria-hidden`.
7. Nền dải #1c1c1c: là màu thật của scheme "đen" (ô thứ 2 trong ảnh) trên store của designer? Ảnh có 7 scheme, local `settings_data.json` chỉ có 4 (scheme-1..4 với nền #ffffff, #111111, #785c43, #352323). Cần nền #1c1c1c thêm scheme hay dùng scheme-2? Mặc định: dùng scheme-2 (#111111), designer xác nhận có chấp nhận lệch #1c1c1c → #111111.
8. Đường kẻ #333333 ở đỉnh dải (`_03.png` y=242) có thuộc thiết kế (viền trên của section) hay chỉ là biên của editor? Đáy dải có kẻ 1 px (chắc chắn, `FOOTER_01.png`). Mặc định: kẻ đáy (ngăn với Footer) và kẻ đứng giữa các cột, không kẻ đỉnh.
9. "Heading style: Heading / Subheading": nghĩa là dùng preset chữ heading hay subheading cho tiêu đề Item? Có áp dụng cho mô tả? In hoa do preset hay do setting `type_*_uppercase` toàn cục (đều mặc định FALSE)? Mặc định: Heading = preset heading cỡ nhỏ, Subheading = preset subheading; in hoa cố định trong CSS của dải.
10. Item có thể có liên kết (cả cột bấm được)? Panel Item hiện KHÔNG có field Link. Mặc định: không liên kết, Item chỉ là thông tin.
11. Panel setting section bị cắt đáy ở `_01.1_setting.png`: còn setting nào dưới "Heading style" (đệm trên/dưới, kẻ phân cách, căn chữ, ẩn trên mobile…)? Mặc định: không còn; nếu còn, người dùng gửi ảnh đầy đủ.
12. Min / max / bước của Icon width và Mobile icon width? Mặc định: 12-64 px, bước 4 (≥ 3 bước, theo quy tắc schema range).
13. Chuyển động (hiện khi cuộn theo `animations_reveal_on_scroll`)? Mặc định: không có chuyển động riêng.

## Ghi chú bối cảnh footer group (ngắn)
- Thứ tự trong group: Trust icons (trên) rồi Footer (dưới). Footer là section khác (PRD-12b), có block Newsletter, Links – Footer menu, Text – About (`_01.png`, `FOOTER_01.png`); KHÔNG spec ở đây.
- Cùng nền với Footer: dải trust icons #1c1c1c và Footer (đo `FOOTER_01.png`: x=20, y=300 thuộc Footer cũng #1c1c1c); cả hai là nền tối liền khối, ngăn bởi MỘT đường kẻ ngang 1 px #333333 (white 10%), KHÔNG có khoảng trống giữa hai section.
- Footer cũng chữ in hoa (NEWSLETTER, FOOTER MENU, ABOUT), cùng phong cách với trust icons; trong Footer lề nội dung trái ≈ 30-32 px so với mép preview, đường kẻ #333333 ngăn thân Footer với thanh dưới (bản quyền, tiền tệ, logo thanh toán).
- `layout/theme.liquid` chưa render footer group (`codebase-map.md`); `sections/` chưa có file footer nào.
