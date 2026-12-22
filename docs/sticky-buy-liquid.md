# sticky-buy.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/sticky-buy.liquid`
Liên quan: [sticky-buy-js.md](sticky-buy-js.md) · [_product-buy-buttons-liquid.md](_product-buy-buttons-liquid.md) · [main-product-js.md](main-product-js.md) · [main-product-liquid.md](main-product-liquid.md) · kế hoạch `docs/plans/product-page-plus.md` · task `docs/tasks/product-page-plus-d.md` (T01b, T02, mục 3) · báo cáo `docs/reports/product-page-plus-d.md`

Snippet viết tay (PRD-19d). Nó in thanh mua dính ở đáy màn hình của trang sản phẩm: ảnh, tên, giá, nút đưa về phần chọn biến thể, và một nút mua. Máy chủ in sẵn mọi nội dung; [sticky-buy.js](sticky-buy-js.md) chỉ bật/tắt `data-visible`. CSS của thanh nằm ngay trong file (tầng 3).

**Trách nhiệm duy nhất:** markup và CSS của thanh mua dính.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator.
- **Bẫy:** các tên sau là hợp đồng với JS, đổi một nơi thì không báo lỗi: `<sticky-buy>`, `data-product-region="sticky"`, `data-sticky-options`, `data-notify-target`.

```
_product-buy-buttons (show_sticky_bar) ──render──> sticky-buy.liquid
                                                     │ <sticky-buy> + vùng "sticky"
main-product.js ──đổi biến thể──> thay vùng "sticky" (thẻ <sticky-buy> giữ nguyên)
sticky-buy.js   ──cuộn qua nút mua──> gắn data-visible ──> CSS đẩy thanh lên
```

## 1. Tham số, nơi gọi, đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | sản phẩm đang mua |
| `variant` | variant | không | `nil` | biến thể đang chọn; `nil` khi tổ hợp không tồn tại |
| `show_notify` | boolean | không | `false` | hết hàng thì nút là "Notify me" thay vì "Sold out" |
| `form_id` | string | có | — | id form mua mà nút "Add to cart" gửi |
| `notify_form_id` | string | có | — | id form "Notify me" (hoặc khung kết quả) |

**Nơi gọi** (Grep): chỉ `blocks/_product-buy-buttons.liquid`, khi `block.settings.show_sticky_bar` bật.

```liquid
{%- render 'sticky-buy', product: buy_product, variant: buy_variant, show_notify: block.settings.show_notify, form_id: buy_form_id, notify_form_id: notify_form_id -%}
```

Snippet gọi tiếp: `media-for-color`, `product-price`, `icon` (`cart`, `email`, `chevron-down-small`). Khóa dịch: `products.sticky_bar.label`, `products.sticky_bar.change_options`, `products.product.add_to_cart`, `products.notify.toggle`, `products.product.sold_out`.

**Setting.** Snippet không đọc setting. Setting điều khiển nó là `show_sticky_bar` của block gọi (checkbox, mặc định bật, hiệu lực Ngay).

## 2. Cấu trúc HTML
```
sticky-buy.sticky-buy
├─ div[data-product-region="sticky"]              (bị thay khi đổi biến thể)
│  └─ div.sticky-buy__bar[role=group][aria-label]
│     ├─ img.sticky-buy__media (alt="", lazy)     (bỏ nếu không có ảnh)
│     ├─ div.sticky-buy__info: p.sticky-buy__title + product-price
│     ├─ button.sticky-buy__options[data-sticky-options]   (bỏ nếu 1 biến thể)
│     └─ button.sticky-buy__button
└─ script sticky-buy.js (type="module")
```
`<script>` nằm ngoài vùng bị thay.

## 3. Quyết định
### 3.1 Snippet do block mua gọi, không đặt ở section
- **Vấn đề.** Thanh cần `show_notify` và `show_sticky_bar`, là setting của block. Section không đọc được.
- **Giải pháp.** `_product-buy-buttons` render snippet ngay sau vùng `buy`.
- **Ưu.** Dùng lại đúng id form và id Notify của block, không tính lại.
- **Nhược.** Ẩn block mua hàng thì mất luôn thanh. Thanh nằm trong cột thông tin nên chịu lớp xếp chồng của cột (mục 3.5).

### 3.2 Nút mua theo biến thể
| Biến thể | Nút | Thuộc tính |
|---|---|---|
| Còn hàng | Add to cart, icon `cart` | `type="submit" form="{{ form_id }}"` |
| Hết hàng, `show_notify` bật | Notify me, icon `email` | `type="button" data-notify-target` |
| Hết hàng và `show_notify` tắt, hoặc tổ hợp không tồn tại | Sold out | `disabled` |

- **Vấn đề.** Thanh là nút mua thứ hai, không được gửi sai biến thể hay tạo form thứ hai.
- **Giải pháp.** Nút gửi chính form gốc bằng thuộc tính `form`.
- **Ưu.** Một form, một số lượng, một đường thêm giỏ.
- **Nhược.** Nút nằm ngoài form nên không có `data-loading`; đã chấp nhận vì `isAdding` chặn bấm hai lần.

**Lưu ý:** icon `cart` là lựa chọn của người làm (video tham khảo không cho thấy trạng thái còn hàng ở mobile). Designer chưa xác nhận.

### 3.3 Nút chọn đưa về phần chọn, không phải bộ chọn thứ hai
- **Vấn đề.** Khách cuộn xa muốn đổi size/màu.
- **Giải pháp.** Một nút in các giá trị đang chọn, nối bằng " / ", kèm chữ ẩn "Change options". Chữ lấy từ `product.options_with_values` › `selected_value` vì tổ hợp không tồn tại thì không có `variant`.
- **Ưu.** Không có hai bộ chọn phải đồng bộ.
- **Nhược.** Đổi biến thể hay số lượng phải cuộn lên. Người dùng chấp nhận (Biên bản, đợt d: không ô màu, không ô số lượng, khác video desktop).
- **Cách khác.** Ô màu và ô số lượng trên thanh như video: không làm, theo quyết định trên. **Đừng thêm `[data-quantity-field]` vào thanh:** `product-form.js` lấy ô đầu tiên trong cột.

### 3.4 Ảnh
Thứ tự: ảnh của biến thể → ảnh đầu tiên khớp màu (`media-for-color`, duyệt tối đa 50 media) → ảnh đầu của sản phẩm. `widths: '100, 200'`, `sizes: '64px'`, `loading: 'lazy'`, `alt: ''` (tên sản phẩm đã có bằng chữ).

### 3.5 Đặt sát đáy bằng `position: fixed`
- **Vấn đề.** Thanh phải luôn ở đáy mà không làm trang xê dịch.
- **Giải pháp.** `fixed`, ẩn bằng `transform: translateY(100%)` + `visibility: hidden`; `z-index: calc(var(--stf-z-header) - 1)` để menu xổ của header vẫn đè lên.
- **Ưu.** Đúng video, CLS 0.
- **Nhược.** Banner cookie hoặc nút chat của app có thể che thanh. Ở kiểu lưới, cột thông tin `sticky` tạo ngữ cảnh xếp lớp nên [section phải nâng `z-index` của cột](main-product-liquid.md).
- **Cách khác** (task mục 3.4):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Sát đáy, `fixed` (chọn) | đúng video, CLS 0 | app có thể che thanh | Có |
| Lớp trên cùng (`popover`) | không lo xếp lớp | che banner cookie, khách không trả lời được | Không |

## 4. CSS: bảng tra và bẫy
| Selector | Làm gì | Vì sao |
|---|---|---|
| `.sticky-buy:is([data-visible], :has(:focus-visible))` | hiện thanh | không biến mất khi đang giữ focus bàn phím; `:is()` bỏ qua vế lạ nên trình duyệt thiếu `:has` vẫn có `data-visible` |
| `:root:has(.sticky-buy)` | `--stf-sticky-buy-space` | chiều cao thanh: 64 (ảnh) + 8 + đệm đáy + 1 viền |
| `body:has(.sticky-buy)` | `padding-block-end` cố định | footer không bị che; không theo `data-visible` nên không xê dịch |
| `:root:has(.sticky-buy[data-visible])` | `scroll-padding-bottom` | thanh không che phần tử đang focus (WCAG 2.4.11) |
| `.sticky-buy__bar button` | `scroll-margin-block-end` âm | bù lại để Tab trong thanh không làm trang tự cuộn |
| `.sticky-buy__bar` | `overflow-wrap: anywhere`, đệm `safe-area-inset-bottom` | chữ dài không làm rộng trang ở 320; vạch Home iPhone |
| `.sticky-buy__title` | một dòng, `ellipsis` | thanh không cao hơn `--stf-sticky-buy-space` |
| `@media (width < 48em)` | có nút chọn thì ẩn `__info`; nút mua chỉ còn icon | chữ nút ẩn kiểu visually hidden nên vẫn là tên nút; "Sold out" không có icon nên giữ chữ |
| `@media (min-width: 48em)` | chỉ còn chữ, ẩn icon | |
| `@media (scripting: none)` | ẩn thanh, bỏ đệm | không có JS thì thanh không bao giờ hiện |

- **Bẫy:** đổi chiều cao ảnh hoặc đệm thanh thì sửa cả công thức `--stf-sticky-buy-space`.
- **Nợ:** `.sticky-buy__button` chép token của `.product-form__submit` (class đó thuộc `snippets/product-form.liquid`). Sửa kiểu nút chính thì sửa cả hai.
- Chú thích "vì sao" nằm trong `{% comment %}` trên thẻ `{% stylesheet %}`. CSS snippet vào bundle của mọi trang; luật `:has(.sticky-buy)` chỉ có tác dụng nơi có thanh.

## 5. Khả năng truy cập, hiệu năng, biên
- `role="group"` có tên ("Quick buy"). Thanh ẩn là `visibility: hidden` nên không nhận Tab. Nút chọn cao tối thiểu `--stf-size-44`, nút mua `--stf-size-48`.
- axe 0 vi phạm khi thanh ẩn, Black/S, Red/S (T06a-A1, T07-A1; axe 4.14.1, 375 và 1440). Tương phản đo bằng công thức (T02-A1): không thấy số trong báo cáo, coi là chưa đo.
- **CHỜ NGƯỜI** (T07-A2): iPhone thật (vạch Home, thanh công cụ Safari; chưa có `viewport-fit=cover` nên đệm safe area có thể bằng 0), banner cookie/nút chat, NVDA/VoiceOver, theme editor (tắt thanh, thêm/xóa block).
- Đo T06 (Lighthouse mobile, `BLOCK=theme`, trung vị 5 lượt, trước Task.06a): tắt thanh LCP 2.736 ms, bật 2.702 ms, CLS 0.
- CSS: chưa đo riêng file này. T02 đo gộp 5 file 7.294 B min (trần 7.300).
- File: 9.856 B raw.

| Trạng thái | Kết quả |
|---|---|
| Sản phẩm một biến thể | không nút chọn; mobile vẫn hiện tên và giá |
| Tổ hợp không tồn tại | không giá, nút "Sold out" `disabled` |
| Không có ảnh | bỏ ô ảnh |
| Tên rất dài | cắt một dòng, tên đầy đủ vẫn trong DOM |

## 6. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error. `node tools/qa/stylesheet-comments.cjs`: 0 chú thích.
2. Trang sản phẩm nhiều biến thể, mới tải: đúng 1 `sticky-buy`, chưa có `data-visible`.
3. Cuộn qua nút mua ở 375: thanh hiện, chỉ thấy ảnh, nút chọn, nút icon. Ở 1440: thấy tên, giá, chữ nút.
4. Chọn biến thể hết hàng: nút "Notify me"; tắt `show_notify`: "Sold out" `disabled`.
5. Tắt `show_sticky_bar`: 0 `sticky-buy`, `body` không còn đệm đáy.
6. 320px, tên 40 ký tự: không cuộn ngang, nút mua còn trọn.
7. `node tools/qa/prd19d-action.cjs shift`: `layout-shift` = 0.

Cập nhật tài liệu này khi: đổi tham số, đổi `data-*`, đổi nơi gọi, đổi công thức chiều cao thanh hoặc kiểu nút chính.

## Câu hỏi mở
- Designer: icon `cart` ở nút "Add to cart" mobile đúng ý không (video không cho thấy)?
- T02-P1: gắn/gỡ thanh 3 lần, layout-shift = 0 ở 4 tổ hợp (`prd19d-action.cjs shift`, chạy lại 2026-12-23 trên 5191d8d, Chromium). T02-N3, T02-A1, T02-A2 đã qua cổng lúc commit b94174e nhưng số đo không được lưu.
