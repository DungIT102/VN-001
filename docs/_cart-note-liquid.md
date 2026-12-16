# _cart-note.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-note.liquid`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [_cart-totals-liquid.md](_cart-totals-liquid.md) · [_cart-checkout-button-liquid.md](_cart-checkout-button-liquid.md) · [en-default-json.md](en-default-json.md) · [settings-schema-json.md](settings-schema-json.md) · kế hoạch `docs/plans/main-cart.md` · báo cáo `docs/reports/main-cart.md`

Block riêng tư in ô ghi chú đơn hàng (`<textarea name="note">`) trong cột tóm tắt của trang giỏ. Viết tay, không JS riêng. Theo kế hoạch, mọi thứ dưới H1 nằm trong `<form>` của section, nên ghi chú được gửi cùng khi bấm Checkout hoặc Update.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư, một đơn vị nội dung |
| Nơi dùng | Chỉ `main-cart` (`templates/cart.json`) |
| Mã PRD | PRD-18 |
| JS | Không riêng. Module cập nhật chung khôi phục giá trị ô sau khi swap (chủ ý, Lịch sử task 12-15) |
| Phụ thuộc | Setting toàn cục `settings.cart_note` (`config/settings_schema.json`) |

## 1. Trước khi sửa tay
Nguồn sự thật: code và Biên bản chốt (quyết định 3: viền ô `--stf-input-border`). Chú thích CSS nằm ở `{% comment %}` trên stylesheet.

## 2. Setting
| Setting | Giá trị | Vì sao |
|---|---|---|
| block `"settings": []` | — | Ghi chú đã có setting toàn cục; kế hoạch ghi "0 setting mới" (CLAUDE §0.2) |
| `settings.cart_note` (toàn cục) | bật/tắt | Bật: in nhãn + textarea. Tắt: thẻ gốc có `hidden`, bên trong rỗng |

- **Riêng tư:** `_cart-note`, chỉ `main-cart` thêm được. Thứ tự do merchant kéo.
- **Bẫy:** block vẫn có trong editor dù `cart_note` tắt, nhưng khách không thấy gì. Muốn hiện thì bật ở Theme settings, không phải ở block.
- Khóa: `cart_drawer.note_label` (dùng chung drawer), `main_cart.blocks.note.name`.

## 3. HTML
```
div.cart-note [hidden khi cart_note tắt]
  label.cart-note__label.body-sm  for="CartPage-Note-{{ block.id }}"
  textarea#CartPage-Note-{{ block.id }}.cart-note__field  name="note" rows="3"
```
`<label>` thật (nhãn nằm trên ô, spec Q8 mặc định, Lịch sử task 12-15). `id` gắn `block.id` để không trùng khi có nhiều block. Nội dung `cart.note | escape`.

## 4. CSS (tầng 4)
Viền `var(--stf-border-thin) solid var(--stf-input-border)` vì `base.css` chỉ đặt màu, nền, resize cho textarea (chú thích trong file). `--stf-input-border` #8D8D8D, đạt 3:1 theo Biên bản quyết định 3 (báo designer).

## 5. JS
Không có. Trang không dùng class `.cart-drawer__note` của module (LƯU Ý 5, Task 03b).

## 6. Khả năng truy cập
Có `<label for>`. Tương phản viền 3:1 theo Biên bản; số đo riêng chưa có ở đây.

## 7. Trạng thái biên
`cart_note` tắt: rỗng + `hidden`. Ghi chú dài: textarea cuộn trong.

## 8. Phạm vi ảnh hưởng
`cart_drawer.note_label` và `settings.cart_note` dùng chung với cart drawer.

## 9. Tự kiểm tra
1. `cart_note` bật, `/cart` có hàng: thấy nhãn và textarea 3 hàng.
2. Tắt `cart_note`: `.cart-note` có `hidden`, 0 phần tử con.
3. Gõ ghi chú, bấm Update: ghi chú còn nguyên.
4. Thêm/xóa/kéo trong editor: CHƯA KIỂM (chờ người dùng).

## Câu hỏi mở
Editor thêm/xóa/kéo block: CHƯA KIỂM (chờ người dùng, AC-T01b-N3).

Cập nhật tài liệu này khi `settings.cart_note` đổi id hoặc ô note đổi `name`.
