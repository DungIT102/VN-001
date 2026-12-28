# _slide-video.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_slide-video.liquid`
Liên quan: [slideshow-liquid.md](slideshow-liquid.md) · [slide-frame-liquid.md](slide-frame-liquid.md) · [_slide-image-liquid.md](_slide-image-liquid.md) · [slide-video-js.md](slide-video-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/slideshow.md`

Block riêng tư cho một slide video của `slideshow`. Viết tay. Nó chọn poster, chọn nguồn mp4 theo thiết bị, in `<slide-video>` + nút play/pause, rồi giao khung cho snippet [slide-frame-liquid.md](slide-frame-liquid.md). **Giữ CSS video của riêng nó** (R02). Thay một nửa `_slide` cũ.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư |
| Nơi dùng | `sections/slideshow.liquid` (`"blocks"`); chưa có trong `templates/index.json` (chỉ `_slide-image`, Grep) |
| Mã PRD | PRD-11 (A1 2026-12-04 thêm video; tách 2026-12-05) |
| JS | `assets/slide-video.js` (xem [slide-video-js.md](slide-video-js.md)), nạp bằng `<script src defer>` trong block khi có video |
| CSS riêng | 1.717 B min / 607 B gzip (`tools/qa/css-size.cjs`, 2026-12-28, sau `home-feedback-4`; R02: 1.080 B min): `.slide__video`, `.slide__video-element`, `.slide__video-toggle`, luật dưới 48em cho slide video |
| Ngân sách | Tổng CSS slideshow ≤ 3.920 B; 0 byte video lúc tải (`preload="none"`) |

## 0b. Trước khi sửa tay
- Nguồn sự thật: code; Biên bản `docs/plans/slideshow.md` (2026-12-04 A1, T02, T03; 2026-12-05).
- `_slide` cũ đã bị xóa (xem [_slide-image-liquid.md](_slide-image-liquid.md) mục 0b: template cũ lỗi, theme A/B 192388989224 chưa chuyển).
- Id `image` giữ nguyên từ `_slide` cũ (Biên bản 2026-12-05) để merchant không mất dữ liệu. **Nhãn đã đổi thành "Poster image" nhưng id vẫn là `image`.**

## 1. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `video` | Video chính | video (Shopify) | Nguồn mp4 desktop, poster dự phòng | Ngay |
| `mobile_video` | Video < 48em, tùy chọn | video | Nguồn mp4 mobile, poster mobile | Ngay |
| `image` (nhãn "Poster image") | Ảnh bìa | image_picker, tùy chọn | Poster (LCP slide 1) | Ngay |
| `link`, `content_width`, `content_position_desktop`, `content_position_mobile`, `overlay_color`, `overlay_opacity` | Như `_slide-image` | Xem [_slide-image-liquid.md](_slide-image-liquid.md) mục 2 | Snippet | Ngay |

Không có `mobile_image` (ảnh 05 không có). Mobile dùng ảnh xem trước của `mobile_video`.

## 2. Poster: quyết định
**Vấn đề.** Video không bao giờ là LCP (`preload="none"`); thứ hiện ra lúc tải là ảnh poster. Ảnh xem trước tự sinh của Shopify có thể gần trống, khi đó khung video thành LCP kém (P2 perf, Biên bản 2026-12-04 T03).
**Giải pháp (người dùng đổi 2026-12-05).** Thêm setting `image` (poster). Thứ tự chọn:

| Màn hình | Poster | Nguồn trong code |
|---|---|---|
| Desktop (≥ 48em) | `image` → nếu trống `video.preview_image` | `assign poster_image = block.settings.image` rồi fallback |
| Mobile (< 48em) | `mobile_video.preview_image`; nếu không có `mobile_video`, dùng poster desktop | `mobile_poster = block.settings.mobile_video.preview_image` |

Poster đi qua `slide-frame` với `decorative: true` (→ `alt=""`) và cùng quy tắc `loading` với ảnh (FIX-23: slide 1 lấy từ snippet `image-loading` theo `section.index`, slide 2+ `lazy`; tham số `priority` và setting `image_priority` đã bỏ, xem [image-loading-liquid.md](image-loading-liquid.md)). Mobile poster truyền vào `mobile_image` của snippet nên thành `<source media="(max-width: 47.99em)">`. Khi `mobile_video` không có poster, `mobile_poster` trống: `<img>` của `<picture>` chính là poster desktop.
**`adapt`:** `slide_ratio = poster_image.aspect_ratio` chỉ cho slide 1 (có kiểm `if poster_image.aspect_ratio`), neo `--stf-slideshow-ratio`.
**Ưu điểm.** Merchant kiểm soát ảnh LCP; fallback an toàn. Ba nhánh poster đã kiểm (R01-N4).
**Nhược điểm.** Hành vi mobile phụ thuộc `mobile_video`: không đặt thì không có poster riêng cho mobile. Poster tự sinh vẫn có thể trống nếu merchant không đặt `image` (info của setting khuyên đặt).
**Cách khác đã cân nhắc (Biên bản).** Không setting ảnh, chỉ `preview_image` (hợp đồng đầu 2026-12-05 theo ảnh 04): bị người dùng đổi.

## 3. Chọn nguồn video
Chỉ mp4. Chọn theo **cạnh ngắn** (`src.width | at_most: src.height`), để video dọc đúng:
| Nguồn | Chọn | Từ |
|---|---|---|
| `<source media="(max-width: 47.99em)">` | cạnh ngắn lớn nhất ≤ **720** | `mobile_video` (không có thì `video`) |
| `<source>` mặc định | cạnh ngắn lớn nhất ≤ **1080** | `video` |
| Không có cỡ nào ≤ ngưỡng | cỡ nhỏ nhất | |

Khi hai URL giống nhau, bỏ `<source media>`. **Giới hạn nền tảng:** Shopify chỉ tạo 1 mp4 theo độ phân giải gốc (+ m3u8); 720p cho mobile chỉ đạt khi merchant tải `mobile_video` 720p dọc (Biên bản 2026-12-04 T02); HLS bị loại (cần hls.js ~60 KB). Nhánh `<source media>` mobile cần video 720p thật để kiểm: lần kiểm gần nhất ĐẠT cho phần poster; phần nguồn mobile thực: xem báo cáo T03-N2.

## 4. Cấu trúc HTML
```
.carousel__slide (snippet)
  .slide__media
    a.slide__link? > picture(poster) + slide-video.slide__video > video.slide__video-element[muted loop playsinline preload=none aria-hidden tabindex=-1] > source(s)
    button.slide__video-toggle[type=button][aria-label][data-label-play][data-label-pause] > icon pause + icon play
```
- `<video>` trang trí: `aria-hidden="true"`, `tabindex="-1"`, không âm thanh.
- Nút play/pause là **`<button>` ngoài vùng `aria-hidden`**, hiện mọi cấu hình kể cả 1 slide. Lý do (Biên bản 2026-12-04 T03 review, WCAG 2.2.2): carousel chỉ có nút Pause khi autoplay, và 1 slide không có điều khiển.
- `<script src="slide-video.js" defer>` nằm trong block, chỉ in khi có video (`has_video`); trình duyệt không chạy lại cùng URL.

## 5. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 4 `{% stylesheet %}` ở block này | `.slide__video` (absolute, inset 0), `.slide__video-element` (cover, `height: 100%` ghi đè `base.css img, video {height:auto}`), `.slide__video-toggle` (góc dưới cuối, z `--stf-z-raised`, 36 px → 44 px ≥ 48em, nền `--stf-color-scrim`, 2 lớp focus, icon theo `[data-paused]`, forced-colors) |
| 3 snippet `slide-frame` | Khung, lớp phủ, nội dung (không còn luật video) |
| 5 | Không có `{% style %}` riêng (lớp phủ/ratio do snippet phát) |

**Bẫy:**
- Chuyển luật video ra khỏi snippet (R02) nghĩa là: **block nào khác render `slide-frame` với `media` video phải tự có CSS video.** Hiện chỉ `_slide-video`.
- Icon: snippet `icon` đặt `display` bằng `:where` (độ đặc hiệu 0) nên luật `.icon:last-child {display:none}` thắng, rồi `[data-paused] .icon:last-child` phải đặt lại `inline-flex`.
- Từ 48em nút video (góc dưới cuối) không gặp điều khiển: hàng ở giữa đáy hoặc cột dọc giữa cạnh. Dưới 48em hàng dấu nằm ở đáy (cả Right), và chữ phóng to làm hàng đó chạm góc.

**Dưới 48em khi chữ phóng to (`home-feedback-4`, Task.05).**
- **Vấn đề:** nút video đè nút dừng của slideshow ở 320 và 375 px, chữ 200 %.
- **Giải pháp:** ba luật, dùng hai biến riêng (`local`, không phải nút chỉnh công khai).

| Biến hoặc luật | Ở đâu | Giá trị |
|---|---|---|
| `--stf-local-b-slide-video-size` | `.slide:has(.slide__video-toggle)` | `min(var(--stf-size-36), max(var(--stf-container-xs) * 0.1125, 12cqi))`: ở chữ thường là 36px; chữ to thì chặn theo khung thay vì gấp đôi |
| `--stf-local-b-slide-video-lift` | `.slide[aria-roledescription]` (chỉ in khi từ 2 slide, tức khi có hàng điều khiển) | `max(8px, min(16px + cỡ nút + 8px, (1rem - 16px) * 999))`: cỡ chữ 16px thì tích bằng 0, nút ở góc (cách đáy `--stf-space-8`); chữ lớn hơn thì nút lên trên hàng dấu |
| `.slide__content` `padding-block-end` | như trên | `max(--stf-space-64, lift + cỡ nút + --stf-space-8)`: chữ thường 8 + 36 + 8 < 64 nên không đổi |

(Các số 8px, 16px trong bảng là `--stf-space-8`, `--stf-space-16` viết gọn.)

- **Được:** không đè nhau; cỡ chữ thường như trước; zoom cả trang giữ `1rem` = 16px nên không bật.
- **Mất:** chữ phóng to thì nút video nằm trên hàng dấu và không to theo chữ.
- **Bẫy:** công thức cỡ nút có ba bản (hai trong `snippets/carousel.liquid`, một ở đây, [carousel-liquid.md](carousel-liquid.md) mục 5.12). Đổi một chỗ phải đổi cả ba.

## 6. JavaScript
Xem [slide-video-js.md](slide-video-js.md). Block chỉ cung cấp cấu trúc DOM và `data-label-*`; JS đổi `aria-label` và `data-paused` trên nút.

## 7. Khả năng truy cập
- Nút play/pause có tên qua khóa `slideshow.pause_video` / `slideshow.play_video`; vùng chạm 36 (mobile) / 44 px (≥ 48em), đạt ≥ 24 px, dưới khuyến nghị 44 ở mobile (P2). Chữ phóng to trên mobile thì cỡ theo trần ở mục 5, không nhỏ hơn 36px theo công thức. Kiểm a11y vòng 4 (A1, Chromium, 2026-12-29): nút dùng được bằng Enter và Space, tên khớp trạng thái, không bị che ở chữ 200 %: ĐẠT.
- Vòng focus ≥ 5,74:1 trên nền trắng/đen/xám; forced-colors dùng `Highlight` (R02-A1). axe 0.
- `prefers-reduced-motion`: video không tự phát (poster đứng yên); bấm nút để phát (Biên bản T03).

## 8. Hiệu năng
| Mục | Số đo |
|---|---|
| Video lúc tải | 0 byte (`preload="none"`) |
| CSS block | 1.080 B min (R02 PR) |
| Liquid | 6,6 ms (R06-P2) |
| CLS | 0 ở 16 lần đo (R02-P2) |
| Request JS | 1 (`slide-video.js`), chỉ khi có slide video |

## 9. Trạng thái biên
| Trường hợp | Kết quả |
|---|---|
| Không `video` | `has_video` false: không `<video>`, không nút, không script; poster/placeholder nếu có |
| Không `image` và video chưa có preview | Placeholder SVG |
| `mobile_video` có nhưng không có poster | Dùng poster desktop |
| Không JS | Poster hiện, không lỗi (nút không hoạt động) |
| 2 slide video trong cùng slideshow | `defer` script in 2 lần, trình duyệt chạy 1 lần (guard `customElements.get`) |

## 10. Phạm vi ảnh hưởng
`slide-frame`, `assets/slide-video.js` (phụ thuộc cấu trúc/sự kiện của carousel), khóa locale `slideshow.pause_video`/`play_video`, `slide.video_name`, `slide.settings.poster.*`. Xem [impact-map.md](impact-map.md).

## 11. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. HTML thô trang có 1 slide video: 1 `<script src=…slide-video.js>`, 0 request mp4 lúc tải.
3. Slide video không đặt `image`: poster = `video.preview_image`; đặt `image`: poster = ảnh đó, `alt=""`.
4. Mobile 375 với `mobile_video`: có `<source media>` mobile; ≥ 768: 1080p.
5. Bấm nút bằng chuột, Enter, Space: nhãn đổi "Pause video" ↔ "Play video".
6. Trang chỉ slide ảnh: bundle CSS không chứa `.slide__video-toggle`.
7. reduced-motion bật: video không tự phát.
8. `QA_BASE=<theme dev> node tools/qa/slide-video-controls.cjs <chromium|firefox|webkit>`: FAIL=0 (320, 375, 767, 1440, chữ 100 và 200 %; nút ≥ 24px, không đè hàng dấu hay chữ, không cuộn ngang). `node tools/qa/home-feedback-4.cjs <engine> 375`: FAIL=0.

Cập nhật tài liệu này khi: đổi id setting, logic poster, ngưỡng 720/1080, công thức cỡ nút video, hoặc chuyển CSS video.

## Câu hỏi mở
- Nhánh `<source media>` mobile chọn 720p cần video thật 720p: nghiệm thu ghi poster ĐẠT; việc xác nhận nguồn mp4 mobile thực tế chưa thấy trong báo cáo cuối (chỉ có Biên bản T02 "CHƯA KIỂM đến khi có video 720p"). Hỏi lead.
- `_slide-video` chưa có trong `index.json`; theme A/B chưa chuyển template: hỏi chủ dự án khi nào chuyển.
