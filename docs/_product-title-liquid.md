# _product-title.liquid — lý do, giải pháp, ưu nhược điểm

> **Trạng thái (2026-12-26):** đã commit (33258459, d5dbbeb2). **ĐẠT trên trang thật:** Chromium: B-N2 đến B-N6 (B-N6 chạy lại bằng script đã sửa), ẩn từng khối (`hide-*`), a11y (B-A1, C-A1), app Shopify Subscriptions; WebKit, Firefox: đổi biến thể, thứ tự khối; theme editor thật: thêm trùng, chọn, xóa, ẩn, đổi biến thể. **LCP (P2) ĐẠT:** di động 2.770 ms (trước 2.750), máy tính 968 ms (trước 915); trung vị 15 lượt, bản trước 5 lượt, không đo xen kẽ. **CHỜ NGƯỜI:** kéo khối trong editor, NVDA/VoiceOver, Safari trên iPhone thật. **NỢ KIỂM:** sản phẩm thẻ quà tặng (cửa hàng không có). **Còn hở, không thuộc PRD-30:** chữ 200 % ở 320, 375 tràn ngang do header và nút trong `product-form`. Chi tiết: [main-product-liquid.md](main-product-liquid.md) mục 3.6.

File: `blocks/_product-title.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-info-liquid.md](_product-info-liquid.md) (khối cũ) · `docs/plans/product-blocks.md`

Khối in tên sản phẩm bằng thẻ `h1` của trang. Viết tay, chỉ `sections/main-product.liquid` khai nó, không có JS riêng. Khác bốn khối thông tin còn lại, khi bị thêm hai lần thì chỉ bản đầu được giữ; việc bỏ bản sau do section làm (mục 3).

## 0. Trước khi sửa tay
Nguồn sự thật là file code. Hai thứ phải giữ: gốc luôn được in, và cặp dấu `<!-- main-product:title -->` ngay trước và sau `h1`.

## 1. Vì sao là khối riêng
Người dùng chốt tách cả cột thông tin thành khối kéo được. Lý do chung và phần được, mất: [_product-vendor-liquid.md](_product-vendor-liquid.md) mục 1.

## 2. Setting
Không có setting. Merchant thấy khối tên "Product title" (`product_title.name`).

## 3. Quyết định: khối thêm lần hai không in `h1`
**Vấn đề.** Merchant có thể thêm khối này hai lần. In cả hai thì trang có hai `h1`.

**Giải pháp.** Khối luôn in `h1`, kẹp giữa hai dấu chú thích HTML giống nhau:

```liquid
{{- '<!-- main-product:title -->' -}}
<h1 class="b-product-title__heading">{{ title_product.title | escape }}</h1>
{{- '<!-- main-product:title -->' -}}
```

`sections/main-product.liquid` `capture` cả cột rồi `split` theo dấu: giữ bản đầu, bỏ các bản sau, bỏ luôn dấu. Từng bước: [main-product-liquid.md](main-product-liquid.md) mục 3.6.

**Vì sao không tìm trong `section.blocks`.** Ở đó mọi theme block đều có `type` là `@theme`, nên khối không nhận ra bản cùng loại đứng trước. Bản đầu tiên viết theo cách này và trang thật ra hai `h1` (đo 2026-12-26).

**Bẫy: tên dấu là hợp đồng giữa bốn file** (`main-product`, `_product-title`, `_product-variant-picker`, `_product-buy-buttons`). Đổi dấu một nơi phải đổi cả bốn; lệch thì không báo lỗi, chỉ là bản lặp hiện lại và dấu còn trong HTML.

| Khối | Khách thấy | Trong theme editor |
|---|---|---|
| Đầu tiên đang hiện | `h1.b-product-title__heading` | Như khách |
| Các khối sau | Không gì; gốc vẫn được in, rỗng | Câu nhắc `products.product.editor_repeated_block` |

**Ưu.** Không trùng `h1`. Ẩn khối đầu thì khối sau in thay, vì khối đang ẩn không in gì vào cột (fixture `twice-hidden`, Chromium: đạt).

**Nhược.** Khối không tự đứng một mình: thiếu bước lọc ở section thì dấu và bản lặp lọt ra trang.

**Cách khác đã cân nhắc** (lead chốt 2026-12-26):

| Lựa chọn | Được | Mất | Kết quả |
|---|---|---|---|
| Dấu + `split` ở section | HTML chỉ còn một bản; một chỗ xử lý | bốn file chung một tên dấu | **Chọn** |
| `limit` ở khối của section | editor tự chặn, không cần code | Shopify từ chối: "'limit' is not a valid attribute" | Không dùng được |
| Đoán loại theo tiền tố `id` | khối tự lo | mong manh: id do editor đặt | Loại |
| Ẩn bản sau bằng CSS hoặc JS | ít Liquid | id và form vẫn trùng trong HTML | Loại |
| Cho phép lặp | không phải làm gì | hai `h1`, id trùng, hai form | Loại |

Xóa mọi khối tiêu đề thì section này không in `h1` nào.

## 4. Hợp đồng với `main-product`
- **Gốc `.b-product-title` luôn được in và mang `data-product-region="info"`**, kể cả khối lặp. `main-product.js` ghép vùng `info` theo thứ tự, nên số vùng phải bằng nhau ở mọi biến thể.
- `"tag": null`: gốc là con trực tiếp của `.main-product__info`, đúng chỗ CSS của `main-product.liquid` tìm.
- Đổi biến thể thì phần tử `h1` cũng được thay mới, dù chữ không đổi. Đừng giữ tham chiếu tới nó trong JS.

## 5. CSS
`.b-product-title__heading` có lề dưới `--stf-space-16`. Giãn chữ là `var(--stf-ls-heading, var(--stf-ls-normal))`: theo Theme settings nếu merchant đã chọn, không thì bình thường. Giá trị âm của preset bị bỏ (spec Q15). Cỡ chữ và chiều cao dòng theo preset `h1`.

**Bẫy:** lề gộp xuyên qua gốc, nên không đặt `padding`, `overflow` hay `flex` lên gốc.

## 6. Khác gì bản `_product-info` cũ
| Cũ | Mới |
|---|---|
| `h1` nằm trong khối cố định | Khối riêng: kéo, ẩn, xóa, thêm lặp được |
| `product-info__title` | `b-product-title__heading` |
| Ghi đè biến `--stf-ls-text` | Đặt thẳng `letter-spacing` |

**Lưu ý:** CSS viết tay theo tên class cũ không báo lỗi, chỉ mất tác dụng.

## 7. Tự kiểm tra khi sửa
Đây là kết quả mong đợi; phần nào đã chạy thì xem dòng trạng thái đầu trang.
1. Trang mặc định: 1 `h1`.
2. Thêm khối hai lần: 1 `h1`, 2 `.b-product-title`.
3. Ẩn khối đầu: vẫn 1 `h1`, do khối sau in.
4. Theme editor: chỗ khối trùng hiện câu nhắc, chọn và xóa được khối đó (đã thấy trong editor thật, 2026-12-26).

Cập nhật tài liệu này khi đổi cách chặn lặp hoặc đổi class.

## Câu hỏi mở
- Vì sao đổi từ `--stf-ls-text` sang `letter-spacing`: chưa thấy ghi nhận, hỏi người viết khối.
