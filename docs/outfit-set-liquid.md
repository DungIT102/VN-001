# outfit-set.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/outfit-set.liquid`
Liên quan: [outfit-set-js.md](outfit-set-js.md) · [product-set-js.md](product-set-js.md) · [outfits-liquid.md](outfits-liquid.md) · [_outfit-liquid.md](_outfit-liquid.md) · [product-card-js.md](product-card-js.md) · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 6 · task `docs/tasks/home-upgrade-10.md` (Task.05)

Snippet in các sản phẩm của một bộ: một khung lớn cho món đang chọn, một cột ảnh nhỏ để chọn món, và một nút thêm mọi món. Đó là một form thường gửi tới giỏ, mọi món đều có trong HTML nên mua được khi không có JS. Nó thay `product-set.liquid` (quyết định H2, 2026-12-28). Viết tay, sở hữu luôn CSS của mình.

**Trách nhiệm duy nhất:** markup và kiểu của một bộ. Chọn khung: [outfit-set-js.md](outfit-set-js.md). Thêm giỏ và giá: [product-set-js.md](product-set-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- **Nơi gọi phải làm thêm ba việc**, thiếu thì không có lỗi nào hiện ra:
  1. In thẻ script của `product-card.js`, `product-set.js`, `outfit-set.js`.
  2. In một `p[role="status"][data-product-set-notice]` luôn nhìn thấy, có `data-text-named` nếu truyền `set_name`.
  3. Đặt snippet trong khung có bề rộng xác định: `.sn-outfit-set` là `container-type: inline-size`, `cqi` tính theo nó.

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

```
<outfit-set class="sn-outfit-set" data-tabs-src>
  form#OutfitSetForm-<prefix> [data-product-set][data-set-name][data-text-adding|added|failed|partial]
    .sn-outfit-set__stage > div#OutfitSetPanel-<prefix>-<i> [data-set-item]
    .sn-outfit-set__tabs [data-outfit-tabs] > a#OutfitSetTab-<prefix>-<i> [data-panel]   (từ 2 món)
    câu "not_included" · nút submit · p[role=status][data-set-status] · template[data-set-cart-link]
```

## 2. Mỗi món thuộc loại nào
| Loại | Điều kiện | Khung hiện gì | Vào giỏ |
|---|---|---|---|
| Hết hàng | `available == false` | Chữ "Sold out" | Không |
| Chỉ có link | `variants_count > 50` hoặc `requires_selling_plan` | Link "Choose options" | Không |
| Nhiều biến thể | còn lại | `<select>` | Có |
| Một biến thể | `has_only_default_variant` | Input ẩn | Có |

`items[n]` chỉ đếm món gửi được, liên tục từ 0.

| Tình huống | Nút chính |
|---|---|
| Từ 2 món gửi được, không bỏ món nào | "Add all to cart" |
| Từ 2 món gửi được, có món bị bỏ | "Add {n} items to cart" |
| Đúng 1 món | "Add to cart" |
| Mọi món hết hàng | "Sold out", `disabled` |
| Không gửi được món nào nhưng còn món dạng link | Không in nút |

Không còn nút thêm từng món (mặc định H4, như video mẫu): muốn mua lẻ thì bấm tên để sang trang sản phẩm.

## 3. Quyết định

### 3.1 Mọi khung nằm chung một ô lưới
- **Vấn đề:** đổi món mà khung cao khác nhau thì cả trang nhảy.
- **Giải pháp:** mỗi khung `grid-area: 1 / 1`; `outfit-set.js` đặt `inert` cho khung không chọn, CSS ẩn bằng `visibility: hidden`.
- **Ưu điểm:** CLS 0, khung cao bằng khung cao nhất; đổi khung lệch 0 px (task, ba engine, trang tĩnh).
- **Nhược điểm:** món ngắn có khoảng trống. Luật `grid-area` phải viết hai lần: trong `@media (scripting: enabled)` và cho `[data-upgraded]`, vì Safari 16 và Chrome trước 120 có `inert` nhưng không hiểu `scripting`.

| Trạng thái | Hiển thị |
|---|---|
| Có JS, chưa `data-upgraded` | Chỉ khung đầu |
| Đã nâng cấp | Khung đang chọn |
| Tắt JS (`scripting: none`) | Mọi khung xếp dọc, ẩn cột tab |

### 3.2 Cột tab là link, DOM đặt khung trước tab sau
Tab in ra là link tới sản phẩm; JS nâng lên thành tab. Khung đứng trước cột tab trong DOM vì khớp thứ tự nhìn (lead chốt sau lượt a11y). `role="group"` + `aria-label` để hàng có tên khi chưa có JS.

### 3.3 Form `{% form 'product' %}` rồi gỡ ô `product-id`
Shopify không có loại form nhiều sản phẩm, và `action` viết tay từng bị từ chối khi tải lên (2026-12-24). Snippet truyền món gửi được đầu tiên cho thẻ form rồi `remove_first` ô ẩn `product-id`, vì ô đó chỉ mang một món. **Bẫy:** đoạn gỡ khớp nguyên văn cách Shopify in ô; Shopify đổi cách in thì ô xuất hiện lại, mua hàng không hỏng.

### 3.4 In sẵn phần giá đang ẩn
Nếu một biến thể bất kỳ cần giá gạch hoặc đơn giá thì khung đó được in sẵn kèm `hidden`; mỗi `option` mang `data-price`, `data-compare-price`, `data-unit-price` đã định dạng. Vì vậy snippet không dùng `product-price` và `unit-price`, và vòng lặp nằm chung một file (`render` không trả giá trị về). Khóa `product_set.option_with_price_html` có đuôi `_html` nên tên biến thể phải `escape` trước khi truyền vào.

### 3.5 Câu báo bám đáy
`.sn-outfit-set__status` khi `[data-error]` hoặc `[data-success]` là `position: sticky` tại `var(--stf-sticky-buy-space, env(safe-area-inset-bottom))`; lúc khác thu còn 1×1 px (không `display: none` vì là vùng live). Các ô bấm được có `scroll-margin-block-end: calc(var(--stf-size-148) + var(--stf-sticky-buy-space, 0px))` để focus không bị che. `.sn-outfit-set__tab` thêm `scroll-margin-block-start: var(--stf-space-4)` để vòng focus không bị cắt ở mép trên.

## 4. CSS
Toàn bộ nằm ở `{% stylesheet %}` (tầng 3); không có `{% style %}`.

**Nút chỉnh công khai:** không có. Biến của file khác: đặt `--stf-sn-button-min-height: var(--stf-size-44)` (của `button.liquid`); đọc `--stf-sticky-buy-space` (của `sticky-buy.liquid`).

| Số trong CSS | Ý nghĩa |
|---|---|
| `min(100%, 64cqi)`, khung 4:5 | Ảnh lớn; `sizes` được tính theo tỷ lệ này (`page_width × 3 / 10`, nhân phần bị cắt) |
| `max(var(--stf-size-44), min(var(--stf-size-80), 17cqi))` | Bề rộng cột tab, không dưới 44 px |
| `min-height: calc(125cqi - var(--stf-size-60))` từ 48em | Khung cao bằng ảnh bộ bên cạnh trừ nút |

## 5. Khả năng truy cập và hiệu năng
| Hạng mục | Kết quả |
|---|---|
| axe, bàn phím trên theme dev | 10-A1 ĐẠT (Chromium, 1440 và 375) |
| Đổi khung | CLS 0 (05-P1, trang tĩnh) |
| CSS | 899 B gzip sau đợt sửa `sua-ra-4` (task); đợt sửa focus sau đó **chưa đo riêng** |
| Ảnh | đều `loading="lazy"` (lead chốt: section không đứng đầu trang) |

Nợ đã ghi: đổi biến thể không đọc giá mới; tên tab của món hết hàng không nói là hết hàng; ở 768 và 375 với 6 món, cột ảnh nhỏ cao hơn ảnh bộ khoảng 90 px.

## 6. Tự kiểm tra khi sửa file này
1. `shopify theme check --path .`: 0 error.
2. `QA_PATH=/ node tools/qa/outfits-cart.cjs chromium 1440 all,setb,price,tabs`: giỏ đúng món, đúng biến thể.
3. Bộ có một món hết hàng và hai món mua được: nút ghi "Add 2 items to cart", có câu nêu tên món hết hàng, HTML có đúng `items[0]`, `items[1]`.
4. Bộ một sản phẩm: không có cột tab.
5. HTML của form không có `name="product-id"`; hai section cùng trang: 0 `id` trùng.
6. Tắt JS: mọi khung xếp dọc, cột tab ẩn, gửi form thì giỏ đủ món.
7. 320 px, chữ 200 %: không cuộn ngang; tab không dưới 44×44.

`outfits-a11y.cjs`, `outfits-nojs.cjs`, `outfits-resilience.cjs` còn viết cho markup cũ (nợ sau bản demo).

Cập nhật tài liệu này khi: đổi tham số, móc `data-set-*` hoặc `data-outfit-*`, ngưỡng 50 biến thể, hoặc thêm nơi gọi.

## Câu hỏi mở
- Vì sao ngưỡng là đúng 50 biến thể? Nguồn không nêu căn cứ. Cần lead xác nhận.
