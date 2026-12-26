# _product-stock.liquid — lý do, giải pháp, ưu nhược điểm

> **Trạng thái (2026-12-26):** đã commit (33258459, d5dbbeb2). **ĐẠT trên trang thật:** Chromium: B-N2 đến B-N6 (B-N6 chạy lại bằng script đã sửa), ẩn từng khối (`hide-*`), a11y (B-A1, C-A1), app Shopify Subscriptions; WebKit, Firefox: đổi biến thể, thứ tự khối; theme editor thật: thêm trùng, chọn, xóa, ẩn, đổi biến thể. **LCP (P2) ĐẠT:** di động 2.770 ms (trước 2.750), máy tính 968 ms (trước 915); trung vị 15 lượt, bản trước 5 lượt, không đo xen kẽ. **CHỜ NGƯỜI:** kéo khối trong editor, NVDA/VoiceOver, Safari trên iPhone thật. **NỢ KIỂM:** sản phẩm thẻ quà tặng (cửa hàng không có). **Còn hở, không thuộc PRD-30:** chữ 200 % ở 320, 375 tràn ngang do header và nút trong `product-form`. Chi tiết: [main-product-liquid.md](main-product-liquid.md) mục 3.6.

File: `blocks/_product-stock.liquid`
Liên quan: [product-stock-liquid.md](product-stock-liquid.md) (snippet) · [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-info-liquid.md](_product-info-liquid.md) (khối cũ) · `docs/plans/product-blocks.md`

Khối in tình trạng kho của biến thể đang chọn. Khối chỉ là vỏ: nó truyền biến thể và ngưỡng của merchant cho snippet `product-stock`. Viết tay, chỉ `sections/main-product.liquid` khai nó, không có JS riêng.

## 0. Trước khi sửa tay
- Câu chữ, màu, thanh mức kho: sửa ở snippet. Xem [product-stock-liquid.md](product-stock-liquid.md).
- **Bẫy:** khối và snippet gần trùng tên. Khối có class `b-product-stock`; snippet có class `product-stock`.

## 1. Vì sao là khối riêng
Người dùng chốt tách cả cột thông tin thành khối kéo được. Lý do chung và phần được, mất: [_product-vendor-liquid.md](_product-vendor-liquid.md) mục 1.

## 2. Setting
Merchant thấy khối tên "Stock status" (`product_stock.name`), một đoạn giải thích (`product_stock.paragraph`) và một thanh trượt.

| Setting · id | Nhãn | Giá trị | Tác dụng |
|---|---|---|---|
| `stock_full_at` | "Show how many are left below" | 5 đến 100, bước 5, mặc định **20** | Truyền vào tham số `full_at` của snippet |

Ví dụ với mức 20: còn 5 thì khách thấy số còn lại và thanh đầy 25 %; còn 20 trở lên thì thanh đầy, không hiện số. Chỉ áp dụng khi biến thể còn hàng và cửa hàng theo dõi số lượng.

Khóa dịch: `product_stock.settings.stock_full_at.label`, `product_stock.settings.stock_full_at.info`. **Đừng đổi mặc định:** khối do script chuyển dữ liệu thêm mới không ghi giá trị nào, nên dùng mặc định này.

## 3. Khi nào không in gì
| Tình huống | Kết quả |
|---|---|
| Có biến thể, kể cả hết hàng | Một dòng trạng thái; có thanh khi theo dõi số lượng, còn bán và còn trên 0 |
| Tổ hợp lựa chọn không có biến thể | Chỉ còn gốc `.b-product-stock`, rỗng |
| Khối bị thêm hai lần | In cả hai, mỗi khối theo setting của nó. Không có bước chặn lặp |

## 4. Hợp đồng với `main-product`
- **Gốc luôn được in và mang `data-product-region="info"`.** `main-product.js` ghép vùng `info` theo thứ tự. Nếu khối biến mất ở tổ hợp không tồn tại, số vùng sẽ lệch.
- `"tag": null`: gốc là con trực tiếp của `.main-product__info`, đúng chỗ CSS của `main-product.liquid` tìm.
- Ở thứ tự mặc định, đây là khối `info` cuối nên mang đường kẻ (24 px trên, 32 px dưới). Luật đó nằm ở `main-product.liquid`; kéo khối đi thì đường kẻ sang khối cuối mới.

## 5. CSS
Khối không có `{% stylesheet %}`. Lề trên `--stf-space-16` thuộc snippet. **Nhược điểm đã biết (nợ P2):** khối đứng đầu cột thì dư 16 px phía trên.

## 6. Khác gì bản `_product-info` cũ
| Cũ | Mới |
|---|---|
| Một phần của khối cố định `info` | Khối riêng, kéo được |
| Ô bật tắt `show_stock` | Bỏ; ẩn khối |
| `stock_full_at` chỉ hiện khi `show_stock` bật (`visible_if`) | Luôn hiện; cùng id, khoảng và mặc định |
| Câu `info` của `show_stock` | Đoạn `product_stock.paragraph` |

Snippet không đổi. Khi chuyển dữ liệu, `show_stock` đang tắt thành khối bị ẩn.

## 7. Tự kiểm tra khi sửa
Đây là kết quả mong đợi; phần nào đã chạy thì xem dòng trạng thái đầu trang.
1. Biến thể theo dõi kho, còn 5, mức 20: `.product-stock--low`, `--stf-product-stock-level` là 25%.
2. Cùng biến thể, mức 5: 0 `.product-stock--low`, thanh 100%, không có số.
3. Tổ hợp không tồn tại: 1 `.b-product-stock`, 0 phần tử con.

Cập nhật tài liệu này khi đổi setting hoặc tham số `full_at`.

## Câu hỏi mở
- 16 px dư khi đứng đầu cột: chờ design-fidelity-qa xem có cần sửa không.
