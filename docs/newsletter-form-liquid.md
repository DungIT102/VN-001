# newsletter-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/newsletter-form.liquid`
Liên quan: [site-footer-liquid.md](site-footer-liquid.md) · [newsletter-popup-liquid.md](newsletter-popup-liquid.md) · [newsletter-popup-js.md](newsletter-popup-js.md) · [en-default-json.md](en-default-json.md) · [base-css.md](base-css.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/site-footer.md` · task `docs/tasks/site-footer.md` · báo cáo `docs/reports/site-footer-t01a-pr.md`, `site-footer-t02a-pr.md`, `site-footer-t04-pr.md`

Snippet vẽ form đăng ký bản tin: form `customer` của Shopify (ô email ẩn nhãn, nút gửi, dòng lỗi) và câu thông báo thành công. Tách ra từ `sections/newsletter-popup.liquid` ở PRD-12b để popup và footer dùng một bản duy nhất. Viết tay, tầng 3 CSS (snippet render markup thì snippet sở hữu CSS). 0 JS. Hai nơi gọi: `sections/newsletter-popup.liquid` (variant `popup`) và `sections/site-footer.liquid` (variant `inline`).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet |
| Nơi dùng | `sections/newsletter-popup.liquid`, `sections/site-footer.liquid` (Grep `render 'newsletter-form'`) |
| Mã PRD | PRD-12b (tách từ PRD-10) |
| JS | Không. Trạng thái do Liquid vẽ; popup đọc `data-posted` qua `assets/newsletter-popup.js` |
| CSS | 1201 B min, 415 B gzip (đo lại ở FIX-70, 2026-12-26; trần 1,3 KB = 1331 B, người dùng nâng ở T04) |
| Đo liên quan | `newsletter-popup.liquid` CSS 1003 → 477 B (phần form chuyển sang snippet); popup đổi 0 pixel (T02a-N1) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/site-footer.md` mục 0.
- **Hợp đồng với popup (id, thuộc tính, class) không được đổi.** Popup suy `data-posted` bằng cách tìm chuỗi trong HTML do snippet in ra: `id="NewsletterPopup-Success"` (thành công) và `aria-invalid="true"` (lỗi). Đổi một trong hai chuỗi này (hoặc id) thì popup không còn mở sau khi gửi, **không báo lỗi** (xem mục 1.2).
- Class cũ của popup (`newsletter-popup__form`, `__input`, `__error`, `__success`, `__submit`) được GIỮ để giữ outerHTML như trước; chúng không còn luật CSS nào (P2 T02a). Có thể xóa sau khi người dùng chấp nhận đổi outerHTML popup.
- Không có generator; không có `{% style %}`.

## 1. Quyết định

### 1.1 Một snippet dùng chung thay vì chép form
Xem Biên bản ở [site-footer-liquid.md](site-footer-liquid.md) mục 1.1 (A: một snippet; B: theme block, loại; C: chép form, loại vì hai bản form và CSS sẽ lệch nhau). **Cái giá:** popup đã merge bị sửa nên phải chứng minh không đổi: outerHTML popup 3 trạng thái so bản chuẩn (T01a-N1 ĐẠT: đã chuẩn hóa khoảng trắng và gỡ class `newsletter-form*`; nhánh lỗi chỉ so bằng đọc code) và 0 pixel (T02a-N1).

### 1.2 Phạm vi `render` bị cô lập: suy trạng thái từ HTML
**Vấn đề.** `{% render %}` không trả biến về nơi gọi. Popup cần `data-posted="success|error"` (hợp đồng của `newsletter-popup.js`); nếu snippet chỉ in form thì popup mất thuộc tính này.
**Giải pháp** (task T01a LƯU Ý 2, mặc định). Popup `capture` đầu ra snippet rồi:
```liquid
if popup_form contains 'id="NewsletterPopup-Success"'
  assign popup_posted = 'success'
elsif popup_form contains 'aria-invalid="true"'
  assign popup_posted = 'error'
endif
```
(trích `sections/newsletter-popup.liquid`). Snippet in một trong hai dấu hiệu tương ứng.
**Ưu điểm.** `newsletter-popup.js` không đổi; không thêm tham số trả về.
**Nhược điểm.** Hợp đồng ngầm dựa trên chuỗi văn bản: đổi cách in thuộc tính (ví dụ `aria-invalid=true` không dấu nháy) làm hỏng popup mà không có lỗi.
**Cách khác.** Task ghi "cách khác báo lead kèm Được/Mất"; không có phương án khác được ghi nhận trong báo cáo T01a. Lý do không đổi sang cách khác: chưa được ghi nhận.

### 1.3 Biến thể `popup` và `inline`
**Vấn đề.** Cùng một form, nhưng popup xếp dọc (ô trên, nút dưới, nút rộng 100%) còn footer xếp ngang trên một hàng khi đủ chỗ và đảo màu theo scheme.
**Giải pháp.** Tham số `variant` (`popup` mặc định, `inline`) sinh class `newsletter-form--<variant>`; CSS riêng cho từng biến thể, phần chung ở class `newsletter-form__*`.
- **Hàng inline (FIX-70)** `display: flex; flex-wrap: wrap`. Đủ chỗ: ô và nút chung hàng, ô : nút ≈ 2 : 1. Không đủ chỗ (chữ phóng to, nhãn dài): nút xuống dòng, ô và nút đều rộng hết hàng. Không có media query: điểm xuống dòng phụ thuộc cỡ chữ và độ dài nhãn, không phụ thuộc bề rộng màn hình.
  - Ô: `flex: 99999` lấy hết chỗ trống của hàng chung; `min-width: min(var(--stf-size-64) * 2, 100%)` tức ít nhất 8rem nhưng không quá một hàng (ở 320 px, chữ 200 %, 8rem = 256 px rộng hơn cả hàng).
  - Nút: `flex: 1 calc((100% - var(--stf-space-12)) / 3)`, tức một phần ba của hàng sau khi trừ khe; `min-width: fit-content` giữ nhãn trên một dòng, nhãn dài hơn cả hàng thì chữ tự xuống dòng.
  - Đo 1440: ô 290,7 / nút 145,3 (2,001:1), cao 44, cách 12; ảnh 287 / 149 (T02a-N2, tỉ lệ người dùng chọn "b" 2026-12-07). FIX-70 giữ số này: lệch 0 px ở 320 và 375, 1/64 px ở 768 và 1440 (chữ 100 %, nhãn "Subscribe").
- **Ô đảo màu** ở inline: nền ô = `--stf-scheme-text`, chữ và placeholder = `--stf-scheme-bg`; mọi cặp ≥ 6,16:1 ở scheme-1..4 (T02a-A1).
- **Lỗi inline** luôn ở hàng cuối, rộng hết hàng: `order: 1`, `width: 100%`, `overflow-wrap: anywhere`. Ô và nút chung hàng thì câu lỗi ở ngay dưới hàng đó; ô và nút xếp chồng thì câu lỗi nằm **DƯỚI nút** (lead chốt 2026-12-26). Thứ tự DOM vẫn là ô, lỗi, nút; ô nối với câu lỗi qua `aria-describedby`.
**Ưu điểm.** Một snippet, hai bố cục, không lặp markup. **Nhược điểm.** Khi xếp chồng, câu lỗi cách ô một nút. Ở 320 px, chữ 100 %, nhãn dài hơn "Subscribe" vài ký tự đã làm nút xuống dòng.
**Cách khác đã cân nhắc** (tỉ lệ 2 : 1: Biên bản 2026-12-07 "b"; cách xuống dòng: FIX-70, `docs/tasks/fix-70-newsletter-inline-wrap.md`):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **`flex-wrap`, ô : nút 2 : 1** (chọn, FIX-70) | Giữ tỉ lệ gần ảnh 287/149; ô không bị ép khi chữ 200 % hoặc nhãn dài | Câu lỗi nằm dưới nút khi xếp chồng | Có (a11y trước) |
| Lưới hai cột cố định (bản trước FIX-70) | Câu lỗi luôn sát hàng ô | Ô co về gần 0: ở 320 px, chữ 200 %, ô còn 66 px và nút đè lên ô 18,5 px | Đã thay |
| Container query | — | Điểm xuống dòng phụ thuộc độ dài nhãn, container query không biết được | Đã loại |
| A: nút rộng theo chữ | — | Lệch ảnh 22 px | Đã loại |

### 1.4 Nhà của CSS và trần byte
| Mốc | Trần | Đo | Quyết định |
|---|---|---|---|
| T02a: popup + snippet tăng | 0,3 → 0,4 → 0,45 KB | 360 B (đầu) → +409 B (snippet 935 B min; popup 1003 → 477 B) | Người dùng "ok" 2026-12-07: giữ tương phản placeholder inline; MẤT ~60 B nạp chỉ ở trang có form |
| T04: `newsletter-form` | 1,0 → **1,3 KB** (1 KB = 1024 B) | **1198 B** | Người dùng "ok" 2026-12-07: lưới lỗi inline (~260 B); MẤT ~0,3 KB CSS cuối trang ở trang có footer |
| FIX-70: xuống dòng và hCaptcha | 1,3 KB (giữ) | **1201 B** (415 B gzip) | Lead 2026-12-26 |
**Bẫy.** Còn 130 B dư (1331 − 1201). Cắt bớt sẽ mất chống tràn ở 320 (a11y).

### 1.5 Phần tử hCaptcha do Shopify chèn (FIX-70)
**Vấn đề.** Sau khi khách dùng ô email, Shopify chèn một `div.h-captcha` cao 0 px làm con cuối của form. Nó không có chiều cao nhưng vẫn là một phần tử của lưới hoặc hàng flex, nên thêm một khe `gap` 12 px: form `popup` cao thêm 12 px; form `inline` ở 320 px cao từ 44 lên 56, ở 1440 ô hẹp từ 290,67 xuống 278,67 px.
**Giải pháp.** Đưa phần tử ra khỏi luồng bố cục, ở cả hai biến thể:
```css
.newsletter-form--popup > div,
.newsletter-form--inline > div {
  position: absolute;
}
```
Không dùng `display: none`: hCaptcha phải tiếp tục chạy.
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Chọn theo thẻ `> div`** (chọn) | Không phụ thuộc tên class của bên thứ ba; Shopify đổi class vẫn đúng | Theme không được có `div` con trực tiếp trong form | Có: form hiện không có `div` con trực tiếp nào |
| Chọn theo class `.h-captcha` | Chỉ chạm đúng một phần tử | Bên thứ ba đổi tên class thì khe 12 px quay lại, không báo lỗi | Đã loại |

**Bẫy: không thêm `<div>` làm con trực tiếp của form này.** Nó sẽ bị `position: absolute` và đè lên phần khác. Cần bọc thì dùng thẻ khác.
**Đã đo:** Chromium, 320 và 1440 px, cả hai biến thể: ô, nút, form lệch 0 px, hCaptcha vẫn nạp. Firefox và WebKit: cùng kết quả (2026-12-26).

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id_prefix` | string | Có | — | Sinh `<id_prefix>-Form`, `-Email`, `-Error`, `-Success`. Phải duy nhất trong trang. Popup: `NewsletterPopup`; footer: `Footer-<section.id>` |
| `variant` | string | Không | `popup` | `popup` hoặc `inline`. Chỉ `popup` in `autofocus` khi lỗi. Giá trị lạ vẫn in class `newsletter-form--<giá trị>` nhưng không có CSS |
| `button_label` | string | Có | — | Chữ nút đã dịch. Rỗng thì `snippets/button.liquid` không vẽ nút: nơi gọi tự dự phòng bằng `newsletter_popup.button_fallback` |
| `class_prefix` | string | Không | trống | Thêm class cũ `<prefix>__form/__input/__error/__success/__submit` đứng trước class mới. Popup truyền `newsletter-popup`; footer không truyền |

**Đầu ra**
| Trạng thái | HTML |
|---|---|
| Mặc định | `<form id="<id_prefix>-Form" class="newsletter-form newsletter-form--<variant>">` + `contact[tags]=newsletter` (hidden) + `<label class="visually-hidden">` + `<input type="email" id="<id_prefix>-Email" required autocomplete="email">` + nút `render 'button'` |
| Lỗi | như trên, thêm `value` = email đã gõ (`form.email | escape`), `aria-invalid="true"`, `aria-describedby="<id_prefix>-Error"`, `<p id="<id_prefix>-Error" class="body-xs newsletter-form__error">`; `autofocus` chỉ khi `popup` |
| Thành công | CHỈ `<p id="<id_prefix>-Success" class="body-sm newsletter-form__success">`, không có `<form>` |

## 3. Nơi gọi (Grep `render 'newsletter-form'`)
| Nơi | Lời gọi |
|---|---|
| `sections/newsletter-popup.liquid` | `id_prefix: 'NewsletterPopup', variant: 'popup', button_label: popup_button_label, class_prefix: 'newsletter-popup'` (trong `capture popup_form`) |
| `sections/site-footer.liquid` | `id_prefix: sf_form_prefix` (`'Footer-' | append: section.id`), `variant: 'inline'`, `button_label: sf_button_label` (trong block `newsletter`) |
Dòng trong `{% doc %}` của snippet không tính. Hai section có thể cùng nằm ở `/` nên **hai form `customer` cùng trang**: xem [site-footer-liquid.md](site-footer-liquid.md) mục 1.2.

## 4. Cấu trúc HTML và lý do
| Chọn | Lý do |
|---|---|
| `{% form 'customer' %}` + `contact[tags]=newsletter` | Form native, không `fetch`: chịu được hCaptcha của Shopify, hoạt động khi tắt JS (kế hoạch AC-2; Biên bản PRD-10) |
| `<label class="visually-hidden">` + placeholder | Ô có nhãn truy cập được; placeholder chỉ là gợi ý |
| Lỗi bằng HTML (`aria-invalid` + `aria-describedby` tới `<p>`) | Thông báo không phụ thuộc JS (Biên bản T04 PRD-10) |
| Chỉ `popup` được `autofocus` | Footer không giật focus khi tải trang có lỗi (Biên bản 2026-12-06, T01b) |
| Thành công thay cả form | Cùng hành vi popup cũ |
| Biến `nf_markup` capture rồi in | Cần biết `nf_state` SAU khi `{% form %}` chạy xong để quyết định in form hay chỉ in câu thành công |

## 5. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1 `base.css` | `input`, `::placeholder`, `.visually-hidden`, `.body-sm`, `.body-xs` |
| 3 `{% stylesheet %}` của snippet | Toàn bộ luật form: `--popup` (grid 12), `--inline` (hàng flex tự xuống dòng), `> div` (hCaptcha, mục 1.5), `__input`, `__submit`, `__error`, `aria-invalid` (1201 B min) |
| 4 popup | Chỉ bố cục riêng của popup (media, text, secondary), không còn luật form |
| 5 | Không có |
Điểm cần biết:
- Ô: `height: var(--stf-bh-md)`; nút `--stf-bh: var(--stf-bh-md)` để cùng cao 44 (`button.liquid` đọc `var(--stf-bh)`).
- Viền ô `--stf-input-border` (FR-NP-1: viền ô scheme-3 chưa đạt 3:1 ở popup, đã ghi). Ô inline dùng `--stf-scheme-text` làm viền.
- `text-transform: none` ở ô để chữ gõ giữ nguyên; chỉ `::placeholder` in hoa (`.body-sm` in hoa theo preset).
- **Bẫy đặc hiệu:** `.newsletter-form--inline .newsletter-form__input` (0,2,0) thắng luật `input` của base.css (0,0,1); `::placeholder` đúng 0,2,1 (T05 đã sửa chú thích). Thắng bằng độ đặc hiệu, không bằng thứ tự nạp (bundle `{% stylesheet %}` nạp sau `base.css`).
- **Bo góc ô (FIX-31, 2026-12-18).** `.newsletter-form__input` KHÔNG còn `border-radius` riêng. Trước đó luật này là `calc(var(--stf-input-radius-factor, 1) * var(--stf-button-r))`; biến rỗng làm `calc()` hỏng nên ô luôn 0 px, và luật chỉ có ở snippet này. Nay ô bo theo luật chung `:where(input…)` trong [base-css.md](base-css.md) mục 2.6 (hệ số `radius_inputs` × `--stf-button-r`; Square 0, Rounded 6px, Pill kín). **Vấn đề:** giữ luật riêng là lặp với base.css (§0.5 luật 4). **Ưu:** một nguồn bo góc cho mọi ô nhập, ngân sách CSS snippet giảm (kế hoạch ước −70 B; số đo thật chưa có, chạy lại `css-size.cjs`). **Nhược:** ô newsletter phụ thuộc base.css; thêm lại luật `border-radius` vào class này sẽ làm setting mất tác dụng ở đây. **Cách khác:** giữ luật riêng và nối từng snippet (loại: lặp khoảng 7 file, Biên bản FIX-31 §0). Số đo T0102-N1: ô newsletter = factor × 6px ở 375 và 1440 (Square 0, Rounded 6, Pill 9999×6).
- `[aria-invalid='true']` đổi viền sang `--stf-border-bold`: tín hiệu lỗi ngoài màu (1.4.1), chiều cao ô cố định nên không dịch bố cục.
- Chưa có màu chữ lỗi (FR-CD-6, chờ token).

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| Tương phản ô inline (chữ, placeholder, viền) | ≥ 6,16:1 ở scheme-1..4 (thấp nhất scheme-3); focus 2 px offset 2 px ≥ 6,16:1 | T02a-A1 |
| Chữ lỗi / thành công | 18,88 / 18,88 / 6,16 / 14,83 (scheme-1..4) | T04-A1 |
| Vùng chạm | Ô và nút cao 44 | T02b-A1 |
| axe | 0 vi phạm toàn trang ở 24 tổ hợp (footer) | `docs/reports/site-footer-t07/axe-matrix.json` |
| forced-colors | viền ô lỗi 2 px còn thấy | T04-A1 |
| reduced-motion | 0 transition | T04-A1 |
| Trạng thái lỗi/thành công | **GIẢ LẬP bằng tiêm DOM**; POST thật trả 403 (bot challenge) ở dev store | T01a, T04 |
| Chữ 200 % ở 320 và 375 (1.4.4) | Ô rộng ít nhất 8rem hoặc trọn hàng, cách nút ≥ 8 px, nhãn không bị cắt, viền focus không bị đè: 12/12 ca trên trang thật (chữ 100 và 200 %; Chromium, Firefox, WebKit) | FIX-70 A1 |
| NVDA/VoiceOver đọc lỗi; máy thật | **CHƯA KIỂM, CHỜ NGƯỜI** (T07, FIX-70) | T04 |

## 7. Hiệu năng
| Hạng mục | Ngân sách | Số đo |
|---|---|---|
| CSS min | ≤ 1,3 KB (1331 B) | **1201 B**, gzip 415 B (FIX-70) |
| Popup CSS | giảm | 1003 → **477 B** (−526 B) |
| Liquid trong footer | — | 0,35 ms (T06-P2, phân rã lô 2) |
| JS | 0 | 0 |
| CLS | 0 | 0 ở 375, mở/đóng accordion ×3 (T04-P1); không do ô nhập |

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| `button_label` rỗng | Snippet không có tự dự phòng; nơi gọi phải truyền `newsletter_popup.button_fallback` (cả hai nơi gọi hiện làm vậy) |
| Chuỗi lỗi 270 ký tự (3 viewport) | 9 tổ hợp: ô/nút lệch 0 px, 0 cuộn ngang (T04-N1, đo trên bố cục trước FIX-70) |
| Nhãn nút dài (30 ký tự, 320 px) | Nút xuống dòng, ô và nút rộng hết hàng, nhãn không bị cắt (FIX-70 A2, trang tĩnh ở ba trình duyệt) |
| `?customer_posted=true` | Mọi form `customer` trên trang cùng hiện "thành công" (trạng thái là của cả trang) |
| Lỗi email | `error_email`; lỗi khác `error_generic` |

## 9. Phạm vi ảnh hưởng
Gọi bởi popup (chỉ ở `/` khi popup hiện) và footer (mọi trang). Đổi id/class/chuỗi dấu hiệu: kiểm popup 3 trạng thái × 1440/375 và footer. Khóa dịch dùng: `newsletter_popup.email_label`, `.email_placeholder`, `.error_email`, `.error_generic`, `.success`; **kế hoạch ghi `newsletter_form.*` nhưng khóa đó không được tạo, snippet dùng lại `newsletter_popup.*`** (đổi tên khóa popup thì footer đổi theo). Chi tiết [impact-map.md](impact-map.md) mục PRD-12b.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. `node tools/qa/css-size.cjs snippets/newsletter-form.liquid` (từ `tools/`): 1201 B ±5%; vượt 1331 B thì dừng và báo lead.
3. Popup `/` (đặt `localStorage['stf-newsletter-dismissed']` trước nếu không muốn nó tự mở): outerHTML mặc định/thành công khớp bản chuẩn; 0% pixel khác ở 1440×900 và 375×812 (`tools/qa/newsletter-form-t02a-fid.cjs`).
4. Footer 1440: ô 290,7 / nút 145,3 px, cao 44, gap 12; 320: form 305 px, 0 tràn.
5. Lỗi giả lập (tiêm `aria-invalid="true"` + `<p id=…-Error>`): dòng lỗi ở hàng cuối (dưới hàng ô và nút; khi xếp chồng thì dưới nút), ô/nút lệch 0 px, `aria-describedby` trỏ đúng id có thật.
6. Tắt JS, gửi email lỗi ở popup: trang về có `aria-invalid="true"` (AC-T01a-N2 đang nợ kiểm vì POST thật 403).
7. 4 scheme: chữ ô và placeholder ≥ 4,5; ô inline ≥ 6,16.
8. Popup sau gửi: `data-posted` vẫn `success`/`error` (dấu hiệu `id="NewsletterPopup-Success"` và `aria-invalid="true"` còn nguyên).
9. `node tools/qa/newsletter-inline-wrap.cjs [chromium|firefox|webkit]` (trang thật; biến môi trường ghi ở đầu script): 4 ca PASS mỗi trình duyệt (320 và 375, chữ 100 và 200 %), dòng cuối `FAIL=0`.
10. `node tools/qa/newsletter-captcha-gap.cjs inline` rồi `popup` (trang thật, Chromium, không gửi form): 320 và 1440 đều PASS, dòng cuối `FAIL=0`. Script luôn thoát mã 0 kể cả khi có FAIL, nên phải đọc dòng cuối.

## Câu hỏi mở
1. **Chủ dự án:** xóa các class cũ `newsletter-popup__*` (không còn luật) khi nào, vì đổi outerHTML popup.
2. **Designer:** viền/màu lỗi cho ô inline (viền ô lỗi trùng nền ô ở cả 4 scheme, lỗi chỉ nhận ra bằng chữ; FR-CD-6).
3. **Chủ dự án/lead:** lý do bỏ khóa `newsletter_form.*` của kế hoạch (dùng `newsletter_popup.*`) chưa được ghi nhận.
4. **Người dùng:** POST thật (hCaptcha), NVDA/VoiceOver và máy thật (nợ kiểm, T07, FIX-70).

Cập nhật tài liệu này khi: đổi tham số `render`, id (`-Form`, `-Email`, `-Error`, `-Success`), dấu hiệu `data-posted` của popup, class `newsletter-form*`, khóa `newsletter_popup.*`, số đo CSS, hoặc thêm nơi gọi thứ ba.
