# main-cart.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-cart.liquid`
Liên quan: [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [cart-json.md](cart-json.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Trang giỏ hàng tối giản (`/cart`), PRD-07. Viết tay. Đây là **đường không JS**: icon giỏ ở header là link tới `routes.cart_url`; khi JS tắt (hoặc khách mở trong tab mới) khách rơi vào trang này. Nó dùng lại hai snippet của drawer, không có JS riêng, không custom element.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị | Section nguyên khối trong `templates/cart.json` (khóa `main`) |
| Mã PRD | PRD-07 (AC-4 của block) |
| JS | Không |
| Setting | Không (`settings: []`); đọc `settings.cart_note`, `cart_empty_*` |
| Ngân sách CSS | ≤ 1 KB min; đo 824 B (Biên bản T02; chỉ nạp ở `/cart`) |

## 0.1 Trước khi sửa tay
Nguồn sự thật: file thật, rồi Biên bản §0 (2026-12-02, T01). Không generator.

## 1. Vì sao có trang giỏ riêng, và vì sao không có −/+
- **Vấn đề.** AC-4: khi không có JS, đổi số lượng, xóa, ghi chú, checkout vẫn phải chạy. Drawer chỉ mở được khi có JS.
- **Giải pháp** (lead + T01, Biên bản 2026-12-02): `/cart` = một `<form action="{{ routes.cart_url }}" method="post">` với ô số `updates[]` + nút **"Update cart"** (có trong tài liệu Shopify) + nút `name="checkout"`. MCP không có tài liệu cho −/+ chạy không JS, nên nút −/+ (`type="button"`) **chỉ in trong drawer** (tham số `stepper` của `cart-line-item` mặc định `false`; main-cart không truyền).
- **Ưu:** chạy không JS, kiểm Chromium (6 bước, checkout tới `/checkouts/cn/…`).
- **Nhược:** trên trang này khách phải gõ số rồi bấm "Update cart" (không có −/+); WebKit chưa kiểm (nợ).
- **Cách khác đã cân nhắc:** −/+ bằng `formaction`/`routes.cart_change_url` (kế hoạch §5 ban đầu): T01 không tìm được cách có tài liệu → bàn lại, chốt như trên (AC-4 giữ nguyên ý).
- **Id trang giỏ tiền tố `CartPage-`** (`id_prefix: 'CartPage'`, `#CartPage-Form`, `#CartPage-Items`, `#CartPage-Note`, `CartPage-Error-<key>`, `CartPage-Quantity-<key>`) để không trùng id của drawer khi cùng trang (drawer có ở mọi trang, kể cả `/cart`).

## 2. Cấu trúc HTML
```
div.main-cart#MainCart-<section.id>
  h1.main-cart__title        "Cart"
  form#CartPage-Form         (giỏ có hàng)
    ul#CartPage-Items > li.cart-line-item × n   (render 'cart-line-item', id_prefix: 'CartPage')
    div.main-cart__note > label + textarea#CartPage-Note   (khi settings.cart_note)
    div.main-cart__footer: total, taxes, buttons [Update cart (outline) | Checkout]
  div.main-cart__empty       (giỏ rỗng: thông điệp + nút)
```
Trang có đúng một `<h1>` (tiêu đề `cart.page.title`). Nút "Update cart" dùng `render 'button'`, `style: 'outline'`; "Checkout" là `type: 'submit', name: 'checkout'`. Giỏ rỗng dùng lại `settings.cart_empty_*` giống drawer.

## 3. CSS
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 3 | Dòng hàng, stepper | hai snippet |
| 4 | Khung `width: min(100% - 2 * var(--stf-layout-padding), var(--stf-size-1200))`, lưới form, chân rộng ≤ `--stf-size-480`, tổng, thuế, nút, rỗng | `{% stylesheet %}` của file |
Không `{% style %}`. Chữ dùng preset `body-md`, `body-sm`, `heading-5xl`; `text-transform: uppercase` ở tổng/thuế (design). **Lưu ý:** `.main-cart` chịu ảnh hưởng của hover/màu lỗi trong `cart-line-item` (code-reviewer T04 R2).

## 4. Khả năng truy cập và kiểm thử
| Hạng mục | Kết quả |
|---|---|
| Axe `/cart` × 1440/375 × rỗng/3 dòng/422/lỗi mạng | 0 vi phạm (T07-A1) |
| Id trùng với drawer | 0 |
| Luồng không JS | T01-N3 ĐẠT Chromium; WebKit nợ |
Ghi nhận trong lúc kiểm T04: axe `region` ở skip-link trên `/cart` (nghi nợ có sẵn, trước T07-A1); T07-A1 sau đó 0.

## 5. Trạng thái và biên
Giỏ rỗng; ghi chú tắt (không in `main-cart__note`). Trang `/cart` không nạp `cart-drawer-update.js` cho chính trang (module chỉ gắn vào `<cart-drawer>`), nên `<p role="alert">` ở mỗi dòng của trang luôn rỗng. Cách Shopify báo lỗi tồn kho ở đường form không JS: **chưa xác minh**.

## 6. Phạm vi ảnh hưởng
Chỉ template `cart`. Dùng chung với drawer: `cart-line-item`, `quantity-input`, `button`, khóa `cart_drawer.*`/`cart.*`. Sửa hai snippet kia thì kiểm lại `/cart`.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `/cart` giỏ 3 dòng, JS TẮT: có `h1` "Cart", 3 ô số, KHÔNG có nút −/+; đổi 1 ô → "Update cart" → số lượng đổi sau khi tải lại.
2. Ô số về 0 + Update: dòng biến mất.
3. Ô ghi chú: gõ + Update, mở lại: ghi chú còn.
4. "Checkout" → URL `/checkouts/…`.
5. Chỉ có 1 `#CartDrawer-Form` và 1 `#CartPage-Form`; 0 id trùng.
6. CSS ≤ 1.024 B min.
7. Giỏ rỗng: thông điệp + nút tới `cart_empty_button_link` (hoặc `/collections/all`).

Cập nhật tài liệu này khi: tìm được cách −/+ không JS, đổi tiền tố `CartPage`, thêm setting, hoặc đổi tên khóa `cart.page.*`.

## Câu hỏi mở
- Thiết kế trang `/cart`: spec chỉ ghi drawer; bố cục trang (rộng 1200, chân 480) do builder chọn. Cần designer xác nhận.
- WebKit cho đường không JS: nợ kiểm.
