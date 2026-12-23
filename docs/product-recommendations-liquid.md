# product-recommendations.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/product-recommendations.liquid`
Liên quan: [product-recommendations-js.md](product-recommendations-js.md) · [product-tabs-js.md](product-tabs-js.md) · [recently-viewed-liquid.md](recently-viewed-liquid.md) · [recently-viewed-js.md](recently-viewed-js.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Section gợi ý dưới trang sản phẩm (PRD-17d, PRD-19e). Viết tay. Lúc tải trang chỉ là khung rỗng có chỗ giữ sẵn; JS gọi Product Recommendations API, API trả lại chính section này đã có thẻ, JS thay ruột khung. Từ 19e: thẻ nằm trên MỘT hàng cuộn, và tiêu đề có thể thành hai tab.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Section, `enabled_on` chỉ `product`; tiêu đề là block tĩnh `header` + `header-text` |
| Nơi dùng | `templates/product.json`, khóa `recommendations` |
| JS | `product-recommendations.js` (luôn), `recently-viewed.js` và `product-tabs.js` (lười) |
| CSS | ba file của đợt e: +2.988 B min so trước đợt (trần ước tính 3.000) |
| Trách nhiệm | Khung + markup hàng thẻ, tab, panel; không chứa hành vi |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật. Chú thích CSS nằm trong `{% comment %}` trên `{% stylesheet %}`; sửa luật thì sửa cả chú thích.
- Mặc định đi đôi: `pr_default_desktop = 4`, `pr_default_mobile = '1'`, mặc định schema, và dự phòng `var(--stf-pr-cols-desktop, 4)`.
- Đổi so với bản trước (**code viết theo tên cũ không báo lỗi, chỉ sai**):

| Cũ | Mới |
|---|---|
| `<ul class="product-recommendations__grid">` | `scroll-row` mang class `product-recommendations__row product-recommendations__grid` (`__grid` giữ làm móc cho JS và script QA) |
| `pr_grid_class` | `pr_row_class` |
| `--stf-pr-rows-*`, giữ chỗ nhiều hàng | bỏ; giữ chỗ một hàng (`--stf-pr-card`) |

## 1. Vì sao chọn đơn vị này và cách nạp
### 1.1 Gọi Recommendations API khi sắp tới màn hình (Biên bản 2026-12-14)
Gợi ý thật chỉ có qua API. Gốc mang `data-url` (`product_id`, `limit`, `section_id`, `intent=related`). Đã loại: lấy theo bộ sưu tập bằng Liquid (mất gợi ý Shopify), gộp vào `main-product-loader.js` (một file hai việc).

### 1.2 Giữ chỗ trước khi nạp: gốc không `hidden`
- **Vấn đề:** chèn thẻ vào chỗ trống đẩy footer xuống (FIX-01).
- **Giải pháp:** khi chưa có `ul`, `::after` giữ chỗ MỘT hàng: rộng bằng một thẻ, cao bằng ảnh, lề trên = dòng tiêu đề + 44, lề dưới = phần chữ thẻ. Cùng kiểu `::after` phủ panel đã xem lúc đang tải (`[data-busy]`).
- **Bẫy:** `card_image_ratio = adapt` làm token tỉ lệ thành `auto`, ảnh giữ chỗ và lớp mũi tên cao 0. Vì vậy section in `--stf-pr-media-ratio: 4 / 5`, đúng tỉ lệ `product-card` dùng làm dự phòng.

### 1.3 Không JS thì ẩn vùng
`@media (scripting: none) { .product-recommendations:not(:has(ul)) { display: none; } }`. Không phủ trường hợp module lỗi.

### 1.4 Tab nằm trong `<template>` (PRD-19e)
- **Vấn đề:** tab chỉ hiện khi trình duyệt có lịch sử, mà phản hồi của máy chủ không biết `localStorage`.
- **Giải pháp:** phản hồi in `<template data-pr-tabs>` (tablist) và `<template data-pr-recent>` (panel đã xem); JS chỉ đưa ra trang khi có lịch sử. Không có thì giữ tiêu đề như cũ.
- **Ưu:** markup và chuỗi dịch do Liquid in; JS không dựng chuỗi HTML.
- **Nhược:** ruột template vẫn nằm trong HTML dù không dùng.
- **Nhược (lead chấp nhận, 12-23):** tắt tab thì `tab_related` (ô đang ẩn trong editor) vẫn làm tên hàng cho nút mũi tên, có thể khác tiêu đề đang thấy. Lý do: hàng luôn cần tên, còn tiêu đề do block `header` quản và section không đọc được setting của block con.

### 1.5 Hàng cuộn thay lưới (Biên bản 2026-12-23)
Được: đúng video, đủ chỗ tới 10 thẻ. Mất: mobile không còn xếp dọc. Dùng `snippets/scroll-row.liquid` với `arrows: 'over'`. Cách khác (markup riêng): không chạm snippet nhưng chép lại nút và danh sách.

## 2. Setting và tham số
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Hiệu lực |
|---|---|---|---|
| `color_scheme` | Màu section | **scheme-1** | Ngay |
| `products_to_show` | Số gợi ý | 2–10, **4** | Ngay |
| `columns_desktop` | Số thẻ thấy cùng lúc từ 48em | 2–5, **4** | Ngay |
| `columns_mobile` | Số thẻ dưới 48em (ló thêm 0,2 thẻ) | **1**, 2 | Ngay |
| `show_recently_viewed` | Bật tab đã xem | **bật** | Ngay |
| `tab_related` | Tên tab gợi ý | **You may also like** | Ngay |
| `tab_recent` | Tên tab đã xem | **Recently viewed** | Ngay |

**Hướng dẫn cho chủ shop** (ba setting nhóm "Recently viewed"):
1. **Show recently viewed products:** bật thì khách đã xem sản phẩm khác sẽ thấy hai tab thay cho tiêu đề. Khách mới vẫn thấy tiêu đề như cũ.
2. **Tên tab gợi ý:** chữ trên tab thứ nhất. Mặc định không ghi "Customers also bought" vì đây là gợi ý liên quan của Shopify, không phải lịch sử mua.
3. **Tên tab đã xem:** chữ trên tab thứ hai. Hai ô tên chỉ hiện khi ô 1 bật. Để trống thì dùng chữ mặc định của theme.

Muốn thử: mở một sản phẩm khác trước, rồi quay lại.

## 3. Cấu trúc HTML
```
<section data-product-recommendations data-url data-product-card-src data-scroll-row-src data-product-id
         [data-recent-src data-tabs-src data-recent-url]>     ← chỉ khi bật setting
  [data-pr-header]   block header (h2)
  <template data-pr-tabs>   role="tablist": 2 <button role="tab" data-pr-tab>
  [data-pr-panel="related"] scroll-row: <li> product-card
  <template data-pr-recent> panel hidden, data-card-sizes: <p role="status" data-pr-status> + scroll-row rỗng
</section>
<script type="module" src="product-recommendations.js">
```
- `data-pr-status` mang ba câu (`data-loading`, `data-error`, `data-empty`) từ `products.recommendations.*`.
- Id tab, panel, hàng ghép từ `ProductRecommendations-{section.id}` nên nhiều instance không trùng.
- `sizes` ráp trong Liquid bằng px thật (padding trang 20/24/32) vì `sizes` không đọc được `var()`; cùng chuỗi dùng cho cả hai hàng.

## 4. CSS
| Nhóm | Quy tắc |
|---|---|
| Bề rộng thẻ | `--stf-pr-card`: từ 48em `(100% − (cột−1)×gap)/cột`; dưới đó `(100% − cột×gap)/(cột+0,2)` |
| Hàng | truyền `--stf-scroll-row-item`, `-media-ratio`, `-gap`; `--bordered` đặt `inset: 0px` và `clip` hai bên |
| Panel | hàng không có `li` thì ẩn (cả mũi tên); khi `[data-busy]` câu trạng thái nằm đè, không cộng chiều cao |
| Tab | `safe center` (`center` thường cắt mất tab đầu); `min-height` = dòng tiêu đề (44px) để không xê dịch; padding 4 + margin âm giữ vòng focus; tên quá dài thì xuống dòng |

`{% style %}` (neo `#shopify-section-{id}`): `--stf-pr-cols-desktop/-mobile` khi khác mặc định, `--stf-pr-media-ratio` khi `adapt`.

## 5. JavaScript
Xem [product-recommendations-js.md](product-recommendations-js.md). Khi có tab, `[data-pr-header]` thành `visually-hidden`, **trừ khi trong đó có link hoặc nút**.

## 6. Khả năng truy cập
Tablist có tên; phím ở [product-tabs-js.md](product-tabs-js.md). `h2` luôn ở lại trong dàn ý. Section không `aria-label` (người dùng "ok" 12-14). Tên tab gồm một chữ liền rất dài (40 ký tự không dấu cách) thì chữ bị cắt, trang vẫn không cuộn ngang; lead quyết không sửa (12-23). NVDA/VoiceOver: chờ người kiểm. Kết quả a11y T07 của đợt e: chưa có trong nguồn.

## 7. Hiệu năng
| Đo (số lead cung cấp) | Kết quả |
|---|---|
| layout-shift khi cuộn | 0 (375), 0,003 (1440) |
| layout-shift khi đổi tab | ≤ 0,02 |
| Lighthouse đợt e | trang sản phẩm mobile: Perf 96, A11y 100, CLS 0, LCP 2.568 ms; desktop: Perf 98, LCP 968 ms. Trang chủ thử Shop more đứng đầu, mobile: Perf 93, LCP 2.990 ms |

Thẻ đã xem chỉ tải khi chọn tab lần đầu. Ảnh thẻ `lazy`.

## 8. Trạng thái
| Trạng thái | Kết quả |
|---|---|
| Gợi ý rỗng hoặc lỗi | ẩn CẢ section, kể cả khi có lịch sử (một luồng; mất: khách không thấy hàng đã xem ở đó) |
| Không lịch sử, hoặc chỉ có sản phẩm đang xem | không tab, giữ tiêu đề |
| Hai section gợi ý | chỉ section ĐẦU bật setting có tab (tránh trùng id thẻ) |
| Tab đã xem đang tải / lỗi / trống | câu trong `role="status"`, tab vẫn còn |

## 9. Phạm vi ảnh hưởng
`scroll-row` (video, Style it with, `featured-collections` cũng dùng), `product-card`, `recently-viewed.liquid` (dùng class `__item` của file này).

## 10. Tự kiểm tra
1. `shopify theme check --path .`: 0 error.
2. 1440: 4 thẻ trọn; 375: 1 thẻ + 15–25% thẻ kế; tâm mũi tên lệch tâm ảnh ≤ 4px.
3. Phản hồi `data-url`: đủ `<li>`, 2 template; tắt setting: 0 template.
4. 320px, tên tab 40 ký tự có dấu cách: trang không cuộn ngang, tab đầu thấy trọn.
5. Đổi tỉ lệ ảnh thẻ sang Adapt: giữ chỗ và mũi tên vẫn có chiều cao (4 / 5).

## Câu hỏi mở
Cả ba câu dành cho người dùng; hiện theo mặc định.
1. Ẩn cả section khi gợi ý rỗng dù khách có lịch sử (tasks §4).
2. Bật sẵn tab đã xem (tasks §4).
3. Tắt `show_recently_viewed` thì module lịch sử không được nạp, nên danh sách đã lưu trong trình duyệt của khách vẫn còn. Có chấp nhận không?

## 11. FIX-33 (2026-12-18): viền khi gap = none
`settings.listing_column_gap == 'none'` thêm `product-recommendations__grid--bordered`. Ở gap none từng có CLS 0,25–0,83 vì `--stf-product-grid-gap: 0` trần làm `calc()` mất hiệu lực; đã sửa gốc thành `0px` ở `css-variables.liquid` ([css-variables-liquid.md](css-variables-liquid.md) mục 1c). Từ 19e, viền chỉ là đường dọc giữa các thẻ; `clip` hai bên giấu đường của thẻ đang đứng đầu khi cuộn (đúng cả RTL).

Cập nhật tài liệu này khi: đổi setting/mặc định, markup tab/panel, công thức bề rộng thẻ, hoặc có số Lighthouse.
