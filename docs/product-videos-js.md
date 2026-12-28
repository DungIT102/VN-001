# product-videos.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-videos.js`
Liên quan: [_product-videos-liquid.md](_product-videos-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [scroll-row-js.md](scroll-row-js.md)

Custom element `<product-videos>`, viết tay, PRD-19d. Nó là trình phát bên trong hộp thoại "See it in action": bấm thì chép video từ `<template>` vào khung, đổi hoặc đóng thì gỡ ra. Mở, đóng và trả focus là việc của `overlay-dialog.js`, file này không làm.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật; markup do `blocks/_product-videos.liquid` in.
- **Bẫy:** `open()` chạy ngay trong cú click, trước khi hộp thoại hiện, để `play()` vẫn được tính là hành động của khách. Thêm `await` hay `setTimeout` trước `play()` có thể làm trình duyệt từ chối phát, và lỗi bị nuốt bởi `.catch`.

## 1. Giao diện
| Tên thẻ | `product-videos` (chốt `customElements.get` trước `define`) |
|---|---|

| `data-*` đọc | Trên | Dùng làm gì |
|---|---|---|
| `data-index` | nút tròn, nút ảnh nhỏ | số video (bắt đầu từ 1) |
| `data-video-thumb` | nút ảnh nhỏ | chọn video, đánh dấu `aria-current` |
| `data-video-prev`, `data-video-next` | nút | lùi, tiến |
| `data-video-stage` | div | nơi gắn `<video>` |
| `data-video-index` | `<template>` | nguồn của từng video |
| `data-video-status` | `<p role="status">` | thông báo vị trí |
| `data-label` | cùng `<p>` | mẫu "Video [index] of [total]" đã dịch |

| Sự kiện nghe | Phát bởi | Phản ứng |
|---|---|---|
| `click` (ủy quyền trên thẻ) | khách | mở, đổi video |
| `overlay:open` | `overlay-dialog.js` | `revealThumb()` |
| `overlay:close` | `overlay-dialog.js` | `queueMicrotask` rồi `unload()` |

File không phát sự kiện nào. Phương thức (`open`, `change`, `load`, `unload`, `markThumb`, `revealThumb`, getter `total`) chỉ dùng nội bộ; không file nào khác gọi.

## 2. Vòng đời
| Lúc | Việc |
|---|---|
| `connectedCallback` | tạo `AbortController`, gắn 3 listener; nếu `dialog[open]` đã mở sẵn thì phát video 1 |
| `disconnectedCallback` | `controller.abort()`, `unload()` |

Vì sao có nhánh `dialog[open]`: nút `command="show-modal"` mở được hộp thoại trước khi module nạp xong. Lúc đó không biết khách bấm hình nào, nên bắt đầu từ hình 1 (task mục 5, vòng sửa T03a).

Trong theme editor: section nạp lại thì thẻ cũ dọn, thẻ mới tự nối. Chưa kiểm bằng tay (T07-A2, CHỜ NGƯỜI).

## 3. Quyết định

### 3.1 Gỡ video phải bỏ nguồn
**Vấn đề.** `pause()` chỉ dừng phát, trình duyệt vẫn tải tiếp.
**Giải pháp.**
```js
video.pause();
video.querySelectorAll('source').forEach((source) => source.remove());
video.removeAttribute('src');
video.load();
video.remove();
```
**Ưu.** Ngừng tải; mỗi lúc chỉ có một `<video>`.
**Nhược.** Mở lại cùng video thì chép lại từ đầu, không giữ vị trí đang xem.

### 3.2 `unload` chậm một microtask khi đóng
`overlay-dialog.js` xem focus có bị di chuyển trong lúc phát `overlay:close` không. Nếu gỡ video đang giữ focus ngay trong sự kiện, focus nhảy đi và nó bỏ qua việc trả focus về nút đã bấm. `queueMicrotask` đẩy việc gỡ ra sau.

### 3.3 Không bắt phím mũi tên
Phím mũi tên dùng để tua video (task T03a, LƯU Ý 5). Đổi video bằng nút trước/sau và ảnh nhỏ.
Mất: khách bàn phím phải Tab tới nút.

### 3.4 Tiếng theo setting, tự phát, tôn trọng reduced motion
- `video.muted = video.defaultMuted`, rồi `play()` khi không có `prefers-reduced-motion: reduce` (tự phát: task 3.7, theo video tham khảo). `defaultMuted` là giá trị của thuộc tính `muted` mà Liquid in theo Theme setting `video_sound` (mặc định tắt, tức là video tắt tiếng). Phải gán lại vì bản nhân từ `<template>` có thể bỏ qua thuộc tính (chú thích trong code).
- Setting bật: video phát có tiếng. Trình duyệt từ chối phát có tiếng thì khách dùng thanh điều khiển gốc. **CHƯA KIỂM** trên cửa hàng khi BẬT.
- Có reduced motion: video đứng ở ảnh chờ.
- `play()` bị từ chối: im lặng, khách dùng thanh điều khiển gốc.

### 3.5 Quay vòng
`((index - 1 + total) % total) + 1`. Với 5 video: đang ở 5 bấm Next ra 1; đang ở 1 bấm Prev ra 5. Nếu `index` là `NaN` (bấm trước/sau khi chưa nạp gì) thì về 1.

### 3.6 Chỉ cuộn hàng ảnh nhỏ
`revealThumb()` dùng `row.scrollBy`, không dùng `scrollIntoView` vì hàm đó có thể cuộn cả trang. Hàng ảnh nhỏ chưa có kích thước khi hộp thoại đóng, nên phải gọi lại ở `overlay:open`.

## 4. Thông báo cho trình đọc màn hình
`change()` ghi "Video i of n" vào vùng `status`. `open()` xóa nội dung cũ, nên lúc mở không đọc số (tên nút đã nói). Bấm đúng video đang xem thì không làm gì.

## 5. Dung lượng
| Đo | Giá trị |
|---|---|
| raw (`wc -c`) | 4.547 B (2026-12-28) |
| gzip của bản raw (`gzip -c \| wc -c`) | 1.678 B |
| minified + gzip | chưa đo |

File được `<script type="module">` trong block nạp, chỉ khi có ít nhất 1 video.

## 6. Phạm vi ảnh hưởng
Chỉ `blocks/_product-videos.liquid` nạp file này (Grep `product-videos`). Đổi tên `overlay:open`/`overlay:close` trong `overlay-dialog.js` sẽ làm video không được gỡ khi đóng.

## 7. Tự kiểm tra khi sửa
Trang thử có 5 video, 1440px.
1. Bấm hình 3: đúng 1 `<video>`, nguồn là video 3, `video.muted` là `true` khi `video_sound` tắt (`false` khi bật, **CHƯA KIỂM**), `currentTime` tăng trong 5 s (máy thiếu codec thì ghi CHƯA KIỂM). Script: `prd19d-action.cjs dialog`; `tools/qa/video-sound.cjs` không mở hộp thoại này.
2. Next 3 lần: lần lượt 4, 5, 1. Prev: 5. Bấm ảnh nhỏ 2: 2. Mỗi lần status ghi "Video i of 5".
3. Đóng bằng Esc và bằng X: 0 `<video>`, focus về đúng hình đã bấm.
4. Bật reduced motion: video đứng yên.
5. Console: 0 lỗi.

Cập nhật tài liệu này khi: đổi `data-*`, đổi sự kiện của `overlay-dialog`, thêm phương thức công khai, hoặc đổi cách tự phát.

## Câu hỏi mở
- Lý do chọn "tự phát" chỉ ghi là theo video tham khảo (task 3.7). Tiếng nay do người dùng quyết (`home-feedback-4`).
- T03a-N1, T03a-P1: `prd19d-action.cjs dialog`, `network` FAIL=0 (chạy lại 2026-12-23 trên 5191d8d, Chromium). T03a-A1 (bàn phím) đã qua cổng lúc commit d414aee nhưng số đo không được lưu.
