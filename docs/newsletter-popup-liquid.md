# newsletter-popup.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/newsletter-popup.liquid` (6.587 B raw ở nhánh PRD-12b; 8.612 B trước khi form chuyển sang snippet)
Liên quan: [newsletter-form-liquid.md](newsletter-form-liquid.md) · [site-footer-liquid.md](site-footer-liquid.md) · [newsletter-popup-js.md](newsletter-popup-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-group-json.md](overlay-group-json.md) · [base-css.md](base-css.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · `docs/plans/newsletter-popup.md` · `docs/reports/newsletter-popup.md`

Section popup đăng ký bản tin (PRD-10). Viết tay. Nó nằm trong section group `overlay-group` (chỉ thêm được vào group `custom.overlay`), dùng khung `overlay-dialog` biến thể `popup`, và gửi email bằng form `customer` của Shopify (tải lại trang). Lọc điều kiện (trang chủ, khách đã đăng nhập) làm bằng Liquid; mở/đóng/ghi nhớ do `<newsletter-popup>` trong [newsletter-popup-js.md](newsletter-popup-js.md).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (không theme block con, không `presets`), `enabled_on.groups: ["custom.overlay"]` |
| Nơi dùng | `sections/overlay-group.json` khóa `newsletter-popup`, order cuối; `layout/theme.liquid` render group ở mọi trang, nhưng section tự thoát sớm (mục 8) |
| Mã PRD | PRD-10 |
| JS | Có: `assets/newsletter-popup.js` (`<script defer>` in TRONG khối `if popup_visible`, nên trang bị lọc không tải) |
| Ngân sách / đo | JS ≤ 1,4 KB min (đo 1.382 B) · CSS ≤ 1,2 KB (đo 1.002 B ở PRD-10; **PRD-12b: 477 B**, phần form chuyển sang `snippets/newsletter-form.liquid`) · DOM ≤ 45 (đo 22, không ảnh) · CLS 0 |

**0.1 Trước khi sửa tay.** Nguồn sự thật là file thật (không có generator). Hai chỗ editor có thể ghi đè: `sections/overlay-group.json` (merchant sắp xếp/xóa section) và giá trị setting lưu trong `config`/group JSON. Giữ bản git làm bản đối chiếu. Group JSON đang để `settings: {}`, nên giá trị mặc định lấy từ `default` trong schema.

## 1. Vì sao chọn đơn vị kiến trúc này
### 1.1 Modal `overlay-dialog` + form gửi thường (Phương án A)
- **Vấn đề.** Popup phải có mặt ở mọi trang nhưng chỉ hiện ở trang chủ/khi chưa đăng nhập; phải có nền mờ như thiết kế; kết quả gửi phải chịu được hCaptcha của Shopify.
- **Giải pháp** (Biên bản `docs/plans/newsletter-popup.md` §0, người dùng "Làm theo đề xuất. Oke" 2026-12-03): section trong `overlay-group`, `render 'overlay-dialog'` với `variant: 'popup'`, mở bằng `showModal()`. Điều kiện trang xét bằng Liquid: không thỏa thì 0 HTML, 0 script. Form `{% form 'customer' %}` gửi thường, trang tải lại, Liquid vẽ kết quả và popup tự mở lại.
- **Ưu.** Không có `fetch` (không hỏng khi Shopify bật hCaptcha); focus trap, Esc, backdrop do `<dialog>` lo; không JS vẫn gửi được. **Nhược.** Mỗi lần gửi tải lại cả trang; popup tự mở nên bị tính CLS nếu trang dịch (xem mục 7 và [base-css.md](base-css.md) 2.5); popup có mặt trên trang chủ dev cho MỌI lượt kiểm khác.
- **Cách khác đã cân nhắc** (Biên bản): B không modal (lệch thiết kế có nền mờ); C gửi bằng `fetch` (+~1,5 KB JS, hỏng khi hCaptcha bật cho form khách hàng).

### 1.2 Lọc điều kiện bằng Liquid, không bằng JS
Biên bản chốt "xét bằng Liquid (không thỏa → không render, 0 JS)". Đo: `/search`, `/cart` 0 thẻ, 0 request, Liquid thoát sớm 0,3–0,45 ms (T06-P1/P2).

### 1.3 PRD-12b: form chuyển sang snippet `newsletter-form` (thêm 2026-12-07)
- **Vấn đề.** Footer (`site-footer`) cần cùng form đăng ký; chép form thì hai bản và hai khối CSS sẽ lệch nhau.
- **Giải pháp** (Biên bản `docs/plans/site-footer.md`, người dùng "Chốt phương án A", 2026-12-06). `{% form 'customer' %}` cùng ô email, lỗi và thành công chuyển sang `snippets/newsletter-form.liquid`. Popup gọi `render 'newsletter-form'` với `id_prefix: 'NewsletterPopup', variant: 'popup', button_label: popup_button_label, class_prefix: 'newsletter-popup'` trong `capture popup_form`. Id (`NewsletterPopup-Form/-Email/-Error/-Success`), `autofocus` khi lỗi, `contact[tags]`, khóa `newsletter_popup.*` giữ nguyên; class cũ `newsletter-popup__*` giữ và THÊM `newsletter-form*`.
- **`data-posted` suy từ HTML.** `render` cô lập phạm vi nên `popup_posted` không về section. Section tìm chuỗi trong đầu ra snippet: chứa `id="NewsletterPopup-Success"` thì `success`; chứa `aria-invalid="true"` thì `error` (chi tiết [newsletter-form-liquid.md](newsletter-form-liquid.md) mục 1.2). `assets/newsletter-popup.js` **không đổi** ở nhánh này.
- **Ưu.** Một form cho popup và footer. **Nhược (Biên bản "MẤT chấp nhận").** Popup đã merge bị sửa nên phải chứng minh không đổi: outerHTML 3 trạng thái khớp bản chuẩn (T01a-N1), 0% pixel khác ở 1440×900 và 375×812 × mặc định/thành công/lỗi (T02a-N1).
- **Cách khác** (Biên bản): B theme block (thêm file, chưa nơi nào dùng lại) và C chép form (hai bản lệch nhau) đều đã loại.
- **Hai form `customer` trên một trang:** gửi ở footer có thể làm popup bật nhầm vì trạng thái `posted` là của cả trang; Biên bản "cách 1" muốn `newsletter-popup.js` bỏ qua `data-posted` khi `location.hash` khác `#NewsletterPopup-Form`. Phần JS này đã có từ Task.03b (@ae1a2c3), xem [newsletter-popup-js.md](newsletter-popup-js.md) và [site-footer-liquid.md](site-footer-liquid.md) mục 1.2.

## 2. Setting và tham số
Setting section (không phải Theme settings). Hiệu lực ở đây = section đọc ngay.
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Bảng màu popup | picker; **scheme-1** | tham số `scheme` của `overlay-dialog` (class scheme trên dialog) | Ngay |
| `delay` | Chờ sau `load` | 0–30 s, bước 1, **5** | `data-delay` → `setTimeout` trong JS | Ngay |
| `home_only` | Chỉ trang chủ | **bật** | `template.name != 'index'` → không render | Ngay |
| `hide_for_customers` | Ẩn khi đã đăng nhập | **bật** | `customer` có giá trị → không render | Ngay |
| `show_once` | Nhớ lúc đóng | **bật** | `data-show-once` → JS ghi `stf-newsletter-dismissed` 30 ngày | Ngay |
| `image` | Ảnh phía trên | trống | `image_tag` 480×320, chỉ ≥ 48em | Ngay |
| `heading` (`inline_richtext`) | Tiêu đề = tên dialog | **"Signup for our newsletter"** | `title` của `overlay-dialog` | Ngay |
| `text` (`richtext`) | Mô tả | mặc định có | `.newsletter-popup__text` | Ngay |
| `button_label` | Chữ nút | **"Subscribe"** | `button` snippet | Ngay |
| `secondary_text` (`richtext`) | Dòng phụ (privacy) | mặc định có | `.newsletter-popup__secondary` | Ngay |

**Bẫy (FIX-46, commit `3ec8237`):** ảnh không alt phải in `alt=""`, vì `image_tag` bỏ hẳn thuộc tính khi nhận `nil`; code gán `popup_image_alt = popup_image.alt | default: ''`. Chưa thử trên trang thật.

`text` và `secondary_text` in qua `safe-rich-text`: thẻ ngoài danh sách cho phép hiện thành chữ (FIX-40). Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

- Trong editor (`request.design_mode`) điều kiện `home_only`/`hide_for_customers` bị bỏ qua để popup luôn render và chọn section là thấy.
- `heading` đi qua `strip_html | escape_once | strip`; trống thì dùng khóa `newsletter_popup.title_fallback`. `button_label` trống thì `button.liquid` sẽ không vẽ nút, nên có `newsletter_popup.button_fallback` (T01 P2 → T05).
- **Khóa dịch** (chỉ có `locales/en.default.json` và `locales/en.default.schema.json`; theme **không có locale ngôn ngữ khác**, nên không có chuỗi "cần dịch"):
  | Khóa (`en.default.json`) | Giá trị |
  |---|---|
  | `newsletter_popup.title_fallback` | Newsletter signup |
  | `newsletter_popup.email_label` | Email |
  | `newsletter_popup.email_placeholder` | Email |
  | `newsletter_popup.button_fallback` | Subscribe |
  | `newsletter_popup.success` | Thanks for subscribing! |
  | `newsletter_popup.error_email` | Enter a valid email address. |
  | `newsletter_popup.error_generic` | We could not sign you up. Please try again. |
  Khóa schema: `newsletter_popup.name`, `newsletter_popup.settings.*` (đủ cho 10 setting + 2 header) và `overlay_group.name`.
- **Tên cũ → tên mới (bẫy):**
  | Cũ | Mới | Hậu quả nếu còn dùng tên cũ |
  |---|---|---|
  | `t:cart_drawer.group_name` | `t:overlay_group.name` | Khóa cũ đã bị xóa khỏi `en.default.schema.json`; editor hiện khóa thô, **không báo lỗi lúc chạy** |

## 3. Cấu trúc HTML
```
newsletter-popup.newsletter-popup[data-section-id data-delay data-show-once data-design-mode (data-posted)]
  dialog.overlay-dialog--popup#NewsletterPopup   (do snippet overlay-dialog)
    header: h2 (heading) + nút đóng
    body:
      .newsletter-popup__media > img.newsletter-popup__image   (chỉ khi có ảnh)
      .newsletter-popup__text
      form#NewsletterPopup-Form.newsletter-popup__form.newsletter-form.newsletter-form--popup   (từ PRD-12b do snippet newsletter-form in)
        input[hidden][name="contact[tags]"][value="newsletter"]
        label.visually-hidden + input#NewsletterPopup-Email[type=email][required][autocomplete=email]
        p#NewsletterPopup-Error   (chỉ khi lỗi)
        button.newsletter-popup__submit (snippet button)
      HOẶC p#NewsletterPopup-Success (thay cả form khi thành công)
      .newsletter-popup__secondary
```
| Chọn | Lý do (đã ghi nhận) |
|---|---|
| Thẻ gốc `<newsletter-popup>` | Móc cho JS; custom element bắt buộc có gạch ngang (CLAUDE.md §5) |
| `<label class="visually-hidden">` + placeholder | Ô email có nhãn truy cập được (AC 6 kế hoạch); placeholder "Email" khớp nhãn |
| Lỗi: `aria-invalid="true"`, `aria-describedby="NewsletterPopup-Error"`, `autofocus` | Biên bản T04 "b. ok": thông báo bằng HTML thay vì live region do JS ghi (đỡ ~byte JS) |
| Thành công: `aria-describedby="NewsletterPopup-Success"` trên `<dialog>` | Cùng quyết định T04; mô tả accessible của dialog = câu cảm ơn |
| `{{ block.shopify_attributes }}` | Không có: đây là section, không phải theme block |

**Bẫy: `replace_first: '<dialog'`.** Sau khi gửi, dialog phải mở sẵn (không JS vẫn thấy). `overlay-dialog` không có tham số `open`, nên section chèn thuộc tính bằng `popup_dialog | replace_first: '<dialog', '<dialog open …'`. Nếu snippet `overlay-dialog` đổi cách in thẻ `<dialog` (ví dụ có chuỗi `<dialog` trong chú thích đứng trước), popup sau gửi sẽ không mở và **không báo lỗi**. Lý do không thêm tham số vào snippet chưa được ghi nhận (kế hoạch §2 ghi "KHÔNG sửa" snippet trước T02); cần hỏi liquid-builder.
**Bẫy 2: không JS thì dialog `open` là không-modal** (kế hoạch AC-3 chấp nhận). Khi có JS, `connectedCallback` gỡ `open` rồi gọi `showModal()`.

## 4. CSS: nhà của từng quy tắc
| Tầng | Có không | Nội dung |
|---|---|---|
| 1 base.css | Đọc | `.visually-hidden`, `.body-*`, `html { scrollbar-gutter: stable }` ([base-css.md](base-css.md) 2.5) |
| 2a/2b | Đọc | `--stf-tt-*`, `--stf-bh-md`, `--stf-input-border`, `--stf-button-r`, `--stf-input-radius-factor` |
| 3 snippet | Đọc | `overlay-dialog` lo khung/vị trí/chuyển động; variant `popup` đệm 48 ([overlay-dialog-liquid.md](overlay-dialog-liquid.md) 4.2b) |
| 3 snippet (PRD-12b) | Đọc | `newsletter-form` sở hữu CSS form: lưới popup, ô, nút, viền lỗi (1201 B min, dùng chung với footer; xem [newsletter-form-liquid.md](newsletter-form-liquid.md)). Khi khách dùng ô email, Shopify chèn `div.h-captcha` cao 0 px vào cuối form; snippet đặt nó `position: absolute` để popup không cao thêm 12 px (FIX-70, mới đo ở Chromium; mục 1.5 của tài liệu đó) |
| 4 `{% stylesheet %}` | **Có** (PRD-10: 1.002 B; **PRD-12b: 477 B**, không Liquid) | bố cục nội dung, ảnh 3:2. Ô + nút đầy rộng và viền lỗi nay nằm ở snippet |
| 5 `{% style %}` | Không | không có giá trị theo instance (scheme đi qua class) |

Điểm cần biết:
- `--stf-tt-heading/body/button: uppercase` đặt ở `.newsletter-popup` để h2, `.body-*`, `.button` tự in hoa không cần chạy đua độ đặc hiệu. **Lệch so với kế hoạch §6** (ghi "chữ hoa bằng `text-transform`") và **block đặt lại biến tầng 2a** (bản đồ N17). Cần chủ dự án xác nhận cách này (câu hỏi mở 3).
- Ô email `text-transform: none` (chữ gõ giữ nguyên); chỉ `::placeholder` in hoa.
- Nút `--stf-bh: var(--stf-bh-md)` để cùng cao 44 với ô (`button.liquid` đọc `var(--stf-bh)`).
- Ảnh: `.newsletter-popup__media { display: none }` dưới 48em, nên ảnh `loading="lazy"` trong khối ẩn không bị tải ở mobile.
- `[aria-invalid='true']` đổi `border-width` sang `--stf-border-bold`: dấu hiệu lỗi không chỉ bằng màu (1.4.1), chiều cao ô cố định nên không dịch bố cục.
- Chú thích `/* FR-NP-1 */` (viền ô) và `/* FR-CD-6 */` (màu chữ lỗi) đánh dấu nợ token (mục 8).
- Thiết kế vs theme (**lệch chủ đích**, người dùng "ưu tiên theo theme settings", Biên bản T02): font tiêu đề, letter-spacing, bo góc nút theo Theme settings, không ép theo ảnh Figma. Đệm popup 48 bốn phía từ 48em; nút đóng giữ kiểu chung 36 viền tròn. AC-T02-N1 coi các lệch #5–8 là chủ đích (không tính P1).

## 5. JavaScript
Xem [newsletter-popup-js.md](newsletter-popup-js.md). Section chỉ cung cấp 5 thuộc tính `data-*` và thẻ `<script src defer>`.

## 6. Khả năng truy cập (đo ở Chromium + Firefox; WebKit nợ)
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe | 0 vi phạm | mở / thành công / lỗi × 1440 / 375 |
| Focus | vào nút đóng; Tab vòng; Esc/X/nền trả focus về link trước đó | T03-A1, T07-A1 |
| Tên dialog | = tiêu đề (`aria-labelledby` từ snippet) | |
| Tương phản chữ | 18,88 / 6,16 / 14,83 (và 18,88 lần nữa) | T04-A1; báo cáo tổng hợp không ghi thứ tự scheme và đối tượng đo từng số |
| Vùng chạm | 44 (ô) / 44 (nút) / 36 (đóng) | |
| Viền ô scheme-3 | viền/nền popup 2,35:1 (trượt riêng viền), nền ô 3,07:1, viền/nền ô 3,82:1 | T02-A1 → FR-NP-1 (P2) |
| Reflow | chuỗi 1,5× ở 320 px không cuộn ngang | T05-A1 |
| forced-colors | viền ô và ring thấy | |
| reduced-motion | đạt theo báo cáo T07 (chi tiết từng thuộc tính chưa xác minh); **`::backdrop` còn fade 0,3 s** (file dùng chung, P2) | |
- **Chờ người:** NVDA/VoiceOver (kịch bản `docs/reports/newsletter-popup-t07-a2.md`, T07-A2).
- **P2 file dùng chung:** `.overlay-dialog__body` có `tabindex=0`, thêm một điểm dừng Tab trước ô email.
- Chữ lỗi chưa có màu riêng (FR-CD-6), nhận biết nhờ viền dày + chữ.

## 7. Hiệu năng
| Chỉ số | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| JS | ≤ 1,4 KB min | 1.382 B min / 693 B gzip | chỉ tải ở `/` |
| CSS section | ≤ 1,2 KB | 1.002 B (PRD-10, báo cáo T04) → **477 B** (PRD-12b, T06: −526 B vs 1003 B của `dev`; phần form khi đó 1198 B sang snippet, nay 1201 B, popup + snippet tăng ròng +672 B) | `qa/css-size.cjs`, 1 KB = 1024 B |
| DOM | ≤ 45 | 22 (không ảnh); nhánh ảnh +2 node theo code, **chưa đo thật** | |
| Request ảnh trước khi mở | 0 | 0 | 375 và 1440 |
| CLS | 0 | 0 (tải + lúc popup mở, 18/18 lượt) | 1440/375, chặn font, **có** `scrollbar-gutter: stable` |
| Lighthouse `/` mobile | A/B với `dev` | perf 91 → 92,5 (10 cặp, p 0,25), LCP 1024 → 1012 ms | theme 192303628584 vs 192388989224 |
- TBT `/` 320–370 ms có sẵn ở `dev` (script ngoài theme), không do popup.
- Trước khi sửa `scrollbar-gutter`: CLS 0,007 (1440) / 0,011 (375) vì popup tự mở khóa cuộn làm header dịch 15 px (FR-NP-2).

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi |
|---|---|
| Trang không phải `index` (home_only bật) / khách đăng nhập (hide bật) | 0 HTML, 0 script. `hide_for_customers`: chỉ đọc code, **render với khách thật CHƯA KIỂM** |
| Editor | luôn render; mở khi chọn section |
| `?customer_posted=true` | thành công: `<dialog open>` + cảm ơn, JS ghi `stf-newsletter-subscribed` |
| Lỗi email | ô có `aria-invalid`, `autofocus`, giữ lại giá trị đã gõ (`form.email` qua filter `escape`), dòng `error_email` |
| Lỗi khác | dòng `error_generic` |
| Không ảnh | không có `.newsletter-popup__media` |
| Ảnh | khung 3:2 `object-fit: cover`; **N16:** `info` schema khuyên ảnh 1000×1000, khung hiển thị 3:2 nên cắt ~1/3 chiều cao. Quyết Q6 của lead: giữ `info` nguyên, hiển thị 3:2 (lệch hướng dẫn, P2) |
| Banner cookie của Shopify | chồng lên popup (2 lớp phủ), P2 ghi mốc template |
| Mất `text`/`secondary_text` | khối tương ứng không render |

## 9. Phạm vi ảnh hưởng
Chi tiết [impact-map.md](impact-map.md). Chạm file dùng chung: `snippets/overlay-dialog.liquid` (variant `popup`), `assets/base.css` (`scrollbar-gutter`, R4), `sections/overlay-group.json` (R4), hai file locale. **Popup tự mở ở `/`** sau 5 s nên mọi script QA của block khác phải đặt `localStorage['stf-newsletter-dismissed'] = Date.now() + 1e10` trước khi tải trang (xem `tools/qa/README.md`).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error; log theme dev không "Failed … overlay-group.json" sau khi đổi nhánh.
2. `/` kho trống: sau 5 s `dialog:modal` của `#NewsletterPopup` mở; 0 request `newsletter-popup.js` ở `/search` và `/cart`.
3. Đóng bằng Esc: focus về phần tử trước đó; `localStorage['stf-newsletter-dismissed']` ≈ `Date.now() + 2.592.000.000`; tải lại không mở.
4. `/?customer_posted=true`: popup mở ≤ 1 s, form thay bằng cảm ơn, `stf-newsletter-subscribed = 1`, 0 POST thật.
5. 1440 và 375: ô và nút cao 44; 320 px với chuỗi dài 1,5× không cuộn ngang; axe 0.
6. Đo CLS ở `/` (chặn font): 0. JS ≤ 1.400 B min, CSS ≤ 1.200 B.
7. Editor thật (CHỜ NGƯỜI): chọn section mở popup, bỏ chọn đóng.
8. (PRD-12b) Popup sau khi form thành snippet: outerHTML mặc định và thành công khớp bản chuẩn (chỉ thêm class `newsletter-form*`); 1440×900 và 375×812 × 3 trạng thái: 0% pixel khác (`tools/qa/newsletter-form-t02a-fid.cjs`); CSS section = 477 B (±5%).
9. (PRD-12b) `data-posted` còn đúng: `?customer_posted=true` → `data-posted="success"`; lỗi giả lập → `error`. Dấu hiệu là chuỗi `id="NewsletterPopup-Success"` và `aria-invalid="true"` trong đầu ra snippet.
10. (PRD-12b) Trang `/` có cả footer lẫn popup: gửi ở footer có làm popup mở nhầm không (hiện CÓ thể, chưa áp phần JS của Biên bản).

## Nợ kiểm và câu hỏi mở
- Nợ kiểm: WebKit (T03/T04/T05/T07); CHỜ NGƯỜI: editor thật (T03-N4), gửi thật 1 lần (T04-N4, hCaptcha), NVDA/VoiceOver (T07-A2); `hide_for_customers` render với khách; DOM có ảnh.
- Câu hỏi mở: xem cuối báo cáo lead; gồm 13 câu designer ở `docs/specs/newsletter-popup.md` mục 12 và "Signup" vs "Sign up".

Cập nhật tài liệu này khi: đổi setting id/mặc định, đổi markup form/id `NewsletterPopup-*` (nay ở snippet `newsletter-form`; đổi chuỗi dấu hiệu `data-posted`), áp phần JS hash của Biên bản PRD-12b, đổi cách `overlay-dialog` in `<dialog`, thêm locale ngôn ngữ khác, FR-NP-1/FR-CD-6 được áp, hoặc chủ dự án quyết định về `--stf-tt-*`.
