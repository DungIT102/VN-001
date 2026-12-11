# product-card-sizes.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-card-sizes.liquid`
Liên quan: [product-card-liquid.md](product-card-liquid.md) · [product-card-js.md](product-card-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/product-card-hover.md` · báo cáo `docs/reports/product-card-hover.md` · spec `docs/specs/product-card-hover.md`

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

## 2. Giao diện công khai (tham số `{% doc %}`)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `size_map` | string | Có | — | Entry `<token><tên size url-encoded>^<variant id>^<true\|false>` nối liền nhau, một entry mỗi size |
| `map_token` | string | Có | — | Token mở entry của màu cần in, ví dụ `~#main=` hoặc `~red=`; entry màu khác bị bỏ qua |
| `option_name` | string | Có | — | Tên option size (legend ẩn và nhãn nút), ví dụ `Size` |

Đầu ra: một `form` (xem mục 3) hoặc **không in gì** khi map có < 2 size (`size_pieces.size > 1` là điều kiện). Ví dụ gọi (từ `{% doc %}`):
```liquid
{%- render 'product-card-sizes', size_map: size_grid_map, map_token: '~#main=', option_name: size_option.name -%}
```
Nơi gọi (Grep `render 'product-card-sizes'`, 2026-12-11): `snippets/product-card.liquid` (trong vòng lặp `size_grid_job_list`: một lần cho `main`, mỗi màu swatch một lần), fixture `sections/qa-product-card-hover.liquid` (gitignored). Không có nơi gọi nào khác.

## 3. Cấu trúc HTML
```
form.product-card__sizes[action=routes.cart_add_url][method=post][data-product-card-form]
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
`{% stylesheet %}` riêng (tầng 3). KHÔNG `{% style %}`. Gộp CSS thẻ 13.536 B / trần 13.600 B min (báo cáo; riêng file này chưa đo).
| Quy tắc | Lý do (comment trong code) |
|---|---|
| `.product-card__sizes-set` flex wrap; ô `flex: 1 1 calc((100% - gap*4) / 5)` | Hàng 5 ô; 10 size = 2 dòng, dòng cuối ngắn giãn hết hàng |
| Viền = màu chữ scheme, halo `box-shadow` = nền scheme | Biên giữ ≥ 3:1 trên ảnh sáng và tối |
| `min-height: var(--stf-size-24)` | Vùng chạm ≥ 24 px (WCAG 2.5.8) |
| `text-overflow: ellipsis` | Tên dài ("One size"): tên đầy đủ nằm ở `aria-label` |
| `:focus-visible`: halo rộng `--stf-border-bold * 3`, `z-index: var(--stf-z-raised)` | Vòng focus 2 px của `base.css` đọc được trên mọi ảnh; không bị ô kế cận che |
| `[data-loading]`: nền = chữ scheme, chữ `transparent`, `::before`/`::after` là 3 chấm (`::before` là chấm ngoài + bản sao `box-shadow`, `::after` là chấm giữa lệch pha nửa chu kỳ), chỉ `transform` | Ô giữ kích thước khi thêm giỏ; chu kỳ = `--stf-duration-base * 3` (Q5 designer chưa xác nhận) |
| `@media (prefers-reduced-motion: reduce)` tắt `animation` | Chấm đứng yên |
| `@media (hover: hover)` đảo màu khi hover (trừ `:disabled`, `[data-loading]`) | `:hover` dính trên cảm ứng |
| `@media (forced-colors: active)`: `outline` Highlight khi hover; `[data-loading]` dùng `ButtonText`/`ButtonFace` | Chấm thứ ba (box-shadow) bị forced colors bỏ (đo: computed `none`); còn 2 chấm vẫn thấy trạng thái |

## 5. JavaScript
Không có JS riêng. Hành vi do [product-card-js.md](product-card-js.md) (listener `submit`, đặt `data-loading` + `aria-disabled` trên nút bấm; thay lưới khi đổi màu). **Hợp đồng:** class `.product-card__sizes`, `[data-product-card-form]`, `[data-loading]` là điểm JS/CSS gặp nhau.

## 6. Khả năng truy cập
Báo cáo T07-A1 (Chromium + Firefox, 375/1440): axe 0; Tab → kính lúp → ô → drawer → Esc về đúng ô; trạng thái qua `role=status` của thẻ. P2: ô "2XL" 23 px ở 320 trên Chromium, qua 2.5.8 nhờ khoảng cách. Nợ: forced-colors 375 (AC-T02b-A1); lưới đủ 10 size chưa có dữ liệu (AC-T02b-N2); CHỜ NGƯỜI: NVDA/VoiceOver. Tương phản biên theo scheme khác ngoài scheme-1: chưa kiểm.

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
4. Ô cao ≥ 24 px; viền 1 px; ở 375 hàng 5 ô, 10 size = 2 dòng.
5. Bấm một ô còn hàng: ô có `data-loading` + `aria-disabled="true"`, chữ ẩn, 3 chấm; ô khác không đổi; POST `/cart/add.js` gồm đúng `id` của ô.
6. `prefers-reduced-motion: reduce`: 3 chấm đứng yên.
7. Tắt JS: bấm ô → trang `/cart` có đúng variant.
8. CSS thẻ (cả hai file) ≤ 13.600 B min (đo 13.536).

Cập nhật tài liệu này khi: đổi tham số `{% doc %}`, định dạng `size_map`/`map_token`, class, `data-*`, khóa `product_card.size_*`, CSS 3 chấm hoặc trần byte, hoặc có nơi gọi mới.

## Câu hỏi mở
- Cách khác cho việc tách snippet (1.1) và cho ô là nút submit (1.3): Biên bản không ghi; hỏi lead.
- Chữ ô 11 px vs ~12 px, ô hết hàng chỉ gạch ngang, chu kỳ 3 chấm (Q5): designer xác nhận.
- Kích thước byte riêng của file này (raw/min/gzip): chưa đo (báo cáo chỉ có tổng CSS thẻ).
- Snippet phụ thuộc `.color-*` của tổ tiên mà `{% doc %}` không khai; có nên thêm tham số scheme hay giữ phụ thuộc ngầm? Hỏi lead (CLAUDE §0.5 luật 3).
