# product-card — kế hoạch task (PRD-08)
Nguồn: `docs/specs/product-card.md`, `docs/plans/product-card.md` (ĐÃ CHỐT 2026-12-09 "A + 2 + ok"), `docs/codebase-map.md` §10, §12. 2026-12-09, task-planner. Trạng thái: ĐÃ DUYỆT G2a (2026-12-09).

## 0. Tóm tắt
**Đường:** đầy đủ (xác nhận). Vi phạm cả 5 tiêu chí 12.2: (1) có `assets/product-card.js`; (2) sửa file dùng chung (`config/*`, `carousel.liquid`); (3) > 3 trạng thái hiển thị (hover ảnh 2, carousel, đang thêm, lỗi, hết hàng, nhiều biến thể); (4) ảnh thẻ đầu là ứng viên LCP (spec §7); (5) đọc variant/giá/tồn kho.
**Rủi ro perf (quy tắc 4 AC):** (a) CÓ: ảnh 1 thẻ đầu có thể là LCP (spec §7) · (b) CÓ: `product-card.js` defer + `carousel-slider.js` module khi ≥ 3 ảnh, nhiều thẻ trên trang · (c) CÓ: nút trượt, đổi ảnh hover, đang thêm/lỗi, đổi slide, chèn slide 3..5 (T06a) · (d) không: không sửa `base.css`/`css-variables`/`layout`; CSS tầng 3 chỉ vào bundle trang có snippet → perf-auditor cấp block: **có** (T04-P1, T06, T06a).
**Bài học T06 vòng 1:** thẻ cùng hàng có ảnh cùng cỡ nên cạnh tranh LCP (eager một thẻ không đủ → eager cả hàng đầu); `loading=lazy` vô tác dụng với slide trong track bị cắt overflow (nằm trong ngưỡng lazy) → ảnh ẩn phải ra khỏi DOM (`<template>`).
Ước tính 4–4,75 ngày, chưa hiệu chỉnh.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet (ngoài CSS), config, locale, fixture | 0,75–1 | `dev` @b3871d1 | `feat/PRD-08-product-card-t01-frame` |
| 02 Nội dung+style | có | css-builder | `{% stylesheet %}` snippet | 0,75–1 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `assets/product-card.js` (+1 dòng script, Câu 6) | 0,5 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | js-builder + css-builder | JS, snippet (status, CSS trạng thái) | 0,5 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | locale, chuỗi | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (a, b, c) | perf-auditor | — | 0,25 | 05 | — (rà soát) |
| 06a Sửa perf | có (T06 vòng 1 trượt) | liquid-builder → js-builder | snippet (slide 3..5), JS, fixture | 0,5 | 05 @5bd53a5 | `perf/PRD-08-product-card-t06-lcp-lazy-slides` |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-08-product-card-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| B1 quick add, drawer, focus, không JS | T01-N1, T02-N1, T03-N1, T03-A1 | N/A |
| B2 Choose options, Sold out, badge | T01-N2 | N |
| B3 ảnh 2 hover, lazy, reduced-motion | T01-N2, T01-P1, T02-N1 | N/P |
| B4 carousel ≥ 3 ảnh, trần 5, bàn phím, 0 JS mới | T01-N2, T01-R1, T02-N1, T02-A2, T06a-N1 | N/A/R |
| B5 perf ảnh, CLS, JS | T01-P1, T02-P1, T02-P2, T03-P1, T04-P1, T06-P1, T06-P2, T06a-P1..P3 | P |
| B6 a11y | T01-A1, T02-A1, T02-A2, T04-A1, T05-A1, T06a-A1, T07-A1, T07-A2 | A |
| B7 setting mới + nối setting, theme check | T01-N3, T01-R1, T01-R2 | N/R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 (vòng 1 trượt) → 06a → đo lại T06 ∥ 07 (T07 chạy trên markup 06a). Không phụ thuộc block chưa merge. `snippets/carousel.liquid` CHỈ được sửa ở Task.01: thêm tham số `landmark` (false → `role=group`; mặc định region, nơi gọi cũ không đổi; quyết định 2026-12-09 sau khi AC-T01-A1 trượt axe `landmark-unique`). KHÔNG sửa: `assets/carousel-slider.js`, `assets/cart-drawer.js`, `base.css`, `css-variables`, `text-style-presets`, `layout/*`, `search-result-card`. KHÔNG tạo `arrow-up/down.svg`: carousel xoay `arrow-left/right` 90° (`carousel.liquid:284`).
**Fixture** `templates/index.qa-product-card.json` + `sections/qa-product-card.liquid` (gitignored, không stage) → `http://127.0.0.1:9239/?view=qa-product-card`: `<ul>` 4 cột ≥ 768 / 2 cột, thẻ: 1 biến thể còn hàng, nhiều biến thể, hết hàng, sale, 1/2/≥ 6 ảnh, tiêu đề dài, không ảnh, cùng sản phẩm 2 lần (`id_prefix` khác); thẻ 1 `loading: 'eager', fetchpriority: 'high'`. Mở qua `tools/qa/preview.cjs`. Store thiếu dữ liệu: Câu 8.
**Lượt storefront** (§13): ≤ 2 AC/lượt; sau `git switch` chạy `qa/theme-dev-resync.cjs` với `--urls "/?view=qa-product-card"`.
**Tra MCP 2026-12-09:** Ajax API dùng URL theo locale (`/{locale}/cart/add.js`); rating `product.metafields.reviews.rating.value`, số lượt `reviews.rating_count`.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** markup theo DOM §5 + 4 setting/option. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** kế hoạch §3–5, §8.
- **Làm:** `{% doc %}`; nhánh hành động, ảnh, carousel (`autoplay: false`, `controls_position: 'end'`, `show_dots: false`: chỉ mũi tên lên/xuống + vùng status có sẵn, Câu 3); khóa `t:` tối thiểu; fixture.
- **KHÔNG làm:** CSS, JS, đang thêm/lỗi (T04).
- **File được phép sửa:** `snippets/product-card.liquid`, `snippets/carousel.liquid` (chỉ tham số `landmark`), `config/settings_schema.json`, `config/settings_data.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/foundation-requests.md`, `docs/specs/product-card.md`, `docs/plans/product-card.md`, `docs/tasks/product-card.md`; fixture (không stage).
- **LƯU Ý riêng:**
  1. `loading`/`fetchpriority` chỉ từ tham số, 0 `forloop`/`index` (N34).
  2. Range 0–3 bước 1 = 4 bước (CLAUDE §13: < 3 bước → mọi trang 500, theme check không bắt).
  3. Link phủ bằng pseudo, không lồng nút/carousel trong `<a>`; carousel `label` = tên sản phẩm.
  4. Rating ẩn khi metafield trống (CLAUDE §7); swatch không là `<button>`; ratio `adapt` → Câu 1.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | 1 biến thể còn hàng: `form[data-product-card-form]` POST `routes.cart_add_url`, `input[name=id]`, `button[type=submit]`; JS tắt bấm → `/cart.js` có dòng | fixture, JS off | functional-qa | JSON giỏ | B1 |
| AC-T01-N2 | N | Nhiều biến thể → `<a>` Choose options; hết hàng → `button[disabled]` + badge theo `badge_soldout_show`; sale badge; 2 ảnh → 1 `--secondary` (tắt setting → 0); ≥ 6 ảnh → 5 slide, 0 `data-autoplay`/`.carousel__pause`, `show_dots: false` (0 chấm chỉ báo trong thẻ); không ảnh → SVG; 0 id trùng | HTML fixture | code-reviewer | bảng thẻ → kết quả | B2–B4 |
| AC-T01-N3 | N | Editor > Product cards: setting/option mới có nhãn, 0 khóa thô | editor | người dùng | ảnh | B7 (CHỜ NGƯỜI) |
| AC-T01-P1 | P | `img` đủ width/height/`sizes`/`widths` 165…1066; ảnh 2..5 lazy, 0 `fetchpriority`; 0 script ngoài carousel; DOM ≤ 45/thẻ (≤ 60 carousel) | grep, đếm node | code-reviewer | số | B5 |
| AC-T01-A1 | A | axe 0 vi phạm mọi mức 1440/375; 0 heading trong thẻ; tên link = tên sản phẩm; rating có chữ ẩn; 0 tương tác lồng (1.3.1, 4.1.2) | axe + ariaSnapshot | a11y-auditor | JSON | B6 |
| AC-T01-R1 | R | Diff ⊆ danh sách; diff `carousel.liquid` chỉ thêm tham số `landmark` (output nơi gọi cũ không đổi), 0 diff `carousel-slider.js`/`cart-drawer.js`; 0 CSS; range ≥ 3 bước, theme dev upload 200; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ); 0 chuỗi hiển thị cứng | lệnh, grep, log | code-reviewer | log | B4, B7 |
| AC-T01-R2 | R | Mỗi setting AC-B7 + 4 mới có tác dụng (From khi `card_show_price_range`); setting mới có lý do §4, 0 trùng nghĩa toàn cục, nhãn không từ kỹ thuật; settings_data chỉ đổi `card_swatch_position` (`image_top_right`) và `card_image_ratio` (`portrait_4_5`) | bảng setting → file:dòng | code-reviewer | bảng | B7 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md §9) đạt, cổng lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor, người dùng. **Đầu ra:** class §5, `data-product-card-form`, status, id carousel.

### Task.02 — Nội dung + style
- **Mục tiêu:** bố cục, hover, nút trượt, clamp, carousel trong thẻ, bằng token. **Agent:** css-builder · 0,75–1. **Đầu vào:** đầu ra T01, kế hoạch §6, spec §3–4, §11.
- **Làm:** modifier theo setting; hover trong `@media (hover: hover)`; giá `--stf-scheme-text`; viền nút/swatch ≥ 3:1.
- **KHÔNG làm:** markup, JS, CSS đang thêm/lỗi (T04).
- **File được phép sửa:** `snippets/product-card.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Ẩn điều khiển/nút bằng `opacity`, không `visibility`/`display` (focus-within cần Tab tới, 2.4.7).
  2. Carousel chỉ dọc ≥ 48em (`carousel.liquid:264`); dưới đó hàng ngang đáy ~210 px > thẻ 2 cột, đè nút add → Câu 2.
  3. Ghi đè carousel: selector ≥ 3 class dưới `.product-card` (thứ tự bundle không cố định), 0 `!important`.
  4. Media `overflow: hidden` cắt ring focus; pseudo phủ của link che nút/điều khiển → cần `z-index`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Hover/focus-within: ảnh 2 opacity 0→1, nút transform none + opacity 1, transition chỉ `transform`/`opacity`; `hover: none` 375: nút + mũi tên luôn hiện; reduced-motion: 0s; thẻ ≥ 6 ảnh: điều khiển ⊂ media, giao nút add = 0, track cao = media ±1 px | computed + rect 1440/375 | design-fidelity-qa | JSON | B1, B3, B4 |
| AC-T02-N2 | N | So PNG 00/01/02/04 ở 1440, scheme-1: 0 lệch P0/P1 (±2 px); max lines 2 → ≤ 2 dòng, 0 → không cắt; từ dài không tràn; thẻ cùng hàng cao bằng nhau | ảnh chồng | design-fidelity-qa | ảnh, bảng | B7 |
| AC-T02-P1 | P | CSS ≤ 9.100 B min (8,5 KB → 9.100 B, người dùng "A" 2026-12-09 ở T04); 0 `{% style %}`; 0 transition thuộc tính layout | `node qa/css-size.cjs ../snippets/product-card.liquid` | code-reviewer | số | B5 |
| AC-T02-P2 | P | CLS do thẻ ≤ 0,01 lúc tải (chặn font) + hover 4 thẻ, 1440/375 | PerformanceObserver | design-fidelity-qa | JSON | B5 |
| AC-T02-A1 | A | Scheme-1/2: giá, tiêu đề, chữ nút ≥ 4,5:1; viền nút, điều khiển, swatch trên ảnh, ring ≥ 3:1 (1.4.3, 1.4.11); nút add cao ≥ 44, điều khiển ≥ 24×24 (2.5.8) | công thức + rect | a11y-auditor | bảng số | B6 |
| AC-T02-A2 | A | Tab qua thẻ: mỗi điểm dừng hiện + ring không bị cắt/che (2.4.7, 2.4.11); thẻ có carousel ≤ 5 điểm Tab (khung ảnh/track focusable, 2 mũi tên, link tiêu đề, nút hành động), 0 chấm chỉ báo; forced-colors thấy nút/điều khiển; 320 px/400% 0 cuộn ngang (1.4.10) | Tab thật + ảnh | a11y-auditor | ảnh, log | B4, B6 |
| AC-T02-R1 | R | 0 khai báo lặp base.css §7 Reset (:297), §8 Kiểu chữ (:520) hay carousel, trừ có chú thích; 0 hard-code (CLAUDE §6) | bảng khai báo → dòng | code-reviewer | bảng | DoD |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa (2 lượt: N1, N2+P2), a11y-auditor. **Đầu ra:** modifier class, cách ẩn/hiện nút (cho T04), token dùng.

### Task.03 — Hành vi
- **Mục tiêu:** quick add AJAX mở cart drawer. **Agent:** js-builder · 0,5. **Đầu vào:** `data-product-card-form`, kế hoạch §7.
- **Làm:** submit ủy quyền trên `document`; `fetch(form.action + '.js', FormData)`; xong → `cart:refresh` rồi `cart-drawer.open(button)`; không có `cart-drawer` → submit thường; guard một lần; `<script src defer>`.
- **KHÔNG làm:** đang thêm/lỗi (T04), sửa `cart-drawer.js`, CSS.
- **File được phép sửa:** `assets/product-card.js`, `snippets/product-card.liquid` (chỉ dòng `<script>`, Câu 6).
- **LƯU Ý riêng:**
  1. Mỗi thẻ in một `<script>` cổ điển → chạy n lần: guard bắt buộc, 1 listener cho cả trang.
  2. URL lấy từ `form.action` (theo locale, tra MCP); không hard-code `/cart/add.js`.
  3. `open()` trả sớm nếu dialog đã mở (`cart-drawer.js:79`); chỉ dùng API công khai `.open`, `cart:refresh` (:33).
- **AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Chromium + Firefox: bấm Add → 1 POST `…/cart/add.js` 200, 1 `cart:refresh`, `dialog[open]` có dòng mới; 0 điều hướng | fixture, log request | functional-qa | log | B1 |
| AC-T03-N2 | N | Gỡ `cart-drawer` khỏi DOM → submit thường tới `/cart`; 8 `<script>` trên trang → 1 request/lần bấm | Playwright | functional-qa | log | B1 |
| AC-T03-P1 | P | `product-card.js` ≤ 1 KB gzip, toàn theme ≤ 16 KB gzip (nay 12.420 B); lúc tải chỉ đăng ký listener (0 query DOM) | `node qa/js-size.cjs ../assets/*.js` + đọc code | code-reviewer | số | B5 |
| AC-T03-A1 | A | Enter/Space trên nút chạy cùng luồng; Esc đóng drawer → `activeElement` = nút đó (2.1.1, 2.4.3) | bàn phím thật Chromium | a11y-auditor | log | B1 |
| AC-T03-R1 | R | 0 diff `cart-drawer.js`; không jQuery, không `{% javascript %}`; `theme check` 0 error | git diff + grep | code-reviewer | log | DoD |
**Task xong khi:** như T01. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** điểm chèn trạng thái (bắt đầu/xong/lỗi) cho T04.

### Task.04 — Trạng thái
- **Mục tiêu:** đang thêm, lỗi, thông báo. **Agent:** js-builder (JS) + css-builder (CSS) · 0,5. **Đầu vào:** đầu ra T02, T03.
- **Làm:** `aria-disabled` + `data-loading` lúc gửi, chặn gửi lặp; lỗi → chữ từ `data-*` (Liquid `t`) vào `.product-card__status`; thành công ghi chữ TRƯỚC `open()`.
- **KHÔNG làm:** đổi luồng T03, markup ngoài status/`data-*`.
- **File được phép sửa:** `assets/product-card.js`, `snippets/product-card.liquid` (status, `data-*`, `{% stylesheet %}`), `locales/en.default.json`.
- **LƯU Ý riêng:**
  1. `showModal()` làm phần ngoài drawer inert: chữ thành công trong thẻ có thể không được đọc → Câu 7.
  2. `aria-disabled` không chặn submit: JS phải tự bỏ qua.
  3. Chữ trạng thái không đổi cỡ nút (chỗ giữ sẵn / vùng tuyệt đối).
  4. (P2 từ T02) status lỗi phải hiện khi con trỏ rời thẻ; badge top_right vs swatch image_top_right; chú thích `overflow-wrap:anywhere`; ring title + `media:has()` bọc `:is()` forgiving.
  5. (P2 từ T03) ghi status rồi mới `open()`; tách `.then(ok, fail)` + try/catch quanh phần sau thêm.
- **AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Route trễ 2 s: nút `aria-disabled=true` + `data-loading`, bấm/Enter thêm 3 lần → 1 request; xong → bỏ cả hai | Playwright `page.route` | functional-qa | log | B1 |
| AC-T04-N2 | N | 422 và lỗi mạng: status có chữ locale, drawer không mở, nút dùng lại được | route giả | functional-qa | log, ảnh | B6 |
| AC-T04-P1 | P | CLS = 0 khi mặc định → đang thêm → lỗi → mặc định, 1440/375 | CLS theo pha, chặn font | perf-auditor | JSON | B5 |
| AC-T04-A1 | A | Status `aria-live=polite` nhận chữ lỗi/thành công (MutationObserver); đang thêm không chỉ bằng màu; axe 0 ở đang thêm, lỗi; forced-colors thấy (4.1.3, 1.4.1) | axe + log + ảnh | a11y-auditor | JSON | B6 |
| AC-T04-R1 | R | 0 khai báo lặp base.css §7, §8 (có chú thích thì được); JS vẫn ≤ 1 KB gzip; theme check 0 error | bảng + `js-size.cjs` | code-reviewer | bảng, số | DoD |
**Task xong khi:** như T01. **Lượt:** code-reviewer, functional-qa, perf-auditor, a11y-auditor. **Đầu ra:** khóa locale trạng thái.

### Task.05 — i18n
- **Mục tiêu:** chuỗi đủ, chịu chuỗi dài. **Agent:** liquid-builder · 0,25. **Đầu vào:** khóa T01, T04.
- **Làm:** hoàn thiện `en.default.json`/`.schema.json` (chỉ có `en`); rà chuỗi cứng snippet + JS.
- **KHÔNG làm:** CSS, logic. **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `snippets/product-card.liquid` (chỉ chuỗi).
- **LƯU Ý:** "+N", "Rated {{ rating }} out of {{ max }}", "From {{ price }}" dùng nội suy, không ghép chuỗi; filter `t` tự escape (CLAUDE §13).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (text, `aria-label`, JS); mọi khóa `t`/`t:` có trong locale | grep + script đối chiếu | code-reviewer | log | B6, B7 |
| AC-T05-N2 | N | Chuỗi nút/lỗi/badge 1,5× ở 320 và 375 2 cột: 0 cuộn ngang, chữ không bị cắt | thay DOM, đo | design-fidelity-qa | ảnh, số | DoD |
| AC-T05-A1 | A | Tên truy cập region carousel, mũi tên, rating, swatch "+N" đọc đúng (4.1.2) | ariaSnapshot | a11y-auditor | JSON | B6 |
| AC-T05-R1 | R | Diff ⊆ danh sách; JSON hợp lệ; theme check 0 error | lệnh | code-reviewer | log | DoD |
Nhóm P: không áp dụng vì không đổi tài nguyên lúc chạy. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** danh sách khóa; bàn giao C2 (doc-writer): `docs/impact-map.md` phải có dòng `snippets/carousel.liquid` (nơi gọi mới: `product-card`; tham số mới `landmark`).

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · fixture mobile + desktop. Lighthouse thật ở mốc template (PRD-16).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Trên markup T06a, 375 và 1440: (b) phần tử LCP là ảnh chính của một trong 4 thẻ đầu và ảnh đó eager; thẻ 1 eager + `fetchpriority=high`, thẻ 2..4 eager không `fetchpriority`, thẻ ≥ 5 lazy; (c) trước tương tác mỗi thẻ chỉ ảnh 2 (hover/slide 2) được request ngoài ảnh 1, ảnh slide 3..5 = 0 request; (d) 0 request ngoài ảnh/JS | `img-requests.cjs` + trace, fixture `?view=qa-product-card` (quy ước A ở fixture) | perf-auditor | JSON (`docs/perf/product-card-t06-perf.json` vòng 2) | B5 |
| AC-T06-P2 | P | 0 long task > 50 ms do `product-card.js`/`carousel-slider.js` lúc tải; CLS trang fixture ≤ 0,01. Vòng 1 ĐẠT; vòng 2 chỉ đo lại trên markup T06a | trace 375/1440 | perf-auditor | JSON | B5 |
**Đầu ra bàn giao PRD-16 (collection):** nơi gọi truyền `loading: 'eager'` cho 4 thẻ đầu (hàng đầu desktop), `fetchpriority: 'high'` CHỈ thẻ 1, còn lại lazy (cùng quy ước PRD-13); quyết định ở nơi gọi (`forloop` ở section), snippet vẫn 0 `forloop`. Lighthouse thật ở mốc template.

### Task.06a — Sửa perf (T06 vòng 1 trượt; Biên bản 12-09 "ok" A + C)
- **Mục tiêu:** ảnh slide 3..5 ra khỏi tải ban đầu; fixture theo quy ước A. **Agent:** liquid-builder (snippet, fixture) → js-builder (JS) · 0,5. **Đầu vào:** t05 @5bd53a5, `docs/perf/product-card-t06-perf.json`, Biên bản.
- **Làm:** (liquid) trong vòng slide, `<img>` của slide 3..5 bọc `<template>` bên trong `.carousel__slide` (slide 2 giữ in sẵn lazy); fixture: `loading: 'eager'` khi `forloop.index <= 4`, `fetchpriority: 'high'` chỉ `forloop.first`. (js) lần đầu `pointerenter`/`focusin` của `[data-product-card]`: clone mọi `template` trong slide vào chính slide đó, đặt cờ trên thẻ.
- **KHÔNG làm:** sửa `assets/carousel-slider.js`, `snippets/carousel.liquid`, CSS, locale, config; đổi slide 1–2, `widths`/`sizes`, luồng quick add.
- **File được phép sửa:** `snippets/product-card.liquid` (vòng slide + `{% doc %}`), `assets/product-card.js`, `docs/tasks/product-card.md`, `docs/plans/product-card.md`; fixture `sections/qa-product-card.liquid` (gitignored, KHÔNG stage).
- **LƯU Ý riêng:**
  1. `carousel-slider.js:10` lấy `this.slides` MỘT lần lúc connect và observe từng slide → 5 `.carousel__slide` (kèm `aria-label`) phải có sẵn lúc tải; chỉ `<img>` nằm trong `<template>`; JS chèn vào slide có sẵn, không tạo/thay slide (giữ số slide, mũi tên, aspect-ratio → 0 CLS).
  2. `pointerenter` không nổi bọt: listener ủy quyền trên `document` phải `capture: true` (hoặc `pointerover` + `closest`); `focusin` nổi bọt. Cờ `data-*` trên thẻ → chèn đúng một lần; nhiều instance độc lập.
  3. `product-card.js` là script guard ủy quyền (T03), không phải custom element: 1 listener cả trang, không gắn theo thẻ → không cần AbortController/`disconnectedCallback`; editor nạp lại = DOM mới chưa cờ, vẫn chạy. Chỉ dẫn lead về AbortController: Câu 9.
  4. Ảnh chèn vào track bị cắt vẫn tải ngay (lazy vô tác dụng, T06 vòng 1) — chủ đích. Ảnh hover và slide 2 cùng `image_url`/`widths`/`sizes` → cùng URL; không đổi để không tải đôi.
  5. Chèn = một lượt ghi DOM, 0 đọc layout (CLAUDE §7); không chèn gì ngoài slide.
  6. Không JS: mũi tên đã ẩn bởi `.carousel:not(:defined) .carousel__controls` (`carousel.liquid:143`) → 0 B thêm; slide 3..5 rỗng giữ khung (Biên bản). Không thêm CSS ẩn slide rỗng (+~80 B, cần css-builder, trần CSS còn 127 B); MẤT: không JS vuốt được tới khung trống.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06a-N1 | N | Fixture 1440 (chuột) và 375 (Tab): trước tương tác thẻ ≥ 6 ảnh có 5 `.carousel__slide`, slide 3..5 có 0 `img` + 1 `template`; sau hover/focus lần đầu mỗi slide 3..5 đúng 1 `img alt=""`; bấm "next" 4 lần tới slide 5, ảnh `naturalWidth > 0`; hover lần 2 không nhân đôi; 2 thẻ cùng sản phẩm (`id_prefix` khác): hover thẻ A không chèn thẻ B; thay section qua Section Rendering API rồi hover → vẫn chèn, 1 listener (CDP `getEventListeners(document)`); JS tắt: slide 1–2 có ảnh, 0 mũi tên hiện | Playwright qua `preview.cjs` | functional-qa | log + JSON | B4 |
| AC-T06a-N2 | N | Ở lần hover đầu, ảnh 2 (hover) opacity 1 và `naturalWidth > 0` trong ≤ 400 ms (ảnh 2 vẫn in sẵn, không qua `<template>`) | Playwright 1440 | functional-qa | log | B3 |
| AC-T06a-P1 | P | 375 và 1440: trước tương tác 0 request tới URL ảnh slide 3..5 (dùng chung JSON AC-T06-P1c); sau hover lần đầu ≤ 3 request ảnh mới/thẻ, hover lần 2: 0 | `img-requests.cjs` | perf-auditor | JSON | B5 |
| AC-T06a-P2 | P | CLS ≤ 0,01 lúc tải và trong cửa sổ 1 s quanh lần chèn (hover 4 thẻ), chặn font, 375/1440 | PerformanceObserver (`product-card-t04-cls.cjs` mở rộng) | perf-auditor | JSON | B5 |
| AC-T06a-P3 | P | `product-card.js` ≤ 1 KB gzip (nay 580 B, dự kiến +150–250 B); JS toàn theme ≤ 16 KB gzip | `node qa/js-size.cjs ../assets/*.js` | code-reviewer | số | B5 |
| AC-T06a-A1 | A | Sau chèn (hover và Tab): axe 0 vi phạm mọi mức 375/1440; thứ tự và số điểm Tab mỗi thẻ y hệt t05 (≤ 5); ảnh chèn `alt=""` như t05 (1.1.1, 2.4.3) | axe + Tab log so t05 | a11y-auditor | JSON | B6 |
| AC-T06a-R1 | R | Diff ⊆ danh sách; 0 diff `carousel-slider.js`, `carousel.liquid`, `locales/*`, `config/*`; diff snippet chỉ vòng slide + `{% doc %}`, vẫn 0 `forloop`/`index` cho `loading`/`fetchpriority`; không `{% javascript %}`; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ) | git diff + grep + lệnh | code-reviewer | log | DoD |
Nhóm R schema (6b/6c): không áp dụng, snippet không có `{% schema %}`, 0 setting mới. **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md §9; JS theo Task.03, ngân sách T03-P1) đạt, cổng lead qua. **Lượt:** code-reviewer, functional-qa, perf-auditor (cùng lượt đo lại AC-T06-P1/P2), a11y-auditor; storefront ≤ 2 AC/lượt (§13). **Đầu ra:** `<template>` trong slide 3..5, cờ chèn trên `[data-product-card]` (tên ghi ở `{% doc %}`), quy ước eager cho PRD-16.

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25.
- **LƯU Ý (P2 từ T04 code-reviewer #3):** lỗi thêm giỏ nằm lì (action + status hiện, pointer-events auto đè ảnh) đến lần bấm kế; chấp nhận (4.1.3), xét lại khi nghiệm thu. Câu 7: chữ "Added" ghi trước showModal (đã đo T04-A1) — nghe thật ở T07-A2.
- **LƯU Ý (P2 từ T06a, 2026-12-09):** (a) trên cảm ứng, trước lần chạm đầu vào thẻ, slide 3..5 là nhóm "3 of 5" rỗng (a11y-auditor; rủi ro thấp vì chạm/focus chèn ngay) → nghe ở T07-A2 (VoiceOver iOS/TalkBack nếu có). (b) code-reviewer: mỗi thẻ in một `<script src=product-card.js defer>` (có từ trước; trình duyệt tải một lần) → xét gom ở C1, không chặn.
- **LƯU Ý (P2 từ T02 a11y vòng 3):** `.carousel__track` tabindex=0 không có tên/role (ariaSnapshot name rỗng; file chung carousel.liquid:110) → xác minh, rỗng thì đề xuất role=group + aria-label (lead bàn vì sửa file chung). Header dính có thể chồng ring khi Tab cuộn hàng cuối (chỉ báo, chưa xác thực 2.4.11).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 vi phạm mọi mức: 375/1440 × scheme-1/2 × mặc định/focus/đang thêm/lỗi, Chromium + Firefox; luồng bàn phím trọn (2.1.1, 2.1.2) | axe + Tab | a11y-auditor | JSON | B6 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên thẻ, carousel, kết quả thêm giỏ được đọc | thủ công | người dùng | ghi chép | B6 (CHỜ NGƯỜI) |

## 4. Rủi ro và điểm cần người quyết
- R1 Carousel không hợp thẻ nhỏ ở < 48em (Câu 2): nếu CSS tầng 3 không xử được → phải sửa thêm carousel (ngoài tham số `landmark`) → bàn lại (Biên bản).
- R2 Một `<script>` mỗi thẻ: DOM tăng n node; chấp nhận (guard). Kế hoạch §2 không giao snippet cho T03 (Câu 6).

## 5. Câu hỏi mở
1. ĐÃ QUYẾT (2026-12-09): `settings_data.json`: `card_image_ratio` = `portrait_4_5`, `card_swatch_position` = `image_top_right`. `adapt` (merchant chọn lại): tỉ lệ ảnh 1 qua `style` một biến.
2. ĐÃ QUYẾT (theo MĐ): CSS thẻ ép carousel cột dọc mép phải mọi viewport, không sửa carousel (CSS); ngoại lệ 2026-12-09: tham số `landmark` (xem lịch sử).
3. ĐÃ QUYẾT (2026-12-09): `show_dots: false`; ≤ 5 điểm Tab mỗi thẻ có carousel.
4. ĐÃ QUYẾT (theo MĐ): chỉ badge sale + sold out + `badge_card_position/direction/size`.
5. ĐÃ QUYẾT (theo MĐ): chạm ảnh mở sản phẩm, đổi ảnh bằng mũi tên.
6. ĐÃ QUYẾT (theo MĐ): T03 được thêm đúng một dòng `<script>` vào snippet.
7. ĐÃ QUYẾT (theo MĐ): ghi status trước `open()`, xác nhận ở T07-A2.
8. ĐÃ QUYẾT (2026-12-09): store thiếu dữ liệu mẫu → AC liên quan CHƯA KIỂM, ghi nợ kiểm; không chặn snapshot.
9. (lead) T06a: một listener ủy quyền + cờ thẻ thay cho AbortController/`disconnectedCallback` (file không phải custom element)? Mặc định: có; muốn custom element thì đổi kế hoạch.

## 6. Lịch sử thay đổi
- 2026-12-09: duyệt G2a; chốt 8 câu hỏi mở; AC-T01-R2 thêm `card_image_ratio`; AC-T01-N2, AC-T02-A2 và T01 "Làm" theo `show_dots: false`.
- 2026-12-09 (sau G2a): AC-T01-A1 trượt axe `landmark-unique` → người dùng quyết sửa `snippets/carousel.liquid` ở Task.01, chỉ thêm tham số `landmark` (false → `role=group`; mặc định region). Đổi: T01 file, AC-T01-R1, AC-T02-A2 (≤ 4 → ≤ 5 điểm Tab), mục 2, R1, Câu 2–3, bàn giao T05/C2.
- 2026-12-09 (T02): AC-T02-P1 trần CSS 3,5 → 8,5 KB min (người dùng "ok A", đo 8.295 B).
- 2026-12-09 (T04): AC-T02-P1 trần 8,5 KB → 9.100 B min (người dùng "A", đo 8.973 B).
- 2026-12-09 (T06 vòng 1): AC-T06-P1 KHÔNG ĐẠT (LCP = ảnh lazy thẻ 2/3 hàng đầu; 57/57 ảnh slide tải lúc load) → Biên bản `docs/plans/product-card.md` §0 dòng cuối ("ok": A eager 4 thẻ đầu/high thẻ 1; C slide 3..5 trong `<template>`). Thêm Task.06a + nhánh; sửa AC-T06-P1 (b)(c), ghi chú AC-T06-P2; mục 0 (Rủi ro perf, bài học, bảng), 1, 2, Câu 9; bàn giao PRD-16. Rút gọn LƯU Ý 4–5 T04 (đã xong) để giữ cỡ file.
