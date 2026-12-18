# slideshow-controls-all — kế hoạch task (PRD-11d)
Nguồn: `docs/plans/slideshow-controls-all.md` (KH, thay spec), 2026-12-18, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ: có JS (tiêu chí 1 §12.2), sửa snippet + JS dùng chung (tiêu chí 2).
**Rủi ro perf:** (a) ảnh LCP: gián tiếp, track dọc < 48em đặt slide 2–5 dưới slide 1, lịch lazy có thể đổi · (b) JS lúc tải: có, thanh chạy ở mobile · (c) xê dịch: có, track đổi hướng khi `:defined` · (d) mọi trang: có, CSS carousel vào `styles.css` → perf-auditor: có.

| Task | Áp dụng | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|
| Bước 0 | baseline | lead, functional-qa, perf-auditor | 0,25 ngày | trước mọi sửa | không |
| 01+02 | có | liquid-builder → css-builder | 0,5–1 ngày | Bước 0 | `feat/PRD-11d-slideshow-controls-all-t01-02-mobile-controls` |
| 03 | có | js-builder | 0,25–0,5 ngày | 01+02 | `feat/PRD-11d-slideshow-controls-all-t03-behavior` |
| 04 | N/A: không trạng thái mới; chạy/dừng PRD-11c chỉ dời khỏi media | | | | |
| 05 | N/A: 0 chuỗi mới; `info` sửa ở 01+02; chỉ có locale `en` | | | | |
| 06 | có | perf-auditor | 0,25 ngày | 03 | không |
| 07 | có | a11y-auditor, người dùng | 0,25 ngày | 03 | không |

Ước tính ban đầu, chưa hiệu chỉnh. Gộp 01+02 (11 AC).

## 1. AC block → AC task
AC-1: T02-N1, N4 · AC-2: T02-N4, T03-N3, T07-A2 · AC-3: T02-N2, T03-N1, N2 · AC-4: T02-N3 · AC-5: T02-P1, P2, T03-P1, T06-P1, P2 · AC-6: T02-A1, T03-A1, T07-A1, A2 · AC-7: T02-N1 (768/1440), N5, R1, R3, T03-N4, R1.

## 2. Thứ tự, fixture, lượt storefront
**Bước 0 (trên `dev`, trước khi sửa theme):**
1. Lead tạo **F2** `templates/index.qa-slideshow-controls-all.json` (gitignored, `?view=qa-slideshow-controls-all`): 4 `slideshow`, autoplay tắt, 3 `_slide-image`: S1 `end`+`fit_screen`, S2 `bottom`+`fit_screen`, S3 `end`+`adapt`, S4 `bottom`+`adapt`. Slide 1: chữ preset; slide 2: `xl`, tiêu đề 80 ký tự, subheading 120, 2 nút ~24; slide 3: không chữ. **F1** = `?view=qa-slideshow-controls` (PRD-11c: `end_on`, `bottom_on`, `bottom_off`).
2. Lead thêm env `VW`, `VH`, `TOUCH=1` (`hasTouch`+`isMobile`) vào `slideshow-controls-visual|a11y|progress|motion|cls.cjs` (mặc định 1440); ghi byte `css-size.cjs`, `js-size.cjs` của `dev` vào progress.
3. functional-qa: `slideshow-controls-regress.cjs capture <dir>` đủ H, C, T, A.
4. perf-auditor: `img-requests.cjs <F2> base.json` (375, 1440); `<F2>` = `"/?view=qa-slideshow-controls-all"`.

Script chạy từ `tools/` qua `preview.cjs`; đo cuộn giữa viewport + `settle()`. Script MỚI: `slideshow-controls-overlap.cjs <out> overlap|geometry` (design-fidelity-qa), `slideshow-controls-touch.cjs <out>` (functional-qa); lead nối README. Lượt storefront (MỘT agent mỗi lúc, trần ~22): 01+02 [N1, N2] [N3, N4] [N5] [P2] [A1]; 03 [N1, N2] [N3] [N4] [A1]; 06 [P1, P2]; 07 [A1].

## 3. Chi tiết

### Task.01+02 — `info`, minimal và cột Right mọi viewport
- **Mục tiêu:** KH §1, §2. **Đầu vào:** baseline Bước 0.
- **Làm:** (1) liquid-builder: `info` = "Applies on all screen sizes."; LiquidDoc nếu nhắc 48em. (2) css-builder: dời luật minimal (~dòng 418–514) ra mọi viewport; hover chỉ `(hover: hover)`. (3) luật `.carousel--controls-end` (cột dọc, xoay glyph, dot dọc, track dọc `overflow: hidden` + snap y) áp MỌI viewport, không khai lặp cho minimal; lề 16px < 48em, 32px ≥ 48em. (4) `slide-frame.liquid`: thêm biến lề inline-end `--stf-slide-…` (mặc định = `--stf-slide-px`, HTML không đổi); `slideshow.liquid` đặt `--stf-space-64` cho Right ở < 48em (inline-start giữ 24px; Bottom 24px hai bên). (5) ghi chú CSS.
- **KHÔNG:** sửa JS, HTML, `{% schema %}`; setting/chuỗi/token mới; luật `sides`, `bar`, thumbnail.
- **File được phép sửa:** `snippets/carousel.liquid`, `snippets/slide-frame.liquid`, `sections/slideshow.liquid`, `locales/en.default.schema.json`, `docs/plans/slideshow-controls-all.md`, `docs/tasks/slideshow-controls-all.md`.
- **LƯU Ý:**
  1. Grep 12-18: `end` = slideshow (minimal) và `qa-car-hero-end` (`qa-carousel.liquid:29`); quick view, gallery `bottom`/`sides`; thanh thông báo `bar`. G2a: `end` dọc mọi viewport; chỉ `qa-car-hero-end` đổi ở < 48em.
  2. Luật `scale` dot của khối end và của minimal cùng (0,3,1): nếu bẫy còn áp, khối minimal phải nằm SAU khối end, không thì dot desktop méo; không `!important`.
  3. Track dọc dưới `:defined`: `column` + `overflow: hidden` + snap y; KHÔNG `touch-action: none` (chặn cuộn trang). Chiều cao: `fit_screen` (100svh), `adapt` (3/4 < 48em, `slideshow.liquid:74`), giá trị lạ về `fit_screen`.
  4. Bottom 320: hàng 304 px, phải một hàng.
  5. < 48em `--stf-slide-px` = 24px (`slide-frame.liquid:203`), cột Right chiếm 52 px → chữ giao nếu không nới: chỉ inline-end = 64 (Right); biến mới nằm ở `slide-frame`, không chọc `.slide__content`; Bottom dải 52 < padding 64.
  6. Không hiệu ứng mới (§6). Sửa ghi chú "48em" ở `carousel.liquid:173`, `slideshow.liquid:54`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Điều khiển đúng KH §1 | `visual rest`, F1 `end_on`, `bottom_on`, 320×640, 375×812 (`TOUCH=1`), 768×1024, 1440×900, slide 1, sau `settle`. Right: `column`, cách mép phải 16 (< 48em) / 32 (≥ 48em) ± 0,5, tâm dọc = tâm track ± 1, icon `rotate(90deg)`, dot hiện tại 4×56. Bottom: hàng, cách đáy 16 ± 0,5, cao 36 ± 0,5. Cả hai: nền prev/next/dots alpha 0, pause đen 0,5 ± 0,02, nút 36×36, ô dot 24×24. 375 `TOUCH=1` sau chạm prev/next/pause: nền nút không chuyển trắng (hover chỉ `(hover: hover)`). 768/1440 = baseline. Không tính: vòng focus, `.slide__content` | design-fidelity-qa | bảng computed, ảnh | AC-1, AC-7 |
| AC-T02-N2 | N | Khe dot ổn định ở mobile | `visual motion`, VW 375, DPR 2, nền đen, F1 `end_on`, `bottom_on`; 1→2, 5→1: khe lệch ≤ 1 px, rect dots đổi ≤ 0,5 px. Không tính: lớp sáng | design-fidelity-qa | bảng mẫu | AC-3 |
| AC-T02-N3 | N | Chữ/CTA không giao điều khiển | `overlap overlap`, F2 S1–S4 × 320×640, 375×812 × slide 1, 2 × 9 giá trị `data-mpos` (script ghi lên `.slide`): giao giữa rect dòng chữ (`Range.getClientRects`) và `.button` với rect nút/`.carousel__dots` = 0 px² mọi ô; Right: bề rộng `.slide__content` ≥ 230 px ở 320 và ≥ 285 px ở 375. Bề rộng = vùng chữ thật (`clientWidth` − padding-inline) trong ngữ cảnh `isMobile` (không thanh cuộn). Không tính: padding rỗng, slide 3; S4 (Bottom + adapt) khi nội dung cao hơn khung − lề (có sẵn, Biên bản §0 2026-12-18, backlog) | design-fidelity-qa | bảng 144 ô, ảnh ô xấu nhất | AC-4 |
| AC-T02-N4 | N | Track đúng trục, đủ cao | `overlap geometry`, F2 S1–S4, 320, 375, sau `:defined`. Right: `column`, `overflow: hidden`, slide cao = `track.clientHeight` ± 1; `go(1)`, `go(2)` → `scrollTop` = i × clientHeight ± 1, `elementFromPoint` tâm track thuộc slide i. Bottom: `row`, `scrollLeft` = i × clientWidth ± 1 | design-fidelity-qa | log | AC-1, AC-2 |
| AC-T02-N5 | N | Nơi gọi khác không đổi | `regress compare <baseline> --parts H,C`: H 4 trang ngoài fixture 0 byte khác; C (quick view, gallery, thanh thông báo, `qa-carousel`; trang như PRD-11c) ở 375, 1440: 0 khác; `qa-car-hero-end` (`sections/qa-carousel.liquid`) ở ≥ 48em (1440) vẫn như baseline. Không tính: F1, T, A, và `qa-car-hero-end` ở < 48em (375; đổi có chủ đích, Biên bản §0 G2a) | functional-qa | log, mã thoát 0 | AC-7 |
| AC-T02-P1 | P | Không chuyển động mới, đúng ngân sách | Diff: 0 `transition`/`animation`/`@keyframes` mới, 0 `touch-action`; `css-size.cjs` carousel + slideshow + slide-frame tăng ≤ 220 B min so với Bước 0 = 12312 (người dùng chốt 2026-12-18 sau lần đo đầu +241; gộp 2 `@media` 48em liền kề) | code-reviewer | file:dòng, byte | AC-5 |
| AC-T02-P2 | P | CLS 0 ở mobile | `slideshow-cls.cjs` (JS trễ 2 s, Next ×3, Pause/Play, chặn font) `fit_screen`/`adapt` × 375, 1440; `slideshow-controls-cls.cjs` VW 375: CLS = 0 | perf-auditor | entry, mã thoát | AC-5 |
| AC-T02-A1 | A | A11y điều khiển ở mobile | `slideshow-controls-a11y.cjs <out> axe\|focus\|contrast\|forced`, F1 `end_on`, `bottom_on`, VW 320, 375 (axe thêm 1440), vị trí nghỉ: axe 0 vi phạm mọi mức trong `.slideshow` (gồm `target-size`), dot hiện tại 1/3/5; Tab: vòng focus ≥ 3:1 trên trắng và đen (2.4.7), không bị che (2.4.11); glyph, dot nghỉ ≥ 3:1 (1.4.11); `forcedColors`: 8 nút thấy, dot hiện tại phân biệt được với dot nghỉ (dài ≥ 10×) | a11y-auditor | log axe, ảnh | AC-6 |
| AC-T02-R1 | R | Đúng ranh giới | `git diff --stat` ⊆ file được phép; locale chỉ đổi `slideshow.settings.controls_position.info`; diff Liquid ngoài `{% stylesheet %}`/`{% comment %}`/`{% doc %}` = 0 dòng; luật `.carousel--controls-end` (cột, track dọc) nằm ngoài `@media`, 0 bản sao riêng cho minimal; `theme check --path .` 0 error, `validate_theme` sạch, upload 200 | code-reviewer | log, file:dòng | AC-7 |
| AC-T02-R2 | R | Code sạch, không lặp tầng thấp | §0.5 luật 1–5: 0 P1; 0 khai báo trùng `base.css` (mục 7, 8) hoặc luật sẵn của snippet, trừ dòng có lý do; 0 giá trị thô, 0 `!important`; `stylesheet-comments.cjs` 0 | code-reviewer | bảng khai báo → dòng base.css | DoD |
| AC-T02-R3 | R | `slide-frame` không đổi ở nơi khác | Grep nơi gọi `slide-frame` (render/include) ngoài slideshow; mỗi nơi (fixture/trang thật) ở 375, 1440 khi biến lề inline-end không được đặt: computed `padding-inline` = baseline Bước 0; HTML 0 byte khác. Không tính: slideshow Right < 48em | code-reviewer | bảng nơi gọi, computed trước/sau | AC-7 |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (§9) đạt, cổng lead qua. **Lượt kiểm:** design-fidelity-qa, functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Bàn giao:** selector `.carousel--controls-end`; `scroll-snap-type: y` ở Right mọi viewport (JS đọc trục); biến lề inline-end của `slide-frame`.

### Task.03 — thanh tiến độ mọi viewport
- **Mục tiêu:** KH §3: `isProgress` = có `data-progress`. **Đầu vào:** bàn giao 01+02.
- **Làm:** (1) bỏ `this.wide.matches` ở `get isProgress()` (dòng 224); (2) rà handler `wide` `change` (dòng 40–50); (3) sửa chú thích dòng 2, 9, 12, 45.
- **KHÔNG:** sửa CSS/Liquid; đổi chữ ký `go()` (`main-product.js` gọi).
- **File được phép sửa:** `assets/carousel-slider.js`.
- **LƯU Ý:**
  1. Giữ `this.wide`: `readAxis` chạy lại khi qua 48em (`qa-car-hero-end` đổi trục).
  2. Qua 48em có `data-progress`: không nhân đôi timer; nhánh `f.focus` theo "mode" (dòng 44–48) hết lý do: bỏ hoặc giữ kèm lý do.
  3. Chạm nút để lại focus không `:focus-visible`: không dừng thanh; chỉ Tab dừng.
  4. Right mobile: trục `y` từ lúc kết nối (dòng 205), ArrowUp/Down (dòng 289), glide dọc.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Thanh đầy đúng lúc ở mobile | `progress cycle 0`, `cycle 1`, VW 375 `TOUCH=1`, F1, không chạm/focus; 5 lần tự chuyển (gồm 5→1), bỏ lần đầu: mẫu cuối trước khi `aria-current` đổi (1 − scale) × 5000 ≤ 150 ms; khoảng giữa hai lần đổi 5000 ± 150 ms | functional-qa | bảng chu kỳ | AC-3 |
| AC-T03-N2 | N | Dừng/chạy lại ở mobile, qua 48em | VW 375 `TOUCH=1`, F1 `end_on`: `progress hold` (Tab vào prev 3 s: scale đổi ≤ 0,01); `progress reset` (tap Next ở ~3 s: scale ≤ 0,05 trong 100 ms, chuyển kế sau 5000 ± 200 ms; Pause: `data-paused`, scale 1 trong 100 ms); `progress resize` 375 → 1440 → 375: `aria-current` đổi đúng 1 lần mỗi 5000 ± 200 ms | functional-qa | log | AC-3 |
| AC-T03-N3 | N | Vuốt ở mobile | `slideshow-controls-touch.cjs`, F2 S1 (Right), S2 (Bottom), 375×812 `hasTouch`+`isMobile`; vuốt = CDP `Input.synthesizeScrollGesture` (`gestureSourceType: 'touch'`, tâm track, speed 800), đo sau `settle`. Right: `yDistance` −300 → `aria-current`, `track.scrollTop` giữ, `scrollY` tăng ≥ 150; `xDistance` ±200 → `aria-current`, `scrollTop`, `scrollLeft` giữ; tap Next, Next, dot 1 → slide 2, 3, 1. Bottom: `xDistance` −200 → slide 2 trong 1 s; `yDistance` −300 → `scrollY` tăng ≥ 150 | functional-qa | log, mã thoát | AC-2 |
| AC-T03-N4 | N | Hồi quy JS dùng chung | `regress compare --parts H,C,T,A`: T lệch ≤ 200 ms mỗi mốc, A cùng pass/fail; `carousel-glide.cjs chromium all` thoát 0; `product-media-follow.cjs chromium` 0 MISMATCH | functional-qa | log | AC-7 |
| AC-T03-P1 | P | Không hiệu ứng bằng JS | Diff: 0 `requestAnimationFrame`, `setInterval`, `.animate(`, đọc layout mới, `style` mới; `js-size.cjs` ghi nhận | code-reviewer | file:dòng, byte | AC-5 |
| AC-T03-A1 | A | Bàn phím, thông báo, giảm chuyển động ở mobile | `slideshow-controls-motion.cjs <out> keys\|tab\|reduced`, VW 375 `TOUCH=1`, F1 `end_on`: Enter/Space đổi Pause ↔ Play và nhãn (4.1.2, 2.2.2); tự chuyển 2 lần, `[data-carousel-status]` không đổi; Tab thật dừng thanh ≥ 6 s; ArrowDown/Up trên track đổi slide (2.1.1); `reducedMotion`: không tự chuyển 7 s, đổi slide ≤ 100 ms | a11y-auditor | log | AC-6 |
| AC-T03-R1 | R | Ranh giới, code sạch | `git diff --stat` = 1 file; §0.5 luật 1–5: 0 P1; nhánh không `data-progress` không đổi; dọn khi ngắt kết nối; `theme check --path .` 0 error | code-reviewer | bảng luật, file:dòng | AC-7 |

**Task xong khi:** như 01+02. **Lượt kiểm:** functional-qa, a11y-auditor, code-reviewer. **Bàn giao:** `data-running`, `data-paused`, `--stf-carousel-interval` mọi viewport.

### Task.06 — Performance (rà soát)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Lịch nạp ảnh không xấu đi | `img-requests.cjs <F2>` 375, 1440: request ảnh đến load + 2 s ≤ baseline Bước 0; LCP vẫn là ảnh slide 1 S1 | perf-auditor | JSON so baseline | AC-5 |
| AC-T06-P2 | P | Trang chủ giữ điểm | `lighthouse-store-cookie.mjs "/" mobile\|desktop 5`, `BLOCK` theo CLAUDE §1: trung vị Performance ≥ 91, Accessibility = 100 | perf-auditor | `summary-*.json` | AC-5, AC-6 |

Nhóm N, A, R: không áp dụng, chỉ đo.

### Task.07 — A11y (rà soát)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Tích hợp | F2: `slideshow-t07-a11y.cjs <out> axe\|tab\|forced <F2>` 375, 1440: axe 0 vi phạm mọi mức trong `.slideshow`, Tab tới mọi nút không bị che; `slideshow-controls-reflow.cjs <out> <F2>`: 320×256 không cuộn ngang (1.4.10) | a11y-auditor | log, ảnh | AC-6 |
| AC-T07-A2 | A | Người kiểm | iPhone thật (Safari + VoiceOver) ở `/`: Right vuốt dọc cuộn trang, không đổi slide; Bottom vuốt ngang sang slide 2 (vế của T03-N3 mà CDP không mô phỏng được snap, 2026-12-18); đọc đúng tên nút, slide hiện tại, Pause/Play, im khi tự chạy | người dùng | xác nhận | AC-2, AC-6 |

Nhóm N, P, R: không áp dụng, chỉ rà soát.

## 4. Rủi ro và bàn giao
- `docs/impact-map.md`: thêm `snippets/slide-frame.liquid` vào file chung cần đối chiếu (doc-writer, nhánh C2); AC-T02-R3 là phép đối chiếu.
- File người dùng đang sửa (`CLAUDE.md`, `config/settings_data.json`, JSON group/template, `site-header.liquid`, `header-nav.liquid`): không sửa, không stage; `index.json` đổi thì chụp lại baseline `/`.
- Merge cuối block: dừng theme dev trước; sau merge khởi động lại + `theme-dev-resync.cjs` (CLAUDE §13).

## 5. Câu hỏi mở
Không còn; hai câu cũ đã quyết (Biên bản KH §0, G2a).

Lịch sử: 2026-12-18 bản đầu. 2026-12-18 (G2a): `end` dọc mọi viewport (AC-7 loại `qa-car-hero-end` < 48em, CSS trần 200 B), thêm `slide-frame.liquid` + biến inline-end, N3 rộng 230/285, R3; đóng Câu hỏi 1, 2. 2026-12-18 (T02): P1 trần 220 B (người dùng); N3 ngoại lệ S4 nội dung vượt khung adapt + bề rộng = vùng chữ thật isMobile (người dùng "A"); N5 U1 hai cách hiểu: H lệch chỉ ở khoảng trắng trong thẻ mở `<carousel-slider>` (`\r\n` → `\n\n`, do css-builder dựng lại file từ blob LF; blob commit giống nhau vì autocrlf) → lead quyết hiểu theo ngữ nghĩa HTML (DOM, thuộc tính, class 0 khác) = ĐẠT. 2026-12-18 (T03): N3 vế Bottom vuốt ngang → slide 2 chuyển T07-A2 (CDP không chốt snap, F1 PRD-11c cũng vậy). N4 U1 lead quyết: (a) T `fixture-end_on@767` lệch mốc đầu −1,47 s và hover → chạy tiếp phần còn lại là thay đổi CÓ CHỦ ĐÍCH (F1 có `data-progress`, nay chế độ tiến độ PRD-11c áp < 48em: dừng tạm giữ thời gian còn lại; khoảng giữa các mốc 5003/5002 ms) → ĐẠT, baseline T@767 cũ hết hiệu lực; (b) `carousel-glide.cjs` N2 kỳ vọng cũ "ngang dưới 48em" lỗi thời theo G2a → lead sửa script (end giữ dọc), chạy lại thoát 0.
