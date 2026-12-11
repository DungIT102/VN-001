# quick-view — kế hoạch task (PRD-14)
Nguồn: `docs/specs/quick-view.md`, `docs/plans/quick-view.md` (chốt 2026-12-10). 2026-12-10, task-planner. Trạng thái: ĐÃ DUYỆT (lead, G2a 2026-12-10).

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ. 12.2 trượt (1) JS; (2) 4 file dùng chung; (3) > 3 trạng thái (tải, lỗi, hết, không biến thể, 1 biến thể); (5) variant động. Chỉ (4) đạt.
**Rủi ro perf:** (a) không: ảnh chỉ tải sau ý định mở (§8) · (b) CÓ: loader `product-card.js` lúc tải · (c) CÓ: mở dialog, tải, đổi biến thể · (d) CÓ: `quantity-input` trong cart-drawer mọi trang → perf-auditor: **có** (T03a-P2, T04-P1, T06).
**Tách** (trần 1 ngày): 01 → 01a/01b, 02 → 02a/02b, 03 → 03a/03b. Được diff gọn; mất +3 nhánh/lượt review.

| Task | Áp dụng | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|
| 01a Endpoint | có | liquid-builder | 0,75 | `dev` @05137d7 | `feat/PRD-14-quick-view-t01a-frame` |
| 01b Vỏ + nối | có | liquid-builder | 0,5 | 01a | `…-t01b-frame-shell` |
| 02a Nội dung | có | liquid-builder | 0,5 | 01b | `…-t02a-content` |
| 02b Style | có | css-builder | 1 | 02a | `…-t02b-style` |
| 03a Mở/đóng | có | js-builder | 0,75–1 | 02b | `…-t03a-behavior-open` |
| 03b Biến thể, giỏ | có | js-builder | 0,75–1 | 03a | `…-t03b-behavior-cart` |
| 03c Bỏ chế độ drawer (12-11) | có | liquid-builder | ≤ 0,25 | 03b | `…-t03c-modal-only` |
| 04 Trạng thái | có | js → css-builder | 0,5–0,75 | 03c | `…-t04-states` |
| 05 i18n | có | liquid-builder | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | 0,5 | 05 | `perf/PRD-14-quick-view-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | 0,5 | 05 | `a11y/PRD-14-quick-view-t07` nếu đổi file |
Rủi ro perf riêng 03c: (a) không, chỉ xóa setting/nhánh · (b) không JS · (c) không đổi trạng thái động · (d) không chạm file nạp mọi trang (`overlay-dialog.liquid` giữ nguyên) → perf-auditor 03c: không.
Tổng 6–7 ngày (ban đầu, chưa hiệu chỉnh); +≤ 0,25 cho 03c.

## 1. AC block → AC task
| AC block | AC task |
|---|---|
| B1 | T01a-N1, T01b-N1, T02b-N1, T02b-N2, T03a-N1, T03a-N3 |
| B2 | T02a-N1, T03b-N1, T04-N1 |
| B3 | T02a-N2, T03b-N2, T03b-N3, T04-N2 |
| B4 | mọi AC nhóm P (T01a…T06) |
| B5 | mọi AC nhóm A (T01a…T07) |
| B6 | T01b-N2, T03a-N2 |
| B1 (modal duy nhất, 12-11) | T03c-N1, T03c-N2 |
| DoD (CLAUDE §0.5, từ T03b) | T03b-R2, T04-R3, T05-R2 |
Lỗ hổng: không (phần hết hàng B2 cần dữ liệu, §5 câu 3).

## 2. Thứ tự và phụ thuộc
Tuần tự theo bảng mục 0; 06 ∥ 07. Không cần block chưa merge; FR-QV-1/2 không chặn.
**Fixture** `templates/collection.qa-quick-view.json` (gitignored), `?view=qa-quick-view` (§5 câu 1). 1 biến thể/hết hẳn không mở được từ thẻ: kiểm qua endpoint `/products/<h>?section_id=quick-view`.
**Storefront:** CLAUDE §13 (≤ 2 AC/lượt, `settle()`, giỏ seed `CART_VARIANT_IDS`). Chỉ modal từ 12-11 (drawer N/A, Task.03c); setting tắt: §5 câu 2.

## 3. Chi tiết từng task
**Mọi task:** Task xong khi mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9 + ngân sách kế hoạch §8) đạt, cổng lead qua. Lượt kiểm theo cột Người kiểm.

### Task.01a — Endpoint section + `quantity-input`
- **Mục tiêu:** endpoint trả khung qua `?section_id=`; `quantity-input` nhận `name`. liquid-builder · 0,75. **Đầu vào:** kế hoạch §2, §4, §5.
- **Làm:** schema chỉ `name` (t:); markup theo kế hoạch §5 (gốc, h2, form, fieldset radio, `quantity-input` `name: 'quantity'`, `min: 1`, `id_prefix: 'QuickView'`, 2 submit, View details); `@param name` mặc định `updates[]`; khóa tối thiểu; fixture.
- **KHÔNG làm:** CSS, ảnh/giá/hết hàng (02a), vỏ (01b).
- **File được phép sửa:** `sections/quick-view.liquid` (mới), `snippets/quantity-input.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/quick-view.md`, `docs/plans/quick-view.md`, `docs/tasks/quick-view.md`.
- **LƯU Ý:** (1) TRƯỚC khi sửa, lưu HTML `/cart?section_id=main-cart`, `/?section_id=cart-drawer` (giỏ 2 dòng) làm mốc. (2) Id radio tiền tố `QuickView-{{ product.id }}-`; `name` radio khác `id`/`quantity`. (3) Tổ hợp không có biến thể → `selected_or_first_available_variant` = nil (Shopify docs high-variant): đọc biến thể luôn qua `if`. (4) Phải upload được lên theme dev.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01a-N1 | N | Endpoint sản phẩm nhiều biến thể có h2, form → `routes.cart_add_url`, 1 fieldset/option, `[name=id]`, `[name=quantity]` min 1, 2 submit, View details | `preview.cjs` + đếm selector | code-reviewer | HTML | B1 |
| AC-T01a-N2 | N | Không truyền `name`: HTML mốc và sau sửa khác 0 byte (2 cặp) | `diff` | code-reviewer | log | DoD (§9 kế hoạch) |
| AC-T01a-P1 | P | Section: 0 `<script>`, 0 `{% javascript %}`/`{% stylesheet %}`/`{% style %}` | grep | code-reviewer | grep | B4 |
| AC-T01a-A1 | A | Mỗi option fieldset+legend, radio có `label[for]` (1.3.1, 4.1.2); chèn vào fixture 0 id trùng | HTML + đếm id | code-reviewer | log | B5 |
| AC-T01a-R1 | R | Diff ⊆ danh sách; theme check 0 error; `validate_theme` sạch; theme dev 0 "Failed", URL 200 | lệnh | code-reviewer | log | DoD |
| AC-T01a-R2 | R | Preset trùng default: N/A (không `presets`, kế hoạch §3; script ra SKIP); 0 setting mới (§4) | `node tools/qa/preset-dupes.cjs sections/quick-view.liquid` | code-reviewer | log | DoD |
**Đầu ra:** hook §5, id tiêu đề/radio, khóa `quick_view.*`.

### Task.01b — Vỏ + nối thẻ
- **Mục tiêu:** vỏ dialog 1 lần trên collection; thẻ đánh dấu nút mở. liquid-builder · 0,5. **Đầu vào:** T01a; `overlay-dialog.liquid:6–14`.
- **Làm:** vỏ theo kế hoạch §2, §5 (variant theo `card_quick_view_action`; từ 12-11 luôn modal, setting bỏ ở Task.03c; scheme `card_quick_view_color_scheme`); main-collection render vỏ khi `card_quick_view_show`; nhánh `options` thêm `data-quick-view` + in `product-card.js`.
- **KHÔNG làm:** CSS, JS, đổi nhãn/href nút.
- **File được phép sửa:** `snippets/quick-view-dialog.liquid` (mới, ngoài `{% stylesheet %}`), `snippets/product-card.liquid`, `sections/main-collection.liquid` (ngoài CSS), `locales/en.default.json`.
- **LƯU Ý:** (1) Vỏ ngoài vòng lặp thẻ. (2) Điều kiện in `data-quick-view`/script: §5 câu 4. (3) Script lặp mỗi thẻ (N49) không sửa ở đây. (4) [P2 từ review T01a] khóa `quick_view.title` đã có, chưa dùng: dùng làm tiêu đề tạm của vỏ; Task.05 bỏ nếu vẫn thừa.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01b-N1 | N | Fixture: 1 root, 1 `#quick-view-dialog`; mọi `--options` có `data-quick-view`, `href` = URL sản phẩm | đếm HTML | code-reviewer | HTML | B1 |
| AC-T01b-N2 | N | Tắt (hoặc không truyền tham số): HTML thẻ khác `dev` 0 byte, 0 vỏ | diff / đọc nhánh `if` | code-reviewer | log | B6 |
| AC-T01b-P1 | P | DOM vỏ ≤ 20 node | `querySelectorAll('*')` trong root | code-reviewer | số | B4 |
| AC-T01b-A1 | A | Dialog có tên (`aria-labelledby`); status có sẵn lúc tải; 0 id trùng | HTML | code-reviewer | log | B5 |
| AC-T01b-R1 | R | Diff ⊆ 4 file; 0 setting mới; theme check 0 error; `validate_theme` sạch | lệnh, grep | code-reviewer | log | DoD |
**Đầu ra:** id dialog, `data-quick-view-root/src`, `data-quick-view`.

### Task.02a — Nội dung
- **Mục tiêu:** nội dung và nhánh hết hàng/1 biến thể. liquid-builder · 0,5. **Đầu vào:** T01a; `carousel.liquid:12–22`.
- **Làm:** media/giá/form theo kế hoạch §5 (`carousel` `landmark: false`, ảnh 1 eager, `sizes`); radio hết → `disabled` + gạch; nil/hết → Sold out disabled, ẩn Buy it now; 1 biến thể ẩn fieldset (D11); Buy it now `return_to` checkout qua `routes`; View details theo biến thể.
- **KHÔNG làm:** CSS, JS, sửa `carousel.liquid`.
- **File được phép sửa:** `sections/quick-view.liquid` (ngoài CSS), `locales/en.default.json`.
- **LƯU Ý:** (1) `product_option_value.available` tính theo option trước (Shopify docs). (2) Radio chọn mà disabled vẫn `checked`. (3) Không lặp `product.variants` (CLAUDE §7). (4) [P2 từ review T01a] `sections/quick-view.liquid:48` `input[name=id]` chưa guard `current_variant` nil: bọc trong `if` cùng nhánh Sold out.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02a-N1 | N | `?option_values=` có hàng/hết/không tồn tại (tổ hợp id hợp lệ không có biến thể; id rác thì Shopify rơi về biến thể mặc định — không tính): giá, `[name=id]`, nút, View details khớp; 2 ca sau → Sold out disabled, 0 Buy it now. Thiếu dữ liệu ca 3: nợ, nhánh nil kiểm bằng đọc code | 3 URL | functional-qa | HTML | B2 |
| AC-T02a-N2 | N | Endpoint thô, JS tắt: Buy it now → `/checkout`; 1 biến thể: 0 fieldset | Playwright `javaScriptEnabled:false` | functional-qa | URL | B3 |
| AC-T02a-P1 | P | HTML ≤ 30 KB; 1 ảnh eager; mọi `img` có `width`/`height`/`sizes` | đếm HTML | code-reviewer | số | B4 |
| AC-T02a-A1 | A | Mọi `img` có `alt`; radio disabled có gạch ngang + nhãn (1.1.1, 1.4.1) | HTML | code-reviewer | log | B5 |
| AC-T02a-R1 | R | Diff ⊆ 2 file; 0 vòng `product.variants`; theme check 0 error | grep, lệnh | code-reviewer | log | DoD |
**Đầu ra:** class disabled/sold out, cỡ ảnh.

### Task.02b — Style
- **Mục tiêu:** CSS quick view trong `{% stylesheet %}` của section (tầng 4), kế hoạch §6 mới (Biên bản 2026-12-11). css-builder · 1. **Đầu vào:** T02a; spec §3–4, §10.
- **Làm:** modal ≥ 48em 2 cột, cột phải cuộn; mobile 1 cột ảnh trên (vế drawer: N/A từ 12-11); ô màu/size, stepper, nút, View details ≥ 24 px; selector bề rộng/khung dialog dùng class `quick-view-dialog` (có sẵn trên overlay-dialog).
- **KHÔNG làm:** markup, `{% style %}`, sửa snippet dùng lại/base.css/vỏ.
- **File được phép sửa:** `sections/quick-view.liquid` (`{% stylesheet %}`; markup CHỈ cho vòng sửa 2026-12-11: class preset `body-*`, `visually-hidden` trên radio, swatch + legend giá trị chọn — liquid-builder), `locales/en.default.json` (khóa legend, liquid-builder), `docs/foundation-requests.md` (FR mới PRD-14).
- **LƯU Ý:** (1) Theo "stylesheet subsetting" của Shopify, phản hồi SRA `?section_id=quick-view` mang `<style data-section-stylesheet>` gồm CSS section + snippet nó render (carousel, quantity-input). Theme dev local KHÔNG cắt bundle (bundle chứa mọi CSS) nên local KHÔNG chứng minh được subsetting; không đo bundle ở đầu task, kiểm thẻ style dời sang T03a (AC-T03a-N3). (2) Rộng 965: token `--stf-size-*` gần nhất (FR-QV-2 chưa chốt). (3) Chữ phụ `--stf-scheme-text-secondary`; (3b) [dời từ AC-T02a-A1] gạch ngang trực quan cho `.quick-view__radio-label--sold-out` (người kiểm a11y/fidelity xác nhận ở 02b); viền ô size nhạt giữ (Biên bản); chữ theo preset.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02b-N1 | N | So `product-card-03.png` (modal 1440): 0 lệch P0/P1; 375 1 cột ảnh trên (vế drawer: N/A từ 12-11, kết quả ĐẠT cũ giữ nguyên) | chèn HTML endpoint vào dialog + `showModal()` | design-fidelity-qa | ảnh, bảng | B1 |
| AC-T02b-N2 | N | Local, fixture: `.quantity-input`, `.carousel` trong dialog có style (computed khác mặc định trình duyệt). Lưu ý: KHÔNG chứng minh subsetting online (do AC-T03a-N3) | computed, fixture | design-fidelity-qa | bảng | B1 |
| AC-T02b-P1 | P | Stylesheet section ≤ 7 KB raw (người dùng nâng 2026-12-11) (trần ước tính, chốt sau lần đo đầu); 0 animate thuộc tính layout | `node qa/css-size.cjs` + đọc | code-reviewer | byte | B4 |
| AC-T02b-A1 | A | Chữ ≥ 4.5:1 (1.4.3); ô chọn/stepper/focus ≥ 3:1 (1.4.11); ô, link, nút ≥ 24×24 (2.5.8); 320 px 0 cuộn ngang (1.4.10); axe 0 mọi mức 375/1440 | công thức, axe | a11y-auditor | bảng, JSON | B5 |
| AC-T02b-R1 | R | Lặp tầng thấp: 0 khai báo lặp base.css (§7 Reset, §8 Kiểu chữ) hoặc snippet tầng 3 được render, trừ có chú thích; 0 hard-code | bảng ↔ dòng; grep | code-reviewer | bảng | DoD |
| AC-T02b-N3 | N | Option có swatch: ô màu hiện màu/ảnh swatch (không có swatch → ô chữ); legend mỗi option = "Tên: giá trị đang chọn" qua `t`; tên giá trị không chỉ truyền bằng màu (nhãn truy cập của ô màu = tên giá trị) | fixture + đọc markup | design-fidelity-qa, code-reviewer | ảnh, file:dòng | B1, B5 |
| AC-T02b-R2 | R | Diff chỉ trong `sections/quick-view.liquid` (stylesheet + markup vòng sửa 2026-12-11) + `locales/en.default.json` (+FR); theme check 0 error | `git diff` | code-reviewer | log | DoD |
**Đầu ra:** class bố cục, byte CSS (stylesheet section).

### Task.03a — Loader + mở/đóng
- **Mục tiêu:** loader ủy quyền; `quick-view.js` mở, chèn, focus, đóng. js-builder · 0,75–1. **Đầu vào:** T02b; kế hoạch §7.
- **Làm:** hợp đồng JS kế hoạch §7 phần loader và `open()`; `aria-labelledby` theo §5; đóng → trả tên vỏ, focus nút mở; lấy `style[data-section-stylesheet]` từ phản hồi, chèn/thay MỘT thẻ trong `[data-quick-view-root]` trước `showModal()` (không có thẻ, như local: bỏ qua, không lỗi).
- **KHÔNG làm:** biến thể, giỏ, đang tải/lỗi.
- **File được phép sửa:** `assets/product-card.js`, `assets/quick-view.js` (mới), `snippets/quick-view-dialog.liquid` (CHỈ thêm thuộc tính `data-quick-view-src="{{ 'quick-view.js' | asset_url }}"` trên root, dời từ T01b; lead 2026-12-10).
- **LƯU Ý:** (1) `href` có thể có `?variant=` (PRD-08b): dựng bằng `URL`, giữ tiền tố locale. (2) `overlay-dialog.js` chỉ nhớ nút mở qua `commandfor`: tự trả focus. (3) Script chèn không chạy: URL `carousel-slider.js` lấy từ `script[src]` phản hồi. (4) Truy vấn lại root mỗi lần mở (editor thay section); cache prefetch theo URL. (8) [P2 a11y T02b] modal ≥48em: `.overlay-dialog__body` (tabindex 0) vẫn là điểm dừng Tab dù `overflow:hidden`, vùng cuộn thật là `.quick-view__info` (có phần tử focus được): xem có cần bỏ điểm dừng thừa không (không sửa overlay-dialog dùng chung trong task này; báo lead nếu cần). (6) [P2 review T02a] thay TOÀN BỘ nội dung `[data-quick-view-content]` (không append) vì id `quick-view-carousel` và id radio `QuickView-<product.id>-…` cố định. (5) [P2 review T01b] LiquidDoc `snippets/quick-view-dialog.liquid:3` nhắc "Task.03a": khi thêm `data-quick-view-src` đổi thành mô tả hành vi, bỏ tên task. Ánh xạ `card_quick_view_action` → variant giữ ở main-collection (lead chọn A: một caller). (7) Thẻ style: thay thẻ cũ, không nhân bản qua nhiều lần mở; CSS section chỉ có trong phản hồi SRA nên thiếu thẻ thì dialog mất style. Chỉ preview online chứng minh được (`https://dev-somehow.myshopify.com/?preview_theme_id=192303628584`, đăng nhập qua `tools/qa/preview.cjs`, `STORE_PASSWORD`). Nếu (a) của N3 thất bại: DỪNG, báo lead (quay về đặt CSS ở vỏ, chỉ dời khối CSS), không tự đổi.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03a-N1 | N | 1440/375: click/Enter → dialog có tiêu đề, giá, form; URL không đổi; 3 vòng Esc/X/nền 0 lỗi console; href có `?variant=` mở đúng biến thể | Playwright | functional-qa | log, ảnh | B1 |
| AC-T03a-N2 | N | Gỡ root (không vỏ) hoặc Ctrl/Meta/giữa: hành vi link, 0 lỗi console | Playwright | functional-qa | log | B6 |
| AC-T03a-N3 | N | Preview online, trang collection quick view: (a) phản hồi `?section_id=quick-view` có `style[data-section-stylesheet]` chứa selector `.quick-view` và `.quantity-input`; (b) sau mở 3 lần, trong `[data-quick-view-root]` có đúng 1 thẻ đó; (c) computed style `.quick-view__info`/`.quantity-input` khác mặc định trình duyệt. (a) thất bại → báo lead (quay về CSS ở vỏ). 429 sau 1 lần thử lại → CHƯA KIỂM (nợ kiểm được phép), không thăm dò | Playwright qua `tools/qa/preview.cjs`, `STORE_PASSWORD`; ≤ 1 trình duyệt | functional-qa | JSON, ảnh | B1, B4 |
| AC-T03a-P1 | P | `product-card.js` +≤ 0,5 KB min so `dev` @05137d7; `quick-view.js` ≤ 4 KB min / 1,8 KB gzip (đo lại ở 03b, 04) | `node qa/js-size.cjs` | code-reviewer | byte | B4 |
| AC-T03a-P2 | P | Trước ý định: 0 request `quick-view.js`/`section_id=quick-view`; hover 1 nút ≤ 1 module + 1 HTML, lại 0; 0 long task > 50 ms do loader (CPU ×4) | network + PerformanceObserver | perf-auditor | JSON | B4 |
| AC-T03a-A1 | A | Tên dialog = tiêu đề sản phẩm (4.1.2); focus vào dialog; Tab không thoát (2.1.2); Esc → focus đúng nút mở (2.4.3) | CDP AX, `activeElement` | a11y-auditor | JSON | B5 |
| AC-T03a-R1 | R | Mở ×5 + `shopify:section:load` ×3: listener không tăng (`AbortController`) | CDP `getEventListeners` | code-reviewer | log | DoD |
**Đầu ra:** `open(trigger)`, trigger hiện tại, controller.

### Task.03b — Biến thể, stepper, thêm giỏ
- **Mục tiêu:** đổi option, stepper, Add → cart drawer. js-builder · 0,75–1. **Đầu vào:** T03a.
- **Làm:** kế hoạch §5 (fetch `option_values`, dự phòng `?variant=`, giữ focus) và §7 (stepper, Add → cart drawer, Buy it now không chặn, không drawer → submit thường).
- **KHÔNG làm:** đang tải/lỗi, sửa `cart-drawer*.js`.
- **File được phép sửa:** `assets/quick-view.js`; (Câu hỏi mở #5 đã chọn A) thêm `assets/product-card.js` (chỉ phần tách hàm dùng chung).
- **LƯU Ý:** (5) [§0.5, kế hoạch §6b] Cart drawer chỉ gọi qua `load()`/`refresh()`/`open()`; không truy vấn class nội bộ của `cart-drawer`/`overlay-dialog`/`carousel`. `quick-view.js` chia hàm theo việc (tải, biến thể, giỏ), mỗi hàm ≤ ~40 dòng, lồng ≤ 3 cấp, không tách thêm file. (6) [§0.5.4 không lặp] Luồng "POST add.js → drawer.load() → api.refresh() → drawer.open(trigger)" đã có ở `assets/product-card.js:46–95`: không chép; xử lý theo Câu hỏi mở #5. (1) Đổi nhanh: abort request cũ. (2) Phân biệt nút bằng `event.submitter`. (3) Mẫu mở drawer: `product-card.js:46–80`. (4) [P2 từ review T01a] radio `quick-view-option-N` nằm trong form `/cart/add` nên gửi tham số thừa: tách khỏi form (thuộc tính `form` trỏ id khác, hoặc đọc qua `data-*`) khi thêm `data-product-url`/`data-option-value-id` (liquid-builder sửa markup nếu cần). (7) [P2 review T03a, chuyển từ T01b 2026-12-11] `quick-view.js:75` `.finally` gỡ `aria-busy` cả khi phiên đã bị thay: chỉ gỡ khi `!controller.signal.aborted`. (8) [P2 review T03a] cache prefetch không hết hạn: xóa cache sau khi thêm giỏ thành công. (9) [P2 review T03a] `quick-view.js:41,56-57` chú thích "scripts never run": xác minh bằng số request `carousel-slider.js` (functional-qa T03a: 0 request do nội dung chèn → chú thích đúng, chỉ gọn lại nếu thừa) rồi bỏ dòng thừa hoặc sửa chú thích. (10) [P2 review T03a] prefetch focusin/pointerenter không trễ: perf-auditor T03a-P2 đo Tab qua 6 nút = 6 HTML, mỗi URL 1 lần, có cache → giữ nguyên, không thêm trễ.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03b-N1 | N | Chọn màu/size (chuột, mũi tên): giá, ảnh đầu, `[name=id]`, View details khớp `/products/<h>.js`; đổi nhanh 3 lần (trễ 1 s) → chỉ phản hồi cuối áp | Playwright `page.route` | functional-qa | log | B2 |
| AC-T03b-N2 | N | Add qty 2 → 1 POST `add.js`, dialog đóng, drawer mở khớp `/cart.js`; Esc drawer → focus nút mở thẻ | Playwright, giỏ seed | functional-qa | log | B3 |
| AC-T03b-N3 | N | Buy it now → `/checkout`, 0 POST `add.js`; gỡ `cart-drawer` → Add tới `/cart` | Playwright | functional-qa | URL | B3 |
| AC-T03b-A1 | A | Sau đổi biến thể focus ở radio vừa chọn; stepper Enter/Space (2.1.1) | `activeElement` | a11y-auditor | log | B5 |
| AC-T03b-R1 | R | Diff ⊆ `quick-view.js` (+ `product-card.js` nếu #5 chọn A); không đọc-ghi layout xen kẽ | `git diff --stat` + đọc | code-reviewer | log | DoD |
| AC-T03b-R2 | R | Code sạch: §0.5 luật 1–5 không còn phát hiện P1 (mỗi file một trách nhiệm; tách lớp Liquid/CSS/JS; chỉ giao tiếp qua hợp đồng DOM/JS kế hoạch §6b; 0 bản sao logic/markup đã có, gồm luồng thêm giỏ của `product-card.js:46–95`; hàm ≤ ~40 dòng, lồng ≤ 3 cấp) | đọc code, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
**Đầu ra:** điểm đầu/cuối fetch, nhánh lỗi cho 04.

### Task.03c — Bỏ chế độ drawer (Biên bản 2026-12-11)
- **Mục tiêu:** quick view luôn modal; xóa setting `card_quick_view_action` và nhánh drawer. liquid-builder · ≤ 0,25. **Đầu vào:** T03b; kế hoạch Biên bản 12-11. Perf: không (xem mục 0).
- **Làm:** xóa khối setting trong `config/settings_schema.json` (~1595–1609, người dùng cho phép CHỈ phần này); xóa khóa schema `settings.quick_view_action`, `options.open_quick_view_drawer`, `options.open_modal` (grep lại trước khi xóa: chỉ setting đó dùng); `main-collection.liquid` ~208–215 bỏ gán `mc_qv_variant`, render vỏ không truyền variant; `quick-view-dialog.liquid` bỏ `@param variant` + nhánh `drawer-end`, luôn `variant: 'modal'`, sửa `@example`.
- **KHÔNG làm:** `settings_data.json` (không có khóa), `docs/design-system/theme-settings.csv` (của chủ dự án, lead đã báo), `overlay-dialog.liquid`, JS, "cart drawer" (giỏ, giữ nguyên).
- **File được phép sửa (đúng 4):** `config/settings_schema.json`, `locales/en.default.schema.json`, `sections/main-collection.liquid`, `snippets/quick-view-dialog.liquid`.
- **LƯU Ý:** (1) `overlay-dialog` vẫn giữ variant `drawer-end` (cart/search drawer dùng). (2) §0.5 không code chết: `sections/quick-view.liquid:~195` `--stf-od-line: 0; /* drawer sets a rule */` và qualifier `.overlay-dialog--modal` ~227: code-reviewer xét có chết không; nếu P2 thì dời Task.04 (css-builder), không sửa ở đây. (3) Schema JSON phải hợp lệ sau khi xóa (dấu phẩy cuối khối). (4) Theme dev upload: 4 file không "Failed" (CLAUDE §13).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03c-N1 | N | `#quick-view-dialog` có class `overlay-dialog--modal`, 0 `overlay-dialog--drawer-end` trong vỏ quick view | `preview.cjs`/curl `/collections/all?view=qa-quick-view&page=2` + grep (lead chạy curl được) | code-reviewer | HTML, số đếm | B1 |
| AC-T03c-N2 | N | 1440: modal giữa màn hình, 2 cột (ảnh trái, thông tin phải); 375: 1 cột | Playwright mở từ "Choose options", ảnh chụp | functional-qa | ảnh 2 viewport | B1 |
| AC-T03c-R1 | R | `grep -rn "card_quick_view_action\|quick_view_action\|open_quick_view_drawer\|options.open_modal"` trong config/sections/snippets/blocks/locales/templates/layout = 0; diff ⊆ 4 file; `shopify theme check --path .` 0 error; `validate_theme` sạch 2 file liquid; theme dev upload 4 file 0 "Failed", trang 200 | grep, `git diff --stat`, lệnh | code-reviewer | log | DoD |
| AC-T03c-R2 | R | §0.5: 0 code chết (kể cả CSS drawer ở section, xét theo LƯU Ý 2); `{% doc %}` của `quick-view-dialog` khớp tham số thật | đọc diff, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
Nhóm P, A: không áp dụng (xóa setting/nhánh, 0 JS, 0 markup mới; markup modal đã qua AC T02b/T03a).
**Đầu ra:** vỏ luôn modal, 0 setting `card_quick_view_action`; cho T04: danh sách CSS drawer chết (nếu có).

### Task.04 — Trạng thái
- **Mục tiêu:** đang tải, lỗi, không xê dịch. liquid-builder (a: khóa + `data-*` chữ) → js-builder (b) → css-builder (c), cùng nhánh `…-t04-states` · 0,5–0,75. **Đầu vào:** T03b.
- **Làm:** (a) chữ trạng thái (đang tải/lỗi/đang thêm/đã thêm) là khóa locale, máy chủ render vào `data-*` của `[data-quick-view-status]`; (b) nút mở và nội dung `aria-busy` + status đọc chữ từ `data-*`; Add `aria-disabled` + `data-loading` (mẫu product-card); 422/mạng → status; (c) CSS giữ chỗ.
- **KHÔNG làm:** markup section ngoài LƯU Ý (0); đổi luồng 03b.
- **File được phép sửa:** `assets/quick-view.js`, `sections/quick-view.liquid` (`{% stylesheet %}` do css-builder; markup CHỈ LƯU Ý (0): class `body-md` cho span `.quick-view__price-compare`), `snippets/quick-view-dialog.liquid` (CHỈ thêm `data-*` chữ lên phần tử `[data-quick-view-status]`), `locales/en.default.json` (thêm `quick_view.loading`, `quick_view.error`; dùng lại `product_card.adding`, `product_card.added`, `product_card.add_error`, không tạo trùng).
- **LƯU Ý (lead 2026-12-11, trần JS):** người dùng nới trần `quick-view.js` = 5 KB min / 2 KB gzip (Biên bản 12-11 T04); AC-T04-R1 vế JS đo theo trần mới.
- **LƯU Ý (lead 2026-12-11):** JS không tự chứa chuỗi hiển thị (§0.5 luật 2, CLAUDE §7): mọi chữ trạng thái đi từ `data-*` do máy chủ render.
- **LƯU Ý:** (T03c-a) [P2 review T03c, css-builder] `sections/quick-view.liquid:195` `--stf-od-line: 0` là code chết (modal không đặt biến; fallback = 0): xóa. (T03c-b) [P2 nhẹ] qualifier `.overlay-dialog--modal` trong `@media (min-width: 48em)` ~227 nay luôn đúng: bỏ khi dọn; GIỮ dòng ~181 (cần 2 class thắng width overlay-dialog:124). (T03b-a) [P2 #6 review T03b] `quick-view.js` `changeVariant`/`submitForm` đang `.catch(() => {})`: hiển thị lỗi (`error.description`) vào `[role=status]`, hoàn lại radio nếu đổi biến thể lỗi; phản hồi khi submit bị chặn lúc đang tải biến thể/đang thêm (`aria-disabled`/`aria-busy`). (T03b-d) [P2 #2 review lại T03b] `open()` thay phiên không abort `ctx.pending` của phiên cũ (`quick-view.js:168-171`): lưu ctx trong session và abort cùng lúc (~30 B; rủi ro lý thuyết vì modal làm phần còn lại inert). (T03b-e) [P2 a11y T03b] đổi số lượng không được đọc tự động (ô có label, đọc khi focus): cân nhắc, không bắt buộc. (T03b-b) `product-card.js` chỉ còn dư 10 B dưới trần: T04 KHÔNG thêm byte vào file này. (T03b-c) [P2 #4 review T03b, đề xuất lead] stepper ±1 trong `quick-view.js` trùng mỏng với `cart-drawer-update.js:235–243`; tách custom element `quantity-input` dùng chung để sau (ngoài phạm vi block). (0) [P2 review T02b, dời] `.quick-view__price-compare` tự đặt `font-size: var(--stf-fs-md)`: liquid-builder gắn `body-md` cho span (markup section), css-builder bỏ font-size; stylesheet chỉ còn ~48 B dưới trần 7 KB ở cuối T02b, đo lại byte mỗi lần chạm CSS. (0b) [review T02b] legend "Tên: giá trị" render từ `option.selected_value`: đổi option phải fetch lại section (T03b) để legend khớp. (1) Đang tải đổi biến thể giữ kích thước khối. (2) `aria-disabled` để giữ focus. (3) Fetch mở hỏng: điều hướng `href`, không mở dialog rỗng. (4) [lead, T01b] vùng `[data-quick-view-status]` nằm TRONG dialog (đọc được khi mở, kể cả lỗi thêm giỏ); trạng thái đang tải TRƯỚC khi mở không được đọc qua vùng này (dialog đóng = ẩn): dùng `aria-busy`/trạng thái trên nút mở.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Trễ 2 s: có trạng thái đang tải, 3 lần bấm = 1 request; fetch mở hỏng → điều hướng `href` | Playwright `page.route` | functional-qa | log, ảnh | B2 |
| AC-T04-N2 | N | 422 giả + abort: status có lỗi, dialog mở, Add bấm lại được | Playwright | functional-qa | log, ảnh | B3 |
| AC-T04-P1 | P | CLS trang = 0: mở/đóng ×3, đổi biến thể ×3, 1440/375, chặn font, tách `hadRecentInput` | PerformanceObserver (mẫu `cart-drawer-t04-cls.cjs`) | perf-auditor | JSON | B4 |
| AC-T04-A1 | A | Status báo tải/lỗi (4.1.3); không chỉ màu (1.4.1); reduced-motion 0 animation > 0,01 s; axe 0 mọi mức ở 2 trạng thái | MutationObserver + axe | a11y-auditor | JSON | B5 |
| AC-T04-R1 | R | Lặp tầng thấp: CSS mới 0 khai báo lặp base.css (§7, §8) hoặc snippet tầng 3, trừ có chú thích; CSS ≤ 6 KB, JS trong trần T03a-P1 | bảng, `css-size`/`js-size.cjs` | code-reviewer | bảng, byte | DoD |
| AC-T04-R2 | R | Diff ⊆ 4 file của danh sách; theme check 0 error | lệnh | code-reviewer | log | DoD |
| AC-T04-R4 | R | 0 chuỗi tiếng Anh cứng trong `quick-view.js`; khóa locale mới có trong `en.default.json`, không trùng nghĩa khóa có sẵn | grep chữ cái trong literal chuỗi hiển thị của `quick-view.js`; đối chiếu khóa | code-reviewer | log grep, bảng khóa | DoD (§0.5, CLAUDE §7) |
| AC-T04-R3 | R | Code sạch: §0.5 luật 1–5 không còn phát hiện P1, áp cho cả `assets/quick-view.js` và `{% stylesheet %}` của `sections/quick-view.liquid` (một trách nhiệm; tách lớp; chỉ giao tiếp qua hợp đồng §6b; 0 bản sao logic/CSS đã có; hàm ≤ ~40 dòng, lồng ≤ 3 cấp) | đọc code, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
**Đầu ra:** thuộc tính trạng thái, khóa status.

### Task.05 — i18n
- **LƯU Ý (dời từ review T04 #5, P2):** `data-added` trên `[data-quick-view-status]` render nhưng JS không đọc (dialog đóng ngay khi thêm thành công): ghi "dự phòng" trong `{% doc %}` của `snippets/quick-view-dialog.liquid` hoặc bỏ. Hợp đồng `window.productCardQuickAdd.add` reject với object có `description` đã ghi kế hoạch §7.
- **Mục tiêu:** đủ khóa, 0 chuỗi cứng (JS lấy qua `data-*`). liquid-builder · 0,25. **Đầu vào:** khóa T01a–T04.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/quick-view.liquid`, `snippets/quick-view-dialog.liquid` (chỉ chuỗi `t`).
- **LƯU Ý:** chỉ locale `en`; không đổi khóa đã dùng.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Thiếu khóa: 0; 0 chuỗi cứng trong 3 file Liquid + `quick-view.js` | đối chiếu khóa + grep | code-reviewer | log | DoD |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, nút không cắt (1.4.10) | DOM tạm | a11y-auditor | ảnh | B5 |
| AC-T05-R1 | R | Diff ⊆ 4 file; JSON hợp lệ; theme check 0 error | `git diff` | code-reviewer | log | DoD |
| AC-T05-R2 | R | Code sạch: §0.5 luật 1–5 không còn phát hiện P1 trên phần chuỗi `t` và khóa locale thêm (0 khóa trùng nghĩa khóa có sẵn; không đổi hợp đồng §6b) | đọc diff, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD (§0.5) |
Nhóm P: N/A (chỉ chuỗi).

### Task.06 — Perf (cấp block)
- **Quyết định 2026-12-11 (người dùng "ok"):** AC-T06-P1 vế mobile tính theo tiêu chí không hồi quy so với dev (A/B xen kẽ, p > 0,05), vì dev không quick view cũng chỉ trung vị 89; ngưỡng ≥ 91 trang collection mobile chuyển thành nợ dự án ở mốc template (sau PRD-08c).
perf-auditor · 0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | Collection thật, mobile + desktop, trung vị 3: Performance ≥ 91, Accessibility = 100 | `qa/lighthouse-store.mjs` | perf-auditor | JSON | B4 |
| AC-T06-P2 | P | `/`, `/cart` giỏ 2 dòng: `quantity-input` 0 byte khác `dev`, CLS không đổi | diff, PerformanceObserver | perf-auditor | số | B4 |

### Task.07 — A11y (cấp block)
- **LƯU Ý (dời từ re-review T04, P2, css-builder nếu T07 chạm CSS):** #7 hai dòng trống liên tiếp ~424 `sections/quick-view.liquid`; #8 status lớp phủ chưa khai `z-index` (rủi ro thấp; thêm `z-index: 1` như dòng ~193 nếu ảnh có position/transform).
- **LƯU Ý (dời từ a11y T04, P2):** ở 375 khi status lỗi hiện (lớp phủ đầu cột ảnh, `sections/quick-view.liquid` ~427–437) che 215×64 px (12%) của `#quick-view-carousel-track` (vùng cuộn có tabindex); nút không bị che. Xét đẩy status khỏi vùng track hoặc `scroll-margin`. Việc chỉ người làm: NVDA/VoiceOver nghe status (Loading, Adding, lỗi 422) đọc một lần, đúng thứ tự.
a11y-auditor · 0,5; 1 trình duyệt/lượt. Không đổi file thì không nhánh.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Modal × 375/1440 (drawer N/A từ 12-11): axe 0 mọi mức; bàn phím mở → radio → stepper → Add → drawer → Esc (2.1.1, 2.4.3, 2.4.7, 2.4.11); 400% 0 cuộn ngang; forced-colors thấy ô chọn/disabled/focus | Playwright + axe | a11y-auditor | JSON, ảnh | B5 |
| AC-T07-A2 | A | NVDA/VoiceOver đọc tên dialog, legend, hết hàng, đang tải, lỗi | nghe | người dùng | ghi chú | B5 (CHỜ NGƯỜI) |

## 4. Rủi ro (kèm mặc định)
1. **Đã quyết 2026-12-11:** CSS quick view ở stylesheet section, JS chèn thẻ `data-section-stylesheet` (T03a). Rủi ro: local không chứng minh được, preview online hay 429. MĐ: AC-T03a-N3 (a) thất bại → lead quay về CSS ở vỏ; 429 → nợ kiểm.
2. JS > 4 KB hoặc CSS > trần 20%: lead chốt lại (CLAUDE §14).
3. `option_values` hỏng cùng `section_id`: dùng `?variant=` (§5), báo lead.

## 5. Câu hỏi mở
1. (lead, ĐÃ QUYẾT 2026-12-10) Handle collection cho fixture: theo MĐ, liquid-builder chọn và ghi handle vào báo cáo T01a.
2. (ĐÃ QUYẾT 2026-12-11) Drawer bỏ hẳn: quick view luôn modal, setting `card_quick_view_action` xóa (Task.03c). Phần "setting tắt" (gỡ vỏ): mô phỏng trong DOM, kiểm thật qua editor ở mốc template.
3. (người dùng) Store có sản phẩm hết một phần/hết hẳn/1 biến thể? MĐ: thiếu → phần đó của T02a-N1, T03b-N1 CHƯA KIỂM, nợ (quyền 2026-11-29).
4. (lead, ĐÃ QUYẾT 2026-12-10: có) Thẻ nhận tham số `quick_view` từ main-collection (nơi khác giữ nguyên)? MĐ: có (codebase-map 0b; tránh thêm JS ở trang không vỏ).
5. [ĐÃ QUYẾT 2026-12-11, người dùng "ok": A + nới trần product-card.js lên +0,6 KB nếu đo vượt] (người dùng) Dùng chung luồng thêm giỏ giữa `product-card.js:46–95` và `quick-view.js` (§0.5.4)? MĐ: A, nới trần `product-card.js` lên +0,6 KB nếu đo vượt.
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A: `product-card.js` lộ hàm dùng chung (vd. gắn vào `window.productCardQuickAdd`, đối tượng đang làm cờ) cho `quick-view.js` gọi | một nơi duy nhất cho luồng thêm giỏ; hợp §0.5.4 | thêm vài chục byte vào file lúc tải đã sát trần (+503 B/512 B): cần nới trần hoặc gọn chỗ khác; T03b thêm `product-card.js` vào file được phép | có, nếu nới trần được duyệt |
| B: chép luồng vào `quick-view.js` | không đụng file lúc tải | vi phạm §0.5.4 (P1/P2); sửa luồng phải làm hai nơi | không (trái §0.5) |
Đề xuất: A; chấp nhận mất thêm ≤ ~0,1 KB lúc tải để có một nguồn duy nhất.

## Lịch sử thay đổi
- 2026-12-11, task-planner (lead quyết, lệch nhỏ, không đổi hợp đồng): T04 thêm bước liquid-builder (chữ trạng thái = khóa locale render vào `data-*` của `[data-quick-view-status]`), file được phép 2 → 4, KHÔNG làm sửa lại, AC-T04-R2 sửa, thêm AC-T04-R4.
- 2026-12-11, task-planner (người dùng yêu cầu bỏ drawer): thêm Task.03c + 4 AC, bảng mục 0/1; T01b "Làm", T02b Làm/AC-N1 (vế drawer N/A, kết quả ĐẠT giữ), T07-A1 chỉ modal, mục 2, Câu hỏi mở #2 ĐÃ QUYẾT. T04 phụ thuộc 03c.
- 2026-12-11, task-planner: §0.5 áp từ T03b (người dùng ok) — thêm AC R §0.5 T03b/T04/T05, LƯU Ý T03b, Câu hỏi mở dùng chung luồng thêm giỏ.
- 2026-12-11 (vòng sửa T02b, người dùng "ok"): T02b mở markup section cho class preset/visually-hidden/swatch + legend giá trị chọn, thêm AC-T02b-N3, P1 trần 7 KB, R2 theo file mới; rộng 1024 chấp nhận tới FR-QV-2; lệch chấp nhận ghi Biên bản.
- 2026-12-10: tạo mới, DỰ THẢO (task-planner).
- 2026-12-11: theo Biên bản (CSS sang stylesheet section): T02b (file, Mục tiêu/Làm, LƯU Ý 1, AC N2/P1/R2), T03a (Làm, LƯU Ý 7, AC mới N3), T04 (file css), bảng §1 (B1), rủi ro 1. AC khác giữ nguyên.
- 2026-12-11: T02a GT: lead chấp nhận giới hạn slide 1 = ảnh biến thể chỉ trong 8 ảnh đầu (P2, phương án B của review). AC-T02a-N1 ca 3 nợ kiểm (store không có tổ hợp thiếu biến thể; nhánh nil đã đọc code).
- 2026-12-10: lead sửa AC-T02a-N1 ca "không tồn tại" (builder thử thật: id rác → Shopify trả biến thể mặc định, không nil). Chấp nhận lệch T02a: ẩn fieldset khi `has_only_default_variant or variants.size == 1`; carousel tối đa 8 ảnh, slide 1 = ảnh biến thể chọn. Không có sản phẩm hết hẳn trong store → ca đó nợ kiểm.
- 2026-12-10: lead: `data-quick-view-src` dời từ T01b sang T03a (asset_url tới file chưa có = MissingAsset, theme check error); status đặt trong body dialog (lệch nhỏ T01b, chấp nhận).
- 2026-12-10: lead duyệt G2a; câu 1, 4 theo MĐ; câu 2, 3 người dùng "ok" theo MĐ (mô phỏng DOM, kiểm thật qua editor ở mốc template; thiếu dữ liệu hết hàng → nợ kiểm).
