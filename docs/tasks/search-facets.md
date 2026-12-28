# search-facets: task đợt 4 (PRD-35)
Nguồn: F09, mục 7 `docs/plans/blog-password-gift-card.md` (chốt 2026-12-27). Không spec, mẫu hình. task-planner, 2026-12-27. ĐÃ DUYỆT G2a (lead, 2026-12-27).

## 0. Tóm tắt
**Đường:** đầy đủ, cỡ L (JS, dữ liệu động, ảnh LCP).
**Rủi ro perf:** (a) LCP: có, thẻ đầu, đang `lazy` (`search-result-card.liquid:31`) · (b) JS lúc tải: có, `collection-facets.js` · (c) xê dịch: có, lưới co khi lọc · (d) mọi trang: có, CSS vào bundle → perf-auditor: **có**.

|Task|Tầng|Agent|Cỡ (≤ 1 ngày)|Đợi|Nhánh `feat/PRD-35-search-facets-…`|
|-|-|-|-|-|-|
|00 thử store, số gốc|–|FN, PA|M|–|không|
|01a tách phần chung|01|liquid-builder|M|00|`t01a-shared-facets`|
|01b trang tìm kiếm|01, 02, 05|liquid-builder, css-builder|M|01a|`t01b-search-page`|
|03 kiểm hành vi, trạng thái|03, 04|FN, AA, PA|M|01b|chỉ khi phải sửa|
|06, 07|06, 07|PA, AA|S|03|chỉ khi phải sửa|

**Tầng:** 03, 04 không viết code (JS chỉ dựa vào `data-*`, mục 1; trạng thái do 01b in) nhưng vẫn kiểm riêng. 05 gộp 01b: một locale `en`, một khóa mới.
FN functional-qa · CR code-reviewer · AA a11y-auditor · PA perf-auditor · SE security-engineer.

## 1. Cách dựng
**Tài liệu Shopify (tra 2026-12-27):**
- "If you apply filters on the search results page, then all non-product results are filtered out". Lọc tính trên tối đa 1.000 kết quả đầu.
- Object `search` có `filters`, `sort_options`, `types`, `terms`; KHÔNG có `url`. `sort_by` trả `relevance` khi URL không có tham số (`collection` trả nil).
- Sắp theo giá đẩy bài viết, trang xuống cuối; `type` mặc định là mọi loại.
- KHÔNG ghi `filters` khi lẫn loại, chỉ có bài viết, 0 kết quả sau lọc; `url_to_remove` có giữ `q` không → Task.00.

**Gắn cứng vào `collection`:**
|File|Chỗ gắn|Sửa tối thiểu|
|-|-|-|
|`facet-filters.liquid`|`:22` `results.url`; `:26-34` `sort_by` (sẽ luôn gửi `relevance`)|khi `results.performed`: action là `routes.search_url`, in ẩn `q`, `type`, `options[prefix]`, tắt `sort_by` nếu bằng mặc định|
|`facet-sort.liquid`|`:40-43` `results.url`, mất `q`|tham số tùy chọn `base_url`|
|`collection-facets.js`|tên thẻ `:9, :117`; còn lại là `data-*`|0 dòng|
|`collection-facets-update.js`|tên thẻ `:25`, biến chiều cao `:12`; `buildUrl` `:162-175` đi từ URL hiện tại nên giữ `q`|0 dòng|
|`main-collection.liquid`|nút `:103-134`, bảng lọc và menu `:235-365`, CSS của chúng|tách ra (cách A)|

|Cách|Được|Mất|Hợp|
|-|-|-|-|
|**A. Tách 2 snippet chung, dùng nguyên JS**|Sửa một nơi, hai trang cùng chạy; ít CSS|Phải thử lại collection; snippet mới mang class cũ `main-collection__*` tới đợt refactor|có|
|B. Viết riêng trong `main-search`|Không chạm collection|Chép khoảng 130 dòng Liquid, 2 KB CSS; trái §0.5 luật 4|không|
|C. `main-collection` nhận cả `search`|Ít file nhất|File 787 dòng ôm hai việc; đổi `templates/search.json`|không|

**Đề xuất: A.** Chấp nhận thử lại collection, vì HTML so được bằng máy (T01a-N1).

## 2. Hợp đồng
|Đơn vị|Giao diện|
|-|-|
|`snippets/facet-buttons.liquid` (mới)|Nút Filter, nút sắp xếp. `panel_id`, `active_count`, `sort_id`, `sort_label`; id trống thì không in nút đó|
|`snippets/facet-dialogs.liquid` (mới)|Bảng lọc (chip, form, nút Show) và menu sắp xếp. `results`, `panel_id`, `sort_id`, `form_id`, `active_count`, `clear_url`, `sort_value`, `base_url`, `apply_label`, `show_count`, `show_group_name`, `open_default`, `swatch_size`. Giữ cả luật `__results` (chiều cao, thanh tải)|
|`<collection-facets>` ở `/search`|`data-section-id`, `data-update-src`; con: `data-facets-status="page"`, `-count`, `-results`, `-clear`|
|`search-result-card`|thêm `loading` (mặc định `lazy`), `fetchpriority`|
|URL gốc tìm kiếm|`routes.search_url?q=…[&type=…]&options%5Bprefix%5D=last`, mỗi giá trị qua `url_encode`; `type` chỉ in khi `search.types.size < 3`|

**Hiển thị** (`n` = số lọc đang chọn):
|Tình huống|Thanh công cụ|Vùng kết quả|
|-|-|-|
|chưa tìm; 0 kết quả, `n` = 0|không|như hiện nay (câu `search.no_results`, gợi ý)|
|0 kết quả, `n` > 0|**có**, câu đếm ghi 0|`main_collection.empty_filtered`, link "Clear all"; không gợi ý|
|có sản phẩm|Filter nếu có `search.filters`; sắp xếp|lưới, phân trang|
|chỉ bài viết, trang|không|như hiện nay|

"Có sản phẩm" = `n` > 0, hoặc `search.filters.size > 0`, hoặc trang hiện tại có mục `product`.

## 3. AC của block → task
B1 giữ `q`, `options[prefix]`; bỏ một, bỏ hết; giá; sắp xếp; nhiều trang: T01b-N2, T03-N1 · B2 hai kiểu 0 kết quả; chỉ bài viết, trang: T01b-N1, T03-N5 · B3 Back, tải lại, chia sẻ link: T03-N2 · B4 tắt JS, mạng lỗi, bấm nhanh: T01b-N2, T03-N3, N4 · B5 ký tự lạ: T01b-N3 · B6 collection, ngăn tìm kiếm không kém: T01a-N1, N2, N3, A1, T01b-N4, T06-P2 · B7 perf: T01b-P1, P2, T03-P1, T06 · B8 a11y: T01b-A1, A2, T03-A1, T07.

**Nơi đặt:** chỉ `/search`, một instance (không preset). Va chạm: ngăn tìm kiếm mở chồng, id trùng (T07-A1); thẻ đầu là LCP (T01b-P1); header dính che focus (T01b-A2).

## 4. Dữ liệu thử, cách đo
**Từ khóa** (Task.00 chốt, ghi Lịch sử): **K1** sản phẩm lẫn bài viết, > 12 kết quả (thử `qa`) · **K2** chỉ sản phẩm · **K3** chỉ bài viết hoặc trang · **K4** `title:zzzzqx`, 0 kết quả · **K5** = K1 + `filter.v.price.gte=999999999`.
**Collection:** F1 `/collections/all` · F2 `/collections/all-dresses?view=qa-main-collection` · F3 = F1 + `?filter.v.price.gte=999999999` · F4 `/collections/all?view=qa-facets-off` · F5 `/collections/qa-empty`.
**Script mới `tools/qa/search-facets.cjs <chế độ>`** (FN viết ở 00; script cũ khóa cứng `/collections/`): `probe`, `snap <tên>`, `diff <a> <b>`, `states`, `nojs`, `live`, `history`, `race`, `fail`, `cls`; `--width`, `--browser`, `--case`. Ca chặn, làm chậm mà 0 request khớp = lỗi đo.
**Mặc định khi đo:** `preview.cjs`, 375 (`isMobile`, `hasTouch`) và 1440, Chromium, sau `settle()`, `QA_NO_POPUP=1`; WebKit qua `https://127.0.0.1:9242`. **Bằng chứng:** FN, AA, SE nộp log lệnh kèm số (AA thêm ảnh); PA nộp JSON; CR ghi file:dòng.

**R chung (CR):** `theme check --path .` 0 error, 0 cảnh báo mới; `validate_theme` sạch; `stylesheet-comments.cjs` 0; `naming.cjs check` không thêm FAIL, trừ N1 vì `main-collection__*` (câu 3); 0 khai báo lặp `base.css` mục 7, 8 hoặc snippet được render, trừ dòng có lý do; 0 giá trị cứng; §0.5 luật 1–5 không P1; diff chỉ gồm file của task.

## 5. Chi tiết
**Bàn giao:** 00: bảng U, từ khóa, mốc · 01a, 01b: theo mục 2. **Xong khi** mọi AC ĐẠT, DoD tầng đạt.
### Task.00: thử trên store, số gốc
**Làm:** fixture tạm in dữ liệu `search` (câu 5); viết script; chụp mốc.
**Phải trả lời:** U1 K1 có `filters` không, `sort_options` gồm gì · U2 thêm một lọc: còn bài viết không · U3 K5: `filters` còn lọc đang chọn không · U4 `url_to_remove` có giữ `q`, `options[prefix]`, `type`, và mã hóa `"` `<` `&` không · U5 `/search?…&section_id=` trả section đã lọc không, link có lẫn `section_id` không · U6 `search.terms` có đúng chữ khách gõ, chưa escape không; `types` · U7 K3 có `filters` không.
U3 hoặc U5 là không: **DỪNG, HỎI LEAD** (mục 2 không đứng).
**Điều phối:** `Sửa: tools/qa/search-facets.cjs, sections/qa-search-probe.liquid, templates/search.qa-probe.json · Đọc: sections/main-search.liquid · Trang thật: có, rồi đo · Chờ: -`

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T00-N1|U1–U7 có câu trả lời kèm giá trị in ra; K1–K5 có từ khóa thật, số kết quả từng loại; K1 ≥ 2 trang|`probe`|FN|
|AC-T00-R1|Mốc F1–F5, `/search` K1–K4 và ngăn tìm kiếm chụp hai lần: `diff` 0 khác|`snap`, `diff`|FN|
|AC-T00-P1|Mốc `/search` K1 và F1, mobile và desktop, 5 lượt: Perf, LCP và phần tử LCP, CLS|lệnh ở T06-P1|PA|

### Task.01a: tách phần chung khỏi collection (liquid-builder)
**Làm:** (1) chuyển `main-collection.liquid:103-134` sang `facet-buttons`, `:235-365` sang `facet-dialogs`, kèm CSS và ghi chú CSS; (2) đổi `facet-filters`, `facet-sort` theo mục 1. **KHÔNG:** đổi class, chữ, JS, schema; chạm `main-search`.
**Điều phối:** `Sửa: sections/main-collection.liquid, snippets/facet-buttons.liquid, snippets/facet-dialogs.liquid, snippets/facet-filters.liquid, snippets/facet-sort.liquid, docs/plans/blog-password-gift-card.md, docs/tasks/search-facets.md · Đọc: assets/collection-facets*.js, snippets/overlay-dialog.liquid · Trang thật: không (viết ở nháp) | có (N1–N3, A1) · Chờ: Task.00`

**Lưu ý**
1. CSS phải theo markup sang snippet: tài liệu nói `styles.css` chỉ gồm file trong cây render, nên CSS để lại `main-collection` có thể mất ở `/search`; preview không lộ.
2. Luật dựa vào tổ tiên `.main-collection` (`:495, :515, :567-568`) không khớp ở `/search`: đổi tổ tiên thành thẻ `collection-facets`.
3. `@media` 48em (`:629-650`) trộn nút với `__count`, `__size`: chỉ chuyển phần của nút. Thứ tự luật đổi nên phải so computed (N2).
4. `--stf-od-anchor` đặt theo instance (`:391-393`): giữ ở `{% style %}` của section, `/search` cũng phải đặt.
5. Đoạn nối `view=` chỉ viết một lần (backlog 12-23), miễn N1 vẫn 0 khác.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01a-N1|HTML máy chủ của section ở F1–F5 và F1 có 2 lọc + giá + `sort_by`: 0 khác mốc. Không tính: số trong `template--…__`, `?v=` của asset, độ dài khoảng trắng|`diff`|FN|
|AC-T01a-N2|Computed style của mọi phần tử trong `collection-facets` (đóng, mở bảng lọc, mở menu) ở 375, 768, 1440: 0 khác|`diff`|FN|
|AC-T01a-N3|Trên F1: `collection-facets.cjs parity`, `nojs`, `sort`; `-behaviour` cả 5 chế độ; `-states` `busy`, `chips`, `cls`; `-price` cả 2; `-layout` `bar`, `menu`, `drawer`: thoát 0 ở 375 và 1440. Không tính ca đã FAIL trước khi sửa|chạy từng script|FN|
|AC-T01a-A1|`collection-facets-a11y.cjs` ở 320, 375, 1440: axe 0 mọi mức, 0 id trùng, Esc trả focus về nút mở; `-states live`: mỗi lần lọc đúng một câu|hai script|AA|
|AC-T01a-P1|CSS minified của `main-collection` + 2 snippet ≤ 5.812 + 150 B (mốc 2026-12-27); số `<script>` ở F1 không đổi|`css-size.cjs`, HTML|CR|
|AC-T01a-R1|R chung; hai snippet có `{% doc %}` đúng mục 2; markup bảng lọc chỉ còn một bản; 0 diff ở hai file JS|đọc diff|CR|

### Task.01b: trang tìm kiếm (liquid-builder, rồi css-builder)
**Làm:** (1) bọc phần sau form tìm bằng `<collection-facets>`; chỉ in `<script>` khi có thanh công cụ; (2) trạng thái theo mục 2; phân trang TRONG `data-facets-results`; (3) hai setting; (4) thẻ sản phẩm đầu `eager` + `fetchpriority="high"`; (5) CSS thanh công cụ. **KHÔNG:** sửa JS, `templates/search.json`, ngăn tìm kiếm; đổi loại thẻ (câu 2).
**Locale:** chỉ thêm `main_search.show_results` (one/other) và, ở file schema, `main_search.settings.*`.
**Điều phối:** `Sửa: sections/main-search.liquid, snippets/search-result-card.liquid, locales/en.default.json, locales/en.default.schema.json · Đọc: snippets/facet-*.liquid, assets/collection-facets*.js · Trang thật: không (viết ở nháp) | có (N1–N4, A1, A2) · Chờ: Task.01a`

**Setting mới (2, đều bật sẵn):** `show_filters`, `show_sort`; nhãn, `info` như của `main_collection`. Lý do: không có setting toàn cục, app Search & Discovery đặt lọc chung với collection; merchant tắt khi dùng app tìm kiếm riêng. Tùy chọn khác theo mặc định của collection.

**Lưu ý**
1. Câu đếm hiện là `role="status"` (`main-search.liquid:29`); JS vừa đổi nó vừa ghi vùng live riêng (`collection-facets-update.js:211, 265`) nên đọc HAI lần. Có thanh công cụ thì bỏ `role` này; không có thì giữ (`search-empty-collection.cjs live` dựa vào nó).
2. `REQUIRED` (`-update.js:8, 276`): phản hồi thiếu nút sắp xếp thì JS tải lại cả trang. Thanh công cụ PHẢI còn khi lọc ra 0.
3. Chưa lọc thì kết quả gồm cả bài viết: nút trong bảng dùng `main_search.show_results`, không dùng "Show 20 products".
4. Thứ tự input ẩn: `q`, `type`, `options[prefix]`, `view`, `sort_by`, rồi lọc.
5. Link ở `/search` có `_pos`, `_sid`, `_ss` đổi mỗi lần tải: bỏ trước khi so HTML.
6. Mục đầu có thể là bài viết: `high` cho SẢN PHẨM đầu tiên, không dùng `forloop.first`.

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T01b-N1|Mở K1–K5 và `/search` không `q`: thanh công cụ, câu chữ, lưới đúng từng dòng bảng mục 2; K4 có và không có collection gợi ý: như mốc|`states`; `search-empty-collection.cjs page`, `live`|FN|
|AC-T01b-N2|Tắt JS, K1: chọn 1 lọc + giá rồi bấm Show; sắp xếp; bỏ một chip; Clear all; sang trang 2. Mỗi bước URL còn `q`, `options[prefix]=last`; chip chỉ bỏ lọc của nó; Clear all giữ `sort_by`; lọc về trang 1; `/search?type=product&q=…` giữ `type`|`nojs`|FN|
|AC-T01b-N3|`q` = `A&B <3 "quoted" Đặng`; `"><img src=x onerror=…>`; `' onfocus='…`; `50% + #1`; và mẫu này trong `sort_by`, `type`, `filter.v.option.color`: 0 script chạy, 0 thuộc tính lạ; `q` đọc lại từ ô ẩn, chip, Clear all, sắp xếp, phân trang đúng chuỗi gốc, cả sau khi lọc bằng JS|mẫu của `security-cart-search.cjs`|SE|
|AC-T01b-N4|HTML ngăn tìm kiếm ở `/` và phản hồi `/search/suggest?q=qa&section_id=predictive-search&resources[type]=product,collection,page`: 0 khác mốc, trừ `_pos`, `_psq`, `_sid`, `_ss`; `search-drawer-t03b-n.cjs` n1, n2 đạt|`diff`, script|FN|
|AC-T01b-P1|QH1, QH6. K1: đúng MỘT ảnh `eager` + `fetchpriority="high"`, là sản phẩm đầu CÓ ẢNH trong lưới (lead làm rõ 2026-12-27 20:02); ảnh khác của lưới `lazy`; `collection-facets.js` in đúng 1 lần, `defer`; K3, K4 không in|HTML máy chủ|CR|
|AC-T01b-P2|QC7. CSS minified của `main-search` ≤ 958 + 600 B (trần ước tính)|`css-size.cjs`|CR|
|AC-T01b-A1|QC3. K1, K5: đóng, mở bảng lọc, mở menu ở 320, và chữ gốc 200 % ở 375 (cao 600 và 900), cả với `q` 120 ký tự liền: 0 cuộn ngang ở trang và trong bảng, 0 chữ bị cắt hay đè|đo từng phần tử|AA|
|AC-T01b-A2|QC2, QC4, QC5. Nút, chip, link: chữ ≥ 4,5:1, viền và focus ≥ 3:1, vùng chạm ≥ 24×24 (mục tiêu 44); Tab thật: focus không bị header dính che|computed, Tab|AA|
|AC-T01b-R1|R chung; `main-search` gọi hai snippet, không chép markup bảng lọc; id có `section.id`|đọc diff|CR|
|AC-T01b-R2|Đúng 2 setting như trên, 0 trùng nghĩa với `settings_schema.json`, nhãn không từ kỹ thuật; tắt cả hai thì 0 thanh công cụ, 0 script|đọc schema, HTML|CR|

### Task.03: kiểm hành vi, trạng thái (không sửa file)
**Thao tác:** tick, giá, sắp xếp, chip, Clear all, Show, Back/Forward × lần đầu, lần hai, module chưa về hoặc hỏng, request trước chưa xong. FAIL: mở FIX cho js-builder; sửa `collection-facets*.js` thì chạy lại T01a-N3.
**Điều phối:** `Sửa: - · Đọc: assets/collection-facets*.js, sections/main-search.liquid · Trang thật: có · Chờ: Task.01b`

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T03-N1|K1: tick 2 lọc, giá, sắp xếp, bỏ chip, Clear all: 0 lượt tải tài liệu; URL giữ `q`, `options[prefix]`; lưới, số, chip, ô tick, link phân trang = HTML máy chủ ở đúng URL đó; ô tìm gõ dở không đổi|`live`; Chromium, WebKit|FN|
|AC-T03-N2|Sau 3 thao tác: Back 3 lần, Forward 1 lần; tải lại; mở URL ở ngữ cảnh mới; vào sản phẩm rồi Back (BFCache): trang khớp URL, URL không có `section_id`|`history`; Chromium, WebKit|FN|
|AC-T03-N3|3 lần tick cách 50 ms, phản hồi về ngược thứ tự: kết quả là lần cuối. Tick ngay khi module bị giữ 4 giây: không mất thao tác nào (J5)|`race`|FN|
|AC-T03-N4|Phản hồi 500, mất mạng, treo quá 10 giây, module bị chặn: khách tới đúng URL đã lọc. Bấm sản phẩm khi request đang chạy: tới sản phẩm, không bị kéo về (J8)|`fail`; Chromium, Firefox, WebKit|FN|
|AC-T03-N5|Lọc K1 tới 0 kết quả bằng JS: 0 lượt tải tài liệu, đúng dòng `n` > 0 ở mục 2; Clear all trả lại đủ K1, gồm bài viết|`live --case zero`|FN|
|AC-T03-N6|CE2, J1. Thay HTML section 3 lần: mỗi tick đúng 1 request; JS nạp từ tên miền khác vẫn lọc được|`race --case remount`, `live --case cross`|FN|
|AC-T03-A1|QJ5, QJ6. Mỗi lần lọc, sắp xếp, bỏ chip: đúng MỘT câu có số kết quả mới, đếm trên mọi `role="status"` và `aria-live` của trang; focus không rơi về `body`; khách đã Tab đi thì không bị kéo về (A4)|`MutationObserver`, ba trình duyệt|AA|
|AC-T03-P1|QC1. CLS do section gây ≤ 0,01 khi lọc 12 → 2 thẻ, → 0, Clear all, đóng bảng; chân trang NẰM TRONG màn hình; phản hồi trễ 1 giây, chặn font. Không tính shift có `hadRecentInput`|`cls`|PA|

### Task.06, 07: mốc trang (không sửa file)
**Điều phối:** `Sửa: - · Đọc: - · Trang thật: đo · Chờ: Task.03`

|Mã|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|AC-T06-P1|`/search` K1, mobile và desktop, trung vị 5 lượt: Perf ≥ 91, LCP ≤ 2,5 s (mong muốn < 2,0), CLS ≤ 0,1; ghi phần tử LCP, byte JS gzip|`lighthouse-store-cookie.mjs`, `BLOCK=theme`, proxy 9242|PA|
|AC-T06-P2|Q0. F1, mobile và desktop: Perf, LCP không kém mốc T00-P1 quá (max − min của 5 lượt mốc); ghi tổng byte bundle CSS trước, sau|như trên|PA|
|AC-T07-A1|K1, K3, K5, và K1 với bảng lọc mở, ngăn tìm kiếm mở: axe 0 mọi mức cả trang, 0 id trùng; Lighthouse A11y K1 = 100|axe 375 và 1440|AA|
|AC-T07-A2|K1 chỉ bằng phím: mở bảng, lọc, giá, Show, sắp xếp, bỏ chip; Esc trả focus về nút mở; `forced-colors` vẫn thấy focus, ô tick, thanh giá|Tab thật, ảnh|AA|
|AC-T07-A3|CHỜ NGƯỜI: NVDA, VoiceOver đọc số kết quả; hai setting trong editor thật|người dùng|người dùng|

## 6. File dùng chung, việc song song
|File|Task|Va chạm|
|-|-|-|
|`locales/en.default*.json`|01b|đợt 1, 2, 3 cùng sửa: lead ghép từng khóa|
|`search-result-card`|01b|ngăn tìm kiếm dùng (T01b-N4)|
|`main-collection`, `facet-*`|01a|không đợt nào sửa|

**Cùng lúc được:** viết script, 01a, 01b ở nháp, và các đợt khác. Trang thật lần lượt: 00 → 01a → 01b → 03 → 06, 07.

## 7. Câu hỏi mở
**Người dùng quyết:**
1. Khi khách lọc, Shopify tự bỏ bài viết và trang. Thêm dòng "Filters apply to products only" không? Mặc định **không thêm**.
2. Thẻ kết quả: giữ thẻ nhỏ hiện nay (nhẹ) hay thẻ như collection (có thêm nhanh, chọn màu; nặng hơn)? Mặc định **giữ thẻ nhỏ**.

**Lead quyết:**
3. Hai snippet mới giữ class `main-collection__*` (trái luật tên file mới) để HTML collection 0 khác? Mặc định **có**, đổi tên ở đợt refactor.
4. `/search` dùng `snippets/pagination.liquid` thay phân trang tự viết? Mặc định **không**, ghi backlog.
5. `.gitignore` chưa có `templates/search.qa*.json`. Mặc định **lead thêm** trước Task.00.
6. T06-P1 đòi LCP ≤ 2,5 s, nhưng collection mobile nay 2,88 s; `testing.md` mục 1 cho ghi nợ tới refactor. Mặc định: vượt thì **KHÔNG ĐẠT, ghi nợ**, miễn không kém mốc T00-P1.

## Lịch sử
- 2026-12-27: bản đầu.
- 2026-12-27, lead duyệt G2a. Câu 1, 2 theo mặc định, đã báo người dùng. Câu 3, 4, 6 theo mặc định; câu 5 đã thêm `.gitignore`.
- 2026-12-27, Task.00-N1 ĐẠT (lead, theme dev, `probe` và curl): K1 `qa` (23 kết quả, 2 trang) · K2 `bag` · K3 `title:privacy` (1 trang) hoặc `title:article` (5 bài viết) · K4 `title:zzzzqx`. U1 có 4 bộ lọc; sắp xếp: relevance, price-ascending, price-descending. U2 lọc xong chỉ còn sản phẩm. U3 0 kết quả vẫn còn lọc đang chọn. U4 `url_to_remove` giữ q, prefix, type, không lẫn section_id; chip giá bỏ đúng `price.gte`. U5 trả section đã lọc. U6: xem dòng dưới.
- **SỬA HỢP ĐỒNG mục 2 (lead, đo thật):** `search.terms` đã được Shopify escape sẵn. In vào HTML hay `value=` thì đúng; `| url_encode` thẳng thì SAI (`A&B` thành `A%26amp%3BB`), `unescape_once` không giúp. Phải thay `&lt; &gt; &quot; &#39;` rồi cuối cùng `&amp;` về ký tự gốc, sau đó mới `url_encode`: đã thử đúng với `A&B <3 "x" it's &amp; Đặng+1`. Chỉ một chỗ trong theme làm việc này; 01b dùng cho `base_url`.
- 2026-12-27, 01a viết xong ở nháp: 17 ca HTML và computed tĩnh 0 khác, CSS 5.938 B (trần 5.962). Lead nhận hai chỗ lệch: vạch ngăn của __size nằm ở facet-buttons; chip giá và chip giá trị chung một đoạn. Đo thật: `search.terms` qua `escape` KHÔNG bị escape kép (in ra giống bản thô), `url_to_remove | escape` đúng một lần. Còn N1-N3, A1 trên cửa hàng.
- 2026-12-27, code-reviewer 01a: 0 P0/P1, 4 P2. Lead nhận P2-1 (escape `clear_url` khi `results.performed`, facet-dialogs:39), P2-2 (bỏ `base_url` thừa ở main-collection:226, sau khi 01b đã truyền tham số này để không sinh cảnh báo UnusedDocParam), P2-3 (capture chip trước, bớt 2 cấp): một lượt liquid-builder SAU 01b. P2-4: FN thử giá trị lọc có dấu & rồi đổi sắp xếp khi tắt JS.
- 2026-12-27, T00-R1 ĐẠT: mốc base-a và base-b chụp ở 375 và 1440, diff 0 khác. T00-P1 (Lighthouse) còn. 01b Liquid xong ở nháp (FAIL=0 tĩnh). Lead: nhận N4 của `--stf-od-anchor` (hợp đồng overlay-dialog); BỎ lớp `color-scheme-1` viết cứng ở main-search vì màu kế thừa từ body.
- 2026-12-27, ba P2 của 01a đã sửa: parity 17, search 163, page 64 PASS, CSS không đổi. Còn: `main-search.liquid:152` in `clear_url` thô, thêm `| escape` ở riêng dòng đó sau khi luồng CSS xong. Trạng thái 01a: sẵn sàng thử trên cửa hàng (N1-N3, A1).
- 2026-12-27, CSS 01b xong ở nháp (tĩnh): 1.534 B, 120 trạng thái 0 tràn, K3, K4 và không q 0 khác. Lead nhận 6 cảnh báo naming N1 của `.main-search__*`: file cũ giữ kiểu tên của file. Đã chép 01a lên theme dev để so mốc.
- 2026-12-27, code-reviewer 01b: 0 P0, 0 P1, 4 P2. P2-1 đóng: U7 đo thật, `title:privacy` và `title:article` ra 0 bộ lọc (FN xem lại một lần khi thử). Nợ tới đợt refactor: đếm lọc, chọn mục sắp xếp và khối 0 kết quả có hai bản ở main-search, main-collection; `facet-dialogs` lồng 5 cấp. Nhận: link ngoài `/search?q=` không có prefix thì Clear all thêm `prefix=last`. FN: 12 ca trong báo cáo, gồm type=product, tắt riêng từng nút, q có ký tự lạ.
- 2026-12-27, T01a-N1 ĐẠT (6/6 ca), T01a-N2 ĐẠT ở 375 và 1440 (18/18); 768 không có mốc. /search và ngăn tìm kiếm 0 khác, trừ `_psid` do Shopify sinh, đổi mỗi lần: đã bỏ qua trong `diff`.
- 2026-12-27, T01a-N3 và A1 ĐẠT trên cửa hàng (Chromium, 375, 1440; axe 320): 0 FAIL, CLS cao nhất 0,073. 01a đủ điều kiện snapshot. Chưa: WebKit, Firefox, editor.
- 2026-12-27, C2 của 01a: 5 tài liệu xong. Còn 4 tài liệu tả chỗ cũ (đang sửa). `collection-facets-states.cjs --draft` tìm luật ở main-collection, nay ở facet-dialogs: sửa script khi cần dùng.
- 2026-12-27, bốn tài liệu cũ đã cập nhật. Gộp vào C2 của 01b: main-collection-liquid mục 5 (`sizes` theo số cột mặc định), byte raw hai tài liệu JS (21.779, 21.028), codebase-map số snippet có doc, một dòng "chỉ animate transform" ở facet-dialogs mục 4.
- 2026-12-27 18:52, FN 01b trên cửa hàng (Chromium, 375 và 1440): T01b-N1 ĐẠT 6/6 (K1–K5, không `q`), trừ K4 CÓ bộ sưu tập gợi ý: CHƯA KIỂM vì `search_empty_collection` đang trống. Lead: đặt tạm trong theme editor, không Save, ở lượt `editor-no`; phải xong trước khi merge 01b. T01b-N2 ĐẠT (hai FAIL do script so giá theo chuỗi, đã sửa `search-facets.cjs`; `keywords.json` K4 đã sửa thành `title:zzzzqx`). Nợ P2-4 (giá trị lọc có `&`): cửa hàng không có giá trị nào như vậy, SE thử bằng URL tự gõ.
- 2026-12-27 18:59, SE 01b (Chromium 1440): T01b-N3 ĐẠT, 0 phát hiện; bộ dò bắt được trang cố ý lỗi 6/6. Script: `tools/qa/security-search.cjs`. P2-4 đóng: Shopify bỏ giá trị lọc không có thật, không in ra. Lead nhận: link cũ chỉ có MỘT giá trị lọc không còn tồn tại thì trang ghi "No results", không có Clear all, vì Shopify không trả bộ lọc nào; khách tìm lại được bằng ô tìm. Chưa: WebKit, Firefox, mobile.
- 2026-12-27 19:09, lead đọc code và chạy máy: T01b-P2 ĐẠT (CSS 1.534 / 1.558 B); R1 ĐẠT (gọi hai snippet, id có `section.id`; theme check 0 lỗi, 0 cảnh báo; validate_theme sạch); R2 ĐẠT theo code (2 setting, tắt cả hai thì `has_toolbar` false, 0 script), xác nhận trên trang ở lượt editor. T01b-P1 đúng theo code, còn đếm trên HTML máy chủ. T01b-N4 còn. Tài liệu C2: 5 file xong; còn byte raw ở hai tài liệu JS. AA 19:10 (Chromium): A2, axe, một câu live, Esc ĐẠT; A1 KHÔNG ĐẠT: ô giá From/To cắt số ở chữ 200 % (375 px), có sẵn ở `facet-filters.liquid:485-488`, collection cũng bị. Lead: SỬA NGAY (css-builder, việc `sua-css-tk`), kèm P2 "Relevance" ngắt giữa từ ở menu sắp xếp (`main-search.liquid:257`); đo lại bằng `resume-20261227/price.cjs`, `aa.cjs fix`, cả /collections/all. 19:2x: ô giá sửa xong ở nháp (`facet-filters.liquid`, +35 B, tĩnh đạt; ở 320 chữ 200 % số dài hơn 127px vẫn cắt, ghi nợ P2); menu sắp xếp phải sửa ở `facet-sort.liquid` vì `overlay-dialog` đặt `anywhere`: 19:21 xong ở nháp, tĩnh đạt (hướng `8%` lead duyệt làm chữ tràn nên agent đổi sang `flex-wrap` và đệm co theo menu; +41 B; chữ 16px lệch 0; ở 200 % hàng cao 104px thay vì 88px, lead nhận). Trước khi đóng A1: code-reviewer rà hai file, validate_theme, chép sang chính, đo lại ở /search và /collections/all. Lead nhận P2: merchant tắt `show_filters` mà khách mở link lọc cũ ra 0 kết quả thì không có Clear all.
- 2026-12-27 19:30, code-reviewer hai file CSS chữ 200 %: 0 P0, 0 P1, validate_theme VALID. Nợ P2: nhãn sắp xếp dài đẩy icon ẩn xuống dòng, hàng có khoảng trống; cỡ gốc mobile từ 16 và chữ 200 % thì đệm về 0; chữ hoa body có thể vẫn ngắt "ALPHABETICALLY,". Còn: chép sang chính, đo ở /search và /collections/all.
- 2026-12-27 19:49, lead đo trên cửa hàng (Chromium, DM Sans): **T01b-A1 ĐẠT**. Ô giá `price.cjs`: 375, chữ 200 %: chứa 197 px, chữ 112 và 131 px (/search, /collections/all); 320 chữ thường: 84 px, chữ 64 px. Menu `sort-menu.cjs` 8/8: 0 từ ngắt, hàng ≥ 44 px, 0 tràn. Nợ P2: 320 chữ 200 %, số dài hơn khoảng 127 px. Đang chạy Task.03 và commit 01a+01b.
- 2026-12-27 19:55, 01a+01b commit 39bc8451, aca0f0a6. T01a-P1, T01a-R1 CHƯA có kết quả trong sổ: lead kiểm trước khi merge, cùng K4 có bộ sưu tập gợi ý.

- 2026-12-27 20:02, functional-qa Task.03 (Chromium, 375 và 1440): T03-N3, N5, N6 ĐẠT. N1, N2, N4 đạt ở Chromium, CHƯA KIỂM WebKit (N1, N2, N4) và Firefox (N4). T01b-P1 KHÔNG ĐẠT: `q=qa` có 0 ảnh eager, vì sản phẩm đầu không có ảnh; giao `tim-kiem-lcp` sửa (vòng 1). Lead làm rõ T01b-P1: "sản phẩm đầu" là sản phẩm đầu CÓ ẢNH, vì thẻ không ảnh không thể là LCP.
- Còn mở của Task.03: `clear-all` 1440 lệch danh sách mục 1/4 lần (chưa rõ nguyên nhân, lượt WebKit phải ghi lại hai danh sách khi lệch); console của `live`, `history` chưa bắt; BFCache thật chưa thử. Nợ P2: chặn module thì URL kèm `filter.v.price.gte=&lte=` rỗng.

- 2026-12-27 20:11, liquid-builder: T01b-P1 ĐẠT sau sửa (trước: 0 eager; sau: đúng 1 eager + high ở sản phẩm đầu có ảnh; `bag`, trang 2 cũng đúng 1); theme check 0 lỗi, validate_theme sạch. Hàng gợi ý khi 0 kết quả sửa cùng lượt, CHƯA KIỂM trên trang. Lead quyết phép so `live-zero-restored`: cùng URL `?q=qa` tải 20 lần, 3 lần Shopify đổi bài viết trên trang 1, nên so sản phẩm từng dòng, bài viết so theo số lượng; trượt thì in cả hai danh sách. Khả năng cao cũng là nguyên nhân `clear-all` lệch 1/4 lần, chưa chứng minh.

- 2026-12-27 20:22, functional-qa (`tim-kiem-wk`): T03-N1, N4, N5 và console ĐẠT ở WebKit; N4 đạt cả Firefox. T03-N2: mọi bước đạt trừ `back-3` lệch bài viết ở WebKit 375 (3/5) và Chromium 375 (1/1), 10 sản phẩm giống từng dòng; hai lần tải HTML máy chủ cùng URL cũng khác nhau, nên là dữ liệu Shopify. Lead chốt: `differences()` so sản phẩm từng dòng, đúng vị trí; bài viết chỉ so là "không phải sản phẩm". T03-N2 ĐẠT theo phép so này; chạy lại script sau sửa cùng lượt `tim-kiem-cuoi`. CHƯA KIỂM: BFCache thật, thiết bị thật.

- 2026-12-27 20:34, lead chạy trên theme dev (Chromium): `history` 375, 1440 và `live --case zero` 1440 PASS với phép so mới; `p1` 5/5. T01b-N4 ĐẠT: ngăn tìm kiếm và phản hồi gợi ý 0 khác mốc; `search-drawer-t03b-n` n1, n2 đạt (20/20 lượt đua, 0 lỗi trang). T01a-P1 ĐẠT: 5.938 B (trần 5.962). T01a-N1 chạy lại 6/6 trang collection 0 khác, kể cả số `<script>`. T01a-R1 ĐẠT theo diff commit 39bc8451 (0 thay đổi file JS) và lượt rà 01a. CÒN trước khi merge: K4 có bộ sưu tập gợi ý và tắt hai setting (lượt `editor-no`); commit bản sửa ưu tiên ảnh.

- 2026-12-27 22:08, code-reviewer (RÀ NHỎ, bản sửa ưu tiên ảnh): 0 P0, 0 P1; không thể có hai ảnh `high`; theme check 0 lỗi, validate_theme sạch. Ca cần theme editor chuyển thành nợ E32 (`docs/tasks/editor-debts.md`), người dùng hẹn Chrome phiên sau. Kế tiếp trên cửa hàng, trước khi merge: T03-A1, T03-P1, T07-A1, A2, T06-P1, P2.

- 2026-12-27 22:2x, a11y-auditor (theme dev): **T03-A1 ĐẠT** (Chromium 375 và 1440, Firefox, WebKit 1440: mỗi thao tác đúng 1 câu có số mới, 0 lần focus về `body`; phản hồi trễ 2 giây không kéo focus). **T07-A1 phần axe ĐẠT** (0 vi phạm, 0 id trùng, 14 lượt quét ở 375 và 1440); còn Lighthouse A11y. Lead chốt cách đếm: câu có số kết quả, không tính vùng live khác của trang. Script: `tools/qa/.state/search-facets/announce.cjs`, `axe.cjs`. Nợ: `color-contrast` "incomplete" 2 đến 4 nút (lượt A2 đo tay), P2 thanh thông báo tự đọc khi ra ngoài màn hình (`docs/refactor-backlog.md`), chuột ở WebKit.

- 2026-12-27 22:4x, a11y-auditor (`prd35-aa2`, theme dev): **T07-A2 ĐẠT** (phím thật; Chromium 375, 1440 ở màu thường, forced-colors sáng và tối; Firefox 1440). `color-contrast` "incomplete" là chữ thanh thông báo, đo 6,16:1: đạt. 0 P0/P1. Ba P2 ở mã dùng chung `facet-*`, `overlay-dialog` ghi `docs/refactor-backlog.md`. Script, ảnh: `tools/qa/.state/search-facets/a2/`. Còn trước khi merge: T03-P1, T06-P1, P2 và Lighthouse A11y (`prd35-perf`).
  Lead: mốc T00-P1 CHƯA TỪNG đo, nên T06-P2 không so được theo chữ. Cách làm: đo K1 và F1 bản hiện tại (5 lượt, mobile và desktop), F1 so với số collection gần nhất trong `docs/reports/`; kém hơn quá dao động thì mới so xen kẽ bản cũ, mới bằng `lighthouse-swap-set.cjs`. Lượt đo chờ các luồng nháp đóng hết trình duyệt.

- 2026-12-28 07:10, perf-auditor (`prd35-perf`, theme dev @4cefc08c kèm file chưa commit của người dùng và blog, proxy 9242, `BLOCK=theme`, trung vị 5 lượt, 0 lượt loại; `docs/perf/prd35/`): **CHƯA merge.**
  - **T07-A1 phần Lighthouse ĐẠT:** A11y 100 ở 10/10 lượt `/search?q=qa` (phần axe đạt từ 27-12).
  - **T06-P1:** desktop ĐẠT (Perf 97, LCP 1,11 s, CLS 0,001). Mobile **KHÔNG ĐẠT vì LCP 2,57 s** (trần 2,5; Perf 94, CLS 0). Ảnh LCP đã `eager` + `high`, tải 101 ms; chờ máy chủ của theme dev quan sát 1,46 s.
  - **T06-P2:** `/collections/all` mobile ĐẠT (91 so 92; LCP 2,85 so 2,88 s). Desktop **KHÔNG ĐẠT:** LCP 1,37 so 1,22 s (+147 ms, biên 48 ms), Perf 93 so 95. CSS nén +1.601 B, JS +956 B (toàn ở `cart-drawer.js`). Nguyên nhân CHƯA BIẾT: từ mốc dad63adc tới nay có nhiều thay đổi ngoài PRD-35.
  - Lead: nợ LCP chỉ được nhận khi không kém bản trước PRD-35, mà `/search` chưa có mốc. Việc kế `prd35-ab`: đo xen kẽ hai bản, cha của 39bc8451 và 4cefc08c, `/search?q=qa` mobile và `/collections/all` desktop, 5 lượt mỗi bản, bằng `lighthouse-swap-set.cjs` trên BẢN SAO theme (script từ chối chạy ở gốc repo). Không kém: ghi nợ LCP mobile tới đợt refactor rồi merge. Kém: sửa trước.
  - P2: ở 1440, ảnh LCP của `/search` là thẻ `product-30-02`, đang `lazy` (chỉ thẻ đầu có ảnh được ưu tiên, `main-search.liquid:119-137`); LCP vẫn 1,11 s.
  - `/search?q=qa&pb=0` trả 500 MỘT lần lúc 07:09:23, ngay sau khi đăng nhập; lead gọi lại 3/3 là 200. Chưa rõ nguyên nhân; gặp lại thì lấy nội dung trang 500.
  - Còn: T03-P1 (`prd35-cls`), `prd35-ab`, E32 trong theme editor.
- 2026-12-28 07:51, E32 ĐẠT trong theme editor (chi tiết `docs/tasks/editor-debts.md`). **T03-P1 KHÔNG ĐẠT, rất sát:** tổng CLS 0,0101 (ngưỡng 0,01), 4 lần đo như nhau (1440, Chromium, cao 1845 px, trễ 1 s, chặn font); bước 12 → 1 thẻ 0,0099, về 0 thẻ 0, Clear all 0,0002. Nguyên nhân: hàng "đã chọn" (`facet-dialogs.liquid`, `[data-facets-active]`) hiện ra trong bảng lọc đang mở, đẩy form xuống 105 px. `/collections/all` cũng dịch 105 px (một bộ lọc: 0,0050, `/search` 0,0051). **Người dùng "Đồng ý" 28-12 (phương án A):** nhận 0,0101 cho PRD-35, ghi nợ `docs/refactor-backlog.md`, sửa chung hai trang khi refactor; T03-P1 không còn chặn merge. Script: `tools/qa/.state/resume-20261228/prd35-cls.ps1`, `cls-rects.cjs`.
- 2026-12-28 08:03, lead đo `prd35-ab` (`prd35-ab.ps1`: theme dev trên bản sao, qua proxy 9242, xen kẽ A = cha của 39bc8451, B = 4cefc08c, 5 lượt mỗi bản, trung vị A → B):
  - `/search?q=qa` mobile: Perf 94 → 95, LCP 2,65 → 2,56 s, A11y 100, CLS 0: không kém bản trước.
  - `/collections/all` desktop: Perf 93 → 92, LCP 1.334 → 1.419 ms (+85 ms; biên max − min của A là 76 ms), A11y 100, CLS 0,0006, CSS nén +140 B: **vượt biên 9 ms, CHƯA ĐẠT.**
  - Quy tắc chốt TRƯỚC khi đo lại: 10 lượt mới mỗi bản, xét riêng mẫu mới, biên giữ 76 ms; ghi cả hai kết quả.
  - 08:12, mẫu mới (10 lượt mỗi bản, `prd35-ab2.ps1`): LCP 1.480 → 1.462 ms (−18 ms), Perf 90 → 91, A11y 100, CLS 0,0006: **T06-P2 ĐẠT** theo quy tắc đã chốt. Perf desktop của cả hai bản sát 91 (máy dao động 88 đến 94): theo dõi ở Task.06 mốc template.
  - **Nợ khi merge:** LCP `/search` mobile 2,56 s (> 2,5) tới đợt refactor; T03-P1 0,0101 (người dùng nhận).
