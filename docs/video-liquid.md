# video.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/video.liquid`, `snippets/video-source.liquid`
Liên quan: [video-player-js.md](video-player-js.md) · [header-text-liquid.md](header-text-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [impact-map.md](impact-map.md) · Kế hoạch `docs/plans/home-h1c.md`, `docs/plans/home-upgrade-10.md` (mục 7) · task `docs/tasks/home-feedback-2.md`

Section video lớn cho trang chủ (PRD-23, sửa ở PRD-37): một video do Shopify lưu, có ảnh bìa và một nút phát/dừng ở giữa, hoặc tự phát không tiếng. Trách nhiệm: chọn nguồn, in markup và CSS của mọi trạng thái; hành vi nằm ở `video-player.js`. Viết tay. Commit `2240a19`, sau đó `7b7afcb4` (PRD-37).

## 0. Tóm tắt và trước khi sửa tay
| Mục | Giá trị |
|---|---|
| Đơn vị | section + static block `header-text` (id `heading`) + snippet `video-source` |
| Nơi dùng | thêm được ở mọi trang, trừ group header, footer, `custom.overlay` |
| JS | `assets/video-player.js`, `<script defer>`, chỉ in khi có video |
| CSS | Không còn trần byte (người dùng bỏ 2026-12-28). Số 3.833 B min là trước PRD-37; chưa đo riêng file này sau `home-feedback-2` |

- Nguồn sự thật: code + `docs/tasks/home-h1c.md`; phần PRD-37 ở `docs/tasks/home-upgrade-10.md` (Task.06). Không có generator.
- **Bẫy:** `data-mode`, `data-video-toggle`, `data-video-status`, `data-label-play`, `data-label-pause`, `data-label-loading`, `data-label-error` là hợp đồng với JS. Đổi một bên thì không có lỗi nào báo.
- Theme không hỗ trợ YouTube/Vimeo, không in `<track>`. Phụ đề chỉ có khi đã in sẵn trên hình.

## 1. Vì sao viết như vậy
**Đơn vị.** Section riêng. Từ PRD-37, khi có JS thì bỏ bộ điều khiển gốc, chỉ còn một nút phát/dừng (người dùng yêu cầu).

| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| Một `<button>` phủ cả khung, cả hai chế độ (chọn) | đúng video mẫu; một hợp đồng cho `click` và `auto`; là `<button>` thật nên có Enter, Space | không còn tua, âm lượng, toàn màn hình, phụ đề | Người dùng yêu cầu; video có lời phải có chữ sẵn trong hình |
| `<video controls>` gốc (bản PRD-23) | bàn phím, tua, toàn màn hình do trình duyệt lo | thanh điều khiển mỗi trình duyệt một kiểu, khác video mẫu | Chỉ còn dùng khi tắt JS |

**Tắt JS.** Máy chủ vẫn in `controls` trên `<video>` và in nút với `hidden`. Không có JS thì bạn thấy bộ điều khiển gốc và xem được bình thường. Chế độ `auto` khi tắt JS không tự chạy (không có thuộc tính `autoplay`). **Đừng bỏ `controls` khỏi Liquid**: JS mới là chỗ tắt nó (`video.controls = false`).

### 1.1 Ảnh bìa là `<img>`, không phải `poster`
**Vấn đề.** `poster` không có `srcset`, nên máy nào cũng tải ảnh to như nhau, và đây là ảnh LCP (ảnh lớn nhất lúc tải). Ẩn cả ảnh bằng `hidden` thì ảnh LCP phải chờ JS.
**Giải pháp.** `<img>` trong `<picture>` luôn hiện, nằm DƯỚI `<video>`. JS đặt trạng thái, CSS ẩn video ở `idle`, `loading` của chế độ `click`.
**Được:** ảnh có `srcset`, tải một lần, JS hỏng vẫn thấy ảnh. **Mất:** `<video>` chưa tải phải trong suốt (mục 1.2). Không dùng `video_tag` vì nó tự in `poster`.

### 1.2 `poster` là GIF trong suốt 1×1
**Vấn đề.** `<video controls preload="none">` không có `poster` là **khối xám đặc trên Chromium**, che ảnh bìa tới khi JS chạy (lessons C12).
**Giải pháp.** `poster="data:image/gif;base64,…"`, không gây request nào. **Bẫy: đừng "dọn" dòng này, cũng đừng đưa ảnh bìa vào đó.**

### 1.3 Nút in sẵn `hidden`
Không có JS thì nút bấm không làm gì. Máy chủ in `hidden`, JS bỏ đi. Nút nằm `absolute` phủ khung nên hiện ra không gây layout shift. **Mất:** thanh gốc có thể thoáng hiện trước khi JS chạy.

### 1.4 Nút ẩn hay hiện
Đĩa tròn nằm giữa nút. CSS ẩn đĩa bằng `opacity`, nút vẫn phủ khung nên bấm vào hình là phát/dừng.

| Trạng thái | Đĩa |
|---|---|
| không phải `playing` | hiện, biểu tượng play, đĩa tối mờ; rê chuột vào khung thì đĩa đổi sang `play_hover_color` |
| `playing` | ẩn |
| `playing` + focus bàn phím | hiện, biểu tượng pause |
| `playing`, chế độ `auto`, rê chuột (`hover: hover`) | hiện, biểu tượng pause |
| `playing`, chế độ `click`, rê chuột | vẫn ẩn (người dùng yêu cầu: chỉ hiện khi pause) |
| `playing`, chế độ `auto`, màn cảm ứng (`hover: none`) | luôn hiện (WCAG 2.2.2: nội dung tự chạy phải có nút dừng thấy được) |

**Mất:** chế độ `click`, đang phát thì không có nút nhắc, cả chuột lẫn cảm ứng; khách phải bấm vào hình để dừng.

**Màu đĩa (`home-feedback-2`).**
- **Vấn đề.** Người dùng muốn nút trông khác khi chưa rê và khi rê chuột, như hình mẫu.
- **Giải pháp.** Lúc nghỉ: đĩa `--stf-size-56`, nền `--stf-local-s-video-disc` (60% `--stf-color-overlay`), biểu tượng `--stf-color-on-media`, không theo color scheme. Rê chuột: nền `--stf-s-video-play-hover`. Liquid bỏ độ trong suốt của màu đã chọn (`color_modify: 'alpha', 1`) để hình phía sau không làm đổi tương phản, rồi chọn biểu tượng trắng nếu `color_contrast` với trắng `> 3`, ngược lại đen. **Bẫy:** dùng `>` chứ không `>=`, vì filter làm tròn: 3.0 có thể là số hơi dưới 3.
- **Được:** đổi màu không cần sửa code, biểu tượng vẫn thấy trên màu sáng.
- **Mất:** biểu tượng không phải lúc nào cũng trắng (mục 0.2 của task ghi "icon luôn trắng"; rà soát sau đó đổi để giữ tương phản). Thêm một khối `{% style %}`.

### 1.5 Vòng focus vẽ quanh cả khung
Đĩa có thể ngoài màn hình vì Firefox không cuộn khi nút đã ló một phần (lessons A8). Vì vậy `.s-video__player:has(> … :focus-visible)::after` vẽ viền hai màu quanh khung và thay cho `outline` của nút. **Mất:** thêm CSS.

### 1.6 `sizes` 110vw trên điện thoại
Khung vuông, ảnh bìa ngang: `object-fit: cover` phải lấp chiều cao và cắt hai bên, nên cần ảnh rộng hơn khung (lessons C11). Khi `shape` khác `original` và tỉ lệ ảnh > 1,1 thì `sizes` điện thoại là `110vw`, còn lại `75vw`. **Mất:** vẫn chưa đủ nét tuyệt đối, đổi lấy file nhẹ.

## 2. Setting (hiệu lực Ngay)
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) |
|---|---|---|
| `video` · video | video chính | **trống** |
| `mobile_video` · video | video dưới 48em | **trống** (dùng video chính; chỉ có ô này thì nó làm video chính) |
| `image` · image_picker | ảnh bìa mọi cỡ | **trống** (ảnh xem trước của video từng cỡ) |
| `description` · text | tên video cho trình đọc màn hình | **trống** (dùng alt của video) |
| `playback` · select, nhãn "Autoplay" | tự phát hay không | **`click`** ("Off: plays when clicked"), `auto` ("On: plays without sound, in a loop") |
| `width` · select | rộng | **full**, page |
| `shape` · select | dáng khung | original, **wide** (5:2 từ 48em, 1:1 dưới), square |
| `play_hover_color` · color, nhãn "Play button color on hover" | màu đĩa khi rê chuột vào video | **`#ff0000`** |
| `color_scheme` | màu section và chữ (đĩa không còn theo scheme) | **scheme-1** |

`playback` giữ nguyên `id` và giá trị cũ, PRD-37 chỉ đổi nhãn và thêm `info`. Tiêu đề: block `heading`, preset để trống nên không in.

**Tiếng (`home-feedback-4`).** Không phải setting của section. Nó là Theme setting `video_sound` (nhóm Videos, mặc định **tắt**, xem [settings-schema-json.md](settings-schema-json.md) mục 3g). Liquid in:
```liquid
{%- if playback == 'auto' or settings.video_sound != true %} muted{% endif %}
{%- if playback == 'auto' %} loop{% endif %}
```
| `playback` | `video_sound` tắt hoặc chưa lưu | bật |
|---|---|---|
| `click` | `muted` | không `muted`: bấm là có tiếng |
| `auto` | `muted loop` | `muted loop` |

- `auto` luôn tắt tiếng vì video tự chạy.
- **Bẫy:** khi tắt, chế độ `click` không còn cách nào bật tiếng: section chỉ có một nút phát/dừng (thanh gốc bị JS bỏ). Muốn có tiếng thì bật setting.
- `info` của `playback` nay ghi: muốn có tiếng khi bấm, xem Videos trong Theme settings.

### Cho chủ shop
- **Điện thoại:** tải thêm bản 720p vào **Video for phones**. Shopify chỉ cấp mp4 đúng cỡ bạn tải lên, theme không tạo được bản nhỏ.
- **Mô tả:** nhập **Video description** để nút phát có tên riêng. Trống cả mô tả lẫn alt thì nhiều video trên một trang đều tên "Play video".
- **Video có lời:** dùng bản đã in phụ đề trên hình. Khách không tua, không chỉnh âm lượng, không mở toàn màn hình được. Wide cắt trên dưới (máy tính) và hai bên (điện thoại), có thể mất phụ đề; Original giữ nhiều hình nhất.
- **Square trên máy tính trông rộng hơn** vì chiều cao khung bị giới hạn `80svh`.

## 3. Cấu trúc HTML
```
div.s-video.color-<scheme>[--page][--square|--original]
  [div.s-video__heading > header-text]
  video-player.s-video__player[data-mode="click|auto"]
    [picture.s-video__picture > source + img.s-video__image[alt=""]]
    video.s-video__media[controls playsinline preload="none" aria-label] > source…   (muted: auto, hoặc video_sound tắt; loop: chỉ auto)
    button.s-video__toggle[data-video-toggle][hidden][aria-label]
      span.s-video__icon > svg.s-video__toggle-pause + svg.s-video__toggle-play
    span.visually-hidden[role="status"][data-video-status]
```
- Một nút cho cả hai chế độ: Enter và Space có sẵn.
- `alt=""`: ảnh bìa là trang trí, tên nằm ở nút và `aria-label` của video.
- `role="status"` in rỗng từ lúc tải để trình đọc màn hình đọc được chữ JS ghi sau (đang tải, lỗi).

### 3.1 `video-source`
| Tham số | Kiểu | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `video` | video | không | trống thì không in gì |
| `max_short_side` | number | có | trần cạnh ngắn (px) |

Đầu ra: một URL mp4, bản lớn nhất ≤ trần; không bản nào vừa thì bản nhỏ nhất. Nơi gọi: `sections/video.liquid` và `blocks/_gallery-image.liquid` (cả hai gọi 1080 và 720). Gọi bằng `capture` rồi `strip`.

## 4. CSS
| Tầng | Có gì |
|---|---|
| 1, 2 | token `--stf-space-*`, `--stf-size-*`, `.visually-hidden`, `body-md` |
| 4 | khung, lớp xếp chồng, trạng thái theo `data-state` và `data-error`, focus, khung chờ, `forced-colors` |
| 5 | khi `original` và có video: `--stf-s-video-ratio`, `--stf-s-video-phone-ratio` (tối thiểu 0,8); khi `play_hover_color` có giá trị: `--stf-s-video-play-hover`, `--stf-s-video-play-hover-icon`. Cả hai neo `#shopify-section-<id>` |

| Biến công khai | Tác dụng | Không đặt thì |
|---|---|---|
| `--stf-s-video-play-hover` | nền đĩa khi rê chuột | giữ màu lúc nghỉ |
| `--stf-s-video-play-hover-icon` | màu biểu tượng khi rê chuột | `--stf-color-on-media` |

Đặt cho block con: `--stf-parent-align: center` (`header-text` đọc).

**Câu lỗi.** Bình thường dòng `[data-video-status]` là `visually-hidden` và trong suốt. Khi JS đặt `data-error` trên `<video-player>`, dòng đó hiện ở đáy khung, dưới đĩa. `pointer-events: none` để bấm xuyên qua xuống nút thử lại.

- **Bẫy:** khung có `aspect-ratio` + `max-height` phải kèm `width: 100%`.
- **Bẫy:** đừng thêm `transition` cho `visibility`; đĩa chỉ chuyển `opacity`.
- **Bẫy:** đừng bỏ `opacity: 0` của status khi chưa lỗi: ghi chú CSS trong file nói Chromium sẽ tính việc dòng đó dời chỗ là layout shift.

## 5. JavaScript
Xem [video-player-js.md](video-player-js.md). CSS viết sẵn mọi trạng thái, JS đổi trạng thái, tắt `controls` và hiện nút.

## 6. Khả năng truy cập
| Điểm | Ghi nhận |
|---|---|
| Tên | nút: `video.play` / `play_described` / `pause` / `pause_described`, luôn khớp biểu tượng; video: mô tả hoặc `video.label` |
| Vùng bấm | cả khung |
| Lỗi | một câu `video.error` ("This video can't be played.") ở vùng status, người nhìn cũng thấy |
| Biểu tượng/đĩa, vòng focus, `forced-colors` | `home-feedback-2`: css-builder đo trang tĩnh, ba trình duyệt, T02-N4 (biểu tượng ≥ 3:1 so với đĩa trên ảnh trắng tinh) ĐẠT. Chú thích trong code ghi đĩa 60% cho 5,7:1 trên ảnh trắng |
| axe | cả trang chủ 0 vi phạm (a11y-auditor, theme dev, Chromium 1440 và 375) |
| Reduced motion | `auto` không tự phát; vòng quay loading dừng nhờ `base.css` |

## 7. Hiệu năng
- Chế độ `click` trước khi bấm và `auto` trước khi vào khung: 0 request mp4 (06-P1 ĐẠT Chromium, Firefox, trang tĩnh; WebKit trên Windows bỏ qua `preload="none"`).
- Ảnh bìa theo `image-loading`: section 1 `eager` + `high`; 2, 3 và editor `eager`; từ 4 `lazy`.
- Lighthouse cả trang chủ sau PRD-37 (đo trước `home-feedback-2`) (theme review, trung vị 3 lượt): mobile Perf 85, A11y 100, LCP 2,66 s, CLS 0; desktop 97, 100, 1,22 s. Mobile chưa đạt mục tiêu 91. Số của cả trang, không tách riêng section này.

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Không video, trang thật | không in gì, kể cả tiêu đề |
| Không video, editor | khung chờ + `video.editor_empty` |
| Không ảnh bìa và video không có ảnh xem trước | không có `<picture>` (đọc từ code, chưa thử) |
| mp4 hỏng | nút còn, hiện một câu lỗi; bấm lại thì thử tải lại |
| Trình duyệt chặn phát | `click`: về ảnh bìa, bấm lại; `auto`: dừng, nút là "Play" |
| Tắt JS | bộ điều khiển gốc, không có nút của theme |

## 9. Phạm vi ảnh hưởng
Gọi `icon` (`play`, `pause`), `image-loading`, `video-source`, block `header-text`; khóa `video.*` ở hai file locale. `video-player.js` còn được dùng bởi hộp xem bộ (`blocks/_gallery-image.liquid`), sửa JS thì kiểm cả hai nơi. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Chuột, 1440: chỉ một nút giữa khung; đang phát đĩa ẩn, rê vào hiện pause; 0 bộ điều khiển gốc.
3. Tải trang, không chạm, chế độ `click`: 0 request mp4; CLS section ≤ 0,01.
4. Chế độ `auto` ở 375 cảm ứng: đang phát vẫn thấy icon pause. Chế độ `click` ở 1440: đang phát, rê chuột vẫn không thấy đĩa; dừng thì đĩa hiện lại.
4a. Tiếng: `video_sound` tắt thì cả hai chế độ có `muted` (`video.muted === true`, kể cả sau khi bấm phát); bật thì chỉ `auto` còn `muted`. `QA_BASE=<theme dev> node tools/qa/video-sound.cjs off` rồi `on` (trước `on` tự bật setting, xem [settings-schema-json.md](settings-schema-json.md) mục 3g): `FAIL=0` (cần trang `/?view=qa-hf4` có một section `click` và một `auto`).
4b. Chưa phát, rê vào khung: đĩa đỏ `#ff0000`, biểu tượng trắng; đổi `play_hover_color` sang màu rất sáng thì biểu tượng đen.
5. Chặn `video-player.js` hoặc tắt JS: thấy ảnh bìa (không phải khối xám) và bộ điều khiển gốc (`tools/qa/home10-nojs.cjs`).
6. Firefox 1440×900, Tab và Shift+Tab: luôn thấy vòng focus quanh khung.
7. **`tools/qa/video-player.cjs` và `video-player-auto.cjs` viết cho bản trước** (cái đầu còn tìm `data-video-cover`): phải sửa trước khi tin kết quả.

Nợ kiểm: video trên WebKit (bản Windows không phát, chưa thử ở `home-feedback-2`), iPhone Safari thật, theme editor, NVDA/VoiceOver, Back từ bfcache thật.

Cập nhật tài liệu này khi: đổi setting, markup hợp đồng với JS, quy tắc ẩn/hiện đĩa, dáng khung, `sizes`, hoặc `video-source` có thêm nơi gọi.

## Câu hỏi mở
- CSS dạng min sau PRD-37 và `home-feedback-2` chưa đo (không còn trần, chỉ để theo dõi).
- LCP mobile trang chủ 2,66 s: có cần xét lại `110vw` không (lead).
- `.s-video__media:fullscreen` còn trong CSS dù không còn nút toàn màn hình khi có JS; giữ hay bỏ (lead).
