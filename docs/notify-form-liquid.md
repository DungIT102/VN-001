# notify-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/notify-form.liquid`
Liên quan: [_product-buy-buttons-liquid.md](_product-buy-buttons-liquid.md) · [main-product-js.md](main-product-js.md) · [variant-options-liquid.md](variant-options-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-page-plus.md` (đợt c)

Snippet viết tay (PRD-19c) in yêu cầu "Notify me" của trang sản phẩm: một form `contact` của Shopify gửi email của khách, kèm thông tin sản phẩm, **tới cửa hàng**. **Khách không được báo tự động**; người bán phải tự liên hệ. Không JS: gửi bằng tải lại trang. Chỉ `blocks/_product-buy-buttons.liquid` gọi nó. Trách nhiệm duy nhất: quyết định in gì (form, thông báo, hoặc không gì) và in nó, kèm CSS của chính nó.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. **Theme dev cục bộ (`127.0.0.1`) không gửi được form này**, kể cả bấm tay: trang dừng ở "Your connection needs to be verified". Muốn thử thật, xem mục 7.
- Snippet phải được gọi cho **mọi biến thể**, không chỉ biến thể hết hàng (mục 3).

## 1. Tham số `render` và đầu ra
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | có | — | Sản phẩm được hỏi |
| `variant` | variant | không | `nil` | Biến thể trang đang hiện. `nil` khi tổ hợp đang chọn không tồn tại |
| `form_id` | string | có | — | Id của form, cũng là phần `#...` Shopify quay về. Phải duy nhất trên trang (block truyền `NotifyForm-<section.id>`) |

Nơi gọi (Grep): `blocks/_product-buy-buttons.liquid`, khi setting `show_notify` bật.
```liquid
{%- render 'notify-form', product: buy_product, variant: buy_variant, form_id: notify_form_id -%}
```

| Tình huống | In ra |
|---|---|
| Gửi thành công (mọi biến thể, kể cả còn hàng hoặc `nil`) | `div.notify-form__success` mang `id=form_id` |
| Gửi lỗi, biến thể hết hàng | `details.notify-form` mở sẵn, giữ email đã gõ, câu lỗi |
| Gửi lỗi, biến thể còn hàng hoặc `nil` | `div.notify-form__failure`: chưa gửi được, hãy chọn lại và kiểm email |
| Chưa gửi, biến thể hết hàng | `details.notify-form` đóng |
| Chưa gửi, còn hàng hoặc `nil` | không in gì |

## 2. Dữ liệu gửi đi
| Trường | Nguồn | Khi nào bỏ |
|---|---|---|
| `contact[email]` | ô nhập, điền sẵn `customer.email` | không bỏ |
| `contact[Product]` | `product.title` | không bỏ |
| `contact[Variant]` | `variant.title` | sản phẩm chỉ có biến thể mặc định |
| `contact[SKU]` | `variant.sku` | SKU rỗng |
| `contact[URL]` | `request.origin` + `variant.url` | không bỏ |

Email đến hộp thư cửa hàng như mọi form contact. Người bán đọc Product, Variant, SKU, URL để biết khách chờ gì.

## 3. Quyết định: kết quả gửi hiện ở mọi biến thể
**Vấn đề.** Đo trên domain thật: gửi từ `?variant=<hết hàng>` thì Shopify quay về `/products/<handle>?contact_posted=true#<id form>`, **mất `variant`**. Trang mở lại ở biến thể mặc định, thường còn hàng. Nếu chỉ in form cho biến thể hết hàng thì khách không thấy kết quả. Khi lỗi, URL về dạng `?contact[Product]=...&form_type=contact#<id form>`, cũng mất `variant` (`form.errors` vẫn có giá trị).
**Giải pháp.** Luôn dựng form trong `capture` (đối tượng `form` chỉ có bên trong thẻ `{% form %}`), đọc `posted_successfully?` và `errors`, rồi mới chọn in gì. Khung kết quả mang `id=form_id` để `#` nhảy tới nó.
**Ưu.** Không JS; khách luôn thấy kết quả.
**Nhược.** Trang về size mặc định, không về size khách đã chọn (đã chấp nhận và báo người dùng). Trang phải tải lại.
**Cách khác.** `return_to: variant.url`: đã thử, không có tác dụng với form contact, nên đã bỏ.

## 4. Quyết định: `<details>` gốc, không JS
Video thiết kế không cho thấy form. Lead chốt: form mở ngay dưới nút bằng `<details>`, gửi bằng tải trang. Được: không phụ thuộc JS, captcha của Shopify chạy bình thường. Mất: tải lại trang khi gửi (Biên bản đợt c).

## 5. Khả năng truy cập
- Nội dung có sẵn lúc tải không được vùng live đọc, và trình duyệt bỏ qua `autofocus` khi URL có `#đích`. Vì vậy id của `#` đặt đúng lên phần tử nhận focus: khung kết quả (`tabindex="-1"`, `role="group"`, `aria-labelledby`), hoặc form khi lỗi (`tabindex="-1"`, `aria-describedby` tới câu lỗi). `autofocus` trên khung và trên ô email là đường dự phòng khi không có `#`.
- Ô email có `label`, `required`, `autocomplete="email"`; khi lỗi có `aria-invalid` và `aria-describedby`.
- Lỗi email dùng `error_email`, lỗi khác dùng `error_generic`. Lỗi có chữ, không chỉ màu.

## 6. CSS (tầng 3) và bẫy
- `.notify-form__toggle` giống nút "Add to cart" mà nó thay, dạng viền; `__submit` là nút đặc primary. Cả hai dùng `--stf-bh`, `--stf-button-*`. Kiểu chép từ `product-form` (nợ, `docs/refactor-backlog.md`).
- **Ô lỗi (FIX-73):** viền dày 2px theo màu chữ của ô, không dùng `--stf-status-danger` (scheme 3 chỉ 1,57:1, WCAG 1.4.11 cần 3:1; nay thấp nhất 6,15:1). Mất: viền không còn đỏ. Cùng cách với [contact-form](contact-form-liquid.md) mục 1.4. Kiểm: `node tools/qa/notify-form-error-border.cjs [now|old] [chromium|firefox|webkit]`, `old` phải FAIL.
- `scroll-margin-block-start` trên form và khung kết quả giữ chúng không nằm dưới header dính khi nhảy `#`.
- **`__failure` không có nền phụ**: trên nền phụ, màu lỗi của scheme-2 chỉ đạt 4,16:1 (dưới 4,5).
- **Trạng thái form contact dùng chung cả trang.** `posted_successfully?` và `errors` của form `contact` đúng cho mọi form contact trên trang. Hôm nay footer và popup dùng form `customer` nên không lẫn; thêm section Contact vào trang sản phẩm thì Notify me sẽ báo theo kết quả của form kia (backlog).
- **Đổi biến thể khi đang gõ thì mất email** (vùng `buy` bị thay). Đã chấp nhận.
- Từ FIX-51 form mua vẫn ở trong trang (trong `div[hidden]`) khi Notify me thay chỗ, nên radio của picker luôn có form chủ. Lỗi cũ "hai section `main-product` cùng hết hàng thì hai nhóm `option-N` gộp làm một" không còn nguyên nhân (suy từ code, chưa thử hai section).

### 6.1 Phần tử hCaptcha do Shopify chèn (FIX-71)
- **Vấn đề.** Sau khi khách dùng ô email, Shopify chèn `div.h-captcha` cao 0 px làm con cuối của form. Form là `grid`, `gap` 8 px, nên phần tử rỗng này vẫn thêm một khe: form cao từ 114 lên 122 px (màn hình 320 px), từ 124 lên 132 px (1440 px).
- **Giải pháp.** `.notify-form__form > div { position: absolute; }` đưa nó ra khỏi lưới. Không ẩn nó, vì hCaptcha phải chạy tiếp. Được/Mất của các cách khác: [newsletter-form-liquid.md](newsletter-form-liquid.md) mục 1.5.
- **Bẫy: không thêm `<div>` làm con trực tiếp của form này.** Nó sẽ rời lưới và đè lên phần khác. Cần bọc thì dùng thẻ khác.
- **Giới hạn.** Nếu Shopify đổi sang captcha có ô tick, ô đó sẽ đè lên form: phải xem lại luật này.
- **Đã đo** (320 và 1440 px): ô, nút, form lệch 0 px trên trang thật ở Chromium, Firefox và WebKit. NVDA/VoiceOver và máy thật: CHƯA KIỂM. CSS của snippet: 2157 B minified, 635 B gzip (sau FIX-73).

## 7. Thử gửi thật
1. Đẩy code lên một theme dev của store. Mở trang sản phẩm trên domain thật, thêm `?preview_theme_id=<id theme>&variant=<biến thể hết hàng>`. Không dùng `127.0.0.1`.
2. Gửi email hợp lệ. Mong đợi: URL `?contact_posted=true#NotifyForm-<section.id>`, thấy khung thành công; hộp thư cửa hàng nhận thư có Product, Variant, SKU, URL.
3. Gửi `a@b`. Mong đợi: khung lỗi hoặc form lỗi, tùy biến thể trang mở ra.
4. Không tìm cách vượt captcha; bước này do người làm.

## 8. Nợ kiểm
Người dùng gửi thật sau khi có kiểu dáng (T01a-N5); NVDA/VoiceOver (T07-A3); WebKit. Xem `docs/reports/product-page-plus-c.md`.

## 9. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .`: 0 error.
2. Biến thể hết hàng: đúng 1 `details.notify-form` đóng, 0 nút mua nhìn thấy (form mua nằm trong `div[hidden]`). Biến thể còn hàng: 0 `.notify-form`.
3. Thêm `?contact_posted=true` (không cần gửi): đúng 1 `.notify-form__success`, 0 form contact của snippet, ở cả biến thể hết hàng và còn hàng.
4. `?customer_posted=true`: Notify me vẫn đóng, vẫn có form.
5. `show_notify` tắt: 0 phần tử `.notify-form`.
6. 375px: nút rộng bằng cột; chữ tương phản ≥ 4,5:1 ở scheme 1 và 2.
7. `node tools/qa/notify-form-captcha-gap.cjs notify now <chromium|firefox|webkit>` (trang thật, sản phẩm hết hàng, không gửi form): 320 và 1440 đều PASS, dòng cuối `FAIL=0`.

Cập nhật tài liệu này khi: đổi trường gửi, đổi các ca in, thêm form contact khác vào trang sản phẩm, hoặc Shopify giữ được `variant` khi quay về.

## Câu hỏi mở
- Kết quả gửi thật với bản đã có kiểu dáng (T01a-N5): người dùng.
