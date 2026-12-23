# main-product.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-product.liquid`
Liên quan: [_product-description-liquid.md](_product-description-liquid.md) · [_product-info-liquid.md](_product-info-liquid.md) · [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md) · [main-product-loader-js.md](main-product-loader-js.md) · [main-product-js.md](main-product-js.md) · [_product-media-liquid.md](_product-media-liquid.md) · [product-json.md](product-json.md) · [carousel-liquid.md](carousel-liquid.md) · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-product.md` · spec `docs/specs/pre-order-product.md` (mục 2.1) · báo cáo `docs/reports/main-product.md`

Section của trang sản phẩm (`/products/<handle>`). Viết tay. Nó chọn color scheme, chia bố cục hai cột, và (từ PRD-17b) mang hợp đồng `data-*` cho JS. Cột trái chứa static block `_product-media` (gallery). Cột phải chứa vùng `role="status"`, static block `_product-info` (vendor, title, giá) và `_product-variant-picker` (chọn biến thể). Từ PRD-17c, static block `_product-buy-buttons` (số lượng, Add to cart, ví) nằm ngay dưới picker. Người đọc: Shopify (render theo `templates/product.json`) và merchant (editor).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (lấy `product` + bố cục vùng, kế hoạch §6b) |
| Nơi dùng | `templates/product.json` (id `main`); `enabled_on` chỉ template `product` |
| Mã PRD | PRD-17a (khung, gallery) · PRD-17b (info, picker, loader) |
| JS | Section không có JS riêng; chỉ in thẻ `<script type="module">` của `main-product-loader.js` (503 B gzip lúc tải; 17c: in cho MỌI sản phẩm, không còn điều kiện `has_only_default_variant`). Tổng JS lúc tải product 7.211 / 7.220 B gzip (đo 2026-12-14). Host lười [main-product-js.md](main-product-js.md) 1.003 B gzip. `carousel-slider.js` do snippet `carousel` nạp |
| Ngân sách CSS | 17a: 298 B min / 204 B gzip (`docs/reports/main-product.md`). Sau 17b: chưa đo lại riêng section (thêm `.main-product__info`) |

**PRD-19c (2026-12-22).** Sau static block `buy-buttons` có `{% content_for 'blocks', closest.product: product %}` (không thẻ bọc). Schema `blocks`: `_product-share`, `_product-pickup`, `_product-perks`, `_product-accordion`, `@app` (Theme Store yêu cầu trang sản phẩm nhận app block; chưa có app để thử). Bốn block không nằm trong `presets`, chưa thêm thì trang như cũ. App block chỉ nhận `margin-block-start: var(--stf-space-24)`. Vùng status thêm `data-soldout` (khóa `products.product.sold_out`). Kiểm: thêm, kéo đổi chỗ, xóa 4 block trong editor, trang trả 200 (editor: CHỜ NGƯỜI). Xem [_product-share-liquid.md](_product-share-liquid.md) · [_product-pickup-liquid.md](_product-pickup-liquid.md) · [_product-perks-liquid.md](_product-perks-liquid.md) · [_product-accordion-liquid.md](_product-accordion-liquid.md).

**PRD-19d (2026-12-23).** Schema `blocks` thêm `_product-videos` và `_product-style-with` (đặt trước `@app`), không nằm trong `presets`: chưa thêm thì không hiện. Kiểu lưới thêm `z-index` cho cột thông tin (mục 3.4). Thanh mua dính không khai ở section: block `buy-buttons` gọi [`sticky-buy`](sticky-buy-liquid.md), và section không có setting mới.

**PRD-19, mô tả sản phẩm (2026-12-23).** Thêm static block `_product-description` (`id: 'description'`) giữa `buy-buttons` và `{% content_for 'blocks' %}`; xem mục 3.5.

**PRD-21a (2026-12-23).** Schema `blocks` thêm `custom-liquid` (đặt trước `@app`), không nằm trong `presets` (người dùng "Ok": Theme Store khuyên có Custom Liquid ở nơi hay đặt ứng dụng). CSS thêm một dòng: `.main-product__info` đặt nút chỉnh công khai `--stf-b-custom-liquid-margin-top: var(--stf-space-24)`, để khối này cách khối trên bằng khối ứng dụng. Xem [custom-liquid-liquid.md](custom-liquid-liquid.md).

## 1. Trước khi sửa tay
- Nguồn sự thật: code file này. Không generator.
- `docs/plans/main-product.md` §2 giao cho section "chỗ cho static block 17b/17c": 17b đã thêm `info` và `picker`; 17c đã thêm `buy-buttons`.
- Preset khai 5 static block `media` (`_product-media`), `info` (`_product-info`), `picker` (`_product-variant-picker`), `buy-buttons` (`_product-buy-buttons`), `description` (`_product-description`). Mỗi `id` trong preset phải khớp `id:` ở `content_for 'block'`: đổi một nơi mà quên nơi kia thì block không hiện trong editor.
- **Hợp đồng `data-*` trên `#MainProduct-<section.id>`** (bảng ở mục 3.3) do JS đọc; đổi tên không báo lỗi lúc build, chỉ làm JS không chạy.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Bộ màu của cả section | **`scheme-1`** (mặc định schema); nếu rỗng, Liquid rơi về `scheme-1` | class `color-<scheme>` trên `.main-product`; con cháu đọc `--stf-scheme-*` (nền khung ảnh, chữ nút zoom) | Ngay |
| `media_layout` | Kiểu ảnh sản phẩm ("Product image layout") | select: **`carousel`** (Slideshow) / `grid` (Two-column grid) | class `main-product--grid` trên gốc; truyền vào block `media` | Ngay |

Hai setting. `color_scheme` dùng lại kiểu có sẵn; `media_layout` là setting mới vì không setting toàn cục nào biểu diễn được (kế hoạch `product-page-plus.md` §4). Khóa dịch: `main_product.name`, `main_product.settings.color_scheme.label`, `main_product.settings.media_layout.{label,info,options.carousel,options.grid}`.

## 3. Quyết định
### 3.1 Cột media 47%, khoảng cách 64
- **Vấn đề.** Spec mục 2.1 cho cột media rộng 580 trên khung 1440 trong container; không có breakpoint nào trong kế hoạch ngoài 48em của theme.
- **Giải pháp.** Từ `48em`: `grid-template-columns: 47% minmax(0, 1fr)`, `gap: var(--stf-space-64)`, `align-items: start`. Dưới 48em: một cột (khối thường). Chú thích trong file ghi: gap 64 là token gần nhất với 90 của thiết kế (CM17, chưa có token).
- **Ưu.** Không setting "Product media width" (Biên bản 2026-12-13: cố định 47% theo spec). `minmax(0, 1fr)` để cột phải không đẩy tràn khi có nội dung dài.
- **Nhược.** **Số 47 nằm ở hai nơi**: CSS `.main-product` (đây) và biến Liquid `media_column_percent` trong `blocks/_product-media.liquid` (gợi ý `sizes`). Xem mục 5.
- **Cách khác.** Chưa có phương án nào được ghi nhận riêng (Biên bản chỉ chốt "cố định 47% theo spec, không setting").

### 3.2 Không `{% style %}`
Không có giá trị nào khác nhau giữa các instance (section chỉ có `color_scheme`, đi qua class). Theo CLAUDE §3, không in thẻ `<style>` thừa.

### 3.3 Hai static block, loader, vùng status, SRA (17b)
- **Vấn đề.** Cột phải cần thông tin + chọn biến thể, đổi biến thể không được tải lại trang hay nạp lại gallery, và JS không được nạp lúc tải.
- **Giải pháp** (Biên bản 2026-12-14, "Chốt A"): hai static block riêng tư; section khai hợp đồng cho JS; thẻ loader `type="module"`; host đổi vùng qua SRA `?section_id=`. **17c đổi:** thẻ loader in KHÔNG điều kiện (trước đây `unless product.has_only_default_variant`), vì sản phẩm 1 biến thể cũng có số lượng và nút Add cần host (Biên bản 17c: "loader in cho mọi sản phẩm, +≤ 120 B"; AC-T01-N5 kiểm đúng 1 thẻ cả P-single lẫn P-multi).
- **Ưu.** Ít file; ảnh LCP không bị thay. (Ưu cũ "sản phẩm 1 biến thể không nạp loader" **không còn**.)
- **Nhược.** Mất 1 setting `show_vendor` ở block; SRA trả cả section (40–45 KB raw, 3,7–3,8 KB gzip mỗi lần đổi, báo cáo); `data-*` là hợp đồng ngầm với JS.
- **Cách khác.** B: 5 block (~2,5× file) và thay cả section (LCP, CLS, tải lại): loại theo Biên bản chốt.

Hợp đồng trên `.main-product` (đã Grep khớp code):
| Thuộc tính | Giá trị | Ai đọc |
|---|---|---|
| `data-main-product` | cờ | loader, host |
| `data-section-url` | `{{ product.url }}?section_id={{ section.id }}` | host (thêm `option_values`) |
| `data-product-form-src` | `{{ 'product-form.js' \| asset_url }}` | host (`import`) |
| `data-product-card-src` | `{{ 'product-card.js' \| asset_url }}` (17c) | host (`import` lười trước khi submit; cùng URL với card nên một instance) |
| `data-src` | `{{ 'main-product.js' \| asset_url }}` | loader (`import`) |
| `id` | `MainProduct-{{ section.id }}` | `id_prefix` của picker |

Vùng status: `<p class="visually-hidden" role="status" data-status>` với `data-loading`, `data-error`, `data-adding`, `data-failed` (khóa `products.product.status_loading/_error/_adding/_failed`), và `data-added` (PRD-20b, khóa `product_card.added`, dùng khi thêm xong mà trang ở lại). Nằm trong `.main-product__info` để cùng phạm vi `aria-busy`. Form id `ProductForm-<section.id>`: từ 17c do `snippets/product-form.liquid` (gọi trong `_product-buy-buttons`) render; radio của picker trỏ vào đó bằng thuộc tính `form=`.

### 3.4 Kiểu lưới (PRD-19a)
- **Vấn đề.** Thiết kế video: ảnh sát header và mép trang, 2 cột, cột thông tin giữ trên màn hình khi cuộn.
- **Giải pháp.** `.main-product--grid`: bỏ `max-width`, đệm trên và đệm ngang; `.main-product__info` tự có đệm. Từ 48em cột ảnh 55%, từ 75em 70%, `gap: 0`. Cột thông tin `position: sticky; bottom: 0; align-self: end; min-height: calc(100svh - var(--stf-sh-height, var(--stf-size-56)))`.
- **Ưu.** Cột ngắn dính ngay dưới header; cột cao cuộn theo trang tới khi thấy hết phần cuối.
- **Nhược.** Đọc biến `--stf-sh-height` do header ghi (không có biến thì dùng 56px); % cột lặp ở hai file (mục 5).
- **Cách khác.** `sticky` theo `top` cố định: giấu mất phần cuối của cột cao. 70% ở 768: chỉ chừa khoảng 180px cho form nên dùng 55%. Kiểu Trượt giữ 47% (mục 3.1).

**19d: `z-index: calc(var(--stf-z-raised) + 1)` trên cột thông tin.**
- **Vấn đề.** `position: sticky` tạo ngữ cảnh xếp lớp (`stacking context`: con bên trong không vượt được lớp của cha). Thanh mua dính nằm trong cột này nên các section sau sản phẩm vẽ đè lên nó.
- **Giải pháp.** Nâng cả cột lên trên `--stf-z-raised` một bậc, vì slideshow đứng sau đưa nút điều khiển của nó lên đúng mức `raised`.
- **Ưu.** Một dòng CSS, chỉ ở `.main-product--grid`.
- **Nhược.** Cả cột thông tin nổi trên mọi thứ ở mức `raised` phía sau. **Bỏ dòng này thì chỉ kiểu lưới hỏng**, kiểu Trượt không lộ.

### 3.5 Static block mô tả (PRD-19, F08)
**Vấn đề.** `product.description` chưa được in ở đâu, trong khi Theme Store yêu cầu.

**Giải pháp.** `{%- content_for 'block', type: '_product-description', id: 'description', closest.product: product -%}` ngay sau `buy-buttons`, và một mục `description` trong `presets`. Không thêm type vào mảng `blocks` của schema, không sửa `templates/product.json`.

**Ưu / nhược.** Mọi trang sản phẩm có mô tả ngay; chưa kéo đổi thứ tự được. Bảng lựa chọn ở [_product-description-liquid.md](_product-description-liquid.md) mục 1.

## 4. CSS: nhà của từng quy tắc
| Tầng | Có | Nội dung |
|---|---|---|
| 1 base.css | Chỉ đọc | `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-24/64` |
| 4 `{% stylesheet %}` | Có | `.main-product` (container, padding) + `.main-product__info { min-width: 0 }` (cho cột co lại, hàng ô option xuống dòng không tràn) + `@media (min-width: 48em)` lưới 2 cột; `.main-product--grid` (mục 3.4) và `@media (min-width: 75em)` |
| 5 `{% style %}` | Không | — |

Chú thích "vì sao" nằm trong `{% comment %}` ngay trên thẻ stylesheet (CLAUDE §3, không chú thích trong `{% stylesheet %}`). **Bẫy:** `max-width` đọc `var(--stf-page-width, var(--stf-container-xl))`; setting trang đổi thì cả cột media đổi, `sizes` ở block cũng phải theo (xem mục 5).

## 5. Ràng buộc đổi cùng nhau
| Số | Nơi 1 | Nơi 2 | Nếu chỉ sửa một nơi |
|---|---|---|---|
| **47** (cột media, % từ 48em) | CSS `grid-template-columns: 47% …` ở file này | Liquid `media_column_percent = 47` trong `blocks/_product-media.liquid` (dựng `sizes`) | Không báo lỗi; trình duyệt chọn ảnh sai cỡ (mờ nếu `sizes` nhỏ, tải thừa nếu lớn) |
| **40** (lề mobile = 2 × `--stf-space-20`) | `padding` của `.main-product` (qua `--stf-layout-padding`, file này + base.css) | Liquid `mobile_page_margins_px = 40` trong `blocks/_product-media.liquid` | Như trên, cho màn dưới 48em |
| **55 / 70** (cột ảnh kiểu lưới) | `.main-product--grid` `grid-template-columns` ở file này | `grid_half_sizes`, `grid_full_sizes` trong `blocks/_product-media.liquid` | Ảnh sai cỡ, không báo lỗi |

`sizes` không đọc được biến CSS nên buộc phải lặp số. Đây là P2 code-reviewer (T05/T06), ghi nợ, đã chấp nhận.

## 6. Khả năng truy cập
Section không tạo landmark mới; trang đã có `<main>` từ layout. Nút zoom, thumbnail, dialog do block lo ([_product-media-liquid.md](_product-media-liquid.md) mục 6). Kết quả nghiệm thu: axe 0/0/0/0 ở nghỉ, Tab, dialog mở, 1440 và 375; zoom 400% `scrollWidth` 305 ≤ 320 (T07-A1). NVDA/VoiceOver: **CHỜ NGƯỜI**.

Với 17b: vùng `role="status"` đọc đang tải/lỗi; axe 0 vi phạm ở nghỉ và sau đổi biến thể (T07-A1); NVDA/VoiceOver (AC-T07-A2): **CHỜ NGƯỜI**.

## 7. Hạn chế đã chấp nhận
- Có gallery, info, picker và nút mua (17c). Mở/nợ của 17b (dòng `noscript select` đã xử lý ở 17c, xem [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md)):

| Mục | Trạng thái |
|---|---|
| AC-T01-N2 vế tổ hợp không tồn tại | NỢ KIỂM → mốc template |
| AC-T07-A2 NVDA/VoiceOver | CHỜ NGƯỜI |
| Focus ở radio chưa checked khi request lỗi | P2 → 17c (nằm ở `product-form.js`, còn mở) |
| ~~`noscript select[name=id]` trùng `[name=id]` ẩn khi tắt JS~~ | Đã xử lý ở 17c (N66): select chuyển vào `snippets/product-form.liquid`, đặt sau input ẩn |
| SRA trả cả gallery | P2, giảm ở 17c hoặc mốc template |
| Cột info 649 px ở 1440 (spec 520) → 8 ô/hàng (1165: 7 ô) | ngoài thiết kế |
- Không có thiết kế mobile (Biên bản 2026-12-13, mặc định 3); mobile là một cột, gallery dùng chấm.
- Section dùng `section.settings.color_scheme.id`: nếu merchant xóa scheme đã chọn, `.id` rỗng và Liquid rơi về `scheme-1`.

## 8. Phạm vi ảnh hưởng
Nơi dùng: chỉ `templates/product.json`. Section gọi block `_product-media`, `_product-info`, `_product-variant-picker`, `_product-buy-buttons`; nạp `main-product-loader.js`. 17b cũng sửa `variant-options` (nhánh `pdp`), `quick-view.js`, `quick-view-dialog.liquid` (cùng URL `product-form.js`): cần kiểm lại quick view trên collection. Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; theme dev upload 200 (section mới).
2. `/products/<handle>` 1440: `.main-product` hiện lưới 2 cột, cột 1 = 47% (với `--stf-page-width` mặc định đo `getBoundingClientRect` của `.main-product__media` ≈ 47% bề ngang `.main-product` trừ padding); 375: một cột, không cuộn ngang (`scrollWidth` ≤ 375).
3. Editor: section "Product page" có đúng 1 setting "Color scheme"; static block "Product media" hiện bên trong.
4. Đổi `color_scheme` sang scheme tối: nền khung ảnh và chữ nhãn zoom đổi theo (độ tương phản nút zoom ≥ 3:1).
5. Sửa số 47 hoặc 40: đổi cả hai nơi ở mục 5, tải lại ở 375 và 1440, xem `currentSrc` của ảnh đầu (báo cáo: 1080 ở 375 DPR3, 720 ở 1440).
6. CSS minified ≈ 298 B (số 17a; sau 17b chưa đo lại); vượt thì báo lead.
7. Mọi sản phẩm (kể cả 1 biến thể): `view-source` có đúng 1 `<script …main-product-loader.js type="module">`, và `.main-product` có `data-product-card-src` kết thúc `product-card.js`.
8. Editor: section có 5 static block (Product media, Product info, Variant picker, Buy buttons, Product description); không block nào xóa được.
9. Network lúc tải: không có `main-product.js`/`product-form.js`/`product-card.js`; bấm 1 radio hoặc nút +/− thì mỗi file 1 request, rồi `?variant=<id>` xuất hiện (radio).
10. `media_layout` = Two-column grid, 1440: gốc có `main-product--grid`, mép trái ảnh 1 = 0, cột ảnh 70% (768: 55%); cuộn giữa gallery thì cột thông tin còn trên màn hình. Trả về Slideshow: class mất, cột 47%.
11. Kiểu lưới 1440, thanh mua dính đang hiện, cuộn tới phần gợi ý/slideshow: `elementFromPoint` ở 5 điểm trên thanh đều thuộc thanh.

12. (PRD-21a) Thêm một Custom Liquid có chữ giữa hai accordion: rộng bằng accordion (±1 px), cách trên 24 px; khối để trống in 0 phần tử.

Cập nhật tài liệu này khi: thêm/đổi block static của section, đổi điều kiện in loader, đổi cột media, thêm setting, hoặc tạo `{% style %}`.

## Câu hỏi mở
- Lý do chọn `align-items: start` chưa được ghi nhận (suy ra là để cột trái không kéo giãn); cần hỏi người viết (css-builder T02) nếu quan trọng.
- Cột phải khi 17b/17c vào: có cần `position: sticky` không? Chưa có quyết định.
- Gap 64 (thiết kế 90, CM17) và mobile một cột (Q2): designer xác nhận.
