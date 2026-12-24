# video-player.js — lý do, giải pháp, ưu nhược điểm

File: `assets/video-player.js`
Liên quan: [video-liquid.md](video-liquid.md) · [slide-video-js.md](slide-video-js.md) · [impact-map.md](impact-map.md) · Kế hoạch `docs/plans/home-h1c.md`

Custom element `<video-player>` bọc một `<video>`. Trách nhiệm duy nhất: chuyển trạng thái phát. Không dựng markup, không đặt style; CSS trong `video.liquid` lo giao diện. Viết tay, nạp `<script defer>` chỉ khi section có video. Commit `2240a19`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file này + `docs/tasks/home-h1c.md` mục 2 và 7.
- Byte: 10.201 B raw, 3.364 B `gzip -c` (file còn chú thích, chưa minify). Sau minify: 4.961 B, 1.688 B gzip (`tools/qa/js-size.cjs`).
- **Bẫy:** toàn bộ nằm trong `if (!customElements.get('video-player'))`, không `import()`: nhiều section in nhiều thẻ script.

## 1. Vì sao là file riêng
| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| `video-player.js` lo cả hai chế độ (chọn) | một hợp đồng `data-*`, không đụng slideshow | lặp khoảng 20 dòng logic "đang thấy" với `slide-video.js` (nợ) | Có |
| Mở rộng `slide-video.js` | không lặp | sửa file dùng chung, kiểm lại cả slideshow | Không |

## 2. Hợp đồng DOM/JS
| Thuộc tính / trạng thái | Ai đặt | Ai đọc |
|---|---|---|
| `data-mode="click\|auto"` | Liquid | JS (`isAuto`), CSS |
| `data-state="idle\|loading\|playing\|paused"` trên `video-player` | chỉ JS | CSS, JS |
| `[data-video-cover]` (nút, có `hidden`) | Liquid; JS đổi `hidden` | JS, CSS |
| `[data-video-toggle]` (nút, có `hidden`) | Liquid; JS đổi `hidden`, `aria-label` | JS, CSS |
| `data-label-play`, `data-label-pause` | Liquid (trên toggle) | JS |
| `[data-video-status]`, `data-label-loading` | Liquid; JS ghi/xóa chữ | JS, trình đọc màn hình |
| `controls` trên `<video>` | Liquid in sẵn; JS bỏ/thêm | trình duyệt |
| `tabIndex = -1` trên `<video>` | JS, chỉ chế độ auto | trình duyệt |
| `muted loop` | Liquid, chỉ chế độ auto | trình duyệt |

| Sự kiện | Phát | Nghe |
|---|---|---|
| `video-player:play` (bubbles) | chế độ click, khi `<video>` có `play` | mọi player click trên `document`: khác mình thì `pause()` |
| `play`, `pause` gốc | trình duyệt | cả hai chế độ |
| `playing`, `ended`, `fullscreenchange`, `webkit*` | trình duyệt | click |
| `error` (video và `<source>` cuối) | trình duyệt | cả hai |
| `pagehide`, đổi mốc `47.99em` | `window`, `matchMedia` | cả hai |
| `visibilitychange`, `pageshow`, reduced motion, `IntersectionObserver` | trình duyệt | auto |

Không có phương thức công khai.

| `data-state` | click | auto |
|---|---|---|
| `idle` | nút phủ hiện, video ẩn | chưa thấy hoặc tab ẩn |
| `loading` | bấm rồi, chưa `playing` | không dùng |
| `playing` | thanh gốc, nút ẩn | muốn phát (ghi trước khi gọi `play()`) |
| `paused` | thanh gốc | đang bị "giữ": khách dừng, `play()` bị từ chối, reduced motion, file hỏng |

## 3. Vì sao viết như vậy (chỗ dễ sửa nhầm)
| Đoạn | Lý do | Đổi thì |
|---|---|---|
| `play()` gọi ngay trong lượt bấm, không `await` trước | Safari chỉ cho phát có tiếng trong chính lượt bấm | Safari từ chối phát |
| `start()` luôn `cover.focus()`, kể cả bấm thêm lúc đang tải | Safari không focus nút được bấm; `render()` dựa vào focus để biết khách đang ở đâu | focus rơi về `main` (đã gặp ở WebKit) |
| `render()` chỉ chuyển focus nếu focus đang ở phần tử sắp mất | khách đã Tab đi thì không bị kéo về | cướp focus |
| `loading` giữ nút tới sự kiện `playing` | bấm đúp không dừng video; mạng chậm có phản hồi | bấm hai lần thành dừng |
| Chữ "Loading video" sau 500 ms (`LOADING_NOTICE_DELAY`) | vòng quay chỉ người nhìn mới thấy (4.1.3); phim chạy nhanh hơn thì câu đọc chỉ đè tiếng video | trình đọc đọc thừa |
| `video.tabIndex = -1` khi auto | Firefox cho `<video>` không `controls` vào thứ tự Tab dù phím không làm gì (2.4.3) | có điểm Tab thừa |
| Nghe `play`/`pause` gốc ở auto | khách dừng bằng menu chuột phải hay phím media. `sync()` ghi `data-state` trước, nên sự kiện trái trạng thái là do khách | cuộn đi rồi về, video tự chạy lại |
| `leave()` đổi `playing` thành `idle` trước khi `pause()` | rời trang không phải khách dừng | quay lại thì video đứng yên |
| `reselectSource()` chỉ gọi `load()` ngay trước khi phát | Chromium tải mp4 ngay sau `load()` dù `preload="none"` | đổi cỡ cửa sổ là tải video |
| `AbortError` thì về `idle`, lỗi khác thì `paused` | bị ngắt có chủ ý: trả lại nút; bị chặn/hỏng: thanh gốc là lối ra | nút kẹt |
| Hết phim khi đang toàn màn hình: chờ thoát | ảnh bìa trở lại khi khách thấy lại trang | đổi giao diện lúc đang toàn màn hình |

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: tìm con; thiếu `<video>` hoặc nút đúng chế độ thì thoát. Click: trạng thái đầu theo `initialState()` (khách đã phát bằng thanh gốc trước khi JS chạy thì giữ). Auto: `earlyChoice()` giữ lựa chọn tương tự.
- `disconnectedCallback`: `abort()` mọi listener (cả trên `document`, `window`), `observer.disconnect()`, xóa hẹn giờ, `pause()`.
- Theme editor: nạp lại section thì element mới tự gắn (đã thử bằng thay `outerHTML`; **editor thật chưa thử**).

## 5. Hành vi auto
Bắt đầu phát khi thấy ≥ 25% (`SEEN_RATIO`), dừng khi khuất hẳn; khoảng giữa giữ nguyên. Đổi reduced motion thì xóa lựa chọn của khách rồi tính lại. Chế độ click không dừng khi cuộn khuất hay đổi tab (task mục 5: phát tiếp).

## 6. Giới hạn đã biết
- Playwright WebKit dừng video `loop` ở cuối vòng kể cả khi chặn JS. **CHỜ NGƯỜI trên iPhone:** nếu Safari thật cũng dừng, `onNativePause` cần bỏ qua lần dừng ở `t = 0` (P1).
- Nợ: bfcache thật, iPhone Safari, theme editor, NVDA/VoiceOver, CLS và axe lúc phát trên Firefox/WebKit.

## 7. Tự kiểm tra khi sửa
Chạy từ `tools/`, đặt `QA_BASE`, `STORE_PASSWORD` bằng biến môi trường; fixture `/?view=qa-home-h1c` (`v1` click, `v2` click + video điện thoại, `v3` auto). Mỗi dòng JSON phải `ok: true`, mã thoát 0 (1 = FAIL, 2 = route không khớp).
1. `node qa/video-player.cjs chromium n1,n2,n2js,n3,n3js,n4,n4fs,n6,n6back,n6swap`; lặp `firefox`.
2. `node qa/video-player-auto.cjs chromium a1,a2,a3,a4,a5,a6,a7,a8,j` (mặc định 1440 và 375).
3. WebKit cần proxy https và `QA_MEDIA_ORIGIN`; ca chặn mp4 báo `hits=0` nên không tính đạt.
4. Bấm `v1`: trước đó 0 request mp4; sau bấm focus ở video, `muted` false; bấm `v2` thì `v1` dừng.
5. mp4 trễ 2 s: `loading` trong ≤ 100 ms sau bấm.
6. Trang không có section video: 0 request `video-player.js`.

Cập nhật tài liệu này khi: đổi thuộc tính `data-*`, trạng thái, sự kiện, ngưỡng 25% / 500 ms, hoặc gộp logic với `slide-video.js`.
