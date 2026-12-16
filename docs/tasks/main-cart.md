# main-cart — kế hoạch task (PRD-18)
Nguồn: `docs/specs/main-cart.md`, `docs/plans/main-cart.md` (ĐÃ CHỐT 2026-12-15, B). 2026-12-15, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ. 12.2: (1) có JS; (2) sửa `cart-drawer-update.js`, `cart-line-item`, `site-footer`; (3) trạng thái có hàng/rỗng/đang cập nhật/lỗi > 3; (4) ảnh dòng 1 có thể LCP; (5) giỏ động → vi phạm cả 5.
**Rủi ro perf:** (a) có: ảnh dòng 1 trong viewport đầu · (b) có: `cart-page.js` defer · (c) có: thay HTML, lỗi dòng, xóa hết → rỗng · (d) có: footer, CSS `cart-line-item` (drawer mọi trang) → perf-auditor cấp block: **có**.
Ước tính 4–5,5 ngày, ban đầu, chưa hiệu chỉnh. Tách 01, 03: gộp > 1 ngày; hồi quy footer/drawer có nhánh riêng (mất +2 lượt kiểm, chấp nhận).

| Task | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|
| 01a Logo | liquid-builder | `payment-icons`, footer | 0,3–0,5 | `dev`@49bed4c | `feat/PRD-18-main-cart-t01a-frame` |
| 01b Khung | liquid-builder | section, 4 block, cart.json, cart-line-item, locale | 0,75–1 | 01a | `…-t01b-frame` |
| 02 Style | css-builder | stylesheet section + 4 block | 0,75–1 | 01b | `…-t02-content-style` |
| 03a Module | js-builder | `cart-drawer-update.js` | 0,5–0,75 | 02 | `…-t03a-behavior` |
| 03b Loader | js-builder | `cart-page.js`, section | 0,5–0,75 | 03a | `…-t03b-behavior` |
| 04 Trạng thái | js + css-builder | section, module | 0,3–0,5 | 03b | `…-t04-states` |
| 05 i18n | liquid-builder | 2 locale | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | perf-auditor (a–d) | — | 0,25 | 05 | `perf/PRD-18-main-cart-t06` nếu đổi file |
| 07 A11y | a11y-auditor | — | 0,25–0,5 | 05 | `a11y/PRD-18-main-cart-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 18-1 | T01b-N1, T01b-A1, T02-N1, T02-N2 | N, A |
| 18-2 | T03b-N1, T03b-A1, T04-N1, T04-A1 | N, A |
| 18-3 | T01b-N2, T02-N3 | N |
| 18-4 | T01b-R3, T03a-N1, T03a-A1, T03b-N2 | N, A, R |
| 18-5 | T01b-P1, T02-P1, T02-P2, T03a-P1, T03b-P1, T04-P1, T06-P1, T06-P2 | P |
| 18-6 | T01a-A1, T01b-A1, T02-A1, T03b-A1, T04-A1, T05-A1, T07-A1, T07-A2 | A |
| 18-7 | T01a-N1, T01b-N1, T01b-N3 (CHỜ NGƯỜI) | N |
Lỗ hổng: 0.

## 2. Thứ tự, quy ước kiểm, hợp đồng
01a → 01b → 02 → 03a → 03b → 04 → 05 → 06 ∥ 07. Dùng, KHÔNG sửa: `button`, `icon`, `quantity-input`, `sections/cart-drawer.liquid`, `assets/cart-drawer.js`, base.css, `config/*`.
- **ENV**: chạy từ `tools/`, `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… CART_VARIANT_IDS=<3 id cố định> MSYS_NO_PATHCONV=1`; seed `qa/cart-drawer-seed.cjs`; mỗi lúc một agent.
- **F1** `/cart` giỏ 2 dòng; `main-cart` là section đầu template, H1 + dòng 1 trong viewport đầu 1440×900 và 375×812. **F2** `/cart?view=qa-main-cart` (`templates/cart.qa-main-cart.json`, 01b tạo, KHÔNG stage): 4 block thứ tự đảo, giỏ 1 dòng tên 120 ký tự, không ảnh.
- **Không tính** (mọi AC đếm/đo): `#CartDrawer` (trừ AC hồi quy drawer), header/footer, log script Shopify, banner cookie.
- Script mới `tools/qa/main-cart-*.cjs`, `payment-icons-footer.cjs`: NGƯỜI KIỂM tạo + dòng README. Còn lại đã có (ls 12-15).
- **Hợp đồng DOM/JS:** gốc `<cart-page id="MainCart-{{ section.id }}" data-section-id data-update-src data-error-network>`; trong gốc `<p data-cart-live aria-live="polite">` (ngoài vùng thay), `<div data-cart-content data-live-updated data-live-removed>` (vùng thay: mọi thứ dưới H1), `<ul data-cart-items tabindex="-1">`; form `MainCart-Form-{{ section.id }}`; dòng `id_prefix: 'CartPage'` (drawer `CartLine`). **`cart:updated`** (document, `detail.source` = id gốc): module phát MỘT lần/chuỗi có ≥ 1 change/update thành công; KHÔNG phát ở `refresh()` hay lỗi. **`cart:refresh`** (có sẵn, drawer nghe): chỉ `cart-page.js` phát khi nhận `cart:updated` của chính nó. `cart:updated` nguồn khác → trang `refresh()`. Không vòng lặp vì `refresh()` không phát.
- MCP 12-15: bundled `sections` ≤ 5 (api/ajax/section-rendering).

## 3. Chi tiết từng task
Mọi task: **Task xong khi** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng của lead qua. Lượt kiểm = cột Người kiểm.

### Task.01a — Khung: `payment-icons` + footer
- **Mục tiêu:** một nguồn markup logo. **Agent:** liquid-builder (kèm CSS tầng 3 để footer không vỡ giữa nhánh) · 0,3–0,5 · **Đầu vào:** kế hoạch §6b; `site-footer.liquid:142-149, 262-272, 320-323`.
- **Làm:** snippet `{% doc %}` `class`, `label`; `ul.payment-icons[role=list] > li > payment_type_svg_tag` khi `shop.enabled_payment_types.size > 0`; CSS: icon cao `--stf-size-24`, gap `var(--stf-payment-icons-gap, var(--stf-space-8))`; footer gọi snippet `class: 'site-footer__payment'`, gỡ luật icon trùng, đặt gap 16 + grid-area ở lớp footer.
- **KHÔNG làm:** block `_cart-payment-icons` (01b), setting footer.
- **File được phép sửa:** `snippets/payment-icons.liquid`, `sections/site-footer.liquid`, `docs/specs/main-cart.md`, `docs/plans/main-cart.md`, `docs/tasks/main-cart.md`.
- **LƯU Ý:** (1) Lead giao design-fidelity-qa chụp baseline footer trên `dev`@49bed4c TRƯỚC khi builder sửa. (2) Gap footer 16 ≠ trang 8 (spec §2.2f): khác qua custom property. (3) Giữ khóa `site_footer.payment_methods`.

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T01a-N1 | N | Footer in logo như trước | `qa/payment-icons-footer.cjs` `/` 1440, 375: số `li`, `outerHTML` SVG bằng baseline, rect icon lệch 0 px. Không tính class `ul` mới | design-fidelity-qa | JSON | 18-7 |
| T01a-P1 | P | Footer không nặng hơn | `node qa/css-size.cjs ../sections/site-footer.liquid ../snippets/payment-icons.liquid`: min ≤ 2.848 (2.788 + 60) | code-reviewer | log | DoD 02 |
| T01a-A1 | A | Giữ tên truy cập | AX: `list` "Payment methods", mỗi SVG có tên; axe `.site-footer` 0 vi phạm | design-fidelity-qa | JSON | 18-6 |
| T01a-R1 | R | 0 khai báo lặp base.css §7–8; `theme check --path .` 0 error; `stylesheet-comments.cjs` 0 | bảng, log | code-reviewer | bảng | DoD |
| T01a-R2 | R | §0.5 luật 1–5 không P1 | bảng luật | code-reviewer | bảng | DoD |
**Bàn giao:** `render 'payment-icons', class:, label:`; `--stf-payment-icons-gap`.

### Task.01b — Khung: section, 4 block, template
- **Mục tiêu:** markup + schema; đủ không JS. **Agent:** liquid-builder · 0,75–1 · **Đầu vào:** 01a; kế hoạch §3–5; mục 2.
- **Làm:** H1; hàng tiêu đề cột `aria-hidden="true"` (nhãn ô đã nêu tên cột); `cart-line-item` với `stepper: true`, `id_prefix: 'CartPage'`, `image_loading: 'eager'` khi `forloop.first`; nút Update dưới bảng; `<aside aria-labelledby>` + `{% content_for 'blocks' %}`; schema `"blocks"` 4 type, `"settings": []`.
- 4 block `settings: []`, một preset không settings, gốc mang `block.shopify_attributes`: Totals (subtotal `money`, total `money_with_currency`, taxes), Note (theo `settings.cart_note`, `<label>`), Checkout, Payment (`payment-icons`). `cart.json` 4 block. Khóa locale tối thiểu; tạo F2.
- **KHÔNG làm:** CSS bố cục (02), JS, `quantity-input`.
- **File được phép sửa:** `sections/main-cart.liquid`, `blocks/_cart-totals.liquid`, `blocks/_cart-note.liquid`, `blocks/_cart-checkout-button.liquid`, `blocks/_cart-payment-icons.liquid`, `snippets/cart-line-item.liquid`, `templates/cart.json`, `locales/en.default.json`, `locales/en.default.schema.json`.
- **LƯU Ý:** (1) `cart-line-item` CHỈ thêm tham số `image_loading` mặc định `'lazy'` (ảnh cứng `lazy` :37; 18-5); drawer không truyền → HTML giữ nguyên. (2) LCP theo `forloop.first`, không `section.index`. (3) Mọi thứ dưới H1 trong `<form>` (checkout POST kèm `updates[]`, note). (4) Không stage F2 (mục 4).

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T01b-N1 | N | Block theo thứ tự template; giỏ trống không in tóm tắt | `qa/main-cart-t01.cjs` 1440: F1 Totals, Note, Checkout, Payment; F2 đảo; 0 dòng → 0 `aside` + thông điệp + nút | functional-qa | JSON | 18-1, 18-7 |
| T01b-N2 | N | Không JS: số + Update, xóa, Checkout chạy | `node qa/cart-nojs.cjs chromium` và `firefox`: mọi bước /cart.js đúng | functional-qa | log | 18-3 |
| T01b-N3 | N | Editor thêm/xóa/kéo block không lỗi | người dùng thử `/cart`, 4 thao tác | người dùng | ảnh | 18-7 |
| T01b-P1 | P | Ảnh dòng 1 eager, dòng 2 lazy, có width/height; ≤ 25 node/dòng, `aside` ≤ 60 | script N1, F1 | functional-qa | JSON | 18-5 |
| T01b-A1 | A | 1 `h1`, `aside` có tên, 0 id trùng khi drawer mở (1.3.1, 4.1.2); axe `.main-cart` 0 | script N1, F1 | functional-qa | JSON | 18-6 |
| T01b-R1 | R | `"settings": []` 5 file; `node tools/qa/preset-dupes.cjs` "Preset trùng default: 0"; `git diff config/` rỗng | log | code-reviewer | log | §0.2 |
| T01b-R2 | R | §0.5 luật 1–5 không P1; theme check 0 error | bảng | code-reviewer | bảng | DoD |
| T01b-R3 | R | HTML drawer không đổi | `curl /?sections=<id drawer>` trước/sau, 2 dòng: diff 0 (trừ token) | code-reviewer | diff | 18-4 |
**Bàn giao:** mục 2; class 4 block, `.main-cart__update`.

### Task.02 — Nội dung + style
- **Mục tiêu:** hai cột / một cột < 48em, bảng dòng 3 cột riêng trang. **Agent:** css-builder · 0,75–1 · **Đầu vào:** 01b; kế hoạch Quyết định 3; spec §3–4.
- **Làm:** rộng ≤ `--stf-size-1200`; tóm tắt viền + đệm `--stf-space-40`, rộng 384–480; dòng 3 cột chỉ trong `.main-cart` (gợi ý `.cart-line-item__info { display: contents }` + grid-area); `@media (scripting: none)` ẩn `.quantity-input__button`; `@media (scripting: enabled)` ẩn `.main-cart__update`; CSS 4 block.
- **KHÔNG làm:** sửa stylesheet `cart-line-item`/`quantity-input`/drawer; `{% style %}`.
- **File được phép sửa:** `sections/main-cart.liquid`, 4 file `blocks/_cart-*.liquid` (chỉ stylesheet + `{% comment %}` trên nó).
- **LƯU Ý:** (1) Không JS = media `scripting` (tiền lệ `product-form.liquid:161`, `product-recommendations.liquid:92`): thuần CSS, 0 CLS. (2) Đè snippet bằng 2 class gốc `.main-cart …` (thứ tự bundle không chắc), không `!important`. (3) Viền ô `--stf-input-border`. (4) Chữ theo preset (`heading-7xl`, `body-sm`).

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T02-N1 | N | Khớp thiết kế 1440 | `qa/main-cart-fidelity.cjs` F1 1440 scheme-1: lệch ≤ 4 px cột, tóm tắt, stepper, nút; 0 P0/P1 | design-fidelity-qa | ảnh, JSON | 18-1 |
| T02-N2 | N | < 768 một cột, bảng trước | F1/F2 375, 320: `scrollWidth ≤ clientWidth`, tên dài xuống dòng | design-fidelity-qa | JSON | 18-1 |
| T02-N3 | N | JS tắt: −/+ `display:none`, Update hiện; JS bật ngược lại | computed, Chromium + Firefox | design-fidelity-qa | JSON | 18-3 |
| T02-P1 | P | CSS 5 file ≤ 3.650 B min (12-15 sau T04 3.635; trước 3.500, 2.200) | `node qa/css-size.cjs` | code-reviewer | log | 18-5 |
| T02-P2 | P | CLS lúc tải trong `.main-cart` ≤ 0.01 | `qa/main-cart-cls.cjs` F1 1440/375 × 2, chặn font | perf-auditor | JSON | 18-5 |
| T02-A1 | A | Viền ô ≥ 3:1, chữ phụ ≥ 4.5:1 scheme-1/2 (1.4.3, 1.4.11); −/+/xóa ≥ 24×24 (2.5.8); axe 0 ở 1440/375/320 | công thức + axe | a11y-auditor | JSON có số | 18-6 |
| T02-R1 | R | 0 khai báo lặp base.css §7–8 hoặc snippet tầng 3 (trừ có chú thích); 0 hex/px cứng (grep) | bảng | code-reviewer | bảng | DoD |
| T02-R2 | R | §0.5 luật 1–5 không P1; `stylesheet-comments.cjs` 0; theme check 0 | bảng, log | code-reviewer | bảng | DoD |
**Bàn giao:** class bố cục, số byte CSS đo được.

### Task.03a — Tổng quát hóa `cart-drawer-update.js`
- **Mục tiêu:** một module cho drawer và trang. **Agent:** js-builder · 0,5–0,75 · **Đầu vào:** 02; kế hoạch §6b.
- **Làm:** `attach(el, signal, scope = DRAWER)`, `scope = { content, live, items, empty, note, errorPrefix, title?, footer?, count? }`, `DRAWER` = id hiện tại; thiếu `content` → no-op (bỏ điều kiện `dialog`); bước tiêu đề/footer overlay/`details`/bong bóng chỉ chạy khi có khóa; phát `cart:updated`.
- **KHÔNG làm:** `cart-page.js`; sửa `cart-drawer.js`.
- **File được phép sửa:** `assets/cart-drawer-update.js`.
- **LƯU Ý:** (1) Lỗi dòng tìm TRONG `el` theo `errorPrefix`, không `getElementById` toàn trang. (2) Giữ hàng đợi một request, `sent/want` (impact-map: đổi id = lỗi im lặng). (3) `apply` ~50 dòng → tách bước drawer (≤ ~40).

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T03a-N1 | N | Drawer như trước | `node qa/cart-drawer-t03b-n1.cjs out.json chromium main` và `s422 <id>`, trang `/`: PASS như PRD-07; `cart:updated` = 1/chuỗi | functional-qa | JSON | 18-4 |
| T03a-P1 | P | Module +≤ 400 B gz | `node qa/js-size.cjs ../assets/cart-drawer-update.js` ≤ 2.717 (gốc 2.317); `cart-drawer.js` 785 không đổi | code-reviewer | log | 18-5 |
| T03a-A1 | A | Drawer giữ live + focus | `node qa/cart-drawer-t04-n1.cjs`: kết quả như PRD-07 | functional-qa | JSON | 18-4 |
| T03a-R1 | R | 1 file; 0 `#CartDrawer-` ngoài hằng `DRAWER` | diff, grep | code-reviewer | log | DoD |
| T03a-R2 | R | §0.5 luật 1–5 không P1 | bảng | code-reviewer | bảng | DoD |
**Bàn giao:** `attach(el, signal, scope)`, khóa scope, `cart:updated`.

### Task.03b — Loader `cart-page.js` + đồng bộ
- **Mục tiêu:** cập nhật không tải lại, module nạp theo ý định. **Agent:** js-builder · 0,5–0,75 · **Đầu vào:** 03a.
- **Làm:** custom element `cart-page`, `AbortController`; chặn submit khi submitter ≠ `checkout`; `import()` khi `pointerenter`/`focusin` vào `[data-cart-items]`; click/change trước khi module sẵn thì phát lại (tiền lệ `main-product-loader.js:26`); sự kiện mục 2; `<script defer>` trong `main-cart`.
- **KHÔNG làm:** style trạng thái; sửa drawer.
- **File được phép sửa:** `assets/cart-page.js`, `sections/main-cart.liquid` (thẻ script, `data-*` gốc).
- **LƯU Ý:** (1) Editor thay gốc → `disconnectedCallback` hủy hết. (2) Xóa bằng link khi module chưa sẵn: `preventDefault` + phát lại. (3) Bong bóng do drawer cập nhật qua `cart:refresh` (không chép template đếm, §0.5 luật 4). (4) (lead G2a) `import()` lỗi → loader THÔI chặn submit và thôi `preventDefault` link xóa, để form/link gốc chạy (gõ số + Enter vẫn cập nhật bằng POST); kiểm trong T03b-N1 bằng `page.route` chặn module. (5) (lead 12-15, từ code-reviewer T03a) Scope trang PHẢI truyền `errorPrefix: 'CartPage-Error-'` (không có mặc định ngoài DRAWER); bỏ `title/footer/count`. Module còn selector cứng `.overlay-dialog__body/__panel` (giữ cuộn) và `.cart-drawer__note` (chỉ chạy khi có `footer`): trang KHÔNG dùng các class này; nếu cần giữ cuộn trên trang thì thêm khóa scope tùy chọn (`body`) trong `cart-drawer-update.js` (cho phép sửa file này ở T03b cho mục đó). Bong bóng header: drawer cập nhật qua `cart:refresh` (LƯU Ý 3).

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T03b-N1 | N | −/+/gõ+Enter/xóa: số, tổng dòng, subtotal/total, bong bóng khớp `/cart.js`, 0 điều hướng, kể cả click đầu | `qa/main-cart-func.cjs` F1, Chromium + Firefox | functional-qa | JSON | 18-2 |
| T03b-N2 | N | Đồng bộ hai chiều, không vòng lặp | cùng script, drawer mở: đổi trang → drawer khớp và ngược lại; mỗi thao tác ≤ 2 request `change.js`+`?sections`, `cart:updated` = 1 | functional-qa | JSON | 18-4 |
| T03b-P1 | P | Loader ≤ 800 B gz (chốt lại 12-15 sau lần đo đầu 760; trước 500); 0 request module lúc tải | `node qa/js-size.cjs ../assets/cart-page.js`; F1 không tương tác: 0 request `cart-drawer-update.js` | perf-auditor | log, HAR | 18-5 |
| T03b-A1 | A | Enter/Space chạy (2.1.1); focus giữ điều khiển, xóa → dòng kế/`[data-cart-items]` (2.4.3); 0 bẫy (2.1.2) | Tab thật F1 | a11y-auditor | JSON | 18-2, 18-6 |
| T03b-R1 | R | 10 lần thay gốc → listener `document` không tăng | CDP `getEventListeners` | functional-qa | JSON | DoD 03 |
| T03b-R2 | R | §0.5 luật 1–5 không P1; chỉ 2 file | bảng, diff | code-reviewer | bảng | DoD |
**Bàn giao:** `aria-busy` trên `[data-cart-content]`; lỗi vào `#CartPage-Error-<key>`.

### Task.04 — Trạng thái
- **Mục tiêu:** busy, lỗi, xóa hết → rỗng, không xê dịch. **Agent:** js-builder (hook) + css-builder · 0,3–0,5 · **Đầu vào:** 03b.
- **Làm:** `[data-cart-content][aria-busy='true']` chỉ mờ ảnh, `cursor: progress`; lỗi dòng không đẩy cột; rỗng: focus thông điệp; lỗi mạng vào live.
- **KHÔNG làm:** đổi markup dòng; animate thuộc tính layout.
- **File được phép sửa:** `sections/main-cart.liquid` (stylesheet, `tabindex="-1"` thông điệp rỗng), `assets/cart-drawer-update.js` (hook scope nếu thiếu).
- **LƯU Ý:** (1) Ép trạng thái: `page.route` treo `change.js` (busy), nhập 9999 (422), abort (mạng). (2) Chỉ `opacity`, tôn trọng `prefers-reduced-motion`. (3) Lỗi có chữ, không chỉ màu. (4) (lead 12-15, từ code-reviewer T02 vòng 1) T02 bỏ `grid-row:3` của `.cart-line-item__error` (dựa auto-placement): chụp một dòng CÓ lỗi ở bố cục container ≥ 35rem (4 cột) và hẹp (2 cột) + 320 px: lỗi ở hàng dưới cùng, trải đủ cột, không tràn ngang.

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T04-N1 | N | Ép được busy, 422, mạng, xóa hết | `qa/main-cart-states.cjs` F1: lỗi dưới đúng dòng; rỗng in thông điệp + nút | functional-qa | ảnh, JSON | 18-2 |
| T04-P1 | P | CLS ≤ 0.1 mỗi trạng thái trong `.main-cart` | `qa/main-cart-cls.cjs states` 1440/375. Không tính shift trong 500 ms sau input | perf-auditor | JSON | 18-5 |
| T04-A1 | A | Live đọc updated/removed/lỗi 1 lần (4.1.3); axe 0 ở busy/lỗi (sau `settle`) | script a11y | a11y-auditor | JSON | 18-6 |
| T04-R1 | R | 0 khai báo lặp base.css/snippet; §0.5 không P1; diff có lý do (U3) | bảng | code-reviewer | bảng | DoD |
**Bàn giao:** danh sách trạng thái đã phủ.

### Task.05 — i18n
- **Mục tiêu:** 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** 04.
- **Làm:** `cart.page.product|quantity|total|subtotal|summary|payment_title`, `main_cart.blocks.*`; dùng lại `cart_drawer.live_*|error_network|note_label|checkout`.
- **KHÔNG làm:** khóa trùng nghĩa. **File được phép sửa:** 2 file `locales/en.default*.json`, 5 file liquid 01b (chỉ thẻ `t`).
- **LƯU Ý:** chỉ có `en.default*`; `t` tự escape (CLAUDE §13). (lead, P2 code-reviewer T01b #2) bỏ `| escape` sau `| t: count: …` ở `sections/main-cart.liquid:19,22` (escape kép; bản sao từ drawer — drawer để `docs/refactor-backlog.md`). (P2 #4) block Note/Payment tự ẩn khi `cart_note` tắt / shop không có phương thức thanh toán → doc-writer ghi ở C2.

| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| T05-N1 | N | 0 chuỗi cứng (kể cả `aria-*`) trong 5 file + `cart-page.js` | grep | code-reviewer | grep | DoD 05 |
| T05-A1 | A | Chuỗi 1,5× ở 320 không tràn, nút không cắt | DOM tạm F1 | a11y-auditor | JSON | 18-6 |
| T05-R1 | R | theme check 0 error, 0 khóa thiếu/thừa | log | code-reviewer | log | DoD |

### Task.06 — Perf (cấp block)
| T06-P1 | P | JS lúc tải `/cart` = gốc `dev`@49bed4c + ≤ 800 B gz (12-15, trước 500) | coverage F1 mobile | perf-auditor | JSON | 18-5 |
| T06-P2 | P | Long task khi cập nhật ≤ 50 ms (CPU×4, trung vị 5) | script T03b | perf-auditor | JSON | 18-5 |
Lighthouse ở mốc template.

### Task.07 — A11y (cấp block)
| T07-A1 | A | axe 0 vi phạm mọi mức: nghỉ/Tab/busy/lỗi × 1440/375/320, drawer đóng/mở | `qa/main-cart-a11y.cjs` | a11y-auditor | JSON | 18-6 |
| T07-A2 | A | Bàn phím trọn luồng, 400%, forced-colors; NVDA/VoiceOver CHỜ NGƯỜI | ảnh | a11y-auditor | ảnh | 18-6 |
Lighthouse ở mốc template.

### FX-C1 — CLS khi xóa hết (fix sau C1, người dùng "Đồng ý" A 12-15; nhánh fix/ xếp chồng t05)
- **Làm:** css-builder thêm `min-block-size` (đơn vị viewport, ví dụ `100svh`) vào luật `.main-cart` có sẵn trong `{% stylesheet %}` của `sections/main-cart.liquid`. **File được phép sửa:** chỉ `sections/main-cart.liquid` (khối stylesheet + `{% comment %}` ngay trên). **KHÔNG:** markup, JS, module chung, base.css.
| ID | Nhóm | Tiêu chuẩn | Kiểm + ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|---|
| FX-N1 | N | CLS tính được TOÀN TRANG ca xóa hết (F1 2 dòng, xóa dòng 2 rồi 1) ≤ 0.1 ở 1440 và 375, 2 lần/viewport. Không tính: shift lúc tải trang | `node qa/main-cart-cls-empty-all.cjs 2 <out>` thoát 0 (trước sửa: thoát 1, 0.284) | css-builder (U2 PASS) + lead xác nhận | JSON |
| FX-P1 | P | CSS 5 file ≤ 3.700 B min (cách đo như T02-P1) | đo | code-reviewer | số |
| FX-A1 | A | Không hồi quy: axe 0 và scrollWidth ≤ viewport ở 320/375/1440 trạng thái nghỉ + giỏ rỗng; CLS lúc tải trong .main-cart vẫn 0 | `main-cart-a11y.cjs` states rest; `main-cart-cls.cjs` | lead | JSON |
| FX-R1 | R | Diff chỉ thêm khai báo vào luật có sẵn (+ dòng comment lý do trên thẻ); 0 chú thích trong stylesheet; theme check 0 error; không lặp base.css | git diff, `node qa/stylesheet-comments.cjs`, theme check | code-reviewer | log |

## 4. Rủi ro (kèm mặc định)
1. `templates/cart.qa*.json` chưa gitignored → lead thêm `.gitignore` trước T01b.
2. Thêm hàng từ product-card trên `/cart` chỉ refresh drawer → trang lệch đến khi tải lại (chấp nhận).
3. Bỏ drawer khỏi overlay-group → bong bóng không cập nhật từ trang (chấp nhận).
4. Loader lỗi mạng: −/+ chết, Update ẩn; Checkout vẫn gửi số đã gõ (chấp nhận).

## 5. Câu hỏi mở
1. Merchant xóa block Checkout → trang không có nút thanh toán: chấp nhận? — người dùng TRẢ LỜI 12-15 "oke": chấp nhận (block Checkout xóa được).
2. Trần CSS 2.200 B gồm `payment-icons`? — lead TRẢ LỜI 12-15: không; `payment-icons` đo riêng ở T01a-P1.

## Lịch sử
- 2026-12-15: tạo (task-planner).
- 2026-12-15 (lead, sau builder T01b, U1): (a) T01b-A1 "0 id trùng" GIỮ, áp cho CẢ id SVG: `payment_type_svg_tag` sinh `id="pi-*"` + `aria-labelledby="pi-*"` + `url(#pi-paint*)` → trên `/cart` footer + block trùng id ARIA (axe/Lighthouse `duplicate-id-aria` → tụt a11y 100). Sửa ở snippet `payment-icons` (thêm tham số tùy chọn `id_suffix`: thay `id="pi-`, `aria-labelledby="pi-`, `url(#pi-` bằng bản có hậu tố; footer KHÔNG truyền → outerHTML footer không đổi; block truyền `block.id`). Lead cho phép sửa `snippets/payment-icons.liquid` trong T01b (ngoài danh sách gốc). (b) T01b-P1 đếm node: dòng ≤ 30 (markup có sẵn của `cart-line-item`+`quantity-input` = 29, task không thêm node vào snippet); `aside` ≤ 60 **Không tính** cây con `.payment-icons` (đếm và ghi riêng). (c) T01b-P1 ảnh: seed đảo thứ tự `CART_VARIANT_IDS` để dòng 1 có ảnh. (d) Class block theo BEM riêng (`cart-totals`, `cart-note`, `cart-checkout`, `cart-payment`) — duyệt. (e) `qa/cart-nojs.cjs` selector cũ: functional-qa cập nhật script. (f) code-reviewer P2 #3: builder thêm `.main-cart__lines/__summary` vào luật grid sẵn có + `display:block` cho `cart-page` — lead duyệt giữ (thay class cũ trong luật đã có, custom element mặc định inline); Task.02 viết bố cục thật. P2 #1 `data-update-src` → Task.03b (đã có trong kế hoạch).
- 2026-12-15 (lead, sau css-builder T02): LƯU Ý (4) Task.02 sửa `heading-7xl` → `display-7xl` (base.css không có `.heading-7xl`; `.display-7xl` dùng `--stf-fs-7xl` = 56 desktop đúng spec §13). Cho liquid-builder thêm class vào `<h1>` của `sections/main-cart.liquid` trong T02 (ngoài phạm vi "chỉ stylesheet"). T02-P1 đo 3.462 B > trần 2.200 (+57%): người dùng "ok" 12-15 chốt trần mới **≤ 3.500 B** (lựa chọn A: giữ container query; chỉ nạp trên /cart). code-reviewer T02 P2: #4 bỏ `.main-cart__items` khỏi nhóm grid (dòng có viền riêng) và selector vị trí `span:first/nth/last-child` ở `.main-cart__head`, `.cart-totals__row` — lead chấp nhận (đổi sang class là sửa markup; hàng tiêu đề `aria-hidden`, thứ tự span cố định); #1/#3 sửa chú thích trong `{% comment %}` (0 byte) cùng vòng sửa T02 nếu có, không thì T05; #2 doc-writer C2 ghi hợp đồng DOM `cart-line-item__info/name/variant/actions/price/media` + 48em vào `docs/cart-line-item-liquid.md` và impact-map.
- 2026-12-15 (lead, sau design-fidelity-qa T02 lượt 1): N1 KHÔNG ĐẠT P1-1 hàng tiêu đề cột vỡ (`--stf-cli-media` chỉ khai trên `.cart-line-item`, `.main-cart__head` không thừa kế) → css-builder. Ngoài 4 mục, lead quyết theo "mặc định spec §14 áp dụng" (Biên bản Quyết định 3): (b) chữ hoa theo spec Q12 mặc định — `text-transform: uppercase` cho CART, nhãn Totals (Subtotal/Total/Taxes), nút Checkout → css-builder, THÊM vào T02; (a) khoảng trên/dưới CART theo token gần nhất với ảnh (≈ 89 mép section → đỉnh chữ, ≈ 70 đáy chữ → hàng tiêu đề) → css-builder, THÊM vào T02; (c) bo góc/weight nút Checkout = style nút chung theo setting toàn cục `--stf-button-r` (§0.2) → GIỮ, lệch có chủ đích; (e) nhãn ORDER NOTE nằm trên ô theo spec Q8 mặc định (`<label>` thật) → GIỮ; (d) gap tóm tắt 16 → P2 chấp nhận; (f) không sticky theo Q4 mặc định. Trần CSS giữ ≤ 3.500 (gộp ~100–150 B code-reviewer chỉ ra); vượt thì báo lead.
- 2026-12-15 (lead, sau code-reviewer T03a, U1 hợp đồng `cart:updated`): "KHÔNG phát khi lỗi" hiểu là chuỗi KHÔNG có thành công nào; chuỗi đã có ≥ 1 change/update thành công rồi request sau lỗi (mạng/5xx/`apply` ném) vẫn PHÁT đúng một lần (giỏ đã đổi, trang/drawer phải đồng bộ) → js-builder sửa trong T03a (P2 #1). P2 #2 khôi phục giá trị note vô điều kiện sau swap: chủ ý (note của trang nằm trong `content`) → chấp nhận. P2 #3 selector `.overlay-dialog__body/__panel`, `.cart-drawer__note` cứng → LƯU Ý (5) T03b. P2 #4 `drain` ~75 dòng lồng 4 có sẵn → refactor-backlog. impact-map (chữ ký `attach(el, signal, scope = DRAWER)`, `cart:updated`, người dùng `cart-page.js`) → doc-writer C2.
- 2026-12-15 (lead, sau js-builder T03b, người dùng "Đồng ý đề xuất A"): T03b-P1 trần 500 → 800 B gz (đo 760); T06-P1 theo đó +≤ 800. Lệch đã nhận: giữ MỘT sự kiện cuối khi chờ module (tiền lệ main-product-loader); import lỗi thì Enter đã giữ bị mất (nhấn lại thì POST), chỉ link xóa được phát lại; không thêm khóa `body` (dựa scroll anchoring) — N1 kiểm import lỗi bằng `page.route`.
- 2026-12-15 (lead, U1 T03b-R1): "listener `document` không tăng" = listener của THEME; +1 `visibilitychange` một lần (không theo số lần thay) từ `shopify-perf-kit`/script nền tảng thuộc "Không tính" mục 2 → ĐẠT. T03b-N2: "≤ 2 request" đạt theo cả hai cách (bên phát 1 `change.js` có sẵn `sections`; tổng 2). Biến thể "drawer mở rồi đổi trên trang" không có thật (dialog modal che trang), phủ bằng chiều B.
- 2026-12-15 (lead, T04): người dùng nới trần T02-P1 3.500 → 3.650 B min (luật busy +186 B). js-builder: module đủ hook, chỉ thêm tabindex thông điệp rỗng. Lỗi dòng không cần luật (snippet grid-column 1/-1).
- 2026-12-15 (lead, T06, U1): T06-P1 ĐẠT (+766 B gz so 49bed4c; tổng 5.424 B = 34% trần 16 KB; cart-drawer-update.js 0 request lúc tải). T06-P2 hiểu hai cách: (a) trung vị từng lượt 5 lần → 2/3 lượt ĐẠT, lượt 1 warm 53 ms; (b) trung vị gộp 15 mẫu/chế độ = 0 ms (first và warm). Lead chọn (b) → ĐẠT; ghi nhận ~25–35% lần thao tác có 1 long task 50–77 ms, attribution `window:unknown` → trace ở mốc template C3 (INP), không chặn block.
- 2026-12-15 (lead, T07, U1): T07-A1 ĐẠT (axe 0, 18 ô). T07-A2 ĐẠT (lead chạy lại đủ a–e, thoát 0): (a) thứ tự Tab "thị giác" = thứ tự đọc theo cột của bố cục 2 cột (dòng trái → tóm tắt phải), khớp 2.4.3 → ĐẠT; (d) link tên sp rect cao 18 px nhưng `snippets/cart-line-item.liquid` có `.cart-line-item__name::after` mở vùng chạm ≥ 24 (AC-T02-A2 drawer) và vòng 24 px không chạm mục tiêu khác → ĐẠT 2.5.8; ghi chú C1 "dòng 1 không có link" đóng (snippet luôn render `<a>` :47). NVDA/VoiceOver CHỜ NGƯỜI (kịch bản 8 bước trong docs/reports/main-cart.md).
- 2026-12-15 (lead, G2a): duyệt; thêm LƯU Ý (4) Task.03b (import lỗi → trả về form gốc; vá rủi ro 4); trả lời câu hỏi mở 2; `.gitignore` thêm `templates/cart.qa*.json`. Đường 2b: lead kiểm `git status` trên `dev` (chỉ sổ + spec/plan/tasks mới, đi cùng nhánh t01a).
- 2026-12-16 (lead, FX-C1): FX-N1 ĐẠT (CLS 0 ở 1440/375, 2 lần mỗi cỡ, lead chạy lại; trước 0.108/0.284); FX-P1 ĐẠT 3.657 B; FX-A1 ĐẠT (axe 0, scrollWidth ≤ viewport ở 320/375/1440 giỏ 2 dòng + rỗng; CLS lúc tải 0); FX-R1 ĐẠT. Script main-cart-cls-empty-all.cjs trước 12-16 luôn thoát 0 → nay thoát 1 khi trượt hoặc giỏ không xóa hết.
