# fix-drawer-below — kế hoạch task (FIX-06, sửa PRD-05b)
Nguồn: `docs/plans/fix-drawer-below.md` (ĐÃ CHỐT 2026-12-05; không có spec Figma, dùng ảnh `Sources/Drop-down menus style-below-01/02.png`), 2026-12-05, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ (gộp tối thiểu). (1) có JS → vi phạm nhanh; (2) `assets/menu-drawer.js` + snippet nạp mọi trang có header → file dùng chung, vi phạm; (3) 0 setting mới, trạng thái: 6 (đầu trang, đã cuộn, header không sticky/đã trôi, resize, không JS, Sidebar) → vi phạm; (4) logo/ảnh LCP: không; (5) không dữ liệu product. Gộp: T02+T04 thành một task style (`t02-04`); T01, T05 N/A.
**Rủi ro perf:** (a) không: không ảnh mới · (b) có, nhỏ: `menu-drawer.js` `defer` nạp mọi trang có header, +≤ 600 B, nhưng chỉ chạy khi `overlay:open` · (c) có: mở drawer đổi vị trí dialog (nguy cơ shift/long task) · (d) có: chạm snippet + JS dùng ở mọi template → perf-auditor cấp block: **không** (mốc template đo điểm Lighthouse); phần đọc được (byte, không listener scroll) do code-reviewer, CLS/long task do design-fidelity-qa trên fixture (`menu-drawer-styles-cls.cjs`, `menu-drawer-longtask.cjs`). Lý do không gọi perf-auditor: rủi ro (c) đo được bằng script fixture; (b)(d) là byte đọc được. Nếu lead muốn: đổi AC-T03-P2/T02-04-P1 sang perf-auditor.
**Ước tính:** 0,5–0,75 ngày tổng (T03 0,25–0,4; T02-04 0,25–0,35); ước tính ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | N/A: không đổi markup/schema/setting (kế hoạch §2 "Không đổi markup") | — | — | 0 | — | — |
| 03 Hành vi | có (làm TRƯỚC) | js-builder | `assets/menu-drawer.js` | 0,25–0,4 | PRD-11 (xem §2) | `fix/FIX-06-drawer-below-t03-behavior` |
| 02-04 Style | có | css-builder | `{% stylesheet %}` của `snippets/menu-drawer.liquid` | 0,25–0,35 | 03 | `fix/FIX-06-drawer-below-t02-04-style` |
| 05 i18n | N/A: 0 chuỗi/khóa mới (kế hoạch §2) | — | — | 0 | — | — |
| 06 Perf | mốc template (không cấp block, lý do ở trên) | perf-auditor | — | — | — | — |
| 07 A11y | mốc template; cấp block chỉ AC-T02-04-A* do a11y-auditor trong lượt T02-04 | a11y-auditor | — | — | — | — |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 đầu trang, top = mép header ≤ 1 px, backdrop từ đáy header | T03-N1, T02-04-N1 | N |
| 2 đã cuộn: top 0, backdrop ≈ `--stf-sh-height` | T03-N2, T02-04-N2 | N |
| 3 header không sticky/đã trôi: kẹp ≥ 0 | T03-N3, T02-04-N3 | N |
| 4 resize 1440→375, không cuộn ngang | T03-N4, T02-04-N4 | N |
| 5 không JS: hành vi cũ | T02-04-N5 | N |
| 6 perf: đo 1 lần, 0 scroll listener, ≤ 600 B, CLS 0, 0 long task | T03-P1, T03-P2, T02-04-P1, T02-04-P2 | P |
| 7 a11y: focus, Esc/X/backdrop, axe, 320, forced-colors | T03-A1, T02-04-A1, T02-04-A2 | A |
| 8 Sidebar không hồi quy | T02-04-N6, T03-N5 | N |
Lỗ hổng: không. Độ lệch ≤ 1 px đo ở N1 cả hai task.

## 2. Thứ tự và phụ thuộc
**01 N/A → 03 → 02-04 → (06/07 ở mốc template).** Lý do JS trước: CSS dùng `var(--stf-md-top, 0)` có fallback 0 nên về lý thuyết độc lập, nhưng CSS một mình không quan sát được hiệu ứng (biến chưa ai ghi) và AC-1 chỉ đo được khi cả hai có; JS trước kiểm được giá trị biến bằng `getComputedStyle`/`style.getPropertyValue` rồi CSS tiêu thụ. Mỗi nhánh một commit, xếp chồng.
**Phụ thuộc chặn:** kế hoạch ghi "làm SAU thay đổi slideshow (PRD-11)". Nhánh hiện tại `fix/PRD-11-slideshow-overlay-contrast` và cây làm việc đang M (`sections/header-group.json`, `overlay-group.json`, `templates/*.json`, `docs/plans/slideshow.md`) + `docs/plans/fix-drawer-below.md` untracked: PRD-11 chưa chắc đã merge vào `dev` → git-branch-manager dừng, hỏi người dùng (CLAUDE.md §11). KHÔNG stage các file M đó.
KHÔNG sửa: `assets/overlay-dialog.js`, `snippets/overlay-dialog.liquid`, `sections/site-header.liquid`, `assets/site-header.js`, `assets/base.css`, locale, schema.
**Kiểm thử:** `/` và `/?view=qa-menu-drawer`; đổi sang Below TẠM qua `tools/qa/menu-drawer-t04-n1-both.cjs` hoặc sửa `sections/header-group.json` (trả lại, không stage). Script: `menu-drawer-styles-measure.cjs` (rect dialog + backdrop), `menu-drawer-t03.cjs` (hành vi/Esc/focus), `menu-drawer-styles-a11y.cjs` (axe, cây AX), `menu-drawer-styles-cls.cjs`, `menu-drawer-longtask.cjs`. Script mới (đo header vs dialog theo scroll) lưu `tools/qa/fix-drawer-below-*.cjs` + một dòng README. Mở trang qua `tools/qa/preview.cjs`; 429/`blocked.json` → CHƯA KIỂM (§13). Mỗi lượt kiểm tối đa 2 AC hoặc 1 trình duyệt, trần ~22 lượt.

## 3. Chi tiết từng task

### Task.01 / Task.05 — N/A
01: không đổi markup, schema, setting id (kế hoạch §2, §5 "DOM giữ nguyên"). 05: không khóa locale mới (kế hoạch §2). Doc `docs/menu-drawer-js.md`, `docs/menu-drawer-liquid.md`, `docs/impact-map.md` do doc-writer ở nhánh C2. Spec/plan/tasks đi cùng nhánh T03 (task đầu): `docs/plans/fix-drawer-below.md`, `docs/tasks/fix-drawer-below.md`.

### Task.03 — Hành vi (đặt vị trí)
- **Mục tiêu:** khi dialog Below mở, ghi `--stf-md-top`/`--stf-md-bottom` (px) theo rect header thật. **Agent:** js-builder · 0,25–0,4 · **Đầu vào:** kế hoạch §0, §5–7, §9; `connectedCallback` hiện có (đã có `signal`, `dialog`, `overlay:close` → `reset`).
- **Làm:** (1) nếu `this.dataset.style === 'below'`, nghe `overlay:open` trên dialog (kèm `signal`); (2) khi mở: một `requestAnimationFrame` đọc `document.querySelector('site-header').getBoundingClientRect()` rồi ghi `dialog.style.setProperty('--stf-md-top', max(0,top)+'px')` và `--stf-md-bottom` = max(0,bottom)+'px'; (3) trong lúc mở, `resize` trên `window` chạy lại (gom bằng 1 rAF), gỡ khi `overlay:close`; (4) `overlay:close` CHỈ abort listener resize, KHÔNG `removeProperty` (biến giữ giá trị lần mở trước, lần mở sau ghi đè); `disconnectedCallback` (abort signal của element) mới abort + `removeProperty` hai biến.
- **KHÔNG làm:** CSS, đọc ghi layout xen kẽ, listener `scroll`, `ResizeObserver`, sửa `overlay-dialog.js`/`site-header.*`, chuỗi/SVG trong JS, đổi logic drill-down hiện có.
- **File được phép sửa:** `assets/menu-drawer.js`, `docs/plans/fix-drawer-below.md`, `docs/tasks/fix-drawer-below.md`.
- **LƯU Ý riêng:**
  1. Listener resize dùng `AbortController` RIÊNG theo lần mở (abort ở `overlay:close`), ngoài `this.a`: editor nạp lại section hoặc mở/đóng nhiều lần không được nhân listener (CLAUDE §7; kế hoạch §6).
  2. Đọc rect rồi ghi style trong cùng rAF, đọc trước ghi sau; không gọi `getBoundingClientRect` trong `connectedCallback` (chạy mọi trang lúc tải, kế hoạch §9 "đo một lần lúc mở").
  3. Biến chỉ cho `data-style="below"`; Sidebar không được ghi biến (AC-8); header không tồn tại (`null`) → bỏ qua, giữ fallback 0.
  4. Header `data-hidden` (đã ẩn khi cuộn xuống) có `bottom` < 0 hoặc dịch đi: kẹp `max(0, …)` (AC-3); đừng gọi API `site-header`, chỉ đọc rect.
  5. `overlay:open` do `overlay-dialog.js` phát một lần mỗi lần mở (WeakSet `opened`, dòng 12–20); nếu dialog mở trước khi JS nạp, chấp nhận (kế hoạch §12).
  6. Ngân sách: +≤ 600 B min (đo bằng `tools/qa/minify-stylesheet.cjs` hoặc đối chiếu min trước/sau).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Cho Below, 1440×900, `/`, scrollY 0 (announcement phía trên): sau `overlay:open`, `--stf-md-top` = `site-header` rect.top (±1 px) và `--stf-md-bottom` = rect.bottom (±1 px), cả hai > 0 | Playwright đọc `dialog.style.getPropertyValue` so rect; script mới `fix-drawer-below-*.cjs` | functional-qa | số px 2 vế | AC-1 |
| AC-T03-N2 | N | Đã cuộn (scrollY ≥ 400, header sticky dính top 0): `--stf-md-top` = `0px`, `--stf-md-bottom` ∈ `--stf-sh-height` ±1 px (token 56 px nếu không đổi) | như trên | functional-qa | số px | AC-2 |
| AC-T03-N3 | N | Header không sticky và đã cuộn khỏi khung (rect.bottom < 0): cả hai biến = `0px` (không âm); sau đóng biến GIỮ giá trị lần mở trước; mở lại ở vị trí cuộn khác → biến được ghi đè đúng rect mới (±1 px); gỡ section (remove element) → hai biến bị gỡ | giả lập bằng cuộn trên cấu hình không sticky, hoặc đặt `data-sticky` tạm bằng `page.evaluate` | functional-qa | số px | AC-3 |
| AC-T03-N4 | N | Đang mở, `setViewportSize` 1440→375: trong ≤ 2 khung biến cập nhật khớp rect mới (±1 px); `scrollWidth` documentElement ≤ innerWidth | Playwright resize khi mở | functional-qa | số px, `scrollWidth` | AC-4 |
| AC-T03-N5 | N | Kiểu Sidebar: mở/đóng 3 lần, 0 biến `--stf-md-*` trên dialog; drill-down 3 cấp, Esc lùi cấp, Back còn đúng | `menu-drawer-t03.cjs` + đọc style | functional-qa | log | AC-8, DoD |
| AC-T03-P1 | P | JS thêm ≤ 600 B min so với trước FIX; 0 `addEventListener('scroll'`; 0 `ResizeObserver`; 0 đọc layout trong `connectedCallback` mới | `wc -c` min trước/sau; `grep` | code-reviewer | số byte, kết quả grep | AC-6 |
| AC-T03-P2 | P | Mở/đóng 10 lần ở Below: số listener `resize` gắn bởi file này = 0 sau đóng (không tích tụ); 0 long task > 50 ms thêm lúc mở so với trước FIX | CDP `getEventListeners` hoặc đếm `addEventListener` bọc; `menu-drawer-longtask.cjs` | design-fidelity-qa | số listener, số long task | AC-6 |
| AC-T03-A1 | A | Mở bằng nút Menu: focus vào nút X; Esc, X, click backdrop đều đóng và trả focus về nút Menu (2.1.1, 2.4.3); 0 thay đổi so với trước FIX | `menu-drawer-t03.cjs` / `menu-drawer-t07-esc.cjs` | a11y-auditor | log | AC-7 |
| AC-T03-R1 | R | Chỉ `assets/menu-drawer.js` đổi; `git diff --stat` ⊆ danh sách; `overlay-dialog.js`/`site-header.*` không đổi; 0 chuỗi/SVG trong JS; dọn trong `disconnectedCallback`; `theme check --path .` 0 error | `git diff --stat`, lệnh | code-reviewer | log | DoD 03 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **DoD tầng:** CLAUDE.md §9 + ngân sách +≤ 600 B. **Lượt kiểm chứng:** code-reviewer; functional-qa (lượt 1: N1+N2; lượt 2: N3+N4; lượt 3: N5, mỗi lượt 1 trình duyệt); design-fidelity-qa (P2); a11y-auditor (A1). **Đầu ra bàn giao:** biến `--stf-md-top`/`--stf-md-bottom` (px, inline trên `dialog.menu-drawer--below`, GIỮ sau đóng, chỉ gỡ khi element bị gỡ; vắng = 0), giá trị đã kẹp ≥ 0.

### Task.02-04 — Style (vị trí, chiều cao, backdrop)
- **Mục tiêu:** dialog Below bắt đầu ở `--stf-md-top`, backdrop bắt đầu ở `--stf-md-bottom`. **Agent:** css-builder · 0,25–0,35 · **Đầu vào:** hai biến từ T03; luật hiện có `snippets/menu-drawer.liquid` dòng 323–366.
- **Làm:** (1) `.menu-drawer--below { inset-block-start: var(--stf-md-top, 0); height/max-height: calc(100% - var(--stf-md-top, 0px)) }` đúng chỗ overlay-dialog đặt `height:100%`; (2) thay luật `:root:has(site-header[data-sticky]:not([data-hidden])) .menu-drawer--below::backdrop` bằng `.menu-drawer--below::backdrop { inset-block-start: var(--stf-md-bottom, 0) }` (hoặc tương đương theo cách `::backdrop` đọc biến, xem LƯU Ý 1); (3) thanh "X Menu" giữ `min-height: var(--stf-sh-height…)` (dòng 325) để trùng hàng header.
- **KHÔNG làm:** JS, markup, đổi Sidebar, sửa `overlay-dialog.liquid`/`base.css`, animate `top/height`, `:root:has`/`!important`, `@media` mới.
- **File được phép sửa:** `snippets/menu-drawer.liquid` (CHỈ trong `{% stylesheet %}`), `docs/foundation-requests.md` (chỉ khi cần đề xuất), `docs/tasks/fix-drawer-below.md`.
- **LƯU Ý riêng:**
  1. `::backdrop` KHÔNG kế thừa custom property từ dialog trong một số engine cũ (kế hoạch ghi hợp đồng dựa trên biến inline trên dialog): css-builder phải thử Chromium và Firefox TRƯỚC; nếu không đọc được, báo lead (đổi hợp đồng: JS ghi biến lên `:root`/`documentElement`), KHÔNG tự bù bằng `:has`. Tra spec CSS Pseudo 4: chưa tra bằng MCP (không cần, kiểm thực nghiệm).
  2. Dialog top-layer tự đặt `inset:0` + `margin:auto`; khi đẩy `inset-block-start` phải kiểm `max-height`/`height` không làm đáy dialog tràn khỏi viewport (header 56 px + announcement 36 px, màn 900 → h = 900 − 36).
  3. Không lặp luật `overlay-dialog` (`height:100%`, `max-height:none`, dòng 108–109): chỉ ghi đè bằng selector một class trong stylesheet (bundle nạp sau base nhưng overlay-dialog là tầng 3 cùng bundle, không `!important`).
  4. Fallback `0` PHẢI giữ nguyên hành vi cũ (AC-5, không JS); luật cũ `:root:has(...)` xóa vì thừa (kế hoạch §2).
  5. `prefers-reduced-motion`: không thêm chuyển động; chiều cao đổi tức thời khi resize, không animate (CLS 0).
  6. Sau đóng, `--stf-md-top`/`--stf-md-bottom` VẪN còn giá trị lần mở trước: CSS không được dựa vào việc biến rỗng/vắng để biết trạng thái đóng (trạng thái mở lấy từ `[open]`/`:modal`, không từ biến).
  7. Ngân sách CSS ±200 B (kế hoạch §9), "trần ước tính, chốt sau lần đo đầu".
  8. (Lead dời từ AC-T03-A1, 2026-12-06) Vế "click backdrop → đóng, focus về Menu" ở Below 375×812 chưa kiểm được ở T03 vì chưa có CSS dùng `--stf-md-*` (panel phủ kín, không có vùng backdrop). Lượt a11y-auditor của AC-T02-04-A1 kiểm THÊM vế này (bấm vào vùng backdrop dưới đáy header, ngoài panel). Sidebar 375 phủ kín theo thiết kế: N/A. Script kiểm phải gỡ `#NewsletterPopup` trước khi đo (popup tự mở cướp focus; mẫu: scratchpad `a1.cjs` qua wrapper `tools/qa/menu-drawer-t04-a11y2-both.cjs`).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-04-N1 | N | Below, 1440×900, `/`, scrollY 0: `dialog.getBoundingClientRect().top` − `site-header` rect.top ≤ 1 px; hàng "X Menu" trùng hàng header (tâm y lệch ≤ 1 px); `::backdrop` top = header bottom ±1 px; vùng header phải panel (logo, icon) không bị phủ (pixel mẫu ảnh chụp không mờ) | `menu-drawer-styles-measure.cjs` + ảnh chụp; so với `Sources/…below-01.png` | design-fidelity-qa | số px, ảnh trước/sau | AC-1 |
| AC-T02-04-N2 | N | Đã cuộn: dialog top = 0 ±1 px; backdrop top = `--stf-sh-height` ±1 px (56) ở 1440 và 375 | như trên | design-fidelity-qa | số px, ảnh | AC-2 |
| AC-T02-04-N3 | N | Header không sticky, cuộn khỏi khung: dialog top = 0, không có khoảng trống phía trên (pixel y 0 thuộc dialog) | như trên | design-fidelity-qa | số px, ảnh | AC-3 |
| AC-T02-04-N4 | N | Resize 1440→375 khi mở: top/backdrop khớp N1 ở 375×812; `scrollWidth` ≤ innerWidth; 320 px không cuộn ngang (1.4.10) | Playwright resize | design-fidelity-qa | số px | AC-4 |
| AC-T02-04-N5 | N | Chặn `menu-drawer.js` (`page.route`): Below mở top 0, cao = viewport, backdrop toàn khung (hành vi cũ), 0 lỗi console | Playwright | design-fidelity-qa | số px, log console | AC-5 |
| AC-T02-04-N6 | N | Sidebar: dialog toàn chiều cao, phủ header, rect dialog/backdrop giống trước FIX (sai lệch 0 px) ở 1440×900 và 375×812 | `menu-drawer-styles-measure.cjs` so snapshot trước/sau | design-fidelity-qa | bảng số px | AC-8 |
| AC-T02-04-P1 | P | CLS = 0 khi mở/đóng Below (1440 và 375, đầu trang và đã cuộn); CSS thay đổi ±≤ 200 B min | `menu-drawer-styles-cls.cjs`; `minify-stylesheet.cjs` trước/sau | design-fidelity-qa | CLS, byte | AC-6 |
| AC-T02-04-A1 | A | Below mở: tương phản chữ mục ≥ 4.5:1 và focus ≥ 3:1 không đổi (1.4.3, 1.4.11); axe 0 vi phạm trong dialog ở 1440 và 375; forced-colors: viền X/backdrop không đổi so với trước | `menu-drawer-styles-a11y.cjs`; `emulateMedia({forcedColors:'active'})` | a11y-auditor | báo cáo axe, ảnh | AC-7 |
| AC-T02-04-R1 | R | Chỉ trong `{% stylesheet %}`; 0 hard-code màu/cỡ (giá trị thô chỉ `0`, `100%`, `px` của biến); 0 khai báo lặp luật `assets/base.css` mục 7–8 hay `snippets/overlay-dialog.liquid` (trừ ghi đè có chú thích); 0 `!important`, 0 `:root:has` còn sót; Sidebar không có luật mới | bảng đối chiếu khai báo với dòng base.css/overlay-dialog; `grep` | code-reviewer | bảng, grep | DoD 02/04 |
| AC-T02-04-R2 | R | `git diff --stat` ⊆ danh sách; `theme check --path .` 0 error; `validate_theme` sạch; theme dev upload 200/302 | lệnh | code-reviewer | log | DoD |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **DoD tầng:** CLAUDE.md §9 + CSS ±≤ 200 B. **Lượt kiểm chứng:** code-reviewer (R1, R2); design-fidelity-qa (lượt 1: N1+N2 Chromium; lượt 2: N3+N4; lượt 3: N5+N6; lượt 4: P1; Firefox kiểm N1 trong lượt riêng); a11y-auditor (A1, sau lượt design-fidelity-qa để không dùng storefront song song). **Đầu ra bàn giao:** Below đạt AC 1–5, 8; tài liệu cho doc-writer: biến `--stf-md-top`/`--stf-md-bottom`, luật đã xóa.

### Task.06 / 07 — mốc template
Cấp block KHÔNG lập: điểm Lighthouse đo ở mốc template (home/collection/product, mobile+desktop); `menu-drawer.js` nạp mọi trang → perf-auditor đo ở đó ngân sách JS toàn theme ≤ 16 KB. a11y-auditor đã phủ axe/focus ở T03-A1, T02-04-A1; NVDA/VoiceOver cho Below liệt kê ở mốc cuối cho người dùng (CHỜ NGƯỜI).

## 4. Rủi ro và điểm cần người quyết
- `::backdrop` không đọc biến từ dialog (xem LƯU Ý 1) → đổi nơi ghi biến sang `documentElement`; mặc định: thử Chromium + Firefox ở T02-04, lead quyết nếu trượt.
- Header đổi chiều cao khi đang mở (font tải muộn): chấp nhận (kế hoạch §12). Không JS giữ lỗi cũ: chấp nhận.
- Khi header trong suốt (FIX-07) làm sau: không thuộc phạm vi này.
- Cây làm việc bẩn từ PRD-11: git-branch-manager chỉ stage đúng danh sách.

## 5. Câu hỏi mở
1. PRD-11 (slideshow) đã merge vào `dev` chưa, hay tách FIX-06 từ nhánh nào? Người dùng/lead; mặc định: chờ merge rồi tách từ `dev` (CLAUDE §11).
2. `::backdrop` kế thừa biến từ dialog không đạt ở Firefox thì đổi hợp đồng sang ghi biến lên `documentElement`? Lead; mặc định: có, thêm dòng vào Biên bản chốt.
3. Có cần perf-auditor cấp block cho (b)(d) không? Lead; mặc định: không, đo ở mốc template.

Lịch sử: 2026-12-05 bản đầu. · 2026-12-05 (Biên bản chốt, người dùng "ok" sau T03 vòng 1): trần JS +300 B → +600 B min (T03 Làm 4, LƯU Ý 6, AC-T03-P1, DoD, §0, §1); `overlay:close` chỉ abort resize, không `removeProperty` (chỉ `disconnectedCallback` gỡ biến); sửa AC-T03-N3 và đầu ra bàn giao khớp; thêm LƯU Ý 6 cho T02-04.
