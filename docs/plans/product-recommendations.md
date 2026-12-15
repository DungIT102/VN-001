# Kế hoạch: product-recommendations (PRD-17d)

Spec: `docs/specs/pre-order-product.md` §2.6, §3 (lưới Related), §9.3, §11, §12 (ảnh P09, P10). Kế hoạch cụm: `docs/plans/pre-order-product.md` (AC-B4, dòng 38, 58).

## 0. Biên bản chốt
- 2026-12-14, người dùng: "Chốt A" (cả 3 mặc định).
- **Phương án A:** section `product-recommendations` gọi Product Recommendations API (`/recommendations/products?product_id&section_id&limit&intent=related`) khi section sắp vào màn hình; JS nhỏ nạp `defer`; thẻ dùng lại `snippets/product-card.liquid`; tiêu đề dùng lại `blocks/header.liquid` làm block tĩnh.
- Đánh đổi: A được gợi ý thật của Shopify (thuật toán + gợi ý thủ công Search & Discovery), JS lúc tải chỉ +≈0,5 KB, không CLS; MẤT: 1 file JS mới, trần JS lúc tải product nới, thẻ hiện trễ một nhịp. Người dùng chấp nhận.
- Đã loại: B (Liquid lấy `product.collections.first`: JS lúc tải +2,9 KB do `<script>` product-card.js, mất gợi ý Shopify); IO trong `main-product-loader.js` (§0.5-1); tách loader + module lười (thêm request, không lợi).
- Người dùng quyết: (1) trần JS lúc tải template product **7.220 → 7.800 B gzip**; (2) BỎ setting "Stack products", "Show view all button", "Custom CSS" (giao diện thẻ do setting `card_*` toàn cục; nút "xem tất cả" dùng nút của block header, mặc định tắt); (3) chỉ intent `related`, không setting chọn intent.
- Còn mở (mặc định): không ảnh mobile → 1 cột; thẻ chung PRD-08c, không quick view (PDP không in quick-view-dialog).
- 2026-12-14 G2a (lead sửa, không đổi giải pháp): bỏ `aria-labelledby` (header-text không in id); bỏ `alignment: left` khỏi preset (trùng default).
- 2026-12-14 người dùng "ok" (T02-A1): sửa `snippets/product-card.liquid` trong T02 (target-size tiêu đề bị che); BỎ `aria-label` section.
- 2026-12-15 người dùng "ok" B (T03-04-P2 vế 4: fixture 1440 fetch trước LCP 332 ms): JS chờ sự kiện `load` rồi mới quan sát IO; trần `product-recommendations.js` 600 → 640 B gz, JS lúc tải product 7.800 → 7.850 B gz. Đo thật 647 B → người dùng "Có" (CLAUDE §14): 660 B gz, product 7.870 B gz. Vế 4 trượt lần 2 (LCP = lúc vẽ) → người dùng "ok" A: "không trên đường LCP" đo bằng request sau `load` VÀ sau `responseEnd` ảnh LCP, không đổi code.
- 2026-12-15 người dùng "ok" A (T06-P2 KHÔNG ĐẠT: 1440 cuộn đáy trước chèn → footer shift 0,347; Lighthouse desktop 0,022): GIỮ CHỖ MỘT HÀNG THẺ trước khi nạp: gốc không `hidden`, CSS min-height = một hàng thẻ theo số cột + tỉ lệ ảnh thẻ (setting toàn cục), không thêm setting/request; API rỗng/lỗi → JS ẩn section (chấp nhận co lại, hiếm). AC-T06-P2 vế "sau chèn" ≤ 0,001 → ≤ 0,01 (sai số ước lượng); trang ≤ 0,1 giữ. Sửa bằng nhánh fix/ xếp chồng trên t05. **Hiệu lực trên §5–§7:** mọi chỗ "gốc `hidden`/bỏ `hidden`/giữ `hidden`" bên dưới đã thay bằng: gốc không `hidden` lúc tải, JS chỉ đặt `hidden` khi phản hồi không có lưới hoặc lỗi không phải abort; `defer` trên `type="module"` đã bỏ (T05). Thực tế: docs/product-recommendations-liquid.md, -js.md.
- 2026-12-15 người dùng "ok" (FIX-01 Câu 5, 8): no-JS → `@media (scripting: none)` ẩn gốc chưa có `__grid` (CSS, ~60 B); vượt trần JS 660 / CSS 700 thì hỏi, không tự nâng.
- 2026-12-15 người dùng "có": trần CSS section 700 → 900 B min (đo 874 B min/360 B gz sau giữ chỗ; trước 402). P2 ghi nợ: ảnh thẻ `adapt` không có chiều cao ảnh giữ chỗ; tiêu đề nhiều dòng/vendor/rating làm lệch.
- 2026-12-15 người dùng "ok" A (FIX-01 P1 trượt lần 2: 375 footer 0,578/0,917 vì giữ chỗ 1 hàng < lưới 1 cột × 4): giữ chỗ ĐỦ SỐ HÀNG = ceil(số sp / số cột) mỗi breakpoint, Liquid tính từ setting, phát qua `{% style %}` chỉ khi khác mặc định; trần CSS 900 → 1.000 → 1.050 B min (đo 1.023, người dùng "ok" 12-15). Chấp nhận: khoảng trống cao ~N thẻ trên mobile tới khi nạp; API trả ít hơn → co lại.

## 1. AC của block
- AC-17d-1 Cho trước trang sản phẩm có gợi ý · Khi khách cuộn tới gần section · Thì hiện tối đa N thẻ `product-card` (N = setting, 2–10), đúng số cột desktop/mobile, có tiêu đề từ block header.
- AC-17d-2 Cho trước API trả 0 sản phẩm hoặc lỗi (404/422/mạng) · Thì section ẩn hoàn toàn (không tiêu đề rỗng, không vùng trống), không lỗi console.
- AC-17d-3 (perf) JS lúc tải template product ≤ 7.800 B gzip (`node qa/js-size.cjs`); request recommendations chỉ phát khi section trong khoảng rootMargin, không trên đường LCP; CLS trang ≤ 0.1 và phần do section ≈ 0 (chèn khi ngoài viewport); Lighthouse product mobile/desktop (hồ sơ THEME) ≥ 91.
- AC-17d-4 (a11y) axe 0 vi phạm sau khi chèn; `<section>` (không aria-label) + h2; thẻ chèn vào không cướp focus, không thông báo live; Tab đi qua thẻ đúng thứ tự; 320 px không cuộn ngang.
- AC-17d-5 Thẻ chèn vào hoạt động đầy đủ như ở collection (swatch, quick add, quick view nếu bật): `product-card.js` được import lười đúng một lần (cùng URL với main-product host).
- AC-17d-6 Editor nạp lại section (sửa setting, block header) → vẫn hiện gợi ý, không nhân listener.

Issue 5W1H: gợi ý sản phẩm dưới PDP (P09), sau `main` trong `templates/product.json`, bằng Recommendations API + product-card + header.

## 2. File và tầng task
- MỚI `sections/product-recommendations.liquid`: liquid-builder (markup, schema; 01, 05), css-builder (`{% stylesheet %}`/`{% style %}`; 02, 04).
- MỚI `assets/product-recommendations.js`: js-builder (03, 04).
- SỬA `templates/product.json` (thêm section sau `main`), `locales/en.default.json`, `locales/en.default.schema.json`: liquid-builder (01, 05). Fixture `templates/product.qa-product-recommendations.json` (gitignored).
- KHÔNG ĐỘNG: `snippets/product-card.liquid`, `assets/product-card.js`, `blocks/header*.liquid`, `main-product*`.
- Tài liệu C2: `docs/product-recommendations-liquid.md`, `docs/product-recommendations-js.md`, impact-map.

## 3. Cây block
Header là block TĨNH `{% content_for 'block', type: 'header', id: 'header' %}` (schema section không khai `blocks`). Preset + `templates/product.json` chỉ ghi giá trị khác default: `header` `show_buttons: false`; con `header_text`: `heading` "Related products", `subheading` "", `description` "" (default header-text là chữ mẫu).

## 4. Schema
Dùng lại: `color_scheme` (kiểu chung các section), toàn bộ `card_*` toàn cục (giao diện thẻ), preset chữ heading, `--stf-product-grid-gap`.
| id | type | default | min/max/step | vì sao mới |
|---|---|---|---|---|
| `color_scheme` | color_scheme | scheme-1 | — | chuẩn mọi section |
| `products_to_show` | range | 4 | 2/10/1 | khác theo cửa hàng; API tối đa 10 |
| `columns_desktop` | range | 4 | 2/5/1 | như main-collection (cấp section) |
| `columns_mobile` | select "1"/"2" | "1" | — | như trên; P09 = 1 |
Nhãn/`info` thân thiện merchant; `info` của `products_to_show` nói gợi ý do Shopify tạo, chỉnh tay bằng app Search & Discovery.

## 5. Hợp đồng DOM
- Gốc: `<section class="product-recommendations color-{scheme}" id="ProductRecommendations-{{ section.id }}" data-product-recommendations data-url="{{ routes.product_recommendations_url }}?product_id=…&limit=…&section_id={{ section.id }}&intent=related" hidden>`; tải thường (chưa `recommendations.performed?`) chỉ khung rỗng.
- Phản hồi API có sản phẩm: header block + `<ul class="product-recommendations__grid" role="list">`, mỗi `<li>` render `product-card` (`id_prefix: section.id`, `sizes` theo cột, `loading: 'lazy'`). 0 sản phẩm: không in lưới → giữ `hidden`.

## 6. Hợp đồng CSS
| Nhóm | Tầng | Nhà |
|---|---|---|
| lưới cột (`grid`, `repeat(var(--stf-pr-cols), minmax(0,1fr))`, gap token), khoảng cách section | 4 | `{% stylesheet %}` section |
| `--stf-pr-cols-mobile`, `--stf-pr-cols-desktop` | 5 | `{% style %}` neo `#shopify-section-{{ section.id }}`, chỉ khi khác default |
| thẻ | 3 | snippet product-card (không đổi) |
Lưới gần trùng main-collection (§0.5-4, P2): đã ghi `docs/refactor-backlog.md`; không sửa main-collection ở đây. Ngân sách CSS ≈ 0,4 KB min (chốt sau đo đầu).

## 6b. Module và trách nhiệm
- Section: khung + render thẻ từ `recommendations`; giao diện: 4 setting, `data-url`, `data-product-card-src`.
- `assets/product-recommendations.js` (`<script type="module" src defer>` trong section): cuộn tới → fetch → thay nội dung → bỏ `hidden` → import product-card.js khi có thẻ.
- Dùng lại nguyên trạng: `product-card` (snippet + JS), `blocks/header.liquid`.

## 7. Hợp đồng JS
Custom element hoặc gắn theo `[data-product-recommendations]` (js-builder chọn, ghi lý do): IO rootMargin ≈ 1 viewport, fetch một lần, thay phần trong bằng phần trong của phần tử cùng id trong phản hồi; lỗi/rỗng → giữ `hidden`; AbortController hủy observer + fetch khi gỡ; chạy lại sau `shopify:section:load`. Không focus, không `aria-live`. `<script>` trong thẻ chèn không chạy → import `data-product-card-src` (cùng URL, idempotent nhờ `window.productCardQuickAdd`).

## 8–9. Asset và ngân sách
Ảnh thẻ lazy, `sizes` theo cột, không LCP. JS lúc tải product ≤ 7.800 B gz (nay 7.211); JS block ≤ 600 B gz; HTML gợi ý + product-card.js nạp khi cuộn; CSS ≤ 0,4 KB min (ước tính); DOM ≤ 60 node ngoài thẻ; request lúc tải +1; CLS ≈ 0.

## 10–12. Ảnh hưởng, kiểm thử, rủi ro
- Ảnh hưởng: `templates/product.json` → mọi PDP (đo lại Lighthouse + JS size `/products/qa-three-options`); không sửa file dùng chung khác.
- Kiểm: fixture `?view=qa-product-recommendations`; 1440/375/320; scheme-1/2; cột; count 2/10; 0 gợi ý; lỗi mạng; editor; 2 instance.
- Rủi ro: API trả ít/0 gợi ý (store dev) → nợ kiểm; section lọt màn hình đầu → đo CLS.
