# video-player.js — lý do, giải pháp, ưu nhược điểm

File: `assets/video-player.js`
Liên quan: [video-liquid.md](video-liquid.md) · [slide-video-js.md](slide-video-js.md) · [shoppable-gallery-js.md](shoppable-gallery-js.md) · [look-view-js.md](look-view-js.md) · [impact-map.md](impact-map.md) · Kế hoạch `docs/plans/home-h1c.md`, `docs/plans/home-upgrade-10.md`

Custom element `<video-player>` bọc một `<video>` và một nút phát/dừng. Trách nhiệm duy nhất: chuyển trạng thái phát. Không dựng markup, không đặt style; CSS của nơi dùng lo giao diện. Viết tay. Nạp bằng `<script defer>` (section video) hoặc `import()` (hộp xem bộ, `look-view.js`). Commit `2240a19`, sau đó `7b7afcb4` (PRD-37).

## 0. Trước khi sửa tay
- Nguồn sự thật: file này + `docs/tasks/home-upgrade-10.md` Task.06.
- Byte: minified+gzip 2.126 B (29-12, `docs/tasks/preload-near.md`, sau Task.K3; trước đó 1.699 B). Raw và minified của bản này: chưa đo.
- **Bẫy:** toàn bộ nằm trong `if (!customElements.get('video-player'))`: nhiều section có thể in nhiều thẻ script, và còn có `import()`.
- **Bẫy:** đây là file dùng chung (section video và hộp xem bộ). Sửa thì kiểm cả hai.

## 1. Vì sao là file riêng
| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| `video-player.js` lo cả hai chế độ (chọn) | một hợp đồng `data-*`, không đụng slideshow | lặp logic "đang thấy" với `slide-video.js` (nợ) | Có |
| Mở rộng `slide-video.js` | không lặp | sửa file dùng chung, kiểm lại cả slideshow | Không |

## 2. Hợp đồng DOM/JS
| Thuộc tính / trạng thái | Ai đặt | Ai đọc |
|---|---|---|
| `data-mode="click\|auto"` | Liquid | JS (`isAuto`), CSS |
| `data-state="idle\|loading\|playing\|paused"` trên `video-player` | chỉ JS | CSS |
| `data-error` trên `video-player` | chỉ JS, khi câu lỗi đang hiệu lực | CSS |
| `[data-video-toggle]` (nút, có `hidden`) | Liquid; JS bỏ `hidden`, đổi `aria-label` | JS, CSS |
| `data-label-play`, `data-label-pause` (trên nút) | Liquid | JS |
| `[data-video-status]`, `data-label-loading`, `data-label-error` | Liquid; JS ghi/xóa chữ | JS, trình đọc màn hình |
| `controls` trên `<video>` | Liquid in sẵn; JS tắt | trình duyệt |
| `tabIndex = -1` trên `<video>` | JS, cả hai chế độ | trình duyệt |
| `muted` | Liquid: chế độ `auto` luôn có; section video chế độ `click` có khi Theme setting `video_sound` tắt; hộp xem bộ luôn có. JS chỉ đặt `muted = true` ở `auto`, chế độ `click` không ghi | trình duyệt |
| `loop` | Liquid (chế độ `auto`) | trình duyệt |

`data-video-status` là tùy chọn: không có thì `say()` không làm gì. `<video>` và nút là bắt buộc.

| Sự kiện | Phát | Nghe |
|---|---|---|
| `video-player:play` (bubbles) | chế độ `click`, khi `<video>` có `play` | mọi player `click` trên `document`: khác mình thì `pause()` |
| `play`, `pause` gốc | trình duyệt | cả hai chế độ |
| `playing` | trình duyệt | cả hai |
| `ended` | trình duyệt | `click` |
| `error` (video và `<source>` cuối) | trình duyệt | cả hai |
| `pagehide`, đổi mốc `47.99em` | `window`, `matchMedia` | cả hai |
| `visibilitychange`, `pageshow`, reduced motion, `IntersectionObserver` | trình duyệt | `auto` |

Không có phương thức công khai.

| `data-state` | `click` | `auto` |
|---|---|---|
| `idle` | chưa phát, hết phim, hoặc lỗi (video ẩn, thấy ảnh bìa) | chưa thấy, tab ẩn, hoặc lỗi |
| `loading` | bấm rồi, chưa `playing` | không dùng |
| `playing` | đang phát | muốn phát (ghi trước khi gọi `play()`) |
| `paused` | khách dừng, giữ khung hình | đang bị "giữ": khách dừng, `play()` bị chặn, reduced motion |

Tên nút luôn khớp biểu tượng: chỉ ở `playing` mới đọc `data-label-pause`.

## 3. Vì sao viết như vậy (chỗ dễ sửa nhầm)
| Đoạn | Lý do | Đổi thì |
|---|---|---|
| `takeOverControls()`: tắt `controls`, `tabIndex = -1`, hiện nút; video đang có focus thì chuyển focus sang nút | chỉ còn một điều khiển; Firefox giữ `<video>` không `controls` trong thứ tự Tab dù phím không làm gì | có điểm Tab thừa hoặc mất focus |
| `play()` gọi ngay trong lượt bấm, không `await` trước | sau `await` hay hẹn giờ, trình duyệt có thể từ chối video có tiếng; iOS ở Low Power Mode từ chối cả video tắt tiếng (chú thích trong code) | bị từ chối phát |
| Chế độ `click` không ghi `video.muted` | tiếng theo đúng HTML server in ra, và giữ điều khách đã chỉnh bằng thanh gốc trước khi JS chạy. Một dòng "phòng hờ" đặt lại `muted` đã bị loại vì phá ca khách tự bật tiếng trước; lỗi mất `muted` khi chèn lại không tái hiện được (task `home-feedback-4`, Task.03) | khách bật tiếng rồi bị tắt lại |
| `pressClick()` xét `video.paused` chứ không xét `data-state` | đang tải mà bấm lại phải hủy được: lần phát đầu về `idle`, phát tiếp dở dang về `paused` | bấm lúc đang tải không hủy |
| `reselectSource()` khi bấm phát chỉ gọi nếu `state === 'idle'` | `load()` làm mất vị trí đang dừng | xoay màn hình lúc dừng rồi phát tiếp thì về 0 |
| `reselectSource()` chỉ `load()` ngay trước khi phát hoặc khi tải sẵn (mục 3.1), không lúc đổi cỡ | Chromium tải mp4 ngay sau `load()` dù `preload="none"` | đổi cỡ cửa sổ là tải video |
| `hasOtherWidthSource()` lúc nối (`assets/video-player.js:74`, `:148-153`) | khách có thể đã xoay máy qua mốc trước khi listener `47.99em` tồn tại (file về muộn, phần tử bị dời) | tải và phát bản của bề rộng cũ |
| Chữ "đang tải" sau 500 ms (`LOADING_NOTICE_DELAY`) | vòng quay chỉ người nhìn mới thấy; phim chạy nhanh hơn thì câu đọc chỉ đè tiếng video | trình đọc đọc thừa |
| `fail()` chạy một lần (`isBroken`), đặt `data-error`, ghi `data-label-error` | lỗi đến từ sự kiện `error` và từ `play()` bị từ chối; câu chỉ viết một lần | đọc lỗi hai lần |
| `retry()` bỏ lỗi và đặt `isStale` | video đã hỏng chỉ chọn lại nguồn sau `load()` | bấm lại không thử lại được |
| `hasNoSource()` lúc nối | mọi `<source>` có thể hỏng trước khi JS gắn listener; `currentSrc` để không nhầm với video vừa chèn | lỗi im lặng |
| `onRefused()`: `NotSupportedError` thì `fail()`, lỗi khác thì bỏ câu đang tải, `loading` về `idle` | bị ngắt có chủ ý hoặc bị chặn: nút còn, bấm lại được | nút kẹt |
| `video.muted = true` ở `auto` | video nhân bản từ `<template>` có thể bỏ qua thuộc tính `muted`, và không tự phát được | hộp xem bộ đứng yên |
| Đổi reduced motion: `choose()` giữ lựa chọn `pause`, bỏ `play` | tùy chọn mới thay lần bấm phát cũ, không thay lần khách dừng | video khách đã dừng tự chạy lại |
| Nghe `play`/`pause` gốc ở `auto` | khách dừng bằng menu chuột phải hay phím media. `sync()` ghi `data-state` trước, nên sự kiện trái trạng thái là do khách | cuộn đi rồi về, video tự chạy lại |
| `leave()` đổi `playing` thành `idle` trước khi `pause()` (`auto`) | rời trang không phải khách dừng | quay lại thì video đứng yên |

**Mất so với bản trước PRD-37:** không còn bộ điều khiển gốc làm lối thoát khi có lỗi, không còn tua và toàn màn hình; phần xử lý toàn màn hình trong JS cũng đã bỏ.

### 3.1 Tải sẵn `metadata` cho video bấm để phát (Task.K3)
**Vấn đề:** section video in `preload="none"`, nên chỉ khi bấm trình duyệt mới bắt đầu tải.

**Giải pháp:** chế độ khác `auto` đăng ký `whenNear` một lần (`assets/video-player.js:82`). Qua cổng, `preloadAhead()` (`:85-93`) đặt cờ `isAhead`, gọi `reselectSource()` rồi đặt `preload = 'metadata'`. Cổng (`:25-59`): đã `load`, đã cuộn, phần tử cách tối đa một chiều cao màn hình.

**Bẫy:** cổng có **ba bản chép** (`video-player.js`, `collection-tabs.js`, `shoppable-gallery.js`), **đổi một nơi phải đổi cả ba**. Khác biệt duy nhất về tiết kiệm dữ liệu: bản ở đây và ở `collection-tabs.js` thoát ngay khi `saveData` (`:26`), bản của `shoppable-gallery.js` để hàm `run` tự quyết.

| Không tải sẵn khi | Ở đâu |
|---|---|
| Chế độ `auto` | `:82` |
| `saveData` (giữ `preload` như HTML) | `:26` |
| Chưa `load`, chưa cuộn, hoặc còn xa | `:49`, `:42` |
| Video đã bấm, đã phát hoặc đang hỏng | `:88` (vì `load()` làm mất vị trí) |

`prefers-reduced-motion` không được xét ở đây (khác video của `shoppable-gallery`). 429 không có xử lý riêng: đây là request media, không phải `fetch`.

**Khi khách bấm:** `pressClick()` xóa `isAhead` (`:218`) và `play()` trên chính `<video>` đó; trình duyệt dùng phần đã tải. Sự kiện `play` từ menu gốc cũng xóa cờ (`:197`).

**Khi lỗi:** lúc `isAhead`, `fail()` không đặt `data-error`, không đọc câu nào, chỉ đặt `isStale` (`:166-169`) để lần bấm gọi `load()` lại. Sau khi bấm, lỗi được báo như thường.

- **Cái mất đã chấp nhận:** khoảng 0,5 MB cho khách cuộn tới mà không bấm.
- **Cách khác đã loại:** `preload="auto"` không nhanh hơn rõ `metadata` mà tải 7,3–8,1 MB (desktop), 2,4–2,7 MB (mobile), so với 0,44–0,5 MB (bản thử, 29-12).

| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Bấm tới lúc video chạy, **bản thử** do trình duyệt chèn: desktop 1440 | 421 → 114 ms (trung vị) | 29-12, trang chủ, theme dev, Chrome, 20 Mbps, trễ 40 ms, 5 lượt xen kẽ, dừng 2 s |
| Như trên, mobile 412 px | 716 → 232 ms | 9 Mbps, trễ 80 ms, CPU ×4, chạm |
| Bản thật (AC-TK3-P2) | **CHƯA ĐO** | |

iPhone thật: CHƯA KIỂM (iOS có thể bỏ qua `preload`).

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: tìm con; thiếu `<video>` hoặc `[data-video-toggle]` thì thoát. `click`: trạng thái đầu theo `initialState()` (khách đã phát bằng thanh gốc trước khi JS chạy thì giữ). `auto`: `earlyChoice()` giữ lựa chọn tương tự; `this.choice` còn qua lần gắn lại của cùng phần tử.
- `disconnectedCallback`: `abort()` mọi listener (cả trên `document`, `window`), `observer.disconnect()`, xóa hẹn giờ, `pause()`.
- Theme editor thật: **chưa thử**.
- Trong `<template>`: `look-view.js` phải nhân bản bằng `cloneNode`, không dùng `document.importNode`, không thì WebKit có thể không nâng cấp phần tử lần mở đầu.

## 5. Hành vi auto
Bắt đầu phát khi thấy ≥ 25% (`SEEN_RATIO`), dừng khi khuất hẳn; khoảng giữa giữ nguyên. Khách bấm phát thì tính là đang thấy. Chế độ `click` không dừng khi cuộn khuất hay đổi tab.

## 6. Giới hạn đã biết
- Playwright WebKit dừng video `loop` ở cuối vòng kể cả khi chặn JS (đo ở PRD-23). **CHỜ NGƯỜI trên iPhone:** nếu Safari thật cũng dừng, `onNativePause` cần bỏ qua lần dừng ở `t = 0` (P1).
- WebKit trên Windows bỏ qua `preload="none"`.
- Nợ: bfcache thật, iPhone Safari, theme editor, NVDA/VoiceOver.

## 7. Tự kiểm tra khi sửa
1. Không cuộn, tới `load` + 5 s: 0 request mp4 của video bấm để phát (cuộn tới gần thì có request `metadata`). Bấm nút: focus ở nút; bấm video thứ hai thì video thứ nhất dừng. Tiếng ở chế độ `click`: `video.muted` bằng đúng việc HTML có thuộc tính `muted` (section video: `true` khi `video_sound` tắt, `false` khi bật; `tools/qa/video-sound.cjs off` và `on`: `FAIL=0`). Phát thật trên Safari/iOS: CHƯA KIỂM.
2. Bấm lúc đang tải (`loading`): về `idle`.
3. Dừng giữa chừng, đổi bề ngang qua mốc 48em, phát lại: tiếp từ chỗ cũ.
4. mp4 404: nút còn, đúng một câu lỗi, `data-error` có trên `<video-player>`.
5. `auto` + reduced motion: không tự phát; dừng tay rồi cuộn đi, về: vẫn dừng.
6. Trang không có section video và không có lưới bộ đồ có video: 0 request `video-player.js`. Lưới có video nạp sẵn file này khi tới gần ([shoppable-gallery-js.md](shoppable-gallery-js.md) mục 2.4).
7. Hồi quy trên cửa hàng (29-12, Chrome, 1958d50a so bản mới): `tools/qa/video-player.cjs` 38 ok, 1 FAIL giống nhau ở cả hai; `video-player-auto.cjs` (1440, 375) 0 FAIL. CHƯA KIỂM: `n2js-early-click`; `n4-first-loading`, `n6*` chưa chứng minh được là FAIL được.
8. Tải sẵn: `node tools/qa/preload-near.cjs chromium video-gate,video-break,video-fail,video-life`: FAIL=0.

Đã đạt ở PRD-37 (trang tĩnh, Chromium, Firefox, WebKit): 06-N1, N2, N3, A1; 06-P1 Chromium và Firefox.

Cập nhật tài liệu này khi: đổi thuộc tính `data-*`, trạng thái, sự kiện, ngưỡng 25% / 500 ms, cổng "gần", thêm nơi dùng, hoặc gộp logic với `slide-video.js`.
