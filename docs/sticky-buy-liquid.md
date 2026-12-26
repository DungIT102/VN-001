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
`<script>` nằm ngoài vùng bị thay. Nút chọn có trong HTML khi sản phẩm có từ 2 biến thể; section không có khối chọn biến thể thì CSS ẩn nó (mục 3.6).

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

### 3.6 Section không có khối chọn biến thể (PRD-30)
- **Vấn đề.** Từ PRD-30 merchant xóa được khối chọn biến thể ([main-product-liquid.md](main-product-liquid.md) mục 3.6). Khi đó nút chọn trên thanh không dẫn tới đâu, còn ở mobile tên và giá lại bị ẩn để nhường chỗ cho nút.
- **Giải pháp.** Hai luật CSS dò `[data-product-region='picker']` trong `[data-main-product]`:

| Selector | Tác dụng |
|---|---|
| `[data-main-product]:not(:has([data-product-region='picker'])) .sticky-buy__options` | không có picker: ẩn nút chọn, mọi bề rộng |
| `[data-main-product]:has([data-product-region='picker']) .sticky-buy__info:has(+ .sticky-buy__options)` | dưới 48em: chỉ ẩn tên và giá khi có picker và có nút chọn ngay sau |

- **Ưu.** Không thêm tham số, không thêm JS; +132 B. Dò theo từng section sản phẩm, giống cách script dò.
- **Nhược.** Không có picker thì thanh không ghi tên biến thể (lead giữ, vì cột thông tin cũng không ghi). Trình duyệt không có `:has()` vẫn hiện nút.
- **Kiểm:** trang tĩnh 74 PASS; trước khi sửa 36 FAIL. Trang thật, Chromium, 375 và 1440 (`sticky:nopick`, 2026-12-26): đạt. WebKit, Firefox trên trang thật, 375: đạt các phép hành vi (ở Firefox, phép "0 lỗi console" đỏ vì cookie và script của Shopify trên 127.0.0.1, 0 lỗi của theme).

### 3.7 Chữ phóng 200 % (FIX-56, commit `70ac0e1d`, 2026-12-26)
- **Vấn đề.** Ở 375 với chữ 200 %, thanh cao khoảng 230 px trong khi chỗ chừa `--stf-sticky-buy-space` là 161 px, nên thanh che nội dung (`docs/tasks/home-h3.md`).
- **Giải pháp.** Bốn lớp: (1) ảnh, nút, khoảng hở có trần theo `vw`, bằng đúng phần chúng chiếm ở màn 320, nên cỡ chữ thường không đổi gì; (2) thanh hẹp dưới `15rem` thì ẩn ảnh trang trí; (3) chữ trên nút chọn tối đa 3 dòng; (4) thanh hẹp dưới `15rem` thì nút mua rộng tối đa 65 % và đệm ngang còn `--stf-space-4`, để nhãn dịch dài ("Nicht mehr verfügbar") xuống dòng thay vì ép nút chọn dưới 24 px.
- **Ưu.** Chỉ CSS; chữ được phần chiều rộng mà ảnh và nút nhường lại.
- **Nhược.** Tùy chọn dài bị cắt trên thanh; chữ đầy đủ vẫn trong DOM và ở khối chọn biến thể.
- **Vì sao `@container` mà không `@media`:** `rem` trong `@media` bỏ qua cỡ chữ gốc do trang đặt.
- **Kiểm** (`docs/tasks/fix-sticky-zoom.md`): trang thật, Chromium, 375 và 320 px, chữ 100 % và 200 %: 32/32 ca đạt; ở 200 % thanh cao 105–141 px so với chỗ chừa 161. Khi đo có ẩn header và nút "Add to cart" chính; nhãn dài là giả lập trong trang. WebKit 31/32 (ca trượt do script, chưa chạy lại). Firefox, iPhone, NVDA/VoiceOver: **CHƯA KIỂM**.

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
| `.sticky-buy__bar`, `.sticky-buy__media`, `.sticky-buy__button` | `min(<token>, <n>vw)`: 48 → 15vw, 64 → 20vw, 20 → 6.25vw, 12 → 3.75vw | trần khi chữ phóng to (3.7) |
| `.sticky-buy` | `container-type: inline-size`; `@container (width < 15rem)` ẩn `.sticky-buy__media` | 240 px ở cỡ chữ thường, hẹp hơn mọi điện thoại, nên chỉ tác dụng khi chữ to (3.7) |
| `@container (width < 15rem)` › `.sticky-buy__button` | `max-width: 65%`, đệm ngang `--stf-space-4` | nhãn dài xuống dòng, chừa chỗ cho nút chọn; đặt sau luật nút gốc để đệm thắng (3.7) |
| `.sticky-buy__options-value` | `-webkit-line-clamp: 3` | nhiều tùy chọn không làm thanh cao hơn chỗ chừa (3.7) |
| `[data-main-product]:not(:has([data-product-region='picker'])) .sticky-buy__options` | ẩn nút chọn | section không có picker (3.6) |
| `@media (width < 48em)` | có nút chọn và có picker thì ẩn `__info` (3.6); nút mua chỉ còn icon | chữ nút ẩn kiểu visually hidden nên vẫn là tên nút; "Sold out" không có icon nên giữ chữ |
| `@media (min-width: 48em)` | chỉ còn chữ, ẩn icon | |
| `@media (scripting: none)` | ẩn thanh, bỏ đệm | không có JS thì thanh không bao giờ hiện |

- **Bẫy:** đổi chiều cao ảnh hoặc đệm thanh thì sửa cả công thức `--stf-sticky-buy-space`.
- **Nợ:** `.sticky-buy__button` chép token của `.product-form__submit` (class đó thuộc `snippets/product-form.liquid`). Sửa kiểu nút chính thì sửa cả hai.
- Chú thích "vì sao" nằm trong `{% comment %}` trên thẻ `{% stylesheet %}`. CSS snippet vào bundle của mọi trang; luật `:has(.sticky-buy)` chỉ có tác dụng nơi có thanh.

## 5. Khả năng truy cập, hiệu năng, biên
- `role="group"` có tên ("Quick buy"). Thanh ẩn là `visibility: hidden` nên không nhận Tab. Nút chọn cao tối thiểu `--stf-size-44`, nút mua `min(--stf-size-48, 15vw)` (48 px từ màn 320 ở cỡ chữ thường).
- axe 0 vi phạm khi thanh ẩn, Black/S, Red/S (T06a-A1, T07-A1; axe 4.14.1, 375 và 1440). Tương phản đo bằng công thức (T02-A1): không thấy số trong báo cáo, coi là chưa đo.
- **CHỜ NGƯỜI** (T07-A2): iPhone thật (vạch Home, thanh công cụ Safari; chưa có `viewport-fit=cover` nên đệm safe area có thể bằng 0), banner cookie/nút chat, NVDA/VoiceOver, theme editor (tắt thanh, thêm/xóa block).
- Đo T06 (Lighthouse mobile, `BLOCK=theme`, trung vị 5 lượt, trước Task.06a): tắt thanh LCP 2.736 ms, bật 2.702 ms, CLS 0.
- CSS: chưa đo riêng file này. T02 đo gộp 5 file 7.294 B min (trần 7.300).
- File (`wc -c` trên đĩa, 2026-12-26): 12.697 B, gồm FIX-56 và PRD-30; chỉ có FIX-56 là 12.215 B.

| Trạng thái | Kết quả |
|---|---|
| Sản phẩm một biến thể | không nút chọn; mobile vẫn hiện tên và giá |
| Section không có khối chọn biến thể (PRD-30) | không thấy nút chọn; mobile vẫn hiện tên và giá; không ghi tên biến thể |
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
8. (PRD-30) Xóa khối chọn biến thể, 375: 0 nút chọn nhìn thấy, tên và giá hiện. Script: `tools/qa/product-blocks-page.cjs`, ca `sticky:nopick`.
9. (FIX-56) 375, chữ 200 %: chiều cao thanh không vượt `--stf-sticky-buy-space`; chữ thường: ảnh vẫn 48×64.

Cập nhật tài liệu này khi: đổi tham số, đổi `data-*`, đổi nơi gọi, đổi công thức chiều cao thanh hoặc kiểu nút chính.

## Câu hỏi mở
- Designer: icon `cart` ở nút "Add to cart" mobile đúng ý không (video không cho thấy)?
- T02-P1: gắn/gỡ thanh 3 lần, layout-shift = 0 ở 4 tổ hợp (`prd19d-action.cjs shift`, chạy lại 2026-12-23 trên 5191d8d, Chromium). T02-N3, T02-A1, T02-A2 đã qua cổng lúc commit b94174e nhưng số đo không được lưu.
