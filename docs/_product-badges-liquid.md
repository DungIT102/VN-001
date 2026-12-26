# _product-badges.liquid — lý do, giải pháp, ưu nhược điểm

> **Trạng thái (2026-12-26):** đã commit (33258459, d5dbbeb2). **ĐẠT trên trang thật:** Chromium: B-N2 đến B-N6 (B-N6 chạy lại bằng script đã sửa), ẩn từng khối (`hide-*`), a11y (B-A1, C-A1), app Shopify Subscriptions; WebKit, Firefox: đổi biến thể, thứ tự khối; theme editor thật: thêm trùng, chọn, xóa, ẩn, đổi biến thể. **LCP (P2) ĐẠT:** di động 2.770 ms (trước 2.750), máy tính 968 ms (trước 915); trung vị 15 lượt, bản trước 5 lượt, không đo xen kẽ. **CHỜ NGƯỜI:** kéo khối trong editor, NVDA/VoiceOver, Safari trên iPhone thật. **NỢ KIỂM:** sản phẩm thẻ quà tặng (cửa hàng không có). **Còn hở, không thuộc PRD-30:** chữ 200 % ở 320, 375 tràn ngang do header và nút trong `product-form`. Chi tiết: [main-product-liquid.md](main-product-liquid.md) mục 3.6.
>
> Các kết quả trên đo với snippet bản cũ (chỉ Sold out và Sale). Nhãn New và nhãn tùy chỉnh thêm sau, cùng ngày: kết quả ở [product-badges-liquid.md](product-badges-liquid.md) mục 4.1.

File: `blocks/_product-badges.liquid`
Liên quan: [product-badges-liquid.md](product-badges-liquid.md) (snippet) · [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-info-liquid.md](_product-info-liquid.md) (khối cũ) · `docs/plans/product-blocks.md`

Khối in các nhãn của trang sản phẩm: hết hàng, giảm giá và "New" theo biến thể đang chọn, cộng nhãn tùy chỉnh của sản phẩm. Khối chỉ là vỏ: nó lấy sản phẩm và biến thể rồi gọi snippet `product-badges`. Viết tay, chỉ `sections/main-product.liquid` khai nó, không có JS riêng.

## 0. Trước khi sửa tay
- Chữ, màu, điều kiện hiện nhãn: sửa ở snippet, không ở đây. Xem [product-badges-liquid.md](product-badges-liquid.md).
- Lời gọi trong khối:
```liquid
{%- render 'product-badges', product: badges_product, item: badges_product.selected_or_first_available_variant -%}
```
- **Bẫy:** tham số cũ là `variant`, nay là `item`, và `product` là bắt buộc. Truyền tên cũ không báo lỗi, chỉ mất nhãn ([product-badges-liquid.md](product-badges-liquid.md) mục 0).
- **Bẫy:** khối và snippet gần trùng tên. Khối có class `b-product-badges`; snippet có class `product-badges`.

## 1. Vì sao là khối riêng
Người dùng chốt tách cả cột thông tin thành khối kéo được (cách A của kế hoạch). Lý do chung và phần được, mất: [_product-vendor-liquid.md](_product-vendor-liquid.md) mục 1.

## 2. Setting
Không có setting, chỉ có một đoạn giải thích. Merchant thấy khối tên "Sold out and sale badges" (`product_badges.name`).

Đoạn giải thích (`product_badges.paragraph`) nói: muốn đổi nhãn nào hiện, màu hay font thì vào Theme settings, các nhóm Product badges, Colors, Typography; thay đổi áp dụng cho cả cửa hàng. Nó thay câu `info` của ô `show_badges` cũ.

Snippet đọc các setting toàn cục `badge_*`; danh sách, mặc định và hiệu lực: [product-badges-liquid.md](product-badges-liquid.md) mục 3.

## 3. In gì, khi nào trống
| Tình huống | Kết quả |
|---|---|
| Có nhãn áp dụng, nhãn đó đang bật | Nhãn từ snippet. Khối không truyền `is_card`, nên không có giới hạn 2 nhãn của thẻ. Điều kiện và thứ tự: [product-badges-liquid.md](product-badges-liquid.md) mục 1 |
| Không nhãn nào áp dụng | Chỉ còn gốc `.b-product-badges`, rỗng |
| Tổ hợp lựa chọn không có biến thể | Chỉ nhãn tùy chỉnh có thể hiện, vì nó thuộc sản phẩm; không có thì gốc rỗng như trên |
| Khối bị thêm hai lần | In cả hai, cùng nội dung. Không có bước chặn lặp |

## 4. Hợp đồng với `main-product`
- **Gốc luôn được in và mang `data-product-region="info"`.** Nhãn có thể xuất hiện ở biến thể này mà không ở biến thể kia. `main-product.js` ghép vùng `info` theo thứ tự, nên khối rỗng vẫn phải có mặt để số vùng bằng nhau.
- `"tag": null`: gốc là con trực tiếp của `.main-product__info`, đúng chỗ CSS của `main-product.liquid` tìm.
- `main-product.liquid` dùng `:empty` để khối rỗng không nhận khoảng cách. **Bẫy:** một khoảng trắng lọt vào gốc cũng làm `:empty` không khớp, nên giữ dấu `-` ở hai đầu thẻ `render`. Trên trang thật (Chromium, B-N4) khối trống cao 0 ở các fixture đã chạy; chưa đo lại chiều cao với snippet bản mới.

## 5. CSS
Khối không có `{% stylesheet %}`. Lề dưới `--stf-space-12` thuộc snippet.

## 6. Khác gì bản `_product-info` cũ
| Cũ | Mới |
|---|---|
| Một phần của khối cố định `info` | Khối riêng, kéo được |
| Ô bật tắt `show_badges` | Bỏ; ẩn khối |
| Snippet in thẳng trong `.product-info` | Có thêm gốc `.b-product-badges` |

Lúc tách khối, snippet không đổi. Khi chuyển dữ liệu, `show_badges` đang tắt thành khối bị ẩn.

## 7. Tự kiểm tra khi sửa
Đây là kết quả mong đợi; phần nào đã chạy thì xem dòng trạng thái đầu trang.
1. Biến thể hết hàng, `badge_soldout_show` bật: 1 `.product-badges__badge--sold-out`.
2. Biến thể còn hàng, không giảm giá, sản phẩm không có nhãn tùy chỉnh và đăng quá `badge_new_period` ngày (mặc định 7): 1 `.b-product-badges`, 0 nút con (kể cả khoảng trắng).
3. Đổi qua lại hai biến thể trên: số `[data-product-region="info"]` không đổi.
4. Sản phẩm có tag `badge:Best seller`, setting mặc định: 1 `.product-badges__badge--custom` chữ "Best seller", ở mọi biến thể.

Cập nhật tài liệu này khi thêm setting hoặc đổi tham số của snippet.

## Câu hỏi mở
- Tên khối trong editor vẫn là "Sold out and sale badges" (`product_badges.name`), trong khi khối còn in New và nhãn tùy chỉnh. Có đổi tên không: hỏi chủ dự án.
- Đường kẻ dưới cụm thông tin vẫn hiện khi cả cụm rỗng: đã ghi nợ P2, chờ design-fidelity-qa xem.
