# slideshow — kế hoạch task (PRD-11)
Nguồn: `docs/specs/slideshow.md`, `docs/plans/slideshow.md` (chốt A + A1, 2026-12-04). task-planner. Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-04; Q2 cạnh ngắn ≤ 720/≤ 1080 và Q3 poster `video.preview_image` đã ghi kế hoạch §8; Q1 video fixture hỏi người dùng).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) JS mới `slide-video.js` (Biên bản A1): vi phạm; (2) không sửa file dùng chung: đạt; (3) 7 + 11 setting, > 3 trạng thái (1 slide, không ảnh, trong suốt, video): vi phạm; (4) ảnh slide 1 là LCP: vi phạm; (5) không product: đạt.
**Rủi ro perf:** (a) CÓ: ảnh slide 1 (poster khi có video) đầu `/` · (b) CÓ: `carousel-slider.js` khi ≥ 2 slide + `slide-video.js` defer chỉ khi có video; video `preload="none"`, không tải trước khi slide hiện · (c) CÓ: chiều cao khung, header trong suốt, chuyển slide, video phủ poster · (d) không: file mới + `index.json` → perf-auditor cấp block: **có**.
Ước tính 4,25–5,75 ngày, ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, `_slide`, 2 locale, fixture | 0,75–1 | `dev` @1fd522c | `feat/PRD-11-slideshow-t01-frame` |
| 02 Nội dung + style | có | liquid-builder → css-builder | section, `_slide`, `index.json` | 0,75–1 | 01 | `…-t02-content-style` |
| 03 Hành vi | có: video (§7); carousel kiểm ở T04 | js-builder (+ liquid-builder thẻ script/nút, css-builder style nút) | `slide-video.js`, `_slide` | 0,75–1 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | liquid-builder → css-builder | section, `_slide` | 0,5–0,75 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, `t` trong 2 file | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (a, b, c) | perf-auditor | — | 0,5 | 05 | `perf/…-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,5 | 05 | `a11y/…-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 slide, điều khiển | T01-N1, T04-N1, T04-N2 | N |
| 2 chữ/nút | T01-N2, T02-N1, T02-N2 | N |
| 3 ảnh | T01-P1, T02-P1, T04-N2, T06-P2 | N, P |
| 4 trong suốt | T04-N3 | N |
| 4b video | T02-N3, T03-N1, T03-N2, T03-N3, T03-N4, T03-P1, T03-A1 | N, P, A |
| 5 perf | T01-P1, T02-P1, T02-R1, T03-P1, T03-P2, T04-P1, T06-P1, T06-P2 | P |
| 6 a11y | T01-A1, T02-A1, T03-A1, T03-A2, T03-A3, T04-A1, T05-A1, T07-A1, T07-A2, T07-A3 | A |
| 7 editor | T03-N3, T04-N1, T04-N4 (CHỜ NGƯỜI) | N |
Lỗ hổng: không (AC-6 "Tab" theo Biên bản G2a).

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 ∥ 07. t01 từ `dev` @1fd522c (PRD-02/04/10 đã merge). KHÔNG sửa file "KHÔNG sửa" của kế hoạch §2, `base.css`, `site-header.*`, `config/*` (cần → báo lead). Trước T06: lead đẩy `dev` @1fd522c lên theme A 192388989224.
**QA:** popup PRD-10 → `addInitScript` đặt `stf-newsletter-dismissed` (`tools/qa/README.md`); dùng lại `carousel-autoplay`, `carousel-focus-link`, `cls-carousel`, `contrast-carousel-hero`, `css-size`, `js-size`, `lighthouse-ab`, `liquid-profile-file`.
**Fixture** `templates/index.qa-slideshow.json` (gitignored): 1/3/5 slide (T04 thêm 6), ảnh sáng + tối từ Files (thiếu → tương phản CHƯA KIỂM), ≥ 1 slide video (CH 1), end/start/bottom, 2 chế độ cao. Nhiều h1: "một h1" chỉ đo `/`.
**Tra MCP (2026-12-04):** `section.blocks` trong theme block: chưa tra được, thử ở T01. Setting `video` không có `default`; `video.sources` gồm mp4 + m3u8, mỗi nguồn có `format`, `height`, `width`, `url` (`video_source`); `video_tag` mặc định `preload="metadata"` → viết `<video>` tay theo §5.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** schema, cây block, markup §3–5; `_slide` biết thứ tự. **Agent:** liquid-builder · 0,75–1 · **Đầu vào:** kế hoạch §3–5, §8.
- **Làm:** section: schema §4, preset 2 slide, capture `content_for 'blocks'` → `render 'carousel'` §5; `_slide`: gốc §5, schema §4 (cả `video`, `mobile_video`) + preset; `<slide-video><video …>` §5 chưa có `<source>` khi có video; thứ tự qua `section.blocks`; khóa `t` tối thiểu; fixture.
- **KHÔNG làm:** CSS, `<picture>`, `<source>` video (02); thẻ script, JS (03); placeholder, dấu trong suốt, slide ≥ 6 (04).
- **File được phép sửa:** `sections/slideshow.liquid`, `blocks/_slide.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `templates/index.qa-slideshow.json` (gitignored), `docs/specs/slideshow.md`, `docs/plans/slideshow.md`, `docs/tasks/slideshow.md`, `docs/foundation-requests.md` (lead xác nhận).
- **LƯU Ý riêng:**
  1. Không đọc được `section.blocks` trong `_slide` → DỪNG, báo lead (§5, §12); không `forloop`/đếm CSS.
  2. `count` = min(n, 5) = số `.carousel__slide` (Biên bản G2a); `adapt`: slide 1 phát `--stf-slideshow-ratio` neo `#shopify-section-{{ section.id }}` (section không đọc settings con).
  3. `{% style %}` của `_slide` TRONG gốc (§13); không `:nth-child`.
  4. `interval` 3–10 step 1 (≥ 3 bước, §13); không `max_blocks`; `video`/`mobile_video` KHÔNG có `default` (MCP).
  5. Chữ mẫu ở `default`; preset chỉ khai `heading_tag: h1` slide 1 + `subheading: ""` (Biên bản G2a); preset `_slide` 0 settings.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | 3 slide: nhãn "1 of 3"…"3 of 3" theo thứ tự JSON; đảo JSON → nhãn theo; 2 instance id track khác | curl | functional-qa | HTML | AC-1 |
| AC-T01-N2 | N | Preset: 2 slide × (header-text + header-button); slide 1 `<h1>`, slide 2 `<h2>` | curl | functional-qa | HTML | AC-2 |
| AC-T01-P1 | P | 0 `<script>` mới; `image_tag` đủ width/height/widths/sizes, `loading` tường minh; ưu tiên chỉ khi `image_priority` + slide 1; `<video>` `preload="none"`, 0 `autoplay`/`src` | grep | code-reviewer | file:dòng | AC-3, 4b, 5 |
| AC-T01-A1 | A | Region có tên; slide group + roledescription; 0 id trùng 2 instance (1.3.1, 4.1.2); axe 0 1440/375 | axe + AX | a11y-auditor | log | AC-6 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload 200; id §4; `t:` đủ khóa; `shopify_attributes` | lệnh | code-reviewer | log | DoD 01 |
| AC-T01-R2 | R | Preset trùng default: 0 (section/`_slide`/block con so default của file hoặc `header-*`; hợp lệ: `heading_tag: h1`, `subheading: ""`) | bảng so khóa | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng lead qua. **Lượt:** functional-qa, a11y-auditor, code-reviewer. **Đầu ra:** class BEM, cách lấy index, khóa locale.

### Task.02 — Nội dung + style
- **Mục tiêu:** ảnh/video, lớp phủ, vị trí, chiều cao; slideshow đầu `/`. **Agent:** liquid-builder → css-builder · 0,75–1 · **Đầu vào:** T01.
- **Làm:** `<picture>` §8; `<source>` video từ `video.sources` (§8, chỉ mp4); `{% style %}` §6; tầng 4: ảnh/video cover, lớp phủ, lưới 9 vị trí, `content_width`, `fit_screen`/`adapt`; `index.json`: `slideshow` đầu `order`, 2–3 slide.
- **KHÔNG làm:** JS, thẻ script (03); trạng thái (04); style điều khiển/chữ/nút (carousel, preset, header-*).
- **File được phép sửa:** `sections/slideshow.liquid`, `blocks/_slide.liquid`, `templates/index.json`, `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Track dọc (end/start ≥ 48em) cần `--stf-carousel-height` (doc `carousel.liquid`): thiếu → slide chồng.
  2. Chữ/nút theo `color_scheme` slide, 0 font-size riêng (§3); thiếu token (spec §4) → FR + `/* MOVE→base.css */`.
  3. Lệch chủ đích (không P0/P1): font theo Theme settings (§12), điều khiển PRD-02, lớp phủ 40.
  4. `index.json`: giữ comment đầu, `transparent_header` false (G2a), không slide video.
  5. Video dọc: chọn theo `height` gãy (CH 2); không có mp4 → không render `<slide-video>`.
  6. (Từ re-review T01 P2, lead 2026-12-04) `--stf-slideshow-ratio` do `{% style %}` của `_slide` slide 1 phát, neo `#shopify-section-{{ section.id }}`: css-builder đọc biến này trong `{% stylesheet %}` của section (chế độ `adapt`), có giá trị dự phòng khi slide 1 không có ảnh. Chọn nguồn video theo CẠNH NGẮN (kế hoạch §8), không theo `height`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `slideshow_02.png`: chữ giữa ±8 px, nút cao 48 ±2, ảnh phủ kín; `fit_screen` = viewport ±1; `adapt` = tỉ lệ ảnh slide 1 ±1%; 375 ảnh mobile/3:4; 0 P0/P1 ngoài LƯU Ý 3 | rect + ảnh 1440/768/375 | design-fidelity-qa | ảnh, bảng | AC-2 |
| AC-T02-N2 | N | 9 vị trí × desktop/mobile đúng góc/cạnh; `content_width` giới hạn; tiêu đề 3× dài 0 tràn | đổi setting | design-fidelity-qa | ảnh | AC-2 |
| AC-T02-P1 | P | `/` slide 1 eager + `fetchpriority=high`, còn lại lazy; `<source>` có srcset/sizes; 0 preload; CSS ≤ 1,8 KB min (trần ước tính, chốt sau đo đầu) | curl + `css-size.cjs` | code-reviewer | HTML, byte | AC-3, 5 |
| AC-T02-A1 | A | Focus-visible CTA trên ảnh thấy (2.4.7); 320 và 1280@400% 0 cuộn ngang (1.4.10) | ảnh | a11y-auditor | ảnh | AC-6 |
| AC-T02-N3 | N | Slide video: `<source media>` mobile = mp4 ≤ 720p (`mobile_video` nếu có), mặc định = mp4 ≤ 1080p, 0 m3u8; poster ảnh dưới video | curl + bảng `video.sources` | code-reviewer | HTML, bảng | AC-4b |
| AC-T02-R1 | R | 0 khai báo lặp base.css mục 7 Reset (:295), 8 Kiểu chữ (:518), stylesheet carousel, trừ có chú thích; `{% style %}` chỉ custom property, 0 `:root`, 0 hard-code, 0 `!important`; `index.json` chỉ thêm `slideshow` đầu `order`, khóa khác default | bảng + grep + diff | code-reviewer | bảng dòng, diff | DoD 02 |
**Task xong khi:** như T01. **Lượt:** design-fidelity-qa, a11y-auditor, code-reviewer. **Đầu ra:** byte CSS, biến `--stf-slide*`, FR.

### Task.03 — Hành vi (video)
- **Mục tiêu:** phát/dừng video theo slide hiện (§7). **Agent:** js-builder + liquid-builder (thẻ script, nút) + css-builder (style nút) · 0,75–1 · **Đầu vào:** T02 `<source>`, fixture video (CH 1).
- **Làm:** custom element theo §7; `_slide`: `<script src defer>` (`asset_url`) chỉ khi có video. (Biên bản 2026-12-04, T03 review) Nút `<button type="button" class="slide__video-toggle">` trong `_slide.liquid` (liquid-builder; trong/cạnh `<slide-video>`, chỉ khi có video; icon `snippets/icon.liquid` name `pause`/`play`, đã có `assets/pause.svg`/`play.svg`; `aria-label` qua `t`, khóa mới `slideshow.pause_video`/`slideshow.play_video` trong `locales/en.default.json`). js-builder: nút bật/tắt cờ "người dùng dừng" (giữ dừng đến khi bấm phát, độc lập điều kiện tự động; `data-paused` carousel vẫn dừng video); cập nhật `aria-label` (CHỌN `aria-label` đổi theo trạng thái, KHÔNG `aria-pressed`); thuộc tính trạng thái `data-paused` trên nút; không đổi focus. (Biên bản 2026-12-04, T03 nút video) css-builder style `.slide__video-toggle` ngay ở T03: góc slide, không đè điều khiển carousel ở end/start/bottom và mobile; vùng chạm ≥ 24×24 (khuyến nghị 44); focus 2 lớp như CTA; forced-colors; chỉ token.
- **KHÔNG làm:** sửa `carousel-slider.js`; chọn nguồn bằng JS; CSS ngoài luật `.slide__video-toggle` (CSS còn lại ở 02/04).
- **File được phép sửa:** `assets/slide-video.js`, `blocks/_slide.liquid` (thẻ script, nút video (markup) và `{% stylesheet %}` chỉ luật `.slide__video-toggle`), `locales/en.default.json` (chỉ 2 khóa `slideshow.pause_video`/`play_video`).
- **LƯU Ý riêng:**
  1. IO `root` = track không thấy track rời viewport → thêm IO `root: null` cho "ra khỏi màn hình".
  2. `carousel-slider.js:119` đặt `data-paused` chỉ khi người dùng dừng/still mode, KHÔNG khi tab ẩn → tự nghe `visibilitychange`.
  3. 1 slide: `carousel-slider.js:17` thoát sớm → video vẫn phát khi thấy.
  4. Nhiều slide video = nhiều thẻ script → guard `customElements.get`; không `{% javascript %}`.
  5. `play()` reject (iOS tiết kiệm pin) → bắt, giữ poster.
  6. (Biên bản T03 review) WCAG 2.2.2: carousel chỉ tạo Pause khi autoplay, count ≤ 1 không controls → video lặp không có cách dừng; nút riêng hiện MỌI cấu hình, nằm ngoài vùng `aria-hidden` của video. Không sửa carousel dùng chung.
  7. (Chuyển từ T04) Nút video đặt góc không trùng điều khiển carousel ở 3 vị trí (end/start/bottom) × mobile; focus ≥ 3:1 trên ảnh trắng và đen (1.4.11). Thiếu CSS thì video đè nút, không click/focus được. Byte CSS nút: báo số, cộng vào trần CSS `_slide` (2.776/2.800 B), lead chốt.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | 3 slide (slide 2 video): slide 2 hiện → `paused=false`; sang slide 3 / pause carousel (2.2.2) / cuộn khỏi màn hình / tab ẩn → `paused=true`, hết điều kiện → phát lại; 2 instance độc lập | Playwright Chromium + Firefox (WebKit nợ nếu proxy mất phiên) | functional-qa | JSON | AC-4b |
| AC-T03-N2 | N | `currentSrc`: 375 → mp4 ≤ 720p, 1440 → 1080p (≤ 1080 nếu thiếu); JS tắt → poster hiện, 0 lỗi, 0 request mp4 | Playwright, `javaScriptEnabled:false` | functional-qa | JSON, ảnh | AC-4b |
| AC-T03-N3 | N | `outerHTML` section ×3: listener window/document trước = sau (CDP `getEventListeners`), 0 lỗi; 1 slide video vẫn phát | Playwright + CDP | functional-qa | JSON | AC-4b, 7 |
| AC-T03-P1 | P | 0 request mp4 trước khi slide video hiện; slide 1 video: mp4 bắt đầu sau `responseEnd` ảnh LCP, LCP = poster; 0 long task > 50 ms do `slide-video.js` | network + PerformanceObserver | perf-auditor | JSON | AC-4b, 5 |
| AC-T03-P2 | P | `slide-video.js` ≤ 1.650 B min (Biên bản 2026-12-04: 1 → 1,3 → 1,6 KB → 1.650 B), `defer`; trang không video: 0 request `slide-video.js` | `js-size.cjs` + curl | code-reviewer | byte, HTML | AC-5 |
| AC-T03-A1 | A | Video `aria-hidden` + `tabindex="-1"`: Tab order bằng slide không video (2.1.2); reduced-motion → 0 `play()`, 0 request mp4 | AX + Tab + emulate | a11y-auditor | log | AC-4b, 6 |
| AC-T03-A2 | A | Slide video có nút play/pause thấy và Tab tới được ở mọi cấu hình (autoplay tắt, 1 slide); bấm (chuột + Enter/Space) → `video.paused` đổi và giữ trạng thái người dùng chọn khi slide/viewport đổi; nhãn nút phản ánh cờ người dùng (giữ dừng → "Play video"; reduced-motion mặc định giữ dừng, bấm phát là hành động chủ động), `data-paused` trên nút khớp; tên accessible đổi đúng (2.2.2, 4.1.2, 2.1.1) | Playwright + Tab + CDP AX | a11y-auditor (Tab, tên) + functional-qa (`video.paused`, giữ trạng thái) | JSON, log | AC-4b, 6 |
| AC-T03-N4 | N | `.slide__video-toggle`: 0 px chồng `.carousel__controls` ở end/start/bottom × 1440/375; rộng và cao ≥ 24 px; không bị video đè (click được) | rect + ảnh | design-fidelity-qa | JSON, ảnh | AC-4b, 6 |
| AC-T03-A3 | A | Focus nút video 2 lớp, ≥ 3:1 trên ảnh trắng và đen; forced-colors thấy nút (1.4.11, 2.4.7) | `contrast-carousel-hero.cjs` mẫu + ảnh | a11y-auditor | bảng, ảnh | AC-6 |
| AC-T03-R1 | R | Diff ⊆ 3 file, `_slide` chỉ thêm thẻ script + nút video + luật `.slide__video-toggle`, locale chỉ 2 khóa; `disconnectedCallback` abort + disconnect mọi observer; 0 đọc layout (grep `getBoundingClientRect\|offset`); theme check 0 | diff + grep + lệnh | code-reviewer | file:dòng, log | DoD 03 |
**Task xong khi:** như T01 (10 AC: JS mới + nút video). **Lượt:** functional-qa, perf-auditor, a11y-auditor, design-fidelity-qa, code-reviewer. **Đầu ra:** element `slide-video`, byte JS.

### Task.04 — Trạng thái + tích hợp carousel
- **Mục tiêu:** 1 slide, không ảnh, trong suốt, slide ≥ 6; kiểm carousel trong slideshow. **Agent:** liquid-builder → css-builder · 0,5–0,75 · **Đầu vào:** T03.
- **Làm:** `placeholder_svg_tag` khi thiếu ảnh (giữ khung; có video không ảnh: CH 3); `data-transparent-header-ready` khi `transparent_header`; `_slide` thứ ≥ 6 không render (Biên bản G2a); fixture thêm 6 slide, 1 slide không ảnh.
- **KHÔNG làm:** sửa `carousel-slider.js`/`slide-video.js`/`site-header.*`.
- **File được phép sửa:** `sections/slideshow.liquid`, `blocks/_slide.liquid`, `assets/base.css` (chỉ 2 token FR-SL-1/2), `docs/foundation-requests.md` (trạng thái FR-SL-1/2 → ĐÃ ÁP).
- **LƯU Ý riêng:**
  1. Dấu trong suốt chỉ tác dụng khi section đầu `main` (luật `:has`, `impact-map`); không dùng `section.index`.
  2. Kiểm bật/tắt trên `/`: sửa TẠM `index.json`, trả trong `finally`, không stage.
  3. Placeholder cùng khung, nền = `background`/scheme → CLS 0.
  4. (Từ review T01 P2 #4, lead 2026-12-04) Kiểm thật: tắt một slide trong editor (hoặc `"disabled": true` trong fixture JSON) → số chấm, `count` và nhãn "i of N" khớp số slide render. `section.blocks` có chứa block disabled thì sửa `_slide` (bỏ qua block disabled khi đếm). Slide ≥ 6 và dấu trong suốt ĐÃ làm sớm ở T01 (Biên bản): T04 chỉ kiểm.
  5. (Từ T02, lead 2026-12-04, P2) css-builder: (a) fallback focus link ảnh khi không có `:has()` — `.slide__link:focus-visible{outline-offset:calc(var(--stf-border-bold)*-1)}` đặt TRƯỚC luật `:has` (`_slide.liquid:269`; nếu byte cho phép); (b) `.slide__content :is(a,button)` (:280) chưa phủ `summary, input, select` — ghi chú giới hạn; (c) D4 chuỗi cực đoan ở `content_width` xs tràn (fidelity vòng 1) — cân nhắc `overflow-wrap`/`max-height` hoặc ghi giới hạn.  6. (Người dùng "duyệt theo đề xuất" 2026-12-04) css-builder áp FR-SL-1 (`--stf-color-overlay`) và FR-SL-2 (`--stf-z-raised: 1`) vào `assets/base.css` theo đoạn dán sẵn trong `docs/foundation-requests.md` (FILE ĐƯỢC PHÉP SỬA thêm cho T04: `assets/base.css`, `docs/foundation-requests.md`), thay `rgb(0 0 0)` ở `_slide.liquid` và `z-index: 1` ở `slideshow.liquid` bằng token, gỡ chú thích `/* MOVE→base.css */`, đổi trạng thái FR thành ĐÃ ÁP. Báo byte base.css trước/sau (mục tiêu mềm 15 KB). Nút điều khiển carousel 36/24 px (< 44 khuyến nghị) = P2 mốc template, không sửa ở PRD-11.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | 3 slide: autoplay đổi sau `interval` ±0,5 s, lặp 3→1; pause/hover/focus dừng; prev/next/chấm/phím; end/start dọc ≥ 48em, còn lại ngang; reduced-motion + designMode không tự chạy; `shopify:block:select` slide 3 → hiện slide 3; `outerHTML` ×3 → 0 lỗi | `carousel-autoplay.cjs` + phát sự kiện | functional-qa | JSON | AC-1, 7 |
| AC-T04-N2 | N | 1 slide: 0 điều khiển, 0 request `carousel-slider.js`; 6 slide: 5 `.carousel__slide`, 5 chấm | curl + network | functional-qa | log | AC-1, 3 |
| AC-T04-N3 | N | `/` bật: header.top = slideshow.top ±1; tắt: slideshow dưới header đặc; không ảnh: placeholder, khung giữ cỡ | rect + ảnh 1440/375 | functional-qa | ảnh | AC-4 |
| AC-T04-N4 | N | Editor thật: chọn slide → tới slide đó; thêm/xóa/sắp slide; sửa setting nạp lại 0 lỗi | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-2, 7 |
| AC-T04-P1 | P | CLS = 0 (ghi riêng `hadRecentInput`): tải chặn font, module trễ, chuyển 3 slide (có slide video phát), pause; 2 chế độ cao × 1440/375; trong suốt bật | `cls-carousel.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Pause/play nhãn đổi (4.1.2); status "i of N" chỉ khi dừng (4.1.3); placeholder `aria-hidden`/alt rỗng (1.1.1) | CDP AX | a11y-auditor | log | AC-6 |
| AC-T04-R1 | R | 0 lặp tầng thấp (như T02-R1); CSS section + `_slide` ≤ 3,7 KB min (đo hiện 3.681 B; vượt thì báo số, lead chốt); diff ⊆ file được phép của T04; base.css: chỉ thêm 2 token FR-SL-1/2, báo byte trước/sau | bảng + `css-size` + diff | code-reviewer | bảng, byte | DoD 04 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** fixture 6 slide.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01–T04.
- **Làm:** khóa `slideshow.*` (nhãn region), dùng lại `carousel.*`; nhãn/`info`/option schema đủ (`image` 2800×1000, `mobile_image` 1200×1600, `video` tắt tiếng/lặp, 9 vị trí).
- **KHÔNG làm:** markup ngoài `t`, CSS.
- **LƯU Ý thêm (T03 review):** khóa `slideshow.pause_video`/`play_video` đã có từ T03; T05 kiểm đủ, không thừa, `aria-label` nút không cứng.
- **LƯU Ý thêm (Biên bản 2026-12-04, người dùng "ok"):** thêm `info` cho `overlay_opacity` của `_slide` ("Light images: increase to 60% so text stays readable") — khóa `t:` mới trong `en.default.schema.json`; mặc định 40% giữ nguyên. Thêm `info` cho setting `video` của `_slide` (Biên bản lead T03, P2 perf-auditor): "Also set an image: it is used as the cover and keeps the page fast" — poster `preview_image` tự sinh có thể gần trống khiến khung video thành LCP.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/slideshow.liquid`, `blocks/_slide.liquid` (chỉ `t`).
- **LƯU Ý riêng:** chỉ có locale `en`; `t` tự escape, không `| escape` (§13); nhãn region không lấy từ richtext.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, schema); 0 MissingTranslation; 0 khóa thừa | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Nhãn region 1,5× dài: tên accessible đủ, 320 0 cuộn ngang (1.4.10, 4.1.2) | thay DOM + AX | a11y-auditor | ảnh | AC-6 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; diff Liquid chỉ dòng `t` | lệnh + diff | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,5. A = theme 192388989224 (lead đẩy `dev` @1fd522c trước T06), B = theme dev nhánh t05.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/` mobile ≥ 10 lần xen kẽ: perf trung vị B ≥ A − 2, LCP B ≤ 2,5 s, CLS ≤ 0,1, phần tử LCP = ảnh slide 1 | `lighthouse-ab.mjs` | perf-auditor | summary.json | AC-5 |
| AC-T06-P2 | P | Liquid ms ghi số; DOM section ≤ 30 + 20/slide, không tính node của `svg.slide__placeholder` (Biên bản T06); byte CSS trong `styles.css`; ảnh slide 1 là request ảnh `/cdn/shop/files/` đầu tiên, priority High (`fetchpriority=high`); ảnh slide 2+ `loading="lazy"`, priority Low; trên fixture ≥ 2 slide có ảnh (`qa-hero-4`) LCP trung vị mobile ≤ 2,5 s (Biên bản T06) | `liquid-profile-file.cjs` + đếm + `tools/qa/img-requests.cjs` | perf-auditor | JSON | AC-3, 5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 (1 và 3 slide × 1440/375); `/` đúng 1 `h1`; focus vào link slide khác → slide đó hiện vào khung, focus luôn thấy (2.4.11, `carousel-focus-link.cjs`); forced-colors thấy điều khiển; reduced-motion không tự chạy; axe chạy cả trên fixture có ảnh không alt (`?view=qa-hero`) | Playwright + axe | a11y-auditor | log, ảnh | AC-6 |
| AC-T07-A2 | A | Ảnh sáng/tối (Files; thiếu → CHƯA KIỂM), lớp phủ 40: tiêu đề p10 ≥ 3:1, mô tả p10 ≥ 4,5:1 (1.4.3); ghi số 0/80 | `contrast-carousel-hero.cjs` mẫu | a11y-auditor | bảng | AC-6 |
| AC-T07-A3 | A | NVDA + VoiceOver: region, "slide i of N", pause | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- `section.blocks` không đọc được trong `_slide` → nhãn, ưu tiên ảnh, slide ≥ 6 gãy. Mặc định: T01 dừng, lead bàn.
- Sắp lại slide → h1 ở slide 2. Mặc định: chấp nhận, T07 chỉ đo `/`.
- Ảnh sáng dưới header trong suốt trượt tương phản (spec Q14). Mặc định: ghi số, P2 cho designer.
- Slide 1 video: mp4 tranh băng thông LCP. Mặc định: T03-P1 đo; trượt → lead bàn.
- Video chưa có khung hình che poster (đen)? Mặc định: T03-N2 chụp; che → báo lead.

## 5. Câu hỏi mở
1. Files store có video mp4 ngắn cho fixture? (người dùng; mặc định: tải 1 video ngang ≤ 15 s (+1 dọc cho `mobile_video`); chưa có → T02-N3, T03-* CHƯA KIỂM).
2. Chọn theo `height` (§8) gãy với video dọc 1080×1920 (lead; mặc định: so cạnh ngắn ≤ 720 / ≤ 1080).
3. Có video, không `image`: poster? (lead; mặc định: `video.preview_image` qua `image_tag`, cùng quy tắc ưu tiên/lazy).

## Lịch sử thay đổi
- 2026-12-04: theo Biên bản T06 (người dùng "ok" A): vế request ảnh của AC-T06-P2 đổi từ '= 1' sang 'slide 1 đầu + High, slide sau lazy Low, LCP ≤ 2,5 s' — Chromium tải sớm ảnh lazy trong track ngang; đo A/B không làm chậm LCP.
- 2026-12-04: theo Biên bản T06 (người dùng "Ok" A): AC-T06-P2 DOM không tính placeholder SVG; vế request ảnh đo trên fixture ≥ 2 slide có ảnh. Thêm phát hiện T06: `img.slide__image` thiếu alt khi ảnh không có alt → sửa ở nhánh fix/PRD-11-slideshow-image-alt (FIX-ALT-R1/A1/A2 ĐẠT); T07 fixture có ảnh để không sót lại.
- 2026-12-04: theo Biên bản §0 ("duyệt theo đề xuất" FR-SL-1/2; "lead, T03 xong" trần CSS 3,7 KB, người dùng "ok"): T04 thêm `assets/base.css` (2 token) và `docs/foundation-requests.md` vào file được phép; AC-T04-R1: trần CSS 1,8 → 3,7 KB min, diff ⊆ file được phép của T04, vế base.css.
- 2026-12-04: lập bản đầu (task-planner).
- 2026-12-04: theo Biên bản "T03 review" (người dùng "ok" (a), WCAG 2.2.2) và "lead, T03": T03 thêm nút play/pause video (locale 2 khóa, AC-T03-A2, trần JS 1,6 KB); T04 style nút (AC-T04-N5, A2, trần CSS báo số); T05 kiểm khóa.
- 2026-12-04: theo Biên bản "lead, T03 nút video": AC-T03-P2 trần JS 1,6 KB → 1.650 B; chuyển style `.slide__video-toggle` từ T04 sang T03 (LƯU Ý 7 → T03; AC-T04-N5/A2 → AC-T03-N4/A3; T03 thêm css-builder, `{% stylesheet %}` `_slide`; T03 10 AC); AC-T03-A2 ghi nhãn nút theo cờ người dùng + `data-paused`. Vì sao: nút không có CSS thì video đè, không click/focus được → không kiểm được A2 trong T03.
- 2026-12-04: theo Biên bản G2a + A1 (video): đóng CH cũ; thêm Task.03 (7 AC), T02-N3; T01 setting video; T07-A1 → 2.4.11; T02-R2 gộp T02-R1; mục 0, ước tính; CH mới 1–3.
