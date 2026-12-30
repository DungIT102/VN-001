# carousel-slider.js — lý do, giải pháp, ưu nhược điểm

File: `assets/carousel-slider.js`
Liên quan: [carousel-liquid.md](carousel-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/carousel.md` §7 · báo cáo `docs/reports/carousel.md`

Custom element `<carousel-slider>` điều khiển track `scroll-snap` do [carousel-liquid.md](carousel-liquid.md) render: nút trước/sau, chấm, phím mũi tên, con lăn chuột ở track dọc (mục 17), autoplay và vùng status. Viết tay, ES module, không build. Nạp bằng `<script type="module">` do snippet chèn, chỉ khi `count > 1`; module chạy một lần dù có n instance.

## 0. Trước khi sửa tay
- Nguồn sự thật: code. Không generator. Phần đầu file ghi "hooks" cho nơi gọi: `this.go(index, behavior)`, `this.index`, `this.slides`, `this.signal`.
- Class, `data-*` mà JS đọc (đổi là gãy không báo lỗi): `.carousel__track`, `.carousel__slide`, `.carousel__dot`, `.carousel__prev`, `.carousel__next`, `.carousel__pause`, `[data-carousel-status]`, `data-autoplay`, `data-interval`, `data-label-slide`, `data-label-pause`, `data-label-play`; từ PRD-19a thêm `[data-carousel-counter]`, `data-static-wide`.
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
| `data-static-wide` | connect, đổi media 48em, `go()`, phím | PRD-19a: từ 48em là danh sách tĩnh (mục 15) |
| `[data-carousel-counter]` (phần tử con) | `show()` | ghi "i/N" (mục 15) |
| `data-carousel-follow` | connect | PRD-17a: carousel trong `<dialog>` nghe `overlay:open` trên `this.closest('dialog')` và nhảy tới slide ứng với nút đã mở (mục 12) |
| `data-glide` | mỗi `go()` (`hasAttribute`) | FIX-25: mỗi bước trượt đúng một khung bằng CSS keyframes (mục 13). Liquid in khi tham số `glide: true` và có điều khiển |
| `data-progress` | mỗi `sync()` (`hasAttribute`), connect | PRD-11c: bật thanh tiến độ ở dot hiện tại. Liquid in khi `controls_style: 'minimal'` có autoplay (mục 14). JS ghi `--stf-carousel-interval` (ms) và `data-running` chỉ khi có thuộc tính này |

Không phát custom event công khai. Nhận thêm (PRD-17a): `overlay:open` (chỉ khi có `data-carousel-follow`). Nhận thêm (FIX-25): `animationend`, `animationcancel` (bubble từ slide lên root), `change` của `prefers-reduced-motion` (gọi `endSlide()`). Nhận: `click`, `keydown`, `pointerdown/wheel/touchstart` (track; `wheel` ở track dọc không passive, mục 17), `focusin/out`, `pointerenter/leave`, `visibilitychange`, `change` của `prefers-reduced-motion` và `(min-width: 48em)`, `shopify:block:select`, `shopify:section:select/deselect`, `shopify:block:deselect`.

Nếu `track` không có hoặc `< 2` slide: `connectedCallback` thoát sớm (không nghe gì).

FIX-38, FIX-57, FIX-66: JS còn ghi `inert` lên slide khuất chứa `iframe`, `<video controls>` hoặc `<product-model>`, và dừng trình phát (mục 16).

## 3. Trục và IntersectionObserver
- `readAxis()` đọc `getComputedStyle(track).scrollSnapType` (bắt đầu `y` → dọc) và `direction` (rtl) **khi connect và khi media 48em đổi**. CSS quyết định trục, JS đi theo; không lặp breakpoint trong JS.
- Slide hiện tại: `IntersectionObserver` (root = track, `threshold: SHOWN_STEPS` = `[0.22, 0.36, 0.6]`); callback **không đọc layout**. `show(i, true)` khi thấy ≥ 60% slide, **hoặc** phần thấy được chiếm ≥ 60% diện tích khung (slide cao hơn khung, mục 18).
- **Cờ `goal`/`until`:** khi `go()` cuộn mượt, các slide lướt qua dọc đường không được coi là "đang hiện". `go()` đặt `goal` (đích) và `until = now + 1000` (chỉ khi smooth và đích khác chấm hiện tại); observer bỏ qua slide khác `goal` cho tới khi đích hiện hoặc hết 1 s. **Đổi 2026-12-14 (PRD-17a, J1):** cửa sổ chờ `until` nay áp cho MỌI lần chuyển sang slide khác (kể cả `instant`, trước đây chỉ `smooth`) và observer KHÔNG xóa `until` khi tới đích: trong 1 s chỉ slide `goal` được tính, slide khác (kể cả báo cũ trước khi `go()` chạy) bị bỏ. Lý do (chú thích code): observer có thể còn báo slide cũ sau cú nhảy `instant` khi dialog vừa hiện (race IO). Đo: race 0/40 (T03, Chromium và Firefox). `pointerdown/touchstart` trên track, và `wheel` khi track KHÔNG ở chế độ đổi slide bằng con lăn, gọi `yieldToUser()` đặt `until = 0` (người dùng giành lại, theo nơi họ dừng). Cơ chế `until = 0` này xuất hiện sau P1 "chấm kẹt sau vuốt" (hồi quy T04, báo cáo). **FIX-38:** nếu khách ngắt khi cửa sổ còn hiệu lực thì observer được theo dõi lại trước khi đặt `until = 0` (mục 16.2).

## 4. `go(index, behavior, isAuto)` và phím
Từ PRD-37 vòng 5 chữ ký là `go(index, behavior, isAuto, isAtEnd)`: `isAtEnd` dừng ở cuối slide cao (mục 18). Mũi tên trên track dọc đọc hết slide cao rồi mới đổi (mục 18).
- Lặp vòng: `((index % count) + count) % count`.
- `behavior` mặc định `smooth`, hoặc `instant` khi reduced-motion.
- Chỉ đọc layout ở đây. **Đổi ở FIX-25 (lead, 2026-12-17):** công thức điểm cuộn mới = chênh lệch rect + cuộn hiện tại: `left = track.scrollLeft + slideBox.left − trackBox.left` (và `top` tương tự với `scrollTop`). Công thức cũ (`offsetLeft` trừ `offsetLeft`, RTL trừ `scrollWidth − clientWidth`) hiện sai slide ở RTL (đo gallery sản phẩm 1440: lệch > 5.000 px; lỗi có sẵn). Công thức mới đúng ở LTR lẫn RTL vì rect đã gồm cả dấu của offset (Chromium báo `offsetLeft` âm ở RTL). LTR cho kết quả như cũ. Áp cho MỌI carousel, không chỉ glide. Sau đó `track.scrollTo({ top|left, behavior })`.
- Khi `data-glide`, không có `behavior` truyền vào, không reduced-motion và `goal !== from`: nhánh glide (mục 13) dùng `behavior: 'instant'`.
- **Qua 48em (FIX-25):** handler `change` của `(min-width: 48em)` nay gọi `endSlide()` → `readAxis()` → `go(this.index, 'instant')` (từ FIX-57 là `go(this.usedPlayerIndex() ?? this.index, 'instant')`, mục 16.6): căn lại slide hiện tại sau khi trục đổi (trước đó chỉ `readAxis()`, mọi carousel). `endSlide()` phải chạy TRƯỚC `readAxis()`: khi snap đang tắt, `scroll-snap-type` đọc ra `none` nên trục sẽ bị đọc sai.
- Phím trên root (`keydown`): ngang ← →, dọc ↑ ↓; RTL ngang đảo chiều; bỏ qua khi có Alt/Ctrl/Meta. Track dọc, đích nằm trong track và phím là `PageUp`, `PageDown`, `Home`, `End` hoặc Space (`SCROLL_KEYS`, PRD-37): gọi `yieldToUser()` rồi để trình duyệt tự cuộn (kiểm trước Shift vì Shift+Space cũng cuộn). Sau đó bỏ qua khi có Shift hoặc đích là `input, textarea, select, video, [contenteditable]` (`video` thêm ở FIX-57). `preventDefault()` khi khớp phím mũi tên.

## 5. Autoplay: cờ → trạng thái
`this.f` gồm 8 cờ; **bất kỳ cờ nào bật = tạm dừng timer**.
| Cờ | Bật khi | Tắt khi |
|---|---|---|
| `read` | Khách tự cuộn trong slide cao hơn khung, track dọc (mục 18) | Đổi slide, **Play xóa**, đổi qua 48em |
| `user` | Bấm nút Pause | Bấm Play |
| `still` | Reduced-motion hoặc `Shopify.designMode` (editor) | Đổi media; **Play xóa** |
| `hover` | `pointerenter` chuột (chỉ `pointerType === 'mouse'`) | `pointerleave` |
| `focus` | `focusin` (có `data-progress` và ≥ 48em: chỉ khi phần tử `:focus-visible`, mục 14) | `focusout` sang ngoài carousel |
| `off` | Carousel ra khỏi viewport (IntersectionObserver trên root) | Vào lại |
| `hid` | `document.hidden` | `visibilitychange` |
| `sel` | Chọn block/section trong editor | `deselect` |

Kết quả `sync()`: `shown = user || still || read` (nên `read` hiện như đã bấm Pause); `isRunning = !(mọi cờ)`.
| Đầu ra | Giá trị |
|---|---|
| `data-paused` trên root | Có khi `shown` (hiện icon Play) |
| `data-running` trên root | PRD-11c, chỉ khi có `data-progress`: có khi `isRunning` (mục 14) |
| `aria-label` nút pause | `data-label-play` khi `shown`, ngược lại `data-label-pause` |
| `aria-live` của track | `off` khi `isRunning`, `polite` khi không |
| Timer | `setTimeout(go(index+1, '', true) rồi sync())`; không `data-progress` thì đặt lại đủ `interval` mỗi `sync()`; chế độ progress giữ thời gian còn lại (mục 14) |

Người dùng bấm Play (kể cả khi focus trong carousel) thì xóa `still/hover/focus/sel` để chạy ngay; chúng bật lại ở lần vào kế (Biên bản (5)). `handleEvent` là một hàm xử lý chung cho mọi sự kiện autoplay (giảm số closure; listener gắn bằng `on(el, type, this)`).

## 6. Status "x of y"
`show(index, isAuto)` ghi `data-label-slide` (thay `[i]`) vào `[data-carousel-status]` khi: không phải lần đầu **và** (do người dùng **hoặc** autoplay đang không chạy) **và** chữ khác chữ cũ. Không ghi khi tự chạy (WCAG 2.2.2, không làm ồn). Người dùng chuyển (`!isAuto`) → `sync()` ngay để cờ cập nhật. Lý do tồn tại: `aria-live` trên track không đọc khi Next vì DOM không đổi (a11y-auditor T04, người dùng "Ok").

## 7. Theme editor
- `shopify:block:select`: **mọi** carousel nghe trên `document`; chỉ xử lý nếu `this.contains(event.target)`; nhảy `go(i, 'instant')` tới slide liên quan; đặt `sel`. Slide được tìm theo hai chiều (FIX-52): slide CHỨA `event.target` (khối con trong slide, hoặc chính slide), hoặc `event.target` CHỨA slide (thẻ bọc của Shopify).
- `shopify:section:select`: `sel = event.target.contains(this)`.
- `deselect` (section hoặc block) chỉ tác dụng nếu liên quan carousel này; xóa `sel`.
- `Shopify.designMode` → `still` (không tự chạy trong editor).
- **FIX-52 (2026-12-24), vì sao phải xét hai chiều.** Slide của slideshow là theme block; Shopify bọc mỗi khối trong `div.shopify-block` và bắn `shopify:block:select` vào thẻ BỌC đó. Bản cũ chỉ tìm slide chứa thẻ nhận sự kiện nên không khớp: bấm khối 2 hay 3 mà khung xem trước đứng ở slide 1. **Bẫy khi thử:** bắn sự kiện vào chính slide thì bản cũ cũng đạt, không lộ lỗi. Cách khác: bỏ thẻ bọc bằng `"tag": null`, loại vì phải sửa markup và CSS của slideshow mà không được gì hơn.
- **Đã kiểm trong editor thật** (2026-12-24, trang chủ): chọn khối 2, khối chữ trong slide 3, khối 1 đều ra đúng slide. Script: `tools/qa/carousel-editor-select.cjs`, đạt ở Chromium, Firefox, WebKit.

## 8. Dọn vòng đời
`disconnectedCallback`: `clearTimeout(timer)`, `endSlide()` (FIX-25: gỡ `data-sliding`, `data-slide-move` và hai biến khỏi DOM còn sót), `abort.abort()` (gỡ mọi listener, kể cả trên `document` và `matchMedia`), `disconnect()` hai observer, đặt về `null`. Đo: mô phỏng Section Rendering, số listener 78 → 78 sau thay markup (T04-N4). Connect lại chạy đúng vì `connectedCallback` dựng lại từ đầu. **Bẫy:** `customElements.get('carousel-slider')` bảo vệ khỏi định nghĩa hai lần nếu module nạp lại.
FIX-38: `disconnectedCallback` còn gọi `setMediaInert(false)` (tên cũ: bảng đầu mục 16) để gỡ mọi `inert` (ví dụ editor nạp lại section).

## 9. Byte và cách kiểm
| Đo | Giá trị |
|---|---|
| Raw (`wc -c`, 2026-11-29) | 8338 B; 2026-12-14: 9499 B |
| Minified (báo cáo) | 4748 B |
| gzip minified (báo cáo) | 1916 B trước PRD-17a; **2.050 B** sau (`docs/reports/main-product.md`) |
| gzip của file raw (đo bằng `gzip -c` rồi đếm byte) | 2809 B; 2026-12-14: 3173 B; **2026-12-17 (sau FIX-25): 4.253 B** |
| Raw sau FIX-25 (`wc -c`, 2026-12-17) | 12.968 B |
| gzip minified sau FIX-25 (lead, Lịch sử `docs/tasks/fix-motion.md`) | 2.050 → 2.418 B (sau vòng sửa 1) |
| Sau PRD-11c (báo cáo `docs/reports/slideshow-controls.md`) | gzip minified 2.418 → 2.644 B |
| Sau PRD-11d (báo cáo `docs/reports/slideshow-controls-all.md`) | minified 7204 → 7042 B; gzip minified 2644 → 2602 B |
| Sau PRD-19a (mô tả PR T03) | gzip 2605 → khoảng 2972 B |
| Raw sau PRD-11d (`wc -c`, 2026-12-18) | 15.647 B |
| Sau PRD-11c (tôi đo 2026-12-17) | raw 15.882 B (`wc -c`); gzip của file raw 5.148 B |
| Sau FIX-38 (đo 2026-12-23) | raw 19.374 B (`wc -c`); gzip của file raw 6.185 B (`gzip -c`); gồm cả thay đổi của các đợt giữa hai lần đo |
| Sau FIX-52 (`js-size.cjs`, 2026-12-24) | minified 8.550 B; gzip minified 3.052 B |
| Sau FIX-57 (`js-size.cjs`, 2026-12-25) | raw 21.577 B; minified 9.199 B; gzip minified 3.306 B |
| Sau FIX-66 (`js-size.cjs`, 2026-12-26) | raw 21.991 B; minified 9.267 B; gzip minified 3.344 B |
| Sau PRD-37 (`js-size.cjs`, 2026-12-28, 7b7afcb4) | minified 10.867 B; gzip minified 3.898 B (ở ba96d9be: 9.267 / 3.344); raw `wc -c` ở bản làm việc 26.714 B |
**Không còn trần byte JS** (người dùng bỏ 2026-12-17; trần mềm 1843 B và "~2.2 KB", "16 KB" trong tài liệu cũ hết hiệu lực): byte chỉ là số ghi nhận để lần ra nguyên nhân khi điểm tụt. Hiệu năng: connect ≤ 5.3 ms CPU (4× throttle), 1 request cho 7 instance, home 0 request carousel.
Kiểm lại: dùng `tools/qa/` (`carousel-behavior`, `carousel-matrix`, `carousel-autoplay`, `carousel-longtask`, `minify-stylesheet`).

## 10. Hành vi đã biết (P2 trong báo cáo, chưa sửa)
- Vuốt khi đang tự chạy không đặt lại timer và không ghi status (chạm thường làm track nhận focus → dừng).
- Chạm vào carousel trên điện thoại dừng autoplay tới khi chạm ra ngoài (đúng 2.2.2).
- Chấm có thể lệch nếu script khác ghi đè cuộn mượt giữa chừng; `scrollend` chưa dùng.
- Status "x of y" trùng chuỗi tên group của slide: chưa nghe thử bằng trình đọc.
- Safari: Tab bỏ qua link trong slide (cần Option+Tab).
- Chế độ dọc: focus vào link trong slide ẩn làm trình duyệt tự cuộn track (rủi ro kế hoạch §12); IntersectionObserver cập nhật chấm.
- **Nợ P2 về Tab (có sẵn, không do FIX-25; a11y-auditor 2026-12-17).** Trong ~1 s sau khi chuyển slide, Tab tới link ở slide ngoài khung thì trình duyệt cuộn slide đó vào nhưng `index`/chấm chưa theo, vì cửa sổ `until` bỏ qua IntersectionObserver. Đề xuất (chưa làm): nghe `focusin` trong track rồi `show()` slide chứa phần tử.
- NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 11. Tự kiểm tra khi sửa
1. Carousel 3 slide: bấm Next ba lần → quay về slide 1; chấm có `aria-current="true"` đúng slide.
2. `end` từ 2 slide, mọi bề rộng: ↓ chuyển slide, ← không làm gì (track dọc; CSS chỉ để ngang dưới 48em khi không có `aria-roledescription`, tức một slide). `bottom`: ← → chuyển.
3. Autoplay: đổi slide sau 5 s (`data-interval="5000"`); rê chuột vào → dừng; ra → chạy.
4. Bấm Pause → `data-paused` có, nhãn nút `Play`, track `aria-live="polite"`, slide không tự đổi trong 15 s.
5. Reduced-motion bật → không tự chạy, `go()` dùng `instant`.
6. Khi tự chạy, `[data-carousel-status]` rỗng/không đổi trong 15 s; khi dừng bấm Next → ghi "2 of 3".
7. Thay `outerHTML` section 3 lần: số listener không tăng (78 → 78).
7b. (FIX-52) `node qa/carousel-editor-select.cjs /` (từ `tools/`): mã thoát 0.
8. Ghi nhận byte: `wc -c assets/carousel-slider.js` = 12.968 B raw (không còn trần).
   (Số hiện tại sau PRD-37: 26.714 B.)
9. (PRD-17a) Trang sản phẩm ≥ 5 ảnh, 1440: chọn slide 4, bấm Zoom → carousel dialog ở ảnh 4 (không về 1, không nhảy sau 1 s); lặp 40 lần: 0 lần sai. Sản phẩm có video ở vị trí 2: slide dialog khớp theo `data-media-id`. Đóng bằng Esc → focus về nút Zoom.

## 12. Chế độ follow (hợp đồng J1, PRD-17a, 2026-12-14)
**Vấn đề.** Zoom mở dialog chứa carousel thứ hai; nếu không làm gì, dialog luôn mở ở ảnh 1 dù khách đang xem ảnh 5.
**Giải pháp.** Root có `data-carousel-follow` (snippet in khi `follow: true`, [carousel-liquid.md](carousel-liquid.md)). `connectedCallback` gắn `overlay:open` trên `this.closest('dialog')`, và từ PRD-19a thêm một listener `click` trên `document` ở pha capture (`rememberOpener`) để nhớ nút `[command="show-modal"]` vừa bấm có `commandfor` đúng dialog này. Capture chạy trước khi dialog mở, nên lúc `overlay:open` tới thì đã biết nút. Handler gọi `followSource()`:
```js
const opener = this.opener || document.querySelector(`[commandfor="${CSS.escape(this.closest('dialog').id)}"]`);
const own = opener?.closest('.carousel__slide');
const source = own ? null : opener?.parentElement.querySelector('carousel-slider');
const id = (own || source?.slides?.[source.index])?.dataset.mediaId;
this.go(Math.max(this.slides.findIndex((slide) => slide.dataset.mediaId === id), 0), 'instant');
```
| Trường hợp | Đích |
|---|---|
| Nút nằm TRONG một slide (kiểu Lưới) | slide có cùng `data-media-id` với slide chứa nút |
| Nút ngoài slide (kiểu Trượt) | slide đang hiện của carousel là anh em của nút (đọc hook công khai `index`, `slides`). Bọc nút hay tách khỏi carousel là gãy |
| Chưa ghi được nút bấm | dùng `[commandfor=<dialog id>]` đầu tiên trong DOM |
| Không khớp `data-media-id` | slide 0, không lỗi |

Khớp theo `data-media-id`, KHÔNG theo số thứ tự, vì carousel nguồn có thể chứa video mà carousel zoom không có. `overlay:open` do `overlay-dialog.js` phát cả đường lệnh HTML gốc lẫn fallback, đã khử trùng ([overlay-dialog-js.md](overlay-dialog-js.md)). Carousel chỉ có 1 slide thoát sớm ở `connectedCallback` nên không follow (không cần).

**Ưu.** Không custom event mới, không file mới, thêm ~130 B gzip (1.916 → 2.050). **Nhược.** Coupling ngầm với DOM của nơi gọi (bảng trên); carousel `follow` đặt ngoài `<dialog>` thì không gắn gì (helper `on` bỏ qua phần tử null) nên follow im lặng không chạy.
**Cách khác (kế hoạch §5–7).** Chỉ dựa Liquid/CSS: loại vì không biết slide đang xem. Kế hoạch cho phép ≤ +150 B gzip khi Liquid/CSS không đủ.

## 13. Glide: mỗi bước trượt đúng một khung (FIX-25, 2026-12-17)
**Vấn đề (đo `docs/plans/fix-motion.md` mục 1, Chromium).** Từ slide cuối về đầu, `scrollTo` mượt tua ngược qua mọi slide giữa: 703 ms ở slideshow 1440, 838 ms ở thanh thông báo 1440; một bước thường ~500–580 ms ở 1440, ~280–320 ms ở 375. Người dùng muốn trượt mượt, mỗi bước một slide, đúng hướng bấm kể cả cuối → đầu.
**Giải pháp (Biên bản "ok" phương án A; người dùng: "Chuyển động nào có thể dùng transition trong css thì dùng, không được mới dùng js").** JS chỉ ghi trạng thái, CSS chạy hiệu ứng.

Hợp đồng DOM (Liquid in một, JS ghi ba, CSS đọc):
| Tên | Ai ghi | Ai đọc | Ý nghĩa |
|---|---|---|---|
| `data-glide` (root) | Liquid (`glide: true`, [carousel-liquid.md](carousel-liquid.md)) | JS `go()` | Bật chế độ glide |
| `data-sliding` (root) | JS `go()` | CSS | Đang trượt: tắt `scroll-snap-type` và `overflow-anchor` của track |
| `data-slide-move` (hai slide) | JS `startMove()` | CSS | Slide đi và slide đến; áp `animation: carousel-slide-move` |
| `--stf-carousel-move-from`, `--stf-carousel-move-to` (inline trên hai slide) | JS `startMove()` | CSS `@keyframes` | Giá trị `translate` đầy đủ (ví dụ `100%` hoặc `0 -100%`) |

Trình tự một bước (`go()`):
1. `canGlide = data-glide && !behavior && !reducedMotion && goal !== from` (`behavior` rỗng = người dùng bấm; autoplay gọi `go(index + 1, '', true)` nên cũng glide).
2. `endSlide()` (kết thúc bước trước, nếu có).
3. Tính điểm cuộn (mục 4). Nếu `canGlide` và slide đích có hộp > 0 thì `setAttribute('data-sliding', '')`. Hộp rỗng (carousel/slide đang ẩn) thì không glide, cuộn thường, vì không animation nào bắt đầu nên không có sự kiện kết thúc.
4. `track.scrollTo({..., behavior: 'instant'})`: track nhảy tới slide đích ngay, đã tắt snap nên trình duyệt không hoàn tác.
5. `startMove(from, goal, direction)`: đặt `data-slide-move` và hai biến lên slide đi và slide đến; CSS chạy keyframes 600 ms (`calc(2 * var(--stf-duration-base))`, `var(--stf-ease-out)`, `both`).
6. `animationend` (tên `carousel-slide-move`) của slide đến → `endSlide()`: gỡ mọi thứ, CSS tự bật lại snap.

Công thức `translate` (`direction = sign(index − this.index)`, tức "tiếp" luôn +1 kể cả cuối → đầu vì `index` chưa chuẩn hóa vòng):
- Slide đi: từ `(to − from) × 100%` đến `(to − from − direction) × 100%`.
- Slide đến: từ `direction × 100%` đến `0`.
- Ngang RTL: đổi dấu (`isRtl ? −steps : steps`). Dọc: `0 <steps×100>%`.
Ví dụ 3 slide, đang ở slide 3 (`from = 2`), bấm Tiếp (`index = 3`, `goal = 0`, `direction = +1`): slide đi chạy `−200% → −300%`, slide đến `100% → 0`. Track đã nhảy về slide 1 nên slide 3 thật sự nằm cách khung 2 slide về bên phải; `translate −200%` kéo nó về đúng chỗ khung nhìn, rồi `−300%` đẩy tiếp sang trái ra ngoài; slide 1 vào từ bên phải (`100% → 0`). Nhìn như đi tiếp đúng một khung. Ví dụ này tôi suy từ công thức trong code (LTR, ngang), chưa đo.

**Vì sao tắt `scroll-snap` và `overflow-anchor` (Biên bản fix-motion mục 4, lead thử bằng script chèn tạm).** Còn snap thì trình duyệt kéo track giữa hiệu ứng; còn scroll anchoring thì Firefox trôi tới 900 px ở slideshow dọc (đo 2026-12-17). Bắt buộc cả hai. Selector `.carousel[data-sliding] .carousel__track` có độ đặc hiệu 0,3,0, bằng luật snap dọc `:defined`, nên thắng nhờ đứng sau trong file, không cần `!important`.
**Vì sao `@keyframes`, không phải `transition` hay `element.animate()`.** `transition` cần điểm xuất phát khác 0 sau khi track vừa nhảy, tức phải ép trình duyệt tính lại bố cục; `@keyframes` có điểm đầu riêng nên không cần. WAAPI (`element.animate()`), `requestAnimationFrame`, bộ đếm: cấm bởi `CLAUDE.md` §6 và yêu cầu của người dùng ngày 2026-12-17.

`endSlide()` (an toàn khi gọi nhiều lần): gỡ `data-sliding`; nếu có `this.moving` thì gỡ `data-slide-move` và hai biến trên hai slide, đặt `this.moving = null`. Các đường gọi:
| Đường | Lý do |
|---|---|
| `animationend` của slide đến | Kết thúc bình thường |
| `animationcancel` của slide đến (khi slide không còn animation nào) | Hiệu ứng bị hủy (ví dụ phần tử bị ẩn) |
| `pointerdown`, `touchstart` trên track; `wheel` ở track không đổi slide bằng con lăn; phím cuộn ở track dọc (đều qua `yieldToUser()`) | Khách chạm/vuốt/lăn: hủy hiệu ứng, trả quyền cho khách. Track dọc thì con lăn đi đường riêng, không hủy (mục 17) |
| Đầu `go()` | Bấm nhanh: kết thúc bước cũ rồi chạy bước mới |
| `go(..., 'instant')` (có `behavior` → `canGlide` sai) | Nhảy tức thì (editor, follow, đổi biến thể): `endSlide()` vẫn chạy ở đầu `go()` và không glide |
| Đổi qua 48em | Trục đổi (mục 4) |
| `change` của `prefers-reduced-motion` | Giảm chuyển động bật giữa chừng |
| `disconnectedCallback` | Dọn |

**Bẫy: `animationcancel` trễ (vòng sửa 1, AC-F25-N2).** Đổi chiều giữa chừng làm bước hai nhảy cụt (1–13 ms): `animationcancel` của lượt cũ tới trễ, khi lượt mới đã bắt đầu, và nêu cùng một slide (slide đó đi ở bước 1, đến ở bước 2) nên `endSlide()` kết thúc nhầm bước mới. Cách xử lý trong `handleEvent`: sự kiện của slide không phải `this.moving[1]` bị bỏ; `animationend` chỉ tính khi `animationName === 'carousel-slide-move'` (animation con bubble lên không được tính); `animationcancel` chỉ kết thúc khi `slide.getAnimations()` rỗng. Đo lại: 595–632 ms, Chromium và Firefox (lead, Lịch sử fix-motion).
**Ưu.** Đúng hướng kể cả cuối → đầu, không tua ngược, chạy trên compositor (chỉ `translate`), không thêm DOM, không nhân bản slide. **Nhược.** Thêm ~370 B gzip (2.050 → 2.418 B gzip minified) và CSS carousel 5.447 → 5.771 B min (ghi nhận); một bộ trạng thái mới (`this.moving`, ba thuộc tính) mà mọi đường thoát phải gọi `endSlide()`; 600 ms cố định mọi thiết bị (Biên bản mục 0: "slide 0,6 s ở mọi máy").
**Cách khác (Biên bản mục 0).** B mờ dần: loại (chữ hai thông báo chồng nhau, không khớp vuốt). C chỉ sửa lúc quay về đầu: loại (tốc độ vẫn do trình duyệt quyết).
**Giữ nguyên:** gallery sản phẩm, lightbox, quick-view (không `data-glide`) vẫn cuộn mượt như cũ; reduced-motion đổi ngay; vuốt tay, autoplay, Pause, `aria-live`, slide-video, RTL.

## 14. Chế độ progress: thanh tiến độ ở dot hiện tại (PRD-11c, 2026-12-17)
Nguồn lý do: Biên bản chốt `docs/plans/slideshow-controls.md` mục 0 và mục 3; số đo `docs/reports/slideshow-controls.md`. CSS của thanh ở [carousel-liquid.md](carousel-liquid.md) mục 5.8. Nguyên tắc người dùng: hiệu ứng bằng CSS, JS chỉ ghi trạng thái.

**Hợp đồng.**
| Tên | Ai ghi | Ai đọc | Ý nghĩa |
|---|---|---|---|
| `data-progress` (root) | Liquid (`controls_style: 'minimal'` + autoplay) | JS, CSS | Bật chế độ. Không có thì hành vi hẹn giờ như cũ |
| `--stf-carousel-interval` (root, inline) | JS lúc connect, giá trị `<interval>ms` | CSS (`animation-duration` của lớp sáng) | Thời lượng thanh = chu kỳ autoplay. JS không đặt thời lượng hiệu ứng nào khác |
| `data-running` (root) | JS trong `sync()`, `toggleAttribute('data-running', isRunning)` | CSS (`animation-play-state`) | Có = thanh đang chạy; thiếu và không `data-paused` = đứng yên tại chỗ |
| `data-paused` (có sẵn) | JS | CSS | Dừng hẳn (Pause, giảm chuyển động, editor): không animation, thanh đầy |
| `this.isProgress` (getter) | — | JS | chỉ `data-progress` (từ PRD-11d; trước đó thêm `matchMedia('(min-width: 48em)')`) |
| `this.interval`, `this.remaining`, `this.startedAt` | JS | JS | Chu kỳ, thời gian còn lại, mốc bắt đầu của timer đang chạy (0 = không chạy) |

**Vấn đề.** Thanh CSS chạy theo animation còn slide đổi theo `setTimeout`. Bản cũ đặt lại timer đủ `interval` mỗi `sync()`, nên rê chuột vào rồi ra thì thanh tiếp tục từ chỗ dừng nhưng slide đợi thêm đủ chu kỳ: hai thứ lệch nhau.
**Giải pháp.** Ở chế độ progress, `sync(isRestart)` giữ thời gian còn lại: khi đang chạy mà dừng thì `remaining = max(0, remaining - (Date.now() - startedAt))`; khi chạy tiếp thì `setTimeout(..., this.remaining)`. Đổi slide (`show()` gọi `sync(true)`) hoặc bấm Play → `remaining = interval`, thanh về 0. (Trước PRD-11d đổi qua 48em cũng đặt lại; xem mục 14.1.) Gọi `sync()` lại khi trạng thái không đổi (observer, focus nhảy giữa hai nút) thì để timer chạy, không đặt lại. Timer hết hạn tự đặt `startedAt = 0` và `remaining = interval` trước khi `go()` để `sync()` kế thấy "chưa chạy" và đặt timer mới đủ chu kỳ. Lần báo đầu của observer (`isFirst`) không restart vì thanh dot 0 đã chạy từ lúc connect.
**Ưu.** Thanh và slide khớp nhau (chu kỳ 5000 ± 17 ms, từ dừng tới đầy ≤ 34 ms; 5 kiểu dừng đều đo). Hiệu ứng vẫn thuần CSS, JS chỉ ghi trạng thái.
**Nhược.** `sync()` có hai chế độ (đường cũ và đường giữ thời gian), phải kiểm cả hai. Mọi cách đổi slide kể cả khi đang dừng đều đặt lại đếm. Thêm ~226 B gzip minified (2.418 → 2.644 B).
**Cách khác.** Chuyển slide theo `animationend` của lớp sáng: loại, vì khi khách bật giảm chuyển động, `base.css` rút thời lượng animation còn 0,01 ms nên sự kiện nổ gần như ngay, và nhịp autoplay sẽ phụ thuộc vào CSS. `setTimeout` giữ quyền quyết định thời điểm; CSS chỉ hiển thị (task PRD-11c, LƯU Ý 5 của Task.03).

**Focus chuột không dừng (mọi viewport từ PRD-11d, chỉ khi có `data-progress`).** Hàm `isKeyFocus(element)` trả `!this.isProgress || element.matches(':focus-visible')`; `focusin` ghi `f.focus = isKeyFocus(event.target)`. (Trước PRD-11d, khi qua 48em JS tính lại `f.focus` rồi `sync(true)`; đã bỏ, mục 14.1.)
**Vấn đề.** Bấm Next bằng chuột để lại focus trên nút; rời chuột mà `f.focus` vẫn bật thì thanh đứng ở 0 tới khi bấm chỗ khác, trái lời đã nói với người dùng "rời chuột thì chạy tiếp" (Biên bản, lead sau đo T03, đã báo người dùng).
**Được / Mất.** Được: thanh chạy tiếp sau khi bấm chuột. Mất: sau khi bấm chuột, slideshow tự chạy dù nút còn focus; vẫn có nút Pause (WCAG 2.2.2). Focus bàn phím vẫn dừng.

### 14.1 Progress ở mọi viewport (PRD-11d, 2026-12-18)
Nguồn lý do: Biên bản chốt `docs/plans/slideshow-controls-all.md` mục 0 (người dùng chốt 2026-12-18, phương án A).
**Vấn đề.** `isProgress` đòi `wide.matches`, nên ở < 48em thanh tiến độ không chạy dù CSS minimal đã áp mọi viewport.
**Giải pháp.** `get isProgress()` chỉ còn `this.hasAttribute('data-progress')`. Handler đổi `wide` giờ chỉ gọi `endSlide()`, `readAxis()`, `go(this.index, 'instant')`; bỏ khối đồng bộ `f.focus` và `sync(true)`. Lý do trong chú thích code: cùng slide thì `show()` return sớm, không có `sync()` nào chạy, nên timer tiến độ không bị khởi động lại hay nhân đôi. Không có `data-progress`: hẹn giờ như cũ.
**Ưu.** Đúng ý "áp dụng cả mobile"; bớt một nhánh code. Byte: minified 7204 → 7042 B, gzip 2644 → 2602 B (báo cáo; tôi chưa đo lại). Raw `assets/carousel-slider.js` hiện 15.647 B (`wc -c`, 2026-12-18).
**Nhược.** Sửa file dùng chung, phải kiểm hồi quy gallery, quick view, thanh thông báo (không có `data-progress` nên không đổi hành vi; T03-N4: glide, media-follow, autoplay = baseline). Thay đổi nhịp ở F1@767 là có chủ đích (Lịch sử task). Nợ kiểm: vuốt ngang ở Bottom trên thiết bị thật (AC-T07-A2).
**Cách khác.** Giữ điều kiện 48em và chỉ bật progress bằng CSS ở mobile: loại, vì thanh CSS chạy theo animation còn slide đổi theo `setTimeout`, nên không có timer giữ thời gian còn lại thì thanh và slide lệch nhau (mục 14).

**Dọn dẹp.** `disconnectedCallback` đặt `startedAt = 0` cùng `clearTimeout`; listener vẫn qua `signal`. Không `requestAnimationFrame`, không `element.animate()`.
**Kiểm lại.** Script `tools/qa/slideshow-controls-progress.cjs` (chưa chạy lại trong lượt viết tài liệu này).

Cập nhật tài liệu này khi: đổi điều kiện `isProgress` hoặc handler đổi `wide` (mục 14.1), đổi cờ autoplay, đổi hợp đồng `data-progress`/`data-running`/`--stf-carousel-interval` (mục 14), đổi hợp đồng follow (mục 12) hoặc hợp đồng glide (mục 13), đổi cách canh trình phát và mô hình 3D ở slide khuất (mục 16), đổi cách xử lý con lăn hay hằng số `WHEEL_*` (mục 17), thêm sự kiện, đổi tên class/`data-*`, hoặc kiểm editor thật (PRD-03) cho kết quả khác.

## 15. Chế độ tĩnh và số đếm (PRD-19a)
**Vấn đề.** Ở lưới từ 48em không còn gì để trượt; nếu carousel vẫn chạy thì trình đọc màn hình nghe "carousel/slide", Tab dừng ở track và phím mũi tên bị chặn.

**Giải pháp.** `isStatic` = có `data-static-wide` VÀ media `(min-width: 48em)` khớp.
| Khi tĩnh | Khi về dưới 48em |
|---|---|
| `observer.disconnect()`, xóa chữ status | observe lại mọi slide; `dotIndex = -1` để lần `show()` kế ghi lại số đếm mà không đọc to |
| Gỡ `aria-roledescription` (root và slide), gỡ `tabindex` của track; giá trị máy chủ được lưu | trả lại đúng giá trị đã lưu |
| `go()` và phím không làm gì (phím giữ hành vi mặc định) | chạy như thường |

`applyMode()` chạy lúc connect (cũng là chỗ observe của MỌI carousel) và khi media 48em đổi. `disconnectedCallback` trả thuộc tính máy chủ trước khi dọn, để connect lại lưu đúng. Số đếm: `show()` ghi `index + 1 + '/' + slides.length` vào `[data-carousel-counter]`.

**Ưu.** Một phần tử cho cả hai dạng; CSS lo bố cục, JS chỉ ghi trạng thái. **Nhược.** Mốc 48em lặp ở CSS snippet và JS. Code không chặn tổ hợp `static_wide` với autoplay (hiện không nơi nào dùng).

**Tự kiểm.** Lưới, 5 ảnh, 1440, sau tải 2 s: 0 `aria-roledescription`, track không nhận Tab, status rỗng, Tab qua 5 nút. 375: phím mũi tên đổi slide, số đếm khớp slide. 1440 → 375 → 1440: 0 lỗi console.

## 16. Video và mô hình 3D ở slide khuất (FIX-38, 2026-12-23; FIX-57, 2026-12-25; FIX-66, 2026-12-26)

Lịch sử đổi tên. Code hiện tại chỉ còn cột cuối:
| FIX-38 | FIX-57 (commit c02e5854) | FIX-66, hiện tại |
|---|---|---|
| `setFrameInert` (chỉ `iframe`) | `setPlayersInert` (thêm `video[controls]`) | `setMediaInert` (thêm `product-model`) |
| — | `leavePlayer` (trả focus và dừng video) | `leaveMedia` (trả focus) và `pausePlayer` (dừng video) |
| `guardHiddenVideos` trong `quick-view.js` | bỏ, chuyển sang file này | — |

### 16.1 `inert` cho slide có trình phát hoặc mô hình 3D: `setMediaInert`
**Vấn đề.** Dưới 48em, Tab đi được vào iframe video ở slide đang khuất. Focus nằm trong tài liệu khác nguồn nên track không cuộn theo: khách không thấy mình đang ở đâu (WCAG 2.4.7). FIX-57: `<video controls>` ở trang sản phẩm cũng bị như vậy, và video vẫn phát tiếng sau khi khách chuyển slide.

**Giải pháp.** `PLAYER = 'iframe, video[controls]'`, `MODEL = 'product-model'` (`MODEL` thêm ở FIX-66, lý do ở mục 16.8).
```js
setMediaInert(isCarousel) {
  this.slides.forEach((slide, i) => {
    // The model comes before anything its viewer puts inside it, so nothing in there is taken for a player
    const media = slide.querySelector(`${PLAYER}, ${MODEL}`);
    if (!media) return;
    const isHidden = isCarousel && i !== this.index;
    if (isHidden && !slide.hasAttribute('inert')) this.leaveMedia(slide, media);
    slide.toggleAttribute('inert', isHidden);
  });
}
```
`leaveMedia` chạy đúng một lần khi rời slide (mục 16.5).
`inert` là thuộc tính HTML: phần tử và con cháu không nhận focus, không bấm được, trình đọc màn hình bỏ qua.

| Gọi ở | Đối số | Vì sao |
|---|---|---|
| `applyMode()` | `false`, chỉ khi tĩnh | chế độ tĩnh (từ 48em) thì gỡ hết. Khi là carousel, `show()` đầu tiên mới quyết định (đổi ở FIX-57): lúc này `index` 0 chỉ là phỏng đoán, đặt `inert` sớm sẽ dừng video khách đã bấm phát trước khi file này chạy |
| `show()` | `true` | slide thành slide hiện tại thì hết `inert` |
| `disconnectedCallback` | `false` | trả DOM về như máy chủ |

**Chỉ slide có trình phát hoặc mô hình 3D**, để không đổi trải nghiệm của slide ảnh và link. Video nền không có `controls` (`slide-video.js`) không bị đụng tới. Nơi có hai loại này: gallery trang sản phẩm và xem nhanh, cùng in qua [product-media-video-liquid.md](product-media-video-liquid.md) và [product-model-liquid.md](product-model-liquid.md). Để luật ở đây thay vì ở `quick-view.js` thì hai nơi dùng chung một cơ chế.

**Ưu.** Bàn phím bỏ qua video và nút 3D đang khuất, vẫn tới được bằng nút trước/sau hoặc chấm. **Nhược.** Trình đọc màn hình cũng không thấy chúng cho tới khi chuyển slide.

**Cách khác đã cân nhắc.** Cuộn track theo focus: focus đi vào tài liệu khác nguồn, trang cha không nhận sự kiện tin cậy được ở mọi trình duyệt.

### 16.2 Theo dõi lại khi khách ngắt cuộn: `watchSlides`
**Vấn đề** (code-reviewer P2-1, lỗi do chính bản sửa trên sinh ra). `go()` gọi `show(đích)` ngay, nên slide cũ bị `inert` trước khi cuộn xong. Trong 1 s đó, báo cáo của slide khác đích bị bỏ. Ví dụ: đang ở slide video 2, bấm Next, chạm track và kéo về slide 2 ngay. Slide 2 chưa rời ngưỡng 60% nên observer không báo lại: `index` kẹt ở 3, video đang hiện vẫn `inert`.

**Giải pháp.** Trong `yieldToUser()` (nơi gọi: xem bảng ở mục 13), nếu `Date.now() < this.until` và không tĩnh: `observer.disconnect()` rồi `watchSlides()`. Observe lại luôn làm observer báo trạng thái hiện tại của mọi slide. `watchSlides()` là hàm tách ra để `applyMode()` dùng chung.

**Ưu.** Không đọc layout. Chỉ chạy khi khách ngắt giữa chừng, vuốt bình thường không gọi thêm observe (AC I3). **Nhược.** Thêm một nhánh trạng thái phụ thuộc thời gian.

### 16.3 Hạn chế đã chấp nhận (lead, 2026-12-23)
- ~~Vuốt đi khi focus đang ở trong iframe: focus nằm ở slide khuất tới phím kế.~~ Từ FIX-57 focus được đưa về track, nay do `leaveMedia` làm (đọc code).
- ~~Thu màn hình xuống dưới 48em khi focus ở video của lưới: mất vị trí focus.~~ FIX-57: `usedPlayerIndex` giữ slide đó (đọc code, mục 16.6).
- Lỗi axe bên trong iframe YouTube là của trình phát.

### 16.4 Tự kiểm
Chạy từ `tools/`: `node qa/fix38-video-focus.cjs <ca>` (biến môi trường ghi ở đầu file) với `tab`, `next`, `swipe`, `grid`, `interrupt`, `quiet`, `others` → mỗi ca `FAIL=0`. Kết quả 2026-12-23: đạt trên Chromium. Nợ: Firefox, WebKit, video tải lên thật; CHỜ NGƯỜI: iPhone, NVDA/VoiceOver, theme editor.

### 16.5 Rời slide: `leaveMedia` và `pausePlayer` (FIX-57, tách hai hàm ở FIX-66)
Làm theo thứ tự này:
1. `leaveMedia`: focus đang ở trong slide thì chuyển về track. Phải làm **trước** khi đặt `inert`, vì `inert` làm focus rơi về `body`. Slide 3D dừng ở bước này: mô hình đang mở tự đóng khi khuất ([product-model-js.md](product-model-js.md) mục 2.5).
2. `pausePlayer`, với `<video controls>`: gọi `pause()`.
3. `pausePlayer`, với `<iframe>`: gửi hai lệnh dừng bằng `postMessage`, một của YouTube, một của Vimeo. Trình phát nào cũng bỏ qua lệnh của bên kia. Đích là `'*'` vì iframe `lazy` có thể còn trống, và lệnh không mang dữ liệu gì.

Video dừng tại chỗ. Quay lại slide, khách tự bấm phát tiếp. **Nhược.** Nhà cung cấp đổi định dạng lệnh thì video lại phát tiếp mà không có lỗi nào hiện ra.

**Phím.** Mũi tên bấm trên `<video>` để tua, không đổi slide: `onKey` bỏ qua đích là `video` (mục 4).

### 16.6 Từ lưới về carousel: `usedPlayerIndex` (FIX-57)
**Vấn đề.** Ở lưới (`data-static-wide`), khách có thể xem bất kỳ video nào, không chỉ video của `this.index`. Xoay điện thoại cho hẹp lại thì carousel về `this.index` và dừng mất video đang xem.
**Giải pháp.** Khi qua mốc 48em, carousel đi tới slide có trình phát đang giữ focus; không có thì tới slide có `<video>` đang phát; không có nữa thì `this.index`.
**Hạn chế đã chấp nhận (lead).** Iframe YouTube hay Vimeo đã mất focus thì không nhận ra là đang phát, vì trang không đọc được trạng thái của nó.

### 16.7 Kết quả kiểm và nợ của FIX-57
| Hạng mục | Kết quả |
|---|---|
| Hành vi trên trang tĩnh (`docs/progress.md`, dòng FIX-57) | F1, F2, F4, F5 ĐẠT; F3 ĐẠT ở Chromium và Firefox |
| Rà code | 0 P0, 0 P1, 3 P2 (một sửa, một chấp nhận, một nợ) |
| WebKit: mũi tên bên trong trình phát vẫn đổi slide, như bản cũ | **Nợ**, chờ Safari thật |
| Trình phát Vimeo thật | **CHƯA KIỂM** |
| NVDA, VoiceOver | **CHƯA KIỂM** |

Tự kiểm: phát video ở slide 2, bấm Next: tiếng dừng, slide 2 có `inert`; bấm Previous: hết `inert`, video đứng ở chỗ cũ. Tab trọn vòng: 0 lần dừng ở trình phát khuất.

### 16.8 Slide 3D khuất cũng `inert` (FIX-66, 2026-12-26)
**Vấn đề.** Sản phẩm có hai mô hình, hoặc mô hình cùng video. Khách đang mở mô hình 1 và bấm Tab: focus rơi vào nút "View in 3D" của slide đang khuất. Trình duyệt tự cuộn track tới nút đó, carousel nhảy slide, mô hình đang mở tự đóng, và Tab tới không vào được YouTube (0/6 lần). Lỗi có ở cả trang sản phẩm lẫn xem nhanh.

**Giải pháp.** Dùng lại cơ chế `inert` của mục 16.1, thêm `MODEL` vào bộ chọn. Chế độ tĩnh (lưới từ 48em) không đổi: mọi slide đều hiện nên không slide nào `inert`.

**Ưu.** Không thêm cơ chế mới; gzip minified 3.306 → 3.344 B. **Nhược.** Đang đứng ở nút 3D mà bấm mũi tên thì focus về track, không ở lại nút, vì nút đó vừa bị `inert`.

**Bẫy.** `querySelector` trả về phần tử đứng trước trong DOM. `<product-model>` bọc trình xem nên luôn được tìm thấy trước thứ nằm trong nó; đổi sang tìm `PLAYER` trước thì phần tử bên trong trình xem có thể bị coi là video.

| Kiểm (`docs/tasks/product-3d-media.md`, Lịch sử 2026-12-26 10:03, 10:30, 10:33, 10:55) | Kết quả |
|---|---|
| Trang tĩnh, ca `tab`, Chromium, Firefox, WebKit | bản cũ trượt 6/6, bản mới đạt 6/6 |
| Trang thật, Chromium, xem nhanh ở 1440 và 768: 5 vòng Tab mỗi chiều | vào được YouTube và video 5/5; axe 0 vi phạm; bản cũ trượt 4/4 |
| Trang thật, Chromium, trang sản phẩm ở 1440 và 375 | như trên |
| Trang thật, Chromium: mũi tên khi đứng ở nút 3D | focus về track 16/16 |
| Trang thật, Firefox và WebKit | đạt 2026-12-26: xem nhanh 1440, trang sản phẩm 375, slideshow và thanh thông báo 0 `inert`. Safari máy thật: **CHỜ NGƯỜI** |
| NVDA, VoiceOver | **CHỜ NGƯỜI** |

**Giới hạn và nợ.**
- Thu màn hình từ lưới về carousel khi mô hình đang mở: mô hình đóng, như bản cũ (lead giữ nguyên). `usedPlayerIndex` chỉ tìm `PLAYER`.
- P2, suy từ code, chưa tái hiện: `focusViewer` của `product-model.js` có thể để lại `tabindex` thừa trên trình xem (hai điểm dừng Tab) khi mô hình tải xong đúng lúc slide đang trượt ra rồi khách quay lại ngay.

Tự kiểm: `node tools/qa/product-model-static.cjs chromium tab,inert,leave` → mã thoát 0. Trang thật: `tools/qa/quick-view-3d-a11y.cjs`, ca `rounds,leave` (biến môi trường ghi ở đầu file).

## 17. Con lăn chuột trên track dọc (PRD-37, 2026-12-28)
CSS của track dọc ở [carousel-liquid.md](carousel-liquid.md) mục 5.11.

### 17.1 Vì sao cần JS
**Vấn đề.** Chỉ CSS thì Chromium (bản của Playwright) kéo một nấc 100px về chỗ cũ vì snap: khách kẹt, trang cũng không cuộn. Firefox và WebKit đạt chỉ bằng CSS.
**Giải pháp.** `listenWheel()` gắn `wheel` trên track, không passive chỉ khi `isVertical && !isStatic` (`isWheelStepping`). Cờ passive cố định theo từng listener, nên khi đổi qua 48em nó gỡ rồi gắn lại. Carousel ngang giữ listener passive. Carousel 1 slide thoát sớm, không gắn gì.

### 17.2 Một thao tác, một slide
`onWheel(event)` xử lý theo thứ tự:
| Trường hợp | Làm gì |
|---|---|
| `deltaY` = 0, có Ctrl (zoom), sự kiện không `cancelable`, hoặc ngang nhiều hơn dọc | Để trình duyệt |
| Còn thuộc bước vừa rồi (`holdsWheel`) | `preventDefault()`, không làm gì thêm |
| Đang ở slide đầu/cuối theo hướng cuộn, không nối tiếp bước nào | Để trình duyệt: trang cuộn |
| Như trên nhưng cùng thao tác vừa đổi slide | Tự `window.scrollBy` (Firefox còn giữ chuỗi cuộn cho track) |
| Khung đa phần ngoài màn hình và trang còn cuộn được | Tự cuộn trang, không đổi slide khi khách không thấy |
| Còn lại | `preventDefault()`, ghi `wheelStep`, `go(index ± 1)` |

`go()` không bao giờ được gọi vượt biên vì nó quay vòng. `deltaMode` theo dòng tính 40px mỗi dòng, theo trang tính bằng chiều cao cửa sổ.

| Hằng số | Giá trị | Ý nghĩa (chú thích code) |
|---|---|---|
| `WHEEL_QUIET_MS` | 200 | Nghỉ chừng này là hết một thao tác |
| `WHEEL_HOLD_MS` | 500 | Thao tác không tắt dần phải đợi tối đa chừng này mới sang bước kế |
| `WHEEL_MIN_DELTA` | 30 | Sau thời gian giữ, delta nhỏ hơn coi là đuôi quán tính của trackpad |
| `WHEEL_VIEW_SHARE` | 0,75 | Phần khung (hoặc cửa sổ, nếu khung cao hơn) phải thấy thì mới đổi slide |
| `WHEEL_LINE_PX` | 40 | Đổi đơn vị dòng sang px |

Ví dụ: kéo trackpad một cái, quán tính giảm dần 80, 50, 20: chỉ chuyển một slide. Con lăn quay liên tục với delta 100: sau 500ms sang slide tiếp.

**Ưu.** Ở hai đầu không chặn, nên trang vẫn cuộn. **Nhược.** Listener không passive trên vùng đó; kéo trackpad rất chậm chỉ qua một slide cho tới khi nghỉ 200ms (lead ghi nhận). Firefox cuộn ngược một mạch từ dưới trang thì không tới được JS ([carousel-liquid.md](carousel-liquid.md) mục 5.11). Lý do chọn đúng các con số trên chưa được ghi ngoài chú thích code.
**Cách khác.** Chỉ CSS: đã thử trước (kế hoạch bắt buộc), trượt ở Chromium.

### 17.3 Tự kiểm
3 slide, `end`, chuột trên khung: một nấc = một slide; slide cuối thì nấc kế cuộn trang; Ctrl + lăn vẫn zoom; `bottom` thì lăn dọc cuộn trang. Chuột, trackpad thật: CHỜ NGƯỜI. Script cũ `tools/qa/slideshow-controls-touch.cjs` giả định track dọc không cuộn, task ghi là phải đổi.

## 18. Đọc slide cao theo phần (PRD-37 vòng 5, Task.S03, 2026-12-29)
Slide dài hơn khung (chữ 200%, màn hình thấp như 320 × 256) phải đọc được hết. **Chỉ áp dụng khi track dọc** (slideshow `end` từ 2 slide). Track ngang không đổi.

### 18.1 Khi nào đọc theo phần
**Vấn đề.** Một nấc lăn đổi luôn slide nên phần dưới không bao giờ thấy. Đo trên `/` trước khi sửa: 320 × 256 slide 2 mất 276 px; 320 × 600, chữ 200% mất 1.516 px (WCAG 1.4.10, 1.4.4).

**Giải pháp.**
| Hàm | Đúng khi |
|---|---|
| `isTallSlide()` | slide cao hơn khung quá 1 px |
| `isReadInParts()` | `isTallSlide()` hoặc khung cao hơn cửa sổ quá 1 px |

`scrollThroughSlide(direction, distance)` cuộn track trước, rồi cuộn trang khi mép khung còn ngoài màn hình hoặc nằm dưới header. Mỗi lần không quá phần đang thấy nên không nhảy qua dòng nào. Trả số px còn lại, hoặc `null` khi hết để đọc; lúc đó mới đổi slide. Con lăn truyền độ dài nấc, mũi tên trên track truyền `ARROW_PX` = 40. Phím ở chấm và nút chỉ đổi slide.

Đọc tới mép thì phần còn lại của cùng thao tác bị giữ (`wheelStep.isRead`): chỉ một cú vuốt mới (delta **tăng**) mới đi tiếp.

`stepThrough(goal, direction)` thay cho `go()` ở con lăn và mũi tên: đi lùi thì dừng ở **cuối** slide để đọc ngược lên. Khi khung không vừa dưới header, nó cuộn trang để thấy đầu slide mới (hoặc cuối, khi đi lùi).

**Header dính.** `topInset()` đọc `scroll-padding-top` của `:root`, phần này không tính là "đã thấy". `sections/site-header.liquid` đặt nó khi có `site-header[data-sticky]`. Chú thích trong JS ghi "khi header hiện", nhưng luật CSS không xét header đang ẩn hay hiện.

**Ưu.** Mọi dòng đọc được bằng chuột và mũi tên; slide thường và khung vừa cửa sổ: một nấc một slide như cũ. Đo sau khi sửa trên `/`: các số mất nói trên, và 226 px, 392 px khi khung cao hơn cửa sổ, về 0. **Nhược.** Thêm đọc layout ở con lăn và phím; nhiều nấc hơn mới sang slide.

### 18.2 Quyết định: desktop, `adapt`, nút bên phải
Với `adapt`, khung từ 48em theo tỉ lệ ảnh. Ví dụ cửa sổ 1366 × 650, khung 768: khung cao hơn cửa sổ nên phải lăn hết phần dư mới sang slide, rồi trang lùi về đầu khung. Lead giữ (2026-12-29); số nấc đo sau và mời người dùng thử ở `dev-test`.

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Giữ đọc theo phần | a11y: không mất chữ | thêm nấc lăn, trang lùi | Có, a11y đứng đầu |
| Chỉ áp dụng khi khung không cao hơn cửa sổ | một nấc một slide như cũ | chữ dưới mép không lăn tới được (226, 392 px đã đo) | Không |

**Đề xuất: giữ**, chấp nhận thêm nấc lăn.

### 18.3 Tự chạy khi khách đang đọc: `holdWhileReading()`
**Vấn đề.** Khách vuốt đọc giữa slide cao, 5 s sau tự chạy đẩy sang slide khác.

**Giải pháp.** Bật cờ `read` khi: có autoplay, track dọc, `isTallSlide()`, và khách cuộn bằng con lăn (`scrollThroughSlide`), chạm (`touchmove`) hoặc phím cuộn trên track. Timer hết hạn mà trước đó khách đã cuộn tay (`isByHand`) thì gọi lại hàm này, phòng quán tính dừng trên slide cao. Nút hiện "Play". Đổi slide hoặc bấm Play thì chạy lại.

Điều kiện là `isTallSlide()`, không phải `isReadInParts()`: khung cao hơn cửa sổ mà slide vừa khung thì không giữ.

**Ưu.** Không bị đẩy khi đang đọc (AC-TS03-N3). **Nhược.** Tự chạy đứng ở slide đó tới khi khách đổi slide hoặc bấm Play.

### 18.4 Giới hạn đã nhận
- **PageUp, PageDown, Space** trên track cuộn theo trình duyệt, không qua `scrollThroughSlide`. Khi khung cao hơn cửa sổ có thể nhảy qua phần dưới mép (như bản `1958d50a`); mũi tên đọc được hết. Ghi backlog.
- **Slide cao hơn 4,5 khung:** ba mốc `SHOWN_STEPS` chỉ phủ tới 4,5 lần. Ghi nợ; slide cao nhất đo được 2,87 lần.
- Con lăn, trackpad thật, iPhone, NVDA/VoiceOver: **CHƯA KIỂM**.

### 18.5 Tự kiểm
`THEME_DIR=<thư mục theme> node tools/qa/hf5-slideshow.cjs chromium tall,tall-same,wheel-tall,keys-tall,glide-tall` → FAIL=0. Tay: 320 × 256, slide cao 2 khung: lăn đọc tới nút cuối rồi mới sang slide; tự chạy bật thì nút thành "Play".

Byte sau vòng này (2026-12-29): raw 35.848 B (`wc -c`), gzip của file raw 11.138 B; gzip minified 4.746 B (task, trước đó 3.898).

## Câu hỏi mở
- (PRD-37 vòng 5) Chú thích `topInset()` nói về header "đang hiện", CSS đặt `scroll-padding-top` cả khi header ẩn: cần js-builder xác nhận ý định.
- (PRD-11d) Vuốt ngang ở Bottom trên thiết bị thật (iPhone Safari) và VoiceOver: CHỜ NGƯỜI (AC-T07-A2). Thay đổi nhịp ở F1@767 là có chủ đích theo Lịch sử task; tôi chưa đọc chi tiết, cần hỏi lead.
- (FIX-52) `announcement-bar-t04.cjs` có 3 ca trượt, giống hệt với file cũ: chưa tìm nguyên nhân.
- Trùng chuỗi status với tên group slide có gây đọc đôi không — chờ NVDA/VoiceOver.
- (PRD-17a) Lý do `followSource()` tìm nguồn bằng anh em của nút mở (`parentElement.querySelector`) thay vì `data-*` trỏ id nguồn: kế hoạch ghi hợp đồng nhưng không ghi phương án khác. Cần hỏi lead/js-builder.
