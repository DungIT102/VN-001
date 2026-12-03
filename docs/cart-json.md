# cart.json — lý do, giải pháp, ưu nhược điểm

File: `templates/cart.json`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [impact-map.md](impact-map.md)

Template JSON của trang `/cart` (PRD-07). Một section duy nhất `main` kiểu `main-cart`, không setting. Viết tay.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Editor có thể ghi đè khi merchant thêm section vào trang giỏ; giữ bản git làm đối chiếu. Theo CLAUDE.md, `templates/` chỉ sửa khi kế hoạch nêu: kế hoạch §2 nêu file này.

## 1. Nội dung và lý do
```json
{ "sections": { "main": { "type": "main-cart", "settings": {} } }, "order": ["main"] }
```
Tồn tại để có đường không JS (AC-4): link icon giỏ trỏ `routes.cart_url`. Chi tiết quyết định ở [main-cart-liquid.md](main-cart-liquid.md) mục 1. Mức ảnh hưởng: chỉ trang `/cart` (R1).

## 2. Tự kiểm tra
1. `/cart` render `.main-cart` với 1 `h1`.
2. Editor mở template cart: có đúng section "Cart page" (`main_cart.name`).
3. `theme check --path .` → 0 error.

Cập nhật tài liệu này khi: thêm section vào template hoặc đổi tên section `main-cart`.
