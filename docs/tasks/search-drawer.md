# search-drawer — kế hoạch task (PRD-09)
Nguồn: `docs/specs/search-drawer.md`, `docs/plans/search-drawer.md` (ĐÃ CHỐT 2026-12-03). 2026-12-03, task-planner. Trạng thái: DUYỆT (lead G2a 2026-12-03: câu 1 limit 8 + cắt 5 = có; câu 4 = 12/trang; câu 5 = T01 đo, lead chốt).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS: vi phạm; (2) sửa overlay-dialog, site-header, layout: vi phạm; (3) 5 setting nhưng 5 trạng thái (Empty, tải, kết quả, không kết quả, lỗi): vi phạm; (4) không LCP: đạt; (5) product động: vi phạm.
**Rủi ro perf:** (a) không: drawer đóng lúc tải, ảnh lazy · (b) có: `search-drawer.js` mọi trang · (c) có: đổi trạng thái, thay kết quả, đổi tab · (d) có: layout, overlay-dialog, overlay-group, site-header → perf-auditor cấp block: **có**.
Ước tính 4,5–5,75 ngày, ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | 3 section, card, template, overlay-dialog, group, header, locale | 1 | `dev` @dcf77c2 | `feat/PRD-09-search-drawer-t01-frame` |
| 02 Style | có | css-builder | 4 `{% stylesheet %}` | 0,75–1 | 01 | `…-t02-content-style` |
| 03a Mở, nạp lười | có | js-builder | `search-drawer.js`, layout | 0,5 | 02 | `…-t03a-behavior` |
| 03b Truy vấn, tab | có | js-builder | `search-drawer-results.js` | 0,75–1 | 03a | `…-t03b-behavior` |
| 04 Trạng thái | có | liquid → js → css | module, 2 stylesheet, locale, `data-*` | 0,5–0,75 | 03b | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, thẻ `t` | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25–0,5 | 05 | `perf/…-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,5 | 05 | `a11y/…-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 mở, focus, Esc, không JS | T01-N2, T03a-N1, T03a-A1 | N, A |
| 2 suggest, debounce, hủy, mới nhất, Enter | T01-N1, T03b-N1, T03b-N2, T03b-P1 | N, P |
| 3 tab, lưới, live | T01-A1, T02-N1, T03b-A1, T04-A1 | N, A |
| 4 Empty, không kết quả, lỗi | T01-N3, T04-N1, T04-N2 | N |
| 5 perf | T01-P1, T02-P1, T03a-P1, T03b-P1, T04-P1, T04-R1, T06-P1 | P |
| 6 a11y | T01-A1, T02-A1, T02-A2, T03b-A1, T04-A1, T05-A1, T07-A1, T07-A2 | A |
| 7 editor, id | T01-A1, T01-R1, T03a-R1, T03a-N2 (CHỜ NGƯỜI) | N, R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03a → 03b → 04 → 05 → 06 ∥ 07. t01 từ `dev` (có PRD-07). KHÔNG sửa: `assets/overlay-dialog.js`, `icon`, base.css, `config/*`, cart-drawer.
**Fixture:** `templates/index.qa-search-drawer.json` (gitignored), T01 tạo. Setting Empty ở `overlay-group.json`: kiểm có/không setting sửa TẠM, trả trong `finally` (mẫu `menu-drawer-styles-cls.cjs`), không stage.
**U1:** `/search/suggest?q=a&section_id=predictive-search&resources[type]=product,collection,page&resources[limit]=8&resources[limit_scope]=each`.
**Tra MCP (2026-12-03):** (a) `resources[limit]` 1–10, `limit_scope` mặc định `all`; 429 kèm `Retry-After` (ajax/reference/predictive-search); (b) phản hồi bọc `#shopify-section-<section_id>`; (c) `{% stylesheet %}` chỉ vào `styles.css` khi file trong cây render; section tải động mang `<style data-section-stylesheet>`, chèn một phần phải tự giữ (performance/stylesheet-subsetting).

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** markup, schema, chạy không JS. **Agent:** liquid-builder · 1 · **Đầu vào:** kế hoạch §2–5, §8.
- **Làm:** search-drawer (5 setting §4, `enabled_on`) + group; tham số `header`; predictive-search (tab rỗng không in); card; main-search + template; trigger; khóa `t` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, `<script>` (MissingAsset), `config/*`.
- **File được phép sửa:** `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, `sections/main-search.liquid`, `templates/search.json`, `snippets/search-result-card.liquid`, `snippets/overlay-dialog.liquid`, `sections/overlay-group.json`, `sections/site-header.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/foundation-requests.md`, `docs/specs/search-drawer.md`, `docs/plans/search-drawer.md`, `docs/tasks/search-drawer.md`.
- **LƯU Ý riêng:**
  1. curl U1 (§2) qua proxy: có `#shopify-section-predictive-search`; ghi có/không `<style data-section-stylesheet>` (MCP c); `/search` 200. Sai → báo lead.
  2. `header` in thô, không wrapper (trống → 4 nơi gọi không đổi).
  3. Ô nhập trước nút đóng. Chữ mẫu đặt ở `default`, 0 preset. §13: `range` ≥ 3 bước; group "Failed" → touch.
  4. `terms` qua `t` nội suy (tự escape), không `| escape` thêm. Collection/page `limit: 5` (CH 1).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | curl U1: 200, chỉ tab có kết quả, ≤ 8 thẻ, ≤ 5 link/loại, giá `money`; `q=zzqx` → dòng không kết quả; `q=<b>x` hiện nguyên văn | curl + grep | functional-qa | HTML | AC-2, 4 |
| AC-T01-N2 | N | JS tắt, Chromium + WebKit: icon → `/search`; Enter "a" → thẻ, phân trang | Playwright | functional-qa | log | AC-1 |
| AC-T01-N3 | N | Empty đủ setting: tiêu đề, mục cấp 1, ≤ 4 thẻ; trống: 0 phần tử hiện | sửa tạm group | functional-qa | HTML | AC-4 |
| AC-T01-P1 | P | 0 `<script>` mới; ảnh `lazy`, width/height 4:5, widths/sizes §8; 0 request ảnh lúc tải; ghi DOM | grep + network | code-reviewer | log | AC-5 |
| AC-T01-A1 | A | 0 id trùng (cùng 3 drawer khác); dialog tên "Search"; ô có `<label>`; tab role/`aria-selected`/`aria-controls`; heading đúng cấp, /search có h1 (1.3.1, 4.1.2) | CDP AX | a11y-auditor | cây AX | AC-3, 6, 7 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload file mới + group 200; Preset trùng default: 0 (0 preset, kế hoạch §3) | lệnh | code-reviewer | log | DoD 01, AC-7 |
| AC-T01-R2 | R | HTML cart, menu, localization, announcement modal trước/sau giống hệt; site-header diff 1 thuộc tính | curl + diff | code-reviewer | diff | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** id, kết quả U1, fixture.

### Task.02 — Style
- **Mục tiêu:** style theo spec §2–3. **Agent:** liquid-builder (class preset) → css-builder · 0,75–1 · **Đầu vào:** class T01.
- **Làm:** tầng 4 search-drawer/predictive-search/main-search, tầng 3 card; chưa ánh xạ (#ECEBE9, #EDEDED) → token gần nhất + FR-SD.
- **KHÔNG làm:** busy/lỗi/hover (04), `{% style %}`, luật cho overlay-dialog (nút đóng 36, Biên bản).
- **File được phép sửa:** `{% stylesheet %}` và class preset (markup) của `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, `sections/main-search.liquid`, `snippets/search-result-card.liquid`; `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. CSS predictive-search (và card bên trong) không có trong `styles.css` trang: chỉ đến qua `<style data-section-stylesheet>` (MCP c); class chỉ dùng trong file mình.
  2. `::placeholder` đã có ở base.css:387 (text-secondary): không viết lại. Giá, tab chưa chọn cũng `--stf-scheme-text-secondary` (Biên bản).
  3. `input[type=search]`: trình duyệt vẽ nút xóa, bo góc riêng (thiết kế không có): xử lý tầng 4, ghi lý do.
  4. Thẻ không kéo giãn (`align-items: start`); tên dài `overflow-wrap: anywhere`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `Search-01/02.png` (lề 32, cột 255, khe 12/40, ảnh 4:5, gạch tab 1 px; ±2 px); 375/320 2 cột, tab không tràn; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | ảnh, bảng | AC-3 |
| AC-T02-P1 | P | CSS tổng 4 file ≤ 2,9 KB min (chốt 2026-12-03 sau lần đo đầu 2.872 B), ghi từng file; 0 transition thuộc tính layout | `css-size.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Chữ chính/phụ (placeholder, tab, giá trên nền thẻ) ≥ 4,5:1; gạch tab, focus ≥ 3:1; scheme 1–7, ghi số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-6 |
| AC-T02-A2 | A | Ô nhập không viền có focus-visible thấy được (2.4.7); tab, nút ≥ 24×24 (2.5.8); 320 và 1280@400% 0 cuộn ngang (1.4.10) | rect, ảnh | a11y-auditor | ảnh | AC-6 |
| AC-T02-R1 | R | Lặp tầng thấp: 0 khai báo trùng base.css mục 7 Reset (295–516), mục 8 Kiểu chữ (517+), stylesheet overlay-dialog, trừ khai báo có chú thích; 0 hard-code; 0 font-size/line-height (class preset); markup diff chỉ thêm class | bảng + grep + diff | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS từng file, FR-SD.

### Task.03a — Mở, nạp lười
- **Mục tiêu:** custom element `search-drawer` mở từ icon, nạp module lần mở đầu. **Agent:** js-builder · 0,5 · **Đầu vào:** id T01, kế hoạch §7.
- **Làm:** delegation click `[data-search-drawer-trigger]`; link → `role="button"` + `aria-haspopup="dialog"`, Enter/Space; `showModal()`; `import()` URL `data-results-src`; `<script defer>` vào layout.
- **KHÔNG làm:** fetch suggest (03b), sửa overlay-dialog.js.
- **File được phép sửa:** `assets/search-drawer.js`, `assets/search-drawer-results.js` (khung `attach`), `layout/theme.liquid` (1 dòng), `sections/search-drawer.liquid` (CHỈ gỡ cặp `theme-check-disable/enable MissingAsset` quanh `<search-drawer>` khi asset đã có; lead 2026-12-03).
- **LƯU Ý riêng:**
  1. Editor nạp lại section → `disconnectedCallback` abort mọi listener document (AC-7).
  2. Space trên `role=button` phải `preventDefault`; JS lỗi → link vẫn tới `/search`. Import hỏng → nuốt, không retry; drawer vẫn mở, Enter vẫn tới /search.
  3. Ô nhập là phần tử focus đầu → `showModal()` tự focus, không `focus()` thừa; kiểm WebKit.
  4. Không fetch, không đọc layout lúc tải. Kiểm tay: cửa sổ ẩn danh (extension chặn Esc, báo cáo PRD-07).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03a-N1 | N | Click/Enter/Space icon → mở, URL không đổi, focus ở `#SearchDrawer-Input`; Esc/X/backdrop đóng; 3 vòng × 3 engine | Playwright | functional-qa | log | AC-1 |
| AC-T03a-N2 | N | Editor: sửa section → mở vẫn chạy, không nhân đôi | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-7 |
| AC-T03a-P1 | P | search-drawer.js ≤ 1,3 KB min (Biên bản T03a); 0 request module/suggest trước khi mở; mở lần 1 đúng 1 request module, lần 2: 0; JS mọi trang toàn theme ≤ 16 KB (ghi số) | `js-size.cjs` + network | perf-auditor | JSON | AC-5 |
| AC-T03a-A1 | A | Icon đọc "button, has popup dialog"; Esc trả focus về icon (2.1.1, 2.4.3, 4.1.2) | bàn phím + AX | a11y-auditor | log | AC-1, 6 |
| AC-T03a-R1 | R | Gỡ element → 0 listener còn (CDP trước/sau); gắn lại → 1 bộ, mở 1 lần; 0 `{% javascript %}`; layout diff 1 dòng | CDP + diff | code-reviewer | log | DoD 03, AC-7 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** `attach(el, signal)`, sự kiện mở.

### Task.03b — Truy vấn, tab
- **Mục tiêu:** debounce 300 ms, gọi suggest, chèn kết quả, tab bàn phím. **Agent:** js-builder · 0,75–1 · **Đầu vào:** 03a.
- **Làm:** `input` → debounce → `fetch` (URL `Shopify.routes.root` + `URLSearchParams`) → `DOMParser` → thay `#SearchDrawer-Results`; tab roving tabindex qua delegation trên vùng kết quả.
- **KHÔNG làm:** CSS, chuỗi trạng thái/live (04).
- **File được phép sửa:** `assets/search-drawer-results.js`.
- **LƯU Ý riêng:**
  1. Mỗi truy vấn một AbortController + so mã truy vấn mới nhất trước khi áp (race PRD-07 T03b); `AbortError` không phải lỗi.
  2. Phản hồi về sau khi element gỡ/đóng (`signal.aborted`) → bỏ qua.
  3. Chèn cả nội dung section, GIỮ `<style data-section-stylesheet>` (MCP c), mất là kết quả trần trụi.
  4. q trim rỗng → hủy request đang chờ, không gọi. 429: không tự thử lại (MCP a).
  5. Kiểm debounce/hủy/trễ bằng `page.route` giả lập; không gọi suggest thật hàng loạt (§13, 429).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03b-N1 | N | Gõ "a" → sau 300 ± 50 ms đúng 1 request đủ tham số AC-2; kết quả hiện; "áo" mã hóa đúng; Enter → `/search?q=a` | Playwright + network | functional-qa | log | AC-2 |
| AC-T03b-N2 | N | Phản hồi "a" trễ 1 s, gõ "b" sau 350 ms → request "a" abort, DOM cuối = "ab"; 20 lượt, 0 lần sai, 0 lỗi console | `page.route` delay | functional-qa | log | AC-2 |
| AC-T03b-P1 | P | Module ≤ 3 KB min; 10 ký tự liền → 1 request; áp 8 thẻ long task ≤ 50 ms CPU ×4 (tiền lệ PRD-07 T03b-P1) | `js-size.cjs` + longtask | perf-auditor | JSON | AC-2, 5 |
| AC-T03b-A1 | A | ←/→/Home/End vòng, roving tabindex, `aria-selected` đổi, Tab vào panel; focus ở ô nhập không mất khi kết quả thay (2.1.1, 2.4.3, 4.1.2) | bàn phím + AX | a11y-auditor | log | AC-3, 6 |
| AC-T03b-R1 | R | Chỉ chèn HTML server render, 0 dựng HTML từ JSON, q chỉ vào URL qua `URLSearchParams`; listener qua `signal`; diff ⊆ danh sách | đọc code | code-reviewer | file:dòng | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** hook busy, lỗi.

### Task.04 — Trạng thái
- **Mục tiêu:** 5 trạng thái, live, hover/focus, forced-colors. **Agent:** liquid-builder (khóa + `data-*`) → js-builder → css-builder · 0,5–0,75 · **Đầu vào:** hook 03b.
- **Làm:** `aria-busy` + một dòng "đang tải" (không mờ chữ, Biên bản); xóa hết → Empty; lỗi → `#SearchDrawer-Message`, giữ q; live `#SearchDrawer-Status`.
- **KHÔNG làm:** spinner, skeleton, animate kết quả (spec Q11 mặc định).
- **File được phép sửa:** `assets/search-drawer-results.js`, `assets/search-drawer.js` (nếu cần), `{% stylesheet %}` của `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, markup `data-*`/chuỗi của hai file đó, `locales/en.default.json`.
- **LƯU Ý riêng:**
  1. Chuỗi live "N results" pluralize bằng Liquid trên phần tử được render lại (bài học PRD-07 T04); JS xóa rỗng rồi ghi.
  2. q vào dòng lỗi bằng `textContent`, không `innerHTML`.
  3. Đang tải giữ chiều cao vùng cũ; shift do kết quả về sau debounce + mạng thường > 500 ms nên KHÔNG được `hadRecentInput` miễn.
  4. Hover trong `@media (hover: hover)`; reduced-motion đã ở base.css:471.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Ép 5 trạng thái × 1440/375 + hover/focus: đúng một dòng chữ cho tải/không kết quả/lỗi; 0 lệch P0/P1 | `page.route` + ảnh | design-fidelity-qa | ảnh | AC-4 |
| AC-T04-N2 | N | Lỗi (abort, 500, 429): dòng lỗi, ô giữ q, 0 request thử lại 3 s; xóa hết → Empty, request chờ bị hủy; q `<img onerror>` 0 thực thi | `page.route` | functional-qa | log | AC-4 |
| AC-T04-P1 | P | CLS = 0 (ghi riêng shift có `hadRecentInput`): mở/đóng ×3, Empty→tải→kết quả, →không kết quả, lỗi, đổi tab ×3; chặn font; 1440/375 | mẫu `cart-drawer-t04-cls.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Live đọc "N results" 1 lần/truy vấn kể cả số trùng; lỗi/không kết quả đọc 1 lần (4.1.3); không chỉ bằng màu (1.4.1); forced-colors thấy gạch tab, focus | log live + ảnh forced | a11y-auditor | log, ảnh | AC-3, 6 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 `!important`; CSS tổng ≤ 3,2 KB min (Biên bản T05), JS ≤ 1,3 / 3 KB min (Biên bản T02, T03a) | bảng, `css-size`/`js-size` | code-reviewer | bảng, byte | AC-5, DoD 04 |
**Task xong khi:** như T01. **Lượt:** design-fidelity-qa, functional-qa, perf-auditor, a11y-auditor, code-reviewer.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa 3 nhóm, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01, chuỗi T04.
- **KHÔNG làm:** class, markup ngoài `t`, CSS, JS (chuỗi JS lấy từ `data-*`).
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, `sections/main-search.liquid`, `snippets/search-result-card.liquid` (chỉ thẻ `t`).
- **LƯU Ý riêng:** chỉ có locale `en`; in hoa bằng CSS, chuỗi giữ sentence case.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, JS, schema); 0 MissingTranslation; "N results" đúng n = 0, 1, 2 | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, tên nút/nhãn đủ (1.4.10, 4.1.2) | thay DOM + AX | a11y-auditor | ảnh | AC-6 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25–0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B `dev` vs t05, trang chủ mobile ≥ 10 lần: chênh trung vị ≤ 2 điểm, CLS ≤ 0,1; `theme profile` search-drawer (Empty đủ setting) ghi ms | `lighthouse-ab.mjs`, `liquid-profile-file.cjs` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | Mở + gõ: task handler ≤ 150 ms CPU ×4 (tiền lệ PRD-07 T03a-P1); ảnh Featured chỉ tải sau mở | longtask + network | perf-auditor | JSON | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Empty (có/không), 3 tab, không kết quả, lỗi × 1440/375 + /search, cùng cart/menu/localization: axe 0; Tab vòng; Esc trả focus (2.1.1, 2.1.2, 2.4.3) | Playwright + axe | a11y-auditor | log | AC-6 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên dialog, nhãn ô, "tab 1 of 3", live 1 lần | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- CSS predictive-search/thẻ (kế hoạch §6) dựa vào `<style data-section-stylesheet>` (MCP c); U1 không có → lead bàn lại (mặc định: dời CSS vào search-drawer).
- AC-2 (limit ≤ 8, `each`) mâu thuẫn §9 ("8 thẻ + 5 + 5 link"): một limit cho mọi loại. Mặc định: limit 8, Liquid cắt 5.
- JS mọi trang tăng (N8 codebase-map): gộp trình mở drawer chung xét ở mốc template.

## 5. Câu hỏi mở
1. Chốt mặc định limit 8 + cắt 5 trong Liquid? (lead; mặc định: có)
2. Dữ liệu store dev: ≥ 9 sản phẩm khớp "a", ≥ 1 collection/page, menu, tên dài, /search > 1 trang? (người dùng; thiếu → phần đó CHƯA KIỂM)
3. Cho sửa TẠM `overlay-group.json` khi kiểm Empty có/không setting? (người dùng; mặc định: có, trả lại, không stage)
4. Số kết quả mỗi trang /search? (lead; mặc định: 12)
5. Trần DOM drawer (đóng, Empty đủ setting)? (lead; mặc định: T01 đo, lead chốt)

## Lịch sử thay đổi
- 2026-12-03 (Biên bản người dùng "ok", T05): trần CSS 3,2 KB min.
- 2026-12-03 (lead, cổng T05): AC-T05-A1 trượt reflow /search (từ dài 1,5×, doc 549/320) — lỗi CSS từ T02 lộ ra ở T05 → sửa trong T05 (chưa snapshot): File được phép sửa thêm `{% stylesheet %}` `sections/main-search.liquid` và `sections/search-drawer.liquid` (css-builder).
- 2026-12-03 (lead, Biên bản T04 stack): Task.04 File được phép sửa thêm markup wrapper `.search-drawer__stack` + `#SearchDrawer-Loading` trong `sections/search-drawer.liquid`.
- 2026-12-03 (Biên bản người dùng "ok"): AC-T04-R1 trần CSS 3,1 KB min.
- 2026-12-03 (lead, đồng bộ Biên bản): AC-T04-R1 trần CSS/JS theo các dòng Biên bản T02, T03a.
- 2026-12-03 (Biên bản người dùng "chốt"): AC-T03a-P1 trần 0,8 → 1,3 KB min; nợ gộp trình mở drawer ở mốc template.
- 2026-12-03 (Biên bản người dùng "ok"): AC-T02-P1 trần 2,8 → 2,9 KB.
- 2026-12-03 (lead, cổng T01): chuyển sang T02 (css-builder): axe `target-size` ở `.predictive-search__tab` (≥ 24×24, khuyến nghị 44). Chuyển sang T05 (liquid-builder): P2 /search có 2 landmark `search` không tên → `aria-label` phân biệt form drawer; P2 khóa locale lặp search_drawer/main_search.
- 2026-12-03 (lead, sau T01): T03a được gỡ cặp MissingAsset trong search-drawer.liquid; giá thẻ `money` (không "from") giữ đến PRD-08; U1 stylesheet kiểm lại ở T02; `tools/qa/preset-dupes.cjs` không tồn tại → AC preset kiểm bằng đọc schema.
- 2026-12-03: lập bản đầu (task-planner).
