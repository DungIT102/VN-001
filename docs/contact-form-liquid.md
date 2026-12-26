# contact-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/contact-form.liquid`
Liên quan: [notify-form-liquid.md](notify-form-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · [safe-rich-text-liquid.md](safe-rich-text-liquid.md) · [site-header-js.md](site-header-js.md) · [main-page-liquid.md](main-page-liquid.md) · `button.liquid` (chưa viết) · kế hoạch `docs/plans/store-pages.md`, task `docs/tasks/store-pages.md` (PRD-31, Task B)

Section in một form liên hệ: tên, email, điện thoại, lời nhắn. Khách gửi thì Shopify xử lý và tải lại trang; section đọc kết quả rồi in câu báo. Viết tay, không có file JS. `page.about.json` và `page.contact.json` đặt sẵn nó.

**Trách nhiệm duy nhất:** thu lời nhắn và báo kết quả gửi. **Giao diện công khai:** id `ContactForm-<section id>` (đích của `#` trên URL) và thuộc tính `data-state`. Không phát sự kiện, không có nút chỉnh CSS công khai của riêng file.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, có static block `header-text` id `heading` |
| Không đặt được ở | template `product`; nhóm `header`, `footer`, `custom.overlay` |
| JS | Không |
| CSS | 1.549 B minified, 517 B gzip (`tools/qa/minify-stylesheet.cjs`, 2026-12-26, sau FIX-64); trần 1,9 KB minified |

**Trước khi sửa tay:** nguồn sự thật là file này, không có generator. Tên ô `contact[name]`, `contact[email]`, `contact[phone]`, `contact[body]` là tên gửi cho Shopify, không đổi theo ý thích.

```
khách gửi ─► Shopify ─► tải lại trang, URL có #ContactForm-<section id>
                              │
      form.posted_successfully? / form.errors ─► data-state ─► CSS (:target chọn form nào hiện câu báo)
```

## 1. Quyết định

### 1.1 Ba trạng thái do máy chủ in
- **Vấn đề:** khách cần biết đã gửi được chưa, mà kế hoạch đòi 0 file JS mới.
- **Giải pháp:** Liquid đọc kết quả rồi in sẵn giao diện.

| Trạng thái | Khi nào | `data-state` | Câu trạng thái | Các ô |
|---|---|---|---|---|
| Chưa gửi | lần đầu mở trang | không có | có thẻ `p` nhưng `hidden` | hiện |
| Thành công | `form.posted_successfully?` | `success` | `contact_form.success` | ẩn bằng CSS, **vẫn có trong HTML** |
| Lỗi | `form.errors` | `error` | `contact_form.error`; thêm `contact_form.error_email` dưới ô email nếu lỗi ở email | hiện |

- **Ưu điểm:** không phụ thuộc JS; câu báo có trong HTML ngay khi trang tải.
- **Nhược điểm:** mỗi lần gửi là một lần tải lại trang.
- **Bẫy:** đừng bỏ các ô khỏi HTML khi thành công. Mục 1.2 cần chúng để hiện lại form thứ hai.
- **Bẫy khi thử:** thêm `?contact_posted=true` vào URL thì thấy trạng thái thành công, nhưng **Shopify không cho giả trạng thái lỗi qua URL**. Muốn xem trạng thái lỗi thì dùng bản thử ở mục 10.

### 1.2 Hai form trên cùng trang: `:target`
- **Vấn đề:** Shopify trả kết quả chung cho **mọi** form `contact` trên trang. Máy chủ không nhận được phần `#…` của URL nên không biết khách gửi form nào. Không làm gì thì gửi form 1, form 2 cũng báo "đã gửi" và mất các ô.
- **Giải pháp:** máy chủ in cùng trạng thái cho cả hai, CSS sửa lại form không phải đích:
```css
body:has(.s-contact-form__form:target) .s-contact-form__form:not(:target) { … }
```

Ví dụ hai form đều có `data-state="success"`:
| URL | Form 1 | Form 2 |
|---|---|---|
| `#ContactForm-<form 1>` | hiện câu báo, ẩn ô | như chưa gửi |
| `#ContactForm-<form 2>` | như chưa gửi | hiện câu báo, ẩn ô |
| không có `#` | hiện câu báo | hiện câu báo |

- **Ưu điểm:** 0 JS. Điều kiện chỉ xét `.s-contact-form__form:target`, nên bấm link bỏ qua (`#` khác) không làm mất câu báo.
- **Nhược điểm:** CSS chỉ sửa cái **nhìn thấy**.
  - Khi lỗi, ô email của form kia vẫn mang `aria-invalid`.
  - Cả hai form đều in lại chữ khách vừa gửi.
  - **Nợ `aria-describedby`:** mỗi form trỏ tới câu trạng thái của nó. Câu của form kia bị ẩn bằng `display: none`, nhưng trình đọc màn hình có thể vẫn đọc nó làm mô tả. Task ghi là không sửa được nếu không có JS. Nghe thử bằng NVDA: **CHƯA KIỂM**.
- **Bẫy:** giữ luật `body:has(…)` thành luật riêng. Trình duyệt không hiểu `:has()` bỏ cả luật; gộp chung thì mất luôn các luật khác.
- **Vì sao cấm ở trang sản phẩm:** trang đó đã có form báo có hàng ([notify-form-liquid.md](notify-form-liquid.md)), cũng là form `contact`, nên hai bên báo nhầm kết quả của nhau. Form bản tin dùng loại `customer`, không dính.

### 1.3 `id` nằm trên chính thẻ `form`
- **Vấn đề:** sau khi gửi, focus phải tới chỗ có kết quả. Khi URL có `#`, trình duyệt bỏ qua `autofocus`.
- **Giải pháp:** `id="ContactForm-…"` và `tabindex="-1"` nằm trên `form`, là đích của `#`. `aria-describedby` của form trỏ tới câu trạng thái. Câu trạng thái có `autofocus` làm đường dự phòng khi URL không có `#`.
- `scroll-margin-block-start` bằng `--stf-sh-height` (dự phòng `--stf-size-56`) để header dính không che đỉnh form.
- Đã đo trên trang thật (AC B-A2, 2026-12-26): Chromium ở 375 và 1440; Firefox và WebKit ở 1440 chỉ đo trạng thái thành công. Firefox khi tắt JavaScript: **CHƯA KIỂM** (công cụ treo).

### 1.4 Không dùng màu lỗi
- **Vấn đề:** chữ thường cần tương phản 4,5:1. Màu lỗi chung `--stf-status-danger` trên nền chỉ đạt 1,57:1 ở scheme 3 và 3,79:1 ở scheme 4.
- **Giải pháp:** chữ lỗi giữ màu chữ của scheme. Dấu hiệu lỗi là **câu chữ** và **viền ô dày hơn** (`--stf-border-bold`, 2px, thay cho 1px).
- **Ưu điểm:** 6,16:1 trở lên ở bốn scheme (trang tĩnh, 2026-12-25). Không phụ thuộc vào việc phân biệt màu.
- **Nhược điểm:** lỗi kém nổi hơn chữ đỏ.
- **Cách khác:** đổi token màu lỗi. Đó là vùng nền tảng nên chỉ ghi đề xuất ở `docs/refactor-backlog.md`.

### 1.5 Điền sẵn thông tin khách đã đăng nhập
- **Giải pháp:** tên, email, điện thoại lấy `form.*` trước, trống thì lấy từ `customer`.
- **Ngoại lệ:** đang ở trạng thái lỗi thì **không** lấy từ `customer`. Ví dụ khách xóa số điện thoại rồi gửi, email sai: nếu điền lại từ tài khoản, lần gửi sau sẽ gửi số mà khách cố ý bỏ.
- Chữ in lại đều qua `escape`. Thử bằng mã chèn trên trang thật: **CHƯA KIỂM** (cần một lần gửi lỗi thật, xem dưới).

> **Sau một lần gửi lỗi thật, Shopify chỉ trả lại lời nhắn** (người dùng gửi tay `a@b`, 2026-12-26). URL đưa về là `?contact[body]=…&form_type=contact#ContactForm-<section id>`: tên, email, số điện thoại **trống**, câu trạng thái và câu lỗi email có hiện. Theme không lấy lại được ba ô này từ Shopify. Vì vậy ô email có `pattern` đòi tên miền có dấu chấm (`type="email"` tự nó nhận `a@b`): trình duyệt chặn trước khi gửi, khách không mất chữ. `title` đưa câu lỗi vào thông báo của trình duyệt; khi ô chưa lỗi, trình đọc màn hình có thể đọc câu này như lời hướng dẫn.
>
> **Vì sao máy không tự gửi được:** Shopify gắn hCaptcha vào form, trình duyệt tự động bị giữ lại trước khi gửi, và dự án không lách captcha. Gửi từ `127.0.0.1` cũng bị chặn ("Your connection needs to be verified"): thử tay ở tên miền myshopify. Để dựng lại trạng thái lỗi mà không gửi, mở URL trên với `contact[body]` và KHÔNG kèm email; kèm một email dạng `a@b` thì `form.errors` trống, phép thử sai.

### 1.6 Nhãn nằm trên ô
Video mẫu để chữ mờ trong ô. Người dùng duyệt nhãn phía trên, vì chữ mờ mất khi khách gõ. Email và lời nhắn bắt buộc (lời nhắn: người dùng chốt 2026-12-26, để shop không nhận tin trống), nhãn nói bằng chữ: "Email (required)", "Message (required)". Lời nhắn chỉ có dấu cách vẫn qua: chặn phải thêm JS, chưa đáng. Shopify đòi email nên không có setting để ẩn ô này.

## 2. Setting
| Nhãn · id | Kiểu | Mặc định | Tác dụng | Hiệu lực |
|---|---|---|---|---|
| Show phone number field · `show_phone` | `checkbox` | **bật** | in hoặc bỏ ô điện thoại | Ngay |
| Button label · `button_label` | `text` | trống | trống thì dùng `contact_form.submit` ("Send message") | Ngay |
| Text below the button · `terms` | `richtext` | trống | dòng chữ dưới nút; trống thì không in thẻ nào | Ngay |
| `color_scheme` | `color_scheme` | **`scheme-1`** | class `color-<scheme>` | Ngay |

Vì sao không dùng setting toàn cục: các giá trị này khác nhau theo từng section (task mục 3).

Tiêu đề và mô tả thuộc block `header-text`. Preset điền "Contact us", để trống `subheading` và `description`.

**Khóa locale:** `en.default.json`: `contact_form.` + `form_label`, `name_label`, `email_label`, `phone_label`, `message_label`, `submit`, `success`, `error`, `error_email`. `en.default.schema.json`: `contact_form.name`, `contact_form.settings.*`, `contact_form.presets.heading`.

## 3. Cấu trúc HTML
```
div.s-contact-form.color-<scheme>
└ div.s-contact-form__inner
  ├ div.s-contact-form__heading#…-label > header-text     (tiêu đề trống: span#…-label[hidden])
  └ form#ContactForm-<section id>.s-contact-form__form[tabindex=-1][aria-labelledby][aria-describedby]
    ├ p.s-contact-form__status#…-status[hidden | data-state]
    └ div.s-contact-form__fields[data-state]
      ├ div.s-contact-form__field               tên
      ├ div.s-contact-form__field               email (+ p.s-contact-form__error khi lỗi)
      ├ div.s-contact-form__field--full         điện thoại
      ├ div.s-contact-form__field--full         lời nhắn (textarea)
      └ div.s-contact-form__actions             nút gửi, .s-contact-form__terms
```
- **Tên của form** lấy từ khối tiêu đề. Khối trống thì dùng chữ ẩn `contact_form.form_label`. Hai form cùng trang nên có hai tiêu đề khác nhau.
- Mọi `id` ghép từ `section.id` nên hai section không trùng id.

## 4. CSS và bẫy
Toàn bộ ở tầng 4 (`{% stylesheet %}`); không có `{% style %}`. Màu chữ, nền và bo góc của ô đến từ `base.css`.

| Biến của file khác | Chủ | Ở đây làm gì |
|---|---|---|
| `--stf-parent-align` | hợp đồng của các block tiêu đề | đặt `center` |
| `--stf-sn-button-min-height` | `snippets/button.liquid` | đặt `var(--stf-size-44)`: nút gửi cao ít nhất 44 px, kể cả khi cỡ nút của theme là 40 px |
| `--stf-sh-height` | `assets/site-header.js` | đọc |

- Từ `48em` (768px) tên và email chung một hàng; nhỏ hơn thì một cột. Bề rộng tối đa `--stf-container-sm` (720px).
- Nhãn dài tự xuống dòng nhờ gốc `.button` (FIX-64), section không viết luật riêng. Luật `.s-contact-form__submit` chỉ có một class vì nó chỉ đặt nút chỉnh, không tranh thuộc tính nào với `.button`. **Bẫy:** đừng đổi sang `min-height` viết thẳng: bên nào thắng sẽ tùy thứ tự stylesheet trong bundle.
- **Bẫy:** `align-items: start` ở lưới ô giữ cho câu lỗi dưới email không kéo giãn ô tên bên cạnh.

## 5. JavaScript
Không có. Kế hoạch đòi 0 file JS mới; trạng thái do Liquid in, chọn form do `:target`.

## 6. Khả năng truy cập
| Đã có trong code | Kết quả kiểm |
|---|---|
| `label` luôn hiện, `autocomplete` là `name`, `email`, `tel` | đạt: axe 0 vi phạm ở ba trạng thái (B-A1, trang thật, 2026-12-26) |
| Lỗi email: `aria-invalid`, `aria-describedby` tới câu lỗi | đạt (B-A1), đo trên bản thử của trạng thái lỗi, không phải lần gửi thật |
| Chữ lỗi | 6,16:1 trở lên, bốn scheme, trang tĩnh |
| Nút cao tối thiểu `--stf-size-44` | đạt (B-N3, ca `layout`, 320, 375, 1440) |
| Viền ô ≥ 3:1 (trên nền xám: so với bên trong ô) | đạt (B-A1) |

NVDA, VoiceOver: **CHỜ NGƯỜI**. Viền ô và câu lỗi trong `forced-colors`, thứ tự Tab trên trang about, contact: **CHƯA KIỂM** (AC A7).

## 7. Hiệu năng
0 file JS. CSS ở mục 0. CLS ở trạng thái lỗi: **chưa đo** (AC P2).

## 8. Phạm vi ảnh hưởng
Section gọi `header-text`, `button`, `safe-rich-text`; sửa một trong ba thì xem lại form. Thêm một form `contact` khác vào theme thì đọc lại mục 1.2 trước. Cụm nhãn, ô, câu lỗi giống `notify-form` khoảng 15 dòng; lead chọn không tách, ghi nợ.

## 9. Kết quả trên trang thật và phần còn nợ
Nguồn: `docs/tasks/store-pages.md`, Lịch sử 2026-12-26 14:57 và 15:05.

| Việc | Trạng thái |
|---|---|
| Hai form cùng trang: trỏ form 1, form 2, không có `#` (B-N1) | đạt |
| 320, 375, 1440: không cuộn ngang; tên và email chung hàng từ 768 (B-N3) | đạt |
| axe, nhãn, tương phản ở ba trạng thái (B-A1); focus và đỉnh form (B-A2) | đạt, giới hạn ghi ở mục 1.3 và 6 |
| Sau lỗi thật: câu báo hiện, lời nhắn còn; `a@b` bị trình duyệt chặn (B-N2, B-N4) | Đạt, Chromium, Firefox, WebKit; mã chèn sau lỗi thật: **CHƯA KIỂM** |
| Gửi thành công thật: câu cảm ơn | Đạt (người dùng gửi tay 2026-12-26). Thư tới hộp thư, nút Back: **CHƯA KIỂM** |
| Lời nhắn trống: trình duyệt chặn, 0 POST | xem docs/tasks/store-pages.md |
| Khách đã đăng nhập | **CHƯA KIỂM**, script không phủ |
| Firefox tắt JavaScript | **CHƯA KIỂM** |
| NVDA ở form thứ hai (nợ mục 1.2) | **CHỜ NGƯỜI** |
| CLS ở trạng thái lỗi | **chưa đo** |

Mọi kết quả ở **trạng thái lỗi** đo bằng bản thử `sections/qa-contact-error.liquid`: bản chép của file này, ép vào nhánh lỗi và điền sẵn tên, email. Nó chứng minh giao diện, không chứng minh Shopify trả lại chữ khách gõ.

## 10. Tự kiểm tra khi sửa file này
Fixture không commit, có thể không có trên máy bạn. `templates/index.qa-forms.json`: `form1` đủ ô; `form2` tắt điện thoại, nhãn nút dài, có `terms`. `templates/index.qa-error.json` (mở `/?view=qa-error`) dùng `sections/qa-contact-error.liquid`; **sửa file này thì chép lại sang bản thử**, nếu không bạn đo code cũ.
1. `shopify theme check --path .`: 0 error. `node tools/qa/naming.cjs check sections/contact-form.liquid`: `FAIL=0`.
2. `node tools/qa/minify-stylesheet.cjs sections/contact-form.liquid`: `minBytes` ≤ 1900.
3. `/?view=qa-forms`: 4 ô ở `form1`, 3 ô ở `form2`, 0 id trùng.
4. Thêm `?contact_posted=true#ContactForm-<id form 1>`: 1 câu báo nhìn thấy, `form2` đủ 3 ô.
5. Email trống hoặc sai rồi bấm gửi: 0 request POST.
6. 320, 375, 1440: không cuộn ngang. Tên và email chung hàng từ 768.
7. `node tools/qa/contact-form.cjs chromium 1440 success,two,layout`: 0 `FAIL`. Ý ở trạng thái lỗi báo `CHUA KIEM` là đúng, vì URL không giả được lỗi. Các ca khác và biến môi trường ghi ở đầu script.

Cập nhật tài liệu này khi: người dùng gửi thử xong (mục 9), đổi setting, đổi cách chọn form, hoặc token màu lỗi được sửa.

## Câu hỏi mở
- Lý do cấm đặt ở header, footer, overlay chưa được ghi nhận. Cần hỏi lead.
- Chuỗi `contact_form.*` mới có tiếng Anh. Thêm ngôn ngữ khác thì cần dịch.
