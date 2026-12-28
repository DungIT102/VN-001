# look-product.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/look-product.liquid`
Liên quan: [look-view-js.md](look-view-js.md) · [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [_gallery-image-liquid.md](_gallery-image-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [product-form-liquid.md](product-form-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [impact-map.md](impact-map.md) · task `docs/tasks/home-feedback-3.md`

Cột sản phẩm **rút gọn cho điện thoại** (dưới 48em) trong hộp xem bộ: ảnh nhỏ bên trái; tên, giá, một ô chọn bên phải; nút "Add to cart" hết bề ngang. Section này không nằm trong template nào. `look-view.js` tải nó bằng `<url sản phẩm>?section_id=look-product` (thêm `&variant=<id>` khi cần) rồi chèn vào hộp. Viết tay.

**Trách nhiệm duy nhất:** markup và kiểu của một sản phẩm trong hộp trên điện thoại. Đổi biến thể và trạng thái hộp: [look-view-js.md](look-view-js.md). Thêm giỏ: `product-form.js`.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- `look-view.js` dựa vào ba móc: `[data-look-product-info]`, `select[data-look-variant]` (không có `name`) và form của `product-form` (`[data-product-form] [name="id"]`). Đổi tên một móc thì hộp hỏng mà Liquid không báo lỗi.
- Danh sách phải tải lên theme review (`tools/qa/.state/review-copy.cjs`) có file này.

| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section chỉ để tải bằng script, không có setting, không có preset |
| Nơi dùng | `assets/look-view.js` (hằng `PHONE_SECTION_ID`) |
| Yêu cầu | PRD-37 vòng 3 (`home-feedback-3`) |
| JS | Không có file riêng |

## 1. Vì sao là một section riêng
- **Vấn đề:** người dùng yêu cầu trên điện thoại hộp chỉ có thông tin như hình mẫu. Cột của `quick-view` nhiều phần hơn thế.
- **Giải pháp:** section mới, tải khi mở hộp, giống cách `quick-view` được tải. Từ 48em vẫn dùng cột `quick-view`.
- **Ưu điểm:** trang chủ không nặng thêm HTML.
- **Nhược điểm:** thêm một section phải giữ cho khớp với `quick-view`; trên điện thoại không có ô màu.
- **Cách khác:** in sẵn ô chọn vào HTML trang chủ. Loại vì 13 sản phẩm × mọi biến thể làm trang nặng, trái mục tiêu tối ưu mobile (lead).

## 2. Setting và tham số
Không có setting. `{% schema %}` chỉ có `name` (`t:shoppable_gallery.name`). Không có preset nên section không hiện trong danh sách thêm của theme editor.

Đầu vào là URL:

| Đầu vào | Tác dụng |
|---|---|
| URL sản phẩm | Cho `product` |
| `?variant=<id>` | `product.selected_or_first_available_variant` trả đúng biến thể đó |

Nút chỉnh công khai: không có. Section đặt `--stf-icon-size` cho icon mũi tên của chính nó.

| Khóa locale (`en.default.json`) | Dùng ở |
|---|---|
| `product_set.options_label` | Tên truy cập của ô chọn: "<sản phẩm>: <tên các lựa chọn>" |
| `product_set.option_with_price_html` | Chữ của `option` khi giá khác nhau |
| `product_set.choose_options` | Link khi không mua được tại chỗ |
| `products.product.sold_out` | Ghi sau `option` hết hàng |

## 3. Cấu trúc HTML
```
div.s-look-product[data-look-product-info]
  div.s-look-product__media > img.s-look-product__image[alt=""]
  div.s-look-product__info
    h2.s-look-product__title.body-base#LookProductTitle-<product.id>
    div.s-look-product__price            (snippet product-price)
    [label.visually-hidden + span.s-look-product__field > select[data-look-variant] + icon chevron-down]
  div.s-look-product__purchase
    a.s-look-product__choose | snippet product-form
```

| Quyết định | Vì sao |
|---|---|
| Ảnh là ảnh của biến thể đang chọn, thiếu thì ảnh sản phẩm, rồi ảnh xem trước của media đầu | Khách thấy đúng món mình chọn. `alt=""` vì tên đứng ngay cạnh |
| Tên là `h2` mang class `body-base` | Vẫn là tiêu đề cho trình đọc màn hình, nhưng cỡ chữ theo thân bài thay vì cỡ `h2` |
| Giá qua `render 'product-price'` | Có giá gạch và đơn giá khi có |
| `select` **không** có `name` | Form nằm ở khối khác; script ghi `id` đã chọn vào input ẩn của form |
| Ô chọn chỉ có khi `variants_count > 1` | Một biến thể thì không có gì để chọn |
| Form qua `product-form`, không truyền `show_quantity`, `show_dynamic` | Không số lượng, không "Buy it now"; giỏ nhận 1 món |

### Ba trạng thái mua

| Sản phẩm | In ra |
|---|---|
| Còn hàng, cần gói mua (`requires_selling_plan`) hoặc `variants_count > 250` | Chỉ link "Choose options" tới biến thể hoặc sản phẩm; không ô chọn |
| Còn lại, còn hàng | Ô chọn (nếu từ 2 biến thể) và form |
| Hết hàng | `product-form` in nút "Sold out" `disabled` |

- **Được:** không bao giờ đưa ra form không mua nổi. **Mất:** vài sản phẩm phải rời hộp.
- `outfit-set` dùng ngưỡng 50, section này dùng 250. Lý do khác nhau chưa được ghi nhận.

### Phân trang 250
- **Vấn đề:** theo tài liệu Shopify, vòng `for` không phân trang dừng ở 50; nếu vậy biến thể sau đó sẽ mất khỏi ô chọn.
- **Giải pháp:** `{%- paginate product.variants by 250 -%}`. URL của script không mang tham số trang, nên luôn in trang đầu, trang này chứa đủ mọi biến thể của sản phẩm được có ô chọn.
- Đã thử trên cửa hàng: `qa-over-250` (260 biến thể) in 250 mỗi trang; section này ra link, 0 `option`.
- **Lệch cần biết:** cùng lượt đo ghi sản phẩm đó in 250 **cả khi không phân trang**, khác giới hạn 50 trong tài liệu; phân trang 250 đúng ở cả hai trường hợp. Tài liệu Shopify cũng mâu thuẫn (trang `product` ghi tối đa 50 mỗi trang, trang `paginate` ghi 1–250).

### Chữ của `option`
Khi `price_varies`, chữ là "biến thể - giá". Khóa có đuôi `_html` để giữ thực thể của định dạng tiền (`&euro;`), nhưng khi đó `t` không escape gì nữa, nên tên biến thể phải `escape` trước. **Bẫy:** bỏ `escape` là mở đường chèn HTML từ tên biến thể. Biến thể hết hàng có `disabled` và chữ "(Sold out)".

## 4. CSS
Toàn bộ ở `{% stylesheet %}`; không có `{% style %}`. Section chỉ được hộp trên điện thoại tải, nên không cần truy vấn bề rộng.

| Luật | Vì sao (và bẫy) |
|---|---|
| `.s-look-product` là flex có `wrap`, không phải grid | Chữ to thì cột cạnh ảnh chỉ còn vài chữ; `wrap` cho nó xuống dưới ảnh |
| Ảnh: `min(144px, 40vw, max(80px, 100% - 12em - khe))` | 144 px bình thường; màn hẹp thì ảnh nhường chỗ để cột còn 12em. `sizes` được tính theo 144 px. Mất: ở 320 ảnh từ 144 còn 95 px |
| Cột `flex-basis` 11.5em | Thấp hơn 12em đã chừa để làm tròn số không đẩy cột xuống dòng |
| Padding ngang `min(24px, 8vw)`, `vw` cho padding và icon của ô chọn | Giữ chỗ cho giá trị dài khi chữ 200 % |
| `.s-look-product__info > .s-look-product__title`: hai class | Thắng `text-transform` của `.body-base` bất kể thứ tự nạp CSS |
| `overflow-wrap: anywhere` | Từ dài không đẩy cột rộng hơn cửa sổ |
| `[aria-busy='true'] .s-look-product__price { visibility: hidden }` | Đang tải biến thể khác thì giấu giá cũ mà vẫn giữ chỗ. Bọc bằng class của section, không định kiểu class của `product-price` |
| `select` không viền, có `field-sizing: content`, mũi tên `pointer-events: none` | Theo hình mẫu; `forced-colors` thì trả viền lại |

Byte: chưa đo riêng file này. Ghi nhận chung của Task.02: CSS thêm khoảng 0,7 KB gzip cho **mọi trang**.

## 5. JavaScript
Không có. Ô chọn, `aria-busy`, chèn `id` vào form, focus: [look-view-js.md](look-view-js.md). Mua hàng: `product-form.js`. Section chỉ tới được bằng script, nên đường không JS là link sản phẩm ở [_gallery-image-liquid.md](_gallery-image-liquid.md). Bản thân form vẫn là form thường gửi tới giỏ.

## 6. Khả năng truy cập
| Hạng mục | Trạng thái |
|---|---|
| axe 0, "Loading…" và "Added to cart" đọc đúng một lần, focus không rơi (Q1–Q4, Q7) | ĐẠT, a11y-auditor, theme dev, Chromium 375 và 1440, Firefox và WebKit 375, 320×568, chữ 200 % |
| Ô chọn không cắt giá trị (Q6) | Lượt a11y **KHÔNG ĐẠT**; đã sửa (V1). `select-fit.cjs` FAIL=0 ở Chromium, Firefox, WebKit với bản cuối. a11y-auditor chưa có lượt kiểm lại được ghi |
| Sản phẩm hết hàng, sản phẩm chỉ có link trong hộp | **CHƯA KIỂM** (a11y) |
| NVDA, VoiceOver | CHỜ NGƯỜI |

Giá trị dài hơn dữ liệu thử vẫn có thể bị "…", vì ô chọn gốc của trình duyệt không xuống dòng được. Danh sách mở ra và trình đọc màn hình vẫn đủ chữ.

## 7. Hiệu năng
Section chỉ tải khi mở hộp dưới 48em. Ảnh duy nhất dùng `loading: 'eager'` vì nó hiện ngay khi chèn vào hộp; `widths` từ 144 đến 900. Lighthouse cho vòng này: chưa ghi trong task.

## 8. Trạng thái và nội dung biên
| Tình huống | Kết quả |
|---|---|
| Không có ảnh | Khung 4:5 nền phụ, trống |
| Một biến thể (kể cả biến thể có tên) | Không ô chọn; tên biến thể đó không hiện |
| Màn thấp | Đo ở lượt CSS: nút thêm giỏ thấy trọn ở 375×667 và 394×660 (đáy 658) |
| Chữ 200 % hoặc màn hẹp | Cột xuống dưới ảnh |
| Cần gói mua, hơn 250 biến thể | Link "Choose options" |

## 9. Phạm vi ảnh hưởng
Dùng chung: `product-price`, `product-form`, `icon`, bốn khóa locale ở mục 2. Đổi một trong số đó thì mở hộp ở 375 kiểm lại. Nợ có từ trước, ở file khác: `snippets/product-form.liquid` lặp `limit: 250` không phân trang trong ô chọn dự phòng.

## 10. Tự kiểm tra khi sửa file này
1. `shopify theme check --path .`: 0 lỗi.
2. `node tools/qa/home-feedback-3.cjs chromium 375`: FAIL=0.
3. `node tools/qa/select-fit.cjs chromium` (và `webkit`, `firefox`): FAIL=0 ở 375, 320, 375 chữ 200 %.
4. Ở 375×667: ảnh 144 px, tỷ lệ 4:5, nút thêm giỏ thấy trọn không cần cuộn.
5. Mở `<url sản phẩm>?section_id=look-product&variant=<id>`: đúng biến thể được `selected`; 0 `id` trùng.
6. Sản phẩm một biến thể: 0 `select`. Sản phẩm hơn 250 biến thể: có link, 0 `option`.

Cập nhật tài liệu này khi: đổi các móc `data-look-*`, ngưỡng 250, tham số truyền cho `product-form`, hoặc mốc 48em.

## Câu hỏi mở
- Ngưỡng 250 ở đây, 50 ở `outfit-set` (lead trả lời 28-12): section này tải riêng từng sản phẩm khi mở hộp; `outfit-set` in mọi ô chọn thẳng vào trang nên giữ ngưỡng thấp cho HTML nhẹ.
- Chưa thấy ghi nhận lượt thử sản phẩm 51–250 biến thể. Cửa hàng có sản phẩm nào như vậy không?
