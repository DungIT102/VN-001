# product-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-form.liquid`
Liên quan: [variant-options-liquid.md](variant-options-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [product-form-js.md](product-form-js.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [product-card-js.md](product-card-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in form mua của một biến thể: `id` ẩn, ô số lượng tùy chọn, nút "Add to cart" và tùy chọn "Buy it now". Biến thể thiếu hoặc hết hàng thì chỉ có nút "Sold out" bị `disabled`, không có `id`. Form POST thẳng tới giỏ nên không JS vẫn mua được. Viết tay, tầng 3; `assets/product-form.js` gắn hành vi qua `data-product-form`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- Hợp đồng với JS: `form[data-product-form]`, `[name=id]`, nút có `name="return_to"` (Buy it now), nút submit còn lại là Add, `quantity-input` (`data-quantity-*`).
- **Trang product (17c) sẽ dùng `payment_button`** cho "Buy it now" (yêu cầu Theme Store, người dùng "ok" 2026-12-12); quick view GIỮ nút tự dựng này. Nghĩa là snippet này có thể phải tách nhánh khi 17c vào; lúc đó cập nhật tài liệu.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | Sản phẩm; `product.title` vào tên truy cập của ô số, `product.id` làm `key` |
| `variant` | variant | không | `product.selected_or_first_available_variant` | Biến thể cần mua |
| `show_quantity` | boolean | không | `false` | In `quantity-input` có nút −/+ |
| `show_dynamic` | boolean | không | `false` | In nút "Buy it now" (`return_to` = `<root>checkout`) |
| `form_id` | string | có | — | `id` của form; radio của [variant-options](variant-options-liquid.md) trỏ tới nó. **Duy nhất trên trang** |
| `id_prefix` | string | có | — | Truyền cho `quantity-input` làm tiền tố id ô số. **Duy nhất trên trang** |

Hai tham số `form_id`, `id_prefix` nằm ngoài giao diện gốc trong kế hoạch §6b: task Câu hỏi 4 đề xuất mặc định "có" (cần cho `form=` và id ô số). Xác nhận của chủ dự án: chưa thấy ghi nhận.

## 2. Cấu trúc HTML
| Trạng thái | Nội dung form |
|---|---|
| Còn hàng | `input[type=hidden][name=id]` · (nếu `show_quantity`) `quantity-input` · `.product-form__actions` chứa `button.product-form__submit[name=add]` "Add to cart" và (nếu `show_dynamic`) `button.product-form__buy[name=return_to]` "Buy it now" |
| Hết hàng / không có biến thể | `.product-form__actions` chứa `button.product-form__submit.product-form__submit--sold-out[disabled]` "Sold out"; **không** có `input[name=id]`, không có ô số lượng |

Gọi `quantity-input` với `quantity: 1, min: 1, name: 'quantity', stepper: true, key: product.id, id_prefix: id_prefix`. **Bẫy:** quên `name: 'quantity'` thì ô gửi `updates[]` (xem [quantity-input-liquid.md](quantity-input-liquid.md)).

Vì sao hết hàng bỏ `id` ẩn: form không thể gửi biến thể không bán được; nút bị `disabled` nên cũng không gửi. Khóa locale: bảng dưới.

| Khóa | Giá trị |
|---|---|
| `products.product.add_to_cart` | "Add to cart" |
| `products.product.buy_it_now` | "Buy it now" |
| `products.product.sold_out` | "Sold out" |

## 3. CSS và custom property
| Class | Vai trò |
|---|---|
| `.product-form` | grid `auto minmax(0,1fr)`, `gap` 8 |
| `.product-form .quantity-input` | cột 1, cao `var(--stf-product-form-quantity-height, var(--stf-size-44))` (hai class để thắng CSS của `quantity-input` bất kể thứ tự bundle) |
| `.product-form .quantity-input__button` | rộng `var(--stf-product-form-quantity-button-width, var(--stf-size-40))` |
| `.product-form__actions` | `display: contents` (nút tham gia grid của form) |
| `.product-form__submit`, `__buy` | nút chính theo token `--stf-button-*`, min-height `--stf-size-44` |
| `__buy`, `__submit--sold-out` | `grid-column: 1 / -1` (cả hàng) |
| `__submit--sold-out:disabled` | màu viền/chữ/nền phụ của scheme |
| `.product-form__submit[data-loading]` | mờ `--stf-opacity-50`, `cursor: progress` (kích thước giữ nguyên, focus giữ) |
| hover | chỉ trong `@media (hover: hover)`, loại `aria-disabled='true'` |
| forced-colors | viền `ButtonText` |

| Custom property | Mặc định | Ai đặt |
|---|---|---|
| `--stf-product-form-quantity-height` | `--stf-size-44` | ngữ cảnh gọi muốn đổi |
| `--stf-product-form-quantity-button-width` | `--stf-size-40` | như trên |

Lúc 17r, không ngữ cảnh nào đặt hai biến này (Grep `--stf-product-form-` chỉ thấy trong snippet): 17b/17c dùng.

## 4. Quyết định chính: một snippet form cho quick view và trang product
**Vấn đề.** Form mua nằm cứng trong `sections/quick-view.liquid`; PDP cần cùng logic trạng thái (còn/hết) và cùng nút.
**Giải pháp.** Snippet theo bảng trên; khác biệt theo ngữ cảnh đi qua tham số (`show_*`) và custom property, không selector chọc vào class.
**Ưu.** Một nguồn markup và CSS (kế hoạch: "một nguồn code"); không `<script>`/`{% javascript %}` trong snippet; trạng thái `data-loading` đã có nhà ở snippet.
**Nhược.** Quick view và PDP phải cùng đúng một markup nên 17c (`payment_button`) buộc tách nhánh; **bẫy** `form_id`/`id_prefix` trùng trang; hai tham số mới ngoài §6b.
**Cách khác đã cân nhắc** (chép từ Biên bản chốt 2026-12-12):
| Lựa chọn | Được | Mất |
|---|---|---|
| A (chọn): tách snippet + JS dùng chung | biến thể mượt, mở cart drawer, một nguồn code | sửa file PRD-14 nên phải kiểm hồi quy quick view; tổng JS cả theme vượt 16 KB |
| PDP viết riêng, không tách quick-view | không đụng PRD-14 | nhân đôi logic (§0.5 luật 4 P1), ~+4 KB JS |
| C: không JS, link `?variant=` tải lại trang | không JS | trải nghiệm kém, LCP chạy lại mỗi lần đổi biến thể |

## 5. Nơi gọi (Grep)
| File | Tham số |
|---|---|
| `sections/quick-view.liquid` | `variant: current_variant, show_quantity: true, show_dynamic: true, form_id: 'QuickViewForm-<id>', id_prefix: 'QuickView'` |
| Trang product (17c) | chưa có |

## Câu hỏi mở
- 17c: `payment_button` thay `product-form__buy` ở PDP bằng tham số mới hay nhánh riêng? Chưa quyết (task-planner, 17c).
- `show_dynamic: false` có làm `__submit` chiếm đủ hàng không? Chưa xác minh.
- Hai tham số `form_id`/`id_prefix`: chờ xác nhận chính thức.

## Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .`: 0 error.
2. Quick view sản phẩm còn hàng: 1 `input[name=id]`, 1 `[name=quantity]` min 1 value 1, nút Add và Buy it now.
3. Sản phẩm hết hàng: 0 `input[name=id]`, nút "Sold out" `disabled`, không CLS.
4. Tắt JS, bấm Add: 1 dòng mới trong `/cart.js`, đúng `variant id` (T01-N2).
5. Nút cao >= 44 px, stepper 40×42 (T07: P2 so với khuyến nghị 44×44).
6. Chạy `product-form.js`: Add bật `data-loading` + `aria-disabled="true"` rồi gỡ khi xong.

Cập nhật tài liệu này khi: đổi tham số, class, `data-*`, 17c dựng `payment_button`, hoặc có ngữ cảnh đầu tiên đặt `--stf-product-form-*`.
