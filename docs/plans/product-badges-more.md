# Kế hoạch: product-badges-more (nối 6 setting nhãn)

## 0. Biên bản
- 2026-12-26, người dùng: "Đồng ý làm 5 nhóm theo đề xuất. Còn 6 setting chưa dùng tạm thời giữ lại". Nhóm này: badge_new_show, badge_new_period, badge_custom_show, badge_custom_source, badge_custom_tag_prefix, badge_sale_in_price.
- Đã báo cái mất: sản phẩm mới trong 7 ngày tự có nhãn "New", cạnh giá tự hiện "% giảm" (mặc định của setting đang bật).
- 2026-12-26 17:35, người dùng: "Chọn A": mỗi THẺ tối đa 2 nhãn, ưu tiên Sold out hoặc Sale → tùy chỉnh → New; trang sản phẩm hiện đủ. Đã báo cái mất: thẻ vừa Sale vừa có nhãn tùy chỉnh thì không hiện New.
- 2026-12-26 17:51, người dùng: "Đồng ý" trần CSS 1,4 KB thô (khoảng 216 byte gzip), thay mức 0,7 KB.
- `badge_preorder_show` GIỮ trong schema nhưng KHÔNG làm: 2026-12-12 đã quyết không có trạng thái pre-order (`docs/plans/pre-order-product.md`). Không sửa `config/`.

## 1. Quy tắc (lead chọn)
- **New:** `product.published_at` trong `badge_new_period` ngày gần nhất. Màu `--stf-badge-new-bg/-text` có sẵn.
- **Tùy chỉnh:** nguồn tag: mọi tag bắt đầu bằng `badge_custom_tag_prefix` (không phân biệt hoa thường, bỏ khoảng trắng thừa), chữ là phần sau tiền tố; tiền tố trống thì không in gì. Nguồn metafield: `product.metafields.custom.badge` (một dòng chữ hoặc danh sách). Luôn escape. Tối đa 2 nhãn. Màu `--stf-badge-hot-bg/-text` (đang chưa ai dùng).
- **Thứ tự (cả hai nơi):** Sold out, Sale → tùy chỉnh → New. Thẻ dừng ở 2 nhãn. Hết hàng thì không in New.
- **Cạnh giá:** chỉ khi đang giảm; percentage, amount, hoặc off; dùng chữ và phép tính có sẵn của nhãn Sale. Hiện ở `product-price` (trang sản phẩm, quick view) và giá của `product-card`. Đổi biến thể thì số đổi theo.

| Lựa chọn | Được | Mất |
|---|---|---|
| **Một snippet tính nhãn dùng chung cho card và trang sản phẩm (chọn nếu gọn hơn)** | một nơi sửa; hết hai bản tính % giảm | đụng `product-card.liquid`, phải kiểm mọi trang có thẻ |
| Viết riêng hai nơi | ít đụng file hơn | lặp logic, trái §0.5 |

## 2. File
`snippets/product-card.liquid` (:78-105, :379-390, :562), `snippets/product-badges.liquid`, `snippets/product-price.liquid`, `locales/en.default.json`, có thể một snippet mới. Đường ĐẦY ĐỦ, cỡ L.

## 3. AC của block
- B1 mỗi setting đổi được kết quả ở card và trang sản phẩm; sản phẩm không có nhãn: HTML như trước.
- B2 tag hoặc metafield chứa HTML, dấu nháy, chữ rất dài: hiện thành chữ, không vỡ thẻ ở 320 px.
- B3 (a11y) tương phản ≥ 4.5:1 với màu mặc định; axe 0; chữ 200 % không cắt; nhãn không che nút của thẻ.
- B4 (perf) home, collection, product: Performance ≥ 91 hoặc không thấp hơn bản trước; CLS không tăng.
