# size-chart.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/size-chart.liquid`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [impact-map.md](impact-map.md)

Snippet in ngăn kéo "Size chart": một `<dialog>` bên phải hiện nội dung một Page của Shopify. Viết tay, tầng 3. Nó không tự dựng dialog mà gọi `overlay-dialog`. Page được trỏ bằng metafield `custom.size_chart` (cách nhập: [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) mục 2.2).

## 0. Trước khi sửa tay
Nguồn sự thật là code. Nội dung bảng do merchant viết trong Page, theme không sinh ra bảng.

## 1. Tham số, đầu ra, nơi gọi
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `page` | page | Có | — | Page đã đăng và có nội dung. **Người gọi phải kiểm**, snippet không kiểm |
| `id` | string | Có | — | Id dialog, duy nhất trên trang (gồm section id) |

Nơi gọi (Grep `render 'size-chart'`, 2026-12-22): chỉ `blocks/_product-variant-picker.liquid`, với `id` = `SizeChart-<section.id>`, khi `has_size_chart` đúng.
```liquid
{%- render 'size-chart', page: size_chart_page, id: size_chart_id -%}
```
Nút mở nằm ở block: `command="show-modal" commandfor="<id>" aria-haspopup="dialog"`.

Đầu ra: `dialog.overlay-dialog.overlay-dialog--drawer-end.size-chart`, tiêu đề `h2` "Size chart" (khóa `products.product.size_chart`), thân gồm `h3.size-chart__heading` (tên Page) và `div.size-chart__content` (`page.content`).

## 2. Quyết định
### 2.1 Nội dung là một Page
Mặc định đã chốt trong Biên bản (2026-12-22): Size chart là Page của Shopify, trỏ bằng metafield. Merchant sửa bảng trong admin, nhiều sản phẩm dùng chung một Page.

### 2.2 Tên Page là `h3`
- **Vấn đề.** Tiêu đề dialog đã là `h2`. Merchant có thể viết heading bất kỳ trong Page.
- **Giải pháp.** Tên Page là `h3`; heading trong Page được lùi về tới `h2` mà không nhảy cấp.
- **Nhược.** **Merchant nên dùng heading từ `h3` trở xuống trong Page size chart.** Theme không sửa heading trong nội dung.

### 2.3 Ảnh trong Page nạp lười
- **Vấn đề.** Ảnh vẫn tải dù dialog đóng.
- **Giải pháp.** `page.content | replace: '<img ', '<img loading=lazy '`. Thuộc tính cố ý **không nháy** (FIX-39): `replace` không biết `<img ` có nằm trong giá trị thuộc tính hay không; một dấu `"` chèn vào đó sẽ đóng giá trị và biến chữ vô hại thành thẻ chạy được (SEC-04). Đừng thêm nháy lại.
- **Ưu.** Không cần JS.
- **Nhược.** Xem mục 4.

## 3. CSS
| Selector | Vì sao |
|---|---|
| `.size-chart .overlay-dialog__title` | tiêu đề nhỏ viết hoa như video; `overlay-dialog` không nhận class thêm cho tiêu đề (cùng cách với menu-drawer) |
| `.size-chart__content > * + *` | `base.css` bỏ mọi margin, nên trả lại khoảng giữa các khối |
| `.size-chart__content :is(th, td)` | thân dialog đặt `overflow-wrap: anywhere` làm vỡ chữ trong ô; đặt `normal`, `min-width` `--stf-size-64` để dải như "74-77" nằm một dòng |

Bảng rộng cuộn trong thân dialog (thân đã có `tabindex="0"` nên cuộn được bằng phím). Không dùng `display: block` trên `table` vì mất ngữ nghĩa bảng.

**Bẫy:** CSS này đè `.overlay-dialog__title`. Đổi tên class trong `overlay-dialog` thì tiêu đề quay về cỡ `h2` mà không báo lỗi.

## 4. Hạn chế đã biết
| Hạn chế | Chi tiết |
|---|---|
| `replace` thô | Ảnh đã có `loading` thành thuộc tính trùng; `<IMG` viết hoa không được lazy; iframe trong Page vẫn tải khi dialog đóng. Hướng sửa (đưa nội dung vào `<template>` khi có JS nạp lười chung) ghi ở `docs/refactor-backlog.md` |
| Đổi biến thể | Dialog nằm trong vùng `picker` bị thay. Mở trong khoảng 0,7 s sau khi đổi biến thể thì dialog đóng (lead chấp nhận) |
| Không JS | Trình duyệt không hỗ trợ `command` mà JS tắt thì nút không làm gì. Có JS thì `overlay-dialog.js` làm fallback |

## 5. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Mở bằng chuột và Enter ở 375 và 1440: tên dialog = "Size chart"; Esc, nút đóng, bấm nền đều trả focus về nút.
3. 1440: ngăn sát mép phải, rộng 600 ±1px, cao bằng viewport; 375: rộng bằng viewport.
4. Page có bảng 8 cột ("QA size chart"): 0 từ trong ô bị ngắt; ở 320px cuộn tới cột 8 bằng phím mũi tên, trang không cuộn ngang.
5. Page chưa đăng hoặc rỗng: 0 nút, 0 dialog.
6. Lúc tải, chưa mở dialog: 0 request ảnh của Page (AC T01b-P1).
7. Đổi dòng `replace`: chuỗi chèn không được có `"` hay `'`. `node qa/security-rich-text.cjs` (từ `tools/`) chỉ thử phép thay chuỗi chép vào fixture; trang size thật với nội dung tấn công: chưa kiểm.

Cập nhật tài liệu này khi: đổi tham số, cách nạp lười, hoặc hợp đồng của `overlay-dialog`.

## Câu hỏi mở
- Đo 2026-12-22: ảnh trong Page 0 request trước khi mở, 1 sau khi mở (T01b-P1); dải số một dòng ở 375 và 1440, ô ghi chú 120 ký tự tự xuống dòng (T02-N2); Esc, nút đóng, bấm nền đều trả focus về nút (T01b-A1). Chưa quét axe riêng khi dialog mở.
