# _cart-checkout-button.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-checkout-button.liquid`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [_cart-totals-liquid.md](_cart-totals-liquid.md) · [_cart-note-liquid.md](_cart-note-liquid.md) · [_cart-payment-icons-liquid.md](_cart-payment-icons-liquid.md) · [en-default-json.md](en-default-json.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Block riêng tư in nút Checkout: `<button type="submit" name="checkout">` qua snippet `button`, và (PRD-20a) khung nút ví dưới nó. Nút nằm trong `<form>` của section nên bấm là gửi form (kèm số lượng và note) rồi sang thanh toán. Không JS riêng: tắt JS vẫn mua được (AC-18-3).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Block riêng tư |
| Nơi dùng | Chỉ `main-cart` |
| PRD | PRD-18, PRD-20a |
| JS | Không |
| Setting | 0 của block (`"settings": []`); đọc setting toàn cục `cart_accelerated_checkout` (**Ngay**) |

## 1. Quyết định: xóa được, không khóa
- **Vấn đề.** Nút thanh toán là chức năng cốt lõi; có nên khóa (static) để merchant không xóa nhầm?
- **Giải pháp đã chọn.** Không khóa: xóa được như 3 block kia (người dùng "oke" 2026-12-15, Biên bản).
- **Nhược (giá thật).** **Merchant xóa block này thì trang giỏ không còn nút thanh toán.** Người dùng đã chấp nhận (12-15).
- **Cách khác.** Static block (khóa): Biên bản chỉ ghi kết quả, không có bảng Được/Mất; lý do chi tiết chưa ghi nhận.

## 2. Tham số
Gọi `render 'button', tag: 'button', type: 'submit', name: 'checkout', label: checkout_label, class: 'cart-checkout__button', attributes: checkout_attributes`. `checkout_attributes` là `id="MainCart-Checkout-<block.id>"` (FIX-44): nút nằm trong vùng bị vẽ lại của `/cart`, nhờ `id` mà `cart-drawer-update.js` trả focus về đúng nút ([cart-drawer-update-js.md](cart-drawer-update-js.md) mục 13). Ghép `block.id` để không trùng `id` nếu có nhiều block. **Bỏ `id` thì focus mất mà không báo lỗi.** Khóa: `cart_drawer.checkout` (dùng chung drawer), `main_cart.blocks.checkout.name`. **Riêng tư:** `_cart-checkout-button`, chỉ `main-cart` thêm được; thứ tự do merchant kéo.

## 3. HTML
`div.cart-checkout > button` + `div.cart-checkout__wallets` (chỉ khi `settings.cart_accelerated_checkout and additional_checkout_buttons`). Dùng `<button>` vì là hành động gửi form (CLAUDE §8). Ruột khung ví là `content_for_additional_checkout_buttons` do Shopify in.

## 4. CSS (tầng 4)
`.cart-checkout__button { width: 100%; --stf-tt-button: uppercase; }`. Viết hoa theo spec Q12 mặc định (Lịch sử 12-15 mục b). Bo góc/weight theo setting toàn cục `--stf-button-r`: lệch thiết kế có chủ đích (mục c).

`.cart-checkout__wallets` đặt `--shopify-accelerated-checkout-button-block-size` và `--shopify-accelerated-checkout-button-inline-size` = `--stf-size-48` (nút chỉnh của Shopify; theo chú thích trong file, `inline-size` quyết chiều cao khi ví xếp ngang), và `min-block-size` cùng giá trị để nút ví hiện muộn không đẩy trang.

**Vì sao chỉ ở trang giỏ:** ngăn giỏ có ở mọi trang nên script ví sẽ nạp ở mọi trang (Biên bản chốt PRD-20a). **Chưa kiểm:** store chưa có cổng ví, nên chiều cao thật, cách xếp nhiều ví, và việc ví có nạp khi giỏ trống lúc tải rồi có hàng đều là nợ kiểm.

## 5. JS
Không trong block. Khi JS bật, loader của trang có thể giữ submit đến khi module cập nhật sẵn sàng; module nạp lỗi thì để form gốc chạy (LƯU Ý 4, Task 03). Xem [cart-page-js.md](cart-page-js.md).

## 6. Khả năng truy cập
`<button>` thật, đọc là "Checkout, button". Kết quả axe: `docs/reports/main-cart.md`.

## 7. Phạm vi ảnh hưởng
Gọi snippet `button` (dùng chung): đổi tham số của nó có thể làm nút này đổi. `cart_drawer.checkout` dùng chung drawer.

## 8. Tự kiểm tra
1. `/cart` có hàng, JS tắt: bấm Checkout sang trang thanh toán.
2. Xóa block khỏi template: trang giỏ không còn nút (hành vi đã chấp nhận).
3. Thêm/xóa/kéo trong editor: CHƯA KIỂM (chờ người dùng).
4. Trang chủ, sản phẩm, bộ sưu tập: 0 phần tử `.cart-checkout__wallets`.
5. Store có cổng ví và setting bật: `/cart` có nút ví; bấm + một lần nút vẫn dùng được (CHƯA KIỂM).

## Câu hỏi mở
Editor: CHƯA KIỂM (chờ người dùng).

Cập nhật tài liệu này khi block bị khóa static, đổi tham số gọi `button`, hoặc store có cổng ví và đã kiểm.
