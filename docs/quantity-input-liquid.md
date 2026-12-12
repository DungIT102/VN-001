# quantity-input.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/quantity-input.liquid`
Liên quan: [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet render ô số lượng: ô `<input type="number" name="updates[]">` (hoặc tên khác qua tham số `name`, PRD-14) và, tùy chọn, hai nút −/+. Viết tay, tầng 3. Được thiết kế để PRD-08 (trang sản phẩm) dùng lại (kế hoạch §2); nay `cart-line-item` và `sections/quick-view.liquid` gọi.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. `data-quantity-input`, `data-quantity-field`, `data-quantity-action` là hợp đồng với [cart-drawer-update-js.md](cart-drawer-update-js.md).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `quantity` | number | có | — | Số lượng hiện tại (`value`) |
| `product_title` | string | có | — | Tên SP; nằm trong tên truy cập của ô và nút |
| `key` | string | có | — | `item.key`; làm id ô số duy nhất theo dòng |
| `id_prefix` | string | không | `'CartLine'` | Tiền tố id; id = `<prefix>-Quantity-<key>` |
| `stepper` | boolean | không | `false` | In nút −/+ (`type="button"`, không chức năng nếu không JS) |
| `min` | number | không | `0` | `min` của ô; 0 nghĩa là xóa dòng |
| `max` | number | không | không in | In `max` chỉ khi có giá trị |
| `error_id` | string | không | — | Id đoạn lỗi; in `aria-describedby` |
| `name` | string | không | `'updates[]'` | PRD-14. `name` của ô số (`q_name`, được `escape`). Giữ mặc định cho form cập nhật giỏ; truyền `'quantity'` cho form thêm giỏ (`/cart/add`) |

**Cùng đầu ra khi không truyền `name`:** `assign q_name = name | default: 'updates[]'` nên cart-drawer, `/cart` và cart-line-item in byte-giống bản trước (AC T06-P2: quantity-input giống byte `dev`, CLS 0).
**Bẫy.** Quên truyền `name: 'quantity'` ở form thêm giỏ: ô gửi `updates[]` thay vì `quantity` tới `/cart/add`, nên số lượng người dùng chọn không tới được giỏ và không có lỗi (hành vi của `/cart/add` với `updates[]` chưa xác minh bằng thử; đây là suy ra từ tên trường).

## 2. Nơi gọi (Grep 2026-12-11)
- `snippets/cart-line-item.liquid` (truyền `quantity, product_title, key, id_prefix, stepper, error_id`; không truyền `min`, `max`, `name`) — dùng cho drawer và `/cart`.
- `snippets/product-form.liquid` (PRD-17r, Grep 2026-12-12): `quantity: 1, product_title: product.title, key: product.id, id_prefix: id_prefix, name: 'quantity', min: 1, stepper: true`, chỉ khi `show_quantity` bật và biến thể còn hàng. Nơi gọi `product-form`: hiện chỉ `sections/quick-view.liquid` (`id_prefix: 'QuickView'` → id `QuickView-Quantity-<product.id>`); trang product (17a–17d) sẽ thêm sau. Trước PRD-17r section quick view gọi thẳng snippet này (PRD-14). Nút −/+ do `assets/product-form.js` điều khiển (`stepQuantity`, đọc `data-quantity-*`), không phải `cart-drawer-update.js`.
Ví dụ (cart-line-item):
```liquid
{% render 'quantity-input', quantity: item.quantity, product_title: item.product.title, key: item.key, stepper: true %}
```

## 3. Hợp đồng DOM
| Phần tử | Thuộc tính |
|---|---|
| Gốc | `div.quantity-input[data-quantity-input]` |
| Nút − | `button[type=button].quantity-input__button--minus[data-quantity-action="decrease"]`, `aria-label` = `cart.line.decrease` kèm `product` |
| Ô số | `input#<prefix>-Quantity-<key>[type=number][name="updates[]"][inputmode=numeric][data-quantity-field]`, `min`, `value`, `aria-describedby` |
| Nút + | `data-quantity-action="increase"`, `aria-label` = `cart.line.increase` |
| Nhãn ô | `<label class="visually-hidden" for=…>` = `cart.line.quantity` kèm `product` |

## 4. Quyết định
### 4.1 Ô số có `name="updates[]"` nằm trong form giỏ
- **Vấn đề.** Đường không JS ở `/cart` cần gửi số lượng bằng form.
- **Giải pháp:** `updates[]` là cách form giỏ của Shopify nhận số lượng theo thứ tự dòng, đi với nút "Update cart" (Biên bản T01).
- **Ưu:** hoạt động không JS. **Nhược (bẫy):** `updates[]` theo THỨ TỰ dòng, nên thứ tự `<li>` phải khớp `cart.items`; JS thì dùng `key` chứ không dùng `updates[]`.
- **Cách khác:** `formaction` tới `routes.cart_change_url` cho từng nút −/+ (kế hoạch §5): không tìm được tài liệu Shopify → nút −/+ chỉ có ở drawer (JS).

### 4.2 −/+ là `type="button"`
Để Enter trong form không kích hoạt. `cart-drawer.js` chặn mọi `submit` trừ `name="checkout"`, và update.js chặn Enter trên ô số rồi tự commit (xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 3).

### 4.3 `inputmode="numeric"` và `type="number"` cùng nhau
Bàn phím số trên điện thoại. Chưa có ghi nhận lý do riêng cho cặp này; hành vi spinner bị ẩn bằng CSS.

## 5. CSS (tầng 3)
| Quy tắc | Vì sao |
|---|---|
| `.quantity-input` cao `--stf-size-32`, viền `--stf-border-thin` `--stf-input-border`; rộng = 32 + 40 + 32 + 2 = 106 | FR-CD-2: thiết kế 105 (không token) |
| `.quantity-input__button` 32 rộng, icon `--stf-icon-size: var(--stf-size-16)` | Vùng chạm ≥ 24×24 |
| `.quantity-input__field` rộng `--stf-size-40`, `background: transparent`, `appearance: textfield`, ẩn spin | base.css cho `input` nền đục |
| `scroll-margin-block: var(--stf-space-8)` | WCAG 2.4.7 trong vùng cuộn của overlay-dialog |
| Hover nền `--stf-scheme-bg-secondary` trong `@media (hover: hover)` | Hover chỉ trên thiết bị có hover |
**Lưu ý (cần designer xác nhận):** hover nền của nút −/+ do builder chọn. Nút −/+ 32×32 (< 44 khuyến nghị) chạm WCAG 2.5.8 (≥ 24).

## 6. Khả năng truy cập
Tên nút có tên sản phẩm (`t`), ô có nhãn ẩn, lỗi liên kết bằng `aria-describedby`; tab theo thứ tự −, ô, +, xóa. Axe 0 (T07-A1). Forced-colors: viền stepper thấy được (T04-A1).

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Drawer: 3 dòng, mỗi dòng 2 nút `aria-label` có tên SP và 1 ô có `label`; id ô khác nhau.
2. `/cart` (không stepper): chỉ có ô số, KHÔNG có nút −/+.
3. Ô số rộng 106 px, cao 32 px ở 1440.
4. Gõ 0 + Enter ở drawer: dòng bị xóa, 1 request.
5. Không JS ở `/cart`: đổi số + "Update cart" → đúng.
6. CSS 3 file đường drawer ≤ 3.994 B min.

7. (PRD-14, PRD-17r: nay qua `product-form`) Quick view: ô số có `name="quantity"`, `min="1"`, id `QuickView-Quantity-<product.id>`; sau Add, `/cart.js` có đúng số lượng đã chọn. Drawer/`/cart` vẫn `name="updates[]"`.

Cập nhật tài liệu này khi: PRD-08 gọi snippet, đổi `data-quantity-*`, thêm tham số, hoặc FR-CD-2 áp (106 → 105).

## Câu hỏi mở
- Designer: hover nền, vùng chạm 32 px; ô số 40 px rộng.
- Lý do dùng `inputmode` cùng `type=number` chưa ghi nhận (hỏi liquid-builder).
