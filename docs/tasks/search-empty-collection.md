# search-empty-collection: kế hoạch task
Nguồn: `docs/plans/search-empty-collection.md` (2026-12-26), không có spec, không có Figma. Người lập: task-planner, 2026-12-26. Trạng thái: ĐÃ DUYỆT (lead).

## 0. Tóm tắt
**Đường:** đầy đủ, cỡ L. Trượt hai tiêu chí đường nhanh (`workflow.md` 12.2): (4) ở `/search` không ra kết quả, thẻ đầu nằm trong màn hình đầu nên có thể là LCP; (5) nạp dữ liệu product động. Gộp MỘT task: không JS, khoảng 25 dòng Liquid.
**Rủi ro perf:** (a) ảnh LCP: có, thẻ đầu ở `/search` · (b) JS lúc tải: `product-card.js` do chính thẻ in ra, chỉ ở `/search` khi không ra kết quả · (c) trạng thái xê dịch: có, kết quả chèn vào ngăn · (d) file nạp mọi trang: không → perf-auditor: **có** (AC P1, P2).

| Tầng | Áp dụng |
|---|---|
| 01 Liquid, 04 trạng thái rỗng, 05 locale | gộp vào `t01-05` |
| 02 CSS | N/A: dùng lại class có sẵn, 0 luật mới |
| 03 JS | N/A: 0 JS mới; `search-drawer-results.js:57` chèn nguyên mọi node của phản hồi |
| 06 Perf, 07 A11y | N/A cấp block: đo trong AC P1, P2, A1, A2; điểm Lighthouse ở mốc template |

| Task | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|
| t01-05 | liquid-builder | ≤ 1 ngày, một lượt; chưa hiệu chỉnh | không block nào; mỗi lúc một luồng sửa `locales/` | `feat/search-empty-collection-t01-05` |

## 1. Kiểm lại kế hoạch với code
**Không bị JS lọc bỏ.** `assets/search-drawer.js` chỉ mở, đóng ngăn; phần kết quả ở `assets/search-drawer-results.js`: `replaceChildren(...src.childNodes)` (dòng 57) giữ mọi node, tab chỉ xử lý `[role=tab]` (dòng 101-118), vùng live chỉ lấy `[data-live-text]` ĐẦU TIÊN (dòng 59-60), không file JS nào đọc `data-results-count`.

**`product-card` trong ngăn KHÔNG ổn, kế hoạch cần đổi:**
- Thẻ `<script>` của thẻ sản phẩm (`product-card.liquid:589`) đi qua `DOMParser` nên không chạy. Trang không có sẵn thẻ sản phẩm nào thì quick add rời sang `/cart`, còn swatch, lưới size và ảnh hover không phản hồi.
- CSS: tài liệu Shopify (stylesheet subsetting, tra 2026-12-26) nói `styles.css` chỉ gồm file trong cây render của trang. `predictive-search` không nằm trong cây đó, nên thẻ có thể mất hết CSS. Preview của dự án đo được là chưa lọc (`rules/css.md` mục 3), nên lỗi này KHÔNG lộ khi thử. Vì lý do đó CSS của kết quả đang ở `search-drawer.liquid` (ghi chú dòng 94, 99).

| Lựa chọn cho ngăn | Được | Mất |
|---|---|---|
| **`search-result-card` (chọn)** | 0 JS, 0 CSS mới, chắc chắn có CSS, giống lưới `featured_products` (`search-drawer.liquid:50-54`) | không quick add trong ngăn |
| `product-card` + in script và CSS ở `search-drawer.liquid` | có quick add | thêm 13 KB JS (chưa nén) và CSS của thẻ ở MỌI trang; giỏ mở chồng lên ngăn đang mở |

Trang `/search` vẫn dùng `product-card` như kế hoạch: script và CSS nằm trong cây render nên chạy đủ.

**Snippet chung: KHÔNG tạo.** Hai nơi khác nhau thẻ, cấp tiêu đề, class lưới, `loading`; phần trùng chỉ là vòng lặp `limit: 4` khoảng 3 dòng, snippet sẽ cần hơn 5 tham số.

## 2. AC của block → AC task
| Kế hoạch | AC task |
|---|---|
| B1 | N1, N2 (quick add chỉ ở `/search`, chờ câu hỏi 1) |
| B2 | N3 |
| B3 | A1, A2 |
| B4 | P2 |
| Ràng buộc mục 2 kế hoạch | P1, A1, R1 |

## 3. Task.01-05 (gộp)
**Mục tiêu:** tìm không ra thì khách thấy tối đa 4 sản phẩm của collection đã chọn, ở `/search` và trong ngăn; mọi trường hợp khác HTML như cũ.
**Đầu vào:** `settings.search_empty_collection` (`settings_schema.json:1814`, kiểu collection, trả về object).

**File được sửa**
- `sections/main-search.liquid` · `sections/predictive-search.liquid` · `sections/search-drawer.liquid` (đúng một khai báo CSS, xem R1)
- `locales/en.default.json`: MỘT khóa **`search.suggestions_heading`** = "You may also like", đặt ngay sau `search.no_results` (dòng 174); dùng chung hai nơi
- `tools/qa/search-empty-collection.cjs` (mới, script kiểm N1, N2, P2, A2) · `docs/plans/search-empty-collection.md`, `docs/tasks/search-empty-collection.md`

**Làm**
1. Điều kiện chung: collection khác blank và `products_count > 0`.
2. `/search`: khi `search.performed` và `results_count == 0`, sau câu ở dòng 26-32: `<h2>` (trang có `h1` ở dòng 6) dùng class chữ có sẵn, rồi `ul.main-search__results[role=list]`, mỗi `li` một `product-card` với `id_prefix: section.id`, `sizes` riêng. Thẻ 1 `loading: 'eager'`, `fetchpriority: 'high'`; thẻ 2–4 lazy. Không truyền `quick_view` (trang không có khung xem nhanh).
3. Ngăn, nhánh dòng 76-78: bọc câu "không có kết quả" và nhóm gợi ý bằng `div.search-drawer__empty` có sẵn (grid, gap 32, `search-drawer.liquid:135`); trong nhóm: `h3.search-drawer__heading.body-xs`, `ul.search-drawer__grid`, `search-result-card`. Chỉ in lớp bọc khi có gợi ý.

**Hiệu ứng:** không thêm. Hover, quick add của thẻ do CSS có sẵn của `product-card`.

**Thao tác:** gõ từ khóa không ra trong ngăn (N2) · Enter sang `/search` (N1) · bấm thẻ (N1, N2) · quick add (N1) · gõ tiếp thành từ có kết quả rồi xóa hết (N2) · tắt JS ở `/search`: phần gợi ý do máy chủ in, xem N1.

**Nơi đặt và va chạm**
| Nơi | Va chạm | AC |
|---|---|---|
| `/search` | thẻ đầu là LCP; lưới `auto-fill` cột hẹp (`main-search.liquid:97`) | P1 |
| Ngăn tìm kiếm, mọi trang | dòng "Searching…" cao 44px phủ lên hàng đầu (`search-drawer.liquid:171-177`); vùng cuộn riêng | P2 |
| `/search` với ngăn mở, cùng sản phẩm hai nơi | id trùng | A1 |

**Lưu ý**
1. Câu "không có kết quả" ở `/search` là `role="status"` (dòng 26): gợi ý phải nằm NGOÀI thẻ này, nếu không trình đọc đọc cả danh sách.
2. `p[data-live-text]` (dòng 77) giữ là node đầu tiên có thuộc tính đó và nằm ngoài lớp bọc.
3. Khối này nằm trong `paginate search.results`: thử cả `/search?q=zzzzqx&page=2` để chắc bốn sản phẩm không bị cắt theo trang (K2).
4. `sizes` mặc định của `product-card` là 25vw/50vw, trong khi cột ở đây chỉ khoảng 148–228 px từ 360 px trở lên: tải ảnh thừa ở 1440.
5. `main-search.liquid` là file cũ: class không tiền tố `s-`; thêm class thì theo kiểu cũ, không trộn hai kiểu (`rules/naming.md` 5.1).
6. Khóa dịch không có đuôi `_html`: không thêm `escape` (L4). Không in tên collection.

**KHÔNG làm:** không sửa `config/`, `product-card.liquid`, `search-result-card.liquid`, file JS nào; không đổi `featured_products`.

**Cách dựng trạng thái:** từ khóa không ra: `zzzzqx`. Lead đẩy setting thử lên theme unpublished bằng `tools/qa/settings-audit-push.cjs`, không sửa `settings_data.json` của người dùng. Collection thử có ≥ 5 sản phẩm, gồm một sản phẩm một biến thể còn hàng và một sản phẩm tên dài; collection rỗng `qa-empty` tạo bằng `qa-empty-collection.mjs`.

### AC
| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | Cho collection ≥ 5 sản phẩm; khi mở `/search?q=zzzzqx`; thì có tiêu đề và ĐÚNG 4 `.product-card` theo thứ tự collection, link và quick add chạy | `search-empty-collection.cjs page`, 375 và 1440, ba trình duyệt: đếm thẻ = 4, cả ở `&page=2` và khi tắt JS; bấm thẻ 1 tới URL của sản phẩm đó; quick add trên sản phẩm một biến thể: `/cart.js` tăng đúng 1 và giỏ phản hồi theo setting sau khi thêm | functional-qa | log từng ca | B1 |
| AC-T01-N2 | Khi gõ `zzzzqx` trong ngăn; thì thấy câu "không có kết quả", tiêu đề và ĐÚNG 4 `.search-result-card`; gõ tiếp thành từ có kết quả thì gợi ý mất | `search-empty-collection.cjs drawer`, trang chủ và `/cart`, 375 và 1440, ba trình duyệt: đếm = 4; bấm thẻ 1 tới đúng URL; đổi sang từ có kết quả: đếm trong `#SearchDrawer-Results` = số kết quả, 0 tiêu đề gợi ý; xóa hết: `#SearchDrawer-Empty` hiện, `#SearchDrawer-Results` rỗng | functional-qa | log từng ca | B1 |
| AC-T01-N3 | HTML không đổi khi: (i) setting trống, (ii) collection `qa-empty`, (iii) từ khóa có kết quả dù setting có giá trị | so bản trước và bản sau, bỏ khoảng trắng giữa thẻ và `?v=`: `.main-search` của `/search?q=…` và phần thân phản hồi `/search/suggest?q=…&section_id=predictive-search`; 3 ca × 2 nơi, mỗi ca 0 khác biệt | functional-qa | 6 kết quả so | B2 |
| AC-T01-N4 | Từ khóa 120 ký tự liền không làm ngăn hay trang tràn ngang (C10) | ngăn và `/search`, không ra kết quả, có gợi ý, 320 và 375, ba trình duyệt: `scrollWidth ≤ clientWidth` ở vùng cuộn của ngăn và ở trang | functional-qa | số đo | B1 |
| AC-T01-P1 | Ở `/search?q=zzzzqx` ảnh thẻ 1 tải đúng cách | HTML máy chủ: đúng MỘT ảnh `fetchpriority="high"` và không lazy, là ảnh thẻ 1; thẻ 2–4 `loading="lazy"`. Ở 375 mật độ 3 và 1440 mật độ 1: bề rộng ảnh tải của thẻ 1 trong khoảng 1–1,6 lần (khung × mật độ), không tính khi đã là ảnh gốc lớn nhất (QH1, QH2); CLS lúc tải ≤ 0,01 do vùng này | perf-auditor | HTML + bảng `currentSrc` | kế hoạch mục 2 |
| AC-T01-P2 | Chèn gợi ý vào ngăn không gây xê dịch | `search-empty-collection.cjs cls`, chặn font, 375 và 1440, Chromium: rỗng → đang tải → không ra (có gợi ý) → có kết quả → không ra; tổng `layout-shift` (kể cả `hadRecentInput`) của mỗi bước ≤ 0,01 và không lớn hơn bản trước quá 0,005; lúc "Searching…" hiện, đáy của nó ≤ đỉnh tiêu đề gợi ý; ảnh trong ngăn 100 % lazy (QC1) | perf-auditor | bảng bước → số, hai bản | B4 |
| AC-T01-A1 | Axe sạch, tiêu đề đúng cấp | `/search?q=zzzzqx` (ngăn đóng và ngăn mở với cùng từ khóa), 375 và 1440: axe wcag2a, 2aa, 21aa, 22aa, best-practice, 0 vi phạm trong vùng gợi ý và 0 vi phạm mới toàn trang so với bản trước; 0 id trùng; tiêu đề là `h2` ở trang, `h3` trong ngăn (dưới tiêu đề của hộp thoại); 320 px và chữ 200 % ở 375: 0 cuộn ngang (QC3) | a11y-auditor | JSON axe, cây heading | B3 |
| AC-T01-A2 | Thông báo đúng một lần, không đọc gợi ý (4.1.3) | `search-empty-collection.cjs live`: ghi mọi lần đổi chữ của `#SearchDrawer-Status` bằng MutationObserver sau khi gõ `zzzzqx`: đúng 1 lần có chữ, bằng câu `search.no_results`, không chứa tên sản phẩm. `/search`: `[role=status]` của `.main-search` chỉ chứa câu đó; vùng status của quick add rỗng lúc tải | a11y-auditor | log MutationObserver | B3 |
| AC-T01-R1 | Code sạch, đúng phạm vi | chỉ file trong danh sách; `theme check --path .` 0 error; `validate_theme` sạch; `naming.cjs`, `stylesheet-comments.cjs` không thêm FAIL so với HEAD (Q00); 0 dòng JS mới; CSS mới chỉ MỘT khai báo `grid-template-columns: minmax(0, 1fr)` ở `.search-drawer__empty`; có `limit: 4`, không vòng lặp lồng (QH5); 0 chuỗi cứng; §0.5 luật 1–5 không còn P1, riêng vòng lặp ở hai nơi đã có lý do tại mục 1 | code-reviewer | log lệnh, bảng §0.5 | kế hoạch mục 2, DoD tầng |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng theo `rules/plan.md`.
**Lượt kiểm:** code-reviewer → functional-qa → a11y-auditor → perf-auditor (chờ máy hết đo Lighthouse).
**Bàn giao:** doc-writer cập nhật tài liệu hai section và `docs/codebase-map.md` (setting đã có nơi đọc).

## 4. Rủi ro
- `settings` có đọc được đủ collection trong phản hồi `/search/suggest` hay không: tài liệu Shopify không nói rõ, chưa thử. N2 kiểm; trượt thì báo lead, không chuyển sang JS.
- Ở 1440, bốn thẻ chỉ chiếm khoảng nửa hàng vì lưới `auto-fill` của trang kết quả; giữ theo kế hoạch ("dùng lại cách bày thẻ").

## 5. Câu hỏi mở (lead trả lời)
1. **Cần trước khi giao builder:** đồng ý ngăn dùng `search-result-card`, nên quick add chỉ có ở `/search`? B1 của kế hoạch đang đòi quick add ở cả hai nơi. Mặc định: đồng ý. Muốn giữ quick add trong ngăn thì thêm `sections/search-drawer.liquid` vào file được sửa và lập lại N2, P1, P2, R1.
2. Chữ tiêu đề "You may also like" (trùng chữ với `cart.page.empty_products`, khóa riêng để dịch độc lập)? Mặc định: dùng.
3. Class chữ của `h2` ở `/search`, vì không có thiết kế? Mặc định: `heading-xl`, nhỏ hơn `h1` (`heading-3xl`).

## Lịch sử
- 2026-12-26: lập bản đầu; đổi loại thẻ trong ngăn so với kế hoạch (mục 1).
- 2026-12-26 17:08: lead đồng ý câu 1: ngăn dùng search-result-card, quick add chỉ ở /search (kế hoạch lead viết thiếu dữ kiện script qua DOMParser); câu 2, 3 theo mặc định.
- 2026-12-26 17:17: code-reviewer vòng 1: 3 P1 (tràn ngang với từ dài, đo tĩnh 960/335; script `cls`, `live` PASS giả). Lead chọn thêm một khai báo CSS ở search-drawer.liquid, đổi R1, thêm N4. Vòng sửa 1.
- 2026-12-26 17:27: vòng sửa 1 xong ở nháp, lead xem diff; từ 120 ký tự hết tràn trên trang tĩnh ba trình duyệt. Bắt đầu thử trang thật: theme dev chạy từ scratchpad/draft-live, search_empty_collection = qa-test.
- 2026-12-26 18:03: trang thật (functional-qa hết lượt, không báo cáo; lead đọc log từng lượt chạy): N1 page 375/1440 có JS và không JS, ba trình duyệt ĐẠT; N2 drawer / và /cart 375/1440 ba trình duyệt ĐẠT (Firefox /cart sập trang một lần, chạy lại ĐẠT); N4 overflow 320/375 ba trình duyệt, thêm isMobile Chromium + WebKit ĐẠT; N3 (iii) từ khóa có kết quả: 0 khác biệt; live: câu "No results" đọc đúng một lần, ba trình duyệt; cls 0 ở 375 và 1440 (Chromium). Từ khóa thử đổi thành `title:zzzzqx`: tìm "zzzzqx" trên store vẫn ra 17 kết quả. Còn: N3 (i), (ii); axe; perf.
- 2026-12-26 18:07: N3 (i), (ii) ĐẠT trên trang thật: setting trống, handle đã xóa, bộ sưu tập rỗng `qa-empty`: 15/15 URL giống HTML bản cũ. Còn lại: axe (a11y-auditor), perf, code-reviewer rà nhỏ vòng sửa 1 (lead mới xem diff), snapshot, tài liệu. TẠM DỪNG theo yêu cầu người dùng; code ở tools/qa/.state/drafts-20261226.
- 2026-12-26 18:19: code-reviewer rà nhỏ vòng sửa 1: 0 P0/P1; theme check 0 error, validate_theme 4/4; R1 ĐẠT. P2: script cls bước 2 nay đòi từ khóa có kết quả thật (đã sửa). Mọi chỗ AC ghi zzzzqx: dùng title:zzzzqx.
- 2026-12-26 18:21: tài liệu C2 xong (main-search, predictive-search, search-drawer, impact-map); axe, Lighthouse ghi chưa kiểm, sửa khi có số. Còn nợ tài liệu, gộp vào lượt của product-badges-more: en-default-json, search-result-card-liquid, product-card-liquid; codebase-map N93.
- 2026-12-26 18:26: a11y-auditor (Chromium): A1 ĐẠT phần do block gây ra (axe 0 mọi mức ở 4 ca, 0 id trùng, h2/h3 đúng, 320 đạt), A2 ĐẠT, focus ĐẠT. Vế "chữ 200 % ở 375: 0 cuộn ngang" KHÔNG ĐẠT vì hai lỗi có từ trước: ngăn rộng 493/401 (overlay-dialog__panel không khai cột, mở FIX-69) và header trang 401/375 (site-header, file người dùng, refactor-backlog). Còn: Lighthouse (P1), Firefox và WebKit cho axe.
- 2026-12-26 21:21: P1 ĐẠT (trang thật, Chromium, /search?q=title:zzzzqx): 4 thẻ, đúng 1 ảnh fetchpriority high không lazy ở thẻ 1, thẻ 2 đến 4 lazy; ảnh tải 533 cho khung 162 × mật độ 3 (1,10 lần), 250 cho 160 × 1 (1,56 lần); CLS 0. Góp ý có từ trước, mọi lưới thẻ: ảnh vuông bị cắt vào khung 4:5 cần 606 px, tải 533 (0,88).
- 2026-12-26 22:39: Lighthouse chung 4 block ĐẠT, số ở docs/tasks/reveal-on-scroll.md. Trang /search không đo Lighthouse.
