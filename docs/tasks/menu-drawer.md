# menu-drawer — kế hoạch task (PRD-05)
Nguồn: `docs/specs/menu-drawer.md`, `docs/plans/menu-drawer.md` (ĐÃ CHỐT 2026-11-30, phương án A). 2026-11-30, task-planner. Trạng thái: ĐÃ DUYỆT (2026-11-30, theo Biên bản lead G2a).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) 0 JS → đạt; (2) sửa `sections/site-header.liquid` (header group, mọi trang) → vi phạm; (3) 5 setting nhưng ≥ 4 trạng thái hiển thị (đóng/mở, cấp con mở, rỗng, mục hiện tại) → vi phạm; (4) không ảnh → đạt; (5) không product → đạt.
**Rủi ro perf:** (a) không: 0 ảnh (kế hoạch §8) · (b) không: 0 JS mới, `overlay-dialog.js` đã nạp mọi trang (theme.liquid:21) · (c) có: lớp phủ mở/đóng, cấp con mở rộng · (d) có: snippet + CSS + DOM menu vào header group mọi trang → perf-auditor cấp block: **có**.
Ước tính 2,5–2,75 ngày; ban đầu, chưa hiệu chỉnh (sổ không có giờ; PRD-04 4 vòng sửa → lấy biên trên).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet mới, section, 2 locale, fixture | 0,75 | `dev` @24734ea | `feat/PRD-05-menu-drawer-t01-frame` |
| 02 Style | có | css-builder | `{% stylesheet %}` snippet | 0,5–0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | N/A: 0 JS mới (Biên bản A, kế hoạch §7); hành vi dialog kiểm ở T01-N2, `<details>` ở T04-N1 | — | — | 0 | — | — |
| 04 Trạng thái | có | css-builder | `{% stylesheet %}` snippet | 0,5 | 02 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, `t` trong snippet/section | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (c, d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-05-menu-drawer-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-05-menu-drawer-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 mở/đóng, focus, modal | T01-N2, T01-A1, T07-A1 | N, A |
| 2 menu chính, `aria-current`, `drawer_menu` | T01-N1, T01-N3, T02-N1 | N |
| 3 cấp con `<details>`, mũi tên, 3 cấp | T01-N3, T04-N1, T04-N2 | N |
| 4 secondary, account, nav có nhãn | T01-N1, T01-A1, T02-N2 | N, A |
| 5 perf | T01-P1, T02-P1, T04-P1, T04-P2, T06-P1, T06-P2 | P |
| 6 a11y | T02-A1, T02-A2, T04-A1, T05-A1, T07-A1, T07-A2 | A |
| 7 editor, check, upload | T01-R1, T04-N3 (CHỜ NGƯỜI), T05-R1 | N, R |
Lỗ hổng: không. AC-7 chỉ ĐẠT khi người dùng xác nhận T04-N3.

## 2. Thứ tự và phụ thuộc
01 → 02 → 04 → 05 → 06 ∥ 07. Tách từ `dev` @24734ea (đã có PRD-01/03/04, FR-SH, FIX-SCHEME, FIX-MENU-ICON); không chờ block chưa merge. Gọi có sẵn, KHÔNG sửa: `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/close.svg`, `assets/chevron-down.svg`.
**Fixture:** `templates/index.qa-menu-drawer.json` = một section `qa-tall` (như `index.qa-site-header-solid.json`), xem `?view=qa-menu-drawer`; không stage. Tổ hợp setting header chỉ đổi được ở `sections/header-group.json`: người kiểm sửa TẠM (`drawer_menu`, `secondary_menu`, `customer_account_menu`, `show_nested_arrow`), trả lại; trước MỖI snapshot `git diff -- sections/header-group.json` rỗng. Menu 3 cấp + link 40 ký tự: người dùng tạo menu `qa-drawer` trong admin (Online Store › Navigation) một lần (Câu hỏi 7); chưa có thì phần 3 cấp/link dài của AC liên quan là CHỜ NGƯỜI. Mục hiện tại: ở `/?view=qa-menu-drawer` link Home có `link.current`.
Script: đọc `tools/qa/README.md`; dùng lại `overlay-dialog-behavior.cjs`, `cls-dialog-toggle.cjs`, `minify-stylesheet.cjs`, `axe-dialog.cjs`, `lighthouse-store.mjs`; mới thì lưu `tools/qa/menu-drawer-*.cjs`.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** schema §4, snippet theo §5, nút Menu nối drawer. **Agent:** liquid-builder · 0,75 ngày · **Đầu vào:** kế hoạch §0, §4, §5, §7.
- **Làm:** snippet (LiquidDoc, markup); section: 5 setting, `render`, thuộc tính nút; khóa `t` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, overlay-dialog/icon, `header-group.json`, setting HOÃN.
- **File được phép sửa:** `snippets/menu-drawer.liquid`, `sections/site-header.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/menu-drawer.md`, `docs/plans/menu-drawer.md`, `docs/tasks/menu-drawer.md`. Không stage fixture.
- **LƯU Ý riêng:**
  1. `link_list` `default` chỉ nhận `main-menu`, `footer`; trả `blank` khi chưa chọn/menu bị xóa (MCP: input-settings). `customer_account_menu` KHÔNG có `default` (kế hoạch §4 đã sửa, G2a); không dùng `customer-account-main-menu`.
  2. `aria-current` theo `link.current`, KHÔNG `link.active` (khớp cả URL con). Tối đa 3 cấp (MCP linklist). Menu hiệu lực = `drawer_menu` hoặc `menu`.
  3. Id, tiêu đề: `assign` trước (`append: section.id`); tham số `render` không ghép `+`.
  4. `render` SAU `</site-header>`: ngoài grid `.site-header__bar` và luật trong suốt đổi `--stf-scheme-text` (site-header.liquid:214).
  5. ≥ 1 menu có link mới render drawer VÀ nút Menu; cả 3 rỗng → không render cả hai (không `hidden`, không `commandfor`; G2a). `<ul role="list">` (reset base.css:428); không `role="menu"`.
  6. DOM tính cả icon (`span`+`svg`+`path`).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | 1 `dialog#MenuDrawer-<section.id>` `.menu-drawer` drawer-start; `li` cấp 1 = link menu hiệu lực; secondary/account blank → 0 nav, có → nav sau menu chính; 3 menu rỗng → 0 dialog VÀ 0 nút Menu trong DOM | `qa/preview.cjs`, 4 tổ hợp | code-reviewer | HTML | AC-2, 4, 5 |
| AC-T01-N2 | N | Click/Enter/Space → mở, focus nút đóng; Esc, X, backdrop → đóng, focus về Menu; 3 engine, ghi native/fallback (overlay-dialog.js:36–60) | Playwright | functional-qa | log | AC-1 |
| AC-T01-N3 | N | Menu `qa-drawer`: `details > summary` + `ul` tới cấp 3; đúng 1 `aria-current=page`; mũi tên tắt → 0 icon summary | HTML | code-reviewer (CHỜ NGƯỜI tới khi có menu) | HTML | AC-2, 3 |
| AC-T01-P1 | P | 0 `<script>`/`<style>` mới; phần tử `dialog *` ≤ 15 + 3 × MỌI mục menu kể cả cấp con (§9), ghi số | đếm | code-reviewer | số | AC-5 |
| AC-T01-A1 | A | Tên dialog "Menu"; mỗi `nav` nhãn riêng; axe 0 mở 1440/375 (1.3.1, 4.1.2) | axe | a11y-auditor | log | AC-1, 4 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload 200/302; 0 `range` mới | lệnh | code-reviewer | log | AC-7 |
| AC-T01-R2 | R | Preset trùng default: 0; 5 id đúng §4; default `link_list` ∈ {`main-menu`, `footer`, không}; `customer_account_menu` không `default` | bảng | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** class, id dialog, setting id, khóa, số DOM.

### Task.02 — Style
- **Mục tiêu:** thanh trên, danh sách, cấp con, secondary/account theo spec §2–4. **Agent:** css-builder · 0,5–0,75 ngày · **Đầu vào:** class T01; kế hoạch §6.
- **Làm:** `{% stylesheet %}` tầng 3 trong snippet; thiếu token → `docs/foundation-requests.md` + `/* MOVE→… */`.
- **KHÔNG làm:** mũi tên xoay, hover, mục hiện tại, forced-colors (04); markup; `{% style %}`.
- **File được phép sửa:** `snippets/menu-drawer.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Đè overlay-dialog bằng `.menu-drawer .overlay-dialog__…` (thứ tự bundle không bảo đảm), 0 `!important`; không khai `border` nút đóng (đè viền forced-colors overlay-dialog.liquid:196).
  2. Nút đóng bỏ nền tròn, sang trái tiêu đề, giữ 36×36; h2 mang cỡ heading-5xl của base.css: tiêu đề "MENU" ghi đè trong `.menu-drawer .overlay-dialog__title` bằng biến preset `body-sm`, kèm chú thích; là ngoại lệ được phép (G2a), không thêm `title_class` vào overlay-dialog.
  3. `.heading-6xl` dùng `--stf-ff-heading` (base.css:530): đè bằng `--stf-ff-menu` kèm chú thích.
  4. Summary: `list-style: none` + `::-webkit-details-marker`.
  5. Lệch đã biết (rộng 600/477, cao thanh, spec §12) là P2. Body `overflow-y:auto` không được cắt ring.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Mở drawer 1440/375 × scheme-1 so `Menu_drawer.png`: X trái tiêu đề, gap 16 ±2, không nền tròn, kẻ dưới 1px; mục cấp 1 lề = `--stf-layout-padding` ±2, font-size = `--stf-fs-6xl` (44/34 ±1); 0 lệch P0/P1 | rect + computed + ảnh | design-fidelity-qa | bảng, ảnh | AC-2 |
| AC-T02-N2 | N | Link 40 ký tự ở 320: xuống dòng, không cắt, panel 0 cuộn ngang; cấp 2/3 thụt so cấp trên; thứ tự main → secondary (chữ nhỏ) → account | ảnh, rect | design-fidelity-qa | ảnh | AC-4, 6 |
| AC-T02-P1 | P | CSS T02 ≤ 1,0 KB min (phần của trần 1,4 KB, trần ước tính, chốt sau lần đo đầu); 0 transition thuộc tính layout | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Scheme-1/2/3: chữ mục, secondary, account ≥ 4,5; X + focus ≥ 3; ghi số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-6 |
| AC-T02-A2 | A | Link, summary, nút đóng, mục secondary ≥ 24×24 (ghi số so 44) (2.5.8); 320 và 1280@400%: 0 cuộn ngang (1.4.10); ring không bị cắt (2.4.7) | rect, ảnh | a11y-auditor | log, ảnh | AC-6 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6); ghi đè overlay-dialog chỉ `.menu-drawer .overlay-dialog__*`, 0 `!important`; file ⊆ danh sách | grep | code-reviewer | log | DoD 02 |
| AC-T02-R2 | R | Lặp tầng thấp: 0 khai báo lặp base.css Reset (295–482), Kiểu chữ (529, 703+), stylesheet `overlay-dialog`, `icon`, trừ khai báo có chú thích; ngoại lệ được phép duy nhất: ghi đè cỡ tiêu đề "MENU" bằng biến preset `body-sm` (G2a) | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS, FR (nếu có).

### Task.04 — Trạng thái
- **Mục tiêu:** cấp con mở/đóng + mũi tên, mục hiện tại, hover, reduced-motion, forced-colors. **Agent:** css-builder · 0,5 ngày · **Đầu vào:** T02.
- **Làm:** luật trạng thái trong cùng `{% stylesheet %}`; hover trong `@media (hover: hover)`.
- **KHÔNG làm:** markup, JS, sửa base.css.
- **File được phép sửa:** `snippets/menu-drawer.liquid` (chỉ `{% stylesheet %}`).
- **LƯU Ý riêng:**
  1. Không animate chiều cao cấp con (`::details-content`, `interpolate-size` = thuộc tính layout); accordion tức thì (spec Q7 mặc định).
  2. Mũi tên xoay bằng `transform` qua `details[open] > summary`: thiếu `>` thì cấp cha mở làm xoay mũi tên cấp con.
  3. Reduced-motion đã ép ở base.css:471: không viết lại.
  4. Mục hiện tại: chỉ báo không chỉ bằng màu (gạch chân) theo `[aria-current=page]` (1.4.1; Câu hỏi 6).
  5. forced-colors: không dùng nền/box-shadow làm chỉ báo duy nhất.
  6. Hover KHÔNG dùng opacity: gạch chân khi hover, giữ màu (opacity 50% = 3,54:1 < 4,5 cho chữ nhỏ). Gạch chân mục hiện tại dùng offset `--stf-size-4` (offset em không vẽ ở forced-colors với chữ lớn).
  6. `summary` không mang URL, không thêm link cha vào cấp con (G2a).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Click/Enter/Space trên summary đổi `open` (cấp 2 và 3), dialog vẫn mở; 3 engine | Playwright | functional-qa | log | AC-3 |
| AC-T04-N2 | N | Ép 1440/375: cấp con đóng/mở, mũi tên 0°/180° ±1, mục hiện tại có gạch chân, hover; 0 lệch P0/P1 so mặc định spec Q6 | computed + ảnh | design-fidelity-qa | ảnh | AC-3 |
| AC-T04-N3 | N | Editor thật: đổi `menu`, `drawer_menu`, secondary, account, mũi tên → render lại không lỗi, drawer mở lại được | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-7 |
| AC-T04-P1 | P | CLS trang = 0: tải, mở/đóng drawer ×3, mở/đóng cấp con ×3; 1440 + 375, chặn font (CLAUDE §13) | `qa/cls-dialog-toggle.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-P2 | P | CSS cả snippet ≤ 1,4 KB min (kế hoạch §9; người dùng ok, đo 1.368 B; trần ước tính); transition chỉ `transform`/`opacity` | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T04-A1 | A | Reduced-motion: transition mũi tên + dialog ≤ 0,01 ms; forced-colors: summary, mũi tên, gạch chân hiện tại, focus thấy được; cây AX (CDP `Accessibility.getFullAXTree`) summary expanded true/false (4.1.2) | computed, ảnh | a11y-auditor | ảnh, cây AX | AC-6 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R2); 0 `!important`; diff chỉ `{% stylesheet %}` | bảng, diff | code-reviewer | bảng | DoD 04 |
**Task xong khi:** như T01 (N3 cần người dùng). **Lượt:** functional-qa, design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer; functional-qa soạn kịch bản N3. **Đầu ra:** bảng trạng thái, CLS, byte.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 ngày · **Đầu vào:** khóa T01.
- **Làm:** `site_header.drawer.*` (nhãn 3 nav), nhãn/`info` 5 setting + header "Navigation".
- **KHÔNG làm:** class, markup ngoài `t`, CSS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `snippets/menu-drawer.liquid` và `sections/site-header.liquid` (chỉ thẻ `t`).
- **LƯU Ý riêng:**
  1. Chỉ locale `en` (2 file); dùng lại `site_header.menu`, `accessibility.close`.
  2. `t` tự escape nội suy, không `| escape` (CLAUDE §13).
  3. Tiêu đề 1,5× không được đẩy nút đóng ra ngoài thanh trên.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (văn bản, `aria-label`, nhãn/`info` schema); 0 MissingTranslation | grep + theme check | code-reviewer | log | AC-7 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: thanh trên không tràn, nhãn nav đọc đúng, 0 cuộn ngang (1.4.10, 4.1.2) | thay DOM, ariaSnapshot | a11y-auditor | ảnh, snapshot | AC-6 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK; `info` của `secondary_menu` đúng câu kế hoạch §4 | lệnh | code-reviewer | log | AC-7 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
- **Agent:** perf-auditor · 0,25 ngày · `/` thật.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/` mobile + desktop ≥ 10 lần/thiết bị đo A/B cùng thời điểm: khóa `ab_dev_24734ea_mobile_x10` (A) so `ab_prd05_3209782_mobile_x10` (B) trong `docs/perf/baseline.json`: chênh trung vị ≤ 2 điểm VÀ Mann–Whitney p ≥ 0,05; CLS ≤ 0,1 | `qa/lighthouse-store.mjs` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | `shopify theme profile /`: ghi ms render `menu-drawer`; số phần tử drawer trên `/` ≤ ngân sách T01-P1 (15 + 3 × mọi mục menu kể cả cấp con) | lệnh, đếm | perf-auditor | log | AC-5 |

### Task.07 — A11y (cấp block)
- **Agent:** a11y-auditor · 0,25 ngày.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | `/` + fixture 1440/375, drawer mở + cấp con mở: axe 0; Tab: đóng → mục → summary → cấp con → secondary → account, không ra trang nền; Esc trả focus nút Menu (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Playwright + axe | a11y-auditor | log | AC-1, 6 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên dialog "Menu", nhãn nav, trạng thái mở/đóng summary, "trang hiện tại" | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |

## 4. Rủi ro và điểm cần người quyết
- Tiêu đề "MENU" đè chữ h2 của overlay-dialog: ngoại lệ đã được duyệt (G2a), chỉ trong `.menu-drawer`.
- Mục cha có con mất URL (summary không phải link): đã chấp nhận (G2a).
- Menu lớn tăng DOM mọi trang (spec §11): T06-P2 ghi số.

## 5. Câu hỏi mở
Đã đóng (lead, G2a, 2026-11-30): 1 bỏ `default` của `customer_account_menu`; 2 cả 3 menu rỗng → không render drawer và nút Menu; 3 tiêu đề đè bằng `body-sm` trong `.menu-drawer` (ngoại lệ T02-R2); 4 `summary` không mang URL; 8 baseline T06 = khóa `prd04_t05_6f247e6_x10`. Ngoài phạm vi (Biên bản 2026-11-30): PRD-05b (drawer Below/Sidebar) và Countdown timer là block riêng sau PRD-05.
Còn mở:
5. Designer: chữ cấp 2/3, secondary, account. Mặc định: cấp 2 `.heading-xl`, cấp 3 `.body-lg`, secondary/account `.body-sm`.
6. Designer: chỉ báo mục hiện tại. Mặc định: gạch chân + `aria-current`.
7. Người dùng: tạo menu `qa-drawer` (3 cấp, 1 link 40 ký tự). Mặc định: chưa có thì AC liên quan CHỜ NGƯỜI.

## Lịch sử thay đổi
- 2026-11-30: lập bản đầu (task-planner).
- 2026-11-30: áp Biên bản lead G2a (5 trả lời: bỏ default account menu; 3 menu rỗng → không nút Menu; tiêu đề `body-sm` ngoại lệ; summary không URL; baseline `prd04_t05_6f247e6_x10`); đóng câu hỏi 1–4, 8; ĐÃ DUYỆT.
- 2026-11-30: áp Biên bản mới: trần CSS cả snippet 1,3 → 1,4 KB (đo 1.368 B); AC-T04-A1 dùng cây AX CDP thay ariaSnapshot; LƯU Ý T04 thêm 6 (hover không opacity, offset gạch chân `--stf-size-4`); ghi PRD-05b và Countdown timer là block riêng.
- 2026-12-01: áp Biên bản mới: AC-T06-P1 baseline = đo A/B cùng thời điểm (`ab_dev_24734ea_mobile_x10` vs `ab_prd05_3209782_mobile_x10`), giữ ngưỡng; AC-T01-P1 và AC-T06-P2 ngân sách DOM = 15 + 3 × mọi mục menu kể cả cấp con (§9).
