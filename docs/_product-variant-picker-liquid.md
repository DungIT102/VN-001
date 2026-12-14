# _product-variant-picker.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-variant-picker.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-form-js.md](product-form-js.md) · [_product-info-liquid.md](_product-info-liquid.md) · kế hoạch `docs/plans/product-info.md`

Block riêng tư, viết tay, PRD-17b. Nó dựng bộ chọn biến thể: mỗi option một nhóm radio (do snippet `variant-options` in). **Từ PRD-17c block không còn `<select>` `<noscript>`**: đường không JS (select chọn biến thể) chuyển sang `snippets/product-form.liquid` (tham số `show_variant_fallback`, xem [product-form-liquid.md](product-form-liquid.md)). Chỉ `main-product` gọi nó (static block `picker`). Khi đổi biến thể, `main-product.js` thay cả phần tử `data-product-region="picker"` và đọc `data-variant-id`, `data-featured-media-id` từ nó.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Theme block riêng tư, static `picker` |
| Mã PRD | PRD-17b |
| Setting | 0 (Biên bản: kiểu Block/Dropdown, hide sold out không có trong ảnh) |
| JS | Không trong block; hành vi ở `main-product.js` + `product-form.js` |
| CSS | Không có `{% stylesheet %}` (17c chuyển luật `select` dự phòng sang product-form); ô giá trị nằm ở `variant-options` (tầng 3) |

**Trước khi sửa tay.** Nguồn sự thật là code. Ba tên là hợp đồng: `data-product-region="picker"`, `data-variant-id`, `data-featured-media-id`. Id form `ProductForm-<section.id>` phải khớp form mà `snippets/product-form.liquid` render (`form_id` truyền vào `variant-options`).

## 1. Quyết định
### 1.1 Radio theo `variant-options`; không còn noscript select (đổi ở 17c)
- **Vấn đề.** 17b đặt `<noscript><select name="id" form="ProductForm-…">` trong picker cho khách tắt JS. Khi 17c render form, form có thêm `<input type="hidden" name="id">` (biến thể mặc định) mà trình duyệt gửi theo thứ tự DOM: input ẩn đứng SAU select ở phần tử form nên không JS thì **giỏ nhận biến thể mặc định, không phải biến thể khách chọn** (N66 đo sai ở T01; tasks mục 7, 12-14).
- **Giải pháp.** Chuyển noscript select + nhãn vào `snippets/product-form.liquid`, đặt SAU input ẩn trong form (trường `id` cuối thắng; một module sở hữu trường `id`, CLAUDE §0.5 luật 1/3), tham số `show_variant_fallback` (PDP true, quick view false). Picker chỉ còn radio. CSS `__select`/`__fallback-label` đổi tên theo class mới của product-form.
- **Ưu.** Giỏ không JS đúng biến thể (AC-T01-N2); picker làm một việc; không còn "P2 trùng `[name=id]`" của 17b.
- **Nhược.** Picker và select dự phòng ở hai file khác nhau: sửa cách chọn biến thể phải nhớ cả hai. Mỗi biến thể một `<option>` vẫn tăng HTML sản phẩm 250 biến thể (nay ở product-form).
- **Cách khác.** Không có phương án nào khác được ghi trong Biên bản/tasks (lead sửa theo mục 3 của tasks). Lý do chọn `select` thay vì link `?variant=` chưa được ghi nhận, cần hỏi lead/kiến trúc sư.

### 1.2 Biến thể hết hàng
Ô giá trị hết hàng giữ như quick view: radio `disabled`, gạch ngang, chữ cho trình đọc (mặc định 2 của Biên bản). Viền ô dùng token viền input (≥ 3:1).

## 2. Tham số và giao diện
| Tên | Loại | Ý nghĩa |
|---|---|---|
| `closest.product` | tham số `content_for` | sản phẩm; rơi về `product` toàn cục |
| `data-variant-id` | thuộc tính ra | id biến thể đang chọn (server render) |
| `data-featured-media-id` | thuộc tính ra | id media chính của biến thể; có thể rỗng |
| `data-product-region="picker"` | thuộc tính ra | tên vùng để host thay |
| Tham số gửi `variant-options` | `product`, `form_id`, `id_prefix` (`MainProduct-<section.id>`), `variant: 'pdp'` | |

Khóa dịch: `product_variant_picker.name` (schema). (`products.product.variant_label` và `products.product.sold_out` do noscript select dùng trước đây; nay `snippets/product-form.liquid` dùng.)

## 3. HTML
```
div.product-variant-picker[data-product-region="picker"][data-variant-id][data-featured-media-id]
└─ render 'variant-options'  → fieldset + legend mỗi option, radio[form=ProductForm-…]
```
`fieldset/legend` là ngữ nghĩa nhóm radio; legend đọc dạng "Size: 2XL" (kiểm bằng NVDA còn CHỜ NGƯỜI).

## 4. CSS
| Tầng | Nội dung |
|---|---|
| 3 (`variant-options`) | ô 64×36, swatch ngang, chọn/hết hàng/focus |
| 4 (file này) | Không có (17c đã xóa `__fallback-label`, `__select`; luật tương ứng nay ở `snippets/product-form.liquid`, class `product-form__variant-select`, `product-form__variant-label`) |
| 5 | Không |

## 5. JavaScript
Không có trong block. Hợp đồng và luồng đổi biến thể: [main-product-js.md](main-product-js.md). Radio mang `input[data-option-input]` (do `variant-options` in), `product-form.js` nghe trên chúng.

## 6. Truy cập
Báo cáo: axe 0 vi phạm ở nghỉ và sau đổi (P-ten, P-multi ×8, P-single ×4); vùng chạm ≥ 64×24; viền ô 3,32 / 3,82 (≥ 3:1); reflow ×1,5 ở 320 px không cuộn ngang. Tab và mũi tên trong nhóm radio ĐẠT (T07-A1). NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 7. Hạn chế / nợ
| Mục | Trạng thái |
|---|---|
| AC-T01-N2 vế "tổ hợp không tồn tại" | NỢ KIỂM (cần sản phẩm thiếu 1 tổ hợp trong `qa-products.mjs`) → mốc template |
| AC-T07-A2 NVDA/VoiceOver | CHỜ NGƯỜI |
| Focus ở radio chưa checked khi request lỗi | P2 → 17c (nằm ở `product-form.js`) |
| ~~`noscript select[name=id]` trùng `[name=id]` ẩn~~ | Đã xử lý ở 17c (select chuyển vào product-form, đặt sau input ẩn) |
| Cột info 649 px ở 1440 (spec 520) → 8 ô/hàng; ở 1165 đúng 7 ô | ngoài thiết kế, ghi nhận |
| Sản phẩm 1 biến thể | `variant-options` không in nhóm (P-single: 0 fieldset) |

## 8. Phạm vi ảnh hưởng
Chỉ `main-product`. `variant-options` dùng chung với quick view: nhánh `pdp` mới, nhánh quick view không đổi (code-reviewer xác nhận). Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra
1. `shopify theme check --path .` → 0 error.
2. Sản phẩm nhiều biến thể, JS bật: `fieldset` = số option; trong `[data-product-region="picker"]` 0 `select`, 0 `noscript`.
3. Tắt JS (kiểm ở form, không phải picker): form có 1 `select[name=id]` đứng sau `input[type=hidden][name=id]`; chọn biến thể ≠ mặc định + qty 2 + Add: `/cart.js` có đúng biến thể đó qty 2 (AC-T01-N2).
4. Click và ArrowRight trong nhóm radio: giá đổi, URL có `?variant=<id>`, `document.activeElement` là radio vừa chọn.
5. Sản phẩm 1 biến thể: 0 `fieldset`, và form không có `noscript` select (`show_variant_fallback` bị bỏ qua khi `has_only_default_variant`).

Cập nhật tài liệu này khi: đổi tên `data-*` hợp đồng, đổi id form `ProductForm-<id>`, hoặc xử lý P2 trên.

## Câu hỏi mở
- Lý do chọn `<select>` trong `noscript` (so với phương án khác) chưa được ghi nhận riêng: hỏi lead/kiến trúc sư.
- Margin 28 và min-height 44 của select dự phòng (nay ở product-form): giá trị tự chọn, designer xác nhận.
