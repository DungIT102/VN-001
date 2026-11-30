# site-header — kế hoạch task (PRD-04)
Nguồn: `docs/specs/site-header.md`, `docs/plans/site-header.md` (ĐÃ CHỐT 2026-11-30, phương án A). 2026-11-30, task-planner. Trạng thái: ĐÃ DUYỆT (lead 2026-11-30): 8 câu hỏi mở theo mặc định; câu 6: trước MỖI snapshot `git diff -- sections/header-group.json` phải chỉ còn thay đổi của task; câu 8: baseline đo trên `dev` @3397178 trước khi builder đụng file.

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS → vi phạm; (2) sửa layout, `header-group.json` → vi phạm; (3) 12 setting, 4 trạng thái → vi phạm; (4) logo eager màn đầu → không chắc; (5) không product → đạt.
**Rủi ro perf:** (a) ảnh LCP: không ở trang chủ (slideshow PRD-11); logo eager mọi trang, có thể là LCP trang ít nội dung · (b) JS lúc tải: có (`site-header.js` defer khi sticky/ẩn bật) · (c) xê dịch: có (sticky, ẩn/hiện, trong suốt ↔ đặc, bong bóng) · (d) file mọi trang: có (layout, header group) → perf-auditor cấp block: **có**.
Ước tính 3,25–4 ngày, ban đầu, chưa hiệu chỉnh (sổ không có giờ; PRD-03 6 vòng sửa → biên trên).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, group, layout, 2 locale, fixture | 0,75 | PRD-03 ở `dev` | `feat/PRD-04-site-header-t01-frame` |
| 02 Style | có | css-builder (+ liquid-builder class preset) | 2 thẻ style, FR | 0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `assets/site-header.js`, 1 dòng script | 0,5–0,75 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | css-builder (+ liquid-builder schema) | 2 thẻ style, schema `transparent_overlay`, 1 khóa info | 0,5–0,75 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, section (`t`) | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (a–d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-04-site-header-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-04-site-header-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 cấu trúc, logo, icon, bong bóng | T01-N1, T01-N2, T01-A1, T02-N2, T05-N2 | N, A |
| 2 sticky, ẩn/hiện, focus, scroll-padding | T02-N1, T02-A3, T03-N1, T03-A1, T04-P1 | N, A, P |
| 3 trong suốt ↔ đặc | T03-N2, T04-N1, T04-N2 | N |
| 4 a11y | T01-A1, T02-A1, T02-A2, T04-A1, T04-A2, T05-A1, T07-A1, T07-A2 | A |
| 5 perf | T01-P1, T02-P1, T03-P1, T03-P2, T04-P1, T04-P2, T06-P1, T06-P2 | P |
| 6 editor, check, upload | T01-R1, T03-N3, T04-N3 (CHỜ NGƯỜI), T05-R1 | N, R |
Lỗ hổng: không; AC-6 chỉ ĐẠT khi người dùng xác nhận T04-N3.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 ∥ 07. **Chặn:** `dev` hiện @2d9eb67, CHƯA chứa PRD-03 (`docs/FR-AB-colors` @3397178); người dùng merge xong mới tách t01 từ `dev` (git-branch-manager dừng nếu thiếu). Gọi có sẵn: `snippets/icon.liquid` + `assets/account.svg`, `search.svg`, `cart.svg`; không sửa. Script: đọc `tools/qa/README.md` trước; mới thì lưu `tools/qa/site-header-*.cjs`.
Tổ hợp setting header chỉ đổi được ở `sections/header-group.json`: người kiểm sửa TẠM, trả lại, `git diff` rỗng trước snapshot (Câu hỏi 6).

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** schema §4, markup §5, group, skip link, fixture. **Agent:** liquid-builder · 0,75 ngày · **Đầu vào:** kế hoạch §0, §4–5, §8.
- **Làm:** section (`"blocks": []`); group sau `announcement-bar`; layout: skip link trước `{% sections %}`, `<main id="MainContent">`; khóa `t` tối thiểu; fixture `templates/index.qa-site-header.json` = `sections/qa-transparent-ready.liquid` (mới, `data-transparent-header-ready`, nền #B29888 spec §10) + `qa-tall`; `index.qa-site-header-solid.json` = `qa-tall`.
- **KHÔNG làm:** CSS, `<script>` (MissingAsset), `aria-expanded`, block (PRD-05).
- **File được phép sửa:** `sections/site-header.liquid`, `sections/header-group.json`, `layout/theme.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/site-header.md`, `docs/plans/site-header.md`, `docs/tasks/site-header.md`. Không stage: 2 fixture, `sections/qa-*.liquid`.
- **LƯU Ý riêng:**
  1. Hợp đồng PRD-05/07/09 (roadmap 3–4): `data-site-header-menu`, `data-cart-count`, icon `<a href>` `routes.*_url`; không đổi sau merge (JS đọc DOM, id section sinh động).
  2. `aria-label` link cart che chữ ẩn chứa số (Câu hỏi 5).
  3. Logo `image_tag` width/height, `widths` 1×/2× `logo_width(_mobile)`, `sizes` px, eager, không `fetchpriority`/preload (roadmap R3). Không `h1`.
  4. Range sai bước: theme dev 500 mọi trang (CLAUDE §13).
  5. Group: không đổi `name`; `settings` rỗng (kế hoạch §3).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `/`, fixture: 1 `site-header` giữa `.announcement-bar` và `main#MainContent`; có `button[data-site-header-menu]`, logo `<a href>` = `routes.root_url`, 3 `<a>`; `[data-cart-count]` `hidden` khi giỏ 0, hiện khi 2 | `qa/preview.cjs` | code-reviewer | HTML | AC-1 |
| AC-T01-N2 | N | Không ảnh → tên shop (40 ký tự); có ảnh → `alt` = tên shop; không `transparent_logo` → 1 `<img>` | 3 tổ hợp | code-reviewer | HTML | AC-1 |
| AC-T01-P1 | P | 0 `<script>`/`<style>`; DOM `site-header` ≤ 40 node (2 logo + giỏ có số); `<img>` width/height, `sizes` khớp setting | đếm `*` | code-reviewer | số | AC-5 |
| AC-T01-A1 | A | Tab 1 = skip link, Enter → focus `main` (2.4.1); 1 banner; Menu + 3 link có tên, cart có số (4.1.2); axe 0 (trừ target-size) | Playwright + axe | a11y-auditor | log | AC-1, 4 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0 error; upload OK (`/`, 2 fixture 200/302); `validate_theme` sạch | lệnh | code-reviewer | log | AC-6 |
| AC-T01-R2 | R | Preset trùng default: 0 (preset, `settings` group so `default`) | bảng | code-reviewer | bảng | DoD 01 |
| AC-T01-R3 | R | 4 range 3–101 bước, `(default − min) % step = 0` | schema | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md 9) đạt, cổng lead qua. **Lượt:** code-reviewer, a11y-auditor. **Đầu ra:** class `site-header__*`, hook, setting id, khóa, 2 URL fixture.

### Task.02 — Style nền đặc, bố cục, sticky
- **Mục tiêu:** hàng, logo/icon/bong bóng, nền đặc, sticky, skip link. **Agent:** css-builder (+ liquid-builder chỉ thêm class preset) · 0,75 ngày · **Đầu vào:** T01; Biên bản (1).
- **Làm:** `{% stylesheet %}` tầng 4 (kế hoạch §6); `{% style %}` tầng 5 chỉ `logo_width(_mobile)`, `icon_size` khi khác default; FR-SH-1, FR-SH-2 vào `docs/foundation-requests.md`.
- **KHÔNG làm:** trong suốt, ẩn, lớp phủ, reduced-motion/forced-colors (04); JS.
- **File được phép sửa:** `sections/site-header.liquid` (2 thẻ style; markup CHỈ thêm class preset), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. `sticky` trên con KHÔNG dính: wrapper `.shopify-section` cao bằng header (Shopify section groups, đã tra) → sticky ở wrapper.
  2. Bong bóng `absolute` trên icon cart: hiện/ẩn, 99+ không đổi rect link (PRD-07 cập nhật lúc chạy).
  3. `--stf-icon-size` từ `--stf-sh-icon-size`, không viết lại `.icon`; vùng chạm `--stf-size-44`.
  4. Menu chỉ có `--stf-ff-menu` (css-variables:208) (Câu hỏi 7); không khai font-size.
  5. Mobile: thứ tự hiển thị = DOM, không `order` (2.4.3; Câu hỏi 1).
  6. `scroll-padding-top` = cao header; skip link, z-index kèm `/* MOVE→base.css FR-SH-n */`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Solid, 1440/768/375 × scheme-1/2/3: cao 56px ±1, logo desktop giữa ±2, rộng = setting ±1; cuộn 2000px: top 0 ±1; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | bảng, ảnh | AC-2 |
| AC-T02-N2 | N | Giỏ 0/1/120: rect link cart Δ 0; tên shop 40 ký tự ở 320 không chồng icon | rect, ảnh | design-fidelity-qa | rect | AC-1 |
| AC-T02-P1 | P | CSS T02 ≤ 2,1 KB min (đã chốt sau lần đo đầu 2.084 B); default 0 `<style>`; 0 transition layout | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Scheme-1/2/3: chữ ≥ 4,5, icon + focus ≥ 3, có số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-4 |
| AC-T02-A2 | A | Menu, logo, icon ≥ 44×44 (2.5.8); skip link focus hiện trọn; 320, 1280@400% 0 cuộn ngang (1.4.10); axe 0 | rect, axe | a11y-auditor | log | AC-4 |
| AC-T02-A3 | A | Tab/Shift+Tab qua link `qa-tall`: rect focus không giao rect header (2.4.11) | Playwright | a11y-auditor | log | AC-2 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6, trừ Câu hỏi 4); MOVE + FR-SH-1/2 có; file ⊆ danh sách | grep | code-reviewer | log | DoD 02 |
| AC-T02-R2 | R | Lặp tầng thấp: 0 khai báo lặp base.css Reset (286+), Kiểu chữ (488+), `:focus-visible` (456) hoặc stylesheet `icon`, trừ khai báo có chú thích lý do | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor (8 AC: gộp sticky). **Đầu ra:** selector wrapper, `--stf-sh-*`, FR, byte.

### Task.03 — Hành vi (JS)
- **Mục tiêu:** custom element §7. **Agent:** js-builder · 0,5–0,75 ngày · **Đầu vào:** T02 (selector wrapper, chiều cao), kế hoạch §7.
- **Làm:** `site-header`: sentinel + IntersectionObserver (đặt `data-solid`/`data-transparent`), scroll `{ passive: true }` + rAF (`data-hidden`), `focusin` bỏ `data-hidden`; thêm `<script src defer>` vào section khi `sticky` hoặc `hide_on_scroll`.
- **KHÔNG làm:** CSS trạng thái (04), phát sự kiện, mở menu.
- **File được phép sửa:** `assets/site-header.js`, `sections/site-header.liquid` (CHỈ dòng `<script>` có điều kiện).
- **LƯU Ý riêng:**
  1. Trạng thái đầu do CSS `:has()` (kế hoạch §5); JS defer chỉ chuyển tiếp, không nháy đặc → trong suốt.
  2. Sentinel 0 kích thước, `absolute`: chèn vào không gây shift.
  3. Đọc chiều cao khi connect/resize, không đọc layout sau khi ghi trong cùng frame.
  4. Ẩn không dùng `inert`/`aria-hidden`/`visibility` (phải Tab tới được để `focusin` hiện lại).
  5. Editor nạp lại section → disconnect/connect: `AbortController` + `observer.disconnect()` + `cancelAnimationFrame`. Không `{% javascript %}` (CLAUDE §7).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Sticky + ẩn: cuộn xuống quá ngưỡng (Câu hỏi 2) → `data-hidden`; cuộn lên ≥ 1px → bỏ; scrollY < ngưỡng không bao giờ ẩn; Chromium, Firefox, WebKit | Playwright `mouse.wheel` | functional-qa | log 3 engine | AC-2 |
| AC-T03-N2 | N | Fixture ready: đầu trang trong suốt; cuộn qua section ready → `data-solid`, quay lại → trong suốt; fixture solid: đặc từ đầu | Playwright | functional-qa | log attribute | AC-3 |
| AC-T03-N3 | N | Thay outerHTML section ×3 + `shopify:section:unload/load` mô phỏng: 0 lỗi console, listener scroll trên window không tăng, hành vi N1 vẫn đúng | CDP `getEventListeners` | functional-qa | số listener | AC-6 |
| AC-T03-P1 | P | `site-header.js` ≤ 1,55 KB min (esbuild; chốt 2026-11-30 sau vòng sửa P1, đo 1.516 B); `defer`; tắt cả sticky và ẩn → 0 request | byte + đọc Liquid | code-reviewer | byte, trích | AC-5 |
| AC-T03-P2 | P | 375, CPU ×4: 0 long task > 50 ms do `site-header.js` (connect + 20 lần cuộn) | trace | perf-auditor | trace | AC-5 |
| AC-T03-A1 | A | Header đang ẩn: Shift+Tab/Tab vào link header → header hiện, phần tử focus nằm trọn viewport (2.4.11, 2.1.1); 0 `inert`/`aria-hidden` trên header | Playwright | a11y-auditor | log rect | AC-2, 4 |
| AC-T03-R1 | R | `disconnectedCallback` dọn hết; 0 `dispatchEvent`/`{% javascript %}`; diff section chỉ dòng script; theme check 0, upload OK | đọc, diff | code-reviewer | trích | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer.
- **Đầu ra:** tên attribute, ngưỡng đã dùng, byte JS.

### Task.04 — Trạng thái
- **Mục tiêu:** trong suốt (đè, lớp phủ, logo), ẩn, reduced-motion, forced-colors, hover. **Agent:** css-builder · 0,5–0,75 ngày · **Đầu vào:** T03 attribute; Biên bản (1), (3).
- **Làm:** CSS tầng 4 theo §5–6; `{% style %}` thêm `transparent_text`, `transparent_overlay` khi khác default.
- **KHÔNG làm:** JS, markup, sửa base.css.
- **File được phép sửa:** `sections/site-header.liquid` (2 thẻ style; `{% schema %}` chỉ `transparent_overlay` max 100 + `info`), `locales/en.default.schema.json` (chỉ khóa info đó). Agent thêm: liquid-builder (schema).
- **LƯU Ý riêng:**
  1. Đè bằng lề âm cố định trên wrapper: trong suốt ↔ đặc chỉ đổi màu/nền, không đổi box (CLS).
  2. Ring theo chữ trong suốt bằng đổi biến `--stf-scheme-text` trong header, không viết lại `:focus-visible`.
  3. Fallback `var(--stf-sh-transparent-text, var(--stf-color-on-media))` = #ffffff = default (base.css:273); lớp phủ từ `--stf-color-scrim`/`color-mix`, không hex.
  4. Modal thanh thông báo khóa cuộn `html` (overlay-dialog.liquid:186): header không nhảy, giữ trạng thái.
  5. Hover trong `@media (hover: hover)`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | 1440/375 × scheme-1/3, ép từng trạng thái: trong suốt (chữ/icon = `transparent_text`, logo trong suốt nếu có, so `Header-01.png`), đặc, ẩn (rect bottom ≤ 0); 0 lệch P0/P1 | ảnh + computed | design-fidelity-qa | ảnh | AC-3 |
| AC-T04-N2 | N | Ready: top section = top header ±1; solid: `main` dưới header; chặn JS: trạng thái đầu đúng | rect, `page.route` | design-fidelity-qa | rect | AC-3 |
| AC-T04-N3 | N | Editor thật: đổi sticky/ẩn/lớp phủ/màu, render lại không lỗi, JS chạy lại | kịch bản functional-qa | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |
| AC-T04-P1 | P | CLS nguồn trong header group = 0: tải, trong suốt ↔ đặc ×3, ẩn/hiện ×3, mở/đóng modal; 1440 + 375, chặn font (CLAUDE §13) | script CLS có nguồn | perf-auditor | JSON | AC-2, 5 |
| AC-T04-P2 | P | CSS cả stylesheet ≤ 3,2 KB min (phần T04 ≈ 1,15 KB; chốt 2026-11-30 sau lần đo đầu 3.051 B); transition chỉ `transform`/`opacity`/màu | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T04-A1 | A | Nền #B29888, header trong suốt: lớp phủ 0% ghi số (spec 2,71, đã chấp nhận kèm `info`); tìm mức `transparent_overlay` TỐI THIỂU (bước 10) để chữ trắng ≥ 4,5 và icon + focus ≥ 3 tại tâm phần tử (gradient mờ dần × scrim alpha 0,7; đo được 80% = 4,77:1, ghi 2026-11-30); mức đó ≤ 100 và được ghi trong `info` của setting (1.4.3, 1.4.11) | alpha-blend | a11y-auditor | bảng | AC-4 |
| AC-T04-A2 | A | Reduced-motion: ẩn/hiện ≤ 0,01 ms; forced-colors: chữ, icon, kẻ, focus hiện ở cả 2 nền | computed, ảnh | a11y-auditor | ảnh | AC-4 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R2); 0 hard-code; diff chỉ 2 thẻ style | bảng, diff | code-reviewer | bảng | DoD 04 |
**Task xong khi:** như T01 (N3 cần người dùng). **Lượt:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer; functional-qa soạn kịch bản N3 (8 AC: 3 trạng thái). **Đầu ra:** bảng trạng thái, CLS, tỉ lệ.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, số nhiều, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 ngày · **Đầu vào:** khóa T01.
- **Làm:** `site_header.*` (menu, account, search, cart, số lượng giỏ `one`/`other`), `accessibility.skip_to_content`, nhãn/`info`/option schema.
- **KHÔNG làm:** class, markup, CSS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/site-header.liquid` (chỉ thẻ `t`), `layout/theme.liquid` (chỉ thẻ `t` skip link).
- **LƯU Ý riêng:**
  1. Chỉ có locale `en` (2 file); không lặp khóa `accessibility.*` có sẵn.
  2. `t` tự escape giá trị nội suy, không `| escape` (CLAUDE §13).
  3. "Menu" dài 1,5× không được làm hàng cao hơn 3.5rem.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (văn bản, `aria-label`, nhãn/`info`/option schema); 0 MissingTranslation | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-N2 | N | Giỏ 1 → "1 item", giỏ 2 → "2 items" (khóa số nhiều), có trong tên link cart | HTML 2 tổ hợp | code-reviewer | trích | AC-1 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, Menu/skip link không cắt, hàng 56px ±1 (1.4.10); tên truy cập đúng (4.1.2) | sửa tạm locale, ariaSnapshot | a11y-auditor | ảnh, snapshot | AC-4 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK; `info` cảnh báo tương phản có ở `transparent_overlay` | lệnh | code-reviewer | log | AC-6 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
- **Agent:** perf-auditor · 0,25 ngày · `/` thật.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/` mobile + desktop ≥ 10 lần/thiết bị so baseline `dev` có PRD-03 (Câu hỏi 8): không hồi quy (chênh trung vị ≤ 2 điểm VÀ Mann–Whitney p ≥ 0,05); 0 long task > 50 ms từ file theme; CLS ≤ 0,1 | `qa/lighthouse-store.mjs` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | `shopify theme profile /`: ghi ms render site-header; resource hint ≤ 2; logo không preload | lệnh, HTML | perf-auditor | log | AC-5 |

### Task.07 — A11y (cấp block)
- **Agent:** a11y-auditor · 0,25 ngày.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | `/` + fixture 1440/375: axe 0; Tab skip → Menu → logo → account → search → cart → main, không bẫy, focus thấy rõ (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Playwright + axe | a11y-auditor | log | AC-4 |
| AC-T07-A2 | A | NVDA + VoiceOver: banner, skip link, Menu, tên cart có số đọc đúng | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-4 |

## 4. Rủi ro và điểm cần người quyết
- Nút Menu chưa làm gì tới PRD-05 (Biên bản (2)). Mặc định: giữ, không `aria-expanded`/`aria-controls` (trỏ id không có → axe lỗi).
- Logo trong suốt eager bị ẩn vẫn tải → +1 ảnh mọi trang (Câu hỏi 3).
- z-index, skip link tạm tầng 4 chờ FR-SH-1/2; skip link mất style nếu merchant gỡ header.
- Roadmap câu 9 mặc định không sửa layout; Biên bản cho sửa → theo Biên bản.

## 5. Câu hỏi mở
1. Thứ tự mobile (designer, lead). Mặc định: theo DOM Menu · logo · icon, logo sát trái sau Menu, không `order`.
2. Ngưỡng ẩn (lead). Mặc định: scrollY > vị trí gốc của header + chiều cao header.
3. `transparent_logo` (lead). Mặc định: `loading="lazy"` (ẩn thì không tải), logo chính eager.
4. Từ khóa `transparent` ngoài danh sách CLAUDE §6 (lead). Mặc định: cho phép, có chú thích.
5. Link cart: kế hoạch §5 ghi `aria-label` (che số) (lead). Mặc định: cart không `aria-label`, tên = chữ ẩn "Cart" + số.
6. Kiểm tổ hợp bằng sửa tạm `header-group.json` (lead). Mặc định: có, trả lại trước snapshot.
7. Weight/uppercase/ls menu chưa có biến (chủ dự án). Mặc định: chỉ `--stf-ff-menu`, ghi FR-SH-3.
8. Baseline T06 (lead). Mặc định: perf-auditor đo lại `dev` sau merge @3397178 (≥ 10 lần) trước t01.

## Lịch sử thay đổi
- 2026-11-30: lập bản đầu (task-planner).
- 2026-11-30: trần CSS T02 = 2,1 KB (đo 2.084 B), cả block = 2,8 KB. Người dùng duyệt.
- 2026-11-30: trần JS site-header.js = 1,1 KB (đo 1.098 B). Người dùng duyệt.
- 2026-11-30: trần CSS cả block = 3,2 KB (T04 đo 3.051 B). Người dùng duyệt.
- 2026-11-30: trần JS site-header.js = 1,55 KB (sau sửa 3 P1 code-reviewer, đo 1.516 B / 727 gzip). Người dùng duyệt.
- 2026-11-30: AC-T04-A1 đổi (lớp phủ gradient giữ nguyên; đo mức tối thiểu đạt 4,5, ghi vào info; max setting 100). Lý do: a11y đo 40% chỉ 3,61:1. Người dùng chọn B.
