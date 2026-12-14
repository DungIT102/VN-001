# product-buy-buttons — kế hoạch task (PRD-17c)
Nguồn: kế hoạch + spec `product-buy-buttons` (chốt 12-14), `pre-order-product.md` §0, codebase-map @ff00c79, impact-map. 2026-12-14, task-planner. Trạng thái: ĐÃ DUYỆT (2026-12-14, người dùng chốt Câu hỏi 1–6, xem §5).

## 0. Tóm tắt
**Đường:** ĐẦY ĐỦ (Biên bản mđ 3). 12.2 trượt (1) JS: `main-product.js` thay vùng `buy`; (2) sửa `product-form.liquid` dùng chung; (3) > 3 trạng thái (có hàng, hết biến thể, hết sản phẩm, đang thêm, lỗi, gift card); (5) biến thể động qua SRA.
**Rủi ro perf:** (a) ảnh LCP KHÔNG: block không có ảnh (spec §7) · (b) JS lúc tải CÓ: loader in cho mọi sản phẩm, +≤ 120 B gzip (7.020 → ≤ 7.220); script ví do Shopify nạp (ngoài trần theme) · (c) CÓ: ví render muộn, Sold out ẩn nút mua ngay, thay vùng `buy` · (d) CÓ: `{% stylesheet %}` vào `styles.css` mọi trang (FIX-12) → perf-auditor cấp block: **có**.

| Task | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | block mới, `product-form` (markup), section, locale | 1 | `dev` @ff00c79 | `feat/PRD-17c-product-buy-buttons-t01-frame` |
| 02 Style | có | css-builder | stylesheet snippet + block | 0,75 | 01 | `…-t02-content-style` |
| 03 Hành vi | có (`product-form.js` không cần đổi; `main-product.js` CÓ: `REGIONS` chưa có `buy`, dòng 9) | js-builder | `main-product.js`, `main-product-loader.js` | 0,5–0,75 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | liquid-builder + css-builder | `product-form` (Sold out, đang thêm, gift card) | 0,5 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | locale | 0,25 | 04 | `…-t05-i18n` |
| 06 / 07 | cấp block (rủi ro b, c, d) | perf- / a11y-auditor | — | 0,5 | 05 | `perf/`, `a11y/PRD-17c-product-buy-buttons-t06/07` nếu đổi file |
Tổng 3,5–3,75 ngày (ban đầu, chưa hiệu chỉnh).
**Fixture:** `templates/product.qa-product-buy-buttons.json` (gitignored, không stage), `?view=qa-product-buy-buttons`. P-multi (17b, id 15543187276072, có giá trị hết), P-single `qa-one-image`, P-soldout (mọi biến thể hết; T01 ghi handle vào sổ), P-gift (gift card; Câu hỏi 5). Baseline quick view: `docs/reports/product-form-core-baseline/`. Storefront: ≤ 2 AC hoặc 1 AC nhiều vế mỗi lượt, trần ~22–24 (CLAUDE §13).

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| AC-17c-1 | T01-N1, T01-N2, T01-N5, T03-N1, T03-N2, T03-N4 | N |
| AC-17c-2 (ngoại lệ: gift card + `show_gift_card_recipient` bật → không ví, T04-N4) | T01-N3, T01-N4, T03-N3 | N |
| AC-17c-3 | T04-N1, T04-N2, T04-N3 | N |
| AC-17c-4 | T04-N4, T04-A2 | N, A |
| AC-17c-5 (JS lúc tải +≤ 120 B gzip, ≤ 7.220) | T01-P1, T02-P1, T02-P2, T03-P1, T04-P1, T06-P1, T06-P2 | P |
| AC-17c-6 | T01-A1, T02-A1, T03-A1, T04-A1, T05-A1, T07-A1, T07-A2 | A |
Lỗ hổng: không còn.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → (06 ∥ 07). Chỉ cần `dev` @ff00c79 (17a, 17b đã merge). Hồi quy quick view: T01-N4, T02-N2, T04-N3.

## 3. Chi tiết từng task

### Task.01 — Khung (form tag, schema, hợp đồng DOM)
- **Mục tiêu:** static block `buy-buttons` render form mua thật trên PDP. liquid-builder · 1. **Đầu vào:** kế hoạch §0, 2–5.
- **Làm:** block (`{% doc %}`, 3 checkbox, gốc `data-product-region="buy"` + `shopify_attributes`, `form_id` `ProductForm-{{ section.id }}`); snippet: `{% form 'product', product, id: form_id, class: 'product-form', data-product-form: '' %}`, tham số `[use_payment_button]` (false = `return_to` cũ), `[show_gift_card_recipient]`, `.product-form__payment` bọc `{{ form | payment_button }}`; section: `content_for` sau picker + preset static; bỏ `unless product.has_only_default_variant` quanh thẻ script loader (in mọi sản phẩm); in `data-product-card-src="{{ 'product-card.js' | asset_url }}"` trên gốc `[data-main-product]`; khóa tối thiểu.
- **KHÔNG làm:** CSS, JS, Sold out mới (04), `templates/product.json`, `sections/quick-view.liquid` (tham số mặc định giữ hành vi).
- **File được phép sửa:** `blocks/_product-buy-buttons.liquid`, `snippets/product-form.liquid`, `sections/main-product.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `blocks/_product-variant-picker.liquid` (FIX N66: chỉ markup, bỏ noscript select), `docs/specs/product-buy-buttons.md`, `docs/plans/product-buy-buttons.md`, `docs/tasks/product-buy-buttons.md`.
- **LƯU Ý:** (1) `payment_button` CHỈ hợp lệ trên `form` của product form (https://shopify.dev/docs/api/liquid/filters/payment_button); tham số `data-…` của tag form theo https://shopify.dev/docs/api/liquid/tags/form (`id:`, `class:` thay class mặc định `shopify-product-form`); giá trị rỗng `''` cho `data-product-form` chưa xác minh → kiểm HTML ra. (2) Tag form thêm `form_type`, `utf8`, `product-id`, `enctype` (cùng nguồn): quick view chỉ được khác chừng đó. (3) N66 codebase-map: `<noscript><select name="id">` của picker + `input[name=id]` ẩn → không JS gửi 2 `id`; đo biến thể thật vào giỏ; cần sửa picker (ngoài danh sách) thì dừng báo lead (Câu hỏi 3). (4) `payment_button` in id cố định `shopify-buyer-consent`: chỉ PDP dùng ví. (5) Preset section chỉ khai `type` + `static`; giá trị mẫu ở `default`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | P-multi: đúng 1 `form#ProductForm-<section.id>[data-product-form]` action `/cart/add`; mọi radio picker có `form` = id đó; 1 `input[name=id]` = biến thể đang chọn | `curl` HTML fixture, đếm selector | functional-qa | HTML | AC-17c-1 |
| AC-T01-N2 | N | JS tắt (Playwright `javaScriptEnabled:false`), P-multi chọn biến thể ≠ mặc định qua select noscript, qty 2, Add → `/cart.js` có đúng variant đó qty 2 | script + `/cart.js` | functional-qa | log JSON | AC-17c-1 |
| AC-T01-N3 | N | `show_dynamic_checkout` bật, biến thể có hàng, không gift card: 1 `.shopify-payment-button` TRONG form; tắt (sửa fixture): 0; 0 `button[name=return_to]` trên PDP (gift card: xem T04-N4) | `curl` 2 lần, đếm | functional-qa | HTML | AC-17c-2 |
| AC-T01-N4 | N | Quick view P-multi `?section_id=quick-view`: so baseline 17r chỉ khác thuộc tính form + 3 input ẩn của tag form; còn `button[name=return_to]`, 0 `.shopify-payment-button` | diff `product-form-core-baseline/p-multi.html` | functional-qa | diff | AC-17c-2 |
| AC-T01-N5 | N | `curl` PDP P-single (1 biến thể) và P-multi: có đúng 1 `<script>` loader (`main-product-loader.js`) và `[data-main-product][data-product-card-src]` kết thúc `product-card.js` | grep HTML | functional-qa | HTML | AC-17c-1 |
| AC-T01-P1 | P | 0 `<script>`, `{% javascript %}`, `<img>` mới trong block/snippet (loader ở section không tính); DOM block ≤ 20 node, KHÔNG tính: node do Shopify sinh (input ẩn của tag form, `.shopify-payment-button` và con) và node của snippet dùng lại `quantity-input` (người dùng ok 12-14) | grep + `dom-count.cjs` | code-reviewer | log, số | AC-17c-5 |
| AC-T01-A1 | A | axe `.main-product` 1440 nghỉ 0 mọi mức (gồm `duplicate-id*`); nút có tên, ô số có nhãn (1.3.1, 4.1.2) | `a11y-main-product.cjs` trên fixture, `settle` | a11y-auditor | JSON | AC-17c-6 |
| AC-T01-R1 | R | Preset trùng default: 0 (`preset-dupes.cjs`); theme check 0 error; `validate_theme` sạch; theme dev upload 0 "Failed"; diff ⊆ danh sách | lệnh, `git diff --stat` | code-reviewer | log | DoD |
| AC-T01-R2 | R | 3 setting có lý do (kế hoạch §0, §4), 0 trùng nghĩa `settings_schema.json`, nhãn/info không kỹ thuật; §0.5 luật 1–5 không còn P1 | bảng setting + "Luật §0.5 → kết quả" | code-reviewer | bảng | §0.2, §0.5 |
**Task xong khi** (mọi task): mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng lead qua. **Lượt kiểm:** functional-qa (N1+N3+N5; N2; N4), a11y-auditor, code-reviewer. **Đầu ra:** `.product-form__payment`, `data-product-region="buy"`, 2 tham số snippet, 3 setting id, khóa tối thiểu.

### Task.02 — Style
- **Mục tiêu:** khớp spec §3–4; giữ chỗ ví. css-builder · 0,75. **Đầu vào:** T01.
- **Làm:** lưới stepper 120 + ADD co giãn + hàng mua ngay full rộng, gap `--stf-space-8` (Q4); cao `--stf-bh` cho nút, stepper, `.product-form__payment` (`min-block-size`); biến ví trên `shopify-accelerated-checkout`; focus 2px offset 2 (Q8); khoảng block (tầng 4).
- **KHÔNG làm:** markup, Sold out/đang thêm/gift card (04), base.css, `quantity-input`.
- **File được phép sửa:** `{% stylesheet %}` + `{% comment %}` trên nó trong `snippets/product-form.liquid`, `blocks/_product-buy-buttons.liquid`, `blocks/_product-variant-picker.liquid` (chuyển luật `.product-variant-picker__select`/`__fallback-label` sang snippet theo class mới, N66).
- **LƯU Ý:** (1) Ví nằm trong shadow DOM đóng: chỉ chỉnh bằng `--shopify-accelerated-checkout-button-block-size` (25–55 px, mặc định 44 trên PDP), `-border-radius` (mặc định 0), `-skeleton-background-color`, `-skeleton-animation-*` (https://shopify.dev/docs/storefronts/themes/pricing-payments/accelerated-checkout); giá trị rem/`var()` có được chấp nhận chưa xác minh → đo computed. (2) Skeleton nhấp nháy 4 s: dưới `prefers-reduced-motion` đặt opacity start = end. (3) `--stf-size-44` → `--stf-bh` đổi cả quick view (T02-N2). (4) Màu theo scheme (Biên bản mđ 1), IN HOA bằng `--stf-tt-button` (Q5). (5) TỪ T01 (a11y-auditor 12-14, BẮT BUỘC): nút unbranded `.shopify-payment-button__button--unbranded` (light DOM) mặc định Shopify #fff/#1990c6 = 3,59:1 → axe color-contrast serious; ghi đè nền/chữ/hover bằng token scheme (`--stf-button-primary-*`), a11y-auditor đo lại 0 vi phạm. (6) Luật thừa `.product-variant-picker__select`/`__fallback-label` trong picker → chuyển sang `.product-form__variant-*` (noscript, `grid-column: 1 / -1`) và xóa bản cũ (mục 5.7). Cần CSS cho `.product-form__payment`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | P-multi 1440 scheme-1: stepper 120×44, ADD ≈ 390×44, mua ngay ≈ 518×44, gap 8, bo 0 lệch spec §3 ≤ 2 px; 0 P0/P1; 375: 0 tràn | rect + ảnh (`preview.cjs`, `settle`) | design-fidelity-qa | ảnh, bảng | AC-17c-2 |
| AC-T02-N2 | N | Quick view P-multi 1440/375: rect form lệch baseline 17r ≤ 1 px (hoặc lệch đúng bằng `--stf-bh` − 44 nếu setting ≠ 44, có ghi) | `product-form-core-baseline/*-rects.json` | design-fidelity-qa | số | AC-17c-2 |
| AC-T02-P1 | P | Phần CSS tăng (snippet + block) ≤ 2.050 B min tổng T02+T04 (người dùng chốt 12-14); `stylesheet-comments.cjs` 0 | `node qa/css-size.cjs` so `dev` | code-reviewer | số | AC-17c-5 |
| AC-T02-P2 | P | CLS block ≤ 0,001 1440/375, chặn font, script ví trễ 3 s (route); `.product-form__payment` cao = `--stf-bh` trước khi ví render | `cls.cjs` + route delay | perf-auditor | JSON | AC-17c-5 |
| AC-T02-A1 | A | Focus ADD, −/+, ô số: vòng ≥ 3:1 với nền và nút (offset ≥ 2 px), công thức (2.4.7, 1.4.11); khung stepper cao = `--stf-bh`, −/+ rộng ≥ 40 và ≥ 24×24 (2.5.8 AA; lead sửa 12-14: thiết kế 44 gồm viền nên nút bên trong 42); forced-colors có viền | computed + công thức, ảnh `forcedColors` | a11y-auditor | số, ảnh | AC-17c-6 |
| AC-T02-R1 | R | 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc của `quantity-input` (tầng 3 được render), trừ khai báo có chú thích lý do; 0 hard-code (CLAUDE §6) | bảng khai báo ↔ dòng base.css | code-reviewer | bảng | DoD |
| AC-T02-R2 | R | §0.5 luật 1–5 không còn P1 (không chọc `.quantity-input__*` ngoài phần đã có); diff chỉ stylesheet/comment 2 file; theme check 0 error | đọc, `git diff` | code-reviewer | bảng | §0.5 |
**Lượt kiểm:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** byte CSS thật.

### Task.03 — Hành vi (thay vùng `buy` sau đổi biến thể)
- **Mục tiêu:** đổi biến thể cập nhật form không tải lại; Add mở drawer. js-builder · 0,5–0,75. **Đầu vào:** T01.
- **Làm:** thêm `buy` vào `REGIONS` (`assets/main-product.js:9`); vùng thiếu ở CẢ trang và phản hồi thì bỏ qua (không ném lỗi); loader nghe thêm `pointerdown`/`focusin`/`change` trong vùng buy buttons (không chỉ picker) để nạp host; host, khi `window.productCardQuickAdd` chưa có, `import()` lười URL `data-product-card-src` trước khi submit; import lỗi → submit thường (POST `/cart/add`).
- **KHÔNG làm:** hợp đồng `bindProductForm`, `quick-view.js`, nội dung `product-card.js`, markup section (T01).
- **File được phép sửa:** `assets/main-product.js`, `assets/main-product-loader.js`.
- **LƯU Ý:** (0) `product-card.js` là type module (theo js-size): kiểm chạy được khi `import()` và không đăng ký trùng custom element/listener khi trang đã có thẻ sản phẩm. (1) `product-form.js` không cần đổi: ví không phải `[type=submit]`; FormData thêm `form_type`/`utf8`/`product-id` (functional-qa xác nhận `/cart/add.js` nhận). (2) SRA tự render lại ví khi section được yêu cầu (nguồn accelerated-checkout ở T02): không gọi `Shopify.PaymentButton`; chèn bằng `importNode` để custom element nâng cấp. (3) Block ẩn trong editor: vùng thiếu không làm hỏng picker. (4) TỪ T01 (a11y-auditor): DOM clobbering — `form.id` trả `input[name=id]`; dùng `form.getAttribute('id')`.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | P-multi đổi biến thể B rồi qty 2, Add (chuột và Enter): `/cart.js` có B qty 2; drawer mở; 1 POST `/cart/add.js`; URL không tải lại | Playwright + `/cart.js` | functional-qa | log | AC-17c-1 |
| AC-T03-N2 | N | P-single (1 biến thể) và P-multi không chạm picker: bấm Add ngay lần tương tác đầu → drawer mở, 0 điều hướng `/cart`, 1 POST `/cart/add.js` | Playwright | functional-qa | log | AC-17c-1 |
| AC-T03-N4 | N | Chặn request `product-card.js` (route abort), P-single, Add: submit thường (POST `/cart/add`, giỏ có đúng 1 dòng, 0 lỗi console chưa bắt). Trang có thẻ sản phẩm sẵn: `customElements`/listener `product-card` đăng ký 1 lần, Add qty 2 chỉ thêm 2 | Playwright | functional-qa | log | AC-17c-1 |
| AC-T03-N3 | N | Sau đổi biến thể: `input[name=id]` = biến thể mới; 1 `shopify-accelerated-checkout:defined`; ẩn block `buy-buttons` (fixture): đổi biến thể vẫn chạy, 0 lỗi console | Playwright | functional-qa | log | AC-17c-2 |
| AC-T03-P1 | P | JS lúc tải product ≤ 7.220 B gzip (7.020 + ≤ 140, người dùng nới 12-14); `product-card.js` lười ghi riêng, không cộng; 0 request mới lúc tải | `node qa/js-size.cjs` (từ `tools/`) + transfer CDP | perf-auditor | JSON | AC-17c-5 |
| AC-T03-A1 | A | Sau đổi biến thể bằng bàn phím focus vẫn ở radio (2.4.3); đang thêm/lỗi đọc qua `[data-status]` (4.1.3); 0 vi phạm axe sau swap | Playwright + axe `settle` | a11y-auditor | log, JSON | AC-17c-6 |
| AC-T03-R1 | R | `product-form.js` diff 0; §0.5 luật 1–5 không còn P1 (dọn bằng `signal`, không dựng markup); diff ⊆ danh sách | `git diff`, bảng | code-reviewer | bảng | §0.5 |
**Lượt kiểm:** functional-qa (N1+N2; N3+N4), perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** vùng `buy` được thay; số byte JS.

### Task.04 — Trạng thái (Sold out, đang thêm, gift card)
- **Mục tiêu:** Biên bản mđ 2 + gift card. liquid-builder (markup) + css-builder (style) · 0,5. **Đầu vào:** T03.
- **Làm:** biến thể hết, sản phẩm còn hàng: stepper giữ, ADD disabled "Sold out" cùng ô, 0 ví; `product.available` false: 0 stepper; gift card (`product.gift_card?` + setting): checkbox `properties[__shopify_send_gift_card_to_recipient]` + `properties[Recipient email|Recipient name|Message|Send on]`, mỗi trường có `<label>`.
- **KHÔNG làm:** đổi hành vi Sold out quick view (Câu hỏi 6), JS mới.
- **File được phép sửa:** `snippets/product-form.liquid`, `locales/en.default.json`, `snippets/quantity-input.liquid` (liquid-builder: tham số trạng thái "−" ở min), `assets/product-form.js` (js-builder: cập nhật `aria-disabled` khi số đổi).
- **LƯU Ý:** (0b) TỪ T02 code-reviewer P2-3: thêm `.product-form__payment .shopify-payment-button__button--unbranded` vào khối `forced-colors` (css-builder). C2 doc-writer: ví kẹp 25–55 px (bh 2xl = 56, chấp nhận lệch 1 px, P2-2); docs/_product-variant-picker-liquid.md:45 và docs/en-default-json.md:243 lỗi thời (fallback chuyển sang product-form). (0) TỪ T02 (design-fidelity-qa L4, 12-14): glyph "−" ở giá trị min phải trông vô hiệu (spec §4 #B9BBBF, Q9 mặc định: `disabled` ở min 1); kiểm `quantity-input`/`product-form.js` đã hỗ trợ chưa; cần sửa file ngoài danh sách thì báo lead. (1) Tên thuộc tính, giới hạn (tên ≤ 255, lời nhắn ≤ 200, Send on yyyy-mm-dd ≤ 90 ngày), `__shopify_offset` cần JS nên bỏ (dùng múi giờ shop): https://shopify.dev/docs/storefronts/themes/product-merchandising/gift-cards. (2) Cùng nguồn: form người nhận KHÔNG hỗ trợ ví → gift card + `show_gift_card_recipient` bật: KHÔNG in `payment_button`. (3) Hiện trường theo checkbox bằng `:has(:checked)`; trường đã gõ rồi bỏ chọn vẫn gửi: Shopify bỏ qua không là chưa xác minh → functional-qa ghi. (4) Đang thêm: `data-loading` + `aria-disabled` đã có (`product-form.js:73`), chỉ style; kích thước không đổi.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | P-multi biến thể hết: nút "Sold out" `disabled`, rect = rect ADD có hàng (chênh 0 px w/h); 0 `.shopify-payment-button`; stepper có | Playwright rect | functional-qa | số | AC-17c-3 |
| AC-T04-N2 | N | P-soldout: 0 stepper, 1 "Sold out"; đổi có hàng ↔ hết bằng picker: trạng thái đổi, 0 điều hướng | Playwright | functional-qa | log | AC-17c-3 |
| AC-T04-N3 | N | Quick view hồi quy (1 lượt): Add qty 2 + drawer; "Sold out" như baseline; `return_to` → checkout | `fix18-quickadd.cjs` + diff baseline | functional-qa | log | AC-17c-2, 3 |
| AC-T04-N4 | N | P-gift, JS tắt, setting bật: 0 `.shopify-payment-button`; điền 4 trường, Add → `/cart.js` có đủ 4 thuộc tính; email sai → không thêm. NỢ KIỂM đến khi store có sản phẩm gift card (người dùng tạo; đã cho phép ghi nợ cả dự án) | Playwright | functional-qa | log | AC-17c-4 |
| AC-T04-P1 | P | Có hàng → hết: CLS ngoài cửa sổ input = 0; đang thêm: ADD đổi 0 px | `cls.cjs` + rect | perf-auditor | JSON | AC-17c-5 |
| AC-T04-A1 | A | axe 0 mọi mức ở Sold out và đang thêm; trạng thái không chỉ dựa màu (chữ "Sold out"/thông báo status) (1.4.1, 4.1.3) | axe `settle` | a11y-auditor | JSON | AC-17c-6 |
| AC-T04-A2 | A | Gift card: mỗi input có `<label for>`, `type` + `autocomplete` đúng (1.3.1, 1.3.5); Tab đúng thứ tự (2.4.3). NỢ KIỂM đến khi store có sản phẩm gift card | axe + Tab | a11y-auditor | log | AC-17c-4 |
| AC-T04-N5 | N | Stepper trang sản phẩm: số = min → "−" có `aria-disabled="true"` và trông mờ, bấm/Enter không đổi số, focus giữ trên nút; tăng lên → `aria-disabled` gỡ; sau đổi biến thể đúng theo số giữ lại. Giỏ (drawer + /cart) và quick view: markup "−" không đổi so với trước (diff HTML), hành vi như cũ | Playwright + diff HTML | functional-qa | log | AC-17c-1, 6 |
| AC-T04-R1 | R | 0 khai báo lặp base.css (mục 7, 8) hoặc `quantity-input`, trừ có lý do; `stylesheet-comments.cjs` 0; §0.5 không còn P1; theme check 0 error | bảng, lệnh | code-reviewer | bảng | DoD, §0.5 |
**Lượt kiểm:** functional-qa (N1+N2; N3; N4), perf-auditor, a11y-auditor, code-reviewer.

### Task.05 — i18n
- **Mục tiêu:** 0 chuỗi cứng. liquid-builder · 0,25. **Làm:** hoàn thiện khóa schema (tên block, 3 nhãn, `info` show_quantity theo spec §9), khóa gift card; câu thường (IN HOA bằng CSS). **File:** `locales/en.default.json`, `locales/en.default.schema.json`, `blocks/_product-buy-buttons.liquid`, `snippets/product-form.liquid` (chỉ thay chuỗi). **LƯU Ý:** chỉ có `en.default*` (impact-map 17b); `t` tự escape (CLAUDE §13).

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi hiển thị cứng trong 2 file; mọi khóa `t`/`t:` tồn tại; editor 0 khóa thô | grep + theme check | code-reviewer | log | DoD |
| AC-T05-A1 | A | Nhãn −/+, số lượng, gift card qua `t`; chuỗi ×1,5 không vỡ nút ở 375 | grep + ảnh | code-reviewer | log | AC-17c-6 |
| AC-T05-R1 | R | Diff chỉ khóa + thay chuỗi; khóa snake_case ≤ 3 cấp; §0.5 không còn P1 | `git diff` | code-reviewer | log | §0.5 |
Nhóm P: không áp dụng (chỉ chuỗi).
**Kết quả (lead, 12-14):** không cần đổi file (khóa đủ từ T01–T04) → không nhánh. N1 ĐẠT (22 khóa, missing 0; grep 0 chuỗi cứng; theme check 0 error), A1 ĐẠT (×1,5 ở 375: nút 188=188, trang 360 ≤ 375; chữ Buy it now/ví do Shopify render, ngoài khóa theme), R1 ĐẠT (diff rỗng). Lead tự đối chiếu thay code-reviewer vì diff rỗng.

### Task.06 — Rà soát perf (cấp block)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | JS lúc tải product theo T03-P1; CLS trang product ≤ 0,1 với ví thật | `lighthouse-store.mjs` mobile/desktop, trung vị 3 | perf-auditor | JSON | AC-17c-5 |
| AC-T06-P2 | P | `styles.css` tăng = số T02-P1 + T04 ± 5 %; `shopify theme profile` không có Liquid > 10 ms từ block | profile | perf-auditor | log | AC-17c-5 |

### Task.07 — Rà soát a11y (cấp block)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | axe 0 mọi mức ở nghỉ/Tab/Sold out/gift card 1440/375; 320 px + 400 %: 0 cuộn ngang (1.4.10) | axe `settle` | a11y-auditor | JSON | AC-17c-6 |
| AC-T07-A2 | A | NVDA + VoiceOver: đọc tên nút, số lượng, "Sold out", thông báo thêm giỏ | thủ công | người dùng | ghi chú | AC-17c-6 |

### FIX first-stepper-click (2026-12-14, nhánh fix/PRD-17c-product-buy-buttons-first-stepper-click d9911f4, xếp chồng t03)
Lỗi gốc T03: cú +/− đầu trên trang sản phẩm mất vì host chưa bind. File: `assets/main-product-loader.js`. AC: F1 cú "+" đầu (chuột, Tab+Enter/Space, chạm 375, mạng chậm 1,5 s) → 2; F2 hồi quy Add/đổi biến thể lần đầu, 0 lỗi; FIX-P1 JS lúc tải ≤ 7.220 B gz (đo 7.211); FIX-R1 §0.5 không P1, import lỗi không phát lại. Tất cả ĐẠT (js-builder, functional-qa, perf-auditor, code-reviewer).

## 4. Rủi ro
Store dev chưa bật cổng thanh toán: ví kiểm có/không phần tử, bấm ví → checkout CHỜ NGƯỜI. Lệch hình ví (Q3): báo designer.

## 5. Đã quyết 2026-12-14 (người dùng, ghi ở kế hoạch §0)
1. Loader in cho MỌI sản phẩm, nghe ý định cả vùng buy; host `import()` lười `product-card.js` trước khi submit, lỗi → POST thường. JS lúc tải +≤ 120 B (≤ 7.220). → T01, T03.
2. `assets/main-product.js`, `assets/main-product-loader.js` vào File được phép sửa của T03.
3. T01 đo N66 (2 `id` khi không JS); sai thì lead thêm `blocks/_product-variant-picker.liquid` vào T01.
4. Gift card + `show_gift_card_recipient` bật: KHÔNG in `payment_button` (T04-N4).
5. T04-N4, T04-A2: nợ kiểm đến khi store có sản phẩm gift card (người dùng tạo); đã cho phép ghi nợ kiểm cả dự án.
6. Stepper giữ khi biến thể hết: chỉ PDP; quick view như cũ.
Câu hỏi mở: không còn (hình ví lệch thì báo designer, §4).

7. (lead, theo mục 3, 12-14) N66 ĐO SAI ở T01: không JS, `input[name=id]` ẩn của form đứng sau `<select name=id>` noscript của picker → giỏ nhận biến thể mặc định. Sửa: noscript select + nhãn CHUYỂN từ picker vào `snippets/product-form.liquid` (tham số `[show_variant_fallback]`, PDP true, quick view false), đặt SAU input ẩn trong form (một module sở hữu trường `id`, §0.5 luật 1/3); picker bỏ noscript; CSS chuyển ở T02.

Lịch sử: 2026-12-14 tạo (task-planner). 2026-12-14 ĐÃ DUYỆT: chốt Câu hỏi 1–6, thêm T01-N5, T03-N4, ngưỡng JS +≤ 120 B, ngoại lệ gift card. 2026-12-14 lead: mục 7 N66 (thêm picker vào T01, T02). 2026-12-14 người dùng ok: AC-T01-P1 cách đếm DOM (đo 26 tổng, ~8 tự viết). 2026-12-14 lead: AC-T02-A1 vế vùng chạm theo khung stepper (thiết kế 120×44 gồm viền). 2026-12-14 người dùng ok: trần JS lúc tải +140 B (≤ 7.220) giữ re-arm loader. 2026-12-14 người dùng ok phương án A nút "−" ở min: thêm quantity-input.liquid, product-form.js vào T04, AC-T04-N5. 2026-12-14 người dùng nới trần: JS lúc tải ≤ 7.220 (fix loader phát lại cú bấm +/− đầu), CSS block ≤ 2.050 B min. 2026-12-14 lead: AC-T04-N2 vế "có hàng → hết bằng picker" không thực hiện được trên UI (picker 17a disable radio tổ hợp hết) → kiểm chiều hết → có + tải trực tiếp ?variant=<hết>; AC-T04-P1 đo CLS theo chiều hết → có.
