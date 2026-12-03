# cart-line-item.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-line-item.liquid`
Liên quan: [quantity-input-liquid.md](quantity-input-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet render MỘT dòng giỏ hàng (`<li>`): ảnh biến thể, tên sản phẩm, biến thể, stepper, nút xóa, thành tiền dòng, đoạn lỗi rỗng. Viết tay, tầng 3 (snippet render markup thì sở hữu CSS của nó). Hai nơi gọi: drawer và trang `/cart`.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. `data-key`, `data-line`, class `cart-line-item__remove`, `cart-line-item__media` và id lỗi là hợp đồng với [cart-drawer-update-js.md](cart-drawer-update-js.md): đổi không báo lỗi.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `item` | `line_item` | có | — | Phần tử của `cart.items` |
| `index` | number | có | — | `forloop.index`; in vào `data-line` |
| `id_prefix` | string | không | `'CartLine'` | Tiền tố id của đoạn lỗi và ô số. Trang `/cart` truyền `'CartPage'` để không trùng id với drawer |
| `stepper` | boolean | không | `false` | In nút −/+ (chuyển cho `quantity-input`). Chỉ drawer truyền `true` |

Đầu ra: một `<li class="cart-line-item" data-line data-key>`; cần nằm trong `<ul role="list">` trong form giỏ.

## 2. Nơi gọi (Grep 2026-12-03)
| Nơi gọi | Tham số |
|---|---|
| `sections/cart-drawer.liquid` | `item, index, stepper: true` |
| `sections/main-cart.liquid` | `item, index, id_prefix: 'CartPage'` |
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
| `p.cart-line-item__error` | `id="<id_prefix>-Error-<item.key>"`, `role="alert"`, rỗng | update.js ghi lỗi; ô số trỏ tới nó bằng `aria-describedby` |
| giá | `item.final_line_price \| money_with_currency` | thành tiền dòng, không phải đơn giá |

## 4. Quyết định
### 4.1 Nút xóa là `<a href="url_to_remove">`, không phải `<button>`
- **Vấn đề.** Kế hoạch ban đầu: nút icon `delete`. Không JS, nút `button` không làm gì.
- **Giải pháp** (lead, G2a, theo tài liệu Shopify): `<a href="{{ item.url_to_remove }}">` — mẫu Shopify, chạy không JS; JS nâng cấp bằng `preventDefault()` (trừ khi chuột không phải trái hoặc có phím Meta/Ctrl/Shift/Alt).
- **Ưu:** hoạt động không JS; mở tab mới vẫn đúng. **Nhược:** là link có `aria-label` "Remove <tên>" nhưng làm hành động; GET xóa dòng (do Shopify thiết kế).
- **Cách khác:** `<button>` — loại vì không JS thì chết.

### 4.2 Định danh dòng bằng `item.key`, không bằng số thứ tự
`key` ổn định khi dòng khác bị xóa; `index` đổi. `/cart/change.js` nhận `id: <key>`. `data-line` vẫn in nhưng JS chỉ dùng `data-key` (Biên bản G2a).

### 4.3 Ảnh
`image_tag` với `widths: '88, 176'`, `sizes: '88px'`, `width: 88`, `height` = `88 / aspect_ratio` làm tròn (không cắt), `loading: 'lazy'`, `alt: ''` (ảnh trang trí, tên đã có ở link). Không ảnh: `div.cart-line-item__placeholder` (`aspect-ratio: 3/4`, `aria-hidden`).
**Bẫy.** `divided_by` trên số nguyên chia nguyên; ở đây `aspect_ratio` là số thực nên `88 / 1.5 = 58.67 → round = 59`.
**Lưu ý:** ảnh lazy ngay cả khi drawer mở — chấp nhận vì drawer đóng lúc tải; ảnh nằm ngoài màn hình đầu.

### 4.4 Chuỗi
`cart.line.remove` (tên nút xóa), qua `quantity-input`: `cart.line.quantity|decrease|increase`. Mọi chuỗi qua `t` (xem [en-default-json.md](en-default-json.md)). Biến thể `item.variant.options | join: ' / '`, ẩn khi `product.has_only_default_variant`.

## 5. CSS (stylesheet của snippet, tầng 3)
| Quy tắc | Vì sao |
|---|---|
| Lưới 2 cột (ảnh `--stf-cli-media` = `calc(var(--stf-size-80) + var(--stf-size-8))` = 88, nội dung); ≥ `48em` thêm cột giá và `column-gap` 24 | FR-CD-2: 88 chưa có token |
| `.cart-line-item__name::after` mở vùng chạm ±4 (`--stf-space-4`) | WCAG 2.5.8: hộp tên là 1 dòng 18 px, cần ≥ 24 |
| `.cart-line-item__remove` 32×32 | Vùng chạm ≥ 24 |
| `scroll-margin-block: var(--stf-space-8)` | WCAG 2.4.7: ring focus không bị cắt khi `overlay-dialog__body` cuộn |
| `.cart-line-item__error` 0 chiều cao khi rỗng; `:not(:empty)` thêm `margin-block-start` | Không dịch layout khi chưa có lỗi (CLS 0) |
| Màu lỗi KHÔNG đặt (kế thừa `--stf-scheme-text`) | FR-CD-6: `status_error` trượt tương phản scheme 3, 4 |
| `@media (hover: hover)`: gạch chân tên, nền `--stf-scheme-bg-secondary` cho nút xóa | Hover chỉ trên thiết bị có hover |
**Bẫy.** Biến `--stf-cli-media` là biến cục bộ khai ngay trên `.cart-line-item`, không phải token. Class `cart-line-item__*` dùng chung ở `/cart`: đổi luật là đổi cả hai nơi. `overflow-wrap: anywhere` cho tên/biến thể/giá để tên dài không tràn.
**Lưu ý (cần designer xác nhận):** gạch chân khi hover, nền hover của nút xóa, `margin-block-start` 8 của dòng lỗi và `body-sm` cho chữ lỗi là lựa chọn của builder.

## 6. Khả năng truy cập
Tên link = tên sản phẩm; nút xóa có `aria-label` kèm tên; lỗi qua `role="alert"` + `aria-describedby` từ ô số; axe 0 (T07-A1). Vùng chạm ≥ 24×24.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Drawer 3 dòng: mỗi `li` có `data-key` khác nhau; mỗi `p[role=alert]` có id `CartLine-Error-<key>` và rỗng.
2. `/cart`: id `CartPage-Error-<key>`; không id nào trùng với drawer.
3. Dòng không ảnh: có placeholder, không lỗi Liquid.
4. Tên dài 80 ký tự ở 320px: không cuộn ngang.
5. Nút xóa JS tắt: `GET url_to_remove` xóa đúng dòng.
6. CSS 3 file đường drawer ≤ 3.994 B min.
7. Xóa dòng bằng JS: focus về `#CartDrawer-Items`.

Cập nhật tài liệu này khi: đổi tham số, đổi `data-*`/id lỗi, thêm nơi gọi (PRD-08), FR-CD-2/6 được áp.

## Câu hỏi mở
- Designer: màu/icon/cỡ chữ lỗi; hover nền + gạch chân; giữ chỗ dòng lỗi (hiện không).
- `alt=""` cho ảnh dòng: lý do chưa ghi nhận trong Biên bản; xác nhận với a11y-auditor nếu ảnh mang thông tin biến thể.
