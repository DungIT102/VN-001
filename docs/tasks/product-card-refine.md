# product-card-refine — kế hoạch task (PRD-08d)
Nguồn: `docs/plans/product-card-refine.md` (không spec/Figma), 2026-12-18, task-planner. Trạng thái: ĐÃ DUYỆT G2a (2026-12-18).

## 0. Tóm tắt
**Đường:** đầy đủ — 12.2: (1) không JS: đạt; (2) sửa file dùng chung `snippets/product-card.liquid` + vùng nền tảng: trượt; (4) thẻ chứa ảnh LCP: trượt; (5) dữ liệu product: trượt. Đồng ý với lead.
**Rủi ro perf:** (a) có: thẻ 1 collection eager + `fetchpriority=high`, mục (a) đổi điều kiện ảnh phụ · (b) không mới: `product-card.js` defer có sẵn; "+N" chỉ prefetch `quick-view.js` theo ý định · (c) không mới: ẩn lưới là CSS tĩnh lúc render · (d) có: CSS gộp vào `styles.css` nạp mọi trang (CLAUDE §3) → perf-auditor cấp block: có (Task.06).

**Fixture (dùng ở mọi AC):** P1 = `/collections/all` trang 1 (`card_quick_view_show` bật). P2 = `/collections/qa-test` (`qa-products.mjs create`). P3 = P1 với `card_quick_view_show` = false TẠM (script đo ghi settings_data tạm, khôi phục trong `finally` NGUYÊN BYTE gồm cả chỉnh sửa chưa commit của người dùng; sha256 trước = sau). F-C = `qa-over-250` (26 màu > `card_swatches_max` 3 → "+23"). F-10 = `qa-ten-sizes`; F-11 = `qa-eleven-sizes` (đối chứng); F-6 = `qa-six-sizes`, F-7 = `qa-seven-sizes` (tag qa-test, có hàng, option Size đúng 6/7 giá trị; lead thêm vào `tools/qa/qa-products.mjs`, người dùng chạy `create`); chưa có trên store lúc kiểm thì vế F-6/F-7 = CHƯA KIỂM. D = 1440×900; M = 375×812 `isMobile`+`hasTouch`. Mở qua `tools/qa/preview.cjs`, đo sau `settle()`. B0 = HTML/số đo trên `dev` @44bc308, chụp TRƯỚC Task.01.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 | có | liquid-builder | snippet (Liquid), config, locale, FR | 0,5–0,75 ng | B0 | `feat/PRD-08d-product-card-refine-t01-frame` |
| 02 | có | css-builder | snippet (`{% stylesheet %}`) | 0,5 ng | 01 | `…-t02-content-style` |
| 03 | N/A: không JS; `product-card.js` 85–95 đã ủy quyền `a[data-quick-view]` | — | — | — | — | — |
| 04 | N/A: không trạng thái động mới (kiểm ở AC-T02-N1) | — | — | — | — | — |
| 05 | có | liquid-builder | locale | 0,1 ng | 01 | `…-t05-i18n` (nếu đổi file) |
| 06 | cấp block | perf-auditor | — | 0,25 ng | 02 | nếu đổi file |
| 07 | cấp block | a11y-auditor | — | 0,25 ng | 02 | như trên |
Ước tính ban đầu, chưa hiệu chỉnh.

Được/Mất: gộp (a)(b)(c) vào T01: 1 lần chụp HTML, mất task dày (≤ 1 ngày); tách: 3 lượt storefront. Đề xuất: gộp.

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| AC-1 | AC-T01-N1, AC-T01-N2 | N |
| AC-2 | AC-T01-N3 | N |
| AC-3 | AC-T01-N4, AC-T02-N3, AC-T07-A1 | N, A |
| AC-4 | AC-T01-N4, AC-T02-N1, AC-T02-N2 | N |
| AC-5 | AC-T01-P1, AC-T02-P1, AC-T06-P1, AC-T06-P2 | P |
| AC-6 | AC-T01-A1, AC-T02-A1, AC-T02-A2, AC-T07-A1, AC-T07-A2 | A |
| AC-7 | AC-T01-R1, AC-T01-R2, AC-T01-R3, AC-T02-R1, AC-T02-R2, AC-T05-R1 | R |

## 2. Thứ tự và phụ thuộc
B0 → 01 → 02 → 05 → 06, 07 (một agent storefront mỗi lúc). Không phụ thuộc block chưa merge. Không chặn mở.

## 3. Chi tiết từng task
### Task.01 — Khung: setting, điều kiện Liquid, "+N" liên kết, class lưới nhiều size
- **Agent:** liquid-builder · 0,5–0,75 ngày · **Đầu vào:** kế hoạch §0–§3; B0 đã chụp.
- **Làm:** schema dòng 1343–1354 → select cùng vị trí (default `second_image`); Liquid dòng 57–69 đọc select; dòng 319 `span` → `a` (+`data-quick-view` khi `has_quick_view`); hằng có tên (vd `mobile_size_grid_max = 6`) + class gốc; khóa locale tối thiểu; mục FR cho CSV.
- **KHÔNG làm:** CSS (Task.02), JS, đổi `product-card-sizes.liquid`, đổi trần 10 size ≥ 48em.
- **File được phép sửa:** `snippets/product-card.liquid` (ngoài `{% stylesheet %}`), `config/settings_schema.json`, `locales/en.default.schema.json`, `locales/en.default.json`, `docs/foundation-requests.md`, `docs/plans/product-card-refine.md`, `docs/tasks/product-card-refine.md` (không có spec). `sections/qa-*`: sửa cục bộ, KHÔNG stage.
- **LƯU Ý:**
  1. Giữ `zone_count > 1` / `images_count > 1` và thứ tự `assign swatch_match_limit`/`swatch_image_classes`, nếu không HTML mặc định lệch B0 (kế hoạch §2(a)).
  2. Chữ "+N" đang `aria-hidden` (dòng 319): bỏ, để tên truy cập bắt đầu bằng chữ thấy được (2.5.3); phần sau trong `visually-hidden`, có khoảng trắng. Khóa `one`/`other`; không `| escape` sau `t` (CLAUDE §13).
  3. Chỉ `sections/main-collection.liquid:203` truyền `quick_view`; nơi khác "+N" là link thường.
  4. LiquidComplexity đang = ngưỡng 120 (impact-map FIX-20): gom điều kiện vào `{% liquid %}` có sẵn.
  5. KHÔNG sửa, KHÔNG stage `config/settings_data.json` (G2a): default schema `card_image_hover` = `second_image`; 2 khóa cũ còn trong settings_data, code không đọc (mồ côi chấp nhận). Default zones cũ `true` ≠ settings_data `false`: theo Biên bản (a).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Nhóm Images có đúng 1 setting ảnh hover: select `card_image_hover`, 3 value `none`/`second_image`/`zones`, default `second_image`, ngay sau `card_image_ratio` | `node -e` parse schema, liệt kê id giữa header Images và header kế | code-reviewer | danh sách id | AC-1 |
| AC-T01-N2 | N | P1, P2, D: đặt TẠM từng giá trị → `none`: 0 `.product-card__image--secondary`, 0 `.product-card__zones`; `second_image`: secondary = S > 0, zones 0; `zones`: zones = S, secondary 0; hover D đổi ảnh đúng kiểu; M + `zones`: chỉ vùng đầu hiện. Không tính: nội dung `<template>` | script ghi TẠM settings_data, khôi phục nguyên byte gồm cả chỉnh sửa chưa commit của người dùng (sha256 trước = sau), `querySelectorAll` | functional-qa | JSON 3 giá trị × 2 trang | AC-1 |
| AC-T01-N3 | N | `second_image`: HTML mọi thẻ P1, P2 (D, JS tắt) = B0, diff 0 dòng | `outerHTML` từng `[data-product-card]` ghép theo handle (Không tính: thẻ chỉ có ở một bên, ngoài thẻ); chuẩn hóa: xóa phần tử `.product-card__swatch-more` (cả con), xóa token `product-card--sizes-many`, gộp khoảng trắng. | functional-qa | 2 file + diff | AC-2 |
| AC-T01-N4 | N | P1 (D, JS tắt) F-C: `fieldset[data-product-card-swatches] > a.product-card__swatch-more[href][data-quick-view]` là con cuối; P3: 0 `data-quick-view`; gốc F-7, F-10 có `product-card--sizes-many`, F-6, F-11 không | đọc DOM (F-C không ở P1 thì P2, ghi rõ) | functional-qa | selector + đếm | AC-3, AC-4 |
| AC-T01-P1 | P | 0 file JS/CSS mới, 0 `<script>`/`<link>`/`asset_url` thêm | `git diff dev --stat` 0 `assets/`; grep dòng `+` = 0 | code-reviewer | lệnh | AC-5 |
| AC-T01-A1 | A | "+N" là `<a href>` thật, chữ "+N" không `aria-hidden`, không `role`/`tabindex`, không lồng phần tử tương tác; 0 id trùng (1.3.1, 4.1.2) | đọc `snippets/product-card.liquid` | code-reviewer | file:dòng | AC-6 |
| AC-T01-R1 | R | 0 tham chiếu `card_secondary_image_hover`/`card_image_hover_zones`, kể cả `{% doc %}` dòng 2 | `grep -rn` mọi thư mục theme; Không tính: `sections/qa-*`, `templates/*.qa-*` | code-reviewer | lệnh + 0 dòng | AC-7 |
| AC-T01-R2 | R | Theme dev upload settings_schema, settings_data, snippet, 2 locale: 0 dòng `Failed to upload`; `/` và P1 HTTP 200 | log theme dev từ lúc lưu; mã HTTP qua `preview.cjs` | functional-qa | log + mã | AC-7 |
| AC-T01-R3 | R | §0.5 luật 1–5 không P1; setting mới có lý do (Biên bản (a)), 0 trùng nghĩa, nhãn không từ kỹ thuật; `config/settings_data.json` KHÔNG nằm trong diff của task; có mục FR; `theme check --path .` 0 error, số warning LiquidComplexity trước/sau ghi vào báo cáo (không ngưỡng warning); 6b N/A (không `presets`) | bảng "Luật §0.5 → kết quả"; `git diff --stat` của commit; theme check | code-reviewer | bảng + diff | AC-7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua. **Lượt kiểm:** code-reviewer, functional-qa. **Đầu ra:** `card_image_hover`; `a.product-card__swatch-more[data-quick-view]`; `.product-card--sizes-many`; khóa locale mới; số warning.

### Task.02 — Style: "+N" liên kết, ẩn lưới dưới 48em
- **Agent:** css-builder · 0,5 ngày · **Đầu vào:** Đầu ra Task.01; CSS dòng 663–745, 918–926, 1009–1053.
- **Làm:** "+N" dùng token swatch; hover bằng CSS `transition` màu ngắn TRONG `@media (hover: hover)`; `:focus-visible` hai lớp như dòng 721–727; forced-colors; `@media (width < 48em)` ẩn lưới của `.product-card--sizes-many` bằng `display: none`, trả `inset-inline-start` của `.product-card__icons`.
- **KHÔNG làm:** markup/Liquid, JS, `product-card-sizes.liquid`, token mới, luật ≥ 48em.
- **File được phép sửa:** `snippets/product-card.liquid` (CHỈ `{% stylesheet %}` và `{% comment %}` ngay trên nó).
- **LƯU Ý:**
  1. `.product-card__icons:has(.product-card__sizes)` (dòng 924) vẫn khớp khi lưới ẩn → cột icon giãn; luật trả về cùng độ đặc hiệu, không `!important` (CLAUDE §3).
  2. Đổi màu clone lưới từ `<template data-swatch-sizes>` (`product-card.js` 77–81): neo luật ẩn vào class gốc thẻ.
  3. Dùng `width < 48em`, không chồng `@media (min-width: 48em)`.
  4. "+N" nằm trên ảnh: ring 2 lớp `--stf-scheme-text`/`--stf-scheme-bg` để đạt 3:1 mọi ảnh; fieldset đã `z-index` trên lớp phủ title (dòng 665).
  5. `base.css:474` đã xử lý `prefers-reduced-motion`: không viết lại; không phình padding làm đổi cao hàng swatch.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | P2, M: F-6 ≤ 2 hàng (số `top` khác nhau của `.product-card__size`), ô `scrollWidth ≤ clientWidth`, rộng ≥ 44 px (< 44: báo lead); F-7, F-10: `form.product-card__sizes` `display: none`, cả sau chọn màu 2; rect icon quick view so với `.product-card__media` = F-11 ±1 px. Không tính: `<template>` | computed + rect | design-fidelity-qa | JSON + ảnh | AC-4 |
| AC-T02-N2 | N | P2 ở 768×1024 và D: F-10 hiện đủ 10 ô, `.product-card__icons` `inset-inline-start` = 12 px (`--stf-space-12`) | computed | design-fidelity-qa | JSON + ảnh | AC-4 |
| AC-T02-N3 | N | P1, D và M: click (`page.mouse.click` tâm "+N" sau `scrollIntoView` giữa) và Enter → quick view mở, tiêu đề dialog = F-C, URL không đổi; JS tắt: click → `pathname` `/products/qa-over-250` | Playwright | functional-qa | log + ảnh | AC-3 |
| AC-T02-P1 | P | CSS min tăng ≤ 400 B so với `dev`; tổng 2 snippet thẻ ≤ 14.000 B (trần ước tính, chốt sau lần đo đầu); `transition` chỉ thuộc tính màu | `node qa/minify-stylesheet.cjs` trước/sau | code-reviewer | số byte | AC-5 |
| AC-T02-A1 | A | P1, P2 × D, M: axe toàn trang 0 vi phạm mọi mức (gồm `target-size`, `label-in-name`) ở vị trí nghỉ; tên AX (CDP) của "+N" F-C bắt đầu bằng đúng chữ thấy được "+23" rồi khoảng trắng (2.5.3) | axe + CDP `getPartialAXTree` | a11y-auditor | JSON axe + tên AX | AC-6 |
| AC-T02-A2 | A | "+N" F-C, D và M: ring ≥ 3:1 với nền kề (2.4.7, 1.4.11); chữ ≥ 4.5:1 (1.4.3); rect ≥ 24×24 hoặc vòng 24 px không chồng đích khác (2.5.8); forced-colors: chữ và focus thấy được | pixel + computed sau `settle` | a11y-auditor | số đo + ảnh | AC-6 |
| AC-T02-R1 | R | 0 khai báo lặp base.css (mục 7, 8, reduced-motion) hoặc tầng 3; 0 hard-code; hover trong `@media (hover: hover)`; `node tools/qa/stylesheet-comments.cjs` = 0 | bảng khai báo ↔ dòng base.css; lệnh | code-reviewer | bảng + output | AC-7 |
| AC-T02-R2 | R | §0.5 luật 1–5 không P1; diff chỉ trong `{% stylesheet %}` và comment ngay trên | `git diff` theo hunk | code-reviewer | bảng §0.5 + hunk | AC-7 |
**Task xong khi:** như Task.01, + ngân sách AC-T02-P1. **Lượt kiểm:** code-reviewer, design-fidelity-qa, functional-qa, a11y-auditor. **Đầu ra:** byte CSS; rộng ô F-6 ở 375.

### Task.05 — i18n
- **Agent:** liquid-builder · 0,1 ngày · **Đầu vào:** khóa Task.01. **Làm:** rà diff 01–02; gỡ khóa hết dùng (`settings.show_second_image_on_hover`, `settings.image_hover_zones`, `product_card.swatch_more_label` nếu hết nơi dùng). **KHÔNG làm:** markup/CSS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`.
- **LƯU Ý:** chỉ có locale `en` (2 file); Grep cả `sections/` trước khi gỡ khóa schema.
  - (lead 2026-12-18, P2 dời từ code-reviewer T01) P2-1: `snippets/product-card.liquid:9` `{% doc %}` thêm vế "+N" cũng mang `data-quick-view` khi có `quick_view` → T05 được sửa THÊM `{% doc %}` của snippet này (chỉ khối doc). P2-2: select `card_image_hover` thêm `info` ngắn, không từ kỹ thuật (ví dụ "Hover zones: move the pointer across the image to see up to 5 photos") qua khóa `t:` → T05 được sửa THÊM `config/settings_schema.json` (chỉ thêm khóa `info` của setting này). `swatch_more_label` đã gỡ ở T01: T05 chỉ xác nhận.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Mọi `t:` trong schema và mọi khóa `t` mới có trong locale; khóa số nhiều có `one` và `other`; 0 khóa thừa do block này để lại | script parse JSON + grep khóa | code-reviewer | danh sách khóa | DoD tầng |
| AC-T05-A1 | A | 0 chuỗi cứng trong diff block, kể cả phần `visually-hidden` của "+N" | grep dòng `+` có chữ ngoài `{{ … | t }}` | code-reviewer | lệnh + 0 dòng | AC-6 |
| AC-T05-R1 | R | Chỉ sửa 2 file trên; `theme check --path .` 0 lỗi | `git diff --stat`; theme check | code-reviewer | output | AC-7 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Lượt kiểm chứng:** code-reviewer. **Đầu ra:** danh sách khóa cuối.

### Task.06 — Rà soát perf cấp block (perf-auditor)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | CLS trong `[data-product-card]` = 0 trên P1, P2 × D, M: lúc tải (chặn font), chọn màu F-10 (M), mở/đóng quick view từ "+N" (D) | `tools/qa/product-card-t04-cls.cjs` hoặc biến thể, tách `hadRecentInput` | perf-auditor | JSON | AC-5 |
| AC-T06-P2 | P | P1 D, M: số request JS/CSS lúc tải = B0; phần tử LCP cùng URL, `loading`, `fetchpriority` như B0 | `tools/qa/product-card-t06-perf.cjs` 3 lần, trung vị | perf-auditor | JSON trước/sau | AC-5 |
Lighthouse đo ở mốc template.
- **LƯU Ý T06 (lead, từ B0 2026-12-18, `docs/reports/product-card-refine-b0/b0-perf-p1.json`, script `tools/qa/product-card-refine-perf.cjs`):** AC-T06-P2 so số request JS **của theme** (`/cdn/shop/t/*/assets/`, B0 = 11 cả M và D) và CSS (B0 = 2: `base.css`, `compiled_assets/styles.css`); Không tính script nền tảng Shopify (tổng dao động 43–44). LCP ở P1 là ảnh `collection-banner__image` (eager/high), không phải ảnh thẻ; URL M `width=750`, D `width=1500`. B0 có 22/24 ảnh phụ được request trước tương tác: đây là hành vi CÓ SẴN, chỉ báo nếu con số đổi sau T01–T02.

### Task.07 — Rà soát a11y cấp block (a11y-auditor)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | P1 D: Tab nhóm màu F-C → "+N" → Enter mở quick view, Esc → `activeElement` = "+N", Tab tiếp không bẫy (2.1.1, 2.1.2, 2.4.3); P2 ở 320 px: `scrollWidth ≤ clientWidth` (1.4.10) | Playwright | a11y-auditor | log focus + số | AC-3, AC-6 |
| AC-T07-A2 | A | NVDA (Chrome) và VoiceOver (Safari) đọc "+N" kèm ý "thêm màu, xem nhanh <tên>" | người dùng, ở mốc template | người dùng | ghi chú | AC-6 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
Mọi rủi ro đã quyết ở G2a (xem Lịch sử). Không còn rủi ro chờ người.

## 5. Câu hỏi mở
1. B0 (lead): chụp trước T01; quên thì dựng bằng `git worktree` + theme dev thứ hai.
2. Lead thêm `qa-six-sizes`, `qa-seven-sizes` vào `tools/qa/qa-products.mjs`; người dùng chạy `create` (nếu chưa: F-6/F-7 CHƯA KIỂM).
Nhãn editor đã chốt: "Image on hover": None / Second image / Hover zones.

## Lịch sử thay đổi
- 2026-12-18: lập bản DỰ THẢO.
- 2026-12-18 G2a, 4 quyết định người dùng: không sửa settings_data; chấp nhận warning LiquidComplexity; F-6/F-7 = qa-six/seven-sizes; thẻ không quick view chỉ còn link, nhãn "Image on hover".
- 2026-12-18 lead (U1): AC-T01-N3 ghép thẻ theo handle, không theo thứ tự (sp qa mới làm lệch thứ tự).
- 2026-12-18 lead (U1): AC-T01-R2 "log theme dev": theme dev chạy trong terminal của người dùng, agent không đọc được log → chứng minh upload bằng hiệu ứng quan sát được (N2: đổi giá trị `card_image_hover` thì DOM đổi; chuỗi locale mới hiện đúng, không khóa thô) + HTTP 200; người dùng xác nhận không thấy "Failed to upload" là phần CHỜ NGƯỜI. Lệch nhỏ T01: gỡ `product_card.swatch_more_label` ngay ở T01 (hết nơi dùng), T05 chỉ xác nhận.
