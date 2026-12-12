# variant-options.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/variant-options.liquid`
Liên quan: [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [product-price-liquid.md](product-price-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in mỗi option của sản phẩm thành một `<fieldset>` radio (nút chữ hoặc swatch màu/ảnh). Viết tay, tầng 3. Các radio thuộc form mua qua thuộc tính `form=`, nên fieldset có thể nằm NGOÀI `<form>` (PDP tách block chọn biến thể khỏi block nút mua). `assets/product-form.js` đọc chúng qua `data-option-input`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- **Id và name là hợp đồng ngầm**: `product-form.js` trả focus theo `radio.id` sau khi thay markup (id theo vị trí nên radio đó tồn tại trong markup mới). Đổi công thức id là phá việc trả focus mà không báo lỗi.
- Quick view phải giữ `name="quick-view-option-<pos>"` và `id="QuickView-<product.id>-<pos>-<i>"` (task T01 LƯU Ý 2).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | Sản phẩm cần in option |
| `form_id` | string | có | — | Id của form (`form="…"`). **Phải duy nhất trên trang**: gồm section id hoặc product id |
| `id_prefix` | string | có | — | Tiền tố id radio: `<id_prefix>-<option.position>-<chỉ số giá trị>`. **Duy nhất trên trang** |
| `name_prefix` | string | không | `'option-'` | Tiền tố `name`: `<name_prefix><option.position>` |

Đầu ra: 0 phần tử nếu sản phẩm một biến thể (`has_only_default_variant` hoặc `variants.size == 1` thì `options_to_print | slice: 0, 0`); ngược lại mỗi option một fieldset.

## 2. Cấu trúc HTML và bảng tra
```
fieldset.variant-options__option
  legend.variant-options__legend.body-xs   "Tên: giá trị đang chọn"
  input.variant-options__radio.visually-hidden[type=radio][form][data-option-input]
  label.variant-options__label.body-sm[for]
```
| Thành phần | Chi tiết |
|---|---|
| `legend` | khóa `products.product.option_label` = `{{ name }}: {{ value }}` (ví dụ "Color: Red") |
| radio `value` | `value.id` (id giá trị option, dùng cho `option_values` của Section Rendering API) |
| radio `checked` / `disabled` | `value.selected` / `not value.available` |
| label nút chữ | chữ giá trị |
| label swatch | `--label--swatch`; chữ giá trị ẩn (`visually-hidden`) |
| giá trị hết | thêm `<span class="visually-hidden"> (Sold out)</span>` (khóa `products.product.sold_out`) + class `--sold-out` |
| `data-option-input` | hook JS: `input[data-option-input]` trong `product-form.js` |

Vì sao `fieldset`+`legend`: nhóm radio cần tên nhóm cho trình đọc màn hình (WCAG 1.3.1). "(Sold out)" ẩn vì hết hàng không được chỉ truyền bằng gạch ngang/màu (AC-T01-A1).

## 3. CSS và custom property
| Class | Vai trò |
|---|---|
| `.variant-options__option` | flex wrap, `gap` 12, margin dưới 28 (token `--stf-space-28`) |
| `.variant-options__label` | ô nút min 64×36 (token `--stf-size-64`, `--stf-size-36`) |
| `.variant-options__radio:checked + .variant-options__label` | vòng chọn |
| `.variant-options__radio:focus-visible + …` | focus ring `--stf-border-bold` |
| `--sold-out` | gạch ngang chữ, cursor not-allowed |
| `--swatch` | min-height `--stf-size-24`, nền từ biến inline |
| `@media (forced-colors: active)` | `forced-color-adjust: none` cho swatch; radio chọn dùng `Highlight` |

| Custom property | Đặt ở | Giá trị |
|---|---|---|
| `--stf-variant-options-swatch` | `style` inline của label (tầng 5, chỉ khi swatch màu) | `value.swatch.color` |
| `--stf-variant-options-swatch-image` | như trên (swatch ảnh) | `url(<image_url width 64>)` |

Inline style chỉ khai custom property (CLAUDE §3), `escape` toàn chuỗi.

## 4. Quyết định chính: radio ngoài form + `form=`
**Vấn đề.** PDP tách block chọn biến thể và block nút mua (kế hoạch §3–4); `<input>` ngoài `<form>` thì không gửi theo.
**Giải pháp.** Radio mang `form="{{ form_id }}"`; `product-form.js` xóa trường option khỏi `formdata` để `/cart/add` chỉ nhận `id`, `quantity` (`dropOptionFields`).
**Ưu.** Fieldset đặt ở đâu cũng được; form giữ nguyên là form HTML thật.
**Nhược.** **Bẫy:** `form_id` hoặc `id_prefix` trùng giữa hai instance trên trang (ví dụ hai section cùng sản phẩm) làm radio gắn nhầm form và `label for` trỏ nhầm; snippet không tự kiểm. Biến thể gửi đi (`id` ẩn) chỉ đổi nhờ JS (Section Rendering API); không JS thì Add gửi biến thể mặc định (T01-N2 chỉ chứng minh trường hợp này).
**Cách khác đã cân nhắc.** Đặt fieldset bên trong form như bản quick view cũ: bị loại khi tách block PDP (task T01 LƯU Ý 3). Lý do chọn `form=` thay vì sao chép input ẩn: chưa được ghi nhận riêng.

## 5. Nơi gọi (Grep)
| File | Tham số |
|---|---|
| `sections/quick-view.liquid` | `form_id: 'QuickViewForm-<product.id>'`, `id_prefix: 'QuickView-<product.id>'`, `name_prefix: 'quick-view-option-'` |
| Trang product (17b) | chưa có |

## Câu hỏi mở
- Không JS: chọn option khác rồi Add có thêm đúng biến thể? Chưa xác minh; hỏi chủ dự án nếu AC-B1 cần.
- Vì sao `form=` thay vì cách khác: lý do chưa ghi, hỏi liquid-builder T01.
- Nhãn radio màu cao đúng 24 px (P2, `docs/refactor-backlog.md`).

## Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm một biến thể: HTML quick view 0 `fieldset`.
3. Sản phẩm nhiều option: mỗi option 1 fieldset+legend, mỗi radio có `label for` khớp `id`; 0 id trùng khi dialog mở.
4. Giá trị hết: label có `variant-options__label--sold-out`, chữ ẩn "(Sold out)", radio `disabled`.
5. Quick view: id `QuickView-<id>-<pos>-<i>` và name `quick-view-option-<pos>` giữ nguyên; đổi biến thể, focus quay về đúng radio.
6. Vùng chạm (đo T07): radio màu 64×24, size 64×36 (>= 24×24).

Cập nhật tài liệu này khi: đổi công thức id/name, thêm tham số, 17b gọi snippet, hoặc đổi kiểu swatch.
