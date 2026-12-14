# Kế hoạch đã chốt: product-info (PRD-17b: thông tin sản phẩm + chọn biến thể)

Spec: `docs/specs/pre-order-product.md` mục 2.3, 2.4, 5, 9.2, 10 · Kế hoạch cụm: `docs/plans/pre-order-product.md` (hợp đồng cha) · Lộ trình: `docs/tasks/_roadmap.md` dòng 17b + ghi chú Lead 12-12 (b)–(e) · Bản đồ @2577d17.

## 0. Biên bản chốt
- **2026-12-14 người dùng "Chốt A. Có"** = phương án A + 3 mặc định.
- A: hai block tĩnh riêng tư `_product-info` (vendor, title h1, giá, đường kẻ) và `_product-variant-picker` trong cột phải `main-product`; đổi biến thể chỉ thay vùng info + picker (không thay gallery); gallery theo biến thể qua hook công khai `go()` của `carousel-slider`; `?variant=` bằng `history.replaceState`; JS tách theo thời điểm nạp (loader lúc tải ≤ 0,5 KB gzip + host lười cùng `product-form.js`); `<noscript>` `<select name="id">` cho đường không JS; quick view nạp `product-form.js` qua cùng URL `asset_url` (roadmap c).
- Được/mất: A ít file; mất 1 setting, không ẩn riêng giá/title. Loại: B (5 block, ~2,5× file), thay cả section (LCP, CLS), tải lại trang.
- Mặc định người dùng nhận: (1) badge sale, Description, Rating KHÔNG làm ở 17b (badge cần tách logic khỏi `product-card` → FIX riêng nếu muốn); (2) ô giá trị hết hàng giữ như quick view (radio `disabled`, gạch ngang, chữ cho trình đọc); (3) viền ô size dùng token viền input (≥ 3:1), chữ phụ (vendor, nhãn) dùng token chữ phụ của scheme (≥ 4,5:1), không dùng màu ảnh #E6E8EC / #74767A.
- Còn mở (designer, không chặn): mobile (Q2), title ls âm (Q15), focus ring (Q23: mặc định ring 2px màu chữ, offset 2).

## 1. AC của block
- AC-1 Cho trang product, thì cột phải có vendor (khi `show_vendor` bật), title là `h1` duy nhất của trang, giá qua `product-price`, đường kẻ; tắt `show_vendor` thì vendor không render.
- AC-2 Cho sản phẩm nhiều biến thể, khi chọn giá trị bằng chuột hoặc bàn phím (mũi tên trong nhóm radio), thì giá, nhãn giá trị đang chọn, trạng thái ô (hết hàng), slide gallery (featured media của biến thể, nếu có) và URL `?variant=<id>` cập nhật không tải lại trang; đổi nhanh nhiều lần chỉ áp kết quả cuối; focus giữ trên radio vừa chọn.
- AC-3 (không JS) Markup có `<noscript>` chứa `<select name="id" form="ProductForm-<section.id>">` liệt kê mọi biến thể (≤ 250), chọn sẵn biến thể hiện tại, có nhãn. POST thật kiểm ở 17c (khi form có mặt).
- AC-4 (perf) JS lúc tải trên product tăng ≤ 500 B gzip (chỉ loader); `main-product.js` + `product-form.js` KHÔNG nạp khi chưa tương tác với vùng chọn; đổi biến thể: ảnh LCP gallery không bị thay/nạp lại, CLS ≤ 0,01; trang 1 biến thể không nạp loader logic nặng.
- AC-5 (a11y) axe 0 vi phạm ở nghỉ và sau đổi biến thể (1440, 375); `fieldset`/`legend` mỗi option; vùng trạng thái `aria-live` đọc đang tải/lỗi; viền ô ≥ 3:1, chữ phụ ≥ 4,5:1 (đo computed theo công thức); vùng chạm ≥ 24×24; reflow 320 px không cuộn ngang; reduced-motion: cuộn gallery không animate.
- AC-6 (hồi quy) Quick view trên collection: mở, đổi biến thể, Add như trước; trang dùng cả quick view và PDP chỉ tải `product-form.js` một URL (một bản module).
- Issue 5W1H: Ai: khách xem sản phẩm, merchant · Gì: vendor/title/giá + chọn biến thể trên PDP · Ở đâu: `sections/main-product.liquid` · Khi: sau 17a · Vì sao: PDP chưa chọn được biến thể · Thế nào: phương án A.

## 2. File (đường đầy đủ, chủ, tầng)
| File | Mới/sửa | Chủ | Tầng |
|---|---|---|---|
| `blocks/_product-info.liquid` | mới | liquid (markup/schema), css (stylesheet) | 01, 02, 05 |
| `blocks/_product-variant-picker.liquid` | mới | liquid, css | 01, 02, 05 |
| `sections/main-product.liquid` | sửa: cột info + 2 static block, vùng status, thẻ loader, `data-*` hợp đồng | liquid, css | 01, 02, 03 (thẻ script) |
| `snippets/variant-options.liquid` | sửa: tham số kiểu PDP + CSS tầng 3 cho ô 64×36 / swatch ngang | liquid, css | 01, 02 |
| `assets/main-product-loader.js` | mới (lúc tải, defer) | js | 03 |
| `assets/main-product.js` | mới (lười, module) | js | 03 |
| `assets/quick-view.js`, `snippets/quick-view-dialog.liquid` | sửa: import `product-form.js` qua `data-product-form-src` | js / liquid | 03 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa | liquid | 01, 05 |
| `templates/product.qa-<id>.json` | fixture (gitignored) | liquid | 01 |
Không động tới: `assets/product-form.js` (trừ khi hợp đồng thiếu → báo lead), `snippets/product-price.liquid` (dùng như hiện tại), `blocks/_product-media.liquid`, `assets/carousel-slider.js`, file nền tảng.

## 3. Cây block
`main-product` preset `blocks`: `media` (`_product-media`, static, có sẵn) + `info` (`_product-info`, static) + `picker` (`_product-variant-picker`, static). Gọi bằng `content_for 'block', type:, id:, closest.product: product`. Preset không khai lại giá trị default.

## 4. Schema
Dùng lại: `color_scheme` của section; `card_swatch_shape`/`card_swatch_rounded` (hình swatch); preset chữ có sẵn (title = heading, vendor/nhãn = body-xs); `button_input_height` không dùng ở 17b.
Setting mới: `_product-info.show_vendor` (checkbox, default true, nhãn "Show vendor"): vì vendor chung block với title, không ẩn riêng bằng con mắt editor được. Picker: 0 setting (kiểu Block/Dropdown, hide sold out, size chart không có trong ảnh).

## 5. Hợp đồng DOM
- Section gốc: `#MainProduct-{{ section.id }}` có `data-main-product`, `data-section-url="{{ product.url }}?section_id={{ section.id }}"`, `data-product-form-src="{{ 'product-form.js' | asset_url }}"`, `data-src="{{ 'main-product.js' | asset_url }}"`.
- Vùng thay khi đổi biến thể: phần tử mang `data-product-region="info"` / `"picker"` (17c thêm `"buy"`); host thay theo tên vùng từ HTML Section Rendering, không đụng vùng `media`.
- Picker gốc: `data-variant-id`, `data-featured-media-id` (biến thể đang chọn, server render) → host đọc sau khi thay để cập nhật URL và gallery.
- Form id dùng chung: `ProductForm-{{ section.id }}` (radio `form=`, noscript select `form=`; 17c render form với id này). `id_prefix`: `MainProduct-{{ section.id }}`.
- Vùng status: một phần tử `role="status"` visually-hidden trong section, có `data-loading`, `data-error`, `data-adding`, `data-failed` (roadmap d; chuỗi qua `t`).
- Heading: title `h1`; vendor `p`; đường kẻ bằng CSS (không thêm node).

## 6. Hợp đồng CSS
Tầng 4: lưới/cột info → `main-product`; vendor/title/giá/đường kẻ → `_product-info`; khoảng nhóm option → `_product-variant-picker`. Tầng 3: ô 64×36, swatch ngang, chọn/hết hàng/focus → modifier trong `variant-options` (quick view không đổi). Màu chỉ qua biến scheme; không `{% style %}`. Token thiếu (CM17) → token gần nhất, ghi `{% comment %}`.

## 6b. Module và trách nhiệm
| Module | Trách nhiệm | Giao diện |
|---|---|---|
| `main-product-loader.js` | nghe `pointerdown`/`focusin`/`change` một lần trên `[data-main-product]`, `import(data-src)`, phát lại `change` đầu nếu đến trước khi bind | `data-src` |
| `main-product.js` | host PDP: gọi `bindProductForm` (sectionUrl, render vùng, say, opener), cập nhật URL, gọi `go()` của gallery | `data-*` mục 5; nghe `product-form:variant-change` |
| `product-form.js` (có sẵn) | đổi biến thể + submit | `bindProductForm`, `fetchHtml` |
| `carousel-slider.js` (có sẵn) | slide | `go(index)`, `slides[].dataset.mediaId` |

## 7. Hợp đồng JS
Không custom element mới. Mọi listener gỡ qua `AbortController`; editor nạp lại section (`shopify:section:load`) bind lại. Sản phẩm 1 biến thể (không có `data-option-input`) thì loader không làm gì. Ghi chú N62 bản đồ: `product-form.js` đọc `window.productCardQuickAdd` (17c xử lý, 17b không đổi).

## 8–9. Ảnh, ngân sách
JS lúc tải +≤ 500 B gzip (product hiện 6.708 B gzip); `main-product.js` lười ≤ 1,5 KB gzip (ghi riêng). CSS: trần ước tính ~1,8 KB, chốt sau lần đo đầu. DOM: ~40 node + 2 node mỗi giá trị option. CLS đổi biến thể ≤ 0,01.

## 10. Phạm vi ảnh hưởng
`snippets/variant-options.liquid`, `assets/quick-view.js`, `snippets/quick-view-dialog.liquid` → hồi quy quick view trên collection + home (product-card); `impact-map.md` ở C2.

## 11–12. Kiểm thử, rủi ro
Fixture `templates/product.qa-<id>.json` + sản phẩm `qa-products.mjs`; 1440/375; scheme-1/2; 1 biến thể, sale, hết hàng, biến thể không ảnh riêng. Rủi ro: response SRA chứa cả gallery (đo ở T06); `change` đến trước khi bind → loader phát lại.
