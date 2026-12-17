# slideshow-controls — kế hoạch task (PRD-11c)
Nguồn: `docs/plans/slideshow-controls.md` (KH, thay spec), 2026-12-17, task-planner. Trạng thái: ĐÃ DUYỆT (lead, 2026-12-17).

## 0. Tóm tắt
**Đường:** đầy đủ: có JS và sửa snippet dùng chung (trượt tiêu chí 1, 2 của §12.2).
**Rủi ro perf:** (a) ảnh LCP: không, không đụng ảnh · (b) JS lúc tải: có, `carousel-slider.js` · (c) trạng thái xê dịch: có, dot dời khi đổi slide · (d) file nạp mọi trang: có, CSS snippet vào `styles.css` → perf-auditor: có.
| Task | Áp dụng | Agent | File | Cỡ | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| Bước 0 | baseline | lead, functional-qa | fixture, `tools/qa/` | S | trước mọi sửa | không |
| 01+02 | có | liquid-builder → css-builder | `carousel.liquid`, `slideshow.liquid`, `en.default.schema.json` | M | Bước 0 | `feat/PRD-11c-slideshow-controls-t01-02-controls` |
| 03 | có | js-builder | `carousel-slider.js` | M | 01+02 | `…-t03-behavior` |
| 04 | N/A | trạng thái chạy/dừng: CSS ở 01+02, JS ở 03 | | | | |
| 05 | N/A | 0 chuỗi mới; đổi chuỗi option vị trí nằm ở 01+02 | | | | |
| 06 | có | perf-auditor | không sửa | S | 03 | không |
| 07 | có | a11y-auditor, người dùng | không sửa | S | 03 | không |

Cỡ M vẫn dưới trần 1 ngày (chưa hiệu chỉnh).

## 1. AC block → AC task
| AC block | AC task |
|---|---|
| AC-1 | T02-N1 |
| AC-2 | T02-N2 |
| AC-3 | T02-N3, T03-N1, T03-N2, T03-N3 |
| AC-4 | T02-P1, T02-P2, T03-P1, T03-P2, T06-P1 |
| AC-5 | T02-A1, T02-A2, T03-A1, T07-A1, T07-A2, T06-P1 |
| AC-6 | T02-N4, T03-N4, T02-R1, T03-R1 |

## 2. Thứ tự, fixture, lượt storefront
**Bước 0 (trên `dev`, TRƯỚC khi sửa file theme):**
1. Lead tạo `templates/index.qa-slideshow-controls.json` (gitignored, `?view=qa-slideshow-controls`): 3 section `slideshow`, mỗi section 5 `_slide-image`, interval 5, thứ tự `end_on`, `bottom_on` (autoplay bật), `bottom_off` (tắt). Slide lẻ `overlay_color` #ffffff, chẵn #000000, opacity 80 (trần setting). Nền THUẦN: script tiêm `.slide__overlay{background:#fff}` hoặc `#000` và ẩn `.slide__content`.
2. functional-qa viết `slideshow-controls-regress.cjs capture|compare <dir>`, chạy `capture`:
   - **H** (HTML thô từ máy chủ, không phải DOM; bỏ `v=…` trong URL; KHÔNG tính `qa-car-hero-start`, vì vị trí `start` bị gỡ): mọi `<carousel-slider>…</carousel-slider>` ở `/` (announcement bar), `/?view=qa-carousel`, `/products/<h>`, `/products/<h>?section_id=quick-view`, fixture. `<h>` = `short-sequinned-strappy-dress`.
   - **C** (computed mọi thuộc tính + rect của controls và con cháu, kể cả `::before`/`::after`; slide 1, không hover, sau `settle`): fixture ở 375×812, 767×900; các nơi gọi khác ở 375, 1440 (quick view mở dialog).
   - **T** (mốc đổi `aria-current`): fixture `end_on` ở 767 và `qa-car-hero-end` ở 1440: 3 chu kỳ; rồi hover ở giây 2 trong 2 s, rời chuột.
   - Lưu kèm kết quả `carousel-autoplay.cjs "/?view=qa-carousel"`.

Script chạy từ `tools/` qua `preview.cjs` (`noPopup`), env `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD MSYS_NO_PATHCONV=1`; section đang đo cuộn vào giữa viewport (section ngoài khung tự dừng). Ảnh và số đo để ngoài thư mục theme.

| Lượt (mỗi lúc MỘT agent) | AC |
|---|---|
| 0 functional-qa | `capture` |
| 01+02: a, b design-fidelity-qa | a: N1, N3 · b: N2, P2 |
| 01+02: c functional-qa · d a11y-auditor | c: N4 · d: A1, A2 |
| 03: a, b functional-qa | a: N1, N2 · b: N3, N4 |
| 03: c perf-auditor · d a11y-auditor | c: P2 · d: A1 |
| 06 perf-auditor · 07 a11y-auditor | P1 · A1 |

code-reviewer không dùng storefront. Script MỚI khác: `slideshow-controls-visual.cjs <outDir> rest|motion` (design-fidelity-qa), `slideshow-controls-progress.cjs cycle|hold|reset` (functional-qa), `slideshow-controls-a11y.cjs <outDir> contrast|axe|motion` (a11y-auditor). Lead thêm dòng README.

## 3. Chi tiết

### Task.01+02 — khung và style `minimal`
- **Mục tiêu:** KH §1, §2, chưa cần JS mới. **Đầu vào:** baseline Bước 0; hình `Desktop/Sources/carousel__controls_style.png`.
- **Làm:** (1) liquid-builder: `controls_style` trong `{% doc %}` (bỏ qua với `bar`; không dùng với `thumbnails`/`sides`), class, `data-progress`, dòng gọi ở slideshow; (2) css-builder: toàn bộ CSS trong `@media (min-width: 48em)`, gồm keyframes, `data-running`/`data-paused`, forced-colors; (1b) liquid-builder: bỏ vị trí bên trái: gỡ option `start` ở schema slideshow và nhánh `start` trong Liquid của section (giá trị cũ rơi về `end`); locale schema: gỡ `options.start`, `options.end` = "Right"; gỡ `start` khỏi doc và Liquid của snippet; (2b) css-builder: gỡ mọi luật và ghi chú CSS `carousel--controls-start`, rút gọn `:is(end, start)` mà không đổi kết quả của `end`; (3) ghi chú CSS vào `{% comment %}` trên thẻ, biến `--stf-carousel-interval` vào doc.
- **KHÔNG:** sửa JS; luật `minimal` trong slideshow.liquid; setting, chuỗi, token mới (chỉ gỡ/đổi nhãn như 1b); luật biến thể khác.
- **File được phép sửa:** `snippets/carousel.liquid`, `sections/slideshow.liquid`, `locales/en.default.schema.json`, `docs/plans/slideshow-controls.md`, `docs/tasks/slideshow-controls.md`.
- **LƯU Ý:**
  1. Chưa có JS mới thì `data-running` không bao giờ xuất hiện: animation chỉ dựa vào `animation-play-state` sẽ đứng ở 0, thanh rỗng. Dùng `var(--stf-carousel-interval, 0s)` + fill `both` (0s = trạng thái cuối, đầy) hoặc cách khác đạt N3.
  2. Luật cột dọc sẵn có `… .carousel__dot:not([aria-current='true'])::before { scale: 1 0.2 }` (0,3,1) và `[aria-current]::before` (0,2,1) bóp méo dot nếu không ghi đè đủ đặc hiệu; không `!important`. Khối forced-colors cũ (0,1,1) cũng sẽ thua luật mới.
  3. `drop-shadow` nhân theo alpha của nguồn: dot mờ 50% có bóng nhạt một nửa. Độ mờ đặt ở màu pseudo, không `opacity` trên nút; cần thì chồng hai bóng. A1 chặn.
  4. Glyph xám khi hover KHÔNG lấy `--stf-scheme-*` (scheme tối cho chữ sáng trên đĩa trắng): `color-mix` từ `--stf-color-overlay` và `--stf-color-on-media`; đĩa đen 50% cũng vậy (`--stf-color-scrim` là 70%).
  5. `clip-path` và `translate` theo trục vật lý, `writing-mode` không đổi chúng: dọc `0 X`, ngang `X 0`, RTL `-X 0`. Chừa sẵn (dài − 4px) ở cuối `.carousel__dots` để dot cuối không đè nút kế.
  6. `::after` của dot vừa rời phải co và mờ cùng nhịp `::before`; transition phải khai ở cả dot hiện tại lẫn dot nghỉ, nếu không một chiều sẽ nhảy.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Nghỉ và hover đúng KH §1 | `visual rest`: `end_on`, `bottom_on` × 768, 1440, sau `settle`. Nghỉ: prev/next nền alpha 0, glyph trắng, có `drop-shadow`; pause nền đen alpha 0,5 ± 0,02; nền `.carousel__dots` alpha 0; nút 36×36; dot nghỉ 4×4, hiện tại 56×4 (± 0,5). Hover từng nút: nền #fff, glyph ≥ 4,5:1, prev/next hết bóng. `hover: none` (768, `hasTouch`): chạm nút, nền không trắng. Không tính: vòng focus | design-fidelity-qa | bảng computed, ảnh | AC-1 |
| AC-T02-N2 | N | Khe dot không đổi trong lúc chuyển | `visual motion`, 1440, nền đen, DPR 2; `end_on`, `bottom_on`, `bottom_on` với `dir=rtl`; bước 1→2, 2→1, 1→4, 5→1. Dừng mọi `CSSTransition` của dot, đặt `currentTime` 0…600 ms mỗi 60 ms, chụp, đo đoạn sáng bằng pixel: mọi khe giữa hai dot kề lệch ≤ 1 CSS px so với lúc nghỉ; rect `.carousel__dots` đổi ≤ 0,5 px. Không tính: animation của lớp sáng và của slide | design-fidelity-qa | bảng mẫu → khe | AC-2 |
| AC-T02-N3 | N | Chưa có JS mới, thanh vẫn đầy | fixture, 1440, nền đen, JS bản `dev`: sau 2 s ở từng section, đoạn trắng sáng của dot hiện tại dài 56 ± 1 px | design-fidelity-qa | ảnh, số px | AC-3 |
| AC-T02-N4 | N | Hồi quy nơi gọi khác và < 48em | `regress compare`. H: 4 trang ngoài fixture khác 0 byte; fixture chỉ khác class `carousel--controls-minimal` và `data-progress` (section autoplay bật). C: 0 khác biệt. Không tính: T | functional-qa | log, mã thoát 0 | AC-6 |
| AC-T02-P1 | P | Chỉ chuyển động thuộc tính cho phép, đúng ngân sách | Đọc diff: transition/animation mới chỉ gồm `clip-path`, `translate`, `scale`, `opacity`, `color`, `background-color`, `filter`; dot dùng `calc(2 * var(--stf-duration-base))` và `--stf-ease-out`. `css-size.cjs ../snippets/carousel.liquid` ≤ 9.500 B min (lead chốt sau lần đo đầu 9.448 B, 2026-12-17; trần ước tính cũ 8.331) | code-reviewer | file:dòng, byte | AC-4 |
| AC-T02-P2 | P | CLS 0 khi chuyển | `carousel-glide-cls.cjs` (`/`, 1440 và 375): CLS = 0, mã thoát 0 | design-fidelity-qa | log | AC-4 |
| AC-T02-A1 | A | Thấy được trên trắng và đen (1.4.11) | `a11y contrast`, 1440, DPR 2, `end_on`, tiêm nền trắng rồi đen, không hover. Nền trắng: pixel bóng tối nhất trong vòng 3 px quanh mép glyph prev/next, dot nghỉ, dot hiện tại ≥ 3:1 so với #fff. Nền đen: glyph, dot nghỉ ≥ 3:1 so với #000. Glyph pause ≥ 3:1 với đĩa trên cả hai nền | a11y-auditor | bảng số, ảnh | AC-5 |
| AC-T02-A2 | A | Axe, focus, forced-colors | `a11y axe`, từng section, 1440 và 768, vị trí nghỉ: axe 0 vi phạm mọi mức (gồm `target-size`), phạm vi `.slideshow`. Tab qua prev, 5 dot, pause, next: vòng focus ≥ 3:1 trên nền trắng và đen (2.4.7). `forcedColors: 'active'`: 8 nút nhìn thấy, dot hiện tại dài hơn dot nghỉ ≥ 10 lần | a11y-auditor | log axe, ảnh | AC-5 |
| AC-T02-R1 | R | Đúng ranh giới | `git diff --stat` ⊆ file được phép; slideshow.liquid thêm đúng 1 tham số; `{% schema %}` chỉ mất option `start`; locale schema chỉ đổi 2 khóa ở `controls_position.options`; 0 đổi `base.css`; grep `controls-start` và `options.start` của slideshow trong sections/, blocks/, snippets/, assets/, locales/ (trừ `qa-*`) = 0; `theme check --path .` 0 error, `validate_theme` sạch | code-reviewer | log | AC-6 |
| AC-T02-R2 | R | Code sạch, đúng tầng | §0.5 luật 1–5: 0 P1; 0 khai báo lặp `base.css` (mục 7, 8) hoặc luật sẵn có của snippet, trừ dòng có lý do; 0 giá trị thô, 0 `!important`; `stylesheet-comments.cjs` 0 chú thích | code-reviewer | bảng khai báo → dòng base.css, bảng luật | DoD |

- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (§9) đạt, cổng của lead qua.
- **Bàn giao:** `data-progress` (Liquid in khi `minimal` + autoplay); CSS đọc `data-running`, `data-paused`, `--stf-carousel-interval` (có đơn vị, ví dụ `5000ms`); tên keyframes và pseudo mang lớp sáng.

### Task.03 — hành vi
- **Mục tiêu:** thanh và bộ đếm khớp nhau (KH §3). **Đầu vào:** bàn giao 01+02.
- **Làm:** (1) đặt `--stf-carousel-interval` lúc kết nối; (2) `data-running` theo `isRunning`; (3) giữ thời gian còn lại khi dừng tạm; (4) đếm lại từ đầu khi đổi slide hoặc bấm Play; (5) cập nhật chú thích đầu file.
- **KHÔNG:** đổi chữ ký `go()` (`main-product.js` gọi); sửa CSS/Liquid; `requestAnimationFrame`, `element.animate()`.
- **File được phép sửa:** `assets/carousel-slider.js`.
- **LƯU Ý:**
  1. Vuốt/lăn trên track ngang đi qua IntersectionObserver → `show(i, true)`, KHÔNG gọi `sync()`: dot đổi, thanh về 0 nhưng bộ đếm vẫn cũ. N3 chặn.
  2. `sync()` bị gọi nhiều lần khi trạng thái không đổi (observer, focusin giữa hai nút): không được đếm lại hay trừ thời gian hai lần.
  3. Đổi slide trong lúc đang hover/focus (bấm Next) phải đưa thời gian còn lại về đủ dù đang dừng.
  4. Dưới 48em giữ nhịp cũ (AC-6) dù gốc có `data-progress`: chỉ giữ thời gian còn lại khi `min-width: 48em` khớp; qua mốc 48em thì đếm lại từ đầu (Câu hỏi 1).
  5. `animationend` của lớp sáng nổi bọt tới `handleEvent`: giữ phép so `event.target !== slide`. Hết giờ do `setTimeout` quyết, không do `animationend` (base.css rút animation còn 0,01 ms khi giảm chuyển động).
  6. `disconnectedCallback` xóa timer và trạng thái; gắn lại (editor) không nhân đôi bộ đếm.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Đầy đúng lúc chuyển | `progress cycle`, `end_on` và `bottom_on`, 1440, không hover/focus; 5 lần tự chuyển liền (gồm 5→1), bỏ lần đầu. Mẫu mỗi khung `scale` của lớp sáng: ở mẫu cuối trước khi `aria-current` đổi, (1 − scale) × 5000 ≤ 150 ms; khoảng giữa hai lần đổi 5000 ± 150 ms | functional-qa | bảng chu kỳ | AC-3 |
| AC-T03-N2 | N | Dừng tạm rồi chạy tiếp | `progress hold`, `end_on`, 1440: ~2 s sau khi đổi slide, giữ 3 s bằng (a) hover, (b) focus prev, (c) cuộn section ra ngoài, (d) giả lập tab ẩn, (e) hover hai lần 1 s. Khi giữ: scale đổi ≤ 0,01. Tổng thời gian CHẠY giữa hai lần đổi 5000 ± 200 ms. Không tính: thời gian giữ | functional-qa | bảng 5 ca | AC-3 |
| AC-T03-N3 | N | Đếm lại; Pause thì đầy | `progress reset`, 1440. Bấm Next, bấm dot 4 (`end_on`), vuốt cảm ứng (`bottom_on`), đều ở ~3 s: trong 100 ms scale ≤ 0,05; lần tự chuyển kế sau 5000 ± 200 ms thời gian chạy. Pause: có `data-paused`, không `data-running`, scale 1 trong 100 ms. Play (chuột còn trên nút): từ ≤ 0,05, chuyển sau 5000 ± 200 ms | functional-qa | log | AC-3 |
| AC-T03-N4 | N | Nơi khác giữ nhịp cũ | `regress compare`: H, C như AC-T02-N4; T lệch baseline ≤ 200 ms mỗi mốc; `carousel-autoplay.cjs "/?view=qa-carousel"` cùng danh sách pass/fail như baseline; `carousel-glide.cjs chromium all` mã thoát 0 | functional-qa | log | AC-6 |
| AC-T03-P1 | P | Không chạy hiệu ứng bằng JS | Diff: 0 `requestAnimationFrame`, `setInterval`, `.animate(`; 0 đọc layout mới; `style` chỉ thêm `--stf-carousel-interval`; `js-size.cjs` ghi nhận (trước 2.418 B gz, không trần) | code-reviewer | file:dòng, byte | AC-4 |
| AC-T03-P2 | P | CLS 0 khi thanh chạy | fixture `end_on`, `bottom_on`, 1440, chặn font, 12 s tự chạy + Next ×3 + Pause/Play; observer `layout-shift` (cả shift ngay sau thao tác): nguồn nằm trong `.carousel__controls` = 0 | perf-auditor | entry | AC-4 |
| AC-T03-A1 | A | Bàn phím, thông báo, giảm chuyển động | `a11y motion`, `end_on`, 1440. Enter/Space đổi Pause ↔ Play và nhãn (4.1.2, 2.2.2); 2 lần tự chuyển: `[data-carousel-status]` không đổi; bấm Next: đổi đúng slide (4.1.3). `reducedMotion: 'reduce'`: không tự chuyển trong 7 s, thanh đầy, đổi slide xong trong 100 ms | a11y-auditor | log | AC-5 |
| AC-T03-R1 | R | Ranh giới, code sạch | `git diff --stat` = 1 file; §0.5 luật 1–5: 0 P1; mọi nhánh mới đi sau điều kiện `data-progress`; timer và listener dọn khi ngắt kết nối; `theme check --path .` 0 error | code-reviewer | bảng luật, file:dòng | AC-6 |

- **Task xong khi:** như 01+02. **Bàn giao:** `data-running`, `--stf-carousel-interval` (JS ghi, CSS đọc).

### Task.06 — Performance (rà soát)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Trang chủ giữ điểm | `lighthouse-store-cookie.mjs "/" mobile\|desktop 5` qua gzip-proxy, `BLOCK` theo CLAUDE §1: trung vị Performance ≥ 91, Accessibility = 100 ở cả hai | perf-auditor | `summary-*.json` | AC-4, AC-5 |

Nhóm N, A, R: không áp dụng, chỉ đo.

### Task.07 — A11y (rà soát)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Tích hợp trên `/` | `slideshow-t07-a11y.cjs <outDir> axe\|tab\|forced "/"`, 1440 và 375: axe 0 vi phạm mọi mức trong section slideshow; Tab tới mọi nút, không bị header che; viewport 320×256 không cuộn ngang (1.4.10) | a11y-auditor | log, ảnh | AC-5 |
| AC-T07-A2 | A | Người kiểm | NVDA + Chrome, VoiceOver + Safari ở `/`: đọc đúng tên nút, slide hiện tại, Pause/Play; không đọc khi tự chạy. Nhìn chuyển động dot ở 1440: giãn và co ăn khớp | người dùng | xác nhận | AC-2, AC-5 |

Nhóm N, P, R: không áp dụng, chỉ rà soát.

## 4. Rủi ro
- 9 JSON trong `sections/`, `templates/`, cùng `site-header.liquid`, `header-nav.liquid` đang có thay đổi của người dùng: không sửa, không stage. Người dùng đổi `index.json` giữa chừng thì chụp lại baseline của `/`.
- `clip-path`, `filter` có vẽ lại (§6 ưu tiên `transform`/`opacity`); KH đã chốt, vùng nhỏ; T03-P2 và T06-P1 canh.

## 5. Câu hỏi mở (lead đã duyệt cả ba mặc định, 2026-12-17)
1. KH §3 (giữ thời gian còn lại khi có `data-progress`) ngược AC-6 (< 48em nhịp và HTML như trước), vì máy chủ không biết bề rộng. Mặc định: JS xét thêm 48em; HTML slideshow được khác ở class, `data-progress`, `data-running`, `--stf-carousel-interval`.
2. Vòng focus của dot hiện tại: ô 24px (thanh 56px thò ra) hay ôm cả thanh? Mặc định: ô 24px, vì KH giữ vòng hiện có.
3. Bấm Next khi thanh mới đầy một phần: lớp sáng của dot cũ bật đầy rồi co. Mặc định: chấp nhận, người dùng xem ở T07-A2.

Lịch sử: 2026-12-17 bản đầu. 2026-12-17 (lead): người dùng bỏ vị trí bên trái → thêm 1b, 2b, sửa N1, R1, fixture còn 3 section. 2026-12-17 (lead): P1 nâng trần CSS lên 9.500 B; N4 phần H: slideshow ở `/` được khác đúng như fixture. 2026-12-17 (lead): T03-N3 thêm ca bấm Next bằng chuột thật rồi rời chuột (`slideshow-controls-progress.cjs nextmouse 0`, không BLUR) → chạy tiếp từ 0, chuyển sau 5000 ± 200 ms; focus bàn phím vẫn dừng (N2b).
