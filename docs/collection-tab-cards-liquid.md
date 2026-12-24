# collection-tab-cards.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/collection-tab-cards.liquid`
Liên quan: [collection-tabs-liquid.md](collection-tabs-liquid.md) · [collection-tabs-js.md](collection-tabs-js.md) · [product-card-liquid.md](product-card-liquid.md)

Section chỉ để JS gọi: in thẻ sản phẩm của `collection` hiện tại qua `<url bộ sưu tập>?section_id=collection-tab-cards`. Khách không thấy trực tiếp.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section không preset, merchant không thêm được |
| Nơi gọi | chỉ `assets/collection-tabs.js` (`CARDS_SECTION`) |
| Mã PRD | PRD-24 (H2a) |
| JS / CSS | Không |

**Đổi tên file thì đổi cả `CARDS_SECTION` trong JS**, nếu không mọi tab sau tab đầu báo lỗi.

## 1. Vì sao viết như vậy
**Vấn đề:** request Section Rendering không đọc được setting của section cha (số sản phẩm, số cột).
**Giải pháp:** luôn in tối đa 12 thẻ (bằng trần của `products_per_tab`); JS cắt theo `data-limit` và gán `sizes` trước khi chèn, nên ảnh của thẻ bị cắt không được tải.
**Ưu:** một file, không cần tham số. **Nhược:** phản hồi có thể lớn hơn mức cần.

- **Không dùng `paginate`:** tham số `?page=` không được đổi sản phẩm.
- **`id_prefix: 'tab-cards-scope'`:** tiền tố cố định, JS thay bằng `id` của tab. Kế hoạch ban đầu dùng `collection.id`, nhưng hai section cùng bộ sưu tập sẽ trùng `id` và `name` của swatch.
- `# theme-check-disable ValidScopedCSSClass`: class của `li` thuộc `collection-tabs.liquid`, không khai ở file này.

## 2. Setting
Không có (`"settings": []`). Cấm ở group `header`, `footer`, `custom.overlay`.

## 3. Cấu trúc HTML
```
ul[data-collection-tab-cards]
  li.scroll-row__item.s-collection-tabs__item > product-card (loading: lazy)
```
Bộ sưu tập 0 sản phẩm vẫn in `ul` rỗng: JS dựa vào đó để phân biệt "rỗng" với "lỗi". JS chỉ lấy các `li`; `ul` bị bỏ.

## 4. CSS
Không có. CSS của thẻ đi theo `product-card`; bề rộng thẻ do `collection-tabs` đặt.

## 6. Khả năng truy cập
Đánh giá trên trang đã chèn thẻ, xem [collection-tabs-liquid.md](collection-tabs-liquid.md) mục 6.

## 7. Hiệu năng
Chỉ được gọi khi khách chọn tab hoặc rê chuột vào tab. Đo tốc độ: xem [collection-tabs-liquid.md](collection-tabs-liquid.md).

## 8. Trạng thái biên
Rỗng: `ul` trống. Trang mật khẩu hay lỗi HTTP: JS coi là lỗi.

## 9. Phạm vi ảnh hưởng
Gọi `product-card`. Class của `li` phải giống vòng lặp thẻ trong `collection-tabs.liquid`.

## 10. Tự kiểm tra khi sửa
1. Mở `/collections/bags?section_id=collection-tab-cards`: HTTP 200, tối đa 12 `li`.
2. `id` trong thẻ bắt đầu bằng `tab-cards-scope` hoặc `swatch-tab-cards-scope`.
3. Thêm `&page=2`: danh sách không đổi.
4. Editor: không thấy "Collection tab cards" trong danh sách thêm section (**chưa kiểm** trên editor thật).

Cập nhật tài liệu này khi đổi trần 12, tiền tố `id` hoặc class của `li`.
