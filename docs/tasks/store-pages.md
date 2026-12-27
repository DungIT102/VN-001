# store-pages: task (PRD-31)
Nguồn: `docs/plans/store-pages.md`, 2026-12-25. Trạng thái: G2a ĐẠT (lead duyệt 2026-12-25).

## 0. Tóm tắt
**ĐẦY ĐỦ:** banner là ảnh LCP (4); sửa file dùng chung, layout (2); form có trạng thái lỗi, thành công.
**Rủi ro perf:** (a) LCP: có, banner about, contact; (b) JS lúc tải: không file mới, about dùng `slide-video.js` có sẵn; (c) xê dịch: có, form báo lỗi (máy chủ in); (d) file mọi trang: có, `theme.liquid` và CSS vào bundle chung → perf-auditor P1, P2.

|Task|Agent|Nhánh `feat/PRD-31-store-pages-…`|Ngày|Đợi|
|-|-|-|-|-|
|00 số gốc|FN|không commit theme|0,25|PRD-28, 29, 30 commit|
|A thêm setting|liquid, css|`t01a-section-options`|0,5|00, C1, C2|
|B form|liquid, css|`t01b-contact-form`|0,75|C3|
|C `main-page`, 5 template|liquid, css|`t01c-page-templates`|0,5|A, B|
|D chính sách|css, liquid|`t01d-policy-styles`|0,25|U2|
|06 perf, 07 a11y|PA, AA|–|0,5|C, D|

**7 tầng:** 01, 02 gộp trong A–D. **03 N/A:** P1 đòi 0 JS mới. **04** gộp vào B: Liquid in trạng thái. **05** gộp: chỉ có hai locale `en`. Ước tính chưa hiệu chỉnh.
**Song song:** viết code A, B, D cùng lúc được; C sau A, B. Storefront: mỗi lúc một agent.
**Với PRD-30:** chỉ trùng hai locale `en`; code hai bên viết song song được. Lead ghép từng khóa (`contact_form`, `main_page`, khóa con của `rich_text`, `slideshow`), không chép đè. Không đo khi PRD-30 tắt theme dev.

## 1. Trả lời mục 5 của kế hoạch
1. **Class trang chính sách:** tài liệu Shopify chỉ ghi `request.page_type` = `policy`, không ghi class. CHƯA XÁC NHẬN: U2 tạo chính sách, lead `curl /policies/terms-of-service` lưu HTML làm đầu vào D; không viết theo trí nhớ. `naming.cjs:115` đã bỏ qua `shopify-`.
2. **CSS vào mọi trang:** đúng (CLAUDE §3, FIX-12). Trần D: 0,7 KB.
3. **Một slide:** không nút, chấm, tự chạy (`carousel.liquid:58-64,115`), không nạp `carousel-slider.js` (`:158-160`). CÒN nhiễu: "carousel" (`:103`), điểm Tab ở khung không cuộn (`:155`), "slide, 1 of 1" (`slide-frame.liquid:82-84`) → C2.
4. **`textarea` nhiều dòng:** có xuống dòng, `media-caption.liquid:46` dùng `newline_to_br`. Không sửa.
5. **Captcha:** tài liệu CAPTCHA: khách bị nghi ngờ sang `/challenge`; gửi qua `127.0.0.1` bị chặn (`docs/reports/product-page-plus-c.md`). Gửi thật: người dùng, domain thật (U3).

## 2. Kế hoạch sai, thiếu
- **`trust-icons` ĐANG xếp dọc trên điện thoại** (`trust-icons.liquid`, `.trust-icons__list` một cột tới 48em), không có vuốt. Mặc định `swipe` đổi giao diện trang cũ, trái N3 → C1.
- **Trạng thái form `contact` chung cả trang** (`docs/notify-form-liquid.md:62`); máy chủ không biết `#id` → C3.
- Tài liệu `form` chỉ ghi `email`, `body` cho form contact, không có `name`, `phone` → C4.
- `page.content` có thể chứa `h1` merchant gõ → C5.

## 3. Thêm setting, dữ liệu cũ khác 0
|File|Thêm|Vì sao không đổi|
|-|-|-|
|`rich-text`|`spacing`, mặc định `medium` = `--stf-space-64` hiện tại|`medium`, trống, giá trị lạ: không in class|
|`slideshow`|`image_size` thêm `medium`, `small`|giá trị lạ vẫn về `fit_screen`; mặc định giữ|
|`trust-icons`|không sửa (C1)|0 diff|

**Đo trước/sau:** script mới `tools/qa/section-snap.cjs <before|after|diff>` (mẫu `product-card-html-snap.cjs`, mở qua `preview.cjs`). Trang: `/`, `?view=` `qa-rich-text`, `qa-slideshow`, `-2`, `-6`, `-adapt-video`, `-video-1`, `qa-trust-icons`. Lưu HTML máy chủ và ảnh của ba section, 375 và 1440, reduced motion, `settle()`, vào `tools/qa/.state/prd31-before/`.

|Setting|Nhãn · lựa chọn · `info`|
|-|-|
|`rich-text.spacing`|Space above and below · Small / Medium / Large|
|`slideshow.image_size`|Slideshow height (cũ) · Fit screen / Medium / Small / Adapt to first image|
|`main-page.show_title`|Show page title · Turn off only when another section shows the main heading.|
|`main-page.text_width`|Text width · Narrow / Medium / Wide|
|`contact-form.show_phone`|Show phone number field|
|`contact-form.button_label`|Button label · Leave blank to use "Send message".|
|`contact-form.terms`|Text below the button · For example, a link to your privacy policy.|
|`color_scheme`|khóa có sẵn|

Sáu điểm §0.2: (1) nhãn nói đúng chỗ đổi; (2) tên theo kết quả nhìn thấy; (3) mọi giá trị dùng được (A-N2, C-N2); (4) không setting nào phụ thuộc nhau; (5) nội dung → bố cục → màu; (6) `info` khi để trống. Lý do chung: khác nhau theo section, setting toàn cục không thay được.

## 4. LƯU Ý
**A.** (1) `small` ≈ 45svh, `medium` ≈ 70svh (theo video), có sàn bằng `--stf-size-*`: `.slide` có `overflow: hidden`, sẽ cắt chữ khi màn hình thấp, zoom. (2) Đặt `--stf-carousel-height`, không `min-height`: track dọc cần chiều cao xác định. (3) Preset "Banner": một `_slide-image`, `small`, `autoplay: false`, tiêu đề để H2 mặc định vì trang có thể đã có H1. (4) C2 chỉ đổi khi `count <= 1`: carousel còn ở thông báo, ảnh sản phẩm, xem nhanh.

**B.** Theo `notify-form.liquid:34-68`:
```
form#ContactForm-{{ section.id }}.s-contact-form__form[tabindex=-1][aria-labelledby][aria-describedby]
  p trạng thái (luôn có trong DOM) · .s-contact-form__fields
```
(1) URL có `#id` thì trình duyệt bỏ qua `autofocus`: id nằm trên chính phần tử nhận focus; thêm `scroll-margin` cho header dính. (2) Khi form contact KHÁC là `:target`: ẩn trạng thái, hiện lại ô của form này. Không form nào là đích (qua captcha): vẫn hiện. Khóa theo `.s-contact-form__form:target`, không theo `:target` bất kỳ, kẻo bấm link bỏ qua làm mất thông báo. (3) Ô `contact[name|email|phone|body]`, in lại qua `escape`. (4) Tên, email hai cột từ 48em, `minmax(0, 1fr)`. (5) Lỗi: chữ màu scheme, viền dày và câu chữ; KHÔNG `--stf-status-danger` (scheme 3 1,57:1, scheme 4 3,79:1), đổi token chỉ đề xuất. (6) `terms` qua `safe-rich-text`, nút qua snippet `button`, class riêng để xuống dòng. (7) `autofocus` khi không có `#id`; tên form lấy từ khối tiêu đề; khách đăng nhập được điền sẵn tên, email, điện thoại CHỈ khi không lỗi; chỉ email bắt buộc (5, 7: lead chốt 12-25).
Cụm nhãn, ô, lỗi trùng `notify-form` ~15 dòng: không tách, lead ghi sổ nợ.

**C.** (1) Tiêu đề tắt và nội dung trống: 0 phần tử; trong editor có câu nhắc. (2) Template commit KHÔNG chứa ảnh, video của cửa hàng thử. (3) Nút 404: `shopify://collections/all`. (4) `header-text` có chữ mẫu mặc định: ghi rõ cả ba ô, không dùng thì `""`; ở FAQ là static, `h1`. (5) `main-page` có preset; chỉ có tiêu đề: 0 px thừa. FAQ: câu hỏi `h3` khi tiêu đề section là h2–h6, `h2` khi h1 hoặc không tiêu đề. Template chỉ dùng banner một slide (lead chốt 12-25).
**D.** Bảng: cho chữ trong ô xuống dòng, không tạo vùng cuộn (không focus được là lỗi axe). Snippet chỉ có CSS.

**Bài học (`lessons.md`):** L1 L3 L4 L5 L6 C1 C2 C3 C4 C10 H3 K2.

**File được phép sửa**
- **00:** `tools/qa/section-snap.cjs`.
- **A:** `sections/rich-text.liquid`, `sections/slideshow.liquid`, `locales/en.default.schema.json`; `snippets/carousel.liquid`, `snippets/slide-frame.liquid`; `docs/plans/store-pages.md`, `docs/tasks/store-pages.md`.
- **B:** `sections/contact-form.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`.
- **C:** `sections/main-page.liquid`, `templates/404.json`, `templates/page.json`, `templates/page.about.json`, `templates/page.contact.json`, `templates/page.faq.json`, `sections/faq.liquid`, `blocks/_faq-item.liquid` (lead chốt 12-25), hai locale như B.
- **D:** `snippets/policy-styles.liquid`, `layout/theme.liquid` (một dòng).
- Fixture `templates/page.qa-*.json`: đã có trong `.gitignore`. Chép từ nháp theo DANH SÁCH CHÉP (Lịch sử 22:31).

**Không sửa:** `assets/`, `trust-icons`, `image-with-text`, `notify-form`, `newsletter-form`. Snippet `rich-text`: chỉ thêm biến thể `--large` (12-26).

## 5. Thao tác
Email trống, sai, bấm nút hoặc Enter: B-N2, làm lại hai lần. Gửi đúng, tải lại, Back: U3.
**Giả trạng thái:** thành công `?contact_posted=true#ContactForm-<id>`; lỗi `?contact[email]=a@b&contact[name]=…&contact[phone]=…&contact[body]=…&form_type=contact#ContactForm-<id>`. URL lỗi không dựng được bằng GET: vế đó CHƯA KIỂM, chuyển U3.

## 6. AC
**Ai:** CR code-reviewer, FN functional-qa, FI design-fidelity-qa, AA a11y-auditor, PA perf-auditor. Mặc định 375 và 1440, Chromium, `settle()`; ngoặc = AC block. Fixture `/pages/<trang có sẵn>?view=`: `qa-about`, `qa-contact` (template kèm ảnh, video thật), `qa-forms` (`/?view=`; hai form khác tiêu đề, form 2 tắt điện thoại), `qa-plain`. Bằng chứng: log, số đo, ảnh, file:dòng.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|00-N1 (N3)|Hai lần chụp code cũ: 0 khác, đủ 9 trang × 2 cỡ (lead 12-26: thêm `qa-home-h1`, trang duy nhất có section `rich-text`)|`section-snap`|FN|
|A-N1 (N3)|So 00: HTML 0 khác, ảnh 0 điểm khác. Không tính `role`, `tabindex`, `aria-*` của slideshow một slide|`section-snap diff`|FN|
|A-N2|`medium`, `small` ở 320, 375, 1440, 1440×500, chữ 200%, tiêu đề 80 ký tự kèm nút: 0 chữ bị cắt; 1440×900: small < medium < fit_screen. `spacing`: Small < 64 px = Medium < Large. Không tính: từ 2 slide, nút Right, chữ 200% ở 320, 375 (lead chốt 12-25, refactor-backlog)|rect, computed|FI|
|A-A1 (A1)|Banner một slide: 0 `aria-roledescription`, 0 điểm Tab ở khung; hai slide: như bản trước|cây AX, Tab|AA|
|B-N1 (N2)|`qa-forms` và bản tin chân trang: 0 id trùng. URL thành công, URL lỗi trỏ form 1: chỉ form 1 hiện câu trạng thái, form 2 hiện đủ ô; trỏ form 2: ngược lại; không `#`: cả hai hiện; bản tin không báo. Không tính `aria-invalid` của form kia|`contact-form.cjs two`|FN|
|B-N2 (N2)|URL lỗi: bốn ô giữ chữ (C4); `"><img src=x onerror=alert(1)>`, chữ có dấu, 2.000 ký tự: 0 phần tử lạ, 0 hộp thoại. Email trống, sai: 0 POST. `show_phone` tắt: 0 ô điện thoại|`contact-form.cjs fields,error`|FN|
|B-N3|320, 375, 1440: không cuộn ngang; tên, email một hàng từ 48em; `button_label`, `terms` trống: chữ có sẵn, 0 phần tử `terms`|`contact-form.cjs layout`|FI|
|B-A1 (A1)|Ba trạng thái: axe 0 mọi mức; nhãn hiện cả khi ô có chữ (1.3.1); `autocomplete` name, email, tel; bắt buộc (email và lời nhắn, người dùng chốt 12-26) nói bằng chữ; lỗi có `aria-invalid`, `aria-describedby`; viền ô ≥ 3:1 (nền xám: so bên trong ô, AA chốt), chữ ≥ 4,5:1|axe, công thức|AA|
|B-A2 (A1)|Hai URL trạng thái: focus ở form đích, mô tả của nó là câu trạng thái, đỉnh form không dưới header|`contact-form.cjs focus`, thêm Firefox, WebKit; header có và tắt JS|AA|
|C-N1 (N1)|URL sai (mã 404), page, about, contact, FAQ: đúng thứ tự §1 kế hoạch, một `h1` trong `main` khi có và không có `page.content`; nút 404 mở được trang mọi sản phẩm. Không tính `h1` merchant gõ (C5)|curl|FN|
|C-N2 (N1)|`qa-plain`: ba bề rộng khác nhau ở 1440; bảng 8 cột, ảnh, iframe ở 320: trang không cuộn ngang; tắt tiêu đề, trống nội dung: 0 phần tử|`contact-form.cjs page`; rect|FI|
|C-A1 (A1)|Năm trang: axe 0 mọi mức trong `main`; chữ banner, header trong suốt ≥ 4,5:1 (chữ lớn 3:1) trên ảnh trắng, lớp phủ 60%|axe, điểm ảnh; `heading-order` ở `page.faq`, `?view=qa-home-h1`|AA|
|D-N1 (N4)|Hai trang chính sách thật: tiêu đề giữa, cột ≤ `--stf-container-md`, bảng 6 cột ở 320: trang không cuộn ngang. `/`: ảnh 0 khác|rect, ảnh|FI|
|D-A1 (A1)|Hai trang đó: axe 0 mọi mức trong `main`, một `h1`|axe|AA|
|P0, mỗi task (P1)|0 file JS, 0 thẻ `script` mới; CSS thêm (minified) ≤ A 0,5, B 1,9, C 0,5, D 0,7 KB (A, B: lead chốt 12-25)|`minify-stylesheet.cjs`|CR|
|P1, 06 (P1)|`qa-about`, `qa-contact`, 404; mobile, `BLOCK=theme`, trung vị 5 lượt: LCP ≤ 2,5 s, Perf ≥ 91, A11y 100; banner `eager`, `high`|`lighthouse-store-cookie.mjs` qua proxy 9242 (`lighthouse-store.mjs` không hiểu `BLOCK=theme`); 404 cần thêm cờ `ignoreStatusCode`, dựng ở lượt riêng|PA|
|P2, 06 (P1)|CLS lúc tải ≤ 0,1: ba trang trên, `qa-forms` ở URL lỗi; chặn font|layout-shift|PA|
|A7, 07 (A1)|About, contact, FAQ: Tab đúng thứ tự nhìn thấy, 0 bẫy; 320 px không cuộn ngang; forced-colors: viền ô, lỗi còn thấy|Tab, ảnh|AA|
|R1, mỗi task (R1)|theme check 0 error, `validate_theme` sạch; `naming.cjs check` FAIL=0 ở file mới (`slideshow.liquid` cũ: nhận 3 FAIL, lead chốt 12-25); `stylesheet-comments.cjs` 0; mọi khóa mới có trong locale; theme dev nhận file|lệnh|CR|
|R2, mỗi task|0 khai báo lặp `base.css` (mục 7, 8) hay snippet được render, trừ dòng có lý do; `preset-dupes.cjs` 0|bảng đối chiếu|CR|
|R3, mỗi task|Setting đúng bảng mục 3; §0.5 không P1; diff đúng danh sách file|đọc diff|CR|

**Task xong khi** AC của nó ĐẠT và DoD tầng đạt (CLAUDE §9). Tối đa 2 AC mỗi lượt storefront.

## 7. Câu hỏi mở
**Lead đã chốt 12-25, theo mặc định**
- C1: không thêm `mobile_layout`. C2: sửa `carousel`, `slide-frame` khi một slide, chỉ đổi thuộc tính.
- C3: `:target`, `disabled_on` `product`; form kia vẫn mang `aria-invalid` khi lỗi.
- C4: Shopify không trả `name`, `phone` thì hai ô trống, sửa B-N2. C5: `h1` merchant gõ không tính. C6: header trong suốt bật ở about, contact.

**Người dùng**
- **U1 (trước C-N1):** tạo trang About, Contact, FAQs, chọn template khi C đã lên theme. Chưa có trang nào: B, C, 06, 07 CHƯA KIỂM.
- **U2 (chặn D):** tạo Terms of service, Shipping policy, một trang có bảng 6 cột.
- **U3 (sau B):** người dùng đồng ý (12-25 23:14) chạy `SEND=1` `fields-send` rồi `success-send`, mỗi ca MỘT lần, sau khi ca không gửi đạt; POST đã đi là đã dùng; captcha thì dừng, CHƯA KIỂM. Còn: hộp thư, `a@b`, tải lại, Back; mặc định ghi nợ.

## CÒN PHẢI THỬ TRÊN TRANG THẬT
Chép từ nháp theo Lịch sử 22:31 (template sau cùng); lệnh `contact-form.cjs`: 22:33.
- 00-N1 (chụp code cũ, TRƯỚC khi chép), A-N1: FN. U1, U2: người dùng.
- ĐẦU TIÊN (B-N2, FN): form lỗi có trả `name`, `phone`, `body` không.
- B-N1: FN. B-N3, A-N2: FI. B-A1, B-A2, A-A1: AA. Lời nhắn trống, khách đăng nhập, 404: script không kiểm.
- Hồi quy Task A, 8 ca (sản phẩm 1 ảnh, 1 mô hình 3D, xem nhanh, banner, thông báo): đề xuất FN.
- C-N1 (FN), C-N2 (FI), C-A1 (AA); D-N1 (FI), D-A1 (AA); P1, P2 (PA); A7 (AA).
- `notify-form`: đo màu câu lỗi, đúng là lỗi thì mở FIX.
- Người dùng, khi trình: lời nhắn bắt buộc? (mặc định không); chữ 13 px ở 1440 (đề xuất lớn hơn).
- CHỜ NGƯỜI: U3; NVDA/VoiceOver (gồm form 2 ở `qa-forms`); thêm, kéo section trong editor.

## Lịch sử
- 2026-12-25: bản đầu.
- 2026-12-25, lead duyệt G2a: C1 đến C6 theo mặc định. .gitignore đã thêm templates/page.qa*.json.
- 2026-12-25 tối, Liquid của contact-form và main-page XONG ở ../VN-003-product (theme check không lỗi mới, validate_theme sạch, chưa render trên Shopify). Lead nhận sáu điểm khác khung: p trạng thái luôn có trong DOM; autofocus khi không có #id; tên form lấy từ khối tiêu đề (qa-forms đặt hai tiêu đề khác nhau); điền sẵn tên, email, điện thoại khi khách đã đăng nhập; chỉ email bắt buộc (U3 thử gửi lời nhắn trống); main-page có preset để thêm lại khi lỡ xóa. css-builder đang làm CSS hai section này ở nháp.
- 2026-12-25 tối, CSS contact-form 1.599 B, main-page 396 B ở nháp, trang tĩnh. Lead quyết: (1) nút gửi nhận class riêng để xuống dòng, trần CSS contact-form 1,6 → 1,9 KB; (2) câu lỗi KHÔNG dùng --stf-status-danger (scheme 3 chỉ 1,57:1, scheme 4 3,79:1) mà giữ màu chữ của scheme, dấu hiệu lỗi là viền dày và câu chữ, như product-set; đổi token là vùng nền tảng nên chỉ ghi đề xuất; notify-form nghi cùng lỗi: đo rồi mở FIX nếu đúng; (3) viền ô trên nền xám: đạt 3:1 với bên trong ô, AA chốt; (4) chữ nội dung 13 px ở 1440: hỏi người dùng khi trình trang thật.
- 2026-12-25, contact-form: nút xuống dòng và màu câu lỗi ĐÃ SỬA ở nháp; trang tĩnh ba trình duyệt 0 FAIL, chữ lỗi 6,16:1 trở lên ở bốn scheme, CSS 1.679 B. NỢ: validate_theme sau lần sửa CSS (contact-form, main-page), code-reviewer, trang thật. Task A (rich-text.spacing, slideshow.image_size, carousel và slide-frame một slide) đang viết ở nháp.
- 2026-12-25 tối, code-reviewer contact-form, main-page: 0 P0/P1, 3 P2; validate_theme 2/2 sạch (nợ đã trả). Đang sửa: thông tin tài khoản chỉ điền sẵn khi form KHÔNG ở trạng thái lỗi (nếu không, ô khách cố ý xóa bị điền lại rồi gửi nhầm); khoảng hở thừa của main-page khi trống nội dung. NỢ: hai form cùng trang, trình đọc có thể đọc câu trạng thái của form kia qua aria-describedby (không sửa được nếu không có JS), nghe thử bằng NVDA ở qa-forms. Chín điểm phải thử trên trang thật: URL thành công, lỗi trỏ form 1, 2, không #; focus ở Safari, Firefox; đỉnh form so với header có và tắt JS; Shopify có trả name, phone, body khi lỗi không; lời nhắn trống, a@b, captcha, Back; NVDA form 2; axe; bảng 8 cột và iframe ở 320.
- 2026-12-25 tối, hai P2 ĐÃ SỬA ở nháp (validate_theme 2/2, theme check sạch hai file): lỗi + đăng nhập + ô trống → in trống; main-page chỉ có tiêu đề thì 0 px thừa. Lead xác nhận trần CSS tính theo bản min: contact-form 1.706/1.900 B, main-page 433/500 B. RỦI RO phải đo ĐẦU TIÊN trên trang thật: Shopify có trả form.name, form.phone, form.body cho form contact không (tài liệu chỉ ghi rõ form.email); không trả thì gửi lỗi làm mất chữ khách gõ. functional-qa đang viết tools/qa/contact-form.cjs, không gọi cửa hàng.
- 2026-12-25 tối, Task A viết XONG ở nháp, validate_theme 5/5, chưa render trên Shopify. Lead quyết: (1) trần CSS A 0,4 → 0,5 KB (đo +493 B), phần vượt là min-block-size chống cắt chữ 200 %; (2) nhận 3 FAIL naming mới ở slideshow.liquid, giữ một kiểu tên trong file cũ; (3) banner từ 2 slide, nút ở Right, chữ 200 %, 320 và 375 vẫn cắt, fit_screen cũ cũng vậy: vào refactor-backlog, các template của PRD-31 chỉ dùng một slide. Hồi quy phải thử: xem nhanh, gallery, zoom của sản phẩm chỉ có MỘT ảnh, và chỉ có một mô hình 3D (khung carousel mất tabindex, aria-roledescription). Đang chạy: code-reviewer Task A, liquid-builder 5 template.
- 2026-12-25 tối, code-reviewer Task A: 0 P0/P1, 3 P2, validate_theme 5/5. Sửa biến thừa has_track_tabindex ở carousel.liquid; selector 4 class ở slideshow.liquid:85-86 giữ, đưa vào refactor. Hồi quy trên trang thật: (1) sản phẩm 1 ảnh, Trượt và Lưới: Tab, zoom, cuộn ảnh bằng phím, Esc trả focus; (2) chỉ 1 mô hình 3D: mở, mũi tên, đóng bằng nút và Escape, thêm WebKit; (3) xem nhanh 1 ảnh, 1 video; (4) đổi màu 1 ảnh ↔ nhiều ảnh; (5) slideshow 1 ảnh, 1 video trong editor, thêm rồi xóa slide 2; (6) Banner small, medium cùng trang có carousel ≥ 2 slide, 320, 375, chữ 200 %; (7) small, medium 2 slide, Right và Bottom; (8) thông báo 1 và ≥ 2 mục, trang chủ: HTML 0 khác.
- 2026-12-25 tối, 5 template (404, page, page.about, page.contact, page.faq) và fixture index.qa-forms, index.qa-banner XONG ở nháp: validate_theme 7/7, theme check 0 error, đối chiếu schema 0 sai; chưa render. C-A1 KHÔNG ĐẠT ở FAQ (h1 → h3, _faq-item.liquid:18): Lead mở rộng phạm vi, cho sửa faq.liquid và _faq-item.liquid theo khuôn media-caption + media-columns; liquid-builder đang làm. U1 khi template đã lên theme: Pages > Add page: About, Contact, FAQs, chọn Theme template about, contact, faq.
- 2026-12-25 22:27, thứ bậc tiêu đề FAQ ĐÃ SỬA ở nháp: block in h2 kèm dấu data-faq-question, section đổi sang h3 khi tiêu đề là h2–h6; h1 hoặc không có tiêu đề thì câu hỏi là h2. validate_theme 2/2, theme check 0 error. Chấp nhận: section FAQ không có tiêu đề đổi h3 → h2 (class và giao diện giữ nguyên). Chờ trang thật: axe heading-order ở page.faq và ?view=qa-home-h1. code-reviewer đang rà faq và 5 template, kèm danh sách file, khóa locale phải chép.
- 2026-12-25 22:31, code-reviewer faq và 7 template: 0 P0/P1; validate_theme 11/11. CODE A, B, C ĐÃ RÀ XONG, chờ trang thật. DANH SÁCH CHÉP từ ../VN-003-product (section, locale trước; template SAU CÙNG vì theme dev có thể từ chối giá trị setting mới):
  - Phạm vi C mở rộng: thêm sections/faq.liquid, blocks/_faq-item.liquid (hai file đi cùng nhau; thay câu "Không sửa: faq" ở mục 4).
  - A: chép trọn rich-text.liquid, slideshow.liquid, slide-frame.liquid. carousel.liquid GHÉP TAY 5 đoạn (dòng 10, 27, 89–92, 103, 155 bản VN-003) SAU khi PRD-29 commit. Schema: slideshow.settings.image_size.options.{medium,small}, slideshow.presets.banner, rich_text.settings.spacing.label, rich_text.settings.spacing.options.{small,medium,large}.
  - B: contact-form.liquid. en.default.json: contact_form.{form_label,name_label,email_label,phone_label,message_label,submit,success,error,error_email}. Schema: contact_form.name, contact_form.settings.{show_phone.label,button_label.label,button_label.info,terms.label,terms.info}, contact_form.presets.heading.
  - C: main-page.liquid, faq, _faq-item, templates/{404,page,page.about,page.contact,page.faq}.json. en.default.json: main_page.editor_empty. Schema: main_page.name, main_page.settings.show_title.{label,info}, main_page.settings.text_width.label, main_page.settings.text_width.options.{narrow,medium,wide}.
  - Locale: ghép TỪNG KHÓA, không chép đè (nháp thiếu product_set, shoppable_gallery, và còn outfit.settings.label cũ). KHÔNG chép từ nháp: outfits, _outfit, product-set, button (bản cũ hơn). Không commit index.qa-forms, index.qa-banner.
- 2026-12-25 22:33, script tools/qa/contact-form.cjs XONG (trang tĩnh, ba bản hỏng đều FAIL). Lệnh theo thứ tự, trước mỗi lệnh đặt STORE_PASSWORD, QA_BASE=http://127.0.0.1:9239 (WebKit https://127.0.0.1:9242), MSYS_NO_PATHCONV=1: (1) chromium 1440 fields; (2) chromium 1440 error,success,two rồi 375; (3) focus: chromium 1440, 375, firefox 1440, webkit 1440; (4) chromium 320,375 layout rồi 768,1440; (5) PAGE_PATH=/pages/<có nội dung>?view=qa-plain PAGE_EMPTY_PATH=/pages/<trống>?view=qa-plain-empty chromium 320,375,1440 page; (6) SEND=1 FORMS_PATH=/pages/<contact> chromium 1440 fields-send rồi success-send, bỏ QA_BASE: GỬI THƯ THẬT vào hộp thư cửa hàng, PHẢI hỏi người dùng trước. Script không kiểm: axe, tương phản, NVDA, lời nhắn trống, khách đăng nhập, trang 404.
- 2026-12-25 22:34, tài liệu contact-form, main-page (mới), faq, _faq-item XONG, chưa commit; đi cùng nhánh docs C2. Khi commit code: gỡ khối "Trạng thái 2026-12-25" ở đầu bốn file. Còn thiếu: impact-map cho PRD-31 (gộp một lượt với press-quotes, PRD-30). HỎI NGƯỜI DÙNG khi trình trang thật: ô lời nhắn có bắt buộc không (mặc định: không); chữ nội dung trang 13 px ở 1440 (mặc định đề xuất: lớn hơn).
- 2026-12-25 23:14, người dùng ĐỒNG Ý gửi thật form hai lần: chạy SEND=1 với fields-send rồi success-send, mỗi ca MỘT lần, SAU khi các ca không gửi (fields, error, success, two, focus, layout) đã đạt. Lượt hỏng vì môi trường vẫn tính là đã dùng nếu POST đã đi. Captcha thì dừng, ghi CHƯA KIỂM.
- 2026-12-26, task-planner: đưa các chốt vào AC, LƯU Ý; thêm mục thử trang thật.
- 2026-12-26 14:28, **00-N1 ĐẠT**: section-snap chụp code cũ hai lần (theme dev, FIX-64a đã có), 36 lượt section, 0 khác; mốc ở tools/qa/.state/prd31-before/before, chụp TRƯỚC khi chép PRD-31, không ghi đè. U1 XONG: /pages/about-us, /pages/faqs lead tạo qua admin, Contact có sẵn (trống).
- 2026-12-26 14:33, **U2 XONG**: người dùng đồng ý bản miễn trừ, lead đăng Terms of service (bảng 6 cột) và Shipping policy, chữ mẫu; /policies/terms-of-service và /policies/shipping-policy trả 200. HTML máy chủ lưu ở tools/qa/.state/prd31-policy/. Khung THẬT của Shopify: main > .shopify-policy__container > .shopify-policy__title > h1, rồi .shopify-policy__body > .rte > nội dung. **Task D MỞ KHÓA.** Các /pages/ trả 404 vì theme chưa có templates/page.json, hết khi C lên theme.
- 2026-12-26 15:05, trang thật, A đến D đã ghép ở thư mục chính. ĐẠT: A-N1 (36 lượt section; chỉ khác khoảng trắng rich-text và 8 điểm ảnh khung video), A-N2, A-A1, B-N1, B-N3, B-A1, B-A2 (Chromium 375, 1440; Firefox, WebKit 1440: trạng thái thành công), C-N1, C-N2 (iframe chưa có trong nội dung thử), C-A1 trong main ở 320, 1440, D-N1, D-A1, R1, R2; code-reviewer 0 P0/P1. Trạng thái LỖI đo bằng bản thử gitignored sections/qa-contact-error.liquid + /?view=qa-error (Shopify không cho giả lỗi qua URL).
- 2026-12-26 14:57, gửi thật: DỪNG. Trình duyệt tự động bị hCaptcha của Shopify giữ lại, 0 POST rời máy nên hai lượt được phép CHƯA dùng; không lách captcha. CHỜ NGƯỜI (B-N2, U3): người dùng tự gửi a@b rồi một email đúng, xem bốn ô có giữ chữ không. Firefox tắt JS: CHƯA KIỂM (Playwright treo, lỗi công cụ đã biết).
- 2026-12-26 14:50, D: lead chọn phương án A của css-builder (giữ trần 700 B): bảng không nền hàng đầu, chữ ô căn giữa dọc, viền 1px, dòng tiêu đề 52 px. Mất: bảng 6 cột ở 320 ngắt giữa từ; đổi lại không có vùng cuộn không focus được.
- 2026-12-26 15:15, người dùng gửi tay ở myshopify: email đúng → câu cảm ơn hiện, ĐẠT (vế thành công của U3). Email a@b → KHÔNG hiện câu lỗi, bốn ô còn chữ: B-N2 KHÔNG ĐẠT. Tái hiện bằng GET: /pages/contact?contact[...]&form_type=contact ra đúng hình đó: form.name, email, phone, body có giá trị (C4 đúng ở đường GET) nhưng form.errors trống. CHƯA BIẾT: Shopify đưa về đúng URL này hay form chưa gửi đi; chờ người dùng chép thanh địa chỉ. Hướng sửa: form.email có chữ mà không thành công thì coi là lỗi; thêm pattern cho ô email.
- 2026-12-26 15:17, ĐÍNH CHÍNH dòng 15:15: người dùng chép URL Shopify đưa về sau khi gửi a@b: /pages/contact?contact[body]=Hi&form_type=contact#ContactForm-<id>. Mở lại đúng URL này: câu trạng thái và câu lỗi email HIỆN, focus ở form, hai form chỉ form được trỏ báo lỗi: B-N1, B-N2 (vế trạng thái) ĐẠT. Shopify KHÔNG trả name, email, phone (C4 xác nhận): ba ô trống, vế giữ bốn ô của B-N2 đổi thành giữ body. Lần thử GET trước có kèm email a@b nên form.errors trống: phép thử sai. Bù lại: thêm pattern đòi tên miền có dấu chấm ở ô email để trình duyệt chặn trước khi gửi, khách không mất chữ. AC B-N4: scratchpad/err-return.cjs (lệnh ra FAIL ở email check).
- 2026-12-26 15:25, QUA GT. B-N4 (pattern) ĐẠT 3 trình duyệt. Hồi quy Task A ĐẠT: sản phẩm 1 ảnh (Trượt, Lưới; 375, 1440; 3 trình duyệt), 1 mô hình 3D (Chromium), xem nhanh đổi màu, 3D, video, banner cùng trang carousel. P2 ĐẠT: CLS cao nhất 0,072 (FAQ 375, font chậm 800 ms). P1, mobile trung vị 5 lượt: 404 97/1,83 s; chính sách 98/1,74; tên miền thật: contact 96/2,49 s, about 96/2,57 s, trang chủ 96/2,57 s; A11y 100 mọi trang. About vượt 2,5 s 66 ms: KHÔNG ĐẠT LCP, ghi nợ refactor cùng home, collection, product (nguyên nhân: CSS gộp chặn hiển thị, FCP 1,8 s; ảnh đã eager, high, 42 KB; máy chủ 0,1 s nên không phải do TTFB). NỢ KIỂM: editor thêm rồi xóa slide 2, 3D WebKit, Firefox tắt JS, iframe trong trang, mã chèn sau lỗi thật, thư tới hộp thư, tương phản trên ảnh trắng. CHỜ NGƯỜI: NVDA, VoiceOver. Chờ quyết: chữ nội dung 13 px, ô lời nhắn bắt buộc.
- 2026-12-26 15:28, A7 ĐẠT: Tab trong main đúng thứ tự, có viền focus, không bị che ở about, contact, FAQ, 404, chính sách và form lỗi (375, 1440); forced-colors: viền ô, viền lỗi 2px, câu lỗi còn thấy. theme check 299 file 0 lỗi và validate_theme sạch chạy SAU khi thêm pattern (15:18). Commit dd1cd565 (code), c7b11a18 (tài liệu), chưa merge.
- 2026-12-26 15:28, người dùng CHẤP NHẬN: (1) chữ nội dung trang thường và chính sách 13 → 16 px trên máy tính; (2) ô lời nhắn BẮT BUỘC (đổi quyết định 12-25 chỉ email). Làm ở nhánh fix/PRD-31-body-size-required-message trước khi merge.
- 2026-12-26 15:33, hai thay đổi 15:28 ĐẠT trên trang thật: chữ 14/16 px, h2 16/18 px ở main-page và chính sách (320, 375, 1440), axe 0, không cuộn ngang, chữ 200 % không tràn; mô tả sản phẩm vẫn 12/13 px; lời nhắn trống bị chặn, 0 POST, focus vào ô, nhãn "Message (required)". validate_theme 5/5, theme check 0 lỗi. CSS: rich-text +130 B, policy 673 B.
- 2026-12-27, trả nợ P1 phần 404 (dev fcb2a0c6, `BLOCK=theme`, proxy 9242, 5 lượt, trung vị): mobile Perf 98 (96–98), LCP 1,73 s; desktop Perf 99, LCP 0,73 s; A11y 100, CLS ≤ 0,003. ĐẠT.
