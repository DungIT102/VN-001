# product-card-sizes.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-card-sizes.liquid`
Liên quan: [product-card-liquid.md](product-card-liquid.md) · [product-card-js.md](product-card-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/product-card-refine.md` (PRD-08d) · kế hoạch `docs/plans/product-card-hover.md` · báo cáo `docs/reports/product-card-hover.md` · spec `docs/specs/product-card-hover.md`

Snippet MỚI của PRD-08c (mã tạm), viết tay. Nó render một lưới size: `form.product-card__sizes` gửi tới `/cart/add`, trong đó `fieldset` + `legend` ẩn + một `button[name=id]` cho mỗi size. Nó được `product-card.liquid` gọi ở hai chỗ: lưới của màu hiện tại (in trong `.product-card__action`) và lưới của từng màu swatch (bọc trong `<template data-swatch-sizes>`). `product-card.js` bắt submit của form này và thêm giỏ bằng `fetch`; không JS thì form gửi bình thường.

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/product-card-hover.md`. Không generator.
- **Trách nhiệm duy nhất:** markup + CSS của MỘT lưới size (kể cả 3 chấm "đang thêm"). Không quyết lưới có hiện hay không (việc của `product-card.liquid`), không dựng bản đồ size (cũng do `product-card.liquid`), không gọi mạng.
- **Phụ thuộc tổ tiên `.color-*`:** ô đọc `--stf-scheme-text` và `--stf-scheme-bg` từ phần tử tổ tiên gần nhất có class `color-<scheme>`. Nơi gọi PHẢI đặt lưới trong một phần tử như vậy (`product-card.liquid` dùng `.product-card__action.color-<card_quick_add_color_scheme>`). **Bẫy:** gọi snippet ngoài phần tử scheme thì ô không có màu, không báo lỗi.
- **Bẫy ghép map:** `size_map` ghép bằng ký tự `~ ^ | @`; tên size được `url_encode` (và `~` thành `%7E`) ở `product-card.liquid` rồi `url_decode` ở đây. Đổi một phía là tên size có ký tự đặc biệt vỡ mà không báo lỗi.

## 1. Quyết định

### 1.1 Tách khỏi `product-card.liquid` (Biên bản 2026-12-11, sau T01b, người dùng "ok")
- **Vấn đề:** `product-card.liquid` đạt `LiquidComplexity` 132 > 120 (ngưỡng của theme check) và gom quá nhiều việc (CLAUDE §0.5 luật 1, luật 4: cùng markup lưới phải in ở hai nơi — lưới chính và template của từng màu).
- **Giải pháp:** snippet này nhận map đã dựng và token màu, in đúng một lưới; snippet sở hữu `{% stylesheet %}` của chính nó (tầng 3). `product-card.liquid` gọi trong vòng lặp `size_grid_job_list`, lấy kết quả bằng `capture`.
- **Ưu:** một markup lưới duy nhất cho cả lưới chính lẫn template swatch; CSS lưới đi cùng markup; file thẻ giảm độ phức tạp.
- **Nhược:** CSS lưới nằm file khác; selector lưới phụ thuộc class `.product-card__action` của thẻ; thẻ phải truyền map dạng chuỗi (định dạng ngầm, xem bẫy ghép map).
- **Cách khác đã cân nhắc:** Biên bản chỉ ghi quyết định tách, không ghi phương án thay thế: chưa xác minh (Câu hỏi mở).

### 1.2 Lưới là form thật, in sẵn (phương án A của Biên bản)
Xem bảng Được/Mất/Hợp A vs B ở [product-card-liquid.md](product-card-liquid.md) mục 1.5. Tóm lược: A in sẵn (DOM +~13 node/thẻ có lưới, chạy không JS); B (`<template>` nạp theo ý định) là dự phòng, cần IntersectionObserver +~0,5 KB JS và mất thêm giỏ khi không JS. Điều kiện chuyển sang B: A/B Perf mobile tụt có ý nghĩa so `dev` (T06-P1 đo p = 0,78: chưa đạt điều kiện).

### 1.3 Ô là `<button type=submit name=id value=<variant id>>`
- **Vấn đề:** cần biết ô nào được bấm khi một form có nhiều size.
- **Giải pháp:** mỗi ô là nút submit mang `name="id"` và `value` = variant id; JS đọc `event.submitter` và gọi `new FormData(form, button)` ([product-card-js.md](product-card-js.md)). Không JS: trình duyệt tự gửi `id` của nút bấm tới `/cart/add`.
- **Ưu:** không input ẩn đổi giá trị; thêm giỏ hoạt động khi không JS. **Nhược:** phụ thuộc `FormData(form, submitter)` (trình duyệt hiện đại; trình duyệt cũ chưa xác minh).
- **Cách khác:** radio + nút thêm: Biên bản không ghi; ràng buộc người dùng là "bấm ô size thì thêm luôn" (spec §1.1), nên không có bước chọn.

### 1.4 Chữ ô dùng preset `body-xs`, in hoa bằng CSS (commit f74f514)
Ô dùng class `body-xs` của `base.css` và `text-transform: uppercase` đặt trong `.product-card__size` (cùng độ đặc hiệu với `.body-xs`; bundle nạp sau `base.css` nên thắng). Cỡ chữ lấy từ preset (theo tên: không tự định nghĩa font-size, CLAUDE §3). **Mất:** chữ 11 px vs ~12 px của thiết kế còn là câu hỏi designer (báo cáo nghiệm thu, câu (r)).

### 1.5 FIX-13: lưới thẳng icon, ô bằng nhau, căn theo setting có sẵn (Biên bản 2026-12-11, người dùng "ok"; code fabfb68)
- **Vấn đề:** lưới phủ sát hai mép media, còn icon kính lúp cách mép 12 px nên hai cạnh phải lệch nhau; ô `flex: 1 1` giãn nên hàng cuối thiếu ô to hơn các hàng trên.
- **Giải pháp:** cột `.product-card__icons:has(.product-card__sizes)` chỉ đặt `inset-inline-start: var(--stf-space-12)` (mép cuối 12 px lấy từ luật gốc của cột), nên lưới cách mép 12 px hai bên, thẳng với icon (đo 375: `edgeDiffRight` 0, inset 12/12/12). Ô `flex: 0 0 calc((100% - gap*4) / 5)` không giãn; `.product-card__sizes-set` đặt `justify-content: var(--stf-card-content-align, left)`, nên hàng thiếu ô căn trái hoặc giữa theo setting có sẵn `card_content_alignment`. Bỏ `padding-inline` của ô (để bớt cắt "XXS" ở 375) và bỏ `margin-inline-end` bù của icon.
- **Ưu:** không thêm setting; ô đều nhau ở mọi hàng; icon và lưới thẳng cạnh.
- **Nhược (P2 còn mở):** (1) `justify-content: left` là giá trị vật lý, **không theo RTL**; (2) không còn padding nên nhãn dài bị cắt sớm bằng `text-overflow: ellipsis`; (3) ô ở 375 rộng **24,69 px**, sát ngưỡng 24 của WCAG 2.5.8: chỗ hẹp hơn (cột thẻ hẹp, 320) sẽ dưới 24 (đã có P2 "2XL" 23 px ở 320); (4) 2 hàng + icon che ~120 px ảnh trên mobile khi lưới hiện (Biên bản: mất chấp nhận).
- **Cách khác đã cân nhắc (Biên bản):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Căn theo `card_content_alignment` (chọn)** | Dùng setting có sẵn, không setting mới | Chỉ left/center; không căn phải | Có (CLAUDE §0.2 mục 1) |
| Căn đều (giãn ô) | Hàng đầy | Mâu thuẫn "ô bằng nhau" | Loại |
| Setting mới riêng cho lưới | Căn phải được | Thêm setting, trùng nghĩa setting toàn cục | Loại; căn phải để sau, phương án B là setting toàn cục |

### 1.6 FIX-14: ô size 32 px, bóng thay viền, ô hết hàng chữ mờ (Biên bản 2026-12-11, người dùng "ok chốt theo mặc định"; code 945d5d2)
- **Vấn đề:** viền đen + quầng trắng làm ô nặng và dày; ô 36 px (FIX-13) cao.
- **Giải pháp:** `min-height: var(--stf-size-32)` (đo 375 và 1440: cao 32 px). Viền `var(--stf-border-thin) solid transparent` (giữ độ dày 1 px) + `box-shadow: var(--stf-shadow-sm)`. `@media (forced-colors: active)`: `border-color: ButtonText`; ô hết hàng `color: GrayText; border-color: GrayText`. Ô hết hàng: `color: color-mix(in srgb, var(--stf-scheme-text) 40%, var(--stf-scheme-bg))` (đo: mỗi kênh ≈ 0,627 trên nền trắng), giữ `line-through`; `cursor: not-allowed` đến từ `button:disabled` của `base.css`, snippet không viết lại.
- **Ưu:** nhẹ hơn; forced-colors vẫn có ranh giới vì viền trong suốt được hệ thống vẽ lại.
- **Nhược:** (1) **ô size chỉ còn bóng trên ảnh trắng** (nền ô trắng, ảnh trắng: ranh giới yếu; P2 còn mở, tương phản chưa đo bằng công thức); (2) chữ hết hàng mờ khó đọc hơn trên ảnh tối (Biên bản: mất chấp nhận; WCAG 1.4.3 miễn phần tử vô hiệu); (3) `.product-card__status` trong `product-card.liquid` còn tính offset theo size-36, dư 4 px (P2).
- **Cách khác đã cân nhắc (Biên bản):**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Bóng `--stf-shadow-sm` + viền trong suốt (chọn)** | Nhẹ, forced-colors tự vẽ | Nút trắng chìm trên ảnh trắng | Có |
| Không bóng | Phẳng nhất | Nút trắng chìm hẳn vào ảnh nền trắng | Loại (loại B) |
| Hết hàng: nền xám | Rõ | Thêm màu ngoài scheme | Loại |
| Hết hàng: gạch chéo | Rõ | Thêm hình, khó với ô nhỏ | Loại |

### 1.7 FIX-49 (2026-12-24): form do `{% form 'product' %}` in
- **Vấn đề.** Từ 2026-12-24 Shopify từ chối tải lên file có `<form … action=…>` viết tay ("Invalid request").
- **Giải pháp** (người dùng: "chốt phương án B"). Dùng `{% form 'product', product, id: form_id, class: 'product-card__sizes', data-product-card-form: '' %}`. Snippet vì vậy cần thêm hai tham số `product` và `form_id`.
- **Vì sao phải truyền `form_id`.** Không truyền thì Shopify tự đặt `product_form_<product.id>`, trùng ngay khi một sản phẩm hiện hai lần hoặc có nhiều lưới theo màu. `product-card.liquid` ghép `SizeGrid-<card_uid>-<số thứ tự>`: 0 là lưới của màu lúc tải, 1 trở đi là lưới từng màu, tính cả lưới còn chờ trong `<template>`.
- **Ưu.** File tải lên được; đúng cách Shopify hướng dẫn. Đích gửi vẫn là `/cart/add`, JS không phải sửa.
- **Nhược.** Mỗi lưới thêm bốn ô ẩn (`form_type`, `utf8`, `product-id`, `section-id`). Trang `/collections/all`: HTML +5.680 B thô, +282 B gzip.
- **Bẫy.** Gọi thiếu `product` thì trang in "Liquid error: product form must be given a product".

## 2. Giao diện công khai (tham số `{% doc %}`)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm của các size; `{% form 'product' %}` cần nó (FIX-49) |
| `form_id` | string | Có | — | `id` của form. Phải khác nhau cho mỗi lưới trên trang, kể cả lưới trong `<template>` (FIX-49) |
| `size_map` | string | Có | — | Entry `<token><tên size url-encoded>^<variant id>^<true\|false>` nối liền nhau, một entry mỗi size |
| `map_token` | string | Có | — | Token mở entry của màu cần in, ví dụ `~#main=` hoặc `~red=`; entry màu khác bị bỏ qua |
| `option_name` | string | Có | — | Tên option size (legend ẩn và nhãn nút), ví dụ `Size` |

Đầu ra: một `form` (xem mục 3) hoặc **không in gì** khi map có < 2 size (`size_pieces.size > 1` là điều kiện). Ví dụ gọi (từ `{% doc %}`):
```liquid
{%- render 'product-card-sizes', product: product, form_id: size_grid_form_id, size_map: size_grid_map, map_token: '~#main=', option_name: size_option.name -%}
```
Nơi gọi (Grep `render 'product-card-sizes'`, 2026-12-24): `snippets/product-card.liquid` (trong vòng lặp `size_grid_job_list`: một lần cho `main`, mỗi màu swatch một lần), fixture `sections/qa-product-card-hover.liquid` (gitignored). Không có nơi gọi nào khác.

## 3. Cấu trúc HTML
```
form.product-card__sizes#<form_id>[action="/cart/add"][method=post][data-product-card-form]   ← {% form 'product' %}
  input[type=hidden] × 4                           ← Shopify tự in (form_type, utf8, product-id, section-id)
  fieldset.product-card__sizes-set
    legend.visually-hidden                         ← option_name
    button[type=submit].product-card__size.body-xs[name=id][value=<variant id>][aria-label=…]
    button….product-card__size--sold-out[disabled]  ← size hết hàng
```
| Thẻ | Vì sao |
|---|---|
| `fieldset` + `legend` ẩn | Nhóm nút có tên "Size" cho trình đọc màn hình (kế hoạch AC C5) |
| `button` có `aria-label` | Tên đọc được dài hơn chữ ô (ví dụ "Size: M, add to cart"); khóa `product_card.size_add_named` và `size_sold_out_named` |
| Hết hàng: `disabled` + class `--sold-out` | Không bấm được; gạch ngang bằng CSS; trạng thái cũng được nói ở `aria-label` nên không chỉ dựa vào màu/gạch |

## 4. CSS
`{% stylesheet %}` riêng (tầng 3). KHÔNG `{% style %}`. Gộp CSS thẻ (hai snippet) **14.396 B / trần 14.400 B min** (PRD-08d, báo cáo T02-P1; trước đó 13.536 / 13.600; riêng file này chưa đo).

**FIX-34 (Biên bản `docs/plans/mobile-real-device.md` mục 0, Phần 3, 2026-12-22): dưới 48em không còn lưới.** Vấn đề: người dùng thử trên iPhone 8 Plus, muốn ảnh thoáng và ít nút. Giải pháp: `@media (width < 48em) { .product-card__sizes { display: none } }`, áp cho mọi số size; luật 3 cột trên mobile đã gỡ. `--stf-product-card-size-cols` chỉ còn giá trị 5. Luật đặt trên class của chính lưới nên bản sao `product-card.js` chèn từ `<template>` khi đổi swatch cũng ẩn. **Nhược:** sản phẩm nhiều biến thể phải vào trang sản phẩm mới thêm vào giỏ; lưới vẫn nằm trong DOM. Lý do về cỡ ô: CSS notes trong code ghi ô quá nhỏ để chạm trên thẻ điện thoại. Chi tiết: [product-card-liquid.md](product-card-liquid.md) mục 1.10. Đoạn PRD-08d dưới đây là LỊCH SỬ.

**LỊCH SỬ (FIX-34 đã gỡ 3 cột và class "nhiều size"). PRD-08d (Biên bản 2026-12-18, người dùng "ok" phương án A): số cột là biến.** Vấn đề: lưới cố định 5 cột; ở 375 px ô F-6 chỉ 24,7×32 px. Giải pháp: `.product-card__size` khai `--stf-product-card-size-cols: 5`, `flex: 0 0 calc((100% - var(--stf-space-4) * (var(--stf-product-card-size-cols) - 1)) / var(--stf-product-card-size-cols))`, và `@media (width < 48em)` đặt `--stf-product-card-size-cols: 3`: ô ~43,8×32 px ở 375 (3 + 3 ô, đo F-6). `min-height` không đổi. `product-card.liquid` ẩn hẳn lưới dưới 48em khi sản phẩm có > 6 size (class gốc `product-card--sizes-many`), nên ở mobile chỉ có tối đa 2 hàng × 3 cột. Từ 48em: 5 cột, trần 10 như cũ. **Bẫy:** 3 cột chỉ đủ 2 hàng khi ≤ 6 size; ngưỡng 6 (`mobile_size_grid_max`) nằm ở `product-card.liquid`, số cột nằm ở file này. Đổi một nơi mà không đổi nơi kia thì lưới mobile thành 3 hàng hoặc ẩn sớm, không báo lỗi. Cách khác (Biên bản): B 4 cột/trần 8 (ô ~32 px), C giữ 5 cột (24,7 px): loại vì nhỏ hơn khuyến nghị 44 px. Chi tiết: [product-card-liquid.md](product-card-liquid.md) mục 1.8.
| Quy tắc | Lý do (comment trong code) |
|---|---|
| `.product-card__size` `--stf-product-card-size-cols: 5` | Số ô mỗi hàng dùng trong công thức độ rộng |
| `@media (width < 48em)`: `.product-card__sizes { display: none }` | FIX-34: ô quá nhỏ để chạm trên thẻ điện thoại |
| `.product-card__sizes-set` flex wrap + `justify-content: var(--stf-card-content-align, left)`; ô `flex: 0 0 calc((100% - gap*4) / 5)` | Hàng 5 ô bằng nhau, không giãn; 10 size = 2 dòng; hàng thiếu căn theo setting (FIX-13) |
| Viền `transparent` (1 px) + `box-shadow: var(--stf-shadow-sm)` | Không còn viền đen/quầng trắng (FIX-14); viền trong suốt giữ độ dày để forced-colors vẽ lại |
| `min-height: var(--stf-size-32)`, `padding-inline: 0` | Ô cao 32 px; vùng chạm ≥ 24 px (WCAG 2.5.8): cao 32, rộng 24,69 ở 375 |
| `--sold-out`: `color-mix(... 40% ...)` + `line-through` | Ô hết hàng chữ mờ, vẫn gạch ngang |
| `text-overflow: ellipsis` | Tên dài ("One size"): tên đầy đủ nằm ở `aria-label` |
| `:focus-visible`: halo rộng `--stf-border-bold * 3`, `z-index: var(--stf-z-raised)` | Vòng focus 2 px của `base.css` đọc được trên mọi ảnh; không bị ô kế cận che |
| `[data-loading]`: nền = chữ scheme, chữ `transparent`, `::before`/`::after` là 3 chấm (`::before` là chấm ngoài + bản sao `box-shadow`, `::after` là chấm giữa lệch pha nửa chu kỳ), chỉ `transform` | Ô giữ kích thước khi thêm giỏ; chu kỳ = `--stf-duration-base * 3` (Q5 designer chưa xác nhận) |
| `@media (prefers-reduced-motion: reduce)` tắt `animation` | Chấm đứng yên |
| `@media (hover: hover)` đảo màu khi hover (trừ `:disabled`, `[data-loading]`) | `:hover` dính trên cảm ứng |
| `@media (forced-colors: active)`: `border-color: ButtonText` (hết hàng: `GrayText` cả chữ và viền); `outline` Highlight khi hover; `[data-loading]` dùng `ButtonText`/`ButtonFace` | Chấm thứ ba (box-shadow) bị forced colors bỏ (đo: computed `none`); còn 2 chấm vẫn thấy trạng thái |

## 5. JavaScript
Không có JS riêng. Hành vi do [product-card-js.md](product-card-js.md) (listener `submit`, đặt `data-loading` + `aria-disabled` trên nút bấm; thay lưới khi đổi màu). **Hợp đồng:** class `.product-card__sizes`, `[data-product-card-form]`, `[data-loading]` là điểm JS/CSS gặp nhau.

## 6. Khả năng truy cập
Báo cáo T07-A1 (Chromium + Firefox, 375/1440): axe 0; Tab → kính lúp → ô → drawer → Esc về đúng ô; trạng thái qua `role=status` của thẻ. P2: ô "2XL" 23 px ở 320 trên Chromium, qua 2.5.8 nhờ khoảng cách. Nợ: forced-colors 375 (AC-T02b-A1); lưới đủ 10 size chưa có dữ liệu (AC-T02b-N2); CHỜ NGƯỜI: NVDA/VoiceOver. FIX-13/14 (375 và 1440): axe 0 vi phạm lúc nghỉ và Tab, `targetSizePasses` 13, focus ring `solid 2px`, `z-index` 1. Tương phản biên theo scheme khác ngoài scheme-1: chưa kiểm.

## 7. Phạm vi ảnh hưởng
| Đổi | Ảnh hưởng |
|---|---|
| Tên class `.product-card__size*`, `.product-card__sizes*` | `product-card.js` (`grid.classList.contains('product-card__sizes')`), CSS của thẻ (`:has(.product-card__sizes)` trong `product-card.liquid`) |
| Khóa `product_card.size_add_named`, `size_sold_out_named` | Chỉ hiện chuỗi thiếu dịch nếu lệch; biến `option`, `size` |
| Tham số/định dạng map | `product-card.liquid` (nơi sinh map) |
Xem [impact-map.md](impact-map.md).

## 8. Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .` → 0 error.
2. Thẻ có option Size 2–10 giá trị: đúng `n` `button[name=id]` (n = số size có variant), thứ tự theo option; size hết hàng `disabled` + `--sold-out`; tên có ký tự đặc biệt (ví dụ `S/M`, `2XL`) hiện đúng.
3. Map < 2 size → không in `<form>` (thẻ về chỉ kính lúp).
4. (Đo từ 48em; dưới 48em lưới ẩn từ FIX-34.) Ô cao 32 px (computed); viền 1 px `rgba(0,0,0,0)`, bóng `--stf-shadow-sm`; 10 size = 2 dòng; mép phải lưới = mép phải icon (lệch 0), cách mép media 12 px; hàng thiếu ô giữ cùng độ rộng và căn theo `card_content_alignment`; ô hết hàng: chữ mờ, gạch ngang, con trỏ `not-allowed`; forced-colors: viền ButtonText (hết hàng GrayText).
5. Bấm một ô còn hàng: ô có `data-loading` + `aria-disabled="true"`, chữ ẩn, 3 chấm; ô khác không đổi; POST `/cart/add.js` gồm đúng `id` của ô.
6. `prefers-reduced-motion: reduce`: 3 chấm đứng yên.
7. Tắt JS: bấm ô → trang `/cart` có đúng variant.
7b. (FIX-49) 0 "Liquid error" trong HTML; mọi `form[id^="SizeGrid-"]` trên trang có id khác nhau, đếm cả trong `<template>`.
8. CSS thẻ (cả hai file): PRD-08d đo 14.396 B min (trần 14.400); FIX-34 giảm thêm 6 B min ở hai file (số tuyệt đối sau FIX-34 chưa đo).
9. (FIX-34) 375/767 px: không thẻ nào có `.product-card__sizes` với rect > 0, kể cả sau khi đổi swatch; 768/1440: 5 cột như cũ.

Cập nhật tài liệu này khi: đổi tham số `{% doc %}`, định dạng `size_map`/`map_token`, class, `data-*`, khóa `product_card.size_*`, CSS 3 chấm hoặc trần byte, hoặc có nơi gọi mới, hoặc đổi số cột/ngưỡng ẩn 48em.

## Câu hỏi mở
- Cách khác cho việc tách snippet (1.1) và cho ô là nút submit (1.3): Biên bản không ghi; hỏi lead.
- (FIX-13/14, P2) `justify-content: left` không theo RTL; nhãn dài cắt sớm; ô 24,69 px ở 375 sát ngưỡng 24; ô size chỉ còn bóng trên ảnh trắng (tương phản chưa đo bằng công thức): hỏi lead/designer.
- Chữ ô 11 px vs ~12 px, ô hết hàng chỉ gạch ngang, chu kỳ 3 chấm (Q5): designer xác nhận.
- Kích thước byte riêng của file này (raw/min/gzip): chưa đo (báo cáo chỉ có tổng CSS thẻ).
- Snippet phụ thuộc `.color-*` của tổ tiên mà `{% doc %}` không khai; có nên thêm tham số scheme hay giữ phụ thuộc ngầm? Hỏi lead (CLAUDE §0.5 luật 3).
