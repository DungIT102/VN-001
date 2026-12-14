# _product-variant-picker.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-variant-picker.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-form-js.md](product-form-js.md) · [_product-info-liquid.md](_product-info-liquid.md) · kế hoạch `docs/plans/product-info.md`

Block riêng tư, viết tay, PRD-17b. Nó dựng bộ chọn biến thể: mỗi option một nhóm radio (do snippet `variant-options` in) cộng một `<select>` trong `<noscript>` cho khách tắt JS. Chỉ `main-product` gọi nó (static block `picker`). Khi đổi biến thể, `main-product.js` thay cả phần tử `data-product-region="picker"` và đọc `data-variant-id`, `data-featured-media-id` từ nó.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Theme block riêng tư, static `picker` |
| Mã PRD | PRD-17b |
| Setting | 0 (Biên bản: kiểu Block/Dropdown, hide sold out không có trong ảnh) |
| JS | Không trong block; hành vi ở `main-product.js` + `product-form.js` |
| CSS | Chỉ cho `<select>` dự phòng; ô giá trị nằm ở `variant-options` (tầng 3) |

**Trước khi sửa tay.** Nguồn sự thật là code. Ba tên là hợp đồng: `data-product-region="picker"`, `data-variant-id`, `data-featured-media-id`. Id form `ProductForm-<section.id>` phải khớp form mà 17c sẽ render.

## 1. Quyết định
### 1.1 Radio theo `variant-options` + `<noscript>` select
- **Vấn đề.** Khách không JS vẫn phải chọn được biến thể; radio một mình không đủ vì mỗi radio chỉ đặt một option.
- **Giải pháp.** `render 'variant-options'` với `variant: 'pdp'`, `form_id`, `id_prefix`. Kèm `<noscript>` chứa `<select name="id" form="ProductForm-<section.id>">` liệt kê tối đa 250 biến thể (`limit: 250`, giới hạn của Shopify), chọn sẵn biến thể hiện tại, có `<label>`, hết hàng thêm chữ "(Sold out)". Chỉ in khi sản phẩm có > 1 biến thể.
- **Ưu.** Đường không JS đúng ngữ nghĩa; `select` nằm trong `noscript` nên không tốn DOM khi JS bật.
- **Nhược.** (1) **Khi JS tắt, `select[name=id]` trùng `[name=id]` ẩn trong form** (P2, dời 17c). (2) POST thật chưa kiểm vì form chỉ có ở 17c (AC-3). (3) Mỗi biến thể một `<option>` tăng HTML ở sản phẩm 250 biến thể (báo cáo kiểm P-260: số option = min(biến thể, 250)).
- **Cách khác.** Chưa có phương án nào được ghi nhận riêng trong Biên bản chốt cho `noscript`; lý do chọn `select` thay vì link `?variant=` chưa được ghi nhận, cần hỏi lead/kiến trúc sư.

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

Khóa dịch: `product_variant_picker.name` (schema), `products.product.variant_label`, `products.product.sold_out`.

## 3. HTML
```
div.product-variant-picker[data-product-region="picker"][data-variant-id][data-featured-media-id]
├─ render 'variant-options'  → fieldset + legend mỗi option, radio
└─ noscript > div.product-variant-picker__fallback
     ├─ label[for=…-variant-select]
     └─ select[name=id][form=ProductForm-…]
```
`fieldset/legend` là ngữ nghĩa nhóm radio; legend đọc dạng "Size: 2XL" (kiểm bằng NVDA còn CHỜ NGƯỜI).

## 4. CSS
| Tầng | Nội dung |
|---|---|
| 3 (`variant-options`) | ô 64×36, swatch ngang, chọn/hết hàng/focus |
| 4 (file này) | `__fallback-label`, `__select`: nhãn chữ phụ hoa, `select` min-height 44, margin dưới 28 khớp khoảng nhóm option |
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
| `noscript select[name=id]` trùng `[name=id]` ẩn | P2 → 17c |
| Cột info 649 px ở 1440 (spec 520) → 8 ô/hàng; ở 1165 đúng 7 ô | ngoài thiết kế, ghi nhận |
| Sản phẩm 1 biến thể | `variant-options` không in nhóm (P-single: 0 fieldset) |

## 8. Phạm vi ảnh hưởng
Chỉ `main-product`. `variant-options` dùng chung với quick view: nhánh `pdp` mới, nhánh quick view không đổi (code-reviewer xác nhận). Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra
1. `shopify theme check --path .` → 0 error.
2. Sản phẩm nhiều biến thể, JS bật: `fieldset` = số option; `select[name=id]` trong `noscript` không hiện.
3. Tắt JS: chỉ còn 1 `select`, số `option` = min(biến thể, 250), đúng 1 `option` có `selected`.
4. Click và ArrowRight trong nhóm radio: giá đổi, URL có `?variant=<id>`, `document.activeElement` là radio vừa chọn.
5. Sản phẩm 1 biến thể: 0 `fieldset`, 0 `noscript select`.

Cập nhật tài liệu này khi: đổi tên `data-*` hợp đồng, 17c thêm form `ProductForm-<id>`, hoặc xử lý P2 trên.

## Câu hỏi mở
- Lý do chọn `<select>` trong `noscript` (so với phương án khác) chưa được ghi nhận riêng: hỏi lead/kiến trúc sư.
- Margin 28 và min-height 44 của `select`: giá trị tự chọn, designer xác nhận.
