# product-stock.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-stock.liquid`
Liên quan: [_product-stock-liquid.md](_product-stock-liquid.md) (khối gọi snippet này) · [css-variables-liquid.md](css-variables-liquid.md) · [main-product-js.md](main-product-js.md) · [impact-map.md](impact-map.md)

Snippet in tình trạng tồn kho của một biến thể: một dòng chữ có chấm màu, và một thanh mảnh khi theo dõi tồn kho và số lượng > 0. Viết tay, tầng 3. Khối gọi nó là một vùng `info`, nên nội dung đổi theo biến thể khi JS thay vùng đó.

## 0. Trước khi sửa tay
- Nguồn sự thật: code, rồi `docs/tasks/product-page-plus-b.md` (bảng T01a).
- **Thứ tự các nhánh `if` là hợp đồng.** Với biến thể không theo dõi tồn kho, `inventory_quantity` trả về số ĐÃ BÁN, không phải số còn. Không được đọc nó trước nhánh `inventory_management == blank`.

## 1. Tham số, đầu ra, nơi gọi
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `variant` | variant | Không | — | Không truyền: không in gì |
| `full_at` | number | Có | — | Từ số lượng này thanh đầy và không in số |

Nơi gọi (Grep `render 'product-stock'`, 2026-12-26): chỉ `blocks/_product-stock.liquid`; `full_at` lấy từ `block.settings.stock_full_at` (mặc định 20, bước 5, từ 5 đến 100). Muốn tắt thì ẩn hoặc xóa khối đó. Trước PRD-30 nơi gọi là `blocks/_product-info.liquid` (đã xóa), có ô bật tắt `show_stock` (đã bỏ).
```liquid
{%- render 'product-stock', variant: stock_product.selected_or_first_available_variant, full_at: block.settings.stock_full_at -%}
```
Đầu ra:
```
div.product-stock.product-stock--{in|low|out|backorder}
├─ p.product-stock__text.body-sm
└─ div.product-stock__bar[aria-hidden]  (chỉ khi có mức; style="--stf-product-stock-level: N%")
```

## 2. Trạng thái
Xét từ trên xuống, dừng ở dòng đúng đầu tiên. `N` là `inventory_quantity`.

| Ca | Modifier | Chữ (khóa `products.product.*`) | Thanh | Màu chấm và thanh |
|---|---|---|---|---|
| Không có biến thể | — | không in gì | không | — |
| `available == false` | `--out` | `stock_out` ("Out of stock") | **không** | `--stf-status-danger` |
| `inventory_management` rỗng (không theo dõi) | `--in` | `stock_in` ("In stock") | **không** | `--stf-status-success` |
| `N <= 0` (bán tiếp khi hết) | `--backorder` | `stock_backorder` ("Available on backorder") | **không** | `--stf-status-warning` |
| `N >= full_at` | `--in` | `stock_in` | 100% | `--stf-status-success` |
| `0 < N < full_at` (**sắp hết**) | `--low` | `stock_low` ("Only N left") | `N × 100 ÷ full_at` % | `--stf-status-warning` |

Ví dụ `full_at` = 20: còn 3 thì chữ "Only 3 left", thanh `3 × 100 / 20 = 15%`. Nhân trước rồi mới chia, nên phép chia số nguyên chỉ bỏ phần lẻ của phần trăm.

## 3. Quyết định
### 3.1 Chỉ in số khi sắp hết
- **Vấn đề.** Thanh đứng một mình thì thông tin chỉ truyền bằng hình; in mọi con số thì lộ tồn kho lớn.
- **Giải pháp.** Video chỉ ghi "In stock". Dưới `full_at` mới in "Only N left" (lead, 2026-12-22).
- **Ưu.** Luôn có chữ; không lộ tồn kho lớn.
- **Nhược.** Trên mức `full_at`, khách không biết còn bao nhiêu.

### 3.2 Chừa chỗ cho thanh khi không có thanh
- **Vấn đề.** Phản hồi đổi biến thể về sau 510–710 ms (đo ở 19a) nên phần bên dưới dịch chuyển bị tính vào CLS.
- **Giải pháp.** `.product-stock__text:only-child` thêm `margin-block-end` bằng khoảng cách + độ dày thanh.
- **Ưu.** Đổi giữa trạng thái có và không có thanh: picker dịch 0px.
- **Nhược.** Chỗ trống nhỏ dưới chữ ở trạng thái không thanh.

### 3.3 Không có `aria-live`
- **Vấn đề.** Cả vùng `info` bị thay bằng node mới, nên vùng live gắn ở đây đọc thất thường.
- **Giải pháp.** Không đặt. Trang đã báo "Updating product…" qua vùng trạng thái của section.
- **Nhược.** Trình đọc không tự đọc số tồn mới (giống giá hiện nay).

### 3.4 Vẽ bằng viền
Chấm (`::before`) và phần đầy (`__bar::after`) vẽ bằng `border`, không bằng nền, để còn thấy ở `forced-colors`. Ở chế độ đó nền rãnh bị bỏ, nên `.product-stock__bar` có thêm `outline`.

## 4. Biến
| Custom property | Đặt ở | Ý nghĩa |
|---|---|---|
| `--stf-product-stock-level` | `style` của thanh | độ đầy (%) |
| `--stf-product-stock-color` | `.product-stock` và modifier | màu chấm và phần đầy |
| `--stf-product-stock-bar-size` | `.product-stock` | độ dày thanh (`--stf-border-bold`) |
| `--stf-product-stock-gap` | `.product-stock` | khoảng chữ–thanh (`--stf-space-8`) |

Màu `--stf-status-*` đến từ color scheme trong Theme settings (hiệu lực **Ngay**).

## 5. Tự kiểm tra khi sửa
Fixture dữ liệu: sản phẩm `qa-stock-states` (tạo bằng `tools/qa/qa-products.mjs`), `full_at` 20.
1. `shopify theme check --path .` → 0 error.
2. XS (50): "In stock", thanh 100%. S (3): "Only 3 left", thanh 15%.
3. M (0, không bán tiếp): "Out of stock", 0 thanh. L (không theo dõi): "In stock", 0 thanh.
4. XL (0, bán tiếp): "Available on backorder", 0 thanh. 2XL (20): "In stock", 100%.
5. Đổi XS→S→L→XL: kết quả giống mở thẳng từng biến thể; mép trên picker không dịch do thanh.
6. Chấm và phần đầy ≥ 3:1 so với nền trang ở scheme-1 và 2 (AC T02-A1; số đo chưa có trong repo).

Cập nhật tài liệu này khi: đổi thứ tự nhánh, ngưỡng, hoặc khóa dịch.

## Câu hỏi mở
- Đo 2026-12-22 so nền trang (scheme-1 / scheme-2, màu trạng thái hiện tại): còn hàng 4,72 / 5,98; sắp hết 4,51 / 5,67; hết hàng 5,21 / 4,82. Rãnh thanh chỉ 1,23 / 1,29: chấp nhận vì mức tồn đã nói bằng chữ cạnh đó. Đổi màu trạng thái trong theme settings thì đo lại.
