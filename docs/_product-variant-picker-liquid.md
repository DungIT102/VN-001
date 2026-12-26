# _product-variant-picker.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-variant-picker.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [main-product-js.md](main-product-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-form-js.md](product-form-js.md) · [_product-info-liquid.md](_product-info-liquid.md) · [size-chart-liquid.md](size-chart-liquid.md) · [product-fit-liquid.md](product-fit-liquid.md) · kế hoạch `docs/plans/product-info.md`, `docs/plans/product-page-plus.md`

Block riêng tư, viết tay, PRD-17b. Nó dựng bộ chọn biến thể: mỗi option một nhóm radio (do snippet `variant-options` in). **Từ PRD-17c block không còn `<select>` `<noscript>`**: đường không JS (select chọn biến thể) chuyển sang `snippets/product-form.liquid` (tham số `show_variant_fallback`, xem [product-form-liquid.md](product-form-liquid.md)). Chỉ `main-product` gọi nó (khối thường `picker` từ PRD-30, trước đó là static). Khi đổi biến thể, `main-product.js` thay cả phần tử `data-product-region="picker"` và đọc `data-variant-id` từ nó. PRD-19b thêm vào block: nút và ngăn "Size chart", Fit guide, dòng Model.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Theme block riêng tư, kéo được (PRD-30; trước là static `picker`) |
| Mã PRD | PRD-17b, PRD-19b |
| Setting | 2: `show_size_chart`, `show_fit_guide` |
| JS | Không trong block; hành vi ở `main-product.js` + `product-form.js`; dialog mở bằng `command` (fallback `overlay-dialog.js`) |
| CSS | Có `{% stylesheet %}` cho nút Size chart và dòng Model (19b); ô giá trị nằm ở `variant-options` |

**Trước khi sửa tay.** Nguồn sự thật là code. Hai tên là hợp đồng: `data-product-region="picker"`, `data-variant-id`. Id form `ProductForm-<section.id>` phải khớp form mà `snippets/product-form.liquid` render (`form_id` truyền vào `variant-options`).

**PRD-30:** khối in dấu `<!-- main-product:picker -->` trước và sau phần tử gốc. Thêm khối hai lần thì [main-product-liquid.md](main-product-liquid.md) mục 3.6 giữ bản đầu theo dấu này; đổi dấu phải đổi cả bốn file.

| Tên cũ | Trạng thái (PRD-19b) |
|---|---|
| thuộc tính "featured media id" trên gốc picker | **Đã gỡ.** Gallery do máy chủ lọc từ 19a. Code viết tay đọc nó sẽ nhận `undefined` mà không báo lỗi |

## 1. Quyết định
### 1.1 Radio theo `variant-options`; không còn noscript select (đổi ở 17c)
- **Vấn đề.** 17b đặt `<noscript><select name="id" form="ProductForm-…">` trong picker cho khách tắt JS. Khi 17c render form, form có thêm `<input type="hidden" name="id">` (biến thể mặc định) mà trình duyệt gửi theo thứ tự DOM: input ẩn đứng SAU select ở phần tử form nên không JS thì **giỏ nhận biến thể mặc định, không phải biến thể khách chọn** (N66 đo sai ở T01; tasks mục 7, 12-14).
- **Giải pháp.** Chuyển noscript select + nhãn vào `snippets/product-form.liquid`, đặt SAU input ẩn trong form (trường `id` cuối thắng; một module sở hữu trường `id`, CLAUDE §0.5 luật 1/3), tham số `show_variant_fallback` (PDP true, quick view false). Picker chỉ còn radio. CSS `__select`/`__fallback-label` đổi tên theo class mới của product-form.
- **Ưu.** Giỏ không JS đúng biến thể (AC-T01-N2); picker làm một việc; không còn "P2 trùng `[name=id]`" của 17b.
- **Nhược.** Picker và select dự phòng ở hai file khác nhau: sửa cách chọn biến thể phải nhớ cả hai. Mỗi biến thể một `<option>` vẫn tăng HTML sản phẩm 250 biến thể (nay ở product-form).
- **Cách khác.** Không có phương án nào khác được ghi trong Biên bản/tasks (lead sửa theo mục 3 của tasks). Lý do chọn `select` thay vì link `?variant=` chưa được ghi nhận, cần hỏi lead/kiến trúc sư.

### 1.2 Biến thể hết hàng
Ô giá trị hết hàng giữ như quick view: radio `disabled`, gạch ngang, chữ cho trình đọc (mặc định 2 của Biên bản). **PRD-19c đã đổi:** ở trang sản phẩm, ô hết hàng bấm được nếu biến thể tồn tại ([variant-options-liquid.md](variant-options-liquid.md) mục 8). Viền ô dùng token viền input (≥ 3:1).

### 1.3 Nút Size chart (PRD-19b)
- **Vấn đề.** Thiết kế đặt nút cuối hàng tên option "Size".
- **Giải pháp.** Block `capture` nút rồi truyền cho `variant-options` qua `size_action`. Không có hàng Size thì block tự in nút dưới các nhóm (`has_size_row`).
- **Ưu.** Snippet chung không biết gì về size chart.
- **Nhược.** **Chỉ nhận ra option tên đúng "Size"** (không phân biệt hoa thường). Tên đã dịch hoặc đặt khác ("Cỡ", "Taille") thì nút nằm dưới các nhóm. Sản phẩm 1 biến thể cũng vậy. Điều kiện này lặp ở hai file (ghi ở `docs/refactor-backlog.md`).

### 1.4 Fit guide và dòng Model (PRD-19b)
Fit guide là snippet ([product-fit-liquid.md](product-fit-liquid.md)). Dòng Model: `model_info` của biến thể, rỗng thì của sản phẩm; in qua khóa `products.product.model_info` ("Model: {{ info }}"). Filter `t` tự escape giá trị, nên không `| escape` thêm. Cả hai nằm trong vùng `picker` nên tự đổi theo biến thể.

## 2. Tham số và giao diện
| Tên | Loại | Ý nghĩa |
|---|---|---|
| `closest.product` | tham số `content_for` | sản phẩm; rơi về `product` toàn cục |
| `data-variant-id` | thuộc tính ra | id biến thể đang chọn (server render) |
| `size_action` | gửi `variant-options` | HTML nút Size chart (rỗng khi không có) |
| `data-product-region="picker"` | thuộc tính ra | tên vùng để host thay |
| Tham số gửi `variant-options` | `product`, `form_id`, `id_prefix` (`MainProduct-<section.id>`), `variant: 'pdp'`, `size_action` | |

Khóa dịch: `product_variant_picker.name` (schema). (`products.product.variant_label` và `products.product.sold_out` do noscript select dùng trước đây; nay `snippets/product-form.liquid` dùng.)

Khóa 19b: `products.product.size_chart`, `products.product.model_info`, và schema `product_variant_picker.settings.show_size_chart|show_fit_guide` (`label`, `info`).

### 2.1 Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `show_size_chart` | Cho hiện nút và ngăn Size chart | **bật** | chỉ hiện khi sản phẩm có Page hợp lệ | Ngay |
| `show_fit_guide` | Cho hiện Fit guide | **bật** | chỉ hiện khi `fit_guide` từ 1 đến 5 | Ngay |

Dòng Model không có setting: có dữ liệu thì hiện.

### 2.2 Metafield cho người vận hành (namespace `custom`)
**Định nghĩa metafield KHÔNG đi theo theme. Cài theme sang store khác phải tạo lại.**

| Key | Gắn vào | Kiểu | Nhập gì | Thiếu dữ liệu |
|---|---|---|---|---|
| `size_chart` | Sản phẩm | Page (`page_reference`) | Chọn Page chứa bảng size | Không nút, không ngăn (cả khi Page rỗng hoặc chưa đăng) |
| `fit_guide` | Sản phẩm | Số nguyên (`number_integer`), min 1, max 5 | 1 = Small, 3 = True to size, 5 = Large; 2 và 4 là mức giữa | Không hiện Fit guide |
| `model_info` | Sản phẩm | Chữ một dòng (`single_line_text_field`) | Ví dụ `173 cm tall / Size S`. **Không gõ "Model:"**, theme tự thêm | Không hiện dòng Model (nếu biến thể cũng trống) |
| `model_info` | Biến thể | Chữ một dòng | Như trên; **được ưu tiên** hơn giá trị sản phẩm | Dùng giá trị của sản phẩm |

Cách làm trong admin (tên menu có thể khác theo phiên bản admin; chưa kiểm lại từng bước):
1. Settings > Custom data > Products > Add definition. Đặt namespace và key đúng như bảng (`custom.size_chart`, …), chọn kiểu. Với `fit_guide` đặt min 1, max 5.
2. Làm thêm định nghĩa `custom.model_info` ở Custom data > Variants.
3. Tạo Page cho bảng size, đăng (published) và có nội dung. Heading trong Page dùng từ `h3` trở xuống ([size-chart-liquid.md](size-chart-liquid.md) mục 2.2).
4. Mở sản phẩm, nhập giá trị ở mục Metafields. Muốn model riêng cho một biến thể thì mở biến thể đó và nhập.

Trên store dev, `tools/qa/prd19-data.mjs` tạo sẵn 4 định nghĩa này cùng dữ liệu thử.

## 3. HTML
```
div.product-variant-picker[data-product-region="picker"][data-variant-id]
├─ render 'variant-options'  → fieldset + legend mỗi option, radio[form=ProductForm-…]
│    └─ button.product-variant-picker__size-chart   (trong fieldset "Size")
├─ button.product-variant-picker__size-chart        (ở đây khi không có hàng Size)
├─ render 'product-fit'
├─ p.product-variant-picker__model.body-xs
└─ render 'size-chart'       → dialog#SizeChart-<section.id>
```
Nút là `<button>` có icon `size-guide` (`aria-hidden`) và chữ; nằm NGOÀI `<legend>` để tên nhóm radio không thành "Size: S Size chart". `fieldset/legend` là ngữ nghĩa nhóm radio; legend đọc dạng "Size: 2XL" (kiểm bằng NVDA còn CHỜ NGƯỜI).

## 4. CSS
| Tầng | Nội dung |
|---|---|
| 3 (`variant-options`) | ô 64×36, swatch ngang, chọn/hết hàng/focus |
| 4 (file này) | `__size-chart` (flex, cao tối thiểu `--stf-size-24`), `__size-chart-label` (gạch chân), `__model` (nghiêng); `:has(> .product-fit, > .product-variant-picker__model)` thêm đệm đáy `--stf-space-24` vì hai phần này không có margin như nhóm option, nút mua sẽ dính sát |
| 5 | Không |

## 5. JavaScript
Không có trong block (dialog mở bằng `command`/`commandfor`). Hợp đồng và luồng đổi biến thể: [main-product-js.md](main-product-js.md). Radio mang `input[data-option-input]` (do `variant-options` in), `product-form.js` nghe trên chúng.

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
Chỉ `main-product`. Gọi `product-fit`, `size-chart`, `icon` (19b). `variant-options` dùng chung với quick view: nhánh `pdp` mới, nhánh quick view không đổi (code-reviewer xác nhận). Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra
1. `shopify theme check --path .` → 0 error.
2. Sản phẩm nhiều biến thể, JS bật: `fieldset` = số option; trong `[data-product-region="picker"]` 0 `select`, 0 `noscript`.
3. Tắt JS (kiểm ở form, không phải picker): form có 1 `select[name=id]` đứng sau `input[type=hidden][name=id]`; chọn biến thể ≠ mặc định + qty 2 + Add: `/cart.js` có đúng biến thể đó qty 2 (AC-T01-N2).
4. Click và ArrowRight trong nhóm radio: giá đổi, URL có `?variant=<id>`, `document.activeElement` là radio vừa chọn.
5. Sản phẩm 1 biến thể: 0 `fieldset`, và form không có `noscript` select (`show_variant_fallback` bị bỏ qua khi `has_only_default_variant`).

6. (19b) Sản phẩm đủ 3 metafield: 1 nút, 1 `.product-fit`, 1 `.product-variant-picker__model`; không metafield: 0/0/0.
7. (19b) Đổi sang biến thể có `model_info` riêng: dòng Model đổi; biến thể không có: về giá trị sản phẩm.
8. (19b) Trình duyệt không hỗ trợ `command` và tắt JS: nút không làm gì (hạn chế đã biết).

Cập nhật tài liệu này khi: đổi tên `data-*` hợp đồng, đổi id form `ProductForm-<id>`, hoặc xử lý P2 trên.

## Câu hỏi mở
- Lý do chọn `<select>` trong `noscript` (so với phương án khác) chưa được ghi nhận riêng: hỏi lead/kiến trúc sư.
- Margin 28 và min-height 44 của select dự phòng (nay ở product-form): giá trị tự chọn, designer xác nhận.
