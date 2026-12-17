# header-layouts — kế hoạch task (PRD-04c)
Nguồn: `docs/plans/header-layouts.md` (ĐÃ CHỐT 2026-12-17, phương án A), không Figma. Lập 2026-12-17, task-planner. Trạng thái: ĐÃ DUYỆT (lead, G2a, 2026-12-17).

## 0. Tóm tắt
**Đường:** đầy đủ. Vi phạm (1) có JS, (2) sửa file mọi trang, (3) trên 3 trạng thái; đạt (4) không ảnh LCP, (5) không product.
**Rủi ro perf:** (a) ảnh LCP: không, logo giữ nguyên · (b) JS lúc tải: CÓ, `header-nav.js` khi chọn menu ngang · (c) xê dịch: CÓ, dropdown, menu xuống dòng · (d) file mọi trang: CÓ, `site-header.liquid` → perf-auditor cấp block: **có** (T06).
| Task | Áp dụng | Agent | File chính | Ước tính | Phụ thuộc | Nhánh |
|-|-|-|-|-|-|-|
| 01 Khung + i18n | có | liquid-builder | section, snippet mới, 2 locale | 25–40 phút | `dev` @298d568 | `feat/PRD-04c-header-layouts-t01-frame` |
| 02 Style + trạng thái | có | css-builder | `{% stylesheet %}` của 2 file | 25–45 phút | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `assets/header-nav.js` | 25–45 phút | 02 | `…-t03-behavior` |
| 04 Trạng thái | N/A: chỉ mở/đóng và đặc/trong suốt, làm ở T02, T03 | | | | | |
| 05 i18n | N/A: chỉ tiếng Anh, làm ở T01 | | | | | |
| 06 Perf | rà soát | perf-auditor | — | 20–40 phút | 03 | chỉ khi đổi file: `perf/…-t06` |
| 07 A11y | rà soát | a11y-auditor | — | 15–30 phút | 03 | chỉ khi đổi file: `a11y/…-t07` |

Ước tính: thời gian agent chạy, chưa gồm kiểm, sửa, chờ người; chưa hiệu chỉnh.

## 1. AC block → AC task
| AC block | AC task |
|-|-|
| 1 bố cục desktop | T01-N1, T01-N2, T02-N1, T02-N2 |
| 2 bố cục mobile | T01-N2, T02-N1, T02-N3, T02-A1 |
| 3 dropdown | T03-N1, T03-N2, T03-N3, T03-A1 |
| 4 không JS | T01-N3, T03-N4 |
| 5 Tab, axe | T01-A1, T02-A1, T02-A2, T07-A1, T07-A2 |
| 6 perf | T01-P1, T02-P1, T03-P1, T06-P1, T06-P2 |
| 7 hồi quy, xuống dòng | T02-N4, T02-N5, T03-N5, T03-N6, T07-N1 |

## 2. Thứ tự, fixture, cách đo
01 → 02 → 03 → 06 → 07, không chờ block khác. JSON của người dùng đang M: không sửa, không stage.

**Menu 3 cấp.** PRD-05b dùng menu `qa-drawer` tạo sẵn trong admin và sửa tạm `header-group.json` (nay CẤM). Ở đây: fixture gitignored `templates/index.qa-header-layouts.json` đặt các section `site-header` F0–F4 với `"menu": "qa-drawer"` (báo cáo site-footer cho thấy menu có trên store, chưa rõ số cấp). Bước đầu T01: in `linklists['qa-drawer'].levels`, cần 3; thiếu thì theo câu 5.

| Mã | desktop / mobile / mở bằng |
|---|---|
| F0 | `drawer` / `logo_left` / – |
| F1 | `logo_left_inline` / `logo_left_menu_right` / hover |
| F2 | `logo_left_center` / `logo_center` / click |
| F3 | `logo_center_inline` / `logo_left` / hover |
| F4 | như F1 nhưng `menu: ""`, `drawer_menu: "qa-drawer"` |

**Helper** `tools/qa/header-layouts-fixture.cjs` (liquid-builder viết ở T01): `openLayout({ key, path, … })` gọi `openPreview` (`noPopup`), dùng `page.route` thay khối `site-header` của header group bằng khối F0–F4 lấy từ `/?view=qa-header-layouts`, giữ vị trí và class bọc (sticky, trong suốt như thật). Tùy chọn: `items: 14` (nhân `<li>` cấp 1), `noParentLink` (gỡ link đầu dropdown, giả lập url `#`), `drawerStyle`.
**Trang:** S = `/?view=qa-site-header-solid` (đặc), H = `/?view=qa-site-header` (trong suốt ở y = 0). Mặc định: S, Chromium, y = 0. Dưới 768 đo với `isMobile` + `hasTouch`.
**Không tính** ở mọi AC: thanh preview, shadow DOM của `<shopify-account>`, lỗi console của nền tảng Shopify.
**Lệnh chung** (từ `tools/`): `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/<script>.cjs`; WebKit qua HTTPS (README). `settle()` trước khi đo sau thao tác. Mỗi lúc một agent dùng storefront, mỗi lượt ≤ 2 AC.

## 3. Chi tiết từng task
Mỗi task xong khi: mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng của lead qua. Người kiểm: CR = code-reviewer, DF = design-fidelity-qa, FQ = functional-qa, AA = a11y-auditor, PA = perf-auditor.
### Task.01 — Khung + i18n
- **Mục tiêu:** schema, DOM các bố cục, menu ngang bằng `<details>`, đủ chuỗi. **Agent:** liquid-builder. **Đầu vào:** kế hoạch §0, §2–5.
- **Làm:** (1) TRƯỚC khi sửa code: viết `tools/qa/header-layouts-rects.cjs`, lưu baseline của `/` (HTML `<site-header>`; rect, computed ở 375, 768, 1199, 1440) vào `docs/reports/header-layouts/`; (2) schema §3–4; (3) modifier, thứ tự DOM; (4) `header-nav.liquid`; (5) locale, fixture, helper.
- **KHÔNG làm:** CSS, JS, `<script>` (T03), file "Không động" ở kế hoạch §2.
- **File được phép sửa:** `sections/site-header.liquid` (trừ `{% stylesheet %}`), `snippets/header-nav.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/header-layouts.md`, `docs/tasks/header-layouts.md`. Không stage: fixture, `tools/qa/*`.
- **LƯU Ý:**
  1. Bố cục hiệu lực = `drawer` khi `menu == blank` hoặc `menu.links.size == 0` (menu trống: `nil == 0` là sai); modifier và điều kiện in dùng biến này.
  2. Nút Menu trái luôn in, nút phải chỉ in khi `logo_left_menu_right`; tìm kiếm thứ hai (trước logo) chỉ in khi `logo_center`. `capture` một lần, in hai chỗ (§0.5 luật 4).
  3. Cấp 2 có url rỗng hoặc `#` thì in chữ, không in `<a>`. Link đầu dropdown mang `data-header-nav-parent-link` (T03 cần).
  4. `aria-current` theo `link.current`, không `link.active`; mục cha là trang hiện tại thì đặt trên link đầu dropdown.
  5. Filter `t` tự escape: `{{ 'k' | t: title: link.title }}`, không escape thêm (CLAUDE §13). Tên `<nav>` dùng lại `site_header.drawer.main_nav`.
  6. `visible_if` viết đúng `"{{ section.settings.desktop_layout != 'drawer' }}"`. Giá trị `logo_left`, `drawer` giữ nguyên, chỉ đổi nhãn. Bỏ `info` của `mobile_layout` thì xóa cả khóa locale.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | AC block |
|-|-|-|-|-|-|-|
| AC-T01-N1 | N | HTML `<site-header>` của `/` (setting đã lưu) giống baseline; chỉ được thêm hai modifier ở class `.site-header__bar`. Không tính: khoảng trắng giữa thẻ, `?v=` của asset | `header-layouts-rects.cjs html`, 0 khác biệt | CR | diff | 1, 2 |
| AC-T01-N2 | N | Trong `.site-header__bar`, thứ tự DOM: F1 = Menu, logo, nav, cụm icon, Menu; F2 = Menu, tìm kiếm, logo, nav, cụm icon; F3 = Menu, nav, logo, cụm icon; F4 = Menu, logo, cụm icon, Menu và 0 `header-nav` | đọc HTML 4 fixture | CR | HTML | 1, 2 |
| AC-T01-N3 | N | F1: mỗi mục cấp 1 có con là một `<details>` cùng `name` chứa `section.id`; trong bảng: link đầu "View all <tên>" (không có khi url rỗng hoặc `#`), đủ mục cấp 2, 3 như menu `qa-drawer`; mục lá là `<a>` | HTML, đọc nhánh url | CR | HTML, file:dòng | 3, 4 |
| AC-T01-P1 | P | F1: mỗi mục lá cấp 1 ≤ 4 phần tử, đếm cả `<li>`; F0: 0 `header-nav` | đếm DOM | CR | số | 6 |
| AC-T01-A1 | A | F1–F3: 0 id trùng trong header group, 0 `role="menu"`; mọi nút Menu, link tìm kiếm và `<nav>` có tên; chevron `aria-hidden` (1.3.1, 4.1.2) | đọc HTML, đếm id | CR | HTML | 5 |
| AC-T01-R1 | R | Diff chỉ trong danh sách file; `shopify theme check --path .` 0 error; `validate_theme` sạch; `/` và fixture trả 200 | lệnh | CR | log | DoD |
| AC-T01-R2 | R | Preset trùng default: 0 khóa. Đúng 1 setting mới (`dropdown_open_on`), lý do ở kế hoạch §3–4, 0 trùng nghĩa với `settings_schema.json`; default, nhãn, `info` đúng kế hoạch; 0 chuỗi hiển thị cứng | bảng so default và setting toàn cục; grep | CR | bảng | DoD |
| AC-T01-R3 | R | Code sạch: §0.5 luật 1–5 còn 0 phát hiện P1; snippet chỉ đọc tham số khai trong `{% doc %}` | bảng luật | CR | bảng | DoD |

- **Lượt kiểm:** code-reviewer. **Bàn giao:** baseline, fixture, helper, class hai bản nút Menu/tìm kiếm, `data-open-on`, `data-header-nav-parent-link`.

### Task.02 — Style + trạng thái
- **Mục tiêu:** vị trí đúng ảnh; dropdown; header có nền khi mở. **Agent:** css-builder. **Đầu vào:** T01, kế hoạch §5–6, ảnh mẫu.
- **Làm:** lưới theo modifier và ẩn bản thừa (section); menu ngang, bảng, hover, focus, forced-colors, reduced-motion (snippet); điều kiện thêm vào FIX-28.
- **KHÔNG làm:** markup, schema, JS, base.css, luật của `drawer` + `logo_left`.
- **File được phép sửa:** `{% stylesheet %}` và `{% comment %}` ghi chú CSS của `sections/site-header.liquid`, `snippets/header-nav.liquid`.
- **LƯU Ý:**
  1. Cột `minmax(max-content, 1fr)` hiện có làm menu KHÔNG xuống dòng mà tràn: cột chứa nav phải co được (`minmax(0, …)`), danh sách `flex-wrap`.
  2. FIX-28: thêm `:has(header-nav details[open])` vào danh sách trong `:not()`, không viết luật nền thứ hai. Thiếu nó thì chữ bảng trắng trên nền trắng (header trong suốt đổi `--stf-scheme-text` thành trắng).
  3. Bảng chạm đáy mục cha, không margin: khe làm mất hover (1.4.13). Mục gần mép phải: bảng không tràn khung nhìn.
  4. Cao tối đa tính theo `--stf-sh-height` PHẢI có dự phòng `--stf-size-56` (biến không có khi sticky tắt).
  5. `position`, `z-index` của wrapper đã có ở base.css: không khai lại. Chữ theo `.site-header__menu` (`--stf-ff-menu`, `--stf-tt-menu`).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | AC block |
|-|-|-|-|-|-|-|
| AC-T02-N1 | N | (a) `/` với setting đã lưu, ở 375, 768, 1199, 1440: rect của header, nút Menu, logo, từng con cụm icon và đỉnh `main` lệch baseline ≤ 0,5 px; `display`, `color`, `font-size`, nền bằng nhau. (b) F1–F3 ở 768 và 1199: rect nút Menu, logo, cụm icon lệch F0 ≤ 1 px, nav không hiện | `header-layouts-rects.cjs` | DF | bảng rect | 1, 2, 7 |
| AC-T02-N2 | N | Ở 1200 và 1440, nút Menu ẩn. F1: logo sát lề trái, nav bắt đầu sau logo, cách ≤ 48 px. F2: logo sát lề trái, tâm nav lệch tâm vùng nội dung (`document.body.clientWidth` / 2) ≤ 2 px. F3: nav sát lề trái, tâm logo lệch tâm vùng nội dung (`document.body.clientWidth` / 2) ≤ 2 px. Cả ba: cụm icon sát lề phải. "Sát" = lệch `--stf-layout-padding` ≤ 2 px, đo mép chữ hoặc ảnh, giỏ đo mép hộp | rect; ảnh cạnh ảnh mẫu | DF | rect, ảnh | 1 |
| AC-T02-N3 | N | Ở 320, 375, 767, thứ tự trái → phải của phần tử hiện: F1 = logo, tài khoản, tìm kiếm, giỏ, Menu; F2 = Menu, tìm kiếm, logo, tài khoản, giỏ và tâm logo lệch tâm vùng nội dung (`document.body.clientWidth` / 2) ≤ 2 px; F3 = Menu, logo, tài khoản, tìm kiếm, giỏ. `scrollWidth` = `clientWidth`, 0 cặp hộp chồng nhau (trừ bong bóng giỏ) | rect; ảnh cạnh ảnh mẫu | DF | rect, ảnh | 2 |
| AC-T02-N4 | N | F1–F3 với `items: 14` ở 1200: nav ≥ 2 dòng, không chồng logo hay cụm icon, `scrollWidth` = `clientWidth`. Với menu gốc, mở lần lượt từng dropdown ở 1200×500: bảng nằm trọn trong khung nhìn, nội dung dài cuộn bên trong | helper, bấm `<summary>` | DF | rect, ảnh | 7 |
| AC-T02-N5 | N | H ở 1440, F1 và F2, y = 0: đóng thì nền header alpha 0; một dropdown mở thì alpha 1, chữ và logo theo màu scheme; đóng lại thì alpha 0. Chiều cao header và đỉnh `main` đổi 0 px | computed sau `settle()` | DF | số | 7 |
| AC-T02-P1 | P | CSS tăng thêm của hai file cộng lại ≤ 4,5 KB min (section hiện 5.269 B). Trần ước tính, chốt sau lần đo đầu | `minify-stylesheet.cjs` hai file | CR | số B | 6 |
| AC-T02-A1 | A | F1–F3: mọi `a`, `button`, `summary` hiện trong thanh ở 320, 375 ≥ 44×44 px; ở 1440 thanh và bảng ≥ 24×24 (2.5.8). Chữ bảng ≥ 4,5:1, chevron và vòng focus ≥ 3:1 với scheme đang dùng (1.4.3, 1.4.11) | rect; tính từ màu computed | AA | bảng số | 2, 5 |
| AC-T02-A2 | A | F1–F3 ở 375, 768, 1440, dropdown đóng; F1 thêm 1440 có dropdown đầu mở: chuỗi Tab trong `site-header` trùng thứ tự nhìn (trên xuống, trái → phải), 0 điểm dừng ở phần tử ẩn (2.4.3); focus không bị cắt (2.4.7) | Tab thật, so rect | AA | log Tab | 5 |
| AC-T02-R1 | R | 0 khai báo lặp base.css (mục 7 Reset, 8 Kiểu chữ) hoặc snippet tầng 3 được render, trừ chỗ có chú thích lý do; 0 giá trị cứng ngoài CLAUDE §6 | bảng đối chiếu | CR | bảng | DoD |
| AC-T02-R2 | R | §0.5 còn 0 P1; chỉ chuyển động `opacity`/`transform` (trừ khối màu FIX-24), tắt khi reduced-motion; 0 `order`, 0 `!important`, 0 chú thích trong `{% stylesheet %}`; `theme check` 0 error; diff đúng file | grep, `stylesheet-comments.cjs` | CR | log | DoD |

- **Lượt kiểm:** code-reviewer, design-fidelity-qa, a11y-auditor. **Bàn giao:** rect sau T02, số byte.

### Task.03 — Hành vi
- **Mục tiêu:** Hover/Click, Esc, bấm ngoài, focus ra ngoài. **Agent:** js-builder. **Đầu vào:** hook T01, kế hoạch §0c, §7.
- **Làm:** `assets/header-nav.js`; `<script defer>` trong snippet; `tools/qa/header-nav-behavior.cjs <engine> <mode>`.
- **KHÔNG làm:** CSS, markup khác, sửa `site-header.js`.
- **File được phép sửa:** `assets/header-nav.js`, `snippets/header-nav.liquid` (chỉ thẻ `<script>`).
- **LƯU Ý:**
  1. Hover đã mở bảng thì cú bấm chuột kế tiếp của `<details>` sẽ ĐÓNG nó: phải `preventDefault`, rồi đi theo link `data-header-nav-parent-link`; không có link thì giữ mở (câu 2).
  2. Enter/Space trên `<summary>` cũng sinh `click`: phân biệt bằng `pointerType` của `pointerdown` gần nhất và `detail === 0`.
  3. Esc nghe ở `document` (mở bằng hover, focus ở ngoài).
  4. `focusout` với `relatedTarget` null (rời cửa sổ, Safari bấm chuột) không phải focus ra ngoài.
  5. Đang mở mà khung nhìn xuống dưới 1200: nav ẩn nhưng `open` còn, header kẹt nền đặc. Đóng qua `matchMedia('(min-width: 75em)')`.
  6. Trình duyệt chưa hỗ trợ `<details name>`: JS tự đóng bảng khác. Đóng trước khi điều hướng (bfcache).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | AC block |
|-|-|-|-|-|-|-|
| AC-T03-N1 | N | F1 ở 1440, chuột: rê vào mục cha → `open`; rê xuống bảng và ở đó 1 s → vẫn mở; rời cả mục và bảng → đóng trong ≤ 500 ms; bấm tên mục → tới url của mục; với `noParentLink` bấm → url không đổi, bảng vẫn mở | `header-nav-behavior.cjs` hover; Chromium, Firefox, WebKit | FQ | log 3 engine | 3 |
| AC-T03-N2 | N | F2 ở 1440: rê chuột 1 s không mở; bấm mở, bấm lại đóng. F1 ở 1440 với `hasTouch`: chạm mở, chạm lại đóng, url không đổi | mode click, touch; Chromium, WebKit | FQ | log | 3 |
| AC-T03-N3 | N | F1 và F2: mở mục B khi A đang mở → đúng 1 `details[open]` trong `header-nav`; bấm vào `main` → 0; Tab ra khỏi link cuối của bảng sang mục kế → bảng đó đóng; đổi khung nhìn 1440 → 1024 khi đang mở → 0 | mode close; Chromium, Firefox, WebKit (WebKit: Tab bằng `focus()`) | FQ | log | 3, 7 |
| AC-T03-N4 | N | F1, F2 ở 1440, (a) chặn `header-nav.js`, (b) `javaScriptEnabled: false`: bấm và Enter đều mở/đóng từng mục cha; mọi link trong bảng có `href` và bấm link cấp 2 đầu tiên tới đúng trang | mode nojs | FQ | log | 4 |
| AC-T03-N5 | N | F1: gỡ rồi gắn lại `header-nav` 5 lần → tổng listener của `document` bằng trước khi gỡ, một lần bấm chỉ đổi `open` một lần; F1 và F3 cùng trang `/?view=qa-header-layouts`: mở ở F1 không đổi F3 | CDP `getEventListeners` (Chromium) | FQ | số | 7 |
| AC-T03-N6 | N | (a) 5 script ở kế hoạch §10 chạy trên header đã lưu: PASS, hoặc mục trượt cũng trượt y hệt trên `dev` @298d568. (b) F1–F3 trên H: cuộn quá header → `data-stuck` và alpha 1; `hide_on_scroll` bật, cuộn xuống 600 px → `data-hidden`; ở 1024 và 375 mọi nút Menu hiện mở drawer ở cả Below và Sidebar, Esc trả focus về đúng nút; mọi link tìm kiếm hiện mở hộp tìm kiếm; ở 1440 nút quốc gia và icon tài khoản mở hộp của mình | 5 script; mode regress | FQ | log | 7 |
| AC-T03-P1 | P | 1 request `header-nav.js` ở F1, 0 ở F0 và F4; thẻ có `defer`; 0 lệnh đọc layout (`getBoundingClientRect`, `offset*`, `getComputedStyle`…); ghi B min và gzip | network, grep | CR | log, số | 6 |
| AC-T03-A1 | A | F1 và F2 ở 1440, chỉ bàn phím: Enter và Space trên mục cha đổi `open` và url không đổi; Esc khi focus trong bảng → đóng, focus về `<summary>` đó; Esc khi bảng mở bằng hover và focus ở ngoài `header-nav` → đóng, focus không đổi; cây truy cập có trạng thái mở (2.1.1, 1.4.13, 2.4.3, 4.1.2) | Chromium, Firefox; cây AX qua CDP | AA | log, cây AX | 3 |
| AC-T03-R1 | R | JS chỉ ghi `open`; 0 đặt style, 0 tạo markup, 0 truy vấn class `__…`; listener, timer, `matchMedia` dọn trong `disconnectedCallback`. §0.5 còn 0 P1 (hàm ≤ 40 dòng, trễ đóng là hằng có tên); `theme check` 0 error; diff đúng file | đọc code, bảng luật, lệnh | CR | log | DoD |

- **Lượt kiểm:** code-reviewer, functional-qa (3 lượt, 2 AC/lượt), a11y-auditor. **Bàn giao:** hành vi, byte JS.

### Task.06 Rà soát perf, Task.07 Rà soát a11y (không sửa file)
LƯU Ý T06: Lighthouse không qua `page.route`. Lead tạo fixture gitignored `templates/index.qa-header-layouts-lh.json` = `templates/index.json` + một section F1 đặt CUỐI (đặt đầu làm slideshow mất ưu tiên LCP). Trang có hai header nên số bi quan hơn thật.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | AC block |
|-|-|-|-|-|-|-|
| AC-T06-P1 | P | `/` và `/?view=qa-header-layouts-lh`, mobile và desktop, trung vị 3 lượt: Perf ≥ 91, A11y = 100 | `lighthouse-store.mjs`, `BLOCK` theo CLAUDE §1 | PA | JSON | 6 |
| AC-T06-P2 | P | F0–F3 trên S và H, 375 và 1440, menu một dòng, chặn font: tổng mọi `layout-shift` có nguồn trong header hoặc `main` = 0 lúc tải và khi mở/đóng ×3 (kể cả `hadRecentInput`; mở/đóng chỉ ở 1440, F1–F3). Menu 14 mục: ghi số, không chấm (câu 3) | PerformanceObserver qua helper | PA | số, nguồn | 6 |
| AC-T07-A1 | A | Axe 0 vi phạm mọi mức trong header group: F0–F3 × S và H × 375, 768, 1440, đóng; F1–F3 ở 1440 thêm một dropdown mở. Ở 320 (= zoom 400% của 1280) không cuộn ngang (1.4.10). `forced-colors`: mục, chevron, viền bảng, focus nhìn thấy | axe ở vị trí nghỉ (CLAUDE §13), ảnh | AA | JSON, ảnh | 5 |
| AC-T07-A2 | A | NVDA + Chrome, VoiceOver + Safari: F1 đọc tên mục cha, trạng thái mở/đóng, link "View all" | nghe thử | người dùng | xác nhận | 5 |
| AC-T07-N1 | N | Theme editor: đổi từng bố cục thấy ngay kết quả; "Open dropdown items on" ẩn khi chọn Drawer, hiện ở ba bố cục kia | thử, không Save | người dùng | xác nhận | 7 |

## 4. Rủi ro
- Hồi quy mọi trang: T01-N1, T02-N1, T03-N6 chặn. Người dùng đổi setting header giữa chừng thì chụp lại baseline từ `dev` @298d568.

## 5. Câu hỏi mở
1. (lead) AC 3 "Esc trả focus về mục cha" chưa nói khi mở bằng hover, focus ở chỗ khác. Mặc định: đóng, không dời focus.
2. (lead) Kế hoạch §7 "chỉ ghi `open`" mâu thuẫn với §0c "bấm chuột mở trang". Mặc định: JS gọi `.click()` trên link `data-header-nav-parent-link`; Ctrl+bấm không mở tab mới.
3. (người dùng) Menu từ 2 dòng trên trang trong suốt: lề âm 56 px chỉ đúng sau khi JS đo (sticky tắt thì không chỉnh), nên có thể xê dịch lúc tải; AC 6 "CLS 0" chỉ chắc với menu một dòng. Mặc định: chấp nhận, ghi số đo.
4. (lead) `hide_on_scroll` bật, mở dropdown rồi cuộn xuống: header trượt đi cùng bảng. Mặc định: giữ nguyên.
5. (người dùng) `qa-drawer` mất hoặc thiếu cấp 3: mặc định chèn `<details>` 3 cấp bằng `page.route` để thử CSS/JS; phần Liquid của T01-N3 ghi CHƯA KIỂM tới khi có menu.
6. (người dùng) Menu ngang ở ≥ 1200 px không có nút Menu nên `secondary_menu`, `drawer_menu` không hiện. Mặc định: chấp nhận.

## 6. Lịch sử
- 2026-12-17: bản đầu.
- 2026-12-17 (lead, G2a): nhận mặc định của cả 6 câu hỏi mở; câu 3 và 6 báo người dùng khi nghiệm thu.
- 2026-12-17 (lead, sau lần đo đầu T02): tâm tính theo `document.body.clientWidth` (trang giữ chỗ thanh cuộn); trần CSS 2,9 → 4,3 KB min (đo +4.007 B min, gzip +1,2 KB; đủ chức năng đã chốt, cắt thêm là mất hover hoặc dự phòng), báo người dùng khi nghiệm thu.
- 2026-12-17 (T02 vòng 1): N3 KHÔNG ĐẠT ở F2@320 (logo 106 px chồng hộp icon 1,1 px) → css-builder: lề thanh ở `logo-center` mobile `--stf-size-8`, cột hai bên tối thiểu 2 × 44. Kèm 3 P2 của code-reviewer.
- 2026-12-17 (lead): T02 vòng 1 ĐẠT; trần CSS chốt 4,5 KB (đo 4.318 B). Ở 320 có thanh cuộn (chỉ desktop) tên shop có thể cắt "…": chấp nhận, điện thoại thật không có thanh cuộn chiếm chỗ.
- 2026-12-17 (T03 vòng 1): code-reviewer P1 `const` toàn cục trùng khi script in hai lần, P2 `pointerType` không xóa → js-builder sửa, hai kiểm mới trong mode `lifecycle`. T03 ĐẠT: N1, N3 ba trình duyệt; N2 Chromium + WebKit; N4 Chromium (Firefox tắt JS: công cụ treo); N5, N6, P1, A1, R1. T07-A1 ĐẠT 36/36 ô (chạy trước T06 vì code không đổi).
- 2026-12-17 (T06): P1 ĐẠT (menu ngang: mobile 93, desktop 94, A11y 100; trang chủ 93 / 95), P2 ĐẠT (0 ở 16 ô; 14 mục trong suốt ở 1200: 0,025). Không đổi file theme nên không có nhánh t06/t07. Còn CHỜ NGƯỜI: T07-A2, T07-N1, T01-N3 (menu thật).
