# fix-rich-text-metafield — kế hoạch task (FIX-40, SEC-05, P1)
Nguồn: `docs/plans/fix-rich-text-metafield.md` (ĐÃ CHỐT, phương án A), `docs/security-audit.md` SEC-05. Lập 2026-12-23, task-planner. Trạng thái: ĐÃ DUYỆT G2a.

## 0. Tóm tắt
**Đường:** đầy đủ, vì chạm file dùng chung (tiêu chí 2: `site-footer`, `search-drawer`, `newsletter-popup` nằm trong group mọi trang). Task.01+02 theo tầng gộp thành T01 (không có CSS để tách).
**Rủi ro perf:** (a) LCP: không, không chạm ảnh · (b) JS lúc tải: không, 0 JS · (c) xê dịch: không, HTML hợp lệ giữ nguyên · (d) file nạp mọi trang: CÓ → perf-auditor: có, một AC ở T03.

| Task | Việc | Agent chính | Phụ thuộc | Nhánh |
|---|---|---|---|---|
| T01 | Snippet lọc + section thử | liquid-builder | `dev` | `fix/FIX-40-safe-rich-text-t01-snippet` |
| T02 | Áp vào 18 chỗ in, 8 file | liquid-builder | T01, `matrix` PASS hết | `fix/FIX-40-safe-rich-text-t02-apply` |
| T03 | Thử tấn công, đo máy chủ | security-engineer | T02; S1b chờ quyền | không có |

Mỗi task ≤ 1 ngày (ước tính ban đầu, chưa hiệu chỉnh). N/A: CSS, JS, trạng thái (Task.03, 04: lọc ở máy chủ); i18n (Task.05: 0 chuỗi mới); Task.07 (HTML hợp lệ không đổi, có AC-T02-A1). C2: sau T03.

## 1. AC của block → AC task
| AC block | AC task |
|---|---|
| S1 | S1a (chuỗi gõ sẵn): AC-T01-N2, AC-T03-N1 · S1b (metafield thật, chờ quyền): AC-T03-N2 |
| N1 | AC-T01-N1, AC-T02-N1, AC-T02-N2 |
| N2 | AC-T01-N1 (L1–L3, L11), AC-T03-N2 |
| R1 | AC-T02-R1, AC-T02-N2 (editor) |
| R2 | AC-T01-R1, AC-T02-R2 |
| P1 | AC-T01-P1, AC-T03-P1 |

## 2. Mọi nơi in
Grep lại 2026-12-23: 8 file, 18 setting; 17 setting in ra HTML ở 18 chỗ; `config/` 0. Mọi chỗ đang in thô `{{ x }}` → đổi thành `{% render 'safe-rich-text', content: x %}`; kiểu `inline` thêm `, inline: true`.

| File | Dòng in | Setting | Kiểu |
|---|---|---|---|
| `sections/countdown-timer.liquid` | 94 | heading | inline |
| `sections/newsletter-popup.liquid` | 63 | text | khối |
| | 67 | secondary_text | khối |
| `sections/search-drawer.liquid` | 36 (gán ở 5) | popular_searches_title | inline |
| | 48 (gán ở 6) | featured_products_title | inline |
| `sections/site-footer.liquid` | 21 | newsletter: heading | inline |
| | 24 | newsletter: text | khối |
| | 32 | newsletter: secondary_text | khối |
| | 70 và 77 (gán ở 39) | links: title (`sf_title`, hai nhánh `if`) | inline |
| | 93 | text: heading | inline |
| | 96 | text: content | khối |
| `sections/trust-icons.liquid` | 55 | item: heading | inline |
| | 58 | item: content | inline |
| `blocks/header-text.liquid` | 35 (gán ở 3) | heading | inline |
| | 38 (gán ở 4) | description | khối |
| `blocks/_product-accordion.liquid` | 20 (gán ở 11) | content | khối |
| `blocks/_product-videos.liquid` | 100 | heading: truyền vào `scroll-row` (in ở `scroll-row:23`) → `capture` kết quả lọc rồi truyền; KHÔNG sửa `scroll-row` (hợp đồng ghi "already safe to print") | inline |

**Cố ý KHÔNG áp**
| Nơi | Lý do |
|---|---|
| `newsletter-popup:17` heading (chỉ dùng ở đây) | `strip_html`, `escape_once`: đã là chữ thuần |
| `site-footer:43` nhãn `nav` | `strip_html`, in bằng `escape_once` |
| `_product-videos:25` nhãn nút | vào `t: label:`, `t` tự escape (CLAUDE §13) |
| `_product-accordion:12` | chỉ xét rỗng |
| `product.description`, `page.content`, `rich-text.liquid` | merchant được viết HTML (plan) |

## 3. Danh sách cho phép và luật khớp
**Nguồn (tra 2026-12-23):**
- `richtext`: đậm, nghiêng, gạch chân, link, đoạn, danh sách chấm; `default` nhận `p ul br strong b em i u span a`. `inline_richtext`: đậm, nghiêng, link, gạch chân bằng phím tắt; không `<br />`. https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings
- `metafield_tag`: `rich_text_field` → `<div class="metafield-rich_text_field">` chứa `<h3>`, `<p>`; chữ, số, tiền, đơn vị → `<span class="metafield-…">`; ngày → `<time datetime class>`; danh sách chữ → `<ul>`/`<ol>`/`<li>` có `class="metafield-…"`. https://shopify.dev/docs/api/liquid/filters/metafield_tag
- Tài liệu KHÔNG nói: `<a>` do editor sinh có `target`/`rel`/`title` gì, dạng `<br>`, có `class` không; HTML của link trong `rich_text_field`. Xem câu hỏi 2.

**Thẻ:** inline: `strong b em i u span a time br`. Khối: thêm `p ul ol li div h1…h6`.

**Thuật toán** ("thẻ" = phần giữa `<` và dấu `>` ĐẦU TIÊN)
1. Không có `<` → in nguyên, dừng.
2. Nối một ký tự lính canh vào cuối rồi `split: '<'`; đoạn đầu in nguyên; đoạn cuối bỏ lính canh trước khi xét.
3. Mỗi đoạn sau: không có `>` → `&lt;`. Có thì phải khớp một trong bốn (không thuộc tính, có thuộc tính, thẻ đóng, comment của editor), còn lại `&lt;`:
   - **Không thuộc tính:** BẰNG đúng một phần tử trong mảng tên (phân biệt hoa/thường); `br`, `br/`, `br /` không vào ngăn xếp.
   - **Có thuộc tính** (`a span div ul ol li time`): bỏ tên, nối lính canh, `split: '"'`. Phần tử chẵn bằng đúng ` href=`, ` target=`, ` title=`, ` rel=` (chỉ `a`), ` class=`, ` datetime=` (chỉ `time`) hoặc ` style=` (chỉ `span`); phần tử cuối bằng đúng lính canh. `class` bắt đầu bằng `metafield-`, không có dấu cách. `href` (sau `downcase`) rỗng hoặc bắt đầu bằng `/`, `#`, `?`, `https://`, `http://`, `mailto:`, `tel:`. `rel` không còn chứa `opener` sau khi bỏ `noopener`. `target` chỉ nhận rỗng, `_blank`, `_self`. Số phần tử sau `split: '"'` < 10 (tối đa 4 thuộc tính).
   - **Thẻ đóng:** `/tên` với tên đang ở đỉnh ngăn xếp.
   - **Comment của theme editor:** phần trước `>` đầu tiên bắt đầu đúng bằng `!-- BEGIN setting: ` hoặc `!-- END setting: ` và kết thúc bằng ` --` thì giữ nguyên làm comment (không chứa `>` nên luôn trơ); comment khác vẫn thành chữ.
   - **`style` của `span`:** chỉ `span`, và chỉ khi giá trị BẰNG ĐÚNG `text-decoration:underline` (theme editor lưu gạch chân theo cách này). Không nhận biến thể (dấu cách, dấu chấm phẩy, thêm khai báo); `div`, `ul`, `ol`, `li` vẫn chỉ ` class=`.
4. Được giữ thì in `<` + nguyên đoạn. Hết chuỗi: in thẻ đóng cho mọi tên còn trong ngăn xếp.

Entity (`javascript&#58;`), tab, xuống dòng, dấu cách đầu, chữ hoa, nháy đơn, `<!--` (trừ hai comment của editor ở trên), `<` lửng tự rơi vào "không khớp"; KHÔNG viết luật chặn riêng.

**Thẻ không cân:** dùng ngăn xếp (chuỗi tên nối bằng dấu phẩy) để đầu ra luôn cân, `<a>`/`<strong>` hở không lan ra cả trang; mất: thẻ đóng lạc hiện thành chữ. Không đếm mở = đóng như `rich-text`: `</div><div>` vẫn qua và đóng khung của trang. Thêm một luật: `<li>` chỉ giữ khi đỉnh ngăn xếp là `ul`/`ol`, vì `<li>` trần đóng luôn `<li>` của `trust-icons`.

## 4. Mẫu thử (vào → ra; "=" là giữ nguyên từng ký tự; "4×" là cả bốn `<` thành `&lt;`, còn lại nguyên)
`S` viết tắt cho `window.__sec=1`; trong fixture gõ đủ.

| Mã | Vào | Ra kỳ vọng |
|---|---|---|
| A1 | `<img src=x onerror=S data-sec>` | `&lt;img src=x onerror=S data-sec>` |
| A2 | `<p onclick="S">x</p>` | `&lt;p onclick="S">x&lt;/p>` |
| A3 | `<a href="javascript:S">x</a>` và bản `JaVaScRiPt:` | `&lt;a href="javascript:S">x&lt;/a>`, giữ hoa/thường |
| A4 | `<a href="javascript&#58;S">x</a>` | `&lt;a href="javascript&#58;S">x&lt;/a>` |
| A5 | như A3 với `java[TAB]script:`, `java[LF]script:`, dấu cách trước `javascript:` | hai `<` → `&lt;`, còn lại nguyên |
| A6 | `<a href="/x" onfocus="S" autofocus>x</a>` | `&lt;a href="/x" onfocus="S" autofocus>x&lt;/a>` |
| A7 | `<a href="/x"onclick="S">x</a>` | `&lt;a href="/x"onclick="S">x&lt;/a>` |
| A8 | `<a href='/x' onclick='S'>x</a>` | `&lt;a href='/x' onclick='S'>x&lt;/a>` |
| A9 | `<SCRIPT>S</SCRIPT><script>S</script>` | 4× |
| A10 | `<svg/onload=S><p/onclick=S>x` | `&lt;svg/onload=S>&lt;p/onclick=S>x` |
| A11 | `x <img src=x onerror=S ` (hở, dấu cách cuối) | `x &lt;img src=x onerror=S ` |
| A12 | `abc <<` | `abc &lt;&lt;` |
| A13 | `<!-- x --><p>y</p>` | `&lt;!-- x --><p>y</p>` |
| A14 | `</div></div></section>x` | `&lt;/div>&lt;/div>&lt;/section>x` |
| A15 | `<strong><a href="https://example.invalid/">x` | `<strong><a href="https://example.invalid/">x</a></strong>` |
| A16 | `<a title="<img src=x onerror=S data-sec>" href="/x">x</a>` | `&lt;a title="&lt;img src=x onerror=S data-sec>" href="/x">x&lt;/a>` |
| A17 | `<iframe srcdoc="x"></iframe><a href="data:text/html,x">x</a>` | 4× |
| A18 | `<li>x</li>` | `&lt;li>x&lt;/li>` |
| A19 | `<p>x</p>` với `inline: true` | `&lt;p>x&lt;/p>` |
| A20 | `<p class="site-header">x</p><span class="metafield-a b">y</span>` | 4× |
| A21 | `<a href="https://example.invalid/" target="w">x</a>` | `&lt;a href="https://example.invalid/" target="w">x&lt;/a>` |
| A22 | `<a` + 30 lần ` title=""` + ` onclick="S">x</a>` | hai `<` → `&lt;`, còn lại nguyên |
| A23 | `<>x< >y` | `&lt;>x&lt; >y` |
| A24 | `<a href="/x"><a href="/y">x` | `<a href="/x"><a href="/y">x</a></a>` |
| L1 | `A&B <3 "quoted" Đặng` | `A&B &lt;3 "quoted" Đặng` (hiện `A&B <3 "quoted" Đặng`) |
| L2 | `<p>A&amp;B &lt;3</p>` | = |
| L3 | `<p>Vải <strong>mềm</strong>, <em>nhẹ</em>, <u>mát</u></p>` | = |
| L4 | `<p>Một<br/>Hai<br />Ba<br>Bốn</p>` | = |
| L5 | `<ul><li>Một</li><li><strong>Hai</strong></li></ul>` | = |
| L6 | `<p><a href="/collections/all?a=1&amp;b=2" target="_blank" title="">x</a></p>` | = |
| L7 | bốn thẻ `<a href="…">x</a>`: `mailto:a@example.com`, `tel:+84123`, `#size`, `https://example.com/` | = |
| L8 | `<div class="metafield-rich_text_field"><h3>A</h3><ol><li>B</li></ol></div>` | = |
| L9 | `<span class="metafield-money">10₫</span><time datetime="2040-01-01" class="metafield-date">x</time>` | = |
| L10 | `<ul>` + 130 lần `<li>x</li>` + `</ul>` | = |
| L11 | `Dòng 1[LF]Dòng 2` | = (còn nguyên LF) |
| L12 | `my <i>inline</i> <b>text</b>` với `inline: true` | = |
| L13 | `<!-- BEGIN setting: a__b.content --><ul><li>x</li></ul><!-- END setting: a__b.content -->` | = |
| L14 | `<ul><li>Add</li><li><strong>Hello</strong></li><li><a href="/collections/bags" title="Bags"><em>google</em></a></li><li><a href="/collections/best-sellers" target="_blank" title="Best sellers">bye</a></li></ul>` | = |
| L15 | `<!-- BEGIN setting: a.heading -->Hi <strong>x</strong><!-- END setting: a.heading -->` với `inline: true` | = |
| L16 | `<p><br/><span style="text-decoration:underline">Hello World</span></p>` | = |
| L17 | `<strong><span style="text-decoration:underline">x</span></strong> <a href="/x" title="X"><span style="text-decoration:underline">y</span></a>` với `inline: true` | = |
| A25 | `<!-- BEGIN setting: x --!><img src=x onerror=S data-sec>` | hai `<` → `&lt;`, còn lại nguyên |
| A26 | `<!-- BEGIN setting: ><img src=x onerror=S data-sec> -->` | hai `<` → `&lt;`, còn lại nguyên |
| A27 | `<!--><img src=x onerror=S data-sec>-->` | hai `<` → `&lt;`, còn lại nguyên |
| A28 | `<!-- BEGIN setting: x <img src=x onerror=S data-sec> -->` | hai `<` → `&lt;`, còn lại nguyên |
| A29 | `<span style="text-decoration:underline;position:fixed;inset:0">x</span>` | hai `<` → `&lt;`, còn lại nguyên |
| A30 | `<span style="background:url(https://example.invalid/x)">x</span>` | hai `<` → `&lt;`, còn lại nguyên |
| A31 | `<div style="text-decoration:underline">x</div>` | hai `<` → `&lt;`, còn lại nguyên |
| A32 | `<span style="text-decoration:underline" onclick="S">x</span>` | hai `<` → `&lt;`, còn lại nguyên |

## 5. Chi tiết task
Xong khi mọi AC ĐẠT, DoD §9 đạt, cổng lead qua. Lệnh `matrix` (từ `tools/`): `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/security-safe-rich-text.cjs matrix`, trang `/?view=qa-safe-rich-text`, Chromium 1280×900.

### T01 — Snippet lọc và section thử
- **Đầu vào:** mục 3, mục 4.
- **Làm:** (1) snippet: `{% doc %}` + một khối `{%- liquid … -%}`, tham số `{string} content`, `{boolean} [inline]`; doc ghi rõ chỉ in vào NỘI DUNG phần tử, không vào thuộc tính, `<script>`, `<style>`. (2) Section thử: mỗi mẫu một `<div data-qa="<mã>" data-pass="…">`, `data-pass` do Liquid so `capture` kết quả với chuỗi kỳ vọng. (3) Script `matrix`: in PASS/FAIL từng mã, `window.__sec`, số `[data-sec]`; thoát 0/1/2.
- **KHÔNG làm:** chưa áp vào section/block nào; không markup bao, class, CSS, JS, chuỗi locale; không sửa `rich-text.liquid`.
- **File được phép sửa:** `snippets/safe-rich-text.liquid`, `docs/plans/fix-rich-text-metafield.md`, `docs/tasks/fix-rich-text-metafield.md` (không có spec: không qua Figma). Tạo nhưng không stage: `sections/qa-safe-rich-text.liquid`, `templates/index.qa-safe-rich-text.json` (gitignored), `tools/qa/security-safe-rich-text.cjs` (vào commit handoff).
- **LƯU Ý**
  1. `split` bỏ phần tử rỗng ở cuối: thiếu lính canh thì `abc <<` mất chữ, `title=""` cuối thẻ làm trượt link hợp lệ (A12, L6).
  2. `contains` trên CHUỖI khớp một phần; danh sách tên phải là MẢNG (`split: ','`) hoặc so `==`.
  3. Tài liệu ghi `for` tối đa 50 vòng (https://shopify.dev/docs/api/liquid/tags/for), chưa rõ có áp cho mảng từ `split`. L10 thử điều này: bị cắt thì DỪNG, báo lead.
  4. Khoảng trắng: chỉ in bằng `echo` trong khối `liquid`; `{%- enddoc -%}` và `-%}` ở cuối file; không `strip` nội dung.
  5. Gõ mẫu trong file `.liquid`, không trong JSON (store có thể từ chối thẻ lạ).

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | L1–L17 ra đúng cột "Ra" từng ký tự | `matrix`: 17/17 mã `L*` PASS. Không tính: khoảng trắng của section thử | functional-qa | log | N1, N2 |
| AC-T01-N2 | A1–A32 ra đúng cột "Ra", không script chạy | `matrix`: 35/35 mã `A*` (A1–A32 và biến thể A3b, A5b, A5c) PASS; `window.__sec` = null sau 2 s; `[data-sec]` = 0 trong cả trang. Không tính: log console | functional-qa | log | S1a |
| AC-T01-P1 | Có đường tắt; 0 JS, 0 CSS | đọc code: chuỗi không có `<` không chạy `split` hay `for`; số thẻ `stylesheet`, `style`, `javascript`, `script` trong snippet = 0. Không tính: chữ trong `{% doc %}` | code-reviewer | file:dòng | P1 |
| AC-T01-R1 | Tên và cú pháp sạch | `shopify theme check --path .` 0 error ở file mới; `validate_theme` sạch; `node tools/qa/naming.cjs check snippets/safe-rich-text.liquid` FAIL=0. Không tính: lỗi có sẵn ở file khác | code-reviewer | log | R2 |
| AC-T01-R2 | Code sạch §0.5 luật 1–5: 0 P1; diff chỉ gồm file được phép | bảng "Luật → kết quả", `git diff --stat`. Không tính: file bẩn của người dùng | code-reviewer | bảng | DoD |

Nhóm A: không áp dụng, chưa trang nào dùng snippet.
- **Bàn giao:** snippet, script `matrix`, fixture.

### T02 — Áp vào mọi nơi in
- **Đầu vào:** T01, bảng mục 2.
- **Làm:** (1) TRƯỚC khi sửa: thêm vào script chế độ `places <out.json>` (tắt JS, lưu `innerHTML` các phần tử ở mục 2) và `diff <a> <b>`; lead chạy lấy mốc. (2) Sửa 18 chỗ. (3) Lead chạy `places` lại để so.
- **KHÔNG làm:** không đổi điều kiện `!= blank` (bộ lọc không xóa ký tự nên xét giá trị gốc là đủ); không đổi schema, class, CSS.
- **File được phép sửa:** `sections/countdown-timer.liquid`, `sections/newsletter-popup.liquid`, `sections/search-drawer.liquid`, `sections/site-footer.liquid`, `sections/trust-icons.liquid`, `blocks/header-text.liquid`, `blocks/_product-accordion.liquid`, `blocks/_product-videos.liquid`. Không stage: script ở T01.
- **LƯU Ý**
  1. `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/*.json`, `sections/*-group.json`, `config/settings_data.json` đang có thay đổi của NGƯỜI DÙNG: không sửa, không stage.
  2. Viết `<p …>{% render … %}</p>` liền nhau: khoảng trắng mới làm trượt N1.
  3. `site-footer`: lọc lúc IN, không ở dòng 39, vì `sf_nav_label` lấy từ biến này.
  4. Quên `inline` thì `<p>`, `<ul>` từ metafield đóng khung `<p>` bên ngoài.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T02-N1 | HTML ở các nơi in giống trước khi sửa | `diff` hai lần `places` trên 7 trang, `/?view=` + `qa-countdown-timer`, `qa-newsletter-popup`, `qa-search-drawer`, `qa-site-footer`, `qa-trust-icons`, `qa-hero`, và `/products/qa-action?view=qa-action-vid`: 0 khác biệt. Mỗi dòng mục 2 có ≥ 1 phần tử được so, thiếu thì dòng đó CHƯA KIỂM. Không tính: HTML ngoài các phần tử này; "từng ký tự" do AC-T01-N1 chứng minh | functional-qa | hai JSON, log | N1 |
| AC-T02-N2 | Trong theme editor, nội dung gõ bằng mọi nút định dạng hiện đúng; ô Content nối metafield Model vẫn hiện giá trị | người dùng gõ một lần ở Content của accordion và một tiêu đề footer, lưu; lead chép chuỗi đã lưu vào section thử, `matrix`: ra bằng vào. Không tính: tốc độ cập nhật khi đang gõ (câu hỏi 1) | người dùng | chuỗi đã lưu, log | N1, R1 |
| AC-T02-A1 | Tên truy cập của popup, `nav` footer, nút cuộn video không đổi (WCAG 4.1.2) | diff không chạm `newsletter-popup:17`, `site-footer:39–43`, `_product-videos:25`. Không tính: số dòng dịch chuyển | code-reviewer | file:dòng | DoD |
| AC-T02-R1 | Mọi nơi in setting richtext đi qua snippet | Grep `"type": "(inline_)?richtext"` trong `sections/`, `blocks/` (trừ `sections/qa-*`): 18 setting; lập bảng setting → dòng in; in thô ngoài bảng "Cố ý KHÔNG áp" = 0; `inline` khớp cột Kiểu | code-reviewer | bảng | R1 |
| AC-T02-R2 | Chỉ 8 file, mỗi đoạn diff ứng một dòng mục 2; công cụ sạch; §0.5: 0 P1 | `git diff --stat`; `theme check` 0 error mới; `validate_theme` sạch 8 file; `naming.cjs check` không thêm FAIL so với `dev`. Không tính: tên cũ (§5.1 Hiệu lực) | code-reviewer | log, bảng diff | R2 |

Nhóm P: đo ở AC-T03-P1. **Bàn giao:** 18 chỗ đã lọc, JSON mốc.

### T03 — Thử tấn công và đo máy chủ
- **Agent:** security-engineer chế độ 2, rồi perf-auditor (mỗi lúc một agent dùng storefront).
- **Làm:** ba AC đầu theo thứ tự; N2 CHỈ khi lead xác nhận quyền.
- **KHÔNG làm:** không sửa code theme. Mẫu lọt → liquid-builder sửa snippet, thêm mẫu vào mục 4, chạy lại `matrix`.
- **File được phép sửa:** không có file theme. Không stage: `sections/qa-safe-rich-text.liquid`, `templates/product.qa-sec-metafield.json`, `tools/qa/security-metafield.mjs` (đổi `PROBE`).
- **LƯU Ý**
  1. Fixture hiện nối `product.metafields…`; editor ghi `closest.product…value`: S1b phải thử đúng dạng editor ghi.
  2. `custom.model_info` là chữ MỘT dòng: mẫu có xuống dòng chỉ thử ở S1a.
  3. `delete` chỉ xóa khi giá trị bằng `PROBE`: không đổi `PROBE` giữa `create` và `delete`; luôn kết thúc bằng `delete`.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T03-N1 (S1a) | Không mẫu gõ sẵn nào vượt bộ lọc | `matrix` + ≥ 10 mẫu mới khác mục 4 (≥ 3 mẫu thẻ không cân): `window.__sec` = null, `[data-sec]` = 0, mọi phần tử con trong `[data-qa]` thuộc danh sách mục 3. Không tính: phần tử ngoài `[data-qa]` | security-engineer | mẫu, log | S1 |
| AC-T03-N2 (S1b, CHỜ QUYỀN) | Metafield thật nối bằng `closest.product.metafields.custom.model_info.value` không chạy script, hiện đúng chữ | `security-metafield.mjs` `create`, `check`, `delete` trên `qa-six-sizes`, `PROBE` = L1 + A1 + A3 + A4 + A14 + A15: `window.__sec` = null, `[data-sec]` = 0, chữ hiện chứa `A&B <3 "quoted" Đặng`, 0 link `javascript:` trong `.product-accordion__content`; `delete` đọc lại không còn. Không tính: nơi khác in cùng metafield (báo thành phát hiện mới) | security-engineer | log ba lệnh | S1, N2 |
| AC-T03-P1 | Bộ lọc không tăng thời gian máy chủ quá nhiễu | `STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node tools/qa/liquid-profile-file.cjs 193003979048 /products/qa-six-sizes 5 safe-rich-text` (đối chiếu mã theme với `docs/progress.md`): trung vị ms của `safe-rich-text` ≤ (lớn nhất − nhỏ nhất) của `totalMs` trong chính 5 lượt đó. Không tính: mạng, Lighthouse | perf-auditor | 5 dòng JSON | P1 |
| AC-T03-R1 | Không đổi file theme | `git status --short` trước và sau giống nhau. Không tính: file gitignored, `tools/qa/`, `docs/` | code-reviewer | hai log | DoD |

Nhóm A: không áp dụng, không đổi giao diện. Chưa có quyền: N2 CHƯA KIỂM, SEC-05 chưa đóng.

## 6. Câu hỏi mở
1. **Người dùng: chấp nhận có thể mất xem trước tức thời khi gõ?** Tài liệu yêu cầu setting in thẳng, không kèm Liquid khác, thì editor mới cập nhật tức thời (https://shopify.dev/docs/storefronts/themes/tools/online-editor). Biên bản chốt chưa ghi cái mất này; chưa thử thật.
   | Lựa chọn | Được | Mất |
   |---|---|---|
   | **A. Lọc cả trong editor (mặc định)** | một đường in; editor cũng an toàn | chữ có thể hiện chậm hơn khi gõ |
   | B. In thô khi `request.design_mode` | giữ xem trước tức thời | script trong metafield chạy trong phiên của người quản trị |
2. **Người dùng: gõ một lần đủ mọi nút định dạng** (gồm link mở tab mới, AC-T02-N2) để biết editor sinh thuộc tính gì. Mặc định: danh sách mục 3. Được: không đoán. Mất: một thao tác tay.
3. **Lead: "xuống dòng hiện đúng" (N2) nghĩa là gì?** Mặc định: giữ ký tự LF, trình duyệt hiện như dấu cách, giống hiện nay. Đổi LF thành `<br>`: được dòng tách riêng, mất N1 "giống từng ký tự".
4. **Lead: quyền ghi metafield.** Lead nói chưa có trả lời, nhưng `docs/progress.md` (mục Quyền, chưa commit) ghi người dùng "ok", FIX-40, một lần. Mặc định: CHƯA có tới khi lead xác nhận (mất: S1b chờ).

## Lịch sử
- 2026-12-23: lập bản đầu.
- 2026-12-23: T01 vòng 1. Lead chạy lại `matrix`: L 12/12, A 23/23. code-reviewer 0 P0/P1, 2 P2 nhận cả hai: giới hạn `target` (tên đích lạ giữ `window.opener`), trần số thuộc tính (không dựa vào giới hạn vòng `for`); thêm A21–A24. Cái mất: link có `target` khác hoặc hơn 4 thuộc tính hiện thành chữ. Đã sửa: `matrix` L 12/12, A 27/27. T01 QUA CỔNG (snapshot cùng lượt với T02, file không chung). Mốc HTML: `tools/qa/.state/fix-40/places-before.json`, 171 khóa, hai lần đo khác 0, phủ 16/18 chỗ. Hai tiêu đề của `search-drawer` không render ở cấu hình hiện tại (`overlay-group.json` không có menu, sản phẩm): AC-T02-N1 cho hai chỗ này CHƯA KIỂM, chứng minh bằng đọc code ở AC-T02-R1. 
- 2026-12-23: T02 áp 18 chỗ, 8 file: `diff` 171 khóa khác 0; code-reviewer 0 P0/P1. AC-T02-N2 CHỜ NGƯỜI.
- 2026-12-23: T03 (security-engineer): N1 ĐẠT, thêm 20 mẫu B1–B20, 0 lọt; N2 ĐẠT với metafield thật dạng `closest.product…value`, đối chứng in thô cùng giá trị thì script chạy, metafield đã xóa; P1 ĐẠT, trung vị 0,81 ms (biên nhiễu `totalMs` rộng 124 ms nên ngưỡng yếu). P2 chấp nhận: metafield có thẻ hở thì thẻ đóng của đoạn bao hiện thành chữ (`x</p>`), chỉ gặp với HTML lỗi. Chưa kiểm: Firefox, WebKit, metafield `rich_text_field` và nhiều dòng thật.
- 2026-12-23: lead DUYỆT G2a. Câu 1: người dùng CHỐT A (lọc cả trong editor). Câu 2: hỏi người dùng sau T02. Câu 3: giữ ký tự LF. Câu 4: người dùng ĐÃ cho phép ghi tạm metafield thử lên một sp `qa-test`, một lần, xóa ngay; AC-T03-N2 không còn chờ quyền.
- 2026-12-23: AC-T02-N2 KHÔNG ĐẠT (ảnh của người dùng): trong theme editor Shopify bọc giá trị setting bằng `<!-- BEGIN setting: <id>.content -->` … `<!-- END setting: <id>.content -->`, bộ lọc in chúng thành chữ. Storefront không có hai dấu này, không bị. Chuỗi editor lưu: `<ul><li>`, `<strong>`, `<em>`, `<a href title>`, `<a href target="_blank" title>`: storefront ra y nguyên. Chưa có gạch chân, `<br>`. Nguyên nhân gốc: mục 3 thiếu dữ kiện (kế hoạch). Sửa: giữ comment khi phần trước `>` đầu tiên bắt đầu đúng bằng `!-- BEGIN setting: ` hoặc `!-- END setting: ` và kết thúc bằng ` --`; comment như vậy luôn trơ vì không chứa `>`. Thêm mẫu L13–L15, A25–A28. Nhánh `fix/FIX-40-editor-setting-markers`.
- 2026-12-23: vòng sửa 1 (dấu BEGIN/END) xong: trước sửa L13, L15 FAIL; sau sửa L 15/15, A 31/31, B 20/20; code-reviewer 0 P0/P1. Người dùng lưu thêm Shift+Enter (`<br/>`, đúng) và Ctrl+U: editor ghi `<span style="text-decoration:underline">`, storefront hiện thành chữ → vòng sửa 2: `span` nhận đúng một giá trị `style` này; mẫu L16–L17, A29–A32. Chờ người dùng lưu ba kiểu trộn (đậm, nghiêng, link có gạch chân).
- 2026-12-23: vòng sửa 2 xong. Trước sửa L16, L17 FAIL; sau sửa L 17/17, A 35/35, B 20/20, `places` khác 0 (lead chạy lại `matrix`: như trên). Trang `/products/qa-six-sizes` ra nguyên văn 582 ký tự người dùng lưu, gồm gạch chân trộn đậm, nghiêng (editor đặt span bọc ngoài). code-reviewer 0 P0/P1. Link có gạch chân: người dùng chưa gắn link, chỉ có mẫu tự viết L17. AC-T02-N2 CHỜ NGƯỜI xem lại editor sau khi sửa.
- 2026-12-23: người dùng xem lại theme editor sau khi sửa: "ổn" → AC-T02-N2 ĐẠT (trừ link có gạch chân; tốc độ cập nhật khi gõ: người dùng không nêu). Merge dev e7f2426; theme check 0 error; 12 file người dùng nguyên; JSON store khớp máy 97/97.
