# cart-essentials — kế hoạch task (PRD-20a)
Nguồn: `docs/plans/cart-essentials.md` (ĐÃ CHỐT 2026-12-23), `docs/plans/reference-home-cart.md` mục 1 (thay spec, không có Figma). 2026-12-23, task-planner. Trạng thái: LEAD DUYỆT 2026-12-23.

## 0. Tóm tắt
**Đường:** đầy đủ. 12.2: (1) có thể cần JS (T03); (2) sửa file dùng chung; (3) trạng thái > 3; (4) giỏ trống có ảnh có thể là LCP; (5) giỏ là dữ liệu động.
**Rủi ro perf:** (a) có: thẻ đầu của giỏ trống · (b) có: script ví ở `/cart` · (c) có: thay HTML khi đổi số lượng, xóa món cuối, ví hiện muộn · (d) có: CSS `cart-drawer`, `cart-line-item` tới mọi trang → perf-auditor cấp block: **có**, một lượt ở T06.

| Task | Áp dụng | Agent chính | File (chủ) | Cỡ | Phụ thuộc | Nhánh (`feat/PRD-20a-cart-essentials-…`) |
|---|---|---|---|---|---|---|
| 01-02a Tiền và vận chuyển | có | liquid → css-builder | 2 snippet mới, `_cart-totals`, `cart-drawer` | M | mục 2 | `t01-02a-money` |
| 01-02b Dòng sản phẩm | có | liquid → css-builder | `cart-line-item` | S | 02a (locale) | `t01-02b-line-item` |
| 01-02c Trang giỏ | có | liquid → css-builder | `main-cart`, `_cart-checkout-button` | M | 02a, 02b | `t01-02c-cart-page` |
| 03 Đồng bộ thêm nhanh | có | js-builder | `product-card.js`, `cart-page.js` | S | 02c | `t03-behavior` |
| 06 Perf | có | perf-auditor | – | S | 03 | chỉ khi đổi file |
| 07 A11y | có | a11y-auditor | – | S | 03 | chỉ khi đổi file |

Task.04 N/A: máy chủ in mọi trạng thái, đã nằm trong 02a–02c. Task.05 N/A: chỉ có locale `en`, khóa thêm trong từng task.

Cỡ: S = 1–2 file code, M = 2–4 file; không quy ra giờ vì sổ chưa có số thực tế, builder thấy vượt 1 ngày thì báo để tách. Cắt theo cụm file: **được** mỗi file mở một lần; **mất** nhánh có cả markup và CSS.

Lượt kiểm trong 02a–02c: code-reviewer và functional-qa (tối đa 2 AC storefront mỗi lượt, §13). Axe gom vào T07; AC nhóm A trước đó kiểm bằng đọc code.

## 1. AC của block → AC task
| AC block | AC task |
|---|---|
| N1 · N2 | T02a-N1, T02a-N2, T02c-N1 · T02a-N3, T02b-N1 |
| N3 · N4 | T02b-N2 · T02a-N4 |
| N5 · N6 | T02c-N3 · T02c-N2 |
| N7 | T02a-N2, T02b-N3, T02c-N4, T03-N1, T03-N2 |
| A1 · A2 | T07-A1 · T02a-A1, T02b-A1, T07-A2, T07-A3 |
| P1 · P2 | T02c-P1, T06-P1, T06-P2, T06-P3 · T02a-P1, T02b-P1, T02c-P2, T03-P1 |
| R1, R2 | T02a-R1, T02b-R1, T02c-R1, T03-R1 |

## 2. Phụ thuộc, fixture, kết luận đọc code
**Chặn trước T02a:** hai file `locales/en.default*.json` còn thay đổi chưa commit của việc khác; việc đó phải vào `dev` trước, nếu không commit T02a kéo theo khóa của nó.

**ENV:** chạy từ `tools/` với `QA_BASE` (theo sổ), `STORE_PASSWORD`, `CART_VARIANT_IDS`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`; `settle()` trước khi đo.
- **F1:** `/cart`, giỏ 2 dòng (`qa/cart-drawer-seed.cjs`); `main-cart` là section đầu template. **F0:** `/cart`, giỏ 0 dòng.
- **FX:** `sections/qa-cart-essentials.liquid` + `templates/cart.qa-essentials.json` (liquid-builder tạo ở 02a; gitignored, KHÔNG stage), mở `/cart?view=qa-essentials`. Section có setting `product` (điền handle trong JSON), in ba ô `data-qa`: `set` (có sản phẩm), `none` (không), `text` (chỉ chữ). Sản phẩm ngưỡng P cũng là món trong giỏ: 1 P = vừa đủ, 2 P = vượt, 1 món rẻ hơn P = thiếu.
- **FS:** `/cart` và ngăn giỏ với setting thật (sản phẩm ngưỡng = P, 2 bộ sưu tập, 4 sản phẩm gợi ý), do NGƯỜI DÙNG đặt trong editor. Hiện `settings_data.json` chưa có khóa `cart_*` nên chạy default: thanh bật mà chưa có sản phẩm, gợi ý trống, ví bật.
- **Không tính (mọi AC):** header, footer, log và request của script nền tảng Shopify, banner cookie; AC trang giỏ không tính ngăn giỏ, và ngược lại.

Mã AC: chữ sau dấu gạch là nhóm (N, P, A, R); AC block mà nó chứng minh xem mục 1.

**RC, vế ranh giới chung** (AC ghi "RC" phải đạt đủ các vế này): `git diff` chỉ có file trong danh sách của task; 0 setting mới; `shopify theme check --path .` 0 error; `validate_theme` sạch; `node tools/qa/stylesheet-comments.cjs` 0; 0 chuỗi cứng (Grep); 0 khai báo CSS lặp `base.css` mục 7, 8 hoặc snippet tầng 3 nếu không ghi lý do; §0.5 luật 1–5 không còn P1.

**Kết luận đọc code (nguồn cho LƯU Ý):**
- **(a) Số món cạnh tiêu đề.** H1 ở `main-cart.liquid:21`, ngay trước `[data-cart-content]` (:22). Chuyển H1 thành con đầu của vùng này; `cart-drawer-update.js:123` thay mọi con trong một lần đồng bộ, không có khung hình trống. Focus vẫn về `[data-cart-items]` hoặc `.main-cart__empty-message` (:69–79). Vùng live vẫn ở ngoài (:20). Không sửa JS.
- **(b) Vùng live.** Đủ: `:131` đọc `data-live-*` từ HTML mới, `:199` đọc một lần mỗi chuỗi, và lượt đồng bộ của giỏ kia im lặng (`liveKind` null, :150). Escape: `cart-drawer.liquid:25` đang `| t | escape` = kép; `main-cart.liquid:22` không escape. Câu vận chuyển đã qua `t`, nên ghép xong dùng `| escape_once` ở cả hai.
- **(c) Xóa món cuối.** Chân ngăn giỏ bị gỡ (:89–91), không cần JS. Thẻ `<script>` đến qua `DOMParser` không chạy, mà `/cart` có hàng chưa nạp `scroll-row.js` (`scroll-row.liquid:38`) hay `product-card.js` (`product-card.liquid:515`). `product-card.js` nghe trên `document` (:40, :69, :97, :101) và `scroll-row` là custom element, nên chỉ cần nạp sẵn hai file ở ngoài vùng thay. Không truyền `quick_view` thì không cần JS xem nhanh.
  **Lỗ hổng hành vi:** thêm nhanh từ thẻ ở giỏ trống chỉ làm mới ngăn giỏ (`product-card.js:19–35`), không phát `cart:updated` mà `cart-page.js:32` đang chờ: trang giỏ vẫn báo trống → T03.
- **(d) `_collection-card` tĩnh.** Không phải khai gì trong schema (`main-cart` không có preset). `templates/cart.json` KHÔNG phải đổi: thiếu mục tĩnh thì block chạy bằng default. Bằng chứng: `templates/product.json` không có mục `media`, `info`, `picker`, `buy-buttons` mà `main-product.liquid:18,31–33` vẫn in.
- **(e) Nút ví.** Cả `aside` nằm trong vùng thay (`main-cart.liquid:50–53`). Tài liệu Shopify (Accelerated checkout): Section Rendering in lại nút. **Chưa tra được:** giỏ trống lúc tải rồi có hàng qua Section Rendering thì thư viện ví có nạp không → đo ở T02c-N3. Giữ chỗ: `min-block-size` trên khung bọc.

## 3. Chi tiết từng task
### Task.01-02a — Tiền và vận chuyển
- **Agent:** liquid-builder, rồi css-builder.
- **Làm:** (1) `cart-free-shipping`: tham số `product`, `text_only`, `class`; (2) `cart-summary`: tham số `class`, gồm tạm tính, giảm giá theo đơn, tổng, câu thuế; (3) `_cart-totals` giữ phần tử gốc có `shopify_attributes`, ruột gọi `cart-summary`; (4) `cart-drawer`: thanh trên danh sách, `cart-summary` thay `.cart-drawer__total` và `__taxes`, link View cart kiểu `outline` cạnh Checkout, nối câu vào `data-live-updated/removed/added`; (5) khóa locale và chữ `info` theo kế hoạch §1.
- **KHÔNG làm:** ví trong ngăn giỏ; hàng công cụ (G2).
- **File được phép sửa:** `snippets/cart-free-shipping.liquid`, `snippets/cart-summary.liquid`, `blocks/_cart-totals.liquid`, `sections/cart-drawer.liquid`, `locales/en.default.json`, `locales/en.default.schema.json` (chỉ `info.the_selected_product_price_is_used_as_the`), `docs/plans/cart-essentials.md`, `docs/plans/reference-home-cart.md`, `docs/tasks/cart-essentials.md`.
- **LƯU Ý:**
  1. Nơi gọi gán `shipping_product` = nil khi `cart_free_shipping_show` tắt, ngược lại = `settings.cart_free_shipping_product`, rồi truyền vào `product` (§0.5 luật 3). Hai tham số này kế hoạch chưa ghi; cần cho FX và để câu chữ một nguồn.
  2. Ngưỡng = `product.variants.first.price`, không dùng `selected_or_first_available_variant`.
  3. Tiền đưa vào `t` phải `| money | strip_html`: định dạng tiền có thể chứa thẻ, `t` escape thành chữ thô.
  4. Thanh dùng `<progress>` gốc, tên lấy từ câu chữ; không thêm `aria-live`/`role="status"`, nếu không câu bị đọc hai lần.
  5. Giữ `form_id`, `name: 'checkout'` của nút (`cart-drawer.js:46`).
  6. Câu thuế chuyển từ dưới nút lên trong `cart-summary` (kế hoạch §1). Script cũ đọc `.cart-drawer__total`, `.cart-totals__*`: người kiểm đổi selector, không tính là lỗi.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T02a-N1 | FX, 3 giỏ: thiếu → câu "còn thiếu" với số tiền = giá P − `total_price`; vừa đủ và vượt → câu "đã đạt"; ô `none` và giỏ 0 dòng → 0 phần tử `.sn-cart-free-shipping` | so `/cart.js`; tỉ lệ `value/max` lệch ≤ 0,01, trần 1 | functional-qa | bảng 5 ca |
| AC-T02a-N2 | FS, ngăn giỏ 1440: +, −, xóa một dòng, xóa món cuối → câu, tỉ lệ, tạm tính, tổng khớp `/cart.js` sau mỗi bước; ghi chú đang gõ còn nguyên | `qa/cart-drawer-t03b-n1.cjs … main` + đọc thanh; 0 sai lệch. Không có FS: phần thanh CHƯA KIỂM | functional-qa | JSON |
| AC-T02a-N3 | Giỏ có giảm giá tự động theo đơn: mỗi giảm giá một dòng tên + số tiền; tạm tính − tổng các dòng đó = tổng. Giỏ không giảm giá: 0 dòng | so `cart_level_discount_applications` trong `/cart.js`, lệch 0 | functional-qa | JSON |
| AC-T02a-N4 | `cart.taxes_included` đúng và sai cho hai câu khác nhau, ở cả ngăn giỏ và `_cart-totals` | đọc nhánh `if` + khóa locale; `curl` F1 thấy đúng câu của cấu hình thuế hiện tại | code-reviewer | file:dòng, đoạn HTML |
| AC-T02a-A1 | `<progress>` có tên và giá trị; `data-live-*` ghép câu vận chuyển và chỉ escape một lần; chữ mới ≥ 4,5:1, thanh so với nền ≥ 3:1 (1.4.3, 1.4.11, 4.1.2) | đọc code; tính tương phản cho mọi scheme trong `settings_data.json` | code-reviewer | file:dòng, bảng số |
| AC-T02a-P1 | CSS hai snippet + `_cart-totals` + `cart-drawer` ≤ 1710 + 1400 B min; 0 file JS đổi | `node qa/css-size.cjs` 4 file (trước: 292 + 1418 B). Trần ước tính, chốt sau lần đo đầu | code-reviewer | số đo |
| AC-T02a-R1 | RC, và `node tools/qa/naming.cjs check` hai snippet mới FAIL=0 | RC | code-reviewer | log, bảng |

- **Bàn giao:** tham số hai snippet, khóa locale, đoạn gán `shipping_product`, FX.

### Task.01-02b — Dòng sản phẩm
- **Agent:** liquid-builder, rồi css-builder.
- **Làm:** (1) "Tên: giá trị" từ `item.options_with_values`; (2) `selling_plan_allocation.selling_plan.name`; (3) thuộc tính dòng; (4) giá gốc gạch ngang với chữ ẩn `products.product.regular_price`/`sale_price` (có sẵn), tên từng `line_level_discount_allocations`; (5) đơn giá mỗi món khi số lượng > 1.
- **KHÔNG làm:** sửa `quantity-input`, `unit-price`, CSS trong `main-cart`.
- **File được phép sửa:** `snippets/cart-line-item.liquid`, `locales/en.default.json`.
- **LƯU Ý:**
  1. Trang giỏ đặt `__info` thành `display: contents` và chỉ định ô cho `__name`, `__variant`, `__actions` (`main-cart.liquid:177–201`). Con mới của `__info` sẽ rơi sai cột: đặt mọi dòng chữ mới BÊN TRONG `.cart-line-item__variant` (đổi `<p>` thành `<div>`), chỉ in khi có nội dung.
  2. "Đơn giá" là giá một món (`item.final_price`), khác `unit-price` (giá theo đơn vị đo) đang in: giữ cả hai.
  3. Bỏ thuộc tính bắt đầu bằng `_` hoặc giá trị rỗng. Giá trị chứa `/uploads/` in thành link có tên đọc được, không in URL dài.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T02b-N1 | Dòng có giảm giá tự động theo sản phẩm, ở F1 và ngăn giỏ: `<s>` = `original_line_price`, giá mới = `final_line_price`, tên và số tiền từng giảm giá khớp `/cart.js`; dòng không giảm: 0 `<s>` | so `/cart.js`, lệch 0 | functional-qa | JSON, ảnh |
| AC-T02b-N2 | Dòng nhiều tùy chọn in "Tên: giá trị"; dòng có gói định kỳ in tên gói; giỏ thêm bằng `add.js` với `properties {"Engraving":"A&B","_id":"x"}` in "Engraving: A&B" và 0 lần `_id`; số lượng 1 → 0 đơn giá, 2 → có | đọc chữ hiển thị ở F1 và ngăn giỏ | functional-qa | JSON |
| AC-T02b-N3 | F1 ở 1440, 768, 375, 320 với dòng có đủ mọi phần: tên và khối tùy chọn cùng cột, số lượng và giá đúng cột, 0 cuộn ngang, số tiền không gãy giữa số | `qa/cart-price-wrap.cjs` + rect; lệch cột ≤ 1 px so với dòng thường | functional-qa | số đo, ảnh |
| AC-T02b-A1 | Giá cũ và mới có chữ ẩn riêng; không chỉ dựa vào gạch ngang hay màu (1.3.1); chữ phụ ≥ 4,5:1 mọi scheme | đọc code, tính số | code-reviewer | file:dòng, bảng |
| AC-T02b-P1 | CSS `cart-line-item` ≤ 1753 + 500 B min; ảnh dòng vẫn có `width`/`height` | `css-size.cjs`; đọc code | code-reviewer | số đo |
| AC-T02b-R1 | RC, và `data-*`, id, tham số `{% doc %}` cũ không đổi | RC; `git diff` | code-reviewer | log, bảng |

### Task.01-02c — Trang giỏ
- **Agent:** liquid-builder, rồi css-builder.
- **Làm:** (1) chuyển H1 vào `[data-cart-content]`, thêm số món; (2) thanh vận chuyển dưới H1 và câu trong `data-live-*`; (3) ví sau nút Checkout, trong khung `.cart-checkout__wallets`; (4) giỏ trống: hàng `_collection-card` rồi hàng `product-card`, mỗi hàng một `scroll-row` có tiêu đề h2, chỉnh bằng biến `--stf-scroll-row-*`; (5) hai thẻ script nạp sẵn.
- **KHÔNG làm:** sửa `_collection-card`, `scroll-row`, `product-card`.
- **File được phép sửa:** `sections/main-cart.liquid`, `blocks/_cart-checkout-button.liquid`, `locales/en.default.json`; cho LƯU Ý 6: `locales/en.default.schema.json` (một `info`), `snippets/cart-free-shipping.liquid` (chỉ `{% doc %}`), `sections/cart-drawer.liquid` (chỉ `{% comment %}`).
- **LƯU Ý:**
  1. Số món: số nhìn thấy `aria-hidden`, chữ ẩn dùng khóa có sẵn `site_header.cart_items`. Giỏ trống không in số.
  2. Hai script (`scroll-row.js` module, `product-card.js` defer) in NGOÀI `[data-cart-content]`, chỉ khi giỏ có hàng VÀ có gợi ý được chọn; giỏ trống thì snippet tự in. Mất: +2 request khi đó.
  3. Ví: điều kiện `settings.cart_accelerated_checkout and additional_checkout_buttons`. Chiều cao nút qua `--shopify-accelerated-checkout-button-block-size` (25–55 px theo tài liệu), `min-block-size` của khung bằng đúng giá trị đó. Nhiều ví có thể xuống dòng ở cột 304 px: đo rồi chọn ngang hay dọc.
  4. Ảnh giỏ trống theo §7 "hàng nhiều thẻ": `section.index == 1` → chỉ thẻ đầu của hàng ĐẦU TIÊN được in là `eager` + `high`; `nil` (Section Rendering) → thẻ đầu `eager`; còn lại `lazy`. `_collection-card` tự gắn `high` khi `index` = 1, nên lệch `index` như `featured-collections.liquid:23–30`.
  5. `.main-cart__empty-message` giữ nguyên, đứng trước các hàng: JS đưa focus về đó.
  6. P2 dời từ T01-02a: gọi thanh bằng `{% render 'cart-free-shipping' %}` (snippet tự chọn mức trong nước/quốc tế), không truyền sản phẩm. Sửa chú thích cũ "design bottom gap" ở `cart-drawer.liquid:113`; `{% doc %}` của `cart-free-shipping` ghi rõ `threshold_product` bỏ qua setting tắt; `info` ô mức chung nói thêm "để trống thì ẩn thanh".

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T02c-N1 | F1: số ở H1 = `item_count` sau +, −, xóa một dòng, không tải lại trang; với FS câu vận chuyển cũng khớp | `qa/main-cart-func.cjs … main` + đọc H1; 0 sai lệch | functional-qa | JSON |
| AC-T02c-N2 | F0 với FS: đủ 2 bộ sưu tập và 4 sản phẩm đúng thứ tự; chưa chọn gì (trước khi đặt FS): 0 `scroll-row`, thông điệp và nút như cũ. Từ F1 với FS xóa món cuối bằng nút xóa: hai hàng hiện, mũi tên cuộn được, focus ở `.main-cart__empty-message` | 1440 và 375; đếm trong `.main-cart` | functional-qa | JSON, ảnh |
| AC-T02c-N3 | Setting bật và store có cổng ví: nút ví hiện ở F1, còn dùng được sau khi bấm + một lần, và hiện khi giỏ trống lúc tải được thêm hàng rồi cập nhật qua Section Rendering. `/`, một trang sản phẩm, một bộ sưu tập: 0 phần tử `.cart-checkout__wallets` | `curl` + Playwright. Store không có cổng ví: CHƯA KIỂM, không ĐẠT | functional-qa | HTML, ảnh, danh sách request |
| AC-T02c-N4 | Hành vi cũ giữ nguyên: ghi chú, lỗi 422, lỗi mạng, đồng bộ hai giỏ | `main-cart-func.cjs … sync`, `main-cart-states.cjs … 422,network`; 0 ca FAIL | functional-qa | log |
| AC-T02c-P1 | CLS trong `.main-cart` ≤ 0,1, phần do khung ví = 0,00: lúc tải F1 và F0, và khi xóa món cuối; font chặn | `main-cart-cls.cjs`, `main-cart-cls-states.cjs`; 1440 và 375, 2 lượt | functional-qa | số đo từng nguồn |
| AC-T02c-P2 | CSS `main-cart` + `_cart-checkout-button` ≤ 2916 + 1100 B min; tổng 7 file của block ≤ 6379 + 3000 B; `sizes` khớp độ rộng thẻ; tối đa 1 ảnh `high` | `css-size.cjs`; đọc code | code-reviewer | số đo, file:dòng |
| AC-T02c-R1 | RC, và `git diff` không có `templates/cart.json`, `config/*`, JS; `/cart` trả 200 với `templates/cart.json` hiện tại; 0 selector mới trỏ class của file khác | RC; `curl` | code-reviewer | log, bảng |

- Nhóm A: đo ở T07 (h1 → h2, tên hàng, focus). **Bàn giao:** ca thêm nhanh ở giỏ trống cho T03.

### Task.03 — Đồng bộ thêm nhanh
- **Agent:** js-builder.
- **Làm:** `product-card.js` phát `cart:updated` (`detail.source: 'product-card'`) sau khi ngăn giỏ mở; `cart-page.js` làm mới như đang có, và khi ngăn giỏ đóng mà nút mở đã bị thay thì đưa focus về `[data-cart-items]`.
- **KHÔNG làm:** sửa JS khác.
- **File được phép sửa:** `assets/product-card.js`, `assets/cart-page.js`.
- **LƯU Ý:**
  1. Phát đúng một lần, không phát `cart:refresh` (ngăn giỏ làm mới hai lần, `product-card.js:3`).
  2. `cart-drawer.js:39` bỏ qua việc trả focus khi nút mở đã bị gỡ, nên focus rơi về `<body>` (2.4.3).
  3. (Thêm 2026-12-23, liquid-builder đọc code ở T01-02c) `cart-page.js` `preventDefault` mọi submit không phải checkout trong `<cart-page>`, nên thêm nhanh từ thẻ gợi ý ở giỏ trống KHÔNG chạy: `product-card.js` thấy `defaultPrevented` thì bỏ qua. Tái hiện trước (U2), rồi cho `cart-page.js` chỉ xử lý form giỏ của chính nó.
  4. Nợ từ T01-02a: ô ghi chú trong ngăn giỏ mất focus khi giỏ cập nhật (`cart-drawer-update.js`): ngoài file được sửa, chỉ ghi backlog.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng |
|---|---|---|---|---|
| AC-T03-N1 | F0 với FS, bấm thêm nhanh: ngăn giỏ mở, `.main-cart` có 1 dòng không cần tải lại; bấm Esc: focus ở `[data-cart-items]` | Chromium 1440 và 375; đếm `cart:updated` trên `document` = 1 | functional-qa | JSON |
| AC-T03-N2 | Thêm nhanh ở một trang bộ sưu tập như trước: ngăn giỏ mở, Esc trả focus về nút, số request `?sections=` bằng trước khi sửa | so với nhánh T02c | functional-qa | log mạng |
| AC-T03-P1 | Ghi byte gzip hai file trước và sau; 0 request mới lúc tải | đọc diff | code-reviewer | số đo |
| AC-T03-R1 | RC, và listener mới gắn `signal` | RC; đọc diff | code-reviewer | file:dòng |

### Task.06 — Rà soát Performance (perf-auditor)
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Bằng chứng |
|---|---|---|---|
| AC-T06-P1 | `/cart` F1, so `dev` với nhánh cuối, ví bật: LCP trung vị tăng ≤ 0,15 s; Perf ≥ 91 và A11y = 100 | `lighthouse-store.mjs`, `BLOCK` = danh sách script Shopify ở CLAUDE.md §1, mobile và desktop, 5 lượt; LCP > 2,5 s chỉ ghi số (§1) | bảng trung vị |
| AC-T06-P2 | `/`, một trang sản phẩm, một bộ sưu tập: 0 request mới lúc tải so với `dev`. Không tính: byte `styles.css` tăng | danh sách request, 1440 | hai danh sách |
| AC-T06-P3 | CLS toàn trang ≤ 0,1: xóa hết giỏ (FS); ngăn giỏ khi +, −, xóa | `main-cart-cls-empty-all.cjs`, `cart-drawer-t04-cls.cjs`, 1440 và 375 | số đo |

### Task.07 — Rà soát A11y (a11y-auditor)
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Bằng chứng |
|---|---|---|---|
| AC-T07-A1 | axe 0 vi phạm mọi mức: `/cart` và ngăn giỏ mở, có hàng và trống (FS), 1440 và 375; 320 px không cuộn ngang (1.4.10); Tab tới mọi điều khiển, vòng focus thấy được; vùng chạm ≥ 24 px (2.5.8) | `cart-drawer-t07-a11y.cjs`, `main-cart-a11y-t07a2.cjs`. Không tính: ruột nút ví (shadow DOM đóng của Shopify) | JSON |
| AC-T07-A2 | FS, bấm + một lần ở mỗi giỏ: vùng live của giỏ đó nhận đúng 1 chuỗi, gồm số món và câu vận chuyển, không có `&amp;`/`&#`; vùng live giỏ kia 0 chuỗi (4.1.3); thanh có tên và giá trị trong cây trợ năng | `MutationObserver` như `main-cart-a11y-t04.cjs`; cây AX | log |
| AC-T07-A3 | NVDA hoặc VoiceOver đọc dòng giảm giá, thanh vận chuyển và câu sau khi đổi số lượng, mỗi thứ một lần | người dùng nghe; CHỜ NGƯỜI | xác nhận |

## 4. Rủi ro và điểm lệch
- Kế hoạch ghi "JS +0" (P2) và chỉ cho sửa hai file JS của giỏ khi N7 cần (§2); T03 còn chạm `product-card.js` → câu hỏi 1.
- T02c-N3 trượt vì thư viện ví không nạp: dừng, lead bàn lại, không vá bằng JS.

## 5. Câu hỏi mở (người dùng trả lời)
1. Cho sửa JS nhỏ ở T03 để trang giỏ trống tự cập nhật khi thêm nhanh? Mặc định: **có**.
2. Đặt giúp setting FS trong editor của theme dev (bạn sở hữu `settings_data.json`)? Mặc định: **có, trước lượt kiểm T02a**. Chưa có: phần FS là CHƯA KIỂM.
3. Tạo trên store giảm giá tự động theo sản phẩm và theo đơn, một gói định kỳ, bật một cổng ví? Mặc định: chưa có thì T02a-N3, T02b-N1, phần gói của T02b-N2, phần ví của T02c-N3 ghi **nợ kiểm** (§12.4).

## Lịch sử
- 2026-12-23: bản đầu.
- 2026-12-23, lead duyệt: AC một nghĩa, đủ 7 tầng, chọn perf-auditor đúng. Câu 1: người dùng "Ok, đồng ý thêm đoạn JS nhỏ" → làm T03. Câu 2: đã nhờ người dùng đặt setting giỏ trong editor.
- 2026-12-23 (T01-02a): lead duyệt thêm trần cao 45dvh + cuộn ở chân ngăn giỏ (chữ 200% đẩy Checkout khỏi màn hình), kèm hàng nút luôn hiện (AC F1–F4 trong prompt vòng sửa 1). Trần CSS 4 file 3110 B giữ nguyên. Nợ P2: dấu nối ". " giữa hai câu live ghép cứng; ô ghi chú mất focus khi giỏ cập nhật (cart-drawer-update.js, xét ở T03). Script tools/qa cần đổi selector: cart-drawer-t02-a11y, cart-drawer-t02-measure, cart-drawer-t05-a11y, main-cart-a11y-t02, main-cart-fidelity, main-cart-func.
- 2026-12-23 (T01-02a, sau AC gốc): thêm mức miễn phí quốc tế theo Biên bản chốt; file task có thêm `config/settings_schema.json` (một setting). CSS 4 file cuối: 3105 B. Đã đổi selector 6 script tools/qa.
- 2026-12-23 (T01-02b): 1 vòng sửa (strip_html ở giá một món; link file chỉ khi nằm trên cdn.shopify.com hoặc /uploads/). T02a-N3 trả nợ bằng mã `QA-ORDER`. CSS 2215 B; giữ selector `__variant p` vì đổi hết sang class vượt trần (2282 B). Dữ liệu store: "QA product discount", `QA-ORDER`, "QA subscription".
- 2026-12-23 (T01-02c): store không có cổng ví (`additional_checkout_buttons` rỗng) nên T02c-N3 là nợ kiểm. T03 thêm LƯU Ý 3, 4.
- 2026-12-23 (T01-02c): 0 vòng sửa P1; sửa 2 P2 (biến chiều cao ví xếp ngang, info "để trống"). N2 hiểu là mũi tên cuộn được KHI hàng tràn (4 thẻ trên 4 cột ở 1440 thì ẩn). P1: CLS tải 0, đổi trạng thái 0, xóa món cuối 0,024 (1440) và 0,046 (375). CSS 3891 B. N3 nợ: store chưa có cổng ví.
- 2026-12-23 (T03): 0 vòng sửa P1; sửa 2 P2 (quên nút mở đã bị gỡ trước khi xét mất focus; tên cho [data-cart-items], lead cho phép thêm sections/main-cart.liquid vào file được sửa). Gzip nguyên file do code-reviewer đo trước khi sửa P2: product-card 3036 → 3174, cart-page 1457 → 1902 B. WebKit chuột ở trang bộ sưu tập: lỗi có từ trước, vào backlog.
- 2026-12-23 (T06): `/cart` 2 dòng, BLOCK=theme, trung vị 5 lượt qua theme dev: mobile Perf 94 (93–96), A11y 100, LCP 2766 ms (2419–2806, chỉ ghi), CLS 0; desktop 99, A11y 100, LCP 675 ms, CLS 0,001. P3 ĐẠT: ngăn giỏ +, −, xóa CLS 0; xóa hết giỏ tối đa 0,046. Vế so với dev: theme #193039761704 = dev ee9875b + cài đặt người dùng.
- 2026-12-23 (T07): A1 ĐẠT trên Chromium (axe 0 ở 8 tổ hợp, 320 px không cuộn ngang, Tab, vùng chạm, focus sau thêm nhanh). "Không nói hai lần" lead chốt hiểu là vùng live của GIỎ: ĐẠT; trạng thái trên thẻ và ngăn giỏ cùng ghi "Added to cart" là hành vi thêm nhanh dùng chung, chờ NVDA. Nợ: Firefox/WebKit, forced-colors, NVDA/VoiceOver, iPhone.
- 2026-12-23 (T06, so với dev ee9875b, xen kẽ 5 lượt qua theme dev 9250/9239 + gzip-proxy, BLOCK=theme): P1 ĐẠT: mobile LCP 2582 → 2427 ms, Perf 94 → 96; desktop LCP 917 → 677 ms, Perf 98 → 99; A11y 100. P2 ĐẠT: trang sản phẩm 22 = 22 file, bộ sưu tập 13 = 13; trang chủ chỉ hơn product-card.js do section thử qa-product-card-hover trên máy người dùng. Vế "ví bật" nợ: store chưa có cổng ví.
