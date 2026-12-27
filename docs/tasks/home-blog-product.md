# home-blog-product: task (PRD-34, đợt 3)
Nguồn: `docs/plans/blog-password-gift-card.md` (chốt 2026-12-27) mục 3, 4, 7 (F13); `docs/plans/home-h4.md` N3. Không có Figma. Lập 2026-12-27. Trạng thái: ĐÃ DUYỆT G2a (lead, 2026-12-27).
**Ngoài phạm vi:** JSON-LD ở `featured-product` (F15 chỉ ở trang sản phẩm).

## 0. Tóm tắt
**ĐẦY ĐỦ:** sửa JS (1), chạm khối của trang sản phẩm (2), nhiều trạng thái (3), ảnh có thể là LCP (4).
**Rủi ro perf:** (a) LCP: CÓ, khi đứng đầu trang; (b) JS lúc tải: CÓ, loader và carousel của `featured-product`; (c) xê dịch: CÓ, đổi biến thể; (d) mọi trang: CÓ, CSS bundle chung → perf-auditor ở 06.

|Task|Tầng|Agent|Cỡ|Chờ|
|-|-|-|-|-|
|00 thử Shopify|-|functional-qa|S|dữ liệu §3|
|01a `blog-posts`|01+02+05|liquid, css|S|commit 01a của PRD-32|
|01b `featured-product`|01+02+04+05|liquid, css|M|00, 01a (locale), nguoi-nhan-04a|
|01c trang sản phẩm dùng snippet chung|01+02|liquid, css|S|01b, 03|
|03 đổi biến thể ngoài trang sản phẩm|03|js|S|00|
|06 perf, 07 a11y|06, 07|perf-, a11y-auditor|S|mọi task|

Mọi task ≤ 1 ngày. **04** gộp vào 01b: trạng thái có sẵn trong khối và `product-form.js`. **05** gộp: chỉ có locale `en`, 01a thêm MỌI khóa. **03, 04 của `blog-posts`: N/A**, không có hành vi. Nhánh: `feat/PRD-34-home-blog-product-t<NN>`.

**Việc làm song song được:** viết 01a, 01b, 03 cùng lúc ở nháp (không trùng file). 01c sau cùng (cùng sửa `main-product.js`). Trang thật: mỗi lúc một luồng; 01b và 03 kiểm chung một lượt. Commit: 01a → 03 → 01b → 01c.

## 1. Cách dựng `featured-product`
**Đọc code:**
- Khối `_product-*` lấy `closest.product | default: product` (`perks`, `accordion` chỉ đọc setting), KHÔNG khối nào đọc `request.page_type`: truyền `closest.product` là chạy ngoài trang sản phẩm.
- Gắn cứng vào trang sản phẩm: `_product-title` in `<h1>`; `_product-media` luôn cho ảnh đầu `high`; `_product-buy-buttons` in `sticky-buy` và `payment_terms`; `product-share.js` đọc `?variant=` của trang nên chia sẻ SAI biến thể.
- `main-product.js`: gắn được nhiều `[data-main-product]`, nhưng luôn ghi `?variant=` (`updateUrl`) và chỉ làm trong `.main-product__info`. `product-form.js`, loader: không gắn vào trang.
- Đổi biến thể gọi `data-section-url` = `{product.url}?section_id={section.id}&option_values=…`. Tài liệu: section giữ setting của nó, ngữ cảnh là trang được gọi: gọi URL SẢN PHẨM với id section ở trang chủ; thử ở 00-N1.

|Cách|Được|Mất|Hợp?|
|-|-|-|-|
|**A. Section mới, dùng lại khối `_product-*` và `main-product.js`, thêm lựa chọn mặc định tắt**|Kéo thả như trang sản phẩm; đủ 3D, video, `@app`; sửa lỗi một nơi|Chạm 4 file của trang sản phẩm, phải chứng minh không đổi|Có|
|B. Theo `quick-view`: tự ghép từ snippet, JS riêng|Không chạm trang sản phẩm|Bản sao thứ ba của bộ ảnh; không kéo thả được; thêm file JS|Không: lặp code|
|C. Mở `main-product` cho mọi template|Ít file nhất|Hai H1; đổi hành vi trang sản phẩm|Không|

**Đề xuất: A.** Chấp nhận chạm trang sản phẩm vì so được bằng máy (01b-R2, 01c-N1).
Theme Store (tra MCP 2026-12-27): rich media và app block BẮT BUỘC ở featured product.

## 2. Hợp đồng
|File|Trách nhiệm · giao diện|Task|
|-|-|-|
|`sections/blog-posts.liquid`|N bài mới nhất, lưới, link tới blog. Gọi `article-card` (`heading_tag: 'h3'`)|01a|
|`snippets/reveal-on-scroll.liquid`|Thêm `.s-blog-posts` vào danh sách `:is()`. KHÔNG thêm `featured-product` (có hộp thoại)|01a|
|`locales/en.default.json`, `en.default.schema.json`|Mọi khóa ở §4|01a|
|`snippets/product-info.liquid` (mới)|Cột thông tin: bỏ phần lặp theo dấu `<!-- main-product:… -->`, `data-status`, khoảng cách khối (chép `main-product.liquid:85-110`). `content` (HTML đã `capture`), `heading_tag` (`h1` mặc định, `h2`), `class`. In `div.sn-product-info[data-product-info]`|01b|
|`sections/featured-product.liquid` (mới)|Chọn sản phẩm, bố cục, link chi tiết|01b|
|`blocks/_product-media.liquid`|Thêm tham số `loading`: `high` (mặc định, như cũ), `eager`, `lazy`|01b|
|`blocks/_product-buy-buttons.liquid`|`section.settings.product` có giá trị → không in `sticky-buy`, `payment_terms`|01b|
|`assets/main-product.js`|`SCOPE` nhận `[data-product-info]`; root có `data-keep-url` thì không ghi địa chỉ|03|
|`sections/main-product.liquid`|Dùng `product-info`, bỏ bản cũ|01c|

Root của `featured-product`: `data-main-product data-keep-url` + bốn `data-*` như `sections/main-product.liquid:38-42`, `data-section-url` dùng `section.settings.product.url`; rồi module `main-product-loader.js`.

## 3. Nơi đặt, dữ liệu thử, cách đo
|Nơi|Va chạm|AC|
|-|-|-|
|Trang chủ, đầu trang|LCP, header dính|01a-P1, 01b-P1, 06-P3|
|Trang chủ, vị trí 3|Tranh băng thông với LCP|06-P1, P2|
|Cùng quick view, ngăn giỏ, section cùng sản phẩm|id trùng, hai câu báo, nhầm form|01b-N3, 03-N2|
|Trang sản phẩm|`?variant=` của sản phẩm kia, thanh mua dính, nhầm `product`|01b-N4, 03-N4|
|Editor|vị trí `nil`, nạp lại section|01a-N3, 03-N5|

**Dữ liệu:** blog `qa-journal` (J1…J7, `docs/tasks/blog-article.md` §2); 0 và 1 bài: lead tạm ẩn rồi trả lại. Sản phẩm: các handle `qa-*` nêu trong AC (`qa-products.mjs`); `qa-3d` có ảnh, 3D, YouTube, video.
**Fixture (gitignored), đều bắt đầu bằng `templates/index.qa-`:** `dot3-base` = bản sao `index.json` lúc đo · `blog-posts`: 6 bài; 3 bài tắt mọi thứ; chưa chọn blog; bốn scheme · `blog-posts-1st`, `-3rd` = base chèn section ở vị trí 1, 3 · `featured-product`: ba lần `qa-three-options`, `qa-3d`, `qa-sold-out`, chưa chọn, một hàng thẻ có quick view · `featured-product-1st`, `-3rd` (`qa-five-images`). Thêm `product.qa-featured-product.json`: `main` rồi sản phẩm khác.
**Khi đo:** theme dev, Chromium, 375 và 1440, qua `preview.cjs`, sau `settle()`. **Người kiểm:** CR code-reviewer, FN functional-qa, AA a11y-auditor, PA perf-auditor. Bằng chứng: lệnh và kết quả, số đo, file:dòng. `N1` ở Task.01a = `AC-T01a-N1`.

**R chung (R1 của 01a, 01b, 01c, 03; CR):** `theme check` 0 error, `validate_theme` sạch, theme dev nhận file; `naming.cjs check` file mới FAIL=0, file cũ không thêm FAIL; `stylesheet-comments.cjs`, `preset-dupes.cjs` 0; diff chỉ gồm file của task ở §2; §0.5 luật 1–5 không P1; 0 khai báo lặp `base.css` mục 7, 8 hay snippet được render nếu không ghi lý do; 0 giá trị viết cứng; setting, khóa đúng §4.

## 4. Setting và khóa
|Setting|Vì sao toàn cục không đủ · đổi khi nào|
|-|-|
|`blog-posts`: `blog`|Mỗi section một blog · khi có nhiều blog|
|`posts_to_show` range 3–9, bước 1, mặc định 6|Khác nhau theo trang · khi muốn trang ngắn hơn|
|`show_date` (bật), `show_excerpt` (bật)|Không có setting toàn cục cho thẻ bài · khi bài cũ, tóm tắt kém|
|`show_view_all` (bật)|Không có setting tương đương · khi menu đã có link blog|
|`featured-product`: `product`|Mỗi section một sản phẩm; app `autofill` đọc setting này|

Cả hai có `color_scheme` như mọi section. Nhãn: "Blog", "Posts to show", "Show date", "Show summary", "Show link to all posts", "Product". `home.liquid` không cần khai thêm: section chỉ cần `presets` để có trong picker; `disabled_on.groups` như `press-quotes`.
Khóa: `blog_posts.{view_all,editor_empty}`, `featured_product.editor_empty`; schema `blog_posts.*`, `featured_product.*`; sửa `product_buy_buttons.settings.show_sticky_bar.info` thêm "Only on product pages." Link chi tiết dùng `quick_view.view_details` có sẵn.

## 5. Chi tiết

### Task.00 — thử trên store
Section thử `sections/qa-dot3-probe.liquid` (gitignored) có setting `product`, `blog`. Kết quả: lead ghi vào Lịch sử.
|ID|Tiêu chuẩn · cách kiểm|Ai|
|-|-|-|
|N1|GET `/products/qa-three-options?section_id=<id section ở trang chủ>&option_values=<ba id>`, 3 tổ hợp: 200, `section.settings.product.selected_or_first_available_variant.id` khớp `/products/qa-three-options.js`|FN|
|N2|`/?sort_by=oldest&page=2`: thứ tự `section.settings.blog.articles` y như `/`|FN|
|R1|Xong: xóa section thử, `git status` không có file mới|FN|

N1 trượt: khi `product.id` toàn cục bằng `id` sản phẩm đã chọn thì section dùng `product` toàn cục. N2 trượt: `HỎI LEAD`.
**Điều phối:** Sửa: `sections/qa-dot3-probe.liquid` · Trang thật: có · Chờ: -

### Task.01a — `blog-posts`
**Làm:** tiêu đề h2 là tên blog; lưới 1 cột, từ 48em 3 cột; link "View all posts" bằng `text-link`; khóa của cả đợt. **KHÔNG:** sửa `article-card`; JS; tác giả.
**LƯU Ý**
- Lề, khoảng cột (32), độ rộng tối đa như `.s-main-blog__inner`, `__grid`: `sizes` của `article-card` tính theo đó (H3).
- Ảnh theo `featured-collections.liquid:36-49`; `nil` → thẻ 1 `eager`.
- Lưới khai `minmax(0, 1fr)` (C10). Blog bị xóa hoặc trống: xét số bài thật, không xét setting.

|ID|Tiêu chuẩn · cách kiểm|Ai|
|-|-|-|
|N1|Blog 7 bài, đặt 6: đúng J1…J6 theo thứ tự; còn 1 bài: 1 thẻ rộng một cột; chưa chọn blog hoặc 0 bài: khách có 0 `.s-blog-posts`. Tắt từng setting thì HTML không có phần đó|FN|
|N2|Dữ liệu bẩn (K2): J2 không ảnh → 0 khung ảnh trống; J4 tiêu đề 120 ký tự và J6 `<simply> & "well"` in đúng chữ; `/?sort_by=oldest&page=2` vẫn ra J1 đầu tiên|FN|
|N3|Nhánh `request.design_mode`: chưa chọn hoặc trống thì đúng một câu `editor_empty`; hai section 0 id trùng|CR|
|P1|QH1, QH2, thẻ có ảnh: vị trí 1 chỉ thẻ 1 `high`; 3 chỉ thẻ 1 `eager`, 0 `high`; 5 và trang sản phẩm `lazy` hết; ảnh tải ≤ 1,5 lần số pixel cần (`img-requests.cjs`)|FN|
|P2|CSS của section ≤ 700 B min (trần ước tính), 0 `<script>` do section in|CR|
|A1|axe 0 mọi mức; h2 rồi h3, 0 h1; mỗi thẻ một link, tên là tiêu đề bài|AA|
|A2|QC2, QC3, QC5: bốn scheme chữ ≥ 4,5:1; 320 px và chữ 200 % ở 375: 0 cuộn ngang, 0 chữ cắt; link "View all posts" ≥ 24×24|AA|
|R1|R chung|CR|

**Điều phối:** Sửa: bốn file 01a ở §2, kế hoạch, task · Đọc: `snippets/article-card.liquid`, `sections/main-blog.liquid` · Trang thật: có (kiểm) · Chờ: 00-N2

### Task.01b — `featured-product`
**Làm:** các file 01b ở §2. Khối: như schema `main-product` (có `custom-liquid`, `@app`), TRỪ `_product-share` (sai biến thể), `_product-style-with`, `_product-videos` (nặng). Preset: media (static), title, price, picker, buy_buttons với `show_dynamic_checkout: false` (khác default, câu hỏi 1).
**KHÔNG:** sửa `main-product.liquid`, `main-product.js`.
**LƯU Ý**
- Đọc `section.settings.product`, KHÔNG `closest.product` hay `product`: trên trang sản phẩm đó là sản phẩm của trang. Sản phẩm ẩn, đã xóa: xét `title` trống.
- Không ẩn nội dung theo `request.page_type`: lượt đổi biến thể gọi URL sản phẩm nên nó thành `product`, phần đã ẩn hiện lại.
- `content_for 'blocks'` chỉ nhận `closest.*`, nên không truyền `heading_tag` cho khối: `product-info` đổi `<h1 ` và `</h1>` CHỈ trong đoạn giữa hai dấu `main-product:title`.
- Link chi tiết là `[data-product-region="info"]` cuối cột (`variant.url`, không có biến thể thì `product.url`), in ở mọi lượt vì JS ghép vùng `info` theo thứ tự.
- Cột ảnh 47 % từ 48em, lề và độ rộng như `.main-product` (`sizes` của `_product-media`). `loading` lấy từ `image-loading`; trang sản phẩm → `lazy`.

|ID|Tiêu chuẩn · cách kiểm|Ai|
|-|-|-|
|N1|`qa-three-options`: đủ ảnh, tên, giá, ô chọn, nút mua, link chi tiết; `qa-one-image`: 0 ô chọn; `qa-sold-out`: form "Notify me" thay nút mua; `qa-no-media`: hình thay thế; chưa chọn: khách 0 `.s-featured-product`, editor một câu `editor_empty`|FN|
|N2|`qa-3d`: mở được 3D, YouTube và video tải lên phát được, thu phóng ảnh mở và đóng (`product-model.cjs` ca `open`, thêm `path`)|FN|
|N3|Ba section cùng sản phẩm và hàng thẻ quick view: 0 `id` trùng, `form=` của ô chọn trỏ form trong section mình|FN|
|N4|Trang chủ và trang của sản phẩm khác, HTML đầu và sau đổi biến thể: 0 `sticky-buy`, 0 `shopify-payment-terms` trong section; tên, giá là của sản phẩm đã chọn|FN|
|P1|QH1–QH3: ảnh đầu ở vị trí 1 `high`; 3 `eager`, không `high`; 5 và trang sản phẩm `lazy`; ảnh tải ≤ 1,5 lần số pixel cần|FN|
|P2|CSS min: section ≤ 900 B, `product-info` ≤ 1.000 B (trần ước tính, `css-size.cjs`); ghi số node|CR|
|A1|axe 0 mọi mức; tên sản phẩm là h2, 0 h1 trong section; `data-status` có sẵn từ lúc tải, đúng một mỗi section|AA|
|A2|QC2–QC5: bốn scheme; 320 px và chữ 200 % ở 375: 0 cuộn ngang, 0 chữ cắt; điều khiển ≥ 24×24; focus thấy rõ, không bị header che|AA|
|R1|R chung; schema có `@app`, `custom-liquid` (thay khối app) cách khối trên 24 px như trang sản phẩm|CR|
|R2|HTML máy chủ của `[data-main-product]` ở `qa-three-options`, `qa-sold-out`, `qa-3d`, trước và sau task: 0 khác sau khi chuẩn hóa như đầu file `section-snap.cjs`. FN viết script ở scratchpad|FN|

**Điều phối:** Sửa: bốn file 01b ở §2 · Đọc: `sections/main-product.liquid`, `snippets/image-loading.liquid` · Trang thật: có (số gốc, kiểm) · Chờ: 00, 01a, nguoi-nhan-04a

### Task.03 — đổi biến thể ngoài trang sản phẩm
**Làm:** hai chỗ ở `main-product.js`: `SCOPE = '[data-product-info], .main-product__info'`; bỏ `updateUrl` khi root có `data-keep-url`; sửa chú thích đầu file. **KHÔNG:** sửa loader, `product-form.js`; file JS mới.
**LƯU Ý:** không ghi địa chỉ thì vẫn phải bắn `change` trên ô `id` (app gói định kỳ chờ nó) · `firstRoot` có thể là `featured-product` (J3).

|ID|Tiêu chuẩn · cách kiểm|Ai|
|-|-|-|
|N1|Đổi 3 biến thể ở `/?view=qa-featured-product`: giá, ô chọn, ảnh theo màu, link chi tiết, `id` gửi đi khớp `/products/<h>.js`; `location.href` không đổi, 0 lượt tải trang. Thêm `qa-missing-combo`, `qa-over-250`|FN|
|N2|Ba section cùng sản phẩm: đổi một, hai section kia giữ nguyên HTML. Thêm giỏ từ section 2, rồi từ quick view cùng sản phẩm: đúng biến thể, số lượng trong ngăn giỏ tăng đúng 1 mỗi lần|FN|
|N3|QJ7: bấm trước khi module sẵn, bấm nhanh 3 giá trị (kết quả là lần cuối), request lỗi (nội dung cũ còn, có câu báo)|FN|
|N4|Trang sản phẩm có `featured-product`: đổi ở `main` ghi `?variant=` của `main`; đổi ở `featured-product` không đổi địa chỉ. `main-product-variant-change.cjs` PASS|FN|
|N5|CE2: giả lập editor nạp lại section 3 lần, gỡ rồi thêm: mỗi lần bấm thêm giỏ đúng 1 POST, 0 lỗi console|FN|
|P1|QJ1, QC1: trước khi khách chạm, 0 request `main-product.js`, `product-form.js`; 0 tác vụ > 50 ms của loader và hai file này ở CPU ×4; CLS khi đổi biến thể ≤ 0,01|FN|
|A1|QJ5, QJ6: chọn bằng phím mũi tên, focus ở lại ô vừa chọn; mỗi kết quả (hết hàng, đã thêm, lỗi) đúng một câu ở đúng section; ngăn giỏ mở thì chỉ ngăn giỏ báo|AA|
|R1|R chung|CR|

**Điều phối:** Sửa: `assets/main-product.js` · Đọc: `assets/main-product-loader.js`, `assets/product-form.js` · Trang thật: có (kiểm, sau 01b) · Chờ: 00

### Task.01c — trang sản phẩm dùng `product-info`
**Làm:** `main-product.liquid` gọi snippet (`class: 'main-product__info'`, `heading_tag: 'h1'`), xóa vòng bỏ phần lặp, `data-status` và CSS đã chuyển; `SCOPE` còn `[data-product-info]`. **KHÔNG:** đổi class, setting, thứ tự khối.
**LƯU Ý:** GIỮ class `.main-product__info`: bố cục lưới và 13 script `tools/qa` đọc nó · chụp số gốc TRƯỚC khi sửa.

|ID|Tiêu chuẩn · cách kiểm|Ai|
|-|-|-|
|N1|So như 01b-R2: chỉ thêm class và `data-product-info`. Ở `product.json`, `qa-action-grid`: hộp từng con trực tiếp của `.main-product__info` lệch ≤ 0,5 px|FN|
|N2|`product-blocks-page.cjs behave` ca `frame:twice`, `change:default`, `sticky:default`, `app:app`: 0 FAIL|FN|
|P1|Tổng CSS min `main-product` + `product-info` ≤ `main-product` trước task + 150 B|CR|
|A1|axe trang sản phẩm 0 vi phạm, đúng một h1, kể cả khi có hai khối tiêu đề|AA|
|R1|R chung; Grep `single_parts` chỉ còn ở `product-info`|CR|

**Điều phối:** Sửa: `sections/main-product.liquid`, `assets/main-product.js` · Đọc: `snippets/product-info.liquid` · Trang thật: có · Chờ: 01b, 03

### Task.06 — perf (PA)
`lighthouse-interleave.cjs`, `BLOCK=theme`, 3 vòng × 3 lượt, mobile và desktop, trung vị, base = `/?view=qa-dot3-base`.
|ID|Tiêu chuẩn|
|-|-|
|P1|`blog-posts-3rd`: LCP ≤ base + 0,15 s, Perf ≥ 91, CLS ≤ 0,1|
|P2|`featured-product-3rd`: cùng ngưỡng P1. Trượt: đo lại với `loading: 'lazy'`, báo lead cả hai số|
|P3|Hai bản `-1st`: phần tử LCP không `lazy`; ghi LCP, Perf, byte JS gzip thêm so với base, lúc tải và sau lần chạm đầu|

LCP mobile trang chủ đã 2,8–2,9 s từ trước; AC đo phần THÊM. JS gzip (đo file 2026-12-27, KB): lúc tải loader 1,8, `carousel-slider` 7,2 (≥ 2 media; slideshow đã nạp), `product-model-ar` 1,7 (có 3D); khi chạm `main-product` 3,3, `product-form` 3,7, `product-card` 4,6.
**Điều phối:** Sửa: - · Trang thật: đo · Chờ: 01a, 01b, 01c, 03

### Task.07 — a11y (AA)
**Điều phối:** như 06, trang thật: có.
|ID|Tiêu chuẩn|
|-|-|
|A1|Lighthouse Accessibility 100 và axe 0 mọi mức ở `/?view=qa-blog-posts`, `/?view=qa-featured-product`, mobile và desktop|
|A2|Chỉ bàn phím: chọn biến thể, thêm giỏ, thu phóng, 3D; 0 bẫy focus, focus về nút đã mở; `forced-colors` còn thấy ô đang chọn|
|A3|NVDA hoặc VoiceOver đọc tên, giá, câu báo: CHỜ NGƯỜI|
|N1|Editor thật: thêm hai section từ picker, kéo một khối app thật vào `featured-product`, khối hiện: CHỜ NGƯỜI (fixture không có app thật)|

## 6. AC của kế hoạch → AC task
N3: 01a-N1, N3 · F13, `@app`: 01b-N1, R1 · 3D, video: 01b-N2 · P: 06 · A: 01a, 01b A1, A2, 03-A1, 07 · R: R chung, 01b-R2, 01c-N1.

## 7. File bị ảnh hưởng (ngoài file mới)
|File|Ai đang dùng · rủi ro|Chặn bằng|
|-|-|-|
|`_product-media`, `_product-buy-buttons`|trang sản phẩm · HTML đổi|01b-R2|
|`main-product.js`|trang sản phẩm · mất `?variant=`|03-N4|
|`main-product.liquid`|trang sản phẩm; nguoi-nhan-04a đang sửa · đè code|chờ commit, 01c-N1|
|`reveal-on-scroll`|mọi trang khi bật · một selector|01a-R1|
|Hai locale|mọi luồng · đè khóa|chỉ 01a sửa|

## 8. Câu hỏi mở
1. **[NGƯỜI DÙNG]** Nút ví (Shop Pay…) ở `featured-product`: mặc định TẮT, merchant bật được. Được: không tải script ví. Mất: thêm một bước tới thanh toán. Theme Store không đòi ở đây.
2. **[NGƯỜI DÙNG]** `blog-posts` trên điện thoại: mặc định xếp dọc 1 cột như trang blog. Mất: 6 bài thì trang dài. Cách khác: hàng vuốt ngang (1,3 KB JS).
3. [LEAD] Mặc định: `featured-product` không có thanh mua dính; tiêu đề `blog-posts` là tên blog (kế hoạch §4 không có `heading`).
4. [LEAD] Form "Notify me" gửi xong, nhiều section có cùng hiện kết quả không: CHƯA TRA; FN xem khi làm 01b-N1.

## 9. Lịch sử
- 2026-12-27: bản đầu (task-planner).
- 2026-12-27, lead duyệt G2a. Câu 1, 2 làm theo mặc định, đã báo người dùng, đổi được sau. Câu 3 theo mặc định. Câu 4: FN tra khi làm 01b-N1. 01a, 01b, 03 viết ở nháp trước Task.00; chưa đo thì chưa snapshot. Commit 01a trước 01b.
- 2026-12-27, 01b CSS xong (section 419 B, product-info 781 B; khoảng cách khối lệch 0 px so với trang sản phẩm). Lead: bề rộng cột ảnh lấy mốc là trang sản phẩm (lệch 0 px), không phải `sizes`; `sizes` của `_product-media` dư tối đa khoảng 9 %, có từ trước, để P3. 03 viết xong, đạt trên trang tĩnh (gzip +28 B).
- 2026-12-27, 01a CSS xong: 692 B, axe và tràn ngang đạt trên trang tĩnh.
- 2026-12-27, code-reviewer 01b: 0 P0/P1, 3 P2. Lead nhận P2-1 (câu gợi ý editor trải hết bề ngang), P2-2 (chú thích `_product-media:72`); P2-3 (doc hai khối) làm ở 01c. FN tra: form liên hệ và Notify me cùng `form contact`, nhiều section có cùng báo thành công không; số gốc 01b-R2 phải tính JSON-LD và `product-form` đã đổi.
- 2026-12-27, Task.00-N2: trên trang blog thật, Shopify bỏ qua mọi giá trị `sort_by`, luôn mới nhất trước, nên trang chủ không bị đổi thứ tự; FN vẫn mở `/?sort_by=oldest` một lần khi kiểm 01a-N2.
- 2026-12-27, Task.00-N1 ĐẠT (lead): section thử ở trang chủ, gọi `/products/qa-three-options?section_id=…&option_values=…`, 8/8 biến thể khớp `.js`; `section.settings.product` giữ đúng, `request.page_type` thành `product`. Không cần đường dự phòng. File thử đã xóa.
