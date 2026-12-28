# outfit-set.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/outfit-set.liquid`
Liên quan: [outfit-set-js.md](outfit-set-js.md) · [product-set-js.md](product-set-js.md) · [outfits-liquid.md](outfits-liquid.md) · [_outfit-liquid.md](_outfit-liquid.md) · [product-card-js.md](product-card-js.md) · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 6 · task `docs/tasks/home-feedback-2.md`, `docs/tasks/home-feedback-3.md`

Snippet in các sản phẩm của một bộ: một khung lớn cho món đang chọn, một cột ảnh nhỏ để chọn món, và một nút thêm mọi món. Đó là một form thường gửi tới giỏ, mọi món đều có trong HTML nên mua được khi không có JS. Nó thay `product-set.liquid` (quyết định H2). Viết tay, sở hữu luôn CSS của mình.

**Trách nhiệm duy nhất:** markup và kiểu của một bộ. Chọn khung: [outfit-set-js.md](outfit-set-js.md). Thêm giỏ và giá: [product-set-js.md](product-set-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- **Nơi gọi phải làm thêm các việc sau**, thiếu thì không có lỗi nào hiện ra:
  1. In thẻ script của `product-card.js`, `product-set.js`, `outfit-set.js`.
  2. In một `p[role="status"][data-product-set-notice]` luôn nhìn thấy.
  3. Đặt snippet trong khung có bề rộng xác định: `.sn-outfit-set` là `container-type: inline-size`, `cqi` và `@container` tính theo nó.
  4. Khi `card_quick_view_show` bật: in `template[data-quick-view-template]` chứa khung quick view.

## 1. Tham số và đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `products` | object | có | — | Danh sách sản phẩm, ví dụ setting `product_list` |
| `id_prefix` | string | có | — | Duy nhất trên trang; dùng trong mọi `id` |
| `set_name` | string | không | rỗng | In vào `data-set-name`; snippet tự `escape` |

```liquid
{% render 'outfit-set', products: block.settings.products, id_prefix: prefix, set_name: 'Weekend' %}
```

Nơi gọi duy nhất (Grep 2026-12-28): `blocks/_outfit.liquid`. Không có sản phẩm hiển thị được thì snippet in **rỗng**.

Setting toàn theme được đọc: `page_width` (tính `sizes`), `card_quick_view_show`, `card_quick_view_icon` (đổi `expand`→`zoom-in`, `magnifier`→`search`, `eye`→`zoom-in` như `product-card`).

```
<outfit-set class="sn-outfit-set" data-tabs-src>
  form#OutfitSetForm-<prefix> [data-product-set][data-set-name][data-text-adding|added|failed|partial]
    .sn-outfit-set__stage > div#OutfitSetPanel-<prefix>-<i> [data-set-item]
        media > img · [a.sn-outfit-set__quick-view[data-quick-view]] · a.sn-outfit-set__title · .sn-outfit-set__price
        span.sn-outfit-set__field[--empty] · input ẩn
    .sn-outfit-set__tabs [data-outfit-tabs] > a#OutfitSetTab-<prefix>-<i> [data-panel]   (từ 2 món)
    câu "not_included" · nút submit · p[role=status][data-set-status] · template[data-set-cart-link]
```

| Móc giá (`product-set.js` ghi vào) | |
|---|---|
| `data-set-price`, `data-set-price-current`, `data-set-price-compare`, `data-set-price-compare-value`, `data-set-price-unit`, `data-set-price-unit-value`, `data-set-sale-label` | |

| Khóa locale |
|---|
| `product_set.options_label`, `.option_with_price_html`, `.choose_options`, `.not_included`, `.add_all`, `.add_count`, `.partly_added`; `products.product.sale_price`, `.regular_price`, `.unit_price`, `.sold_out`, `.add_to_cart`; `product_card.quick_view_named`, `.adding`, `.added`, `.add_error`; `outfit_set.products_label`; `cart_drawer.view_cart` |

## 2. Mỗi món thuộc loại nào
| Loại | Điều kiện | Khung hiện gì | Vào giỏ |
|---|---|---|---|
| Hết hàng | `available == false` | Chữ "Sold out" | Không |
| Chỉ có link | `variants_count > 50` hoặc `requires_selling_plan` | Link "Choose options" | Không |
| Từ 2 biến thể | còn lại, `variants_count > 1` | `<select>` | Có |
| Đúng 1 biến thể (kể cả biến thể có tên) | còn lại | Input ẩn `items[n][id]`, không ô chọn | Có |

`items[n]` chỉ đếm món gửi được, liên tục từ 0. Biến thể được chọn sẵn hết hàng thì lấy biến thể còn hàng đầu tiên.

| Tình huống | Nút chính |
|---|---|
| Từ 2 món gửi được, không bỏ món nào | "Add all to cart" |
| Từ 2 món gửi được, có món bị bỏ | "Add {n} items to cart" |
| Đúng 1 món | "Add to cart" |
| Mọi món hết hàng | "Sold out", `disabled` |
| Không gửi được món nào nhưng còn món dạng link | Không in nút |

Không còn nút thêm từng món (như video mẫu): muốn mua lẻ thì bấm tên để sang trang sản phẩm.

## 3. Quyết định

### 3.1 Mọi khung nằm chung một ô lưới
- **Vấn đề:** đổi món mà khung cao khác nhau thì cả trang nhảy.
- **Giải pháp:** mỗi khung nằm ở cùng ô (`grid-row-start: 1; grid-column-start: 1`); `outfit-set.js` đặt `inert` cho khung không chọn, CSS ẩn bằng `visibility: hidden`.
- **Ưu điểm:** khung cao bằng khung cao nhất; đổi khung không xê dịch.
- **Nhược điểm:** món ngắn có khoảng trống. Luật phải viết hai lần: trong `@media (scripting: enabled)` và cho `[data-upgraded]`, vì Safari 16 và Chrome trước 120 có `inert` nhưng không hiểu `scripting`.

| Trạng thái | Hiển thị |
|---|---|
| Có JS, chưa `data-upgraded` | Chỉ khung đầu |
| Đã nâng cấp | Khung đang chọn |
| Tắt JS (`scripting: none`) | Mọi khung xếp dọc, ẩn cột tab |

### 3.2 Cột tab là link, DOM đặt khung trước tab sau
Tab in ra là link tới sản phẩm; JS nâng lên thành tab. Khung đứng trước cột tab trong DOM vì khớp thứ tự nhìn. `role="group"` + `aria-label` để hàng có tên khi chưa có JS.

### 3.3 Form `{% form 'product' %}` rồi gỡ ô `product-id`
Shopify không có loại form nhiều sản phẩm, và `action` viết tay từng bị từ chối khi tải lên. Snippet truyền món gửi được đầu tiên cho thẻ form rồi `remove_first` ô ẩn `product-id`, vì ô đó chỉ mang một món. **Bẫy:** đoạn gỡ khớp nguyên văn cách Shopify in ô; Shopify đổi cách in thì ô xuất hiện lại, mua hàng không hỏng.

### 3.4 In sẵn phần giá đang ẩn
Nếu một biến thể bất kỳ cần giá gạch hoặc đơn giá thì khung đó được in sẵn kèm `hidden`; mỗi `option` mang `data-price`, `data-compare-price`, `data-unit-price` đã định dạng. Vì vậy snippet không dùng `product-price` và `unit-price`, và vòng lặp nằm chung một file (`render` không trả giá trị về). Khóa `product_set.option_with_price_html` có đuôi `_html` nên tên biến thể phải `escape` trước khi truyền vào.

### 3.5 Câu báo bám đáy
`.sn-outfit-set__status` khi form có `[data-error]` hoặc `[data-success]` là `position: sticky` tại `var(--stf-sticky-buy-space, env(safe-area-inset-bottom))`; lúc khác thu còn 1×1 px (không `display: none` vì là vùng live). Các ô bấm được có `scroll-margin-block-end` để focus không bị che. `.sn-outfit-set__tab` thêm `scroll-margin-block-start` để vòng focus không bị cắt ở mép trên.

### 3.6 Không ô chọn cho một biến thể, nhưng vẫn chừa chỗ
- **Vấn đề:** ô chọn một giá trị là thừa (góp ý người dùng), nhưng bỏ đi thì chuyển giữa các món sẽ nhảy.
- **Giải pháp:** vòng lặp đầu đặt `set_has_select` trước khi in khung nào. Bộ có ô chọn thì mọi khung không có ô in `span.sn-outfit-set__field--empty` (cao tối thiểu 44 px, chứa luôn "Sold out" hoặc "Choose options"). Bộ không ô nào thì không chừa.
- **Ưu điểm:** tên, giá, ảnh, chiều cao khung xê dịch 0 px (T02-N1).
- **Nhược điểm:** tên biến thể duy nhất (ví dụ "Gold / S") không hiện ở thẻ; khách xem ở kính lúp hoặc trang sản phẩm. Ở 320 với chữ 200 %, thẻ "Choose options" trên Chromium cao hơn ô chọn (tên và giá vẫn lệch 0).

### 3.7 Sáu hàng chung bằng `subgrid`
- **Vấn đề:** tên dài hai dòng ở một món đẩy giá xuống so với món khác (đo được 22 px; ca cực đoan 289 px).
- **Giải pháp:** trong `@supports (grid-template-rows: subgrid)`, các khung dùng chung sáu hàng của stage: đệm trên, ảnh và kính lúp, tên, giá, ô chọn, đệm dưới. Mỗi hàng cao bằng món cao nhất. Khoảng cách là `margin` của từng phần, `row-gap: 0`.
- **Ưu điểm:** lệch 0 ở mọi cỡ, tên 1–20 dòng.
- **Nhược điểm:** bộ có một tên dài thì món tên ngắn có khoảng trống dưới tên. Trình duyệt không có `subgrid` giữ cách cũ (**CHƯA KIỂM**). Safari 16, Chrome 117–119 khi không JS mất khe 12 px giữa các thẻ xếp dọc (nợ).

### 3.8 Chữ to: dải ảnh nhỏ xuống dưới thẻ
- **Vấn đề:** chữ 200 % làm ô chọn cắt giá trị thành "…".
- **Giải pháp:** `@container (width < 14em)`. `em` của chính bộ, nên chỉ khớp khi **chữ to** làm khung quá hẹp, không khớp ở 320 chữ thường. Thẻ lấy cả hàng, ảnh nhỏ thành dải ngang xuống dòng được, padding ngang bỏ, mũi tên thu nhỏ.
- **Được:** "Metallic Gold / 5.5 US" đủ chữ. **Mất:** dải không còn nằm cạnh thẻ.
- Giá trị dài hơn dữ liệu thử vẫn có thể bị "…" (ô chọn gốc không xuống dòng được).

### 3.9 Kính lúp mở quick view
- **Giải pháp:** khi `card_quick_view_show` bật, mỗi khung **có ảnh** có `a[data-quick-view]` tới sản phẩm, tên truy cập có tên sản phẩm. Ẩn dưới 48em (quick view không mở ở đó, như thẻ sản phẩm). Từ 48em trong suốt, hiện khi rê chuột vào khung hoặc focus; màn cảm ứng luôn hiện.
- Nằm ở mép phải khung, ngang đáy ảnh, không nền ô; quầng mềm cùng màu nền giữ icon rõ khi lấn lên ảnh. Vì vậy `card_quick_view_color_scheme` không áp cho chỗ này (nó chỉ áp cho khung quick view).

### 3.10 Nền đồng nhất và màu chữ
Section `outfits` có setting `product_background`; khi có giá trị, section đặt hai nút chỉnh ở mục 4: nền (màu đặc đã trộn, vì màu có alpha chồng hai lớp ở ô chọn làm chữ khó đọc) và màu chữ trắng hoặc đen chọn bằng `color_contrast`. **Mất:** nền trong suốt không nhìn xuyên xuống scheme; merchant phải chọn màu khớp ảnh. Giá trị `color_contrast` và `color_mix` trên cửa hàng với màu có alpha: **CHƯA KIỂM**. Chi tiết: [outfits-liquid.md](outfits-liquid.md).

### 3.11 Tên sản phẩm cao đủ 24 px
`.sn-outfit-set__title` có padding dọc và margin âm bằng nhau (`--stf-local-…`): vùng chạm ≥ 24 px (WCAG 2.5.8) mà giá không xê dịch.

## 4. CSS
Toàn bộ nằm ở `{% stylesheet %}` (tầng 3); không có `{% style %}`.

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-sn-outfit-set-media-background` | Nền của khung, ảnh nhỏ, ô chọn, quầng kính lúp | `--stf-scheme-bg-secondary` | `sections/outfits.liquid` |
| `--stf-sn-outfit-set-media-color` | Màu chữ, icon, vòng focus, gạch chân tab trên nền đó | Màu của scheme | `sections/outfits.liquid` |

Biến của file khác: đặt `--stf-sn-button-min-height` (của `button.liquid`); đọc `--stf-sticky-buy-space` (của `sticky-buy.liquid`).

| Số trong CSS | Ý nghĩa |
|---|---|
| `min(100%, 64cqi)`, khung 4:5 | Ảnh lớn; `sizes` được tính theo tỷ lệ này |
| `max(var(--stf-size-44), min(var(--stf-size-80), 17cqi))` | Bề rộng cột tab cạnh thẻ, không dưới 44 px |
| `min(var(--stf-size-44), 19cqi)` | Ô tab khi dải ở dưới thẻ |
| `min-height: calc(125cqi - var(--stf-size-60))` từ 48em | Khung cao bằng ảnh bộ bên cạnh trừ nút; bỏ (0) trong `@container` |

`forced-colors`: ô chọn có viền lại, kính lúp bỏ quầng.

## 5. Khả năng truy cập và hiệu năng
| Hạng mục | Kết quả |
|---|---|
| a11y-auditor, theme dev (vòng 3) | axe 0; lượt đó FAIL vì ô chọn cắt giá trị, đã sửa (3.8) |
| V3, V4, V5 (vùng chạm tên; Shift+Tab không nằm dưới nút đóng; ảnh nhỏ focus thấy trọn) | ĐẠT, theme dev, Chromium |
| `select-fit.cjs` | FAIL=0 ở Chromium và WebKit với bản cuối; Firefox FAIL=0 ngay trước lần chỉnh cuối |
| NVDA, VoiceOver | CHỜ NGƯỜI |
| CSS | `outfit-set` 1.576 → 1.785 B gzip sau K1–K4; các lần sửa V sau đó **chưa đo riêng** |
| Ảnh | đều `loading="lazy"` |

Bộ thứ hai của outfits nằm ở tab ẩn, `select-fit.cjs` không đo. Nợ từ đợt trước: đổi biến thể không đọc giá mới; tên tab của món hết hàng không nói là hết hàng.

## 6. Tự kiểm tra khi sửa file này
1. `shopify theme check --path .`: 0 lỗi.
2. `node tools/qa/home-feedback-3.cjs chromium 1440` và `chromium 375`: FAIL=0.
3. `node tools/qa/select-fit.cjs chromium`: FAIL=0.
4. Chuyển giữa món có và không có ô chọn: tên, giá, ô chọn, chiều cao khung lệch 0 px; kể cả bộ có một tên hai dòng.
5. Bộ có một món hết hàng và hai món mua được: nút ghi "Add 2 items to cart", HTML có đúng `items[0]`, `items[1]`.
6. Bộ một sản phẩm: không có cột tab. Sản phẩm một biến thể: 0 `select`, có input ẩn `items[n][id]`.
7. 320 px, 375 chữ 200 %: không cuộn ngang; ở 375 chữ 200 % dải ảnh nhỏ nằm dưới thẻ.
8. Tắt JS: mọi khung xếp dọc, cột tab ẩn, gửi form thì giỏ đủ món.

`outfits-a11y.cjs`, `outfits-nojs.cjs`, `outfits-resilience.cjs` còn viết cho markup cũ (nợ).

Cập nhật tài liệu này khi: đổi tham số, móc `data-set-*` hoặc `data-outfit-*`, ngưỡng 50 biến thể, nút chỉnh công khai, mốc `14em`, hoặc thêm nơi gọi.

## Câu hỏi mở
- Ngưỡng 50 biến thể (lead trả lời 28-12): ô chọn in thẳng vào HTML của trang nên giữ thấp cho trang nhẹ; 50 cũng là giới hạn vòng lặp không phân trang theo tài liệu Shopify. Nhiều hơn thì thẻ dẫn tới trang sản phẩm.
