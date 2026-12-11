# product-card-swatch — kế hoạch task (PRD-08b, mã tạm)
Nguồn: `docs/plans/product-card-swatch.md` (Biên bản 2026-12-09), spec nền `docs/specs/product-card.md` (không có Figma riêng), `docs/tasks/product-card.md`, `docs/reports/product-card.md`. 2026-12-09, task-planner. Trạng thái: ĐÃ DUYỆT (G2a 2026-12-09).

## 0. Tóm tắt
**Đường:** đầy đủ. Trượt 12.2: (1) có JS; (2) sửa `snippets/product-card.liquid` (file dùng chung) và asset nạp mọi trang có thẻ; (3) 4 trạng thái hiển thị > 3 (chưa chọn, đã chọn có ảnh, không ảnh khớp, đổi màu); (4) ảnh 1 thẻ hàng đầu là ứng viên LCP; (5) đọc variant/option value.
**Rủi ro perf (quy tắc 4 AC):** (a) CÓ: ảnh 1 thẻ hàng đầu là LCP; markup mới nằm trong `.product-card__media`, không được đụng `loading`/`fetchpriority` ảnh 1 · (b) CÓ: `product-card.js` (defer) nay in thêm cho thẻ có swatch, chỉ đăng ký listener · (c) CÓ: chèn ảnh màu, ẩn carousel, viền chọn · (d) không: không sửa `base.css`/`css-variables`/`layout`; CSS tầng 3 chỉ vào bundle trang có thẻ → perf-auditor cấp block: **có** (T04-P1, T06).
**Ngân sách:** CSS ≤ 10.650 B min (chốt 12-10 sau lần đo đầu; ước tính ban đầu 9.085 + ~1.165 theo §14). JS `product-card.js` ≤ 1.280 B gzip (AC-B4; hiện 734 → còn ~546 B; người dùng nâng trần từ 1.024 B ngày 2026-12-09, Câu 1). JS theme ≤ 16 KB gzip (hiện ~13,9 KB).
Ước tính 2,75–3,5 ngày, ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | snippet (ngoài CSS), fixture | 0,75–1 | `dev` @1031cc5 (PRD-08 đã merge) | `feat/PRD-08b-product-card-swatch-t01-frame` |
| 02 Style | có | css-builder | `{% stylesheet %}` | 0,5–0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder | `product-card.js` | 0,5 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | css-builder (+ js-builder nếu cần) | `{% stylesheet %}`, JS | 0,5 | 03 | `…-t04-states` |
| 05 i18n | N/A | — | — | 0 | — | — |
| 06 Perf | cấp block (a,b,c) | perf-auditor | — | 0,25 | 04 | — (rà soát) |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 04 | `a11y/PRD-08b-product-card-swatch-t07` nếu đổi file |

Task.05 N/A: không có chuỗi giao diện mới; `legend` = `swatch_option.name`, nhãn radio = `option_value.name` (dữ liệu merchant). Khóa mới (nếu có) thêm ở T01 vào `locales/en.default.json`; AC "0 chuỗi cứng" ở AC-T01-R1.

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| B1 chọn màu → ảnh 1/2, ảnh màu khác chưa tải, ẩn mũi tên, `?variant=` | T01-N1, T01-N2, T03-N1, T03-N2, T04-N1, T06-P1 | N/P |
| B2 không ảnh khớp → giữ ảnh, 0 lỗi console | T01-N2, T03-N3 | N |
| B3 a11y (axe, tên nhóm, trạng thái, 24×24, ≤ 6 Tab, viền ≥ 3:1) | T01-A1, T02-A1, T02-A2, T03-A1, T04-A1, T07-A1, T07-A2 | A |
| B4 perf (JS ≤ 1.280 B, 0 ảnh ngoài template, CLS 0, theme ≤ 16 KB) | T01-P1, T02-P1, T03-P1, T04-P1, T06-P1, T06-P2 | P |
| B5 không JS → swatch hiện, thẻ dùng được | T01-N3 | N |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 06 ∥ 07. Không phụ thuộc block chưa merge. KHÔNG sửa: `snippets/carousel.liquid`, `assets/carousel-slider.js`, `assets/cart-drawer.js`, `config/*`, `base.css`, `css-variables`, `text-style-presets`, `layout/*`.
**Fixture:** dùng lại `templates/index.qa-product-card.json` + `sections/qa-product-card.liquid` (gitignored, không stage) → `http://127.0.0.1:9239/?view=qa-product-card`; T01 thêm thẻ: S1 swatch + 2 ảnh/màu khớp `alt`, S2 khớp tên file, S3 swatch không ảnh khớp, S4 swatch + carousel ≥ 3 ảnh, S5 một màu chỉ còn biến thể hết hàng, S6 = S1 lần 2 (`id_prefix` khác). Thiếu dữ liệu store: Câu 2. Mở qua `tools/qa/preview.cjs`; lượt storefront ≤ 2 AC; sau `git switch` chạy `qa/theme-dev-resync.cjs` (CLAUDE.md §13).**Tra MCP 2026-12-09:** `product_option_value.available` không trả variant; `.variant` không thấy → không dựa vào; hạn chế lặp `product.variants`. `image.alt` rỗng có trả tiêu đề không: chưa tra được (kiểm S3).

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** đổi `<ul>` swatch thành nhóm radio; in `<template>` ảnh mỗi màu và URL `?variant=`. **Agent:** liquid-builder · 0,75–1. **Đầu vào:** Biên bản §0, `product-card.liquid:137-192, 207-297`.
- **Làm:** `fieldset` + `legend` (tên option) + `input[type=radio]` + `label` cho mỗi màu đang hiện (≤ `card_swatches_max`, "+N" giữ là chữ); `<template>` ≤ 2 ảnh khớp mỗi màu trong `.product-card__media`; URL biến thể trên radio; `needs_card_js` gồm thẻ có swatch; fixture S1–S6.
- **KHÔNG làm:** CSS (T02), JS (T03), sửa carousel/config.
- **File được phép sửa:** `snippets/product-card.liquid` (ngoài `{% stylesheet %}`), `locales/en.default.json` (chỉ khi có khóa mới), `docs/plans/product-card-swatch.md`, `docs/tasks/product-card-swatch.md`; fixture (không stage). Không có `docs/specs/product-card-swatch.md`.
- **LƯU Ý riêng:**
  1. `name` radio từ `card_uid` (`:27`): trùng tên giữa hai thẻ → hai nhóm gộp, chọn thẻ này bỏ chọn thẻ kia.
  2. Không radio nào `checked` lúc tải (Biên bản: trước khi chọn giữ PRD-08); swatch không là `<button>`/`<a>`.
  3. So tên file trên phần SAU `/` cuối, TRƯỚC `?` (đường dẫn CDN có chuỗi như `files`, `shared` khớp nhầm "red"). Khớp THEO TỪ (chốt Câu 8): `handleize` cả tên màu lẫn `alt`/tên file, bọc `-` hai đầu, kiểm chuỗi chứa `-<màu>-`; màu nhiều từ ("light-blue") khớp nguyên cụm. `image.alt` trống có thể trả tiêu đề → tiêu đề chứa tên màu sẽ khớp mọi ảnh: kiểm S3.
  4. URL biến thể: MỘT vòng `product.variants` cho cả thẻ (không lồng theo màu), ghi biến thể còn hàng đầu tiên, không có thì biến thể đầu; bị cắt 250 → không thấy thì `product.url`. Ghép từ `product.url` (giữ locale), không hard-code.
  5. Ảnh template: `widths`/`sizes` như thẻ, `lazy`, 0 `fetchpriority`, `alt: ''`; hover tắt → 1 ảnh (Câu 4).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | HTML fixture: S1/S4 có `fieldset` 1 `legend` = tên option, n radio = n swatch hiện, 0 `checked`; mỗi radio có URL `…?variant=<id>`, S5 trỏ biến thể đầu (hết hàng) khi màu không còn biến thể còn hàng, màu còn hàng trỏ biến thể còn hàng; S1 và S6 `name` khác nhau; 0 id trùng | curl HTML fixture + grep/DOM | code-reviewer | bảng thẻ → giá trị | B1 |
| AC-T01-N2 | N | S1 (alt) và S2 (tên file): mỗi màu 1 `<template>` chứa đúng ≤ 2 ảnh khớp đầu tiên theo thứ tự media; S3: 0 template; ảnh không alt + tiêu đề chứa tên màu không bị khớp | HTML fixture + danh sách media sản phẩm | code-reviewer | bảng màu → src | B1, B2 |
| AC-T01-N2b | N | Khớp theo từ (handleize + bọc `-`): "red" KHỚP "red-shirt.jpg" và alt "Shirt Red"; KHÔNG khớp "bored", "redwood"; "light-blue" KHỚP alt "Light Blue front"; đủ 5 ví dụ, mỗi ví dụ có kết quả đúng | fixture có ảnh tên/alt tương ứng, hoặc đọc code + bảng chạy tay 5 ví dụ trên logic Liquid | code-reviewer | bảng ví dụ → khớp/không | B1, B2 |
| AC-T01-N3 | N | JS tắt, 1440: swatch hiện ở cả 3 vị trí `card_swatch_position`; bấm tiêu đề mở trang sản phẩm; chọn radio không lỗi | Playwright `javaScriptEnabled:false` | functional-qa | log, ảnh | B5 |
| AC-T01-P1 | P | Lúc tải: số `<img>` ngoài `<template>` mỗi thẻ = trước block (S1 = 2 khi hover bật); ảnh 1 giữ `loading`/`fetchpriority` từ tham số; ảnh trong template 0 `fetchpriority` | đếm DOM + grep | code-reviewer | số | B4 |
| AC-T01-A1 | A | axe 0 vi phạm mọi mức trên S1, S4 ở 1440/375 (chưa có CSS); nhóm có tên = legend, mỗi radio có tên = tên màu (1.3.1, 4.1.2) | axe + ariaSnapshot | a11y-auditor | JSON | B3 |
| AC-T01-R1 | R | Diff ⊆ danh sách; 0 diff `carousel.liquid`, `config/`, `{% stylesheet %}`; không có `{% schema %}` nên AC preset trùng default: N/A; 0 chuỗi hiển thị cứng; `theme check --path .` 0 error; `validate_theme` sạch (lỗi MCP = nợ) | git diff, grep, lệnh | code-reviewer | log | DoD |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md §9) đạt, cổng lead qua. **DoD:** theo CLAUDE.md §9. **Lượt:** code-reviewer; functional-qa (N3); a11y-auditor (A1). **Đầu ra:** class/`data-*` của fieldset, radio, template, URL (tên chốt ở bàn giao), số ảnh/thẻ.

### Task.02 — Style
- **Mục tiêu:** radio nhìn như swatch cũ, vùng bấm ≥ 24×24, viền chọn và focus. **Agent:** css-builder · 0,5–0,75. **Đầu vào:** đầu ra T01, CSS swatch `:456-493`.
- **Làm:** ẩn input nhưng focus được; nhãn giữ `--stf-card-swatch-*`; vùng bấm pseudo ≥ 24×24; swatch < 24 px thì tăng gap để bước (cỡ ô + gap) ≥ 24 px, giữ cỡ ô (chốt Câu 5); `:checked` viền 2 px token (Câu 3); focus-visible; nằm trên lớp phủ link.
- **KHÔNG làm:** markup, JS, CSS trạng thái đã chọn của ảnh/carousel (T04).
- **File được phép sửa:** `snippets/product-card.liquid` (chỉ `{% stylesheet %}`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Link tiêu đề phủ cả thẻ (`::after`, `:536`): swatch thiếu `z-index` → bấm màu thành mở trang sản phẩm. **Đã xác nhận ở T01 (12-09, functional-qa, JS tắt):** `elementFromPoint` tâm label = `a.product-card__title`; vế "chọn radio bằng chuột" của AC-T01-N3 dời sang T02: kiểm lại bằng `tools/qa/product-card-swatch-t01-func2.cjs` (JS tắt, click label → `checked`, URL không đổi).
  2. Swatch mặc định 16 px, gap `--stf-space-4`: bước 20 px < 24 → vùng bấm chồng nhau, trượt 2.5.8 → đã chốt: nâng gap để bước ≥ 24 px (dùng token khoảng cách có sẵn, không hard-code).
  3. `fieldset` đã reset ở `base.css:442` (trừ `margin`): không khai lại.
  4. Không `display:none`/`visibility` cho input; `forced-colors` còn dấu đã chọn không chỉ bằng màu.
  5. `image_top_right` nằm trong media `overflow:hidden`: ring focus không bị cắt.
  6. (Dời từ T01 a11y, 12-09) axe phụ sau thao tác bàn phím báo `color-contrast` trên `.product-card__button--options` S1 (quét từng thẻ thì 0); nghi trạng thái hover/focus có từ PRD-08, không thuộc swatch. a11y-auditor T02 đo lại sau khi chọn màu + focus nút; còn thì báo lead (có thể là nợ PRD-08).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Kích thước nhìn = `card_swatch_width` (xs/md/xl ±1 px); bấm tâm swatch đổi `checked`, 0 điều hướng; 3 vị trí × 1440/375 không lệch P0/P1 so ảnh PRD-08 | rect + click, fixture | design-fidelity-qa | JSON, ảnh | B1 |
| AC-T02-P1 | P | CSS ≤ 10.650 B min (chốt 12-10 sau lần đo đầu); 0 `{% style %}` mới; 0 transition thuộc tính layout | `node qa/css-size.cjs ../snippets/product-card.liquid` + grep | code-reviewer | số | B4 |
| AC-T02-A1 | A | Bước giữa tâm hai ô liền kề ≥ 24 px ở cả 3 cỡ (xs/md/xl) (hoặc vòng tròn 24 px quanh tâm các ô không giao nhau), vùng bấm mỗi radio ≥ 24×24 và không chồng vùng bên cạnh (2.5.8); viền đã chọn và ring ≥ 3:1 với nền kề, scheme-1/2, trên ảnh sáng/tối (1.4.11) | `elementFromPoint` lưới + công thức | a11y-auditor | bảng số | B3 |
| AC-T02-A2 | A | Tab tới nhóm: ring hiện đủ, không bị cắt/che (2.4.7, 2.4.11); forced-colors thấy swatch đã chọn; 320 px/400% 0 cuộn ngang (1.4.10) | Tab thật + ảnh | a11y-auditor | ảnh, log | B3 |
| AC-T02-R1 | R | 0 khai báo lặp `base.css` §7 (:297), §8 (:520), `fieldset` (:442), `.visually-hidden` (:487) trừ có chú thích; 0 hard-code; `theme check --path .` 0 error | bảng khai báo → dòng | code-reviewer | bảng | DoD |
**Task xong khi:** như T01. **DoD:** §9 + CSS ≤ 10.650 B. **Lượt:** code-reviewer; design-fidelity-qa (N1); a11y-auditor (A1, A2). **Đầu ra:** selector đã chọn/focus, z-index dùng, token viền.

### Task.03 — Hành vi
- **Mục tiêu:** chọn màu → chèn ảnh của màu, đổi link. **Agent:** js-builder · 0,5. **Đầu vào:** hook T01, `assets/product-card.js` (guard `window.productCardQuickAdd`).
- **Làm:** một listener `change` ủy quyền trên `document` trong guard sẵn có; clone template màu vào chỗ chứa, đặt cờ đã chọn trên `[data-product-card]`; đổi `href` tiêu đề và "Choose options"; không template → chỉ đổi link.
- **KHÔNG làm:** CSS, sửa quick add, sửa `fillSlides` (T06a PRD-08).
- **File được phép sửa:** `assets/product-card.js`.
- **LƯU Ý riêng:**
  1. Ngân sách còn ~546 B gzip (trần 1.280 B, Câu 1): không thêm guard/listener thứ hai, không query DOM lúc tải.
  2. Chọn lại màu khác: thay nội dung cũ, không cộng dồn `<img>`.
  3. `fillSlides` (`:12-23`) vẫn chèn slide 3..5 khi focus/hover: không phải "ảnh màu khác".
  4. Editor nạp lại section: listener `document` sống tiếp, thẻ mới chưa chọn.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | S1, S4: chọn màu bằng chuột, chạm (375 `hasTouch`), mũi tên → đúng ảnh của màu vào DOM; đổi 3 màu liên tiếp → ≤ 2 `<img>` màu trong thẻ | Playwright Chromium + Firefox | functional-qa | log | B1 |
| AC-T03-N2 | N | Sau chọn: `href` tiêu đề và "Choose options" = URL radio (`?variant=`); thẻ khác không đổi; S1/S6 độc lập | Playwright | functional-qa | log | B1 |
| AC-T03-N3 | N | S3: chọn màu → ảnh/carousel giữ nguyên, link đổi; 0 lỗi console mọi thẻ | Playwright `console` | functional-qa | log | B2 |
| AC-T03-P1 | P | `product-card.js` ≤ 1.280 B gzip; theme ≤ 16 KB gzip; lúc tải 0 query DOM | `node qa/js-size.cjs ../assets/*.js` + đọc code | code-reviewer | số | B4 |
| AC-T03-A1 | A | Mũi tên trong nhóm đổi màu, 1 điểm Tab/nhóm; sau chọn focus ở radio (2.1.1, 2.4.3) | bàn phím thật Chromium | a11y-auditor | log | B3 |
| AC-T03-R1 | R | 0 diff ngoài `product-card.js`; 1 guard, 0 jQuery, 0 `{% javascript %}`; quick add T03 PRD-08 không đổi (diff chỉ thêm); `theme check --path .` 0 error | git diff + grep | code-reviewer | log | DoD |
**Task xong khi:** như T01. **DoD:** §9 + JS ≤ 1.280 B gzip. **Lượt:** code-reviewer; functional-qa lượt 1 (N1, N2), lượt 2 (N3); a11y-auditor (A1). **Đầu ra:** tên cờ đã chọn, chỗ chứa ảnh cho T04.

### Task.04 — Trạng thái
- **Mục tiêu:** hiển thị trạng thái đã chọn: chỉ cặp ảnh màu, hover/focus-within đổi 1↔2, ẩn carousel. **Agent:** css-builder (+ js-builder nếu phải sửa cờ) · 0,5. **Đầu vào:** đầu ra T02, T03.
- **Làm:** CSS theo cờ đã chọn; ảnh 2 dùng lại luật hover ảnh phụ có sẵn; carousel (track + mũi tên) ra khỏi hiển thị và thứ tự Tab.
- **KHÔNG làm:** markup T01, luồng JS T03 (chỉ sửa tên cờ nếu lệch).
- **File được phép sửa:** `snippets/product-card.liquid` (chỉ `{% stylesheet %}`), `assets/product-card.js` (chỉ khi lệch hợp đồng cờ).
- **LƯU Ý riêng:**
  1. Ẩn mũi tên bằng `opacity` vẫn để Tab tới nút vô hình → bỏ cả track + mũi tên khỏi Tab (`display:none` trên carousel).
  2. Ảnh màu chồng đúng khung media: không đổi cao thẻ.
  3. Hover trong `@media (hover: hover)`; `prefers-reduced-motion` → 0 s.
  4. Thẻ S3 (không ảnh khớp): không ẩn carousel (Câu 6).
  5. (Dời từ T02, 12-10, design-fidelity-qa + code-reviewer, P2) `justify-content: var(--stf-card-content-align,left)` (khối gộp ~:736–740) ghi đè `flex-end` của `.product-card__swatches--image-top-right` (~:572): khi nhiều ô bọc dòng (375), ô căn trái thay vì dồn góc phải. Sửa: chỉ áp `--stf-card-content-align` cho vị trí top/bottom, hoặc đặt luật image-top-right sau khối gộp. Kiểm bằng `tools/qa/product-card-swatch-t02-fid.cjs` (mô phỏng 8 ô).
  6. (Dời từ T02, P2) 375 S4: nhóm ô cách mũi tên carousel prev 5,5 px (còn ~2,5 px sau ring 3 px): khi ẩn carousel sau chọn thì hết; trước chọn giữ nguyên trừ khi người dùng muốn tăng.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Đã chọn S4: carousel `display:none`, ảnh màu 1 opacity 1; hover/focus-within → ảnh 2 opacity 1; 375 `hover:none`: ảnh 1 | computed 1440/375 | design-fidelity-qa | JSON | B1 |
| AC-T04-P1 | P | CLS thẻ = 0 khi chọn/đổi 3 màu và hover (chặn font), 1440/375; transition chỉ `opacity`/`transform`; nếu T04 sửa JS thì `product-card.js` vẫn ≤ 1.280 B gzip (`js-size.cjs`) | mở rộng `product-card-t04-cls.cjs` | perf-auditor | JSON | B4 |
| AC-T04-A1 | A | Sau chọn S4: điểm Tab thẻ ≤ 6 trước chọn, track/mũi tên không nhận Tab sau chọn; axe 0 vi phạm mọi mức (2.4.3, 4.1.2) | Tab thật + axe | a11y-auditor | log, JSON | B3 |
| AC-T04-R1 | R | 0 khai báo lặp `base.css` §7/§8 hay luật hover ảnh phụ có sẵn; 0 `!important`; selector ghi đè carousel ≥ 3 class (PRD-08 T02-LƯU Ý 3); `theme check --path .` 0 error | bảng khai báo → dòng | code-reviewer | bảng | DoD |
**Task xong khi:** như T01. **DoD:** §9 + CSS ≤ 10.650 B. **Lượt:** code-reviewer; design-fidelity-qa (N1); perf-auditor (P1); a11y-auditor (A1). **Đầu ra:** byte CSS cuối, ma trận trạng thái cho T06/T07.

### Task.06 — Perf (cấp block)
File: không (có tối ưu thì nhánh `perf/PRD-08b-product-card-swatch-t06`). So mốc PRD-08 cùng fixture, trung vị 3 lần. N/A/R: không áp dụng. DoD §9. Đầu ra: `docs/reports/product-card-swatch.md`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Tải fixture, chưa tương tác: request ảnh = mốc PRD-08 (29 ±0) + thẻ mới, 0 ảnh từ `<template>`; ảnh LCP không lazy | mở rộng `product-card-t06a-perf.cjs` | perf-auditor | JSON | B1, B4 |
| AC-T06-P2 | P | HTML mỗi thẻ 5 màu tăng ≤ 3 KB gzip (đề xuất, Câu 7); `shopify theme profile` ms Liquid `product-card` tăng ≤ 20% (đề xuất) | `liquid-profile-file.cjs`, gzip HTML | perf-auditor | số | B4 |
| AC-T06-P3 | P | JS theme ≤ 16 KB gzip, `product-card.js` ≤ 1.280 B | `js-size.cjs` | perf-auditor | số | B4 |
Lighthouse trang: mốc template.

### Task.07 — A11y (cấp block)
File: có đổi file, nhánh `a11y/PRD-08b-product-card-swatch-t07`; được sửa `snippets/product-card.liquid` (chỉ luật `.product-card__title` trong `{% stylesheet %}`). S4 kiểm cả trước/sau chọn. LƯU Ý (lead 12-10, dời từ T04-A1, P2): axe fixture 375 báo `target-size` (serious) ở `.product-card__title` thẻ s1, s2 (ngoài S4); target-size tiêu đề đã xử lý bằng fix A (AC-T07-A4); AC-T07-A3 (designer) xác nhận luôn chênh +4/+6 px chiều cao thẻ. AC-T07-A1 trượt 2 lần do artifact đo (header dính, script chèn/gỡ phần tử phụ sau focus): người dùng chốt phương án 1, đo ở vị trí nghỉ (CLAUDE.md §13). N/P: không áp dụng. DoD §9. Đầu ra: báo cáo + kịch bản NVDA/VO.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | S1–S6 × chưa chọn/đã chọn × 1440/375 × Chromium/Firefox: axe 0 vi phạm mọi mức (kể cả minor), đo ở VỊ TRÍ NGHỈ (ô cuộn về giữa viewport, không bị header dính che, phần tử đang focus nằm trong viewport, sau `settle()`); vi phạm "partially obscured" do header dính hoặc do script chèn/gỡ phần tử phụ sau focus là artifact đo, đo lại một lần ở vị trí nghỉ (CLAUDE.md §13); luồng Tab + mũi tên trọn thẻ | `tools/qa/product-card-swatch-t07.cjs` | a11y-auditor | JSON | B3 |
| AC-T07-A2 | A | NVDA/VoiceOver đọc tên nhóm, tên màu, "đã chọn" | người dùng theo kịch bản | người dùng | ghi chú | B3 (CHỜ NGƯỜI) |
| AC-T07-A3 | A | Kiểu đã chọn được designer xác nhận | ảnh so | người dùng | xác nhận (gồm chênh +4/+6 px chiều cao thẻ do fix A) | B3 (CHỜ NGƯỜI, Câu 3) |
| AC-T07-A4 | A | Mọi `a.product-card__title` cao ≥ 24 px (WCAG 2.5.8) ở 1440 và 375; chiều cao thẻ tăng ≤ 6 px so với trước fix | `getBoundingClientRect` trên mọi thẻ fixture S1–S6, 1440/375, so với số đo trước fix; ngưỡng ≥ 24 px, Δ thẻ ≤ 6 px | a11y-auditor | JSON | B3 |
| AC-T07-R1 | R | Fix chỉ trong luật `.product-card__title`: 0 khai báo lặp base.css, 0 `!important`, chỉ token, không thêm `position` lên link, CSS snippet ≤ 10.650 B min, `theme check --path .` 0 error | bảng đối chiếu khai báo với dòng base.css, grep `!important`/`position`, `wc -c` CSS min, `shopify theme check --path .` | code-reviewer (lead cho `theme check`) | bảng, số B, log | DoD tầng |

## 4. Rủi ro và điểm cần người quyết
JS còn ~546 B tới trần 1.280 B (Câu 1, đã nâng); HTML phình do template ảnh (24 thẻ × 5 màu × 2 ảnh srcset), đo ở T06-P2 (Câu 7); gap swatch tăng: kiểm 375 px không tràn (T02-A2).

## 5. Câu hỏi mở: Đã trả lời 2026-12-09 (Biên bản "đồng ý mặc định và nâng trần")
1. Đã trả lời: trần `product-card.js` nâng lên 1.280 B gzip (trước 1.024 B); JS theme vẫn ≤ 16 KB.
2. Mặc định: liquid-builder tìm S1–S6; thiếu → CHƯA KIỂM.
3. Mặc định viền 2 px `--stf-border-bold`; designer xác nhận ở AC-T07-A3 (CHỜ NGƯỜI).
4. Mặc định: hover tắt thì màu in 1 ảnh.
5. Bước ≥ 24 px, giữ cỡ ô (T02, AC-T02-A1).
6. Mặc định: không ảnh khớp thì giữ carousel, vẫn đổi link.
7. Mặc định: HTML +3 KB gzip/thẻ, Liquid +20%, chốt sau đo đầu.
8. Khớp THEO TỪ (T01 LƯU Ý 3, AC-T01-N2b).

## 6. Lịch sử thay đổi
- 2026-12-09: G2a, DỰ THẢO → ĐÃ DUYỆT; trần JS 1.280 B; T02 bước ≥ 24 px; T01 khớp theo từ (AC-T01-N2b); §5 đã trả lời.
- 2026-12-10: trần CSS 10.250 → 10.400 B (Biên bản 12-10, đo T02 10.363 B)
- 2026-12-10: trần CSS 10.400 → 10.650 B (người dùng "A", đo T04 10.616 B)
- 2026-12-10: Task.07: AC-T07-A1 trượt 2 lần do artifact đo, người dùng chốt phương án 1: đo ở vị trí nghỉ (CLAUDE.md §13); thêm AC-T07-A4, AC-T07-R1; T07 có đổi file `snippets/product-card.liquid` (nhánh `a11y/…-t07`); A3 xác nhận chênh +4/+6 px.
- 2026-12-11 (task-planner): thêm §7 FIX-11 (DỰ THẢO) theo Biên bản dòng FIX-11 + plan mục "FIX-11"; Task.01–07 cũ không đổi.

## 7. FIX-11 (2026-12-11): ảnh theo màu tối đa 5 (carousel) + sửa hover
Nguồn: plan Biên bản dòng FIX-11, mục "FIX-11: kiến trúc thay đổi" (F1–F6); chẩn đoán lead (Playwright, Chromium 1440, /collections/all). Nền `dev` @05137d7. Trạng thái: DỰ THẢO.

### 7.0 Tóm tắt
**Đường:** đầy đủ. Trượt 12.2: (1) đổi `product-card.js`; (2) `product-card.liquid` dùng chung (main-collection production); (3) 4 trạng thái (chưa chọn, màu 1–2 ảnh, màu carousel, không khớp); (4) ảnh 1 thẻ hàng đầu là LCP; (5) đọc ảnh/variant động. Gộp 01+02 (+04: trạng thái chỉ là luật ẩn/hiện CSS gắn với lớp gốc mới); T05 N/A (Câu F11-3).
**Rủi ro perf:** (a) CÓ: sửa nằm trong `.product-card__media` cạnh ảnh LCP · (b) không: `product-card.js` Δ ≤ 0 B; thẻ có ≥ 3 ảnh khớp luôn có carousel mặc định (ảnh khớp ⊂ ảnh sản phẩm) nên `carousel-slider.js` đã nạp, 0 script mới · (c) CÓ: chèn/gỡ carousel màu, ẩn carousel gốc · (d) không: không chạm `base.css`/layout/`css-variables` → perf-auditor: **có** (F11.06).
**Ngân sách (đo `dev` @05137d7, 2026-12-11, từ `tools/`):** `product-card.js` **2.147 B min / 888 B gzip** (`node qa/js-size.cjs ../assets/product-card.js`); mục tiêu Δ min ≤ 0 (nhánh quick-view còn 10 B tới trần 2.761 B min); gzip ≤ 1.280. CSS **10.646 / 10.650 B min** (`node qa/css-size.cjs ../snippets/product-card.liquid`): còn 4 B. HTML: +≤ 3 KB raw mỗi màu có carousel (Biên bản).

| Task | Áp dụng | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| F11.01-02 Khung+style (+trạng thái) | có | liquid-builder → css-builder | `snippets/product-card.liquid` | 0,75–1 | `dev` @05137d7 | `fix/PRD-08b-swatch-images-t01-02-frame-style` |
| F11.03 Hành vi | có | js-builder | `assets/product-card.js` | 0,25 | 01-02 | `fix/PRD-08b-swatch-images-t03-behavior` |
| F11.05 i18n | N/A: khóa có sẵn `carousel.slide_label`, nhãn carousel = `product.title` | — | — | 0 | — | — |
| F11.06 Perf | cấp block (a, c) | perf-auditor | — | 0,25 | 03 | — |
| F11.07 A11y | cấp block | a11y-auditor | — | 0,25 | 03 | `a11y/PRD-08b-swatch-images-t07` nếu đổi file |
Ước tính ban đầu, chưa hiệu chỉnh.

| Luật hiện nút action/mũi tên | Được | Mất | Hợp? |
|---|---|---|---|
| A. Chỉ ảnh 2 sang `:has(:focus-visible)`; action/mũi tên giữ `:focus-within` | nút đang có focus luôn hiện (kể cả focus do script trả về sau thao tác chuột, không khớp `:focus-visible`); 0 B CSS | bấm chuột ô màu → nút/mũi tên hiện tới khi focus rời thẻ (không che, không phải lỗi được báo) | có |
| B. Cả hai sang `:has(:focus-visible)` | đồng nhất | nút có focus có thể vô hình (2.4.7); +~25 B CSS (trần còn 4 B) | không |
**Đề xuất: A**; MẤT chấp nhận: nút còn hiện sau khi bấm chuột ô màu, vì a11y đứng trước.

| Kiểm màu 1–2 ảnh / 0 ảnh | Được | Mất |
|---|---|---|
| Mô phỏng DOM (Playwright thay `template.content`) + đọc code nhánh Liquid | kiểm ngay; lỗi hover là CSS, không phụ thuộc dữ liệu | render Liquid 1–2 ảnh chưa thấy thật |
| Chờ người dùng sửa alt | thật | chặn F2 không hạn |
**Đề xuất: mô phỏng**; render thật 1–2/0 ảnh ghi nợ kiểm (đã cho phép cả dự án), trả khi dữ liệu có.

### 7.1 F1–F6 → AC task
| AC block | AC task |
|---|---|
| F1 ≥ 3 ảnh → carousel màu ≤ 5 slide, không còn ảnh/carousel gốc | F11-T0102-N1, F11-T03-N1 |
| F2 hover 1↔2 sau bấm ô màu | F11-T0102-N2, F11-T03-N2 |
| F3 Tab vào thẻ thấy ảnh 2/điều khiển | F11-T0102-A1, F11-T07-A2 |
| F4 axe 0, slide có nhãn, Tab không thừa | F11-T0102-A2, F11-T03-A1, F11-T07-A1, F11-T07-A2 |
| F5 0 ảnh màu tải trước, CLS 0, JS +0 | F11-T0102-P1, F11-T03-P1, F11-T06-P1, F11-T06-P2 |
| F6 hồi quy (1 màu, không swatch, quick view) | F11-T0102-N3, F11-T03-N3 (quick view: nợ, kiểm sau merge PRD-14) |
Lỗ hổng: F6 vế quick view không kiểm được trên `dev` (tham số `quick_view` chỉ có ở nhánh PRD-14).

### 7.2 Thứ tự, fixture, merge
01-02 → 03 → 06 ∥ 07 → merge `dev` TRƯỚC PRD-14. Không phụ thuộc block chưa merge. `feat/PRD-14-quick-view-t03c-modal-only` đã sửa `product-card.liquid` (tham số `quick_view`, nút Choose options) và `product-card.js` (hàm add): FIX-11 KHÔNG chạm vùng action (:440–460) và listener `submit`; merge PRD-14 sau thì git-branch-manager dừng nếu xung đột (§11). Fixture `?view=qa-product-card` (gitignored): S4 = `short-studded-halter-dress`, màu Black 5–6 ảnh khớp (F1); 1–2/0 ảnh: mô phỏng (7.0). Lead chụp baseline (ảnh + outerHTML thẻ S1–S6, 1440/375) trên `dev` TRƯỚC khi giao builder. Mở qua `tools/qa/preview.cjs`, `settle()`; lượt storefront ≤ 2 AC; sau `git switch` chạy `qa/theme-dev-resync.cjs` (§13).

### F11.01-02 — Khung + style (+ trạng thái)
- **Mục tiêu:** template màu ≤ 5 ảnh khớp trong MỘT phần tử gốc; ≥ 3 ảnh → carousel như thẻ; sửa hover ảnh 2. **Agent:** liquid-builder (Liquid) rồi css-builder (`{% stylesheet %}`) · 0,75–1.
- **Đầu vào:** plan FIX-11; `product-card.liquid:168–275` (lọc), `:353–390` (carousel mặc định), `:886–940` (CSS).
- **Làm:** ngắt ở 5 (giữ 1 khi `has_secondary == false`, Câu F11-1); bọc template trong `.product-card__swatch-media` (ghi hợp đồng vào `{% doc %}`); ≥ 3: `render 'carousel'` id `product-card-carousel-<card_uid>-<n>`, cùng tham số carousel mặc định; CSS: ảnh 2 theo `:has(:focus-visible)`, luật ẩn ~915 chỉ trúng ảnh/carousel GỐC, action/mũi tên giữ `:focus-within` (7.0 A).
- **KHÔNG làm:** `product-card.js`; `carousel.liquid`, `carousel-slider.js`; vùng action :440–460; setting/file mới.
- **File được phép sửa:** `snippets/product-card.liquid`, `docs/plans/product-card-swatch.md`, `docs/tasks/product-card-swatch.md`.
- **LƯU Ý:**
  1. Không lồng `<template>` slide 3..5 trong template màu: `fillSlides` đặt `data-slides-ready` ngay pointerenter, TRƯỚC khi chọn màu → template lồng không bao giờ được điền (slide rỗng) (`product-card.js:12–20`). Ảnh trong để `lazy`, `sizes` = `card_sizes`.
  2. Luật :915 hiện ẩn MỌI `.product-card__carousel` và `.product-card__image:not(--swatch)` → carousel màu (dùng lại class để hưởng CSS :848–887) sẽ bị `display:none`; neo luật vào con trực tiếp của `.product-card__media`.
  3. CSS còn 4 B: bù byte, ví dụ luật `(hover: none)` :932 có thể thừa khi ảnh 2 không theo `:focus-within` nữa (xác nhận ở 375 cảm ứng trước khi gỡ); vẫn vượt → báo lead (Câu F11-4), không tự nới.
  4. §0.5 luật 4/5: không chép đoạn slide :354–371; dựng danh sách chỉ số ảnh rồi dùng MỘT đoạn tạo slide chung (HTML carousel mặc định giữ nguyên, F6); tách "lọc chỉ số" khỏi "in template" để lồng ≤ 3 cấp.
  5. Không in thêm `<script>` ngoài template (7.0 b); nhãn carousel màu = `product.title` (không rỗng, impact-map carousel), `count` = số ảnh khớp; ảnh LCP (`card_main_images`) không đổi.
- **AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-F11-T0102-N1 | N | Template Black của S4 có đúng 1 con gốc `.product-card__swatch-media` chứa `carousel-slider` 5 slide, mỗi slide 1 `<img>` trực tiếp, 0 `template` lồng; 0 id trùng trong trang (S1/S6 cùng sản phẩm) | Playwright 1440 đọc `template.content`; đếm; quét id trùng = 0 | functional-qa | JSON | F1 |
| AC-F11-T0102-N2 | N | Cho trước thẻ S4 có ảnh 2 mô phỏng (chèn bản sao `.product-card__image--secondary` vào media), Khi bấm chuột ô màu rồi đưa chuột ra/vào thẻ ×3, Thì opacity ảnh 2 = 0 khi ngoài, 1 khi hover | Chromium + Firefox 1440, `settle()` mỗi bước | functional-qa | JSON opacity | F2 |
| AC-F11-T0102-N3 | N | Thẻ S1–S6 + 4 thẻ đầu lưới trên chưa tương tác và hover không đổi so baseline `dev` | ảnh chụp 1440/375 so baseline, lệch ≤ 0,5% pixel mỗi thẻ; outerHTML ngoài `template[data-swatch-images]` giống hệt | design-fidelity-qa | ảnh + diff | F6 |
| AC-F11-T0102-P1 | P | CSS ≤ 10.650 B min; ảnh trong template `loading="lazy"` + `sizes` = `card_sizes`; `card_main_images` không đổi; HTML thẻ S4 Δ ≤ 3 KB raw mỗi màu có carousel | `css-size.cjs`; grep; `git diff`; `curl` trang fixture đo thẻ S4 so baseline | code-reviewer | số B, file:dòng | F5 |
| AC-F11-T0102-A1 | A | Tab (bàn phím) tới ô màu thẻ có ảnh 2 → ảnh 2 opacity 1, action/mũi tên opacity 1 (2.4.7) | Chromium + Firefox 1440, `settle()` | a11y-auditor | JSON | F3 |
| AC-F11-T0102-A2 | A | Slide carousel màu có `aria-label` "i of N" với N = số slide thật; root `role="group"`; track có tên = tiêu đề (1.3.1, 4.1.2) | đọc Liquid + `template.content` | code-reviewer | file:dòng | F4 |
| AC-F11-T0102-R1 | R | 0 khai báo lặp base.css §7/§8 hoặc `carousel.liquid` (tầng 3) trừ có chú thích; 0 `!important`; diff chỉ file danh sách, 0 dòng trong :440–460; `theme check --path .` 0 error, log theme dev 0 Failed. Schema/preset/setting: N/A (snippet không có schema) | bảng khai báo ↔ dòng base.css; grep; `git diff --stat`; log | code-reviewer | bảng, log | DoD |
| AC-F11-T0102-R2 | R | §0.5 luật 1–5 không còn P1 (0 bản sao markup slide, lồng ≤ 3 cấp, hợp đồng `.product-card__swatch-media` ghi trong `{% doc %}`) | bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md §9) đạt, cổng của lead qua. **Lượt kiểm:** code-reviewer; functional-qa (N1, N2); design-fidelity-qa (N3); a11y-auditor (A1). **Bàn giao:** class `.product-card__swatch-media`, id carousel màu, byte CSS mới, luật :915 mới.

### F11.03 — Hành vi
- **Mục tiêu:** listener `change` gỡ/chèn một `.product-card__swatch-media`; Δ min ≤ 0. **Agent:** js-builder · 0,25.
- **Đầu vào:** bàn giao F11.01-02; `product-card.js:25–41`.
- **Làm:** đổi selector gỡ `.product-card__image--swatch` sang phần tử gốc mới; giữ cờ `data-swatch-selected`, đổi link; không listener mới.
- **KHÔNG làm:** `submit`/quick add, `fillSlides` (xung đột PRD-14); Liquid/CSS.
- **File được phép sửa:** `assets/product-card.js`.
- **LƯU Ý:** 1. Gỡ bằng `remove()` để `carousel-slider` tự dọn (`disconnectedCallback`, `carousel-slider.js:65`); đổi màu lặp không cộng dồn wrapper. 2. Không truy vấn `carousel__*` (§0.5 luật 3). 3. Δ min ≤ 0: tên class mới không dài hơn chuỗi cũ.
- **AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-F11-T03-N1 | N | Chọn Black S4 → 1 `.product-card__swatch-media`, carousel màu `:defined`, 5 slide; Next ×4 tới slide 5; vuốt (375) đổi slide; ảnh/carousel gốc `display:none`; link `?variant=` | Playwright 1440 chuột + 375 `hasTouch`, `settle()` | functional-qa | JSON | F1 |
| AC-F11-T03-N2 | N | Mô phỏng màu 2 ảnh (thay `template.content` màu thứ 2 S4 bằng wrapper 2 ảnh) → bấm chuột, ra/vào ×3: ảnh 2 opacity 0↔1; màu 0 khớp: 0 wrapper, ảnh gốc hiện, 0 lỗi console | Chromium + Firefox 1440 | functional-qa | JSON | F2, B2 |
| AC-F11-T03-N3 | N | Đổi màu luân phiên ×10 trên S4: ≤ 1 wrapper, ≤ 2 `carousel-slider` trong thẻ, 0 lỗi console; thẻ 1 màu, không swatch, quick add (`add`) như baseline | Playwright 1440; quick add theo kịch bản `product-card-t03.cjs` | functional-qa | JSON | F6 |
| AC-F11-T03-P1 | P | `product-card.js` min ≤ 2.147 B, gzip ≤ 1.280 B; số `addEventListener` = 4 | `node qa/js-size.cjs ../assets/product-card.js`; grep | code-reviewer | số B | F5 |
| AC-F11-T03-A1 | A | Bàn phím: mũi tên chọn Black → focus vẫn ở radio; Tab kế vào track carousel màu, không vào phần tử ẩn (2.1.1, 2.4.3) | Chromium + Firefox 1440 | a11y-auditor | Tab log | F4 |
| AC-F11-T03-R1 | R | Diff chỉ `assets/product-card.js` :25–41; 0 style inline, 0 dựng chuỗi markup; §0.5 luật 1–5 không P1 | `git diff`; bảng §0.5 | code-reviewer | bảng | DoD |

**Task xong khi:** như F11.01-02. **Lượt kiểm:** code-reviewer; functional-qa (N1+N2, rồi N3); a11y-auditor (A1). **Bàn giao:** số byte JS cho PRD-14.

### F11.06 — Perf (cấp block, perf-auditor)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-F11-T06-P1 | P | Trước khi chọn: 0 request ảnh có src trong `template[data-swatch-images]` sau tải + cuộn qua mọi thẻ + hover S4 | `/collections/all` và fixture, 1440/375 | perf-auditor | log request | F5 |
| AC-F11-T06-P2 | P | CLS phần thẻ = 0 khi chọn/đổi màu ×3 (tách `hadRecentInput`, chặn font); phần tử LCP `/collections/all` không lazy, giống baseline | `node qa/product-card-swatch-t04-cls.cjs <out> s4`; Lighthouse LCP element | perf-auditor | JSON | F5 |

### F11.07 — A11y (cấp block, a11y-auditor)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-F11-T07-A1 | A | axe 0 vi phạm mọi mức trên S4 sau chọn Black, 1440/375 + forced-colors, vị trí nghỉ | axe giới hạn thẻ, `settle()` (§13) | a11y-auditor | JSON | F4 |
| AC-F11-T07-A2 | A | Sau chọn Black: ≤ 6 điểm Tab/thẻ, 0 phần tử ẩn nhận focus, mỗi phần tử focus nhìn thấy (2.4.7, 2.4.11) | Tab log Chromium + Firefox 1440 | a11y-auditor | log + ảnh | F3, F4 |
NVDA/VoiceOver đọc "slide i of N" carousel màu: thêm vào kịch bản CHỜ NGƯỜI có sẵn.

### 7.3 Rủi ro và câu hỏi mở
- Rủi ro: CSS còn 4 B; xung đột merge PRD-14 (7.2); plan §1 AC-B1 và Biên bản "ẩn mũi tên carousel" đã bị dòng FIX-11 thay: lead nên ghi chú ở plan §1.
1. F11-1 (người dùng): tắt `card_secondary_image_hover` thì màu chỉ 1 ảnh dù khớp ≥ 3 (theo plan). Được: đúng ý "tắt ảnh 2"; Mất: thẻ vẫn có carousel gốc nhưng màu chỉ 1 ảnh. Mặc định: theo plan.
2. F11-2 (người dùng): render thật màu 1–2/0 ảnh. Mặc định: nợ kiểm tới khi sửa alt trong admin.
3. F11-3 (lead): nhãn carousel màu = `product.title` (0 khóa mới, T05 N/A) hay "tiêu đề – màu" (khóa mới, thêm T05). Mặc định: `product.title`.
4. F11-4 (người dùng): CSS vượt 10.650 sau khi bù. Mặc định: báo con số, chốt theo §14 (≤ 20%).
5. F11-5 (lead): F6 vế quick view. Mặc định: nợ kiểm, chạy lại AC-F11-T03-N3 sau merge PRD-14.
