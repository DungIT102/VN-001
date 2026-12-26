# product-badges.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-badges.liquid`
Liên quan: [_product-badges-liquid.md](_product-badges-liquid.md) (khối ở trang sản phẩm) · [product-card-liquid.md](product-card-liquid.md) (thẻ) · [sale-label-liquid.md](sale-label-liquid.md) (chữ giảm giá) · [css-variables-liquid.md](css-variables-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/product-badges-more.md`

Snippet in mọi nhãn của sản phẩm: "Sold out", giảm giá, nhãn tùy chỉnh và "New", cho **cả thẻ sản phẩm và trang sản phẩm**. Viết tay, tầng 3. Trách nhiệm duy nhất: quyết định có nhãn nào, theo thứ tự nào, và vẽ chúng. Phép tính giảm giá nằm ở `sale-label`.

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file, rồi `docs/plans/product-badges-more.md` và `docs/tasks/product-badges-more.md` (bản đầu: `docs/plans/product-page-plus.md` §0). Không có generator.
- Từ 2026-12-26 **luật nhãn chỉ còn một bản, ở đây**. Thẻ không tự tính nhãn nữa. Sửa file này là đổi mọi trang có thẻ.
- **Tên cũ → tên mới. Code viết tay theo tên cũ KHÔNG báo lỗi, chỉ ra sai kết quả:**

| Cũ | Mới | Ghi chú |
|---|---|---|
| tham số `variant` | `item` | Truyền `variant` thì mất Sold out, Sale, New |
| (không có) | `product`, bắt buộc | Thiếu thì mất nhãn tùy chỉnh và New |

## 1. Tham số, đầu ra, nơi gọi
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Nguồn ngày đăng, tag, metafield |
| `item` | product hoặc variant | Không | — | Nguồn tình trạng còn hàng và giá. Trống (tổ hợp không có biến thể): chỉ nhãn tùy chỉnh có thể hiện |
| `is_card` | boolean | Không | trống (falsy) | `true`: in markup của thẻ và áp giới hạn 2 nhãn |

| | Trang sản phẩm | Thẻ (`is_card: true`) |
|---|---|---|
| Thẻ bọc | `<p class="product-badges">` | `<div class="product-card__badges …">`, thêm class vị trí, hướng, cỡ từ setting |
| Mỗi nhãn | `span.product-badges__badge` | `span.product-card__badge` |
| Hết hàng và đang giảm | in cả hai nhãn | chỉ "Sold out" |
| Tổng số nhãn | không giới hạn tổng (tùy chỉnh vẫn tối đa 2) | tối đa 2 |

Không nhãn nào thì không in cả thẻ bọc.

Nơi gọi (Grep `render 'product-badges'`, 2026-12-26):
```liquid
{%- render 'product-badges', product: badges_product, item: badges_product.selected_or_first_available_variant -%}
{%- render 'product-badges', product: product, item: product, is_card: true -%}
```
Dòng đầu ở `blocks/_product-badges.liquid`, dòng sau ở `snippets/product-card.liquid`. Muốn tắt nhãn ở trang sản phẩm thì ẩn hoặc xóa khối đó.

Các nhãn, **đúng thứ tự in**:

| # | Nhãn | Điều kiện | Chữ | Class thêm |
|---|---|---|---|---|
| 1 | Hết hàng | `item.available == false`, `badge_soldout_show` bật | `product_card.sold_out` | `--sold-out` |
| 2 | Giảm giá | `badge_sale_show` bật và `sale-label` in ra chữ | theo `badge_sale_type` | `--sale` |
| 3 | Tùy chỉnh | `badge_custom_show` bật và có dữ liệu (mục 2.4) | từ tag hoặc metafield | `--custom` |
| 4 | Mới | `badge_new_show` bật, `item` còn hàng, đăng trong `badge_new_period` ngày gần nhất | `product_card.badge_new` | `--new` |

## 2. Quyết định
### 2.1 Trang sản phẩm hiện đủ nhãn, đặt trên tên sản phẩm
- **Vấn đề.** Một biến thể có thể vừa hết hàng vừa giảm giá.
- **Giải pháp.** Các điều kiện độc lập, "Sold out" đứng trước. Block gọi snippet dưới vendor, trên `h1`.
- **Ưu.** Đúng video thiết kế (lead đối chiếu, 2026-12-22).
- **Nhược.** Khác thẻ: thẻ hết hàng thì bỏ nhãn giảm giá.

### 2.2 Không giữ chỗ cho hàng nhãn
- **Vấn đề.** Đổi giữa biến thể có nhãn và không nhãn làm phần chọn size dịch 38px (đo ở PRD-19b T02).
- **Giải pháp.** Không chừa chỗ. Người dùng chọn ngày 2026-12-22 ("Giữ như hiện tại").

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Không giữ chỗ (đã chọn) | Không có khoảng trống trên tên | Size dịch 38px khi hàng nhãn hiện hoặc mất | Có |
| Giữ chỗ | Size không nhảy | Khoảng trống 38px trên tên ở mọi sản phẩm có một size hết hàng | Không được chọn |

CLS của trang vẫn trong ngưỡng: đo ≤ 0,025 (375 và 1440, chặn font, đổi XS→S→L→XL→XS; ngưỡng ≤ 0,1; số đo 2026-12-22).

### 2.3 Thẻ tối đa 2 nhãn, ưu tiên Sold out/Sale → tùy chỉnh → New
- **Vấn đề.** Không giới hạn thì thẻ có tới 4 nhãn. Ở 375 px, chữ 200 %, 4 nhãn đè nút "+" 385–825 px² (đo trên trang tĩnh).
- **Giải pháp.** Thẻ dừng ở 2 nhãn. Sold out và Sale không bao giờ cùng có trên thẻ, nên luôn còn ít nhất một chỗ cho nhãn tùy chỉnh. New chỉ in khi còn chỗ.
- **Ưu.** Thẻ gọn; nhãn báo tình trạng mua hàng luôn được giữ.
- **Nhược (người dùng chấp nhận, 2026-12-26).** Thẻ vừa Sale vừa có nhãn tùy chỉnh thì không hiện New.
- **Cách khác đã cân nhắc.** Vá tiếp bằng CSS với 4 nhãn: hai vòng thử vẫn còn đè, lead dừng vì gốc là số nhãn. Dưới 48em chỉ hiện 1 nhãn tùy chỉnh: không làm.

### 2.4 Nhãn tùy chỉnh lấy từ tag hoặc metafield
| `badge_custom_source` | Đọc | Quy tắc |
|---|---|---|
| `tag` (mặc định) | `product.tags` | Tag bắt đầu bằng `badge_custom_tag_prefix`; chữ nhãn là phần sau tiền tố |
| `metafield` | `product.metafields.custom.badge` | Chỉ nhận kiểu `single_line_text_field` hoặc `list.single_line_text_field`; dùng trọn giá trị |

Ví dụ với tiền tố `badge:`

| Tag | Kết quả |
|---|---|
| `badge:Best seller` | "Best seller" |
| `BADGE:  Best seller ` | "Best seller" (không phân biệt hoa thường, bỏ khoảng trắng thừa) |
| `my-badge:x` | không in: tiền tố phải ở đầu tag |
| `badge:` | không in: không còn chữ |

- **Bẫy tiền tố trống.** Mọi chuỗi đều "bắt đầu bằng" chuỗi rỗng, nên tiền tố trống sẽ biến MỌI tag thành nhãn. Code chặn: tiền tố trống thì không in gì.
- **Bẫy `contains`.** Đừng thay phép so đầu chuỗi (`slice`) bằng `contains`: `my-badge:x` sẽ bị nhận nhầm.
- Vòng lặp dừng (`break`) khi đủ số nhãn, và không chạy khi nhãn tùy chỉnh tắt.

### 2.5 Tối đa 24 ký tự: cắt trước, escape sau
- **Vấn đề.** Tag do người bán gõ, có thể rất dài (Shopify cho tới 255 ký tự) hoặc chứa HTML.
- **Giải pháp.** `{{ custom_label | truncate: 24 | escape }}`. 24 tính cả dấu "...".
- **Vì sao đúng thứ tự đó.** `escape` đổi `&` thành `&amp;` (5 ký tự). Escape trước rồi mới cắt thì có thể cắt giữa `&amp;`, màn hình hiện mẩu chữ vỡ.
- **Nhược.** Nhãn dài mất phần cuối, trang không báo cho người bán biết.
- Lý do chọn đúng số 24: chưa được ghi nhận, cần hỏi lead.

### 2.6 "New" theo ngày đăng
- **Giải pháp.** Đổi `product.published_at` và thời điểm hiện tại sang giây (`date: '%s'`) rồi so với `badge_new_period × 86400`. Chưa đăng hoặc ngày đăng ở tương lai thì không có nhãn. Hết hàng cũng không có.
- **Nhược.** Tính lúc máy chủ dựng trang: bộ nhớ đệm có thể giữ nhãn lâu hơn mốc ngày một chút. Setting đang bật sẵn, nên sản phẩm đăng trong 7 ngày tự có nhãn (người dùng đã được báo).

### 2.7 Một snippet cho cả hai nơi
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Dùng chung `product-badges` (đã chọn)** | Một nơi sửa; hết hai bản luật nhãn | Đụng `product-card.liquid`, phải kiểm mọi trang có thẻ | Có |
| Viết riêng hai nơi | Ít đụng file hơn | Lặp logic, trái §0.5 | Loại |

`is_card` giữ nguyên markup cũ của thẻ. Đo trang thật: tắt ba setting New, tùy chỉnh, cạnh giá thì HTML của 24 thẻ khác bản trước 0 chỗ (AC-T01-N4).

## 3. CSS và setting
`.product-badges` xếp flex, có khoảng dưới `--stf-space-12`. `.product-badges__badge` có viền trong suốt để hiện thành màu hệ thống ở `forced-colors`, và `overflow-wrap: anywhere` để từ dài xuống dòng trong khung.

Màu của `--new` và `--custom` là **một luật chung cho thẻ và trang sản phẩm**, đặt ở file này. Vị trí, cỡ và bố cục nhãn trên thẻ nằm ở [product-card-liquid.md](product-card-liquid.md) mục 1.14.

| Setting toàn cục | Giá trị (mặc định đậm) | Đọc ở đâu | Hiệu lực |
|---|---|---|---|
| `badge_sale_show` | **bật** | file này | Ngay |
| `badge_sale_type` | **`text`**, `percentage`, `amount` | file này, truyền cho `sale-label` | Ngay |
| `badge_sale_in_price` | **`percentage`**, `amount`, `off` | `product-card.liquid`, `product-price.liquid` (không phải file này) | Ngay |
| `badge_new_show` | **bật** | file này | Ngay |
| `badge_new_period` | 1–100 ngày, **7** | file này | Ngay |
| `badge_soldout_show` | **bật** | file này | Ngay |
| `badge_custom_show` | **bật** | file này | Ngay |
| `badge_custom_source` | **`tag`**, `metafield` | file này | Ngay |
| `badge_custom_tag_prefix` | **`badge:`** | file này | Ngay |
| `badge_card_position`, `badge_card_direction`, `badge_card_size` | **`top_left`**, **`horizontal`**, **`small`** | file này, chỉ khi `is_card` | Ngay |
| `badge_soldout_*`, `badge_sale_*`, `badge_new_*` (`_bg`, `_text`) | màu | `--stf-badge-soldout-*`, `--stf-badge-sale-*`, `--stf-badge-new-*` | Ngay |
| `badge_hot_bg`, `badge_hot_text` | màu | `--stf-badge-hot-*`, là màu của nhãn **tùy chỉnh** | Ngay |
| `radius_product_badges` | | `--stf-badge-radius-factor` | Ngay |
| Nhóm kiểu chữ nhãn (`type_badge_*`) | | `--stf-ff-badge`, `--stf-fw-badge`, `--stf-ls-badge`, `--stf-tt-badge` | Ngay |
| `badge_preorder_show` | **bật** | không file nào | **Chưa nối**, cố ý: không có trạng thái pre-order (2026-12-12) |

**CSS** (`tools/qa/css-size.cjs`, đã nén): 732 → 1.015 byte; gzip 308 → 363.

## 4. Hạn chế
- **Luật kiểu chữ, đệm, bo góc còn lặp với `.product-card__badge`.** Phần logic đã gộp, phần CSS chưa: chờ FR-PB-1 trong [foundation-requests.md](foundation-requests.md) (class chung ở `base.css`).
- Chữ hướng dẫn trong theme editor chưa nói rõ cú pháp tag và chưa nhắc `custom.badge`; đề xuất sửa đang chờ người dùng (câu 5 của task).

### 4.1 Kết quả kiểm
Trang thật, 2026-12-26, Chromium trừ khi ghi khác. Các lượt này chạy **trước** khi thêm `min-height` cho khung ảnh thẻ ([product-card-liquid.md](product-card-liquid.md) mục 1.14).

| AC | Kết quả |
|---|---|
| T01-N1 setting đổi kết quả ở thẻ và trang sản phẩm | ĐẠT, 13/13 lượt setting |
| T01-N2 đổi biến thể ("% giảm" cạnh giá) | ĐẠT, 4/4 bước, trang sản phẩm và quick view, Chromium và Firefox |
| T01-N3 cùng sản phẩm, cùng nhãn ở lưới, tab, Recently viewed | ĐẠT, 0 khác |
| T01-N4 tắt ba setting thì HTML như trước | ĐẠT, 0 khác |
| T01-N5 HTML, dấu nháy, chữ dài trong tag và metafield | ĐẠT, 20/20 ca, 0 phần tử lạ |
| T07-A1 axe | ĐẠT, 0 vi phạm ở bộ sưu tập, trang sản phẩm, quick view, 375 và 1440 |
| T07-A2 tương phản | ĐẠT: New 6,93:1, tùy chỉnh 6,97:1 (màu mặc định) |

Tương phản cũ, đo 2026-12-22 ở scheme-1 và 2: Sale 12,19:1, Sold out 5,77:1.

**Lighthouse (T06):** không trang nào chậm hơn quá 100 ms trên tên miền thật (số: tasks/reveal-on-scroll.md). **Chưa kiểm:** NVDA/VoiceOver (T07-A3), WebKit trang thật; Firefox trang thật ngoài N2.

## 5. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Sản phẩm còn hàng, không giảm giá, không tag nhãn, đăng quá 7 ngày: 0 phần tử `.product-badges` và 0 `.product-card__badges`.
3. Biến thể còn hàng có giá so sánh: đúng 1 nhãn giảm giá, chữ đúng theo `badge_sale_type`.
4. Trang sản phẩm, biến thể hết hàng có giá so sánh: "Sold out" rồi giảm giá, cả hai trên `h1`, 0 nhãn New. Thẻ của sản phẩm hết hàng: có "Sold out", 0 nhãn giảm giá.
5. Tổ hợp option không tồn tại: 0 nhãn Sold out, Sale, New; nhãn tùy chỉnh vẫn hiện nếu có.
6. Tiền tố `QA-` với sản phẩm có tag `qa-test`: nhãn "test". Tiền tố trống: 0 nhãn tùy chỉnh.
7. Thẻ có Sale, nhãn tùy chỉnh và đủ điều kiện New: đúng 2 nhãn, không có New.
8. Tag `badge:<svg onload=alert(1)>`: hiện thành chữ, 0 phần tử `svg` trong nhãn, 0 hộp thoại. Tag 255 ký tự: nhãn ≤ 24 ký tự.
9. Tương phản chữ nhãn ≥ 4,5:1.

Cập nhật tài liệu này khi: đổi điều kiện, thứ tự hoặc giới hạn nhãn; đổi nguồn nhãn tùy chỉnh; thêm nơi gọi; FR-PB-1 được áp.

## Câu hỏi mở
- Lý do chọn giới hạn 24 ký tự: hỏi lead.
