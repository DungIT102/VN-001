# menu-drawer-styles — kế hoạch task (PRD-05b)
Nguồn: `docs/specs/menu-drawer-styles.md`, `docs/plans/menu-drawer-styles.md` (ĐÃ CHỐT 2026-12-01, phương án A). 2026-12-01, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a, 2026-12-01).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS `menu-drawer.js` → vi phạm; (2) sửa `sections/site-header.liquid` + snippet trong header group mọi trang → vi phạm; (3) 1 setting mới nhưng ≥ 4 trạng thái (cấp 1, cấp con, cấp 3, chuyển cảnh, không JS) → vi phạm; (4) logo trong dialog đóng, không LCP → đạt; (5) không product → đạt.
**Rủi ro perf:** (a) không: logo Sidebar nằm trong dialog đóng, `lazy` · (b) có: `menu-drawer.js` `defer` nâng cấp DOM lúc tải mọi trang · (c) có: đổi panel, Below đặt dưới header · (d) có: snippet + section header group mọi trang → perf-auditor cấp block: **có**.
Ước tính 3,5–4,5 ngày; ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet (markup), section, 2 locale | 0,5–0,75 | `dev` @60f76d3 | `feat/PRD-05b-menu-drawer-styles-t01-frame` |
| 03 Hành vi | có (làm TRƯỚC 02: style cần DOM do JS tạo) | js-builder | `assets/menu-drawer.js` | 0,75–1 | 01 | `…-t03-behavior` |
| 02 Style | có | css-builder | `{% stylesheet %}` snippet | 0,75–1 | 03 | `…-t02-content-style` |
| 04 Trạng thái | có | liquid-builder (template Back) → js-builder → css-builder | template Back, JS, stylesheet | 0,5–0,75 | 02 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, thẻ `t` | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-05b-menu-drawer-styles-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25–0,5 | 05 | `a11y/PRD-05b-menu-drawer-styles-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 bố cục 2 kiểu, 4 ảnh | T01-N1, T02-N1, T02-N2 | N |
| 2 drill-down, focus, Esc, 3 cấp | T03-N1, T03-N2, T03-A1, T07-A1 | N, A |
| 3 không JS → accordion | T01-N2, T03-N3 | N |
| 4 thông báo đổi cấp, axe | T03-A1, T07-A1, T07-A2 | A |
| 5 perf | T01-P1, T03-P1, T03-P2, T02-P1, T04-P1, T04-P2, T06-P1, T06-P2 | P |
| 6 editor, không rò listener | T03-N4, T04-N3 (CHỜ NGƯỜI), T01-R1 | N, R |
Lỗ hổng: không. AC-6 chỉ ĐẠT khi người dùng xác nhận T04-N3.

## 2. Thứ tự và phụ thuộc
01 → 03 → 02 → 04 → 05 → 06 ∥ 07 (nhánh xếp chồng theo đúng thứ tự này). Tách từ `dev` @60f76d3 (PRD-05 + FIX-HOVER); không chờ block chưa merge. KHÔNG sửa: `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/*.svg`, `assets/base.css`.
**Fixture:** `templates/index.qa-menu-drawer.json` có sẵn (`?view=qa-menu-drawer`). Đổi `drawer_style`/menu chỉ qua `sections/header-group.json`: người kiểm sửa TẠM, trả lại; trước MỖI snapshot `git diff -- sections/header-group.json` không có thay đổi nội dung (hiện đang M vì line-ending: không stage). Menu `qa-drawer` 3 cấp: dùng menu đã tạo ở PRD-05; chưa có thì phần 3 cấp CHỜ NGƯỜI.
**Script:** dùng lại `menu-drawer-t01.cjs`, `menu-drawer-a11y.cjs`, `menu-drawer-cls.cjs`, `menu-drawer-t04.cjs`, `minify-stylesheet.cjs`, `lighthouse-store.mjs`; mới lưu `tools/qa/menu-drawer-styles-*.cjs` + một dòng README.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** setting `drawer_style`, hợp đồng DOM §5. **Agent:** liquid-builder · 0,5–0,75 · **Đầu vào:** kế hoạch §0, §3–5, §7.
- **Làm:** select `drawer_style` (§3–4), truyền vào snippet; `<menu-drawer data-style>` bọc nội dung, class `menu-drawer--<kiểu>`; icon mục có con theo kiểu (Below `arrow-right`, Sidebar `chevron-left`); Sidebar: logo + `title_hidden: true`; `<script src defer>`; khóa `t` tối thiểu.
- **KHÔNG làm:** CSS, JS, overlay-dialog, `header-group.json`, chân panel (PRD-06).
- **File được phép sửa:** `snippets/menu-drawer.liquid` (ngoài `{% stylesheet %}`), `sections/site-header.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/menu-drawer-styles.md`, `docs/plans/menu-drawer-styles.md`, `docs/tasks/menu-drawer-styles.md`.
- **LƯU Ý riêng:**
  1. JS không chứa chuỗi hay SVG: nhãn và icon Back (`arrow-left`/`chevron-left`) do Liquid cấp qua `t`, đặt trong `<template>` bên trong `menu-drawer` (đã chốt G2a-1), icon theo kiểu.
  2. Giữ accordion `details` (AC-3); chỉ thêm hook (`data-*`, id `section.id` + `forloop.index`); KHÔNG in sẵn panel thứ hai (DOM nhân đôi, §9).
  3. Logo dialog `loading: 'lazy'`, cùng `image_url` width với logo header; rỗng → tên shop; logo KHÔNG link, `alt=""` (trang trí, trùng logo header; đã chốt G2a-2).
  4. `select`, không `range` (range < 3 bước làm theme dev 500, CLAUDE §13).
  5. DOM đếm cả `span`+`svg`+`path` của icon.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Mỗi kiểu: 1 `menu-drawer[data-style]` trong `dialog.menu-drawer--<kiểu>`; Sidebar có logo + tiêu đề `visually-hidden`, Below 0 logo; icon đúng kiểu; mũi tên tắt → 0 icon | `qa/preview.cjs` 2 kiểu × mũi tên bật/tắt | code-reviewer | HTML | AC-1 |
| AC-T01-N2 | N | Chặn `menu-drawer.js` (`page.route`): accordion PRD-05 mở/đóng cấp 2–3, đủ mục | `qa/menu-drawer-t04.cjs n1` + route chặn | functional-qa | log | AC-3 |
| AC-T01-P1 | P | `dialog *` (kể cả node SVG) ≤ 15 + 4 × mọi mục kể cả cấp con (§9), ghi số (công thức áp cho DOM trước khi JS nâng cấp (accordion); sau nâng cấp xem AC-T06-P2); 1 `<script defer>` chỉ khi drawer render; 3 menu rỗng → 0 request `menu-drawer.js` | đếm DOM, network | code-reviewer | số, log | AC-5 |
| AC-T01-A1 | A | Tên dialog vẫn "Menu" ở 2 kiểu (cây AX CDP); 0 id trùng; không `role="menu"` (1.3.1, 4.1.2) | `qa/menu-drawer-a11y.cjs` | a11y-auditor | cây AX | AC-4 |
| AC-T01-R1 | R | File ⊆ danh sách; `theme check --path .` 0 error; `validate_theme` sạch; theme dev upload 200/302; 0 `range` mới | lệnh | code-reviewer | log | AC-6 |
| AC-T01-R2 | R | Preset trùng default: 0 (preset site-header không khai `drawer_style`); id, option, default `sidebar` đúng §3–4 | bảng so | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** hook, id, dạng Back, số DOM.

### Task.03 — Hành vi
- **Mục tiêu:** custom element drill-down §7. **Agent:** js-builder · 0,75–1 · **Đầu vào:** hook T01.
- **Làm:** `connectedCallback` chuyển `details` → nút + panel tại chỗ, `data-enhanced`; mở/lùi cấp, focus, Esc cấp con; reset cấp 1 khi đóng; `AbortController`.
- **KHÔNG làm:** CSS, sửa Liquid/overlay-dialog, sự kiện mới.
- **File được phép sửa:** `assets/menu-drawer.js`.
- **LƯU Ý riêng:**
  1. Esc cấp con: `stopPropagation` không chặn `cancel` của dialog; BẮT BUỘC `preventDefault()` trên `keydown` (và/hoặc `cancel`) ở cấp con rồi tự lùi một cấp; kiểm 3 engine (G2a-5, kế hoạch §7, §12).
  2. `overlay:close` phát trên `dialog`, không xuống con: nghe trên `this.closest('dialog')`; reset KHÔNG `focus()` (overlay-dialog.js:85–88).
  3. Không `preventDefault` click ngoài nút của mình (overlay-dialog.js:28).
  4. Ở cấp con, panel cha (cả secondary/account) `hidden`: Tab không lọt vào (2.4.3).
  5. Reconnect (editor, Section Rendering) nâng cấp lại sạch; đọc hết rồi mới ghi DOM.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Click/Enter/Space trên mục có con → panel con hiện, panel cha ẩn, focus tiêu đề panel; Back → về cha, focus mục đã mở; cấp 3 tương tự; 2 kiểu × 3 engine | Playwright mới | functional-qa | log | AC-2 |
| AC-T03-N2 | N | Esc ở cấp 2/3 lùi một cấp, dialog vẫn `open`; Esc ở cấp 1 đóng, focus nút Menu; đóng ở cấp con rồi mở lại → cấp 1 | Playwright, 3 engine | functional-qa | log | AC-2 |
| AC-T03-N3 | N | JS ném lỗi trong `connectedCallback` → 0 `data-enhanced`, accordion đủ mục | route sửa JS | functional-qa | log | AC-3 |
| AC-T03-N4 | N | Thay section qua Section Rendering API ×5: listener element cũ = 0 (CDP `getEventListeners`), bản mới drill-down được; 2 instance (section `qa-*`) độc lập (phần 2 instance: CHƯA KIỂM, fixture chỉ 1 section; nợ nhỏ) | CDP, chromium | functional-qa | log | AC-6 |
| AC-T03-P1 | P | `menu-drawer.js` ≤ 3 KB min (đo 2.857 B / 1.126 B gzip; esbuild); `defer`; tổng JS trang xấu nhất ≤ 16 KB nén, ghi số | esbuild | code-reviewer | byte | AC-5 |
| AC-T03-P2 | P | 0 long task > 50 ms khi tải + 10 lần đổi cấp, CPU ×4 | script kiểu `site-header-longtask.cjs` | perf-auditor | JSON | AC-5 |
| AC-T03-A1 | A | Cây AX CDP: nút mở có tên = tên mục, `expanded` false/true đúng; Back có tên chứa tên cha; tiêu đề panel nhận focus có tên (2.1.1, 2.4.3, 4.1.2) | CDP `Accessibility.getFullAXTree` | a11y-auditor | cây AX | AC-2, 4 |
| AC-T03-R1 | R | `AbortController` cho mọi listener; 0 chuỗi/SVG cứng; 0 lệnh ngoài `assets/menu-drawer.js`; không phát sự kiện mới | đọc code, grep | code-reviewer | file:dòng | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, a11y-auditor, perf-auditor, code-reviewer. **Đầu ra:** `data-enhanced`, `.menu-drawer__open/__panel/__back`, byte.

### Task.02 — Style
- **Mục tiêu:** 2 kiểu theo spec §2–4 và Biên bản (2). **Agent:** css-builder · 0,75–1 (vượt thì tách 02a Below / 02b Sidebar) · **Đầu vào:** class T01, T03.
- **Làm:** `{% stylesheet %}` tầng 3; luật drill-down chỉ dưới `[data-enhanced]`; thiếu token → `docs/foundation-requests.md`.
- **KHÔNG làm:** hover, chuyển cảnh, forced-colors, mục hiện tại (04); markup; `{% style %}`.
- **File được phép sửa:** `snippets/menu-drawer.liquid` (`{% stylesheet %}` do css-builder; markup chỉ thêm class preset chữ theo kiểu do liquid-builder, Biên bản 2026-12-01), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Luật PRD-05 (X trần bên trái, tiêu đề `body-sm`) nay chỉ đúng Below: thu phạm vi về `.menu-drawer--below`, Sidebar giữ X tròn bên phải của overlay-dialog.
  2. Below (G2a-3): dialog VẪN từ `top: 0` (overlay-dialog:69 `overflow: hidden` nên không đặt dưới header); thanh trên cao bằng header (`--stf-sh-height`, fallback `--stf-size-56`; biến chỉ có khi sticky, site-header.js:26) chứa "X MENU" đè đúng nút Menu; CHỈ `::backdrop` bắt đầu dưới header (phần phải header vẫn thấy, inert). Header không hiện (không sticky đã cuộn / đang ẩn) → backdrop phủ toàn khung; css-builder chọn selector và ghi lý do.
  3. Đè overlay-dialog chỉ `.menu-drawer… .overlay-dialog__*`, 0 `!important`; không khai `border` nút đóng (forced-colors overlay-dialog:196).
  4. 12 giá trị chưa ánh xạ: dùng token gần nhất theo Biên bản (2), lệch là P2, không đặt tên biến mới.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Below 1440 scheme-1 so `below-01/02`: panel rộng 480 ±2, dialog top=0, thanh trên cao = header ±1, `::backdrop` bắt đầu ở đáy header ±1 (header thấy; header ẩn → backdrop toàn khung; điều kiện đo: header ở y=0 (sticky, đã cuộn); trang ở đầu có thanh thông báo phía trên → lệch bằng chiều cao thanh thông báo là LỆCH CHẤP NHẬN (Biên bản B), không tính), "X MENU" trùng rect nút Menu ±2, viên Back nền `bg-secondary`, tên cha màu `text-secondary`; 0 lệch P0/P1 | rect + computed + ảnh | design-fidelity-qa | bảng, ảnh | AC-1 |
| AC-T02-N2 | N | Sidebar 1440 so `sidebar-01/02`: panel cao 100% từ y=0, logo trái + X tròn 36 phải, kẻ ngang trước secondary, secondary chữ nhỏ; 375: panel 100% rộng; link 40 ký tự ở 320 xuống dòng, 0 cuộn ngang | ảnh, rect | design-fidelity-qa | ảnh | AC-1 |
| AC-T02-P1 | P | CSS cả snippet ≤ 6,0 KB min (trần ước tính, chốt sau lần đo đầu; đo đầu 5.681 B trước khi gỡ luật ép font); 0 transition thuộc tính layout | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Scheme-1/2/3: chữ mục, Back, tên cha ≥ 4,5:1; X ≥ 3:1; ghi số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-4 |
| AC-T02-A2 | A | Nút mở, Back, X ≥ 24×24 (ghi so 44) (2.5.8); 320 và 1280@400% 0 cuộn ngang (1.4.10); ring không bị cắt (2.4.7) | rect, ảnh | a11y-auditor | ảnh | AC-4 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6); Lặp tầng thấp: 0 khai báo lặp base.css Reset (295–516), Kiểu chữ (517+, `.heading-*`), stylesheet overlay-dialog, icon.liquid `:where(.icon)`, luật menu-drawer có sẵn, trừ khai báo có chú thích; 0 luật ép font-size/weight preset cho mục danh sách theo kiểu (class preset đặt ở markup); ngoại lệ có chú thích: tiêu đề dialog Below body-sm (G2a) và tiêu đề panel | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS, FR (nếu có), cách đặt "X MENU".

### Task.04 — Trạng thái
- **Mục tiêu:** chuyển cảnh panel, hover, mục hiện tại, reduced-motion, forced-colors, mũi tên accordion không JS. **Agent:** liquid-builder → js-builder → css-builder (theo thứ tự này) · 0,5–0,75 · **Đầu vào:** T02.
- **Làm:** luật trạng thái cùng `{% stylesheet %}`; hover trong `@media (hover: hover)`. Gỡ luật sr-only chép tay `.menu-drawer--sidebar .menu-drawer__back > :not(.icon)`: (a) liquid-builder: trong `<template data-menu-drawer-back>` bọc nhãn Back trong `<span class="menu-drawer__back-text">` (thêm class `visually-hidden` khi kiểu Sidebar); (b) js-builder: `assets/menu-drawer.js` gắn `span.menu-drawer__back-parent` vào trong `.menu-drawer__back-text` (fallback: vào nút như cũ); (c) css-builder xóa luật chép tay, sửa selector Below nếu phụ thuộc cấu trúc cũ.
- **KHÔNG làm:** sửa base.css, sự kiện JS mới; markup ngoài `<template>` Back.
- **File được phép sửa:** `snippets/menu-drawer.liquid` (`{% stylesheet %}` + phần `<template>` Back, liquid-builder), `assets/menu-drawer.js`.
- **LƯU Ý riêng:**
  1. Chuyển cảnh chỉ `transform`/`opacity`; panel `hidden` cần `@starting-style`/`allow-discrete` hoặc JS; không animate chiều cao.
  2. Hover KHÔNG opacity: gạch chân/viền, offset `--stf-size-4` (offset em không vẽ ở forced-colors).
  3. Reduced-motion đã ép ở base.css:471: không viết lại.
  4. Icon accordion không JS (`arrow-right`/`chevron-left`) phải đổi hướng khi `details[open] >` (thiếu `>` làm xoay icon cấp con).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Ép 2 kiểu × 1440/375: hover (đo sau `mouse.move` ra ngoài rồi vào), focus-visible, mục hiện tại gạch chân, không JS mở/đóng icon khác góc ≥ 90°; 0 lệch P0/P1 | computed + ảnh | design-fidelity-qa | ảnh | AC-1 |
| AC-T04-N3 | N | Editor thật: đổi `drawer_style`, menu, mũi tên → render lại, drill-down chạy, mở lại được | kịch bản (functional-qa soạn) | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |
| AC-T04-P1 | P | CLS trang = 0: tải, mở/đóng ×3, đổi cấp ×3, 2 kiểu × 1440/375, chặn font | `qa/menu-drawer-cls.cjs` mở rộng | perf-auditor | JSON | AC-5 |
| AC-T04-P2 | P | CSS cả snippet ≤ 6,8 KB min (trần ước tính); transition chỉ `transform`/`opacity`; JS vẫn ≤ 3 KB | minify, esbuild | code-reviewer | byte | AC-5 |
| AC-T04-A1 | A | Reduced-motion: chuyển cảnh ≤ 0,01 ms; forced-colors: hover/hiện tại/focus/Back/X thấy được TRÊN ẢNH chụp (không dựa computed) | computed, ảnh | a11y-auditor | ảnh | AC-4, 5 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 opacity cho hover; 0 `!important`; 0 công thức ẩn trực quan chép tay (dùng `.visually-hidden` base.css); diff ⊆ danh sách | bảng, diff, grep | code-reviewer | bảng | DoD 04 |
| AC-T04-A2 | A | AC-T03-A1 còn đúng sau đổi cấu trúc Back: tên truy cập của Back chứa tên mục cha ở cả 2 kiểu (Below, Sidebar) | cây AX (`menu-drawer-a11y.cjs`), 2 kiểu | a11y-auditor | cây AX | AC-2, 4 |
**Task xong khi:** như T01 (N3 cần người dùng). **Lượt:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer; functional-qa soạn kịch bản N3. **Đầu ra:** bảng trạng thái, CLS, byte.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01.
- **Làm:** `site_header.drawer.back`; nhãn, 2 option, `info` mới của `drawer_style` (kiểu drawer, không phải desktop inline).
- **KHÔNG làm:** class, markup ngoài `t`, CSS, JS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `snippets/menu-drawer.liquid` và `sections/site-header.liquid` (chỉ thẻ `t`).
- **LƯU Ý riêng:** chỉ locale `en`; `t` tự escape nội suy, không `| escape` (CLAUDE §13); Back + tên cha 1,5× không đẩy viên ra ngoài panel 320.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, JS, `aria-label`, schema); 0 MissingTranslation | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: viên Back, tiêu đề panel không tràn, 0 cuộn ngang; tên Back đúng (1.4.10, 4.1.2) | thay DOM + cây AX | a11y-auditor | ảnh | AC-4 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · `/` thật.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B xen kẽ CÙNG thời điểm: chân A = theme UNPUBLISHED `192388989224` (git archive `dev` @60f76d3), chân B = theme dev (nhánh t05); mobile ≥ 10 lần/chân: chênh trung vị ≤ 2 điểm VÀ Mann–Whitney p ≥ 0,05; CLS ≤ 0,1; không dùng baseline cũ | `qa/lighthouse-store.mjs` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | `shopify theme profile /`: ms render `menu-drawer`; DOM drawer sau JS nâng cấp ≤ 15 + 4 × số mục + 10 × số panel (fixture 8 mục, 2 panel → 67) | lệnh, đếm | perf-auditor | log | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25–0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | 2 kiểu × 1440/375 × mọi panel (cấp 1/2/3): axe 0; Tab trọn luồng không ra trang nền, Esc/Back trả focus đúng (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Playwright + axe | a11y-auditor | log | AC-2, 4 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên dialog, nút mở "thu gọn", tiêu đề panel đọc khi đổi cấp, Back | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-4 |

## 4. Rủi ro và điểm cần người quyết
- Default `sidebar` đổi giao diện drawer PRD-05 hiện có trên mọi store (không có giá trị lưu): chủ đích (Biên bản 1).
- Below khi header không thấy (không sticky đã cuộn, hoặc `hide_on_scroll` đang ẩn): theo G2a-3, backdrop phủ toàn khung, dialog vẫn từ top 0. design-fidelity-qa ghi ảnh 3 tình huống ở T02.
- Giới hạn chấp nhận (Biên bản B, 2026-12-01): Below khi trang ở đầu và có thanh thông báo phía trên header, `::backdrop` bắt đầu ở đáy header thật nên lệch đúng bằng chiều cao thanh thông báo so với Figma; không tính lỗi, AC-T02-N1 đo ở header y=0.
- Script chèn bằng Section Rendering lúc editor bật menu từ rỗng có thể không chạy → accordion (AC-3 vẫn giữ); T04-N3 ghi lại.

## 5. Câu hỏi mở
Không còn câu mở. Đã đóng (lead, G2a, 2026-12-01):
1. Back cho JS bằng `<template>` trong `menu-drawer`.
2. Logo Sidebar không link, `alt=""` (designer vẫn có thể đổi, không chặn).
3. Below: dialog từ top 0, thanh trên cao bằng header, chỉ `::backdrop` dưới header; header ẩn → backdrop toàn khung.
4. Trần CSS 6,0 KB (T02) / 6,8 KB (T04) min, chốt sau lần đo đầu (người dùng "ok" 2026-12-01; cũ 3,4/4,0).
5. Esc cấp con dùng `preventDefault()`, không chỉ `stopPropagation`.

## Lịch sử thay đổi
- 2026-12-01: lập bản đầu (task-planner).
- 2026-12-01 (task-planner): theo Biên bản "ok perf T06": AC-T06-P1 ghi phương pháp A/B (theme unpublished 192388989224 = `dev` @60f76d3 vs theme dev, xen kẽ); AC-T06-P2 đổi trần DOM sau JS nâng cấp thành 15 + 4×mục + 10×panel (67); AC-T01-P1 chú thích phạm vi trước JS.
- 2026-12-01 (lead): T01 bỏ `<script src menu-drawer.js>` (file chưa có, MissingAsset); thẻ script chuyển sang T03; phần "1 script defer" của AC-T01-P1 do T03 chứng minh.
- 2026-12-01: áp Biên bản lead G2a (5 trả lời) vào T01/T02/T03, đóng câu hỏi 1–5, DỰ THẢO → ĐÃ DUYỆT (task-planner).
- 2026-12-01: theo Biên bản plan §0, trần `menu-drawer.js` 1,5 → 3 KB min (AC-T03-P1, AC-T04-P2); ghi nợ AC-T03-N4 phần 2 instance CHƯA KIỂM.
- 2026-12-01: theo Biên bản plan §0 (css-builder T02 đo 5.681 B): trần CSS 3,4 → 6,0 KB (AC-T02-P1), 4,0 → 6,8 KB (AC-T04-P2); T02 thêm quyền sửa markup class preset chữ (liquid-builder); AC-T02-R1 thêm cấm luật ép font-size/weight mục danh sách; sửa câu hỏi 4.
- 2026-12-01: theo Biên bản plan §0 ("xử lý luôn"): T04 thêm gỡ luật sr-only chép tay của Back (liquid-builder `<template>` Back → js-builder → css-builder), thêm file/agent, AC-T04-R1 cấm công thức ẩn chép tay, thêm AC-T04-A2 (tên Back chứa tên cha, 2 kiểu).
- 2026-12-01: theo Biên bản plan §0 (người dùng chọn "B"): AC-T02-N1 thêm điều kiện đo header y=0, lệch bằng chiều cao thanh thông báo là chấp nhận; mục 4 thêm giới hạn này (task-planner).
