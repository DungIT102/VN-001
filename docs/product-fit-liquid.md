# product-fit.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-fit.liquid`
Liên quan: [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in thang "Fit guide" năm nấc, nấc được chọn đậm hơn, dưới là ba chữ Small / True to size / Large. Viết tay, tầng 3, không JS. Dữ liệu là metafield `custom.fit_guide` của sản phẩm; cách nhập xem [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) mục 2.2.

## 0. Trước khi sửa tay
Nguồn sự thật là code. Năm khóa câu tóm tắt phải đi cùng năm giá trị: thêm nấc phải sửa cả `case`, `(1..5)`, lưới CSS và locale.

## 1. Tham số, đầu ra, nơi gọi
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `value` | number | Không | — | 1 nhỏ, 2 hơi nhỏ, 3 đúng cỡ, 4 hơi rộng, 5 rộng. Rỗng hoặc ngoài 1–5: không in gì |

Nơi gọi (Grep `render 'product-fit'`, 2026-12-22): chỉ `blocks/_product-variant-picker.liquid`, khi `show_fit_guide` bật.
```liquid
{%- render 'product-fit', value: fit_value -%}
```
**Bẫy:** truyền `.value` của metafield (số), không truyền cả object metafield.

```
div.product-fit
├─ p.product-fit__label [aria-hidden]          "Fit guide"
├─ div.product-fit__scale [aria-hidden]        5 × span.product-fit__step (một cái --active)
├─ p.product-fit__legend [aria-hidden]         Small · True to size · Large
└─ p.visually-hidden                           "Fit guide: <mức>"
```

| value | Khóa `products.product.fit_guide.summary.*` |
|---|---|
| 1 | `small` |
| 2 | `slightly_small` |
| 3 | `true_to_size` |
| 4 | `slightly_large` |
| 5 | `large` |

Chữ nhìn thấy dùng `products.product.fit_guide.label`, `.small`, `.true_to_size`, `.large`.

## 2. Quyết định
### 2.1 Trình đọc nghe một câu
- **Vấn đề.** Năm vạch kẻ không có nghĩa với trình đọc; ba chữ chú giải không nói nấc nào đang chọn.
- **Giải pháp.** Ẩn toàn bộ phần nhìn khỏi trình đọc (`aria-hidden`), thêm một câu ẩn nêu mức.
- **Ưu.** Đọc gọn, đủ nghĩa.
- **Nhược.** Đổi chữ nhìn thấy phải nhớ đổi cả câu tóm tắt.

### 2.2 Nấc dùng màu chữ phụ
- **Vấn đề.** Vạch thang là thành phần đồ họa mang thông tin, cần ≥ 3:1 so với nền (WCAG 1.4.11). AC "nấc fit ≥ 3:1" được hiểu là cả 5 nấc.
- **Giải pháp.** Nấc thường dùng `--stf-scheme-text-secondary`; nấc chọn dùng `--stf-scheme-text`.
- **Ưu.** Đo 5,92 và 12,17 (hai scheme, theo Lịch sử task).
- **Nhược.** Nấc thường và nấc chọn gần nhau về màu hơn so với vạch nhạt, nên phải phân biệt thêm bằng **độ dày** (`--stf-border-thin` so với `--stf-border-bold`), không chỉ màu.

### 2.3 Vẽ bằng viền
Mỗi nấc là `border-block-start`, không phải nền, nên còn thấy ở `forced-colors` (`GrayText`, nấc chọn `Highlight`). Chú giải dùng lưới `1fr auto 1fr` để chữ giữa nằm dưới nấc 3.

## 3. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. `fit_guide` = 3: 5 nấc, đúng 1 `--active` ở vị trí thứ 3.
3. `fit_guide` rỗng hoặc 6: 0 phần tử `.product-fit`.
4. `fit_guide` = 1 (`qa-six-sizes`): câu ẩn là "Fit guide: Small".
5. Mọi nấc ≥ 3:1 (đã đo 5,92 / 12,17).
6. 320px: trang không cuộn ngang.

Cập nhật tài liệu này khi: đổi số nấc, khóa dịch, hoặc màu nấc.

## Câu hỏi mở
- Không có.
