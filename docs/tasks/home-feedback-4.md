# PRD-37 vòng 4: vuốt ngang, video tắt tiếng, ô vị trí (id `home-feedback-4`)

> Người dùng quyết 2026-12-28 ~23:1x. Nền: `dev` afa877cd. Viết ở nháp `C:/Users/Le Dung/Desktop/VN-003-home10`, lead ghép về thư mục chính.

## 0. Chung
### 0.1 Lời người dùng (nguyên văn)
"Bạn chọn A hay B cho từng việc? chọn B nhưng tất cả video tắt tiếng nhé. Shop our favorite looks ở phần quick view chỗ Look 3 of 4 bỏ border đen đi làm thẩm mỹ hơn chút"

Bổ sung 28-12 ~23:2x (nguyên văn): "Video: mọi video bắt đầu ở trạng thái tắt tiếng.Bật hay tắt tiếng của video cho vào setting nhé". Tức là thêm setting tiếng, mặc định TẮT; thay quyết định "Section Video không còn cách phát có tiếng" ở 0.2. Làm ở Task.03, sau khi Task.01 trả về.

B của hai câu lead đã hỏi: (1) slideshow trên điện thoại vuốt ngang, dấu xuống dưới ảnh, desktop giữ nguyên; (2) bộ có video ở "Shop our favorite looks" luôn mở cửa sổ, kể cả khi chỉ có một sản phẩm.

### 0.2 Quyết định của lead
| Mục | Quyết định | Mất |
|---|---|---|
| Vuốt ngang | Dưới 48em, "Right" hiển thị như "Bottom": track ngang, hàng dấu + nút dừng nằm trong khung ở đáy ảnh. Từ 48em không đổi. Chỉ CSS: `carousel-slider.js:2` đọc trục từ `scroll-snap-type` và đọc lại ở mốc 48em. Không đổi `id` hay giá trị setting đã lưu | Merchant không còn chọn được cột dấu bên phải trên điện thoại |
| Tắt tiếng | MỌI video của theme bắt đầu ở trạng thái tắt tiếng. Nơi có thanh điều khiển gốc của trình duyệt (video sản phẩm) khách vẫn tự bật tiếng được. Section Video chỉ có một nút phát/dừng nên không có tiếng | Section Video không còn cách phát có tiếng |
| Ô vị trí | Bỏ viền đen; viên bo tròn nền trắng, chữ đậm màu, cùng kiểu hai nút lên/xuống bên cạnh, bóng nhẹ | — |

### 0.3 AC chung
| Mã | Tiêu chuẩn | Người kiểm |
|---|---|---|
| R1 | theme check 0 lỗi, `validate_theme` hợp lệ cho file đã đổi | builder, lead |
| R2 | Không đổi `id`/giá trị setting; carousel ở trang sản phẩm và quick view, slideshow từ 48em, slideshow đặt Bottom: không đổi | code-reviewer, lead đo |
| A1 | Điều khiển ≥ 24×24, tên đúng, focus thấy; 320 px và chữ 200 % không cuộn ngang, không che chữ; axe 0 vi phạm | a11y-auditor |

## Task.01: markup, locale (liquid-builder)
File: `blocks/_gallery-image.liquid` (Liquid, không CSS), `sections/video.liquid` (dòng `<video>`), `snippets/product-media-video.liquid`, `blocks/_product-videos.liquid`, `assets/look-view.js` (CHỈ chú thích dòng 145), `locales/en.default.schema.json`.

Dữ kiện: `_gallery-image.liquid` có 4 chỗ `product_count > 1`: `noscript_html`, `thumbs_html`, `look_template`, `data-look-open`, và huy hiệu số. `look-view.js:151-158` đã chịu được bộ không có thumbs (dùng href của `[data-look-open]`). `video_url`, `large_video_url` tính trước các capture. `video.liquid:134` chỉ in `muted loop` khi `auto`. `video-player.js:54` bỏ `controls` gốc. `product-videos.js:67` đã đặt `video.muted = true` bằng JS.

| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| T01-N1 | Bộ có video + đúng 1 sản phẩm: link có `data-look-open` và có `<template data-look-template>` với `<video-player>`; không in thumbs, không in huy hiệu số, không in `<noscript>` thừa | đọc code; lead thử cửa hàng |
| T01-N2 | Bộ 1 sản phẩm KHÔNG video: vẫn là link thường tới sản phẩm, không template. Bộ ≥ 2 sản phẩm: HTML không đổi | như trên |
| T01-N3 | `sections/video.liquid`: `<video>` có `muted` ở cả hai chế độ; `loop` vẫn chỉ ở `auto` | grep |
| T01-N4 | Video sản phẩm tải lên (`product-media-video`, `_product-videos`): HTML in ra có `muted`, vẫn có `controls` | tra tham số của `video_tag` bằng Shopify MCP, không đoán |
| T01-N5 | YouTube/Vimeo: tắt tiếng lúc bắt đầu bằng tham số được tài liệu Shopify hỗ trợ cho từng host. Không có tham số chính thức thì KHÔNG chế, ghi rõ vào báo cáo | trích tài liệu |
| T01-N6 | Locale đúng hành vi mới, câu ngắn: `video.settings.playback` (tùy chọn "click" không còn "with sound"); `_gallery-image` `video.info` và `products.info` (có video thì một sản phẩm cũng mở cửa sổ); `slideshow.settings.controls_position.info` (điện thoại luôn ở dưới, vuốt ngang; Right chỉ từ màn lớn và cuộn qua các slide trước) | đọc |

## Task.02: CSS (css-builder), song song Task.01
File: `snippets/carousel.liquid`, `sections/slideshow.liquid`, `sections/shoppable-gallery.liquid` (chỉ vùng CSS và ghi chú CSS).

Dữ kiện: luật `.carousel--controls-end` ở `carousel.liquid` khoảng dòng 396–440, 548–555, 573; chỉ `slideshow.liquid:38` dùng `end`. `slideshow.liquid` có `--stf-slide-px-end: 64px` dưới 48em cho cột bên phải và luật chiều cao `:not(.carousel--controls-minimal.carousel--controls-end)`. Nút next/prev đã ẩn dưới 48em. Ô vị trí: `shoppable-gallery.liquid` `.s-shoppable-gallery__status`, cũng chứa "Adding", "Added", lỗi (có thể dài hai dòng); nút lên/xuống dùng `--stf-color-on-media` làm nền và `--stf-color-overlay` làm chữ.

| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| T02-N1 | Dưới 48em, slideshow đặt Right: `scroll-snap-type` của track là `x`, vuốt ngang đổi slide, vuốt dọc cuộn trang ngay; dấu và nút dừng một hàng ở đáy khung, giữa; thanh tiến trình chạy ngang | lead đo 375, 320 |
| T02-N2 | Từ 48em: computed style của controls, dots, track, chiều cao khung y như trước (768, 1440) | lead đo trước/sau |
| T02-N3 | Dưới 48em chữ và nút của slide không bị hàng dấu che, kể cả 320 px và chữ 200 %; khung lớn theo chữ, không cắt chữ; chữ không còn lệch vì chừa cột phải | lead đo |
| T02-N4 | Đổi bề rộng qua 48em khi đang ở slide 2: vẫn slide 2, đúng trục | lead đo |
| T02-N5 | Ô vị trí: không viền nhìn thấy, bo tròn đẹp cả khi một dòng lẫn hai dòng, nền và chữ theo token như nút bên cạnh, bóng nhẹ bằng token; chữ ≥ 4.5:1; forced-colors còn thấy khung (viền trong suốt); không đè nút lên/xuống, nút đóng ở 320 và 1440 | lead đo, ảnh |
| T02-P1 | CLS của slideshow khi script chạy = 0 ở 375 | lead đo |

## Task.03: trạng thái tiếng trong JS (js-builder)
File: `assets/video-player.js`. Dữ kiện: chế độ click không đặt `muted` bằng JS; `:198` ghi video chèn bằng clone có thể bỏ qua thuộc tính `muted`; chú thích `:5` ("plays with sound on a press") và `:160` ("Safari only allows sound there") nay sai.

| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| T03-N1 | Chế độ click: tiếng theo đúng HTML server in ra. Có thuộc tính `muted` thì `video.muted === true` trước lần phát đầu, cả khi phần tử được chèn lại (editor, clone); không có thuộc tính thì không ép tắt. Điều khách đã làm bằng điều khiển gốc trước khi file chạy vẫn được giữ | trang tĩnh, 3 trình duyệt |
| T03-N2 | Chế độ auto: luôn tắt tiếng như cũ | như trên |
| T03-N3 | Chú thích khớp hành vi; không thêm setting, sự kiện hay thuộc tính mới | đọc |

## Task.04: setting tiếng (liquid-builder)
Người dùng "Chọn A" 28-12 ~23:3x: một checkbox trong Theme settings, được phép sửa `config/settings_schema.json` cho đúng việc này (FR-HF4-1). Mất: không bật riêng từng video.
File: `config/settings_schema.json`, `locales/en.default.schema.json`, `sections/video.liquid`, `snippets/product-media-video.liquid`, `blocks/_product-videos.liquid`, `assets/product-videos.js` (chỉ dòng 67 `video.muted = true`).

| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| T04-N1 | Một checkbox `video_sound`, default `false`, nhãn "Play videos with sound", nhóm riêng "Videos" đặt sau "Animations"; `info` nói rõ: áp dụng cho video khách bấm để phát, video tự chạy luôn tắt tiếng. Chuỗi qua khóa locale. Không đổi setting nào khác, không chạm `settings_data.json` | git diff, đọc |
| T04-N2 | TẮT (hoặc chưa lưu): section Video chế độ click, video sản phẩm tải lên, Vimeo, hộp thoại video sản phẩm đều tắt tiếng lúc bắt đầu | HTML in ra |
| T04-N3 | BẬT: bốn nơi trên không bị tắt tiếng; section Video chế độ auto, nền slideshow, cửa sổ bộ đồ, video rê chuột vẫn tắt tiếng | HTML in ra |
| T04-N4 | YouTube theo cùng setting bằng `mute: '1'`. Tài liệu Shopify nói tham số được chuyển nguyên sang trình phát nhưng chỉ có ví dụ `muted: '1'` cho Vimeo: lead thử trên video YouTube thật, không chạy thì bỏ | lead |
| T04-N5 | `product-videos.js:67` theo thuộc tính `muted` của HTML thay vì luôn tắt; trình duyệt từ chối phát có tiếng thì hộp thoại vẫn dùng được bằng điều khiển gốc | đọc, lead thử |
| T04-N6 | Tùy chọn "click" của section Video và `info` không nói trái setting mới | đọc |

## Task.05: slideshow trên điện thoại với chữ lớn (css-builder)
Lý do: code-reviewer nghi P1, lead tái hiện: nút phát/dừng của slide video đè nút dừng slideshow ở 320 và 375 px, chữ 200 %, cả Right lẫn Bottom (Bottom có từ trước). Lệnh ra FAIL: `QA_BASE=http://127.0.0.1:9239 node tools/qa/slide-video-controls.cjs chromium` (FAIL=7).
Lead nới R2 cho đúng một chỗ: slideshow Bottom dưới 48em khi chữ lớn được sửa; ở cỡ chữ thường không đổi.
File: `blocks/_slide-video.liquid`, `snippets/carousel.liquid`, `sections/slideshow.liquid`, `snippets/slide-frame.liquid`, `blocks/header-button.liquid` (chỉ chú thích dòng 28).

| Mã | Tiêu chuẩn |
|---|---|
| T05-N1 | Dưới 48em, Right và Bottom, có và không autoplay, 1 đến 5 slide, bốn cỡ khung: nút video, nút dừng, hàng dấu và chữ của slide không đè nhau ở 320, 375, 767 px, chữ 100 và 200 % (`slide-video-controls.cjs` FAIL=0) |
| T05-N2 | Slideshow Bottom dưới 48em, chữ 200 %: hàng dấu một dòng, nằm trong khung, không che chữ; `adapt` lớn theo chữ, không cắt chữ (như Right) |
| T05-N3 | Cỡ chữ thường: vị trí, kích thước hàng điều khiển và nút video như trước ở 320, 375, 768, 1440 |
| T05-N4 | Nút video ≥ 24×24, focus thấy, forced-colors như cũ |
| T05-N5 | Bỏ biến `--stf-slide-px-end` không còn ai đặt; chú thích ở `slide-frame:197`, `header-button:28`, `carousel:17` đúng hành vi mới; bỏ khai báo lặp giữa Right và Bottom dưới 48em khi gộp được |
| R2 | Carousel ở trang sản phẩm, quick view, thanh thông báo không đổi |

## Task.06: hai P1 của a11y-auditor (css-builder)
Cả hai có từ trước vòng 4 (`git show dev:`), sửa luôn vì vòng 4 mở rộng nơi gặp. Lead quyết: P1-2 chỉ sửa dưới 48em ở lượt này; từ 48em là đổi thiết kế, hỏi người dùng.
File: `sections/shoppable-gallery.liquid`, `sections/slideshow.liquid`, `snippets/carousel.liquid` (chỉ CSS và ghi chú CSS).

| Mã | Tiêu chuẩn |
|---|---|
| T06-A1 | Cửa sổ xem bộ, 320 và 375 px, cao 600 và 812, chữ 100 và 200 %, câu dài nhất ("Couldn't load…", lỗi thêm giỏ, "Added" nối thêm lỗi): ô thông báo không che nút phát/dừng video, nút lên/xuống, nút đóng; không mất chữ, không cuộn ngang; câu vẫn thấy được khi hiện ra |
| T06-A2 | Ô "Look n of m" ở chữ thường: vị trí, kiểu như hiện tại ở 320, 375, 768, 1440 |
| T06-A3 | Dưới 48em, dấu còn lại của slideshow ≥ 3:1 với phần kề nó trên ảnh thật và trên nền trắng, đen; dấu hiện tại và dấu còn lại vẫn phân biệt không chỉ bằng màu |
| T06-R1 | Slideshow từ 48em, quick view, trang sản phẩm: computed style không đổi. `slide-video-controls.cjs`, `home-feedback-4.cjs` vẫn FAIL=0 |

## Kiểm sau khi ghép
code-reviewer một lượt mọi AC → lead thử theme dev ba trình duyệt → a11y-auditor (A1) → tải lên theme review → commit, tài liệu.

## Lịch sử
- 29-12 5:3x (lead, chuyển từ `docs/queue.md`): `dev` = 1958d50a gồm code 99b8bd76, tài liệu c6e096b5, sổ và công cụ c0f572ae; chưa push. Theme dev CHƯA mở lại sau merge (tắt trước khi merge; code giống hệt bản đã thử).
  - **Trước khi mở PR phải đối chiếu các AC chưa ghi trạng thái riêng:** T02-N1 đến N5, T02-P1, T04-N1, N5, N6, T05-N2 đến N5.
  - Còn một lần thử `home-feedback-3.cjs chromium 1440` trên theme review: hai lần trước cửa hàng trả HTML thay JSON của giỏ.
  - **Câu hỏi cho người dùng, dấu mờ của slideshow từ 48em** (đĩa tối sau hàng dấu, dấu trắng đặc như điện thoại). Được: dấu rõ trên ảnh sáng (điện thoại đo 1,22 → 4,0). Mất: thêm nền tối trên ảnh, khác thiết kế gốc. Đề xuất: sửa.
- 29-12: snapshot ba nhánh cục bộ xếp chồng `feat/PRD-37-home-feedback-4` → `docs/PRD-37-home-feedback-4` → `chore/handoff-20261229`, rồi merge `dev`. Sao lưu file người dùng: `tools/qa/.state/pre-merge-20261229-feedback-4/`.
- **29-12 0:4x: XONG-NỢ-KIỂM. Đã lên theme review 193390805288** (kéo về khớp từng file). Trên theme review, Chromium 375 và 1440: `home-feedback-4.cjs` FAIL=0. Trên theme dev sau Task.06: `home-feedback-4.cjs` FAIL=0 Chromium 320, 375, 768, 1440, Firefox và WebKit 375; `slide-video-controls.cjs` FAIL=0 Chromium và WebKit: T06-R1 ĐẠT. `validate_theme` 4/4; theme check 323 file 0 lỗi. code-reviewer Task.06: 0 P0/P1. Nghi vấn P2-1 (ô `sticky` che nút khi Shift+Tab) lead đo: Chromium, 320 và 375, cao 600 và 812, chữ 150 và 200 %, bộ một và nhiều sản phẩm: 0 nút bị che.
  - Lần đầu trên theme review ca vuốt ngang FAIL: do bộ thử, không phải theme. Thanh xem trước của Shopify đè nút dừng, Playwright cuộn trang 386 px để bấm, cú vuốt rơi ra ngoài slideshow. Đã sửa bộ thử.
  - Làm rõ R2 của Task.02: Task.06 cũng đổi hàng dấu của slideshow đặt Bottom dưới 48em, vì cùng lỗi tương phản.
  - **Nợ kiểm:** Vimeo; hộp thoại video sản phẩm khi BẬT tiếng; nhóm "Videos" trong theme editor; Safari/iPhone thật; NVDA/VoiceOver; P2-1 trên Firefox, WebKit; Lighthouse của bản này.
  - **Hỏi người dùng:** dấu mờ của slideshow từ 48em có sửa cùng cách không.
- 29-12 0:2x: Task.06 đã ghép vào thư mục chính (`shoppable-gallery`, `slideshow`). Theme dev, Chromium: nút video bị che 0 % ở 320, 375, 1440 (trước 100 % ở 320 chữ 200 %); dấu còn lại 4,0 trên nền trắng, ≥ 18 trên ảnh thật (trước 1,22–2,31): T06-A1, A3 ĐẠT. T06-A2 ĐẠT trên trang tĩnh (48 ca, ba trình duyệt). theme check 0 lỗi. Mất: chữ phóng to thì câu báo đẩy phần sản phẩm xuống, "Add to cart" đang focus có thể trôi dưới mép màn hình ở chữ 150–175 %, cao 812; cuộn thì câu lỗi dính ở đầu cửa sổ. Rãnh mờ của dấu hiện tại trên nền trắng 2,18.
- 29-12 0:0x: tài liệu xong (15 file). a11y-auditor (Chromium): A1-1, 4, 5, 6, 7, 8 ĐẠT; A1-2 trượt (câu lỗi dài ở 320, chữ 200 % che kín nút video), A1-3 trượt (dấu còn lại 1,92–2,31 với nền ảnh; 1,22 trên nền trắng): thành Task.06. P2: cửa sổ bộ một sản phẩm không có link sang trang sản phẩm (đã báo người dùng); cửa sổ điện thoại đã cuộn thì nút đóng đè "Next look" (có từ trước, ghi nợ); bật tiếng thì merchant phải lo phụ đề. CHƯA KIỂM: trình đọc màn hình, iOS, editor.
- 28-12 khuya: `v4-docs-b` xong 8 tài liệu phần video. Ca "one" của `home-feedback-4.cjs` (bộ một sản phẩm có video: mở cửa sổ, video tắt tiếng có nút, không thumbs, Esc trả focus) ĐẠT ở Chromium 375, 320, 768, 1440, Firefox và WebKit 375, 1440: T01-N1, N2 ĐẠT.
- 28-12 khuya: sau Task.05, `slide-video-controls.cjs` WebKit 0; `home-feedback-4.cjs` FAIL=0 Chromium 375, 320, 768, 1440, Firefox và WebKit 375. code-reviewer Task.05: 0 P0/P1; hai chú thích sai và tên biến đã sửa Ở NHÁP (`carousel.liquid`, `_slide-video.liquid`), phải CHÉP sang thư mục chính sau khi luồng `v4-a11y` xong rồi chạy lại `slide-video-controls.cjs` (đã thêm so hàng dấu với chữ, cuộn ngang, ca một slide). Đang chạy: `v4-a11y`, `v4-docs-b`. Còn: tài liệu `carousel`, `slideshow`, `slide-frame`, `_slide-video`, `impact-map`.
- 28-12 khuya: Task.05 xong, đã ghép 5 file vào thư mục chính. Trang tĩnh 1704 ca: Chromium 390 lỗi → 0, Firefox và WebKit 0. Theme dev `slide-video-controls.cjs`: Chromium FAIL=7 → 0, Firefox 0; theme check 323 file 0 lỗi. Mất: chữ phóng to thì nút video nằm trên hàng dấu và không to theo chữ; Bottom `adapt` có nội dung dài ở 320 cao 407 → 440 px thay vì cắt chữ. Đang chạy: WebKit, bộ thử vòng 4 chạy lại, code-reviewer (`v4-ra2`). Còn: a11y-auditor, tải lên theme review, link, commit, tài liệu.
- 28-12 23:3x: Task.05 đang làm ở nháp (luồng `v4-css2`). Chromium 320, 768 chạy lại `home-feedback-4.cjs` FAIL=0. Hộp thoại video sản phẩm khi TẮT: `prd19d-action.cjs dialog` FAIL=0, muted ở cả 5 video; khi BẬT CHƯA KIỂM. Vimeo CHƯA KIỂM (không có sản phẩm thử). Sau Task.05: ghép → `slide-video-controls.cjs` + `home-feedback-4.cjs` ba trình duyệt → code-reviewer rà phần mới, a11y-auditor → tải lên theme review → gửi link.
- 28-12 22:5x: lead viết từ lời người dùng.
- 28-12 23:30: Task.02, 04 xong; đã ghép 12 file vào thư mục chính (chưa commit). Theme dev: `home-feedback-4.cjs` FAIL=0 ở Chromium 375, 1440, Firefox và WebKit 375, 1440 (bản cũ FAIL đúng các ca cần sửa); Chromium 320, 768 đạt trước khi ghép phần tiếng, trừ ca tiếng và ca vuốt 320 (script vuốt lúc đó sai), cần chạy lại. `video-sound.cjs` tắt và bật FAIL=0 (YouTube thật báo muted đúng cả hai): T04-N2, N3, N4 ĐẠT trừ Vimeo và hộp thoại video sản phẩm CHƯA KIỂM. theme check 323 file 0 lỗi. code-reviewer: 0 P0, 1 P1 (thành Task.05), 5 P2.
- 28-12 23:1x: Task.03 xong ở nháp, N1, N2, N3, R1 ĐẠT: không tái hiện được lỗi mất `muted` ở Chromium, Firefox, WebKit (trang tĩnh, 6 cách chèn), nên chỉ sửa 2 chú thích, không đổi code. Dòng phòng hờ bị loại vì phá ca khách tự bật tiếng trước. Task.04 chỉ cần HTML bỏ `muted` ở chế độ click. CHƯA KIỂM: phát thật trên Safari/iOS.
- 28-12 23:1x: Task.01 xong ở nháp (6 file). N1, N2, N4 đạt theo đọc code và tài liệu, cửa hàng CHƯA KIỂM; N3, N6, R1 ĐẠT (theme check 0 error, 3 warning ở file khác; `validate_theme` 6/6). N5: Vimeo có tham số chính thức, đã thêm; YouTube CHƯA, chuyển sang Task.04. Nợ lead: chú thích `sections/shoppable-gallery.liquid:2-3, 54-57` còn ghi cửa sổ chỉ mở từ 2 sản phẩm; xem ô thumbs trống ở cửa sổ một sản phẩm. Tài liệu cần rà: `_gallery-image`, `shoppable-gallery`, `video`, `video-player-js`, `product-media-video`, `_product-videos`.
