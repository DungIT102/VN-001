# _product-price.liquid — lý do, giải pháp, ưu nhược điểm

> **Trạng thái (2026-12-26):** đã commit (33258459, d5dbbeb2). **ĐẠT trên trang thật:** Chromium: B-N2 đến B-N6 (B-N6 chạy lại bằng script đã sửa), ẩn từng khối (`hide-*`), a11y (B-A1, C-A1), app Shopify Subscriptions; WebKit, Firefox: đổi biến thể, thứ tự khối; theme editor thật: thêm trùng, chọn, xóa, ẩn, đổi biến thể. **LCP (P2) ĐẠT:** di động 2.770 ms (trước 2.750), máy tính 968 ms (trước 915); trung vị 15 lượt, bản trước 5 lượt, không đo xen kẽ. **CHỜ NGƯỜI:** kéo khối trong editor, NVDA/VoiceOver, Safari trên iPhone thật. **NỢ KIỂM:** sản phẩm thẻ quà tặng (cửa hàng không có). **Còn hở, không thuộc PRD-30:** chữ 200 % ở 320, 375 tràn ngang do header và nút trong `product-form`. Chi tiết: [main-product-liquid.md](main-product-liquid.md) mục 3.6.
>
> Các kết quả trên đo trước khi có phần giảm cạnh giá (`show_saving`), thêm sau, cùng ngày: kết quả ở [product-price-liquid.md](product-price-liquid.md) mục 5b.

File: `blocks/_product-price.liquid`
Liên quan: [product-price-liquid.md](product-price-liquid.md) (snippet) · [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-info-liquid.md](_product-info-liquid.md) (khối cũ) · `docs/plans/product-blocks.md`

Khối in giá của biến thể đang chọn, kèm dòng ghi chú thuế và phí giao hàng. Snippet `product-price` in giá; khối thêm dòng thuế và chữ "Unavailable". Viết tay, chỉ `sections/main-product.liquid` khai nó, không có JS riêng.

## 0. Trước khi sửa tay
- Giá, giá gạch, phần giảm cạnh giá, giá theo đơn vị: sửa ở snippet. Xem [product-price-liquid.md](product-price-liquid.md).
- Lời gọi trong khối:
```liquid
{%- render 'product-price', product: price_product, variant: price_variant, show_saving: true -%}
```
- **Bẫy:** `show_saving` mặc định tắt. Bỏ nó khỏi lời gọi thì phần giảm biến mất, không báo lỗi.
- **Bẫy:** khối và snippet gần trùng tên. Khối có class `b-product-price`; snippet có class `product-price`.

## 1. Vì sao là khối riêng
Yêu cầu Theme Store nêu đích danh giá phải là khối riêng. Phần được, mất: [_product-vendor-liquid.md](_product-vendor-liquid.md) mục 1. Dòng thuế ở chung khối với giá theo quyết định 1 của kế hoạch.

## 2. Setting
Merchant thấy khối tên "Price" (`product_price.name`).

| Setting · id | Nhãn | Mặc định | Tác dụng |
|---|---|---|---|
| `show_tax_note` | "Show tax and shipping note" | **bật** (`true`) | In dòng thuế dưới giá |

Phần giảm cạnh giá không có ô riêng ở khối: nó theo setting toàn cục `badge_sale_in_price` ([product-price-liquid.md](product-price-liquid.md) mục 5b).

Khóa dịch: `product_price.settings.show_tax_note.label`, `product_price.settings.show_tax_note.info`. **Đừng đổi mặc định:** khối do script chuyển dữ liệu thêm mới không ghi giá trị nào, nên dùng mặc định này.

## 3. In gì
| Tình huống | Kết quả |
|---|---|
| Có biến thể, `show_tax_note` bật | Giá, rồi `p.b-product-price__tax.body-xs` |
| Có biến thể, `show_tax_note` tắt | Chỉ giá |
| Biến thể đang giảm, `badge_sale_in_price` khác `off` | Thêm phần giảm ("-20%" hoặc "Save …") ngay sau giá gạch |
| Tổ hợp lựa chọn không có biến thể | `p.b-product-price__unavailable.body-2xl` (`products.product.unavailable`) thay cả giá và dòng thuế |
| Khối bị thêm hai lần | In cả hai, mỗi khối theo setting của nó. Không có bước chặn lặp |

Khối không có trường hợp rỗng. Câu trong dòng thuế:

| Chính sách giao hàng | `cart.taxes_included` đúng | sai |
|---|---|---|
| Có (câu có link) | `products.product.tax_included_html` | `products.product.tax_excluded_html` |
| Không | `products.product.tax_included` | `products.product.tax_excluded` |

## 4. Hợp đồng với `main-product`
- **Gốc `.b-product-price` luôn được in và mang `data-product-region="info"`.** Khi đổi biến thể, `main-product.js` thay cả gốc bằng bản mới từ máy chủ, ghép theo thứ tự các vùng `info`.
- `"tag": null`: gốc là con trực tiếp của `.main-product__info`, đúng chỗ CSS của `main-product.liquid` tìm.

## 5. CSS
`.b-product-price__tax` có lề trên `--stf-space-16`. `.b-product-price__unavailable` không có luật riêng, kiểu chữ theo `body-2xl`.

## 6. Khác gì bản `_product-info` cũ
| Cũ | Mới |
|---|---|
| Một phần của khối cố định `info` | Khối riêng, kéo được |
| `show_tax_note` ở khối `info` | Cùng id và mặc định, ở khối giá |
| `product-info__tax` | `b-product-price__tax` |
| `product-info__unavailable` | `b-product-price__unavailable` |

**Lưu ý:** CSS viết tay theo tên class cũ không báo lỗi, chỉ mất tác dụng.

## 7. Tự kiểm tra khi sửa
Đây là kết quả mong đợi; phần nào đã chạy thì xem dòng trạng thái đầu trang.
1. Biến thể thường, `show_tax_note` bật: 1 `.product-price` và 1 `.b-product-price__tax` trong khối.
2. Tổ hợp không tồn tại (sản phẩm thử `qa-missing-combo`): 1 `.b-product-price__unavailable`, 0 `.product-price`, 0 `.b-product-price__tax` trong khối.
3. Thêm khối hai lần rồi đổi biến thể: cả hai hiện cùng giá mới.
4. `qa-unit-price`, setting mặc định: `500 ml` có 1 `.product-price__saving` là "-20%"; `1 L` có 0.

Cập nhật tài liệu này khi đổi setting, khóa dịch, hoặc tham số của snippet.

## Câu hỏi mở
Không có.
