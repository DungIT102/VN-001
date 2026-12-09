# product-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-card.liquid`
Liên quan: [product-card-js.md](product-card-js.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · spec `docs/specs/product-card.md` · kế hoạch `docs/plans/product-card.md` · báo cáo `docs/reports/product-card.md`

Snippet thẻ sản phẩm (PRD-08): ảnh (ảnh 2 khi hover, hoặc carousel dọc từ 3 ảnh), badge, swatch màu, vendor, tên, giá, rating và nút thêm vào giỏ. Viết tay. Không có schema và không có setting riêng: nó đọc setting TOÀN CỤC `settings.card_*` và `settings.badge_*`. Nó nằm trong `<li>` do nơi gọi dựng; hành vi nằm ở [product-card-js.md](product-card-js.md) (quick add, đổ slide 3..5) và `carousel-slider.js` (mũi tên, do snippet `carousel` nạp).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/product-card.md`. Không có generator ghi đè.
- Thẻ đọc biến CSS do `snippets/css-variables.liquid` sinh (`--stf-card-image-aspect-ratio`, `--stf-card-content-align`, `--stf-card-swatch-*`, `--stf-card-radius-factor`, `--stf-badge-radius-factor`). Các file nền tảng là của chủ dự án; thẻ chỉ đọc.
- **Lệch đã biết (nền tảng):** `--stf-card-radius-factor` và `--stf-badge-radius-factor` được in nhưng `css-variables.liquid` chưa `assign` giá trị (Grep ngày 2026-12-09): ảnh và badge luôn vuông dù merchant chọn bo góc. Đang ở [foundation-requests.md](foundation-requests.md) (mục "PRD-08 product-card (T02)").
- Hợp đồng DOM (mục 3) là hợp đồng với `product-card.js` và `carousel-slider.js`: đổi tên `data-product-card`, `data-product-card-form`, `.product-card__status`, `.carousel__slide > template` là gãy JS mà không báo lỗi.

## 1. Quyết định kiến trúc (Biên bản chốt, `docs/plans/product-card.md` §0)

### 1.1 Snippet đọc setting toàn cục, không phải block
- **Vấn đề:** thẻ sản phẩm dùng ở nhiều nơi (collection, search, featured), cấu hình phải giống nhau.
- **Giải pháp:** chọn A, snippet `snippets/product-card.liquid`, setting `card_*` toàn cục, CSS tầng 3 trong `{% stylesheet %}`.
- **Ưu:** một chỗ cấu hình; không `{% style %}` mỗi thẻ (setting → class modifier như `product-card--lines-2`).
- **Nhược:** CSS đi theo trang có thẻ (nay 9.085 B min, mục 7); mỗi thẻ in markup đầy đủ.
- **Cách khác đã cân nhắc** (lý do loại lấy từ Biên bản: "Loại B (static block): setting toàn cục, khó dùng ở search"):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A snippet (chọn)** | Dùng ở cả search; setting toàn cục | Không có setting theo instance | Có |
| B static block | Chỉnh trong editor theo block | Setting toàn cục khó đọc; khó dùng ở search | Không (theo Biên bản) |

### 1.2 Điều khiển ảnh: hover ảnh 2 + carousel dọc dùng lại
- **Giải pháp (lựa chọn 2):** hover đổi ảnh 1 → 2; từ 3 ảnh dùng lại `carousel.liquid` + `carousel-slider.js` (mũi tên dọc), tối đa 5 ảnh, không autoplay, không pause.
- **Mất (ghi trong Biên bản):** không có pause như ảnh 04. Lý do loại autoplay: hại WCAG 2.2.2 và perf (loại 3). Loại 1 cần designer duyệt ảnh.
- **Nhược:** carousel in thêm DOM (trần kế hoạch ≤ 60 node/thẻ có carousel).

### 1.3 Slide 3..5 nằm trong `<template>` (T06a)
- **Vấn đề:** T06 P1 trượt: LCP là ảnh lazy của thẻ cùng hàng, và 57/57 ảnh slide tải lúc load vì track dọc nằm trong ngưỡng lazy.
- **Giải pháp:** (A) nơi gọi truyền `loading: 'eager'` cho hàng đầu, `fetchpriority: 'high'` chỉ thẻ 1; (C) slide 3..5 giữ `<img>` trong `<template>` bên trong `.carousel__slide` (slide và `aria-label` vẫn in), `product-card.js` chèn ở lần đầu `pointerenter`/`focusin`. Ảnh 2 (hover, slide 2) vẫn in sẵn, lazy. Số đo: ảnh tải 59 → 29 (báo cáo nghiệm thu, T06a).
- **Nhược (Biên bản):** không có JS thì carousel chỉ có 2 ảnh; lần hover đầu, slide 3..5 trễ một nhịp; JS thêm 150–250 B gzip. `carousel-slider.js` không sửa.

## 2. Tham số `render` (khớp khối `{% doc %}`)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm cần hiện |
| `id_prefix` | string | Không | — | Tiền tố id carousel (ví dụ `section.id`); id = `product-card-carousel-<prefix>-<product.id>`. Cần khi cùng sản phẩm có thể hiện 2 lần trên trang |
| `sizes` | string | Không | `(min-width: 768px) 25vw, 50vw` | Thuộc tính `sizes` của ảnh |
| `loading` | string | Không | `lazy` | `lazy` hoặc `eager`; chỉ áp cho ảnh đầu, ảnh khác luôn lazy |
| `fetchpriority` | string | Không | — | Chỉ `high` mới in `fetchpriority="high"`; giá trị khác in không gì |

**Quy ước nơi gọi (Biên bản T06):** hàng đầu (4 thẻ đầu) truyền `loading: 'eager'`, thẻ 1 thêm `fetchpriority: 'high'`; PRD-16 theo quy ước này. **Bẫy:** `loading`/`fetchpriority` là do nơi gọi quyết; không dựa vào `section.index`.

Nơi gọi (Grep `render 'product-card'` ngày 2026-12-09): chỉ fixture `sections/qa-product-card.liquid` (gitignored; dòng đầu hàng truyền `loading: 'eager', fetchpriority: 'high'`, các thẻ còn lại `eager` hoặc mặc định). Chưa có section production nào gọi (ví dụ `{% doc %}` trong chính snippet không tính). Chưa thay `search-result-card` (ngoài phạm vi PRD-08).

## 3. Hợp đồng DOM
```
div.product-card.color-<scheme>[--lines-N][--sold-out][--carousel][data-product-card][data-slides-ready]
  div.product-card__media (aspect-ratio)
    ảnh: img.product-card__image--primary [+ --secondary]  | hoặc carousel-slider.product-card__carousel (>= 3 ảnh)
    div.product-card__badges
    ul.product-card__swatches--image-top-right   (khi card_swatch_position = image_top_right)
  div.product-card__info
    [swatches top] [div.product-card__vendor] a.product-card__title > span.product-card__title-text
    div.product-card__price  div.product-card__rating  [swatches bottom]
  div.product-card__action   (add | options | sold_out)
    add:   form.product-card__form[data-product-card-form] > input[name=id] + button[type=submit]
           div.product-card__status[role=status][aria-live=polite][data-adding][data-added][data-failed]
    options: a.product-card__button--options (href = product.url)
    sold_out: button[disabled]
  script[src=product-card.js][defer]   (khi needs_card_js)
```
| Chọn thế này | Lý do (đã ghi nhận) |
|---|---|
| Tên là link, không có heading | Nơi gọi sở hữu dàn ý trang (`{% doc %}`) |
| Link tên phủ cả thẻ bằng `::after` | Không lồng nút trong link (kế hoạch §5) |
| Ảnh `alt=""` | Tên sản phẩm ở link ngay cạnh (ảnh trang trí) |
| `landmark: false` khi gọi carousel | Lượt A1 trượt `landmark-unique` (nhiều carousel trên trang); Biên bản 12-09: thêm tham số `landmark` vào [carousel-liquid.md](carousel-liquid.md), root thành `role=group` |
| Swatch chỉ hiển thị (`<li>` + chữ ẩn tên màu), không bấm | Điều "còn mở kèm mặc định" trong Biên bản |
| "Choose options" là `<a href=product.url>` | PRD-14 sẽ nâng thành quick view |
| `needs_card_js` = (`card_action == 'add'` hoặc `has_carousel`) | Chỉ in `<script>` khi cần; mỗi thẻ in một thẻ script (giữ, Biên bản T07; JS tự chặn chạy hai lần). Ghi chú cho PRD-16 |

Biến Liquid chính: `card_action` ∈ `none | add | options | sold_out` (add khi 1 biến thể và không `requires_selling_plan`); `has_carousel` = `images_count > 2` (tối đa `carousel_count` 5).

## 4. Setting đọc và trạng thái hiệu lực
Hiệu lực: **Ngay** = snippet này đọc và đổi là thấy. Xác định bằng Grep `settings.<id>` trong file.
| Setting id | Mới? | Chỉnh gì | Hiệu lực |
|---|---|---|---|
| `card_color_scheme` | có sẵn | class `color-<id>` | Ngay |
| `card_image_ratio` | có sẵn | `adapt` → `--stf-product-card-ratio` = tỉ lệ ảnh 1 (0.8 nếu không ảnh); giá trị khác → biến 2a `--stf-card-image-aspect-ratio`. `settings_data` đặt `portrait_4_5` | Ngay |
| `card_content_alignment` | có sẵn | qua `--stf-card-content-align` | Ngay (biến 2a) |
| `card_secondary_image_hover` | **mới**, checkbox, true | in ảnh 2 khi ≥ 2 ảnh | Ngay |
| `card_show_vendor` | **mới**, checkbox, false | `.product-card__vendor` | Ngay |
| `card_title_max_lines` | **mới**, range 0–3, 0 | class `product-card--lines-N`; 0 = không giới hạn | Ngay |
| `card_show_rating` | **mới**, checkbox, true | rating từ `product.metafields.reviews.rating`; ẩn khi không có | Ngay |
| `card_swatch_position` | option mới `image_top_right` (default schema `top`; `settings_data` = `image_top_right`) | `top`, `bottom`, `image_top_right` | Ngay |
| `card_swatches_show`, `card_swatches_max` | có sẵn | swatch của option đầu có swatch; "+N" | Ngay |
| `card_show_price`, `card_show_compare_price`, `card_show_price_range` | có sẵn | giá, giá gạch, "From …" | Ngay |
| `card_quick_add_show`, `card_quick_add_color_scheme` | có sẵn | nút hành động; class `color-<id>` | Ngay |
| `badge_sale_show`, `badge_sale_type`, `badge_soldout_show`, `badge_card_position`, `badge_card_direction`, `badge_card_size` | có sẵn | badge sale (percentage/amount/chữ) và hết hàng | Ngay |
| `card_image_hover_zones`, `card_quick_add_icon`, `card_quick_view_*` | có sẵn | Thẻ KHÔNG dùng (Q3 và [foundation-requests.md](foundation-requests.md)) | **Chưa nối** |

Khóa dịch: `product_card.*` (18 khóa, xem [en-default-json.md](en-default-json.md) mục 1m) và `carousel.slide_label`. Khóa schema mới: 4 nhãn setting, 1 option, 2 `info` ([en-default-schema-json.md](en-default-schema-json.md) mục 1h).

## 5. Ảnh
`image_url: width: 1066` + `widths: '165, 250, 360, 533, 720, 940, 1066'`, `sizes` do nơi gọi. Ảnh 1: `loading` do nơi gọi, `fetchpriority: 'high'` chỉ khi `fetchpriority == 'high'`. Ảnh 2 và slide: luôn `lazy`, không `fetchpriority`. Không có ảnh: `placeholder_svg_tag` `product-1`, vẫn giữ tỉ lệ bằng `aspect-ratio` của `.product-card__media` (CLS 0 đo ở T04/T06a).

## 6. CSS
Tầng 3: một `{% stylesheet %}` cuối file; KHÔNG có `{% style %}` (setting → class modifier). Điểm cần biết:
| Quy tắc | Lý do (trong code) |
|---|---|
| Nút hành động chung ô lưới với media (`grid-area: 1/1`), ẩn bằng `opacity` + `transform` | Tab vẫn tới được nút; chỉ transform/opacity |
| Hiện nút/mũi tên: `:hover`, `:focus-within`, và `@media (hover: none)` luôn hiện | Cảm ứng không có hover |
| Ảnh 2 hiện bằng `:hover` chỉ trong `@media (hover: hover)`; `:focus-within` luôn | `:hover` dính sau khi chạm trên cảm ứng |
| Selector carousel trong thẻ có ≥ 3 class | Thắng `carousel.liquid` (bundle `styles.css` nạp sau) |
| Vòng focus tiêu đề vẽ trên `::after` (hai tông, inset) và track carousel vẽ trên `.product-card__media::after` | Slide `position: relative` che outline của track |
| `.product-card__status` `position: absolute`, `translate`, `opacity: 0` | Chữ trạng thái không dịch nút, vẫn được đọc |
| Cỡ chữ tiêu đề/giá `--stf-fs-md`/`--stf-lh-md` | Biên bản 12-09 "A" (13/20). **Lưu ý:** giá trị do người làm chọn trong Biên bản, designer chưa xác nhận bằng văn bản trong tài liệu này |

## 7. Hiệu năng và ngân sách
| Mục | Trần | Đo |
|---|---|---|
| CSS (min) | 9.100 B (Biên bản T04; 3.500 → 8.500 → 9.100) | 9.085 B (số lead giao; chưa tự đo lại) |
| JS `product-card.js` | ≤ 1 KB gzip | 734 B gzip (báo cáo nghiệm thu; xem [product-card-js.md](product-card-js.md)) |
| JS toàn theme | ≤ 16 KB gzip | 13,9 KB (báo cáo nghiệm thu) |
| CLS thẻ | ≤ 0,01 | 0 (T04 P1, T06a P2) |
| Ảnh tải lúc load | — | 59 → 29 sau T06a |
| DOM | ≤ 45/thẻ, ≤ 60 có carousel | Chưa có số đo trong báo cáo nghiệm thu mà tôi đọc |

## 8. Khả năng truy cập
axe 0 vi phạm, 16 ô × 2 trình duyệt (T07 A1). Esc trả focus về nút Add (T07). "Added to cart" báo qua `aria-live` đúng 1 lần (C1-F2-4). Rating có chữ ẩn "Rated x out of 5". Giá giảm có chữ ẩn "Sale price"/"Regular price". Nút ≥ 44 px (`--stf-size-44`). Giá `--stf-scheme-text` (lệch ảnh chủ đích để đạt 1.4.3). Giới hạn đã biết: tương phản rating/vendor/sold-out/disabled mới tính từ token, chưa đo render (nợ AC-T02-A1); NVDA/VoiceOver CHỜ NGƯỜI (AC-T07-A2).

## 9. Rủi ro, hạn chế, nợ kiểm
| Mục | Chi tiết | Trạng thái |
|---|---|---|
| Refresh treo (mạng chết) | Nút kẹt ở "đang thêm" vì chờ `load()`/`refresh()` (xem [product-card-js.md](product-card-js.md) mục 4) | P2, người dùng giữ |
| Tên track lặp tên thẻ | Track `role=group` + `aria-label` = `label` = tên sản phẩm (C1-FIX1); vòng Tab có thể đọc tên lặp | P2, chờ NVDA/VO (AC-T07-A2, CHỜ NGƯỜI) |
| Hết hàng, không ảnh, 2 ảnh | AC-T01-N2: đọc code + giả lập DOM, render thật thiếu dữ liệu mẫu | Nợ kiểm |
| Rating, "+N" swatch | AC-T01-A1/T05-A1, thiếu dữ liệu | Nợ kiểm |
| ≥ 6 ảnh (trần 5) | AC-T02-N1 | Nợ kiểm |
| Tương phản rating/vendor/sold-out/disabled | AC-T02-A1 chỉ tính từ token | Nợ kiểm |
| WebKit chức năng | chưa chạy | Nợ kiểm |
| Editor: setting mới hiện đúng nhãn | AC-T01-N3 | CHỜ NGƯỜI |
| Bo góc ảnh/badge vô hiệu | Biến factor rỗng (mục 0) | FR chờ chủ dự án |
| Một `<script>` mỗi thẻ | Trình duyệt tải một lần; HTML lặp | Giữ, ghi chú PRD-16 |
| Locale ngôn ngữ khác | `locales/` chỉ có `en.default.json` và `en.default.schema.json` (Glob 2026-12-09): không có gì cần dịch | — |

## 10. Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .` → 0 error (5 warning `UnusedDocParam` cũ ở snippet khác).
2. Mở `?view=qa-product-card`: thẻ 1 có `fetchpriority="high"` ở ảnh 1; thẻ hàng đầu `loading="eager"`; thẻ khác `lazy`.
3. Thẻ ≥ 3 ảnh: HTML có đúng 3 `<template>` (slide 3, 4, 5) và chưa có `data-slides-ready`; sau hover đầu: 0 `<template>`, có `data-slides-ready`.
4. Thẻ 1 biến thể còn hàng: bấm Add → đúng 1 POST `/cart/add.js`, drawer mở với số lượng đúng, Esc trả focus nút Add.
5. CSS min ≤ 9.100 B; `product-card.js` ≤ 1 KB gzip.
6. CLS thẻ = 0 qua hover/thêm giỏ.
7. Tab một thẻ ≤ 5 điểm dừng (AC-T02-A2).

Cập nhật tài liệu này khi: đổi tham số `{% doc %}`, class hoặc `data-*`, thêm/đổi setting `card_*`, đổi cách đổ slide, đổi trần byte, có nơi gọi production (PRD-16), hoặc foundation áp hệ số bo góc.

## Câu hỏi mở
- Số liệu CSS 9.085 B và DOM/thẻ: lead cung cấp, tài liệu chưa tự đo; cần số DOM/thẻ từ perf-auditor.
- Cỡ chữ 13/20 cho tiêu đề và giá, tương phản giá lệch ảnh: designer xác nhận.
- Lý do chọn trần 5 ảnh/thẻ: Biên bản ghi "Q1 ok" nhưng không nêu lý do; cần hỏi chủ dự án.
- Số khóa `product_card.*` (18, đếm từ diff locale) cần giữ khớp khi sửa locale.
