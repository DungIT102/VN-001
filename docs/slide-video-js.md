# slide-video.js — lý do, giải pháp, ưu nhược điểm

File: `assets/slide-video.js`
Liên quan: [_slide-video-liquid.md](_slide-video-liquid.md) · [slide-frame-liquid.md](slide-frame-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [carousel-liquid.md](carousel-liquid.md) · [slideshow-liquid.md](slideshow-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/slideshow.md` (mục 7, dòng 2026-12-04 T03)

Custom element `<slide-video>`: phát video tắt tiếng của slide **chỉ khi người dùng thật sự đang thấy nó**, và cho khách một nút Play/Pause riêng. Viết tay, không minify trong repo (classic script, `defer`). Chỉ block `_slide-video` in thẻ `<script>` của nó, và chỉ khi có video. **Không sửa `carousel-slider.js`** (Biên bản 2026-12-04): nó chỉ đọc trạng thái của carousel.

## 0. Trước khi sửa tay
- Nguồn sự thật: code. Không có generator.
- **Phụ thuộc carousel (không báo lỗi khi gãy):** class `.carousel__slide`, `.carousel__track`, thẻ `carousel-slider`, thuộc tính `data-paused` mà `carousel-slider.js` đặt khi autoplay dừng (tạm dừng do người dùng, reduced-motion). Đổi tên một trong số này ở carousel thì video không dừng/phát đúng mà không có lỗi. Xem [carousel-slider-js.md](carousel-slider-js.md).
- Phụ thuộc DOM của block: `.slide__media` chứa nút `.slide__video-toggle`, `<slide-video>` chứa `<video>`.

## 1. Hợp đồng
| Mục | Giá trị |
|---|---|
| Tên thẻ | `slide-video` (guard `customElements.get('slide-video')`) |
| Nạp | `<script src="{{ 'slide-video.js' | asset_url }}" defer>` trong `_slide-video` |
| Thuộc tính đọc | `data-paused` trên `carousel-slider` gần nhất; `data-label-play`, `data-label-pause` trên nút |
| Thuộc tính ghi | `data-paused` + `aria-label` trên nút |
| Sự kiện lắng nghe | `click` (nút), `change` (`prefers-reduced-motion`), `visibilitychange` (document) |
| Observer | `IntersectionObserver` ×2, `MutationObserver` ×1 |
| Sự kiện phát | Không |

## 2. Quy tắc phát: 5 điều kiện
`video.play()` chỉ khi **cả năm** đúng, ngược lại `video.pause()` (poster ở lại):
| # | Điều kiện | Nguồn |
|---|---|---|
| 1 | Slide đang hiện trong track: `isShown` | IO, root = `.carousel__track`, ngưỡng 0,6 |
| 2 | Slide-video trong viewport: `isInView` | IO, root = viewport, ngưỡng 0,01 |
| 3 | Tab hiển thị | `!document.hidden` |
| 4 | Không reduced-motion | `matchMedia`, trong `isHeld()` |
| 5 | Carousel không `[data-paused]`, và khách chưa bấm dừng | trong `isHeld()`, xem mục 3 |

Code gộp 4 và 5 thành một phép thử `!isHeld()`.

`preload="none"`: trình duyệt chọn `<source>` theo `media` và chỉ tải mp4 ở lần `play()` đầu; lúc tải 0 byte video.

## 3. Nút Play/Pause và cờ `pref`
Biến `this.pref` có ba giá trị:
| `pref` | Nghĩa | `isHeld()` |
|---|---|---|
| `null` | Tự động | true khi reduced-motion hoặc carousel `[data-paused]` |
| `'pause'` | Khách bấm dừng | **true** (giữ dừng đến khi bấm phát) |
| `'play'` | Khách bấm phát | **false**, bỏ qua reduced-motion và `data-paused` của carousel |

Click: `pref = isHeld() ? 'play' : 'pause'`. Nhãn nút phản ánh `isHeld()` ("Play video" khi giữ dừng, "Pause video" khi đang phát). **Lý do ghi nhận** (Biên bản 2026-12-04 T03): video lặp tự phát cần cách dừng (WCAG 2.2.2) kể cả khi slideshow tắt autoplay hoặc chỉ có 1 slide; bấm phát là hành động chủ động nên bỏ qua reduced-motion.
**Lưu ý hành vi thật:** khi `prefers-reduced-motion` đổi, handler gán `pref = 0` (giá trị không phải `'pause'`/`'play'`) → quay về tự động, xóa lựa chọn thủ công. Chưa thấy ghi nhận đây là chủ đích; hỏi js-builder.

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: tìm `.carousel__slide` cha và `<video>`; thiếu một trong hai thì thoát (không lỗi). Tạo `AbortController`, đăng ký listener bằng `signal`.
- `disconnectedCallback`: `abort()` + `disconnect()` mọi observer, gán `null`.
- Editor nạp lại section: custom element bị gỡ/thêm lại, listener dọn sạch (T03-N3 "listener không rò", báo cáo).
- Nhiều instance: mỗi `<slide-video>` có observer riêng; `defer` chạy một lần.
- Không đọc/ghi layout (IntersectionObserver cho kích thước).

## 5. Byte
| Cách đo | Kết quả |
|---|---|
| File thô (`wc -c`) | 3.153 B |
| File thô, nén gzip | 1.283 B |
| Minified / gzip (đo T03 trước tối ưu cuối, Biên bản) | 1.625 B / 773 B; trần 1.650 B min |
Số minified lấy từ Biên bản 2026-12-04; bản code hiện tại **chưa đo lại** minified. Ngân sách JS toàn theme ≤ 16 KB gzip (CLAUDE.md).

## 6. Khả năng truy cập
Nút có tên (`aria-label` đổi theo trạng thái), `<button>` thật, focus 2 lớp, forced-colors ([_slide-video-liquid.md](_slide-video-liquid.md) mục 7). Video có `aria-hidden` và `tabindex="-1"`.

## 7. Tự kiểm tra / Checklist
1. Mở trang có slide video, Network: lúc tải 0 request mp4; 1 request `slide-video.js`.
2. Slide video hiện, tab đang xem: `video.paused === false`. Chuyển sang slide khác: `paused === true`.
3. Bấm Pause của carousel: video dừng; bấm Play carousel: phát lại (nếu chưa bấm nút video).
4. Bấm nút video: nhãn "Play video", video giữ dừng dù carousel quay vòng; bấm lại: "Pause video".
5. Chuyển tab trình duyệt: video dừng; quay lại: phát lại.
6. Bật reduced-motion: video không tự phát, nhãn "Play video"; bấm nút: phát.
7. Trong editor, nạp lại section 3 lần: 0 lỗi console, không nhân đôi listener.
8. Tắt JS: poster hiện, 0 lỗi.

Cập nhật tài liệu này khi: đổi class/thuộc tính của carousel (`data-paused`, `.carousel__track`), đổi cấu trúc DOM của `_slide-video`, hoặc thay đổi điều kiện phát.

## Câu hỏi mở
- `pref = 0` khi reduced-motion đổi (mục 3): chủ đích hay sơ suất? Hỏi js-builder.
- Cần đo lại minified/gzip của bản hiện tại để cập nhật mục 5.
