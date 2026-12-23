# _cart-totals.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-totals.liquid`
Liên quan: [cart-summary-liquid.md](cart-summary-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [_cart-note-liquid.md](_cart-note-liquid.md) · [_cart-checkout-button-liquid.md](_cart-checkout-button-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · kế hoạch `docs/plans/main-cart.md`, `docs/plans/cart-essentials.md`

Block riêng tư (tên bắt đầu `_`) đặt các dòng tiền vào cột tóm tắt của trang giỏ. Từ PRD-20a nó chỉ còn là vỏ: ruột do snippet [cart-summary](cart-summary-liquid.md) in. Viết tay, không JS, không CSS riêng.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư |
| Nơi dùng | Chỉ `main-cart` (khai trong schema section; `templates/cart.json`) |
| Mã PRD | PRD-18, PRD-20a |
| JS | Không |

## 1. Trước khi sửa tay
Muốn đổi chữ, số, CSS của các dòng tiền: sửa `snippets/cart-summary.liquid`, không sửa ở đây. Sửa snippet là đổi cả ngăn giỏ.

## 2. Setting và tham số
`"settings": []`. Một preset, không block con. Thứ tự block do merchant kéo. Tên block: `main_cart.blocks.totals.name`.

## 3. Cấu trúc HTML
```
div.cart-totals            (block.shopify_attributes)
  div.sn-cart-summary      (render 'cart-summary')
```
Phần tử bọc ở lại vì theme block cần một phần tử gốc mang `block.shopify_attributes`.

## 4. CSS
Không còn `{% stylesheet %}`. **Tên đã đổi** (script hay CSS viết tay theo tên cũ không báo lỗi, chỉ không khớp):

| Trước PRD-20a | Nay |
|---|---|
| Các class phần tử của khối `cart-totals` (dòng, tổng, thuế) | `.sn-cart-summary__row`, `.sn-cart-summary__amount`, `.sn-cart-summary__taxes` |
| Chữ hoa qua `--stf-tt-body` trên `.cart-totals` | `text-transform: uppercase` trong snippet |

## 5. JS
Không có.

## 6. Khả năng truy cập
Xem [cart-summary-liquid.md](cart-summary-liquid.md) mục 4.

## 7. Trạng thái biên
Giỏ trống: section không in cột tóm tắt, block không xuất hiện.

## 8. Phạm vi ảnh hưởng
`snippets/cart-summary.liquid` dùng chung với `sections/cart-drawer.liquid`.

## 9. Tự kiểm tra
1. `shopify theme check --path .`: 0 lỗi cho file này.
2. `/cart` có hàng, 1440 px: thấy Subtotal, Total, câu thuế, chữ hoa; đúng 1 `.cart-totals` chứa 1 `.sn-cart-summary`.
3. Kéo block trong editor: CHƯA KIỂM (chờ người dùng).

## Câu hỏi mở
1. Định dạng tiền của Subtotal và Total: xem [cart-summary-liquid.md](cart-summary-liquid.md).
2. Thêm/xóa/kéo block trong theme editor: CHƯA KIỂM.

Cập nhật tài liệu này khi thêm setting, đổi snippet được gọi, hoặc section đổi cách in block.
