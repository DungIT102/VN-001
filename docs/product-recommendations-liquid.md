# product-recommendations.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/product-recommendations.liquid`
Liên quan: [product-recommendations-js.md](product-recommendations-js.md) · [product-card-liquid.md](product-card-liquid.md) · [product-card-js.md](product-card-js.md) · [main-product-liquid.md](main-product-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [product-json.md](product-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-recommendations.md` · tasks `docs/tasks/product-recommendations.md` · báo cáo `docs/reports/product-recommendations.md` · spec `docs/specs/pre-order-product.md` §2.6, §9.3

Section "Related products" dưới trang sản phẩm (PRD-17d, P09/P10). Viết tay. Lúc tải trang nó chỉ là một khung rỗng có chỗ giữ sẵn. Khi khách cuộn gần tới, [product-recommendations-js.md](product-recommendations-js.md) gọi Product Recommendations API của Shopify, API trả lại chính section này đã render sẵn (tiêu đề + lưới thẻ), JS thay ruột khung bằng nó. Người đọc file: Shopify (render hai lần: lúc tải và trong phản hồi API), JS (đọc `data-url`, `data-product-card-src`).

## 0. Tóm tắt

| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (`enabled_on` chỉ template `product`); tiêu đề là block TĨNH `header` + `header-text` dùng lại |
| Nơi dùng | `templates/product.json`, khóa `recommendations`, sau `main` |
| Mã PRD | PRD-17d |
| JS | Có: `assets/product-recommendations.js` (nạp bằng `<script type="module">` ngay trong section) |
| Ngân sách | CSS section 1.023 / 1.050 B min; JS file 656 / 660 B gz; JS lúc tải product 7.867 / 7.870 B gz (số đo: `docs/reports/product-recommendations.md`) |
| Trách nhiệm duy nhất | Khung section + render lưới thẻ khi có `recommendations`; không chứa hành vi |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator.
- **Chú thích đầu stylesheet nằm ở `{% comment %}` TRÊN thẻ `{% stylesheet %}`** (CLAUDE §3, không chú thích trong stylesheet). Sửa luật thì sửa cả chú thích.
- **Lệch với kế hoạch:** `docs/plans/product-recommendations.md` §5 vẫn mô tả gốc có `hidden`. Code thật KHÔNG có `hidden` (Biên bản 12-15, FIX-01). Tin code.
- Hai giá trị mặc định phải đi đôi: `pr_default_desktop = 4`, `pr_default_mobile = '1'` trong `{% liquid %}` cuối file, mặc định schema (`default: 4`, `"1"`) và dự phòng `var(--stf-pr-cols-desktop, 4)` / `var(--stf-pr-rows-mobile, 4)` trong CSS. Đổi một chỗ mà không đổi các chỗ kia thì giữ chỗ lệch mà không báo lỗi.

## 1. Vì sao chọn đơn vị này và cách nạp (quyết định lớn)

### 1.1 Gọi Recommendations API khi sắp tới màn hình (Biên bản 2026-12-14, "Chốt A")
- **Vấn đề:** gợi ý của Shopify (thuật toán + chỉnh tay bằng Search & Discovery) chỉ có qua `recommendations` của API; trang tải thường không có (`recommendations.performed?` sai). Nếu render thẻ ngay thì không có gợi ý thật.
- **Giải pháp:** gốc có `data-url` = `routes.product_recommendations_url` + `?product_id=…&limit=…&section_id=…&intent=related`. Phản hồi API render lại cùng section, lần này `recommendations.performed?` đúng và có `recommendations.products_count > 0` nên in header + `<ul class="product-recommendations__grid" role="list">`.
- **Ưu:** gợi ý thật của Shopify; JS lúc tải chỉ cộng khoảng 0,5 KB; thẻ nằm dưới màn hình đầu nên không ảnh hưởng LCP.
- **Nhược:** thêm một file JS; trần JS lúc tải product phải nâng (xem mục 7); thẻ hiện trễ một nhịp so với trang.
- **Cách khác đã cân nhắc** (Biên bản chốt):

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **A. API + JS nhỏ (chọn)** | Gợi ý thật; JS lúc tải +≈0,5 KB; CLS 0 | 1 file JS mới; nâng trần JS; thẻ trễ một nhịp | Có (người dùng chấp nhận) |
| B. Liquid lấy `product.collections.first` | Không fetch | JS lúc tải +2,9 KB (vì `<script>` product-card.js phải nạp lúc tải); mất gợi ý Shopify | Không |
| C. IntersectionObserver trong `main-product-loader.js` | Không file mới | Phạm §0.5-1 (một file hai việc) | Không |
| D. Tách loader + module lười | — | Thêm request, không lợi | Không |

### 1.2 Giữ chỗ trước khi nạp: gốc KHÔNG `hidden` (FIX-01, Biên bản 12-15)
- **Vấn đề:** ban đầu gốc có `hidden`, chèn thẻ khi cuộn. Đo T06-P2: ở 1440, nếu khách cuộn thẳng xuống đáy trước khi chèn thì footer dịch xuống 0,347; Lighthouse desktop 0,022. Lần sửa một hàng vẫn trượt ở 375: footer 0,578 / 0,917 vì mobile 1 cột × 4 sản phẩm cao hơn một hàng.
- **Giải pháp:** gốc luôn hiện từ lúc tải. Khi chưa có `ul`, một `::after` giữ chỗ bằng đúng `ceil(products_to_show / cột)` hàng thẻ. JS chỉ đặt `hidden` khi phản hồi không có lưới hoặc khi lỗi không phải abort.
- **Cách tính (trong `{% liquid %}` cuối file):** Liquid chia số nguyên bỏ phần thập phân, nên `ceil(a/b)` viết là `(a + b - 1) / b`: `pr_rows_desktop = pr_limit | plus: pr_cols_desktop | minus: 1 | divided_by: pr_cols_desktop`. Ví dụ 4 sản phẩm / 1 cột mobile: `(4 + 1 - 1) / 1 = 4` hàng; 10 sản phẩm / 3 cột: `(10 + 3 - 1) / 3 = 4`.
- **Ưu:** CLS của section ≈ 0; không thêm setting hay request; đo cls.cjs ở fixture 1440/375 × 2 sản phẩm = 0, Lighthouse desktop qa-no-media shift footer 0.
- **Nhược:** (a) API trả ít hơn `limit` thì vùng co lại (P2); (b) API rỗng hoặc lỗi thì vùng giữ chỗ biến mất, trang co lại (hiếm; người dùng chấp nhận); (c) `card_image_ratio = adapt` cho `--stf-card-image-aspect-ratio: auto`, ảnh giữ chỗ cao 0 (P2); (d) tiêu đề thẻ nhiều dòng, vendor, rating làm thẻ thật cao hơn giữ chỗ (P2); (e) 375 một cột nhiều hàng tạo khoảng trống cao cỡ N thẻ tới khi nạp; (f) chiều cao phần chữ thẻ 72px là số đo trên fixture, không có token riêng.
- **Cách khác đã cân nhắc:** giữ chỗ MỘT hàng (đã áp rồi bỏ vì trượt ở 375); nạp sớm không chờ cuộn (loại: kéo request về đường LCP, xem [product-recommendations-js.md](product-recommendations-js.md) mục 2). Bảng Được/Mất cho hai phương án giữ chỗ chưa được ghi riêng trong Biên bản ngoài dòng 12-15; lý do chọn "đủ số hàng" là số đo trượt ở 375.

### 1.3 Không JS thì ẩn vùng (FIX-01 Câu 5 = D)
- **Vấn đề:** không JS thì không fetch, vùng giữ chỗ trống còn mãi.
- **Giải pháp:** `@media (scripting: none) { .product-recommendations:not(:has(ul)) { display: none; } }`, khoảng 60 B.
- **Nhược:** không phủ trường hợp module lỗi (JS bật nhưng không chạy): vùng trống còn.
- **Cách khác (Biên bản, người dùng "ok" D):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A. Chấp nhận | 0 byte | khoảng trống ~1 hàng khi không JS | Có (phương án nền) |
| B. `<noscript><style>` theo id instance | no-JS sạch | luật style trong Liquid (§0.5-2); ~80 B HTML/instance; không phủ module lỗi | Một phần |
| C. Class `js` trên `<html>` | phủ no-JS | sửa `layout/theme.liquid` (mọi trang) | Không |
| **D. `@media (scripting: none)` (chọn)** | CSS thuần, 1 file, đúng §0.5-2 | ~60 B vào styles.css mọi trang; không phủ module lỗi | Có |

## 2. Setting và tham số

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Màu nền/chữ của section | scheme có sẵn, **scheme-1** | class `color-<scheme>` trên gốc; rỗng thì dự phòng `scheme-1` | Ngay |
| `products_to_show` | Số gợi ý | 2 đến 10 bước 1, **4** | `limit` trong `data-url` (API tối đa 10) và số hàng giữ chỗ | Ngay |
| `columns_desktop` | Số cột từ 48em | 2 đến 5 bước 1, **4** | `--stf-pr-cols-desktop`, `sizes` ảnh, số hàng giữ chỗ | Ngay |
| `columns_mobile` | Số cột dưới 48em | `"1"` hoặc `"2"`, **`"1"`** | `--stf-pr-cols-mobile`, `sizes`, số hàng giữ chỗ | Ngay |

- Nhãn `columns_desktop/columns_mobile` dùng lại khóa `t:main_collection.settings.columns_*` (không nhân đôi chuỗi). Khóa riêng: `product_recommendations.name`, `.settings.color_scheme.label`, `.settings.products_to_show.label/info` trong `locales/en.default.schema.json`.
- Đã BỎ có chủ đích (Biên bản 12-14): "Stack products", "Show view all button", "Custom CSS", chọn intent. Giao diện thẻ do setting `card_*` toàn cục; nút "xem tất cả" dùng nút của block header (mặc định tắt: `show_buttons: false` trong preset và `templates/product.json`).
- **Tại sao có setting cấp section** (CLAUDE §0.2): số sản phẩm và số cột khác nhau theo cửa hàng; setting toàn cục không biểu diễn được. Chỉ `products_to_show` là mới; hai cột tái dùng nhãn.
- Preset: `header` tĩnh (`show_buttons: false`) chứa `header_text` tĩnh (`heading` "Related products", `subheading` "", `description` ""). Mặc định của `header-text` là chữ mẫu nên preset phải ghi đè.

## 3. Cấu trúc HTML
```
<section class="product-recommendations color-scheme-1" id="ProductRecommendations-{id}"
         data-product-recommendations data-url="…" data-product-card-src="…/product-card.js">
  (sau khi có gợi ý:)
  {% content_for 'block', type: 'header', id: 'header' %}      ← <h2> trong header-text
  <ul class="product-recommendations__grid" role="list">
    <li class="product-recommendations__item"> {% render 'product-card' %} </li> × N
  </ul>
</section>
<script type="module" src="…/product-recommendations.js"></script>
```
| Lựa chọn | Lý do |
|---|---|
| `<section>` không `aria-label` | Người dùng "ok" 12-14: bỏ `aria-label`; `header-text` không in `id` nên `aria-labelledby` không làm được (file ngoài phạm vi). Section không tên thì không thành landmark `region`; heading h2 làm đường dẫn cho trình đọc. Landmark có tên hay không: Câu hỏi 1 trong tasks, mặc định bỏ |
| `<ul role="list">` | Danh sách thẻ; `role="list"` viết tường minh trong code. Lý do chưa được ghi nhận, cần hỏi liquid-builder |
| id gốc `ProductRecommendations-{{ section.id }}` | JS tìm phần tử cùng id trong phản hồi API (`doc.getElementById(root.id)`) |
| `<script type="module">` ngoài `<section>` | Trình duyệt tải một lần dù có n instance |
| Thẻ: `loading: 'lazy'`, không `fetchpriority`, `id_prefix: section.id` | Không phải LCP; `id_prefix` tránh trùng id giữa các thẻ/section |
| `sizes` ráp trong Liquid | `sizes` không đọc được `var()`, nên dùng px thật: 20/24/32px là padding trang (48em, 75em); đổi token padding trang thì đổi chuỗi này |

## 4. CSS: nhà của từng quy tắc

| Tầng | Quy tắc | Nhà |
|---|---|---|
| 1 | Không thêm | — |
| 3 | Thẻ sản phẩm | `snippets/product-card.liquid` (không đổi) |
| 4 | `.product-recommendations` (padding, `overflow: clip`, `--stf-pr-cols/rows` theo breakpoint 48em), `::after` giữ chỗ, `__grid`, `@media (scripting: none)` | `{% stylesheet %}` |
| 5 | `--stf-pr-cols-desktop/-mobile`, `--stf-pr-rows-desktop/-mobile` | `{% style %}` neo `#shopify-section-{{ section.id }}`, chỉ khi khác mặc định (4, 1, 1, 4) |

Biến động: bảng tên.

| Biến | Mặc định (không phát) | Phát khi |
|---|---|---|
| `--stf-pr-cols-desktop` | 4 | `columns_desktop` khác 4 |
| `--stf-pr-cols-mobile` | 1 | `columns_mobile` khác `'1'` |
| `--stf-pr-rows-desktop` | 1 | `ceil(limit / cột desktop)` khác 1 |
| `--stf-pr-rows-mobile` | 4 | `ceil(limit / cột mobile)` khác 4 |

**Công thức giữ chỗ** (`.product-recommendations:not(:has(ul))::after`):
- `width = (100% - (cols - 1) × gap) / cols × rows`, `aspect-ratio: var(--stf-card-image-aspect-ratio)`. Chiều cao = `rows` × cao ảnh. Vì `aspect-ratio` không nhân được và token là chuỗi `"4 / 5"` chứ không phải số, ta nhân chiều RỘNG lên `rows` lần.
- `margin-block-start = var(--stf-lh-5xl) + var(--stf-space-44)`: một dòng tiêu đề (header chưa có trước fetch; đo 44px ở 1440) + khoảng cách tiêu đề-lưới.
- `margin-block-end = rows × (space-24 + space-8 + 2 × lh-md + gap) - gap`: phần chữ thẻ tính bằng token (space-24 + space-8 + 2 dòng lh-md, ≈ 72px; khớp đo trên fixture, thẻ một dòng tiêu đề, không vendor/rating). Dùng margin, không dùng padding, để `aspect-ratio` giữ đúng.
- Chọn `:not(:has(ul))`: `ul` ngắn hơn tên class lưới (tiết kiệm byte); JS chèn header và lưới trong một lượt nên `ul` xuất hiện nghĩa là giữ chỗ xong.
- `overflow: clip` giấu hộp giữ chỗ rộng (không có nội dung nhìn thấy). **Bẫy:** `clip` có thể cắt viền focus nếu padding gốc nhỏ hơn offset viền; đo ở T07: padding gốc lớn hơn offset nên không cắt, forced-colors vẫn có viền.
- **Bẫy:** không gắn `display` cho gốc. Gốc hiện từ khung đầu; đặt `display: none` mặc định là quay lại lỗi CLS.
- `padding: var(--stf-space-64) var(--stf-layout-padding)`: khoảng đệm dọc cùng token với `main-collection` (Câu hỏi 4, mặc định lead).

## 5. JavaScript
Section nạp `assets/product-recommendations.js`. Chi tiết hợp đồng, vòng đời, byte: [product-recommendations-js.md](product-recommendations-js.md). Section còn truyền hai `data-*` cho JS: `data-url`, `data-product-card-src`.

## 6. Khả năng truy cập
| Hạng mục | Kết quả (báo cáo G5, 12-15) |
|---|---|
| axe toàn trang sau chèn | 0 vi phạm ở 1440/375/320, scheme-1 và scheme-2 |
| Tab | 32 điểm dừng tới footer, 32/32 có `:focus-visible` và trong viewport (1440, 320) |
| Reflow 320px | scrollWidth 305 ≤ 320 |
| forced-colors | có viền focus (quick add, swatch, size, vùng tiêu đề thẻ) |
| `::after` giữ chỗ | `content: ""`: không chữ, không focus, không tên truy cập |
| Focus / live region | JS không đổi focus, không `aria-live`; `role=status` có sẵn của `product-card` không tính |
| NVDA/VoiceOver | CHỜ NGƯỜI (checklist trong báo cáo G5) |

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo |
|---|---|---|
| CSS section | 1.050 B min (nâng 400 → 420 → 700 → 900 → 1.000 → 1.050) | 1.023 B min |
| JS file | 660 B gz | 656 B (min + gzip) |
| JS lúc tải product | 7.870 B gz | 7.867 B (7.211 + 656) |
| Lighthouse (hồ sơ THEME, online `/products/qa-three-options`, 5+5 lượt) | ≥ 91 | mobile trung vị 99 (94–100), LCP 1.652 ms; desktop 100 |
| CLS | ≤ 0,1 | cls.cjs 1440/375 × 2 sản phẩm = 0; LH desktop qa-no-media shift footer 0 |

Lịch sử nâng trần (từ Biên bản): JS product 7.220 → 7.800 (12-14) → 7.850 → 7.870 (12-15); file JS 600 → 640 → 660; CSS 400 → 420 (§14) → 700 → 900 → 1.000 → 1.050 (đo 1.023, người dùng "ok" 12-15). Ảnh thẻ lazy; section không có ứng viên LCP.

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| Trước khi nạp | khung giữ chỗ, không chữ |
| Có gợi ý | tiêu đề + lưới |
| API 404/422/rỗng/lỗi mạng | JS đặt `hidden` (khung biến mất) |
| Abort (editor gỡ section) | không đổi gì, không `hidden` |
| Không JS | `@media (scripting: none)` ẩn vùng |
| API trả < `limit` | lưới ít thẻ hơn, vùng co lại (P2). Vế "count 10" chưa kiểm: store dev trả < 10 (nợ kiểm) |
| `card_image_ratio = adapt` | giữ chỗ không có chiều cao ảnh (P2, không làm được bằng CSS thuần) |
| Tiêu đề thẻ nhiều dòng / vendor / rating | thẻ cao hơn 72px dự phòng (P2) |
| Thiếu ảnh sản phẩm | do `product-card` lo |

## 9. Phạm vi ảnh hưởng
- Đọc: `snippets/product-card.liquid` (không sửa), `blocks/header*.liquid` (không sửa), token `--stf-card-image-aspect-ratio`, `--stf-product-grid-gap`, `--stf-lh-5xl`, `--stf-lh-md`, `--stf-space-*`, `--stf-layout-padding`.
- Đổi `--stf-card-*` hoặc cấu trúc phần chữ thẻ: kiểm lại số 72px của giữ chỗ.
- Đổi `templates/product.json`: ảnh hưởng mọi PDP. Xem [impact-map.md](impact-map.md) mục PRD-17d.
- Lưới gần trùng `main-collection` (P2, đã ghi `docs/refactor-backlog.md`).

## 10. Tự kiểm tra khi sửa file này
1. `shopify theme check --path .`: 0 error trên `sections/product-recommendations.liquid`.
2. Tải `/products/qa-three-options` ở 1440 và 375, chặn request `/recommendations/products`: vùng giữ chỗ hiện, `cls.cjs` = 0 khi cuộn tới đáy.
3. `curl` `data-url` của gốc: trả HTML có `ProductRecommendations-<id>` và `product-recommendations__grid`. Trả 404/422: không có lưới.
4. Đổi `products_to_show` 4 → 10 và `columns_mobile` 1 → 2: DevTools thấy `--stf-pr-rows-mobile: 5` (10/2) trên `#shopify-section-<id>`; mặc định (4, cột 4/1) không có thẻ `<style>`.
5. Tắt JS: gốc `display: none`.
6. `node tools/qa/js-size.cjs`: JS lúc tải product ≤ 7.870 B gz. `stylesheet-comments.cjs`: 0 chú thích.
7. Axe toàn trang sau chèn: 0 vi phạm ở 1440/375/320.
8. Lighthouse THEME `/products/qa-three-options`: mobile ≥ 91 (đo 99), desktop 100.

## Câu hỏi mở
1. Landmark: section không có `aria-label`. Người dùng đã "ok" bỏ ở 12-14; lý do a11y của việc không thêm `aria-labelledby` chỉ là `header-text` không in `id`. Có sửa `header-text` sau này không: chưa ghi nhận, hỏi chủ dự án.
2. Lý do chọn thang trần CSS "1.050" chỉ ghi "người dùng ok" (đo 1.023); không có lý do khác ngoài sai số 20% (§14).
3. Phần chữ thẻ 72px là số đo trên fixture, không phải token: cần designer/chủ dự án xác nhận chấp nhận lệch khi thẻ có vendor/rating.
4. Quick view trên thẻ gợi ý: PDP không in `quick-view-dialog`, nên không truyền `quick_view`. Mặc định của Câu hỏi 2 trong tasks; người dùng chưa xác nhận riêng.
5. Lỗi href swatch hai dấu `?` ở `snippets/product-card.liquid` (mục swatch) ngoài phạm vi block; sẽ làm FIX riêng (người dùng quyết 12-15).

## 11. FIX-33 (2026-12-18): viền khi gap = none, và nguồn gốc CLS ở gap none

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (dòng 2 "product-recommendations có viền nếu là grid", dòng 5 "sửa gốc lỗi CLS"); báo cáo `docs/reports/settings-audit-fixes.md`. Mục THÊM, không đổi số mục cũ.

**Thay đổi:**
| Việc | Chi tiết |
|---|---|
| Class | `<ul class="product-recommendations__grid">` thêm `product-recommendations__grid--bordered` khi `settings.listing_column_gap == 'none'` (biến Liquid `pr_grid_class`) |
| CSS | Cùng mẫu main-collection: `border-inline-end`/`border-block-end` 1px `--stf-border-thin` trên `.product-recommendations__item` dưới `--bordered`, `clip-path` cắt mép ngoài |
| Giữ chỗ | Công thức `calc(... var(--stf-product-grid-gap) ...)` của placeholder KHÔNG đổi |

**Vấn đề đo được (vòng 1):** ở gap none, product CLS 0,25–0,83. Nguyên nhân (Biên bản dòng 5): `--stf-product-grid-gap` là `0` trần; `calc()` trộn số trần với độ dài không hợp lệ nên khai báo mất hiệu lực, placeholder mất chiều cao.

**Cách khác đã cân nhắc:**
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Vá riêng trong block này (bọc `calc`, giá trị dự phòng) | Không chạm file nền tảng | Nơi khác dùng `calc` với biến còn lỗi tiềm ẩn | Không: Biên bản chọn sửa gốc; lý do loại riêng phương án này chưa ghi nhận |
| Sửa `0` → `0px` ở `css-variables.liquid` (chọn) | 1 ký tự, đúng gốc | Chạm file nền tảng (người dùng "ok" riêng) | Có |

**Số đo (báo cáo):** sau sửa: product CLS 375 = 0, 1440 = 0,0117 (mốc mặc định 0,0118). Axe 0 vi phạm.

**Nhược:** khối viền lặp với main-collection (P2, FR trong `docs/foundation-requests.md`). Xem [css-variables-liquid.md](css-variables-liquid.md) mục 1c.

Cập nhật tài liệu này khi: đổi setting/giá trị mặc định, đổi công thức giữ chỗ, đổi `product-card` (chiều cao chữ), đổi ngân sách byte, hoặc editor thật được kiểm (nợ AC-17d-6).
