# _cart-discount.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-discount.liquid`
Liên quan: [cart-discount-liquid.md](cart-discount-liquid.md) · [cart-discount-js.md](cart-discount-js.md) · [main-cart-liquid.md](main-cart-liquid.md) · `docs/plans/cart-tools.md`

Block riêng tư đặt công cụ mã giảm giá vào cột tóm tắt của trang `/cart`. Nó chỉ in `<details>`/`<summary>` rồi gọi snippet `cart-discount`. Viết tay.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Block riêng tư, một đơn vị nội dung merchant kéo thả |
| Nơi dùng | Chỉ `main-cart` (khai trong `blocks` của schema) |
| Mã PRD | PRD-20b |
| JS | Không riêng; `cart-discount.js` nạp khi mở ô |
| Setting | `"settings": []`; theo setting toàn cục `cart_discounts` |

**Lưu ý:** block không nằm trong preset của section và chưa được thêm vào `templates/cart.json` (file đó đang có thay đổi của người dùng). **Merchant hoặc chủ dự án phải thêm block trong editor thì trang giỏ mới có ô mã.** Ngăn giỏ có sẵn, không cần thêm.

## 1. Vì sao là block
- **Vấn đề.** Cột tóm tắt trang giỏ do merchant sắp xếp.
- **Giải pháp** (Biên bản §2, §3): cùng kiểu với `_cart-note`: block mỏng, markup và CSS của ô nhập nằm ở snippet để ngăn giỏ dùng chung.
- **Ưu.** Không lặp markup. **Nhược.** Phải thêm tay vào template.
- **Cách khác.** In cứng trong section: Biên bản không ghi phương án này.

## 2. Setting, trạng thái
| `cart_discounts` | Kết quả |
|---|---|
| bật (mặc định) | `details.b-cart-discount__tool[data-cart-tool=discount]` |
| tắt | thẻ gốc `div.b-cart-discount` còn đó với `hidden`, bên trong rỗng (giữ `block.shopify_attributes` cho editor) |

Tên và preset: `main_cart.blocks.discount.name` (`Discount code`). Id: `CartPage-Discount-<block.id>`; form: `CartPage-DiscountForm-<section.id>`.

## 3. HTML và CSS
`<summary>` chữ `cart_discount.toggle`, canh trái như nhãn ghi chú. Dấu cộng/trừ vẽ bằng hai đường viền (thấy được trong `forced-colors`), xoay bằng `rotate` khi mở. `::-webkit-details-marker` che marker ở Safari. `@media (scripting: none)` ẩn cả block vì mã chỉ áp được bằng script.

Dấu cộng/trừ này lặp với `_product-accordion` (nợ, `docs/refactor-backlog.md`).

## 4. Truy cập
`<details>` thao tác bằng bàn phím sẵn. `summary` cao `--stf-size-48`. axe 0 với ô mở (T07-A1). NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 9. Phạm vi ảnh hưởng
`sections/main-cart.liquid` (schema và form rỗng), snippet `cart-discount`, khóa `cart_discount.*`, `main_cart.blocks.discount.name`.

## 10. Tự kiểm tra
1. Editor, trang giỏ: thêm được block "Discount code".
2. Mở ô: 1 request `cart-discount.js`; áp mã: tổng khớp `/cart.js`, không tải lại.
3. Tắt `cart_discounts`: 0 `details`, block có `hidden`.
4. `theme check --path .`: 0 error.

Cập nhật tài liệu này khi: thêm setting block, đổi id hoặc đưa block vào preset/template.

## Câu hỏi mở
- Chủ dự án: thêm block vào `templates/cart.json` bằng editor hay cho lead sửa (Biên bản §5, cần trước khi đóng G2).
