# cart-tools.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-tools.liquid`
Liên quan: [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-sheet-liquid.md](cart-sheet-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-tools.md` · `docs/tasks/cart-tools-c.md`

Hàng công cụ ở chân ngăn giỏ: nút "Order note" mở bảng ghi chú, kèm một dòng báo khi lưu ghi chú lỗi. Viết tay. Trang `/cart` không dùng snippet này (dùng block `_cart-note`).

**Lịch sử:** hàng này từng có ô nhập mã giảm giá (PRD-20b). Đã gỡ 2026-12-24 vì Theme Store cấm ô nhập mã ở giỏ (`docs/plans/remove-cart-discount.md`). Giảm giá đã áp vẫn hiện ở dòng hàng và tổng tiền.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật và `docs/tasks/cart-tools-c.md`.
- Trang phải có dialog `CartDrawer-NoteSheet` ([cart-sheet-liquid.md](cart-sheet-liquid.md)); textarea ở đó gắn `form="CartDrawer-Form"`. Cả hai do `sections/cart-drawer.liquid` in.

## 1. Tham số và nơi gọi
Không tham số. Đọc setting toàn cục:

| Setting | Mặc định | Tác dụng | Hiệu lực |
|---|---|---|---|
| `cart_note` | bật | in hàng Order note | **Ngay** |

Tắt thì không in gì. Nơi gọi: `sections/cart-drawer.liquid`, một lần, trong chân ngăn giỏ khi giỏ có hàng: `{%- render 'cart-tools' -%}`.

## 2. Đầu ra
```
div.sn-cart-tools
  button#CartDrawer-Note-Open.sn-cart-tools__button.body-sm
      [type=button][command=show-modal][commandfor=CartDrawer-NoteSheet][aria-haspopup=dialog][aria-describedby=CartDrawer-Note-Error]
  p#CartDrawer-Note-Error.sn-cart-tools__error.body-sm[data-note-error]   (rỗng khi không lỗi)
```
`id` của nút dùng để trả focus về đúng nút sau khi chân ngăn bị vẽ lại.

## 3. Quyết định

### 3.1 Nút mở bảng thay vì `<details>`
- **Vấn đề.** Chân ngăn giỏ thấp; ô mở ngay trong chân đẩy Checkout đi.
- **Giải pháp** (người dùng chốt 2026-12-24, theo video). Một nút; ô ghi chú nằm trong bảng đè lên đáy ngăn. `command="show-modal"` mở dialog không cần JS của theme (`overlay-dialog.js` dự phòng cho trình duyệt chưa có).
- **Ưu.** Chân ngăn không đổi chiều cao khi mở ghi chú; bảng ở ngoài vùng vẽ lại nên không mất chữ.
- **Nhược.** Thêm một dialog; phải tự lo lưu khi đóng và trả focus.
- **Cách khác.** `<details name>` của PRD-20b: thay bằng bảng theo video mới.

### 3.2 Dòng lỗi cạnh nút
- **Vấn đề.** Lưu ghi chú lỗi sau khi bảng đã đóng thì khách không thấy gì.
- **Giải pháp.** `<p data-note-error>` cạnh nút, không `role`; nút trỏ tới bằng `aria-describedby`. Câu được đọc một lần qua `#CartDrawer-Live`. Dòng thứ hai nằm trong bảng ([cart-drawer-liquid.md](cart-drawer-liquid.md) mục 2.3).
- **Ưu.** Thấy được, và nghe được khi quay lại nút.
- **Nhược.** Chiếm thêm chỗ ở chân ngăn khi có lỗi (mục 5.2 của tài liệu section); câu lỗi có thể bị đọc hai lần (chưa kiểm bằng trình đọc màn hình).

### 3.3 Tắt JS
Ngăn giỏ cần JS để mở, nên link giỏ sang `/cart`; ghi chú ở đó nằm trong block `_cart-note`, gửi cùng Update cart hoặc Checkout.

## 4. CSS và chữ

| Điểm | Vì sao |
|---|---|
| Nút `width: 100%`, cao tối thiểu `--stf-size-48` | Thiết kế cao 50 |
| `text-transform: uppercase` | Ghi đè kiểu chữ của preset `body-sm` |
| `.sn-cart-tools__error` căn giữa | `<p>` rỗng không chiếm chiều cao (base.css đặt margin 0), nên không cần luật ẩn |

Khóa dịch: `cart_drawer.note_label`. Hai đường kẻ trên và dưới hàng đã bỏ có chủ ý (khoảng trắng đủ tách hàng).

**Tên cũ → mới.** CSS hay script viết theo tên cũ không báo lỗi.

| Tên cũ | Tên mới |
|---|---|
| `.cart-drawer__note`, `.sn-cart-tools__tool`, `.sn-cart-tools__summary`, `.sn-cart-tools__panel` | `.sn-cart-tools__button` và `.sn-cart-sheet` |
| `.sn-cart-tools__field` | `.cart-drawer__note-field` (ở section) |
| `#CartDrawer-Note-Summary` | `#CartDrawer-Note-Open` |

## 5. Checklist khi sửa
1. Ngăn giỏ 1440 và 375: một nút rộng hết hàng, cao tối thiểu 48.
2. Tắt `cart_note`: 0 `.sn-cart-tools`, 0 `#CartDrawer-NoteSheet`.
3. Bấm nút: bảng mở, focus vào ô. Đóng: focus về nút.
4. Cho `cart/update.js` trả 500, gõ rồi đóng: dòng dưới nút hiện "Your note isn't saved yet. It will be sent when you check out."

Cập nhật tài liệu này khi: thêm công cụ (ước tính vận chuyển), đổi `id` nút hoặc dòng lỗi.

## Câu hỏi mở
- Designer: chữ IN HOA, cao 48 chưa được xác nhận bằng Figma (đợt này nguồn là video).
