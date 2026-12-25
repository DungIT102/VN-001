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
| `variant` | string | không | trống | **PRD-17b (2026-12-14).** `'pdp'` trên trang sản phẩm: thêm modifier `variant-options__option--pdp` và bọc giá trị đang chọn trong `<span class="variant-options__legend-value">`. Bỏ trống (quick view) thì markup và CSS không đổi. Giá trị khác `'pdp'` bị bỏ qua, không báo lỗi |
| `size_action` | string (HTML, dùng `capture`) | không | trống | **PRD-19b.** In ngay sau `<legend>` của option tên "size" (không phân biệt hoa thường). Trống thì markup không đổi |

Đầu ra: 0 phần tử nếu sản phẩm một biến thể (`has_only_default_variant` hoặc `variants.size == 1` thì `options_to_print | slice: 0, 0`); ngược lại mỗi option một fieldset.

## 2. Cấu trúc HTML và bảng tra
```
fieldset.variant-options__option
  legend.variant-options__legend.body-xs   "Tên: giá trị đang chọn"
  [size_action]                                (chỉ fieldset của option "Size")
  span.variant-options__choice                 (một cái cho mỗi giá trị, PRD-20d)
    input.variant-options__radio.visually-hidden[type=radio][form][data-option-input]
    label.variant-options__label.body-sm[for]
```
| Thành phần | Chi tiết |
|---|---|
| `legend` (quick view) | khóa `products.product.option_label` = `{{ name }}: {{ value }}` (ví dụ "Color: Red"); **không đổi ở 17b** |
| `legend` (`variant: 'pdp'`, 17b T05) | khóa `products.product.option_name_label` = `{{ name }}:`, một dấu cách, rồi `<span class="variant-options__legend-value">` chứa `option.selected_value \| escape`. Tách span để tô màu giá trị khác tên option |
| radio `value` | `value.id` (id giá trị option, dùng cho `option_values` của Section Rendering API) |
| radio `checked` / `disabled` | `value.selected` / quick view: `not value.available`; `pdp` (19c, mục 8): `not value.available` VÀ `value.variant` rỗng |
| label nút chữ | chữ giá trị |
| label swatch | `--label--swatch`; chữ giá trị ẩn (`visually-hidden`) |
| giá trị hết | thêm `<span class="visually-hidden"> (Sold out)</span>` (khóa `products.product.sold_out`) + class `--sold-out` |
| `data-option-input` | hook JS: `input[data-option-input]` trong `product-form.js` |

Vì sao `fieldset`+`legend`: nhóm radio cần tên nhóm cho trình đọc màn hình (WCAG 1.3.1). "(Sold out)" ẩn vì hết hàng không được chỉ truyền bằng gạch ngang/màu (AC-T01-A1).

## 3. CSS và custom property
| Class | Vai trò |
|---|---|
| `.variant-options__option` | flex wrap, `gap` 12, margin dưới 28 (token `--stf-space-28`) |
| `.variant-options__option > button` (19b) | nút `size_action`: `position: absolute` ở cuối hàng legend |
| `.variant-options__option:has(> button)` (19b) | đặt `--stf-variant-options-legend-share: 60%`; legend dài xuống dòng trước khi đụng nút |
| `.variant-options__choice` (20d) | `position: relative`, `display: flex`, `min-width: 0`: giữ radio ẩn nằm trên đúng nhãn của nó; giá trị dài vẫn co và xuống dòng (mục 9) |
| `.variant-options__radio` (20d) | `width`, `height` 100% (đè 1px của `.visually-hidden`), `scroll-margin` 8 (token `--stf-space-8`) (mục 9) |
| `.variant-options__label` | ô nút min 64×36 (token `--stf-size-64`, `--stf-size-36`) |
| `.variant-options__radio:checked + .variant-options__label` | vòng chọn |
| `.variant-options__radio:focus-visible + …` | focus ring `--stf-border-bold` |
| `--sold-out` | gạch ngang chữ, cursor not-allowed; 19c: ở `pdp`, ô còn bấm được dùng viền ô thường và `cursor: pointer` |
| `--swatch` | min-height `--stf-size-24`, nền từ biến inline |
| `.variant-options__option--pdp …` (17b) | Trang sản phẩm và, từ PRD-20d, bảng sửa dòng giỏ. Legend `letter-spacing: var(--stf-ls-wider-10)`; `.variant-options__legend-value` và nhãn đang chọn dùng `--stf-scheme-text`, nhãn còn lại `--stf-scheme-text-secondary`; swatch `border-radius: var(--stf-card-swatch-radius)`. Kích thước ô (64×36, swatch 64×24) KHÔNG đổi ở nhánh pdp: vẫn là min-size gốc của `.variant-options__label` và `--swatch` |
| `@media (forced-colors: active)` | `forced-color-adjust: none` cho swatch; radio chọn dùng `Highlight`; 20d: `:checked:focus-visible` đưa `outline` ra ngoài nhãn để ô đang focus nhìn khác ô chỉ được chọn (mục 9) |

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
| `blocks/_product-variant-picker.liquid` (PRD-17b, Grep 2026-12-14) | truyền `variant: 'pdp'`, `size_action` (19b) |
| `sections/cart-line-edit.liquid` (PRD-20d, Grep 2026-12-25) | `variant: 'pdp'`, không truyền `size_action`; xem [cart-line-edit-liquid.md](cart-line-edit-liquid.md) |
| `sections/qa-product-info-qv.liquid` | fixture QA gitignored, không tính |

## 6. PRD-17b (2026-12-14): nhánh `pdp`
- **Vấn đề.** Trang sản phẩm cần giá trị đang chọn màu chính, tên option màu phụ; legend quick view là MỘT chuỗi dịch (`option_label`) nên không tô riêng được.
- **Giải pháp.** Thêm tham số `variant`. Nhánh `pdp` dùng khóa mới `option_name_label` (`{{ name }}:`) + span giá trị; nhánh mặc định giữ `option_label`. Luật màu nằm sau modifier `--pdp` để quick view không đổi (code-reviewer xác nhận, `docs/reports/product-info.md` AC-6).
- **Ưu.** Một snippet cho hai nơi; quick view không hồi quy; chuỗi vẫn qua `t`.
- **Nhược.** **Bẫy:** span giá trị nằm NGOÀI chuỗi dịch, nên ngôn ngữ cần đảo thứ tự "giá trị trước tên" không làm được (chỉ có `en.default.json`; locale khác chưa xác minh). Giá trị phải `escape` tay vì không đi qua filter `t`.
- **Cách khác đã cân nhắc.** Tô cả chuỗi `option_label`: không tách được màu. Vì sao khóa mới thay vì `t` với `_html`: lý do chưa được ghi nhận, hỏi liquid-builder T05.
- Sau khi đổi biến thể, `product-form.js` thay `[data-product-region="picker"]` bằng markup server, nên legend và span luôn do server vẽ lại.

## 7. PRD-19b (2026-12-22): `size_action`
- **Vấn đề.** Nút "Size chart" phải nằm cùng hàng với tên option Size, mà hàng đó do snippet này in.
- **Giải pháp.** Nhận HTML qua `size_action`, in SAU `</legend>` (đặt trong legend thì tên nhóm radio dính chữ nút). Luật đặt vị trí nằm ở đây vì snippet là chủ của chỗ in. Positioned box trong fieldset bắt đầu dưới legend, nên nút được nâng lên bằng `inset-block-end: calc(100% + var(--stf-space-8))`.
- **Ưu.** Quick view không truyền nên không đổi; snippet không biết nội dung nút.
- **Nhược.** **Bẫy:** selector `> button` bắt mọi `button` là con trực tiếp của fieldset; sau này in thêm nút khác ở đây là nó bị kéo lên hàng legend. Chỉ nhận tên option "size": tên đã dịch thì không in, người gọi phải tự in nút (picker đang làm vậy).
- **Cách khác đã cân nhắc.** Để snippet tự in `size_action` sau các nhóm khi chưa in được (gỡ điều kiện lặp ở người gọi): chưa làm, ghi ở `docs/refactor-backlog.md`.

## 8. PRD-19c (2026-12-22): size hết hàng bấm được ở `pdp`
- **Vấn đề.** Ô hết hàng bị `disabled` thì khách không chọn được để dùng "Notify me".
- **Giải pháp.** `is_disabled` theo `value.available`; riêng `variant == 'pdp'` và `value.variant` có (tổ hợp tồn tại với các option đang chọn) thì bỏ `disabled`. Class `--sold-out` và chữ "(Sold out)" giữ nguyên. Tham số `variant` vì thế đổi cả hành vi, không chỉ kiểu dáng.
- **Vì sao cần cả hai điều kiện.** `value.available` xét từ trên xuống (một màu "còn hàng" khi còn ở bất kỳ size nào). Chỉ xét `value.variant` sẽ khóa màu còn hàng ở size khác.
- **Ưu.** Không lặp `product.variants` (trần 250); quick view không đổi.
- **Nhược.** Ô hết hàng nay là control hoạt động nên phải đạt tương phản như ô thường. `:where(:enabled)` giữ đặc hiệu thấp để luật `:checked` vẫn thắng.
- **Quyết định của lead.** Size hết hàng vẫn gạch dù video không gạch; `show_notify` tắt vẫn chọn được.

## 9. PRD-20d (2026-12-25): viền focus không bị cắt ở chữ 200 %
- **Vấn đề.** Radio ẩn chỉ 1×1 px và neo theo cả fieldset. Khi bấm phím mũi tên, trình duyệt cuộn cho thấy đúng 1 px đó, không phải nhãn, nên viền focus của nhãn có thể nằm ngoài khung nhìn (WCAG 2.4.7).
- **Giải pháp.** Ba phần đi cùng nhau: bọc radio và nhãn trong `span.variant-options__choice`; cho radio rộng, cao bằng nhãn; thêm `scroll-margin` 8 để chừa chỗ cho viền (2 khoảng hở + 2 nét). `clip-path` của `.visually-hidden` vẫn giấu radio và để cú bấm rơi vào nhãn.
- **Vì sao chỉ bọc `span` là chưa đủ.** Radio 1 px vẫn làm trình duyệt cuộn thiếu: HTML tĩnh ở 375 px, số lần viền bị cắt trên 24 còn 3 ở Chromium và 17 ở WebKit.

Số lần viền bị cắt ở chữ 200 %:

| Phép đo (2026-12-25) | Bản cũ | Bản mới |
|---|---|---|
| HTML tĩnh, Chromium | 76/192 | 0/192 |
| HTML tĩnh, Firefox | 74/192 | 2/192 |
| HTML tĩnh, WebKit | 64/192 | 38/192 |
| Trang thật, Chromium: trang sản phẩm, xem nhanh, bảng sửa | 7/20, 15/20, 11/18 | 0 ở cả ba |

- **Ưu.** Không thêm JS. Bố cục lệch 0 px (18 ca, Chromium, ba nơi); đổi biến thể vẫn đúng; axe 0.
- **Nhược.** Thêm một phần tử cho mỗi giá trị và 202 B CSS. Khối CSS nay 3.530 B min, 870 B gzip (`tools/qa/css-size.cjs`).
- **Giới hạn WebKit.** WebKit không cuộn khi nhãn đã lộ một phần, CSS không sửa hết được. Trên trang sản phẩm thật (375 px, chữ 200 %) còn 2/20 lần viền bị header che một phần.
- **Cách khác đã cân nhắc.** Gọi `scrollIntoView` bằng JS khi radio nhận focus: lead chọn ghi nợ (`docs/refactor-backlog.md`) thay vì thêm JS, vì viền còn thấy một phần và WCAG 2.4.11 chỉ cấm che hết.
- **`forced-colors`.** Luật `:checked` kéo `outline` vào trong nhãn và thắng luật focus chung, nên ô đang focus trông như ô chỉ được chọn. Luật `:checked:focus-visible + .variant-options__label` đưa `outline` ra ngoài; viền `Highlight` vẫn báo ô đang chọn. Trang thật, Chromium: hai trạng thái nhìn khác nhau.
- **Bẫy.** Radio và nhãn phải là hai phần tử liền nhau trong cùng `span`, vì mọi luật trạng thái dùng dấu `+`. Bỏ `position: relative` của `span` thì radio lại to bằng cả fieldset.

## Câu hỏi mở
- Không JS: chọn option khác rồi Add có thêm đúng biến thể? Chưa xác minh; hỏi chủ dự án nếu AC-B1 cần.
- Vì sao `form=` thay vì cách khác: lý do chưa ghi, hỏi liquid-builder T01.
- Nhãn radio màu cao đúng 24 px (P2, `docs/refactor-backlog.md`).
- 17b: thứ tự "tên: giá trị" cố định trong markup (mục 6). Cần chủ dự án xác nhận có cần locale đảo thứ tự không.

## Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm một biến thể: HTML quick view 0 `fieldset`.
3. Sản phẩm nhiều option: mỗi option 1 fieldset+legend, mỗi radio có `label for` khớp `id`; 0 id trùng khi dialog mở.
4. Giá trị hết: label có `variant-options__label--sold-out`, chữ ẩn "(Sold out)". Quick view: radio `disabled`. PDP (19c): `disabled` chỉ khi không có biến thể với lựa chọn hiện tại.
5. Quick view: id `QuickView-<id>-<pos>-<i>` và name `quick-view-option-<pos>` giữ nguyên; đổi biến thể, focus quay về đúng radio.
6. (17b) PDP: mỗi fieldset có `--pdp` và đúng 1 `.variant-options__legend-value`; quick view: 0 phần tử `--pdp`, legend vẫn "Color: Red".
7. Vùng chạm (đo T07): radio màu 64×24, size 64×36 (>= 24×24).

8. (19b) Quick view: 0 `button` trong `fieldset`. PDP có Size chart: đúng 1 nút, cùng hàng legend "Size", mép phải trùng mép fieldset ±1px; tên option 30 ký tự không đè nút.
9. (20d) Từ `tools/`: `node qa/variant-options-focus.cjs z1` (bố cục lệch 0 px), `z2` (focus ở chữ 200 %: 0 lần bị cắt trên Chromium), `z3`, `z4` cho cả ba nơi (`--place pdp,qv,line`).

Cập nhật tài liệu này khi: đổi công thức id/name, thêm tham số, hoặc đổi kiểu swatch hoặc nhánh `pdp` (17b đã gọi snippet, 2026-12-14).
