# cart-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/cart-drawer.liquid`
Liên quan: [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [overlay-group-json.md](overlay-group-json.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Section drawer giỏ hàng (PRD-07), mở từ icon giỏ ở header. Viết tay. Nó chỉ sống trong section group `overlay-group` (`enabled_on.groups: ["custom.overlay"]`), mỗi trang một instance, không có setting riêng: cấu hình đọc từ Theme settings `cart_*` và `drawer_color_scheme`. Khung dialog do snippet `overlay-dialog` vẽ; section lo nội dung, chân và hợp đồng DOM cho JS.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section nguyên khối (không block, không preset), trong group `custom.overlay` |
| Nơi dùng | `layout/theme.liquid` qua `{% sections 'overlay-group' %}` → mọi trang |
| Mã PRD | PRD-07 |
| JS | Có: [cart-drawer-js.md](cart-drawer-js.md) (mọi trang) + [cart-drawer-update-js.md](cart-drawer-update-js.md) (nạp lười) |
| Ngân sách | CSS đường drawer ≤ 3,9 KB min (đo 3.835 B, gồm cart-line-item + quantity-input); DOM ≤ 35 + 18 × số dòng, không tính `<path>` SVG (đo 87 với 3 dòng); JS xem hai doc JS |

## 0.1 Trước khi sửa tay
Nguồn sự thật: file thật, rồi Biên bản §0 của `docs/plans/cart-drawer.md`. Không generator. Merchant không đổi được gì trong section (schema `settings: []`); "editor ghi đè" không áp dụng cho file này, nhưng **`sections/overlay-group.json` có thể bị editor ghi đè** ([overlay-group-json.md](overlay-group-json.md)). Mọi `id`, `data-*` ở mục 2 là hợp đồng với JS: đổi không báo lỗi.

## 1. Quyết định kiến trúc (Biên bản §0, 2026-12-02, người dùng "ok. Chốt đề xuất")
- **Vấn đề.** Cần drawer giỏ ở mọi trang, sửa giỏ không rời trang, giá theo market.
- **Giải pháp (Phương án A).** Section trong group mới `overlay-group`; khung = `overlay-dialog` (PRD-01) `variant: 'drawer-end'`; dòng hàng = snippet `cart-line-item`; stepper = snippet `quantity-input`; `assets/cart-drawer.js` cập nhật bằng Cart API + bundled section rendering (server render HTML, JS thay vùng).
- **Ưu:** tái dùng khung/focus/Esc/backdrop của overlay-dialog; HTML luôn do server render (đúng tiền tệ, thuế); `/cart` dùng chung hai snippet.
- **Nhược:** DOM drawer có mặt ở **mọi trang khi giỏ có hàng** (kế hoạch §12, chấp nhận, đo T06: DOM +19 ở giỏ rỗng); section phụ thuộc class nội bộ của overlay-dialog (`.overlay-dialog__body/__footer/__panel`).
- **Cách khác đã loại (Biên bản §0):** B — 0 JS, mỗi +/− tải lại trang; render client từ `/cart.js` (lặp markup, tiền sai market, JS nặng).
- **Phạm vi lõi** (Biên bản câu 1): dòng hàng, Total, Checkout, chữ thuế/ship, ghi chú đơn hàng, giỏ rỗng. **Hoãn:** shipping estimator, mã giảm giá, checkbox điều khoản, View cart, thanh free shipping, cross-sell (sau PRD-08).
- **Designer (mặc định đến khi có trả lời):** ORDER NOTE mở ô nhập (`<details>` + textarea); xóa dòng = nút icon `delete` cạnh stepper; mobile = panel toàn màn hình theo overlay-dialog; nút đóng giữ vị trí của overlay-dialog.
- **Mọi giá dùng `money_with_currency`** (người dùng, T01, 2026-12-02), thay mặc định "dòng `money`" ở Biên bản gốc.

## 2. Hợp đồng DOM
| Phần tử | `id` / thuộc tính | Dùng bởi |
|---|---|---|
| `<cart-drawer>` | `id="CartDrawer"`, `data-section-id`, `data-update-src` (= `'cart-drawer-update.js' \| asset_url`), `data-error-network` (đã `escape`) | `cart-drawer.js`; update.js |
| Dialog | `render 'overlay-dialog'`, `id: 'CartDrawer-Dialog'` → tiêu đề `#CartDrawer-Dialog-title` | update.js chép tiêu đề mới |
| Vùng thông báo | `<p class="visually-hidden" id="CartDrawer-Live" aria-live="polite">` | update.js `say()` |
| Nội dung | `<div id="CartDrawer-Content" class="cart-drawer__content" data-live-updated data-live-removed data-live-added>` | update.js: vùng bị thay; `aria-busy`; đọc chuỗi live từ HTML mới |
| Form | `<form id="CartDrawer-Form" action="{{ routes.cart_url }}" method="post" novalidate>` | nút Checkout (`form_id`), textarea ghi chú (`form="…"`) |
| Danh sách | `<ul id="CartDrawer-Items" role="list" tabindex="-1" aria-label>` | đích focus khi xóa dòng |
| Chân | `<div class="cart-drawer__footer" id="CartDrawer-Footer">` (chỉ khi `cart.item_count > 0`) | update.js thay/xóa/thêm |
| Ghi chú | `<details class="cart-drawer__note">` + `<textarea id="CartDrawer-Note" name="note" form="CartDrawer-Form">` (khi `settings.cart_note`) | update.js giữ giá trị và trạng thái mở |
| Tổng | `<span data-cart-total>` | Chưa xác minh có mã đọc (Grep: chỉ có ở Liquid) |
| Template đếm | `<template id="CartDrawer-CountTemplate">` chứa bản sao bong bóng `[data-cart-count]` của site-header | update.js thay mọi `[data-cart-count]` |

**Bẫy 1.** `data-live-updated`/`data-live-removed` có `count: cart.item_count` tại thời điểm render. Vì vậy JS PHẢI đọc chúng từ HTML **mới** của phản hồi, không từ DOM cũ. Chuỗi đã `| escape` vì đi vào thuộc tính HTML (T05, commit faf5139: "escape translated data attributes").

**FIX-19 (2026-12-13): `data-live-added`.** Thuộc tính thứ ba: `data-live-added="{{ 'cart_drawer.live_added' | t: count: cart.item_count }}"` (câu "Added to cart. Your cart has N items."). `cart-drawer-update.js` đọc vào `messages.added`; `announce('added')` ghi vào `#CartDrawer-Live` sau Add (xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 9). **Khác hai thuộc tính kia: KHÔNG `| escape`.** Lý do: CLAUDE §13 (filter `t` tự escape giá trị nội suy với khóa không đuôi `_html`; thêm `escape` gây escape kép `&amp;amp;`); Biên bản FIX-19 AC-B5 yêu cầu "`t` không `| escape` kép". `data-live-updated`/`data-live-removed` vẫn `| escape` (escape kép, P2 ghi `docs/refactor-backlog.md`). **Bẫy:** bản dịch ngôn ngữ khác chứa `"` trong `live_added` sẽ phá thuộc tính (hiện chỉ có `en.default*`, chưa xác minh với locale khác). +1 thuộc tính HTML, 0 CSS.

**Bẫy 2.** Template đếm dùng class `site-header__cart-count` của section khác: `theme check` cảnh báo `ValidScopedCSSClass`, nên có cặp `theme-check-disable/enable` quanh nó. Đổi class bong bóng ở site-header thì phải đổi cả ở đây.

**Bẫy 3.** `id="CartDrawer"` cố định + một instance mỗi trang. Đặt thêm section này vào group khác → id trùng.

## 3. Cấu trúc HTML
```
<cart-drawer #CartDrawer>
  <dialog (overlay-dialog, drawer-end)>
    h2#CartDrawer-Dialog-title   "Cart (n)" / "Cart"
    .overlay-dialog__body
      p#CartDrawer-Live (visually-hidden, aria-live=polite)
      div#CartDrawer-Content
        form#CartDrawer-Form > ul#CartDrawer-Items > li.cart-line-item × n   (hoặc .cart-drawer__empty)
    .overlay-dialog__footer > div#CartDrawer-Footer (details note, total, Checkout, taxes)
  template#CartDrawer-CountTemplate
```
| Thẻ | Vì sao |
|---|---|
| `<ul role="list">` + `<li>` | Danh sách dòng hàng; `role="list"` giữ ngữ nghĩa vì base.css reset list style |
| `<form>` + `<button type="submit" name="checkout">` | Checkout là gửi form tới `routes.cart_url` (cách chuẩn Shopify) |
| `<details>`/`<summary>` | Ghi chú mở/đóng không cần JS (Biên bản designer) |
| `<p aria-live="polite">` | Thông báo kết quả; xem [cart-drawer-update-js.md](cart-drawer-update-js.md) |
| `<template>` | Mang bản sao bong bóng đếm mà không hiện, không nhân đôi id |

Tiêu đề: `cart_drawer.title` nội suy `count: cart.item_count`; giỏ rỗng `cart_drawer.title_empty`. Giỏ rỗng: chữ lấy từ `settings.cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`; trống thì dùng khóa dịch `cart_drawer.empty_message`, `cart_drawer.empty_button` và `routes.all_products_collection_url`.

## 4. Setting và nguồn cấu hình
Section không có setting. Nó đọc Theme settings (trạng thái hiệu lực: **Ngay** = file này đọc trực tiếp bằng `settings.<id>`):
| Setting `id` | Ảnh hưởng | Hiệu lực |
|---|---|---|
| `cart_note` | In `<details>` ghi chú | **Ngay** |
| `cart_empty_message` / `cart_empty_button_label` / `cart_empty_button_link` | Giỏ rỗng | **Ngay** |
| `drawer_color_scheme` | Màu khung (do `overlay-dialog` đọc) | **Ngay** (qua snippet) |
Toggle "hiện nút Checkout / chữ thuế / View cart" chưa có trong theme: FR-CD-1 (đề xuất). Hiện luôn in Checkout và dòng thuế/ship.

## 5. CSS: nhà của từng quy tắc
| Tầng | Nội dung | Nhà |
|---|---|---|
| 1 | focus ring, `visually-hidden`, reset `ul[role=list]` | `assets/base.css` |
| 3 | Dòng hàng, stepper | `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid` (stylesheet riêng) |
| 4 | Bố cục nội dung, danh sách, giỏ rỗng, chân, ghi chú, tổng, busy | `{% stylesheet %}` của file này |
| 5 | — | Không có `{% style %}` (không setting) |
- **Busy:** `.cart-drawer__content[aria-busy='true']` → `cursor: progress`; chỉ `.cart-line-item__media` mờ `opacity: 0.6` với transition `--stf-duration-base`/`--stf-ease-out`. Không mờ chữ để axe `color-contrast` không bắt (Biên bản T04 A1).
- **Chữ:** dùng class preset trong markup (`heading-5xl`, `body-sm`, `body-md`); CSS chỉ thêm `text-transform: uppercase` (design yêu cầu, ghi đè `tt-body`). Người dùng xác nhận: cỡ chữ ăn theo theme setting (preset), KHÔNG thêm setting cỡ chữ riêng (T02).
- **Giá trị chưa có token (FR-CD-2):** rộng nút giỏ rỗng 210 = `calc(var(--stf-size-200) + var(--stf-size-10))`; cao summary ghi chú 50 → `--stf-size-48`.
- **Bẫy:** `.cart-drawer__empty .button` dùng hai class (P2 T02). `margin-block-start` cho `ul` vì base.css reset `padding` của `ul[role=list]`.
- Không `!important`, không hard-code màu.
- **Lưu ý (cần designer xác nhận):** `opacity: 0.6` khi busy, nền hover và gạch chân tên sản phẩm (ở `cart-line-item`) do builder chọn; design-fidelity-qa "duyệt" ở T04 nhưng chưa có xác nhận của designer.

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
| Ghi chú tắt (`cart_note` false) | Không in `<details>` |
| Tên dài | `overflow-wrap: anywhere` ở cart-line-item |
| Vượt tồn kho (422) | Lỗi tại dòng |
| Không ảnh | `.cart-line-item__placeholder` |
| Giỏ 20 dòng | Đo task dài chuyển T06; chưa có số liệu |

## 10. Phạm vi ảnh hưởng
`layout/theme.liquid` (mọi trang), `sections/site-header.liquid` (`data-cart-drawer-trigger`, `[data-cart-count]`), `snippets/overlay-dialog.liquid` (phụ thuộc class nội bộ), `sections/overlay-group.json`, locale `cart_drawer.*`. Chi tiết: [impact-map.md](impact-map.md). Kiểm lại: header icon giỏ + count, menu-drawer và localization cùng trang (3 dialog, chỉ một mở), mọi template.

## 11. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (cảnh báo `ValidScopedCSSClass` ở template đếm là đã biết).
2. Theme dev upload không "Failed" cho `overlay-group.json` (xem bẫy upload ở [header-group-json.md](header-group-json.md) mục 3).
3. Giỏ 3 dòng, 1440: DOM drawer ≈ 87 node (không `<path>`); tiêu đề "Cart (3)"; giá có mã tiền tệ.
4. Giỏ rỗng: tiêu đề "Cart", không chân, nút "Continue shopping" rộng ≥ 210 px.
5. Trang chỉ có 1 `#CartDrawer`, 0 id trùng.
6. CSS đường drawer (3 file) ≤ 3.994 B min.
7. Axe toàn trang với drawer mở ở rỗng / 3 dòng: 0.
8. Theme editor: tải lại section `cart-drawer`, bấm icon giỏ: mở đúng 1 lần (CHỜ NGƯỜI).

Cập nhật tài liệu này khi: đổi `id`/`data-*` ở mục 2, thêm setting (FR-CD-1), đổi khung overlay-dialog, FR-CD-2/4/5/6 được áp, hoặc ngân sách đổi.

## Câu hỏi mở
- Designer: `opacity: 0.6` khi busy; hover nền (249) và gạch chân tên; cỡ/màu/icon chữ lỗi (đang `body-sm`, màu scheme text); có giữ chỗ dòng lỗi không (hiện 0 chiều cao khi rỗng).
- Designer: ESTIMATE SHIPPING (hoãn), ORDER NOTE dạng `<details>` (mặc định, chưa trả lời).
- Chủ dự án: FR-CD-1 (toggle checkout/taxes/view cart), FR-CD-2 (giá trị 88/105/72/45/14/#EDEDED), FR-CD-4, FR-CD-6.
- `[data-cart-total]`: chưa thấy mã nào đọc; hỏi liquid-builder mục đích (hook cho PRD-08?).
