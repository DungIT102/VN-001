# Kế hoạch đã chốt: product-card (PRD-08)

Spec `docs/specs/product-card.md` · bản đồ @b3871d1 mục 12 · Đường ĐẦY ĐỦ (JS, config chung, ảnh LCP).

## 0. Biên bản chốt
- 2026-12-09, người dùng: "A + 2 + ok".
- **Chọn A: snippet `snippets/product-card.liquid`** đọc setting `card_*` toàn cục, CSS tầng 3 trong snippet. Loại B (static block): setting toàn cục, khó dùng ở search.
- **Điều khiển ảnh: lựa chọn 2.** Hover đổi ảnh 1 → 2 + mũi tên dọc dùng lại `carousel.liquid` + `carousel-slider.js`, không autoplay, không pause. MẤT: không pause như ảnh 04 (autoplay hại 2.2.2 + perf, loại 3); loại 1: cần duyệt ảnh.
- Q1 ok: trần 5 ảnh/thẻ; mũi tên chỉ khi ≥ 3 ảnh, hiện khi hover/focus-within (cảm ứng: luôn hiện).
- Q2 ok: KHÔNG thêm Subheading, Info inside, Tight swatches, rating khi 0 đánh giá, size selector. `hover: none`: nút luôn hiện.
- Q3 ok: giữ `card_quick_view_*` cho PRD-14; nút chữ, `card_quick_add_icon` và `card_image_hover_zones` không dùng → foundation-requests.
- Đã quyết: 4 setting + option (mục 4); quyền config CHỈ PRD-08.
- Tương phản (spec §11, chờ D5): giá `--stf-scheme-text` (lệch ảnh chủ đích, 1.4.3); nút/swatch/mũi tên trên ảnh có viền/nền ≥ 3:1; sao màu `rating` của scheme.
- Điều còn mở kèm mặc định: swatch chỉ hiển thị (không bấm); thay `search-result-card` KHÔNG thuộc PRD-08; "Choose options" là link sản phẩm, PRD-14 nâng thành quick view.
- 12-09 "ok": settings_data `card_image_ratio` = `portrait_4_5`; carousel `show_dots: false`; thiếu dữ liệu mẫu → nợ kiểm.
- 12-09 "ok" (A1 trượt landmark-unique): `carousel.liquid` thêm tham số `landmark` (false → role=group; mặc định region); AC-T02-A2 ≤ 5 Tab/thẻ.
- 12-09 "ok A": trần CSS 3,5 → 8,5 KB min (đo 8.295 B; giữ đủ setting); thừa → P2.
- 12-09 "A": chữ tiêu đề/giá `--stf-fs-md`/`--stf-lh-md` (13/20).
- 12-09 "A" (T04): trần CSS 8,5 KB → 9.100 B min (đo 8.973 B sau CSS trạng thái đang thêm/lỗi + status có nền; B cắt nền/chỉ báo bị loại vì hại a11y).
- 12-09 "ok" (T06 P1 trượt: LCP = ảnh lazy thẻ cùng hàng; 57/57 ảnh slide tải lúc load vì track dọc nằm trong ngưỡng lazy): **A** nơi gọi truyền `loading: eager` cho hàng đầu (4 thẻ đầu), `fetchpriority: high` chỉ thẻ 1 (như PRD-13; PRD-16 theo quy ước này); **C** slide 3..5 nằm trong `<template>`, `product-card.js` chèn vào track ở lần đầu `pointerenter`/`focusin` của thẻ; ảnh 2 (hover/slide 2) vẫn in sẵn, lazy. MẤT: không JS carousel chỉ 2 ảnh; lần hover đầu slide 3..5 trễ một nhịp; JS +150–250 B gzip. Không sửa `carousel-slider.js`.
- 12-09 "ok" (T07 P2 → C1): (1) `.carousel__track` thêm `role="group"` + `aria-label` = `label` (file chung `carousel.liquid`, nhánh `fix/`, kiểm lại slideshow/announcement-bar); (2) giữ thứ tự Tab tiêu đề → Add (2.4.3 đạt nghĩa); (3) giữ `<script>` mỗi thẻ, ghi chú PRD-16.
- 12-09 "ok" (C1-I1 drawer mở nội dung cũ): **A** chỉ sửa `product-card.js`: thêm thành công → `drawer.load()` → `api.refresh()` (Promise) → mới `open()`; nút giữ "đang thêm" tới lúc mở; bỏ phát `cart:refresh` (chỉ cart-drawer nghe, tránh tải đôi). MẤT: mở chậm ~0,2–0,4 s; thẻ gọi `load()` của cart-drawer. B (sửa cart-drawer.js) xét lại ở PRD-14.

## 1. AC của block
- AC-B1: Cho trước sản phẩm 1 biến thể còn hàng, `card_quick_add_show` bật; khi hover/focus-within thẻ thì nút "Add to cart" trượt lên (chỉ transform/opacity); khi bấm thì thêm 1 vào giỏ, cart drawer mở với giỏ đã cập nhật, đóng drawer focus về nút. Không JS: form POST `/cart/add` vẫn hoạt động.
- AC-B2: Sản phẩm nhiều biến thể → "Choose options" là `<a>` tới `product.url`; hết hàng → nút disabled "Sold out" + badge theo `badge_soldout_show`.
- AC-B3: `card_secondary_image_hover` bật và ≥ 2 ảnh → hover/focus-within hiện ảnh 2 (lazy); `prefers-reduced-motion` không có chuyển cảnh.
- AC-B4: ≥ 3 ảnh → mũi tên dọc (carousel có sẵn), tối đa 5 ảnh, bàn phím, có tên; không autoplay; 0 JS mới.
- AC-B5 (perf): ảnh có `width/height` + `aspect-ratio` theo `card_image_ratio`, CLS do thẻ ≤ 0,01; `loading`/`fetchpriority` do nơi gọi truyền; `product-card.js` ≤ 1 KB gzip, JS toàn theme ≤ 16 KB gzip (nay 12,4 KB).
- AC-B6 (a11y): axe 0 vi phạm; mọi cặp chữ ≥ 4,5:1, UI ≥ 3:1; vùng chạm ≥ 24×24; link tiêu đề có tên = tên sản phẩm; rating có chữ thay thế; kết quả thêm giỏ (thành công/lỗi) báo qua `aria-live`.
- AC-B7: 4 setting + option mới hiện trong Theme settings (không khóa thô); nối setting có sẵn: `card_color_scheme`, `card_image_ratio`, `card_content_alignment`, `card_swatch(es)_*`, `card_show_price/compare_price/price_range`, `card_quick_add_show/color_scheme`, badge card; `theme check` 0 error.

## 2. File, chủ sở hữu, tầng
| File | Loại | Chủ | Task |
|---|---|---|---|
| `snippets/product-card.liquid` | mới | liquid (markup) / css (`{% stylesheet %}`) | 01, 02, 04 |
| `assets/product-card.js` | mới | js-builder | 03, 04 |
| `config/settings_schema.json` | sửa (quyền PRD-08) | liquid-builder | 01 |
| `config/settings_data.json` | sửa (quyền PRD-08): `card_swatch_position` = option mới | liquid-builder | 01 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa | liquid-builder | 01, 05 |
| `assets/arrow-up.svg`, `arrow-down.svg` nếu carousel cần (spec §7) | mới khi thiếu | liquid-builder | 01 |
| `docs/foundation-requests.md` | sửa | liquid-builder | 01 |
| `templates/index.qa-product-card.json`, `sections/qa-product-card.liquid` | fixture gitignored | liquid-builder | 01 |
| `snippets/carousel.liquid` | sửa: thêm tham số `landmark` | liquid-builder | 01 |
| `assets/carousel-slider.js`, `assets/cart-drawer.js` | KHÔNG sửa | — | — |
Tài liệu `docs/product-card-liquid.md`, `docs/product-card-js.md`, `docs/impact-map.md`: doc-writer, C2.

## 3. Gọi
Snippet, không schema. Tham số: `product` (bắt buộc), `id_prefix`, `sizes`, `loading` (mặc định lazy), `fetchpriority`. Tiêu đề là chữ trong link, không heading.

## 4. Schema (toàn cục, nhóm `product_cards`)
Dùng lại: xem AC-B7. Setting MỚI:
| id | type | default | Vì sao không có sẵn |
|---|---|---|---|
| `card_secondary_image_hover` | checkbox | true | `card_image_hover_zones` khác nghĩa (vùng hover), chưa nối |
| `card_show_vendor` | checkbox | false | không có |
| `card_title_max_lines` | range 0–3 bước 1 (`info`: 0 = không giới hạn) | 0 (như ảnh) | không có |
| `card_show_rating` | checkbox | true | không có; ẩn khi chưa có `product.metafields.reviews.rating` |
| `card_swatch_position` + option `image_top_right` ("On image, top right") | select | default schema giữ `top`; settings_data đặt `image_top_right` | mở rộng option có sẵn |

## 5. Hợp đồng DOM
`<div class="product-card" data-product-card>` (nơi gọi bọc `<li>`). Ảnh: `.product-card__media` (aspect-ratio) chứa ảnh 1 + ảnh 2 xếp chồng (`.product-card__image--secondary`, lazy); ≥ 3 ảnh: media là `carousel` hero `controls_position: 'end'`, `autoplay: false`, slide 1 chứa ảnh 1 (+ ảnh 2 hover), slide 2..n ảnh 2..5; id carousel = `id_prefix` (nơi gọi) + `product.id`. Swatch `.product-card__swatches` (list, chữ ẩn tên màu, "+N"). Badge `.product-card__badges`. Info `.product-card__info`: vendor, `<a class="product-card__title" href>` (phủ thẻ bằng pseudo, không lồng nút trong link), giá, rating (chữ ẩn "Rated x out of 5"). Hành động `.product-card__action`: `<form action="{{ routes.cart_add_url }}" method="post">` + `<input name="id">` + `<button type="submit">` hoặc `<a>` Choose options; vùng `aria-live="polite"` `.product-card__status`.

## 6. CSS
| Nhóm | Tầng | File |
|---|---|---|
| bố cục, hover ảnh, nút trượt, clamp tiêu đề, cỡ điều khiển carousel trong thẻ | 3 | `{% stylesheet %}` của snippet |
| biến card (ratio, align, swatch) | 2a có sẵn | `css-variables.liquid` (không sửa) |
Setting → class modifier, KHÔNG `{% style %}` mỗi thẻ. Không lặp reset base.css. Hover trong `@media (hover: hover)`.

## 7. JS `assets/product-card.js` (classic, defer, nạp một lần khi có thẻ có nút add)
Listener `submit` ủy quyền trên `document` cho `form[data-product-card-form]`: fetch `form.action` + `.js`, nút `aria-disabled`/`data-loading`, xong thì `cart:refresh` rồi `cart-drawer.open(button)`; không có cart-drawer → để form submit thường. Lỗi → chữ (locale) vào `.product-card__status`; guard một lần.

## 8. Ảnh
`image_tag` widths `165,250,360,533,720,940,1066`; `sizes` nơi gọi truyền (mặc định `(min-width: 768px) 25vw, 50vw`); ảnh 2..5 luôn lazy, không fetchpriority. Không có ảnh: placeholder SVG giữ tỉ lệ.

## 9. Ngân sách (trần ước tính, chốt sau lần đo đầu)
CSS ≤ 9.100 B min (Biên bản 12-09 T04) · JS ≤ 1 KB gzip · DOM ≤ 45/thẻ (≤ 60 carousel) · CLS ≤ 0,01.

## 10. Ảnh hưởng
Config `card_*`; carousel (tham số mới, kiểm slideshow/announcement); cart-drawer chỉ gọi.

## 11. Kiểm thử
`?view=qa-product-card`; ma trận ở docs/tasks/product-card.md.
