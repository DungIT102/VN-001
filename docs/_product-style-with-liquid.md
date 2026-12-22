# _product-style-with.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-style-with.liquid`
Liên quan: [scroll-row-liquid.md](scroll-row-liquid.md) · [scroll-row-js.md](scroll-row-js.md) · [product-card-liquid.md](product-card-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [product-recommendations-liquid.md](product-recommendations-liquid.md) · task `docs/tasks/product-page-plus-d.md`

Block riêng tư, viết tay, PRD-19d. Đó là hàng "Style it with": thẻ sản phẩm của những món merchant chọn trong metafield `custom.style_with`. Trách nhiệm duy nhất: đọc danh sách và đưa từng thẻ vào hàng cuộn. Thẻ do `product-card` vẽ, hàng do `scroll-row` vẽ.

```
metafield custom.style_with ─► _product-style-with ─► product-card (mỗi món) ─► scroll-row
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không JS riêng.
- **Bẫy:** `card_sizes` và độ rộng `.product-style-with__item` là một cặp. Đổi 78% hay 44% trong CSS mà không đổi `sizes` thì trình duyệt tải ảnh sai cỡ, không báo lỗi.

| Mục | Giá trị |
|---|---|
| Nơi dùng | khai trong `blocks` của `sections/main-product.liquid`; merchant tự thêm |
| Mã PRD | PRD-19d |
| JS | chỉ `scroll-row.js` (qua snippet) |

## 1. Quyết định

### 1.1 Merchant chọn sản phẩm bằng metafield
**Vấn đề.** Gợi ý phối đồ khác nhau theo từng sản phẩm; setting của block trên template dùng chung cho mọi sản phẩm.
**Giải pháp.** `main_product.metafields.custom.style_with.value` (danh sách sản phẩm). Mục có `title` rỗng bị bỏ.
**Ưu.** Mỗi sản phẩm một danh sách, sửa trong trang sản phẩm ở admin.
**Nhược.** Phải tạo định nghĩa metafield trước; `info` của setting hướng dẫn. Sản phẩm chưa chọn thì không hiện gì.
**Cách khác.** Kế hoạch đã chốt metafield; không ghi phương án khác (xem Câu hỏi mở).

### 1.2 Dùng lại `product-card`, không truyền `quick_view`
`render 'product-card', product: style_product, id_prefix: block.id, loading: 'lazy', sizes: card_sizes`. Giống `product-recommendations` (task T01a, LƯU Ý 5).
Được: thẻ giống toàn site. Mất: không có quick view trong hàng này (task 3.7). `id_prefix: block.id` tránh trùng id khi cùng sản phẩm xuất hiện hai nơi.

### 1.3 `sizes` theo kiểu ảnh của section
`sizes` không đọc được `var()`, nên tính tay:

| `section.settings.media_layout` | `card_sizes` |
|---|---|
| mặc định (trượt) | `(min-width: 48em) 22vw, calc((100vw - 40px) * 0.78)` |
| `grid` | `(min-width: 75em) 13vw, (min-width: 48em) 20vw, calc((100vw - 40px) * 0.78)` |

Cách ra số: cột thông tin khoảng nửa trang (lưới: 45% từ 48em, 30% từ 75em), thẻ 44% cột. Ví dụ 0,5 × 44% = 22vw. 40px là padding trang ở mobile.
**Nhược.** Đổi tỉ lệ cột ở `main-product` phải sửa hai nơi. Lỗi chỉ lộ ở dung lượng ảnh.

## 2. Setting
| Setting · id | Chỉnh gì | Mặc định | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` (`text`) | tiêu đề hàng | **Style it with** | `<h2>` (đã `escape`) và tên nút mũi tên | Ngay |

Để trống: không in `<h2>`; tên mũi tên dùng `products.style_with.title`.

Đầu vào: `closest.product` (dự phòng `product`). Khóa schema: `product_style_with.{name,settings.heading.{label,info,default}}`. Schema có `"tag": null` và một preset.

## 3. Cấu trúc HTML
```
div.product-style-with#ProductStyleWith-<block.id>  (+ block.shopify_attributes)
└─ scroll-row#ProductStyleWithRow-<block.id>.product-style-with__row
     └─ ul → li.scroll-row__item.product-style-with__item → product-card
```
Gốc là `div`: không phải landmark. Tiêu đề `h2` do snippet in.

## 4. CSS (tầng 4, không `{% style %}`)
| Quy tắc | Vì sao |
|---|---|
| `.product-style-with__row { --stf-scroll-row-gap: var(--stf-size-2); }` | thẻ gần sát nhau như thiết kế |
| `.product-style-with__item { width: 78%; }` | dưới 48em thấy một phần thẻ kế |
| từ `48em`: `width: 44%` | theo video thiết kế |

## 5. JavaScript
Không có JS riêng: cuộn và mũi tên là của [scroll-row.js](scroll-row-js.md). Hành vi của thẻ thuộc `product-card`.

## 6. Khả năng truy cập
Nguồn: báo cáo đợt d.
- T07-A1: axe 4.14.1, 375 và 1440: 0 vi phạm ở các trạng thái đã đo.
- T06a-N1: ở cảm ứng, chọn màu trên thẻ hiện đúng 1 ảnh.
- Dưới 48em ô size trên thẻ ẩn theo thiết kế; khách chạm thẻ sang trang sản phẩm.
- **CHƯA KIỂM:** nút "+" của thẻ một biến thể ở 375 trong hàng này (hàng thử không có loại thẻ đó).

## 7. Hiệu năng
| Mục | Kết quả | Điều kiện |
|---|---|---|
| Ảnh | `lazy` cho mọi thẻ | đọc code |
| Request ảnh hover ở cảm ứng | 0 (trước đó 4 khi ép hiện) | 375, Chromium, 4 thẻ |
| Ảnh thẻ tải trước LCP | 4 (trước 8) | T06a, mobile |
| LCP trang đủ đợt d | 2.644 ms so 2.571 (+74) | `BLOCK=theme`, 12 lượt; vẫn > 2,5 s, để đợt refactor |

Việc bỏ ảnh hover ở cảm ứng nằm trong `product-card` (dùng chung), không ở block này. Lợi ích chắc chắn là ít byte hơn, không phải mili giây.

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| Không chọn sản phẩm nào | không in gì |
| Mục rỗng tiêu đề | bỏ qua |
| Ít thẻ, thấy đủ | mũi tên ẩn (`data-static`) |
| Đổi biến thể sản phẩm chính | hàng giữ nguyên (ngoài các `data-product-region`) |
| Không JS | cuộn tay được, không mũi tên |

Sản phẩm ngừng bán có còn trong `.value` không: chưa tra được (task T01a).

## 9. Phạm vi ảnh hưởng
Chỉ `main-product` khai block. File dùng chung: `product-card`, `scroll-row`. Sửa `product-card` phải kiểm hàng này: xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm có 4 món: 4 `li.product-style-with__item`, đúng thứ tự metafield.
3. 375: thẻ rộng 78% cột (±2 điểm %). 1440, kiểu lưới: 44% (±2).
4. Sản phẩm không có metafield: 0 `.product-style-with`.
5. Thêm giỏ từ một thẻ ở 1440: 1 POST, đúng sản phẩm của thẻ.
6. Thêm 2 block: 0 id trùng.

Cập nhật tài liệu này khi: đổi metafield, tỉ lệ thẻ, tỉ lệ cột của `main-product`, hoặc tham số `product-card`.

## Câu hỏi mở
- Cách khác để chọn sản phẩm (setting `product_list`, Shopify recommendations) có được cân nhắc không? Chưa thấy ghi; hỏi lead.
- Sản phẩm ngừng bán có còn trong danh sách metafield không? Chưa kiểm.
- 78% và 44% lấy từ video tham khảo; designer chưa xác nhận bằng số.
