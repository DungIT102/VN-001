# _product-vendor.liquid — lý do, giải pháp, ưu nhược điểm

> **Trạng thái (2026-12-26):** đã commit (33258459, d5dbbeb2). **ĐẠT trên trang thật:** Chromium: B-N2 đến B-N6 (B-N6 chạy lại bằng script đã sửa), ẩn từng khối (`hide-*`), a11y (B-A1, C-A1), app Shopify Subscriptions; WebKit, Firefox: đổi biến thể, thứ tự khối; theme editor thật: thêm trùng, chọn, xóa, ẩn, đổi biến thể. **LCP (P2) ĐẠT:** di động 2.770 ms (trước 2.750), máy tính 968 ms (trước 915); trung vị 15 lượt, bản trước 5 lượt, không đo xen kẽ. **CHỜ NGƯỜI:** kéo khối trong editor, NVDA/VoiceOver, Safari trên iPhone thật. **NỢ KIỂM:** sản phẩm thẻ quà tặng (cửa hàng không có). **Còn hở, không thuộc PRD-30:** chữ 200 % ở 320, 375 tràn ngang do header và nút trong `product-form`. Chi tiết: [main-product-liquid.md](main-product-liquid.md) mục 3.6.

File: `blocks/_product-vendor.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-info-liquid.md](_product-info-liquid.md) (khối cũ) · `docs/plans/product-blocks.md`

Khối in tên nhà cung cấp trên trang sản phẩm. Đây là một trong năm khối thay `_product-info` (PRD-30). Viết tay, chỉ `sections/main-product.liquid` khai nó, không có JS riêng.

## 0. Trước khi sửa tay
Nguồn sự thật là file code. **Bẫy:** đừng bọc phần tử gốc trong `if`. Lý do ở mục 4.

## 1. Vì sao là khối riêng
Yêu cầu Theme Store: giá, nhà cung cấp và mô tả phải là các khối riêng trong section sản phẩm chính. Người dùng chốt cách A: mọi khối của cột thông tin kéo được, ảnh cố định. Bảng so sánh ba cách nằm ở Biên bản của kế hoạch.

- **Được:** merchant kéo, ẩn, xóa được từng phần; app chèn được vào giữa.
- **Mất:** merchant có thể xóa nhầm khối.

## 2. Setting
Không có setting. Merchant thấy khối tên "Vendor" (`product_vendor.name`). Muốn tắt thì ẩn hoặc xóa khối.

## 3. In gì, khi nào trống
| Tình huống | Kết quả |
|---|---|
| Sản phẩm có nhà cung cấp | `p.b-product-vendor__name.body-xs`, in hoa bằng CSS |
| Không có nhà cung cấp | Chỉ còn phần tử gốc `.b-product-vendor`, rỗng |
| Khối bị thêm hai lần | In cả hai, cùng nội dung. Không có bước chặn lặp |

Sản phẩm lấy từ `closest.product`, không có thì dùng `product`.

## 4. Hợp đồng với `main-product`
- **Gốc luôn được in và mang `data-product-region="info"`.** Khi khách đổi biến thể, `main-product.js` ghép vùng `info` thứ n trên trang với vùng thứ n của phản hồi. Nếu một khối lúc in lúc không, các vùng sau nó sẽ nhận nhầm nội dung.
- **`"tag": null`**: Shopify không bọc thêm `div.shopify-block`. CSS của `main-product.liquid` chọn con trực tiếp của `.main-product__info`, có thẻ bọc thì không khớp.
- Khoảng cách giữa các khối và đường kẻ do `main-product.liquid` giữ, để kéo thứ tự nào cũng không vỡ.

## 5. CSS
`.b-product-vendor__name` có lề dưới `--stf-space-8` và màu `--stf-scheme-text-secondary` (thay `#74767A` của spec).

**Bẫy:** lề này gộp xuyên qua phần tử gốc. Đặt `padding`, `overflow` hay `flex` lên gốc thì lề hết gộp và khoảng cách đổi.

## 6. Khác gì bản `_product-info` cũ
| Cũ | Mới |
|---|---|
| Một phần của khối cố định `info` | Khối riêng, kéo được |
| Ô bật tắt `show_vendor` | Bỏ; ẩn khối |
| `product-info__vendor` | `b-product-vendor__name` |

**Lưu ý:** CSS viết tay theo tên class cũ không báo lỗi, chỉ mất tác dụng. Khi chuyển dữ liệu, `show_vendor` đang tắt thành khối bị ẩn.

## 7. Tự kiểm tra khi sửa
Đây là kết quả mong đợi; phần nào đã chạy thì xem dòng trạng thái đầu trang.
1. Sản phẩm có nhà cung cấp: 1 `.b-product-vendor__name`.
2. Sản phẩm không có: 1 `.b-product-vendor`, 0 phần tử con.
3. Đổi biến thể hai lần: số phần tử `[data-product-region="info"]` không đổi.
4. `shopify theme check --path .`: 0 error.

Cập nhật tài liệu này khi thêm setting, đổi class, hoặc đổi cách ghép vùng.

## Câu hỏi mở
- Màu chữ thay `#74767A`: người dùng đồng ý giữ token (2026-12-26). Màu thiết kế chỉ đạt khoảng 4,32:1 trên nền thiết kế, dưới 4,5:1; token đổi theo color scheme.
