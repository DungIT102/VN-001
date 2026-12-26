# cart-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/cart-drawer.liquid`
Liên quan: [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-tools-liquid.md](cart-tools-liquid.md) · [cart-sheet-liquid.md](cart-sheet-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-free-shipping-liquid.md](cart-free-shipping-liquid.md) · [cart-summary-liquid.md](cart-summary-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [overlay-group-json.md](overlay-group-json.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Section drawer giỏ hàng (PRD-07), mở từ icon giỏ ở header. Viết tay. Nó chỉ sống trong section group `overlay-group` (`enabled_on.groups: ["custom.overlay"]`), mỗi trang một instance, không có setting riêng: cấu hình đọc từ Theme settings `cart_*` và `drawer_color_scheme`. Khung dialog do snippet `overlay-dialog` vẽ; section lo nội dung, chân và hợp đồng DOM cho JS.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section nguyên khối (không block, không preset), trong group `custom.overlay` |
| Nơi dùng | `layout/theme.liquid` qua `{% sections 'overlay-group' %}` → mọi trang |
| Mã PRD | PRD-07, PRD-20a (thanh miễn phí vận chuyển, dòng tiền, View cart) |
| JS | Có: [cart-drawer-js.md](cart-drawer-js.md) (mọi trang) + [cart-drawer-update-js.md](cart-drawer-update-js.md) (nạp lười) |
| Ngân sách | CSS 4 file cụm tiền (`cart-free-shipping`, `cart-summary`, `_cart-totals`, section này): 2.996 B min (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64). Số PRD-07 ở mục 8 là trước thay đổi |

## 0.1 Trước khi sửa tay
Nguồn sự thật: file thật, rồi Biên bản §0 của `docs/plans/cart-drawer.md`. Không generator. Merchant không đổi được gì trong section (schema `settings: []`); "editor ghi đè" không áp dụng cho file này, nhưng **`sections/overlay-group.json` có thể bị editor ghi đè** ([overlay-group-json.md](overlay-group-json.md)). Mọi `id`, `data-*` ở mục 2 là hợp đồng với JS: đổi không báo lỗi.

## 1. Quyết định kiến trúc (Biên bản §0, 2026-12-02, người dùng "ok. Chốt đề xuất")
- **Vấn đề.** Cần drawer giỏ ở mọi trang, sửa giỏ không rời trang, giá theo market.
- **Giải pháp (Phương án A).** Section trong group mới `overlay-group`; khung = `overlay-dialog` (PRD-01) `variant: 'drawer-end'`; dòng hàng = snippet `cart-line-item`; stepper = snippet `quantity-input`; `assets/cart-drawer.js` cập nhật bằng Cart API + bundled section rendering (server render HTML, JS thay vùng).
- **Ưu:** tái dùng khung/focus/Esc/backdrop của overlay-dialog; HTML luôn do server render (đúng tiền tệ, thuế); `/cart` dùng chung hai snippet.
- **Nhược:** DOM drawer có mặt ở **mọi trang khi giỏ có hàng** (kế hoạch §12, chấp nhận, đo T06: DOM +19 ở giỏ rỗng); section phụ thuộc class nội bộ của overlay-dialog (`.overlay-dialog__body/__footer/__panel`).
- **Cách khác đã loại (Biên bản §0):** B — 0 JS, mỗi +/− tải lại trang; render client từ `/cart.js` (lặp markup, tiền sai market, JS nặng).
- **Phạm vi lõi** (Biên bản câu 1): dòng hàng, Total, Checkout, chữ thuế/ship, ghi chú đơn hàng, giỏ rỗng. **Hoãn:** shipping estimator, mã giảm giá, checkbox điều khoản, View cart, thanh free shipping, cross-sell (sau PRD-08).
- **PRD-20a (2026-12-23)** làm tiếp một phần đã hoãn: thanh miễn phí vận chuyển và link View cart, thêm giảm giá theo đơn. Nút ví KHÔNG đặt trong ngăn giỏ: ngăn giỏ có ở mọi trang nên script ví sẽ nạp ở mọi trang (Biên bản chốt).
- **Designer (mặc định đến khi có trả lời):** ORDER NOTE mở ô nhập (`<details>` + textarea); xóa dòng = nút icon `delete` cạnh stepper; mobile = panel toàn màn hình theo overlay-dialog; nút đóng giữ vị trí của overlay-dialog.
- **Mọi giá dùng `money_with_currency`** (người dùng, T01, 2026-12-02), thay mặc định "dòng `money`" ở Biên bản gốc.

- **PRD-20b (2026-12-23):** khối ghi chú thành hàng công cụ (`cart-tools`) và in setting "sau khi thêm" lên `<cart-drawer>` (mục 2.1). PRD-20b từng thêm ô mã giảm giá; đã gỡ 2026-12-24 vì Theme Store cấm (`docs/plans/remove-cart-discount.md`).
- **PRD-20c (2026-12-24):** ghi chú chuyển vào bảng `cart-sheet` đè lên ngăn (mục 2.3).
- **PRD-20d (2026-12-25):** mỗi dòng có bút chì sửa tùy chọn (mục 2.5).

## 2. Hợp đồng DOM
| Phần tử | `id` / thuộc tính | Dùng bởi |
|---|---|---|
| `<cart-drawer>` | `id="CartDrawer"`, `data-section-id`, `data-update-src`, `data-error-network`, `data-error-note` (khi `cart_note`), `data-after-add`, `data-after-add-url` | `cart-drawer.js`; update.js; `product-card.js` |
| Dialog | `render 'overlay-dialog'`, `id: 'CartDrawer-Dialog'` → tiêu đề `#CartDrawer-Dialog-title` | update.js chép tiêu đề mới |
| Vùng thông báo | `<p class="visually-hidden" id="CartDrawer-Live" aria-live="polite">` | update.js `say()` |
| Nội dung | `<div id="CartDrawer-Content" class="cart-drawer__content" data-live-updated data-live-removed data-live-added>` | update.js: vùng bị thay; `aria-busy`; đọc chuỗi live từ HTML mới |
| Form | `{% form 'cart', cart, id: 'CartDrawer-Form', novalidate: '' %}` (FIX-49, mục 2.4) | nút Checkout (`form_id`), textarea ghi chú (`form="…"`) |
| Danh sách | `<ul id="CartDrawer-Items" role="list" tabindex="-1" aria-label>` | đích focus khi xóa dòng |
| Chân | `<div class="cart-drawer__footer" id="CartDrawer-Footer">` (chỉ khi `cart.item_count > 0`) | update.js thay/xóa/thêm |
| Công cụ | `render 'cart-tools'` trong chân: nút `#CartDrawer-Note-Open` và dòng `#CartDrawer-Note-Error[data-note-error]` ([cart-tools-liquid.md](cart-tools-liquid.md)) | update.js trả focus, ghi câu lỗi |
| Bảng ghi chú | `dialog#CartDrawer-NoteSheet[data-cart-tool="note"]`, sau `#CartDrawer-Dialog` (mục 2.3) | `cart-drawer.js`, update.js, `overlay-dialog.js` |
| Hộp thoại sửa dòng (PRD-20d) | `dialog#CartDrawer-LineEdit[data-cart-tool="line-edit"]`, sau bảng ghi chú (mục 2.5) | `cart-drawer.js`, update.js, `cart-line-edit.js`, `overlay-dialog.js` |
| Dòng tiền | `render 'cart-summary', class: 'cart-drawer__summary'`; số tổng có `data-cart-total` | Không JS theme nào đọc (Grep 2026-12-23) |
| Hàng nút | `<div class="cart-drawer__actions">`: View cart (`<a>` kiểu `outline`, `id="CartDrawer-ViewCart"`) và Checkout (`id="CartDrawer-Checkout"`) | Checkout giữ `form_id` và `name: 'checkout'` mà `cart-drawer.js` dựa vào. Hai `id` (FIX-44) để update.js trả focus về đúng nút sau khi chân bị vẽ lại; bỏ `id` thì focus rơi về `<body>` |
| Thanh vận chuyển | `render 'cart-free-shipping'`, đầu `#CartDrawer-Content` khi giỏ có hàng | Nằm trong vùng bị thay nên tự cập nhật |
| Template đếm | `<template id="CartDrawer-CountTemplate">` chứa bản sao bong bóng `[data-cart-count]` của site-header | update.js thay mọi `[data-cart-count]` |

**Bẫy 1.** Ba thuộc tính `data-live-updated`, `data-live-removed`, `data-live-added` mang số đếm và câu vận chuyển tại thời điểm render, nên JS PHẢI đọc chúng từ HTML **mới** của phản hồi.

**Ghép chuỗi (PRD-20a).** Section `capture` snippet với `text_only: true` rồi nối vào sau câu đếm: `updated`/`removed` nối bằng `". "`, `added` nối bằng `" "`. Cả ba in bằng `| escape_once`: biến đã được `t` escape một lần, `escape` sẽ thành `&amp;amp;` (CLAUDE §13). Trước đây `updated`/`removed` bị escape kép; nay đã hết. Đoạn ghép này lặp ở `main-cart` (đã ghi `docs/refactor-backlog.md`). **Bẫy:** dấu nối ". " ghép cứng trong Liquid, không qua `t`.

**`data-live-added` (FIX-19).** `cart-drawer-update.js` đọc vào `messages.added`; `announce('added')` ghi vào `#CartDrawer-Live` sau Add (xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 9).

**Bẫy 2.** Template đếm dùng class `site-header__cart-count` của section khác: `theme check` cảnh báo `ValidScopedCSSClass`, nên có cặp `theme-check-disable/enable` quanh nó. Đổi class bong bóng ở site-header thì phải đổi cả ở đây.

**Bẫy 4.** Dialog ngăn phải là `<dialog>` **đầu tiên** trong `<cart-drawer>`: loader lấy bằng `querySelector('dialog')`.

**Bẫy 3.** `id="CartDrawer"` cố định + một instance mỗi trang. Đặt thêm section này vào group khác → id trùng.

### 2.1 Setting "sau khi thêm" in ra `data-*` (PRD-20b)
- **Vấn đề.** Script thêm hàng là file tĩnh, không đọc được `settings`.
- **Giải pháp.** Section đổi `cart_action_after_add` thành thuộc tính. Người đọc: [product-card-js.md](product-card-js.md) mục 2.9.

| Setting | `data-after-add` | `data-after-add-url` |
|---|---|---|
| `drawer` (mặc định), trống | `drawer` | không in |
| `none` | `none` | không in |
| `page` | `page` | `routes.cart_url` |
| `checkout` | `checkout` | `routes.root_url` + `/checkout`, gộp `//` |
| `custom` có link | `custom` | `cart_action_custom_link` (qua `escape`) |
| `custom` không link | `drawer` | không in |

**Bẫy:** `root_url` là `/fr` không có `/` cuối, ghép thẳng `checkout` sẽ ra `/frcheckout`. Cách ghép này có hai bản (ở đây và `product-form.liquid`, nợ). **Nhược:** setting đi theo ngăn giỏ, không có section này thì mất.

### 2.2 Vùng ứng dụng (PRD-21a, 2026-12-23)
- **Vấn đề.** `#CartDrawer-Content` và chân bị vẽ lại mỗi lần giỏ đổi; ứng dụng đặt trong đó mất trạng thái.
- **Giải pháp.** Trong thân dialog, ngay sau thẻ đóng `#CartDrawer-Content`: `{%- content_for 'block', type: '_cart-apps', id: 'cart-apps' -%}` (không truyền `placement`). Khung in ra có `data-cart-apps`; chưa có khối con thì không in.
- **CSS.** `.cart-drawer__content:has(+ [data-cart-apps]) { min-height: 0; }`: bình thường nội dung cao 100% thân dialog, nên không bỏ thì vùng ứng dụng luôn nằm dưới mép cuộn.
- **Ưu:** giữ node qua mọi cập nhật giỏ. **Nhược:** khi có ứng dụng, giỏ trống không còn lấp đầy thân dialog.
- **Editor:** phải mở ngăn giỏ trong khung xem trước mới thấy ứng dụng.
- Tên ứng dụng phải tránh và sự kiện dùng chung: [_cart-apps-liquid.md](_cart-apps-liquid.md) mục 5.

### 2.3 Bảng ghi chú (PRD-20c, 2026-12-24)
Section dựng thân bảng bằng `capture` rồi gọi [cart-sheet-liquid.md](cart-sheet-liquid.md), sau `render 'overlay-dialog'`:
```
label.visually-hidden[for=CartDrawer-Note]
textarea#CartDrawer-Note.cart-drawer__note-field[name=note][form=CartDrawer-Form][autofocus][autocomplete=off][aria-describedby=CartDrawer-Note-SheetError]
p#CartDrawer-Note-SheetError[data-note-error]
```

| Điểm | Vì sao |
|---|---|
| Bảng là anh em của `#CartDrawer-Dialog`, không lồng trong | Lồng thì WebKit để Tab lọt ra ngăn phía sau, Enter xóa dòng hàng ([cart-sheet-liquid.md](cart-sheet-liquid.md) mục 3.1) |
| `form="CartDrawer-Form"` | Bấm Checkout gửi luôn ghi chú đang có trong ô, kể cả khi chưa lưu được |
| Lưu khi đóng bảng | Ghi vào giỏ cả khi khách không bấm Checkout ([cart-drawer-update-js.md](cart-drawer-update-js.md) mục 14) |
| `autocomplete="off"` | Firefox khôi phục chữ cũ khi tải lại, module sẽ tự lưu đè lên ghi chú |
| `cart.note \| escape` | Ghi chú là dữ liệu khách nhập |
| Hai dòng `[data-note-error]` | Một cạnh nút (chân ngăn), một trong bảng; nút và ô trỏ tới bằng `aria-describedby`. Không `role` vì câu được đọc qua `#CartDrawer-Live` |
| `data-error-note` | Khóa `cart_drawer.note_error` cho JS, chỉ in khi `cart_note` |

Bảng in cả khi giỏ trống (chỉ phụ thuộc `cart_note`), còn nút mở chỉ có khi giỏ có hàng.

### 2.4 Form giỏ do `{% form 'cart' %}` in (FIX-49, 2026-12-24)
- **Vấn đề.** Từ 2026-12-24 Shopify từ chối tải lên file có `<form … action=…>` viết tay ("Invalid request").
- **Giải pháp** (người dùng: "chốt phương án B"). Dùng thẻ `form` loại `cart`. HTML vẫn có `method="post"`, `action="/cart"`, `novalidate` và `id="CartDrawer-Form"`, nên nút Checkout, ô ghi chú và JS không phải sửa.
- **Khác bản cũ.** Thêm hai ô ẩn `form_type`, `utf8` ở đầu form, `accept-charset` và `enctype`; Shopify tự đặt `class="shopify-cart-form"` vì section không truyền `class` (theme không có luật nào dùng class này).
- **Bẫy.** Bỏ `id:` thì Shopify đặt `cart_form`: mọi `form="CartDrawer-Form"` mất đích mà không báo lỗi.
- **Kiểm.** +/−, ghi chú, xóa, Checkout đạt ở Chromium, Firefox, WebKit. **CHƯA KIỂM:** sửa section trong theme editor thật rồi thao tác (E25); app thật gắn vào form giỏ.

### 2.5 Hộp thoại sửa tùy chọn của dòng (PRD-20d, 2026-12-25)
Section truyền `edit_dialog_id: 'CartDrawer-LineEdit'` cho `cart-line-item`, rồi render `cart-line-edit-dialog` với `id_prefix: 'CartDrawer'` sau bảng ghi chú. Đặt cạnh `#CartDrawer-Dialog`, không lồng trong, cùng lý do với bảng ghi chú (mục 2.3). **Luôn in**, kể cả giỏ trống và khi tắt `cart_note`: khách thêm hàng thì giỏ vẽ lại và bút chì xuất hiện, còn vỏ nằm ngoài vùng vẽ lại nên phải có sẵn. **Nhược:** thêm một dialog rỗng vào HTML mọi trang. Xem [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md), [cart-line-edit-js.md](cart-line-edit-js.md).

## 3. Cấu trúc HTML
```
<cart-drawer #CartDrawer>
  <dialog (overlay-dialog, drawer-end)>
    h2#CartDrawer-Dialog-title   "Cart (n)" / "Cart"
    .overlay-dialog__body
      p#CartDrawer-Live (visually-hidden, aria-live=polite)
      div#CartDrawer-Content
        .sn-cart-free-shipping (khi có)
        form#CartDrawer-Form > ul#CartDrawer-Items > li.cart-line-item × n   (hoặc .cart-drawer__empty)
      div.b-cart-apps[data-cart-apps]   (chỉ khi App area có nội dung)
    .overlay-dialog__footer > div#CartDrawer-Footer (.sn-cart-tools, .sn-cart-summary, .cart-drawer__actions: View cart + Checkout)
  dialog#CartDrawer-NoteSheet.sn-cart-sheet   (khi cart_note; không nằm trong dialog ngăn)
  dialog#CartDrawer-LineEdit.sn-cart-sheet    (luôn in, rỗng tới khi bấm bút chì)
  template#CartDrawer-CountTemplate
```
| Thẻ | Vì sao |
|---|---|
| `<ul role="list">` + `<li>` | Danh sách dòng hàng; `role="list"` giữ ngữ nghĩa vì base.css reset list style |
| `{% form 'cart' %}` + `<button type="submit" name="checkout">` | Checkout là gửi form tới `/cart` (cách chuẩn Shopify) |
| `<button command="show-modal">` + `<dialog>` | Mở bảng ghi chú bằng cơ chế của trình duyệt |
| `<label>` ẩn + `<textarea>` | Ô có tên dù mắt chỉ thấy chữ gợi ý |
| `<p aria-live="polite">` | Thông báo kết quả; xem [cart-drawer-update-js.md](cart-drawer-update-js.md) |
| `<template>` | Mang bản sao bong bóng đếm mà không hiện, không nhân đôi id |

Tiêu đề: `cart_drawer.title` nội suy `count: cart.item_count`; giỏ rỗng `cart_drawer.title_empty`. Giỏ rỗng: chữ lấy từ `settings.cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`; trống thì dùng khóa dịch `cart_drawer.empty_message`, `cart_drawer.empty_button` và `routes.all_products_collection_url`.

## 4. Setting và nguồn cấu hình
Section không có setting. Nó đọc Theme settings (trạng thái hiệu lực: **Ngay** = file này đọc trực tiếp bằng `settings.<id>`):
| Setting `id` | Ảnh hưởng | Hiệu lực |
|---|---|---|
| `cart_note` | Nút, bảng ghi chú, `data-error-note` | **Ngay** |
| `cart_action_after_add`, `cart_action_custom_link` | `data-after-add*` | **Ngay** (PRD-20b) |
| `cart_empty_message` / `cart_empty_button_label` / `cart_empty_button_link` | Giỏ rỗng | **Ngay** |
| `drawer_color_scheme` | Màu khung (do `overlay-dialog` đọc) | **Ngay** (qua snippet) |
| `cart_free_shipping_show`, `cart_free_shipping_product`, `cart_free_shipping_product_international` | Thanh vận chuyển (snippet đọc) | **Ngay** |
Chưa có toggle cho Checkout, câu thuế, View cart (FR-CD-1 là đề xuất): cả ba luôn in khi giỏ có hàng.

## 5. CSS: nhà của từng quy tắc
| Tầng | Nội dung | Nhà |
|---|---|---|
| 1 | focus ring, `visually-hidden`, reset `ul[role=list]` | `assets/base.css` |
| 3 | Dòng hàng, stepper, thanh vận chuyển, dòng tiền | `cart-line-item`, `quantity-input`, `cart-free-shipping`, `cart-summary` |
| 4 | Bố cục nội dung, danh sách, giỏ rỗng, chân, hàng nút, busy, ô ghi chú (`.cart-drawer__note-field`) và khoảng cách dòng lỗi trong bảng | `{% stylesheet %}` của file này |
| 5 | — | Không có `{% style %}` (không setting) |
- **Busy:** `.cart-drawer__content[aria-busy='true']` → `cursor: progress`; chỉ `.cart-line-item__media` mờ `opacity: 0.6` với transition `--stf-duration-base`/`--stf-ease-out`. Không mờ chữ để axe `color-contrast` không bắt (Biên bản T04 A1).
- **Chữ:** dùng class preset trong markup; chữ hoa của nút Order note nằm ở `cart-tools` (dòng tiền tự viết hoa trong `cart-summary`). Người dùng xác nhận: cỡ chữ ăn theo preset, KHÔNG thêm setting cỡ chữ (T02).
- **Giá trị chưa có token (FR-CD-2):** rộng tối thiểu của nút giỏ rỗng 210 = `min-inline-size: min(100%, calc(var(--stf-size-200) + var(--stf-size-10)))` (`min(100%, …)` để nút không lọt ra ngoài ở chữ lớn, FIX-64); cao nút ghi chú 50 → `--stf-size-48` (nay ở `cart-tools`).
- **Bẫy:** `.cart-drawer__empty .button` dùng hai class (P2 T02). `margin-block-start` cho `ul` vì base.css reset `padding` của `ul[role=list]`.
- Không `!important`, không hard-code màu.
- **Lưu ý (cần designer xác nhận):** `opacity: 0.6` khi busy, nền hover và gạch chân tên sản phẩm (ở `cart-line-item`) do builder chọn; design-fidelity-qa "duyệt" ở T04 nhưng chưa có xác nhận của designer.

### 5.1 Chân ngăn giỏ cuộn riêng, hàng nút dính đáy (PRD-20a)
- **Vấn đề.** Chữ phóng 200% đẩy nút Checkout ra ngoài màn hình.
- **Giải pháp** (lead duyệt ở T01-02a; lý do từng dòng ở `{% comment %}` trên stylesheet):

| Quy tắc | Vì sao |
|---|---|
| `.cart-drawer__footer` `max-height: 45dvh; overflow-y: auto` | Chân không lấn hết chỗ của danh sách dòng |
| `margin-inline` âm + `padding` `--stf-space-4`, `scroll-padding` | Vòng focus không bị cắt ở mép vùng cuộn |
| `.cart-drawer__actions` `position: sticky` + công thức `bottom` ở mục 5.2 | Checkout luôn thấy; chân thấp thì hàng nút chìm bớt để chừa chỗ cho nút Order note và câu lỗi |
| `.cart-drawer__actions:has(:focus-visible) { bottom: 0 }` | Focus không tự cuộn hàng đang chìm vào tầm nhìn, nên focus bàn phím kéo cả hàng lên. `:focus-visible` để bấm chuột không làm hàng nhảy dưới con trỏ |
| `.cart-drawer__actions > *` `--stf-sn-button-min-height: var(--stf-size-44); flex: 1 1 var(--stf-size-148)` | Hai nút một hàng, hẹp quá thì xuống dòng; vùng chạm 44. Dùng nút chỉnh của `button` chứ không đặt `min-height`: một luật `min-height` một class thắng hay thua tùy thứ tự gộp CSS. Nhãn dài thì xuống dòng và nút cao thêm (FIX-64) |

- **Ưu:** chỉ CSS. **Nhược:** thêm một vùng cuộn lồng trong drawer. **Lưu ý:** 45dvh và 148 chưa có designer xác nhận.

### 5.2 Công thức `bottom` của hàng nút (PRD-20c)
`bottom: max(-1 * size-28, min(0px, 100% - 148 - 24))`. `100%` tính theo chiều cao vùng cuộn (chân ngăn). Các token tính bằng `rem` nên lớn theo cỡ chữ.

| Vế | Để làm gì |
|---|---|
| `100% - size-148` | Chân thấp hơn 148 thì ra số âm: hàng nút chìm, không che hết nội dung phía trên |
| `- size-24` | Chìm sớm và thêm 24, chừa chỗ cho câu lỗi ba dòng và nút Order note |
| `min(0px, …)` | Chân đủ cao thì bằng 0: dính đúng đáy |
| `max(-1 * size-28, …)` | Trần chìm 28. Không có nó, ở zoom 400% (320×256) hàng chìm 57 px, Checkout chỉ còn khoảng 3 px |

| Điều kiện đo (số của lead, 2026-12-24) | Checkout nhìn thấy |
|---|---|
| 320×256 | 32 / 44 px |
| Chữ 200%, 375×667 | 68 / 88 px |

Ví dụ 320×256: hàng chìm 28, trong đó 16 là `padding-bottom` của hàng, nên nút khuất 12 px: 44 - 12 = 32.

- **Cái mất đã chấp nhận:** lúc mới mở ngăn ở hai cỡ trên, Checkout bị khuất một phần; nhãn vẫn đọc được, cuộn hoặc focus thì thấy trọn.
- **Nợ P2:** chữ 200%, vừa dùng phím vừa bấm chuột thì hàng có thể nhảy lúc bấm, làm trượt nút.
- **Đã bỏ:** luật `.cart-drawer__footer:has([open])` (không còn `<details>` trong chân).

**Tên đã bỏ** (CSS hay script viết theo tên cũ không báo lỗi): các class phần tử dòng tổng và câu thuế của khối `cart-drawer` nay là `.sn-cart-summary__row`, `.sn-cart-summary__amount`, `.sn-cart-summary__taxes`; số tổng vẫn chọn được bằng `[data-cart-total]`.

## 6. JavaScript
Xem [cart-drawer-js.md](cart-drawer-js.md) và [cart-drawer-update-js.md](cart-drawer-update-js.md). Section tự không in script (thẻ nằm ở `layout/theme.liquid`, [theme-liquid.md](theme-liquid.md)).

## 7. Khả năng truy cập
| Hạng mục | Cách làm / kết quả (nguồn báo cáo) |
|---|---|
| Tên dialog | `<h2>` "Cart (n)" qua `aria-labelledby` của overlay-dialog |
| Bàn phím | Tab vòng không thoát nền; Esc đóng, focus về icon (T07-A1, 16/16 Chromium + Firefox) |
| Live | Chuỗi riêng, đọc đúng 1 lần/thao tác (T04-A2) |
| Lỗi | `<p role="alert">` rỗng sẵn tại từng dòng; tương phản chữ lỗi 6,16–18,88 mọi scheme (do dùng `--stf-scheme-text`; `status_error` thật trượt ở scheme 3 = 1,57 và 4 = 3,79: FR-CD-6) |
| Axe | 0 vi phạm toàn trang ở 16 tổ hợp ("/" + /cart × 1440/375 × rỗng/3 dòng/422/lỗi mạng) |
| Busy | `aria-busy` + `cursor: progress` + ảnh mờ (không chỉ màu) |
| Reflow | chuỗi 1,5× ở 320 không cuộn ngang (T05-A1). 320×256: ring focus có thể bị cắt vì vùng cuộn overlay-dialog chỉ 32 px (P2, FR-CD-4) |
| Trình đọc màn hình | NVDA/VoiceOver: CHỜ NGƯỜI (kịch bản `docs/reports/cart-drawer-t07-sr.md`) |

## 8. Hiệu năng
| Hạng mục | Trần | Đo |
|---|---|---|
| CSS đường drawer | ≤ 3,9 KB min (Biên bản T04) | 3.835 B (css-size) |
| JS mọi trang | cart-drawer.js ≤ 2 KB | 1.933 B |
| JS nạp lười | ≤ 5,5 KB | 5.380–5.388 B |
| DOM | 35 + 18 × dòng (không `<path>`) | 87 với 3 dòng |
| CLS | 0 | 0 mọi kịch bản 1440/375 (T04-P1); P2: dòng giỏ 375 dịch ≈ 0,015 lúc mở, nằm trong `hadRecentInput` |
| Lighthouse mobile giỏ rỗng A/B | chênh ≤ 2 điểm | perf 91 → 92,5 (p 0,49); giỏ 3 dòng: **chưa đo** (429 ×2) |
| Liquid | — | 0,65 ms (T06-P1) |
Ảnh: widths 88/176, lazy (xem [cart-line-item-liquid.md](cart-line-item-liquid.md)). `content-visibility` đã thử và **không đưa vào** (−29% task dài nhưng tổng việc không giảm, thanh cuộn nhảy).

## 9. Trạng thái và nội dung biên
| Trạng thái | Hành vi |
|---|---|
| Giỏ rỗng | Không form, không chân; thông điệp + nút căn giữa |
| Tắt `cart_note` | Không hàng Order note, không bảng, không `data-error-note` |
| Tên dài | `overflow-wrap: anywhere` ở cart-line-item |
| Vượt tồn kho (422) | Lỗi tại dòng |
| Không ảnh | `.cart-line-item__placeholder` |
| Giỏ 20 dòng | Đo task dài chuyển T06; chưa có số liệu |
| Thanh vận chuyển | Ẩn theo [cart-free-shipping-liquid.md](cart-free-shipping-liquid.md) mục 3.1 |
| Đang gõ trong bảng ghi chú khi giỏ cập nhật | Bảng vẫn mở, chữ và con trỏ nguyên (bảng nằm ngoài vùng vẽ lại) |
| Giỏ thành trống khi bảng mở | Nút mở mất nên module đóng bảng |
| Lưu ghi chú lỗi | Chữ giữ nguyên, hai dòng lỗi hiện, đọc qua vùng live |

## 10. Phạm vi ảnh hưởng
`layout/theme.liquid` (mọi trang), `sections/site-header.liquid` (`data-cart-drawer-trigger`, `[data-cart-count]`), `snippets/overlay-dialog.liquid` (phụ thuộc class nội bộ), `snippets/cart-line-item.liquid`, `snippets/cart-free-shipping.liquid`, `snippets/cart-summary.liquid`, `snippets/cart-tools.liquid`, `snippets/cart-sheet.liquid`, `snippets/cart-line-edit-dialog.liquid`, `assets/overlay-dialog.js`, `sections/overlay-group.json`, locale `cart_drawer.*`, `cart.free_shipping.*`. Chi tiết: [impact-map.md](impact-map.md). Kiểm lại: header icon giỏ + count, menu-drawer và localization cùng trang (3 dialog, chỉ một mở), mọi template.

## 11. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (cảnh báo `ValidScopedCSSClass` ở template đếm là đã biết).
2. Theme dev upload không "Failed" cho `overlay-group.json` (xem bẫy upload ở [header-group-json.md](header-group-json.md) mục 3).
3. Giỏ 3 dòng, 1440: DOM drawer ≈ 87 node (không `<path>`); tiêu đề "Cart (3)"; giá có mã tiền tệ.
4. Giỏ rỗng: tiêu đề "Cart", không chân, nút "Continue shopping" rộng ≥ 210 px (chỗ chứa hẹp hơn 210 px thì rộng bằng chỗ chứa, không tràn).
5. Trang chỉ có 1 `#CartDrawer`, 0 id trùng.
6. CSS 4 file cụm tiền = 2.996 B min (`node qa/css-size.cjs`, từ `tools/`).
7. Axe toàn trang với drawer mở ở rỗng / 3 dòng: 0.
8. Theme editor: tải lại section `cart-drawer`, bấm icon giỏ: mở đúng 1 lần (CHỜ NGƯỜI).
9. Giỏ có hàng: chân có đúng 1 `.sn-cart-summary`, 2 nút trong `.cart-drawer__actions`; bấm +, câu vận chuyển và tổng khớp `/cart.js`.
10. Chữ 200% ở 375×667: cuộn được chân; Tab tới Checkout thì thấy trọn nút. Ở 320×256, lúc mới mở ngăn, Checkout thấy khoảng 32 px.

Lưu ý: số DOM ≈ 87 ở bước 3 đo trước PRD-20a; chưa đo lại.

11. (PRD-20b) `data-after-add` đúng bảng mục 2.1 cho 5 giá trị và `custom` trống; `/fr` ra `/fr/checkout`.

12. (PRD-21a) Có khối trong "App area": mép trên vùng cách nội dung giỏ 24 px, `#CartDrawer-Content` có `min-height` 0; chưa có: 0 `[data-cart-apps]`. Kết quả máy kiểm T01-02 đo trên Chromium, vùng chèn bằng kịch bản; vị trí máy chủ in trong ngăn giỏ do người dùng xác nhận trong editor.

13. (FIX-44) Đứng ở View cart hoặc Checkout khi `cart/change` còn đang chạy: sau khi vẽ lại, focus vẫn ở đúng nút đó.

13b. (FIX-49) `document.getElementById('CartDrawer-Form')`: `action` kết thúc bằng `/cart`, `noValidate` = `true`, có `input[name=form_type]`; nút `[name=checkout]` có `.form` là chính form này.

14. (PRD-20c) Một `#CartDrawer-NoteSheet` đứng sau `#CartDrawer-Dialog`; tắt `cart_note`: không có.

15. (PRD-20d) Đúng 1 `#CartDrawer-LineEdit`, đứng sau `#CartDrawer-Dialog`, có cả khi giỏ trống.

**Chưa kiểm (PRD-20c):** lưu ghi chú từ `/cart` trên WebKit, Firefox, thanh toán thật khi đang lưu, theme editor, iPhone/Safari thật, NVDA/VoiceOver (câu lỗi có thể đọc hai lần).

Cập nhật tài liệu này khi: đổi `id`/`data-*` ở mục 2, thêm setting (FR-CD-1), đổi khung overlay-dialog, FR-CD-2/4/5/6 được áp, hoặc ngân sách đổi.

## Câu hỏi mở
- Designer: `opacity: 0.6` khi busy; hover nền (249) và gạch chân tên; cỡ/màu/icon chữ lỗi (đang `body-sm`, màu scheme text); có giữ chỗ dòng lỗi không (hiện 0 chiều cao khi rỗng).
- Người dùng: ước tính vận chuyển còn chờ quyết (rủi ro Theme Store, `docs/plans/cart-tools.md`).
- Chủ dự án: FR-CD-1 (toggle checkout/taxes/view cart), FR-CD-2 (giá trị 88/105/72/45/14/#EDEDED), FR-CD-4, FR-CD-6.
- `[data-cart-total]`: không JS nào đọc; `docs/refactor-backlog.md` đề xuất bỏ. Hỏi chủ dự án.
