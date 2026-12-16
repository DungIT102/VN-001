# cart.json — lý do, giải pháp, ưu nhược điểm

File: `templates/cart.json`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [cart-page-js.md](cart-page-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/main-cart.md`

Template JSON của trang `/cart`. Một section `main` kiểu `main-cart`, nay kèm **4 block mặc định** (PRD-18; bản PRD-07 chỉ có section rỗng). Viết tay.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Editor ghi đè khi merchant thêm/xóa/kéo block hoặc section; giữ bản git làm đối chiếu. Theo CLAUDE.md `templates/` chỉ sửa khi kế hoạch nêu: kế hoạch `docs/plans/main-cart.md` mục 2 nêu file này.

## 1. Nội dung và lý do
```json
{
  "sections": { "main": { "type": "main-cart", "blocks": {
      "totals": { "type": "_cart-totals" }, "note": { "type": "_cart-note" },
      "checkout": { "type": "_cart-checkout-button" }, "payment": { "type": "_cart-payment-icons" } },
    "block_order": ["totals", "note", "checkout", "payment"], "settings": {} } },
  "order": ["main"]
}
```
- **Vấn đề.** Section `main-cart` chỉ in cột tóm tắt bằng `{% content_for 'blocks' %}`; nếu template không khai block thì trang mới tạo có cột tóm tắt trống, merchant không có nút Checkout.
- **Giải pháp.** Template khai sẵn 4 block theo thứ tự thiết kế (Totals, Cart note, Checkout, Payment methods); khớp danh sách `blocks` trong schema của `main-cart` (AC-18-7: trang mới có ngay 4 block).
- **Ưu.** Mở `/cart` đã đủ khung; merchant xóa/kéo/thêm lại trong editor. Block checkout xóa được như 3 block kia (người dùng "oke" 2026-12-15, không khóa static).
- **Nhược.** Merchant xóa block checkout thì trang giỏ **không còn nút thanh toán** (chủ ý, nhưng là bẫy nội dung). Thêm kiểu block mới phải sửa cả schema section lẫn template mặc định.
- **Cách khác đã cân nhắc:** khóa block checkout bằng static block; người dùng chọn không khóa.
Block không có setting nên `settings` của chúng không khai. Mức ảnh hưởng: chỉ `/cart`.

## 2. Tự kiểm tra
1. `/cart` render `cart-page.main-cart` với đúng 1 `h1` và 4 block theo thứ tự totals → note → checkout → payment (giỏ có hàng).
2. Editor mở template cart: có section "Cart page" (`main_cart.name`) với 4 block; thêm/xóa/kéo không lỗi (CHỜ NGƯỜI, AC-T01b-N3).
3. `shopify theme check --path .` → 0 error.

Cập nhật tài liệu này khi: thêm/đổi tên block mặc định, thêm section vào template, hoặc đổi tên section `main-cart`.

## Câu hỏi mở
- Hành vi editor với 4 block (thêm/xóa/kéo) chưa kiểm: CHỜ NGƯỜI.
