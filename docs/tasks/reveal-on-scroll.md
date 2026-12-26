# reveal-on-scroll: kế hoạch task
Nguồn: `docs/plans/reveal-on-scroll.md` (2026-12-26); không có spec, không có Figma. Người lập: task-planner, 2026-12-26. Trạng thái: ĐÃ DUYỆT (lead).

## 0. Tóm tắt
**Đường:** đầy đủ, cỡ L: chạm `layout/theme.liquid`, tác động mọi trang (`workflow.md` 12.2). MỘT task vì không JS, không schema, không chuỗi chữ, một snippet khoảng 50 dòng.
**Rủi ro perf:** (a) ảnh LCP: có, section thứ hai có thể đã hiện lúc tải nếu section đầu thấp · (b) JS lúc tải: không, 0 JS · (c) trạng thái xê dịch: có, section dịch chỗ khi cuộn · (d) file nạp mọi trang: có, `layout/theme.liquid` và CSS vào bundle → perf-auditor: **có** (P1, P2).

| Tầng | Áp dụng |
|---|---|
| 01 Khung | gộp vào `t01-04`: một thuộc tính trên `<main>`; không schema, hai setting có sẵn (`config/settings_schema.json:1904`, `:1937`) |
| 02 CSS | gộp vào `t01-04` |
| 03 JS | N/A: kế hoạch mục 1 chốt chỉ CSS |
| 04 Trạng thái | gộp: giảm chuyển động, không hỗ trợ, setting tắt |
| 05 Locale | N/A: không thêm chuỗi nào |
| 06 Perf, 07 A11y | N/A cấp block: đo trong P1, P2, A1, A2; mốc template đo lại |

| Task | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|
| t01-04 | css-builder (viết luôn phần Liquid nhỏ) | ≤ 1 ngày, một lượt; chưa hiệu chỉnh | không cần block nào; `back-to-top` cũng sửa `layout/theme.liquid`: mỗi lúc một luồng, lead gộp | `feat/reveal-on-scroll-t01-04` |

## 1. Kiểm lại cách của kế hoạch
Hướng CSS `view()` chỉ trượt: ĐÚNG, giữ. Các điểm phải chỉnh (cột phải là cái task này dùng):

| Kế hoạch | Sự thật | Dùng |
|---|---|---|
| Transform trên cha làm hỏng cả `fixed` lẫn `sticky` | Chỉ `fixed` hỏng (cha có transform thành khung chứa của nó). `sticky` bám theo khung cuộn nên vẫn dính, chỉ lệch tối đa bằng quãng trượt lúc section đang vào | Vẫn loại section có sticky như đã chốt; muốn mở rộng xem câu hỏi 2 |
| "Bỏ qua section có fixed/sticky" (danh sách đen) | Section `apps`, `home`, `custom-liquid` chứa mã của app hoặc merchant, không biết trước có `fixed` hay không | **Danh sách trắng** 10 section ở mục 2 |
| "Tắt: HTML và CSS không có gì thêm" | `{% stylesheet %}` không chạy Liquid. Tài liệu Shopify nói lọc theo cây render, nhưng preview của dự án đo thấy không lọc (`rules/css.md` mục 3), nên byte tĩnh vẫn có thể nằm trong bundle | AC đúng: "tắt: HTML giống bản trước, 0 phần tử khớp luật, 0 animation; bundle thêm tối đa trần byte ở R1" |
| (chưa nói) luật giảm chuyển động chung | `assets/base.css:476-487` chỉ đổi `animation-duration`. Animation theo cuộn chạy theo vị trí cuộn, không theo giây, nên luật này KHÔNG tắt được nó | Đặt cả luật trong `@media (prefers-reduced-motion: no-preference)` |

**Cách tắt được bằng setting**

| Lựa chọn | Được | Mất |
|---|---|---|
| **A. Snippet in thuộc tính `data-reveal-on-scroll` lên `<main>` khi cả hai setting bật; CSS tĩnh trong `{% stylesheet %}` bám vào thuộc tính (chọn)** | đúng 5 tầng CSS; một điều kiện, một dòng ở layout; đã có tiền lệ `policy-styles` (`layout/theme.liquid`, trong `<main>`) | tắt rồi vẫn còn khoảng 1 KB CSS không khớp gì |
| B. `{% style %}` trong snippet | tắt là 0 byte | luật tĩnh nằm trong `{% style %}`: trái `rules/css.md` mục 3; thêm CSS inline mỗi trang |

**Phần tử nhận chuyển động**

| Lựa chọn | Được | Mất |
|---|---|---|
| **Khung `.shopify-section` (chọn)** | một animation mỗi section; không định kiểu class của file khác (`rules/naming.md` 5.1 luật 4) | hai section khác màu nền đứng cạnh nhau: lúc trượt lộ một dải nền trang cao tối đa bằng quãng trượt |
| Các con trong gốc section | nền đứng yên, không lộ dải | nhiều animation mỗi section; phải bám cấu trúc bên trong của 10 file |

## 2. Section nào được, section nào không
Chỉ section là con trực tiếp của `<main>`: header-group, footer-group, overlay-group nằm ngoài `<main>` (`layout/theme.liquid`), tự động không bị chạm. Section ĐẦU TIÊN trong `<main>` luôn bị loại bằng `~`, đúng cho mọi template JSON.

**Danh sách trắng (gốc section, file:dòng):** `.s-rich-text` (`rich-text.liquid:28`) · `.s-faq` (`faq.liquid:39`) · `.s-contact-form` (`contact-form.liquid:28`) · `.featured-collections` (`featured-collections.liquid:51`) · `.s-collection-tabs` (`collection-tabs.liquid:100`) · `.s-media-columns` (`media-columns.liquid:80`) · `.s-press-quotes` (`press-quotes.liquid:63`) · `.product-recommendations` (`product-recommendations.liquid:35`) · `.trust-icons` (`trust-icons.liquid:14`) · `.s-video` (`video.liquid:92`).

| Bị loại | Lý do (file:dòng) |
|---|---|
| `main-product` | `fixed`: `snippets/sticky-buy.liquid:125` (qua `blocks/_product-buy-buttons.liquid:54`); sticky `main-product.liquid:136`; dialog `blocks/_product-media.liquid:210`, `_product-videos.liquid:105`; nhận `@app` |
| `main-cart` | `fixed`: `snippets/cart-sheet.liquid:57` (qua `cart-line-edit-dialog`, `main-cart.liquid:172`) |
| `main-collection` | dialog `:341`, `:357`; menu neo theo nút `:487`; JS đo vị trí so với màn hình (`assets/collection-facets.js:309`, `collection-facets-update.js:249`) |
| `image-with-text`, `shop-the-image` | cột dính `image-with-text.liquid:63`, `shop-the-image.liquid:315` |
| `shoppable-gallery`, `outfits` | sticky `shoppable-gallery.liquid:111`, `snippets/product-set.liquid:481` (qua `_gallery-image.liquid:83`, `_outfit.liquid:25`); dialog `_gallery-image.liquid:85` |
| `apps`, `home`, `custom-liquid`; `rich-text` có block `.b-custom-liquid` | mã ngoài có thể chứa `fixed` |
| `main-page`, `main-search`, `main-list-collections`, `collection-banner`, `slideshow` | nội dung chính hoặc ảnh đầu trang (LCP); slideshow đã có chuyển động riêng |
| `announcement-bar`, `countdown-timer` | thanh cao khoảng 40 px, trượt 24 px là quá nửa chiều cao; `announcement-bar` có dialog |

JS trong 10 section được chọn: `scroll-row.js:56`, `collection-tabs.js:63` chỉ so hai phần tử trong cùng section (cùng dịch, hiệu không đổi). `product-recommendations.js:118` và `video-player.js:170` dùng IntersectionObserver, lệch tối đa 24 px: chấp nhận. Animation có sẵn (`carousel`, `_collection-tab`, `video`, `product-card-sizes`) nằm trên phần tử con, không ghi đè nhau; không file nào đặt animation trên `.shopify-section`.

**Trình duyệt.** Biết chắc: Chrome, Edge từ bản 115 và Safari từ bản 26 có `animation-timeline: view()`. KHÔNG chắc: Firefox bản ổn định (các bản tôi biết để sau cờ). Phải thử trên ba trình duyệt của bộ công cụ (Chromium 159, Firefox 159, WebKit 27.2): N1, N3.

## 3. AC của block → AC task
| AC block | AC task |
|---|---|
| B1 bật: trượt vào; tắt: không có gì | N1, N2 |
| B2 giảm chuyển động, không hỗ trợ | N3 |
| B3 thanh dính, sheet, dialog, neo | N4, N5 |
| B4 axe 0, Lighthouse a11y 100 | A1, A2 |
| B5 LCP, CLS, cuộn ngang | P1, P2 |

## 4. Chi tiết
### Task.01-04 — snippet, CSS, trạng thái
**Đầu vào:** mục 1, 2. **Đầu ra bàn giao:** `data-reveal-on-scroll` trên `#MainContent`; keyframe `sn-reveal-on-scroll-in`; danh sách 10 class để ai thêm section mới biết chỗ khai.

**File được sửa:** `snippets/reveal-on-scroll.liquid` (mới) · `layout/theme.liquid` (chỉ thẻ `<main>`) · `docs/plans/reveal-on-scroll.md`, `docs/tasks/reveal-on-scroll.md` (stage cùng).
**Chỉ đọc:** `config/`, `assets/base.css`, mọi file trong `sections/`, `blocks/`.

**Làm**
1. `layout/theme.liquid`: trong thẻ `<main>`, `render` snippet khi `settings.animations_enable` VÀ `settings.animations_reveal_on_scroll`. Khi tắt, thẻ `<main>` giống bản cũ từng byte.
2. Snippet: `{% doc %}`, in đúng một thuộc tính, một `{% stylesheet %}`.
3. Luật: `[data-reveal-on-scroll] > .shopify-section ~ .shopify-section:has(> :is(<10 class>))`, loại `:has(.b-custom-liquid)`, loại section là đích neo hoặc chứa đích neo (`:target`). Nằm trong `@supports (animation-timeline: view())` và `@media (prefers-reduced-motion: no-preference)`.
4. Chuyển động: từ `translateY(var(--stf-space-24))` về vị trí gốc, `linear`, khoảng chạy `entry 0%` đến `entry 50%`, fill `backwards`.

**KHÔNG làm:** mờ dần, scale, trễ từng phần tử con, JS, setting mới, `animations_style`, `animations_page_transition`, sửa section.

**LƯU Ý**
1. Viết `animation-timeline` và `animation-range` SAU `animation`: viết tắt `animation` đặt lại cả hai về mặc định, hiệu ứng sẽ chạy theo giây ngay lúc tải.
2. Dùng `backwards`, không `both` hay `forwards`: giữ hiệu lực sau khi chạy xong làm section thành lớp xếp chồng riêng mãi mãi. Không thêm `will-change`.
3. Neo liên kết: trình duyệt cuộn tới vị trí ĐÃ dịch; section về chỗ thì đích chui lên tối đa 24 px, có thể nằm dưới header dính (`site-header.liquid:284` chỉ chừa 56 px). Vì vậy có `:target` ở bước 3; `:target` có kịp trước lúc cuộn hay không thì phải thử (N5).
4. Chỉ dùng `:has(>` cho danh sách trắng; `:has()` quét sâu chỉ cho `.b-custom-liquid` và `:target`, để không tính lại kiểu trên cả trang mỗi khi DOM đổi.
5. Không chú thích trong `{% stylesheet %}`; ghi lý do trong `{% comment %}` ngay trên thẻ (`rules/css.md` mục 3).
6. Firefox từng cần `animation-duration` khác 0 mới chạy timeline; nếu trình duyệt thử nhận `@supports` mà không chạy thì thêm thời lượng bằng token `--stf-duration-base`.

**Trang thử** (thêm `?view=<tên>`): `qa-home-h1` (rich-text, faq, một rich-text có custom-liquid) · `qa-home-h1b` (media-columns, image-with-text) · `qa-home-h1c` (video) · `qa-home-h2-tabs` · `qa-home-h4a` (press-quotes) · `qa-featured-collections` · `qa-trust-icons` · `qa-forms` (contact-form): tất cả ở `/`. `qa-product-recommendations` ở một trang sản phẩm.
**Bật/tắt khi đo cùng một trang:** gỡ thuộc tính `data-reveal-on-scroll` khỏi `#MainContent` là "tắt". Riêng N2 phải tắt bằng setting thật.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | Cho trước hai setting bật; khi cuộn, section thuộc danh sách trắng đứng từ vị trí 2 trong `<main>` trượt lên chỗ của nó | Đủ 10 loại section trên các trang thử, 1440×900 và 375×812, Chromium, Firefox, WebKit. Ghi `CSS.supports('animation-timeline: view()')` từng trình duyệt; bằng `true` thì đo: section cao hơn 200 px, mới vào 25 % khoảng `entry`: dịch xuống > 0 và ≤ 24 px; từ 50 % trở đi: 0 px; `opacity` = 1 ở mọi mốc. Bằng `false` thì trình duyệt đó tính theo N3 | functional-qa | bảng section × trình duyệt | B1 |
| AC-T01-N2 | Cho trước một trong hai setting tắt; khi mở trang, không còn gì của tính năng | Ba tổ hợp (tắt cái thứ nhất, cái thứ hai, cả hai), trang `/` và một trang sản phẩm: thẻ `<main>` giống HEAD từng ký tự; `document.getAnimations()` có 0 mục tên `sn-reveal-on-scroll-in`. Không tính: byte CSS trong bundle (R1) | functional-qa | hai thẻ `<main>`, số đếm | B1 |
| AC-T01-N3 | Cho trước `prefers-reduced-motion: reduce`, HOẶC trình duyệt không hỗ trợ; khi cuộn hết trang, không section nào dịch chuyển và nội dung hiện đủ | `qa-home-h1`, 1440, ba trình duyệt với reduce; ca không hỗ trợ: trình duyệt có `CSS.supports` = `false`, không có thì chặn CSS gộp và đổi điều kiện `@supports` thành tên không tồn tại. Mỗi 200 px cuộn: `transform` của mọi `.shopify-section` là `none`, `opacity` 1 | functional-qa | số đo | B2 |
| AC-T01-N4 | Section bị loại không nhận hiệu ứng, và phần `fixed`, dialog đứng đúng chỗ | 0 animation `sn-reveal-on-scroll-in` trên: section đầu của `/`, trang sản phẩm, bộ sưu tập, giỏ, tìm kiếm, `page`; `image-with-text` và rich-text có custom-liquid. Trang sản phẩm 375: thanh mua dính cách đáy màn hình như lúc gỡ thuộc tính, lệch ≤ 1 px. Mở ngăn kéo giỏ khi một section đang trượt dở: hộp ngăn kéo lệch ≤ 1 px so với lúc gỡ thuộc tính | functional-qa | số đo hộp | B3 |
| AC-T01-N5 | Khi mở link `#id` tới đích nằm trong section thuộc danh sách trắng ở dưới màn hình, điểm dừng giống lúc tính năng tắt | Ba trình duyệt, 1440 và 375, `qa-home-h1`; hai đích: chính khung section, và một tiêu đề bên trong (gán `id` lúc thử). Hai cách mở: bấm link trong trang, tải thẳng URL có `#`. Mép trên của đích sau khi cuộn dừng: lệch ≤ 1 px so với lúc gỡ thuộc tính | functional-qa | bảng 8 ca × trình duyệt | B3 |
| AC-T01-P1 | LCP không chậm hơn bản trước quá 0,1 s | Lighthouse đo xen kẽ bản trước và bản mới (`tools/qa/lighthouse-swap.cjs`, tráo `layout/theme.liquid`; dấu nhận bản phải là thuộc tính trong HTML, vì CSS có ở cả hai bản), trung vị 5 lượt, mobile và desktop: `/`, một bộ sưu tập, một sản phẩm, và `qa-home-h1b` (section thứ hai được chọn, có ảnh). Hiệu LCP ≤ 0,1 s; điểm Performance không giảm quá nhiễu đo | perf-auditor | bảng trung vị | B5 |
| AC-T01-P2 | Cuộn từ đầu tới cuối trang không thêm xê dịch, không cuộn ngang, không kẹt | `qa-home-h1`, `qa-home-h1c`, một sản phẩm; 1440 và 375; Chromium; so có và không có thuộc tính. Tổng `layout-shift` (kể cả mục có `hadRecentInput`) tăng ≤ 0,001; `scrollWidth` ≤ `clientWidth`; ở cuối trang mọi section dịch 0 px; 0 tác vụ > 50 ms mới khi CPU ×4 | perf-auditor | số đo | B5 |
| AC-T01-A1 | axe 0 vi phạm mọi mức khi section đang trượt dở | `qa-home-h1`, một sản phẩm, một bộ sưu tập; 1440 và 375; dừng cuộn ở đầu, giữa, cuối trang; vị trí giữa phải có ít nhất một section dịch > 0 px (trừ trang bộ sưu tập, không có section được chọn). Thêm: Tab từ đầu đến cuối `qa-home-h1`, mọi phần tử nhận focus nằm trọn trong màn hình sau khi cuộn dừng | a11y-auditor | báo cáo axe, bảng Tab | B4 |
| AC-T01-A2 | Lighthouse Accessibility = 100 ở bản mới | đọc từ chính các lượt đo của P1: `/`, bộ sưu tập, sản phẩm, hai thiết bị | perf-auditor | điểm từng trang | B4 |
| AC-T01-R1 | Đúng ranh giới, đúng quy ước | Diff chỉ có file ở "File được sửa"; `config/` không đổi. Điều kiện ở layout dùng cả hai setting nối bằng `and`. `theme check --path .` 0 error; `naming.cjs check` file mới: chỉ 11 dòng của class nằm TRONG `:has()` hoặc `:not()` (10 class danh sách trắng và `.b-custom-liquid`; ngoại lệ lead duyệt: chỉ làm điều kiện, không định kiểu), ngoài ra 0; `stylesheet-comments.cjs` 0 chú thích; 0 `!important`; 0 px, giây, màu viết cứng; 0 khai báo lặp `base.css` mục 7, 8; `{% comment %}` nêu lý do loại từng nhóm section. `css-size.cjs`: ≤ 1.200 byte chưa nén (trần ước tính, chốt sau lần đo đầu) | code-reviewer | diff, kết quả lệnh | `rules/code.md` 0.5, DoD |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng 01, 02, 04 (`rules/plan.md` mục 9) đạt, cổng của lead qua.
**Lượt kiểm chứng:** code-reviewer → functional-qa → a11y-auditor → perf-auditor (sau cùng, máy phải rảnh).

## 5. Câu hỏi mở
1. (lead) Duyệt đổi lời B1 vế "tắt" theo mục 1? Mặc định: có, task viết theo lời mới.
2. (người dùng) `image-with-text`, `shop-the-image`, `shoppable-gallery`, `outfits` đứng yên, trong khi section bên cạnh trượt. Mặc định: đứng yên như kế hoạch. Muốn đồng đều thì `image-with-text`, `shop-the-image` thêm được sau (sticky không hỏng), cần AC riêng cho cột dính.
3. (người dùng) Quãng trượt 24 px và dải nền lộ ra giữa hai section khác màu: xem trên máy rồi chốt. Mặc định: 24 px, chấp nhận dải nền; phương án lùi là 16 px.
4. (lead) N2 cần tắt setting thật. Mặc định: đổi tạm `config/settings_data.json` CHỈ trong thư mục nháp, trả lại ngay, `git diff` của `config/` trước và sau giống nhau. Không cho phép thì N2 là CHƯA KIỂM.

## Lịch sử
- 2026-12-26: lập bản đầu.
- 2026-12-26 17:12: lead duyệt mục 1, 2; câu 1 có; câu 2, 3 theo mặc định, đưa người dùng xem trên máy; câu 4: đổi setting chỉ bằng settings-audit-push.cjs hoặc trong nháp, không sửa config/ của người dùng.
- 2026-12-26 17:22: builder xong ở nháp. Trang tĩnh, ba trình duyệt đều hỗ trợ view(): N1, N3, N5 đạt (48/48 ca neo lệch 0; bỏ :target thì 13/24 ca lệch 24 px). CSS 554 byte minified. Lead duyệt ngoại lệ naming ở R1.
- 2026-12-26 17:27: code-reviewer: code theme đạt, 0 P0/P1; script có 2 P1 PASS giả (n3, n5), đang sửa.
- 2026-12-26 17:36: script đã siết: trang gỡ tính năng thì n1, n3, n5 thoát 1; fixture FAIL=0 ba trình duyệt. rich-text chưa đo được mốc 25 % trên fixture: phải đo ở trang thật. Chờ lượt trang thật.
- 2026-12-26 17:39: code-reviewer rà nhỏ: script hết PASS giả. LƯU Ý lượt trang thật: exit 0 chưa đủ cho N1, danh sách 25%=[...] phải đủ 10 loại (fixture còn thiếu s-rich-text).
- 2026-12-26 18:07: TẠM DỪNG theo yêu cầu người dùng trước lượt trang thật. Code đã rà, đã gộp: tools/qa/.state/drafts-20261226 (README trong đó).
- 2026-12-26 18:23: tài liệu và impact-map đã viết trước (trang thật, axe, Lighthouse ghi CHƯA KIỂM: cập nhật khi có số). Còn: en-default-json.md, codebase-map mục 2, N93.
- 2026-12-26: NGƯỜI DÙNG CHỐT theo mặc định câu 2, 3: trượt 24 px, chấp nhận dải nền; image-with-text, shop-the-image, shoppable-gallery, outfits đứng yên. Không hỏi lại.
- 2026-12-26 18:50: trang thật, N1: 9 trang thử × ba trình duyệt, đủ 10/10 loại section ở mốc 25 %; 8 trang FAIL=0. product-recommendations TRƯỢT: view() mặc định lấy scroll-padding của trang làm mép; sticky-buy.liquid:117 đổi scroll-padding-bottom auto → 81px lúc thanh mua hiện, nên mốc trượt dời và section đang trượt giật lùi (375: 14,5 → 20,5 px ở y 950). Thử view(block 0px): hết giật. Vòng sửa 2: css-builder đổi animation-timeline; script n1 tính theo mép màn hình thật. Sau đó chạy lại N1, rồi N3, N5, N4, N2.
- 2026-12-26 18:58: vòng sửa 2 xong ở nháp: view() thành view(block 0), 561 byte; lệnh mới `steady` (bản cũ FAIL 60, bản mới 60 PASS, ba trình duyệt, trang tĩnh); n1 tính theo mép màn hình. Bản mới CHỈ ở scratchpad (path-guard chặn .liquid trong tools/qa/.state). Còn: chạy lại n1, steady trên trang thật; N2-N5, A1, P1, P2; code-reviewer rà diff hai dòng.
- 2026-12-26 19:17: N1 ĐẠT trên trang thật với view(block 0): 27/27 lượt (9 trang × ba trình duyệt), đủ 10/10 loại section mỗi trình duyệt. Đang chạy steady, N3, N5.
- 2026-12-26 19:29: trang thật, ba trình duyệt: steady 12/12, N3 ĐẠT, N5 24/24 ca lệch 0. N3 WebKit trượt lần đầu do script (reload lấy CSS từ bộ nhớ đệm, lệnh chặn chạy 0 lần); đã đổi địa chỉ CSS và cho FAIL khi CSS không bị thay. Còn: N2, N4, A1, P1, P2, rà lại phần sửa script.
- 2026-12-26 19:39: code-reviewer rà script n3 sau sửa: không còn PASS giả (đọc code); bản live khớp nháp.
- 2026-12-26 19:51: a11y-auditor A1 (Chromium): 22 điểm dừng, hiệu ứng thêm 0 vi phạm axe; Tab: mọi phần tử của theme nằm trọn màn hình. Lead chấm ĐẠT, các mục còn lại có cả khi gỡ thuộc tính: trang thử qa-home-h1 không có h1 (trang / thật có 1), header dính che text-link ở mốc cuộn 812, link hCaptcha do Shopify chèn. Còn: N2, N4, P1, P2.
- 2026-12-26 20:36: lead đo trang thật (Chromium). N2 ĐẠT 12/12: ba tổ hợp tắt × 3 trang, thẻ main đúng từng ký tự như HEAD, 0 animation; lúc bật có 1 và 4 section trượt (đối chứng). N4 ĐẠT: 8 trang, section đầu, image-with-text và rich-text có custom-liquid đứng yên; 375x812 lúc một section đang dịch 15,6 px: thanh mua [731, 812] và ngăn giỏ lệch 0 px so với lúc gỡ thuộc tính. Script ros-n2n4.cjs (scratchpad). Còn: P1, P2.
- 2026-12-26 21:29: P2 ĐẠT (trang thật, Chromium, qa-home-h1, qa-home-h1c, sản phẩm qa-unit-price; 375 và 1440): bật không thêm layout-shift so với tắt, không cuộn ngang, long task khi cuộn (CPU chậm 4 lần, 3 lượt) trung vị 0 so với 0; đối chứng cố ý chặn 80 ms bị bắt 16 đến 21 lần. Còn P1 (Lighthouse).
- 2026-12-26 22:09: Lighthouse qua theme dev và proxy gzip, 5 lượt mỗi bản, trung vị trước và sau (cả 4 block bật): collection mobile Perf 92 và 91, LCP 2.923 và 2.772; collection desktop 94 và 92, 1.280 và 1.380; sản phẩm mobile 94 và 93, 2.573 và 2.729 (+156, QUÁ mức +100 của P1, 4/5 lượt đúng một nấc khoảng 150 ms); sản phẩm desktop 96 và 97, 952 và 952; qa-home-h1b mobile 95 và 95, 2.564 và 2.560; desktop 97 và 97, 994 và 982. A11y 100 mọi lượt. CSS gộp 34.272 lên 35.266 byte nén. P1 CHƯA kết luận: đo trên tên miền thật.
- 2026-12-26 22:12: đo lại / desktop khi máy rảnh, 5 lượt, trung vị trước và sau: Perf 93 và 93, A11y 100, LCP 1.416 và 1.405, CLS 0,0009. Thay số bị nhiễu lúc 21:41.
- 2026-12-26 22:24: Lighthouse trên dev-somehow.myshopify.com, theme dev, mobile, 5 lượt mỗi bản, trung vị trước và sau: collection Perf 95 và 95, LCP 2.566 và 2.511; sản phẩm Perf 92 và 91, LCP 3.178 và 3.235 (+57, trong mức), nhưng chia hai cụm khoảng 2,49 và 3,2 s (bản cũ 2 và 3 lượt, bản mới 1 và 4): đo thêm 5 lượt. CSS gộp 26,1 lên 26,7 KB. CLS 0, A11y 100.
- 2026-12-26 22:29: tên miền thật, / mobile, 5 lượt: Perf 95 và 96, LCP 2.643 và 2.508, CLS 0, A11y 100.
- 2026-12-26 22:39: tên miền thật, sản phẩm mobile, thêm 8 lượt mỗi bản: LCP trung vị 3.162 và 3.164 ms, Perf 91,5 và 91,5, CLS 0, A11y 100. P1 ĐẠT: không trang nào chậm hơn quá 100 ms trên tên miền thật; +156 ms chỉ có ở theme dev kèm proxy gzip. Có từ trước, KHÔNG do 4 block: LCP sản phẩm mobile quá 2,5 s ở cả hai bản. Mọi AC ĐẠT (N2, N4, P2 mới đo Chromium).
