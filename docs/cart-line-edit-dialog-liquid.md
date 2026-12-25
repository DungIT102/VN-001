# cart-line-edit-dialog.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-line-edit-dialog.liquid`
Liên quan: [cart-line-edit-js.md](cart-line-edit-js.md) · [cart-line-edit-liquid.md](cart-line-edit-liquid.md) · [cart-sheet-liquid.md](cart-sheet-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/tasks/cart-tools-d.md`

Vỏ rỗng của hộp thoại "Edit options" (PRD-20d), viết tay. Snippet dựng phần ruột (hai dòng chữ báo và một vùng trống) rồi nhờ `cart-sheet` vẽ khung, tiêu đề, nút X. Script đổ tùy chọn từ section [cart-line-edit-liquid.md](cart-line-edit-liquid.md) vào vùng trống khi khách bấm bút chì.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật, rồi mục 7 của `docs/tasks/cart-tools-d.md` (mục 2 của file đó còn tả vỏ `overlay-dialog`, đã thay).
- Mọi `data-*` ở mục 2 là hợp đồng với JS: đổi tên không báo lỗi.
- Đừng thêm `data-key` vào đây: `cart-drawer-update.js` coi mọi `[data-key]` là một dòng hàng.

## 1. Tham số và nơi gọi
| Tham số | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id_prefix` | string | có | không | `'CartDrawer'` hoặc `'CartPage'`; id của dialog là `<id_prefix>-LineEdit` |
| `is_page` | boolean | không | `false` | chuyển cho `cart-sheet`: nền phủ cả trang |

| Nơi gọi (Grep 2026-12-25) | Tham số | Vị trí |
|---|---|---|
| `sections/cart-drawer.liquid` | `id_prefix: 'CartDrawer'` | trong `<cart-drawer>`, sau `#CartDrawer-Dialog` |
| `sections/main-cart.liquid` | `id_prefix: 'CartPage', is_page: true` | trong `<cart-page>`, ngoài form và ngoài `[data-cart-content]` |

Gọi một lần cho mỗi giỏ, **kể cả khi giỏ trống**: khách có thể thêm hàng rồi giỏ vẽ lại, bút chì xuất hiện, và vỏ phải có sẵn. Vỏ nằm ngoài vùng vẽ lại nên giỏ đổi không đóng nó.

## 2. Đầu ra
```
dialog#<id_prefix>-LineEdit.sn-cart-sheet[data-overlay-dialog][data-cart-tool="line-edit"]   (cart-sheet in)
  h2 "Edit options" + nút X
  div.sn-cart-line-edit-dialog[data-cart-tool-src][data-product-form-src][data-text-*]
    p.sn-cart-line-edit-dialog__status[role=status][data-line-edit-status]
    p.sn-cart-line-edit-dialog__error[role=alert][data-cart-tool-error]
    div.sn-cart-line-edit-dialog__content[data-line-edit-content]        (rỗng)
```

| Thuộc tính | Khóa locale |
|---|---|
| `data-text-network` | `cart_drawer.error_network` |
| `data-text-loading` | `cart_line_edit.loading` |
| `data-text-error` | `cart_line_edit.error` |
| `data-text-saving` | `cart_line_edit.saving` |
| `data-text-saved` | `cart_line_edit.saved` |
| `data-text-saved-stale` | `cart_line_edit.saved_stale` |
| `data-text-failed` | `cart_line_edit.failed` |
| `data-text-both` | `cart_line_edit.both` |
| `data-text-unknown` | `cart_line_edit.unknown` |
| `data-text-plan-note` | `cart_line_edit.plan_note` |
| `data-text-plan-required` | `cart_line_edit.plan_required` |

Setting riêng: không có. Màu theo `drawer_color_scheme` qua `cart-sheet`.

## 3. Quyết định

### 3.1 Dùng `cart-sheet` làm khung
- **Vấn đề.** Hộp thoại phải nằm đúng chỗ của ngăn giỏ, đóng theo ngăn, trả focus về bút chì.
- **Giải pháp** (lead, 2026-12-24, thay bản đầu dùng `overlay-dialog`). Render `cart-sheet` với tool `line-edit`.

| Lựa chọn | Được | Mất |
|---|---|---|
| `overlay-dialog`, kiểu `drawer-end` (kế hoạch đầu) | Không ghi đè CSS, không nhảy chiều cao | Che cả ngăn giỏ; phải sửa file dùng chung lớn |
| **`cart-sheet`** (chọn) | Không sửa `overlay-dialog`; đóng theo ngăn, trả focus, khóa vùng live đã có sẵn | Thêm một biến thể CSS (`is_page`) |

### 3.2 Hai dòng chữ báo nằm ngoài vùng `aria-busy`
- **Vấn đề.** Bản đầu đặt `aria-busy` lên cả khung. Trình đọc màn hình có thể giữ lại câu nằm trong phần tử đang bận, nên "Loading options…" có thể không được đọc.
- **Giải pháp.** `aria-busy` chỉ trên `[data-line-edit-content]`.
- **Bẫy.** Ba nơi ghi thuộc tính này: `open()` và `close()` của `cart-line-edit.js`, và `bindProductForm` (nhận chính vùng nội dung). Chuyển nó lên khung là lỗi cũ trở lại.

### 3.3 Giữ sẵn chiều cao
Vùng nội dung có `min-height: var(--stf-size-384)`, khoảng bằng một sản phẩm hai tùy chọn, để bảng không nhảy khi nội dung về. Cái giá: sản phẩm một tùy chọn có khoảng trống phía trên Save. CLS thật từ lúc mở tới khi lưu xong (Task.06): 0 ở 1440 px, 0,022 ở 375 px.

## 4. Trạng thái và CSS
JS chỉ ghi `data-state`; CSS viết sẵn hình của mọi trạng thái.

| `data-state` | Ai ghi | Hình |
|---|---|---|
| không có | — | tùy chọn và Save |
| `loading` | loader lúc `overlay:open`; module khi tải, đổi tùy chọn, lưu | vạch chạy ở mép trên |
| `error` | loader, `cart-drawer-update.js` hoặc module | câu lỗi; vùng nội dung ẩn nếu đang rỗng |
| `both`, `unknown` | module | chỉ còn câu lỗi, nội dung ẩn |

| Điểm CSS | Vì sao |
|---|---|
| `flex`, không phải `grid` | Phần tử `sticky` trong lưới không rời được hàng của nó |
| Dòng status đứng cuối (`order: 1`), cao ít nhất `1lh` | Có chữ hay không thì tùy chọn và Save không xê dịch. Từ Task.07 dòng này còn hiện "Sold out" và câu về gói |
| Câu lỗi `position: sticky` | Vẫn thấy khi hộp thoại cao đang cuộn |
| Vạch chạy, không làm mờ tùy chọn | Chữ phụ của scheme 3 sát 4,5:1, mờ thêm là trượt |
| Vạch là `border` | Còn thấy ở chế độ `forced-colors`; giảm chuyển động thì đứng yên, đủ bề rộng |

Nút chỉnh công khai: không có. Byte: 1.074 B min, 475 B gzip (`tools/qa/css-size.cjs`, 2026-12-25). Người dùng đã duyệt để CSS của cả phần bút chì vượt ước tính 1,4 KB (đo lúc đó +1,9 KB min).

## 5. Khả năng truy cập
Tên hộp thoại lấy từ `h2`. Trạng thái dùng `role="status"`, lỗi dùng `role="alert"`, có sẵn trong HTML từ đầu và rỗng. T01-A1 đạt khi qua cổng Task.01-02. Task.07 (2026-12-25): axe 48/48 đạt (12 trạng thái, hai nơi, 375 và 1440); bàn phím đạt trừ ca đóng cả ngăn khi đang lưu (backlog); 320, 375 và 375 chữ 200 % đạt. Câu mất gói nằm trọn khung khi focus tới Save (Chromium). Trình đọc màn hình: CHỜ NGƯỜI. Bảng đầy đủ: [cart-line-edit-js.md](cart-line-edit-js.md) mục 6.

## 6. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Mở `/cart`: đúng 1 `#CartDrawer-LineEdit` và 1 `#CartPage-LineEdit`, 0 id trùng khi cả hai đóng.
3. Giỏ trống: vỏ vẫn có, 0 bút chì (`node qa/cart-line-edit.cjs print --only empty`, từ `tools/`).
4. Mở bút chì với mạng chậm: bảng mở ngay, "Loading options…" và vạch chạy; nội dung về thì Save không nhảy khỏi chỗ đã giữ (sản phẩm hai tùy chọn).
5. Chặn `cart-line-edit.js`: có "Something went wrong. Please try again.", nút X đóng được.
6. `node qa/stylesheet-comments.cjs`: 0 chú thích trong stylesheet.

Cập nhật tài liệu này khi: đổi `data-*`, thêm trạng thái, thêm khóa `cart_line_edit.*`, thêm nơi gọi.

## Câu hỏi mở
- `min-height` 384: cần designer xác nhận.
