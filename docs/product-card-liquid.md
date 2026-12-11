# product-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-card.liquid`
Liên quan: [product-card-js.md](product-card-js.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · spec `docs/specs/product-card.md` · kế hoạch `docs/plans/product-card.md` · báo cáo `docs/reports/product-card.md` · PRD-08b: kế hoạch `docs/plans/product-card-swatch.md`, báo cáo `docs/reports/product-card-swatch.md` (không có spec Figma riêng)

Snippet thẻ sản phẩm (PRD-08): ảnh (ảnh 2 khi hover, hoặc carousel dọc từ 3 ảnh), badge, swatch màu, vendor, tên, giá, rating và nút thêm vào giỏ. Viết tay. Không có schema và không có setting riêng: nó đọc setting TOÀN CỤC `settings.card_*` và `settings.badge_*`. Nó nằm trong `<li>` do nơi gọi dựng; hành vi nằm ở [product-card-js.md](product-card-js.md) (quick add, đổ slide 3..5) và `carousel-slider.js` (mũi tên, do snippet `carousel` nạp).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/product-card.md`. Không có generator ghi đè.
- Thẻ đọc biến CSS do `snippets/css-variables.liquid` sinh (`--stf-card-image-aspect-ratio`, `--stf-card-content-align`, `--stf-card-swatch-*`, `--stf-card-radius-factor`, `--stf-badge-radius-factor`). Các file nền tảng là của chủ dự án; thẻ chỉ đọc.
- **Lệch đã biết (nền tảng):** `--stf-card-radius-factor` và `--stf-badge-radius-factor` được in nhưng `css-variables.liquid` chưa `assign` giá trị (Grep ngày 2026-12-09): ảnh và badge luôn vuông dù merchant chọn bo góc. Đang ở [foundation-requests.md](foundation-requests.md) (mục "PRD-08 product-card (T02)").
- **PRD-08b (2026-12-10):** snippet này cũng là nhà của markup và CSS chọn màu (mục 1.4). Trần CSS hiện **10.650 B min** (đo 10.646 B), không còn 9.100.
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

### 1.4 PRD-08b: chọn màu trên thẻ, ảnh 1–2 và link đổi theo màu
Nguồn: `docs/plans/product-card-swatch.md` §0 (Biên bản chốt 2026-12-09 và 2026-12-10). Không có Figma riêng.
- **Vấn đề:** ô màu của PRD-08 chỉ để xem (`<li>`), bấm không làm gì. Yêu cầu: chọn màu thì thẻ chỉ còn ảnh 1–2 của màu đó và link trỏ đúng biến thể.
- **Giải pháp (Biên bản 2026-12-09, "Cách 1"):** ô màu là nhóm radio gốc: `fieldset.product-card__swatches` + `legend.visually-hidden` (tên option) + mỗi màu một `input.product-card__swatch-input[type=radio]` và `label.product-card__swatch`. Không radio nào được chọn sẵn. Cặp ảnh mỗi màu nằm trong `<template data-swatch-images="<id radio>">` đặt trong `.product-card__media`; `product-card.js` chèn ảnh khi chọn ([product-card-js.md](product-card-js.md) mục 2.4).
- **Ưu (Biên bản):** 1 điểm Tab mỗi thẻ, mũi tên đổi màu (hành vi gốc của radio); ảnh template không được tải trước khi chọn (đo: 0 ảnh template bị request, T06-P1).
- **Nhược (Biên bản):** JS thêm 300–500 B gzip; thêm task hành vi và a11y. HTML mỗi thẻ: thẻ 2 màu +328…+385 B gzip (template 112–170 B); 5 màu ngoại suy ≈ 0,8–1,0 KB (T06-P2, xấp xỉ).
- **Cách khác đã cân nhắc (chép từ Biên bản 2026-12-09):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **1 radio + `<template>` + JS (chọn)** | Ít DOM, ảnh không tải trước | +JS, thêm task | Có |
| 2 CSS `:has(:checked)` với mọi ảnh in sẵn | Không JS | ≈ 240 `<img>` (24 thẻ × 5 màu), hại perf | Không |
| 3 ô màu là link tới trang sản phẩm | Đơn giản | Không đáp ứng yêu cầu | Không |

- **Lọc ảnh theo màu (Biên bản 2026-12-09, câu 8):** handleize tên màu, bọc `-…-` rồi so chứa trên chuỗi `-<alt>--<tên file>-` của từng ảnh (alt trùng tên sản phẩm bị bỏ qua). Khớp THEO TỪ: `red` không khớp "bored"/"redwood". **Mất:** tên file dính liền như `shirtred` không khớp. Lấy 2 ảnh khớp đầu theo thứ tự media; quét tối đa 50 ảnh (`limit: 50`). Không ảnh khớp → không in template.
- **Link:** `data-swatch-url` = `product.url?variant=<id>`; ưu tiên biến thể còn hàng của màu (`swatch_avail_map`), không thì biến thể đầu có màu (`swatch_first_map`), không có thì `product.url`.
- **Vùng chạm (Biên bản 2026-12-09, câu 5):** giữ cỡ nhìn `card_swatch_width`; vùng bấm vô hình ≥ 24×24 (WCAG 2.5.8); ô < 24 px thì `gap` tăng để bước ≥ 24 px (`max(--stf-space-8, calc(--stf-size-24 - --stf-card-swatch-*))`). Kiểu "đã chọn" là viền 2 px token có sẵn. **Lưu ý:** do người làm chọn, chưa có Figma. Cần designer xác nhận (T07-A3; ô tròn vs 16×24 cũng chờ).
- **Trần CSS 10.650 (Biên bản 2026-12-10, người dùng "A", T04):** từ 10.400 (T02, đo 10.363 B, +113 B do vùng bấm, ring focus, viền chọn). T04 đo 10.616 B, +216 B do luật ẩn carousel/ảnh gốc và giữ ảnh 1 ở `hover:none`. **Mất:** ~43 B gzip ở trang có thẻ. Loại: rút CSS PRD-08 (phải kiểm lại phần đã nghiệm thu).
- **Fix A tiêu đề (Biên bản 2026-12-10, T07, "ok" phương án A rồi phương án 1):** `.product-card__title { min-height: var(--stf-size-24) }` để hộp link ≥ 24 px (WCAG 2.5.8; lỗi `target-size`/`target-offset` có từ PRD-08 khi thẻ cuộn dưới header dính). Link là flex item của `.product-card__info` nên `min-height` có tác dụng; `display:block` thừa đã bỏ. **Mất:** mọi thẻ cao thêm +4 px (1440) / +6 px (375) so thiết kế; CSS +~30 B (trần giữ 10.650). Loại: B nới AC, C tách FIX, bỏ fix A (biên an toàn mỏng), sửa header PRD-04.
- **Đo axe ở vị trí nghỉ (Biên bản 2026-12-10, phương án 1, AC-T07-A1 trượt lần 2):** axe chạy khi phần tử focus nằm trong viewport và không bị header dính che. 2 vi phạm còn lại là artifact đo (tiêu đề dưới header dính; S4 prev lệch do script gỡ `qa-probe`). **Bẫy:** đo kiểu khác sẽ thấy lại 2 vi phạm này mà không phải lỗi theme (luật CLAUDE §13).

## 2. Tham số `render` (khớp khối `{% doc %}`)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm cần hiện |
| `id_prefix` | string | Không | — | Tiền tố id carousel (ví dụ `section.id`); id = `product-card-carousel-<prefix>-<product.id>`. Cần khi cùng sản phẩm có thể hiện 2 lần trên trang |
| `sizes` | string | Không | `(min-width: 768px) 25vw, 50vw` | Thuộc tính `sizes` của ảnh |
| `loading` | string | Không | `lazy` | `lazy` hoặc `eager`; chỉ áp cho ảnh đầu, ảnh khác luôn lazy |
| `fetchpriority` | string | Không | — | Chỉ `high` mới in `fetchpriority="high"`; giá trị khác in không gì |
| `quick_view` | boolean | Không | trống (falsy) | PRD-14. `true` khi trang đã in vỏ quick view ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)): link "Choose options" thêm `data-quick-view` và thẻ in `<script>` của `product-card.js` (`needs_card_js`). Trống: markup giữ y nguyên |

**PRD-14 `quick_view`.** Điều kiện: chỉ ảnh hưởng nhánh `card_action == 'options'` (sản phẩm nhiều biến thể, còn hàng). Nhánh `add` và `sold_out` không đổi. **Bẫy:** truyền `quick_view` mà trang KHÔNG in vỏ thì link có `data-quick-view` nhưng loader không tìm thấy `[data-quick-view-root]`, nên click vẫn là link thường (không lỗi). Ngược lại in vỏ mà không truyền `quick_view` thì không link nào mở được quick view. Nơi gọi duy nhất truyền cả hai từ cùng một setting `card_quick_view_show` ([main-collection-liquid.md](main-collection-liquid.md)).

**Quy ước nơi gọi (Biên bản T06):** hàng đầu (4 thẻ đầu) truyền `loading: 'eager'`, thẻ 1 thêm `fetchpriority: 'high'`; PRD-16 theo quy ước này. **Bẫy:** `loading`/`fetchpriority` là do nơi gọi quyết; không dựa vào `section.index`.

Nơi gọi cập nhật 2026-12-11 (Grep `render 'product-card'`): `sections/main-collection.liquid` (production, truyền `quick_view: settings.card_quick_view_show`) và fixture `sections/qa-product-card.liquid` (không truyền `quick_view`). Đoạn dưới là nơi gọi lúc viết PRD-08:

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
PRD-08b thêm vào cây trên (nhóm màu thay `ul` cũ):
```
div.product-card__media
  img.product-card__image--swatch ...      (do JS prepend khi chọn màu; --primary và --secondary)
  template[data-swatch-images="<id radio>"] (mỗi màu có ảnh khớp; ≤ 2 img.product-card__image--swatch)
fieldset.product-card__swatches.product-card__swatches--<vị trí>[data-product-card-swatches]
  legend.visually-hidden                    (tên option)
  { input.product-card__swatch-input[type=radio][name=swatch-<uid>][id=swatch-<uid>-<n>][value][data-swatch-url]
    + label.product-card__swatch[for] > span.visually-hidden } × tối đa card_swatches_max
  span.product-card__swatch-more            (khi còn màu ẩn)
```
Hợp đồng DOM/JS PRD-08b (đổi là gãy mà không báo lỗi):
| Phần tử/thuộc tính | Ai ghi | Ai đọc | Ý nghĩa |
|---|---|---|---|
| `input[data-swatch-url]` | Liquid | JS | Có thuộc tính này JS mới xử lý; giá trị là `href` mới của link |
| `template[data-swatch-images="<id>"]` | Liquid | JS (tìm theo `radio.id`) | Cặp ảnh của màu; **không có template khi không ảnh nào khớp** |
| `[data-swatch-selected]` trên `.product-card` | JS | CSS | Cờ **chỉ bật khi màu vừa chọn có template**; không template thì cờ tắt, thẻ về ảnh gốc |
| `.product-card__image--swatch` | Liquid (trong template) | JS (xóa lần chọn trước), CSS | Ảnh của màu; JS prepend vào `.product-card__media` |
| `.product-card__title`, `.product-card__button--options` | Liquid | JS | JS đặt lại `href` |
| Chọn thế này | Lý do (đã ghi nhận) |
|---|---|
| Tên là link, không có heading | Nơi gọi sở hữu dàn ý trang (`{% doc %}`) |
| Link tên phủ cả thẻ bằng `::after` | Không lồng nút trong link (kế hoạch §5) |
| Ảnh `alt=""` | Tên sản phẩm ở link ngay cạnh (ảnh trang trí) |
| `landmark: false` khi gọi carousel | Lượt A1 trượt `landmark-unique` (nhiều carousel trên trang); Biên bản 12-09: thêm tham số `landmark` vào [carousel-liquid.md](carousel-liquid.md), root thành `role=group` |
| ~~Swatch chỉ hiển thị (`<li>`), không bấm~~ (PRD-08) → PRD-08b: radio + label | Xem mục 1.4 |
| "Choose options" là `<a href=product.url>`; PRD-14: khi `quick_view` truyền vào thêm `data-quick-view` (Biên bản `docs/plans/quick-view.md`: vẫn là link thật khi chưa có JS/mở tab mới; icon `card_quick_view_icon` để sau, PRD-08c sẽ đổi điểm mở sang icon) | Xem [quick-view-js.md](quick-view-js.md) |
| `needs_card_js` = (`card_action == 'add'` hoặc `has_carousel`; PRD-08b: cả khi thẻ có nhóm màu — `if swatch_option` gán `true`, `snippets/product-card.liquid:152`, lead đối chiếu 2026-12-10) | Chỉ in `<script>` khi cần; mỗi thẻ in một thẻ script (giữ, Biên bản T07; JS tự chặn chạy hai lần). Ghi chú cho PRD-16 |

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
| `card_image_hover_zones`, `card_quick_add_icon`, `card_quick_view_icon` | có sẵn | Thẻ KHÔNG dùng (Q3 và [foundation-requests.md](foundation-requests.md)) | **Chưa nối** |
| `card_quick_view_show`, `card_quick_view_color_scheme` | có sẵn | Snippet KHÔNG đọc trực tiếp (Grep `settings.card_quick_view` trong file: 0). Nơi gọi đọc và truyền `quick_view` + `scheme` cho vỏ | **Ngay** nhưng ở `sections/main-collection.liquid` ([main-collection-liquid.md](main-collection-liquid.md)) |
| `card_quick_view_action` | **ĐÃ XÓA** (2026-12-11) | Quick view luôn modal | — |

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
| PRD-08b: `.product-card[data-swatch-selected] :is(.product-card__carousel, .product-card__image:not(.product-card__image--swatch))` → `display: none` | Ẩn carousel và ảnh gốc khi đã chọn màu có ảnh; `display:none` đưa luôn mũi tên carousel khỏi vòng Tab. Ảnh phụ của màu dùng lại luật hover/focus-within của `--secondary` (đổi 1↔2) |
| PRD-08b: `@media (hover: none)` đặt `.product-card .product-card__image--swatch.product-card__image--secondary` `opacity: 0` | Chạm để lại `:focus-within` trên thẻ, sẽ hiện ảnh 2; luật này giữ ảnh 1 (Biên bản T04, phương án A) |
| PRD-08b: ring chọn/focus vẽ trên `::after`; `forced-colors` đặt màu hệ thống tường minh | `forced-color-adjust: none` trên ô được `::after` kế thừa; ô giữ màu thật |
| Selector carousel trong thẻ có ≥ 3 class | Thắng `carousel.liquid` (bundle `styles.css` nạp sau) |
| Vòng focus tiêu đề vẽ trên `::after` (hai tông, inset) và track carousel vẽ trên `.product-card__media::after` | Slide `position: relative` che outline của track |
| `.product-card__status` `position: absolute`, `translate`, `opacity: 0` | Chữ trạng thái không dịch nút, vẫn được đọc |
| Cỡ chữ tiêu đề/giá `--stf-fs-md`/`--stf-lh-md` | Biên bản 12-09 "A" (13/20). **Lưu ý:** giá trị do người làm chọn trong Biên bản, designer chưa xác nhận bằng văn bản trong tài liệu này |

## 7. Hiệu năng và ngân sách
| Mục | Trần | Đo |
|---|---|---|
| CSS (min) | **10.650 B** (Biên bản PRD-08b T04, 2026-12-10; chuỗi trần 3.500 → 8.500 → 9.100 → 10.250 → 10.400 (T02) → 10.650) | **10.646 B** sau T07 (T04 đo 10.616 B; +30 B do fix A). Số từ báo cáo T06/T07; tài liệu này chưa tự chạy lại minify. Mốc PRD-08: 9.085 B |
| JS `product-card.js` | **≤ 1.280 B gzip** (Biên bản G2a 2026-12-09, từ 1.024; MẤT: bớt chỗ cho PRD-14) | 888 B gzip (T06-P3; mốc PRD-08 734 B). Xem [product-card-js.md](product-card-js.md) |
| JS toàn theme | ≤ 16 KB gzip | 13.308 B (T06-P3, 13 file `assets/*.js`, cận trên); PRD-08: 13,9 KB |
| CLS thẻ | ≤ 0,01 | 0 (T04 P1, T06a P2) |
| Ảnh tải lúc load | — | 59 → 29 sau T06a (PRD-08). PRD-08b, fixture 19 thẻ (Chromium, cache tắt, 3 lần, 375 và 1440): **35 request ảnh** (= 29 + 6 ảnh phân biệt của thẻ 15–19, suy từ hiệu số); **0 ảnh trong `template[data-swatch-images]` bị tải**. LCP là `img loading=eager`. CLS đổi ảnh = 0 (T04) |
| DOM | ≤ 45/thẻ, ≤ 60 có carousel | Chưa có số đo trong báo cáo nghiệm thu mà tôi đọc |

## 8. Khả năng truy cập
axe 0 vi phạm, 16 ô × 2 trình duyệt (T07 A1). PRD-08b: A1 ĐẠT S1–S4, S6 × 2 trạng thái × 1440/375 × Chromium/Firefox ở vị trí nghỉ; A4 ĐẠT (tiêu đề 24 px); nhóm radio có tên (`legend`); ≤ 6 điểm Tab/thẻ. CHỜ NGƯỜI: A2 NVDA/VoiceOver, A3 designer. Esc trả focus về nút Add (T07). "Added to cart" báo qua `aria-live` đúng 1 lần (C1-F2-4). Rating có chữ ẩn "Rated x out of 5". Giá giảm có chữ ẩn "Sale price"/"Regular price". Nút ≥ 44 px (`--stf-size-44`). Giá `--stf-scheme-text` (lệch ảnh chủ đích để đạt 1.4.3). Giới hạn đã biết: tương phản rating/vendor/sold-out/disabled mới tính từ token, chưa đo render (nợ AC-T02-A1); NVDA/VoiceOver CHỜ NGƯỜI (AC-T07-A2).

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
| P2 thứ tự nguồn (PRD-08b) | Luật `@media (hover: none)` giữ ảnh phụ của màu ở `opacity: 0` (gần cuối CSS) **thắng** luật `.product-card:focus-within .product-card__image--secondary { opacity: 1 }` (phía trên) chỉ nhờ THỨ TỰ NGUỒN: cùng độ đặc hiệu (3 class/pseudo-class). Code chưa có chú thích nhắc điều này. Đảo hai khối làm mất việc giữ ảnh 1 trên cảm ứng, không báo lỗi | P2, mở |
| Nợ kiểm PRD-08b | T01-N1 (S5 hết hàng), T01-N2 (alt trống), T01-N3 (không JS top/bottom; trang sản phẩm 404 vì chưa có product.json), T02-N1 (cỡ md/xl), profile Liquid T06-P2, Firefox/WebKit T01–T04, thẻ ≥ 3 màu; trả ở mốc template | XONG-NỢ-KIỂM |
| PRD-14: `quick_view` phụ thuộc `product-card.js` | Thêm một điều kiện `needs_card_js` ở nhánh `options`; đổi tên `data-quick-view` thì loader không bắt được link | Ghi, kiểm ở [product-card-js.md](product-card-js.md) mục 7 bước 12–13 |
| Locale ngôn ngữ khác | `locales/` chỉ có `en.default.json` và `en.default.schema.json` (Glob 2026-12-09): không có gì cần dịch | — |

## 10. Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .` → 0 error (5 warning `UnusedDocParam` cũ ở snippet khác).
2. Mở `?view=qa-product-card`: thẻ 1 có `fetchpriority="high"` ở ảnh 1; thẻ hàng đầu `loading="eager"`; thẻ khác `lazy`.
3. Thẻ ≥ 3 ảnh: HTML có đúng 3 `<template>` (slide 3, 4, 5) và chưa có `data-slides-ready`; sau hover đầu: 0 `<template>`, có `data-slides-ready`.
4. Thẻ 1 biến thể còn hàng: bấm Add → đúng 1 POST `/cart/add.js`, drawer mở với số lượng đúng, Esc trả focus nút Add.
5. CSS min ≤ 10.650 B (hiện 10.646 B, gần hết biên); `product-card.js` ≤ 1.280 B gzip (hiện 888 B).
6. CLS thẻ = 0 qua hover/thêm giỏ.
7. Tab một thẻ ≤ 5 điểm dừng khi chưa có swatch, ≤ 6 khi có nhóm radio (AC-T02-A2, AC-B3).
8. (PRD-08b) Thẻ có nhóm màu: có `fieldset[data-product-card-swatches]`, không radio nào `checked`; mỗi màu có ảnh khớp có đúng 1 `template[data-swatch-images]` với ≤ 2 `img.product-card__image--swatch`; Network lúc tải: 0 request ảnh template (fixture 19 thẻ = 35 request ảnh).
9. (PRD-08b) Chọn màu có template: `.product-card` có `data-swatch-selected`, carousel và ảnh gốc `display:none`; tiêu đề và "Choose options" có `href` chứa `?variant=`. Chọn màu không template: cờ tắt, ảnh gốc hiện lại, link vẫn đổi.
10. (PRD-08b) `.product-card__title` cao ≥ 24 px (computed height).
11. (PRD-14) `/collections/all` có `card_quick_view_show` bật: mỗi thẻ nhiều biến thể có `a.product-card__button--options[data-quick-view]` (báo cáo: 14 nút trên trang thật); tắt setting: 0 `data-quick-view`, link vẫn dẫn tới `product.url`. Thẻ `add` và `sold_out` không có `data-quick-view`.

Cập nhật tài liệu này khi: đổi hợp đồng `data-swatch-*`/`product-card__image--swatch`, đổi tham số `{% doc %}`, class hoặc `data-*`, thêm/đổi setting `card_*`, đổi cách đổ slide, đổi trần byte, có nơi gọi production (PRD-16), hoặc foundation áp hệ số bo góc.

## Câu hỏi mở
- Số liệu CSS 9.085 B và DOM/thẻ: lead cung cấp, tài liệu chưa tự đo; cần số DOM/thẻ từ perf-auditor.
- Cỡ chữ 13/20 cho tiêu đề và giá, tương phản giá lệch ảnh: designer xác nhận.
- Lý do chọn trần 5 ảnh/thẻ: Biên bản ghi "Q1 ok" nhưng không nêu lý do; cần hỏi chủ dự án.
- (PRD-08b) Kiểu ô "đã chọn" (viền 2 px token), ô tròn vs 16×24, +4/+6 px chiều cao thẻ do tiêu đề 24 px: designer xác nhận (T07-A3). Lý do chọn viền 2 px chưa được ghi nhận (Biên bản chỉ ghi "chờ designer xác nhận").
- (PRD-08b) P2 thứ tự nguồn quanh `hover:none`: thêm chú thích hay đổi selector? Cần css-builder/lead quyết.
- (PRD-08b) CSS 10.646 B và 888 B gzip lấy từ báo cáo, chưa tự minify. Profile Liquid `product-card` chưa có ms (nợ T06-P2).
- (PRD-08b) Chưa có nơi gọi production: chọn màu chỉ thấy ở fixture đến PRD-16.
- Số khóa `product_card.*` (18, đếm từ diff locale) cần giữ khớp khi sửa locale.
