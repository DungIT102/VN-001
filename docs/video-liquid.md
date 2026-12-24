# video.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/video.liquid`, `snippets/video-source.liquid`
Liên quan: [video-player-js.md](video-player-js.md) · [header-text-liquid.md](header-text-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [impact-map.md](impact-map.md) · Kế hoạch `docs/plans/home-h1c.md`

Section video lớn cho trang chủ (PRD-23): một video do Shopify lưu, có ảnh bìa và nút phát, hoặc tự phát không tiếng. Trách nhiệm: chọn nguồn, in markup và CSS của mọi trạng thái; hành vi nằm ở `video-player.js`. Viết tay. Commit `2240a19`.

## 0. Tóm tắt và trước khi sửa tay
| Mục | Giá trị |
|---|---|
| Đơn vị | section + static block `header-text` (id `heading`) + snippet `video-source` |
| Nơi dùng | thêm được ở mọi trang, trừ group header, footer, `custom.overlay` |
| JS | `assets/video-player.js`, `<script defer>`, chỉ in khi có video |
| Ngân sách | CSS 3.833 B min, trần chốt lại 3.850 B (lead, task mục 7; trần đầu 2.200 B) |

- Nguồn sự thật: code + `docs/tasks/home-h1c.md` (mục 7 thắng khi khác kế hoạch). Không có generator.
- **Bẫy:** `data-mode`, `data-video-cover`, `data-video-toggle`, `data-video-status`, `data-label-*` là hợp đồng với JS. Đổi một bên thì không có lỗi nào báo.
- Theme không hỗ trợ YouTube/Vimeo, không in `<track>`. Phụ đề chỉ có khi đã in sẵn trên hình.

## 1. Vì sao viết như vậy
**Đơn vị.** Kế hoạch chốt section riêng, dùng `<video controls>` gốc.

| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| `<video controls>` gốc + nút phát lớn (chọn) | bàn phím, tua, toàn màn hình do trình duyệt lo; tắt JS vẫn xem được | thanh điều khiển mỗi trình duyệt một kiểu | Có: a11y, ít JS |
| Tự làm nút dừng, âm lượng | giống video mẫu | nhiều JS, tự làm lại trợ năng, thiếu tua và phụ đề | Không |

### 1.1 Ảnh bìa là `<img>`, không phải `poster`
**Vấn đề.** `poster` không có `srcset`, nên máy nào cũng tải ảnh to như nhau, và đây là ảnh LCP (ảnh lớn nhất lúc tải). Ẩn cả ảnh bằng `hidden` thì ảnh LCP phải chờ JS.
**Giải pháp.** `<img>` trong `<picture>` luôn hiện, nằm DƯỚI `<video>`. JS đặt trạng thái, CSS ẩn video ở `idle`, `loading`.
**Được:** ảnh có `srcset`, tải một lần, JS hỏng vẫn thấy ảnh. **Mất:** `<video>` chưa tải phải trong suốt (mục 1.2). Không dùng `video_tag` vì nó tự in `poster`.

### 1.2 `poster` là GIF trong suốt 1×1
**Vấn đề.** `<video controls preload="none">` không có `poster` là **khối xám đặc trên Chromium**, che ảnh bìa tới khi JS chạy (lessons C12).
**Giải pháp.** `poster="data:image/gif;base64,…"`, không gây request nào. **Bẫy: đừng "dọn" dòng này, cũng đừng đưa ảnh bìa vào đó.**

### 1.3 Nút in sẵn `hidden`
Không có JS thì nút bấm không làm gì. Máy chủ in `hidden`, JS bỏ đi. Nút nằm `absolute` nên hiện ra không gây layout shift. **Mất:** thanh gốc thoáng hiện trước khi JS chạy (đã chấp nhận).

### 1.4 Vòng focus vẽ quanh cả khung
Nút phủ kín khung, đĩa tròn ở giữa. Firefox không cuộn khi nút đã ló một phần, nên đĩa có thể ngoài màn hình và khách không thấy focus (lessons A8). Vì vậy `.s-video__player:has(> … :focus-visible)::after` vẽ viền hai màu quanh khung; đĩa vẫn có vòng riêng. **Mất:** thêm CSS.

### 1.5 `sizes` 110vw trên điện thoại
Khung vuông, ảnh bìa ngang: `object-fit: cover` phải lấp chiều cao và cắt hai bên, nên cần ảnh rộng hơn khung (lessons C11). Khi `shape` khác `original` và tỉ lệ ảnh > 1,1 thì `sizes` điện thoại là `110vw`, còn lại `75vw`. **Mất:** vẫn chưa đủ nét tuyệt đối (ghi nhận: máy tính bảng 0,80 số pixel cần ở DPR 1), đổi lấy file nhẹ. Lead chốt: LCP vượt 2,5 s so với mốc thì về `75vw`.

## 2. Setting (hiệu lực Ngay)
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) |
|---|---|---|
| `video` · video | video chính | **trống** |
| `mobile_video` · video | video dưới 48em | **trống** (dùng video chính; chỉ có ô này thì nó làm video chính) |
| `image` · image_picker | ảnh bìa mọi cỡ | **trống** (ảnh xem trước của video từng cỡ) |
| `description` · text | tên video cho trình đọc màn hình | **trống** (dùng alt của video) |
| `playback` · select | cách phát | **click**, auto |
| `width` · select | rộng | **full**, page |
| `shape` · select | dáng khung | original, **wide** (5:2 từ 48em, 1:1 dưới), square |
| `color_scheme` | màu section, đĩa, chữ | **scheme-1** |

Tiêu đề: block `heading`, preset để trống nên không in.

### Cho chủ shop
- **Điện thoại:** tải thêm bản 720p vào **Video for phones**. Shopify chỉ cấp một mp4 đúng cỡ bạn tải lên, theme không tạo được bản nhỏ.
- **Mô tả:** nhập **Video description** để nút phát có tên riêng. Trống cả mô tả lẫn alt thì nhiều video trên một trang đều tên "Play video".
- **Video có lời:** dùng bản đã in phụ đề trên hình. Wide cắt trên dưới (máy tính) và hai bên (điện thoại), có thể mất phụ đề; Original giữ nhiều hình nhất.
- **Square trên máy tính trông rộng hơn** vì chiều cao khung bị giới hạn `80svh`.

## 3. Cấu trúc HTML
```
div.s-video.color-<scheme>[--page][--square|--original]
  [div.s-video__heading > header-text]
  video-player.s-video__player[data-mode="click|auto"]
    [picture.s-video__picture > source + img.s-video__image[alt=""]]
    video.s-video__media[controls playsinline preload="none" aria-label] > source…
    click: button.s-video__cover[hidden][aria-label] > span.s-video__icon
           span.visually-hidden[role="status"]
    auto:  button.s-video__toggle[hidden][aria-label]
```
- Thẻ `<button>` thật: Enter và Space có sẵn.
- `alt=""`: ảnh bìa là trang trí, tên nằm ở nút và `aria-label` của video.
- `role="status"` in rỗng từ lúc tải để trình đọc màn hình đọc được chữ JS ghi sau.

### 3.1 `video-source`
| Tham số | Kiểu | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `video` | video | không | trống thì không in gì |
| `max_short_side` | number | có | trần cạnh ngắn (px) |

Đầu ra: một URL mp4, bản lớn nhất ≤ trần; không bản nào vừa thì bản nhỏ nhất. Nơi gọi: chỉ `sections/video.liquid` (1080 và 720). Gọi bằng `capture` rồi `strip`. `_slide-video` có logic tương tự, chưa dùng chung (nợ refactor).

## 4. CSS
| Tầng | Có gì |
|---|---|
| 1, 2 | token `--stf-space-*`, `--stf-size-*`, `.visually-hidden`, `body-md` |
| 4 | khung, lớp xếp chồng, trạng thái theo `data-state`, focus, khung chờ, `forced-colors` |
| 5 | chỉ khi `original` và có video: `--stf-s-video-ratio`, `--stf-s-video-phone-ratio` (tối thiểu 0,8), neo `#shopify-section-<id>` |

Đặt cho block con: `--stf-parent-align: center` (`header-text` đọc).
- **Bẫy:** khung có `aspect-ratio` + `max-height` phải kèm `width: 100%`.
- **Bẫy:** `:fullscreen` cần `object-fit: contain`, nếu không `cover` cắt hình.
- **Bẫy:** đừng thêm `transition` cho `visibility`: focus chuyển vào video ngay sau khi nó hiện.

## 5. JavaScript
Xem [video-player-js.md](video-player-js.md). CSS viết sẵn mọi trạng thái, JS chỉ đổi trạng thái.

## 6. Khả năng truy cập
| Điểm | Kết quả ghi nhận (task mục 7) |
|---|---|
| Tên | nút: `video.play` / `play_described` / `pause` / `pause_described`; video: mô tả hoặc `video.label` |
| Vùng bấm | đĩa `--stf-size-64`, nút dừng `--stf-size-44` |
| Tương phản biểu tượng/đĩa | thấp nhất 6,16:1, hover 4,27:1 (mọi bảng màu) |
| axe | 0 ở các trạng thái đã đo (a11y-auditor) |
| Reduced motion | auto không tự phát; vòng quay loading dừng nhờ `base.css` |

## 7. Hiệu năng
- Trước khi bấm (chế độ click): 0 request mp4 (`preload="none"`).
- Ảnh bìa theo `image-loading`: section 1 `eager` + `high`; 2, 3 và editor `eager`; từ 4 `lazy`.
- LCP và điểm Lighthouse: chưa ghi (đang đo ở Task.06).

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Không video, trang thật | không in gì, kể cả tiêu đề |
| Không video, editor | khung chờ + `video.editor_empty` |
| Không ảnh bìa và video không có ảnh xem trước | không có `<picture>` (đọc từ code, chưa thử) |
| mp4 hỏng hoặc bị chặn | click: thanh gốc; auto: ẩn nút |

## 9. Phạm vi ảnh hưởng
Gọi `icon` (`play`, `pause`), `image-loading`, `video-source`, block `header-text`; khóa `video.*` ở hai file locale. Xem [impact-map.md](impact-map.md) nhóm PRD-23.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. `/?view=qa-home-h1c` (`v1` click; `v2` page + original + video điện thoại; `v3` auto; `v4` không video; `v5` square, ảnh riêng): `v4` in 0 phần tử; `v5` ở 1440×900 cao 720 px (±1); `v1` ở 375 px là khung vuông.
3. Tải trang, không chạm: 0 request mp4 của `v1`, CLS ≤ 0,01.
4. Chặn `video-player.js`: thấy ảnh bìa (không phải khối xám) và thanh gốc.
5. Firefox 1440×900, Tab và Shift+Tab: luôn thấy vòng focus.
6. Fixture Beside `/?view=qa-home-h1c-beside` thuộc [featured-collections-liquid.md](featured-collections-liquid.md).
7. Đổi hành vi thì chạy `tools/qa/video-player.cjs` và `video-player-auto.cjs` (lệnh ở [video-player-js.md](video-player-js.md) mục 7).

Nợ kiểm (task mục 7): iPhone Safari thật (video tự phát có lặp không, toàn màn hình, tiết kiệm pin), theme editor, NVDA/VoiceOver (câu đang tải, video hỏng), Back từ bfcache thật, CLS và axe lúc phát trên Firefox/WebKit, phát video khi tắt JS trên WebKit.

Cập nhật tài liệu này khi: đổi setting, markup hợp đồng với JS, dáng khung, `sizes`, hoặc `video-source` có thêm nơi gọi.

## Câu hỏi mở
- Ghi số LCP sau Task.06; nếu vượt ngưỡng thì xét lại `110vw` (lead).
