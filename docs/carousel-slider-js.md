# carousel-slider.js — lý do, giải pháp, ưu nhược điểm

File: `assets/carousel-slider.js`
Liên quan: [carousel-liquid.md](carousel-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/carousel.md` §7 · báo cáo `docs/reports/carousel.md`

Custom element `<carousel-slider>` điều khiển track `scroll-snap` do [carousel-liquid.md](carousel-liquid.md) render: nút trước/sau, chấm, phím mũi tên, autoplay và vùng status. Viết tay, ES module, không build. Nạp bằng `<script type="module">` do snippet chèn, chỉ khi `count > 1`; module chạy một lần dù có n instance.

## 0. Trước khi sửa tay
- Nguồn sự thật: code. Không generator. Phần đầu file ghi "hooks" cho nơi gọi: `this.go(index, behavior)`, `this.index`, `this.slides`, `this.signal`.
- Class, `data-*` mà JS đọc (đổi là gãy không báo lỗi): `.carousel__track`, `.carousel__slide`, `.carousel__dot`, `.carousel__prev`, `.carousel__next`, `.carousel__pause`, `[data-carousel-status]`, `data-autoplay`, `data-interval`, `data-label-slide`, `data-label-pause`, `data-label-play`.
- **Lệch kế hoạch:** §7 nói editor lọc theo `data-block-id`; code thật dùng `slide.contains(event.target)` và `this.contains(event.target)`. Tin code.

## 1. Vì sao custom element, không ủy quyền `document`
**Vấn đề.** Mỗi carousel có trạng thái riêng: timer, slide hiện tại, observer, cờ dừng. Ủy quyền một listener trên `document` (như [overlay-dialog-js.md](overlay-dialog-js.md)) phải tự gắn trạng thái vào từng node.
**Giải pháp.** Custom element; trạng thái là thuộc tính của instance; `connectedCallback` dựng, `disconnectedCallback` dọn. Lead quyết (Biên bản §0).
**Ưu.** Instance độc lập; theme editor thay markup thì connect/disconnect tự chạy. **Nhược.** Phải dọn kỹ (mục 7); mọi instance nghe `shopify:block:select` trên `document`.
**Cách khác.** Ủy quyền document: loại vì trạng thái theo instance.

## 2. Thuộc tính và sự kiện
| Thuộc tính trên root | Đọc khi | Ý nghĩa |
|---|---|---|
| `data-autoplay` | connect | Bật autoplay |
| `data-interval` | mỗi `sync()` | ms; `parseInt` rỗng/NaN → 5000 |
| `data-label-pause` / `data-label-play` | `sync()` | `aria-label` nút tạm dừng |
| `data-label-slide` | `show()` | Mẫu "[i] of N"; thay `[i]` bằng số slide |
| `data-carousel-follow` | connect | PRD-17a: carousel trong `<dialog>` nghe `overlay:open` trên `this.closest('dialog')` và nhảy tới slide của carousel nguồn (mục 12) |

Không phát custom event công khai. Nhận thêm (PRD-17a): `overlay:open` (chỉ khi có `data-carousel-follow`). Nhận: `click`, `keydown`, `pointerdown/wheel/touchstart` (track), `focusin/out`, `pointerenter/leave`, `visibilitychange`, `change` của `prefers-reduced-motion` và `(min-width: 48em)`, `shopify:block:select`, `shopify:section:select/deselect`, `shopify:block:deselect`.

Nếu `track` không có hoặc `< 2` slide: `connectedCallback` thoát sớm (không nghe gì).

## 3. Trục và IntersectionObserver
- `readAxis()` đọc `getComputedStyle(track).scrollSnapType` (bắt đầu `y` → dọc) và `direction` (rtl) **khi connect và khi media 48em đổi**. CSS quyết định trục, JS đi theo; không lặp breakpoint trong JS.
- Slide hiện tại: `IntersectionObserver` (root = track, `threshold: 0.6`); callback **không đọc layout**. Slide chiếm ≥ 60% → `show(i, true)` (cập nhật chấm).
- **Cờ `goal`/`until`:** khi `go()` cuộn mượt, các slide lướt qua dọc đường không được coi là "đang hiện". `go()` đặt `goal` (đích) và `until = now + 1000` (chỉ khi smooth và đích khác chấm hiện tại); observer bỏ qua slide khác `goal` cho tới khi đích hiện hoặc hết 1 s. **Đổi 2026-12-14 (PRD-17a, J1):** cửa sổ chờ `until` nay áp cho MỌI lần chuyển sang slide khác (kể cả `instant`, trước đây chỉ `smooth`) và observer KHÔNG xóa `until` khi tới đích: trong 1 s chỉ slide `goal` được tính, slide khác (kể cả báo cũ trước khi `go()` chạy) bị bỏ. Lý do (chú thích code): observer có thể còn báo slide cũ sau cú nhảy `instant` khi dialog vừa hiện (race IO). Đo: race 0/40 (T03, Chromium và Firefox). `pointerdown/wheel/touchstart` trên track đặt `until = 0` (người dùng giành lại, theo nơi họ dừng). Cơ chế `until = 0` này xuất hiện sau P1 "chấm kẹt sau vuốt" (hồi quy T04, báo cáo).

## 4. `go(index, behavior, isAuto)` và phím
- Lặp vòng: `((index % count) + count) % count`.
- `behavior` mặc định `smooth`, hoặc `instant` khi reduced-motion.
- Chỉ đọc layout ở đây: `slide.offsetTop/Left − track.offsetTop/Left` (offsetParent là `.carousel`, không phải track). RTL ngang: trừ `scrollWidth − clientWidth`. Sau đó `track.scrollTo({ top|left, behavior })`.
- Phím trên root (`keydown`): ngang ← →, dọc ↑ ↓; RTL ngang đảo chiều; bỏ qua khi có Alt/Ctrl/Meta/Shift hoặc đích là `input, textarea, select, [contenteditable]`. `preventDefault()` khi khớp phím.

## 5. Autoplay: cờ → trạng thái
`this.f` gồm 7 cờ; **bất kỳ cờ nào bật = tạm dừng timer**.
| Cờ | Bật khi | Tắt khi |
|---|---|---|
| `user` | Bấm nút Pause | Bấm Play |
| `still` | Reduced-motion hoặc `Shopify.designMode` (editor) | Đổi media; **Play xóa** |
| `hover` | `pointerenter` chuột (chỉ `pointerType === 'mouse'`) | `pointerleave` |
| `focus` | `focusin` | `focusout` sang ngoài carousel |
| `off` | Carousel ra khỏi viewport (IntersectionObserver trên root) | Vào lại |
| `hid` | `document.hidden` | `visibilitychange` |
| `sel` | Chọn block/section trong editor | `deselect` |

Kết quả `sync()`: `shown = user || still`; `isRunning = !(mọi cờ)`.
| Đầu ra | Giá trị |
|---|---|
| `data-paused` trên root | Có khi `shown` (hiện icon Play) |
| `aria-label` nút pause | `data-label-play` khi `shown`, ngược lại `data-label-pause` |
| `aria-live` của track | `off` khi `isRunning`, `polite` khi không |
| Timer | `setTimeout(go(index+1, '', true) rồi sync())`, đặt lại mỗi `sync()` |

Người dùng bấm Play (kể cả khi focus trong carousel) thì xóa `still/hover/focus/sel` để chạy ngay; chúng bật lại ở lần vào kế (Biên bản (5)). `handleEvent` là một hàm xử lý chung cho mọi sự kiện autoplay (giảm số closure; listener gắn bằng `on(el, type, this)`).

## 6. Status "x of y"
`show(index, isAuto)` ghi `data-label-slide` (thay `[i]`) vào `[data-carousel-status]` khi: không phải lần đầu **và** (do người dùng **hoặc** autoplay đang không chạy) **và** chữ khác chữ cũ. Không ghi khi tự chạy (WCAG 2.2.2, không làm ồn). Người dùng chuyển (`!isAuto`) → `sync()` ngay để cờ cập nhật. Lý do tồn tại: `aria-live` trên track không đọc khi Next vì DOM không đổi (a11y-auditor T04, người dùng "Ok").

## 7. Theme editor
- `shopify:block:select`: **mọi** carousel nghe trên `document`; chỉ xử lý nếu `this.contains(event.target)`; nhảy `go(i, 'instant')` tới slide chứa block; đặt `sel`.
- `shopify:section:select`: `sel = event.target.contains(this)`.
- `deselect` (section hoặc block) chỉ tác dụng nếu liên quan carousel này; xóa `sel`.
- `Shopify.designMode` → `still` (không tự chạy trong editor).
- Mới kiểm bằng mô phỏng; **editor thật chưa kiểm**, nợ ở PRD-03.

## 8. Dọn vòng đời
`disconnectedCallback`: `clearTimeout(timer)`, `abort.abort()` (gỡ mọi listener, kể cả trên `document` và `matchMedia`), `disconnect()` hai observer, đặt về `null`. Đo: mô phỏng Section Rendering, số listener 78 → 78 sau thay markup (T04-N4). Connect lại chạy đúng vì `connectedCallback` dựng lại từ đầu. **Bẫy:** `customElements.get('carousel-slider')` bảo vệ khỏi định nghĩa hai lần nếu module nạp lại.

## 9. Byte và cách kiểm
| Đo | Giá trị |
|---|---|
| Raw (`wc -c`, 2026-11-29) | 8338 B; 2026-12-14: 9499 B |
| Minified (báo cáo) | 4748 B |
| gzip minified (báo cáo) | 1916 B trước PRD-17a; **2.050 B** sau (`docs/reports/main-product.md`) |
| gzip của file raw (đo bằng `gzip -c` rồi đếm byte) | 2809 B; 2026-12-14: 3173 B |
Trần kế hoạch 1843 B gzip là **trần mềm**; người dùng cho phép vượt tới ~20% (≈ 2.2 KB) nếu phần vượt là chức năng đã chốt. Tổng JS theme ≈ 3 KB / 16 KB. Hiệu năng: connect ≤ 5.3 ms CPU (4× throttle), 1 request cho 7 instance, home 0 request carousel.
Kiểm lại: dùng `tools/qa/` (`carousel-behavior`, `carousel-matrix`, `carousel-autoplay`, `carousel-longtask`, `minify-stylesheet`).

## 10. Hành vi đã biết (P2 trong báo cáo, chưa sửa)
- Vuốt khi đang tự chạy không đặt lại timer và không ghi status (chạm thường làm track nhận focus → dừng).
- Chạm vào carousel trên điện thoại dừng autoplay tới khi chạm ra ngoài (đúng 2.2.2).
- Chấm có thể lệch nếu script khác ghi đè cuộn mượt giữa chừng; `scrollend` chưa dùng.
- Status "x of y" trùng chuỗi tên group của slide: chưa nghe thử bằng trình đọc.
- Safari: Tab bỏ qua link trong slide (cần Option+Tab).
- Chế độ dọc: focus vào link trong slide ẩn làm trình duyệt tự cuộn track (rủi ro kế hoạch §12); IntersectionObserver cập nhật chấm.
- NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 11. Tự kiểm tra khi sửa
1. Carousel 3 slide: bấm Next ba lần → quay về slide 1; chấm có `aria-current="true"` đúng slide.
2. 1440 px, `end`: ↓ chuyển slide, ← không làm gì; 375 px: ← → chuyển.
3. Autoplay: đổi slide sau 5 s (`data-interval="5000"`); rê chuột vào → dừng; ra → chạy.
4. Bấm Pause → `data-paused` có, nhãn nút `Play`, track `aria-live="polite"`, slide không tự đổi trong 15 s.
5. Reduced-motion bật → không tự chạy, `go()` dùng `instant`.
6. Khi tự chạy, `[data-carousel-status]` rỗng/không đổi trong 15 s; khi dừng bấm Next → ghi "2 of 3".
7. Thay `outerHTML` section 3 lần: số listener không tăng (78 → 78).
8. `gzip` minified ≤ ~2.2 KB (hiện 2.050 B); tổng JS theme ≤ 16 KB.
9. (PRD-17a) Trang sản phẩm ≥ 5 ảnh, 1440: chọn slide 4, bấm Zoom → carousel dialog ở ảnh 4 (không về 1, không nhảy sau 1 s); lặp 40 lần: 0 lần sai. Sản phẩm có video ở vị trí 2: slide dialog khớp theo `data-media-id`. Đóng bằng Esc → focus về nút Zoom.

## 12. Chế độ follow (hợp đồng J1, PRD-17a, 2026-12-14)
**Vấn đề.** Zoom mở dialog chứa carousel thứ hai; nếu không làm gì, dialog luôn mở ở ảnh 1 dù khách đang xem ảnh 5.
**Giải pháp.** Root có `data-carousel-follow` (snippet in khi `follow: true`, [carousel-liquid.md](carousel-liquid.md)). `connectedCallback` gắn `overlay:open` trên `this.closest('dialog')`; handler gọi `followSource()`:
```js
const opener = document.querySelector(`[commandfor="${CSS.escape(this.closest('dialog').id)}"]`);
const source = opener?.parentElement.querySelector('carousel-slider');
const id = source?.slides?.[source.index]?.dataset.mediaId;
this.go(Math.max(this.slides.findIndex((slide) => slide.dataset.mediaId === id), 0), 'instant');
```
| Điều kiện hợp đồng | Nếu vi phạm |
|---|---|
| Nguồn = phần tử `[commandfor=<dialog id>]` ĐẦU TIÊN theo thứ tự DOM (nút zoom phải đứng trước nút đóng trong dialog; thêm `[command=show-modal]` vượt trần byte) | lấy nhầm nút đóng, nguồn rỗng → slide 0 |
| Carousel nguồn là ANH EM của nút mở (cùng cha `.product-media__frame`) | `parentElement.querySelector` không thấy → slide 0. Bọc nút zoom hay tách khỏi carousel là gãy follow |
| Slide hai carousel cùng `data-media-id` | không khớp → slide 0 (không lỗi) |
| Đọc hook công khai `index` và `slides[].dataset.mediaId` của nguồn | đổi tên hook là gãy |
Khớp theo `data-media-id`, KHÔNG theo số thứ tự, vì carousel nguồn có thể chứa video mà carousel zoom không có (chỉ số lệch). Không khớp thì về slide 0. `overlay:open` do `overlay-dialog.js` phát cả đường lệnh HTML gốc lẫn fallback, đã khử trùng ([overlay-dialog-js.md](overlay-dialog-js.md)).
**Ưu.** Không custom event mới, không file mới, thêm ~130 B gzip (1.916 → 2.050). **Nhược.** Coupling ngầm với DOM của nơi gọi (bảng trên); carousel `follow` đặt ngoài `<dialog>` thì không gắn gì (helper `on` bỏ qua phần tử null) nên follow im lặng không chạy.
**Cách khác (kế hoạch §5–7).** Chỉ dựa Liquid/CSS: loại vì không biết slide đang xem. Kế hoạch cho phép ≤ +150 B gzip khi Liquid/CSS không đủ.

Cập nhật tài liệu này khi: đổi cờ autoplay, đổi hợp đồng follow (mục 12), thêm sự kiện, đổi tên class/`data-*`, hoặc kiểm editor thật (PRD-03) cho kết quả khác.

## Câu hỏi mở
- Kết quả editor thật (`shopify:block:select`) — chờ PRD-03.
- Trùng chuỗi status với tên group slide có gây đọc đôi không — chờ NVDA/VoiceOver.
- (PRD-17a) Lý do `followSource()` tìm nguồn bằng anh em của nút mở (`parentElement.querySelector`) thay vì `data-*` trỏ id nguồn: kế hoạch ghi hợp đồng nhưng không ghi phương án khác. Cần hỏi lead/js-builder.
