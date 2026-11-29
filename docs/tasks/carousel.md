# carousel — kế hoạch task (PRD-02)
Nguồn: spec, kế hoạch (ĐÃ CHỐT 2026-11-29), `_roadmap.md` #2. task-planner. Trạng thái: ĐÃ DUYỆT (2026-11-29).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS → vi phạm; (2) snippet + asset dùng chung mới (PRD-03, 11) → vi phạm; (3) 0 setting; trạng thái chạy/dừng, 1 slide, dọc/ngang → > 3, vi phạm; (4) không ảnh → đạt; (5) không dữ liệu động → đạt.
**Rủi ro perf:** (a) ảnh LCP: không (ảnh slide thuộc PRD-11) · (b) JS lúc tải: có (module chạy khi connect, 2 IntersectionObserver, timer; chỉ trang có carousel) · (c) xê dịch: có (scroll chuyển slide, đổi trục khi `:defined`/qua 48em, đổi icon pause/play) · (d) file mọi trang: không → perf-auditor cấp block: **có**.
3,25–4 ngày (chưa hiệu chỉnh).

| Task | Áp dụng | Agent chính | File | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet, locale, fixture | 0,5 | PRD-01 ở `dev` | `feat/PRD-02-carousel-t01-frame` |
| 02 Style + CSS tầng 04 | có, gộp | css-builder | `{% stylesheet %}`, FR | 0,75–1 | 01 | `feat/PRD-02-carousel-t02-content-style` |
| 03 Hành vi | có | js-builder | JS, snippet 1 dòng | 0,75 | 02 | `feat/PRD-02-carousel-t03-behavior` |
| 04 Trạng thái JS | có | js-builder | JS | 0,5–0,75 | 03 | `feat/PRD-02-carousel-t04-states` |
| 05 i18n | có | liquid-builder | locale, snippet | 0,25 | 04 | `feat/PRD-02-carousel-t05-i18n` |
| 06 Perf | cấp block (b, c) | perf-auditor | — | 0,25 | 05 | `perf/PRD-02-carousel-t06` nếu đổi file |
| 07 A11y | cấp block (2.2.2, nền 2 PRD) | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-02-carousel-t07` nếu đổi file |

CSS trạng thái gộp vào 02. KHÔNG gộp 03+04 (> 1 ngày).
Snippet: 01 markup → 02 CHỈ `{% stylesheet %}` → 03 CHỈ thẻ script → 04 không sửa (thiếu thuộc tính: báo lead) → 05 chuỗi/`{% doc %}`.

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 điều hướng, lặp vòng, `aria-current` | T01-N1, T03-N1, T03-N2 | N |
| 2 autoplay, dừng, reduced-motion, editor | T04-N1..N3 (editor thật: nợ PRD-03, kế hoạch §11) | N |
| 3 vị trí, trục, < 48em, 1 slide | T01-N2, T02-N1, T02-N2, T03-N3 | N |
| 4 a11y | T01-A1, T02-A1, T02-A2, T03-A1, T04-A1, T05-A1, T07-A1, A2 | A |
| 5 perf | T02-P1, T02-P2, T03-P1, T04-P1, T06-P1, P2 | P |
| 6 nhiều instance, Section Rendering | T01-N1, T03-N4, T04-N4 | N |
| 7 theme check, chuỗi, token | T01-R1, T02-R1, R2, T03-R1, T04-R1, T05-N1, R1 | N, R |
Lỗ hổng: editor thật (AC-2).

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 ∥ 07. PRD-01 đã merge `dev`. Gọi `snippets/icon.liquid` (`arrow-left`, `arrow-right`, `pause`, `play` có trong `assets/`). Dùng `tools/qa/preview.cjs`, `minify-stylesheet.cjs`. Loại `#PBarNextFrame` khỏi axe/CLS.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** snippet đúng §5, chưa CSS/JS; fixture. **Agent:** liquid-builder · 0,5 ngày · **Đầu vào:** kế hoạch §3–5, §11.
- **Làm:** `{% doc %}` 10 tham số + ví dụ slide (ghi: nơi gọi khai `--stf-carousel-height` trên `carousel-slider` cho hero dọc); markup §5, track có `tabindex="0"`; `aria-live` ban đầu `off` nếu autoplay và count > 1, khác thì `polite`; 6 khóa `carousel.*`; fixture: bar 3, hero 3 × end/start/bottom (hero dọc đặt `--stf-carousel-height` trên `carousel-slider`), 1 slide, 2 instance, slide có link + `<input>`, trang cao > 2 viewport.
- **KHÔNG làm:** CSS (02), script/JS (03).
- **File được phép sửa:** `snippets/carousel.liquid` (mới), `locales/en.default.json`, `docs/specs/carousel.md`, `docs/plans/carousel.md`, `docs/tasks/carousel.md`, `docs/plans/overlay-dialog.md` (dòng Biên bản PRD-01 chờ commit). Tạo, KHÔNG stage: `sections/qa-carousel.liquid`, `templates/index.qa-carousel.json`.
- **LƯU Ý riêng:**
  1. `{id}-track` là đích `aria-controls` của nhiều nút: `id` escape, 2 instance khác id.
  2. Tham số lạ: `variant` → `hero`; `controls_position` → `end`, bỏ qua với `bar`; `interval` rỗng/≤ 0 → 5.
  3. `count` ≤ 1: không `.carousel__controls`, không `data-autoplay`; snippet không bọc slide.
  4. Track `tabindex="0"` (G2a): không thì axe `scrollable-region-focusable` trượt.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Fixture render đúng §5 (prev → chấm → pause → next, trước track, `aria-controls`=id track); 0 id trùng | curl `?view=qa-carousel`, 0 lệch | code-reviewer | HTML + bảng | AC-1, 6 |
| AC-T01-N2 | N | 1 slide: 0 nút, 0 `data-autoplay`; bar: 0 chấm; tham số lạ → mặc định LƯU Ý 2 | curl, bảng tổ hợp | code-reviewer | HTML | AC-3 |
| AC-T01-P1 | P | 0 `script`/`style`/`stylesheet`; DOM điều khiển ≤ 6 + 1/chấm; báo CẢ HAI số (có và không tính `span.icon` + con) | đếm, grep | code-reviewer | 2 số đếm | AC-5 |
| AC-T01-A1 | A | axe 0 vi phạm, TRỪ `target-size` (2.5.8 — kiểm ở AC-T02-A1 khi có CSS); gồm `scrollable-region-focusable` = 0; track `tabindex="0"` focus được bằng Tab; region tên = `label`, slide group "x of y" (4.1.2, 1.3.1, 2.1.1) | Playwright + axe, Tab | a11y-auditor | log, ariaSnapshot | AC-4 |
| AC-T01-R1 | R | File ⊆ danh sách; fixture không trong `git status`; theme check 0 error; fixture HTTP 200 | `git status`, theme check, curl | code-reviewer | log | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **DoD:** CLAUDE.md mục 9. **Lượt:** code-reviewer, a11y-auditor.
- **Đầu ra:** class `carousel__{controls,button,prev,next,pause,dots,dot,track,slide}`, `carousel--{hero,bar}`, `--controls-{end,start,bottom}`; `data-autoplay/interval/label-*`; 6 khóa; bảng instance fixture.

### Task.02 — Style (+ CSS trạng thái tầng 04)
- **Mục tiêu:** bố cục §6, icon theo `[data-paused]`, forced-colors. **Agent:** css-builder · **Ước tính:** 0,75–1 ngày · **Đầu vào:** class/fixture T01; Biên bản (2)–(8), §6.
- **Làm:** ngang mặc định (snap x, ẩn thanh cuộn); dọc chỉ dưới `:defined` + ≥ 48em + end/start; nút 2.25rem theo overlay-dialog:164; chấm hiện tại dài hơn; FR.
- **KHÔNG làm:** markup, JS, `base.css`, chiều cao hero/màu bar (PRD-03/11).
- **File được phép sửa:** `snippets/carousel.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Vị trí điều khiển KHÔNG phụ thuộc `:defined`; chỉ trục/overflow đổi.
  2. Dọc `overflow-y: hidden`; track `block-size: var(--stf-carousel-height, auto)` (nơi gọi khai trên `carousel-slider`; slide `block-size: 100%`); < 48em luôn bottom, `48em` theo base.css:183.
  3. Bar: nhìn prev | nội dung | next | pause dù DOM điều khiển trước track (Tab khác thứ tự nhìn: chấp nhận).
  4. Không lặp reset `button`, `:focus-visible`, reduced-motion, `:where(.icon)`; cỡ icon qua `--stf-icon-size`.
  5. `.carousel__controls` `visibility: hidden` khi `:not(:defined)` (giữ chỗ, tránh nút chết; G2a); `:defined` bật lại.
  6. Độ mờ chấm chưa có token (spec §12.3): `/* MOVE→base.css */` + FR, vẫn ≥ 3:1. Thử dọc không JS: `addInitScript` define class rỗng.
  7. Kiểu nút hero "c1": mọi điều khiển hero (prev/next/pause) nền tròn tối mờ `--stf-carousel-dim`, icon `--stf-carousel-fg`; dải chấm nằm trong pill tối; KHÔNG `drop-shadow`; focus điều khiển hero 2 lớp (outline sáng + quầng tối). `data-paused` chỉ trên root: CSS chọn `carousel-slider[data-paused]`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440/768: end mép phải dọc, start mép trái, bottom giữa đáy; 375: cả 3 ở đáy; bar: mũi tên hai bên, pause góc phải; so `Sources/` mức bố cục 0 lệch P0/P1 | rect sai số ≤ 1px; ảnh 3 viewport × 4 cấu hình | design-fidelity-qa | bảng, ảnh | AC-3 |
| AC-T02-N2 | N | Chưa defined: snap x mọi cấu hình; defined ≥ 48em end/start: y, `overflow-y` hidden; `[data-paused]` hiện play, ẩn pause; chưa defined: `.carousel__controls` `visibility: hidden`, defined: `visible`, rect không đổi; hero dọc đặt `--stf-carousel-height` thì track cao đúng giá trị | computed | design-fidelity-qa | log | AC-3 |
| AC-T02-P1 | P | CSS min ≤ 3482 B (trần ước tính, chốt sau lần đo đầu); transition chỉ transform/opacity | `minify-stylesheet.cjs`; grep | code-reviewer | byte, grep | AC-5 |
| AC-T02-P2 | P | 0 shift từ `.carousel*` (không `hadRecentInput`) ở define, đổi trục (1440↔375), đổi `data-paused`; tổng CLS trang ≤ 0.1; trang cao | PerformanceObserver ×3, lọc `sources[].node` | perf-auditor | log | AC-5 |
| AC-T02-A1 | A | Nút, chấm ≥ 24×24 (2.5.8, giữ 2.25rem); icon mũi tên/pause so nền tròn tối ≥ 3:1; nền tròn và pill so nền slide sáng (~#fff) ≥ 3:1 (ranh giới); chấm thường và chấm hiện tại so pill tối ≥ 3:1 (1.4.11); focus 2 lớp ≥ 3:1 so nền slide sáng VÀ tối (2.4.7) | fixture 2 nền slide; công thức WCAG nêu số, đo pixel tiếp giáp (không dùng điểm tối nhất của vùng); axe `target-size` = 0 | a11y-auditor | bảng tỉ lệ, log axe | AC-4 |
| AC-T02-A2 | A | 320px/400% 0 cuộn ngang (1.4.10); forced-colors thấy nút/chấm, chấm hiện tại khác hình dạng; axe 0 (gồm `scrollable-region-focusable` = 0, track `tabindex="0"` còn nguyên) | emulate + axe | a11y-auditor | ảnh, log | AC-4 |
| AC-T02-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc của snippet tầng 3 được render (`icon`), trừ khai báo có chú thích lý do | đối chiếu dòng base.css/icon.liquid | code-reviewer | bảng | DoD 02 |
| AC-T02-R2 | R | 0 hard-code ngoài `/* MOVE→base.css */`, `48em`, system color; FR có CSS sẵn dán; file ⊆ danh sách; theme check 0 error | grep, `git diff --stat` | code-reviewer | log | AC-7 |
8 AC (gộp 2 tầng). **Task xong khi:** mọi AC ĐẠT, DoD tầng 02 và 04 đạt, cổng lead qua. **DoD:** mục 9; CSS ≤ 3482 B, 0 shift từ `.carousel*`. **Lượt:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer.
- **Đầu ra:** `scroll-snap-type` x/y; hợp đồng `[data-paused]`; token; FR id.

### Task.03 — Hành vi (JS)
- **Mục tiêu:** `<carousel-slider>` điều hướng, lặp vòng, slide hiện tại, dọn; thẻ module. **Agent:** js-builder · **Ước tính:** 0,75 ngày
- **Đầu vào:** markup T01, trục CSS T02; kế hoạch §7.
- **Làm:** guard `customElements.get`; IO root=track, 0.6 → `aria-current`; `scrollTo` theo trục; phím; `matchMedia('(min-width:48em)')`; `AbortController`; thêm `<script src="{{ 'carousel-slider.js' | asset_url }}" type="module"></script>` CHỈ in khi `count > 1` (G2a).
- **KHÔNG làm:** autoplay, pause, `aria-live`, editor (04); CSS; markup khác.
- **File được phép sửa:** `assets/carousel-slider.js` (mới), `snippets/carousel.liquid` (chỉ thẻ script).
- **LƯU Ý riêng:**
  1. Trục đọc computed `scroll-snap-type` MỘT lần khi connect và khi media đổi; offset chỉ đọc lúc chuyển; 0 đọc layout trong callback.
  2. `behavior` chọn trong JS (`instant` khi reduced-motion); base.css không chặn `smooth` truyền tay.
  3. Phím chỉ khi focus trong; bỏ qua `input/textarea/select/[contenteditable]`; `preventDefault` chỉ phím đã xử lý.
  4. Số slide lấy từ DOM; cuối → đầu scroll lùi: chấp nhận.
  5. n thẻ module cùng URL chạy 1 lần; vẫn guard.
  6. `data-paused` chỉ trên root `carousel-slider` (T03 không đặt lên phần tử khác).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | ≥ 2 slide, bấm prev/next/chấm → đúng slide (cuối↔đầu), đúng 1 chấm `aria-current="true"`; 4 cấu hình × 3 engine; 0 lỗi console | Playwright | functional-qa | log | AC-1 |
| AC-T03-N2 | N | ← → (ngang) / ↑ ↓ (dọc) khi focus trong → chuyển; trong `<input>` hoặc focus ngoài: 0 chuyển | Playwright 3 engine | functional-qa | log | AC-1 |
| AC-T03-N3 | N | ≥ 48em end/start: `scrollTop` đổi, `scrollLeft` 0; resize < 48em: ngang, vuốt touch được | Playwright 1440→375 | functional-qa | log | AC-3 |
| AC-T03-N4 | N | 2 instance độc lập; thay `outerHTML` section ×3 chạy đúng, listener `document`/`window` không tăng | CDP `getEventListeners` | functional-qa | log | AC-6 |
| AC-T03-P1 | P | Ghi byte gzip (trần chung ở T04-P1); 0 `offset*`/`getBoundingClientRect`/`getComputedStyle` trong callback IO/scroll/timer | esbuild + gzip; grep | code-reviewer | byte, grep | AC-5 |
| AC-T03-A1 | A | Tab: prev → chấm → next → nội dung slide, 0 bẫy (2.1.1, 2.1.2); focus link slide ẩn → slide vào khung, chấm cập nhật | Playwright Tab | a11y-auditor | log Tab | AC-4 |
| AC-T03-R1 | R | File ⊆ danh sách, snippet +1 dòng; không jQuery/`{% javascript %}`/event công khai; theme check 0 error | `git diff --stat`, grep | code-reviewer | log | AC-7 |
**Task xong khi:** mọi AC ĐẠT, DoD tầng đạt, cổng lead qua. **DoD:** mục 9. **Lượt:** functional-qa, a11y-auditor, code-reviewer.
- **Đầu ra:** hàm chuyển, signal, chỉ số hiện tại.

### Task.04 — Trạng thái JS (autoplay, tạm dừng, aria-live)
- **Mục tiêu:** autoplay lặp vòng, điều kiện dừng, pause/play, `aria-live`, editor. **Agent:** js-builder · 0,5–0,75 ngày
- **Đầu vào:** hàm chuyển + signal T03; `[data-paused]` T02; `data-*` T01.
- **Làm:** `setTimeout` theo `data-interval`; dừng khi hover, focus trong, ra viewport, tab ẩn, người dùng pause; không chạy khi reduced-motion/`Shopify.designMode`; `shopify:block:select` theo `data-block-id`; `section:select` dừng.
- **KHÔNG làm:** CSS; snippet ngoài phần được phép bên dưới.
- **File được phép sửa:** `assets/carousel-slider.js`; `snippets/carousel.liquid` (liquid-builder, CHỈ: phần tử `role="status"` ẩn trực quan `[data-carousel-status]`, `data-label-slide` trên root khi count > 1, 1 câu doc; Biên bản plans §0 2026-11-29).
- **Làm thêm (Biên bản 2026-11-29):** ghi "x of y" vào `[data-carousel-status]` khi slide đổi do người dùng hoặc khi đang dừng, KHÔNG ghi khi tự chạy; sửa 5 P2 code-reviewer: lọc deselect theo phần tử, `go` chỉ khi i ≥ 0, IO lấy entry cuối, đặt lại timer sau vuốt, `shopify:block:select` gắn cho MỌI carousel kể cả không autoplay (plan AC-2).
- **LƯU Ý riêng:**
  1. Pause của người dùng là cờ riêng (G2a): bấm Play khi focus/hover trong → chạy ngay, dừng lại khi rời rồi vào lại.
  2. Cảm ứng có `pointerenter` không `pointerleave` → chỉ tính `pointerType === 'mouse'`.
  3. Reduced-motion/designMode lúc connect: đặt paused (`data-paused`, nhãn Play, `polite`).
  4. `block:select`: lọc `[data-block-id]` trong element, chuyển `instant`; Shopify doc chưa tra.
  5. `disconnectedCallback`: `clearTimeout` + disconnect cả 2 IO.
  6. `data-paused` chỉ đặt/gỡ trên root `carousel-slider` (CSS T02 chỉ đọc ở đó).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Autoplay 5 s: chuyển mỗi 5 ± 0,3 s, cuối → 1; pause: 0 chuyển trong 12 s, nhãn "Play"; bấm lại chạy, "Pause" | Playwright 3 engine | functional-qa | mốc thời gian | AC-2 |
| AC-T04-N2 | N | Dừng khi hover chuột, focus trong, ra viewport, tab hidden; hết điều kiện thì chạy lại (trừ user pause); bấm Play khi focus trong → chuyển slide kế sau ≤ interval + 0,3 s, 0 cần rời focus | Playwright từng điều kiện | functional-qa | log | AC-2 |
| AC-T04-N3 | N | `reducedMotion` hoặc `Shopify.designMode` (addInitScript): 0 tự chuyển; CustomEvent `shopify:block:select` (`detail.blockId`) → slide đó; `section:select` → dừng; carousel KHÔNG autoplay (mô phỏng: xóa `data-autoplay`) cũng nhảy slide khi `shopify:block:select` | Playwright | functional-qa | log | AC-2 |
| AC-T04-N4 | N | 2 instance độc lập (pause A, B vẫn chạy); thay `outerHTML`: 0 timer cũ bắn, 0 lỗi | đếm chuyển 15 s | functional-qa | log | AC-6 |
| AC-T04-P1 | P | Tổng JS ≤ 1843 B min+gzip; không `setInterval` | esbuild + gzip; grep | code-reviewer | byte | AC-5 |
| AC-T04-A1 | A | Track `aria-live` off khi tự chạy, polite khi dừng, kể cả dừng tạm do hover/focus (4.1.3); nhãn Pause/Play đổi (4.1.2); dừng được mọi lúc (2.2.2) | đọc thuộc tính qua các trạng thái | a11y-auditor | log | AC-4 |
| AC-T04-A2 | A | Khi đang dừng, bấm Next/Prev/chấm/phím → `[data-carousel-status]` có text "x of y" mới; khi tự chạy → text không đổi (4.1.3) | Playwright đọc textContent trước/sau, cả hai trạng thái | a11y-auditor | log | AC-4 |
| AC-T04-R1 | R | Chỉ JS và phần status của snippet đổi; theme check 0 error | `git diff --stat` | code-reviewer | log | AC-7 |
**Task xong khi:** mọi AC ĐẠT, DoD tầng đạt, cổng lead qua. **DoD:** mục 9; JS ≤ 1843 B. **Lượt:** functional-qa, a11y-auditor, code-reviewer.
- **Đầu ra:** bảng trạng thái → `data-paused`/`aria-live`/nhãn; hướng dẫn editor cho PRD-03.

### Task.05 — i18n
- **Mục tiêu:** 0 chuỗi cứng, 6 khóa đủ. **Agent:** liquid-builder · **Ước tính:** 0,25 · **Đầu vào:** snippet + JS sau 04.
- **Làm:** rà snippet, JS (chỉ đọc `data-label-*`); `{% doc %}` ví dụ `slide_label` qua `t`. **KHÔNG làm:** CSS/JS, fixture.
- **File được phép sửa:** `locales/en.default.json`, `snippets/carousel.liquid` (chuỗi/`{% doc %}`).
- **LƯU Ý:** chỉ có `en`; `label` nơi gọi dịch; `go_to_slide`/`slide_label` có `{{ index }}`/`{{ count }}`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi hiển thị cứng trong snippet, JS | grep | code-reviewer | grep | AC-7 |
| AC-T05-A1 | A | Nút render "Previous slide", "Next slide", "Pause", "Go to slide 2 of 3" từ khóa (4.1.2) | curl fixture | code-reviewer | HTML | AC-4 |
| AC-T05-R1 | R | JSON hợp lệ; 0 `MissingTranslation`; theme check 0 error; file ⊆ danh sách | theme check | code-reviewer | log | AC-7 |
Nhóm P: không áp dụng (chỉ chuỗi). **Task xong khi:** mọi AC ĐẠT, DoD đạt, cổng lead qua. **Lượt:** code-reviewer. **Đầu ra:** khóa cho doc-writer.

### Task.06 — Perf cấp block
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Module không chặn render, 1 request dù 2 instance; trang không carousel 0 request | Lighthouse trung vị 3 + network | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | 375, CPU 4×, trang cao: task dài nhất lúc connect ≤ 50 ms; CLS (không `hadRecentInput`) 0 qua tải + 3 autoplay + 3 bấm | trace, trung vị 3 lần lạnh | perf-auditor | trace | AC-5 |
Lighthouse thật ở mốc template.

### Task.07 — A11y cấp block
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 vi phạm: 4 cấu hình × scheme-1/2 × 1440/375 × chạy/dừng | Playwright + axe | a11y-auditor | log | AC-4 |
| AC-T07-A2 | A | NVDA, VoiceOver đọc "carousel" + tên, "slide x of y", Pause/Play, khi dừng báo slide mới | bước cho người dùng | người dùng (CHỜ NGƯỜI, mốc template) | ghi chép | AC-4 |

## 4. Rủi ro và điểm cần người quyết
1. Trần CSS 1843 → 3277 → 3482 B min (Biên bản 2026-11-29, người dùng "ok" rồi "c1"; do kiểu nút "c1"); Vượt ≤ 20% sau đo đầu: lead chốt một câu.
2. Track ngang ẩn thanh cuộn → axe `scrollable-region-focusable`: đã xử lý bằng `tabindex="0"` (T01-A1, T02-A2).
3. Không JS/JS lỗi: điều khiển `visibility: hidden` khi `:not(:defined)` (T02-N2); slide vẫn vuốt/cuộn được.
4. Smooth scroll dọc Safari cũ; focus slide ẩn tự cuộn: chấp nhận (kế hoạch §12).
5. Editor thật: AC-2 phần editor CHƯA KIỂM, nợ PRD-03.

## 5. Câu hỏi mở
Không còn.

## Lịch sử thay đổi
- 2026-11-29 task-planner: lập bản đầu.
- 2026-11-29 task-planner: nhập 7 câu trả lời G2a; DỰ THẢO → ĐÃ DUYỆT; sửa T01 (LƯU Ý 4, P1, A1), T02 (LƯU Ý 5, N2, A2), T04-N2; bỏ Câu hỏi mở.
- 2026-11-29 task-planner: AC-T01-A1 bỏ target-size (thuộc tầng style), chuyển kiểm sang AC-T02-A1 — sau khi a11y-auditor Task.01 báo target-size 20×27 px do chưa CSS.
- 2026-11-29 task-planner: theo Biên bản plans §0: trần CSS 1843 → 3277 B (T02-P1, DoD, §4; trần JS 1843 B T04-P1 giữ); T02-P2, T02-A1 theo kiểu nút "c"; thêm LƯU Ý T02-7, T03-6, T04-6 (`data-paused` chỉ trên root).
- 2026-11-29 task-planner: theo Biên bản plans §0 (người dùng "Ok"): T04 thêm vùng `[data-carousel-status]` + `data-label-slide` (snippet, liquid-builder), sửa 5 P2 T04; thêm AC-T04-A2, mở rộng AC-T04-N3, R1.
- 2026-11-29 task-planner: AC-T02-A1 trượt lần 1 với kiểu "c"; theo Biên bản plans §0 (người dùng "c1"): kiểu nút "c" → "c1" (nền tròn tối mờ `--stf-carousel-dim`, icon `--stf-carousel-fg`, chấm trong pill tối, bỏ drop-shadow, focus 2 lớp); T02-P1, DoD, §4 trần 3277 → 3482 B; T02-A1 viết lại (icon/nền tròn ≥ 3:1, nền tròn/pill so slide sáng ≥ 3:1, chấm so pill ≥ 3:1, focus 2 lớp ≥ 3:1 trên nền sáng và tối, đo pixel tiếp giáp); LƯU Ý T02-7 sang "c1".
