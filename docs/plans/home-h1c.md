# home-h1c (PRD-23): section `video`, `featured-collections` "Heading position"

## 0. Biên bản chốt
- Nguồn đã chốt (người dùng "ok" 2026-12-23): `docs/plans/reference-home-cart.md` mục 6 (section `video` riêng, mặc định bấm để phát) và mục 2 ("Just in").
- 2026-12-24, lead chốt theo quyền tự quyết ngày 24-12 các quyết định dưới đây.
- Theme Store (tra 2026-12-24): section video là nội dung thông thường, không thuộc danh sách cấm; nằm trong danh sách section còn thiếu F25 (`docs/reports/theme-store-audit-20261223.md`). Tài liệu Shopify: `video_tag` nhận mọi thuộc tính HTML5 của video.

### Phát khi bấm, có tiếng
| Cách | Được | Mất |
|-|-|-|
| **A. `<video controls>` gốc, phủ ảnh bìa và nút phát lớn; bấm nút thì ẩn lớp phủ và gọi `play()` (chọn)** | Âm lượng, tua, phụ đề, toàn màn hình, bàn phím do trình duyệt lo; tắt JS vẫn xem được bằng thanh điều khiển gốc | Thanh điều khiển mỗi trình duyệt một kiểu; không giống hẳn video mẫu |
| B. Tự làm nút dừng, âm lượng | Giống video mẫu | Nhiều JS, phải tự làm lại phần trợ năng, thiếu phụ đề và tua |

Phản biện: điểm yếu của A là lớp phủ phải cần JS để ẩn. Vì vậy ảnh bìa là `<img>` luôn hiện dưới video, máy chủ in NÚT phát kèm `hidden`, JS mới bỏ `hidden`: JS hỏng thì khách vẫn thấy ảnh và thanh điều khiển gốc (sửa ở G2a: ẩn cả ảnh thì ảnh LCP phải chờ JS).

### Tự phát, không tiếng
Dùng lại hành vi của `slide-video.js` (chỉ phát khi thấy trên màn hình, tab đang mở, không reduced motion; luôn có nút dừng). `slide-video.js` tìm `.carousel__slide` và class nội bộ của slide nên KHÔNG dùng lại nguyên được.
| Cách | Được | Mất |
|-|-|-|
| **A. File mới `video-player.js` lo cả hai chế độ (chọn)** | Một custom element, một hợp đồng `data-*`; không đụng slideshow đang chạy tốt | Lặp khoảng 20 dòng logic "đang thấy" với `slide-video.js`: ghi nợ refactor |
| B. Mở rộng `slide-video.js` | Không lặp | Sửa file dùng chung, phải kiểm lại toàn bộ slideshow |

### `featured-collections` "Heading position"
| Cách | Được | Mất |
|-|-|-|
| **A. Một setting Above / Beside, thêm `text`, `link_label`, `link` chỉ hiện khi Beside (chọn)** | Section cũ không đổi; merchant thấy đúng thứ cần | Thêm 4 setting |
| B. Chuyển tiêu đề sang block `header-text` | Đồng bộ các section mới | Mất tiêu đề merchant đã nhập ở setting `heading` (dữ liệu cũ) |

## 1. AC của block
- N1: `video` chế độ bấm: trước khi bấm 0 request file mp4; bấm (chuột, Enter, Space) thì phát có tiếng, lớp phủ ẩn, focus chuyển vào video; hết video thì lớp phủ hiện lại.
- N2: chế độ tự phát: `muted loop playsinline`, chỉ phát khi thấy ≥ một phần trên màn hình, dừng khi khuất hoặc đổi tab; reduced motion thì không tự phát; nút dừng/phát luôn có.
- N3: điện thoại dùng `Video for phones` nếu có; nguồn mp4 chọn theo cạnh ngắn như `_slide-video` (≤ 720 điện thoại, ≤ 1080 máy tính).
- N4: thiếu video: editor hiện khung chờ, trang thật không in gì. Nhiều section trên một trang: phát cái này thì cái có tiếng khác dừng.
- N5: `featured-collections` mặc định (Above) HTML và giao diện không đổi; Beside: từ 1200 px chữ bên trái, hàng bên phải; dưới 1200 px như Above.
- A1: axe 0; nút có tên "Play video: <mô tả>"; vùng bấm ≥ 44 px; tương phản nút trên ảnh ≥ 3:1 ở mọi bảng màu; focus thấy rõ trên ảnh; `forced-colors`; 320 px và zoom 400 % không cuộn ngang.
- P1: ảnh bìa theo luật `image-loading` (đứng đầu trang thì `eager` + `high`), `sizes` đúng; CLS ≤ 0,01 khi tải và khi bấm phát; JS chỉ nạp trên trang có section, `defer`.
- R1: theme check 0 error, `validate_theme` sạch, naming FAIL=0 ở file mới.

**Issue:** Merchant cần một khối video lớn có tiếng trên trang chủ và cách trình bày hàng bộ sưu tập với phần chữ đứng cạnh.

## 2. File
| File | Việc |
|-|-|
| `sections/video.liquid` | mới |
| `snippets/video-source.liquid` | mới: từ một video và ngưỡng cạnh ngắn, in URL mp4; `_slide-video` KHÔNG sửa (nợ refactor) |
| `assets/video-player.js` | mới: custom element `<video-player>` |
| `sections/featured-collections.liquid` | thêm setting và bố cục Beside |
| `locales/en.default.json`, `locales/en.default.schema.json` | thêm khóa |
| `templates/index.qa-home-h1c.json` | fixture, gitignored |

## 3. Schema
| Setting | Kiểu, mặc định | Lý do |
|-|-|-|
| `video` Video; `mobile_video` Video for phones; `image` Cover image | trống; `info`: để trống thì dùng video chính, ảnh có sẵn của video | nội dung |
| `playback` "Playback" | **On click, with sound** / Automatic, muted | hai mục đích khác nhau |
| `width` "Width" | **Full width** / Page width | khác từng section |
| `shape` "Shape" | Original / **Wide** / Square | Wide: 5:2 từ 768 px, vuông trên điện thoại (video mẫu) |
| `description` "Video description" | text; `info`: cho khách dùng trình đọc màn hình; trống thì lấy chữ thay thế của video | trợ năng |
| `color_scheme` | có sẵn | |
| `featured-collections`: `heading_position` | **Above** / Beside | setting có sẵn không diễn đạt được |
| `text`, `link_label`, `link` | `visible_if` Beside | chỉ có chỗ hiện khi Beside |
Block của `video`: static `header-text` phía trên khung (như `media-columns`), trống thì không in. Chữ TRONG video: không làm ở H1c (slideshow đã có), giảm rủi ro tương phản.

## 4. Hợp đồng JS `<video-player>`
- `data-mode="click|auto"`; con: ảnh bìa `<img>` luôn hiện, `<video>`, nút `[data-video-cover]` (có `hidden` từ máy chủ), `[data-video-toggle]` (chế độ auto).
- Trạng thái: `data-state="idle|loading|playing|paused"` trên element; CSS viết sẵn giao diện từng trạng thái, JS chỉ đổi trạng thái (§6).
- Phát ra `video-player:play` (bubbles) để các player có tiếng khác dừng. Dọn bằng `AbortController`; chạy được khi editor nạp lại section.
- `<video preload="none">`; `play()` bị từ chối (trình duyệt chặn): hiện thanh điều khiển gốc, không báo lỗi console.

## 5. Ngân sách
CSS `video` ≤ 2.200 B min, `featured-collections` thêm ≤ 700 B min (trần ước tính, chốt sau lần đo đầu). JS ghi số đo, không trần. Hiệu ứng: nút đổi màu bằng `transition`, lớp phủ mờ đi bằng `opacity`.

## 6. Rủi ro
- Safari chỉ cho `play()` có tiếng trong chính lượt bấm: gọi đồng bộ trong handler, không `await` trước.
- Đứng đầu trang: ảnh bìa là LCP; đo ở Task.06.
- `featured-collections` đang chạy ở trang chủ của người dùng: Above phải giống từng byte phần in ra (trừ class nếu bắt buộc).
- Không hỗ trợ YouTube/Vimeo ở đợt này (script bên thứ ba, chậm trang); người dùng muốn thì bàn riêng.
