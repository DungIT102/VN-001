# main-cart.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-cart.liquid`
Liên quan: [cart-page-js.md](cart-page-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-free-shipping-liquid.md](cart-free-shipping-liquid.md) · [cart-summary-liquid.md](cart-summary-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [cart-json.md](cart-json.md) · [site-footer-liquid.md](site-footer-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/main-cart.md` · `docs/specs/main-cart.md`

Section của trang giỏ hàng `/cart`, viết tay. Bản đầu (PRD-07) là trang tối giản không JS; PRD-18 làm lại theo thiết kế: tiêu đề CART, bảng dòng sản phẩm, cột tóm tắt bên phải do **4 block riêng tư** in ra (`_cart-totals`, `_cart-note`, `_cart-checkout-button`, `_cart-payment-icons`; tài liệu của 4 block này do lô khác viết, chưa có link). Section đọc dữ liệu `cart`, in bằng snippet `cart-line-item`; gốc là custom element `<cart-page>` ([cart-page-js.md](cart-page-js.md)) để đổi số lượng không tải lại trang.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị | Section trong `templates/cart.json` (khóa `main`) |
| Mã PRD | PRD-18 (thay bản PRD-07), PRD-20a, PRD-20b, PRD-20c (gỡ mã giảm giá), PRD-20d (bút chì sửa dòng) |
| JS | Có, nạp lười: `cart-page.js` (loader, +766 B gz lúc tải) → `cart-drawer-update.js` (import khi có ý định tương tác) |
| Setting của section | Không (`settings: []`). Đọc setting toàn cục `cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`, `cart_empty_collections`, `cart_empty_products`, và qua snippet `cart_free_shipping_*`; ghi chú do block `_cart-note` quyết |
| Ngân sách CSS | `main-cart` một mình: 3.576 B min, 947 B gzip (`css-size.cjs`, 2026-12-25, sau PRD-20d). Số cũ: `main-cart` + `_cart-checkout-button` 3.891 B min (T01-02c, PRD-20a). Số 3.657 B của 5 file là trước PRD-20a |
| Ngân sách JS lúc tải | loader ≤ 800 B gz; đo 766 (báo cáo T06-P1) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật, rồi `docs/plans/main-cart.md` mục 0 (Biên bản chốt). Không generator.
- **Bẫy hợp đồng.** Section phụ thuộc tên do snippet `cart-line-item`/`quantity-input` in ra (`data-key`, `data-quantity-field`, `data-quantity-action`, `.cart-line-item__remove`, `CartPage-Error-<key>`) và JS đọc lại theo tên: đổi một bên mà quên bên kia **không báo lỗi**, chỉ mất chức năng.
- Chú thích "vì sao" của CSS nằm trong `{% comment %}` ngay trên thẻ `{% stylesheet %}` (CLAUDE §3, FIX-12); không thêm chú thích vào trong thẻ.

## 1. Quyết định kiến trúc (Biên bản chốt 2026-12-15)

### 1.1 Cập nhật không tải lại: dùng chung một module với drawer
- **Vấn đề.** Thiết kế `/cart` có −/+/xóa; AC-18-2 đòi cập nhật tổng, bong bóng đếm, live region, focus mà không tải lại.
- **Giải pháp.** Phương án B: tổng quát hóa `cart-drawer-update.js` (thêm tham số phạm vi `scope`) và thêm loader nhỏ `cart-page.js`. Hai nơi dùng một logic. Section in `data-update-src`, `data-section-id`, `data-error-network` cho loader.
- **Ưu.** Một nguồn logic cho drawer và trang; đúng thiết kế; hành vi (hàng đợi, live, focus) giống drawer.
- **Nhược.** Sửa module dùng chung → phải kiểm hồi quy drawer; thêm task 03/04; +766 B gz JS lúc tải `/cart`.
- **Cách khác đã cân nhắc** (Biên bản chốt):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A: 0 JS, tải lại, bỏ −/+ | Ít task, 0 JS | Lệch thiết kế | Không (người dùng chọn B) |
| **B: tổng quát hóa module chung + loader** | Đúng thiết kế, một nguồn logic | Hồi quy drawer; +≈0,5 KB gz (thực tế 766 B) | **Chọn** |
| Module cập nhật riêng cho trang | Không đụng drawer | Lặp logic (CLAUDE §0.5 luật 4) | Loại |

### 1.2 Giao diện trang RIÊNG, snippet dùng chung
- **Vấn đề.** Drawer (sidebar) và trang giỏ khác bố cục; người dùng nhắc sau khi chốt.
- **Giải pháp.** Người dùng "ok": CSS bố cục bảng viết đè ở tầng 4 của `main-cart`; chỉ dùng chung markup/dữ liệu dòng (`cart-line-item`, `quantity-input`) và logic. Selector đè dùng hai class (`.main-cart .cart-line-item`) vì thứ tự bundle không đảm bảo.
- **Nhược.** Sửa hai snippet chung thì phải kiểm lại cả drawer và `/cart`. Luật busy (`aria-busy`) trùng với drawer: đề xuất gộp vào `cart-line-item` đã ghi `docs/refactor-backlog.md`.

### 1.3 Không JS vẫn mua được
- Form do `{% form 'cart' %}` in (mục 1.13), `method="post"` tới `/cart`; khi `@media (scripting: none)` nút −/+ ẩn (không làm gì khi không script), ô số vẫn gõ được; nút **Update** hiện. Khi `@media (scripting: enabled)` Update ẩn vì stepper tự cập nhật.
- **Ưu.** Đúng AC-18-3. **Nhược.** Dựa vào media feature `scripting`; **WebKit cho đường không JS chưa kiểm** (nợ từ PRD-07).
- Chi tiết loader khi import lỗi (trả về form gốc): [cart-page-js.md](cart-page-js.md) mục 4.

### 1.4 `min-block-size: 100svh` (FX-C1)
- **Vấn đề.** Xóa dòng cuối thì `cart-drawer-update.js` thay vùng nội dung bằng trạng thái rỗng ngắn, trang co lại và footer nhảy lên: **CLS 0.108 ở 1440, 0.284 ở 375** (đo hri=false, ~0,6 s sau input; báo cáo C1).
- **Giải pháp.** `.main-cart { min-block-size: 100svh }`: sàn cao bằng màn hình giữ footer dưới màn hình đầu, không dịch chuyển. Sau sửa: CLS 0 / 0 (FX-N1), axe 0, không cuộn ngang ở 320/375/1440 giỏ 2 dòng và giỏ rỗng. Dùng `svh` để thanh địa chỉ mobile không đổi chiều cao; không có token đơn vị viewport (tiền lệ `slideshow.liquid`).
- **Ưu.** Chỉ CSS (+~22 B: 3.635 → 3.657 B), không sửa module chung. **Nhược (người dùng đã chấp nhận, 2026-12-15):** giỏ rỗng hoặc ít hàng có khoảng trống phía dưới nội dung trước khi tới footer.
- **Cách khác đã cân nhắc:** B = JS khóa chiều cao trong module chung (đụng drawer, thêm byte); C = chấp nhận CLS (vượt ngưỡng 0.1 của AC-18-5).

### 1.5 Chữ IN HOA cố định
- Tiêu đề "CART" dùng class `display-7xl` (không phải `heading-7xl`: base.css không có, Biên bản sửa 12-15) và `--stf-tt-heading: uppercase` trên `.main-cart__title`. Hàng tiêu đề cột dùng `--stf-tt-body: uppercase`. Checkout dùng `--stf-tt-button: uppercase`; các dòng tiền tự đặt `text-transform: uppercase` trong `snippets/cart-summary.liquid`.
- **Lý do chữ hoa là cố định, không do merchant chọn:** thiết kế vẽ chữ hoa; section không có setting (0 setting mới, kế hoạch mục 4). Dùng CSS thay vì viết hoa sẵn trong chuỗi dịch theo mặc định Q12 của spec.

### 1.6 Container query 37.5rem (trước PRD-20d: 35rem)
- `.main-cart__lines` là `container-type: inline-size`; ở `@container (min-width: 37.5rem)` (600 px) dòng đổi sang 4 cột (ảnh, tên, số lượng, tổng) và hàng tiêu đề cột hiện. Ngưỡng = ảnh 88 + tên 140 + cột số lượng 200 + cột tổng 100 + 3 khoảng cách 24 = 600 (chú thích trong code).
- **PRD-20d nới cột số lượng 160 → 200** để bộ số lượng 106, bút chì 32, nút xóa 32 và 2 khoảng cách 8 (cộng lại 186) nằm một hàng. **Mất:** khung rộng 560 đến 600 px chuyển sang bố cục hẹp. Ô số lượng và chữ "Quantity" nay căn mép đầu cột, không căn giữa: dòng có và không có bút chì rộng khác nhau, căn giữa thì ô số lệch nhau giữa các dòng.
- **Vì sao theo container, không theo viewport:** ở 768 px bảng chỉ rộng ~276 px bên cạnh cột tóm tắt, nên viewport rộng không có nghĩa bảng rộng.
- `.main-cart__form` dưới `48em` (= 768 px, breakpoint token) là một cột `minmax(0, 1fr)`, để min-content của phần tóm tắt không làm trang rộng ra khi chữ phóng to. Từ `48em` hai cột `minmax(0, 1fr) clamp(min(var(--stf-size-384), 55%), 35%, var(--stf-size-480))` (tức `clamp(min(384px, 55%), 35%, 480px)`, thiết kế 416), `column-gap: min(var(--stf-size-60), 9%)`. Trần 55% và 9% chỉ tác dụng khi chữ phóng to, lúc cỡ `rem` không chừa chỗ cho dòng hàng.
- Padding tóm tắt dưới `48em` là `min(var(--stf-space-24), 10%)`: trần 10% để nút Checkout nằm trong viền khi chữ phóng to.

### 1.7 Số món và thanh vận chuyển nằm trong vùng được thay (PRD-20a)
- **Vấn đề.** JS chỉ thay ruột `[data-cart-content]`. Tiêu đề để ngoài thì số món đứng yên sau khi bấm +.
- **Giải pháp.** Chuyển `h1` thành con đầu của vùng này; số nhìn thấy `(n)` có `aria-hidden`, chữ ẩn dùng `site_header.cart_items`. Thanh `.main-cart__shipping` ngay dưới. Giỏ trống không in số.
- **Ưu:** không sửa JS. **Nhược:** `h1` bị thay mỗi lần cập nhật.
- `data-live-updated`/`data-live-removed` được nối thêm câu vận chuyển và in bằng `escape_once` (giải thích ở [cart-drawer-liquid.md](cart-drawer-liquid.md) mục 2). `ul` có thêm `aria-label` = `cart_drawer.items_label`.

### 1.8 Gợi ý khi giỏ trống
**Dành cho chủ cửa hàng:** vào Theme settings, nhóm Cart, chọn bộ sưu tập và sản phẩm cho giỏ trống (`cart_empty_collections`, `cart_empty_products`). Chưa chọn gì thì giỏ trống chỉ có thông điệp và nút như trước. Gợi ý chỉ hiện ở trang `/cart`, không hiện trong ngăn giỏ.

- **Giải pháp.** Tối đa hai hàng `scroll-row`: trước là thẻ `_collection-card` (block tĩnh, `content_for`), sau là `product-card`. Mỗi hàng có tiêu đề (`cart.page.empty_collections`, `cart.page.empty_products`). 2 thẻ một hàng; sản phẩm 4 thẻ từ `48em`. **`sizes` không đọc được `var()`**: đổi `flex-basis` thì đổi cả `collection_sizes`, `product_sizes`.
- **Ưu:** dùng lại thành phần có sẵn. **Nhược:** phải dùng selector hai class (`.main-cart .main-cart__suggestions`, `…__product`) để thắng `.scroll-row`.

| `section.index` | Thẻ bộ sưu tập | Thẻ sản phẩm (khi KHÔNG có hàng bộ sưu tập) |
|---|---|---|
| 1 | thẻ 1 eager, `_collection-card` tự đặt `high` | thẻ 1 eager + `high` |
| 2, 3, `nil` | thẻ 1 eager (đánh số từ 2 để không bị `high`) | thẻ 1 eager |
| > 3 | lazy | lazy |

Các thẻ còn lại lazy. Có hàng bộ sưu tập thì mọi thẻ sản phẩm lazy.

### 1.9 Hai script nạp sẵn ngoài vùng được thay
- **Vấn đề.** Xóa món cuối thì hàng gợi ý được đưa vào bằng Section Rendering; thẻ `<script>` đến theo cách đó **không chạy**.
- **Giải pháp.** Khi giỏ CÓ hàng và có chọn gợi ý, section in `scroll-row.js` (module) và, nếu có sản phẩm, `product-card.js` (defer) bên ngoài `<cart-page>`. Giỏ trống lúc tải thì snippet tự in.
- **Ưu:** nút mũi tên và thêm nhanh chạy ngay. **Nhược:** thêm tối đa 2 request ở giỏ có hàng.

### 1.10 Hạn chế đã biết
| Hạn chế | Tình trạng |
|---|---|
| Nút ví | Chưa kiểm: store chưa có cổng ví (nợ kiểm). Xem [_cart-checkout-button-liquid.md](_cart-checkout-button-liquid.md) |
| 320 px CÙNG chữ 200% | Còn cuộn ngang ở `/cart`; 1280 + 200% thì sạch. Sửa khi refactor |
| Module giỏ tải lỗi | Sau thêm nhanh ở giỏ trống, trang vẫn báo trống đến khi tải lại |
| Ảnh dòng đầu ở mobile là phần tử LCP nhưng không có `fetchpriority="high"` | Để đợt xử lý LCP |
| So tốc độ với `dev` (2026-12-23, giỏ 2 dòng, đo xen kẽ 5 lượt mỗi bản trên theme dev, trung vị trước → sau) | mobile Perf 94 → 96, LCP 2582 → 2427 ms; desktop Perf 98 → 99, LCP 917 → 677 ms; CLS không đổi. Kết luận: không chậm hơn (chênh lệch mobile nằm trong nhiễu đo). Thêm 2 request, 4,4 KB (`scroll-row.js`, `product-card.js`) khi setting gợi ý giỏ trống có dữ liệu |

### 1.11 PRD-20b: câu "added"; mã giảm giá đã gỡ (PRD-20c)
- **Đã gỡ 2026-12-24 (PRD-20c, `ebef696`):** ô nhập mã giảm giá, gồm form rỗng của section, block `_cart-discount` (cả dòng khai trong `blocks` của schema) và setting `cart_discounts`. Lý do: theme sẽ nộp Theme Store, yêu cầu của Theme Store cấm ô mã giảm giá ở giỏ (`docs/plans/remove-cart-discount.md`). Khách nhập mã ở bước thanh toán. Giảm giá đã áp (tên, số tiền theo dòng và theo đơn) vẫn hiện.
- **`data-live-added`** trên `[data-cart-content]` (khóa `cart_drawer.live_added`, nối câu vận chuyển), để `announce('added')` đọc khi khách thêm từ thẻ gợi ý mà trang ở lại ([cart-page-js.md](cart-page-js.md) mục 3.4).
- **Ghi chú trên `/cart`** vẫn là block `_cart-note` (ô luôn mở, nhãn `cart_drawer.note_label`). Bảng ghi chú và chữ gợi ý `note_placeholder` chỉ có ở ngăn giỏ. `SCOPE` của `cart-page.js` không có `noteError`, nên `/cart` không có dòng báo khi lưu ghi chú lỗi.

### 1.12 PRD-21a: vùng ứng dụng dưới giỏ (2026-12-23)
Ngay sau `</cart-page>`, section đặt static block `{%- content_for 'block', type: '_cart-apps', id: 'cart-apps', placement: 'page' -%}`. **Đừng dời nó vào trong `<cart-page>`:** phần trong đó bị vẽ lại, form của ứng dụng bị chặn submit, và `data-key`/`data-quantity-field` của ứng dụng bị coi là dòng giỏ. Chưa có khối con thì không in gì. Ứng dụng đổi giỏ phải phát cả `cart:refresh` và `cart:updated`: [_cart-apps-liquid.md](_cart-apps-liquid.md) mục 5.1.

### 1.13 FIX-49: form giỏ dùng `{% form 'cart' %}` (2026-12-24)
Section in `{% form 'cart', cart, id: form_id, class: 'main-cart__form', novalidate: '' %}` thay cho `<form>` viết tay, vì Shopify từ chối tải lên file có `<form … action=…>` viết tay. `id`, class, `action`, `novalidate` như cũ; thêm hai ô ẩn `form_type`, `utf8`. **Bẫy:** phải truyền cả `id` lẫn `class`, nếu không Shopify đặt `cart_form` và `shopify-cart-form`: lưới hai cột mất, không báo lỗi. Lý do đầy đủ: [cart-drawer-liquid.md](cart-drawer-liquid.md) mục 2.4.

Kiểm: đổi số lượng, xóa, ghi chú, Checkout, có JS và tắt JS, đạt ở Chromium, Firefox, WebKit. **CHƯA KIỂM:** sửa section trong theme editor thật (E25); app thật gắn vào form giỏ.

### 1.14 PRD-20d: hộp thoại sửa tùy chọn (2026-12-25)
Section truyền `edit_dialog_id: 'CartPage-LineEdit'` cho `cart-line-item` và render `cart-line-edit-dialog` với `id_prefix: 'CartPage', is_page: true`. Vị trí: **trong** `<cart-page>` để loader nghe được, **ngoài** `[data-cart-content]` để giỏ vẽ lại không đóng nó, **ngoài** form giỏ để form trong hộp thoại không bị lồng. Xem [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md), [cart-line-edit-js.md](cart-line-edit-js.md).

## 2. Cấu trúc HTML
```
cart-page.main-cart#MainCart-<section.id>   data-section-id data-update-src data-error-network
  p.visually-hidden[aria-live=polite][data-cart-live]
  div.main-cart__content[data-cart-content] data-live-updated data-live-removed data-live-added
    h1.main-cart__title.display-7xl         "Cart" + "(n)" + chữ ẩn
    div.main-cart__shipping                 (khi thanh có nội dung)
    form.main-cart__form#MainCart-Form-<id> (giỏ có hàng; {% form 'cart' %})
      div.main-cart__lines
        div.main-cart__head[aria-hidden]    Product | Quantity | Total
        ul.main-cart__items[data-cart-items][tabindex=-1] > li.cart-line-item × n  (id_prefix 'CartPage', stepper true)
        button.main-cart__update            "Update" (render 'button', outline)
      aside.main-cart__summary[aria-labelledby]  h2.visually-hidden + {% content_for 'blocks' %}
    div.main-cart__empty (giỏ rỗng)         p.main-cart__empty-message[tabindex=-1] + render 'button' (a)
    div.scroll-row.main-cart__suggestions × 0..2 (giỏ rỗng, sau .main-cart__empty)
  dialog#CartPage-LineEdit.sn-cart-sheet--page (luôn in, rỗng tới khi bấm bút chì)
```
| Lựa chọn thẻ | Lý do (từ code/kế hoạch) |
|---|---|
| Một `<h1>` | Trang có đúng một tiêu đề trang |
| `div.main-cart__head[aria-hidden]` | Hàng tiêu đề cột chỉ để nhìn; AC-18-1 cho phép "ẩn với trình đọc màn hình". Mỗi dòng đã tự mang nhãn qua snippet |
| `<aside aria-labelledby>` + `h2.visually-hidden` | Cột tóm tắt có tên landmark; tên = `cart.page.summary` |
| `ul[role=list][tabindex=-1]` | `role="list"` giữ ngữ nghĩa dù CSS đổi list; `tabindex=-1` để JS đưa focus về đây khi xóa dòng |
| `p.main-cart__empty-message[tabindex=-1]` | Đích focus khi giỏ vừa thành rỗng |
| `p[aria-live=polite][data-cart-live]` | Vùng đọc "đã cập nhật/đã xóa" |
Id form `MainCart-Form-<section.id>` và `MainCart-Summary-<section.id>` theo `section.id`. Id dòng dùng tiền tố `CartPage` để không trùng id của drawer khi cùng trang (drawer có ở mọi trang kể cả `/cart`).
Giỏ rỗng: thông điệp/nhãn/link lấy từ `settings.cart_empty_*`, trống thì dùng khóa `cart_drawer.empty_message`, `cart_drawer.empty_button`, `routes.all_products_collection_url`. Dòng đầu `loading="eager"`, các dòng sau `lazy` (quyết bằng `forloop.first`, không `section.index`).

## 3. CSS: nhà của từng quy tắc
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 3 | Dòng hàng, stepper | `cart-line-item`, `quantity-input` |
| 4 | Khung `width: min(100% - 2 * var(--stf-layout-padding), var(--stf-size-1200))`, `padding-block: 80/32`, `min-block-size: 100svh`, lưới form/lines/summary, đè dòng (`.main-cart .cart-line-item…`), container query 37.5rem, `@media (min-width: 48em)`, busy, `scripting` | `{% stylesheet %}` của file |
| 5 | Không có | Không `{% style %}` (0 setting) |
Biến cục bộ: `--stf-main-cart-qty-col: var(--stf-size-200)` (cột số lượng 200; trước PRD-20d là 160).
**Bẫy:**
- `.main-cart .cart-line-item__info { display: contents }` (từ 37.5rem) trao tên/biến thể/actions cho lưới dòng để cột Quantity và Total thẳng hàng. Đổi cấu trúc `cart-line-item__info` là vỡ lưới.
- Snippet tự đổi sang 3 cột ở `48em`; section phải viết lại bố cục hẹp (`grid-template-columns: minmax(0, var(--stf-cli-media)) minmax(min-content, 1fr)`) để thắng. Cùng cột với snippet: cột ảnh co trước cột chữ. Để lưới tự co thay vì viết `calc` lặp số đo của `quantity-input`. **Cái mất đã chấp nhận:** chữ 200% thì ảnh ở trang giỏ 768 co còn 0 px (ở 375 ngăn giỏ còn 38 px); css-builder đo trên Chromium.
- Busy: chỉ ảnh mờ `opacity: 0.6`, chữ giữ opacity 1 (tương phản), **không** `pointer-events: none` để bấm nhanh vẫn vào hàng đợi. Giá trị 0.6 do builder chọn, cùng giá trị drawer.
- Padding trên 80 / tiêu đề margin-dưới 56 để ra khoảng cách thiết kế 89/70 px đo tới nét chữ (line-height 56 cộng ~10 px mỗi bên).
- Viền ô nhập `--stf-input-border` (#8D8D8D, đạt 3:1, đã báo designer; Biên bản quyết định 3).

## 4. Khả năng truy cập và kiểm thử
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| Axe nghỉ/Tab/busy/422/lỗi mạng/drawer mở × 1440/375/320 | 0 vi phạm (18 ô) | T07-A1 |
| T07-A2 (vùng chạm, tương phản) | ĐẠT; link 18 px dòng (d) xem báo cáo | T07-A2 |
| Sau sửa C1 | axe 0; không cuộn ngang 320/375/1440 | FX-C1 |
| Lighthouse a11y 100 trên `/cart` | **Chưa kiểm** (mốc template) | báo cáo AC-18-6 |
| NVDA / VoiceOver | **CHỜ NGƯỜI** (giỏ 2 dòng, mở `/cart`) | báo cáo |
| Editor: thêm/xóa/kéo block, nạp lại section | **CHỜ NGƯỜI** (AC-T01b-N3) | báo cáo AC-18-7 |
Focus: sau thao tác về −/+/ô số tương ứng; xóa dòng về `[data-cart-items]` (hoặc `.main-cart__empty-message` khi rỗng) — logic ở [cart-drawer-update-js.md](cart-drawer-update-js.md).

## 5. Trạng thái và biên
| Trạng thái | Hiển thị |
|---|---|
| Giỏ ≥ 1 dòng | Form + bảng + tóm tắt |
| Giỏ rỗng (lúc tải hoặc sau khi xóa dòng cuối) | `.main-cart__empty`; JS thay vùng `[data-cart-content]` bằng HTML server |
| Busy | `aria-busy="true"` trên `[data-cart-content]`, ảnh mờ, `cursor: progress` |
| Lỗi 422 / mạng | Chữ trong `CartPage-Error-<key>` (snippet đã span cả hàng, section không cần luật); mạng không còn dòng thì đọc qua `[data-cart-live]` |
| Không JS | Nút Update hiện, −/+ ẩn |
| < 768 px | Một cột; từ 768 px hai cột (xem 1.6) |
| Ghi chú / thanh toán / checkout | Do block con; xóa được như nhau (người dùng "oke", checkout không khóa static) |
Estimate shipping **không** in: tách sang PRD-18b chờ designer vẽ trạng thái mở.

## 6. Phạm vi ảnh hưởng
Template `cart`. Dùng chung: `cart-line-item`, `quantity-input`, `button`, `payment-icons`, `cart-free-shipping`, `cart-summary` (qua block), `scroll-row`, `product-card`, `_collection-card`, `cart-line-edit-dialog` (PRD-20d), khóa `cart_drawer.*`/`cart.page.*`/`cart.free_shipping.*`, module `cart-drawer-update.js`. Chi tiết: [impact-map.md](impact-map.md).

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `/cart` giỏ 2 dòng, 1440 px: `h1` = "CART"; hàng PRODUCT/QUANTITY/TOTAL hiện; tóm tắt hai cột; 375 px một cột.
2. Bấm + một lần: đúng 1 `POST /cart/change.js`, không tải lại; `[data-cart-count]` header khớp `/cart.js`.
3. Xóa dòng cuối ở 1440 và 375: CLS toàn trang = 0 (trước sửa 0.108/0.284); footer không nhảy.
4. JS tắt: ô số + Update đổi được số lượng; −/+ ẩn; Update hiện.
5. Chạy theo `tools/qa/main-cart-a11y.cjs`: 0 vi phạm axe.
6. CSS `main-cart` = 3.576 B min (2026-12-25).
7. Chỉ có một `#MainCart-Form-…`; 0 id trùng với drawer.
8. Bấm +: số `(n)` ở `h1` = `item_count` của `/cart.js`, không tải lại.
9. Giỏ trống đã chọn 2 bộ sưu tập và 4 sản phẩm: đúng 2 `.main-cart__suggestions`, đúng thứ tự; chưa chọn: 0.
10. Xóa món cuối: hai hàng hiện, mũi tên cuộn được khi hàng tràn, focus ở `.main-cart__empty-message`. CLS ≤ 0,1 (T06 đo tối đa 0,046; bước 3 ghi 0 là số trước khi có hàng gợi ý).

11. (PRD-20c) `/cart`: 0 ô nhập mã, 0 `form[data-cart-tool-form]` khi chưa mở bút chì; danh sách block trong editor không còn "Discount code".

12. (PRD-21a) Chưa thêm khối: 0 `[data-cart-apps]`. Thêm Custom Liquid vào "App area": đúng 1 `[data-cart-apps]` nằm ngoài `cart-page`, mép trái và phải lệch `.main-cart` ≤ 1 px; bấm +: node đó giữ nguyên.

13. (FIX-49) Form giỏ có `id="MainCart-Form-<section.id>"`, class `main-cart__form`, `novalidate` và 1 `input[name=form_type]`; từ 768 px vẫn hai cột.

14. (PRD-20d) 1440, dòng có bút chì: bộ số lượng, bút chì, nút xóa trên một hàng, mép đầu thẳng với chữ "Quantity"; đúng 1 `#CartPage-LineEdit`, nằm ngoài `[data-cart-content]`.

Cập nhật tài liệu này khi: đổi `min-block-size`, ngưỡng 37.5rem/48em, tiền tố `CartPage`, thêm setting, đổi khóa `cart.page.*`, hoặc tìm được cách −/+ không JS.

## Câu hỏi mở
- Chữ in hoa (CSS `uppercase`) theo mặc định Q12 của `docs/specs/main-cart.md` (Lịch sử task 2026-12-15); designer chưa xác nhận.
- Bố cục desktop do builder chọn theo spec; 10 giá trị "chưa ánh xạ" (spec §13) lấy token gần nhất, cần designer xác nhận.
- WebKit cho đường không JS: nợ kiểm. Lighthouse a11y/perf `/cart`: chưa kiểm. NVDA/VoiceOver, editor: CHỜ NGƯỜI.
