# Block Spec: slideshow (PRD-11, slideshow đầu trang chủ)

Nguồn: ẢNH PNG + MÃ THAM KHẢO trong `Sources/` (KHÔNG dùng Figma, không có node-id, không gọi Figma MCP). Ngày lập: 2026-12-04 (lượt 1); BỔ SUNG lượt 2 cùng ngày (3 ảnh panel setting + `slideshow.liquid` ngoài repo ở `C:/Users/Le Dung/Desktop/Sources/`, đối chiếu Biên bản chốt PRD-02). Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.


### Tóm tắt lượt 2 (đọc trước)
- Ba ảnh setting cho thấy slideshow trong editor của một theme tham chiếu: slide LÀ BLOCK con của section (loại "Video" và "Image"), MỖI slide có block con riêng (Heading, Rich text, Button) và có một mục "Controls" (icon con mắt) cùng cấp các slide. Nghĩa là chữ/nút THEO SLIDE trong thiết kế setting, khác `slideshow.liquid` (một bộ chữ cho cả section). Mục 2 (cây block) và mục 9.
- Không ảnh nào có setting vị trí điều khiển (end/start/bottom); điều khiển nằm trong block "Controls" (không thấy panel của nó). Preview ở ảnh 05 cho thấy điều khiển NGANG góc đáy-PHẢI (3 vạch + pause), KHÁC cột dọc mép phải ở `slideshow_02.png` và khác `bottom` giữa của PRD-02: Q15.
- `C:/Users/Le Dung/Desktop/Sources/slideshow.liquid` GIỐNG HỆT từng byte `Sources/slideshow-01.liquid` trong repo (20489 B, `cmp` và `diff` không khác): không có thông tin mới ngoài lượt 1. Mục 9A ghi chi tiết logic.
- Đã đóng nhờ Biên bản chốt PRD-02: đĩa nền/kiểu nút, lặp vòng, vị trí và hướng điều khiển (mục "Đã quyết, không hỏi lại" ở mục 12).
- Số câu designer còn lại: 16 (mục 12, đánh số lại). Chưa ánh xạ: 9 mục (không đổi số).
- Ảnh 03 cho thấy header trong suốt đè lên slide trong editor tham chiếu, và có setting "Allow transparent header" ở cấp section.

Đã đọc:
- `Sources/slideshow_02.png` (1908x997): ảnh chụp MỘT slideshow desktop, chỉ vùng slideshow. 4 hàng pixel trên cùng (y 0-3) là trắng (viền ảnh chụp), slideshow chiếm y 4-996 ≈ 1908x993 (tỉ lệ ≈ 1,92:1). Không thấy header trong ảnh. Không có ảnh mobile, không có ảnh trạng thái nào khác.
- `Sources/slideshow-01.liquid` (718 dòng): mã tham khảo của chủ dự án, section "Hero Banner" (custom element `hero-banner`). Đọc để lấy cấu trúc, setting, hành vi, giá trị thô. KHÔNG phải code để chép.
- `Sources/Home page.png` (288x400): KHÔNG phải hình trang chủ mà là cây editor "Home page": Header group (Countdown timer đang chọn, Header), Overlay group (Cart drawer, Search drawer, Newsletter popup), mục "Template" chỉ có MỘT dòng "Slideshow" (có icon, KHÔNG có mũi tên mở rộng, khác Header/Cart drawer có mũi tên). Chỉ cho biết vị trí: Slideshow là section đầu (và duy nhất hiển thị) trong "Template", dưới các group. Không cho biết header có trong suốt hay không.
- `C:/Users/Le Dung/Desktop/Sources/slideshow_03_setting.png` (1912x493, ngoài repo): chụp editor: trái cây "Home page", giữa preview, phải panel SECTION "Slideshow". Cây cho thấy Template > Slideshow (đang chọn) > Add block, Image, Image. Preview: ảnh minh họa phẳng (mặt trời, chim, núi) phủ kín, header TRONG SUỐT đè lên ảnh (MENU, DEV-SOMEHOW, VND, icon tài khoản/tìm kiếm/giỏ).
- `slideshow_04_setting.png` (1906x832): panel BLOCK "Video" (slide loại video); cây mở rộng: Slideshow > Add block, Video (> Add block, Heading – Slide), Image, Image, Controls (icon con mắt).
- `slideshow_05_setting.png` (1906x999): panel BLOCK "Image" (slide loại ảnh); cây mở rộng cả ba slide và block con (xem mục 2). Preview: khung xám-lục (ảnh chưa chọn) và điều khiển góc đáy-phải.
- `C:/Users/Le Dung/Desktop/Sources/slideshow.liquid` (20489 B): `cmp` với `Sources/slideshow-01.liquid` trong repo: GIỐNG HỆT. Mọi mô tả mã ở các mục dưới đã bao gồm file này. Người dùng chỉ định là tham khảo hướng tiếp cận và logic, không chép.
- Lưu ý ba ảnh setting là của editor một theme tham chiếu (cây template còn Featured product list, Featured links, Dynamic grid, Hot spots, Products with image, Reading text, Testimonials: không có trong repo, không thuộc block này). Panel có thể còn setting bên dưới phần ảnh cắt (ảnh 03 cắt ở "Background"; ảnh 05 thanh cuộn cho thấy phần trên chưa hiện, nên không biết ảnh 05 có "Color scheme" ở đầu như ảnh 04 hay không).

Cách đo: đọc pixel PNG bằng canvas Chromium; script ở scratchpad `C:\Users\LEDUNG~1\AppData\Local\Temp\claude\s\374209483446\scratchpad\ss\m.cjs` (bbox chữ/nút), `c.cjs` (tương phản WCAG), `crop.cjs` (phóng ảnh). Đơn vị "px ảnh", coi 1:1 = CSS px (GIẢ ĐỊNH: ảnh có thể đã bị scale, xem Q2). Chữ nhỏ có răng cưa nên cỡ chữ suy từ chiều cao chữ hoa (DM Sans cap ≈ 0,7 em) là ƯỚC LƯỢNG.

`ls -l docs/design-system/`: chỉ có `token-map.csv` và `theme-settings.csv` (2026-11-29), KHÔNG có `.xlsx` nên không có chuyện xlsx mới hơn csv. Lưu ý đã biết: cột "khai_bao_o" của token-map lệch số dòng so với `assets/base.css` hiện tại (ví dụ `--stf-fs-5xl` map ghi :269, thực tế :219); tên biến vẫn khớp.

## 1. Tổng quan
- Tên: slideshow (hero banner). Một khối ảnh nền toàn chiều rộng, nhiều slide chuyển qua lại, chữ + nút CĂN GIỮA phủ lên ảnh, cụm điều khiển DỌC ở mép phải.
- Nơi dùng: trang chủ (`templates/index.json`), vị trí đầu trang, ngay dưới header (`Home page.png`). Header có thể trong suốt đè lên: đã có hợp đồng ở phía header, xem mục "Có sẵn trong repo".
- Ảnh tham chiếu: `Sources/slideshow_02.png`, `Sources/Home page.png`; mã tham khảo `Sources/slideshow-01.liquid`.
- Ảnh cho thấy 3 slide (cột điều khiển có 2 chấm nhỏ + 1 thanh dài; thanh dài đứng SAU hai chấm nên slide hiện tại là slide thứ 3: ước lượng). Slide đang hiện: ba người mẫu mặc váy trắng ngồi trên bậc thang đá, nền cỏ xanh góc phải dưới. Không biết nội dung 2 slide còn lại và chúng có chữ/nút riêng hay không (Q1).

## 2. Cây cấu trúc (từ ảnh, theo thứ tự đọc)
Vùng slideshow 1908x993, ảnh phủ kín (cover), chữ trắng trung tâm, cột điều khiển phải.
1. **Ảnh nền slide** (ảnh nhiếp ảnh, phủ kín khung; trong ảnh có vẻ đã có lớp tối nhẹ: Q5).
2. **Tiêu đề** "MADE FOR OCCASIONS": in hoa, 1 dòng, căn giữa, x 727-1179 (rộng 452), y 436-463 (cao chữ hoa ≈ 28), nét mảnh (regular hoặc light), sans, màu trắng (#FFFFFF).
3. **Mô tả** "Discover polished pieces for every occasion, from everyday plans to special moments.": chữ thường, 1 dòng, căn giữa, x 689-1213 (rộng 524), cao chữ hoa ≈ 9-10, trắng. Khoảng cách dọc tiêu đề (đáy chữ hoa y 463) → mô tả (đỉnh chữ hoa y 495) = 32.
4. **Nút** "SHOP OCCASION DRESSES": hình chữ nhật góc vuông, nền trắng đặc (#FFFFFF), chữ in hoa nhỏ (cao chữ hoa ≈ 8, ≈ 11-12 px) màu tối ≈ #1A1A21 (điểm tối nhất đo được 26,26,33), regular, căn giữa. Hộp x 840-1065 (226 rộng) y 530-577 (48 cao). Chữ x 879-1027: padding ngang ≈ 38-39 mỗi bên (ước lượng, răng cưa). Khoảng cách dọc mô tả (chân y 503) → đỉnh nút 27.
5. **Cụm điều khiển dọc** ở mép phải, x tâm ≈ 1876 (cách mép phải ảnh 32), từ trên xuống (y đo được):
   - Mũi tên LÊN (≈ 8 rộng x 9 cao, y 378-386, trắng, nét mảnh, không đĩa nền).
   - Hai chấm nhỏ ≈ 4 px (tâm y ≈ 408 và ≈ 423; màu ≈ trắng 50% (141,147,136 trên nền 36,46,28 cho hệ số ≈ 0,48), không đĩa nền).
   - Thanh dài (slide hiện tại) ≈ 4 rộng x 48 cao (y 435-482), phần trên trắng đặc (y 435-461, ≈ 56% chiều dài), phần dưới mờ (y 462-482, ≈ trắng 40%: hệ số ≈ 0,41). Đây là chỉ báo TIẾN ĐỘ tự chạy (suy ra từ hai phần sáng/mờ; không có ảnh thứ hai để xác nhận).
   - Nút TẠM DỪNG: đĩa tròn 32x32 (x 1860-1891, y 491-522, tâm ≈ (1875,506)), nền ≈ đen 50% (83,76,71 trên nền 170,154,141 cho hệ số ≈ 0,51), glyph "||" trắng ≈ 10 cao. Glyph pause = đang chạy.
   - Mũi tên XUỐNG (y 543-550, giống mũi tên lên).
   Khoảng cách: mũi tên lên → chấm 1 ≈ 22 (tâm), chấm 1 → chấm 2 ≈ 14 (tâm), chấm 2 → thanh ≈ 12 (tâm chấm đến đỉnh thanh), thanh → đĩa pause = 9, đĩa pause → mũi tên xuống = 21. Cột trải y 378-550 (173 cao), tâm ≈ 464, cao hơn tâm khung (≈ 500,5) khoảng 36: cột KHÔNG căn giữa dọc khung (Q4).
6. Không thấy: lớp phủ tối riêng biệt, nút trước/sau ngang, số trang "1/3", thanh cuộn, header.

### Cấu trúc trong mã tham khảo (`slideshow-01.liquid`; dữ kiện, không phải đề xuất)
- Gốc `<hero-banner data-section-id data-autoplay data-autoplay-delay>` > `<section role="region" aria-roledescription="carousel" aria-label>` gồm: `.hero__banner` (track ngang `translateX(calc(index * -100%))`, mỗi `.image-item` role group "slide", ảnh `image_tag`), `.hero__controls` (HÀNG NGANG giữa đáy: nút play/pause + danh sách chấm 28x28 trong "viên thuốc" nền đen 25%), live region ẩn, `.hero__overlay` (phủ đen), `.hero__content` (tiêu đề, mô tả, nút).
- Chữ + nút nằm ở CẤP SECTION, MỘT bộ cho mọi slide (đứng yên khi ảnh trượt). Block `slide-image` chỉ có `image` (limit 5). KHÁC lộ trình (`docs/tasks/_roadmap.md` dòng 24: "section + block `_slide`, tái dùng header-text/button"): Q1.
- Mã không có mũi tên trước/sau (chỉ chấm + play/pause + phím trái/phải). Ảnh có mũi tên lên/xuống: lệch.

### Cây block trong editor tham chiếu (ảnh 03-05; dữ kiện, không phải đề xuất)
```
Template
  Slideshow (section)                 [Add block]
    Video   (block, slide video)      [Add block] -> Heading – "Slide"
    Image   (block, slide ảnh)        [Add block] -> Heading – "Slide"
    Image   (block, slide ảnh)        [Add block] -> Heading – "Engineered for eve…", Rich text – "Our latest clothing…", Button – "Shop Apparel"
    Controls (block, icon con mắt = bật/tắt hiển thị, không có mũi tên mở rộng, không thấy panel)
```
- Slide LÀ block con của section (ảnh 03, 04, 05: dòng "Image", "Video" nằm dưới "Slideshow" kèm "Add block"). Có HAI loại slide: Video và Image.
- Mỗi slide có "Add block" riêng: block con loại Heading, Rich text, Button (ảnh 05, slide Image thứ hai có đủ ba loại; slide Video và slide Image đầu chỉ có một Heading với nội dung "Slide"). Vậy header-text/button (lộ trình `_roadmap.md` dòng 24) khớp cấu trúc này; chữ/nút THEO SLIDE.
- "Controls" cùng cấp các slide, có nút con mắt (ẩn/hiện) ngay trên dòng; không có mũi tên mở rộng nên không thấy block con. Không có panel của nó trong ba ảnh.
- Tổng 3 slide trong ví dụ; preview ảnh 05 có 3 vạch điều khiển (1 dài + 2 ngắn mờ) khớp 3 slide.
- Cây này khác `slideshow-01.liquid` (block `slide-image` chỉ có `image`, chữ + nút ở cấp section) và khác `slideshow_02.png` về nơi đặt điều khiển (cột dọc mép phải).

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- `<section>` hoặc div có role region, `aria-roledescription="carousel"`, tên truy cập; mỗi slide `role="group"` `aria-roledescription="slide"` + nhãn "i of N".
- Tiêu đề "MADE FOR OCCASIONS" là nội dung chính đầu trang chủ: ứng viên `h1` (mã tham khảo có setting `heading_tag` h1/h2/h3, mặc định h2, info "H1 cho trang chủ"; nợ P2 FIX-01 trong roadmap: `heading_tag=h1`). Nếu mỗi slide có tiêu đề riêng thì chỉ slide đầu `h1`: Q1.
- Nút CTA là `<a>` (điều hướng). Các điều khiển là `<button>`; chấm là danh sách nút có `aria-current`; pause là `<button>` có nhãn đổi theo trạng thái. Live region tắt khi tự chạy (WCAG 2.2.2).

### Có sẵn trong repo (dữ kiện, không phải đề xuất)
- `snippets/carousel.liquid` (PRD-02, đã trên dev): `variant` hero|bar; `controls_position` end|start|bottom; `autoplay` (mặc định true), `interval` giây (mặc định 5), `show_dots`; track scroll-snap + `assets/carousel-slider.js` (module, chỉ khi count > 1). Bản hero: điều khiển nổi, màu `--stf-color-on-media`, mỗi nút/dải chấm có đĩa nền `--stf-color-scrim` (đen 70%); từ 48em với `controls-end` cột chuyển DỌC ở mép phải (`inset-inline-end: --stf-space-32`, căn giữa dọc khung `margin:auto 0`, mũi tên trái/phải xoay thành lên/xuống, chấm đổi thành thanh 20x4 co về 4px khi không hiện tại, track chuyển cuộn dọc `y mandatory`); dưới 48em điều khiển ở đáy ngang. Nút 36x36, chấm 24x24 (vùng chạm). Thứ tự trong cột: prev, dots, pause, next (KHỚP thứ tự trong ảnh: lên, chấm, pause, xuống).
- Khác ảnh (sự thật, chỉ đối chiếu): (a) ảnh chỉ có đĩa nền ở nút pause, snippet đặt đĩa nền sau MỌI nút và dải chấm; (b) đĩa pause trong ảnh ≈ đen 50% và 32 px, snippet 70% và 36 px; (c) thanh hiện tại trong ảnh dài ≈ 48 và có phần tiến độ, snippet dài 20 và không có tiến độ; (d) cột trong ảnh cách mép phải 32 tính từ TÂM, snippet đặt mép hộp ở 32 (tâm ≈ 50); (e) cột trong ảnh cao hơn tâm khung 36 px, snippet căn giữa dọc.
- Khác mã tham khảo (sự thật): carousel cuộn bằng `scrollTo` hành vi `smooth` (thời lượng do trình duyệt quyết, KHÔNG đặt được 0,48s); lặp vòng (hết thì quay về slide đầu), còn mã tham khảo đi ĐI-VỀ (ping-pong: tới cuối thì đảo chiều) và phím trái/phải không quay vòng; carousel tạm dừng khi reduced-motion/editor, mã tham khảo chỉ tắt transition (autoplay vẫn chạy) và không chạy trong editor; carousel có khóa `carousel.*` trong locale, mã tham khảo cứng chuỗi tiếng Anh.
- Header trong suốt: `sections/site-header.liquid` + `assets/site-header.js` đã có luật `body:has(main > .shopify-section:first-child [data-transparent-header-ready])` (header bị `margin-bottom` âm đúng chiều cao để đè lên section đầu); hiện chỉ `sections/qa-transparent-ready.liquid` đặt dấu `data-transparent-header-ready`, `docs/site-header-js.md` ghi "PRD-11 sẽ thêm". `index.json` hiện chỉ có section `main` kiểu `home`; slideshow là section MỚI.
- Thang z-index ĐÃ có trong `assets/base.css` (`--stf-z-header` 100, `--stf-z-dropdown` 200, `--stf-z-overlay` 300, `--stf-z-skip` 400), cùng `--stf-duration-base` 0,3s và `--stf-ease-out`: roadmap mục 7 (ghi "0 khai báo") đã lỗi thời. Cả ba KHÔNG có trong `token-map.csv` (xem mục 4).
- Icon: `arrow-left.svg`, `arrow-right.svg`, `pause.svg`, `play.svg` có sẵn trong `assets/`; không có arrow-up/arrow-down (carousel xoay arrow-left/right 90 độ).
- Header text/button: `blocks/header-text.liquid` (alignment, spacing, subheading, heading, heading_tag h1-h6 mặc định h2, description), `blocks/header-button.liquid` (nhóm nút `.header-buttons`, tối đa 5 nút). Ảnh KHÔNG có dòng phụ (subheading) trên tiêu đề.

## 3. Bố cục và responsive
| Phần | Đo (px ảnh) | Ghi chú |
|---|---|---|
| Khung slideshow | 1908 x 993 (y 4-996), phủ toàn chiều rộng | chiều cao: Q3. Mã tham khảo `min-height` 400-800 px (setting `banner_height`, mặc định 600), KHÔNG khớp 993 |
| Ảnh | phủ kín, `object-fit: cover; object-position: center` (mã tham khảo) | tỉ lệ ảnh gốc không biết |
| Khối chữ + nút | căn giữa ngang (tâm tiêu đề 953, mô tả 951, nút 952,5 so với tâm khung 954) và gần giữa dọc (khối y 436-577, tâm 506,5 so với 500,5, lệch +6) | căn ngang trong mã tham khảo là setting (flex-start/center/flex-end, mặc định center) |
| Tiêu đề | cao chữ hoa 28, 1 dòng, rộng 452 | cỡ ước lượng ≈ 38-42 px: nằm giữa `--stf-fs-5xl` (36 desktop) và `--stf-fs-6xl` (44): Q8 |
| Mô tả | cao chữ hoa 9-10, 1 dòng rộng 524 | ≈ 14 px (`--stf-fs-lg` desktop 14). 524 vượt vùng chữ 520 của mã tham khảo (`max-width` 600 trừ padding 40x2): khung chữ trong ảnh rộng hơn mã |
| Nút | 226 x 48, góc vuông | 48 = `--stf-size-48` |
| Cột điều khiển | tâm x 1876, y 378-550 | mục 2 mục 5 |
- Mobile: KHÔNG có ảnh thiết kế (Q6). Ảnh setting cho biết có Mobile image (gợi ý 1200x1600, 3:4), Mobile video, "Mobile content position" riêng, và "Split image" không hiện ở mobile (mục 9.2). Dữ kiện: `carousel.liquid` đưa điều khiển về ĐÁY ngang dưới 48em (cột dọc chỉ từ 48em); mã tham khảo đặt điều khiển đáy ngang ở mọi cỡ, content `padding: 40px`.
- Nội dung dài/ngắn: tiêu đề, mô tả, nhãn nút do merchant nhập; ảnh chỉ có 1 dòng mỗi phần. Hành vi khi tiêu đề/mô tả xuống dòng, khi khung chữ 600 px: chưa có ảnh (Q7). Mã tham khảo: ít nhất một trong tiêu đề/mô tả/nhãn thì hiện khối chữ; điều kiện của mã viết `or section.settings.button_label` không so `!= blank` (chuỗi rỗng là truthy trong Liquid nên khối chữ luôn render): chi tiết của mã tham khảo, không phải thiết kế.
- Điểm gãy trong repo: 48em (768px), 75em (1200px). Ảnh không cho biết điểm gãy riêng của slideshow.
- Phần co giãn / cố định: ảnh co giãn phủ khung; chiều cao khung (cố định px trong mã tham khảo) cần giữ chỗ để CLS = 0.

## 4. Bảng ánh xạ token
Quy tắc: chỉ tên có trong `docs/design-system/token-map.csv`. Cột "token-map": CÓ (dòng "Khớp"/"Chỉ có trong code") hay KHÔNG (chỉ thấy trong `assets/base.css`; theo quy tắc vào "Chưa ánh xạ").

| Thuộc tính | Giá trị đo / mã tham khảo | Token | token-map | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|---|
| Màu tiêu đề, mô tả, glyph điều khiển | trắng #FFFFFF | `--stf-color-on-media` (rgb 255 255 255, base.css:273) | KHÔNG | tĩnh riêng block | mã tham khảo: setting `text_color` (mặc định #ffffff) |
| Màu nền nút | #FFFFFF | chưa quyết: `--stf-scheme-bg` hoặc `--stf-button-primary-bg`? | CÓ nếu theo scheme | động theo instance hoặc theo scheme | Q9; mã tham khảo setting `button_bg` (#ffffff) |
| Màu chữ nút | ≈ #1A1A21 (đo 26,26,33) | `--stf-scheme-text`? / `--stf-button-primary-text`? | CÓ nếu theo scheme | như trên | Q9; mã tham khảo `button_color` (#0e0909) |
| Lớp phủ ảnh | mã: đen, `image_overlay_opacity` 0-90 bước 10, mặc định 40 | KHÔNG có (`--stf-color-scrim` đen 0,7 cố định; `--stf-overlay-backdrop-opacity` là của dialog) | KHÔNG | động theo instance | Chưa ánh xạ; Q5 |
| Đĩa nền nút pause | ≈ đen 50% (đo) | `--stf-color-scrim` = đen 70% | KHÔNG | tĩnh dùng chung (carousel) | lệch 50% so với 70%: đã quyết PRD-02 |
| Chấm chưa chọn | ≈ trắng 50% | `--stf-opacity-50` (base.css:65, carousel đã dùng) | KHÔNG | tĩnh dùng chung (carousel) | khớp giá trị |
| Phần mờ của chỉ báo tiến độ | ≈ trắng 40% | KHÔNG có `--stf-opacity-40` | KHÔNG | tĩnh riêng block | Chưa ánh xạ |
| Cỡ chữ tiêu đề | ≈ 38-42 px (ước) | `--stf-fs-5xl` (36) hoặc `--stf-fs-6xl` (44)? | CÓ | preset chữ | Q8; mã tham khảo không đặt cỡ, `line-height: 1.2` |
| Cỡ chữ mô tả | ≈ 14 px (ước) | `--stf-fs-lg` (14 desktop) | CÓ | preset chữ | mã tham khảo `1.2rem` thô |
| Cỡ chữ nút | ≈ 11-12 px (ước) | `--stf-fs-xs`/`--stf-fs-sm` (11/12)? hoặc `--stf-button-fs` | CÓ / không rõ | preset chữ | nút trong ảnh không rõ có dùng preset nút (Q9) |
| In hoa tiêu đề, nút | có | `--stf-tt-heading` / `--stf-tt-body` (css-variables.liquid:213-214, theo setting) | CÓ (Chỉ có trong code) | động toàn cục | mô tả KHÔNG in hoa; mã tham khảo không in hoa |
| Họ chữ tiêu đề | sans, nét mảnh, KHÔNG giống Abril Fatface (heading hiện tại `settings_data`) | `--stf-ff-heading` / `--stf-ff-body` | CÓ | động toàn cục | Q8 |
| Cao nút | 48 | `--stf-size-48` | CÓ | tĩnh riêng block | hoặc `--stf-bh` theo preset nút |
| Padding ngang nút | ≈ 38-39 | `--stf-space-40` (xấp xỉ) | CÓ | tĩnh riêng block | KHÔNG làm tròn "cho gần": cần xác nhận Q9 |
| Bo góc nút | 0 (vuông) | `--stf-button-r` (động theo radius setting) | không rõ | động toàn cục | mã tham khảo 4px thô; mặc định hiện `rounded` lệch `square` (FR-CFG-1) |
| Khoảng cách tiêu đề → mô tả | 32 (đỉnh chữ hoa → đỉnh chữ hoa) | không suy ra được (gồm line-height) | — | — | Chưa ánh xạ; mã tham khảo 15 px thô |
| Khoảng cách mô tả → nút | 27 (chân mô tả → đỉnh nút) | không suy ra được | — | — | Chưa ánh xạ; mã tham khảo 25 px thô |
| Đĩa pause | 32 | `--stf-size-32` | CÓ | tĩnh riêng block | carousel dùng `--stf-size-36` |
| Chấm | 4 | `--stf-size-4` | CÓ | tĩnh dùng chung | |
| Thanh chỉ báo hiện tại | ≈ 4 x 48 | `--stf-size-4`, `--stf-size-48` | CÓ | tĩnh riêng block | carousel dùng 20x4 |
| Mép phải cột | tâm cách 32 | `--stf-space-32` | CÓ | tĩnh dùng chung (carousel) | carousel: mép hộp ở 32 |
| Khung giữ chỗ chiều cao | 993 | KHÔNG (không khớp token nào) | KHÔNG | động theo instance | Q3; mã tham khảo `--hero-height` px |
| Thời lượng chuyển slide | mã: `0.48s ease` | `--stf-duration-base` 0,3s (base.css) | KHÔNG | — | lệch 0,48 vs 0,3; Chưa ánh xạ; carousel dùng cuộn mượt của trình duyệt |
| Thời lượng chấm đổi màu | mã: `0.2s ease` | không có | KHÔNG | — | Chưa ánh xạ |
| Chu kỳ tự chạy | mã: 3000-8000 ms (mặc định 5000, bước 500) | tham số `interval` (giây) của carousel | — | động theo instance | khác đơn vị |
| Thang z-index | mã: lớp phủ 2, nội dung/điều khiển 3 (cục bộ) | `--stf-z-*` (base.css) | KHÔNG | — | z-index giữ trong stacking context của section; Chưa ánh xạ |
| Đổ bóng, đường viền | không thấy trên nút/khung | — | — | — | |

### Chưa ánh xạ (giá trị Figma/nguồn, vị trí dùng)
1. Lớp phủ ảnh đen N% (mã: section 0-90 mặc định 40; ảnh setting: theo slide, màu #000000 mặc định 20%): vùng ảnh. Không có token tỉ lệ phủ ảnh. (Cùng nhóm: màu nền chờ ảnh #C4CFCD của ảnh setting vs `#f4f4f4` của mã: chưa có token.)
2. `--stf-color-on-media`, `--stf-color-scrim`, `--stf-opacity-50` (có trong base.css, KHÔNG có trong token-map): màu glyph, đĩa nền, chấm.
3. Trắng 40% (phần mờ chỉ báo tiến độ): thanh hiện tại.
4. Thời lượng 0,48s ease (chuyển slide) và 0,2s ease (chấm): `--stf-duration-base` 0,3s không khớp, token cũng không trong token-map.
5. `--stf-z-*`, `--stf-duration-base`, `--stf-ease-out`: trong base.css nhưng không trong token-map (đề xuất thêm vào bảng, việc của chủ dự án; không nằm trong spec này).
6. Chiều cao khung 993 (ảnh) và 400-800 (mã).
7. Khoảng cách tiêu đề → mô tả 32, mô tả → nút 27.
8. Padding ngang nút ≈ 38-39 (gần `--stf-space-40`, chưa xác nhận).
9. Chiều dài thanh hiện tại 48 trong cột dọc (có `--stf-size-48` nhưng chưa biết có phải giá trị cố ý).
Tổng: 9 mục (6 giá trị thật sự không có token, 3 mục có biến trong base.css nhưng thiếu trong token-map hoặc cần xác nhận).

## 5. Trạng thái
| Trạng thái | Có trong nguồn? | Mô tả |
|---|---|---|
| Default (đang chạy, slide 3/3) | CÓ (ảnh) | glyph pause, thanh hiện tại có tiến độ ≈ 56% |
| Đã tạm dừng (glyph play, tiến độ đứng) | KHÔNG trong ảnh; mã tham khảo có (`data-playing`, nhãn "Start slideshow") | hình dáng glyph play: tam giác (SVG trong mã), có `pause.svg`/`play.svg` trong repo |
| Hover nút CTA / điều khiển | KHÔNG (ảnh và mã đều không có kiểu hover; mã chỉ có chấm đổi màu nền 0,2s khi `aria-current`) | Q10 |
| focus-visible | Mã tham khảo: viền 2px trắng offset 2 (chấm, pause); nút CTA viền 2px màu chữ nút offset 2. Ảnh: KHÔNG | |
| Active/pressed | KHÔNG | |
| Disabled (mũi tên ở đầu/cuối) | KHÔNG; carousel hiện tại lặp vòng nên không disabled | đã quyết PRD-02: lặp vòng, mũi tên không disabled |
| Một slide duy nhất | Mã: KHÔNG hiển thị điều khiển; carousel: không điều khiển, không autoplay, không script | ảnh không có |
| Slide chưa có ảnh (rỗng) | Mã: `placeholder_svg_tag 'lifestyle-2'` nền #f4f4f4 | ảnh không có |
| Loading (ảnh chưa tải) | KHÔNG | nền #f4f4f4 của mã là nền giữ chỗ |
| Lỗi | Không áp dụng | |
| Selected | Chấm hiện tại = `aria-current="true"` (thanh dài trong ảnh) | |
Trạng thái còn thiếu: hover, active, disabled, loading, mobile, tạm dừng (hình), slide rỗng, nội dung dài.

## 6. Chuyển động
| Thuộc tính | Giá trị | Kích hoạt | Cờ |
|---|---|---|---|
| Chuyển slide | mã: `transform: translateX(calc(index * -100%))`, `0.48s ease`, `will-change: transform`; ảnh KHÔNG cho biết kiểu (trượt ngang, trượt dọc theo mũi tên lên/xuống, mờ dần): Q12. Ảnh setting có select "Transition type" = "Distortion" (hình dạng không rõ). Hướng chuyển theo `controls_position` đã quyết PRD-02 | chấm, phím trái/phải (mã), tự chạy | `transform` chạy trên compositor (không cờ layout). Carousel: `scrollTo` smooth, thời lượng do trình duyệt |
| Tự chạy | mã: `setInterval`, mặc định 5000 ms, đi-về; dừng khi hover, focusin, ngoài viewport (IO 0,1), tab ẩn, trong editor, user bấm pause | tự động | WCAG 2.2.2: có nút pause (ảnh có) |
| Chỉ báo tiến độ trên thanh hiện tại | suy ra từ ảnh; kỹ thuật chưa biết | theo chu kỳ tự chạy | Cờ: nếu animate `height`/`width` (gây layout) thì không đạt CLAUDE mục 6; chỉ `transform`/`opacity` chạy trên compositor. Q11: có thật là tiến độ? |
| Chấm đổi nền | mã: `background-color 0.2s ease` | đổi slide | chỉ vẽ lại, vùng nhỏ |
| reduced-motion | mã: `transition: none` (autoplay vẫn chạy); carousel: instant + không tự chạy | `prefers-reduced-motion` | |

## 7. Tài nguyên
- Ảnh: 3+ ảnh nhiếp ảnh phủ kín (mã tham khảo giới hạn 5 block). Tỉ lệ ảnh gốc: không biết; khung ≈ 1,92:1 trong ảnh (desktop).
- Ứng viên LCP: CÓ, ảnh slide đầu (lớn, đầu trang). Mã tham khảo dùng `loading: eager` + `fetchpriority: high` theo VỊ TRÍ (`forloop.first`); CLAUDE.md mục 7 cấm dựa vào vị trí/`section.index`, ảnh LCP quyết bằng setting. Các slide sau `lazy`. `widths` 375/550/750/1100/1500/2000, `sizes: 100vw`.
- Ảnh slide (ảnh setting): gợi ý 2800x1000 (2,8:1) cho Image, 1200x1600 (3:4) cho Mobile image, 2500x2500 cho Split image; slide Video có Video và Mobile video (chưa rõ poster). Nếu slide đầu là video, ứng viên LCP là poster hoặc khung video: chưa xác định (Q16).
- Roadmap R3: preload base.css + font + ảnh LCP + logo dễ vượt trần 2 resource hint/template.
- Icon: SVG inline qua snippet `icon` (arrow, pause, play có sẵn); mã tham khảo vẽ pause/play bằng `<svg>` inline.
- Font: ảnh dùng sans nét mảnh (giống DM Sans, đang là body font `dm_sans_n4`), chữ hoa cho tiêu đề và nút; không rõ weight cụ thể (400 hoặc 300).

## 8. Nội dung và i18n
- Chuỗi merchant nhập: tiêu đề (mã: `inline_richtext`), mô tả (mã: `richtext`), nhãn nút (text), liên kết nút (url), ảnh từng slide, alt ảnh (mã lấy `image.alt`).
- Chuỗi giao diện cần dịch (mã tham khảo cứng tiếng Anh): "Slide i of N", "Go to slide i of N", "Select slide", "Pause slideshow", "Start slideshow"; mặc định aria-label khi không có tiêu đề: "Hero banner"; schema tiếng Việt cứng. Repo đã có khóa `carousel.*` (slide_label, go_to_slide, previous, next, pause, play) trong `locales/en.default.json`.
- Độ dài ảnh: tiêu đề 18 ký tự, mô tả 87 ký tự (1 dòng 524 px), nhãn nút 21 ký tự. Độ dài tối đa hợp lý chưa xác định (Q7).
- RTL: ảnh không nói; mũi tên và hướng trượt cần lật nếu RTL (carousel đã đọc `isRtl`).

## 9. Setting (dữ kiện để lead bàn, không phải đề xuất)
Nguồn lượt 2: ba ảnh panel setting (editor tham chiếu) + mã `slideshow.liquid`. Hai nguồn KHÁC nhau nhiều; bảng dưới tách riêng.

### 9.1 Setting cấp SECTION "Slideshow" (ảnh 03, từ trên xuống; panel còn tiếp dưới phần ảnh cắt)
| # | Nhãn | Kiểu điều khiển | Giá trị đang chọn | Tùy chọn/ghi chú thấy được |
|---|---|---|---|---|
| 1 | Allow transparent header | toggle | BẬT | info: "This setting only applies when this section is the first one." |
| 2 | Image size | select | "Fit screen" | info: Choose "Original image ratio" to avoid image cropping. (link "Learn more"). Thấy 2 tùy chọn: "Fit screen", "Original image ratio"; còn tùy chọn nào khác không biết |
| 3 | Transition type | select | "Distortion" | các tùy chọn khác không thấy |
| 4 | Auto rotate between slides | toggle | BẬT | |
| 5 | Pause auto rotate on hover | toggle | TẮT | |
| 6 | Change slides every | range + ô số + đơn vị "sec" | 4 | min/max/step không đọc được (thanh trượt, nút kéo ở đầu trái). Không biết có ẩn khi #4 tắt không |
| 7 | Background | color | #C4CFCD | info: "Used as a background when slides are loading or transitioning." |
- KHÔNG thấy ở cấp section: color scheme, chiều cao, tiêu đề/mô tả/nút, vị trí điều khiển, số slide tối đa, lớp phủ. Có thể nằm dưới phần ảnh cắt: không biết.
- Section không có heading/mô tả/nút riêng: chữ nằm trong block con của slide (mục 2).

### 9.2 Setting cấp SLIDE (block) loại "Video" (ảnh 04) và "Image" (ảnh 05)
| Nhóm | Nhãn | Kiểu | Giá trị | Video | Image | Ghi chú |
|---|---|---|---|---|---|---|
| (đầu) | Color scheme | bảng chọn 7 ô (+ link "Edit scheme") | ô thứ 3 hàng đầu (nền caro) đang chọn, nghĩa nhiều khả năng "không scheme/trong suốt" | CÓ | không thấy (ảnh 05 cuộn xuống) | repo hiện có 2 scheme (`theme-settings.csv` dòng 17: scheme-1, scheme-2), ảnh có 6 ô màu + 1 ô caro |
| (đầu) | Image | file picker "Select" + nút nguồn động + "Explore free images" | trống | KHÔNG | CÓ | gợi ý: "2800 x 1000px .jpg recommended" |
| (đầu) | Split image | file picker | trống | KHÔNG | CÓ | "This won't show on mobile. When using a split image, 2500 x 2500 px .jpg recommended for both images." |
| (đầu) | Mobile image | file picker | trống | KHÔNG | CÓ | "1200 x 1600px .jpg recommended" |
| (đầu) | Video | file picker "Select" + nút nguồn động | trống | CÓ | KHÔNG | |
| (đầu) | Mobile video | file picker | trống | CÓ | KHÔNG | |
| (đầu) | Link URL | url ("Paste a link or search") + nút nguồn động | trống | CÓ | CÓ | info: "If you apply a link to the entire slide, do not set links on any buttons within it." (cả slide có thể là liên kết) |
| Content | Content maximum width | range + ô số, đơn vị px | 1000 | CÓ | CÓ | min/max/step không đọc được |
| Content | Mobile content position | select | "Middle center" | CÓ | CÓ | các tùy chọn khác không thấy (tên gợi ý lưới 3x3, chưa xác nhận) |
| Content | Desktop content position | select | "Middle center" | CÓ | CÓ | như trên |
| Colors | Image overlay | color | #000000 | CÓ | CÓ | |
| Colors | Image overlay opacity | range + ô số, đơn vị % | 20 | CÓ | CÓ | min/max/step không đọc được |
| (cuối) | Remove block | nút | — | CÓ | (ngoài khung ảnh) | |
- Setting vị trí điều khiển (end/start/bottom): KHÔNG có ở cấp section hay slide. Block "Controls" có thể chứa nó nhưng không có ảnh panel.
- Ảnh tối ưu: tỉ lệ gợi ý 2800x1000 = 2,8:1 (khác ≈ 1,92:1 trong `slideshow_02.png`); mobile 1200x1600 = 3:4.
- Lớp phủ đặt THEO SLIDE (mặc định đen 20% trong ví dụ), mã tham khảo đặt theo SECTION (0-90, mặc định 40).

### 9.3 Đối chiếu `docs/design-system/theme-settings.csv` (162 dòng; tra transparent|overlay|scheme|hover|autoplay|transition|slide|image_size|aspect)
- Không có dòng nào dành cho slideshow/hero. Không có setting toàn cục "transparent header", "transition", "autoplay", "overlay opacity" nào (chỉ `animations_page_transition` dòng 156 "Chưa nối", `overlay_backdrop_opacity`/`overlay_backdrop_blur` dòng 160-161: của dialog, không phải ảnh slide).
- Setting cấp section/slide ở trên là setting CỤC BỘ của block, không có trong bảng toàn cục (đúng với loại setting này). `color_scheme` toàn cục có (`color_schemes`, dòng 17-43), dùng cho nhãn "Color scheme" của slide nếu thiết kế giữ.
- `sections/site-header.liquid` có `transparent_logo` và dấu hợp đồng `data-transparent-header-ready` (xem mục 2); setting "Allow transparent header" ở cấp section slideshow chưa có chỗ nhận trong header hiện tại ngoài dấu đó.

### 9.4 Setting trong mã tham khảo `slideshow.liquid` (cấp SECTION, tất cả)
| id | kiểu | mặc định | ghi chú |
|---|---|---|---|
| `image_overlay_opacity` | range 0-90 bước 10 (%) | 40 | |
| `heading` | inline_richtext | "Chiến dịch mùa hè mới" | |
| `heading_tag` | select h1/h2/h3 | h2 | info: H1 cho trang chủ |
| `description` | richtext | "<p>...</p>" | |
| `button_label` | text | "Mua ngay" | |
| `button_link` | url | — | mặc định `#` |
| `banner_height` | range 400-800 bước 50 (px) | 600 | không khớp 993 trong ảnh |
| `autoplay` | checkbox | true | |
| `autoplay_delay` | range 3000-8000 bước 500 (ms) | 5000 | range ≥ 3 bước: đạt |
| `desktop_content_alignment` | select flex-start/center/flex-end | center | |
| `text_color` | color | #ffffff | |
| `button_color` | color | #0e0909 | màu CHỮ nút |
| `button_bg` | color | #ffffff | |
Block `slide-image` (limit 5): `image` (image_picker). Preset duy nhất "Hero Banner". Theme block KHÔNG hỗ trợ `max_blocks` (CLAUDE.md mục 13). Hard-code màu thô (`#f4f4f4`, `rgba(0,0,0,.25)`, `#fff`).

### 9.5 Lệch giữa ảnh setting và mã tham khảo (sự thật)
| Mục | Ảnh setting | Mã `slideshow.liquid` |
|---|---|---|
| Cấp của chữ + nút | theo slide (block con Heading/Rich text/Button) | theo section, một bộ |
| Loại slide | Video, Image (+ Split image) | chỉ ảnh |
| Ảnh mobile | CÓ (Mobile image 1200x1600; Mobile video) | KHÔNG (một ảnh cho mọi viewport) |
| Lớp phủ | theo slide: màu + % (20) | theo section: % (40), luôn đen |
| Vị trí nội dung | theo slide, riêng mobile/desktop (Middle center), + max width 1000 | section: trái/giữa/phải, desktop |
| Màu chữ/nút | Color scheme theo slide | 3 màu thô theo section |
| Tự chạy | toggle + "Pause on hover" toggle + số giây (4) | checkbox + ms (5000); tạm dừng khi hover cố định, không có setting |
| Chuyển slide | "Transition type" (Distortion) | không chọn được (trượt ngang 0,48s) |
| Chiều cao | "Image size": Fit screen / Original image ratio | `banner_height` 400-800 px |
| Nền chờ ảnh | "Background" #C4CFCD | `#f4f4f4` cứng |
| Header trong suốt | toggle "Allow transparent header" | KHÔNG |
| Điều khiển | block "Controls" (ẩn/hiện bằng con mắt) | luôn có khi ≥ 2 slide; pause chỉ khi autoplay bật |
| Liên kết cả slide | CÓ ("Link URL") | KHÔNG |

## 9A. Logic tham khảo (slideshow.liquid)
Sự thật về mã (718 dòng, giống hệt `slideshow-01.liquid`). KHÔNG phải đề xuất.
- **Cấu trúc**: custom element `hero-banner` (data-section-id, data-autoplay, data-autoplay-delay) > `<section role="region" aria-roledescription="carousel" aria-label=heading hoặc "Hero banner">` gồm: `.hero__banner` (track flex, mỗi block `slide-image` là `.image-item` role="group" aria-roledescription="slide" aria-label "Slide i of N", `data-slide`, `data-block-id`, `block.shopify_attributes`); `.hero__controls` (chỉ khi ≥ 2 slide); live region ẩn; `.hero__overlay` (chỉ khi opacity > 0); `.hero__content`. Tất cả slide luôn có trong DOM; slide không hiện KHÔNG có `aria-hidden`/`inert`.
- **Schema**: tên "Hero Banner"; 13 setting cấp section (mục 9.4), một loại block `slide-image` (limit 5, chỉ `image`), một preset; mọi nhãn schema tiếng Việt cứng, tên block "Image" và nhãn "Select Image" tiếng Anh cứng.
- **Cách chuyển slide**: JS đặt biến `--hero-slide-index` lên phần tử gốc; track `transform: translateX(calc(index * -100%))` + `transition: transform .48s ease` + `will-change: transform`. Không scroll-snap, không vuốt/kéo (không có pointer/touch), chỉ ngang. Điều khiển: chấm (click), phím ArrowLeft/ArrowRight bắt trên cả phần tử gốc (preventDefault, KHÔNG quay vòng: kẹp ở 0 và N-1), nút play/pause, autoplay. `_goTo` bỏ qua chỉ số trùng hoặc ngoài khoảng. KHÔNG có nút trước/sau.
- **Autoplay**: `setInterval` theo `data-autoplay-delay` (mặc định 5000 ms), hướng ĐI-VỀ (`_direction` đảo ở hai đầu). Chỉ chạy khi `autoplay` bật, ≥ 2 slide, không ở editor (`Shopify.designMode`). Dừng khi: mouseenter, focusin, tab ẩn, ngoài viewport (IntersectionObserver ngưỡng 0,1), bấm pause (`_userPaused`), editor chọn section/block (block được chọn thì nhảy tới slide đó). Chạy lại khi: mouseleave, focusout ra ngoài, tab hiện, vào viewport, bỏ chọn section (trừ khi `_userPaused`). Nút pause chỉ render khi `autoplay` bật; nhãn đổi theo `Boolean(timer)` nên khi chỉ đang hover (tạm dừng tự động) nhãn đã thành "Start slideshow". Live region chỉ đọc "Slide i of N" khi KHÔNG có timer. Không đọc `prefers-reduced-motion` trong JS (CSS chỉ tắt transition, autoplay vẫn chạy).
- **Điều khiển**: hàng ngang giữa đáy (`bottom: 1.5em`, `left: 50%`), viên thuốc nền `rgba(0,0,0,.25)` bo 999px; chấm: nút 28x28, vòng 10px viền 2px trắng 80%, hiện tại đặc trắng, đổi nền 0,2s; pause 28x28 icon SVG 14px (inline, hai SVG pause/play bật tắt bằng `data-playing`); focus-visible viền 2px trắng offset 2; danh sách chấm có aria-label "Select slide", `aria-current` "true"/"false".
- **Ảnh**: MỘT ảnh cho mọi viewport (không desktop/mobile riêng, không split, không video). `image_url width: 2000` + `image_tag` `widths: '375, 550, 750, 1100, 1500, 2000'`, `sizes: '100vw'`, `alt: image.alt`; slide ĐẦU (`forloop.first`) `loading: eager` + `fetchpriority: high`, các slide sau `loading: lazy`; không có ảnh thì `placeholder_svg_tag 'lifestyle-2'`. `object-fit: cover; object-position: center`; khung `min-height` = `banner_height` px, nền `#f4f4f4`.
- **Chữ/nút**: một bộ ở cấp section, nằm trên mọi slide và ĐỨNG YÊN khi ảnh đổi: tiêu đề (thẻ h1/h2/h3), mô tả richtext, liên kết `<a>` (render khi `button_label != blank`, href mặc định `#`); khối chữ `max-width: 600px`, `padding: 40px`, căn ngang theo setting; điều kiện hiển thị khối chữ có `or section.settings.button_label` không so `blank` nên luôn đúng.
- **CSS/JS đóng gói**: `{% style %}` chứa TOÀN BỘ luật bố cục, selector `.hero-{{ section.id }}` (in lặp theo số instance); `{% javascript %}` chứa class `HeroBanner` (có `customElements.get` guard, `AbortController`, dọn trong `disconnectedCallback`).

### Điểm trái quy ước dự án (CLAUDE.md mục 3, 6, 7, 8) của mã tham khảo, dạng sự thật
1. Chuỗi cứng không qua filter `t` (mục 7): toàn bộ schema tiếng Việt; "Slide i of N", "Go to slide i of N", "Select slide", "Pause slideshow", "Start slideshow", "Hero banner", "Image", "Select Image".
2. Ảnh LCP quyết theo VỊ TRÍ `forloop.first` (mục 7 yêu cầu quyết bằng setting).
3. `prefers-reduced-motion`: chỉ tắt transition; autoplay vẫn chạy (mục 6, 8). Không có xử lý `forced-colors` (mục 8).
4. `{% style %}` chứa luật bố cục, không chỉ custom property (mục 3, tầng 5); `{% javascript %}` được dùng (mục 7 mặc định không dùng); JS ping-pong thay vì lặp vòng của snippet `carousel`.
5. Giá trị thô thay vì token (mục 6): màu `#f4f4f4`, `#fff`, `rgba(0,0,0,.25)`, `rgba(255,255,255,.8)`; kích thước 28px/10px/14px/40px/600px/12px 30px/4px/15px/25px; `font-size: 1.2rem`, `line-height: 1.2`, `font-weight: bold` (block không tự định nghĩa chữ, mục 3); `z-index` 2/3; thời lượng `.48s`, `.2s`; `padding/width/height` bằng px thay vì rem.
6. Animate: chỉ `transform` (đạt) và `background-color` của chấm; không thấy animate thuộc tính layout. `will-change: transform` thường trực.
7. Slide không hiện vẫn nằm trong cây truy cập, không `aria-hidden`/`inert` (mục 8, liên quan đọc màn hình); bắt phím mũi tên ở cả phần tử gốc kể cả khi focus ở liên kết trong khối chữ.
8. Không có kiểu `:hover` (mục 8 không yêu cầu hover nhưng mục "Trạng thái" cần); focus-visible trắng 2px offset 2 (tương phản 3:1 phụ thuộc ảnh).
9. Vùng chạm chấm và pause 28x28 (≥ 24 đạt, < 44 khuyến nghị).
10. Không có ảnh mobile riêng và không có `width`/`height` truyền tường minh vào `image_tag` (chỉ có `widths`, `sizes`; `image_tag` tự sinh thuộc tính từ `image_url`).

## 10. Kiểm tra a11y từ thiết kế
Tính theo công thức WCAG 2.x từ pixel ảnh (script `c.cjs`). Chữ trắng so với MỌI pixel nền không-trắng trong khung chữ (≥ 235 coi là nét chữ); mẫu 8979 điểm (tiêu đề), 6210 (mô tả). Một mẫu răng cưa làm giảm tỉ lệ (viền chữ pha trộn), nên có đối chiếu theo màu nền trung bình.

| Cặp | Đo | Ngưỡng | Kết quả |
|---|---|---|---|
| Tiêu đề trắng / ảnh (≈ 40 px, chữ lớn) | phân vị: min 1,01; p10 1,45; p25 1,98; trung vị 2,34; p90 8,12; 64,5% điểm < 3:1; trung bình màu (163,153,150) cho 2,78 | 3:1 | TRƯỢT |
| Mô tả trắng / ảnh (≈ 14 px) | min 1,01; p10 1,24; p25 1,82; trung vị 2,05; p90 6,26; 80% điểm < 4,5:1; 70,8% < 3:1; trung bình màu (175,168,165) cho 2,34 | 4,5:1 | TRƯỢT |
| Chữ nút #1A1A21 / nút #FFFFFF | 17,3 | 4,5:1 | ĐẠT |
| Glyph pause trắng / đĩa (83,76,71) | 8,43 | 3:1 | ĐẠT |
| Mũi tên XUỐNG ≈ (245,243,241) / nền ảnh (170,154,141) | 2,46 | 3:1 (thành phần UI) | TRƯỢT |
| Thanh hiện tại trắng / nền ảnh (170,154,141) | 2,72; phần mờ (205,196,189) chỉ 1,58 | 3:1 | TRƯỢT (phần mờ là tiến độ: Q11) |
| Mũi tên LÊN (210,212,208) / nền (28,38,18) | 10,54 | 3:1 | ĐẠT (phụ thuộc ảnh) |
| Chấm chưa chọn (141,147,136) / nền (36,46,28) | 4,49 (dưới chấm sau: 4,01) | 3:1 | ĐẠT (phụ thuộc ảnh) |
- Mọi cặp có "/ ảnh" phụ thuộc VÀO ẢNH và vào lớp phủ (chưa biết có hay không, bao nhiêu: Q5); kết quả đúng cho ảnh ảnh chụp này, ảnh khác sẽ khác. Tổng cặp trượt trong ảnh: 4 (tiêu đề, mô tả, mũi tên xuống, thanh hiện tại).
- Cột điều khiển đứng trên vùng ảnh sáng/tối khác nhau ngay trong một cột (mũi tên lên trên cỏ tối ĐẠT, mũi tên xuống trên đá sáng TRƯỢT): đĩa nền chỉ có ở nút pause. Carousel hero hiện đặt đĩa nền ở mọi nút (giải quyết phần này) nhưng ảnh không có.
- Vùng chạm (CSS px, giả định 1:1): đĩa pause 32x32 ≥ 24 đạt, < 44 khuyến nghị; mũi tên ≈ 8x9 và chấm ≈ 4 chỉ là hình thấy được, vùng chạm không đo được từ ảnh (carousel: nút 36x36, chấm 24x24; mã tham khảo: chấm và pause 28x28). Nút CTA 226x48 đạt cả hai.
- Focus: ảnh không có; mã tham khảo có viền 2px trắng offset 2 (trắng trên nền ảnh sáng có thể không đạt 3:1; carousel dùng viền sáng + quầng tối).
- Thông tin chỉ dựa vào màu: vị trí slide hiện tại phân biệt bằng HÌNH DẠNG (thanh dài so với chấm), không chỉ màu: đạt. Trạng thái pause/play bằng glyph + nhãn: đạt.
- Chuyển động tự chạy: có nút pause (ảnh có): đạt 2.2.2 về thiết kế; mã tham khảo tạm dừng khi hover/focus. Tiêu đề h1: Q1 và nợ FIX-01.
- Mã tham khảo: `aria-roledescription` đúng; live region chỉ khi không tự chạy: đúng; nhãn tiếng Anh cứng (xem mục 8).

## 11. Rủi ro hiệu năng từ thiết kế
- Ảnh LCP lớn đầu trang (xem mục 7); tối đa 5 ảnh nếu giữ `limit: 5` (4 ảnh còn lại phải lazy).
- Khung chiều cao phải giữ chỗ để CLS = 0 (mã tham khảo `min-height` px; ảnh cho 993 ≈ chiều cao viewport?). Ảnh `image_tag` cần `width`/`height`/`sizes`.
- Header trong suốt đè lên: layout dùng margin âm cố định (đã có), không đổi chiều cao.
- `will-change: transform` luôn bật trên track (mã tham khảo): tạo lớp compositor thường trực; bar progress nếu animate layout là rủi ro (mục 6).
- Không blur/backdrop-filter, không parallax thấy trong ảnh/mã. Một font weight mảnh (300/400) có thể phải nạp thêm weight nếu light (Q8).
- "Transition type: Distortion" (ảnh setting): kỹ thuật chưa biết; nếu dùng canvas/shader thì JS và GPU nặng hơn scroll-snap của carousel (Q12). Slide Video (Q16): tải video đầu trang là rủi ro LCP/băng thông.
- Resource hint ≤ 2 (R3).
- JS: carousel dùng `assets/carousel-slider.js` 8,5 KB thô (module) có sẵn; mã tham khảo nhúng `{% javascript %}` ~6 KB (CLAUDE.md mục 7: mặc định không dùng).

## 12. Câu hỏi cho designer (kèm đề xuất mặc định)

### Đã quyết, không hỏi lại (Biên bản chốt carousel PRD-02, `docs/plans/carousel.md` mục 0; đã có trong `snippets/carousel.liquid` trên dev)
- Điều khiển trước/sau/tạm dừng bằng icon + chấm; kiểu nút "c1": nền tròn tối mờ + viên thuốc chấm tối, focus 2 lớp (chọn vì tương phản 3:1 trên ảnh). Đóng câu cũ "đĩa nền các nút, 50% hay 70%, pause 32 hay 36, mũi tên xuống trượt tương phản" (lượt 1 Q10). Lệch của ảnh `slideshow_02.png` (chỉ pause có đĩa, 50%, 32 px, thanh 48 px có tiến độ, cột lệch tâm) so với snippet giữ nguyên dạng SỰ THẬT ở mục 2 ("Khác ảnh").
- `controls_position`: `end` (cột dọc mép phải, chuyển DỌC, mũi tên lên/xuống, mặc định) | `start` (cột dọc mép trái, chuyển dọc) | `bottom` (hàng ngang giữa đáy, chuyển NGANG); dưới 48em luôn `bottom`. Đóng phần vị trí/hướng của câu cũ về kiểu chuyển (lượt 1 Q14) và hướng mũi tên ở mobile.
- Autoplay LẶP VÒNG (không đi-về), không tự chạy khi reduced-motion; trong editor không autoplay. Đóng câu cũ "lặp vòng hay đi-về, disabled ở hai đầu" (lượt 1 Q12): mũi tên không disabled.
- Đối chiếu ảnh setting: KHÔNG có setting vị trí điều khiển trong ba ảnh; "Controls" là block ẩn/hiện. Tùy chọn end/start/bottom không xác nhận được từ ảnh (Q15 hỏi lại phần điều khiển trong ảnh 05).

### Câu còn mở
1. **Chữ và nút theo slide: xác nhận.** Cây block ảnh 05 cho thấy mỗi slide có Heading/Rich text/Button riêng; mã tham khảo thì một bộ cho cả section. Mặc định đề xuất: theo slide (khớp ảnh setting và lộ trình). Cần xác nhận: slide nào là `h1` (mặc định: chỉ slide đầu), slide Video/Image không có chữ có hợp lệ không. **Ảnh hưởng kiến trúc lớn nhất (cấu trúc block, h1, a11y).**
2. Ảnh có bị scale không? Rộng 1908 px: viewport thật bao nhiêu? Mặc định: coi 1:1.
3. Chiều cao: ảnh setting có "Image size" = "Fit screen" hoặc "Original image ratio" (không có thanh px như mã). 993 trong `slideshow_02.png` ≈ chiều cao viewport? "Fit screen" nghĩa là trừ hay không trừ header? Giá trị mobile? Mặc định: hai chế độ như ảnh setting, chỗ giữ chỗ bằng `aspect-ratio`/chiều cao.
4. Cột điều khiển dọc cao hơn tâm khung 36 px (tâm y 464 so với 500): cố ý (chừa chỗ header trong suốt) hay lệch? Mặc định: căn giữa dọc khung như carousel.
5. Lớp phủ: ảnh setting đặt THEO SLIDE, đen #000000 mặc định 20%; `slideshow_02.png` đã có lớp phủ chưa? Với ảnh sáng (váy trắng) chữ trắng TRƯỢT tương phản ở mọi mức đo (4 cặp trượt, mục 10): giữ 20% hay tăng, đổ bóng chữ, màu chữ theo slide? Mặc định: setting màu + % theo slide, mặc định 20 như ảnh, nhưng cần thiết kế xử lý cặp trượt.
6. Mobile: ảnh `slideshow_02.png` chỉ desktop. Ảnh setting cho thấy Mobile image (1200x1600), Mobile video, vị trí nội dung riêng mobile, Split image không hiện ở mobile. Cần khung, cỡ chữ, vị trí nút, khung giữ chỗ mobile. Mặc định: điều khiển đáy ngang (PRD-02), ảnh mobile 3:4.
7. Độ dài tiêu đề/mô tả/nhãn và hành vi xuống dòng; khung chữ rộng (mô tả đo 524; ảnh setting "Content maximum width" 1000 px). Mặc định: max-width theo setting (mặc định 1000), wrap tự nhiên.
8. Phông, cỡ tiêu đề: sans nét mảnh, KHÔNG phải heading font hiện tại (Abril Fatface). Dùng body font hay đổi heading font? Cỡ 5xl (36) hay 6xl (44)? weight 300 hay 400? Mặc định: preset heading gần nhất, weight 400.
9. Nút CTA: dùng kiểu nút (primary/secondary, `--stf-button-*` theo scheme) hay màu riêng? Ảnh `slideshow_02.png` nút trắng nền, chữ tối, vuông; trong cây setting là block "Button" (như block `header-button`) và slide có "Color scheme". Radius 0 cố định hay theo setting? Padding 38-39? Mặc định: kiểu nút của scheme slide.
10. Hover/focus/active của CTA, mũi tên, chấm, pause: chưa có thiết kế. Mặc định: kiểu hover/focus có sẵn của nút và carousel (focus 2 lớp đã quyết ở PRD-02).
11. Chỉ báo tiến độ trong thanh hiện tại (trắng 56% + mờ): có thật không? Carousel hiện chưa có. Nếu có: tiến theo chu kỳ tự chạy, dừng khi pause/hover? Mặc định: không làm tiến độ (thanh hiện tại hai tông).
12. Kiểu chuyển slide: ảnh setting có select "Transition type" = "Distortion" (hình dạng hiệu ứng không rõ); carousel chỉ có cuộn scroll-snap (smooth, trình duyệt quyết thời lượng, 0,48s của mã không đặt được). Có cần các kiểu chuyển khác ngoài trượt không? Mặc định: chỉ trượt (dọc/ngang theo `controls_position`), không "Distortion".
13. Setting merchant: ảnh setting liệt kê (mục 9.1, 9.2): Allow transparent header, Image size, Transition type, Auto rotate, Pause on hover, Change slides every (sec), Background, và theo slide: Color scheme, Image/Split image/Mobile image (hoặc Video/Mobile video), Link URL, Content max width, Mobile/Desktop content position, Image overlay màu và %. Cái nào thuộc phạm vi PRD-11? Mặc định: Image size, Auto rotate, Pause on hover, Change slides every, Background, Allow transparent header ở section; Color scheme, Image, Mobile image, Link URL, Content max width, hai Content position, Image overlay theo slide; loại bỏ Transition type và Split image (Q12, Q16). Số slide tối đa: mã 5, ảnh không nói.
14. Header trong suốt: ảnh 03 cho thấy header đè lên slide, và setting "Allow transparent header" (chỉ áp dụng khi slideshow là section đầu). Màu chữ/icon header trên ảnh sáng (váy trắng) ra sao (chữ trắng trên nền sáng sẽ trượt)? Mặc định: theo hợp đồng `data-transparent-header-ready` có sẵn; màu header do designer chốt.
15. Vị trí điều khiển: `slideshow_02.png` có cột dọc mép phải; preview ảnh 05 có hàng ngang góc đáy-PHẢI (3 vạch + pause); PRD-02 chỉ có `end`/`start` (cột dọc) và `bottom` (giữa đáy). Thiết kế muốn "đáy-phải" làm lựa chọn không? Các điều khiển là block "Controls" riêng có ẩn/hiện: cần giữ block này (và giữ con mắt ẩn/hiện) hay chỉ setting? Mặc định: theo PRD-02, `controls_position` là setting, không phải block; bỏ "đáy-phải".
16. Slide loại Video và Split image: có thuộc PRD-11 không? Ảnh setting có block "Video" (Video, Mobile video) và trường "Split image" (hai ảnh nằm cạnh nhau, không hiện trên mobile; cách hiển thị chưa có ảnh). Video chưa có trong mã tham khảo; có thể là ứng viên LCP (poster) và nặng. Mặc định: chỉ slide Image trong PRD-11; Video và Split image để sau (cần thiết kế riêng, mobile, poster, autoplay/mute/loop).

### Điểm mơ hồ ảnh hưởng nhất tới kiến trúc (để lead bàn)
Q1 (chữ/nút theo slide: slide là block có block con, h1, a11y; ảnh setting nghiêng về theo slide nhưng còn cần xác nhận), Q16 (Video/Split image có trong phạm vi), Q13 (danh sách setting nào giữ; nhiều setting theo slide), Q15 (điều khiển là block "Controls" hay setting; đáy-phải ngoài PRD-02), Q12 (kiểu chuyển "Distortion" vs scroll-snap của carousel), Q11 (chỉ báo tiến độ: carousel chưa có), Q5 (lớp phủ vs 4 cặp tương phản trượt), Q3 (chiều cao khung "Fit screen"/giữ chỗ LCP), Q6 (mobile).
