# blog-article: task (PRD-32, đợt 1)
Nguồn: `docs/plans/blog-password-gift-card.md` (chốt 2026-12-27) mục 1–5 phần blog, bài viết; F15 mục 7. Không Figma, spec: hình theo ảnh lead giao, giá trị từ token. Trạng thái: ĐÃ DUYỆT G2a (lead 2026-12-27); Task.03 viết lại, lead duyệt cùng ngày.
**Ngoài phạm vi:** mật khẩu, thẻ quà tặng, `blog-posts`, F09, F13, F20, danh sách tag, `article.user.bio`.

## 0. Tóm tắt
**ĐẦY ĐỦ:** có JS (1), sửa snippet dùng chung (2), nhiều trạng thái (3), ảnh LCP (4).
**Rủi ro perf:** (a) LCP: CÓ, ảnh bài nổi bật và ảnh đầu bài viết; (b) JS lúc tải: CÓ, `blog-filter.js`, chỉ trang blog; (c) xê dịch: CÓ, thay danh sách; (d) mọi trang: CÓ, CSS vào bundle chung → perf-auditor ở 06.

|Task|Agent|Đọc|Trang thật|Ngày|Chờ|
|-|-|-|-|-|-|
|00 thử store|lead|-|xong: **B**|-|-|
|01a blog|liquid, css|`image-loading`, `main-page`|kiểm|1|00|
|01b bài viết|liquid, css|`rich-text`, `image-loading`|kiểm|0,75|01a, 01c (commit)|
|01c bình luận|liquid, css|`contact-form`, `safe-rich-text`|kiểm, gửi thật|1|01a (locale)|
|01d F15 sản phẩm|liquid|`main-product.js`|kiểm|0,1|-|
|03a lọc: khung|liquid, css|`button`, `pagination`|có|0,5|01a|
|03b lọc: JS|js|`collection-facets-update.js`, `custom-elements.md`|có|1|03a|
|06 perf, 07 a11y|perf-, a11y-auditor|-|đo|0,5|mọi task|

**Tầng:** 01+02 gộp theo trang. 04 nằm trong 03, 01c. 05: chỉ `en`. Ước tính chưa hiệu chỉnh. Nhánh: `feat/PRD-32-blog-article-t<NN>-<tên>`. Commit: 01a → 01c → 01b → 03; 03 = 03a + 03b một commit; 01d lúc nào cũng được.

## 1. Nơi đặt và AC của kế hoạch
|Nơi|Va chạm|AC|
|-|-|-|
|`blog.json`, đứng đầu|LCP, header dính|01a-P1, 03b-P1, A1|
|`article.json`, trên `trust-icons`|LCP, form dưới header|01b-P1, 01c-A1|
|Editor, hai section cùng trang|id trùng, hai bộ nút|01a-N2, 01b-N2, 03b-N7|

**AC kế hoạch → task:** N: 01a-N1, 01b-N1, 01c-N1..N3 · P: 06 · A: 01a-A1, A2, 01b-A1, 01c-A1, 07 · S: 01c-N4 · R: R chung · F15: 01b-N3, 01d.

## 2. Dữ liệu thử (lead tạo), cách đo
`node qa/qa-blog.mjs`; `/blogs/qa-journal`, J1 (mới nhất) … J7 = qa-article-seven … one, `published_at` khác nhau và khác `created_at`. J2 không ảnh · J3 không trích đoạn · J4 tiêu đề 120 ký tự · J5 bảng 8 cột, iframe, ảnh 2.000 px, 11 bình luận · J6 tag `one`. Trạng thái 0, 1 bài: tạm ẩn bài; bình luận tắt, tự đăng, chờ duyệt: đổi ở cài đặt blog. Xong trả lại, XÓA trước staging.
**Cho Task.03:** ngày đăng hiện tại (2026-11-01…24) đều quá 30 ngày. Lead đổi `publishDate` thành lúc chạy trừ (ngày) J1 2 · J2 8 · J3 20 · J4 29,5 · J5 30,5 · J6 100 · J7 200, chạy `create` lại; **hạn:** kiểm trong 11 giờ sau đó. N = 30: mới J1–J4; N = 5: mới J1; N = 365: tất cả mới. Mọi bài có tag `qa-test`, J6 thêm `one`.
Fixture `templates/blog.qa-n5`, `.qa-n365` (đặt `new_post_days`), `{blog,article}.qa-two` (hai section), `.qa-schemes` (scheme 1–4), đuôi `.json`: KHÔNG commit.
**Mặc định khi đo:** theme dev, Chromium, 375 và 1440, sau `settle()`; phiên qua `preview.cjs`. Người kiểm: CR code-reviewer, FN functional-qa, AA a11y-auditor, PA perf-auditor, SE security-engineer. Bằng chứng: lệnh kèm kết quả, số đo hoặc file:dòng.

**R chung (R1 của mỗi task code; CR):** `theme check --path .` 0 error và `validate_theme` sạch; `naming.cjs check <file mới>` FAIL=0; `stylesheet-comments.cjs` 0; theme dev nhận file; diff chỉ gồm file của task; §0.5 luật 1–5 không P1, mỗi file đúng trách nhiệm ở §3; 0 khai báo lặp `base.css` mục 7, 8 hay snippet được render, trừ dòng có lý do; 0 màu, cỡ, khoảng cách viết cứng; setting và khóa locale đúng §3; `preset-dupes.cjs` 0; template không chứa ảnh, link của cửa hàng thử.

## 3. Hợp đồng module
|File|Trách nhiệm · giao diện|
|-|-|
|`snippets/article-card.liquid`|`article`, `heading_tag` (h2), `layout` (`grid`, `featured`), `loading` (`high`, `eager`, `lazy`), `show_date`, `show_author`, `show_excerpt`. Class `sn-article-card`|
|`sections/main-blog.liquid`|Lấy bài, bài nổi bật, phân trang, blog trống|
|`sections/main-article.liquid`|Bài viết, tác giả, Prev/Next, JSON-LD|
|`snippets/article-comments.liquid`|`article`, `blog`, `section_id`|
|`assets/blog-filter.js`|Lọc theo tuổi bài, View more, khôi phục khi Back. DOM: Task.03|

**Setting.** `settings_schema.json` không có setting nào cho blog, bài viết, nên toàn cục không đủ.
|Section · id|Nhãn · mặc định|Merchant đổi khi nào|
|-|-|-|
|blog `show_featured`|Show a featured post · bật|muốn trang chỉ có lưới|
|blog `featured_article`|Featured post · trống; info "Leave empty to feature the newest post."|muốn ghim một bài|
|`show_date` (cả hai)|Show date · bật|bài không theo thời gian|
|`show_author` (cả hai)|Show author · blog tắt, bài viết bật|một người viết, hoặc nhiều|
|blog `show_excerpt`|Show short summary · bật|muốn thẻ gọn như mẫu|
|blog `new_post_days`|Days a post counts as new · 30|blog đăng thưa hay dày; không setting toàn cục nào về tuổi bài|
|bài viết `show_navigation`|Show previous and next posts · bật|bài đứng riêng|
|`color_scheme` (cả hai)|khóa có sẵn · scheme-1|màu khác nhau theo section|

Preset chỉ có `name`.
**Khóa locale (01a thêm hết):** `article_card` (read_more), `main_blog` (oldest, newest, empty; khóa của nút lọc: Task.03a), `main_article` (previous, next, back_to_blog, navigation_label), `article_comments` (heading số ít/nhiều, none, form_heading, name, email, message, submit, success, success_moderated, error, moderated_note); schema: tên hai section, nhãn trên.

## 4. Chi tiết

### Task.00 — thử trên store: XONG, kết luận **B**
Lead đo 2026-12-27: `sort_by` không đổi thứ tự (luôn mới nhất trước); `paginate.next.url`, `parts` giữ tham số.

### Task.01a — trang blog
**Làm:** H1; bài nổi bật (từ 48em ảnh trái, chữ phải); hàng Oldest / Newest (link tạm, 03a thay bằng nút); lưới 1 cột, từ 48em 3 cột; `pagination`; câu blog trống. **KHÔNG:** JS, `<blog-filter>`.
**Sửa:** `snippets/article-card.liquid`, `sections/main-blog.liquid`, `templates/blog.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/blog-password-gift-card.md`, `docs/tasks/blog-article.md`.
**LƯU Ý**
1. Bài nổi bật chỉ ở trang 1, không ở `/tagged/`; bài chọn bị ẩn thì lấy bài đầu trang 1. Bản trong lưới in kèm `hidden` (nút lọc gỡ khi lọc).
2. Mỗi thẻ MỘT link ở tiêu đề, `::after` phủ cả thẻ; "Read more" là `aria-hidden`.
3. `excerpt_or_content` trả cả bài khi thiếu trích đoạn: `strip_html` rồi cắt từ. Ngày: `published_at`.
4. `sizes` ảnh nổi bật tính theo pixel sau khi cắt (C11); lưới `minmax(0, 1fr)` (C10).

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01a-N1|HTML có `blog.title`; qua hai trang đủ 7 bài, mỗi bài có tiêu đề nguyên văn, link = `article.url`, ảnh (trừ J2), trích đoạn; grep `article.content`, `created_at` ra 0|curl; grep|FN|
|AC-T01a-N2|0 bài: câu báo, 0 hàng nút lọc, 0 phân trang. 1 bài: chỉ bài nổi bật, 0 câu báo trống, 0 hàng nút lọc. 7 bài: 2 trang. J2: 0 khung ảnh trống. J3: chữ ≤ 30 từ. `qa-two`: 0 id trùng|ẩn bài; DOM|FN|
|AC-T01a-N3|Trang 1: bài nổi bật không HIỆN lần hai trong lưới. Trang 2, `/tagged/one`: 0 bài nổi bật. Chọn J4: J4 nổi bật; ẩn J4: về J1. Tắt `show_featured`: J1 hiện trong lưới|sửa fixture, DOM|FN|
|AC-T01a-P1|Đúng MỘT `fetchpriority="high"` trong `main`: ảnh nổi bật, không có thì ảnh đầu tiên trong 3 thẻ đầu; ảnh đó không lazy; thẻ từ hàng 2 lazy (QH1); mọi ảnh có `width`, `height`; ảnh tải bằng 1–1,5 lần pixel cần ở 375 (DPR 2, 3) và 1440 (QH2)|HTML máy chủ; `currentSrc`|FN|
|AC-T01a-P2|CSS minified: `article-card` ≤ 1,0 KB, `main-blog` ≤ 1,3 KB (trần ước tính, chốt sau lần đo đầu); 0 `<script>`|`css-size.cjs`|CR|
|AC-T01a-A1|axe 0 mọi mức; 1 H1, heading không nhảy cấp; mỗi thẻ 1 link, tên = tiêu đề bài; 320 px và chữ 200 % ở 375: 0 cuộn ngang, 0 chữ bị cắt, gồm J4; vùng chạm ≥ 24×24|`gate.cjs /blogs/qa-journal main`; cây AX|AA|
|AC-T01a-A2|Scheme 1–4: chữ ≥ 4,5:1 (chữ lớn 3:1), vòng focus ≥ 3:1 (hàng nút lọc: AC-T03a-A1)|`?view=qa-schemes`, computed|AA|
|AC-T01a-R1|R chung|§2|CR|

**Bàn giao:** khóa locale.

### Task.01b — trang bài viết
**Làm:** H1, ngày; ảnh tràn ngang; nội dung qua `rich-text` lớp `sn-rich-text--large`; tác giả; hàng Prev, lưới (về blog), Next; `article-comments`; JSON-LD. `article.json`: chỉ `main-article` (`trust-icons` đã bỏ). **KHÔNG:** sửa `rich-text`, `social-meta`.
**Sửa:** `sections/main-article.liquid`, `templates/article.json`.
**LƯU Ý**
1. Prev = bài MỚI hơn, Next = bài CŨ hơn. Tài liệu Shopify ghi previous = mới hơn nhưng đo trên cửa hàng 2026-12-27 trả NGƯỢC: gán theo so sánh `published_at`, không theo tên biến. Hết bài thì không in, lưới vẫn ở giữa.
2. Điện thoại chỉ hiện Prev/Next: tên link vẫn có tiêu đề bài (`visually-hidden`).
3. `article.user` rỗng: dùng `article.author`, icon `account`.
4. JSON-LD TỰ VIẾT (người dùng "Đồng ý" 2026-12-27), thay `structured_data` vì filter in `datePublished` là lúc tạo bài. Mọi giá trị qua `| json`; N3 đo ở template mặc định.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01b-N1|Có tiêu đề nguyên văn, ngày = `published_at` của J5 (khác `created_at`), nội dung đủ (bảng, iframe, ảnh), tên tác giả; tắt từng setting thì phần đó 0 phần tử|curl, DOM|FN|
|AC-T01b-N2|J1: 0 Prev, Next = J2. J4: Prev = J3, Next = J5. J7: 0 Next. Cả ba: link lưới = `blog.url`. J2: 0 khung ảnh. `qa-two`: 0 id trùng|DOM|FN|
|AC-T01b-N3|Đúng 1 `ld+json` trong `main`; `JSON.parse` được; `@type` Article; tiêu đề khớp J4; `datePublished` = `published_at` (ISO 8601 có múi giờ), `dateModified` không sớm hơn nó; `author`, `publisher`, `mainEntityOfPage` đúng; J2 không có khóa `image`; J6 và tiêu đề chứa `</script>` không phá script|curl, node|FN|
|AC-T01b-P1|Ảnh đầu bài: `eager`, `high`, là ảnh `high` duy nhất trong `main`; ảnh trong nội dung lazy; có `width`, `height`; đạt QH2 như T01a-P1|HTML; `currentSrc`|FN|
|AC-T01b-P2|CSS ≤ 2,4 KB minified (trần ước tính); 0 file JS|`css-size.cjs`|CR|
|AC-T01b-A1|J4, J5: axe 0 mọi mức; 1 H1 (không tính `h1` merchant gõ); tên Prev, Next có tiêu đề bài; 320 px, chữ 200 % ở 375: 0 cuộn ngang trang; vùng chạm ≥ 24×24; scheme 1–4 chữ ≥ 4,5:1, icon ≥ 3:1. Không tính bên trong iframe|`gate.cjs`; `?view=qa-schemes`|AA|
|AC-T01b-R1|R chung|§2|CR|

### Task.01c — bình luận
**Làm:** form không cần JS, theo `sections/contact-form.liquid` (câu trạng thái, giữ chữ đã nhập, `aria-invalid`); 10 bình luận mỗi trang; `pagination` thêm tham số tùy chọn `anchor`.
**Sửa:** `snippets/article-comments.liquid`, `snippets/pagination.liquid`.
**LƯU Ý**
1. `comment.content` qua `safe-rich-text`; `comment.author`, `form.*` qua `escape`; không in `comment.email`.
2. `blog.moderated?` quyết câu "chờ duyệt" hay "đã đăng". Đo URL sau khi gửi.
3. Màu lỗi: chữ theo scheme kèm viền dày, không `--stf-status-danger` (scheme 3 chỉ 1,57:1).
4. `127.0.0.1` bị captcha chặn: gửi thật qua tên miền myshopify, một lần mỗi ca.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01c-N1|Blog tắt bình luận: 0 phần tử. 0 bình luận: câu báo và form. J5: 11 bình luận qua 2 trang, mỗi cái một lần, có tên, ngày, nội dung; link trang 2 đưa tới đầu vùng bình luận|đổi cài đặt; DOM|FN|
|AC-T01c-N2|Gửi thiếu tên, sai email (đặt `novalidate` để máy chủ trả lỗi): mọi câu trong `form.errors` hiện ra, ba ô giữ chữ đã nhập, 0 bình luận mới|gửi thật; gặp captcha: CHƯA KIỂM, người dùng gửi tay|FN|
|AC-T01c-N3|Tự đăng: câu "đã đăng", bình luận hiện sau khi tải lại. Chờ duyệt: câu "chờ duyệt", bình luận chưa hiện|như N2, một POST mỗi ca|FN|
|AC-T01c-N4|Tên và nội dung `"><img src=x onerror=alert(1)>`, `<script>`, `<a href="javascript:…">`, ở danh sách và ở ô sau lỗi: 0 phần tử lạ, 0 thuộc tính `on*`, 0 link `javascript:`, 0 hộp thoại; 0 email của NGƯỜI KHÁC trong HTML|đọc nguồn → đích, thử trên J5|SE|
|AC-T01c-P1|CSS ≤ 2,4 KB minified (trần ước tính); 0 JS; CLS lúc tải của vùng ≤ 0,01|`css-size.cjs`; đọc markup|CR|
|AC-T01c-A1|Ba trạng thái (thường, lỗi, thành công): axe 0 mọi mức; nhãn luôn hiện; `autocomplete` name, email; ô lỗi có `aria-invalid`, `aria-describedby`; sau khi gửi, focus ở câu trạng thái hoặc form, không bị header che; viền ô ≥ 3:1, chữ ≥ 4,5:1 ở scheme 1–4|axe, Tab, computed|AA|
|AC-T01c-R1|R chung|§2|CR|
|AC-T01c-R2|HTML phân trang của `main-collection`, `main-list-collections` 0 byte khác trước khi sửa|so HTML trước/sau|CR|

### Task.01d — F15 trang sản phẩm
**Làm:** `{{ product | structured_data }}` trong `ld+json`, NGOÀI `[data-main-product]`. **Sửa:** `sections/main-product.liquid`. A: không áp dụng.
|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01d-N1|Sản phẩm một biến thể và nhiều biến thể: 1 script, `JSON.parse` được, `@type` Product hoặc ProductGroup, tên và giá khớp trang|curl, node|FN|
|AC-T01d-N2|Đổi biến thể 2 lần, mở xem nhanh ở collection: 0 lỗi console, vẫn ≤ 1 `ld+json` sản phẩm trong trang|Playwright|FN|
|AC-T01d-P1|Sản phẩm nhiều biến thể nhất: HTML tăng ≤ 5 KB gzip (đề xuất); hơn thì báo lead|curl hai bản, gzip|CR|
|AC-T01d-R1|R chung; diff chỉ thêm khối script|§2|CR|

### Task.03 — nút Newest / Oldest: lọc theo tuổi bài
Theo "Biên bản bổ sung 2026-12-27". Code ở `VN-003-blog`. Thứ tự: **1** liquid-builder → **2** css-builder → **3** js-builder (được song song với 2).

**Tuổi bài:** `cutoff` = `'now' | date: '%s'` − N × 86400, máy chủ in ở `data-cutoff`. **Mới:** `published_at` (giây epoch) ≥ cutoff; **cũ:** < cutoff. Máy chủ, JS dùng chung số này, không dùng giờ máy khách.

**DOM** `<blog-filter data-section-id data-page data-pages data-cutoff>` (không bọc khung nổi bật):
- `div.s-main-blog__filter[role=group][aria-label]` > `button[type=button][data-blog-filter-button="newest|oldest"][aria-pressed="false"]`, Newest trước.
- `p[data-blog-filter-error]` rỗng, luôn trong bố cục.
- `p.visually-hidden[role=status][data-blog-filter-status]`: `data-label-newest|oldest|all|error`.
- `div[data-blog-filter-results]`: `ul[data-blog-filter-server]` (bài máy chủ in) · `ul[data-blog-filter-list][hidden]` rỗng, cùng class lưới · `p[data-blog-filter-empty][hidden]` · `div[data-blog-filter-pagination]` · `button[data-blog-filter-more][hidden]` (snippet `button`, outline).
- Mỗi `li` của lưới: `data-article-id`, `data-published-at` (giây epoch), in cả khi không có nút.

**Thao tác:** bấm, phím · bấm lại, nút kia, bấm nhanh · View more · bấm bài khi đang chờ · lọc lần hai · ở `?page=2` · Back, tải lại · editor.
**Trạng thái:** không nút · chưa gắn (ẩn) · không lọc · Newest · Oldest · đang chờ (`aria-busy`) · rỗng · lỗi · còn, hết View more.
**Quyết định → AC** (a = T03a, b = T03b): 1: a-R2, a-N2 · 2: a-N4 · 3: a-N1, a-N3, a-N5 · 4: b-N1 · 5: b-N2, b-N3 · 6: b-N1, b-N2 · 7: b-N2, b-N5 · 8: b-N6 · 9: b-P1, b-N1.

#### Task.03a — Liquid, locale, CSS
**Điều phối:** Sửa: `sections/main-blog.liquid`, `locales/en.default.json`, `locales/en.default.schema.json` · Đọc: `snippets/button.liquid`, `snippets/pagination.liquid` · Trang thật: có · Chờ: Task.01a.
**liquid-builder:** setting `new_post_days` (`range` 5–365, bước 5, mặc định 30, sau `show_excerpt`); nhãn "Days a post counts as new", info "Posts published within this many days are new, earlier ones are old. Newest and Oldest are hidden when no post is new." Bỏ DECISION BLOCK (bài mới nhất = bài đầu trang 1), `view_query`, hàng link, `data-blog-sort-*`. Có nút khi `paginate.items > 1` và bài mới nhất còn mới; `<blog-filter>`, `<script type="module">` chỉ khi có nút.
Khóa `main_blog`: bỏ `sort_label`, `sorted_oldest`, `sorted_newest`; giữ `oldest` "Oldest", `newest` "Newest", `empty`; thêm `filter_label` "Filter posts by age", `filtered_newest` "Showing new posts", `filtered_oldest` "Showing older posts", `filtered_all` "Showing all posts", `filter_empty` "No posts match this filter.", `filter_error` "Couldn't filter the posts. Please try again.", `view_more` "View more". Schema: `main_blog.settings.new_post_days.label`, `.info`.
**css-builder:** `__sort*` thành `__filter*`; `blog-filter` `display: block`; hàng nút `display: none`, hiện trong `@media (scripting: enabled)`; `blog-filter:not(:defined)` thì nút `visibility: hidden`; đang chọn: gạch chân, đậm màu; đang chờ; câu lỗi có chỗ giữ sẵn `min-height: 1lh` (bớt lề dưới hàng nút); View more ở giữa.

**LƯU Ý**
1. `?page=2`: giữ phép gán `blogs[blog.handle].articles.first` TRƯỚC `paginate`, chỉ để quyết có nút.
2. Ngày ở `li`, vì `datetime` của thẻ mất khi tắt `show_date`; KHÔNG sửa `article-card` (dùng chung).
3. `now` có thể cũ do cache (thời hạn chưa tra được): chấp nhận. Range không đặt `unit` (giới hạn chưa tra được). Câu lỗi không dùng `--stf-status-danger`.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T03a-N1|7 bài, N = 30, trang 1 và `?page=2`: 2 nút, đều `aria-pressed="false"`. N = 5 và ẩn J1: 0 nút, 0 `<blog-filter>`, 0 script của nó|HTML máy chủ; `?view=qa-n5`|FN|
|AC-T03a-N2|Đúng biên, N = 30: ẩn J1–J3 (bài mới nhất 29,5 ngày) có 2 nút; ẩn J1–J4 (30,5 ngày) 0 nút|HTML, trong hạn §2|FN|
|AC-T03a-N3|1 bài (và `/tagged/one`): 0 nút. N = 365, 7 bài đều mới: 2 nút|ẩn bài; `?view=qa-n365`|FN|
|AC-T03a-N4|Trang 1, 2: đủ J1…J7, mới nhất trước; mỗi `li` có `data-published-at` đúng `published_at`, kể cả khi tắt `show_date`; grep `sort_order`, `view_query`, `data-blog-sort` ra 0|curl, `qa-blog.mjs plan`, grep|FN|
|AC-T03a-N5|Tắt JS: 0 nút hiện, phân trang thường. Chặn `blog-filter.js`: 2 nút không thấy, không focus được|Playwright|FN|
|AC-T03a-P1|CSS `main-blog` ≤ 1,9 KB minified (trần ước tính, chốt sau lần đo đầu)|`css-size.cjs`|CR|
|AC-T03a-A1|Nhóm nút có tên; axe 0 mọi mức (thường, đang chọn, lỗi, có View more); scheme 1–4: chữ ≥ 4,5:1, gạch chân và focus ≥ 3:1; đang chọn không chỉ khác màu, còn thấy ở `forced-colors`; nút ≥ 44×44; 320 px, chữ 200 %: 0 cuộn ngang|ép trạng thái bằng Playwright; `?view=qa-schemes`|AA|
|AC-T03a-R1|R chung; grep -i `sort` trong `main-blog.liquid` và khối `main_blog` của hai locale ra 0; khóa đúng danh sách trên; `article-card` diff 0|grep, diff|CR|
|AC-T03a-R2|`new_post_days` đúng 5/365/5/30, nhãn và info đúng chữ, có dòng lý do ở §3, không trùng setting toàn cục, preset chỉ `name`|bảng so|CR|

#### Task.03b — JS
**Điều phối:** Sửa: `assets/blog-filter.js` (mới) · Đọc: `assets/collection-facets-update.js`, `custom-elements.md` · Trang thật: có · Chờ: Task.03a.

**Hợp đồng**
1. Newest đọc từ trang 1, dừng ở bài cũ đầu tiên. Oldest đọc ngược từ trang và `li` cuối, dừng ở bài mới đầu tiên. Trang `data-page` lấy từ DOM; trang đã lấy được nhớ. Hiện 6, View more thêm 6; chỉ hiện View more khi biết còn bài khớp.
2. URL = `location.href` đặt `page`, `section_id` (giữ `view`, `/tagged/`). ≤ 2 request mỗi lần bấm, không tự thử lại; hạn 10 giây chung, tính từ lúc bấm; lần bấm mới hủy lần trước.
3. Vẽ vào `[data-blog-filter-list]`: `importNode` từng `li`, gỡ `hidden`, bỏ trùng `data-article-id`; ẩn danh sách máy chủ, phân trang. Bỏ lọc: đổi lại `hidden`, 0 request.
4. `aria-pressed` đổi ngay khi bấm; lỗi thì trả về bộ lọc ĐANG HIỆN và hiện câu lỗi; lần bấm sau xóa câu đó.
5. Vùng live: xóa rồi ghi sau 100 ms; không bài khớp thì chỉ đọc câu rỗng; View more không báo (focus đọc tên bài).
6. `replaceState`: `history.state.blogFilter[sectionId] = {filter, shown}`, giữ khóa khác. Bỏ lọc, hoặc navigation không phải `back_forward`: xóa khóa. Khôi phục ≤ ceil(shown / 6) + 1 request, không báo live.

**LƯU Ý**
1. Học `collection-facets-update.js`, KHÔNG import, không lấy phần thử lại (vỡ trần 2 request).
2. Rời trang giữa chừng (Safari, Firefox hủy `fetch`): `catch` không làm gì, `pageshow` gỡ `aria-busy` (J8). Dời phần tử khi đang chờ thì chạy lại (J9).
3. Danh sách ngắn hơn làm trình duyệt kéo `scrollY`: giữ `min-height` của vùng kết quả tới thao tác sau.
4. View more đang chờ dùng `aria-disabled`, không `disabled`. Lượt cuối: chuyển focus TRƯỚC, ẩn nút sau; dữ liệu đổi làm 0 thẻ mới thì focus link cuối.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T03b-N1|7 bài, N = 30, cả khi tắt `show_date`: Newest = J1–J4 (0 request); Oldest bằng Enter = J7, J6, J5 (1 request); bấm lại Oldest: đúng node máy chủ và phân trang cũ, 0 request; lọc Oldest lần hai: 0 request. 0 request `document`; khung nổi bật cùng node, không đổi|so handle, đếm request|FN|
|AC-T03b-N2|N = 5: Newest = J1; Oldest = J7…J2, không View more. N = 365: Newest = J1–J6 (J1 có cả ở khung), View more thêm J7 rồi biến mất; Oldest: 0 thẻ, thấy câu `filter_empty`. Đặt `data-cutoff` = ngày của J3: Newest có J3; cộng 1: không|`?view=qa-n5`, `qa-n365`; `page.route`|FN|
|AC-T03b-N3|13 bài (6 mới): Newest 6, không View more; Oldest P13…P8 (2 request), View more thêm P7 rồi biến mất. 40 bài (20 mới): mỗi bộ lọc 6 → 12 → 18 → 20. Mỗi lần bấm ≤ 2 request, không lấy trang nào hai lần. `/tagged/qa-test?view=qa-n365`: request giữ đường dẫn, `view`|13, 40: `page.route` giả lập document, section (P1 mới nhất)|FN|
|AC-T03b-N4|Oldest rồi Newest trong 300 ms, trả lời đầu về SAU CÙNG: chỉ còn Newest, 1 câu live, 0 câu lỗi. Bấm nút kia khi View more đang chờ: như vậy. View more bấm 2 lần liền: 1 request, 0 thẻ trùng|làm chậm bằng `page.route`|FN|
|AC-T03b-N5|Ở lọc và View more: 500, mất mạng, quá 10 giây, 200 thiếu danh sách, request thứ hai lỗi thì danh sách, View more, `aria-pressed` như trước; thấy câu `filter_error`; 0 request `document`; bấm lại chạy được, câu lỗi mất. Bấm bài khi đang chờ: tới bài. Chromium, Firefox, WebKit|`page.route`|FN|
|AC-T03b-N6|N = 365, Newest, View more (7 thẻ), mở bài, Back: đúng Newest, 7 thẻ, `aria-pressed`; lọc không đổi URL, `history.length`. Tải lại: mọi bài; sang bài khác rồi Back: vẫn mọi bài. Rời trang lúc đang chờ rồi Back: không còn `aria-busy`|Playwright|FN|
|AC-T03b-N7|CE2, CE3 (cả lúc đang chờ), CE4: mỗi lần bấm 1 câu live, không nhân đôi request, 0 lỗi console. `?view=qa-two`: lọc section 1 thì section 2 không đổi; Back khôi phục đúng từng section|giả lập editor|FN|
|AC-T03b-P1|Bấm nút lọc: `scrollY` lệch 0 px (375, 1440; cả khi danh sách ngắn hơn và đang ở sát đáy). `layout-shift` có nguồn phía trên vùng kết quả ≤ 0,01 khi lọc, lỗi, Back, tính cả `hadRecentInput`. 0 tác vụ > 50 ms lúc tải; bấm tới khung kế ≤ 200 ms (CPU ×4); ghi byte gzip|trace, `js-size.cjs`|FN|
|AC-T03b-A1|Lọc bằng phím: focus ở lại nút. View more: focus ở link bài mới đầu tiên, không bị header che; đã Tab đi lúc chờ thì không kéo về. Lọc, bỏ lọc, rỗng, lỗi: live đổi sang chữ không rỗng đúng 1 lần; View more, Back: 0 lần. axe 0 mọi mức (đã lọc, rỗng, lỗi, đang chờ)|`MutationObserver`, Tab, axe|AA|
|AC-T03b-R1|R chung; guard `get`, listener có `signal`, dọn ở `disconnectedCallback`, 0 `innerHTML`, 0 style thời lượng, chọn bằng `data-*`, 0 import facets, hàm ≤ 40 dòng; grep -i `sort` ra 0|đọc file, grep|CR|

### Task.06, 07 — mốc hai trang (không sửa file)
|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T06-P1|Blog trang 1 và J5, mobile và desktop, trung vị 5 lượt: Perf ≥ 91, LCP ≤ 2,5 s (mong muốn < 2,0), CLS ≤ 0,1; ghi phần tử LCP|`lighthouse-store-cookie.mjs`, `BLOCK=theme`, proxy 9242|PA|
|AC-T06-P2|Trang chủ, collection, sản phẩm không kém bản trước đợt này quá nhiễu đo (Q0); ghi tổng byte bundle CSS trước/sau|đo hai bản, cùng cách|PA|
|AC-T06-P3|Blog, J5: ≤ 2 resource hint của theme, 0 request chặn hiển thị mới so với trang chủ|HTML, tab mạng|PA|
|AC-T07-A1|Blog, J5: Lighthouse A11y 100, axe 0 mọi mức cả trang|Lighthouse, axe|AA|
|AC-T07-A2|Blog, J5: Tab hết trang, 0 bẫy, thứ tự = thứ tự nhìn; `forced-colors`: focus, viền ô, nút lọc đang chọn còn thấy|Tab, ảnh|AA|
|AC-T07-A3|CHỜ NGƯỜI: NVDA, VoiceOver đọc thẻ bài, lọc, View more, lỗi lọc, lỗi bình luận; editor thật chọn bài nổi bật|người dùng|người dùng|

Tối đa 2 AC mỗi lượt trang thật.

## 5. Câu hỏi mở (lead trả lời; không trả lời thì theo mặc định)
1–9 đã đóng. **CHỜ LEAD:**
10. Back sau View more có thể lệch chỗ đứng. Mặc định: không xử lý; nếu cần, lưu thêm `scrollY`.
11. Lead sửa ngày đăng trong `tools/qa/qa-blog.mjs` theo §2. Mặc định: làm.
12. `/tagged/` trang ≥ 2 xét bài mới nhất cả blog, Newest có thể rỗng. Mặc định: chấp nhận.
13. Thứ tự nút: video, code hiện tại là Oldest trước. Mặc định theo quyết định 3: Newest trước.

## Lịch sử
- 2026-12-28, lead: khi ghép nháp blog, chỉ `cart-drawer-update.js` đã đổi ở bên chính, nháp hơn đúng 4 dòng nên chép được; `main-search.liquid` KHÔNG chép. Chạy lại `draft-stale.cjs blog` trước khi tin dòng này. Dòng `structured_data` ở `sections/main-product.liquid` (chưa commit) là Task.01d.
- Trước đó: `blog-article-history.md`. Còn chờ trang thật: gửi thật, `&` không thành `&amp;amp;`, dạng `article.handle` của bài chọn khác blog.
- 2026-12-27, task-planner: hai nút đổi thành BỘ LỌC theo tuổi bài (người dùng): Task.03 → 03a, 03b; thêm `new_post_days`; sort → filter; câu 10–13.
- 2026-12-27, lead duyệt G2a Task.03. Câu 10, 12, 13 theo mặc định; 13 (Newest trước, khác video) báo người dùng, đổi được sau. Câu 11: đổi ngày đăng bài thử CHỜ người dùng cho phép, chỉ chặn AC trang thật, không chặn phần viết.
- 2026-12-27, liquid-builder 03a xong phần Liquid (15 tình huống tĩnh đúng; còn MissingAsset tới khi có blog-filter.js). Lead chốt: bản của bài nổi bật HIỆN trong danh sách lọc (gỡ hidden khi chép), đúng 03b-N2. CSS và JS đang làm song song.
- 2026-12-27, 03a CSS xong (1.893 B; tương phản thấp nhất 4,63:1). code-reviewer: 0 P0/P1, 2 P2, lead nhận cả hai: trang 1 của `/tagged/` xét bài đầu của chính danh sách đó (câu 12 chỉ còn đúng từ trang 2); đưa capture lưới lên trước nhánh rỗng để bớt một cấp lồng. FN thử thêm: tag có 2 bài đều cũ thì 0 nút.
- 2026-12-27, hai P2 của 03a đã sửa: ca tag chỉ có bài cũ 2 nút thành 0; 15 tình huống cũ HTML giống nhau. code-reviewer xác nhận lại chung lượt rà 03b.
- 2026-12-27, người dùng "Đồng ý" đổi ngày đăng 7 bài thử theo §2 (câu 11 đóng).
- 2026-12-27, 03b viết xong ở nháp: trang tĩnh Chromium 234/0, Firefox 219/0, WebKit 218/0; gzip 2.661 B. Lead: giữ chiều cao bằng biến `--stf-local-s-main-blog-results-hold` như collection, không ghi style inline; sửa chung lượt sau rà code (JS 1 dòng, CSS 1 dòng). Lead đã giao sai chỗ này (ghi "min-height nội dòng").
- 2026-12-27, thử thật 01b, 01d (Chromium): N1, N3, T01d-N1, T01d-N2 ĐẠT. N2 KHÔNG ĐẠT: Prev, Next đảo (LƯU Ý 1 sai, đã sửa). P1 ĐẠT cho ảnh theme in; ảnh merchant dán trong nội dung không tính vì `rich-text` không được sửa. Nợ P2: `article | structured_data` in `datePublished` là lúc tạo bài, không phải ngày đăng (filter của Shopify), chờ người dùng quyết.
- 2026-12-27, người dùng "Đồng ý": JSON-LD bài viết tự viết, ngày đăng đúng (LƯU Ý 4, N3 đã sửa). Giao liquid-builder ngay sau luồng `sua-bai-viet` vì cùng file.
- 2026-12-27, code-reviewer 03b: 0 P0, 0 P1, 5 P2; hai P2 của 03a đã hết. N4 bắt được lỗi khi mất lớp so request. Giao sửa P2 1, 2, 3 và biến giữ chiều cao một lượt. P2-4 (blog bớt trang sau khi khách mở) chờ xem HTML thật của `?page=<n+1>`; P2-5 (link không rời trang khi đang chờ) ghi nợ.
- 2026-12-27, Prev/Next sửa ở nháp: đúng với cả hai chiều Shopify có thể trả (tĩnh, FAIL=0); chờ chép và đo lại N2.
- 2026-12-27, JSON-LD tự viết xong ở nháp: 120/120 ca tĩnh parse được, HTML ngoài script không đổi. FN trên cửa hàng: J1, J2, J4, J5, J6 (J6 đã có ký tự lạ; không đổi tiêu đề bài vì người dùng chưa cho phép). Đang rà code.
- 2026-12-27, code-reviewer main-article: 0 P0, 0 P1, 4 P2. Lead: BỎ `description` khỏi JSON-LD (Google không khuyến nghị cho Article, đang dính chữ), THÊM `author.url` = `article.user.homepage` khi có; giữ lớp chặn dấu nhỏ hơn. Prev/Next đạt tĩnh.
- 2026-12-27, security-engineer rà tĩnh tìm kiếm, bình luận, lọc bài, mật khẩu, thẻ quà: 0 P0, 0 P1, 4 P2. SEC-06 URL phân trang in thô: đo trên cửa hàng `?x="><img…` TRƯỚC khi merge. SEC-07 `blog-filter.js` `restore()` chỉ nhận newest, oldest và số nguyên dương: làm ngay sau luồng `loc-bai-sua`. SEC-08, 09 đang sửa; `theme.liquid:11` cùng lỗi SEC-09, backlog. Bình luận thử: 8 mẫu trong báo cáo, script ở `resume-20261227/sec/`.
- 2026-12-27, JSON-LD đã rút gọn: 180 bản dựng parse được, HTML ngoài script không đổi, validate_theme sạch. main-article sẵn sàng chép sang theme dev cùng lượt `blog-thu` (đo lại N2, N3).
- 2026-12-27, 03b sửa sau rà code: 4 chỗ đạt ba trình duyệt (234, 219, 218 PASS), CSS 1.973 B, gzip JS 2.771 B. Lead nhận: `min-height` không có giá trị dự phòng (biến chưa đặt thì về auto). SEC-07 đang sửa, rồi rà code gộp. Cần iPhone thật (CHỜ NGƯỜI): Back sau khi lọc, xoay máy.
- 2026-12-27, SEC-07 sửa xong (24/24 ca ba trình duyệt). Lead giao sai: "số nguyên dương" làm mất kết quả lọc rỗng khi Back; chốt nhận cả 0, đang sửa. Trần là số trang × 6, không đặt trần cứng 3 request.
- 2026-12-27, 03b qua rà code (0 P0, 0 P1). Lead chọn A, ghi nợ: blog bớt hẳn một trang giữa lúc lọc và lúc Back thì bộ lọc bị bỏ, hiện mọi bài. Fixture sẵn ở `resume-20261227/fixtures/`. Còn: mọi AC trên cửa hàng.
- 2026-12-27 17:08, đã đổi ngày 7 bài (dates); ca biên J4, J5 phải đo trước 04:00 ngày 28. Trang blog, bài viết 200 trên theme dev. SEC-06 ĐÓNG: Shopify bỏ tham số lạ khỏi URL phân trang (blog, search), 0 phần tử chèn. `?page=9` trả 200, 0 bài, 1 H1.
- 2026-12-27 17:20, FN trên cửa hàng (Chromium): T01b-N2, N3 ĐẠT (logo CHƯA KIỂM, cửa hàng không có logo thương hiệu); T01a-N1, P1, T03a-N4, N5 ĐẠT; T01a-N2, N3, T03a-N1, N3 ĐẠT trừ các vế cần ẩn bài.
- 2026-12-27 19:02, js-builder sửa xong hai mục dưới ở nháp: bỏ 6 chỗ `| t | escape` (main-blog, main-article); trang rỗng đọc tiếp. Tĩnh ba trình duyệt failed=0 (run, f1, sec07, `fix-l4.cjs` mới; bản cũ FAIL), gzip +27 B. **Lead sửa hợp đồng 03b:** trang rỗng KHÔNG tính vào 2 request mỗi lần bấm; được: khách thấy bài ngay lần bấm đầu; mất: blog vừa bớt bài thì tối đa 2 cộng số trang rỗng, vẫn trong hạn 10 giây. Nợ P2: blog mất HẾT bài mới sau khi khách mở thì báo lỗi, tải lại là đúng (`main-blog.liquid:128`), blog còn đúng 1 bài cũng vậy: thêm `data-blog-filter-server` vào `<ul>` đó ở lượt sửa kế tiếp của file. Rà code 19:04: 0 P0, 0 P1. 19:12 đã chép sang thư mục chính, câu lỗi in đúng trên trang thật; FN đang đo N1, N2. Tài liệu: 5 file mới xong; C2 còn 7 dòng impact-map (báo cáo doc-writer: article-card, article-comments, blog-filter, pagination `anchor`, image-loading, button, locales) và tham số `anchor` ở `pagination-liquid.md`. Lead chốt trần CSS main-blog 2.000 B (đo 1.973, vượt ước tính 1,9 KB dưới 4 %, do luật giữ chiều cao khi lọc).
- **P1 (đã sửa ở nháp):** `main-blog.liquid:114` `| t | escape` escape kép, khách thấy `Couldn&#39;t filter…` (bài học L4). Phiên sau giao liquid-builder: bỏ `| escape` ở 102, 111-114, kiểm vùng live, đo lại bằng `resume-20261227/ff.cjs`.
- **P2-4 đã có dữ kiện:** `?page=<quá số trang>&section_id=` trả 200, có `[data-blog-filter-server]` nhưng 0 `li`. Lead: sửa, coi là trang rỗng và đọc tiếp; thiếu cả phần tử đó mới là lỗi. js-builder, cùng lượt trên.
- Script mới: `tools/qa/blog-article-server.cjs`, `tools/qa/blog-visibility.cjs`.
- **2026-12-27 19:20, đo trên cửa hàng (theme dev 9239).** functional-qa, Chromium 1440: T03b-N1 (ngày bật), N2, N6 ĐẠT, câu lỗi in đúng (`t03b/run.cjs --live`: 27/27, 13/13, 13/13). Lead, HTML máy chủ, `node qa/blog-visibility.cjs` exit 0, 0 FAIL: T03a-N1, N2 (29,5 ngày có nút; 30,5 không), N3 ĐẠT; T01a-N2 phần 0, 1, 7 bài ĐẠT; T01a-N3 phần trang 1, 2, `/tagged/one`, tắt `show_featured` ĐẠT. Một lần ECONNRESET của máy chủ dev, gọi lại được. 7 bài đã hiện lại, ngày đặt lại 19:20 (hạn đo ca biên: 06:00 ngày 28-12; quá thì `qa-blog.mjs dates`).
- **2026-12-27 19:48, lead chạy `t03b/run.cjs --live` trên cửa hàng:** T03b-N1 cả khi tắt ngày (mẫu `qa-nodate` in 0 thẻ `time`), N2, N4, N5, N6, N7 ĐẠT ở Chromium, Firefox, WebKit (Firefox: N1, N2, N6 chưa chạy). N3 (13 và 40 bài) chỉ tĩnh, như AC. P1: màn hình không nhảy ở ba trình duyệt (script nay đo cả chân trang; bản bỏ phần giữ chiều cao nhảy tới 5.520 px), shift ≤ 0,002, bấm tới khung kế ≤ 65 ms ở CPU ×4; tác vụ dài lúc tải tới 226 ms là của CẢ trang (tĩnh, chỉ code bộ lọc: 0), chuyển Task.06.
- **CHƯA KIỂM:** T03b-A1 (AA); T01a-N2 phần J2, J3, `qa-two`; T01a-N3 phần chọn J4 rồi ẩn J4; bình luận 01c (blog đang `CLOSED`); AA; Firefox, WebKit trên cửa hàng; Perf.
