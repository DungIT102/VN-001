# product-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-form.liquid`
Liên quan: [_product-buy-buttons-liquid.md](_product-buy-buttons-liquid.md) · [variant-options-liquid.md](variant-options-liquid.md) · [product-price-liquid.md](product-price-liquid.md) · [product-form-js.md](product-form-js.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [product-card-js.md](product-card-js.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Snippet in form mua của một biến thể: `id` ẩn, ô số lượng tùy chọn, nút "Add to cart" và tùy chọn "Buy it now". Biến thể hết hàng thì nút là "Sold out" bị `disabled`, ô `id` vẫn in nhưng cũng `disabled` nên không gửi đi (từ FIX-51). Tổ hợp không tồn tại thì không có ô `id`. Form POST thẳng tới giỏ nên không JS vẫn mua được. Viết tay, tầng 3; `assets/product-form.js` gắn hành vi qua `data-product-form`. Từ PRD-17c (2026-12-14) form dùng tag `{% form 'product' %}`, có thêm nhánh trang sản phẩm (ví `payment_button`, giữ stepper khi biến thể hết, form người nhận gift card, select dự phòng không JS); quick view chạy nhánh cũ. Từ PRD-27 (2026-12-25) trang sản phẩm có thêm banner trả góp Shop Pay (mục 4.7).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- Hợp đồng với JS: `form[data-product-form]`, `[name=id]`, nút có `name="return_to"` (Buy it now), nút submit còn lại là Add, `quantity-input` (`data-quantity-*`).
- **Trang product (17c) đã dùng `payment_button`** cho "Buy it now" (yêu cầu Theme Store, người dùng "ok" 2026-12-12); quick view GIỮ nút tự dựng `return_to`. Công tắc là tham số `use_payment_button`: **chỉ block `_product-buy-buttons` truyền `true`**. Quick view không truyền nên chạy đúng markup baseline 17r.
- Tag `{% form 'product' %}` thêm vài input ẩn (`form_type`, `utf8`, `product-id`) so với `<form>` thô trước 17c; quick view khác baseline đúng chừng đó (AC-T01-N4).
- **Bẫy:** nhánh quick view và nhánh PDP nằm chung một file. Sửa nhánh nào cũng phải kiểm lại cả hai (mục 5, [impact-map.md](impact-map.md)).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | Sản phẩm; `product.title` vào tên truy cập của ô số, `product.id` làm `key` |
| `variant` | variant | không | `product.selected_or_first_available_variant` | Biến thể cần mua |
| `show_quantity` | boolean | không | `false` | In `quantity-input` có nút −/+ |
| `show_dynamic` | boolean | không | `false` | In khu "Buy it now". Với `use_payment_button` thì là ví `payment_button`; không thì nút `return_to` = `<root>/checkout` (`routes.root_url \| append: '/checkout' \| replace: '//', '/'`, PRD-20b sửa lỗi `/fr` ra `/frcheckout`) |
| `use_payment_button` | boolean | không | `false` | PRD-17c. Cùng `show_dynamic: true`: in `{{ form \| payment_button }}` thay nút tự dựng. Còn là công tắc "đây là trang product": giữ stepper khi chỉ biến thể này hết hàng (`keeps_stepper`) và truyền `mark_min` cho `quantity-input`. Chỉ PDP truyền |
| `show_gift_card_recipient` | boolean | không | `false` | PRD-17c. Sản phẩm gift card: in form người nhận (mục 4.3) và **tắt** ví |
| `show_variant_fallback` | boolean | không | `false` | PRD-17c. In `<noscript>` chứa select mọi biến thể, đặt SAU `input[name=id]` ẩn (mục 4.4). Không in khi `product.has_only_default_variant` |
| `show_added_note` | boolean | không | `false` | PRD-20b. In `<p class="product-form__added body-sm" data-product-form-added aria-hidden="true" hidden>` ngay sau nút Add; `product-form.js` bật khi thêm xong mà trang ở lại. Chỉ để nhìn: vùng status của nơi gọi mới đọc. Chỉ PDP truyền |
| `show_payment_terms` | boolean | không | `false` | PRD-27. In banner trả góp `{{ form \| payment_terms }}` dưới các nút, chỉ khi biến thể còn hàng (mục 4.7). Chỉ PDP truyền |
| `form_id` | string | có | — | `id` của form; radio của [variant-options](variant-options-liquid.md) trỏ tới nó. **Duy nhất trên trang** |
| `id_prefix` | string | có | — | Tiền tố id ô số, select dự phòng và các input người nhận. **Duy nhất trên trang** |

Hai tham số `form_id`, `id_prefix` nằm ngoài giao diện gốc trong kế hoạch §6b: task Câu hỏi 4 đề xuất mặc định "có" (cần cho `form=` và id ô số). Xác nhận của chủ dự án: chưa thấy ghi nhận.

Giá trị gọi thật: quick view chỉ truyền các tham số ghi ở mục 5; PDP (`blocks/_product-buy-buttons.liquid`) truyền `show_added_note: true`, `show_payment_terms: true`, `use_payment_button: true`, `show_variant_fallback: true`, `show_gift_card_recipient: block.settings.show_gift_card_recipient`, `show_dynamic: block.settings.show_dynamic_checkout`, `show_quantity: block.settings.show_quantity`.

## 2. Cấu trúc HTML
| Trạng thái | Nội dung form |
|---|---|
| Còn hàng | `input[type=hidden][name=id]` · (nếu `show_variant_fallback` và nhiều biến thể) `noscript > .product-form__variant-fallback` · (nếu `show_quantity`) `quantity-input` · (nếu gift card + `show_gift_card_recipient`) `fieldset.product-form__recipient` · `.product-form__actions` chứa `button.product-form__submit[name=add]` "Add to cart" và: ví `.product-form__payment` (khi `show_dynamic` + `use_payment_button`, không gift-card-recipient) **hoặc** `button.product-form__buy[name=return_to]` (khi `show_dynamic` mà không `use_payment_button`) · (nếu `show_payment_terms`) `div.product-form__terms`, là con trực tiếp của form, sau `.product-form__actions` |
| Hết hàng, quick view (không `use_payment_button`) | `input[type=hidden][name=id][disabled]` · `.product-form__actions` chứa `button.product-form__submit.product-form__submit--sold-out[disabled]` "Sold out"; không có ô số lượng |
| Không có biến thể (tổ hợp không tồn tại) | Như dòng trên nhưng **không** có `input[name=id]`; trên PDP vẫn có `quantity-input` nếu `keeps_stepper` |
| Biến thể hết nhưng sản phẩm còn hàng, PDP (`keeps_stepper`) | như dòng "Hết hàng, quick view" **cộng** `quantity-input` ở trước `.product-form__actions` (cùng tham số, `mark_min`); Sold out dùng cùng luật `flex` như Add nên giữ đúng rect (AC-T04-N1: chênh 0 px) |
| Sản phẩm hết hoàn toàn (`product.available` false) | như quick view: không stepper (AC-T04-N2) |

`keeps_stepper` = `show_quantity` và `use_payment_button` và `product.available`. Nó khóa theo `use_payment_button` để quick view giữ markup baseline mà không cần tham số mới (chú thích trong snippet). Cả hai nhánh gọi `quantity-input` với `quantity: 1, min: 1, name: 'quantity', stepper: true, key: product.id, id_prefix: id_prefix, mark_min: use_payment_button`. **Bẫy:** quên `name: 'quantity'` thì ô gửi `updates[]` (xem [quantity-input-liquid.md](quantity-input-liquid.md)).

Vì sao hết hàng vẫn in ô `id`, và vì sao nó `disabled`: mục 4.6. Khóa locale: bảng dưới.

| Khóa | Giá trị |
|---|---|
| `products.product.add_to_cart` | "Add to cart" |
| `products.product.buy_it_now` | "Buy it now" |
| `products.product.sold_out` | "Sold out" |
| `products.product.variant_label` | "Variant" (nhãn select dự phòng) |
| `products.gift_card_recipient.legend` / `.send_to_recipient` / `.email` / `.name` / `.message` / `.send_on` | "Gift card recipient" / "Send gift card to a recipient by email" / "Recipient email" / "Recipient name" / "Message" / "Send on" |

**PRD-20b: dòng "Added to cart".** Khóa `product_card.added`. Vì sao có riêng: vùng status của trang sản phẩm ẩn khỏi mắt, mà Biên bản đòi chữ "cạnh nút". `.product-form__added` chiếm cả hàng và không khai `display` để `[hidden]` còn tác dụng. Được: thấy tại chỗ, không đọc đôi. Mất: hiện ra thì đẩy phần dưới (đo ở 375: Buy it now dịch 26 px, CLS 0,0112).

## 3. CSS và custom property
| Class | Vai trò |
|---|---|
| `.product-form` | `display: flex`, `flex-wrap: wrap`, `gap` 8: phần tử nào không đủ chỗ thì xuống hàng (FIX-64a, mục 4.9) |
| `.product-form .quantity-input` | rộng theo nội dung (122 px ở chữ 100 %, chú thích code), `min-width: 0` để nút −/+ co lại khi cả ô rộng hơn form; cao `var(--stf-product-form-quantity-height, var(--stf-bh))` (hai class để thắng CSS của `quantity-input` bất kể thứ tự bundle). 17c đổi mặc định từ `--stf-size-44` sang `--stf-bh` (cỡ nút theo setting `button_input_height`) |
| `.product-form .quantity-input__button` | rộng `var(--stf-product-form-quantity-button-width, var(--stf-size-40))` |
| `.product-form__actions` | `display: contents` (nút nằm thẳng trên các hàng flex của form) |
| `.product-form__submit`, `__buy`, `.product-form__payment .shopify-payment-button__button--unbranded` | nút chính theo token `--stf-button-*`, `min-height: var(--stf-bh)` |
| `__variant-fallback`, `__added`, `__payment`, `__buy`, `__submit`, `__recipient`, `__terms` | `width: 100%` (cả hàng). `__submit` thay cho `__submit--sold-out` từ FIX-55 (mục 4.8) |
| `.product-form .quantity-input ~ .product-form__actions .product-form__submit` | `flex: 1 1 var(--stf-size-80)`: khi có stepper, Add và Sold out cùng bắt đầu từ 80 px (`5rem`) rồi giãn hết chỗ còn lại (giữ rect). Còn dưới mức đó thì nút xuống hàng riêng (mục 4.9). Không stepper thì nút chiếm cả hàng |
| `.product-form__terms:not(:has(shopify-payment-terms))` | `display: none`: Shopify không in banner thì khối rời khỏi form, không để lại `gap` |
| `.product-form__terms:has(shopify-payment-terms)` | `min-height: 2lh` giữ chỗ hai dòng chữ trước khi script Shopify điền banner; `overflow-wrap: anywhere` |
| `.product-form__payment` | `min-block-size: var(--stf-bh)` giữ chỗ trước khi script ví render (CLS); khai 3 biến ví (mục 4.2) |
| `__submit--sold-out:disabled` | màu viền/chữ/nền phụ của scheme |
| `.product-form__submit[data-loading]` | mờ `--stf-opacity-50`, `cursor: progress` (kích thước giữ nguyên, focus giữ) |
| `@media (scripting: none)` `.product-form noscript` | `display: contents` để khối dự phòng là phần tử flex và chiếm cả hàng (mục 4.4) |
| `.product-form__recipient-*` | form người nhận (mục 4.3); trường ẩn tới khi checkbox bật |
| hover | chỉ trong `@media (hover: hover)`, loại `aria-disabled='true'` |
| forced-colors | viền `ButtonText`, gồm cả nút ví unbranded |
| `prefers-reduced-motion` | skeleton ví: opacity start = end = `--stf-opacity-50` (đứng yên) |

| Custom property | Mặc định | Ai đặt |
|---|---|---|
| `--stf-product-form-quantity-height` | `--stf-bh` | ngữ cảnh gọi muốn đổi |
| `--stf-product-form-quantity-button-width` | `--stf-size-40` | như trên |
| `--shopify-accelerated-checkout-button-block-size` | `var(--stf-bh)` | snippet, trên `.product-form__payment` (biến của Shopify, mục 4.2) |
| `--shopify-accelerated-checkout-button-border-radius` | `calc(var(--stf-button-radius-factor, 1) * var(--stf-button-r))` | như trên |
| `--shopify-accelerated-checkout-skeleton-background-color` | `var(--stf-scheme-bg-secondary)` | như trên |

Grep `--stf-product-form-` (2026-12-26): chỉ thấy trong snippet; chưa ngữ cảnh nào đặt hai biến `--stf-product-form-*`.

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

### 4.1 Sold out giữ stepper trên PDP (PRD-17c)
**Vấn đề.** Spec 17c: khi khách đổi sang biến thể hết hàng, khu mua không được nhảy bố cục; nút Add đổi thành "Sold out" cùng kích thước, và khách còn muốn đổi tiếp biến thể.
**Giải pháp.** Biên bản mđ 2 (2026-12-14): ADD `disabled` chữ "Sold out", cùng kích thước, nút mua ngay ẩn. Code: nhánh hết hàng in `quantity-input` khi `keeps_stepper` (xem mục 2), và CSS cho nút đứng cạnh stepper khi có stepper trước nó (`.quantity-input ~ .product-form__actions .product-form__submit`; trước FIX-55 luật này chỉ nhắm `__submit--sold-out`). Quyết định G2a: giữ stepper chỉ áp dụng PDP, quick view như cũ. Q11 (mặc định, designer chưa xác nhận): ẩn stepper khi mọi biến thể hết.
**Ưu.** Rect Sold out = rect Add (đo T04-N1: chênh 0 px ở 1440 và 375); CLS ngoài cửa sổ input = 0.
**Nhược.** Công tắc `keeps_stepper` ăn theo `use_payment_button`, một tham số mang hai nghĩa ("dùng ví" và "là trang product"). Lý do chọn cách này được ghi trong chú thích code: quick view giữ markup baseline mà không thêm tham số. Hai tham số riêng chưa được cân nhắc trong Biên bản. Sold out `disabled` thật nên không vào thứ tự Tab (T07; không vi phạm WCAG, chỉ trình đọc ở chế độ duyệt gặp).
**Cách khác đã cân nhắc.** Biên bản không ghi phương án thay thế riêng cho mục này; chỉ ghi "quick view như cũ" (Câu hỏi 6).

### 4.2 Giữ chỗ ví và biến CSS của Shopify
**Vấn đề.** Script ví của Shopify nạp muộn; nếu khu ví chưa có chiều cao thì khi ví hiện, nội dung dưới bị đẩy xuống (CLS). Ví nằm trong shadow DOM đóng nên CSS thường không với tới.
**Giải pháp.** `.product-form__payment { min-block-size: var(--stf-bh) }` giữ chỗ; 3 biến `--shopify-accelerated-checkout-*` (bảng mục 3) là tay nắm duy nhất vào ví (task T02 LƯU Ý 1, tài liệu Shopify accelerated-checkout). **Shopify kẹp `--shopify-accelerated-checkout-button-block-size` trong khoảng 25–55 px** (mặc định 44 trên PDP) nên khi `button_input_height` cho `--stf-bh` = 56 thì ví thấp hơn nút Add 1 px; chấp nhận (code-reviewer P2-2, ghi ở task T04 LƯU Ý 0b). Dưới `prefers-reduced-motion`, skeleton (nhấp nháy 4 s) đứng yên bằng cách đặt opacity đầu = cuối. Nút ví loại `--unbranded` nằm ở light DOM nên CSS tác động được: mặc định Shopify (chữ trắng, nền #1990c6) chỉ 3,59:1, axe `color-contrast` báo serious (a11y-auditor 12-14), nên snippet ghi đè nền/chữ/hover bằng token `--stf-button-primary-*`; selector `.product-form__payment .shopify-payment-button__button--unbranded:hover:not([disabled])` phản chiếu selector hover của Shopify để thắng.
**Ưu.** CLS trang product 0 đến 0,0005 ở 12 lượt (T06, trang có container ví, ngưỡng 0,1); axe 0.
**Nhược.** Ví Shop Pay/PayPal thật chưa kiểm: store dev chưa bật cổng thanh toán, chỉ thấy container + skeleton. **CLS khi ví đã hydrate đầy đủ: CHƯA KIỂM.** Khi chặn script nền tảng (số THEME) ví có thể không hydrate; số "gần store thật" (CLS 0–0,0002) phủ trường hợp có script. Giá trị `var()`/`calc()` có được ví chấp nhận hay không: chưa xác minh bằng ví thật. Hình ví lệch nhẹ so với ảnh (Biên bản: chấp nhận).
**Cách khác đã cân nhắc.** Biên bản chốt loại "nút Buy it now tự dựng trên PDP" vì trái Biên bản 12-12 và yêu cầu Theme Store. Cách giữ chỗ khác (đặt `height` cố định) không được ghi nhận.

### 4.3 Form người nhận gift card
**Vấn đề.** Gift card cần gửi cho người khác kèm lời nhắn. Tài liệu Shopify (product-merchandising/gift-cards) nhận các thuộc tính `properties[...]` cụ thể và nói form người nhận không hỗ trợ nút ví.
**Giải pháp.** Chỉ in khi `product.gift_card?` và `show_gift_card_recipient`; khi đó `has_payment_button` bị tắt (Biên bản G2a mục 2). `fieldset.product-form__recipient` + `legend`, mỗi input có `<label for>`:
| Trường | `name` | Kiểu / ràng buộc |
|---|---|---|
| Checkbox gửi cho người nhận | `properties[__shopify_send_gift_card_to_recipient]` (value `on`) | checkbox 24 px (2.5.8) |
| Email | `properties[Recipient email]` | `type="email"`, `maxlength=255`, `autocomplete="off"` |
| Tên | `properties[Recipient name]` | `type="text"`, `maxlength=255`, `autocomplete="off"` |
| Lời nhắn | `properties[Message]` | `textarea`, `maxlength=200`, `rows=3` |
| Ngày gửi | `properties[Send on]` | `type="date"`, `min` = hôm nay, `max` = hôm nay + 90 ngày |
`send_on_min` = `'now' | date: '%s'` rồi `date: '%Y-%m-%d'`; `send_on_max` = giây hiện tại `plus: 7776000` (90 × 86400) rồi cùng định dạng. 90 ngày là giới hạn Shopify ghi cho Send on (chú thích code). `__shopify_offset` (múi giờ) bỏ vì cần JS; dùng múi giờ shop (task T04 LƯU Ý 1). Múi giờ thực của `'now' | date` trong Liquid: chưa xác minh.
**Vì sao `autocomplete="off"`.** Email và tên mô tả NGƯỜI NHẬN, không phải người mua; trình duyệt tự điền sẽ gửi quà nhầm người (chú thích code). WCAG 1.3.5 chỉ yêu cầu `autocomplete` cho dữ liệu của chính người dùng nên không vi phạm. **Bẫy:** đổi thành `autocomplete="email"` là gửi thẻ quà tới địa chỉ của người mua.
**Không `required`.** HTML không làm được "bắt buộc chỉ khi checkbox bật"; Shopify bỏ qua các trường khi checkbox tắt (chú thích code). Trường đã gõ rồi bỏ chọn vẫn bị gửi; Shopify bỏ qua hay không chưa xác minh (task T04 LƯU Ý 3).
**Hiện trường theo checkbox bằng CSS** `.product-form__recipient:has(.product-form__recipient-checkbox:checked) .product-form__recipient-fields { display: grid }`; trường mặc định `display: none` nên input ẩn không nhận Tab. Trình duyệt không có `:has`: `@supports not selector(:has(*))` hiện tất cả trường (an toàn). Không JS.
**Ưu.** Chạy không JS; đúng tên thuộc tính Shopify; mỗi trường có nhãn.
**Nhược.** **Toàn bộ nhánh gift card CHƯA KIỂM bằng trình duyệt** (store chưa có sản phẩm gift card: AC-T04-N4, AC-T04-A2 nợ kiểm). Thêm CSS đáng kể (phần lớn +1.219 B của T04, trần block 2.050 B min).
**Cách khác đã cân nhắc.** Biên bản chốt chỉ ghi quyết định (không ví khi form người nhận bật; bật/tắt bằng setting `show_gift_card_recipient`). Phương án khác (JS hiện trường, `required` động): không được ghi nhận.

### 4.4 Select biến thể dự phòng không JS chuyển vào đây
**Vấn đề.** Picker 17b để `<noscript><select name="id">` trong block picker, còn form lại có `input[name=id]` ẩn đứng SAU nó. Không JS, trình duyệt gửi cả hai `id` và lấy giá trị cuối là biến thể mặc định: khách chọn biến thể khác vẫn mua biến thể mặc định (N66, T01 đo sai ban đầu, ghi ở task mục 7).
**Giải pháp.** Select + nhãn chuyển vào snippet (`show_variant_fallback`), đặt SAU `input[name=id]` ẩn trong form để select thắng ("last id field wins"); picker bỏ noscript. Một module sở hữu trường `id` (§0.5 luật 1, 3). Chỉ in khi `product.has_only_default_variant == false`. `limit: 250` (giới hạn `product.variants`). Biến thể hết thêm chữ `(Sold out)`.
CSS: `@media (scripting: none) { .product-form noscript { display: contents } }` để khối dự phòng là phần tử flex. **Bẫy:** `display: contents` luôn bật thì khi JS BẬT, thân `noscript` là chữ thô và bị in thành một phần tử của form (đo khi form còn là lưới, trước FIX-64a: rộng 312 px, ép nút ADD còn 34 px; chú thích code).
**Ưu.** Không JS vẫn mua đúng biến thể (AC-T01-N2, sửa sau mục 7 task); picker gọn hơn (−376 B CSS).
**Nhược.** Mỗi biến thể một `<option>` tăng HTML ở sản phẩm nhiều biến thể (trần 250). Quick view không in (tham số mặc định `false`).
**Cách khác đã cân nhắc.** Task mục 7 ghi cách sửa này; phương án thay (sửa ngay trong picker, đưa `form=` cho select) không được ghi là đã cân nhắc, cần hỏi lead.

### 4.5 `mark_min` truyền xuống `quantity-input`
Cả hai lần gọi `quantity-input` (còn hàng và hết hàng giữ stepper) truyền `mark_min: use_payment_button`: PDP `true` nên nút "−" ở số lượng tối thiểu mang `aria-disabled="true"`; quick view `false`, markup không đổi. Lý do và cách khác: [quantity-input-liquid.md](quantity-input-liquid.md) mục 4.4. `assets/product-form.js` (`syncMinState`) cập nhật thuộc tính khi số đổi, **chỉ nếu markup đã có `aria-disabled`**.

### 4.6 Ô `id` khi hết hàng: có in, nhưng `disabled` (FIX-51, 2026-12-24)
- **Vấn đề.** App gói định kỳ tìm ô `name="id"` một lần, lúc trang tải. Không có ô này thì app kẹt ở biến thể đầu, kể cả sau khi khách đổi sang cỡ còn hàng.
- **Giải pháp.** Nhánh hết hàng in `<input type="hidden" name="id" value="…" disabled>` khi có biến thể. Trình duyệt không gửi ô `disabled`, nên biến thể hết hàng không vào giỏ được.
- **Ưu.** App đọc được `value`; form vẫn an toàn. `product-form.js` đọc cùng ô này nên `product-form:variant-change` nay mang `variantId` cả khi hết hàng.
- **Nhược.** Code nào coi "có ô `id`" là "mua được" sẽ sai: phải xét thêm `disabled`. Quick view cũng có ô này.
- **Bẫy (từ FIX-50).** Thêm ô ẩn mới vào snippet thì in ở CẢ nhánh còn hàng và hết hàng. Nếu chỉ in ở một nhánh, `main-product.js` coi nó là ô do app chèn và giữ lại giá trị cũ ([main-product-js.md](main-product-js.md) mục 1.6).
- **CHƯA KIỂM:** app thật trong theme editor (E24). Quick view thay cả form khi đổi biến thể nên app gói định kỳ mất gắn kết ở đó (có từ trước, `docs/refactor-backlog.md`).

### 4.7 Banner trả góp Shop Pay (PRD-27, 2026-12-25)
**Vấn đề.** Theme Store bắt buộc trang sản phẩm hiện thông tin trả góp (`docs/plans/theme-store-gaps.md`, F06). Banner phải đổi theo biến thể đang chọn.
**Giải pháp.** Tham số `show_payment_terms` in `<div class="product-form__terms">{{ form | payment_terms }}</div>` ngay trong form mua, dưới các nút, chỉ ở nhánh còn hàng.
- `payment_terms` là filter của Shopify, chỉ chạy bên trong `{% form 'product' %}`. Chữ trong banner do Shopify viết (có quy định pháp lý), theme không tự viết và không sửa.
- Cửa hàng hay mức giá không đủ điều kiện: Shopify không in thẻ `shopify-payment-terms`. Khối rỗng bị ẩn bằng `:not(:has(…))` nên không chiếm chỗ.
- Đổi biến thể: `main-product.js` thay toàn bộ con của form, banner đi theo. Không cần JS mới.
- Không có setting: bật tắt nằm ở Shopify Payments.

**Ưu.** Một form duy nhất, 0 JS của theme. CSS +174 B minified (Lịch sử task).
**Nhược.** Banner không nằm sát dòng giá. Trình duyệt không có `:has` thì khối rỗng vẫn để lại một `gap`. Chỗ giữ sẵn chỉ đủ hai dòng: banner dài ba dòng ở 375 gây CLS 0,0174 (đo trên trang tĩnh).
**Bẫy:** đừng đặt `overflow: hidden` lên khối này: bảng chi tiết của Shopify mở đè lên trang.
**Cách khác đã cân nhắc** (chép từ `docs/plans/product-installments.md`):
| Cách | Được | Mất |
|---|---|---|
| **A: trong form mua, dưới các nút (chọn)** | một form, đi theo biến thể sẵn có, không JS | không sát dòng giá |
| B: form thứ hai cạnh giá (Shopify gợi ý khi giá nằm ngoài form) | sát giá | form này đứng TRƯỚC form mua, app gói định kỳ tìm form đầu tiên có thể bám nhầm (suy đoán, chưa thử) |
| C: dời giá vào form | sát giá, một form | đổi cấu trúc trang, đụng F12 |

Giữ chỗ ba dòng thay vì hai: lead không chọn, vì chưa biết số dòng thật và banner ngắn sẽ để khoảng trống.

**Vì sao xem nhanh không có banner.** Xem nhanh là `<dialog>` ở lớp trên cùng nên bảng chi tiết của Shopify có thể mở phía sau nó; cửa hàng thử không đủ điều kiện để kiểm. Ghi nợ. Banner ở giỏ hàng cũng chưa làm (backlog).

**Đã đo** (trang thật, thay thẻ GIẢ vào HTML; Lịch sử `docs/tasks/product-installments.md`):
| Kiểm | Kết quả | Điều kiện |
|---|---|---|
| Không có banner: vị trí ô số lượng, Add, nút ví | lệch 0 px | 375 và 1440 |
| Đổi biến thể, thêm giỏ đúng biến thể | đạt | Chromium 1440, WebKit 375 |
| axe trong form | 0 vi phạm | Chromium, scheme 1 đến 3 |
| CLS khi nội dung hiện sau 1 s, cao hai dòng | 0 | 375 và 1440 |

**CHƯA KIỂM:** banner thật và bảng chi tiết thật (cần cửa hàng dùng Shopify Payments ở nước được hỗ trợ), theme editor thật, NVDA/VoiceOver, iPhone. Thẻ thật có shadow DOM và script riêng nên thẻ giả không thay được.

### 4.8 Nút "Add to cart" rộng cả hàng khi tắt ô số lượng (FIX-55, 2026-12-25)
**Vấn đề.** Lúc đó form còn là lưới hai cột (FIX-64a đã thay bằng `flex`, mục 4.9). Tắt setting `show_quantity` ở Buy buttons thì nút rơi vào cột hẹp và co theo chữ: 102,7 px trong cột 649 px ở 1440.
**Giải pháp.** Đảo mặc định: `.product-form__submit` luôn chiếm cả hàng; chỉ khi có `.quantity-input` đứng trước, nút mới đứng cạnh nó. Luật áp cho cả Add và Sold out.
**Ưu.** Không thêm tham số hay class. CSS giảm 20 B (số của FIX-55).
**Nhược.** Luật dựa vào thứ tự DOM: `quantity-input` phải đứng trước `.product-form__actions` và cùng cha.
**CHƯA KIỂM:** theme editor thật (E30). Nút hẹp ở thẻ quà tặng có form người nhận và ô số lượng: FIX-64a đã sửa (mục 4.9), sản phẩm thật chưa kiểm.

### 4.9 Nút "Add to cart" không tràn form khi chữ to (FIX-64a, 2026-12-26)
**Vấn đề.** Trước đây form là lưới: ô số lượng ở cột một, nút ở cột hai. Ô số lượng lớn theo cỡ chữ nên ở chữ 200 % nó chiếm hết hàng, cột hai không còn chỗ. Đo trên trang thật, Chromium: nút nằm ở x 298 đến 364, trong khi form hết ở 265 (cửa sổ 320) và 320 (cửa sổ 375). Lỗi WCAG 1.4.4, mức P1.
**Giải pháp.** `.product-form` là `flex` có `flex-wrap: wrap`. Nút cạnh ô số lượng khai `flex: 1 1 var(--stf-size-80)`: cần ít nhất 80 px, còn dư thì giãn hết. Hàng không còn đủ 80 px thì nút xuống hàng riêng và rộng bằng form. Luật `contain` ở khu ví đã gỡ: nó chỉ để ví không làm rộng cột của ô số lượng, nay không còn cột.

| Lựa chọn | Được | Mất |
|---|---|---|
| **`flex-wrap` (chọn)** | trình duyệt so bề rộng thật của ô số lượng với chỗ còn lại, không phải đoán số; CSS giảm 45 B min | phải chọn mốc 80 cho nút; phần tử lạ trong form có thể đứng chung hàng với nút |
| `@container` (loại) | nút xuống hàng theo bề rộng khung | phải đoán bề rộng ô số lượng bằng một số cố định; biến form thành khung chứa quanh ví và banner trả góp |

**Bẫy: mốc 80 phải dưới 95 px.** 95 px là chỗ còn lại cạnh ô số lượng ở xem nhanh, cửa sổ 320, chữ 100 %. Đặt mốc lớn hơn thì nút xuống hàng ngay ở chữ thường, đổi hình so với trước. Mốc là `5rem` nên lớn theo chữ: ở chữ 200 % là 160 px.

**Hai điều cần biết**
- **App chèn phần tử vào form khi tắt ví.** Phần tử nhìn thấy, chèn thẳng vào form, có thể đứng cạnh nút Add thay vì ở hàng riêng. Chưa app nào tái hiện; cần thử khi có app thật (`docs/refactor-backlog.md`).
- **Nhãn có từ rất dài.** Nút không co hẹp hơn từ dài nhất của nhãn cộng đệm. Nếu bề rộng đó hơn 80 px thì nút xuống hàng sớm hơn mốc. Khi "Add to cart" và "Sold out" dịch ra từ dài ngắn khác nhau, hai nút có thể không cùng chỗ (suy từ CSS, chưa đo). Quyết định sau khi rà code: không thêm `min-width: 0` cho nút.

**Đã đo** (trang sản phẩm và xem nhanh; Lịch sử `docs/tasks/fix-product-form-zoom.md`):

| Kiểm | Kết quả | Điều kiện |
|---|---|---|
| Add to cart, Sold out, Buy it now nằm trọn trong form, chữ không bị cắt | đạt | chữ 200 %, cửa sổ 320 và 375; Chromium, Firefox, WebKit |
| Ô số lượng và nút không chồng nhau, thứ tự nhìn khớp thứ tự Tab, vùng chạm ≥ 24 px | đạt | chữ 200 %; Chromium, Firefox, WebKit |
| Vị trí ô số lượng và các nút so với luật cũ | lệch 0 px | chữ 100 %; Chromium, Firefox, WebKit |
| Add và Sold out cùng chỗ khi đổi biến thể | đạt | chữ 100 % và 200 % |
| Dịch chuyển bố cục khi đổi còn hàng, hết hàng | tối đa 0,0224, trước và sau FIX-64a như nhau | trang sản phẩm |
| Nút Add ở thẻ quà tặng có form người nhận và ô số lượng | từ 122 px thành rộng bằng form | chữ 100 %, markup chèn vào trang |

**Còn nợ, chưa sửa:** mức 0,0224 vượt ngưỡng 0,01 của task nhưng dưới cổng 0,1 của dự án. Lỗi có từ trước: hàng "Buy it now" mất khi hết hàng nên khối dưới form nhảy. Hướng sửa (giữ chỗ cho hàng đó) nằm ở `docs/refactor-backlog.md`.
**CHƯA KIỂM:** sản phẩm thẻ quà tặng thật; ví thật và banner trả góp thật.

## 5. Nơi gọi (Grep 2026-12-26)
| File | Tham số |
|---|---|
| `sections/quick-view.liquid` | `variant: current_variant, show_quantity: true, show_dynamic: true, form_id: form_id, id_prefix: 'QuickView'` (không `use_payment_button`, không gift card, không fallback, không `show_payment_terms`) |
| `blocks/_product-buy-buttons.liquid` (PDP, 17c) | `show_quantity`, `show_dynamic`, `show_gift_card_recipient` từ setting; `use_payment_button: true`, `show_variant_fallback: true`, `show_added_note: true`, `show_payment_terms: true`, `form_id: 'ProductForm-<section.id>'`, `id_prefix: 'MainProduct-<section.id>'`. Xem [_product-buy-buttons-liquid.md](_product-buy-buttons-liquid.md) |

## Câu hỏi mở
- Banner trả góp thật cao mấy dòng ở 375? Quyết định giữ chỗ hai dòng cần xem lại khi có cửa hàng đủ điều kiện (chủ dự án).
- Người dùng chưa xem riêng bảng ba cách đặt banner; lead tự chọn cách A (ghi trong Biên bản chốt).
- Thẻ quà tặng có form người nhận: nút Add nay rộng bằng form (mục 4.9), mới đo bằng markup chèn; cần sản phẩm thật để kiểm lại.
- Hai tham số `form_id`/`id_prefix`: chờ xác nhận chính thức.
- `use_payment_button` mang 3 nghĩa (ví, `keeps_stepper`, `mark_min`): có tách thành tham số riêng không? Lý do chọn gộp được ghi trong chú thích code (tránh thêm tham số cho quick view); cần hỏi lead/kiến trúc sư xem có chấp nhận lâu dài (§0.5 luật 1, 3).
- Gift card: toàn bộ chưa kiểm trên trình duyệt (cần người dùng tạo sản phẩm gift card); múi giờ của `send_on_min/max` và việc Shopify bỏ trường khi bỏ chọn checkbox: chưa xác minh.
- Ví thật hydrate: CLS và hình dạng chưa kiểm; designer xác nhận lệch (Q3).
- Lý do chọn chuyển select noscript vào snippet thay vì sửa tại picker: Biên bản ghi quyết định nhưng không ghi phương án thay thế.

## Tự kiểm tra / Checklist khi sửa
1. `shopify theme check --path .`: 0 error.
2. Quick view sản phẩm còn hàng: 1 `input[name=id]`, 1 `[name=quantity]` min 1 value 1, nút Add và Buy it now (`name="return_to"`), 0 `.shopify-payment-button`, 0 `[aria-disabled]` trên nút "−".
3. Quick view hết hàng: 1 `input[name=id]` có `disabled`, `new FormData(form).has('id')` = `false`, 0 stepper, nút "Sold out" `disabled`, không CLS.
4. PDP, biến thể hết nhưng sản phẩm còn (`keeps_stepper`): có stepper, "Sold out" rect = rect Add (chênh 0 px ở 1440 và 375), 0 `.shopify-payment-button`.
5. Tắt JS ở PDP nhiều biến thể, chọn biến thể ≠ mặc định ở select noscript, qty 2, Add: `/cart.js` có đúng biến thể, qty 2 (T01-N2).
6. PDP còn hàng: `.product-form__payment` cao >= `--stf-bh` trước khi ví render; CLS trang product <= 0,0005 (T06: 12 lượt).
7. Nút cao >= `--stf-bh`; stepper 40×42 ở 1440 (T07: P2 so với khuyến nghị 44×44).
8. Chạy `product-form.js`: Add bật `data-loading` + `aria-disabled="true"` rồi gỡ khi xong.
9. Gift card (khi store có sản phẩm): checkbox + 4 trường có `<label>`, `autocomplete="off"` ở email và tên, `send-on` có `min`/`max` cách nhau 90 ngày, 0 `.shopify-payment-button`; điền đủ 4 trường, Add: `/cart.js` có 4 thuộc tính. (Hiện CHƯA KIỂM.)
10. `node tools/qa/stylesheet-comments.cjs`: 0 chú thích; tổng CSS tăng <= 2.050 B min (số của 17c: đo +1.988 B so `dev`, product-form +2.245 B). Cả khối stylesheet hiện 4.168 B min / 1.051 B gzip (`tools/qa/css-size.cjs`, 2026-12-26).
11. Banner trả góp: HTML thô của biến thể còn hàng có đúng 1 `.product-form__terms` trong `[data-product-form]`; hết hàng: 0; `?section_id=quick-view`: 0. Cửa hàng không đủ điều kiện: khối `display: none`. Script: `tools/qa/product-installments.cjs` (`n1`, `n3`, `a1`, `p1`).
12. Tắt `show_quantity`: nút "Add to cart" rộng bằng form (649 px ở 1440, không phải 102,7 px). Script: `tools/qa/product-installments.cjs fix55`.
13. Chữ 200 %, cửa sổ 320 và 375, trang sản phẩm và xem nhanh: mép phải của Add to cart, Sold out, Buy it now vượt mép phải form không quá 0,5 px. Chữ 100 % ở 320, 375, 768, 1440: vị trí ô số lượng và các nút lệch 0 px so với trước khi sửa.

Cập nhật tài liệu này khi: đổi tham số, class, `data-*`, tên thuộc tính gift card, đổi cách giữ chỗ ví, có ngữ cảnh đầu tiên đặt `--stf-product-form-*`, hoặc store có sản phẩm gift card / ví thật / banner trả góp thật để trả nợ kiểm.
