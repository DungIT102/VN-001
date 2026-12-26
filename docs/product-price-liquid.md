# product-price.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-price.liquid`
Liên quan: [variant-options-liquid.md](variant-options-liquid.md) · [product-form-liquid.md](product-form-liquid.md) · [product-form-js.md](product-form-js.md) · [quick-view-liquid.md](quick-view-liquid.md) · [en-default-json.md](en-default-json.md) · [unit-price-liquid.md](unit-price-liquid.md) · [impact-map.md](impact-map.md)

Snippet in giá của MỘT biến thể: giá hiện tại và, khi đang giảm, giá gạch ngang kèm chữ ẩn cho trình đọc màn hình. Viết tay, tầng 3 (CSS nằm trong `{% stylesheet %}` của chính snippet). Tách từ `sections/quick-view.liquid` ở PRD-17r để trang product (17b) dùng lại.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có script sinh.
- Hợp đồng với nơi gọi: class `product-price`, `product-price__current`, `product-price__compare` và custom property `--stf-product-price-margin-end`. Quick view đặt biến này ở `.quick-view__info`.
- Khi đổi markup giá, so lại HTML endpoint `?section_id=quick-view` (đây là cách PRD-17r chứng minh B7, xem [báo cáo](reports/product-form-core.md) nếu còn trong sổ làm việc).

## 1. Trách nhiệm và giao diện
Một trách nhiệm: in giá của một biến thể. Không in tiêu đề, không in badge, không tính thuế. Giá theo đơn vị (FIX-37) do `render 'unit-price', item: price_variant` in, đặt cuối trong `<p>` (xem [unit-price-liquid.md](unit-price-liquid.md)).

| Tham số `render` | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | Sản phẩm chứa biến thể |
| `variant` | variant | không | `product.selected_or_first_available_variant` | Biến thể cần in giá |
| `text_class` | string | không | `'body-2xl'` | Class preset chữ của giá (thêm ở PRD-19d) |
| `compare_class` | string | không | `'body-md'` | Class preset chữ của giá gạch ngang (PRD-19d) |

Đầu ra: một thẻ `<p class="product-price {{ price_text_class }}">`; không in gì nếu không có biến thể (`{%- if price_variant -%}`).

**Vì sao có hai tham số cỡ chữ.** Thanh mua dính (`snippets/sticky-buy.liquid`) cần giá nhỏ và truyền `text_class: 'body-sm', compare_class: 'body-sm'`. Cỡ vẫn lấy từ preset, snippet không tự khai `font-size`. Nơi gọi không truyền thì giữ `body-2xl`/`body-md`.

```liquid
{% render 'product-price', product: product, variant: product.selected_or_first_available_variant %}
```

## 2. Cấu trúc HTML
| Trạng thái | Markup |
|---|---|
| Không giảm | `<span class="product-price__current">` |
| Đang giảm (`compare_at_price > price`) | `span.visually-hidden` "Sale price" · `span.product-price__current` · `span.visually-hidden` "Regular price" · `<s class="product-price__compare {{ compare_text_class }}">` |

Vì sao có chữ ẩn: không có chúng, người dùng trình đọc màn hình nghe hai con số liền nhau mà không biết số nào là giá bán. Số gạch ngang chỉ là hiệu ứng thị giác. (Nguyên tắc a11y của dự án, CLAUDE §8; lý do chọn đúng thẻ `<p>`/`<s>` chưa được ghi nhận riêng, cần hỏi người viết T01.)

## 3. Khóa locale
| Khóa | Giá trị `en.default.json` | Dùng ở |
|---|---|---|
| `products.product.sale_price` | "Sale price" | chữ ẩn trước giá hiện tại (chỉ khi giảm) |
| `products.product.regular_price` | "Regular price" | chữ ẩn trước giá gạch ngang |
| `products.product.unit_price` | "Unit price" | chữ ẩn trong `snippets/unit-price.liquid` (chỉ khi có số đo) |

## 4. CSS và custom property
| Quy tắc | Giá trị | Ghi chú |
|---|---|---|
| `.product-price` | `display:flex; flex-wrap:wrap; align-items:baseline; gap:var(--stf-space-8)` | giá so sánh xuống dòng khi hẹp |
| `.product-price` margin | `margin-block-end: var(--stf-product-price-margin-end, 0)` | ngữ cảnh gọi quyết định khoảng cách |
| `.product-price__compare` | `color: var(--stf-scheme-text-secondary)` | |

| Custom property | Mặc định | Ai đặt |
|---|---|---|
| `--stf-product-price-margin-end` | `0` | `.quick-view__info` đặt `var(--stf-space-12)` (12 + gap 16 của cột = 28 bên dưới giá) |

Cỡ chữ lấy từ preset (mặc định `body-2xl`, `body-md`; nơi gọi đổi bằng `text_class`, `compare_class`), snippet không tự định nghĩa font-size.

## 5. Quyết định chính: tách thành snippet có CSS riêng
**Vấn đề.** Giá nằm cứng trong `sections/quick-view.liquid`; trang product (17b) cần cùng markup. Nhân đôi là vi phạm §0.5 luật 4 (kế hoạch loại phương án "PDP viết riêng").
**Giải pháp.** Snippet nhận `product`, `variant`; CSS tầng 3 đi theo; ngữ cảnh khác chỉnh qua custom property thay vì selector chọc class.
**Ưu.** Một nguồn markup; snippet chỉ vào bundle khi được render; 0 selector `.quick-view` trong CSS snippet (AC-T02-N2 của task).
**Nhược.** Quick view có thêm một lời gọi `render`; chủ đề khoảng cách phụ thuộc biến do cha khai (quên khai: margin 0, không báo lỗi).
**Cách khác đã cân nhắc.** PDP viết riêng không tách quick-view: bị loại (nhân đôi logic, §0.5 luật 4 P1, ~+4 KB JS; Biên bản chốt 2026-12-12). `product-card.liquid` có phần giá riêng chưa dùng snippet này: để ngoài phạm vi 17r (task: "KHÔNG làm `product-card.liquid`"); kế hoạch §10 ghi "giá dùng snippet mới nếu tách".

## 6. Nơi gọi (Grep)
| File | Cách gọi |
|---|---|
| `sections/quick-view.liquid` | `render 'product-price', product: product, variant: current_variant` |
| `blocks/_product-price.liquid` (từ PRD-30, thay `_product-info` đã xóa; xem [_product-price-liquid.md](_product-price-liquid.md)) | `render 'product-price', product: price_product, variant: price_variant` |
| `sections/cart-line-edit.liquid` | `render 'product-price', product: product, variant: current_variant` |
| `snippets/sticky-buy.liquid` | `render 'product-price', product: product, variant: variant, text_class: 'body-sm', compare_class: 'body-sm'` |

## Câu hỏi mở
- Lý do chọn `<p>`/`<s>` và việc không dùng `<del>`/`<ins>`: chưa được ghi nhận, hỏi người viết T01.
- ĐÃ ĐÓNG (FIX-37, người dùng chốt 2026-12-23): giá theo đơn vị đã hỗ trợ, xem [unit-price-liquid.md](unit-price-liquid.md).

## Tự kiểm tra / Checklist khi sửa
1. Chạy `shopify theme check --path .`: 0 error.
2. Mở quick view sản phẩm có giá so sánh: có 2 giá, chữ ẩn "Sale price"/"Regular price" nằm trong DOM; giá gạch ngang màu `--stf-scheme-text-secondary`.
3. Sản phẩm không giảm: chỉ 1 `span.product-price__current`, 0 `<s>`.
4. Khoảng dưới giá trong quick view vẫn 28 px (12 + 16) ở 1440 và 375.
5. `node tools/qa/stylesheet-comments.cjs`: 0 chú thích trong `{% stylesheet %}`.
6. `qa-unit-price` biến thể `500 ml`: trong `p.product-price` có đúng 1 `.unit-price` chứa `24.000₫/100ml`; `Sample`: 0.

Cập nhật tài liệu này khi: đổi tham số, đổi class, thêm trạng thái giá (đơn vị, khoảng giá), hoặc thêm/bớt nơi gọi.
