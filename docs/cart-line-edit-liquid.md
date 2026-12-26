# cart-line-edit.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/cart-line-edit.liquid`
Liên quan: [cart-line-edit-js.md](cart-line-edit-js.md) · [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [product-form-js.md](product-form-js.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · `docs/tasks/cart-tools-d.md`

Section trả về ruột của hộp thoại "Edit options" (PRD-20d): tên, giá, tùy chọn, nút Save của sản phẩm ở một dòng giỏ. Viết tay. Nó **không nằm trong template nào**: script lấy bằng Section Rendering API (xin máy chủ HTML của đúng một section) rồi chèn vào [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md).

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section không preset, không setting |
| Nơi dùng | `assets/cart-line-edit.js` (hằng `SECTION_ID`) |
| Mã PRD | PRD-20d |
| JS | Không in script; hành vi ở `cart-line-edit.js` và `product-form.js` |
| CSS | 388 B min, 222 B gzip (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64) |

**Trước khi sửa tay.** Nguồn sự thật là file thật. Đổi tên file là gãy `SECTION_ID` trong JS mà không báo lỗi lúc kiểm; khách sẽ thấy "Couldn't load the options. Please try again."

## 1. Vì sao là một section lấy khi cần
- **Vấn đề.** Tùy chọn của mọi sản phẩm trong giỏ, in sẵn trong ngăn giỏ, sẽ làm nặng HTML ở mọi trang.
- **Giải pháp.** Chỉ xin khi khách mở. Máy chủ vẽ giá, tên tùy chọn, trạng thái hết hàng; JS không dựng HTML.
- **Ưu.** 0 request lúc tải trang. Dùng lại `variant-options`, `product-price`. Sản phẩm trên 250 biến thể vẫn chọn được vì mỗi lần đổi đều hỏi lại máy chủ.
- **Nhược.** Mỗi lần mở và mỗi lần đổi tùy chọn là một request. Trang không có sẵn CSS của section này, nên JS phải chép thẻ style gửi kèm (`installStyle`).

| Khi nào | URL |
|---|---|
| Mở | `<item.url>&section_id=cart-line-edit` (`item.url` đã có `?variant=`) |
| Đổi tùy chọn | bỏ `variant`, thêm `option_values=<id các giá trị đang chọn>` |

## 2. Setting
Không có. Section không có preset nên merchant không thêm được vào trang. Tên trong schema: `cart_line_edit.name`.

## 3. Cấu trúc HTML
```
div.s-cart-line-edit[data-line-edit-product][data-variant-id][data-selling-plans][data-requires-plan]
  h3.s-cart-line-edit__name           tên sản phẩm
  product-price                       (không in khi tổ hợp không tồn tại)
  div.s-cart-line-edit__options       variant-options, kiểu 'pdp'
  form#CartLineEdit-<product.id>-Form[data-cart-tool-form]
    button#CartLineEdit-<product.id>-Save[type=submit][data-line-edit-save]
```

| Thuộc tính | Nội dung |
|---|---|
| `data-variant-id` | id biến thể đang chọn; **rỗng** khi tổ hợp không tồn tại |
| `data-selling-plans` | id các gói của biến thể, nối bằng dấu phẩy |
| `data-requires-plan` | `true` khi biến thể chỉ bán kèm gói |

| Lựa chọn | Vì sao |
|---|---|
| `h3` | `h2` đã là tiêu đề hộp thoại |
| `form` không có `action` | Chỉ chạy bằng script. Shopify từ chối tải lên form giỏ viết tay có `action` |
| Không có `[data-product-form]` | Có thì `bindProductForm` sẽ tự gửi thêm vào giỏ như trang sản phẩm |
| Không có ô số lượng | Lưu giữ nguyên số lượng của dòng |
| Không in câu về gói định kỳ | Vùng live vừa chèn cùng nội dung thường không được đọc. Từ Task.07 câu nằm ở dòng status của hộp thoại ([cart-line-edit-js.md](cart-line-edit-js.md) mục 4) |

### 3.1 Tổ hợp không tồn tại
- **Vấn đề.** Khách chọn một cặp màu, cỡ không có. Shopify lặng lẽ trả biến thể khác. Lưu theo nó là lưu sai món.
- **Giải pháp.** So từng giá trị đang chọn với `current_variant.options`. Lệch một giá trị thì đặt `current_variant` thành `nil`: nút ghi "Unavailable" và bị khóa.

| Trạng thái | Nút | Bấm được |
|---|---|---|
| Còn hàng | "Save" | có (JS có thể khóa thêm theo gói) |
| Hết hàng | "Sold out" | không |
| Tổ hợp không tồn tại | "Unavailable" | không |

**Bẫy.** Khi nút bị khóa, JS chép nguyên nhãn của nó vào dòng status để trình đọc màn hình báo. Nhãn phải tự nói được lý do.

**Bẫy.** Nút mở không có nghĩa chắc chắn còn đủ số lượng của dòng. Vì vậy JS còn bước xác nhận: [cart-line-edit-js.md](cart-line-edit-js.md) mục 3.2.

## 4. CSS (tầng 4)
| Quy tắc | Vì sao |
|---|---|
| `.s-cart-line-edit__form` `margin-block-start: auto` | Save nằm ở đáy vùng đã giữ chiều cao |
| `.s-cart-line-edit__save` đặt `--stf-sn-button-min-height: var(--stf-size-44)` | Vùng chạm 44 px dù setting nút thấp hơn; dùng nút chỉnh của `button` chứ không đặt `min-height`, vì luật một class thắng hay thua tùy thứ tự gộp CSS. Nhãn dài thì xuống dòng và nút cao thêm (FIX-64) |
| Save `:disabled` không mờ | Nút ghi "Sold out", phải đọc được. Selector hai class để thắng luật của `button.liquid` bất kể thứ tự gộp file |

Không có `{% style %}`, không khai báo nút chỉnh công khai của riêng section (chỉ đặt nút chỉnh của `button`). Kiểu nút "Sold out" lặp với `product-form.liquid` (nợ ở `docs/refactor-backlog.md`).

## 5. Truy cập, bảo mật
- Tùy chọn là radio trong `fieldset` của `variant-options`, dùng được bằng phím mũi tên.
- Tên sản phẩm in qua `escape`.
- `id` ghép theo `product.id`: hai hộp thoại ở `/cart` cùng sửa một sản phẩm sẽ trùng `id`. JS tránh bằng cách xóa ruột khi đóng.
- Task.07 (2026-12-25): axe 48/48 đạt, bàn phím và màn hình hẹp đạt; bảng đầy đủ ở [cart-line-edit-js.md](cart-line-edit-js.md) mục 6. Trình đọc màn hình: CHỜ NGƯỜI. Hiệu năng (Task.06): cùng mục đó.

## 6. Phạm vi ảnh hưởng
Dùng chung: `variant-options` (cũng ở trang sản phẩm và quick view), `product-price`, `button`. Đổi ba snippet này thì mở lại hộp thoại để xem. Khóa locale: `cart_line_edit.save`, `products.product.sold_out`, `products.product.unavailable`.

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. `node qa/cart-line-edit.cjs print --only section` (từ `tools/`): mã thoát 0. Ca này phủ còn hàng, hết hàng, tổ hợp không tồn tại, gói định kỳ, trên 250 biến thể.
3. `qa-ten-sizes`, chọn Chocolate / M: nút "Sold out", bị khóa, chữ không mờ.
4. Nút Save cao ít nhất 44 px ở 375 và 1440.
5. Grep `data-product-form` trong file: 0.

Cập nhật tài liệu này khi: đổi `data-*`, đổi URL lấy section, thêm trường vào form.

## Câu hỏi mở
- Sản phẩm thật bắt buộc gói định kỳ: chưa thử (mới giả bằng HTML sửa).
