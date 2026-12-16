# _cart-totals.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-totals.liquid`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [_cart-note-liquid.md](_cart-note-liquid.md) · [_cart-checkout-button-liquid.md](_cart-checkout-button-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Block riêng tư (tên bắt đầu `_`) in ba dòng tóm tắt giá của trang giỏ: Subtotal, Total, dòng thuế/vận chuyển. Viết tay, chỉ có Liquid và CSS, không JS. Section [main-cart-liquid.md](main-cart-liquid.md) in nó bằng `{% content_for 'blocks' %}` trong cột tóm tắt.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư, một đơn vị nội dung kéo thả |
| Nơi dùng | Chỉ `main-cart` (khai `{ "type": "_cart-totals" }` trong schema section; `templates/cart.json`) |
| Mã PRD | PRD-18 |
| JS | Không riêng. Số tiền được vẽ lại khi đổi số lượng bởi module cập nhật chung của trang, block không có hành vi |
| Ngân sách | 292 B min (đo 2026-12-16); trần CSS section + 4 block 3.700 B, đo 3.657 B (`docs/tasks/main-cart.md`, Lịch sử 12-15) |

## 1. Trước khi sửa tay
- Nguồn sự thật: code, rồi Biên bản chốt `docs/plans/main-cart.md`. Không generator.
- Chú thích "vì sao" nằm trong `{% comment %}` trên `{% stylesheet %}` (CLAUDE §3); không viết chú thích bên trong thẻ stylesheet.

## 2. Setting và tham số
| Setting | Giá trị | Vì sao |
|---|---|---|
| (không có) `"settings": []` | — | Kế hoạch: "0 setting mới", mọi nhu cầu đã có sẵn (màu theo color scheme toàn cục). Một preset, không block con |

- **Riêng tư:** tên `_cart-totals`, chỉ `main-cart` thêm được (section khai đích danh trong `blocks`).
- **Thứ tự do merchant kéo.** Section in block theo thứ tự trong editor; template mặc định: Totals, Cart note, Checkout, Payment (AC-18-1).
- Khóa locale: `cart.page.subtotal`, `cart_drawer.total` (dùng chung drawer), `cart_drawer.taxes_shipping`; tên block `main_cart.blocks.totals.name`.

## 3. Cấu trúc HTML
```
div.cart-totals                (block.shopify_attributes)
  p.cart-totals__row.cart-totals__subtotal.body-sm   nhãn · cart.items_subtotal_price | money
  p.cart-totals__row.cart-totals__total.body-md      nhãn · cart.total_price | money_with_currency
  p.cart-totals__taxes.body-sm
```
Mỗi dòng là `<p>` hai `<span>` (nhãn, giá trị): chữ ngắn, không phải bảng dữ liệu.

## 4. CSS
Tầng 4 (`{% stylesheet %}` của block): `.cart-totals`, `__row`, `__taxes`. Không có `{% style %}` vì không có setting.

**Bẫy:** `--stf-tt-body: uppercase` khai trên `.cart-totals`. Thiết kế viết hoa mọi nhãn; `text-transform` ở phần tử cha sẽ thua preset `body-*`, nên phải đi qua biến `--stf-tt-body` mà preset đọc (theo chú thích trong file). Hệ quả: số tiền cũng nằm dưới luật viết hoa.

## 5. JS
Không có.

## 6. Khả năng truy cập
Dòng thuế dùng `--stf-scheme-text-secondary`; tương phản chưa đo riêng ở đây (axe cả trang: `docs/reports/main-cart.md`).

## 7. Trạng thái biên
Giỏ trống: section không in cột tóm tắt (AC T01b-N1: 0 dòng → 0 `aside`), block không xuất hiện. Số tiền dài: `overflow-wrap: anywhere` ở span cuối.

## 8. Phạm vi ảnh hưởng
Khóa `cart_drawer.total`, `cart_drawer.taxes_shipping` dùng chung cart drawer: đổi chữ ở đó đổi luôn trang giỏ.

## 9. Tự kiểm tra
1. `shopify theme check --path .`: 0 lỗi cho file này.
2. `/cart` có hàng, 1440 px: thấy Subtotal, Total, dòng thuế, nhãn viết hoa.
3. Kéo block trong editor: CHƯA KIỂM (chờ người dùng, AC-T01b-N3).

## Câu hỏi mở
1. Subtotal dùng `money`, Total dùng `money_with_currency`: theo mặc định Q21 của `docs/specs/main-cart.md` (ảnh thiết kế: subtotal "₫", TOTAL có mã "VND"). Designer chưa xác nhận.
2. Thêm/xóa/kéo block trong theme editor: CHƯA KIỂM (chờ người dùng).

Cập nhật tài liệu này khi đổi khóa locale, thêm setting, hoặc section đổi cách in block.
