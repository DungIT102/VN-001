# cart-tools.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-tools.liquid`
Liên quan: [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-discount-liquid.md](cart-discount-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-tools.md`

Hàng công cụ ở chân ngăn giỏ: mỗi công cụ là một `<details>`, mỗi lúc mở một ô. Hiện có Order note và Discount. Snippet thay khối ghi chú cũ của `cart-drawer`. Viết tay. Trang `/cart` không dùng snippet này (dùng block `_cart-note`, `_cart-discount`).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật và Biên bản `docs/plans/cart-tools.md`.
- Cần hai form trên trang: `CartDrawer-Form` (ghi chú) và `CartDrawer-DiscountForm` (mã). Cả hai do `sections/cart-drawer.liquid` in.

## 1. Tham số và nơi gọi
Không tham số. Đọc setting toàn cục:
| Setting | Mặc định | Tác dụng | Hiệu lực |
|---|---|---|---|
| `cart_note` | bật | in ô Order note | Ngay |
| `cart_discounts` | bật | in ô Discount | Ngay |

Tắt cả hai thì không in gì. Nơi gọi (Grep 2026-12-23): `sections/cart-drawer.liquid`, một lần, trong chân ngăn giỏ khi giỏ có hàng: `{%- render 'cart-tools' -%}`.

## 2. Đầu ra
```
div.sn-cart-tools
  details.sn-cart-tools__tool[name=CartDrawer-Tools][data-cart-tool=note]
    summary#CartDrawer-Note-Summary
    div.sn-cart-tools__panel > label + textarea#CartDrawer-Note[name=note][form=CartDrawer-Form]
  details.sn-cart-tools__tool[name=CartDrawer-Tools][data-cart-tool=discount]
    summary#CartDrawer-Discount-Summary
    div.sn-cart-tools__panel > render 'cart-discount'
```
`id` của `summary` là thứ JS dùng để mở lại đúng ô sau khi giỏ vẽ lại.

## 3. Quyết định

### 3.1 `<details name>` thay vì tab viết bằng JS
- **Vấn đề.** Chân ngăn giỏ hẹp; nhiều ô mở cùng lúc đẩy Checkout đi.
- **Giải pháp.** Cùng `name` nên trình duyệt tự đóng ô kia; không cần JS.
- **Ưu.** Ghi chú vẫn dùng được khi tắt JS; bàn phím và trạng thái mở có sẵn.
- **Nhược.** Trình duyệt chưa hỗ trợ `name` trên `details` sẽ cho mở nhiều ô (chưa kiểm trên trình duyệt như vậy).

### 3.2 Nút trên một hàng, bảng rộng hết hàng
- **Vấn đề.** Bảng nằm trong cột của nút thì quá hẹp.
- **Giải pháp.** Grid các cột bằng nhau. `:has(> :nth-child(2))` đếm số cột vào `--stf-local-sn-cart-tools-count`; bảng rộng `100% × số cột` và lùi trái theo `--stf-local-sn-cart-tools-index`. Ví dụ 2 cột, ô Discount là cột thứ 2: `width: 200%`, `margin-inline-start: -100%`.
- **Ưu.** Thứ tự DOM = thứ tự đọc; CSS đã sẵn cho cột thứ ba (Shipping, PRD-20c).
- **Nhược.** Thêm công cụ thứ tư phải thêm luật `:nth-child(4)`. `align-self: start` là bắt buộc: **cột bên cạnh bị kéo cao sẽ đè lên bảng đang mở và nuốt cú bấm**.
- **Cách khác đã loại.** `display: contents` trên `details` (kế hoạch ghi không dùng; lý do chi tiết chưa ghi ngoài việc giữ thứ tự đọc).

### 3.3 Tắt JS
`@media (scripting: none)`: ẩn ô Discount (chỉ chạy bằng script; checkout vẫn nhập mã được). Ô ghi chú chiếm cả hàng; không có ô ghi chú thì ẩn cả hàng.

## 4. CSS và chữ
| Điểm | Vì sao |
|---|---|
| `text-decoration: underline` ở ô đang mở | biết bảng thuộc nút nào mà không dựa vào màu |
| `summary` cao `--stf-size-48`, IN HOA, bỏ marker | theo nút ghi chú cũ (FR-CD-2) |
| `.sn-cart-tools__field` viền `--stf-input-border` | `base.css` không đặt viền cho textarea |

`--stf-local-sn-cart-tools-*` là biến nội bộ: file khác không đặt, không đọc. Khóa dịch: `cart_drawer.note_toggle`, `cart_drawer.note_label`, `cart_discount.toggle`.

**Tên cũ → mới.** CSS hay script viết theo tên cũ không báo lỗi.
| Tên cũ (`cart-drawer.liquid`) | Tên mới |
|---|---|
| `.cart-drawer__note` | `.sn-cart-tools__tool[data-cart-tool='note']` |
| `.cart-drawer__note-summary` | `.sn-cart-tools__summary` |
| `.cart-drawer__note-field` | `.sn-cart-tools__field` |

## 5. Checklist khi sửa
1. Ngăn giỏ 1440 và 375: hai nút cùng hàng; mở ô này thì ô kia đóng; bảng rộng bằng hàng (lệch ≤ 1 px).
2. Tắt một setting: còn 1 cột rộng hết hàng; tắt cả hai: 0 `.sn-cart-tools`.
3. Đang gõ ghi chú, phát `cart:refresh`: ô vẫn mở, chữ và con trỏ còn.
4. Mở một ô: hàng nút `.cart-drawer__actions` hết dính đáy.
5. CSS của đợt T02a (`cart-drawer` + `main-cart` + 3 file mới) tăng 2647 B min so `dev`, trần 2700 B (Lịch sử task).

Cập nhật tài liệu này khi: thêm công cụ (PRD-20c Shipping), đổi `name`/`data-cart-tool`/id `summary`.

## Câu hỏi mở
- Designer: gạch chân ô đang mở, IN HOA, cao 48 chưa được xác nhận bằng Figma.
