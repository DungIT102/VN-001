# home-feedback-5: kế hoạch task (PRD-37 vòng 5)
Nguồn: `docs/plans/home-feedback-5.md` (chốt 2026-12-29), code `dev` 1958d50a. Trạng thái: DỰ THẢO.
CR code-reviewer, AA a11y-auditor, FQ functional-qa, PA perf-auditor. Bằng chứng: log, số của lệnh ở cột Cách kiểm. axe tính mọi mức.

## 0. Tóm tắt
**Đường đầy đủ:** có JS, file dùng chung, ảnh LCP. S, V, P không trùng file: viết song song ở nháp `VN-003-home10`, ghép và thử S → V → P. Mỗi task ≤ 1 ngày.
Số trong mã task là tầng; 04 nằm trong S02, V03, P03; 07 trong AC nhóm A. N/A: S 01, 03 (`carousel-slider.js:66` tự đọc trục) · V 01, 02, 05 (chỉ đổi JS) · P 02, 05 (không CSS, chuỗi mới).

**Rủi ro perf** ((a) ảnh LCP, (b) JS lúc tải, (c) xê dịch, (d) file mọi trang):
- S: (a) có, slide 1, không đổi ảnh · (b) không · (c) có, track đổi trục khi script chạy · (d) có, CSS `carousel`.
- V: (a) không · (b) có, nếu tải trước sớm hơn `load` · (c) không · (d) không.
- P: (a) có, nhường đường cho ảnh LCP · (b) có · (c) có, phần tử nâng cấp muộn · (d) có, layout, `product-card`, `scroll-row`.
→ perf-auditor: có, ở T06.

## 1. AC của block → AC task
| S1 | S2 | S3 | V1 | V2 | P1 | P2 | P3 |
|---|---|---|---|---|---|---|---|
| TS02-N1, N3, TS05-N1 | TS02-N2, N3 | TS02-A1, A2, A3 | TV03-P1 | TV03-N3, P2, P3, T06-P2 | T06-P1, P3, A1 | TP03-N2, N3, N4 | TP01-N2, N3 |

## 2. Lệnh tái hiện (U2)
Mỗi phần một script `hf5-*.cjs` do builder viết; "ca" ở cột Cách kiểm là ca của nó. Gọi `node tools/qa/<tên> <chromium|chrome|firefox|webkit> [ca,…]`; in `FAIL=n`. Trang tĩnh (mặc định, code từ `THEME_DIR`) hoặc cửa hàng (`QA_BASE`), như `cart-drawer-empty.cjs`.
**Nộp hai log:** `THEME_DIR=<thư mục chính>` (1958d50a) ra FAIL ở ca cần sửa, `THEME_DIR=<nháp>` ra FAIL=0.

## 3. Phần S: slideshow
### Task.S02: cột dọc dưới 48em (css-builder)
**Điều phối (viết):** Sửa: `snippets/carousel.liquid`, `sections/slideshow.liquid`, `snippets/slide-frame.liquid`, `blocks/_slide-video.liquid`, `tools/qa/hf5-slideshow.cjs` · Đọc: `assets/carousel-slider.js`, `git show 99b8bd76^:` của bốn file · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: - · Đọc: như trên · Trang thật: có · Chờ: S02, S05 viết xong

**Làm:** Right từ hai slide là cột và track dọc ở mọi bề rộng; chữ chừa cột; khung đủ cao; sửa chú thích, `@param` ghi "from 48em". **Không:** đổi JS, setting, màu dấu, Bottom, giao diện từ 48em.

**LƯU Ý**
1. Luật cột đang ở trong mốc 48em (`carousel.liquid:397-436, 545-556`). Giới hạn cỡ dấu, nút ở `:558-568` là sửa a11y vòng 4: phải còn, cho cả cột.
2. `slideshow.liquid:107-110, 116-119` để chiều cao `auto`: track dọc cao bằng tổng các slide, hết cuộn. Chỉ giữ cho Bottom, một slide; Right cần chiều cao xác định kèm sàn rem khi chữ lớn (mẫu `:143-145`), ở cả bốn cỡ khung.
3. Vòng 3 chừa 64 px theo rem, chữ 200 % thành 128 px: quá rộng ở 320. Phần chừa phải theo cỡ cột đã giới hạn.
4. `_slide-video.liquid:204-210` nâng nút video tránh hàng dấu ở đáy; ở Right thì lại chạm cột: chỉ nâng khi Bottom.
5. Giữ `slideshow.liquid:121-123` và `:131-140` (đĩa tối, dấu trắng đặc) cho cả cột.
6. Không đạt A1 thì `HỎI LEAD`, không nới.

Thử: `qa-slideshow`, `qa-slideshow-video`, `qa-slideshow-controls-all`, `/`. Hồi quy: `qa-announcement-bar`, `qa-quick-view`, `qa-main-product`.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TS02-N1 | Right, 2 và 5 slide, 320, 375, 767 px: `scroll-snap-type` của track là `y mandatory`; dấu và nút dừng một cột, giữa theo chiều dọc, bên phải; vuốt dọc 60 % khung đổi đúng 1 slide, trang cuộn 0 px; vuốt ngang 60 % đổi 0 slide | ca `axis,swipe`, Chromium (chạm CDP, đã bấm nút dừng) | lead |
| AC-TS02-N2 | Như N1: ở slide cuối vuốt lên một lần, ở slide đầu (trang đã cuộn 200 px) vuốt xuống một lần: `scrollY` đổi ≥ 50 px đúng hướng | ca `chain`, Chromium | lead |
| AC-TS02-N3 | Computed style của controls, dấu (kèm `::before`, `::after`), nút dừng, track, chữ, nút video: 0 khác 1958d50a ở: Bottom 320, 375, 767; Right, Bottom 768, 1440; ba trang hồi quy 375, 1440. Không tính biến CSS | ca `same` | lead |
| AC-TS02-N4 | Ở slide 2, đổi 375 → 1024 → 375: vẫn slide 2, trục dọc, 0 lỗi console | ca `resize`, ba trình duyệt | lead |
| AC-TS02-P1 | QC1: slideshow tự gây ≤ 0,01 lúc tải và khi đổi slide, 375, Right, bốn cỡ khung. QC8: không `opacity: 0`, hiện dần, `content-visibility` trên phần tử LCP | ca `cls` (chặn font), đọc diff | lead |
| AC-TS02-A1 | QC3, S3: Right, Bottom × 320, 375 px × cao 600, 812 × chữ 100, 200 % × bốn cỡ khung × slide ảnh, video: nút video, nút dừng, hàng dấu, chữ giao nhau 0 px²; chữ nằm trọn trong khung slide; 0 cuộn ngang. Đo chữ có sẵn ở bốn trang thử | ca `overlap` (đổi lớp cỡ khung, vị trí tại chỗ) và `slide-video-controls.cjs` đều FAIL=0, ba trình duyệt | AA |
| AC-TS02-A2 | QC2: dấu ≥ 3:1 với phần kề, 375, Right và Bottom, trên ảnh thật, nền trắng, nền đen; dấu hiện tại khác bằng độ dài | ca `contrast`, đo điểm ảnh | AA |
| AC-TS02-A3 | QC4, QC5: cột ở 320 × 600, chữ 100, 200 %: Tab tới từng dấu và nút dừng, vòng focus thấy trọn, còn thấy ở `forced-colors`; mỗi mục ≥ 24×24; axe 0 vi phạm | Tab thật kèm ảnh, `gate.cjs` | AA |
| AC-TS02-R1 | Q00: theme check 0 lỗi, `validate_theme` đạt, `stylesheet-comments.cjs` không thêm FAIL; 0 khai báo lặp `base.css` hay giữa hai mốc 48em, trừ khi chú thích nêu lý do; QC7: ghi byte; chỉ 4 file theme; chú thích đúng hành vi mới | lệnh, `git diff`, bảng đối chiếu | CR |

### Task.S03: dấu theo đúng slide cao hơn khung (js-builder, lead thêm 29-12)
**Điều phối (viết):** Sửa: `assets/carousel-slider.js`, `tools/qa/hf5-slideshow.cjs` · Đọc: `snippets/carousel.liquid`, `sections/slideshow.liquid` · Trang thật: không · Chờ: S02
Vì sao: slide dưới 48em cao thêm theo chữ (tới 2,87 lần khung ở chữ 200 %), mà `carousel-slider.js:86-94` chỉ nhận slide khi ≥ 60 % CỦA SLIDE lộ ra: trên 1,67 lần khung thì không bao giờ nhận. Thử: `qa-slideshow-controls-all`, `qa-announcement-bar`, `qa-quick-view`, `qa-main-product`.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TS03-N1 | Right, 375 px, slide cao 1,2; 1,8; 3 lần khung, vuốt và bấm dấu, đi tới và lùi: dấu hiện tại, `index`, slide thấy nhiều nhất trong khung là một; vùng live báo mỗi slide một lần | ca `tall`, ba trình duyệt; 1958d50a hoặc bản chưa sửa ra FAIL | lead |
| AC-TS03-N2 | Slide không cao hơn khung, dọc và ngang, thanh `bar`, album: số lần gọi `show()`, thứ tự, thời điểm đổi như bản chưa sửa | ca `tall-same`, ba trình duyệt | CR |
| AC-TS03-N3 | Tự chạy, nút dừng, kéo bánh xe từ 48em: slide cao không bị nhảy qua khi khách đang đọc giữa slide | ca `tall` | lead |
| AC-TS03-N4 | (thêm sau code review) Cửa sổ 320 × 256 (1280 zoom 400 %) và 640 × 400, slide cao 2 lần khung, lăn chuột: đọc được hết chữ, tới được nút cuối slide, rồi mới sang slide sau; slide không cao hơn khung: một nấc một slide như cũ | ca `wheel-tall`, Chromium, Firefox; bản chưa sửa ra FAIL | lead |
| AC-TS03-N5 | (thêm) Bấm dấu qua lại giữa slide cao và slide thường, 320 px, chữ 200 %: suốt lượt trượt không hở nền, không đè quá 1 px | ca `glide-tall`, chụp từng khung hình | lead |
| AC-TS03-N6 | (lead thêm 29-12 9:4x) Bàn phím, track dọc, focus ở track, cùng hai cửa sổ của N4: ArrowDown/ArrowUp ở slide cao đi hết phần còn lại của slide rồi mới đổi slide, slide thường một phím một slide như cũ; ở cuối track PageDown và Space, ở đầu track PageUp: `scrollY` đổi ≥ 50 px đúng hướng | ca `keys-tall`, Chromium, Firefox, WebKit; bản chưa sửa ra FAIL | lead |
| AC-TS03-P1 | Không đọc layout trong callback; số mốc `threshold` ít nhất mà đạt N1; ghi byte | đọc, `js-size.cjs` | CR |
| AC-TS03-R1 | theme check 0 lỗi; chỉ 2 file; chú thích đầu file đúng | diff | CR |

### Task.S05: chuỗi giải thích (liquid-builder)
**Điều phối:** Sửa: `locales/en.default.schema.json` · Đọc: `sections/slideshow.liquid` · Trang thật: không · Chờ: -
LƯU Ý: sửa dòng 480. Nhóm P, A: không áp dụng, chỉ là chữ trong editor.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TS05-N1 | `controls_position.info` nói đủ: mọi cỡ màn hình; Right vuốt dọc, cuộn qua hết slide trước; Bottom vuốt ngang. ≤ 180 ký tự | đọc | CR |
| AC-TS05-N2 | Editor hiện câu này dưới "Controls position", không phải khóa thô | mở editor, ảnh; không được thì CHỜ NGƯỜI | lead |
| AC-TS05-R1 | Đúng một dòng đổi, theme check 0 lỗi | `git diff --stat` | CR |

## 4. Phần V: video bộ đồ
### Task.V03: tải trước, dùng lại phần tử (js-builder)
**Điều phối (viết):** Sửa: `assets/shoppable-gallery.js`, `assets/look-view.js`, `tools/qa/hf5-look-video.cjs` (chỉ khi cần: `blocks/_gallery-image.liquid`) · Đọc: `assets/video-player.js`, `sections/shoppable-gallery.liquid`, `snippets/video-source.liquid` · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: - · Đọc: hai file JS · Trang thật: có · Chờ: V03 viết, S ghép xong

**Hợp đồng:** `shoppable-gallery.js` quyết lúc nào, bộ nào; `look-view.js` nhận phần tử đã chuẩn bị, không có thì chép `<template>` như cũ. Bắt đầu khi section cách khung nhìn ≤ 1 chiều cao màn hình VÀ sau `load`. "Bộ gần nhất": bộ có video lộ ra nhiều nhất, bằng nhau thì theo thứ tự HTML; mỗi lúc một video, đổi bộ thì gỡ nguồn cũ. `saveData` hoặc `prefers-reduced-motion`: vẫn tải hai file JS, không tải video.

**LƯU Ý**
1. Video còn trong `<template>` thì không tải: phải đưa vào tài liệu chính. WebKit có thể không nâng cấp phần tử từ `importNode` (`look-view.js:148`): thử `video-player.js` về trước, về sau.
2. Đóng cửa sổ, đổi bộ thì `stopVideos` (`look-view.js:40-47`) xóa nguồn: phần tử chỉ dùng được một lần. Qua mốc 48em thì `<source media>` đổi bản: bỏ phần tử đã chuẩn bị.
3. `preload="auto"` có thể tải nhiều MB với bản 7,2 Mbps: đo `metadata` và `auto`, chọn cách ít nhất mà đạt P1; > 2 MB mỗi video thì báo lead.
4. Chromium của Playwright không giải mã H.264: đo bằng `chrome`. Báo danh sách bản (cạnh, Mbps, MB) của hai video trên `/`.

Thử: `/` (bộ 2, 4 có video), `qa-hf4` (section đứng đầu trang), `qa-home-h3-gallery` (ba section).

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TV03-N1 | Dừng ở section 3 s rồi mở bộ đã chuẩn bị: `<video>` trong cửa sổ là chính phần tử đó (`===`), phát tắt tiếng, có nút dừng | ca `reuse`, chrome, WebKit | lead |
| AC-TV03-N2 | QJ7: chạm ngay khi vừa cuộn tới; mở bộ khác bộ đã chuẩn bị; bộ trước, sau trong cửa sổ; đóng rồi mở lại; qua 48em: mở một lần, đúng video phát. `look-view.js` lỗi: tới trang sản phẩm; `video-player.js` lỗi: còn điều khiển gốc | ca `early,other,step,again,resize,broken`, tĩnh, ba trình duyệt | FQ |
| AC-TV03-N3 | `saveData`, và riêng `prefers-reduced-motion`: 0 request mp4 trước khi chạm; chạm vẫn mở cửa sổ | ca `save,motion` | lead |
| AC-TV03-N4 | QJ8: gắn, gỡ, gắn lại 2 lần: 1 bộ listener, 0 lỗi console; hai instance độc lập; gỡ khi đang tải thì request video dừng | ca `lifecycle` | CR |
| AC-TV03-P1 | V1: 375 px, 9 Mbps, trễ 80 ms, dừng ở section 3 s: từ `pointerdown` tới khung hình đầu (`requestVideoFrameCallback`), bộ 2 và 4, ≥ 5 lượt mỗi bản, xen kẽ: lượt chậm nhất của bản mới < lượt nhanh nhất của bản cũ; nộp mọi lượt | ca `speed`, chrome, cửa hàng; bản cũ trả qua `page.route` | lead |
| AC-TV03-P2 | V2: `/` ở 375, 1440, không cuộn, tới `load` + 5 s: 0 mp4 của bộ đồ, 0 `look-view.js`, 0 `video-player.js` do script gọi. Không tính thẻ của section Video (initiator `parser`). `qa-hf4`: request tải trước đầu tiên sau `loadEventEnd` | ca `idle` | lead |
| AC-TV03-P3 | Ghi byte tải trước mỗi video và tổng khi lướt qua không chạm; QJ1: 0 tác vụ > 50 ms do hai file này ở CPU ×4 | ca `bytes`, trace | lead |
| AC-TV03-A1 | QJ5, QJ6: mở, đóng bằng chuột, Enter, Space: focus vào cửa sổ, về đúng link; câu báo, tên nút như 1958d50a; axe 0 vi phạm trong cửa sổ, 320, 375 px × cao 600, 812 × chữ 100, 200 % | ca `focus`, `home-feedback-4.cjs`: 0 FAIL, trừ dòng "1 …" (slideshow vòng 4) | AA |
| AC-TV03-R1 | Hàm ≤ ~40 dòng; `catch` có lý do; chỉ file được giao; ghi byte JS; theme check 0 lỗi | đọc diff, `js-size.cjs` | CR |

## 5. Phần P: hoãn JS trang chủ
### 5.1 Hợp đồng Liquid ↔ JS
1. **Thẻ hoãn:** `<script type="text/late" data-late="module|classic" src="…"></script>`: `module` thay `type="module"`, `classic` thay `defer`; giữ `src` vì `cart-drawer-empty.js:21` đọc `script[src]`.
2. **Khi nào hoãn:** `template.name == 'index'`, không `request.design_mode`, `section.index` khác `nil`, và (`section.location` khác `template` hoặc `section.index > 2`). Còn lại in đúng thẻ gốc, từng ký tự.
3. **Phần nạp:** `<script>{{ 'late-scripts.js' | inline_asset_content }}</script>` ngay trước `</head>`, chỉ ở `index`, không `design_mode`. Script thường, không `import`/`export` ở mức file; bộ lọc này chỉ nhận file dưới 15 KB.
4. **Chạy** một lần, ở `load` hoặc `pointerdown`/`touchstart`/`keydown` đầu tiên (nếu chưa thì chờ `DOMContentLoaded`). Mỗi `src` một phần tử `<script>` đúng loại, `async = false`, thêm theo thứ tự HTML; file lỗi không chặn file sau.
5. **Không** sự kiện, biến toàn cục mới. Dấu hiệu sẵn sàng:

| Thao tác giữ | Sẵn sàng khi |
|---|---|
| `submit` của `form[data-product-card-form]`, `form[data-product-set]` | có `window.productCardQuickAdd`, `cart-drawer` đã định nghĩa (nếu trang có); form bộ thêm: `product-set.js` đã chạy |
| `click` `a[data-quick-view]`, từ 48em | như thẻ, và có `[data-quick-view-root]` |
| `click` `[data-look-open]` | `shoppable-gallery` đã định nghĩa |
| `click` `[data-collection-tab]`, `[data-section-tabs] a`, `[data-outfit-tabs] a` | phần tử `collection-tabs`, `section-tabs`, `outfit-set` chứa nó có `data-upgraded` |
| `change` `[data-swatch-url]` | có `productCardQuickAdd` |

### 5.2 Thao tác × khoảng chờ
**G** = chặn việc gốc, giữ, phát lại đúng một lần khi sẵn sàng. **Gốc** = trình duyệt tự làm. "=A" = như cột A. Quá giờ = 5 s từ lúc bấm.

| Thao tác | A. Trước `load` | B. Đang tải file | C. File lỗi | D. Quá giờ | E. Bấm hai lần | F. Rời trang, quay lại |
|---|---|---|---|---|---|---|
| Thêm giỏ ở thẻ | G: +1 dòng, ngăn giỏ mở | =A | gửi thường đúng nút đã bấm, sang `/cart` | =C | 1 POST | bỏ lượt, 0 POST, nút hết bận |
| Thêm cả bộ | G: + mọi món, ngăn giỏ mở | =A | gửi thường, sang `/cart` | =C | 1 POST | như dòng trên |
| Thêm một món của bộ | không có nút: 0 `data-set-add-one` trong `.liquid` | =A | =A | =A | =A | =A |
| Xem nhanh, ≥ 48em | G: hộp thoại mở | =A | tới trang sản phẩm | =C | 1 hộp thoại | bỏ lượt |
| Xem nhanh, < 48em | Gốc: tới trang sản phẩm | =A | =A | =A | chuyển trang 1 lần | trang thường |
| Mở bộ đồ | G: cửa sổ mở | =A | tới sản phẩm đầu | =C | 1 cửa sổ | bỏ lượt |
| Tab bộ sưu tập | G: tab chọn, URL giữ nguyên | =A | tới trang bộ sưu tập | =C | tab bấm sau cùng | bỏ lượt |
| Tab bộ outfits | G: tab chọn, URL giữ nguyên | =A | link `#…` hiện đúng bộ | =C | tab bấm sau cùng | bỏ lượt |
| Ảnh nhỏ trong bộ | G: đổi thẻ | =A | tới trang sản phẩm | =C | ảnh bấm sau cùng | bỏ lượt |
| Mũi tên hàng cuộn | ẩn (`scroll-row.liquid:96`), vuốt được | =A | =A | =A | không bấm được | như lúc rời |
| Accordion footer | Gốc: mở, đóng | Gốc; file về: giữ trạng thái | Gốc | Gốc | mở rồi đóng | như lúc rời |
| Ô tìm quốc gia | hộp mở, danh sách đủ, ô ẩn | file về: ô hiện, focus không nhảy | danh sách đủ, ô ẩn | =C | hộp mở 1 lần | như lúc rời |
| Phát section Video | Gốc: điều khiển gốc phát | file về: video không ngắt | Gốc | Gốc | phát rồi dừng | như lúc rời |
| Chọn màu trên thẻ | G: đổi ảnh, link, cỡ, trước lượt thêm giỏ sau nó | =A | chỉ nút tròn đổi | =C | màu chọn sau cùng | theo màu đang chọn |

### Task.P01: in thẻ (liquid-builder)
**Điều phối (viết):** Sửa: `layout/theme.liquid`, `snippets/late-script.liquid` (mới), `snippets/product-card.liquid`, `snippets/scroll-row.liquid`, `snippets/localization-form.liquid`, `sections/collection-tabs.liquid`, `sections/outfits.liquid`, `sections/shoppable-gallery.liquid`, `sections/video.liquid`, `sections/site-footer.liquid`, `sections/newsletter-popup.liquid` · Đọc: `assets/cart-drawer-empty.js` · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: - · Đọc: như trên · Trang thật: có · Chờ: P01, P03 viết, V ghép xong

**LƯU Ý**
1. `section.index` đếm từ 1 trong TỪNG nhóm, là `nil` trong editor và Section Rendering API (tài liệu Shopify). Quên `location` thì footer không hoãn.
2. Điều kiện chỉ ở snippet mới: nhận thẻ gốc, in thẻ gốc hoặc thẻ hoãn. 9 file kia chỉ thay dòng thẻ script.
3. Pop-up vừa gửi form (`newsletter-popup.liquid:9-23`) in thẻ gốc: `<dialog open>` đã mở sẵn.

Thử: `/`, `qa-home-h2-tabs`, `qa-main-collection`, `qa-quick-view`, `qa-main-cart`, `qa-complementary`.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TP01-N1 | `/`: 11 file (`collection-tabs`, `scroll-row`, `section-tabs`, `product-card`, `product-set`, `outfit-set`, `shoppable-gallery`, `video-player`, `localization-search`, `footer-accordion`, `newsletter-popup`) chỉ có thẻ hoãn, đúng loại, đủ `src`; `qa-home-h2-tabs`: section 1, 2 thẻ gốc, 3, 4 hoãn | `curl`, bảng đếm | lead |
| AC-TP01-N2 | Thẻ `<script>` (bỏ phiên bản trong URL) giống hệt bản trước P ở collection, product, cart, search, `/?section_id=cart-drawer-empty`; ở đó 0 `text/late`, 0 phần nạp | `curl` trước, sau khi ghép; diff rỗng | lead |
| AC-TP01-N3 | Editor, trang chủ: 0 `text/late`; thêm, sửa, đổi chỗ "Collection tabs" và "Shop our favorite looks": tab, cửa sổ chạy | editor thật; không được thì CHỜ NGƯỜI | lead |
| AC-TP01-N4 | Pop-up vừa gửi form (được, lỗi): thẻ gốc, hộp thoại mở như trước | `newsletter-popup-t03b-post.cjs` | CR |
| AC-TP01-P1 | QH6: 0 script chặn hiển thị thêm; `/` có đúng 1 phần nạp, 0 request cho nó | HTML render | CR |
| AC-TP01-A1 | QH8: tắt JS ở `/`, 375, 1440: thêm giỏ, link tab, link bộ đồ, video, footer như bản trước | `hf5-late-js.cjs` ca `nojs` | FQ |
| AC-TP01-R1 | `text/late` chỉ có ở snippet mới và `late-scripts.js`; snippet có `{% doc %}`; `naming.cjs check` file mới FAIL=0; theme check 0 lỗi; `validate_theme` đạt | grep, lệnh | CR |

### Task.P03: phần nạp, giữ lượt bấm (js-builder)
**Điều phối (viết):** Sửa: `assets/late-scripts.js` (mới), `tools/qa/hf5-late-js.cjs` · Đọc: 11 file JS ở TP01-N1, `assets/cart-drawer.js` · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: - · Đọc: `assets/late-scripts.js` · Trang thật: có · Chờ: P01 ghép

**LƯU Ý**
1. File về chưa phải sẵn sàng: ba loại tab còn `import(product-tabs.js)` (`collection-tabs.js:93`, `section-tabs.js:31`, `outfit-set.js:37`), phát lại sớm là chuyển trang. Vỏ xem nhanh do `outfit-set.js:16-20` đưa vào.
2. Phát lại form bằng `requestSubmit(nút)`, cả ở đường lui: nút cỡ mang mã biến thể, `form.submit()` làm mất.
3. Phát lại click bằng `MouseEvent` giữ `detail` (`look-view.js:103` đọc). Không giữ click có phím bổ trợ, nút giữa, đã `defaultPrevented`.
4. Nút của form đang giữ có `data-loading`, `aria-disabled`; gỡ NGAY trước khi phát lại (`product-card.js:236` bỏ qua nút bận).
5. `product-set.js` cần `product-card.js` chạy trước. File vừa có thẻ gốc vừa có thẻ hoãn chỉ tác dụng một lần.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TP03-N1 | Mỗi `src` chạy một lần, đúng thứ tự HTML; chặn một file bất kỳ, các file sau vẫn chạy | ca `order,blocked`, ba trình duyệt | FQ |
| AC-TP03-N2 | Cột A, B của 5.2: mọi ô đúng (file trễ 2 s; 375 chạm; 1440 chuột và Enter) | ca `early,loading`: tĩnh ba trình duyệt, cửa hàng Chromium | FQ |
| AC-TP03-N3 | Cột C, D: mọi ô đúng; file về muộn: không làm lại | ca `broken,timeout` | FQ |
| AC-TP03-N4 | Cột E, F: mọi ô đúng; `/cart.js` đúng số món | ca `twice,leave` | FQ |
| AC-TP03-N5 | File JS khác tên miền trang: 11 file vẫn chạy, 0 lỗi console | ca `cross` | CR |
| AC-TP03-P1 | `/` ở 375, không chạm: 0 request của 11 file trước `loadEventStart`, đủ 11 sau đó. QJ1: 0 tác vụ > 50 ms do phần nạp ở CPU ×4 | ca `network`, trace | lead |
| AC-TP03-P2 | QJ2: chạm đầu tiên là thêm giỏ, trước `load`: tới khung hình kế ≤ 200 ms ở CPU ×4, cả 5 lượt | ca `inp` | lead |
| AC-TP03-A1 | QJ5, QJ6: phát lại hay lui: focus không rơi về `body`; vùng live báo mỗi kết quả đúng một câu; nút đang giữ vẫn nhận focus | ca `focus`, ba trình duyệt | AA |
| AC-TP03-R1 | Xong việc còn 0 listener, 0 hẹn giờ; đúng 5.1; hàm ≤ ~40 dòng; ghi byte | đọc, ca `cleanup` | CR |

## 6. Task.T06: đo và quyết định giữ P (perf-auditor)
**Điều phối:** Sửa: - · Đọc: - · Trang thật: đo · Chờ: V03 (P2); P01, P03 (còn lại)
LƯU Ý: cần hai theme (câu hỏi 2); máy rảnh, `benchmarkIndex` dưới 2000 thì bỏ cả cặp lượt.
Lệnh, từ `tools/`: `BLOCK=theme MSYS_NO_PATHCONV=1 node qa/lighthouse-ab.mjs "/" mobile 5 <outDir> <theme trước> <theme sau>`.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-T06-N1 | Ghi GIỮ hoặc BỎ P; T06-P1 không đạt thì BỎ (gỡ P01, P03) | đọc | lead |
| AC-T06-P1 | S+V so với S+V+P, `/` mobile, ≥ 5 cặp xen kẽ: LCP lớn nhất của bản sau < LCP nhỏ nhất của bản trước | lệnh trên, JSON từng lượt | PA |
| AC-T06-P2 | Q0, V2: 1958d50a so với S+V, `/` mobile, 5 cặp: trung vị Perf, LCP bản sau nằm trong khoảng đo bản trước, hoặc tốt hơn | lệnh trên | PA |
| AC-T06-P3 | CLS ≤ 0,1 ở `/`, 375, 1440, kể cả khi cuộn tới footer trước `load` | `hf5-late-js.cjs` ca `cls` | PA |
| AC-T06-A1 | Accessibility = 100 ở `/`, mobile, desktop | các lượt trên, thêm 1 lượt desktop | PA |
| AC-T06-R1 | Hai theme chỉ khác phần đang đo | so file | lead |

## 7. Lượt trang thật
Tối đa 2 AC hoặc 1 trình duyệt; TS02-A1, TV03-P1, TP03-N2, T06-P1, T06-P2 đi riêng. TP01-N2: chụp HTML TRƯỚC khi ghép P.
CHỜ NGƯỜI: iPhone thật (vuốt dọc; tải trước video), NVDA/VoiceOver.

## 7b. Task.G1, G2: góp ý xem trên iPhone 8 Plus (người dùng 29-12 17:12, ảnh `Desktop/test-iphone 8 plus themes/test__mobile__01..04.jpg`)
Safari đời cũ (iPhone 8 Plus dừng ở iOS 16) bỏ cả khai báo `text-decoration: underline <độ dày>`; WebKit 27 của Playwright hiểu nên máy ta không thấy lỗi.

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG1-N1 | 0 khai báo `text-decoration` có độ dày hay biến ở `sections`, `blocks`, `snippets`, `assets`, `layout`; 4 chỗ (`_collection-tab`, `outfits` ×2, `product-recommendations`) tách thành `text-decoration: underline` và `text-decoration-thickness` | Grep ra 0 | CR |
| AC-TG1-N2 | Tab đang chọn vẫn gạch chân cùng độ dày, cùng khoảng cách ở Chromium, Firefox, WebKit; tab khác không gạch; tab `_collection-tab` đang tải vẫn nét đứt | computed style | CR |
| AC-TG1-R1 | Chỉ đổi khai báo đó; theme check 0 lỗi | git diff | CR |
| AC-TG2-N1 | Mở bộ đồ có video ở 375 khi file mp4 bị giữ 5 s: vùng video hiện ảnh bìa ngay khung hình đầu, không bao giờ trống; ảnh dùng lại đúng file ngoài lưới (0 request ảnh bìa lớn phải chờ) | chụp ảnh, log mạng | lead |
| AC-TG2-N2 | Video có hình thì che kín ảnh bìa; tạm dừng, lỗi video, giảm chuyển động, bấm mũi tên sang bộ khác: đúng như trước, không trống | `hf5-look-video.cjs`, tay | lead |
| AC-TG2-A1 | Ảnh bìa `alt=""`, không thêm điểm dừng focus; axe cửa sổ 0 vi phạm | axe | lead |
| AC-TG2-P1 | So `metadata`, `auto`, hai bộ cùng lúc: thời gian chạm tới khung hình đầu và số byte, ở 9 Mbps và 3 Mbps; chọn mức có số đo tách hẳn | `look-video-start.cjs` | lead |
| AC-TG2-P2 | Lúc tải trang không thêm request; CLS 0 | log mạng | lead |

## 7c. Task.G3: ảnh, video riêng cho điện thoại ở block "Gallery image" (người dùng 29-12: "Để cái hiện tại là cho desktop thêm 2 mục cho image và video cho phone để tối ưu hiệu năng")
**Người dùng đổi cùng ngày: "cho tôi thêm video for phones thôi còn hình ảnh thì không cần nữa".** Chốt: CHỈ một setting mới `mobile_video` (như `_slide-video`, `video`), mốc 48em; `image`, `video` giữ nguyên id. Video điện thoại = `mobile_video`, trống thì `video`; chỉ có `mobile_video` thì dùng cho cả hai. Ảnh bìa = `image`, trống thì ảnh xem trước của `video`, rồi của `mobile_video`. Không `mobile_image`, không `<picture>`, `poster` giữ như cũ.

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG3-N1 | `mobile_video` trống: HTML in ra như trước | so HTML | lead |
| AC-TG3-N2 | Có `mobile_video`: 375 chỉ tải video điện thoại, 1440 chỉ tải video desktop, kể cả lượt tải trước; đổi cỡ màn hình thì đúng bản | fixture `index.qa-hf5-g3`, log mạng | lead |
| AC-TG3-N3 | Chỉ `mobile_video`; `image` + `mobile_video`; không video: hiện đúng quy tắc trên, không khung trống, nút Play và cửa sổ khớp | fixture | lead |
| AC-TG3-A1 | Nhãn video lấy từ video có mặt; axe lưới và cửa sổ 0 vi phạm | axe | lead |
| AC-TG3-P1 | CLS 0; lúc tải trang 0 request video | log mạng | lead |
| AC-TG3-R1 | Nhãn, chú thích theo mẫu `slide.settings.mobile_*`; không id cũ nào đổi; theme check 0 lỗi, validate_theme đạt | diff | CR |

## 7d. Task.G4: section Video (người dùng 29-12, sau khi được nêu Được/Mất)
Người dùng: "Chọn phương án B. Tuy nhiên ở section video thêm setting mới là autoplay và mute sound thay vì để autoplay với lựa chọn quá dài. Chỗ autoplay thì thêm chú thích là play in loop luôn". Cái mất của B người dùng chấp nhận: khách cảm ứng không thấy nút dừng khi video tự chạy (WCAG 2.2.2 gây tranh cãi; nút vẫn còn, phủ kín khung, có tên cho trình đọc màn hình, hiện lại khi focus bằng bàn phím).
Lead chốt: bỏ select `playback`; checkbox `autoplay` (mặc định tắt) và `mute_sound` (mặc định bật). Trình duyệt chặn tự chạy có tiếng, nên bật `autoplay` thì luôn tắt tiếng và `mute_sound` ẩn đi (`visible_if`). Section này thôi đọc `settings.video_sound`; mục đó còn dùng cho video sản phẩm. Dữ liệu cũ: chỉ theme demo lưu `playback: auto` (`dev-test`, local không có): lead đổi thành `autoplay: true` khi đẩy.

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG4-N1 | `autoplay` bật: `data-mode="auto"`, `muted`, `loop`; tắt: `click`, không `loop`, `muted` theo `mute_sound` | HTML fixture | lead |
| AC-TG4-N2 | Cảm ứng, tự chạy: nút Pause hiện rồi mờ hẳn sau 3 s; chạm khung thì dừng, nút Play hiện và ở lại; chạm nữa thì chạy, lại mờ sau 3 s | Playwright cảm ứng, 3 trình duyệt | lead |
| AC-TG4-N3 | Chuột: như trước (ẩn khi chạy, hiện khi rê) ; chế độ bấm: như trước | Playwright | lead |
| AC-TG4-A1 | Nút luôn trong cây truy cập, tên đổi Play/Pause; focus bằng phím thì hiện, không mờ; giảm chuyển động: không tự chạy, nút Play hiện; axe 0 | Playwright, axe | lead |
| AC-TG4-R1 | Nhãn ngắn, không còn khóa locale thừa, không file nào còn đọc `playback`; theme check, validate_theme đạt | Grep | CR |

## 7e. Task.G5: video không chạy khi sang bộ đồ bằng next/prev (người dùng 29-12 19:12, `set outfit__khi bấm xem kiểu next_prev__01..03.jpg`)
Bấm thẳng vào bộ có video thì chạy; sang bằng next/prev thì chỉ thấy ảnh, nút đã là Pause. Ảnh trắng ở G2 ("Look 2 of 4") cũng là đường này. Đo (`round5/g5-step.cjs`): ở đường next/prev, `<video>` vào trang với `networkState` 3 (NO_SOURCE), vì bản sao từ `<template>` đã chọn nguồn trong tài liệu trơ; Chromium, Firefox tự chọn lại, Safari đời cũ NGHI treo `play()` (không có máy để xác nhận). Đường bấm thẳng (`prepareVideo`) có `adoptNode` + `preload` + `load()`.
Chốt: mọi đường lấy media của bộ đồ dùng CHUNG một hàm dựng như `prepareVideo`; không tải trước bộ kế.

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG5-N1 | Next, prev, bấm thẳng (đã và chưa chuẩn bị): lúc vào trang `networkState` không phải 3, đã gọi `load()` một lần; video chạy | `g5-step.cjs` ba trình duyệt | lead |
| AC-TG5-N2 | Không tải trùng một file; giữ hành vi cũ khi lỗi file, tiết kiệm dữ liệu, giảm chuyển động, bấm nhanh liên tiếp | `hf5-look-video.cjs` | js-builder |
| AC-TG5-A1 | Focus, câu báo "Look x of y", nhãn nút như trước | `hf5-look-video.cjs` | js-builder |
| AC-TG5-R1 | Một nguồn sự thật cho việc dựng media; diff nhỏ; ghi byte | diff | CR |

## 7f. Task.G6, G7: góp ý iPhone 8 Plus (người dùng 29-12 21:07, ảnh `outfit__loading__01, 02.jpg`, `Kẻ trắng dưới header__mobile.jpg`)
**G6, dữ kiện:** bấm lại sản phẩm đã xem thì gọi máy chủ lại (`round5/g6-look.cjs`: 741–5.372 ms mỗi lần, mọi trình duyệt), vì `takeHtml` xóa sau một lần dùng và chỉ gọi sẵn sản phẩm ĐẦU lúc `pointerdown`. Cỡ một sản phẩm: `look-product` 0,6–1,0 KB gzip, `quick-view` 1,7–2,1 KB (`round5/g6-size.cjs`).
**Chốt:** (a) giữ HTML đã tải theo URL, dùng lại; (b) phần này gần màn hình: gọi sẵn MỌI sản phẩm của bộ lộ nhiều nhất, từng cái một; (c) `pointerdown`, chuột rê vào, mở, next/prev: bộ đó chạy trước, rồi sản phẩm đầu của bộ kế và bộ trước; (d) chữ "Loading…" chỉ hiện khi chờ quá 400 ms. Thay quyết định K1 "chỉ sản phẩm đầu, lúc nhấn".

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG6-N1 | Bấm lại sản phẩm đã tải, kể cả đóng rồi mở lại cửa sổ: 0 request; cột không trống ở khung hình nào; không hiện "Loading…" | ca mới, 3 trình duyệt; `g6-look.cjs` | js-builder, lead |
| AC-TG6-N2 | Gần màn hình (sau `load`, sau lần cuộn đầu, bộ đứng yên 200 ms): gọi đủ sản phẩm của bộ lộ nhiều nhất, tối đa 1 request cùng lúc; bấm sản phẩm khi request của nó đang chạy thì dùng chung; sản phẩm bấm khi chưa gọi thì đi ngay, không xếp hàng | ca mới | js-builder |
| AC-TG6-N3 | Bỏ dữ liệu giữ sẵn khi `cart:updated`, `pagehide`, gỡ phần tử; đổi mốc 48em dùng URL section khác. Lỗi, 404, 429: không giữ kết quả lỗi, lúc bấm tải như cũ; 429 thì ngừng gọi trước. `saveData`: không gọi trước, vẫn giữ cái đã tải | ca mới | js-builder |
| AC-TG6-P1 | Không cuộn: 0 request mới | `idle`; `g6-look.cjs` | js-builder, lead |
| AC-TG6-A1 | Chờ quá 400 ms: "Loading…" hiện và được đọc một lần; focus, "Look x of y", câu báo giỏ như trước | ca cũ và ca mới | js-builder |
| AC-TG6-N4 | Tên sản phẩm trong cửa sổ bộ đồ nhỏ hơn: điện thoại 14 → 13 px (`body-lg`; giá đang 12 px); từ 48em 36 → 24 px (cỡ `3xl`). Quick view thường KHÔNG đổi | computed style | lead |
| AC-TG6-R1 | Một nơi giữ HTML; chú thích đầu file đúng; sửa hai chú thích nợ của G5 (`shoppable-gallery.js:239, 241`) | diff | CR |

**G7, dữ kiện:** trên ảnh, thanh thông báo và header đúng chỗ (icon trùng từng px với bản chụp Chromium, thanh cao 42), riêng khối slideshow thấp xuống đúng 1 px. NGHI: Safari cho chữ thông báo hai dòng chiều cao lẻ (WebKit: 20,5 px mỗi dòng), khối cuộn của slideshow bị làm tròn xuống dưới. KHÔNG tái hiện được ở WebKit Windows. Desktop một dòng, cao chẵn 36 px.
**Chốt:** khi header trong suốt nằm trên section đầu, section đó chồng lên thanh phía trên 1 px, nên lệch 1 px cũng không hở.

| AC | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TG7-N1 | Giả lập đúng lỗi (đẩy khối slideshow xuống 1 px): bản cũ có hàng sáng dưới thanh, bản mới không | `g6-line.cjs` | lead |
| AC-TG7-N2 | Header đặc, header dính, CLS như cũ; không thanh thông báo thì mất không quá 1 px trên của slideshow | đo hộp | lead |

## 8. Câu hỏi mở (không trả lời thì theo mặc định)
1. Quá giờ bao lâu? Mặc định 5 s.
2. Theme thứ hai để so? Mặc định lead nhân bản theme review, người dùng cho phép.
3. Hoãn `localization-search.js` của header? Mặc định có.

## Lịch sử
- 2026-12-29: task-planner tạo từ kế hoạch đã chốt.
- 07:2x: lead duyệt G2a, giao S02, P01+S05, P03 viết ở nháp home10; V03 chờ người dùng quyết `preload-near.md`.
- P01, S05 viết xong (liquid-builder): TP01-R1, TS05-N1, R1 tự chấm ĐẠT; N1 đến N4, P1, TS05-N2 CHƯA KIỂM, đo sau khi ghép. Mốc HTML trước P: `tools/qa/.state/hf5-before/`. Ghép: chỉ chép đúng 12 file, cùng lượt với `late-scripts.js`.
- V03 + K1 viết xong (js-builder): trang tĩnh FAIL=0 ba trình duyệt, bản cũ FAIL=8 ở `reuse,k1-reuse`. Tự chấm ĐẠT: TV03-N1 đến N4, R1, TK1-N1, N2, N3, A1, R1; WebKit chưa xét được phát. CHƯA KIỂM (cửa hàng): TV03-P1, P2, P3, A1 (axe), TK1-P1, P2. min+gzip: `shoppable-gallery` 861 → 2.126, `look-view` 2.966 → 3.004. Tắt phần HTML của K1: bỏ dòng gọi `:97` và `prefetchProduct`.
- V03 + K1, code-reviewer vòng 1: KHÔNG ĐẠT, 1 P1 (import sẵn hỏng một lần thì lần bấm sau sang trang sản phẩm), 2 P2 giao sửa cùng lượt (chọn sai bộ lộ nhiều nhất ở 1440; đổi bộ liên tục khi vuốt), ca thử yếu. js-builder sửa: luồng `v-sua`.
- V03 + K1 vòng sửa 1 XONG ở nháp: tĩnh FAIL=0 (chromium 153, firefox 153, webkit 151, webkit SKIP phát video). F1, F2 ĐẠT; F3 ĐẠT khi vuốt nhanh hơn 200 ms. LEAD QUYẾT: chấp nhận vuốt cách 600 ms vẫn `load()` lại (một video mỗi lúc; ca `bytes` trên cửa hàng đo số thật). gzip `shoppable-gallery` 2.295, `look-view` 3.011. Rà lại vòng 1: PASS có ghi chú, 0 P0/P1; TV03-R1, TK1-R1 ĐẠT; TV03-N4, TK1-N3 ĐẠT đọc code. Còn hai P2 (`readied` không xóa trong `redoVideo`; ca `swipe` 600 ms không kiểm `loads > 0`): ĐÃ SỬA, `reclose` FAIL=2 → 0; trọn bộ tĩnh FAIL=0 (chromium 160, firefox 160, webkit 158), theme check nháp 0 lỗi. Còn một điểm chưa thử: bấm bộ KHÁC bộ đã chuẩn bị rồi đóng thì bộ đang lộ không được chuẩn bị lại tới khi cuộn (`takeMedia` gọi `dropVideo`); chỉ mất phần nhanh hơn. Sẵn sàng ghép. Hợp đồng thêm `importAsset` (gallery đưa cho `look-view.js`). CHƯA KIỂM: `speed`, `idle`, `bytes`, `k1-speed`, axe.
- S02 viết xong (css-builder): trang tĩnh 464 lượt đo mỗi ô, 0 đè, 0 cắt, N3 0 khác; bản cũ FAIL=20. Đã GHÉP vào thư mục chính 08:1x cùng dòng locale S05: theme check 0 lỗi, validate_theme đạt 5 file, 7 trang 200. Đang kiểm: a11y-auditor A1, code-reviewer R1. Rủi ro slide cao hơn khung thành Task.S03, luồng `s-slide-cao`.
- S02, S05 code-reviewer: TS05-N1, R1, TS02-N3 (đọc code) ĐẠT; TS02-R1 KHÔNG ĐẠT vì chú thích. Chờ css-builder (sau khi `s-slide-cao` xong): `_slide-video.liquid:154` selector cũ trong chú thích; `slideshow.liquid:62` thiếu "from 48em"; hợp đồng `--stf-carousel-button-fit` ghi ở `carousel.liquid`; đo `--stf-carousel-bar-travel` ở cột dọc 320 × 600 chữ 200 % (`carousel.liquid:572`, nghi `cqi` lấy theo chiều cao). Hai nghi vấn slide cao thành S03-N4, N5.
- S02 a11y-auditor (cửa hàng): TS02-A1 ĐẠT (`slide-video-controls.cjs` và ma trận bốn trang, ba trình duyệt, FAIL=0); TS02-A2 phần ảnh thật ĐẠT (`/` 375: Right 13,0–19,1:1, Bottom 13,85–15,36:1), nền trắng, đen CHƯA KIỂM; A3 CHƯA KIỂM. **P0 (WCAG 1.4.10, 1.4.4), tái hiện được:** lăn chuột bỏ qua phần dưới slide cao: 320 × 256 slide 2 mất 276 px, 320 × 600 chữ 200 % mất 1.516 px (`carousel-slider.js` `onWheel`) = S03-N4, CHẶN nghiệm thu S. P2: ở cuối track, PageDown và Space không cuộn tiếp trang (Tab vẫn thoát).
- S03 (js-builder) viết xong ở nháp, trang tĩnh: N1, N2, N3 FAIL=0 ba trình duyệt (bản cũ `tall` FAIL=9/7/7), P1, R1 tự chấm ĐẠT; 3 mốc [0.22, 0.36, 0.6] phủ slide tới 4,5 lần khung; gzip 3.898 → 3.957. **N4, N5 CHƯA LÀM** (giao trước khi có hai AC này). CHƯA rà code, CHƯA ghép. Hồi quy cần cửa hàng sau khi ghép: `carousel-autoplay`, `carousel-behavior`, `carousel-matrix`, `carousel-tab-a1`, `carousel-focus-link`, `announcement-bar-t04`, `quick-view-t04-func`, `product-media-follow`, `carousel-glide` (`chromium all`), `carousel-editor-select`. Ghi nhận, chưa kiểm Safari thật: script về trễ thì WebKit không giao báo cáo observer đầu tiên, ở cả bản cũ lẫn mới.
- P03: js-builder hết 50 lượt, không báo cáo (45 KB script thử). Code đủ, cú pháp sạch. Lead chạy lại `hf5-late-js.cjs` 08:15: Chromium tĩnh trọn bộ FAIL=0 ERR=0 (bản hoãn đơn giản FAIL=105). Firefox 12 ca đầu PASS, ca `focus` chưa có kết quả.
- P01 + P03 code-reviewer: PASS có ghi chú, 0 P0/P1, 8 P2. ĐẠT: TP01-R1, TP03-N5 (tĩnh), TP03-R1. CHƯA KIỂM: TP01-N4, P1 (cửa hàng). Vòng sửa 1, luồng `p-sua`. LEAD QUYẾT: không bao giờ thêm biến thể khác màu khách đang chọn; phải lui thì sang trang sản phẩm của màu đó (đổi ô "màu rồi cỡ" cột C, D của 5.2).
- P03 vòng sửa 1 (js-builder) viết xong ở nháp, trang tĩnh: F1 (sai màu), F2 (focus; bản trước còn thêm nhầm biến thể), F3 (mailto, tel), F5, F6 FAIL → PASS; F4 chỉ giả lập, bfcache THẬT CHƯA KIỂM. Bản gần cuối trọn bộ: chromium 0 FAIL; firefox `broken` 3 ô (quá 4 s do tải máy), webkit `f3` 2 ô; bản CUỐI chỉ chạy lại `f3`, `broken`, `blocked`, `timeout`, `f1`, `f4`, `cleanup`: PASS. **PHẢI chạy lại trọn bộ ba trình duyệt trên bản cuối, lúc máy rảnh.** 14.525 B raw (trần 15.000), gzip min 2.419. Ô 5.2 đổi theo quyết định: "Thêm giỏ", "màu rồi cỡ" cột C, D sang trang sản phẩm của màu; "Chọn màu" cột D: file về muộn thì thẻ theo màu đang chọn (task-planner sửa bảng).
- LEAD QUYẾT, lệch TP03-R1 "0 listener": `product-card.js` LỖI trên trang có ô màu thì giữ 5 listener, 0 hẹn giờ; chấp nhận, vì gỡ đi thì bấm thêm giỏ gửi sai màu.
- Lỗi NGHI có sẵn, ngoài phạm vi (js-builder đọc liquid, chưa thử): thẻ chỉ còn một biến thể bán được thì "+" luôn thêm biến thể đó, kể cả khi khách đã chọn màu khác đã hết hàng. Tái hiện trước rồi mới mở FIX cho `product-card`.
- 29-12 10:2x: V03 + K1 ĐÃ GHÉP bản chính: theme check 0 lỗi, validate_theme đạt. Cửa hàng, Chrome: TV03-P2 ĐẠT (`idle`, 375, 1440, `qa-hf4`); TV03-P3 ĐẠT (tải trước 316 KB ở 375, 640 KB ở 1440, bộ 7,2 Mbps; 0 tác vụ > 50 ms ở CPU ×4); TV03-A1 ĐẠT (axe 0 ở 8 tổ hợp 320, 375 × 600, 812 × 100, 200 %; `home-feedback-4.cjs` chromium 1440 FAIL=0, 375 FAIL=3 đều là dòng "1 …" đã loại trừ). gzip 2.406, 3.011. CHƯA KIỂM: TV03-P1 `speed`, TK1-P2 `k1-speed` (cần máy rảnh).
- 29-12 10:2x: S03 N4, N5, N6 js-builder viết xong ở nháp, trang tĩnh: chromium, firefox FAIL=0 (`wheel-tall`, `glide-tall`, `keys-tall`), webkit `keys-tall` FAIL=0; bản cũ chromium FAIL=49. gzip 3.957 → 4.503. LEAD DUYỆT: dòng ca `tall wheel 1024` đổi `3,4,3,2` → `3,3,3,2`, vì slide đó cao 3 khung và N4 đòi đọc hết slide; phải chạy lại `tall`. CHƯA KIỂM: hồi quy `axis,swipe,chain,same,resize`, `overlap,contrast,a11y,cls`, chuột và trackpad thật. Code-reviewer đang rà (`s-ra`).
- 29-12 10:28: code-reviewer S03 vòng 1: PASS có ghi chú, 0 P0. TS03-N2, N4, N5, N6 ĐẠT đọc code, P1, R1 ĐẠT. F1 (P1): vuốt tay đọc giữa slide cao vẫn bị tự chạy đẩy sau 5 s; LEAD QUYẾT sửa theo AC N3: khách tự cuộn trong slide cao thì giữ đồng hồ tới khi đổi slide hoặc bấm Play (mất: tự chạy đứng ở slide đó). F2 (P1, NGHI): ở 320 × 256 header dính hiện ra che đầu slide mới. F3, F4, F6, F7 (P2) sửa cùng lượt; F5 (slide cao trên 4,5 khung) ghi nợ, đo được cao nhất 2,87. Giao `s-sua-1`; chú thích CSS giao `s-chu-thich`.
- 29-12 11:2x: `s-sua-1` chưa nộp báo cáo; log lead đọc (`scratchpad/s1`): bản sửa chromium 123 PASS FAIL=0, firefox 104 PASS FAIL=0, webkit đang chạy; bản trước FAIL=17 và 9. F2 là LỖI THẬT: 320 × 256, lăn lên, header che mất 56 px slide 2.
- 29-12 11:3x: `s-sua-1` XONG ở nháp, webkit 104 PASS FAIL=0. F1 ĐẠT (khách tự cuộn trong slide cao thì giữ tự chạy, nút hiện "Play"); F2 ĐÚNG LỖI, đã sửa (56 → 0 px); F3, F6, F7 xong; F4 KHÔNG TÁI HIỆN. Trang qa trên cửa hàng: chữ không bao giờ hiện 460 px (320 × 256), 1.836 px (320 × 600, 200 %) → 0. gzip 4.732. validate_theme CHƯA CHẠY.
- **LEAD QUYẾT (HỎI LEAD của `s-sua-1`):** (1) header dính: ngưỡng là mỗi dòng có lúc thấy được ngoài vùng header, không phải ở mọi vị trí dừng: ĐẠT. (2) `/`: slide cao đúng bằng khung nhưng khung cao hơn cửa sổ, lăn chuột vẫn mất 226 px (320 × 256) và 392 px (320 × 600, 200 %): KHÔNG ghi nợ, a11y thắng. SF3 của lead ("scrollY như 1958d50a") đã chặn cách sửa nên thu hẹp: chỉ áp dụng khi khung KHÔNG cao hơn cửa sổ. Vòng sửa 2: `s-sua-2`.
- **29-12 11:58, đo P (lead), QUYẾT GIỮ P.** Trang chủ ghi lại, chặn script Shopify, 6 vòng xen kẽ, mỗi vòng một trình duyệt, máy 1805–1927 (dưới mức 2000 tự đặt); chỉ để SO. Mobile: Perf 91 [87–94] → 94,5 [94–95], LCP 3.269 [2.931–3.830] → 2.817 [2.779–2.855] ms. Desktop: 97 [95–98] → 98 [98–98], LCP 1.196 [1.085–1.473] → 1.006 [1.005–1.046] ms. Hai khoảng LCP tách hẳn ở cả hai; TBT, CLS không kém. Giữ lượt bấm sớm gần như không tốn thêm so với hoãn đơn giản (2.780 ms). LCP mobile vẫn trên 2,5 s. Script `round5/p-rounds.cjs`, `variants6.mjs`. T06-P1 (trên theme thật) vẫn CHƯA KIỂM: đo ở `dev-test`.
- 29-12 12:2x: P01 + P03 rà vòng 2: KHÔNG ĐẠT, 0 P0, 2 P1. TP01-N1, N2, P1, R1, TP03-N1, N4 ĐẠT đọc code. #1 (P1) bấm cỡ, chọn màu B rồi C trước khi file về: lưới thành màu B trong khi C đang chọn, lượt thêm sau sai màu. #2 (P1) cỡ hết hàng ở màu mới: lượt thêm mất im lặng. LEAD QUYẾT: #2 sang trang sản phẩm của màu đó (mất: rời trang chủ). #4 GHI GIỚI HẠN: `product-card.js` lỗi mà khách đã bấm thêm HAI sản phẩm khác nhau thì chỉ sản phẩm sau cùng vào giỏ. #3, #5, #6 và ca thử lỏng sửa cùng lượt; #7 kiểm riêng. Luồng `p-sua-2`.
- 29-12: `p-sua-2` XONG ở nháp: #1, #2, #3, #5 FAIL → PASS; #6 không tái hiện (giả lập). Bản cuối trọn bộ `hf5-late-js.cjs`: 22 ca × 3 trình duyệt FAIL=0 (SKIP bfcache thật); `LOADER=simple` FAIL=124. 14.903 B raw, gzip 2.444. LEAD QUYẾT về "đúng một câu": thêm giỏ từ thẻ có hai câu (thẻ, ngăn giỏ) cả khi JS đã tải đủ, nên TP03-A1 đọc là "giống lúc file đã có"; hai câu là hành vi sẵn có, ghi backlog, nghe thử bằng NVDA. Rà vòng 3: `p-ra-3`.
- 29-12 13:2x: `p-ra-3` PASS CÓ GHI CHÚ, 0 P0, 0 P1. Lead cho sửa trước khi ghép: #1 (P2, `addScripts` vẽ lại thẻ đã vẽ: mất câu kết quả, có thể thêm hai lần), #2 (ca thử có thể xanh mà chưa thử gì), #3 (chú thích). #4 (focus về `body` khi có thứ chặn điều hướng) ghi nợ P2, rất hiếm. Luồng `p-sua-3`.
- 29-12: `p-sua-3` XONG ở nháp, trang tĩnh: ca `ps6` FAIL=8 → 11/11 ở ba trình duyệt; trọn 23 ca × 3 trình duyệt thoát 0 (SKIP: bfcache thật, video WebKit; `network`, `inp`, `cls` chạy sau khi ghép). 14.990 B raw (dư 10 B: lần sau phải cắt trước khi thêm), gzip 2.468. SẴN SÀNG GHÉP, chờ `s-ghep`.
- **29-12 khuya: G6, G7 ĐÃ LÊN theme demo #193443889448** (5 file: `look-view.js`, `shoppable-gallery.js`, `look-product`, `shoppable-gallery`, `site-header` liquid; kéo về khớp, `index.json` không đụng). Vòng sửa 1: S1 đến S5 ĐẠT tĩnh (268, 268, 266, FAIL=0); cửa hàng `g6-cart.cjs`: thêm giỏ rồi mở lại 68 ms (Chromium 414), 185 ms (Firefox 1440), không gọi lại. Trên chính theme demo, WebKit: bấm sản phẩm 66 đến 129 ms, "Loading…" 0 lần, CLS 0; slideshow đẩy xuống 1 px không hở. Rà lại: 0 P0/P1, 3 P2. iPhone thật: CHỜ NGƯỜI. CHƯA KIỂM trên cửa hàng: thêm giỏ bị 422, bfcache.
  - Bổ sung AC-TG6-N3: thử thêm giỏ thì bỏ bản giữ của đúng sản phẩm đó, lần bấm lại sau đó tốn 1 request.
  - Nợ P2: kiểm khoảng cách trong `warmExposed`; `productHtml` nhận `signal`; bài J8 ở `look-view.js:282` (Back lúc cột đang tải). Tài liệu: `shoppable-gallery-js`, `look-view-js`, `site-header`, `impact-map` (`.quick-view__title`).
- **29-12 khuya: G6 (JS) ĐÃ GHÉP bản chính.** Tĩnh FAIL=0 ba trình duyệt (239, 239, 237), code cũ FAIL=30. Cửa hàng, Chromium và Firefox ở 414, 1440 (`g6-look.cjs`): bấm sản phẩm 39 đến 160 ms (trước 741 đến 5.372), bấm lại 0 request, "Loading…" 0 lần; `idle` 0 request; axe 0 ở 8 tổ hợp; CLS ≤ 0,0017. Rà code 0 P0/P1, 5 P2; vòng sửa 1 (luồng `g6-sua`): tải sẵn lại sau `cart:updated`, bỏ bản giữ khi thêm giỏ bị từ chối, `pageshow` từ bfcache, giữ focus ở nhánh có sẵn, ngắt dòng chú thích.
- **29-12 21:3x: G7 và AC-TG6-N4 ĐÃ GHÉP bản chính** (`site-header`, `look-product`, `shoppable-gallery` liquid), chưa lên demo. TG7-N1 ĐẠT: `SHIFT=1 OLD=1 g6-line.cjs chromium 414` ra hàng sáng 126 đến 128, trùng ảnh iPhone; bản mới 0 hàng. TG7-N2 ĐẠT ở 414, 1440 (header 42..98, 36..92, slideshow lên 1 px); CLS chưa đo. iPhone thật: CHỜ NGƯỜI. LEAD CHẤP NHẬN: 768 đến 1199 px tên sản phẩm co giãn từ 20 đến 24 px; nút trong thanh thông báo một dòng ở điện thoại có thể mất 1 px dưới của vòng focus 2 px.
  - Lỗi môi trường lần 2: chạy WebKit qua http làm theme dev từ chối đăng nhập tới khi bật lại; `round5/run.cjs` nay chặn lượt đó.
- **29-12 tối: G4, G5 GHÉP và ĐẨY lên theme demo #193443889448**: `video`, `en.default.schema.json`, `look-view.js`, `shoppable-gallery.js`; `templates/index.json` của demo chỉ đổi một dòng `playback: auto` → `autoplay: true`, kéo về so đúng một dòng. G4: N1, N2, N3, A1 ĐẠT ở Chromium, Firefox (`round5/g4-video.cjs`, `/?view=qa-hf4`), R1 ĐẠT (0 P0, 0 P1). G5: `hf5-look-video.cjs` ba trình duyệt FAIL=0 (ca mới `step-load`, bản cũ FAIL 3), `g5-step.cjs` Chromium, Firefox đạt; 0 P0, 0 P1. Nguyên nhân G5 trên iOS 16 là GIẢ THUYẾT: iPhone thật CHỜ NGƯỜI. LEAD DUYỆT: giảm chuyển động, mở bộ có video gửi 1 request video (trước 0). AC N1 đọc lại: `networkState` 3 ngay sau `load()` là đúng đặc tả, chỉ tính "`load()` một lần, video chạy".
  - Nợ, sửa cùng lượt commit: hai chú thích `shoppable-gallery.js:239, 241`; info `mute_sound` thêm "They cannot turn the sound on."; `tools/qa/video-sound.cjs:45,51` theo `mute_sound`; tài liệu `video-liquid`, `shoppable-gallery-js`, `look-view-js`, `settings-schema-json:119`, `impact-map:931`.
  - Đẩy `dev-test` sau này: `dev-test` không lưu `playback`, không cần đổi dữ liệu.
- **29-12 18:5x: G4, góp ý section Video trên iPhone 8 Plus** (`Video__góp ý.jpg`), chưa sửa, CHỜ NGƯỜI DÙNG: (1) không tự chạy: pin trong ảnh màu vàng (Low Power Mode), iOS từ chối `play()` không do bấm; khớp nhánh `onAutoRefused` của `video-player.js` (hiện Play, bấm thì chạy); chờ thử lại khi tắt chế độ đó. (2) nút Pause không ẩn: do luật `@media (hover: none)` cố ý ở `sections/video.liquid` (WCAG 2.2.2). Đã trình A (nút nhỏ ở góc khi đang chạy, đề xuất), B (mờ sau 3 s), C (giữ).
- **29-12 18:39: G3 (`mobile_video`) GHÉP và ĐẨY lên theme demo #193443889448**, chỉ 2 file (`_gallery-image`, `en.default.schema.json`), kéo về khớp; `templates/index.json` người dùng sửa tiếp trên theme demo, còn nguyên. TG3-N1 ĐẠT (HTML chỉ khác khoảng trắng); N2, N3, A1 ĐẠT ở Chromium, Firefox, 375 và 1440 (`round5/g3-video.cjs` FAIL=0 mỗi trình duyệt); R1 ĐẠT (code-reviewer 0 P0, 0 P1; theme check 325 file 0 lỗi; validate_theme đạt). CHƯA KIỂM: TG3-P1 (CLS), WebKit, iPhone thật, điền setting trong theme editor.
  - Giới hạn chấp nhận: kéo cửa sổ desktop qua 48em thì video lưới khi rê chuột giữ bản cũ. Bẫy: schema mới và template dùng nó mà lên cùng lúc thì Shopify bỏ giá trị setting, theme dev chép ngược bản cụt về máy: ghép schema trước, chép template sau.
  - P2 vào backlog khi commit: gom cặp `<source media>` của gallery, `video`, `_slide-video` thành một snippet. Tài liệu `_gallery-image` thêm `mobile_video`.
- **29-12 17:50: G1, G2 (góp ý iPhone 8 Plus) GHÉP bản chính và ĐẨY lên theme demo #193443889448**, chỉ 4 file (`_collection-tab`, `_gallery-image`, `outfits`, `product-recommendations`), `--nodelete`; kéo về khớp; `templates/index.json` do người dùng chỉnh trên theme đó còn nguyên. Cửa hàng (`round5/g-iphone.cjs`): Chromium, Firefox ĐẠT hết; WebKit gạch chân và ảnh bìa đạt, công cụ không giữ được mp4 và mất phiên ở ca sang bộ kế: CHƯA KIỂM. `hf5-look-video.cjs` ba trình duyệt FAIL=0. Rà code 0 P0, 0 P1. iPhone thật: CHỜ NGƯỜI.
  - TG2-P1, 5 cặp xen kẽ, chạm tới khung hình đầu, `metadata` so `auto`: 9 Mbps 64 so 64 ms và 69 so 68 ms (tải trước 1,2–1,5 so 3,2–3,5 MB); 3 Mbps 1.597 [1.469–1.788] so 2.749 [2.251–3.038] ms và 545 so 637 ms. **QUYẾT GIỮ `metadata`.** "Hai bộ cùng lúc": không đo, vì tải thêm đã làm chậm ở 3 Mbps.
  - Nợ, sửa cùng lượt commit: hai câu chú thích ở `_gallery-image.liquid` (153–156: token sẽ thành `lazy`; 263), thêm ảnh bìa vào fixture `hf5-look-video.cjs`, tài liệu `_gallery-image`.
- **29-12 16:28: THEME MỚI #193443889448 `VN-003 Round 5 2026-12-29`** (unpublished), từ `round5/theme-copy.cjs`, nội dung và setting ở máy; kéo về so: giống từng file, chỉ thêm `gift_card.liquid` mặc định của Shopify. Mở thử trang chủ, sản phẩm, bộ sưu tập, giỏ trống bằng link xem trước: đúng, không "Liquid error". Lượt mở trang chủ ĐẦU TIÊN: tab và nút slideshow chưa chạy sau hơn 6 s; lượt sau `load` 1,4 s, đủ. Sản phẩm liên quan hiện hàng "QA Unit price", "QA Price range rating". ĐANG CHỜ NGƯỜI DÙNG xem.
- 29-12 16:2x: TP01-N3 (theme editor, theme dev, không lưu): đổi setting, nhân bản, hoàn tác Collection tabs, mở bộ đồ có video ĐẠT, 0 lỗi script; kéo đổi chỗ CHƯA KIỂM (công cụ không kéo được). axe trang chủ, bộ sưu tập, sản phẩm ở 375 và 1440: 0 vi phạm (`round5/p-axe.cjs`).
- **29-12 16:24, đo lại LCP trên bản P hiện tại** (trang ghi lại, chặn script Shopify, 5 vòng xen kẽ, máy 1711–2055). Mobile: Perf 93 [87–93] → 95 [94–95], LCP 3.005 [3.005–3.830] → 2.780 [2.779–2.855]. Desktop: Perf 98 [96–98] → 98 [98–98], LCP 1.046 [1.005–1.346] → 1.005 [986–1.006] (hai khoảng sát nhau). Lợi giữ nguyên.
- **29-12 16:1x, kiểm cửa hàng sau khi ghép (lead).**
  - Carousel (`round5/s-regress.cjs`, 29 lượt, mới so 1958d50a): 21 lượt đạt; 8 lượt trượt hoặc dừng, cả tám giống bản cũ (kỳ vọng hoặc fixture cũ: nút ẩn, slide không còn, vuốt nay đổi slide). Bốn script dừng giữa chừng nên KHÔNG chứng minh gì: `carousel-behavior`, `carousel-thumbs`, `slideshow-video`, `announcement-bar-t04`: P2, sửa script. `carousel-glide` chạy lại tách `step`, `interrupt`: 2 FAIL giống bản cũ.
  - Trang chủ (`round5/p-store.cjs`): thêm giỏ, đổi màu ba thứ tự, xem nhanh, bộ đồ, tab, Back, trước và sau `load`: ĐẠT ở Chromium, Firefox, WebKit; giỏ luôn đúng 1 món đúng màu. WebKit có một lỗi "access control checks" ở 1 trong 7 lượt mở bộ đồ, chạy lại 6 lượt không gặp. Back từ bfcache thật: CHƯA KIỂM (Playwright không dùng).
  - P2-2, số nấc lăn 100 px để qua section (`round5/s-notches.cjs`): `/` y như cũ (6, 6, 7). Right + `adapt`, khung 901 đến 950: 1366×650 9 → 18, 1440×700 9 → 18, 1440×900 8 → 13, trang lùi lại 2 lần. Hỏi người dùng khi họ xem.
  - TP01-N4: pop-up tự mở ĐẠT; nhánh vừa gửi form CHƯA KIỂM: lượt gửi không ra POST, cả khi bỏ phần hoãn (nghi captcha chặn trình duyệt tự động).
- 29-12: `tl-v5` (doc-writer) XONG: `docs/{late-scripts-js,late-script-liquid,carousel-slider-js,theme-liquid,impact-map}.md`. Lệch cần biết: 12 lời gọi `late-script` ở 9 file (không phải 11); số đo LCP của P là của bản ghép đầu, phải đo lại trên bản hiện tại. Bản sao sạch để tải lên: `round5/theme-copy.cjs`, chạy thử đạt (328 file, theme check 0 lỗi).
- 29-12 14:5x: `p-ra-4` PASS CÓ GHI CHÚ, 0 P0, 0 P1, 3 P2 vào `docs/refactor-backlog.md`. Ca cửa hàng đã viết sẵn: `round5/p-store.cjs` (thêm giỏ, màu, xem nhanh, bộ đồ, tab, Back; trước và sau `load`).
- **29-12 14:5x: S03 + chú thích S02 + `late-scripts.js` bản mới GHÉP bản chính** (chưa commit); theme check 0 lỗi, validate_theme 5 file đạt, `p-html.cjs` FAIL=0. Hồi quy cửa hàng đang chạy: `round5/s-regress.cjs` (bản mới, ca trượt thì chạy lại bằng bản 1958d50a).
- 29-12 14:4x: `p-sua-4` nhận (lead). File hoãn chỉ chạy ở `load` hoặc sau khung hình kế của lượt bấm được giữ; bỏ bộ nghe `pointerdown`/`touchstart`/`keydown` (hợp đồng 5.1 mục 4 đọc theo bản này). Chạm đầu trước `load` (`HOLD_LOAD=1`, CPU ×4, gộp hai bộ, n = 14, 14, 13): bản ghép lần đầu 304, bản này 264, không hoãn 272 ms. Bộ thứ ba, `load` đã xong lúc xử lý click: 408, 376, 328 (dao động 248–832). **TP03-P2 (≤ 200 ms) KHÔNG ĐẠT, cả trang không hoãn cũng không đạt: ghi nợ, refactor.** Mất: thao tác không được giữ chờ tới `load` (mũi tên hàng cuộn, ô tìm quốc gia, nâng cấp accordion và video), đường gốc của trình duyệt vẫn dùng được. Trọn bộ ba trình duyệt PASS. 14.985 B raw, gzip 2.440.
- 29-12 14:1x: `s-ra-2` PASS CÓ GHI CHÚ, 0 P0, 0 P1; TS02-R1 ĐẠT; validate_theme 4 file nháp đạt. LEAD QUYẾT: P2-1 (PageUp, PageDown, Space nhảy qua phần dưới mép khi khung cao hơn cửa sổ; như 1958d50a, mũi tên đọc được hết) ghi backlog. P2-2 (desktop, `adapt`, controls Right, ví dụ 1366×650 khung 768: phải lăn hết phần dư mới sang slide, rồi trang lùi về đầu khung) GIỮ vì a11y; đo số nấc sau khi ghép và mời người dùng thử ở `dev-test`. Kế tiếp `s-ghep`.
- 29-12 14:0x: `s-sua-2` XONG ở nháp (khung cao hơn cửa sổ). Cửa hàng `/`, 320×256 và 320×600 chữ 200 %: chữ không bao giờ hiện 226 px, 392 px → 0 dòng; mép trên có 56 đến 112 px bị header che, không có chữ. Trang tĩnh ba trình duyệt: `fill*` 49, 49, 31 PASS, hồi quy 116, 97, 97 PASS, FAIL=0; khung không cao hơn cửa sổ y như 1958d50a. gzip 4.746. Còn hỏi: PageUp, PageDown, Space khi khung cao hơn cửa sổ có thể nhảy qua phần dưới (chưa đo). Rà vòng 2: `s-ra-2`.
- **29-12 13:44: P01 + P03 GHÉP bản chính** (12 file; chưa commit). theme check 0 lỗi, validate_theme đạt. Cửa hàng (lead): TP01-N1, N2, P1 ĐẠT (`round5/p-html.cjs` FAIL=0); TP03-P1 ĐẠT: 0 request trước `load`, đủ 11 sau; file dài nhất của theme 58 ms có cả tính layout trong một khung, phần còn lại là script Shopify (`p-long.cjs`); CLS 0 / 0. Chạm thêm giỏ trước `load`: 5/5 lượt đúng 1 món. **TP03-P2 KHÔNG ĐẠT:** CPU ×4, chạm đầu trước `load`, trung vị 464 ms [408–648], không hoãn 352 [312–464] (`p-tap.cjs`; cả hai trên 200). Nguyên nhân: `pointerdown` gọi `run()`, 11 file chạy chen trước `click`. Vòng sửa: `p-sua-4`. Bản đã ghép lưu ở scratchpad `p03-pre3`.
- 29-12: `s-chu-thich` (css-builder) XONG ở nháp, chưa ghép: chỉ chú thích và `doc` của `carousel`, `slideshow`, `_slide-video`; khối stylesheet giống hệt. Nghi ngờ `--stf-carousel-bar-travel`: KHÔNG LỖI (`cqi` ở cột dọc lấy theo chiều cao màn hình, nhưng dấu không đè, khe nhỏ nhất 16 px, ba trình duyệt). Chờ code-reviewer chấm lại TS02-R1, gộp lượt rà vòng 2 của S03. Ghi nhận: `slideshow` đọc biến của `carousel`, đã ghi thành hợp đồng chỉ đọc.
- `press-quotes.liquid:80` vẫn in thẻ gốc `section-tabs.js`: trang chủ có section đó thì file này không hoãn, chấp nhận.
