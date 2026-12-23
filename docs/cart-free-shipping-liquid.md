# cart-free-shipping.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/cart-free-shipping.liquid`
Liên quan: [cart-summary-liquid.md](cart-summary-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [main-cart-liquid.md](main-cart-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-essentials.md`

Snippet in câu "còn thiếu X để được miễn phí vận chuyển" kèm thanh tiến độ, hoặc câu "đã đạt" (PRD-20a). Viết tay, tầng 3 (tự sở hữu CSS). Máy chủ in HTML; không có JS riêng. Nơi gọi: ngăn giỏ và trang `/cart`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật, rồi Biên bản chốt `docs/plans/cart-essentials.md` mục 5. Không generator.
- **Thanh này CHỈ là lời nhắc. Phí vận chuyển thật do Shopify tính**, đặt ở Settings > Shipping and delivery. Theme không đọc được mức đó. Đổi một bên mà quên bên kia thì khách thấy "miễn phí" nhưng vẫn bị tính tiền.

## 1. Dành cho chủ cửa hàng
| Việc | Cách làm |
|---|---|
| Đặt mức miễn phí | Tạo một "sản phẩm mốc" có giá đúng bằng mức. Vào Theme settings, nhóm Cart, chọn nó ở **Free shipping threshold product**. Theme lấy giá của **biến thể đầu tiên** |
| Vì sao mức là giá sản phẩm, không phải ô gõ số | Giá sản phẩm đổi theo tiền tệ khách chọn (theo yêu cầu giao việc PRD-20a). Một con số gõ tay thì không |
| Mức cho khách quốc tế | Ô **Free shipping threshold product (international)**. Dùng khi nước khách chọn khác nước của cửa hàng. Để trống thì dùng mức chung |
| Tắt thanh | Bỏ tick **Show free shipping bar** |
| Phí thật | Đặt riêng trong Settings > Shipping and delivery, khớp với giá từng sản phẩm mốc |

**Bẫy:**
- Khách quốc tế được nhận theo **nước khách chọn trên web**, không theo địa chỉ giao (giới hạn đã chấp nhận, Biên bản 2026-12-23).
- Đổi giá sản phẩm mốc thì phải đổi cả mức phí ship tương ứng.
- Store dev (Biên bản chốt): miễn phí từ 2.500.000₫ trong nước, 5.000.000₫ quốc tế.
- Ô mức chung để trống mà ô quốc tế đã chọn: khách trong nước không thấy thanh, khách quốc tế vẫn thấy.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `threshold_product` | product | không | lấy từ setting | Ghi đè sản phẩm mốc. **Khi truyền, thanh vẫn hiện dù setting tắt** |
| `text_only` | boolean | không | `false` | Chỉ in câu chữ, không markup (để ghép vào chuỗi đọc của vùng live) |

Không có tham số `class` (khác với `cart-summary`).

```liquid
{% render 'cart-free-shipping' %}
```
| Nơi gọi (Grep 2026-12-23) | Cách gọi |
|---|---|
| `sections/cart-drawer.liquid` | một lần `text_only: true` (trong `capture`), một lần in thanh trên danh sách |
| `sections/main-cart.liquid` | hai lần `capture`: thanh (`shipping_bar`) và chữ (`shipping_text`) |
| `sections/qa-cart-essentials.liquid` | fixture kiểm thử (gitignored), nơi duy nhất truyền `threshold_product` |

Đầu ra:
```
label.sn-cart-free-shipping
  span.sn-cart-free-shipping__message.body-sm
  progress.sn-cart-free-shipping__bar   max=<ngưỡng>  value=min(tổng giỏ, ngưỡng)
```

## 3. Quyết định
### 3.1 Khi nào không in gì
Không in khi: setting tắt (và không truyền `threshold_product`), không có sản phẩm mốc, giá mốc ≤ 0, giỏ trống, hoặc `cart.requires_shipping` sai (giỏ không cần giao hàng). "Còn thiếu" = ngưỡng − `cart.total_price`; lớn hơn 0 thì dùng `cart.free_shipping.remaining`, còn lại `cart.free_shipping.reached`. Ví dụ mốc 2.500.000, giỏ 2.000.000: còn thiếu 500.000, thanh đầy 80%.

### 3.2 Chọn mức trong nước hay quốc tế
- **Vấn đề.** Store có hai mức ship khác nhau; một ngưỡng duy nhất làm thanh sai với khách quốc tế (Biên bản 2026-12-23).
- **Giải pháp** (cách A, người dùng chốt): so `localization.country.iso_code` với `shop.address.country_code`; khác nhau và ô quốc tế có chọn thì dùng ô đó (`| default:` giữ mức chung khi trống). Snippet tự chọn nên nơi gọi không cần biết.
- **Ưu:** không JS. **Nhược:** theo nước đã chọn, không theo địa chỉ giao; chỉ có hai mức, không theo từng nước.

### 3.3 Vì sao tham số tên `threshold_product`, không phải `product`
`render` cô lập biến thường, nhưng snippet **vẫn đọc được đối tượng toàn cục**. Trên trang sản phẩm, `product` toàn cục luôn có giá trị. Nếu tham số tên `product`, lời gọi không truyền gì (ngăn giỏ có ở mọi trang) sẽ lấy sản phẩm đang xem làm mốc.

### 3.4 `money` phải `strip_html` trước khi vào `t`
```liquid
assign amount = remaining | money | strip_html
assign message = 'cart.free_shipping.remaining' | t: amount: amount
```
Định dạng tiền của store có thể chứa thẻ HTML. `t` escape giá trị nội suy, nên thẻ sẽ hiện thành chữ thô trên màn hình.

### 3.5 `<progress>` gốc trong `<label>`, không `aria-live`
- **Giải pháp.** `<label>` bọc câu và thanh, nên thanh có tên là câu đó và có giá trị. Không đặt `aria-live` hay `role="status"`: section đã ghép câu này vào chuỗi live của giỏ, thêm nữa sẽ bị đọc hai lần.
- **Ưu:** ngữ nghĩa có sẵn. **Nhược:** phải viết CSS riêng cho từng engine (mục 4).
- **Escape:** chuỗi từ `text_only` đã qua `t`, nên nơi ghép dùng `escape_once`, không `escape`.

## 4. CSS (tầng 3)
| Quy tắc | Vì sao (chú thích trong file) |
|---|---|
| `__message`: `text-wrap: balance`, căn giữa | Câu hai dòng không để rơi một chữ |
| `::-webkit-progress-bar`, `::-webkit-progress-value`, `::-moz-progress-bar` viết riêng | **Gộp chung một danh sách selector thì trình duyệt bỏ cả khối** |
| Phần đầy dùng `--stf-scheme-text`, rãnh `--stf-scheme-border` | Phần đầy đạt ≥ 3:1 mọi scheme; rãnh chỉ trang trí vì câu chữ đã nêu số tiền |
| `@media (forced-colors: active)`: viền `CanvasText`, phần đầy `CanvasText` | Chế độ này thay màu nền của theme |

## 5. Khả năng truy cập và kiểm thử
axe 0 ở ngăn giỏ và `/cart`, 320 px không cuộn ngang (T07, Chromium, `docs/tasks/cart-essentials.md`). Firefox, WebKit, forced-colors, NVDA/VoiceOver: chưa kiểm hoặc chờ người. CSS của 4 file cụm tiền (2 snippet, `_cart-totals`, `cart-drawer`): 3.105 B min (T01-02a).

## 6. Tự kiểm tra khi sửa
1. Mốc P, giỏ rẻ hơn P: câu "You are X away…" với X = P − `total_price` của `/cart.js`; `value/max` lệch ≤ 0,01.
2. Giỏ đúng bằng P và giỏ 2 × P: câu "You have free shipping", `value` = `max`.
3. Giỏ trống, hoặc chưa chọn sản phẩm mốc: 0 phần tử `.sn-cart-free-shipping`.
4. Đổi sang nước ngoài khi ô quốc tế đã chọn: `max` = giá sản phẩm mốc quốc tế.
5. Bấm + ở ngăn giỏ và ở `/cart`: câu và thanh cập nhật; vùng live nhận đúng 1 chuỗi, không có `&amp;`.

Cập nhật tài liệu này khi: đổi tham số, đổi cách tính ngưỡng hay chọn nước, thêm setting `cart_free_shipping_*`, hoặc thêm nơi gọi.

## Câu hỏi mở
- Lý do lấy giá `variants.first` mà không phải biến thể còn hàng đầu tiên: task chỉ ghi quy tắc, không ghi lý do; hỏi lead.
- Giá sản phẩm mốc sau khi đổi tiền tệ có khớp mức ship Shopify quy đổi hay không: chưa xác minh.
