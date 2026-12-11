# product-card-hover — kế hoạch task (PRD-08c, mã tạm)
Nguồn: `docs/specs/product-card-hover.md`, `docs/plans/product-card-hover.md` (chốt 2026-12-11 "A + 3 mặc định"). 2026-12-11, task-planner. Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-11).

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) JS `product-card.js`; (2) sửa 2 file dùng chung R2; (3) > 3 trạng thái (vùng, lưới, đang thêm, lỗi, hết size, hết hàng); (4) ảnh 1 có thể LCP; (5) biến thể/tồn kho theo thẻ.
**Rủi ro perf:** (a) CÓ: ảnh 1 thẻ đầu là LCP collection (spec §9.1) · (b) CÓ: `product-card.js` nạp lúc tải · (c) CÓ: hover vùng, hiện icon/lưới, đang thêm, lỗi · (d) KHÔNG: thẻ chỉ ở trang có lưới, không chạm base.css/layout/css-variables → perf-auditor: **có** (T03-P2, T04-P1, T06).
**Tách:** 01 → 01a (vùng ảnh, icon) / 01b (lưới, swatch); 02 → 02a / 02b cùng ranh giới. Được: mỗi task ≤ 1 ngày; mất: +2 nhánh.
**Kích hoạt phương án B** (lưới vào `<template>`, Biên bản): (i) AC-T06-P1 trượt (trung vị Perf mobile nhánh thấp hơn `dev` > 2 điểm VÀ Mann–Whitney p < 0,05), hoặc (ii) AC-T01b-P1 đo > +15 node/thẻ có lưới. Khi đó lead báo người dùng một câu; task-planner thêm Task.08-B (liquid-builder lưới → `<template>`; js-builder nạp theo ý định + IntersectionObserver cảm ứng, trần JS thêm 0,5 KB); không làm lại phần khác.

| Task | Agent | Ước tính | Phụ thuộc | Nhánh `feat/PRD-08c-product-card-hover-…` |
|---|---|---|---|---|
| 01a Vùng ảnh, icon | liquid-builder | 0,75 | `dev` @9bfb29d | `t01a-frame` |
| 01b Lưới size, swatch | liquid-builder | 1 | 01a | `t01b-frame-sizes` |
| 02a Style vùng, icon | css-builder | 0,75 | 01b | `t02a-style-media` |
| 02b Style lưới | css-builder | 0,75 | 02a | `t02b-style-sizes` |
| 03 Hành vi | js-builder | 1 | 02b | `t03-behavior` |
| 04 Trạng thái | js → css-builder | 0,75 | 03 | `t04-states` |
| 05 i18n | liquid-builder | 0,25 | 04 | `t05-i18n` |
| 06 Perf (a, b, c) | perf-auditor | 0,5 | 05 | `perf/PRD-08c-product-card-hover-t06` nếu đổi file |
| 07 A11y | a11y-auditor | 0,5 | 05 | `a11y/PRD-08c-product-card-hover-t07` nếu đổi file |
Tổng 6–7 ngày (ước tính ban đầu, chưa hiệu chỉnh).

## 1. AC block → AC task
| AC block | AC task |
|---|---|
| C1 | T01a-N1, T02a-N1, T03-N1 |
| C2 | T01a-N2, T01b-N1, T02a-N2, T02b-N2, T03-N2 |
| C3 | T01b-N2, T03-N3, T04-N1, T04-N2 |
| C4 | T01a-P1, T01b-P1, T02a-P1, T03-P1, T03-P2, T04-P1, T06-P1, T06-P2 |
| C5 | T01a-A1, T01b-A1, T02a-A1, T02b-A1, T04-A1, T05-A1, T07-A1, T07-A2 |
| C6 | T01a-N3, T03-N4 |
| Hồi quy (kế hoạch §10) | T01b-N3, T02b-N1, T03-N2 |
Lỗ hổng: C6 bật/tắt setting thật chỉ qua editor → nợ mốc template (§5 câu 2).

## 2. Thứ tự và phụ thuộc
Tuần tự; 06 ∥ 07. Không cần block chưa merge. Không chạm file "Không động" kế hoạch §2.
**Fixture** `templates/index.qa-product-card-hover.json` (gitignored), `?view=qa-product-card-hover`, tổ hợp kế hoạch §11. Quick view, cart drawer kiểm trên `/collections/all`. Dữ liệu thiếu (size hết, > 10 size, hết toàn bộ): mô phỏng DOM + đọc nhánh Liquid; phần thật là nợ kiểm (quyền cả dự án).
**Mọi lượt kiểm storefront:** CLAUDE §13: ≤ 2 AC hoặc 1 trình duyệt/lượt, `preview.cjs`, env `STORE_PASSWORD`, `settle()` trước axe/đo; sau `git switch` chạy `theme-dev-resync.cjs`.

## 3. Chi tiết từng task
**Mọi task:** xong khi mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9 + kế hoạch §8–9) đạt, cổng lead qua. Lượt kiểm = cột Người kiểm. Cột CM = AC block/DoD được chứng minh.

### Task.01a — Khung vùng ảnh + icon
- **Mục tiêu:** vùng ảnh ≤ 5, icon quick view / "+", bỏ carousel và nút chữ. liquid-builder · 0,75. **Đầu vào:** kế hoạch §0, §5; `product-card.liquid:46–57, 357–466`.
- **Làm:** `a.product-card__zone` × n, ảnh 2..n trong `<template>` (kế hoạch §5); bỏ `render 'carousel'` và nút chữ; `a[data-quick-view]` (khi `quick_view`), "+" trong `form[data-product-card-form]`; cập nhật `needs_card_js`, `{% doc %}`; fixture + khóa `t` tối thiểu.
- **KHÔNG làm:** lưới, swatch (01b), CSS, JS.
- **File được phép sửa:** `snippets/product-card.liquid` (ngoài `{% stylesheet %}`), `sections/main-collection.liquid` (chỉ nếu tham số render đổi), `locales/en.default.json`, `templates/index.qa-product-card-hover.json` (gitignored, không stage), `docs/specs/product-card-hover.md`, `docs/plans/product-card-hover.md`, `docs/tasks/product-card-hover.md`.
- **LƯU Ý:** (1) TRƯỚC khi sửa chạy `product-card-swatch-fix11-baseline.cjs` trên `dev` lưu mốc (dùng ở T01b-N3, T02b-N1). (2) Ảnh 1 giữ `loading`/`fetchpriority` theo tham số (CLAUDE §7); ảnh 2..n `lazy`, đủ `width`/`height`/`sizes`/`widths`. (3) `card_secondary_image_hover` chỉ tác dụng khi `card_image_hover_zones` tắt (Biên bản mặc định 3). (4) Giữa T01a–T03 hover chưa đổi ảnh, CSS carousel cũ còn (T02a dọn): chấp nhận.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T01a-N1 | N | Fixture: thẻ n ảnh (2..5) có n `.product-card__zone` href sản phẩm, ảnh 2..n chỉ trong `<template>`; 1 ảnh → 0 vùng; > 5 ảnh → 5; 0 `.carousel` | `preview.cjs` + đếm selector | code-reviewer | HTML, số | C1 |
| AC-T01a-N2 | N | 1 biến thể → 1 "+" trong form `/cart/add` có `[name=id]`; khi `quick_view` mỗi thẻ 1 `a[data-quick-view]`; 0 nút chữ cũ | đếm selector | code-reviewer | HTML | C2 |
| AC-T01a-N3 | N | `card_image_hover_zones`/`card_quick_add_show`/`card_quick_view_show` false → 0 vùng / 0 "+" / 0 icon | đọc nhánh `if` | code-reviewer | file:dòng | C6 |
| AC-T01a-P1 | P | `/collections/all`: thẻ không còn `render 'carousel'` nên không nạp `carousel-slider.js` (nếu trang vẫn nạp do `sections/announcement-bar.liquid` thì ghi nguồn, không tính trượt); mỗi thẻ 1 `img` ngoài `<template>`; 0 `<script>` mới | curl + grep | code-reviewer | số | C4 |
| AC-T01a-A1 | A | Vùng `aria-hidden="true"` + `tabindex="-1"`; icon có tên `t` chứa tên sản phẩm (4.1.2); 0 id trùng | HTML | code-reviewer | log | C5 |
| AC-T01a-R1 | R | Diff ⊆ danh sách; 0 setting mới, không chạm schema (preset trùng default: N/A); theme check 0 error; `validate_theme` sạch; theme dev upload 0 "Failed", 200 | lệnh, `git diff --stat` | code-reviewer | log | DoD |
| AC-T01a-R2 | R | Code sạch §0.5 luật 1–5: 0 P1 (lồng ≤ 3 cấp; 0 code chết carousel) | bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD |
**Đầu ra:** `product-card__zone`, `__zone-image`, `__icon--quick-view`, `__icon--add`, `data-product-card-form`; mốc FIX-11.

### Task.01b — Khung lưới size + swatch template
- **Mục tiêu:** lưới size là form thật; template swatch mang ảnh ≤ 5 + lưới của màu. liquid-builder · 1. **Đầu vào:** T01a; kế hoạch §5; spec §1.1 mục 4, 7.
- **Làm:** `form.product-card__sizes` > `fieldset` > `legend.visually-hidden` + `button[name=id][value]` × ≤ 10 (thay "+"); hết size `disabled` + `--sold-out`; > 10 / không Size → không lưới; hết toàn bộ → không "+"/lưới, giữ badge; `role=status` dùng cho lưới.
- **KHÔNG làm:** CSS, JS, đổi hợp đồng `data-swatch-*` PRD-08b.
- **File được phép sửa:** `snippets/product-card.liquid` (ngoài `{% stylesheet %}`), `snippets/product-card-sizes.liquid` (mới 12-11, chưa có `{% stylesheet %}`), `locales/en.default.json`.
- **LƯU Ý:** (1) "Size" = `option.name | downcase == 'size'` (Liquid không ngoặc). (2) `product_option_value.variant` = biến thể ghép lựa chọn HIỆN TẠI của option khác; `.available` tính top-down theo thứ tự option (Shopify docs "Support high-variant products", tra 2026-12-11) → hết hàng theo `variant.available`; `variant` nil → bỏ ô. (3) Lưới màu khác (swatch) phải lọc `product.variants` (cắt 250, CLAUDE §7) → §5 câu 3. (4) Id theo `card_uid` (24 thẻ/trang).
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T01b-N1 | N | 2–10 size → 1 lưới, 0 "+"; > 10 size hoặc không Size → 0 lưới, 0 "+", còn icon quick view; ca thiếu dữ liệu: đọc nhánh + nợ | đếm selector | code-reviewer | HTML, file:dòng | C2 |
| AC-T01b-N2 | N | Màu+size: `value` mỗi ô = biến thể (màu đầu còn hàng, size) khớp `/products/<h>.js`; size hết `disabled`; JS tắt: bấm ô → `/cart.js` có đúng biến thể | Playwright `javaScriptEnabled:false` | functional-qa | log | C3 |
| AC-T01b-N3 | N | Hồi quy: outerHTML vùng thông tin, badge, fieldset swatch (S1–S6 + 4 thẻ đầu) khác mốc 0 byte, trừ template swatch | `fix11-baseline.cjs` so mốc | code-reviewer | diff | Hồi quy |
| AC-T01b-P1 | P | DOM ngoài `<template>` thẻ có lưới ≤ +15 node so `dev` cùng sản phẩm (đề xuất, chốt sau lần đo đầu); vượt → báo lead (B) | `querySelectorAll('*')` theo thẻ | code-reviewer | số | C4 |
| AC-T01b-A1 | A | `fieldset`+`legend`; ô là `<button>` tên kiểu "Size: M, add to cart" qua `t`; ô hết có chữ cho trình đọc (1.3.1, 4.1.2); 0 id trùng | HTML | code-reviewer | log | C5 |
| AC-T01b-R1 | R | Diff ⊆ 2 file; vòng `product.variants` chỉ ở nhánh §5 câu 3; theme check 0 error; `validate_theme` sạch | grep, lệnh | code-reviewer | log | DoD |
| AC-T01b-R2 | R | Code sạch §0.5: 0 P1 (markup lưới không lặp giữa lưới chính và template swatch) | bảng | code-reviewer | bảng | DoD |
**Đầu ra:** `product-card__sizes`, `__size`, `__size--sold-out`; template swatch mới.

### Task.02a — Style vùng, vạch, icon
- **Mục tiêu:** CSS tầng 3 vùng/vạch/icon cho hover, Tab, cảm ứng; dọn CSS carousel/nút cũ. css-builder · 0,75. **Đầu vào:** T01a; kế hoạch §6; spec §2.2, §5.
- **Làm:** vùng 1/n, `:has(:hover)` trong `@media (hover: hover)`; vạch 1px; icon `--stf-size-36`, inset `--stf-space-12`, gap `--stf-space-8`, hiện bằng `opacity`/`transform` khi `:hover`/`:focus-within`; `(hover: none)` luôn hiện, 0 vùng.
- **KHÔNG làm:** lưới (02b), trạng thái (04), markup.
- **File được phép sửa:** `snippets/product-card.liquid` (`{% stylesheet %}`), `docs/foundation-requests.md` (chỉ khi thiếu token, kế hoạch §6).
- **LƯU Ý:** (1) Thời lượng/easing: `--stf-duration-base`/`--stf-ease-out` có sẵn (FR-TOKENS); màu chỉ qua scheme (Biên bản mặc định 2). (2) Kiểm ảnh vùng bằng cách chèn nội dung `<template>` qua DOM (JS ở T03). (3) RTL chưa quyết (spec Q19): dùng thuộc tính logical.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T02a-N1 | N | 1440 chuột, thẻ 5 ảnh: hover vùng i → ảnh i, vạch dưới vùng i; so A02a/A02c 0 lệch P0/P1; thẻ 1 ảnh 0 vạch | `mouse.move` + `settle()` | design-fidelity-qa | ảnh, bảng | C1 |
| AC-T02a-N2 | N | Hover/Tab vào thẻ → icon opacity 1; 375 `hasTouch` (`hover: none`) → icon luôn hiện, vùng 0 px | computed | design-fidelity-qa | bảng | C2 |
| AC-T02a-P1 | P | CSS min ≤ 13.150 B sau 02a+02b (10.646 + 2,5 KB; trần ước tính, chốt sau lần đo đầu); 0 transition/animation thuộc tính layout | `css-size.cjs` + grep | code-reviewer | byte | C4 |
| AC-T02a-A1 | A | Viền icon ≥ 3:1 trên ảnh sáng (232) và tối (63,50,46) (1.4.11); focus 2px ≥ 3:1, không bị che (2.4.7, 2.4.11); icon ≥ 24×24 (2.5.8); reduced-motion 0 transition > 0,01 s | công thức + computed | a11y-auditor | bảng | C5 |
| AC-T02a-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (§7 Reset, §8 Kiểu chữ) hoặc tầng 3 được render, trừ có chú thích; 0 hard-code; 0 selector `.carousel`/nút cũ | bảng ↔ dòng base.css; grep | code-reviewer | bảng | DoD |
| AC-T02a-R2 | R | Code sạch §0.5: 0 P1; diff chỉ stylesheet (+FR) | bảng, `git diff` | code-reviewer | bảng | DoD |
**Đầu ra:** selector hiện icon, byte CSS.

### Task.02b — Style lưới size
- **Mục tiêu:** ô 24 px, ≤ 2 dòng, hover đảo màu, hết size gạch. css-builder · 0,75. **Đầu vào:** T01b, T02a; spec §2.3.
- **Làm:** lưới đáy ảnh rộng đủ, gap `--stf-space-4`, ≤ 5 cột (spec Q3 mặc định); ô `--stf-size-24`, chữ preset; hover đảo scheme `card_quick_add_color_scheme`; `--sold-out` gạch ngang; forced-colors.
- **KHÔNG làm:** 3 chấm (04), markup. **File được phép sửa:** `snippets/product-card-sizes.liquid` (`{% stylesheet %}`, CSS lưới), `snippets/product-card.liquid` (`{% stylesheet %}`, chỉ dọn/định vị `.product-card__action`).
- **LƯU Ý:** (1) Không trạng thái "đã chọn" (Biên bản mặc định 1). (2) Giữ viền 1px khi hover để không chỉ dựa màu nền (spec §8). (3) Size dài ("One size", spec Q3): không vỡ ô; MĐ ellipsis, tên đủ ở nhãn truy cập.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T02b-N1 | N | So A02b/A02e (1440) 0 lệch P0/P1; nghỉ: khác mốc FIX-11 ≤ 1% pixel ngoài vùng ảnh | ảnh + `fix11-baseline.cjs` | design-fidelity-qa | ảnh, bảng | C2, Hồi quy |
| AC-T02b-N2 | N | 10 size → đúng 2 dòng; 375 lưới không tràn ngang thẻ | computed rect | design-fidelity-qa | bảng | C2 |
| AC-T02b-A1 | A | Chữ ô ≥ 4.5:1 nghỉ + hover (1.4.3); viền ô ≥ 3:1 trên ảnh sáng/tối (1.4.11); ô ≥ 24×24 (2.5.8); forced-colors thấy ô/disabled/focus; axe 0 mọi mức 375/1440 (nghỉ, hover, Tab) | công thức, axe + `settle()` | a11y-auditor | bảng, JSON | C5 |
| AC-T02b-R1 | R | Lặp tầng thấp: 0 (base.css §7, §8, tầng 3); 0 hard-code; CSS trong trần T02a-P1 | bảng, `css-size.cjs` | code-reviewer | bảng, byte | DoD, C4 |
| AC-T02b-R2 | R | Code sạch §0.5: 0 P1; diff chỉ stylesheet | bảng, `git diff` | code-reviewer | bảng | DoD |
**Đầu ra:** class trạng thái ô, byte còn lại cho 04.

### Task.03 — Hành vi
- **Mục tiêu:** nạp ảnh vùng theo ý định, lưới thêm giỏ, đổi màu thay lưới. js-builder · 1. **Đầu vào:** T02b; kế hoạch §7; `product-card.js:34–80`.
- **Làm:** `fillSlides` → `.product-card__zone-image > template` (bỏ phần carousel); submit lưới/"+" → `productCardQuickAdd.add`, opener = `event.submitter`; `change` swatch → lưới của màu; không JS: submit thường.
- **KHÔNG làm:** đang thêm/lỗi (04), `quick-view.js`, `cart-drawer*.js`. **File được phép sửa:** `assets/product-card.js`.
- **LƯU Ý:** (1) Chỉ nạp ảnh khi `pointerType === 'mouse'` (§5 câu 4). (2) Mỗi thẻ nạp một lần; chịu 24 thẻ + editor nạp lại section. (3) `FormData(form, submitter)` để gửi đúng ô. (4) Không truy vấn class nội bộ cart-drawer (§0.5.3).
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | 1440: hover thẻ 5 ảnh → 4 ảnh chèn, vùng 3 hiện ảnh 3; hover lại 0 chèn thêm; bấm vùng → trang sản phẩm | Playwright | functional-qa | log | C1 |
| AC-T03-N2 | N | `/collections/all`: icon mở quick view PRD-14; "+" → cart drawer mở; `/cart` có dòng đã thêm | Playwright, giỏ seed | functional-qa | log, ảnh | C2, Hồi quy |
| AC-T03-N3 | N | Bấm ô M → 1 POST `add.js` đúng biến thể, drawer mở; chọn màu 2 → lưới màu 2, bấm ô → biến thể màu 2 | Playwright | functional-qa | log | C3 |
| AC-T03-N4 | N | Gỡ vùng/icon/lưới khỏi DOM (mô phỏng setting tắt): hover, Tab, submit → 0 lỗi console | Playwright | functional-qa | log | C6 |
| AC-T03-P1 | P | `product-card.js` ≤ 3.151 B min (dev 2.751 + 0,4 KB) | `js-size.cjs` | code-reviewer | byte | C4 |
| AC-T03-P2 | P | 375 + 1440: 0 request ảnh 2..5 tới load + 2 s; Tab qua 6 thẻ: 0; hover 1 thẻ ≤ n−1; 0 long task > 50 ms do listener (CPU ×1; CPU ×4 đo lại ở T06 — xem AC-T06-P3) | `img-requests.cjs` + PerformanceObserver | perf-auditor | JSON | C4 |
| AC-T03-R1 | R | Diff ⊆ 1 file; `shopify:section:load` ×3 không nhân listener; không đọc-ghi layout xen kẽ | CDP `getEventListeners`, đọc | code-reviewer | log | DoD |
| AC-T03-R2 | R | Code sạch §0.5: 0 P1 (0 bản sao luồng thêm giỏ; hàm ≤ ~40 dòng) | bảng | code-reviewer | bảng | DoD |
**Đầu ra:** điểm đầu/cuối thêm giỏ cho 04.

### Task.04 — Trạng thái
- **Mục tiêu:** đang thêm (3 chấm), thành công, lỗi, không xê dịch. js-builder → css-builder, cùng nhánh · 0,75. **Đầu vào:** T03; Biên bản mặc định 1.
- **Làm:** ô `data-loading` + `aria-disabled`; thành công: chữ size + drawer; lỗi: `role=status` (chữ từ `data-*` sẵn có); 3 chấm keyframes `transform`, reduced-motion đứng yên.
- **KHÔNG làm:** markup; đổi luồng T03. **File được phép sửa:** `assets/product-card.js`, `snippets/product-card.liquid` (`{% stylesheet %}`), `snippets/product-card-sizes.liquid` (`{% stylesheet %}`).
- **LƯU Ý:** (1) `aria-disabled` (không `disabled`) để giữ focus. (2) Dòng lỗi phủ tuyệt đối, không đẩy vùng thông tin. (3) Chu kỳ 3 chấm chưa có (spec Q5): token thời lượng có sẵn.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Trễ 2 s: ô có 3 chấm, ô khác giữ chữ, bấm 3 lần = 1 POST; xong → chữ size + drawer | `page.route` | functional-qa | log, ảnh | C3 |
| AC-T04-N2 | N | 422 giả: status có lỗi, ô bấm lại được | `page.route` | functional-qa | log | C3 |
| AC-T04-P1 | P | CLS = 0: hover 6 thẻ, thêm ×3, lỗi ×1, 1440/375, chặn font | mẫu `product-card-t04-cls.cjs` | perf-auditor | JSON | C4 |
| AC-T04-A1 | A | Status đọc đang thêm/lỗi (4.1.3); reduced-motion 0 animation > 0,01 s; axe 0 mọi mức 375/1440 ở đang thêm, lỗi | MutationObserver, axe + `settle()` | a11y-auditor | JSON | C5 |
| AC-T04-R1 | R | Lặp tầng thấp: 0; CSS ≤ 13.600 B (nới 12-11), JS ≤ 3.300 B min (nới 12-11, người dùng ok); 0 chuỗi hiển thị cứng trong JS | bảng, `css-size`/`js-size.cjs`, grep | code-reviewer | bảng, byte | DoD, C4 |
| AC-T04-R2 | R | Code sạch §0.5: 0 P1 (trạng thái qua `data-*`/`aria-*`, 0 style inline); diff ⊆ 3 file | bảng, `git diff` | code-reviewer | bảng | DoD |

### Task.05 — i18n
- **Mục tiêu:** đủ khóa, bỏ khóa nút chữ không dùng, dọn nợ P2 đã dời (b/e/j/p/q/t) mà không đổi HTML ngoài (p)(q). liquid-builder rồi css-builder, cùng nhánh · 0,5.
- **KHÔNG làm:** JS, `assets/base.css`, `locales/en.default.schema.json`, locale ngôn ngữ khác. **File được phép sửa:** `locales/en.default.json`, `snippets/product-card.liquid`, `snippets/product-card-sizes.liquid`.
- **LƯU Ý:** (1) KHÔNG xóa `product_card.adding/added/add_error` (quick view dùng, impact-map); Grep toàn repo trước khi xóa khóa. (2) Chỉ locale `en`. (3) (b)(e) Xóa `product_card.add_to_cart`, `choose_options`, `choose_options_named` khỏi `locales/en.default.json` (lead grep snippets/sections/blocks/assets: 0 nơi dùng; builder grep TOÀN repo kể cả layout/templates/config trước khi xóa); GIỮ `product_card.sold_out` (badge, `product-card.liquid:357`). (4) (j) Chú thích `product-card.liquid` ~dòng 258 → "Jobs for colors with no map entries render nothing and are skipped below."; (t) `product-card.liquid` ~dòng 51–66: hằng `max_zones` thay số 5/2 lặp, mảng class swatch dựng bằng literal thay 5 lần append; HTML ra giữ nguyên byte. (5) (p) `product-card-sizes.liquid`: `{% doc %}` ghi màu phụ thuộc tổ tiên `color-*` (`.product-card__action`); thêm class `body-xs` (`assets/base.css:687`) cho ô size; SAU ĐÓ css-builder bỏ 2 dòng `font-size: var(--stf-fs-xs); line-height: var(--stf-lh-xs);` trong `{% stylesheet %}` (~dòng 54–55), giữ `text-transform: uppercase`. body-xs thêm font-family/weight/`--stf-ls-text-body-xs`: đo computed (AC-T05-A2). (6) (q) Gỡ class `color-{{ quick_add_scheme }}` thừa trên nút "+" (`product-card.liquid` ~dòng 450); kế thừa từ `.product-card__action`, computed color/background nút "+" phải giữ nguyên.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Thiếu khóa 0; mỗi khóa `product_card.*` có ≥ 1 nơi dùng | đối chiếu + grep | code-reviewer | log | DoD |
| AC-T05-A1 | A | Chuỗi 1,5× và size "Extra large" ở 320: 0 cuộn ngang (1.4.10) | DOM tạm | a11y-auditor | ảnh | C5 |
| AC-T05-N2 | N | HTML thẻ trên `/collections/all` (24 thẻ) và `?view=qa-product-card-hover` khớp mốc trước T05, chỉ khác (p) class `body-xs` trên ô size và (q) gỡ class scheme trên nút "+" | diff HTML chuẩn hóa (script `tools/qa/` kiểu `pch-t02b-diff.cjs`) | functional-qa (cần storefront) | log diff | DoD |
| AC-T05-P1 | P | CSS thẻ (product-card + product-card-sizes) ≤ 13.600 B min và không tăng so với 13.592 B | `node qa/css-size.cjs` (từ `tools/`) | code-reviewer | số byte | C4 |
| AC-T05-A2 | A | Computed ô size (font-size, line-height, letter-spacing, font-weight, font-family, text-transform) và màu/nền nút "+" trước/sau ở 1440 và 375; tương phản chữ ô size ≥ 4.5:1, "+" ≥ 3:1 (1.4.3, 1.4.11). Khác nhau thì báo số để lead quyết (chỉ letter-spacing đổi theo preset không tự tính trượt) | Playwright computed + công thức tương phản | a11y-auditor | JSON | C5 |
| AC-T05-R1 | R | Diff ⊆ 3 file; JSON hợp lệ; theme check 0 error; §0.5: 0 khóa trùng nghĩa | lệnh, bảng | code-reviewer | log | DoD |
| AC-T05-R2 | R | Code sạch §0.5: 0 P1; hằng `max_zones` dùng ở mọi chỗ thay số; 0 số ma thuật mới | bảng "Luật §0.5 → kết quả", grep | code-reviewer | bảng | DoD |

### Task.06 — Perf (cấp block)
perf-auditor · 0,5. Trước T06 lead đẩy `dev` @9bfb29d lên theme A 192388989224; B = theme dev 192303628584 (nhánh t05).
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/collections/all` mobile, xen kẽ ≥ 10 lần/chân: KHÔNG (chênh trung vị Perf > 2 điểm VÀ p < 0,05); A11y = 100; CLS ≤ 0,1. Trượt → B (mục 0) | `lighthouse-ab.mjs` | perf-auditor | JSON | C4 |
| AC-T06-P2 | P | Collection thật: JS lúc tải ≤ `dev` + 0,4 KB min (ghi phần giảm do bỏ `carousel-slider.js`); DOM ≤ +15 node/thẻ có lưới; 0 ảnh 2..5 trước tương tác; `theme profile` thẻ ≤ `dev` + 20% | network, đếm, profile | perf-auditor | số | C4 |
| AC-T06-P3 | P | Hover lần đầu thẻ có vùng ở CPU ×4 (`/collections/all` 1440, 6 thẻ, ×3 lần): long task > 50 ms trùng hover — ghi số và INP; mục tiêu 0, nếu > 0 thì so với thẻ `dev` (đổi ảnh hover cũ) và lead quyết (nợ từ AC-T03-P2) | `tools/qa/pch-t03-perf2.cjs` + PerformanceObserver/INP | perf-auditor | JSON | C4 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5; 1 trình duyệt/lượt.
| ID | Nh | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | CM |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | `/collections/all` + fixture, 375/1440, Chromium + Firefox: axe 0 mọi mức; bàn phím thẻ → icon → ô → drawer → Esc về ô (2.1.1, 2.4.3, 2.4.7, 2.4.11); 400% 0 cuộn ngang | Playwright + axe | a11y-auditor | JSON, ảnh | C5 |
| AC-T07-A2 | A | NVDA/VoiceOver đọc legend, tên ô, hết hàng, đang thêm, lỗi | nghe | người dùng | ghi chú | C5 (CHỜ NGƯỜI) |

- **Dời từ T01a (lead 12-11):** (a) T03: handler đổi màu swatch (`assets/product-card.js:58`) còn cập nhật href `.product-card__button--options` (đã bỏ) → đổi sang `a[data-quick-view]`; `fillSlides` chưa khớp `.product-card__zone-image > template`. (b) T05: dọn khóa `add_to_cart`, `choose_options`, `choose_options_named` không còn dùng → đã gom vào T05 12-11. (c) Icon cố định `plus`/`zoom-in`; `card_quick_add_icon`/`card_quick_view_icon` chưa được đọc (thiếu SVG expand/magnifier/eye) → chờ người dùng quyết. (e) CR T01a P2-1 → T04/T05: sản phẩm 1 biến thể hết hàng không còn nút "Sold out", chỉ badge (`show_soldout_badge`); khóa `product_card.sold_out` mồ côi → T05 dọn hoặc T04 dùng lại → đã gom vào T05 12-11 (kết luận: giữ `sold_out`, đang dùng ở badge). (f) CR T01a P2-2 → T03: swatch handler phải cập nhật href của `a[data-quick-view]` và các `.product-card__zone` theo URL biến thể; fillSlides đổi selector sang `.product-card__zone-image > template`. (g) CR T01a P2-3 → T02a: `.product-card__status[role=status]` nằm trong `.product-card__media`: không đè ảnh, không bị cắt bởi overflow, không che link tiêu đề (pseudo phủ thẻ). (h) Từ T01b (lead 12-11) → T03: nâng ảnh template swatch lên ≤ 5 cùng lúc đổi JS (`product-card.js:64` đang prepend trọn template); thay form lưới trong `.product-card__action` bằng `template[data-swatch-sizes=<radio id>]` khi đổi màu; CR T01b P2-4: `new FormData(form, event.submitter)` (`product-card.js:104`) vì lưới không còn hidden input id; CR T01b P2-3: template của màu hiện tại trùng lưới chính → T03 chốt bỏ template đó hoặc giữ bản gốc để khôi phục. Hợp đồng DOM thêm `template[data-swatch-sizes]`. (i) Từ functional-qa T01b-N2 → T02b: Playwright phải dùng force click ô size (không qua actionability, chưa có CSS) → sau T02b ô size phải bấm được không cần force. (j) CR T01b-fix1 P2-A → T05: viết lại chú thích `snippets/product-card.liquid:258` thành "Jobs for colors with no map entries render nothing and are skipped below." → đã gom vào T05 12-11; P2-B nợ: nếu thẻ còn phình, tách khối dựng map size ra snippet. (d) Wrapper `.product-card__zones`, `.product-card__icons` thêm ngoài kế hoạch (+2 node/thẻ, trong trần +15).
- **Dời từ T02a (lead 12-11, CR T02a):** (k) T03: khi đổi swatch cập nhật cả href của mọi `.product-card__zone` (đang chỉ đổi title, `product-card.js:58`); selector `.product-card__button--options` chết → xóa. (l) T04: thay khối ẩn trực quan `.product-card__status` (tạm, lặp một phần .visually-hidden) bằng style hiện của trạng thái; ghi rõ hợp đồng `data-error` trên `.product-card__action` (`product-card.js:5,88`) trong Hợp đồng JS. (n) T02b (CR T02a vòng 1, P2): `.product-card__zone::after` đổi `z-index: 1` → `var(--stf-z-raised)` và `content: ""` → `content: ''`. (m) Glyph icon: lead chốt `--stf-size-12` (token có sẵn; spec A02c ~10–11px, TM 13px) ở vòng sửa 1 T02a.
- **Dời từ T02b (lead 12-11, CR T02b, P2):** (o) css-builder (vòng sửa T02b nếu có, không thì T04): chú thích đầu khối CSS `product-card-sizes.liquid` lỗi thời → "colors come from the .color-* class of the ancestor (.product-card__action)"; thêm chú thích "đồng bộ với .product-card__icon" ở khối halo/focus còn thiếu; bỏ `text-align: center` thừa. (p) T05 liquid-builder: `{% doc %}` của `product-card-sizes` ghi màu phụ thuộc tổ tiên có class `color-*`; cân nhắc class preset `body-xs` trên ô size thay font-size/line-height khai tay (rồi css-builder bỏ 2 dòng); `uppercase` thô → FR token nếu cần → (p) đã gom vào T05 12-11. (r) Câu hỏi designer (fidelity/a11y T02b): chữ ô size 11px token fs-xs vs ảnh ~12px; ô sold-out chỉ khác bằng gạch ngang (cân nhắc làm mờ/viền đứt). (q) Nút "+" còn class scheme riêng thừa (kế thừa từ action) — giữ, cân nhắc ở T05 → (q) đã gom vào T05 12-11 (quyết: gỡ).

- **Dời từ T03 (lead 12-11, CR T03, P2):** (s) T04 js-builder: khi đổi swatch mà màu không có `template[data-swatch-sizes]` (>250 biến thể, câu hỏi mở 3) thì ẩn/gỡ lưới thay vì giữ lưới màu cũ (`product-card.js:70-72`); xóa `data-error` trên `.product-card__action` khi đổi swatch; nút size trong lưới cần luật CSS `[data-loading]` (css-builder T04); sửa chú thích lỗi thời `product-card.js:6,47` "Swatch images (<= 2)". (t) T05 liquid-builder: `product-card.liquid:51-66` đặt hằng tên `max_zones` thay số 5/2 lặp; mảng class swatch dựng bằng literal thay 5 lần append → (t) đã gom vào T05 12-11. (u) Ghi chú: template swatch có thể dư ảnh khi thẻ ít vùng hơn (byte HTML) — đo ở T06.
## 4. Rủi ro (kèm mặc định)
1. Perf mobile collection đang 89–91 (kế hoạch §12): đo A/B ở T06; điều kiện B ở mục 0.
2. CSS vượt trần ≤ 20%: lead chốt lại một câu (CLAUDE §14).

## 5. Câu hỏi mở
1. (lead) Fixture index không có vỏ quick view: MĐ dùng `sections/qa-product-card.liquid` hoặc tạo `sections/qa-product-card-hover.liquid` (gitignored, không stage); quick view kiểm trên `/collections/all`.
2. (người dùng) Bật/tắt setting thật cho C6: MĐ không sửa `config/settings_data.json`; đọc nhánh + mô phỏng DOM, kiểm qua editor ở mốc template.
3. (người dùng) Lưới màu khác trong template swatch cần lọc `product.variants` (cắt 250): MĐ `variants_count` > 250 thì template màu không có lưới (chỉ quick view).
4. (lead) Cảm ứng / Tab không nạp ảnh 2..5 (vùng trang trí, cảm ứng chỉ ảnh 1): MĐ chỉ nạp khi `pointerType === 'mouse'`.
5. (người dùng) Size + option khác không phải màu, hoặc 3 option: MĐ chỉ icon quick view.
6. (lead) `info` của `card_secondary_image_hover` nên ghi "chỉ khi tắt chia vùng" nhưng `locales/en.default.schema.json` không có trong kế hoạch §2: MĐ không sửa, ghi `docs/foundation-requests.md`.
7. (lead) PRD-08c là mã tạm: MĐ dùng trong tên nhánh; đổi trước T01a nếu có Issue thật.

## Lịch sử thay đổi
- 2026-12-11 (lead): mở rộng Task.05 (gom LƯU Ý b/e/j/p/q/t; thêm file product-card-sizes.liquid; css-builder bỏ 2 dòng font sau body-xs; thêm AC-T05-N2/P1/A2/R2); sửa AC-T04-R2 ⊆ 3 file, AC-T05-R1 ⊆ 3 file.
- 2026-12-11 lead: AC-T04-R1 trần CSS 13.150 → 13.600 B min (người dùng "ok").
- 2026-12-11 lead: AC-T04-R1 trần JS 3.151 → 3.300 B min (người dùng "có nới trần nhé").
- 2026-12-11 (lead, người dùng "ok" A→D): AC-T03-P2 vế 5 đo ở CPU ×1; ngưỡng CPU ×4 chuyển thành AC mới của T06 (nợ).
- 2026-12-11 (lead, sau js-builder T03): template swatch Liquid chỉ ≤ 2 ảnh (lệch kế hoạch §2/§5: ≤ 5) → T03 vòng sửa 1 thêm file `snippets/product-card.liquid` (liquid-builder: template ≤ 5 ảnh khi có vùng, class ảnh hợp vùng) và CSS trong cùng file (css-builder: vùng không có ảnh màu ẩn khi đã chọn màu, còn 1 vùng thì không vạch). AC thêm: AC-T03-FX1/FX2 (ghi ở sổ).
- 2026-12-11 (lead, người dùng "ok" sau CR T01b): thêm `snippets/product-card-sizes.liquid` vào T01b/T02b/T04; icon cố định + FR-PCH-1.
- 2026-12-11 (người dùng "ok"): câu hỏi mở 2/3/5 nhận mặc định (không sửa settings_data, mô phỏng + editor ở mốc template; >250 biến thể thì template màu khác không có lưới; size + option khác/3 option chỉ icon quick view).
- 2026-12-11 (lead, G2a): AC-T01a-P1 nới phần carousel-slider.js vì announcement-bar (header group) cũng render carousel trên mọi trang; câu hỏi mở lead 1/4/6/7 nhận mặc định.
- 2026-12-11: tạo mới, DỰ THẢO (task-planner).
