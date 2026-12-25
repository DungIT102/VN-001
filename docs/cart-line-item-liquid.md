# cart-line-item.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-line-item.liquid`
Liên quan: [quantity-input-liquid.md](quantity-input-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-line-edit-js.md](cart-line-edit-js.md) · [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet render MỘT dòng giỏ hàng (`<li>`): ảnh theo màu của biến thể (mục 4.8), tên sản phẩm, khối chi tiết (tùy chọn có tên, gói định kỳ, thuộc tính dòng, giảm giá của dòng, giá một món), stepper, bút chì sửa tùy chọn (PRD-20d), nút xóa, thành tiền (kèm giá gốc gạch ngang khi có giảm), đoạn lỗi rỗng. Viết tay, tầng 3 (snippet render markup thì sở hữu CSS của nó). Hai nơi gọi: drawer và trang `/cart`.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. `data-key`, `data-line`, class `cart-line-item__remove`, `cart-line-item__media` và id lỗi là hợp đồng với [cart-drawer-update-js.md](cart-drawer-update-js.md): đổi không báo lỗi.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `item` | `line_item` | có | — | Phần tử của `cart.items` |
| `index` | number | có | — | `forloop.index`; in vào `data-line` |
| `id_prefix` | string | không | `'CartLine'` | Tiền tố id của đoạn lỗi và ô số. Trang `/cart` truyền `'CartPage'` để không trùng id với drawer |
| `stepper` | boolean | không | `false` | In nút −/+ (chuyển cho `quantity-input`). Drawer và `/cart` đều truyền `true` (PRD-18) |
| `image_loading` | string | không | `'lazy'` | `'lazy'` hoặc `'eager'` (PRD-18). Chỉ `sections/main-cart.liquid` truyền (`eager` cho dòng đầu, ứng viên LCP của `/cart`). Giá trị vào `image_loading_mode` rồi vào `loading:` của `image_tag` |
| `edit_dialog_id` (PRD-20d) | string | không | không có | Id hộp thoại mà bút chì mở. Không truyền thì không in bút chì |

Đầu ra: một `<li class="cart-line-item" data-line data-key>`; cần nằm trong `<ul role="list">` trong form giỏ.

## 2. Nơi gọi (Grep 2026-12-03)
| Nơi gọi | Tham số |
|---|---|
| `sections/cart-drawer.liquid` | `item, index, stepper: true, edit_dialog_id: 'CartDrawer-LineEdit'` |
| `sections/main-cart.liquid` | `item, index, id_prefix: 'CartPage', stepper: true, edit_dialog_id: 'CartPage-LineEdit', image_loading: line_loading` (PRD-18, PRD-20d; Grep 2026-12-16; dòng cũ ghi `/cart` không truyền `stepper` đã lỗi thời) |
Ví dụ:
```liquid
{% for item in cart.items %}
  {% render 'cart-line-item', item: item, index: forloop.index, stepper: true %}
{% endfor %}
```

## 3. Hợp đồng DOM
| Phần tử | Thuộc tính | Dùng bởi |
|---|---|---|
| `li.cart-line-item` | `data-line="{{ index }}"`, `data-key="{{ item.key \| escape }}"` | update.js: `closest('[data-key]')`, `CSS.escape(key)` |
| `.cart-line-item__media` | — | CSS busy làm mờ |
| `a.cart-line-item__remove` | `href="{{ item.url_to_remove }}"`, `aria-label` = `cart.line.remove` kèm `product` | update.js `preventDefault` → quantity 0 |
| `button.cart-line-item__edit` (PRD-20d, mục 4.9) | `data-line-edit`, `data-edit-url="{{ item.url }}"`, `command="show-modal"`, `commandfor`, `aria-haspopup="dialog"`, `aria-label` = `cart_line_edit.open` kèm `product` | `cart-drawer.js`, `cart-page.js`: `noteEditedLine()` |
| `p.cart-line-item__error` | `id="<id_prefix>-Error-<item.key>"`, `role="alert"`, rỗng | update.js ghi lỗi; ô số trỏ tới nó bằng `aria-describedby` |
| giá | `item.final_line_price \| money_with_currency`; khi giảm thêm `<s class="cart-line-item__price-compare">` | thành tiền dòng, không phải đơn giá (mục 4.6) |
| `.unit-price` (trong `.cart-line-item__price`) | `render 'unit-price', item: item` | giá theo đơn vị (FIX-37), chỉ khi có số đo; xem [unit-price-liquid.md](unit-price-liquid.md) |

## 4. Quyết định
### 4.1 Nút xóa là `<a href="url_to_remove">`, không phải `<button>`
- **Vấn đề.** Kế hoạch ban đầu: nút icon `delete`. Không JS, nút `button` không làm gì.
- **Giải pháp** (lead, G2a, theo tài liệu Shopify): `<a href="{{ item.url_to_remove }}">` — mẫu Shopify, chạy không JS; JS nâng cấp bằng `preventDefault()` (trừ khi chuột không phải trái hoặc có phím Meta/Ctrl/Shift/Alt).
- **Ưu:** hoạt động không JS; mở tab mới vẫn đúng. **Nhược:** là link có `aria-label` "Remove <tên>" nhưng làm hành động; GET xóa dòng (do Shopify thiết kế).
- **Cách khác:** `<button>` — loại vì không JS thì chết.

### 4.2 Định danh dòng bằng `item.key`, không bằng số thứ tự
`key` ổn định khi dòng khác bị xóa; `index` đổi. `/cart/change.js` nhận `id: <key>`. `data-line` vẫn in nhưng JS chỉ dùng `data-key` (Biên bản G2a).

### 4.3 Ảnh
`image_tag` với `widths: '88, 176'`, `sizes: '88px'`, `width: 88`, `height` = `88 / aspect_ratio` làm tròn (không cắt), `loading: image_loading_mode` (mặc định `'lazy'`, xem tham số `image_loading`), `alt: ''` (ảnh trang trí, tên đã có ở link). Không ảnh: `div.cart-line-item__placeholder` (`aspect-ratio: 3/4`, `aria-hidden`).
**Bẫy.** `divided_by` trên số nguyên chia nguyên; ở đây `aspect_ratio` là số thực nên `88 / 1.5 = 58.67 → round = 59`.
**Lưu ý:** mặc định ảnh lazy ngay cả khi drawer mở — chấp nhận vì drawer đóng lúc tải; ảnh nằm ngoài màn hình đầu.

### 4.4 Chuỗi
`cart.line.remove` (tên nút xóa), `cart.line.each` (giá một món), `cart.page.discounts` (tên danh sách giảm giá), `products.product.option_label`, `sale_price`, `regular_price`; qua `quantity-input`: `cart.line.quantity|decrease|increase`. Mọi chuỗi qua `t` (xem [en-default-json.md](en-default-json.md)). Tùy chọn in mỗi dòng một cặp "Tên: giá trị" từ `item.options_with_values` (bản cũ nối giá trị bằng " / "), ẩn khi `product.has_only_default_variant`.

### 4.5 Mọi dòng chữ mới nằm TRONG `.cart-line-item__variant`
- **Vấn đề.** Trang giỏ đặt `__info` thành `display: contents` và chỉ định ô lưới cho `__name`, `__variant`, `__actions`. Một con mới của `__info` sẽ rơi sai cột.
- **Giải pháp.** Gom tất cả vào `capture line_details`, rồi in trong một `div.cart-line-item__variant` (trước đây là `<p>`), chỉ khi có nội dung.
- **Ưu:** không đụng CSS lưới của `main-cart`. **Nhược:** tên class "variant" nay chứa cả gói, thuộc tính, giảm giá. Tên cũ được giữ vì file cũ chỉ đổi tên ở đợt refactor (CLAUDE §5.1).

| Thứ tự | Phần | Khi nào in |
|---|---|---|
| 1 | `p.cart-line-item__option` | sản phẩm có tùy chọn |
| 2 | `p.cart-line-item__plan` | có `item.selling_plan_allocation` |
| 3 | `p.cart-line-item__property` | mỗi thuộc tính, trừ khóa bắt đầu `_` hoặc giá trị rỗng |
| 4 | `ul.cart-line-item__discounts` | có `item.line_level_discount_allocations` |
| 5 | `p.cart-line-item__each` | số lượng > 1; giá `item.final_price` |

"Giá một món" khác `unit-price` (giá theo đơn vị đo); giữ cả hai. **Bẫy:** giá một món đi qua `money | strip_html` trước khi vào `t`, nếu không định dạng tiền có thẻ sẽ hiện thành chữ thô.

### 4.6 Giá gốc gạch ngang
Khi `original_line_price > final_line_price`: in chữ ẩn `sale_price`, giá mới, chữ ẩn `regular_price`, rồi `<s>` giá gốc trên dòng riêng. Trình đọc màn hình không phải dựa vào gạch ngang hay màu (WCAG 1.3.1). Dòng riêng để hai giá vừa cột giá hẹp.

### 4.7 File trong thuộc tính dòng: chỉ in tên file, không link (FIX-39)
- **Vấn đề.** Ai cũng đặt được thuộc tính dòng cho người khác bằng một link `/cart/add` (đã thử, `docs/security-audit.md` SEC-02). Bản cũ biến mọi file trên `https://cdn.shopify.com/` thành link, kể cả file của shop khác: khách bấm vào file của người lạ ngay trong giỏ của bạn.
- **Giải pháp** (người dùng chốt 2026-12-23, `docs/plans/fix-cart-file-link.md`): không in `<a>`. Giá trị bắt đầu bằng `https://cdn.shopify.com/`, `/uploads/` hoặc `http:///uploads/` (dạng storefront tự đổi từ `/uploads/`) **và** phần đường dẫn có `/uploads/` thì rút còn tên file (đoạn cuối, bỏ `?…`). Giá trị khác in nguyên. Cả hai đi qua `products.product.option_label` (`t` tự escape).

| Giá trị | Giỏ hiện |
|---|---|
| `/uploads/ok.pdf` | `ok.pdf` |
| URL `https://cdn.shopify.com/…/uploads/x.pdf` | `x.pdf` |
| Chữ khách gõ, URL host khác | nguyên giá trị |

- **Ưu:** giỏ không còn đường dẫn tới file của người lạ. **Nhược:** khách không mở lại được file đã tải lên từ giỏ.
- **Cách khác đã loại:** chỉ nhận file của chính shop (ai cũng tải file lên được qua form của shop nên không kín).
- **Bẫy:** so phần **đầu** chuỗi, để chữ khách gõ có nhắc `/uploads/` không bị cắt. Đừng thêm lại link: `escape` không biến một URL lạ thành an toàn.

### 4.8 Ảnh đúng màu của dòng (FIX-54, 2026-12-24)
- **Vấn đề.** `item.image` rơi về ảnh đầu của sản phẩm khi biến thể chưa gán ảnh. Dòng ghi "Color: Black" mà ảnh là váy vàng.
- **Giải pháp.** Biến `line_image`, lấy theo thứ tự:

| Thứ tự | Nguồn | Khi nào |
|---|---|---|
| 1 | `item.variant.featured_image` | biến thể có ảnh riêng |
| 2 | `preview_image` của media khớp màu đầu tiên ([media-for-color-liquid.md](media-for-color-liquid.md)) | biến thể không có ảnh, có media khớp tên màu |
| 3 | `item.image` | không có gì khớp, như trước |

- **Ưu.** Cùng luật màu với trang sản phẩm, quick view và thanh mua dính; merchant không phải cấu hình gì.
- **Nhược.** Media khớp đầu tiên có thể là video hay 3D: dòng giỏ hiện ảnh bìa của nó. Màu "Blue" khớp cả ảnh "Light blue" (cả hai ghi ở `docs/refactor-backlog.md`).
- **Bẫy.** `media-for-color` trả chuỗi `,id,id,`. Code tách bằng `split: ','` rồi lấy phần tử thứ hai (`slice: 1`), vì trước dấu phẩy đầu là chuỗi rỗng; `plus: 0` đổi chữ thành số để `where: 'id'` khớp. Đổi định dạng chuỗi ở snippet kia thì ảnh lặng lẽ quay về `item.image`.
- **Kiểm.** `card-color-image.cjs cart` (AC N4) đạt. Theme editor thật (E23): **CHƯA KIỂM**.

### 4.9 Bút chì sửa tùy chọn (PRD-20d, 2026-12-25)
- **Vấn đề.** Khách chọn nhầm cỡ phải xóa món rồi quay lại trang sản phẩm.
- **Giải pháp.** Một `<button>` mở hộp thoại bằng `command="show-modal"`. Bút chì và nút xóa nằm chung `span.cart-line-item__tools` để luôn xuống dòng cùng nhau.

| Không in bút chì khi | Vì sao |
|---|---|
| Nơi gọi không truyền `edit_dialog_id` | không có hộp thoại để mở |
| Sản phẩm có một biến thể | không có gì để đổi |
| `item.product.available` sai | không còn biến thể nào mua được |
| Thẻ quà tặng | Biên bản chốt loại |
| Có `item_components` (bundle), có `parent_relationship`, hoặc là cha của dòng khác | có dòng khác bám vào dòng này |

- **Vì sao chỉ hiện khi có JS.** Hộp thoại do script đổ nội dung. Không có JS thì bấm ra bảng trống, nên `@media (scripting: none)` ẩn nút. Link xóa vẫn chạy.
- **Ưu.** Không thêm setting, không thêm request lúc tải. **Nhược.** Để biết dòng nào là cha, mỗi dòng duyệt lại cả `cart.items`: giỏ n dòng là khoảng n × n lượt. Giỏ dài chưa đo (Task.06 chỉ đo giỏ 2 dòng).
- **Chưa thử bằng hàng thật:** bundle, dòng cha con, thẻ quà tặng.

## 5. CSS (stylesheet của snippet, tầng 3)
| Quy tắc | Vì sao |
|---|---|
| Lưới 2 cột `minmax(0, var(--stf-cli-media)) minmax(min-content, 1fr)`; `--stf-cli-media` = `calc(var(--stf-size-80) + var(--stf-size-8))` = 88; ≥ `48em` thêm cột giá `auto` và `column-gap: var(--stf-space-24)` | FR-CD-2: 88 chưa có token. Cột chữ không hẹp hơn nội dung (điều khiển số lượng); thiếu chỗ (chữ phóng to) thì cột ảnh co. Để lưới tự co, không phải viết `calc` lặp số đo của `quantity-input`. **Cái mất đã chấp nhận:** chữ 200% thì ảnh còn 38 px (ngăn giỏ ở 375) và 0 px (trang giỏ ở 768); css-builder đo trên Chromium |
| `.cart-line-item__actions` `flex-wrap: wrap` | Cột hẹp thì link xóa (cùng bút chì) xuống dòng dưới điều khiển số lượng |
| `.cart-line-item__name::after` mở vùng chạm ±4 (`--stf-space-4`) | WCAG 2.5.8: hộp tên là 1 dòng 18 px, cần ≥ 24 |
| `.cart-line-item__remove`, `.cart-line-item__edit` 32×32 | Vùng chạm ≥ 24 |
| `.cart-line-item__tools` `display: flex` | Bút chì và nút xóa là một khối khi xuống dòng (PRD-20d) |
| `scroll-margin-block: var(--stf-space-8)` | WCAG 2.4.7: ring focus không bị cắt khi `overlay-dialog__body` cuộn |
| `.cart-line-item__error` 0 chiều cao khi rỗng; `:not(:empty)` thêm `margin-block-start` | Không dịch layout khi chưa có lỗi (CLS 0) |
| `.cart-line-item__property` `text-transform: none` | Chữ khách gõ và tên file giữ nguyên hoa/thường |
| `__discount-amount` `white-space: nowrap`; `__price-compare` `display: block`, màu chữ phụ | Số tiền không gãy; giá cũ xuống dòng riêng |
| Màu lỗi KHÔNG đặt (kế thừa `--stf-scheme-text`) | FR-CD-6: `status_error` trượt tương phản scheme 3, 4 |
| `@media (hover: hover)`: gạch chân tên, nền `--stf-scheme-bg-secondary` cho nút xóa | Hover chỉ trên thiết bị có hover |
**Bẫy.** `--stf-cli-media` là biến cục bộ khai ngay trên `.cart-line-item`, không phải token. Class `cart-line-item__*` dùng chung ở `/cart`: đổi luật là đổi cả hai nơi. `overflow-wrap: anywhere` cho tên và khối chi tiết (kể cả `__variant p`, vì base.css đặt `break-word` trên `p`); **giá không có** để số tiền không gãy giữa chữ số. Selector `__variant p` được giữ thay vì đổi hết sang class vì đổi sẽ vượt trần CSS (2.282 B so 2.215 B, Lịch sử task T01-02b).
**Lưu ý (cần designer xác nhận):** gạch chân khi hover, nền hover của nút xóa, `margin-block-start` 8 của dòng lỗi và `body-sm` cho chữ lỗi là lựa chọn của builder.

### 5.1 Hợp đồng với `sections/main-cart.liquid` (PRD-18, Grep 2026-12-16)
Trang `/cart` KHÔNG dùng nguyên bố cục của snippet: `main-cart.liquid` viết đè bằng selector hai class (`.main-cart .cart-line-item…`) vì thứ tự bundle `{% stylesheet %}` không được đảm bảo. Đổi tên hoặc luật dưới đây ở snippet làm gãy `/cart` trong khi drawer vẫn đúng (không báo lỗi).
| Tên trong snippet | `main-cart.liquid` làm gì với nó |
|---|---|
| `--stf-cli-media` (khai trên `.cart-line-item`) | Đọc lại làm cột ảnh của lưới dòng (cả bố cục hẹp và rộng) (`minmax(0, var(--stf-cli-media)) minmax(min-content, 1fr) var(--stf-main-cart-qty-col) var(--stf-size-100)`, 4 cột). `.main-cart__head` nằm ngoài `.cart-line-item` nên KHÔNG có biến này: cột đầu của hàng tiêu đề tự tính (ảnh + khoảng cách + tên) |
| `__media` | Đè vị trí lưới; `aria-busy` trên nội dung làm mờ nó |
| `__info` | `display: contents` để `__name`, `__variant`, `__actions` thành ô của lưới dòng |
| `__name`, `__variant`, `__actions`, `__price` | Đè `grid-column`/`grid-row` để cột Quantity và Total thẳng hàng |
| `__error` | Không đè: snippet đã `grid-column: 1 / -1`, `__media` trải 2 hàng nên lỗi tự xuống hàng dưới |
**Hai mốc khác nhau (bẫy).** Snippet đổi sang 3 cột bằng `@media (min-width: 48em)` (theo viewport). `/cart` đổi bằng `@container (min-width: 37.5rem)` (trước PRD-20d là 35rem) (theo bề rộng `.main-cart__lines`; ở 768 px bảng chỉ rộng ~276 px cạnh khối tóm tắt, nên mốc viewport sai). Dưới 37.5rem container, `main-cart` tự viết lại bố cục hẹp để khỏi dính 3 cột của snippet từ 48em. Đổi 48em ở snippet: kiểm `/cart` ở 768. Đổi 37.5rem: kiểm `/cart` ở 768-1024.
**Cách kiểm:** drawer và `/cart` ở 375, 768, 1440 (`tools/qa/main-cart-fidelity.cjs`, `tools/qa/main-cart-t01.cjs`, `tools/qa/cart-drawer-t02-measure.cjs`).

## 6. Khả năng truy cập
Tên link = tên sản phẩm; nút xóa có `aria-label` kèm tên; lỗi qua `role="alert"` + `aria-describedby` từ ô số; danh sách giảm giá có tên; giá cũ và mới có chữ ẩn riêng. axe 0 ở T07 của PRD-20a (Chromium). Vùng chạm ≥ 24×24; bút chì 32×32, dưới mức mong muốn 44 (nợ, `docs/refactor-backlog.md`). NVDA/VoiceOver: CHỜ NGƯỜI.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Drawer 3 dòng: mỗi `li` có `data-key` khác nhau; mỗi `p[role=alert]` có id `CartLine-Error-<key>` và rỗng.
2. `/cart`: id `CartPage-Error-<key>`; không id nào trùng với drawer.
3. Dòng không ảnh: có placeholder, không lỗi Liquid.
4. Tên dài 80 ký tự ở 320px: không cuộn ngang.
5. Nút xóa JS tắt: `GET url_to_remove` xóa đúng dòng.
6. CSS `cart-line-item` = 2.333 B min, 693 B gzip (`node qa/css-size.cjs`, 2026-12-25, sau PRD-20d).
7. Xóa dòng bằng JS: focus về `#CartDrawer-Items`.
8. `node qa/cart-price-wrap.cjs` (từ `tools/`): ở `/cart` 600, 768, 1024, 1440, giá dòng và giá đơn vị mỗi chuỗi 1 dòng.
9. Thêm vào giỏ với `properties {"Engraving":"A&B","_id":"x"}`: thấy "Engraving: A&B", 0 lần `_id`; số lượng 1 không có dòng "each", số lượng 2 có.
10. Thuộc tính `https://cdn.shopify.com.example.invalid/uploads/x`: in nguyên giá trị, 0 link. `/uploads/ok.pdf`: hiện `ok.pdf`, 0 link.
10b. (FIX-54) Gathered knot midi dress, Black / L: ảnh đen ở ngăn giỏ và `/cart`. Biến thể có ảnh riêng: đúng ảnh đó. Sản phẩm không ảnh: có `.cart-line-item__placeholder`.
10c. (PRD-20d) Giỏ `qa-ten-sizes` + `qa-one-image`: đúng 1 bút chì, ở dòng đầu; tắt JS ở `/cart`: 0 bút chì nhìn thấy, nút xóa còn (`node qa/cart-line-edit.cjs print`).
11. Từ `tools/` (cần theme dev và biến `STORE_PASSWORD`): `node qa/security-cart-search.cjs a b c d` thoát 0 (lead đo 2026-12-23 sau FIX-39, Chromium 1280).

Cập nhật tài liệu này khi: đổi tham số (kể cả `image_loading`), đổi class hoặc biến ở mục 5.1, đổi `data-*`/id lỗi, thêm nơi gọi (PRD-08), FR-CD-2/6 được áp.

## Câu hỏi mở
- Designer: màu/icon/cỡ chữ lỗi; hover nền + gạch chân; giữ chỗ dòng lỗi (hiện không).
- `alt=""` cho ảnh dòng: lý do chưa ghi nhận trong Biên bản; xác nhận với a11y-auditor nếu ảnh mang thông tin biến thể.
