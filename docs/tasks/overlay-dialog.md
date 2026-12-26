# overlay-dialog — kế hoạch task (PRD-01)
Nguồn: `docs/specs/overlay-dialog.md`, `docs/plans/overlay-dialog.md` (ĐÃ CHỐT 2026-11-29), `_roadmap.md` #1. Ngày 2026-11-29, task-planner. Trạng thái: ĐÃ DUYỆT (2026-11-29).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS → vi phạm; (2) sửa `layout/theme.liquid` + snippet dùng chung → vi phạm; (3) 0 setting, trạng thái: mở/đóng, nội dung dài cuộn = 2 → đạt; (4) không ảnh → đạt; (5) không dữ liệu động → đạt.
**Rủi ro perf:** (a) ảnh LCP: không (không ảnh, dialog ẩn lúc tải) · (b) JS lúc tải: có (script `defer` mọi trang, gắn 1 listener) · (c) xê dịch: có (khóa cuộn `overflow:hidden` làm mất thanh cuộn → trang dịch ngang; transition mở/đóng) · (d) file mọi trang: có (`layout/theme.liquid`) → perf-auditor cấp block: **có**.
Ước tính ban đầu, chưa hiệu chỉnh (`docs/progress.md` chưa có số giờ thực tế).

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet (markup), locale, fixture | 0,5–0,75 ngày | FIX-01 đã merge `dev` | `feat/PRD-01-overlay-dialog-t01-frame` |
| 02-04 Style + Trạng thái | có, gộp | css-builder | snippet `{% stylesheet %}`, FR | 0,75–1 ngày | 01 | `feat/PRD-01-overlay-dialog-t02-04-style-states` |
| 03 Hành vi | có | js-builder | `assets/overlay-dialog.js`, `layout/theme.liquid` (1 dòng) | 0,5–0,75 ngày | 02-04 | `feat/PRD-01-overlay-dialog-t03-behavior` |
| 05 i18n | có | liquid-builder | locale, snippet | 0,25 ngày | 03 | `feat/PRD-01-overlay-dialog-t05-i18n` |
| 06 Perf | cấp block (rủi ro b, c, d) | perf-auditor | — (nhánh chỉ khi đổi file) | 0,25 ngày | 05 | `perf/PRD-01-overlay-dialog-t06` nếu có |
| 07 A11y | cấp block (thành phần modal nền của 5 PRD) | a11y-auditor | — | 0,25 ngày | 05 | `a11y/PRD-01-overlay-dialog-t07` nếu có |

Gộp 02+04: cùng file, một `{% stylesheet %}`, một agent; trạng thái là CSS thuần (`@starting-style`, khóa cuộn, reduced-motion, forced-colors); ≤ 1 ngày; vẫn qua DoD 02 và 04. 02-04 trước 03: `command` gốc mở được trên Chromium để kiểm CSS; JS cần panel phủ kín dialog.

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| 1 mở/đóng/focus/inert/khóa cuộn, 3 trình duyệt, fallback | T03-N1, T03-N2, T03-A1, T0204-N2 | N, A |
| 2 bố cục 4 biến thể 1440/375 | T0204-N1 | N |
| 3 chỉ body cuộn, 320 px/400% | T0204-N2, T0204-A2 | N, A |
| 4 a11y (icon X ≥ 3:1 so với nền nút, 1.4.11; nút không viền) | T01-A1, T0204-A1, T0204-A2, T03-A1, T05-A1, T07-A1, T07-A2 | A |
| 5 perf | T0204-P1, T0204-P2, T03-P1, T06-P1, T06-P2 | P |
| 6 nhiều instance, editor | T01-N2, T03-N4 (editor thật: CHƯA KIỂM, nợ ở PRD-03 theo kế hoạch §11) | N |
| 7 theme check, 0 chuỗi cứng, token | T01-R1, T0204-R2, T03-R1, T05-N1, T05-R1 | N, R |
Không lỗ hổng, trừ phần editor thật của AC-6.

## 2. Thứ tự và phụ thuộc
FIX-01 (`fix/FIX-01-p1-cleanup-t01-02`) CHƯA merge `dev` → dừng trước t01 (git-branch-manager). Sau đó tuần tự 01 → 02-04 → 03 → 05 → 06 ∥ 07. Gọi `snippets/icon.liquid` + `assets/close.svg` (có sẵn). `tools/qa/` CHƯA CÓ: script CLS/DOM/computed viết mới và lưu `tools/qa/` theo CLAUDE 14.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** snippet đúng hợp đồng DOM kế hoạch §5, chưa CSS/JS; fixture cho mọi task sau. **Agent:** liquid-builder · **Ước tính:** 0,5–0,75 ngày
- **Đầu vào:** kế hoạch §3–5, §11.
- **Làm:** `{% doc %}` 8 tham số; markup §5; scheme mặc định theo biến thể; khóa `accessibility.close`; fixture: 4 biến thể, 2 instance cùng biến thể, scheme-1/2, nội dung dài, tiêu đề 1,5×, nút `command="show-modal"`.
- **KHÔNG làm:** CSS (02-04), JS và `layout/theme.liquid` (03).
- **File được phép sửa:** `snippets/overlay-dialog.liquid` (mới), `locales/en.default.json`, `docs/specs/overlay-dialog.md`, `docs/plans/overlay-dialog.md`, `docs/tasks/overlay-dialog.md`. Tạo, KHÔNG stage: `sections/qa-overlay-dialog.liquid`, `templates/index.qa-overlay-dialog.json`.
- **LƯU Ý riêng:**
  1. `title` rỗng → dialog không tên (axe `aria-dialog-name`); mặc định `{% doc %}` ghi bắt buộc (Câu hỏi 2).
  2. `drawer_color_scheme` kiểu `color_scheme` (settings_schema.json:1891): class phải ra `color-scheme-N` khớp css-variables:320; kiểm trên HTML render.
  3. DOM sát trần 10 element (dialog, panel, header, h2, button, span.icon, svg, path, body, footer): không thêm wrapper; `id`/`class` qua `escape`.
  4. Preset trùng default: N/A (snippet không schema).
- **AC:**
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Cho trước fixture, khi render, thì mỗi dialog đúng §5: `aria-labelledby`=id h2, `data-overlay-dialog`, class biến thể; footer chỉ khi truyền `footer` | curl `?view=qa-overlay-dialog`, 6 instance, 0 lệch | code-reviewer | HTML đã lưu + bảng | AC-1, AC-4 |
| AC-T01-N2 | N | Scheme: drawer → `color-<drawer_color_scheme>`, modal/popup → `color-<modal_color_scheme>`, tham số `scheme` ghi đè; 2 instance cùng biến thể không trùng id | curl; 0 id trùng, 6/6 class đúng | code-reviewer | HTML + bảng | AC-6 |
| AC-T01-P1 | P | ≤ 10 element/instance (cả dialog, có footer); 0 `<script>`/`stylesheet`/`style`/`javascript` | đếm HTML render; grep | code-reviewer | số đếm, grep | DoD 01, AC-5 |
| AC-T01-A1 | A | Mở bằng `command` (Chromium): axe 0 vi phạm 4 biến thể; tên dialog = title kể cả `title_hidden` (4.1.2); nút đóng tên "Close"; h2 (1.3.1) | Playwright + axe | a11y-auditor | log axe, cây a11y | AC-4 |
| AC-T01-R1 | R | File đổi ⊆ danh sách; fixture không hiện trong `git status`; theme check 0 error; theme dev upload OK (fixture HTTP 200) | `git status`, theme check, curl | code-reviewer | log | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; DOM ≤ 10/instance (kế hoạch §9).
- **Lượt kiểm chứng:** code-reviewer, a11y-auditor.
- **Đầu ra bàn giao:** class `overlay-dialog__{panel,header,title,close,body,footer}`, `--{variant}`; `[data-overlay-dialog]`; `{id}-title`; khóa `accessibility.close`; danh sách instance fixture (id, biến thể, scheme).

### Task.02-04 — Style + Trạng thái (CSS)
- **Mục tiêu:** bố cục 4 biến thể, body cuộn, chuyển động mở/đóng, khóa cuộn, forced-colors, chỉ token. **Agent:** css-builder · **Ước tính:** 0,75–1 ngày
- **Đầu vào:** class/fixture từ T01; kế hoạch §2 quyết định (1)(2)(3), §6.
- **Làm:** reset UA của dialog cần thiết (padding, border, max-width/height) và vị trí/kích thước từng biến thể; panel lưới header/body/footer, body `overflow-y:auto`; `::backdrop` đọc `--stf-overlay-backdrop-*`; `@starting-style` + `allow-discrete` (transform/opacity); khóa cuộn `html:has(...:modal)`; khối `forced-colors`; ghi FR.
- **KHÔNG làm:** sửa markup (báo liquid-builder), JS, `base.css`/`css-variables`.
- **File được phép sửa:** `snippets/overlay-dialog.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md` (mới); markup đúng 1 thay đổi: `tabindex="0"` trên `.overlay-dialog__body` (liquid-builder, cùng file và cùng commit t02-04, không mở nhánh fix).
- **LƯU Ý riêng:**
  1. KHÔNG đặt `display` trên `dialog`/`.overlay-dialog` không điều kiện: đè `dialog:not([open]){display:none}` của UA → dialog đóng vẫn hiện. Bố cục đặt ở `__panel` hoặc `[open]`.
  2. UA `max-height: calc(100% - 2em - 6px)` làm drawer không full cao; panel phải phủ kín dialog (padding 0) để T03 nhận diện bấm backdrop đúng. Biên bản 2026-11-29: `.overlay-dialog__body` có `tabindex="0"` (kế hoạch §5) để vùng cuộn focus được bằng bàn phím (axe `scrollable-region-focusable`); không thêm `role`/`aria-label` cho body.
  3. Không lặp base.css:285 (margin/color/background), :441 (`:focus-visible`), :450 (reduced-motion đã đưa transition về 0,01ms, nên KHÔNG viết khối reduce lặp lại), :463. Được ghi đè `margin` khác giá trị cho drawer/popup.
  4. Biên bản 2026-11-29: nút đóng KHÔNG viền, nền `--stf-scheme-bg-secondary`, nhận diện bằng icon X (14,56:1); không thêm `border`/`outline` tĩnh cho nút. Viền hệ thống chỉ trong `@media (forced-colors: active)`.
  5. `::backdrop` phải nhận được custom property (thừa kế từ phần tử gốc): đo computed trên cả 3 engine; hỗ trợ theo phiên bản: chưa tra được (Shopify Dev MCP không có trong phiên).
  6. Thời lượng/easing/màu backdrop/`scrollbar-gutter`: tạm tầng 4 kèm `/* MOVE→base.css */`, FR sẵn để dán; `48em` theo base.css:183; system color chỉ trong `forced-colors`.
- **AC** (8, gộp 2 tầng):
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T0204-N1 | N | 1440 và 375: drawer-end/start bám mép, cao = viewport; rộng `min(37.5rem,100%)` (≥ 48em) / 100% (< 48em); modal giữa ngang, rộng `min(75rem, 100% - 2×gutter)`; popup dưới-trái desktop, trải đáy mobile; so ảnh PNG mức bố cục: 0 lệch P0/P1 (nút đóng không viền, nền `--stf-scheme-bg-secondary`, theo Biên bản 2026-11-29) | Playwright `getBoundingClientRect`, sai số ≤ 1px; ảnh chụp 8 tổ hợp | design-fidelity-qa | bảng số đo + ảnh | AC-2 |
| AC-T0204-N2 | N | Nội dung dài: cuộn body 500px thì rect header/footer đổi 0px; tiêu đề 1,5× không chồng nút đóng ở 375; dialog đóng `display:none`; đang mở `html` overflow hidden, `scrollY` không đổi sau wheel | Playwright computed + rect | design-fidelity-qa | log số đo | AC-1, AC-3 |
| AC-T0204-P1 | P | CSS minified ≤ 5120 B (5 KB; người dùng duyệt 2026-12-26, đo 4.801 B sau FIX-69; trước đó 2,8 KB); `transition-property` chỉ gồm transform, opacity, display, overlay | esbuild `--minify` ra scratchpad, `wc -c`; grep | code-reviewer | số byte, grep | AC-5 |
| AC-T0204-P2 | P | CLS 0 khi mở và đóng mỗi biến thể ở 1440/375 (entry không `hadRecentInput`); ghi độ dịch ngang nội dung trang khi khóa cuộn (px) | PerformanceObserver `layout-shift`, Chromium, 3 lần | perf-auditor | log CLS + px | AC-5 |
| AC-T0204-A1 | A | Nút đóng ≥ 24×24 (2.5.8, dự kiến 36×36); icon X so với nền nút `--stf-scheme-bg-secondary` ≥ 3:1 (1.4.11; nút không viền), đo cả scheme-1 và 2; outline `:focus-visible` ≥ 3:1 với nền panel (2.4.7) | rect + công thức WCAG, nêu số | a11y-auditor | bảng tỉ lệ | AC-4 |
| AC-T0204-A2 | A | 320px và zoom 400%: 0 cuộn ngang (1.4.10); forced-colors: thấy mép panel và thấy nút đóng (viền hệ thống trong `@media (forced-colors: active)` được phép) (ảnh); reduced-motion: transition panel ≤ 0,01ms; nội dung dài: `.overlay-dialog__body` có `tabindex="0"`, Tab tới được và `:focus-visible` hiện, axe `scrollable-region-focusable` = 0 vi phạm (2.1.1) | Playwright emulate `forcedColors`, `reducedMotion`; `scrollWidth ≤ clientWidth`; axe + Tab | a11y-auditor | ảnh + computed | AC-3, AC-4 |
| AC-T0204-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc của snippet tầng 3 được render (`icon`), trừ khai báo có chú thích lý do | bảng đối chiếu khai báo ↔ dòng base.css (285, 441, 450, 463) | code-reviewer | bảng | DoD 02 |
| AC-T0204-R2 | R | 0 hard-code ngoài ngoại lệ (giá trị `/* MOVE→base.css */`, `48em`, system color trong forced-colors); FR có đủ 4 mục kèm CSS sẵn dán; file đổi ⊆ danh sách; theme check 0 error | grep hex/px/ms/rem số; `git diff --stat` | code-reviewer | grep, log | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng 02 và 04 đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; CSS ≤ 5 KB min (5120 B), CLS 0.
- **Lượt kiểm chứng:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer.
- **Đầu ra bàn giao:** panel phủ kín dialog (bấm vào dialog ngoài panel = backdrop); danh sách token đã dùng; FR id; trạng thái đã phủ (đóng, mở, cuộn dài, reduce, forced-colors).

### Task.03 — Hành vi (JS)
- **Mục tiêu:** fallback `command`, bấm backdrop đóng, phát `overlay:open/close`; nạp 1 lần từ layout. **Agent:** js-builder · **Ước tính:** 0,5–0,75 ngày
- **Đầu vào:** `[data-overlay-dialog]`, `[commandfor]`, panel phủ kín (02-04); kế hoạch §7.
- **Làm:** JS ủy quyền `click` trên `document`, fallback, backdrop, sự kiện theo kế hoạch §7; js-builder thêm đúng 1 dòng `<script src="{{ 'overlay-dialog.js' | asset_url }}" defer></script>` trước `</body>` của `layout/theme.liquid` (cùng task tạo file JS, để không có thẻ trỏ asset chưa tồn tại).
- **KHÔNG làm:** CSS, markup snippet, khóa cuộn bằng JS.
- **File được phép sửa:** `assets/overlay-dialog.js` (mới), `layout/theme.liquid` (1 dòng).
- **LƯU Ý riêng:**
  1. Có `command` gốc: JS không xử lý lần hai (guard `dialog.open`).
  2. Kéo chọn chữ từ body thả ra backdrop sinh `click` target = dialog → đóng nhầm; yêu cầu `pointerdown` cũng trên dialog.
  3. `overlay:open` đúng 1 lần ở cả 2 đường; `close` gốc không bubble → nghe pha capture (Esc cũng phát `overlay:close`).
  4. WebKit có thể không focus nút khi click → focus trả về `body`; bàn phím bắt buộc, chuột ghi nhận (Câu hỏi 3).
- **AC:**
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | 3 engine, đường native và fallback (`addInitScript` xóa `command` khỏi prototype): click/Enter/Space mở, focus vào dialog; Esc/nút đóng/backdrop đóng; focus về nút mở (bàn phím); 0 lỗi console | Playwright 3 engine × 2 đường × 4 biến thể | functional-qa | log kịch bản | AC-1 |
| AC-T03-N2 | N | Click trong panel và kéo chọn chữ body thả ra ngoài: 0 lần đóng | Playwright `mouse.down/move/up` | functional-qa | log | AC-1 |
| AC-T03-N3 | N | Mỗi lần mở/đóng (kể cả Esc) phát đúng 1 `overlay:open`/`overlay:close`, bubbles, `detail.id` đúng, cả 2 đường | listener đếm trên `document` | functional-qa | log đếm | AC-1, AC-6 |
| AC-T03-N4 | N | 2 instance độc lập; thay `outerHTML` section (mô phỏng Section Rendering) vẫn mở/đóng; listener trên `document` không tăng | Playwright + CDP `getEventListeners` | functional-qa | log | AC-6 |
| AC-T03-P1 | P | JS ≤ 1024 B min+gzip; 1 thẻ `defer`; 0 đọc layout (`offset*`, `getBoundingClientRect`, `getComputedStyle`), 0 ghi `style` | esbuild `--minify` + gzip (scratchpad); grep | code-reviewer | số byte, grep | AC-5 |
| AC-T03-A1 | A | Đường fallback: Tab/Shift+Tab không tới nền (2.1.2, inert), trả focus (2.4.3), axe 0 vi phạm khi mở (Chromium, WebKit) | Playwright Tab ×15 + axe | a11y-auditor | log Tab order, axe | AC-1, AC-4 |
| AC-T03-R1 | R | File đổi ⊆ danh sách, layout +1 dòng; không custom element/jQuery/`{% javascript %}`; theme check 0 error | `git diff --stat`, grep | code-reviewer | log | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; JS ≤ 1 KB gzip, +1 request.
- **Lượt kiểm chứng:** functional-qa, a11y-auditor, code-reviewer.
- **Đầu ra bàn giao:** sự kiện `overlay:open/close` (`detail.id`); vị trí thẻ script (layout = file mọi trang → impact-map ở C2).

### Task.05 — i18n
- **Mục tiêu:** 0 chuỗi cứng trong file giao hàng; khóa đủ. **Agent:** liquid-builder · **Ước tính:** 0,25 ngày
- **Đầu vào:** snippet, JS, layout sau 03.
- **Làm:** rà chuỗi hiển thị; xác nhận `accessibility.close`; `{% doc %}` ví dụ dùng `t`.
- **KHÔNG làm:** CSS/JS hành vi; fixture (chuỗi thô được phép, không giao hàng).
- **File được phép sửa:** `locales/en.default.json`, `snippets/overlay-dialog.liquid` (chỉ chuỗi/`{% doc %}`).
- **LƯU Ý riêng:** chỉ có locale `en` → không đồng bộ ngôn ngữ khác; `title` do nơi gọi dịch sẵn (snippet không tự `t`); filter `t` tự escape (CLAUDE 13), không thêm `| escape`.
- **AC:**
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi hiển thị cứng trong snippet, JS, dòng layout mới | grep văn bản/thuộc tính ngoài `t` | code-reviewer | grep | AC-7 |
| AC-T05-A1 | A | `aria-label` nút đóng render "Close" từ `accessibility.close` (4.1.2) | curl fixture | code-reviewer | HTML | AC-4 |
| AC-T05-R1 | R | JSON hợp lệ; theme check 0 error, 0 `MissingTranslation`; file đổi ⊆ danh sách | theme check, `git diff --stat` | code-reviewer | log | AC-7 |
Nhóm P: không áp dụng vì task chỉ đổi chuỗi.
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9. **Lượt kiểm chứng:** code-reviewer. **Đầu ra:** danh sách khóa cho doc-writer.

### Task.06 — Perf cấp block
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Home mobile+desktop: `overlay-dialog.js` không chặn render, transfer ≤ 1 KB, tải 1 lần | Lighthouse (trung vị 3), tab network | perf-auditor | JSON Lighthouse | AC-5 |
| AC-T06-P2 | P | Fixture 375, CPU 4×, blur 12px, trang cuộn được: lần mở ĐẦU (lạnh) ≤ 150 ms task dài nhất; từ lần mở thứ hai 0 long task > 50 ms; CLS (entry không `hadRecentInput`) 0 | trace Playwright, trung vị nhiều lần (lạnh = tải trang mới mỗi lần) | perf-auditor | trace + số | AC-5 |
Điểm Lighthouse thật ở mốc template. Lượt: perf-auditor.
Ghi chú (Biên bản 2026-11-29): long task lần mở lạnh (trung vị 69–90 ms, CPU 4×, 375) do Layout lần đầu + cache chữ, không do blur/transition. Thử `contain` với nội dung thật ở PRD-07. FR-OD-5 (tắt blur khi setting = 0) là tùy chọn nền tảng, không thuộc task này.

### Task.07 — A11y cấp block
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 vi phạm: 4 biến thể × scheme-1/2 × 1440/375, trạng thái mở | Playwright + axe | a11y-auditor | log | AC-4 |
| AC-T07-A2 | A | NVDA và VoiceOver: đọc vai trò "dialog" + tên, focus nút đóng, Esc trả focus | danh sách bước cho người dùng | người dùng (CHỜ NGƯỜI, mốc template) | ghi chép | AC-4 |
Lượt: a11y-auditor; A2 ở mốc template.

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
1. Lệch kế hoạch §2: thẻ script ở Task.01 (liquid-builder) → kế hoạch task chuyển sang Task.03 (js-builder) theo yêu cầu lead; lead xác nhận hoặc ghi một dòng Biên bản.
2. Backdrop blur toàn viewport trên mobile (spec §12): T06-P2 đo; vượt thì báo lead, không tự giảm blur.
3. Khóa cuộn làm trang dịch ngang bằng bề rộng thanh cuộn: CLS có thể 0 (sau input) nhưng vẫn thấy giật; chờ FR `scrollbar-gutter`.
4. Hỗ trợ `command`/`commandfor`, `@starting-style`, `overlay` theo engine: chưa tra được; T03-N1 đo thật.
5. Editor thật chưa có (kế hoạch §11): AC-6 phần editor CHƯA KIỂM, nợ ở PRD-03.

## 5. Câu hỏi mở
Không còn câu hỏi mở. Đã đóng (lead trả lời 2026-11-29): (1) viền nút đóng bỏ, icon X 14,56:1 đủ 1.4.11; (2) `title` bắt buộc; (3) WebKit trả focus sai sau click chuột: ghi P2, không mở rộng JS; (4) agent được viết script mới vào `tools/qa/`.

## Lịch sử thay đổi
- 2026-11-29 task-planner: lập bản đầu.
- 2026-11-29 task-planner: theo Biên bản chốt (bỏ viền nút đóng) sửa AC-T0204-A1, A2, N1, LƯU Ý 4 Task.02-04, bảng §1 dòng AC 4; đóng Câu hỏi 1–4; trạng thái ĐÃ DUYỆT.
- 2026-11-29 task-planner: theo Biên bản chốt (người dùng "ok"): (a) trần CSS 1536 B → 2867 B (2,8 KB) sau đo đầu 2666 B: sửa AC-T0204-P1 và DoD Task.02-04; (b) `tabindex="0"` trên `.overlay-dialog__body`: thêm vào File được phép sửa và LƯU Ý 2 Task.02-04, thêm điều kiện axe `scrollable-region-focusable` vào AC-T0204-A2. AC-T01-* giữ nguyên.
- 2026-11-29 task-planner: theo Biên bản chốt (người dùng "ok"): AC-T06-P2 tách lần mở lạnh (≤ 150 ms task dài nhất) và từ lần hai (0 long task > 50 ms), CLS không `hadRecentInput` 0; thêm ghi chú Task.06 (`contain` ở PRD-07, FR-OD-5 tùy chọn). AC khác giữ nguyên.
- 2026-12-26 19:54: người dùng duyệt nâng trần CSS snippet 2,8 lên 5 KB min (đo 4.801 B min, 1.335 B gzip sau FIX-69; đã 4.534 B từ trước).
