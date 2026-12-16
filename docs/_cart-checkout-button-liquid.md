# _cart-checkout-button.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-checkout-button.liquid`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [_cart-totals-liquid.md](_cart-totals-liquid.md) · [_cart-note-liquid.md](_cart-note-liquid.md) · [_cart-payment-icons-liquid.md](_cart-payment-icons-liquid.md) · [en-default-json.md](en-default-json.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Block riêng tư in nút Checkout: `<button type="submit" name="checkout">` qua snippet `button`. Nút nằm trong `<form>` của section nên bấm là gửi form (kèm số lượng và note) rồi sang thanh toán. Không JS riêng: tắt JS vẫn mua được (AC-18-3).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Block riêng tư |
| Nơi dùng | Chỉ `main-cart` |
| PRD | PRD-18 |
| JS | Không |
| Setting | 0 (`"settings": []`): nhãn lấy từ khóa locale |

## 1. Quyết định: xóa được, không khóa
- **Vấn đề.** Nút thanh toán là chức năng cốt lõi; có nên khóa (static) để merchant không xóa nhầm?
- **Giải pháp đã chọn.** Không khóa: xóa được như 3 block kia (người dùng "oke" 2026-12-15, Biên bản).
- **Nhược (giá thật).** **Merchant xóa block này thì trang giỏ không còn nút thanh toán.** Người dùng đã chấp nhận (12-15).
- **Cách khác.** Static block (khóa): Biên bản chỉ ghi kết quả, không có bảng Được/Mất; lý do chi tiết chưa ghi nhận.

## 2. Tham số
Gọi `render 'button', tag: 'button', type: 'submit', name: 'checkout', label: checkout_label, class: 'cart-checkout__button'`. Khóa: `cart_drawer.checkout` (dùng chung drawer), `main_cart.blocks.checkout.name`. **Riêng tư:** `_cart-checkout-button`, chỉ `main-cart` thêm được; thứ tự do merchant kéo.

## 3. HTML
`div.cart-checkout > button`. Dùng `<button>` vì là hành động gửi form (CLAUDE §8).

## 4. CSS (tầng 4)
`.cart-checkout__button { width: 100%; --stf-tt-button: uppercase; }`. Viết hoa theo spec Q12 mặc định (Lịch sử 12-15 mục b). Bo góc/weight theo setting toàn cục `--stf-button-r`: lệch thiết kế có chủ đích (mục c).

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

## Câu hỏi mở
Editor: CHƯA KIỂM (chờ người dùng).

Cập nhật tài liệu này khi block bị khóa static hoặc đổi tham số gọi `button`.
