# blog-article: task (PRD-32, đợt 1)
Nguồn: `docs/plans/blog-password-gift-card.md` (chốt 2026-12-27) mục 1–5 phần blog, bài viết; F15 mục 7. Không có Figma, spec: hình theo ba ảnh lead giao, giá trị lấy từ token. Lập 2026-12-27. Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-27).
**Ngoài phạm vi:** mật khẩu, thẻ quà tặng, `blog-posts`, F09, F13, F20; danh sách tag; in `article.user.bio`.

## 0. Tóm tắt
**ĐẦY ĐỦ:** có JS (1), sửa snippet dùng chung (2), nhiều trạng thái (3), ảnh LCP (4).
**Rủi ro perf:** (a) LCP: CÓ, ảnh bài nổi bật và ảnh đầu bài viết; (b) JS lúc tải: CÓ, `blog-sort.js`, chỉ trang blog; (c) xê dịch: CÓ, thay danh sách; (d) mọi trang: CÓ, CSS vào bundle chung → perf-auditor ở 06.

|Task|Agent|Đọc|Trang thật|Ngày|Chờ|
|-|-|-|-|-|-|
|00 thử sắp xếp|functional-qa|-|có|0,25|dữ liệu §2|
|01a blog|liquid, css|`image-loading`, `main-page`|kiểm|1|00|
|01b bài viết|liquid, css|`rich-text`, `image-loading`|kiểm|0,75|01a, 01c (commit)|
|01c bình luận|liquid, css|`contact-form`, `safe-rich-text`|kiểm, gửi thật|1|01a (locale)|
|01d F15 sản phẩm|liquid|`main-product.js`|kiểm|0,1|-|
|03 nút sắp xếp|js, css|`collection-facets*.js`, `custom-elements.md`|có|1|00, 01a|
|06 perf, 07 a11y|perf-, a11y-auditor|-|đo|0,5|mọi task|

**Tầng:** 01+02 gộp theo trang (cùng file, ≤ 1 ngày). 04 gộp: đang tải, lỗi vào 03; trạng thái bình luận do máy chủ in, vào 01c. 05 gộp: chỉ có locale `en`, 01a thêm MỌI khóa. Ước tính chưa hiệu chỉnh. Nhánh: `feat/PRD-32-blog-article-t<NN>-<tên>`.

**Việc làm song song được (không trùng file):** 01d với mọi task; viết 01a, 01b, 01c cùng lúc ở nháp (01b, 01c chỉ đọc locale). 03 chờ 01a vì cùng `main-blog`. Trang thật: mỗi lúc một luồng. Commit: 01a → 01c → 01b → 03; 01d lúc nào cũng được.

## 1. Nơi đặt và AC của kế hoạch
|Nơi|Va chạm|AC|
|-|-|-|
|`blog.json`, đứng đầu|LCP, header dính|01a-P1, 03-N2|
|`article.json`, trên `trust-icons`|LCP, form dưới header|01b-P1, 01c-A1|
|Editor, hai section cùng trang|id trùng, hai bộ nút|01a-N2, 01b-N2, 03-N6|

**AC kế hoạch → AC task:** N: 01a-N1, 01b-N1, 01c-N1..N3 · P: 06 · A: 01a-A1, A2, 01b-A1, 01c-A1, 07 · S: 01c-N4 · R: R chung · §2 (không tải trang, cuộn, focus, mạng lỗi, bấm nhanh): 03-N1..N5, A1 · F15: 01b-N3, 01d.

## 2. Dữ liệu thử (lead tạo), cách đo
Tạo bằng `node qa/qa-blog.mjs` (handle J1…J7 = qa-article-seven, six, five, four, three, two, one). Blog `/blogs/qa-journal`, 7 bài J1 (mới nhất) … J7 (cũ nhất), bảy `published_at` khác nhau và khác `created_at`. J2 không ảnh · J3 không trích đoạn · J4 tiêu đề 120 ký tự · J5 bảng 8 cột, iframe, ảnh 2.000 px, 11 bình luận · J6 tag `one`. Trạng thái 0, 1 bài: tạm ẩn bài; bình luận tắt, tự đăng, chờ duyệt: đổi ở cài đặt blog. Xong trả lại, XÓA trước staging.
Fixture: `templates/blog.qa-two.json`, `article.qa-two.json` (hai section), `blog.qa-schemes.json`, `article.qa-schemes.json` (bốn section, scheme 1–4). KHÔNG commit.
**Mặc định khi đo:** theme dev, Chromium, 375 và 1440, sau `settle()`; phiên qua `preview.cjs`. Người kiểm: CR code-reviewer, FN functional-qa, AA a11y-auditor, PA perf-auditor, SE security-engineer. Bằng chứng: lệnh kèm kết quả, số đo hoặc file:dòng.

**R chung (R1 của mỗi task code; CR):** `theme check --path .` 0 error và `validate_theme` sạch; `naming.cjs check <file mới>` FAIL=0; `stylesheet-comments.cjs` 0; theme dev nhận file; diff chỉ gồm file của task; §0.5 luật 1–5 không P1, mỗi file đúng trách nhiệm ở §3; 0 khai báo lặp `base.css` mục 7, 8 hay snippet được render, trừ dòng có lý do; 0 màu, cỡ, khoảng cách viết cứng; setting và khóa locale đúng §3; `preset-dupes.cjs` 0; template không chứa ảnh, link của cửa hàng thử.

## 3. Hợp đồng module
|File|Trách nhiệm · giao diện|
|-|-|
|`snippets/article-card.liquid`|Một thẻ bài. `article`, `heading_tag` (h2), `layout` (`grid`, `featured`), `loading` (`high`, `eager`, `lazy`), `show_date`, `show_author`, `show_excerpt`. Class `sn-article-card`|
|`sections/main-blog.liquid`|Lấy bài, chọn bài nổi bật, phân trang, blog trống|
|`sections/main-article.liquid`|Bài viết, tác giả, Prev/Next, JSON-LD; gọi `article-comments`|
|`snippets/article-comments.liquid`|Danh sách, form, phân trang bình luận. `article`, `blog`, `section_id`|
|`assets/blog-sort.js`|Đổi thứ tự không tải trang|

DOM của `<blog-sort data-section-id data-has-featured>` (không bọc bài nổi bật): hai `a[data-blog-sort-link]` (`aria-current="true"` ở thứ tự đang dùng) · `[data-blog-sort-results]` (lưới và phân trang) · `p[role=status][data-blog-sort-status]` có `data-label-oldest`, `data-label-newest`.

**Setting.** `settings_schema.json` không có setting nào cho blog, bài viết, nên toàn cục không đủ.
|Section · id|Nhãn · mặc định|Merchant đổi khi nào|
|-|-|-|
|blog `show_featured`|Show a featured post · bật|muốn trang chỉ có lưới|
|blog `featured_article`|Featured post · trống; info "Leave empty to feature the newest post."|muốn ghim một bài|
|`show_date` (cả hai)|Show date · bật|bài không theo thời gian|
|`show_author` (cả hai)|Show author · blog tắt, bài viết bật|một người viết, hoặc nhiều|
|blog `show_excerpt`|Show short summary · bật|muốn thẻ gọn như mẫu|
|bài viết `show_navigation`|Show previous and next posts · bật|bài đứng riêng|
|`color_scheme` (cả hai)|khóa có sẵn · scheme-1|màu khác nhau theo section|

`visible_if` không hỗ trợ ô chọn bài (tài liệu Settings). Preset chỉ có `name`.
**Khóa locale (01a thêm hết):** `article_card` (read_more), `main_blog` (sort_label, oldest, newest, sorted_oldest, sorted_newest, empty), `main_article` (previous, next, back_to_blog, navigation_label), `article_comments` (heading số ít/nhiều, none, form_heading, name, email, message, submit, success, success_moderated, error, moderated_note); schema: tên hai section, nhãn trên.

## 4. Chi tiết

### Task.00 — thử trên store
**Làm:** `sections/qa-blog-sort.liquid`, `templates/blog.qa-sort.json` (6 bài mỗi trang, in handle và ngày). Mở `?view=qa-sort`; 404 thì chép khung `blog.json`. **Sửa:** chỉ hai file đó. **Bàn giao:** ghi A hoặc B cùng ba câu trả lời N3 cho lead.
|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T00-N1|Blog trả 200; đủ J1–J7 đúng §2|curl, đối chiếu §2|FN|
|AC-T00-N2|KẾT LUẬN **A** khi `?sort_by=oldest` cho trang 1 = J7…J2, trang 2 = J1, và cùng URL thêm `section_id` cho cùng thứ tự; sai bất kỳ ý nào: **B**. Không có kết luận thứ ba|curl 4 URL, chép thứ tự handle|FN|
|AC-T00-N3|Trả lời có/không: (a) `paginate.next.url` giữ `sort_by`; (b) ở `oldest`, `blogs[blog.handle].articles.first` là J1; (c) `/tagged/<tag không có>` trả 200|curl|FN|
|AC-T00-R1|`git status` không thêm file theme nào ngoài hai fixture|git status|CR|

P, A: không áp dụng, khách không thấy. **Rẽ B:** DỪNG Task.03, lead gọi task-planner sửa AC 03 trước khi viết. Khác A: Oldest ẩn khi tắt JS; trang k của Oldest = trang N−k+1 đảo lại, phân trang phải đổi theo; mở link `?sort_by=oldest` thì JS thay danh sách sau khi tải (thêm AC CLS lúc tải).

### Task.01a — trang blog
**Làm:** H1 `blog.title`; bài nổi bật (từ 48em ảnh trái, chữ phải; dưới đó xếp dọc); hàng Oldest / Newest là hai link thật; lưới 1 cột, từ 48em 3 cột; `pagination`; câu blog trống. **KHÔNG:** JS, `<blog-sort>` (của 03).
**Sửa:** `snippets/article-card.liquid`, `sections/main-blog.liquid`, `templates/blog.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/blog-password-gift-card.md`, `docs/tasks/blog-article.md`.
**LƯU Ý**
1. Bài nổi bật chỉ ở trang 1, không ở `/tagged/`. Bài đã chọn bị ẩn hoặc xóa: setting rỗng, lấy bài mới nhất. Ở `oldest`, `blog.articles.first` là bài CŨ nhất: dùng cách T00-N3b; không được thì `paginate.pages == 1` lấy bài cuối, còn lại không in.
2. Bản trong lưới của bài nổi bật: in kèm `hidden` và `data-blog-sort-featured-copy`, không bỏ hẳn. Từ trang 2 bấm Oldest thì trang không có bài nổi bật, bỏ hẳn sẽ mất một bài; 03 gỡ `hidden`.
3. `href="?sort_by=oldest"` tương đối: giữ đường dẫn tag, bỏ `page`; có `template.suffix` thì thêm `view`. Tài liệu không ghi cách đọc thứ tự: so `published_at` bài đầu và cuối để đặt `aria-current`.
4. Mỗi thẻ MỘT link, nằm ở tiêu đề, `::after` phủ cả thẻ; "Read more" là chữ `aria-hidden`.
5. `excerpt_or_content` trả cả bài khi thiếu trích đoạn: `strip_html` rồi cắt từ. Ngày: `published_at`, định dạng `date` có sẵn của Shopify.
6. Ảnh nổi bật dọc, ảnh nguồn có thể ngang: `sizes` tính theo pixel sau khi cắt (C11). Lưới dùng `minmax(0, 1fr)` (C10).

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01a-N1|HTML có `blog.title`; qua hai trang đủ 7 bài, mỗi bài có tiêu đề nguyên văn, link = `article.url`, ảnh (trừ J2), trích đoạn; grep `article.content`, `created_at` ra 0|curl; grep|FN|
|AC-T01a-N2|0 bài: câu báo, 0 hàng sắp xếp, 0 phân trang. 1 bài: chỉ bài nổi bật, 0 câu báo trống, 0 hàng sắp xếp. 7 bài: 2 trang. J2: 0 khung ảnh trống. J3: chữ ≤ 30 từ. `qa-two`: 0 id trùng|ẩn bài; DOM|FN|
|AC-T01a-N3|Trang 1: bài nổi bật không HIỆN lần hai trong lưới. Trang 2, `/tagged/one`: 0 bài nổi bật. Chọn J4: J4 nổi bật; ẩn J4: về J1. Tắt `show_featured`: J1 hiện trong lưới|sửa fixture, DOM|FN|
|AC-T01a-P1|Đúng MỘT `fetchpriority="high"` trong `main`: ảnh nổi bật, không có thì ảnh đầu tiên trong 3 thẻ đầu; ảnh đó không lazy; thẻ từ hàng 2 lazy (QH1); mọi ảnh có `width`, `height`; ảnh tải bằng 1–1,5 lần pixel cần ở 375 (DPR 2, 3) và 1440 (QH2)|HTML máy chủ; `currentSrc`|FN|
|AC-T01a-P2|CSS minified: `article-card` ≤ 1,0 KB, `main-blog` ≤ 1,3 KB (trần ước tính, chốt sau lần đo đầu); 0 `<script>`|`css-size.cjs`|CR|
|AC-T01a-A1|axe 0 mọi mức; 1 H1, heading không nhảy cấp; mỗi thẻ 1 link, tên = tiêu đề bài; 320 px và chữ 200 % ở 375: 0 cuộn ngang, 0 chữ bị cắt, gồm J4; vùng chạm ≥ 24×24|`gate.cjs /blogs/qa-journal main`; cây AX|AA|
|AC-T01a-A2|Scheme 1–4: chữ ≥ 4,5:1 (chữ lớn 3:1), gạch chân thứ tự đang dùng và vòng focus ≥ 3:1; thứ tự đang dùng không chỉ khác màu|`?view=qa-schemes`, computed|AA|
|AC-T01a-R1|R chung|§2|CR|

**Bàn giao:** DOM §3 (chưa có `<blog-sort>`), khóa locale.

### Task.01b — trang bài viết
**Làm:** H1 và ngày ở giữa; ảnh tràn ngang; nội dung cột hẹp qua `rich-text` lớp `sn-rich-text--large`; tác giả kèm ảnh; hàng Prev, lưới (`grid-4`, về blog), Next; gọi `article-comments`; JSON-LD. `article.json`: `main-article` rồi `trust-icons` (3 mục, chữ mẫu hướng dẫn, không cam kết thay cửa hàng). **KHÔNG:** sửa `rich-text`, `trust-icons`, `social-meta`.
**Sửa:** `sections/main-article.liquid`, `templates/article.json`.
**LƯU Ý**
1. Prev = `blog.previous_article` (bài MỚI hơn), Next = `blog.next_article` (bài CŨ hơn), khớp video. Hết bài thì không in, lưới vẫn ở giữa.
2. Điện thoại chỉ hiện chữ Prev/Next: tên link vẫn phải có tiêu đề bài (ẩn bằng `visually-hidden`).
3. `article.user` có thể rỗng: dùng `article.author`, icon `account`.
4. JSON-LD: `{{ article | structured_data }}` trong `script` kiểu `application/ld+json`. N3 đo ở template mặc định, không tính `qa-two`.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01b-N1|Có tiêu đề nguyên văn, ngày = `published_at` của J5 (khác `created_at`), nội dung đủ (bảng, iframe, ảnh), tên tác giả; tắt từng setting thì phần đó 0 phần tử|curl, DOM|FN|
|AC-T01b-N2|J1: 0 Prev, Next = J2. J4: Prev = J3, Next = J5. J7: 0 Next. Cả ba: link lưới = `blog.url`. J2: 0 khung ảnh. `qa-two`: 0 id trùng|DOM|FN|
|AC-T01b-N3|Đúng 1 `ld+json` trong `main`; `JSON.parse` được; `@type` Article; tiêu đề khớp J4|curl, node|FN|
|AC-T01b-P1|Ảnh đầu bài: `eager`, `high`, là ảnh `high` duy nhất trong `main`; ảnh trong nội dung lazy; có `width`, `height`; đạt QH2 như T01a-P1|HTML; `currentSrc`|FN|
|AC-T01b-P2|CSS ≤ 1,6 KB minified (trần ước tính); 0 file JS|`css-size.cjs`|CR|
|AC-T01b-A1|J4, J5: axe 0 mọi mức; 1 H1 (không tính `h1` merchant gõ); tên Prev, Next có tiêu đề bài; 320 px, chữ 200 % ở 375: 0 cuộn ngang trang; vùng chạm ≥ 24×24; scheme 1–4 chữ ≥ 4,5:1, icon ≥ 3:1. Không tính bên trong iframe|`gate.cjs`; `?view=qa-schemes`|AA|
|AC-T01b-R1|R chung|§2|CR|

### Task.01c — bình luận
**Thao tác:** gửi trống, sai email, đúng; sang trang 2: N1–N3. Form không cần JS.
**Làm:** theo cách của `sections/contact-form.liquid` (câu trạng thái, giữ chữ đã nhập, `aria-invalid`), 10 bình luận mỗi trang, thứ tự của Shopify. `pagination`: thêm tham số tùy chọn `anchor`, nối `#…` vào link.
**Sửa:** `snippets/article-comments.liquid`, `snippets/pagination.liquid`.
**LƯU Ý**
1. `comment.content` là HTML do người lạ viết: qua `safe-rich-text`; `comment.author`, `form.author`, `form.email`, `form.body` qua `escape`. Không in `comment.email` (lộ email khách).
2. Không có `anchor` thì bấm trang 2 của bình luận bị đưa về đầu bài.
3. `blog.moderated?` quyết câu thành công: "chờ duyệt" hay "đã đăng". Địa chỉ sau khi gửi: tài liệu không ghi, đo rồi báo lead.
4. Màu lỗi: chữ theo scheme kèm viền dày, không `--stf-status-danger` (scheme 3 chỉ 1,57:1).
5. Gửi qua `127.0.0.1` bị captcha chặn: gửi thật dùng tên miền myshopify, tối đa một lần mỗi ca.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01c-N1|Blog tắt bình luận: 0 phần tử. 0 bình luận: câu báo và form. J5: 11 bình luận qua 2 trang, mỗi cái một lần, có tên, ngày, nội dung; link trang 2 đưa tới đầu vùng bình luận|đổi cài đặt; DOM|FN|
|AC-T01c-N2|Gửi thiếu tên, sai email (đặt `novalidate` để máy chủ trả lỗi): mọi câu trong `form.errors` hiện ra, ba ô giữ chữ đã nhập, 0 bình luận mới|gửi thật; gặp captcha: CHƯA KIỂM, người dùng gửi tay|FN|
|AC-T01c-N3|Tự đăng: câu "đã đăng", bình luận hiện sau khi tải lại. Chờ duyệt: câu "chờ duyệt", bình luận chưa hiện|như N2, một POST mỗi ca|FN|
|AC-T01c-N4|Tên và nội dung `"><img src=x onerror=alert(1)>`, `<script>`, `<a href="javascript:…">`, ở danh sách và ở ô sau lỗi: 0 phần tử lạ, 0 thuộc tính `on*`, 0 link `javascript:`, 0 hộp thoại; 0 email khách trong HTML|đọc nguồn → đích, thử trên J5|SE|
|AC-T01c-P1|CSS ≤ 1,6 KB minified (trần ước tính); 0 JS; CLS lúc tải của vùng ≤ 0,01|`css-size.cjs`; đọc markup|CR|
|AC-T01c-A1|Ba trạng thái (thường, lỗi, thành công): axe 0 mọi mức; nhãn luôn hiện; `autocomplete` name, email; ô lỗi có `aria-invalid`, `aria-describedby`; sau khi gửi, focus ở câu trạng thái hoặc form, không bị header che; viền ô ≥ 3:1, chữ ≥ 4,5:1 ở scheme 1–4|axe, Tab, computed|AA|
|AC-T01c-R1|R chung|§2|CR|
|AC-T01c-R2|HTML phân trang của `main-collection`, `main-list-collections` 0 byte khác trước khi sửa|so HTML trước/sau|CR|

### Task.01d — F15 trang sản phẩm
**Làm:** một `ld+json` với `{{ product | structured_data }}` ở cuối `sections/main-product.liquid`, NGOÀI `[data-main-product]` để JS không đụng khi đổi biến thể. **Sửa:** `sections/main-product.liquid`. A: không áp dụng, không có gì hiển thị.
|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01d-N1|Sản phẩm một biến thể và nhiều biến thể: 1 script, `JSON.parse` được, `@type` Product hoặc ProductGroup, tên và giá khớp trang|curl, node|FN|
|AC-T01d-N2|Đổi biến thể 2 lần, mở xem nhanh ở collection: 0 lỗi console, vẫn ≤ 1 `ld+json` sản phẩm trong trang|Playwright|FN|
|AC-T01d-P1|Sản phẩm nhiều biến thể nhất: HTML tăng ≤ 5 KB gzip (đề xuất); hơn thì báo lead|curl hai bản, gzip|CR|
|AC-T01d-R1|R chung; diff chỉ thêm khối script|§2|CR|

### Task.03 — nút Oldest / Newest (AC cho cách A)
**Thao tác:** bấm, Enter, bấm lại nút đang chọn, bấm nhanh hai nút, mở tab mới, Back/Forward, tải lại, bấm bài khi đang chờ. Bấm trước khi JS gắn: đi link thường, chấp nhận.
**Làm:** bọc hàng nút và danh sách bằng `<blog-sort>`; JS lấy `link.href` kèm `section_id`, thay nội dung `[data-blog-sort-results]`, `pushState`, báo vùng live; `aria-busy` và CSS đang tải. `type="module"`, chỉ in khi có hàng nút.
**Sửa:** `assets/blog-sort.js`, `sections/main-blog.liquid`.
**LƯU Ý**
1. Học từ `collection-facets-update.js`, KHÔNG import (chỉ xuất `attach`), KHÔNG chép nguyên: `parse` (bỏ `section_id` khỏi link phân trang), `download` thử lại một lần, `request` (`AbortController`, hạn 10 giây), giữ chiều cao, báo live sau 100 ms. Không cần: form lọc, chip, giá.
2. Khách bấm bài khi đang chờ: Safari, Firefox hủy `fetch` ngay, `catch` không được kéo khách về (J8).
3. Danh sách mới ngắn hơn làm trình duyệt kéo `scrollY`: giữ `min-height` tới thao tác kế.
4. Trang không có `data-has-featured`: gỡ `hidden` ở `[data-blog-sort-featured-copy]`.
5. Dời phần tử khi đang chờ thì gọi lại (J9). `popstate` do `#` không tính.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T03-N1|Từ trang 1 và trang 2, bấm rồi Enter: 0 lượt tải trang; URL = `href` của link; bài hiện và phân trang giống trang máy chủ cùng URL (không tính bài nổi bật); node bài nổi bật không đổi; từ trang 2 không mất bài nào|đếm request `document`; so handle|FN|
|AC-T03-N2|`scrollY` trước bấm và sau khi vẽ xong: lệch 0 px, kể cả khi danh sách mới ngắn hơn và nút ở sát đáy màn hình; 375, 1440|Playwright, bấm theo tọa độ|FN|
|AC-T03-N3|Oldest → Newest → Oldest trong 300 ms, trả lời đầu về SAU CÙNG: danh sách, URL, `aria-current` đều là Oldest. Bấm nút đang chọn: 0 request, 0 mục lịch sử|`page.route` làm chậm|FN|
|AC-T03-N4|Trả lời 500, mất mạng, quá 10 giây: trang tải theo `href` của link. Bấm bài khi đang chờ: tới bài đó. Chromium, Firefox, WebKit|`page.route`|FN|
|AC-T03-N5|Back, Forward, tải lại, mở link ở tab mới, vào bài rồi Back: danh sách và `aria-current` khớp URL. Tắt JS hoặc chặn file: hai link cho đúng thứ tự. Ctrl+bấm: tab mới, trang cũ không đổi|Playwright|FN|
|AC-T03-N6|CE2, CE3 (gồm lúc đang chờ), CE4: mỗi lần bấm đúng 1 request; `qa-two`: bấm ở section 1, danh sách của section 2 không đổi|giả lập editor|FN|
|AC-T03-P1|`layout-shift` của phần tử NGOÀI `[data-blog-sort-results]` khi đổi thứ tự ≤ 0,01, tính cả `hadRecentInput` (QJ3); 0 tác vụ > 50 ms do file này lúc tải; bấm tới khung kế ≤ 200 ms, CPU ×4 (QJ1, QJ2); ghi byte gzip; CSS thêm ≤ 0,3 KB|trace, `js-size.cjs`|FN|
|AC-T03-A1|Sau khi vẽ, `document.activeElement` = nút vừa bấm; khách đã Tab đi thì không bị kéo về (A4). Vùng live đổi chữ đúng MỘT lần cho lần bấm cuối; axe 0 khi đang tải và sau khi xong; reduced motion: 0 chuyển động|`MutationObserver`, Tab, ba trình duyệt|AA|
|AC-T03-R1|R chung. `blog-sort.js`: có guard `get`, mọi listener có `signal`, dọn ở `disconnectedCallback`, 0 `innerHTML`, 0 style thời lượng, chọn bằng `data-*`|đọc file|CR|

### Task.06, 07 — mốc hai trang (không sửa file)
|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T06-P1|Blog trang 1 và J5, mobile và desktop, trung vị 5 lượt: Perf ≥ 91, LCP ≤ 2,5 s (mong muốn < 2,0), CLS ≤ 0,1; ghi phần tử LCP|`lighthouse-store-cookie.mjs`, `BLOCK=theme`, proxy 9242|PA|
|AC-T06-P2|Trang chủ, collection, sản phẩm không kém bản trước đợt này quá nhiễu đo (Q0); ghi tổng byte bundle CSS trước/sau|đo hai bản, cùng cách|PA|
|AC-T06-P3|Blog, J5: ≤ 2 resource hint của theme, 0 request chặn hiển thị mới so với trang chủ|HTML, tab mạng|PA|
|AC-T07-A1|Blog, J5: Lighthouse A11y 100, axe 0 mọi mức cả trang|Lighthouse, axe|AA|
|AC-T07-A2|Blog, J5: Tab hết trang, 0 bẫy, thứ tự = thứ tự nhìn; `forced-colors`: focus, viền ô, thứ tự đang dùng còn thấy|Tab, ảnh|AA|
|AC-T07-A3|CHỜ NGƯỜI: NVDA, VoiceOver đọc thẻ bài, đổi thứ tự, lỗi bình luận; editor thật chọn bài nổi bật|người dùng|người dùng|

**Mỗi task xong khi** mọi AC ĐẠT kèm bằng chứng (CHỜ NGƯỜI đã được xác nhận) và DoD tầng đạt (CLAUDE §9). Tối đa 2 AC mỗi lượt trang thật.

## 5. Câu hỏi mở (lead trả lời; không trả lời thì theo mặc định)
1. Số bài mỗi trang: kế hoạch không ghi. Mặc định **6 cố định**, không setting.
2. Tham số `anchor` cho `pagination.liquid`, ngoài bảng file của kế hoạch. Mặc định **làm**; không làm thì bỏ T01c-R2 và ý "link trang 2" của N1.
3. `.gitignore` chưa bỏ qua `templates/blog.qa*.json`, `templates/article.qa*.json`. Mặc định **lead thêm** trước Task.00.
4. Tạm ẩn bài, đổi chế độ bình luận, tạo 11 bình luận trên QA Journal: có trong phép đã cho không? Mặc định **có**.
5. Phần giống nhau giữa `blog-sort.js` và `collection-facets-update.js` (~30 dòng). Mặc định **ghi `refactor-backlog`**, tách ở đợt refactor.
6. `trust-icons` trên điện thoại xếp dọc, video thì vuốt ngang. Mặc định **giữ** (đã chốt ở PRD-31).

## Lịch sử
- 2026-12-27: lập lần đầu.
- 2026-12-27, lead: câu 1, 2, 5, 6 theo mặc định; câu 3 đã làm; câu 4 người dùng "Đồng ý" (bình luận thử, đổi chế độ bình luận, tạm ẩn bài; chỉ blog QA Journal). Chấp nhận file 22 KB vì gộp hai trang.
- 2026-12-27 15:0x, lead: BỎ `trust-icons` khỏi `article.json` vì `sections/footer-group.json` đã in dải này ở mọi trang (video cũng vậy). Câu hỏi cho security-engineer: link trong bình luận có cần `rel=nofollow ugc`, bình luận rất dài chạm giới hạn vòng lặp của `safe-rich-text`.
- 2026-12-27, code-reviewer 01a: 0 P0/P1, 5 P2. Lead: P2-1 bài nổi bật chỉ nhận khi thuộc blog đang xem; P2-3, P2-4 sửa; P2-2 chốt sau T00; P2-5 giữ, ghi nợ. Sửa chung một lượt sau T00.
- 2026-12-27, security-engineer (đọc code, 39/39 mẫu ngoài Shopify): 0 P0/P1, 3 P2. Lead nhận cả ba: (a) link trong bình luận thêm `rel="nofollow ugc noopener"`, chỉ ở `article-comments.liquid`; (b) bình luận quá 200 dấu `<` thì in `strip_html | escape`; (c) `gift_card.liquid` thêm `noindex, nofollow`. AC-T01c-N4 đọc là: 0 email của NGƯỜI KHÁC trong HTML (điền sẵn email của chính khách đăng nhập thì được). Còn: gửi thật, `&` không thành `&amp;amp;`.
- 2026-12-27, lead: trần CSS `main-article` và `article-comments` (ước tính, chốt sau lần đo đầu) đặt lại 2,4 KB mỗi file; số đo 2.302 và 1.986 B, chủ yếu do tên lớp dài và đủ trạng thái a11y. `nav` trùng tên khi hai section cùng trang: chỉ ở fixture, ghi nợ.
- 2026-12-27, liquid-builder sửa xong P2 (rel link bình luận, trần 200 dấu `<`, bài nổi bật đúng blog, trích đoạn, chú thích): 39/39 mẫu, theme check 0 error, validate VALID. Còn trên trang thật: dạng `article.handle` của bài chọn khác blog.
- 2026-12-27, code-reviewer 01b, 01c CSS: 0 P0/P1, 4 P2, lead nhận cả bốn. Ba P2 CSS giao css-builder. P2-4: thêm `info` cho setting `show_navigation` của `main_article`: "Includes the link back to the blog." (liquid-builder, chung lượt noindex trang thẻ).
- 2026-12-27, css-builder sửa ba P2 và một lỗi thật: 320 px chữ 200 %, hàng Prev/Next cuộn ngang 12 px; nay 0. main-article 2.324 B, article-comments 1.957 B.
