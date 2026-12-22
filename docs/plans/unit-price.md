# Kế hoạch: giá theo đơn vị (`unit-price`, FIX-37)

## 0. Biên bản chốt
- **2026-12-23, người dùng "Chốt theo đề xuất":** làm giá theo đơn vị TRƯỚC đợt 19e.
- **2026-12-23, người dùng "Ok":** cách A (một snippet chung); không setting, không JS; thẻ nhiều mức giá lấy đơn vị theo biến thể có mức giá đang hiện; được tạo sản phẩm thử `qa-unit-price` (tag `qa-test`) trên store dev-somehow, xóa cùng lô qa-test trước `dev` → `staging`.
- **2026-12-23, lead (kỹ thuật, hành vi không đổi):** `unit-price` nhận `item` (variant, line_item) hoặc `product` (tự chọn biến thể có giá đang hiện bằng `sort`, vì `where` không lọc được `variants`). Được: không lặp ở 2 thẻ. Mất: snippet có hai cách gọi.

| Lựa chọn | Được | Mất |
|---|---|---|
| **A. Snippet `unit-price`** (chọn) | một nơi sửa; đúng §0.5 luật 4 | thêm 1 file |
| B. Chép vào từng nơi in giá | không thêm file | lặp ở 4 file |

Cái mất được chấp nhận: thẻ và thanh mua dính cao thêm một dòng với sản phẩm có số đo.

## 1. Vì sao
Danh sách kiểm Theme Store mục 8 (shopify.dev/docs/storefronts/themes/store/test-theme/checklist): giá theo đơn vị phải hiện ở trang sản phẩm, thẻ collection, giỏ hàng, trang đơn hàng, và đổi theo biến thể. Theme hiện không in ở đâu (Grep `unit_price` = 0). Trang đơn hàng: theme không có `templates/customers/`; ngoài phạm vi, kiểm lại yêu cầu khi rà danh sách Theme Store.

## 2. Giải pháp
**Snippet mới `snippets/unit-price.liquid`** (tầng 3: markup + `{% stylesheet %}` của chính nó).
- Tham số: `item` (bắt buộc): variant hoặc line_item, cả hai đều có `unit_price`, `unit_price_measurement`. Lớp chữ do nơi gọi truyền nếu cần khác mặc định.
- `item.unit_price_measurement` trống → KHÔNG in gì (kể cả thẻ bọc).
- Có: một phần tử gồm nhãn ẩn (khóa `t`, "Unit price") + `{{ item.unit_price | unit_price_with_measurement: item.unit_price_measurement }}`. Dòng riêng dưới giá, preset chữ nhỏ có sẵn, màu `--stf-scheme-text-secondary`.
- Phần tử bọc phải hợp lệ ở mọi nơi gọi (thẻ kết quả tìm kiếm nằm trong `<a>` chỉ có `<span>`).

**Nơi gọi**
| File | Truyền | Phủ nơi nào |
|---|---|---|
| `snippets/product-price.liquid` | `price_variant` | trang sản phẩm, quick view, thanh mua dính |
| `snippets/product-card.liquid` | biến thể có `price` = `product.price` (giá đang hiện, kể cả dạng "From") | collection, gợi ý, Style it with |
| `snippets/search-result-card.liquid` | như thẻ | search drawer (và nơi khác gọi snippet này) |
| `snippets/cart-line-item.liquid` | `item` | cart drawer, /cart |

Thẻ tắt giá (`settings.card_show_price` = false) thì không in giá đơn vị.
Tìm biến thể theo giá: không lặp thêm `for` qua mọi biến thể nếu dùng được `selected_or_first_available_variant` hoặc filter `where`; phải thử thật (chưa kiểm `where` với `variants`).

**Hợp đồng DOM/JS:** không đổi. Vùng giá đã được thay bằng HTML máy chủ (`data-product-region="info"`, `sticky`; giỏ qua Section Rendering API) nên đổi theo biến thể và số lượng mà không cần JS.
**CSS:** 1 khối tĩnh trong `unit-price`; chỗ gọi chỉ thêm luật khi bố cục đòi (lưới của dòng giỏ, flex của `.product-price`).
**Schema/setting:** không. **Preset:** không. **Locale:** 1 khóa giao diện.

**Shopify (đo 12-23):** theme chỉ nhận số đo khi biến thể có số đo VÀ bật hiện giá đơn vị (Admin API `showUnitPrice`; tắt thì `.js` không có `unit_price`). Theme không cần xử lý riêng.
**Fixture `qa-unit-price`** (thứ tự biến thể): `1 L` 200.000₫, 200.000₫/1 l · `500 ml` 120.000₫ (so sánh 150.000₫), 24.000₫/100 ml, giá thấp nhất nên thẻ in giá này · `Sample` 250.000₫, không số đo.

## 3. AC của block
- **AC-1** Biến thể có số đo: dòng đơn vị đúng chuỗi filter trả về ở 7 nơi (sản phẩm, quick view, thanh dính, thẻ collection, kết quả tìm kiếm, cart drawer, /cart).
- **AC-2** Đổi sang biến thể có số đo khác: dòng đổi theo; sang biến thể không số đo: dòng biến mất. Trang sản phẩm, quick view, thanh dính. 0 lỗi console.
- **AC-3** Sản phẩm không có số đo: HTML ở cả 7 nơi không thêm phần tử nào so với `dev`.
- **AC-4** Thẻ nhiều mức giá: dòng đơn vị thuộc biến thể có đúng mức giá đang hiện.
- **AC-5 (a11y)** axe 0 vi phạm ở trang có dòng này; tương phản ≥ 4,5:1 ở scheme-1 và 2; trình đọc phân biệt được giá và giá đơn vị; 320px không cuộn ngang.
- **AC-6 (perf)** 0 byte JS thêm; CSS thêm ≤ 400 B min (ước tính, chốt sau lần đo đầu); trang không có số đo không đổi bố cục.

## 6b. Module và trách nhiệm
`unit-price` làm một việc: in giá đơn vị của một variant hoặc line_item. Nơi gọi quyết định đưa biến thể nào và đặt ở đâu.

## 7. Phạm vi ảnh hưởng
`product-card` R3, `cart-line-item`, `product-price` R2, `search-result-card`: xem `docs/impact-map.md`. Phải thử: collection, gợi ý ở trang sản phẩm, Style it with, search drawer, cart drawer, /cart, quick view, thanh dính.
Đường ĐẦY ĐỦ về tiêu chí (sửa file dùng chung) nhưng nhỏ: đề nghị một nhánh code + tài liệu.
