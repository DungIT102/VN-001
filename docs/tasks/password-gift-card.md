# password-gift-card: task đợt 2 (PRD-33)
Nguồn: `docs/plans/blog-password-gift-card.md` mục 3–7 (chốt 2026-12-27). Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-27), chờ lead duyệt mục 5.

## 0. Tóm tắt
**ĐẦY ĐỦ:** có JS, sửa file dùng chung, quá 3 trạng thái, trang mới.
**Rủi ro perf:** (a) LCP: có, logo hoặc H1 trang mật khẩu; (b) JS lúc tải: có, trang thẻ; (c) xê dịch: có, lỗi F20, QR, nút hiện sau; (d) file mọi trang: không → có PA.

|Task|Tầng|Agent|File theme|Ngày|Đợi (C: mục 5)|Nhánh `feat/PRD-33-password-gift-card-…`|
|-|-|-|-|-|-|-|
|01 mật khẩu|01, 02, 04, 05|liquid, rồi css|layout, section, template mới|0,75|C1, C2|`t01-password`|
|02 thẻ, phần tĩnh|01, 02, 04, 05|liquid, rồi css|template, snippet mới|0,75|C3|`t02-gift-card`|
|03 thẻ, hành vi|03|js|asset mới|0,5|02|`t03-gift-card-behavior`|
|04a F20, máy chủ in lỗi|01, 02, 04, 05|liquid, rồi css|`product-form.liquid`|0,5|C4|`t04a-recipient-errors`|
|04b F20, lỗi qua JS|03, 04|js|`product-form.js`|0,5|04a|`t04b-recipient-js`|
|06 perf · 07 a11y|06, 07|PA · AA|không|0,5|01–04b|–|

**Task.05: N/A**, chỉ có locale `en`, khóa thêm trong từng task. **Mật khẩu không có tầng 03:** `<details>`, `autofocus`, lỗi do máy chủ in là đủ. Ước tính chưa hiệu chỉnh.
Người kiểm: CR code-reviewer · FN functional-qa · AA a11y-auditor · PA perf-auditor · SE security-engineer.

**Nơi đặt · va chạm:** `main-password`: template password, một lần · hai form (T01-N3). `gift-card-details`: `gift_card.liquid` · khác tên miền, bản in (T02-N3, A2). Người nhận: trang sản phẩm, xem nhanh KHÔNG in · đổi mệnh giá thay ruột form, thanh mua dính (T04b-N2, A1).

## 1. AC kế hoạch (mục 5) → AC task
N dữ liệu Theme Store → T01-N1, T02-N1, N2 · mật khẩu sai → T01-N2 · trạng thái thẻ → T02-N1 · F20 (mục 7) → T04a-N1, T04b-N1, N2 · P → T06 · A → T01-A1, T02-A1, T07 · S → T04a-N3.

## 2. Cách thử (không tạo đơn hàng hay thẻ)
Mật khẩu cửa hàng chỉ qua `STORE_PASSWORD`. Chromium, Firefox: `QA_BASE=http://127.0.0.1:9239`; WebKit: `https://127.0.0.1:9242`.
- **G1, trang mật khẩu thật.** Trên store dev, khách lạ thấy trang của Shopify; trang của theme xem ở `/password` SAU khi đăng nhập (tài liệu password, Usage). `preview.cjs:141` coi `/password` là chưa đăng nhập rồi tự gửi form: phải `openPreview({path:'/'})` rồi mới `safeGoto('/password')`. Bị chuyển hướng: CHƯA KIỂM, dùng G2.
- **G2, trạng thái ép.** `sections/qa-password.liquid` (gitignored): bản sao `main-password`, chỉ khác dữ liệu ở khối `{% liquid %}` đầu file, xem ở `/?view=qa-password`. Thử MỘT lần POST sai trong phiên chép riêng; ra trang của Shopify thì phần thật CHỜ NGƯỜI.
- **G3, thẻ.** `sections/qa-gift-card.liquid` (gitignored) gọi `gift-card-details` với số liệu giả cho mỗi trạng thái, ở `/?view=qa-gift-card`. Vỏ trang: script ghép HTML đó vào vỏ template thành trang tĩnh ở scratchpad.
- **G4, F20.** Cần sản phẩm thẻ quà tặng có 2 mệnh giá (câu hỏi 4). Chỉ thêm vào giỏ, KHÔNG thanh toán, thử xong xóa dòng giỏ. Chưa có: 04b chạy trên trang tĩnh, chặn `cart/add.js` trả 422; phần thật là nợ kiểm.

**CHỜ NGƯỜI:** theme editor > Others > Gift card hiện đúng · điện thoại hoặc POS quét QR ra đúng `qr_identifier` · thẻ thật trên iPhone: Wallet, chép mã · mật khẩu sai ở cửa hàng không phải store dev · NVDA, VoiceOver.

## 3. Chi tiết
**AC chung:** có trong MỌI task 01–04b với mã của task đó (AC-T01-R1, AC-T01-R2…).
|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-Tnn-R1|Chỉ sửa file trong danh sách; 0 dòng đổi ở `base.css`, `css-variables`, `text-style-presets`, `config/`, `theme.liquid`; tên đúng §5.1|`git diff --name-only`; theme check 0 error; validate_theme sạch; `naming.cjs check` file mới FAIL=0, file cũ không thêm; `stylesheet-comments.cjs` 0 → log|CR|
|AC-Tnn-R2|§0.5 luật 1–5 không còn P1; 0 khai báo lặp `base.css` hoặc snippet được gọi, trừ khi có lý do ghi trong `{% comment %}`; 0 chuỗi cứng|đọc diff → bảng luật, bảng khai báo|CR|

**Task xong khi** mọi AC ĐẠT kèm bằng chứng và đạt DoD tầng (`rules/plan.md` mục 9).
**Điều phối:** viết code, trang tĩnh: không cần trang thật; đo: cần.

### Task.01 — Trang mật khẩu
**File:** `layout/password.liquid`, `sections/main-password.liquid`, `templates/password.json`, `locales/en.default.json` (`password_page.*`), `en.default.schema.json` (`main_password.*`), `tools/qa/password-page.cjs`, `docs/plans/blog-password-gift-card.md`, `docs/tasks/password-gift-card.md`.
**Làm:** (1) layout: head như `theme.liquid`, `<main id="MainContent">`, không group, script, skip link. (2) Section: logo hoặc `shop.name`, tiêu đề, lời nhắn, form email, `<details>` chứa form mật khẩu. (3) Trạng thái lỗi, chữ, nhãn.
**KHÔNG làm:** sửa `newsletter-form`; hộp thoại.
|Setting mới|Nhãn|Vì sao setting có sẵn không đủ · khi nào đổi|
|-|-|-|
|`logo`|Logo|logo nằm trong section header, trang này không có · đổi thương hiệu|
|`heading`|Heading|chữ riêng của trang · mỗi đợt đóng cửa|
|`show_signup`|Show email signup|không có ở toàn cục · chưa muốn gom email|
|`color_scheme`|Color scheme|toàn cục không có scheme cho trang này · đổi giao diện|

**LƯU Ý**
1. `form.errors` chỉ đọc được TRONG `{% form %}`, `<details open>` nằm ngoài: capture form trước, như `newsletter-form.liquid`.
2. URL có `#id` khớp thì trình duyệt bỏ `autofocus` (`contact-form.liquid:137`): ghi lại URL sau khi gửi sai.
3. H1 là `heading`; để trống thì H1 bọc logo (alt là `shop.name`) hoặc `shop.name`.
4. Chữ mẫu chỉ ở `default`; KHÔNG có `presets` (thêm lần hai thành hai H1); `enabled_on` chỉ `password`.
5. `newsletter-form` gọi với `variant: 'popup'` (`inline` đảo màu, không trả focus). Lời nhắn in qua `rich-text`.
6. Chữ lỗi giữ màu scheme, thêm viền dày (`status-danger` 1,57:1 ở scheme 3, PRD-31).

|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-T01-N1|`/password` có logo hoặc `shop.name`, lời nhắn, ô `type=password name=password`; thiếu lời nhắn, logo hoặc tắt đăng ký thì 0 khung rỗng|G1, G2: 8 tổ hợp, 375 và 1440, tên cửa hàng 60 ký tự liền → log, ảnh|FN|
|AC-T01-N2|Gửi mật khẩu sai: `details` mở, câu lỗi nhìn thấy, ô trống có `aria-invalid` và `aria-describedby` trỏ câu lỗi, focus ở ô|G2, 3 trình duyệt, có JS và tắt JS → `activeElement`|FN|
|AC-T01-N3|Email lỗi hoặc thành công: `details` vẫn đóng, 0 lỗi ở ô mật khẩu; mật khẩu sai: form email không báo gì; 0 id trùng|`/password?customer_posted=true` và G2 → log|FN|
|AC-T01-N4|Tắt JS: mở `details` bằng Enter và Space, gửi được hai form|chặn và đếm request: mỗi form 1 POST, đúng `form_type` → log|FN|
|AC-T01-P1|0 script của theme; logo có `width`, `height`, không lazy; CSS section ≤ 1,2 KB min (trần ước tính)|HTML; `css-size.cjs` → số byte|CR|
|AC-T01-A1|axe 0 mọi mức; một H1, một `main`; 320 px và chữ 200 % ở 375 không cuộn ngang, không cắt chữ; vùng chạm ≥ 24×24; chữ ≥ 4,5:1, viền ô và focus ≥ 3:1 ở mọi scheme|`gate.cjs` ở nghỉ, mở, lỗi × 4 scheme → log|AA|
|AC-T01-R3|4 setting: 0 trùng nghĩa toàn cục, 0 khóa template trùng default|so schema với `settings_schema.json` → bảng|CR|

### Task.02 — Thẻ quà tặng, phần tĩnh
**File:** `templates/gift_card.liquid`, `snippets/gift-card-details.liquid`, `locales/en.default.json` (`gift_card.*`), `tools/qa/gift-card.cjs`.
**Làm:** (1) Template: `{% layout none %}`, head như `theme.liquid`, một `main`, truyền số liệu cho snippet. (2) Snippet: `shop.name`, số dư, câu trạng thái, mã, khung QR, Wallet, link về cửa hàng, hai nút Copy và Print in `hidden`. (3) CSS, gồm bản in.
**KHÔNG làm:** JS (03); in người nhận; `social-meta` (trang riêng tư).
**Trạng thái, xét theo thứ tự:** vô hiệu (`enabled` sai) → hết hạn (`expired`) → hết tiền (0) → còn một phần (in cả số ban đầu) → còn đủ. Mọi trạng thái vẫn in mã và QR (Theme Store bắt buộc).
**LƯU Ý**
1. Tách snippet vì `{% stylesheet %}` không dùng được trong template, và nhận tham số mới thử được bằng G3 (`gift_card` chỉ có ở trang thật).
2. QR chứa `gift_card.qr_identifier` (object gift_card: "used to generate a QR code"; Dawn cũng dùng), KHÔNG dùng `shop.url` như trang mẫu: quét chỉ ra link cửa hàng.
3. QR cần nền trắng cố định và viền trắng ≥ 4 ô ở mọi scheme, `forced-color-adjust: none`: màu cứng duy nhất, ghi lý do cạnh code.
4. Trình duyệt bỏ màu nền khi in: scheme tối thành chữ trắng trên giấy trắng, bản in phải đổi màu chữ.
5. `expires_on` là nil khi thẻ không hết hạn; ngày in theo ngôn ngữ.

|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-T02-N1|5 trạng thái: mỗi cái in đúng MỘT câu và đúng số tiền; vô hiệu kèm hết hạn thì in câu vô hiệu|G3, 6 bộ số liệu → bảng chữ in ra|FN|
|AC-T02-N2|Có `shop.name`, mã, khung QR ≥ 120×120; có `pass_url` thì in ảnh Wallet 120×40 có alt, không có thì 0 thẻ `a` và `img` Wallet|G3, đo khung → số đo|FN|
|AC-T02-N3|0 link tương đối (trang ở `checkout.shopify.com`: dùng `shop.url`, không `routes.*`); `content_for_header` có đúng một lần, không filter|grep template và snippet → file:dòng|CR|
|AC-T02-N4|Tắt JS: thấy mã, số dư, trạng thái; 0 nút chết, 0 khung QR trống|G3 tắt JS → ảnh|FN|
|AC-T02-P1|0 script chặn hiển thị; CSS snippet ≤ 1,5 KB min (trần ước tính)|HTML; `css-size.cjs` → số byte|CR|
|AC-T02-A1|axe 0 mọi mức; một H1, một `main`; 320 px và chữ 200 % ở 375 không cuộn ngang, tên cửa hàng 60 ký tự liền; vùng chạm ≥ 24×24; chữ ≥ 4,5:1 ở mọi scheme|`gate.cjs` trên trang tĩnh G3 → log|AA|
|AC-T02-A2|Bản in: thấy tên, số dư, mã, QR; ẩn nút và Wallet; chữ ≥ 4,5:1 trên giấy trắng, kể cả scheme tối|`emulateMedia print`, không in nền → PDF, số đo|AA|

**Bàn giao cho 03 (hợp đồng DOM):** gốc `<gift-card-page>`; `data-gift-card-code` (mã không khoảng trắng), `data-gift-card-copy`, `data-gift-card-print`, `data-gift-card-qr` (kèm `data-identifier`, `data-label`), `data-gift-card-status` (`role=status`, kèm `data-copied`, `data-failed`).

### Task.03 — Thẻ quà tặng, hành vi
**File:** `assets/gift-card-page.js`, `snippets/gift-card-details.liquid` và `templates/gift_card.liquid` (chỉ thẻ script), `tools/qa/gift-card.cjs`.
**Làm:** một custom element: vẽ QR, chép mã, in. Xét cả bấm nhanh hai lần, bị từ chối, file JS bị chặn.
**LƯU Ý**
1. Viết riêng: `product-share.js` mở bảng chia sẻ trước và chỉ chép URL sản phẩm. Mượn cách báo (xóa vùng live, chờ 100 ms, ghi một lần); tách module chung phải sửa trang sản phẩm: ghi backlog.
2. Hai thẻ `script defer` thường, `vendor/qrcode.js` trước; KHÔNG `type=module` (asset khác tên miền với trang, module cần CORS).
3. Nút hiện khi element gắn xong, chừa sẵn chỗ. `role=img` và tên QR đặt sau khi vẽ xong; vẽ hỏng thì ẩn khung.
4. Mã là tiền: không ghi console, URL, `localStorage`.

|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-T03-N1|Copy: clipboard bằng mã không khoảng trắng; câu "đã chép" nhìn thấy, vùng live đổi đúng 1 lần mỗi lượt báo; bấm lại thì báo lại|G3, 3 trình duyệt; WebKit kiểm tham số `writeText` → log|FN|
|AC-T03-N2|Chép hỏng (từ chối hoặc không có API): báo đúng 1 câu hướng dẫn, mã được bôi đen sẵn, focus ở nút|ép lỗi → `getSelection()`|FN|
|AC-T03-N3|Chuỗi đưa vào QR bằng `data-identifier`; Print gọi `window.print` 1 lần|thay `QRCode` và `print` bằng hàm ghi lại → log|FN|
|AC-T03-N4|Chặn `gift-card-page.js` hoặc `qrcode.js`: mã còn thấy, 0 nút chết, 0 lỗi console do file theme|chặn từng file → log|FN|
|AC-T03-P1|CLS ≤ 0,01 do QR và nút; 0 tác vụ > 50 ms do file theme ở CPU ×4; ghi byte gzip|trang tĩnh, 375 và 1440 → số đo|PA|
|AC-T03-A1|QR có `role=img` và tên (1.1.1); Tab: Copy, Print, Wallet, link, có viền focus|axe, Tab → log, ảnh|AA|
|AC-T03-R3|CE2, CE3, CE4 (`custom-elements.md` mục 6)|gỡ, chèn, dời 3 lần: 1 lượt xử lý mỗi bấm → log|CR|

### Task.04a — F20: máy chủ in lỗi
**File:** `snippets/product-form.liquid`, `locales/en.default.json` (`products.gift_card_recipient.*`), `tools/qa/gift-recipient.cjs`.
**Hiện trạng:** có JS, lỗi `cart/add.js` đi `product-card.js:112` → `say('failed', error.description)` → `[data-status]` ở `main-product.liquid`, vốn `visually-hidden`: người nhìn KHÔNG thấy gì. Tắt JS: không in lỗi, không điền lại ô.
**Làm:** (1) Đọc `form.errors`, `form.email`, `form.name`, `form.message` trong fieldset. (2) Mỗi ô có chỗ lỗi in sẵn, `hidden`; ô email chừa sẵn chỗ cho câu lỗi để không xê dịch. (3) Lỗi thì ô tick được chọn sẵn. (4) CSS lỗi.
**KHÔNG làm:** đổi `properties[…]`, `data-product-form`; `product-form.js` (04b).
**LƯU Ý**
1. Đo trước khi viết: form contact từng trả lỗi nhưng `name`, `email` trống (PRD-31). Object form không có "Send on": tắt JS thì ô ngày mất giá trị, chấp nhận.
2. Ô ẩn còn giá trị sai (gõ `abc` rồi bỏ tick) làm trình duyệt chặn gửi mà không báo: chỉ ẩn ô khi `scripting: enabled`.
3. Tài liệu ghi ô tick là `true`, theme gửi `on`: thử xem Shopify có kiểm email với `on`; không thì đổi.

|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-T04a-N1|Tắt JS, đã tick, email trống hoặc `a@b`, gửi: giỏ không tăng; trang có câu lỗi nhìn thấy cạnh ô email, `aria-invalid`, ô tick còn chọn; email, tên, lời nhắn còn nguyên. Không tính: Send on|G4 → HTML trả về, `/cart.js`|FN|
|AC-T04a-N2|Sản phẩm thường ở trang sản phẩm và xem nhanh: HTML form giống bản trước|so HTML hai bản, bỏ khoảng trắng: 0 khác → diff|FN|
|AC-T04a-N3|Giá trị khách gõ in qua `escape` đúng một lần|gõ `"><img onerror>` và `&`: 0 phần tử lạ, 0 `&amp;amp;` → HTML|SE|
|AC-T04a-P1|CSS thêm ≤ 0,4 KB min (trần ước tính; file hiện 4.168 B)|`css-size.cjs` → số byte|CR|
|AC-T04a-A1|Có lỗi: axe 0; viền dày và chữ, không chỉ màu; 320 px và chữ 200 % không cuộn ngang; chữ lỗi ≥ 4,5:1 ở mọi scheme|`gate.cjs` → log|AA|

**Bàn giao cho 04b:** `data-recipient-fields`; mỗi ô `data-recipient-field="email|name|message|send_on"`, chỗ lỗi `data-recipient-error` cùng khóa, câu dự phòng theo ngôn ngữ trong `data-*`.

### Task.04b — F20: lỗi và giá trị khi có JS
**File:** `assets/product-form.js`, `tools/qa/gift-recipient.cjs`.
**Làm:** in lỗi, giữ giá trị khi đổi mệnh giá, khóa ô khi bỏ tick; thử cả bấm Add ngay lượt đầu và Tab đi lúc đang gửi. Viết trong `product-form.js`: chỗ báo lỗi và vẽ lại đều ở đó.
**LƯU Ý**
1. Dạng lỗi thật: tài liệu Ajax không ghi. Dawn đọc `errors` hoặc `description` dạng `{ email: ["…"] }`; code hiện tại sẽ in "[object Object]". Ghi lại JSON thật, xử lý cả chuỗi và object, in bằng `textContent`.
2. Đổi mệnh giá thay ruột form (`main-product.js`, `form.replaceChildren`): ô tick và 4 ô hiện bị MẤT. Giữ lại như `keptQuantity`.
3. Báo một lần: focus còn ở nút thì đưa về ô lỗi đầu tiên (`aria-describedby` đọc câu lỗi) và xóa vùng live; khách đã sang chỗ khác thì chỉ dùng vùng live (A4).
4. Bỏ tick: `disabled` các ô để giá trị sai không chặn gửi; tick lại thì giá trị còn.

|ID|Tiêu chuẩn|Kiểm, ngưỡng → bằng chứng|Ai|
|-|-|-|-|
|AC-T04b-N1|Đã tick, email trống hoặc `a@b`: câu lỗi nhìn thấy ở ô email, 0 chữ "[object", 4 ô còn nguyên, giỏ không tăng; sửa đúng rồi gửi: lỗi biến mất, thêm được đúng 1 dòng|422 giả với `description` là chuỗi và là object, rồi G4; 3 trình duyệt → log|FN|
|AC-T04b-N2|Đổi mệnh giá sau khi gõ: ô tick và 4 ô giữ nguyên|G4, đổi 2 lần → giá trị ô|FN|
|AC-T04b-N3|Gõ `abc`, bỏ tick, bấm Add: gửi được, 0 thuộc tính người nhận trong request|xem `FormData` → log|FN|
|AC-T04b-N4|Không hồi quy form mua thường ở trang sản phẩm, xem nhanh, sửa dòng giỏ|`cart-quick-add.cjs`, `main-product-variant-change.cjs`, `quick-view-t04-func.cjs`, `cart-line-edit.cjs` trên hai bản: 0 FAIL mới → log|FN|
|AC-T04b-P1|CLS từ lúc bấm Add tới khi câu lỗi hiện ≤ 0,01, tính cả entry có `hadRecentInput`; ghi byte gzip hai bản|đo theo pha, 375 → số đo|PA|
|AC-T04b-A1|Trình đọc nhận câu lỗi đúng 1 lần; focus ở ô lỗi, không bị header hay thanh mua dính che (2.4.11); khách đã Tab đi thì không kéo focus|375 và 1440, cửa sổ cao 600 → `activeElement`, ảnh|AA|

### Task.06 — Perf (PA, chỉ đo)
Trang mật khẩu qua G1, `lighthouse-store-cookie.mjs`, `BLOCK=theme`, 5 lượt, trung vị. Trang thẻ không đo: cần thẻ thật.
|ID|Tiêu chuẩn|Kiểm → bằng chứng|
|-|-|-|
|AC-T06-P1|Mobile: Perf ≥ 91, LCP ≤ 2,5 s, CLS ≤ 0,1, A11y 100|5 lượt → JSON, phần tử LCP; URL cuối là `/password`|
|AC-T06-P2|Desktop: cùng ngưỡng|như trên|
|AC-T06-P3|Trang sản phẩm thường không kém bản trước quá nhiễu đo; resource hint của theme ≤ 2 ở trang mật khẩu|hai bản xen kẽ, 5 lượt → bảng|

### Task.07 — A11y (AA, chỉ đo)
|ID|Tiêu chuẩn|Kiểm → bằng chứng|
|-|-|-|
|AC-T07-A1|Hai trang: Tab, Shift+Tab đúng thứ tự, focus luôn thấy, 0 bẫy phím|3 trình duyệt → danh sách Tab|
|AC-T07-A2|`forced-colors` và zoom 400 %: thấy viền ô, viền lỗi, nút, focus; 0 cuộn ngang; QR đen trên trắng|giả lập, bề rộng 320 → ảnh, màu điểm ảnh QR|
|AC-T07-A3|Cây trợ năng: H1, `main`, tên ô, câu lỗi, tên QR đúng|`ariaSnapshot` → file|

## 4. Việc làm song song được
- Viết cùng lúc: **01, 02, 04a**. 03 sau 02; 04b sau 04a.
- **Trùng file:** `en.default.json` ở 01, 02, 04a và cả luồng blog; `en.default.schema.json` ở 01 và luồng blog. Lead ghép TỪNG KHÓA. 02–03 trùng snippet, template; 04a–04b trùng script thử: nối tiếp.

## 5. Câu hỏi mở (mặc định dùng khi được duyệt)
1. Lead: kế hoạch chưa có setting `logo`, lời giao đòi ca có logo. **Mặc định: thêm;** trống thì in `shop.name`.
2. Lead: bỏ skip link ở trang mật khẩu? **Mặc định: bỏ**, trước `main` không có gì để nhảy qua.
3. Lead: hai file ngoài kế hoạch: `gift-card-details.liquid`, `gift-card-page.js`. **Mặc định: thêm** (Task.02 LƯU Ý 1).
4. Người dùng: cho tạo sản phẩm thử "QA Gift card", 2 mệnh giá, xóa trước staging? **Đề xuất: có.** Chưa đồng ý thì không tạo: T04a-N1, T04b-N2, phần thật của T04b-N1 là nợ kiểm.
5. Lead: lỗi thêm giỏ khác ở trang sản phẩm cũng bị ẩn. **Mặc định: FIX riêng.**

Lịch sử: 2026-12-27 tạo (task-planner).

- 2026-12-27, lead: câu 1, 2, 3, 5 theo đề xuất (câu 5 ghi backlog); câu 4 (sản phẩm thử QA Gift card, 2 mệnh giá) CHỜ người dùng, chỉ chặn AC trang thật của F20. Task.01 không sửa file kế hoạch.
- 2026-12-27, lead: sản phẩm thử `/products/qa-gift-card` ĐÃ TẠO (mệnh giá 10 và 25, tag qa-test), nên AC trang thật của F20 chạy được; không thanh toán.
- 2026-12-27, code-reviewer 01, 02, 04a: 0 P0/P1, 3 P2. Lead: P2-1 (khóa `state_partial_html`) và P2-2 (`body-sm` cho chỗ lỗi) sửa chung lượt `noindex`; P2-3 head ba bản: backlog. PHẢI KIỂM trước merge: `{% stylesheet %}` có nạp ở trang `layout none` không (theme editor, Others, Gift card); không nạp thì chuyển CSS vào trang bằng thẻ style.
- 2026-12-27, 04b viết xong (trang tĩnh, ba trình duyệt đạt; gzip +754 B; script `tools/qa/gift-recipient.cjs`). Lead trả lời: `description` là chuỗi không mở đầu bằng tên ô thì chỉ báo ở vùng live; FN ghi JSON 422 thật rồi chốt. P2 vào backlog: module chưa tải, gõ email sai rồi bỏ tick, bấm Add thì trình duyệt chặn im lặng.
- 2026-12-27, 03 viết xong: J1–J5, J7 đạt trên trang tĩnh; QJ1 KHÔNG ĐẠT: vẽ QR là một tác vụ 52–85 ms ở CPU ×4, nằm trong thư viện của Shopify. ĐANG HỎI người dùng có chấp nhận không.
- 2026-12-27, code-reviewer 03: 0 P0/P1, 4 P2. Lead: P2-1 (câu báo của lượt chép cũ) sửa; P2-2 đưa script vào `tools/qa/gift-card.cjs`; P2-3 vào backlog; P2-4 giữ tên `data-gift-card-*` vì snippet và JS đã khớp nhau. noindex, `state_partial_html`, `body-sm` đã sửa.
- 2026-12-27, code-reviewer 04b và PRD-34 03: 0 lỗi trong diff; 1 P1 CÓ SẴN ở `main-product-loader.js:42` (chọn mệnh giá rồi thao tác tiếp khi module chưa tới thì thêm sai biến thể, tái hiện bằng rv-replay.cjs). Lead: sửa ngay cùng P2-1, P2-2 và khe bỏ tick; giữ một file `product-form.js`. FN thử thêm: chọn biến thể ở `featured-product`, rời trang, lùi lại (P2-3); PA đo CLS lỗi cả bốn ô.
- 2026-12-27, 03: P2-1 sửa xong, script `tools/qa/gift-card.cjs`, ba trình duyệt failed=0. Số đo mới cho QJ1: trang tĩnh ở CPU ×4 có tác vụ 71–74 ms NGAY CẢ khi thư viện QR là bản giả (phần của theme 2–9 ms), chưa quy được cho file nào; PA đo trên trang thật rồi mới chốt.
- 2026-12-27, js-builder sửa P1 loader (chọn biến thể rồi thao tác tiếp khi module chưa tới) và khe bỏ tick: trang tĩnh, ba trình duyệt FAIL=0, bản cũ FAIL=18; loader +81 B, product-form +17 B gzip. CHƯA rà code lượt này (loader, product-form), CHƯA thử trên cửa hàng. Script: `resume-20261227/pw04b/j2.cjs`.
- FIX-79 đề xuất (có sẵn từ trước): (a) chọn biến thể rồi bấm Add khi module chưa tới thì lượt bấm đầu không gửi gì, khách phải bấm lại; (b) module tải hỏng hẳn sau khi đã đổi radio thì POST thường mang id CŨ (đọc code, chưa tái hiện): có thể mua sai biến thể.
- 2026-12-27, code-reviewer rà loader và product-form: diff không gây hồi quy; 2 P1 CÓ SẴN (chưa tái hiện): màn hình hiện biến thể mới mà form giữ id cũ khi import lỗi một lần, có hai vùng mua, đổi radio trước loader, hoặc module hỏng hẳn; bấm + rồi gõ 3 thành 4. Lead: gộp FIX-79, giao js-builder. Module hỏng hẳn thì trả radio về cũ và báo lỗi, không gửi sai id. FN phải thử nút mua nhanh của Shopify trên trang sản phẩm.
- 2026-12-27, FIX-79 js-builder: tái hiện trên ba trình duyệt (trang tĩnh, 87 lượt: trước 50 FAIL, sau 0), j2 cũ 63 PASS; gzip loader 830 thành 993 B, form 2338 thành 2496 B. Lead: giữ `changedEarly`; import lỗi thì trả radio về NGAY (nút ví Shopify không qua submit của theme), làm chung lượt sửa sau rà code. Hở, ghi backlog: Add trước khi loader chạy; câu báo lỗi module chỉ có ở vùng live, khách nhìn không thấy chữ. CHƯA KIỂM: Firefox Back, cửa hàng thật. Script: scratchpad fix79/, sẽ chép vào tools/qa.
- 2026-12-27, code-reviewer FIX-79: 0 P0, 2 P1 (đã chạy ba trình duyệt), 5 P2. P1-1: `product-form.js` lỗi mạng một lần thì module hỏng mãi, lần thử lại phải đổi URL (?retry=n). P1-2: Add đang giữ tự gửi khi khách đang gõ dở email người nhận. Lead RÚT quyết định "trả radio ngay": mô phỏng cho thấy khách mua nhầm lựa chọn cũ. Hướng mới, chờ thử trên cửa hàng: thử lại một lần, vẫn lỗi thì mở lại trang sản phẩm với `option_values` của lựa chọn mới, máy chủ in đúng id. Bài học đề xuất: thử lỗi một lần cho TỪNG file trong chuỗi import.
- 2026-12-27, FIX-79 vòng 2, lead chốt: đo trên cửa hàng, `/products/<handle>?option_values=a,b,c` in đúng id và radio (3/3, thắng cả `variant`). Import lỗi: thử lại một lần bằng `?retry=n`; vẫn lỗi thì GIỮ lựa chọn, chỉ mở trang sản phẩm với `option_values` khi khách BẤM Add, không tự chuyển trang khi đổi radio (WCAG 3.2.2). Nút ví bị khóa khi id trong form chưa khớp lựa chọn.
- 2026-12-27, SEC-08 (rel=noreferrer cho link cửa hàng và link Wallet), SEC-09 (escape_once tên cửa hàng ở title trang mật khẩu) đã sửa ở nháp, tĩnh đạt. `theme.liquid:11` cùng lỗi: P2, chỉ merchant đổi được, sửa chung lượt commit PRD-33. FN trên cửa hàng: bấm về cửa hàng, đọc `document.referrer`.
- 2026-12-27, FIX-79 vòng 2 xong ở nháp: 183 PASS, 0 FAIL ba trình duyệt (bản cũ 92 FAIL); gzip loader 993 thành 1.623 B, product-form 2.461 B. Add đang giữ nay chỉ nằm ở loader. Đang rà code. Lead duyệt hook `data-product-wallet` thay class, làm chung lượt sửa sau rà. CHƯA KIỂM: nút ví thật, BFCache thật, xem nhanh, sửa dòng giỏ. Script: `resume-20261227/fix79v2/fix79b.cjs`.
- 2026-12-27, code-reviewer FIX-79 vòng 2: 0 P0, 1 P1 CÓ SẴN ở `dev`, 7 P2. P1: module đã sẵn, đổi cỡ rồi bấm Add khi biến thể còn tải thì Add bị bỏ, 0 POST, không báo. Lead chốt hướng C: loader chỉ giữ MỘT lượt bấm cuối rồi phát lại; `product-form.js` giữ Add ở mọi lần chờ biến thể, áp dụng cả xem nhanh và sửa dòng giỏ; bỏ gửi ngầm hai vùng (`addQuietly`). Mất: bấm Add ở cả hai vùng trước khi module về thì chỉ lượt cuối được gửi, vùng kia báo lỗi. Bài học: thử thao tác sớm ở TỪNG khoảng chờ (module, dữ liệu, POST), cả lần thứ hai.
- 2026-12-27 18:49, code-reviewer FIX-79 vòng 3 (code theo hướng C; `fix79b.cjs` ba trình duyệt 317 đạt, ca còn lại là script đòi focus trên WebKit, đã sửa và đạt): không thấy hồi quy; 1 P1 CÓ SẴN, lead tái hiện tĩnh ba trình duyệt và trên `dev` (Chromium): Add A (POST chậm), đổi sang B, B hiện xong, Add → 0 POST cho B mà nghe "Added" (`product-form.js` `submitForm`, `isAdding`). P2 đi cùng: lỗi của A bị câu "adding" của B ghi đè; `+`/`−` mất im lặng khi import hỏng hai lần; câu `{% doc %}` về `use_payment_button`. **Đã đủ 3 vòng; người dùng "Chọn A" 27-12: mở vòng 4, CHỈ sửa ba lỗi này, lỗi nhỏ phát sinh thì ghi nợ.** Hướng đề xuất: so dữ liệu form (id, số lượng, thuộc tính) với lượt đang gửi, khác thì giữ rồi gửi sau. Lead sửa quyết định (2): hộp sửa dòng giỏ KHÔNG giữ lượt Save, vì gói định kỳ của biến thể mới phải được khách thấy trước khi lưu; câu "loading" đang hiện, bấm lại được. `bindProductForm` khoảng 155 dòng: đợt refactor. Script ca mới: `resume-20261227/fix79v2/p1-case.cjs`.
- 2026-12-27 19:25, FIX-79 vòng 4 xong ở nháp (`product-form.js`, `main-product-loader.js`, `product-form.liquid`), CHƯA RÀ, chưa thử trên cửa hàng. Tĩnh ba trình duyệt: `fix79b.cjs` 360 PASS, 0 FAIL, j2 và gift-recipient 0 FAIL; ca mới V1, V3, V4 bản cũ FAIL; theme check 0 lỗi, validate_theme 3 file hợp lệ; gzip product-form 2.703 B (+64), loader 1.422 B (+48). **Nợ P2, không mở vòng 5 (người dùng "Chọn A"):** (a) A thành công khi B đang giữ: "Added" của A bị "Adding" của B ghi đè, trình đọc màn hình có thể không đọc; (b) đọc từ code: A bị từ chối lúc B còn tải thì B bị bỏ và câu lỗi bị xóa khi B tải xong (`changeVariant`, `if (!held) say()`), reviewer xét mức, khách có thể không biết cả hai chưa vào giỏ; (c) câu "Only the product page sets it" còn sai ở `show_added_note` và quanh dòng 46.
- 2026-12-27 19:35, code-reviewer FIX-79 v4: KHÔNG ĐẠT, 1 P1, tái hiện tĩnh ba trình duyệt. A bị từ chối khi biến thể B còn tải: `:329` bỏ lượt B, rồi `:300` `if (!held) say()` xóa câu lỗi; cuối cùng B không vào giỏ và không còn câu nào. Xóa câu lỗi có sẵn ở `dev`; bỏ lượt B là do vòng 4. Thẻ quà: dòng lỗi email cũng mất. Đề xuất B: `:300` không xóa khi câu cuối là `failed`; khi `pending` thì `reportRejected` đọc câu lỗi thay vì focus ô sắp bị thay; thêm ca N1, N3 vào `fix79b.cjs`. **CHỜ NGƯỜI DÙNG** (vòng 4 họ chỉ cho ba lỗi). Nợ P2 thêm: tải B hỏng khi A đang gửi và đã giữ B thì "Error" bị "Added" của A ghi đè; đổi biến thể lúc A đang gửi xóa "Adding"; lượt giữ gửi form lúc gửi, không phải lúc bấm; app thêm giá trị đổi theo lần vào `formdata` thì bấm đúp thành hai POST (suy luận); Buy it now ở xem nhanh bị bỏ qua khi Add đang chạy (có sẵn); `main-product-loader.js:73` thiếu dấu cách. CHƯA KIỂM: ảnh hưởng ở sửa dòng giỏ (`cart-line-edit.js:267`).
- 2026-12-27 19:58, FIX-79 v4b (js-builder, người dùng "Đồng ý" cách 1): P1 đã sửa, `product-form.js` +12/-7, gzip 2.720 B; 6 ca mới, bản trước FAIL cả 6 (chromium); trọn bộ ba trình duyệt 378 PASS, 0 FAIL, j2 0 FAIL. Sửa dòng giỏ không đi qua đường này (đọc code). Rà code chung với FIX-80. Nợ P2: dòng lỗi dưới ô email thẻ quà mất khi form bị thay, chỉ còn câu ở status; A bị từ chối rồi B tải hỏng thì câu "error" thay câu của A.
