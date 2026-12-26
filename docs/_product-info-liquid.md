# _product-info.liquid — đã thay bằng năm khối (PRD-30)

File: `blocks/_product-info.liquid` (**đã xóa** ở PRD-30, 2026-12-26; năm khối mới đã thử trên trang thật bằng Chromium)
Liên quan: [_product-vendor-liquid.md](_product-vendor-liquid.md) · [_product-badges-liquid.md](_product-badges-liquid.md) · [_product-title-liquid.md](_product-title-liquid.md) · [_product-price-liquid.md](_product-price-liquid.md) · [_product-stock-liquid.md](_product-stock-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · kế hoạch `docs/plans/product-blocks.md`, `docs/plans/product-info.md`, `docs/plans/product-page-plus.md`

Trang này chỉ giữ lịch sử. File từng in tên hãng, nhãn, `h1`, giá, dòng thuế và tồn kho trong một block tĩnh `info` của `sections/main-product.liquid` (PRD-17b, mở rộng ở PRD-19b). Muốn sửa phần nào, mở tài liệu của khối tương ứng ở mục 1.

## 0. Trước khi sửa tay
- Đừng tạo lại file này. **Bẫy:** file JSON trong `templates/` còn trỏ tới `_product-info` thì Shopify từ chối file và trang trả 500. Cách chuyển dữ liệu: [main-product-liquid.md](main-product-liquid.md) mục 3.6.
- Bản cũ để đối chiếu: `git show e055465f:blocks/_product-info.liquid`.

## 1. Tên cũ → tên mới
**Code viết tay theo tên cũ không báo lỗi, chỉ mất tác dụng.**

| Phần | Khối mới | Class cũ → mới | Setting cũ → mới |
|---|---|---|---|
| Tên hãng | `_product-vendor` | `product-info__vendor` → `b-product-vendor__name` | `show_vendor` → bỏ, ẩn hoặc xóa khối |
| Nhãn | `_product-badges` | không đổi (của snippet `product-badges`) | `show_badges` → bỏ, ẩn hoặc xóa khối |
| Tiêu đề `h1` | `_product-title` | `product-info__title` → `b-product-title__heading` | không có |
| Giá, dòng thuế | `_product-price` | `product-info__tax` → `b-product-price__tax`; `product-info__unavailable` → `b-product-price__unavailable` | `show_tax_note` giữ id |
| Tồn kho | `_product-stock` | không đổi (của snippet `product-stock`) | `show_stock` → bỏ, ẩn hoặc xóa khối; `stock_full_at` giữ id, bỏ `visible_if` |
| Khung `.product-info` và đường kẻ | không còn khung chung | CSS nằm ở `sections/main-product.liquid` | không có |

Khóa dịch `product_info.*` tách thành `product_vendor`, `product_badges`, `product_title`, `product_price`, `product_stock`. Thuộc tính `data-product-region="info"` giữ tên, nhưng nay mỗi khối có một cái, nên trang có nhiều vùng `info`.

## 2. Vì sao từng gộp, vì sao nay tách
| Lựa chọn | Được | Mất | Kết quả |
|---|---|---|---|
| Một block `info` (2026-12-14, người dùng "Chốt A") | ít file | không ẩn riêng được giá, tiêu đề; phải thêm ô bật tắt | dùng tới PRD-30 |
| Năm khối riêng | merchant xếp tự do; app chèn được vào giữa | nhiều file hơn; phải đổi dữ liệu `product.json`; merchant có thể xóa nhầm khối | **chọn 2026-12-25** ("Chốt cách A và cho sửa nhé") |

Lý do đổi: Theme Store bắt buộc giá, tên hãng và mô tả là từng khối riêng trong section sản phẩm (trích ở `docs/plans/product-blocks.md` mục 0). Đây là yêu cầu của nền tảng, không phải sở thích.

## 3. Lý do cũ còn giá trị
- **Màu tên hãng:** `--stf-scheme-text-secondary` thay `#74767A` của thiết kế (mặc định 3 của Biên bản). Tương phản đo ở bản cũ: 5,92 và 12,17 ở hai scheme (`docs/reports/product-info.md`); khối mới chưa đo lại.
- **Khoảng cách chữ của `h1`:** bỏ giá trị âm của preset (spec Q15, còn mở).
- **Khoảng 24 trên và 32 dưới đường kẻ:** token gần nhất với 30..40 và 31..36 của thiết kế (CM17). Nay do `main-product` đặt.
- **Hàng nhãn không giữ chỗ:** đổi giữa biến thể có và không có nhãn làm phần dưới dịch 38 px (ghi ở bản cũ). Người dùng chọn như vậy ngày 2026-12-22.
- **Dòng thuế:** đọc `cart.taxes_included`, không đọc bản của `shop` đã bỏ. Có chính sách vận chuyển thì có link.

## 4. Tự kiểm tra
1. `grep -rnE "_product-info|product-info__|product_info" blocks sections snippets layout assets locales templates`: 0 dòng.
2. Trang sản phẩm mặc định: 5 phần tử `[data-product-region="info"]`, 1 `h1` (Chromium, 2026-12-26: đạt).

Cập nhật tài liệu này khi không còn tài liệu nào trỏ tới đây (xóa trang).

## Câu hỏi mở
- Designer: Q15 (bỏ khoảng cách chữ âm của `h1`) và cỡ `body-xs` của tên hãng.
