# cart-summary.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-summary.liquid`
Liên quan: [_cart-totals-liquid.md](_cart-totals-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-free-shipping-liquid.md](cart-free-shipping-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-essentials.md`

Snippet in các dòng tiền của giỏ: tạm tính, giảm giá theo đơn, tổng, câu thuế (PRD-20a). Không chứa nút. Viết tay, tầng 3, không JS. Đọc thẳng đối tượng `cart`.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. Hai nơi dùng chung; sửa là đổi cả ngăn giỏ và `/cart`.

## 1. Tham số và đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `class` | string | không | — | Class thêm vào phần tử gốc (đã `escape`) |

| Nơi gọi (Grep 2026-12-23) | Cách gọi |
|---|---|
| `sections/cart-drawer.liquid` | `render 'cart-summary', class: 'cart-drawer__summary'` |
| `blocks/_cart-totals.liquid` | `render 'cart-summary'` |

```
div.sn-cart-summary
  p.sn-cart-summary__row.body-sm        Subtotal · cart.items_subtotal_price | money
  ul.sn-cart-summary__discounts[role=list][aria-label]   (chỉ khi có giảm giá theo đơn)
    li.sn-cart-summary__row.body-sm     tên giảm giá · số âm
  p.sn-cart-summary__row.body-md        Total · span[data-cart-total] money_with_currency
  p.sn-cart-summary__taxes.body-sm
```

## 2. Quyết định
### 2.1 Một snippet cho hai nơi
- **Vấn đề.** Ngăn giỏ và block Totals in cùng các dòng tiền bằng markup riêng; thêm giảm giá và câu thuế sẽ phải viết hai lần.
- **Giải pháp** (kế hoạch mục 2): một snippet chỉ lo dòng tiền; nút bấm ở lại nơi gọi.
- **Ưu:** số liệu hai nơi không lệch. **Nhược:** muốn hai nơi trông khác nhau phải đi qua nút chỉnh (mục 3).

### 2.2 Dữ liệu từng dòng
| Dòng | Nguồn | Ghi chú |
|---|---|---|
| Tạm tính | `cart.items_subtotal_price` | |
| Giảm giá | `cart.cart_level_discount_applications`, `total_allocated_amount \| times: -1` | Giảm giá theo dòng KHÔNG ở đây, nó nằm trong [cart-line-item](cart-line-item-liquid.md) |
| Tổng | `cart.total_price` (có mã tiền tệ) | Tạm tính − các dòng giảm = tổng (AC N2) |
| Câu thuế | `cart.taxes_included` chọn `cart_drawer.taxes_included_shipping` hoặc `cart_drawer.taxes_shipping` | |

`data-cart-total` được giữ trên số tổng; Grep 2026-12-23 không thấy JS theme nào đọc.

## 3. CSS và nút chỉnh công khai
| Biến | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-sn-cart-summary-gap` | Khoảng cách giữa các dòng | `--stf-space-12` | `.cart-drawer__summary` đặt `--stf-space-4` |
| `--stf-sn-cart-summary-taxes-align` | Căn câu thuế | `start` | `.cart-drawer__summary` đặt `center` |

- `text-transform: uppercase` đặt **trực tiếp** trên `__row` và `__taxes`, vì preset `body-*` khai `text-transform` ngay trên phần tử; đặt ở cha sẽ thua.
- Số tiền dài rơi xuống dưới nhãn (`flex-wrap`); `__amount` dùng `overflow-wrap: normal` để số không gãy giữa chữ số.

## 4. Khả năng truy cập
Danh sách giảm giá có tên `cart.page.discounts`. axe 0 ở T07 (Chromium). Tương phản câu thuế (`--stf-scheme-text-secondary`): không có số đo ghi trong task.

## 5. Tự kiểm tra khi sửa
1. Giỏ không giảm giá: 3 đoạn `<p>`, 0 `ul`.
2. Giỏ có mã giảm theo đơn: mỗi mã 1 dòng; tạm tính − tổng các dòng = tổng theo `/cart.js`, lệch 0.
3. Đổi cấu hình thuế của store: câu thuế đổi ở cả ngăn giỏ và `/cart`.
4. Khoảng cách dòng: ngăn giỏ dùng `--stf-space-4`, `/cart` dùng `--stf-space-12`.

Cập nhật tài liệu này khi: đổi nguồn số tiền, thêm tham số hoặc nút chỉnh, thêm nơi gọi.

## Câu hỏi mở
- Tạm tính và giảm giá dùng `money`, tổng dùng `money_with_currency`: theo mặc định Q21 của `docs/specs/main-cart.md`, designer chưa xác nhận.
