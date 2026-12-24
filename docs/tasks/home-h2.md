# home-h2: task (PRD-24)
Nguồn: `docs/plans/home-h2.md` (ĐÃ CHỐT), 2026-12-24, task-planner. Trạng thái: ĐÃ DUYỆT (lead, 2026-12-24).

## 0. Tóm tắt
**H2a ĐẦY ĐỦ** (JS mới). **H2b ĐẦY ĐỦ**, không phải nhanh như kế hoạch §9: trượt 12.2 (3) 10 setting, (4) ảnh có thể là LCP, (5) dữ liệu sản phẩm. Không có JS mới nên vẫn một task, bỏ functional-qa.
**Rủi ro perf:** (a) ảnh LCP: có, khi section đứng đầu; (b) JS lúc tải: có, module, chỉ trang có section; (c) xê dịch: có, đổi tab; (d) file nạp mọi trang: không → perf-auditor: CÓ, ở Task.06.

|Task|Nhánh `feat/PRD-24-home-h2-…`|Agent|Chờ|
|-|-|-|-|
|a khung, nội dung, style `collection-tabs`|`t01-02-collection-tabs`|liquid → css|duyệt mục 0, 1|
|b hành vi, trạng thái|`t03-04-collection-tabs`|js → css|a|
|c `shop-the-image`|`t01-02b-shop-the-image`|liquid → css|a (chung locale)|
|06 perf chung|chỉ khi đổi file|perf-auditor|a, b, c|

05: gộp vào a, c (chỉ có locale `en`). 07: mốc template. Mỗi task ≤ 1 ngày.
AC block → task: N1→a N1, b N1, N2; N2→b N3; N3→a N2, b N5; N4→c N1, N2; A1, P1, R1→AC cùng nhóm của a, b, c; P1→thêm 06.

## 1. Lệch với kế hoạch (lead quyết; task viết theo cột Đề xuất; mã L, C, J… là bài học)
|#|Kế hoạch|Sự thật|Đề xuất|
|-|-|-|-|
|D1|§4 dùng `connectTabs` nguyên trạng|Chưa có panel thì lỗi ngay lúc nối (`panelOf` trả `null`). `click` không `preventDefault`; Ctrl + bấm vẫn đổi tab. Không đặt `aria-selected`, `tabindex` ban đầu; ẩn panel cũ ngay khi chọn|Dùng được, không sửa: tạo đủ panel rỗng TRƯỚC khi nối; lọc `click` ở pha capture trên gốc; hiện lại panel cũ trong `product-tabs:select` (đồng bộ, trước khi vẽ)|
|D2|§2 section in panel tab đầu|Section không đọc setting của block|Bảng dưới, cách A|
|D3|§4 "`product-card` tự chạy lại (custom element)"|Sai: nó nghe ở `document`, `<script>` nằm trong thẻ, mà DOMParser không chạy script: tab đầu trống thì mất nút thêm nhanh. `scroll-row` bỏ cuộc nếu gắn lúc danh sách rỗng|Gốc mang `data-product-card-src`, `data-scroll-row-src`; JS `import()` cả hai sau lần chèn đầu (file tự chống chạy hai lần). Thẻ vào hàng TRƯỚC, gắn hàng sau|
|D4|§4 `id_prefix` theo `collection.id`|Hai section cùng bộ sưu tập thì trùng `id` và `name` radio của swatch|File thẻ in tiền tố cố định `tab-cards-scope`; JS thay chuỗi đó bằng `id` của tab trước khi phân tích HTML|
|D5|§3 trường `title`|`media-caption` nhận `subheading, heading, text, link_label, link`, không có `title`|Giữ id `title`, truyền `heading: section.settings.title`; không thêm `subheading`|
|D6|§4 "không xê dịch"|Thẻ cao thấp theo tên, swatch; tab trống, lỗi thấp hẳn|Carousel: giữ chiều cao lớn nhất đã thấy qua biến CSS. Grid: theo nội dung (giữ thì tab ít sản phẩm để lại khoảng trống lớn)|
|D7|§0 nạp trước khi hover hoặc focus|Chỉ tab đang chọn nhận Tab, mũi tên thì chọn luôn: focus không bao giờ đến trước|Chỉ nạp trước khi rê chuột|
|D8|§5 `transition` khi đổi panel|`base.css` ẩn `[hidden]` bằng `!important`|Panel vào dùng `@starting-style`, chỉ khi gốc có `data-upgraded` (không mờ dần lúc tải trang)|

**D2: in tab đầu thế nào**
|Cách|Được|Mất|
|-|-|-|
|**A. Block in tab kèm `data-tab-handle="<handle>"`; section capture, `split` lấy handle đầu, `collections[handle]` (chọn)**|Một hàng tab liền nhau, đúng mẫu ARIA; chỉ in thẻ của một bộ sưu tập; cùng kiểu với `media-tokens`|Section dựa vào chuỗi đánh dấu của block|
|B. Block in cả tab lẫn panel|Không cần đánh dấu|Block không biết mình đứng đầu nên in thẻ mọi tab (kế hoạch đã loại); tab, panel xen kẽ: thứ tự Tab và `tablist` sai tới khi JS dời DOM|

Chấp nhận: chuỗi có dấu nháy, chữ merchant đã `escape` không giả được. `collections[handle]` chưa tra được trang tài liệu riêng: a-N1 chứng minh, sai thì DỪNG.
**product_list:** mảng, hoặc `blank` khi chưa chọn hay sản phẩm không còn hiện; có `.count`; `limit` là trần chọn trong editor (tài liệu Shopify). Dùng `products` khi `.count > 0`, không thì `collection.products` với `limit: 8`.

## 2. Hợp đồng DOM/JS
```
collection-tabs.s-collection-tabs.color-{id}#CollectionTabs-{section.id}
  [data-layout="carousel|grid"][data-tabs-src][data-product-card-src][data-scroll-row-src][data-card-sizes][data-limit]
  [data-text-loading][data-text-loaded][data-text-error][data-text-empty]
  [div.__heading > header-text id "heading"]
  div.__tabs[role="group"][aria-label][data-collection-tabs-list]
    a.b-collection-tab#CollectionTab-{section.id}-{block.id}[href][data-collection-tab=""][data-tab-handle][data-view-all][block.shopify_attributes]
  p.visually-hidden[role="status"][data-collection-tabs-status]
  div.__panels[data-collection-tabs-panels]
    div.__panel[data-collection-tabs-panel] > scroll-row | ul.__grid[data-row-list] | thông báo
  [a.__view-all[data-collection-tabs-view-all]]
  template[data-collection-tabs-row]        (hàng hoặc lưới rỗng)
  template[data-collection-tabs-message]    (div.__message > p.__message-text[data-collection-tabs-message-text] + a.__message-link[data-collection-tabs-message-link])
script[type=module] collection-tabs.js
```
`collection-tab-cards`: `ul[data-collection-tab-cards] > li.scroll-row__item.s-collection-tabs__item > product-card`; 0 sản phẩm vẫn in `ul`.

|Thuộc tính, sự kiện|Ai đặt|Ai đọc|
|-|-|-|
|`data-tab-handle`, `data-view-all` ("View all <tên>", qua `t`)|block|section (tab đầu), JS|
|`aria-current="true"` ở tab đầu|section (`replace_first`); JS gỡ khi nâng cấp|CSS block|
|`role="tablist"`, `role="tab"`, `aria-controls`; `aria-selected`, `tabindex` ban đầu|`collection-tabs.js`|`product-tabs.js`, CSS block|
|`aria-selected`, `tabindex`, `hidden`, `role="tabpanel"`, `aria-labelledby` về sau|`product-tabs.js`|trình đọc, CSS|
|`product-tabs:select` (nổi bọt; bắn cả khi bấm lại tab đang chọn)|`product-tabs.js`|`collection-tabs.js`, lấy tab bằng `[aria-selected="true"]`|
|`data-upgraded` ở gốc; `data-busy` ở tab đang tải; `aria-busy` ở `__panels`|`collection-tabs.js`|CSS|
|`--stf-local-s-collection-tabs-hold` ở `__panels` (Carousel; xóa khi bề rộng đổi)|`collection-tabs.js`|CSS section (`min-height`)|

Trạng thái mỗi tab: `idle → loading → ready | empty | error`; `ready`, `empty` không nạp lại; `error` nạp lại khi bấm. URL = `tab.href` + `section_id=collection-tab-cards` bằng `URL.searchParams` (L2). Hợp lệ khi `response.ok` VÀ có `[data-collection-tab-cards]`.

### Mọi thao tác quanh tab
|Thao tác, tình huống|Kết quả phải có|
|-|-|
|Bấm tab chưa nạp|Gạch chân, "View all" đổi ngay; panel cũ còn nguyên, bấm được tới khi có kết quả|
|Bấm lại tab đang chọn|`ready`: không đổi (tab khác đã nạp: đổi ngay, 0 request); `loading`: không gửi thêm; `error`: thử lại|
|Ctrl, Cmd, Shift + bấm, chuột giữa|Trình duyệt tự xử lý; tab không đổi|
|Enter, Space|Như bấm; Space không cuộn trang|
|←, →, Home, End|Focus và chọn tab, quay vòng, chỉ cuộn hàng tab; RTL đảo chiều|
|Tab|Vào tab đang chọn → thẻ đầu của panel đang hiện|
|Rê chuột ≥ 100 ms|Nạp trước, im lặng; bấm thì dùng lại request đó. Cảm ứng: không|
|Đổi A→B→C khi chưa xong|Hủy B; chỉ C hiện; không báo lỗi của B|
|Mạng chậm > 500 ms|Status "Loading products…", tab có dấu đang tải; xong: "Products loaded". ≤ 500 ms: status im|
|Mất mạng, 404, 500, 429, 200 mà sai nội dung|Panel mới: câu lỗi + link bộ sưu tập; status đọc câu lỗi; không tự thử lại. Sau 429: thôi nạp trước tới khi tải lại trang|
|Bộ sưu tập trống|"No products yet" + link|
|Rời trang khi đang tải, rồi Back|`pagehide` hủy request, không ghi lỗi (J8); Back từ bfcache: tab đang chọn chưa có thẻ thì nạp lại. Tải mới: về tab đầu|
|Bấm trước khi JS gắn; JS hoặc `product-tabs.js` hỏng|Tab là link, sang trang bộ sưu tập|
|Hai section cùng trang, cùng bộ sưu tập|Độc lập, 0 `id` trùng|
|Editor: chọn block tab, sửa setting, kéo section|Mở đúng tab (nhớ lựa chọn nếu JS chưa nối xong); không nhân đôi listener|

## 3. Schema, khóa, fixture
- Setting theo kế hoạch §3. `products_per_tab` range 4–12, step 1 (9 bước, L6). Mọi select có `default`. Cả hai section: `disabled_on` như `faq.liquid`; `color_scheme` dùng `t:settings.color_scheme`.
- Preset `collection-tabs`: static `heading` (`heading` = khóa `t:`, `subheading`, `description` = ""), ba block `_collection-tab` không settings. Preset `shop-the-image`: chỉ static `heading` như trên. Không lặp `default` (L3).
- `en.default.json`: `collection_tabs.{tabs_label, row_label, view_all, loading, loaded, error, empty, editor_empty}` (`view_all`: "View all {{ name }}"); `shop_the_image.{row_label, editor_empty}`.
- `en.default.schema.json`: `collection_tabs.{name, settings.<id>.{label,info,options}, presets.heading}`; `collection_tab.{name, settings.{collection,label}}`; `collection_tab_cards.name`; `shop_the_image.{name, settings…, presets.heading}`.

**Fixture** (gitignored). `H("x")` viết tắt của `{"type":"header-text","static":true,"settings":{"heading":"x","subheading":"","description":""}}`; `T("sale","y")` của `{"type":"_collection-tab","settings":{"collection":"sale","label":"y"}}`.
`templates/index.qa-home-h2-tabs.json`, `order` t1, t2, t3, t4:
```
"t1":{"type":"collection-tabs","blocks":{"heading":H("New in"),"a":T("sale",""),"b":T("bags",""),"c":T("sandals","")},"block_order":["a","b","c"],"settings":{}}
"t2":{"type":"collection-tabs","blocks":{"heading":H("Same collections, grid"),"a":T("sale","Sale & <b>more</b>"),"b":T("qa-test","A very long tab name that needs more room than a phone has"),"c":T("sale","Sale again")},"block_order":["a","b","c"],"settings":{"layout":"grid","columns_desktop":"3","products_per_tab":4}}
"t3":{"type":"collection-tabs","blocks":{"heading":H(""),"z":{"type":"_collection-tab","settings":{}},"a":T("mini-dresses",""),"b":T("all-dresses",""),"c":T("bags",""),"d":T("sandals",""),"e":T("sale",""),"f":T("qa-test","")},"block_order":["z","a","b","c","d","e","f"],"settings":{"show_view_all":false,"products_per_tab":12,"columns_desktop":"5"}}
"t4":{"type":"collection-tabs","blocks":{"heading":H("Empty first"),"a":T("qa-empty",""),"b":T("bags","")},"block_order":["a","b"],"settings":{}}
```
`t4` cần bộ sưu tập rỗng `qa-empty` (câu hỏi 1).
`templates/index.qa-home-h2-image.json`, `order` s1–s6, mỗi section `"type":"shop-the-image"`, `"blocks":{"heading":H("Shop the look")}`, `settings`:
```
s1 {"image":"shopify://shop_images/product-56-03-Long_dress_with_dots.jpg","title":"Evening edit","text":"Line one\nLine <b>two</b>","link":"/collections/all","products":["heeled-sandals","short-sequinned-strappy-dress","strappy-back-midi-dress","ruched-short-dress-black","short-studded-halter-dress","qa-three-options","qa-ten-sizes","qa-sold-out"]}
s2 {"image":"shopify://shop_images/hero-background_01.jpg","image_side":"left","products_layout":"carousel","link":"/collections/all","link_label":"Shop now","collection":"bags"}
s3 {"title":"No image here","collection":"sale"}
s4 {"image":"shopify://shop_images/hero-background_02.jpg"}
s5 {}   (heading vẫn có chữ)
s6 {"image":"shopify://shop_images/hero-background_03.jpg","products":["heeled-sandals"],"collection":"sale"}
```
Lead kiểm HTML đủ sản phẩm trước khi giao lượt đo.

## 4. Task
**Ai:** CR = code-reviewer (file:dòng); FQ = design-fidelity-qa; FN = functional-qa; AA = a11y-auditor. URL: a, b `/?view=qa-home-h2-tabs`; c `/?view=qa-home-h2-image`. ≤ 2 AC mỗi lượt, trần 22; `QA_NO_POPUP=1`; `settle()` trước khi đo; ca `page.route` phải in số lần khớp (K3). Xong: mọi AC ĐẠT kèm bằng chứng + DoD CLAUDE §9.
**R chung** (mọi R1): theme check 0 error; `validate_theme` sạch; `preset-dupes.cjs`, `stylesheet-comments.cjs` 0 dòng của file; 0 khai báo lặp `base.css`; bảng lý do setting (§0.2); §0.5 không P1; `naming.cjs check` FAIL=0; diff đúng "File"; 0 dòng đổi ở `product-card`, `scroll-row`, `product-tabs.js`, `media-caption`, file nền tảng.
**Bài học** (`lessons-check` chạy trên file mẫu; có file mới thì chạy lại): a L1 L2 L3 L6 C1 C2 C3 C10 A1 H2 H3 K2; b J2 J5 J8 C5 C8 A1 A4 A5 K1 K3; c L3 C1 C2 C9 C10 C11 A7 H2 H3 K2.

### Task.01-02a `collection-tabs`
**File:** `sections/collection-tabs.liquid`, `sections/collection-tab-cards.liquid`, `blocks/_collection-tab.liquid`, hai locale `en`, `docs/plans/home-h2.md`, `docs/tasks/home-h2.md`; fixture.
**Làm:** DOM §2; tab trống bộ sưu tập chỉ in trong editor, không có `data-tab-handle`; mọi tab trống thì không in gì ngoài editor. Carousel dùng `scroll-row` `arrows: 'over'`, bề rộng thẻ và `sizes` như `product-recommendations`; Grid 2 cột điện thoại. **Không làm:** file JS, thẻ `<script>` của section, trạng thái đang tải, lỗi. **Ra:** DOM §2, hai `template`.
**LƯU Ý**
1. Tên tab `escape`; `data-view-all` qua `t: name:` thì KHÔNG `escape` thêm (CLAUDE §13). Section lấy chuỗi này từ HTML đã capture, in thẳng.
2. `for … limit:`, không `paginate`: tham số `?page=` của URL sẽ đổi sản phẩm trên trang chủ.
3. Nút chỉnh `--stf-scroll-row-*` có tên cũ, `naming.cjs` báo N4: lead thêm ngoại lệ như `--stf-icon-size`, không đổi tên.
4. Hàng tab là vùng cuộn: chừa `padding` cho vòng focus; `safe center` để tab đầu không bị khuất.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|HTML thô: `t1` có 8 thẻ của `sale` (ít hơn nếu bộ sưu tập ít hơn), `t2` 4, `t3` thẻ của `mini-dresses`, không có tab `z`; chỉ tab đầu có `aria-current`; `t2` hiện `<b>` thành chữ; `t4` có câu trống và link|curl|FQ|
|N2|JS tắt: bấm tab 2 của `t1` tới `/collections/bags`; "View all" tới `/collections/sale`; 0 nút hay vùng chết. Không tính nút của thẻ sản phẩm|Chrome, 1440|FQ|
|N3|`/collections/bags?section_id=collection-tab-cards`: HTTP 200, ≤ 12 `li`, `id` thẻ bắt đầu bằng `tab-cards-scope` hoặc `swatch-tab-cards-scope`|curl|FQ|
|N4|1440: `t1` 4 thẻ thấy trọn, `t2` 3 cột, `t3` 5; 375: Carousel 1 thẻ và một phần thẻ sau, Grid 2 cột (±1 px); 7 tab và tên dài: hàng tab cuộn ngang, trang không cuộn ngang ở 320|rect, ảnh|FQ|
|A1|JS chặn file: axe 0 mọi mức (include `.s-collection-tabs`) 375, 1440; tab ≥ 44 px cao; chữ tab ≥ 4,5:1 trên mọi bảng màu của `settings_data.json`; Tab ở Firefox luôn thấy vòng focus; zoom 400% không cuộn ngang trang|axe, công thức có số|AA|
|P1|Ảnh: section 1 thẻ đầu `eager` + `high`, `t2`, `t3` thẻ đầu `eager` không `high`, mọi ảnh khác `lazy`; tệp ảnh ≤ 1,5 lần bề rộng cần ở 1440 DPR 1; CLS lúc tải ≤ 0,01 (chặn font)|HTML thô, log mạng|FQ|
|R1|R chung; CSS hai file ≤ 3.000 B min; `t:` đủ khóa|lệnh, bảng|CR|

### Task.03-04 `collection-tabs.js`
**File:** `assets/collection-tabs.js`, `sections/collection-tabs.liquid` (thẻ script, CSS trạng thái), `blocks/_collection-tab.liquid` (CSS đang tải), `docs/tasks/home-h2.md`.
**Làm:** đủ bảng thao tác §2. Thứ tự nâng cấp: `import(data-tabs-src)` → tạo panel, đặt ARIA → `connectTabs` → `data-upgraded`. Nạp: cắt theo `data-limit` → chép `sizes` → chèn vào hàng → gắn hàng (đặt `id` mới) → đổi `hidden`. **Không làm:** sửa `product-tabs.js` (cần thì DỪNG, báo lead); tự thử lại; nhớ tab qua lần tải.
**LƯU Ý**
1. Capture: click có phím bổ trợ thì `stopPropagation()`; click thường chỉ `preventDefault()`.
2. Status nằm NGOÀI `__panels`: trình đọc có thể bỏ qua chữ trong vùng `aria-busy`.
3. Mỗi lúc tối đa một request của tab đang chọn và một request nạp trước. `AbortError`: im lặng.
4. Không mờ thẻ khi đang tải bằng `opacity` (C8). Dấu đang tải: gạch chân nhấp nháy bằng `@keyframes`; reduced motion thì đứng yên.
5. `connectedCallback` chạy lại khi editor dời phần tử: panel đã có thì dùng lại. `disconnectedCallback`: một `AbortController` dọn listener, hẹn giờ, request.
6. Đo chiều cao một lần mỗi lần đổi panel, trước khi ghi DOM.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|`t1`: bấm Bags thì hiện ≤ 8 thẻ `bags`, URL trang không đổi, "View all" tới `bags`; quay lại Sale rồi Bags: 0 request thẻ mới. Ctrl + bấm, chuột giữa: mở thẻ trình duyệt mới, tab không đổi. Rê chuột rồi bấm: đúng 1 request|Chrome, Firefox; log mạng lọc `collection-tab-cards`|FN|
|N2|Trễ 2 s: panel cũ còn thấy tới khi thẻ mới vào, không lúc nào 0 panel hiện; bấm Bags → Sandals sau 200 ms: chỉ thấy `sandals`, không câu lỗi; bấm 3 lần liền: 1 request|`page.route`; lấy mẫu mỗi khung hình|FN|
|N3|Lần lượt mất mạng, 500, 429, 200 với HTML trang mật khẩu: câu lỗi và link đúng; đợi 5 s không có request mới; bỏ chặn rồi bấm lại (chuột, Enter): hiện thẻ. Sau 429 rê chuột: 0 request. 0 `unhandledrejection`|`page.route`|FN|
|N4|`t4`: bấm Bags: mũi tên hàng và nút thêm nhanh của thẻ chạy. `t1`, `t2` cùng nạp mọi tab: 0 `id` trùng, chọn swatch ở `t1` không đổi `t2`. Không tính `id` trùng có sẵn ngoài hai section|Chrome; đếm `id`, `name`|FN|
|N5|Chặn `product-tabs.js`: tab vẫn là link. Đang tải thì đi trang khác rồi Back: không câu lỗi, tab đang chọn có thẻ hoặc về tab đầu; bfcache giả lập bằng `pagehide`, `pageshow` `persisted`|Chrome, Firefox, WebKit|FN|
|N6|Thay `outerHTML` section 3 lần: 1 bấm = 1 request; bắn `shopify:block:select` ở tab 3 trước và sau khi nối: mở tab 3. `cross-origin-import.cjs` (hoặc ca tương đương) ĐẠT|Chrome|FN|
|A1|←, →, Home, End, Space, Enter đúng bảng §2; Tab và Shift+Tab đúng thứ tự, focus không về `body` khi panel đổi trong lúc focus ở tab hoặc ở thẻ cũ (thẻ bị ẩn thì focus về tab đang chọn)|Chrome, Firefox; trễ 2 s|AA|
|A2|axe 0 mọi mức ở nghỉ, đang tải, lỗi, trống, 375 và 1440; panel có tên theo tab; status: trễ 300 ms im, 2 s có đủ hai câu, lỗi có câu lỗi; dấu đang tải thấy được ở `forced-colors`|axe, `MutationObserver`|AA|
|P1|CLS ≤ 0,01 khi đổi tab ở `t1` (trễ 2 s, tính cả `hadRecentInput`, phần sau section nằm trong màn hình), gồm sang tab lỗi và quay lại. Không tính lần panel mới cao hơn mọi panel trước, và Grid: ghi số. Trang không có section: 0 request `collection-tabs.js`; ghi byte gzip|đo, `js-size.cjs`, 375 và 1440|FQ|
|R1|R chung; JS 0 truy vấn class, 0 `style` ngoài biến giữ chiều cao, 0 `innerHTML`; mỗi `catch` có đường lui hoặc chú thích|đọc diff|CR|

### Task.01-02b `shop-the-image`
**File:** `sections/shop-the-image.liquid`, hai locale `en`, `docs/tasks/home-h2.md`; fixture.
**Làm:** DOM: tiêu đề → khối ảnh (ảnh + `media-caption`) → danh sách thẻ. Từ 48em hai cột `minmax(0,1fr)` trong `--stf-page-width`; bên ảnh đổi bằng `grid-column`. Danh sách: Grid 2 cột, hoặc `scroll-row` với 2 thẻ thấy trọn. Chỉ có một khối: khối đó rộng cả vùng nội dung (thẻ: 4 cột), `sizes` theo đúng ca. Không ảnh, không chữ, không sản phẩm: không in gì, kể cả tiêu đề; editor: khung chờ. **Không làm:** JS mới; chữ đè lên ảnh.
**LƯU Ý**
1. Link của `media-caption` phủ kín phần tử `position: relative` gần nhất: đặt ở KHỐI ẢNH. Thiếu thì link đè lên thẻ và nút mua.
2. `media-caption` in `h2`: có tiêu đề section không phải `h1` thì đổi thành `h3` bằng chuỗi đánh dấu, như `media-columns.liquid`.
3. `image.alt` qua `default: ''` (A7). `loading` từ `image-loading` phải `strip`; chỉ ảnh lớn được sớm, thẻ `lazy` (không có ảnh lớn: thẻ 1 nhận ưu tiên đó, trừ trang sản phẩm khi không đứng đầu).
4. Ảnh bên phải vẫn đứng trước trong DOM (điện thoại cần ảnh trước), nên focus đi phải → trái: chấp nhận như `image-with-text`.
5. `max-height: 80svh` phải kèm `width: 100%` (C9).

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|1440: `s1` ảnh phải, thẻ trái; `s2` ngược lại; hai cột bằng nhau (±1 px), ảnh cao ≤ 80svh; 375: ảnh trên, thẻ dưới; 320 không cuộn ngang|rect, ảnh; Chrome, Firefox, WebKit|FQ|
|N2|`s1` 8 thẻ đúng thứ tự; `s2`, `s3` ≤ 8 thẻ của bộ sưu tập; `s6` đúng 1 thẻ (không rơi về `sale`); `s3` có chữ, 0 khung ảnh; `s4` 0 danh sách; `s5` 0 phần tử (không tính vỏ `div.shopify-section`)|curl|FQ|
|N3|Bấm giữa một thẻ của `s1`: tới sản phẩm; bấm ảnh: tới `link`; `s2` mũi tên hàng cuộn được; `<b>` hiện thành chữ, xuống dòng giữ nguyên|Chrome, 1440 và 375|FQ|
|A1|axe 0 mọi mức (include `.s-shop-the-image`) 375, 1440; mọi `img` có `alt`; cấp tiêu đề h2 → h3; Tab: link ảnh → thẻ, vòng focus luôn thấy ở Firefox; zoom 400% không cuộn ngang|axe, Tab|AA|
|P1|Ảnh lớn: `s1` `eager` + `high`, `s2` `eager`, `s4`, `s6` `lazy`; ảnh trong thẻ `lazy` hết (trừ thẻ 1 của `s3`, section không ảnh lớn); tệp ảnh 0,9–1,5 lần bề rộng cần ở 1440 DPR 1; CLS lúc tải ≤ 0,01 (chặn font)|HTML thô, log mạng|FQ|
|R1|R chung; CSS ≤ 3.100 B min; 0 file JS mới|lệnh, bảng|CR|

### Task.06 perf chung (perf-auditor)
Lượt 1 dựng `index.qa-home-h2-{base,tabs3rd,image3rd,tabs1st,image1st}.json` (`base` = bản sao `index.json`; bản khác chèn `t1` hoặc `s1` ở vị trí ghi), chạy thử, nộp lệnh. Lượt 2 đo bằng `lighthouse-interleave.cjs`, `BLOCK=theme`, 3 vòng × 3 lượt, mobile và desktop.

|ID|Đạt khi|
|-|-|
|P1|`tabs3rd`, `image3rd`: LCP ≤ `base` + 0,15 s, Perf ≥ 91, CLS ≤ 0,01, Accessibility 100|
|P2|`tabs1st`, `image1st`: ghi phần tử LCP, LCP, bốn phần thời gian; > 2,5 s ghi nợ refactor. Ghi thêm TTFB của `base`, `tabs3rd`|

CHỜ NGƯỜI ở mốc template (07): NVDA/VoiceOver, iPhone Safari, theme editor thật.

## 5. Câu hỏi mở (lead; mặc định)
1. Bộ sưu tập rỗng `qa-empty` cho `t4`? Lead tạo trên store dev. Chưa có thì thử tab trống bằng `page.route` ở tab 2; phần `t4` của a-N1, b-N4 là CHƯA KIỂM.
2. Grid: để chiều cao theo nội dung (D6)? Có.
3. Điện thoại: Carousel 1 thẻ + 0,2 như `product-recommendations`, Grid 2 cột, không thêm setting? Có.
4. Nhãn "View all" kèm tên tab ("View all Bags")? Có.
5. Vòng lặp thẻ có ở hai file, như `recently-viewed`? Chấp nhận, vài dòng.

## 6. Quyết định của lead
- 24-12, duyệt G2a: đường ĐẦY ĐỦ cho cả hai; D1–D8 theo cột Đề xuất; 5 câu hỏi mở theo mặc định. Đã tạo bộ sưu tập rỗng `qa-empty` trên store dev (`tools/qa/qa-empty-collection.mjs`), nên `t4` kiểm được. naming.cjs: thêm ngoại lệ `--stf-scroll-row-*`.
- Số thẻ đủ cho fixture: sale 41, bags 9, sandals 7, mini-dresses 8, all-dresses 41, qa-test 17.
- 24-12, Liquid của task a xong, N1, N3, R1 (phần Liquid) ĐẠT. Chốt: nhận `__row`, `--bordered`, `b-collection-tab--empty`, ghi chú tối đa 6 tab bằng `paragraph`; panel đang hiện câu báo (trống, lỗi) thì CSS ẩn "View all" vì câu báo đã có link cùng đích.
- 24-12, CSS task a: trần nâng 1.600 → 3.000 B min (đo 2.967; `product-recommendations` cùng loại đã 2.439 B và không có tab, lưới, câu báo; Task.06 xác nhận tốc độ). 5 cột: từ 48em tới 75em chỉ 4 (thẻ 135 px cắt tên), `sizes` khớp theo. N4 sửa nghĩa: `t3` 5 cột ở 1440, 4 ở 768–1199. Lead đo N1, N2, N3, số cột: ĐẠT (`tools/qa/collection-tabs-static.cjs`).
- 24-12, task b thêm: khi chọn tab, cuộn hàng tab cho tab hiện trọn; không chèn phần tử giữa `__panels` và "View all" (selector `:has() +`).
- 24-12, CR task a: 0 P0/P1, 6 P2. Nhận sửa: ảnh thẻ 1 theo đúng luật hàng nhiều thẻ của `featured-collections` (đầu trang `eager` + `high`; trang sản phẩm hoặc vị trí > 3 `lazy` hết; còn lại, gồm `nil`, thẻ 1 `eager`), nên AC P1 đổi: `t2`, `t3` có đúng 1 ảnh `eager`, `t4` 0; tab trống trong editor in nhãn ngắn; bỏ class `--grid`, thay bằng `data-layout` cho JS; class riêng cho chữ và link của câu báo; `info` cho 5 cột. Không sửa: công thức `sizes` lặp (backlog refactor), không tách snippet thẻ.
- 24-12: CSS trạng thái của task b có trần riêng 400 B min.
- 24-12, FQ task a: N4, P1 ĐẠT (Chromium, Firefox), V1 0 P0/P1. Đã sửa 2 P2: link câu báo cao 44 px; tab tối đa 80 % khung. Hợp đồng DOM đổi: gốc có `data-layout="carousel|grid"`; template câu báo có `data-collection-tabs-message-text`, `data-collection-tabs-message-link`.
- 24-12, lưu ý cho JS: ảnh hover nằm trong `<template>` của thẻ cũng cần chép `sizes`; `template[data-collection-tabs-row]` chứa thẻ `<script>` của scroll-row, bỏ khi nhân bản.
- 24-12, AA task a: A1 ĐẠT cả 7 vế (axe 0; thấp nhất 6,16:1). Đã sửa P2 tên nút trùng: hàng tab đầu lấy tên bộ sưu tập ("Next: Sale"); template dùng chuỗi thay thế `tab-row-name`, JS thay bằng tên tab trong `aria-label` trước khi chèn. Bỏ khóa `row_label`.
- 24-12, task b thêm: `tabindex="-1"` cho hộp `tablist` (Firefox cho hộp cuộn nhận focus); tab nhận focus hoặc được chọn thì cuộn hiện trọn, thử Shift+Tab Firefox 375.
- 24-12: giá trong thẻ bị cắt khi chữ 200 % ở lưới 2 cột là lỗi có sẵn của `product-card` (đo giống hệt ở `/collections/sale`): tách FIX-48, không thuộc H2.
- 24-12, JS task b: nhận cả 6 chỗ lệch: "View all" khi có câu báo dùng `visibility: hidden` (giữ chỗ, không xê dịch; đổi quyết định `display: none` cũ); thêm `data-state` (ready, empty, error) trên panel; `isThrottled` chung mọi section; nạp trước hỏng thì bỏ; không viết lại reduced motion (`base.css` đã lo); `revealTab` lặp `reveal` của `product-tabs.js` → backlog (export khi được sửa file đó).
- 24-12, lead chạy lại sau CSS cuối: switch, slow, cls (Chromium), error, fallback, editor (Firefox) ĐẠT; validate_theme sạch. 1 FAIL Firefox là điều kiện dựng ca "trước khi nâng cấp", kết quả ca vẫn đúng.
- 24-12, CR task b: 0 P0/P1, 6 P2; nhận sửa #1–#4, #6; #5 (rê qua lại nạp lặp) ghi backlog. FN: N1–N6 ĐẠT (Chromium, WebKit; Firefox do người viết và lead chạy); FAIL Firefox của ca `editor` là lỗi dựng ca (Firefox hoãn `load` tới khi `import()` xong). 5 lỗ hổng của bộ ca thử: sửa cùng lượt.
- 24-12, AA task b: A1, A2 ĐẠT. Cách hiểu A1: "tab → thẻ đầu" = vào panel đang hiện, hai nút mũi tên của `scroll-row` đứng trước thẻ là thứ tự có sẵn của snippet; A2 "300 ms im" tính TỔNG thời gian trả lời. Chấp nhận: panel giữ tên tab cũ trong lúc tải (khớp nội dung đang hiện); gạch chân nhấp nháy tới khi có trả lời (chỉ báo tải, reduced motion thì đứng yên). CR rà nhỏ: 0 P0/P1.
- 24-12, Liquid task c xong: N2, phần HTML của N3, P1, A1, R1 ĐẠT. Nhận `--bordered`; tên hàng lấy tên bộ sưu tập chỉ khi thẻ đến từ bộ sưu tập; `sizes` ảnh lớn ở điện thoại 75vw (H3, như `image-with-text`).
- 24-12, CSS task c: trần nâng 1.300 → 3.100 B min (đo 3.050, 906 B gzip): viền lưới, hàng cuộn, giữ chỗ editor, cột dính. Nhận: cột ảnh `sticky` từ 48em khi lưới ≥ 5 thẻ (không có thì trống cả nghìn px dưới ảnh), ảnh thấp bớt để chữ còn trong màn hình; một thẻ thì căn giữa. Lead rút gọn CSS (biến số cột, `auto-fit`, `order`), đo lại N1, N3 giống bản trước.
- 24-12, CR task c: 1 P1 + 5 P2. Chốt: cột ảnh chỉ dính khi KHÔNG có `text` (chữ dài làm phần dưới khuất tới cuối section, Shift+Tab về link không thấy focus, WCAG 2.4.11), modifier in từ Liquid thay `:has()`; chiều cao header đọc biến có sẵn; bỏ viền lẻ khi 1 thẻ; section đứng đầu mà không có ảnh thì thẻ 1 `eager` + `high`; `info` bộ sưu tập nói rõ 8 sản phẩm đầu. Lặp h2 → h3 và lưới viền: backlog. MẤT được chấp nhận: có đoạn chữ và danh sách dài thì dưới ảnh trống; merchant chọn Carousel để tránh.
- 24-12, FQ task c: N1, N2, N3, P1, V1 ĐẠT ba trình duyệt (trước lượt sửa gộp). Lead đã sửa gộp 5 điểm CR (CSS 3.035 B); fixture thêm `s7` (8 thẻ, `link_label`, không `text` = ca cột dính). `s3` chỉ có chữ: giữ hai cột.
- 24-12, AA task c: A1, A1b, A1c ĐẠT; A1d trượt ở màn thấp + chữ 200 % (ảnh còn 0–28 px): cột dính chỉ bật khi màn cao ≥ 36em; lead chạy lại script tái hiện: ảnh 312–400 px, 7/7 ca focus PASS, CLS 0, CSS 3.080 B. `scroll-row` không có vùng đặt tên: backlog.
- 24-12, Task.06 (lead đo, 5 trang × 9 lượt, xen kẽ, `BLOCK=theme`): P1 ĐẠT. Mobile: base 93 / 2,78 s; tabs3rd 93 / 2,86 (+0,08); image3rd 92 / 2,91 (+0,13). Desktop: 94 / 1,34; 94 / 1,35; 93 / 1,37. A11y 100, CLS ≤ 0,0014. P2: tabs1st mobile 93 / 2,84 (LCP = ảnh thẻ 1), image1st 93 / 2,91 (LCP = ảnh lớn); desktop 97 / 1,04 và 97 / 1,08. TTFB 1,11–1,24 s mọi trang (bản xem thử), tải ảnh ~0,1 s: LCP > 2,5 s ghi nợ refactor. Đổi tab ở Grid: CLS ≤ 0,005 mỗi lần.

## Lịch sử
- 2026-12-24: bản đầu.
