# collection-facets-live: kế hoạch task (PRD-22)
Nguồn: `docs/plans/collection-facets-live.md` (KH, chốt 2026-12-23), không Figma/spec. task-planner, 2026-12-23. Trạng thái: DUYỆT G2a 2026-12-23.

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (1) có JS, (2) sửa `overlay-dialog` dùng chung, (3) nhiều trạng thái, (5) dữ liệu lọc động.
**Rủi ro perf:** (a) LCP: có, thẻ 1 của lưới · (b) JS lúc tải: có, loader `defer` · (c) xê dịch: có, lưới 24 → 2 thẻ kéo chân trang · (d) mọi trang: có, CSS `overlay-dialog` → perf-auditor: **có** (B0, T04, T06).

| Task | Agent chính | Cỡ (trần 1 ngày) | Phụ thuộc | Nhánh `feat/PRD-22-collection-facets-…` |
|-|-|-|-|-|
| B0 mốc, T0 | FQ, PF | M | theme dev | không |
| 01 | liquid-builder | M | B0 | `t01-frame` |
| 02 | css-builder | M | 01 | `t02-content-style` |
| 03a lọc, sắp xếp, URL | js-builder | L | 02 | `t03a-behavior` |
| 03b giá, nút Show | js-builder | M | 03a | `t03b-price` |
| 04 | js-builder + css-builder | M | 03b | `t04-states` |
| 05 | N/A: chỉ có locale `en`, khóa thêm đủ ở 01, JS không chứa chuỗi | | | |
| 06, 07 | PF, AX | S | 04 | chỉ khi có sửa |

Tách 03 vì gộp quá trần. Tách nhánh từ `dev` SAU khi PRD-21a và FIX-43 merge (hiện chưa).
Viết tắt: FQ functional-qa, CR code-reviewer, AX a11y-auditor, ND design-fidelity-qa, PF perf-auditor. Bằng chứng: **L** log lệnh, **F** file:dòng, **J** JSON số đo, **Ả** ảnh.

## 1. AC block → AC task
| Block | AC task |
|-|-|
| N1 | T03a-N1, N6 |
| N2 | T01-N1, T03a-N2 |
| N3 | T03b-N1, N2 |
| N4 | T03a-N3, T04-A2 |
| N5 | T03a-N4 |
| N6 | T01-N2, T02-N2, T03a-N5 |
| A1 | T03a-A1 |
| A2 | T04-A1, T02-A1, A2, T07 |
| P1 | T03a-P1, T04-P1, T06 |
| R1 | mọi AC R, T01-R3 |

## 2. Bước 0, fixture, script
**Fixture:** **F1** `/collections/all` · **F2** `/collections/all-dresses?view=qa-main-collection` (8 sp/trang, scheme-2) · **F3** = F1 + `?filter.v.price.gte=999999999` (0 kết quả) · **F4** `templates/collection.qa-facets-off.json` (mới, gitignored, `show_filters: false`) · **F5** collection rỗng, handle do B0 tìm; không có thì ghi CHƯA KIỂM.

**`tools/qa/collection-facets.cjs <chế độ> [--path] [--width 1440|375] [--browser chromium|webkit]`** (FQ viết, qua `preview.cjs`). Chế độ: `before` `same` (so với `before`) `t0` `nojs` `parity` `sort` `history` `race` `fallback` `zero` `focus` `price` `show` `live` `cls` `load`. In `PASS|FAIL <AC> <ca> {số}`; dòng FAIL kèm lệnh tái hiện nguyên văn. Thoát 0/1/2; ca chặn, làm chậm, đổi request in số lần khớp, 0 thì thoát 2 (K3). Một lượt = một chế độ × một rộng × một trình duyệt, < 90 s. Từ `tools/`:
`timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/collection-facets.cjs <chế độ>`

**B0, trước khi builder sửa:**
1. FQ lượt 1: viết script, chạy `before` (ghi `tools/qa/.state/prd-22/`: HTML section F1–F5, mọi `dialog[data-overlay-dialog]` ở `/` và F1, số node, request script) và `parity` trên code cũ, phải FAIL (tick mà lưới không đổi).
2. FQ lượt 2: `t0`, đủ KH §8, thêm: (4) link phân trang, `url_to_remove`, link sắp xếp trong phản hồi `section_id` có lẫn `section_id=` không; (5) nhóm > 50 giá trị in đủ không; (6) `range_max` đổi khi lọc không. (1) sai → DỪNG, bàn lại.
3. PF: Lighthouse F1 (qua gzip-proxy): `STORE_URL=https://127.0.0.1:9242 NODE_EXTRA_CA_CERTS=<repo>/tools/qa/.state/proxy-cert.pem BLOCK=theme MSYS_NO_PATHCONV=1 node qa/lighthouse-store-cookie.mjs "/collections/all" <mobile|desktop> 5 <outDir>`; `node qa/css-size.cjs` cho 3 file Liquid; `mc-t02b-cls.cjs <out.json> /collections/all`.
4. AX: `node qa/mc-t07-a11y.cjs <outDir>` làm mốc axe. Sau T01, script `mc-*` không còn hợp markup.

**Thứ tự:** B0 → 01 → 02 (có thể merge, trang đủ dùng) → 03a → 03b → 04 → 06, 07 → C2. Mỗi lúc một agent dùng storefront, tối đa 2 AC storefront mỗi lượt.

## 3. Chi tiết
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng (cột BC), DoD tầng (CLAUDE §9) đạt, cổng lead qua.

### Task.01: khung và markup (liquid-builder)
- **Làm** (KH §3–5): (1) gốc `<collection-facets>` với `data-*`, chưa có script và `data-update-src`; (2) thanh công cụ, bảng `drawer-start` chứa chip; (3) `facet-sort` trong dialog `dropdown`, `sort_by` ẩn trong form; (4) thanh giá, bọc có `hidden`; hai vùng live rỗng (trong bảng, ngoài trang); (5) khóa locale.
- **KHÔNG:** CSS, JS, setting, `product-card`, `localization-form`.
- **File:** `sections/main-collection.liquid`, `snippets/facet-filters.liquid`, `snippets/facet-sort.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/collection-facets-live.md`, `docs/tasks/collection-facets-live.md`.
- **Bài học:** L1, L2, L6, C4, H2, H3, K2.
- **LƯU Ý:**
  - `min_value.value` là đơn vị nhỏ, URL cần đơn vị lớn: chia `100.0` như `facet-filters.liquid:116`. Quên thì giá sai 100 lần.
  - Link sắp xếp duyệt `collection.filters` cả khi `show_filters` tắt; `url_encode` tên và giá trị; chọn `?`/`&` theo `collection.url` (L2).
  - URL không có sắp xếp: không in `sort_by=` rỗng.
  - `quick-view-dialog` đang nằm trong nhánh có sản phẩm (`main-collection.liquid:217-219`): đưa ra NGOÀI `data-facets-results`, in cả khi 0 kết quả (câu 8).
  - Cỡ lưới (KH §0): hai cỡ là 3 và N (N = 3 → 3 và 4), Large = ít cột hơn; `checked` ở cỡ có số cột = N; biểu tượng theo số cột; hai chuỗi `sizes` ở `data-*`; `sizes` ban đầu của ảnh giữ nguyên theo N.
  - Không có lọc: không in nút Filter và bảng; bỏ nhánh tiêu đề "Sort by" (`:240-244`), tham số `show_filters`.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T01-N1 | Mở F2 + 1 màu + giá `lte` + `sort_by`: mỗi link trong menu có đúng các cặp tham số của URL, chỉ khác `sort_by`, không `page`; bấm một link thì thứ tự lưới = mở thẳng URL đó | `nojs`, 1440; 0 link lệch | FQ | L | N2 |
| T01-N2 | F2 + `sort_by`: tick 2 ô + giá, bấm nút đáy bảng → 1 lần tải trang; URL đủ lọc, giữ `sort_by`, `view`; chip trong bảng = số trên nút Filter | `nojs`, 1440, 375 | FQ | L | N6 |
| T01-N3 | F3: dòng rỗng + "Clear all"; F4: 0 nút Filter, còn sắp xếp; F5: 0 thanh công cụ | `nojs --path` | FQ | L | N1 |
| T01-P1 | Node trong gốc, trừ lưới, phân trang, `quick-view-dialog`: ≤ mốc + 120 ở F1; 0 request script thêm | `same` | FQ | J | KH §7 |
| T01-A1 | F1 mở từng dialog: axe 0 mọi mức; đúng 1 `aria-current="true"` trong menu; 0 id trùng (1.3.1, 4.1.2) | axe 1440, 375, sau `settle` | AX | J | A2 |
| T01-R1 | Schema: 0 setting thêm, 0 id đổi; preset trùng default 0 | `git diff` khối schema; `preset-dupes.cjs` | CR | F | R1 |
| T01-R2 | §0.5 luật 1–5: 0 P1; `naming.cjs check snippets/facet-sort` FAIL=0; theme check 0 error, `validate_theme` sạch, theme dev nhận file | bảng luật | CR | F, L | R1 |
| T01-R3 | `dialog[data-overlay-dialog]` ở `/` và quick view F1: outerHTML = `before`. Không tính: token, `?v=` | `same`, 0 khác | FQ | L | R1 |

- **Bàn giao cho 02, 03a:** `data-*` KH §4; hai nhãn nút đáy (câu 6).

### Task.02: style (css-builder)
- **Làm:** thanh công cụ, chip, chân bảng; `facet-sort`; `dropdown`; thanh giá; hai nhãn theo `:defined`.
- **KHÔNG:** sửa `localization-form`; style đang tải (T04).
- **File:** `sections/main-collection.liquid`, `snippets/facet-filters.liquid`, `snippets/facet-sort.liquid`, `snippets/overlay-dialog.liquid`.
- **Bài học:** C1, C2, C4.
- **LƯU Ý:**
  - Cỡ lưới: thay luật `:has(small)` = N + 1 bằng hai cỡ 3 và N (N = 3 → 3 và 4), chỉ từ 48em; mặc định trước khi khách chọn = N, không nháy cột lúc tải.
  - Custom element mặc định `display: inline`: gốc cần `display: block`, không thì nền và lề vỡ.
  - Tên neo riêng từng instance: section đặt biến công khai của `overlay-dialog` trong `{% style %}`, theo mẫu `localization-form.liquid:376-385`; canh mép ĐẦU nút (ảnh 05), khác mẫu canh mép cuối.
  - Biến thể không chứa chữ `drawer` nên nhận scheme modal (`overlay-dialog.liquid:25`): section truyền `scheme` của drawer.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T02-N1 | F1. 1440: Filter, sắp xếp, cỡ lưới, số sp từ trái sang; menu cách đáy nút 8 ±1 px, mép đầu lệch ≤ 1 px. 375: Filter trái, sắp xếp phải, số sp ẩn, menu cũng neo dưới nút (cách 8 ±1 px), nằm trọn trong bề ngang màn hình. Giả lập không có anchor positioning: menu là bảng trượt có tiêu đề, nút đóng. Cả hai: bảng lọc mép trái = 0, chân bảng thấy được khi mở mọi nhóm | rect, Chromium; so ảnh `Sources/collection page-03…05` | ND | J, Ả | N1, N2 |
| T02-N3 | F1 ở 1440 và 768: mở trang 4 cột; Large → 3 cột; Small → 4 cột. Đặt N = 2, 3, 5 ở fixture: hai cỡ là 2 và 3, 3 và 4, 3 và 5, mở trang ở N. 375: 0 nút cỡ, số cột theo `columns_mobile` | `nojs --case grid`, đếm cột bằng `grid-template-columns` | FQ | L | N1 |
| T02-N2 | Chưa có JS mới, trang vẫn dùng đủ | `nojs` PASS, 1440, 375, Chromium, WebKit | FQ | L | N6 |
| T02-P1 | 4 file: CSS min ≤ mốc + 4,5 KB (người dùng chốt 12-23), ghi riêng `overlay-dialog`; 0 chú thích | `css-size.cjs`, `stylesheet-comments.cjs` | CR | L | KH §7 |
| T02-A1 | Scheme 1, 2: chữ ≥ 4,5:1; dấu tick, viền, focus ≥ 3:1; link sắp xếp và chip cao ≥ 44 px; 320 px: 0 cuộn ngang khi đóng, mở bảng, mở menu; forced-colors thấy tick (1.4.3, 1.4.10, 1.4.11, 2.5.8) | công thức + `scrollWidth` | AX | J, Ả | A2 |
| T02-A2 | Enter mở menu, Tab tới từng link, thấy focus; Esc đóng, focus về nút (2.1.1, 2.4.3, 2.4.7) | 1440, 375 | AX | L | A2 |
| T02-R1 | `overlay-dialog`: 0 dòng CSS cũ bị sửa hay xóa, luật mới chỉ chứa `--dropdown`; 0 khai báo lặp `base.css`; §0.5 0 P1 | `git diff`, bảng đối chiếu | CR | F | R1 |

### Task.03a: lọc, sắp xếp, URL (js-builder)
- **Làm:** loader; module `attach(el, signal)`; đồng bộ lưới, số (cả nhãn nút Show), count, chip, link sắp xếp; lịch sử; đường lui.
- **KHÔNG:** giá, nút Show (03b); `aria-busy`, vùng live (04); sửa JS khác.
- **File:** `assets/collection-facets.js`, `assets/collection-facets-update.js`, `sections/main-collection.liquid` (chỉ script và `data-update-src`).
- **Bài học:** J1, J2, J3, J5, A1, C5, H1, K1.
- **LƯU Ý:**
  - Giữ và phát lại theo `cart-page.js:119-151`. Import hỏng: tick → gửi form, link → theo `href`.
  - **Loader phải nghe `popstate`**, không chỉ module: sau khi tải lại hoặc rời đi rồi về, Back tới mục cũ hơn chỉ bắn `popstate`, không tải trang (câu 9).
  - Link `#` cũng bắn `popstate`: bỏ qua khi đường dẫn và query không đổi. Back về URL có `page=2` phải lấy đúng trang 2.
  - Ctrl/Cmd/Shift + bấm trên link: để trình duyệt xử lý.
  - URL mới = URL hiện tại, bỏ tham số do form quản, `page`, `section_id`, rồi thêm giá trị form khác rỗng (câu 1).
  - `<script>` trong HTML thay vào không chạy (tài liệu Shopify, Section Rendering); `product-card.js` do từng thẻ in khi cần (`product-card.liquid:199-201`, `:515`) (câu 8).

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T03a-N1 | F1 và F2: tick 1 ô → so với tab mới mở cùng URL: thứ tự handle lưới, số sp, `checked`/count/`disabled` từng ô, chip, href sắp xếp và phân trang giống hệt; 0 request tài liệu; bảng còn mở; 0 `section_id=` trong href. Không tính: `disabled` của ô đang focus, nhóm mở/đóng | `parity`; phải FAIL trên code cũ | FQ | L | N1 |
| T03a-N2 | Đang lọc màu, chọn giá tăng dần → menu đóng, nút và tick đổi, URL còn màu, lưới = mở thẳng; rồi tick cỡ → còn `sort_by` | `sort`, 1440, 375 | FQ | L | N2 |
| T03a-N3 | A → lọc B → sắp xếp C → gỡ chip D; Back ×3, Forward ×3: mỗi bước lưới, ô tick, chip khớp URL. Ca bẩn: tải lại ở C rồi Back; sang trang sp rồi Back ×2; đi link `#` (0 request); mở từ `?page=2` rồi lọc, Back | `history`, Chromium, WebKit | FQ | L | N4 |
| T03a-N4 | Phản hồi trễ 1500, 800, 200 ms, tick 3 ô cách 100 ms: cuối cùng đủ 3 ô, lưới = mở thẳng, 0 lần vẽ kết quả cũ sau kết quả mới | `race`, đếm 3 lần trễ | FQ | L | N5 |
| T03a-N5 | (a) chặn module; (b) fetch 500; (c) HTML thiếu vùng: tick và sắp xếp tới đúng URL bằng 1 lần tải trang. (d) module trễ 3 s: tick và bấm sắp xếp ngay, không mất. (e) asset khác tên miền: 0 lần tải trang | `fallback`, mỗi ca đếm ≥ 1 lần khớp | FQ | L | N6 |
| T03a-N6 | Mở F3, "Clear all": lưới có thẻ; ở 1440 bấm xem nhanh mở dialog, chọn swatch đổi ảnh; `product-card.js` có đúng 1 lần trong request | `zero` | FQ | L | N1 |
| T03a-P1 | F1 tải xong + 5 s không chạm: đúng 1 request `collection-facets.js`, 0 `collection-facets-update.js`; rê vào nút Filter: 1. Ghi gzip | `load`; `js-size.cjs` | FQ | J | P1 |
| T03a-A1 | Tick bằng Space ở nhóm cuối, bảng đã cuộn: cùng node (`===`), còn focus, `scrollTop` lệch ≤ 1 px, nhóm mở/đóng y nguyên. Bỏ tick làm count thành 0: vẫn focus, `disabled` khi rời ô (2.4.3) | `focus`, 1440, 375 | FQ | L | A1 |
| T03a-R1 | §0.5 0 P1; `import(new URL(…, location.href))`; mọi listener theo `AbortController`; 0 style inline trừ biến CSS; 0 `innerHTML` lên trang; theme check, `validate_theme` sạch | đọc code, log | CR | F, L | R1 |
| T03a-N7 | F1, 1440: chọn Large rồi tick, sắp xếp, Back (không rời trang): vẫn Large, 3 cột; ảnh thẻ có `currentSrc` rộng ≥ bề rộng hiển thị × DPR hoặc bản lớn nhất ảnh gốc có, cả sau khi thay lưới. Rời sang trang sản phẩm rồi Back: cỡ và `sizes` khớp nhau. Không chạm nút cỡ: 0 request ảnh thêm | `parity --case size` | FQ | L | N1 |

- **Lượt:** N1+N2 · N3 · N4+N6 · N5 · N7+P1 · A1.

### Task.03b: thanh giá, nút Show (js-builder)
- **Làm:** hai tay cầm ↔ hai ô số; Enter ô giá; nút Show; gỡ `hidden` ở bọc thanh giá.
- **File:** hai file JS trên, `snippets/facet-filters.liquid` (chỉ `hidden`, thuộc tính range).
- **Bài học:** L1, C4, J2, H1, K1.
- **LƯU Ý:**
  - Enter trong ô số bấm ngầm nút Show (`form=`), `submit` không phân biệt được (như FIX-43): bắt `keydown` (câu 5).
  - `step` không chia hết giá cao nhất thì tay phải không bao giờ tới cuối (câu 4).
  - Mỗi phím mũi tên bắn một `change`: gộp trước khi gửi.
  - Đóng bảng: `overlay-dialog.js:93-96` trả focus ở tác vụ sau và có thể tự cuộn; cuộn tới lưới SAU đó.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T03b-N1 | F1: kéo mỗi đầu 10 bước → 0 request khi kéo, 1 khi thả; ô số khớp; kéo tay trái qua tay phải → dừng ở tay phải; để ở hai đầu mút → URL không có `filter.v.price.*` | `price`, 1440, 375 (chạm) | FQ | L | N3 |
| T03b-N2 | Gõ số rồi Tab, và gõ rồi Enter: mỗi cách 1 request, bảng mở, tay cầm khớp; gõ "từ" > "đến", số âm, số > giá cao nhất → hai đầu không vượt nhau, 0 lỗi console | `price` | FQ | L | N3 |
| T03b-N3 | F1 cuộn quá lưới, mở bảng, tick, bấm Show → bảng đóng, 0 tải trang, focus ở nút Filter, đỉnh lưới nằm trong viewport; nhãn = số sp sau lọc | `show`, 1440, 375 | FQ | L | N1 |
| T03b-A1 | Tay cầm có nhãn và `aria-valuetext` là giá đã định dạng; phím mũi tên, Home, End chạy; giữ mũi tên 5 nhịp → ≤ 1 request sau khi dừng; vùng chạm ≥ 24 px; axe 0 (2.1.1, 2.5.7, 2.5.8, 4.1.2) | 1440, 375 | AX | L, J | A2 |
| T03b-P1 | Kéo: 0 đọc–ghi layout xen kẽ; 0 script, `import()` mới | đọc diff | CR | F | P1 |
| T03b-R1 | Range không có `name`; §0.5 0 P1; chỉ sửa file cho phép | `git diff` | CR | F | R1 |

### Task.04: trạng thái (js-builder, css-builder)
- **Làm:** `aria-busy` + thanh chạy CSS (đổi 12-24, trước là `opacity`); vùng live; focus sau khi gỡ chip; giữ chiều cao vùng kết quả (câu 7).
- **File:** hai file JS, `sections/main-collection.liquid`.
- **Bài học:** A1, C1, C5, H1, J6.
- **LƯU Ý:** trang sau dialog modal bị `inert`: ghi đúng MỘT vùng live theo chỗ đang mở. BFCache giữa lúc tải có thể kẹt `aria-busy`: `pageshow` có `persisted` thì đồng bộ theo URL.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T04-N1 | Trễ 1500 ms: `aria-busy="true"` tới khi thay xong rồi mất, cả khi request bị hủy; lọc tới 0 kết quả hiện dòng rỗng; rời trang giữa chừng rồi Back không kẹt | `race`, `history` | FQ | L | N5 |
| T04-A1 | Mỗi lần cập nhật đúng 1 vùng live đổi chữ, bằng chữ số sp: tick → vùng trong bảng; sắp xếp → vùng ngoài; Back → vùng ngoài khi bảng đóng (4.1.3) | `live`, `MutationObserver` | AX | L | A2 |
| T04-A2 | Gỡ chip bằng Enter: focus sang chip kế, hết thì chip trước, hết nữa thì vùng `data-facets-active`; không bao giờ ở `body` (2.4.3) | 3 chip, gỡ lần lượt; "Clear all" | AX | L | A2, N4 |
| T04-P1 | F1, chặn font, phản hồi trễ 1500 ms: lọc 24 → ≤ 2 thẻ, → 0, "Clear all", đóng bảng, sắp xếp: CLS cả trang mỗi ca ≤ 0,1 (không cộng entry `hadRecentInput`) | `cls`, 1440, 375 | PF | J | P1 |
| T04-R1 | Hiệu ứng chỉ CSS `transform` (đổi 12-24, trước là `opacity`), tắt theo reduced-motion ở `base.css`; 0 khai báo lặp `base.css`; §0.5 0 P1 | đọc diff | CR | F | R1 |

### Task.06: perf (PF)
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T06-P1 | F1 mobile, desktop, trung vị 5: Perf ≥ 91, A11y = 100, CLS ≤ 0,1; LCP ≤ mốc B0 + nhiễu (max − min của 5 lượt mốc) | lệnh B0.3 | PF | J | P1 |
| T06-P2 | CPU ×4, tick 1 ô, lưới 24 thẻ: ghi tác vụ dài nhất; SỐ THAM KHẢO, không chấm; > 200 ms thì lead báo người dùng | longtask khi thao tác (H1) | PF | J | P1 |

### Task.07: a11y (AX, người dùng)
| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Ai | BC | Chứng minh |
|-|-|-|-|-|-|
| T07-A1 | Axe 0 ở vị trí nghỉ: F1 nghỉ, bảng mở, sau lọc, menu mở, F3 | 1440, 375 | AX | J | A2 |
| T07-A2 | Trọn luồng chỉ bằng bàn phím; zoom 400%; forced-colors | 0 bẫy focus, 0 cuộn ngang | AX | L, Ả | A2 |
| T07-A3 | NVDA và VoiceOver đọc số kết quả một lần sau tick và sau sắp xếp | nghe thật | người dùng | ghi nhận | A2 |

**C2:** doc-writer. Lead thử theme editor thật một lần sau 03a (K1). Firefox là nợ kiểm.

## 4. Câu hỏi đã trả lời (lead, 2026-12-23: theo mặc định; câu 2 sửa)
| # | Vấn đề | Mặc định | Được / Mất |
|-|-|-|-|
| 1 | Link Liquid chỉ biết lọc có trong `collection.filters`; tham số khác bị rơi | Có JS: chỉ lấy `sort_by` từ link, ghép vào URL hiện tại; không JS: link Liquid | Đủ tham số / đường lui vẫn rơi tham số lạ |
| 2 | KH §3 chưa rõ menu có neo ở mobile, có thanh tiêu đề không (ảnh 05 không có) | **Lead sửa:** neo ở MỌI bề rộng (video mobile giây 24–26). Khi neo: tiêu đề ẩn khỏi mắt nhưng vẫn là tên dialog; nút đóng ẩn khỏi mắt, hiện khi có focus (trình đọc màn hình trên điện thoại không có Esc). Không có anchor positioning: bảng trượt đủ tiêu đề, nút đóng | Đúng video / thêm luật cho nút đóng |
| 3 | A1 trái KH §4: ô đang focus có count 0 mà `disabled` thì mất focus | Hoãn `disabled` tới khi rời ô | Giữ focus / lệch máy chủ trong chốc lát |
| 4 | Thang và bước thanh giá chưa nêu | Range 0–100, JS đổi ra giá; đầu mút = bỏ tham số; `aria-valuetext` qua `Intl` | Luôn chạm hai đầu, hợp ₫ / giá lẻ phải gõ ô số |
| 5 | Enter trong ô giá: lọc hay đóng bảng | Lọc, bảng còn mở | Khớp "lọc ngay" / khác Enter của form thường |
| 6 | Chưa có JS mà ghi "Show 12 products" thì sai sau khi tick | Hai nhãn, `:defined` chọn; không JS: "Show results" | Không nói sai / thêm 1 node |
| 7 | Thay lưới sau 500 ms bị tính CLS (C5) | Giữ chiều cao cũ (biến CSS) tới lúc đóng bảng, hoặc tới thao tác kế | CLS đạt / tạm trống dưới lưới |
| 8 | Mở ở 0 kết quả: thiếu `product-card.js`, vỏ xem nhanh | Module tạo lại thẻ script có `src` chưa có trong trang; vỏ in ngoài vùng thay | 0 request lúc tải / trang 0 kết quả thêm HTML |
| 9 | KH để `popstate` ở module | Loader nghe `popstate`, `pageshow` rồi nạp module; hỏng thì tải lại trang | Back luôn đúng / loader thêm ít byte |
| 10 | T0 thấy "Most relevant" không đổi thứ tự | Vẫn hiện theo chốt, lead báo người dùng | Đúng chốt / mục không tác dụng |

## 5. Lịch sử
- 2026-12-23: bản đầu.
- 2026-12-23, người dùng chốt 2 chế độ hiển thị lưới (không làm 3): thêm T03a-N7; chốt tiếp số cột, sau đổi thành 3 và 4: thêm T02-N3, LƯU Ý Task 01, 02.
- 2026-12-23, lead duyệt G2a: câu 2 theo video, T02-N1 đổi phần 375; T06-P2 thành số tham khảo; còn lại theo mặc định.
- 2026-12-23, lead: GỘP Task 01 và 02 thành một nhánh `t01-02-frame-style`, một lượt kiểm: khung thiếu CSS thì lưới ra N + 1 cột. Code viết ở thư mục nháp ../VN-003-collection; B0 đo ở thư mục chính trước khi chép.
- 2026-12-23, lead chốt cách hiểu AC (theo câu hỏi của functional-qa khi viết script):
  - T01-N1: giá so theo SỐ (`500` = `500.0`).
  - T01-N2: số chip trong bảng = số trên nút Filter; khoảng giá tính một chip.
  - T03a-N2: chấm thêm 0 lần tải trang.
  - T03a-N7: "0 request ảnh thêm" = 0 request ảnh trong 3 s sau khi tải xong, không ảnh nào tải ở hai bề rộng; `sizes` khớp = bề rộng theo `sizes` / bề rộng ô trong 0,98–1,2.
  - T01-P1: script tính là file `/assets/` của theme. T01-R3 ở F1: mọi dialog trừ bảng lọc và menu sắp xếp.
  - Fixture thêm: `collection.qa-grid-2`, `-3`, `-5` cho T02-N3.
- 2026-12-23, bàn giao từ Task 02 cho 03b: JS ghi `--stf-facet-filters-from`, `-to` (%, trên `.facet-filters__range`) ngay khi gắn; hai tay cầm cùng ở 100% thì tay max che tay min, chuột bị kẹt: phải xử lý và có ca test (kéo cả hai về cuối rồi kéo min ra); kéo bằng chạm trên iOS là nợ kiểm.
- 2026-12-23, code-reviewer rà Task 01–02 ở thư mục nháp: 0 P0, 1 P1 (`--stf-icon-size` trong file mới, css-builder đang sửa), P2 sửa kèm. Cho a11y-auditor ở T02-A2: mở menu sắp xếp thì focus vào kiểu đang chọn (`autofocus`), trang không tự cuộn hay nhận focus lúc tải, mở bằng chuột không hiện vòng focus thừa, bảng trượt không giật; chip ở forced-colors. T02-N1: mobile tắt lọc thì số sản phẩm không còn ở đâu, AX cho ý kiến.
- 2026-12-24, Task 03a viết xong ở thư mục nháp (giả lập, chưa trang thật). **Cách hiểu T03a-A1 (lead quyết):** chấm theo vị trí ô đang focus trên màn hình (lệch ≤ 1 px), không theo `scrollTop`; khối thẻ chèn phía trên làm `scrollTop` đổi 68 px để giữ ô đứng yên, đúng điều khách cần.
- Cho 03b: gõ giá rồi Enter đang tạo hai mục lịch sử và tải lại trang; nút Show còn tải lại trang. Dùng `api.commit()`; `renderPrice` có chỗ chừa sẵn.
- Cho 04: thẻ sản phẩm đang focus mà mất khỏi lưới thì focus về `body`; gỡ thẻ thì focus sang thẻ kế; `aria-busy` và vùng live ở hai chỗ chú thích trong `request()`.
- Giới hạn cần ghi tài liệu: hai section lọc trên một trang dùng chung URL (chưa thử); URL có `filter.v.availability=0` mất tham số đó ở lần lọc kế vì form chỉ có ô "In stock".
- Cho 04 (code-reviewer 03a, P2): trong lúc chờ kết quả, link phân trang còn URL của bộ lọc cũ, bấm vào thì mất lọc vừa tick; xử lý cùng aria-busy.

- 2026-12-24, code-reviewer rà đủ 03a/03b ở nháp: T03a-R1, T03b-P1, T03b-R1 ĐẠT; 0 P0, 1 P1. Vòng sửa 1, js-builder (được sửa thêm thuộc tính `autocomplete` của form trong `facet-filters.liquid`): (#1 P1, J5) tải lại hoặc Back rồi tick trước khi loader gắn thì `reset()` ở `pageshow` xóa ô vừa tick; (#2) cỡ lưới không được đặt `isTouched`; (#3) phát lại không ghi đè ô giá đang gõ; (#7) `pointercancel`; (#8) `Intl.NumberFormat` tạo một lần. #4 hai section lọc trên một trang: giữ là giới hạn, ghi tài liệu C2. T03a-N5 phải thêm ca "bấm ngay" sau reload và sau Back.
- File của 03a gồm cả `data-facets-chip`, `data-facets-clear` trong `main-collection.liquid` (kế hoạch mục 4).
- Cho 04: `fetch` chưa có giới hạn thời gian, request treo để lưới cũ với URL mới; gỡ hai dòng `// Task.04:` trong module. Cho AX: sau nút Show, nút Filter đang focus có nằm ngoài màn hình không (2.4.7).
- 2026-12-24, a11y-auditor: T02-A1 ĐẠT (chữ thấp nhất 5,92:1; viền ô 3,32:1; focus 18,88:1; link và chip 44 px; 320 px 0 cuộn ngang; forced-colors sáng, tối). T02-A2 vế focus vào mục đang chọn ĐẠT. Lead chốt theo quyền 24-12: (1) viền nút chấm theo 1.4.11, nền chip và nền nút đóng không bắt buộc 3:1 vì chữ, biểu tượng đã nhận diện nút; (2) sửa P2 forced-colors: swatch giữ màu bằng `forced-color-adjust: none`, viền CanvasText; (3) sửa P2 mobile: không có nút Filter thì vẫn hiện số sản phẩm; F1 ở 375 giữ như T02-N1.
- 2026-12-24, design-fidelity-qa chấm T02-N1: (c) bảng trượt, (d) bảng lọc ĐẠT; (a)(b) menu KHÔNG ĐẠT; lệch ảnh 03–05. **Lead chốt theo quyền 24-12, làm ở nhánh fix trên T01-02 (FX2, thư mục chính):**
  - T02-N1 hiểu là: menu Ở DƯỚI nút khi đủ chỗ; chỉ lật lên trên khi dưới thiếu và trên đủ; hai phía đều thiếu thì ở dưới, thu chiều cao và cuộn được. Lý do: 375 lúc mới tải chỉ còn 191 px dưới nút, menu cao 370 px.
  - SỬA theo ảnh: tiêu đề bảng lọc nhỏ, in hoa; nhịp dọc nhóm lọc; ô màu mặc định 24 px (`filter_swatch_size` mặc định `small`, không đổi id hay lựa chọn), khe 8 px ở cả hai cỡ; số đếm màu phụ; placeholder giá in theo tiền tệ; vạch ngăn thanh công cụ ngắn; hai biểu tượng cỡ lưới gần nhau hơn; chữ nút sắp xếp không in hoa (ảnh 05), Filter và số sản phẩm giữ in hoa (ảnh 01); dấu trừ mảnh; bỏ đường kẻ dưới đầu bảng; nền bảng lọc KHÔNG nhòe (đúng Biên bản 12-23).
  - KHÔNG sửa: viền ô tick nhạt hơn ảnh (token `--stf-input-border`, chủ dự án quyết; đang đạt 3,32:1); công tắc 32×24 (giữ vùng chạm và 3:1); hàng menu 44 px (vùng chạm); viền menu.
  - Trần CSS nâng từ +4,5 KB lên +5 KB min (lead, quyền 24-12). Được: đúng ảnh, đúng Biên bản. Mất: tối đa khoảng 0,1 KB nén ở mọi trang; T06 đo lại.

- 2026-12-24, js-builder vòng sửa 1 (nháp, giả lập): FX1-N1…N4 ĐẠT; `autocomplete="off"` chặn trình duyệt khôi phục form ở Chromium, WebKit, Firefox. **Lead chấp nhận theo quyền 24-12:** loader 2949 → 3059 B gzip (không có trần byte, đổi lấy sửa P1); bỏ ca giả lập cũ `restore` (đòi hành vi đã bỏ); kéo giá bị `pointercancel` khi giá ĐÃ đổi thì gửi 1 request cho khớp ô số, chưa đổi thì 0. Bộ thử: scratchpad `prd22-fx1`. Nợ: Safari thật, lọc → sang sản phẩm → Back qua BFCache thì ô tick còn đúng.
- 2026-12-24, JS 03a/03b: code-reviewer rà lại 0 P0/P1; P2 timer BFCache đã sửa (hủy khi gỡ phần tử, xóa cờ giá gõ dở), giả lập Chromium và WebKit đạt; loader 3074 B gzip. Chờ ghép vào thư mục chính rồi kiểm trang thật.
- 2026-12-24, FX2 CSS xong (việc 1–13): 16203 B min, vượt trần 5 KB 371 B. **Lead chốt theo quyền 24-12: trần +5,5 KB min** (cả lượt FX2 +303 B gzip ở mọi trang). Được: menu lật đúng, bảng lọc sát ảnh. Mất: thêm CSS chặn render, T06-P1 quyết có giữ không. T02-R1 đổi: `overlay-dialog` được thêm nút chỉnh cho `drawer-start` với mặc định bằng giá trị cũ, dialog khác 0 khác khi đo. Script `collection-facets-layout.cjs menu` chấm theo cách hiểu mới.
- 2026-12-24, code-reviewer rà FX2: 0 P0/P1, 4 P2. **Lead chốt sửa cả bốn trong MỘT lượt, sau khi design-fidelity-qa đo xong (không sửa file khi đang đo):** (P2-3, P2-1) bỏ luật `:where(--drawer-start)` chép preset h2 và các nút chỉnh tiêu đề, thay bằng biến thể `.overlay-dialog--compact` nằm trong snippet, `main-collection` truyền qua tham số `class`; gộp giãn chữ, đường kẻ đầu bảng, nền không nhòe. Được: không chép `base.css`, ít byte hơn. Mất: thêm một class công khai. (P2-2) forced-colors: số đếm của ô bị khóa cùng màu nhãn. (P2-4) tên dài xuống dòng thì số đếm chảy theo chữ, không thành cột riêng.
- 2026-12-24, functional-qa viết `tools/qa/collection-facets-behaviour.cjs` (history, race, fallback, zero, focus; self-test 24/24; giả lập đạt, CHƯA đo trang thật). **Cách hiểu AC lead chốt theo quyền 24-12:** T03a-N6 chấm swatch trên thẻ sản phẩm, swatch trong xem nhanh chỉ ghi nhận; T03a-A1 lệch ≤ 1 px áp dụng CẢ khi bỏ tick làm count về 0 (giả lập đang dịch 18 px, đo lại trên trang thật; đúng vậy thì KHÔNG ĐẠT); T03a-N4 chỉ tính lần vẽ sau khi kết quả cuối đã hiện; T03a-N5 (a)–(c) là 1 lần tải cho tick và 1 lần cho sắp xếp; khớp URL là so với HTML máy chủ in ở đúng URL đó, giá trị ô giá thuộc 03b. Thiếu ca: bấm sắp xếp trước khi loader chạy.
- 2026-12-24, design-fidelity-qa kiểm lại: **T02-N1 ĐẠT** (1440, 768, 375, 320; Chromium, WebKit), 0 P0/P1. Lượt cuối FX2b sửa 4 P2 của code-reviewer và 2 P2 mới: dấu trừ bị mờ thành 2 hàng điểm ảnh ở DPR 1; lựa chọn màu không có swatch ("Multicolor") phải thẳng cột với hàng khác. **KHÔNG sửa (lead, quyền 24-12):** cỡ chữ tiêu đề (ảnh không rõ tỉ lệ), mép menu tính theo hộp nút (AC đạt), cỡ mũi tên và dấu ×. **Nợ T02-A2:** WebKit hiện vòng focus khi mở dialog bằng chuột hoặc chạm (Chromium không); xem trên Safari thật, chung cho mọi dialog có `autofocus`. Thanh trượt giá so ảnh 03 sau khi ghép JS.
- 2026-12-24, người dùng cho ghi nợ phần thử trên Chrome: PRD-22 trong theme editor thật (K1) là NỢ KIỂM, ghi `Unverified` khi commit Task.03a, 03b, 04.
- 2026-12-24, ghép JS vào thư mục chính (2 file JS chép nguyên; liquid chỉ thêm script, data-update-src, data-facets-clear ×2, data-facets-chip ×2, autocomplete=off). **Trang thật, Chromium: T03a-N1, N2 (1440, 375), N3, N5, N7, P1, A1 (1440, 375) PASS; lệch 18 px KHÔNG có (top 354 = 354).** Hai ca thử sai, lead sửa script: `card-swatch` phải chọn màu có template ảnh riêng (không có thì giữ ảnh cũ là đúng thiết kế); `race` phải chọn 3 giá trị cho lưới khác nhau ở từng bước.
- 2026-12-24, kết quả trang thật (tiếp): **T03a-N4 PASS** (1440, 375 Chromium; 1440 WebKit), **T03a-N6 PASS**, WebKit 1440: N3, N5 (a, b, c, d, f), A1 PASS. Ca b WebKit trượt 1 lần rồi 12/12 đạt: ca đo sớm khi trang tải chậm (có lượt 3,8 s), script nay chờ tối đa 8 s và in waitedMs. FIX-45: P2-1 của code-reviewer (module giỏ hỏng) lead cho sửa luôn trong cart-page.js.
- 2026-12-24, functional-qa trang thật: **T03b-N1, N2, N3 ĐẠT** (Chromium 1440, 375; WebKit 1440), đối chứng âm đều FAIL đúng. **Cách hiểu AC, lead chốt:** "để ở hai đầu mút" là KÉO về mút; gõ đúng giá cao nhất thì URL vẫn giữ lte (vô hại). Sửa ngay: ô giá hiện "320000.0" → bỏ ".0" (liquid-builder). Không sửa: `aria-valuetext` theo ngôn ngữ trang ("₫320,000") khác cách viết của shop ("320.000₫"), a11y-auditor xem ở T03b-A1; cờ isPriceDirty còn lại sau khi gõ rồi xóa, chưa thấy hậu quả.
- 2026-12-24, ô giá: bỏ đuôi ".0" ở `value` và `max` (liquid-builder), ca giá 16/16 PASS, parity PASS, theme check 0 error, validate_theme VALID. CHƯA KIỂM: tiền tệ có phần lẻ (store VND, Shopify làm tròn về số nguyên). a11y-auditor đang kiểm T03b-A1.
- 2026-12-24, a11y-auditor: **T03b-A1 ĐẠT** đủ vế (1440, 375, 320, forced-colors, hai tay trùng, axe 0). aria-valuetext giữ theo lang trang (không phải rào cản WCAG). **LỖI MỚI, lead tìm ra trên trang thật (J2):** đang chờ kết quả lọc mà bấm vào sản phẩm: WebKit và Firefox hủy fetch khi điều hướng bắt đầu, `catch` gọi `location.replace` và kéo khách về collection. Tái hiện: `node qa/leave-while-loading.cjs --browser firefox|webkit` FAIL, Chromium PASS. Hướng sửa: fetch bị từ chối (không phải mã HTTP lỗi) thì thử lại một lần trước khi tải lại trang.
- 2026-12-24, đã sửa lỗi nuốt cú bấm: **chỉ thử lại là không đủ** (WebKit từ chối mọi request từ lúc điều hướng bắt đầu tới `pagehide`), nên thêm cờ `isLeaving` ở loader (nghe click, submit trên window), module đọc; cộng một lần thử lại khi fetch bị từ chối. PASS Chromium, Firefox, WebKit; hồi quy 03a, 03b PASS. gzip loader 3074 → 3273, module 2266 → 2289. code-reviewer: 0 P0/P1, hai P2 đang sửa (xóa cờ ở `send()`, `onHistory()`; `closest?.`). **Giới hạn ghi tài liệu C2:** rời trang không qua link hay form (gõ địa chỉ, script gán location) trên WebKit vẫn có thể bị kéo về.
- 2026-12-24, hai P2 đã sửa (cờ xóa ở `send()`, `onHistory()`, giữ nguyên quanh `flushStep()` khi module mới gắn): ca cờ kẹt 4/4 PASS, leave 3 trình duyệt PASS, gzip loader 3297. **Task.03a và 03b XONG**, một commit chung vì cùng file. Nợ: theme editor thật (K1), Safari/iPhone thật, NVDA/VoiceOver.
- 2026-12-24, **Task.04 viết ở thư mục nháp** (JS + CSS, giả lập ĐẠT, chưa trang thật). Lead chốt (quyền 24-12): link phân trang trong lúc chờ đi về TRANG 1 của bộ lọc mới (được: không ra trang rỗng; mất: bấm "3" về trang 1 trong lúc chờ); `fetch` hạn 10 s chung hai lần thử; mờ 0,75 (0,5 làm chữ thẻ scheme 3 còn 2,83:1); giữ chiều cao ĐỦ khi có dialog mở, tối đa một màn hình khi không (khách đóng bảng trước khi kết quả về không thấy khoảng trống dài); CSS +415 B min. code-reviewer: 0 P0/P1; đang sửa 2 P2 (vùng live chọn lúc ghi; focus theo href bỏ query). Nợ P2-3: mở xem nhanh khi đang chờ rồi lưới bị thay, đóng xem nhanh có thể mất focus: thêm vào ca của a11y-auditor. **T04-A1 hiểu là:** mỗi cập nhật đúng một lần ghi chuỗi KHÔNG RỖNG.
- 2026-12-24, **Task.04, bộ thử `collection-facets-states.cjs` chạy trên trang thật** (code cũ FAIL đúng chỗ; code nháp: busy, live PASS hết; chips còn quickview; cls còn 2 ca). Lead chốt (quyền 24-12): (a) đóng xem nhanh sau khi lưới bị thay mà mất focus: SỬA (js-builder); (b) "Clear all" từ trang 0 kết quả, CLS 0,308 ở 1440: SỬA bằng CSS; (c) đóng bảng TRƯỚC khi kết quả về rồi cuộn tới chân lưới trong lúc chờ, CLS 0,759: CHẤP NHẬN, ghi tài liệu (được: không để khoảng trống dài hơn một màn hình; mất: giật khi mạng chậm VÀ khách đã cuộn hết lưới). **T04-P1 hiểu là:** mỗi ca đo ở cả `--scroll top` và `end`, ngưỡng 0,1, trừ ca `early-close*` ở `end`. Khóa focus chỉ bỏ query của link /products/ (duyệt).
- 2026-12-24, **(b) đổi cách:** luật CSS giữ 100svh khi chờ sửa được ca 24 thẻ nhưng làm ca kết quả ngắn/vẫn rỗng thành CLS 0,23–0,28 (trang giả): ĐÃ GỠ. Thay bằng JS: `holdHeight` đặt hold = chiều cao màn hình khi lưới đang là dòng rỗng (trang giả: 0,000 ở 8 ca). Mất: còn khoảng trống tối đa một màn hình tới thao tác kế hoặc khi đóng bảng. js-builder làm SAU lượt sửa focus xem nhanh (cùng file).
- 2026-12-24, **(a) xong ở thư mục nháp:** module nhớ control khách bấm sau cùng trong lưới; dialog đóng mà focus mất thì về cùng sản phẩm, link cùng vị trí, hoặc nút Filter. chips 8/8, live 8/8 trên trang thật (bản nháp, Chromium 1440); giả lập 14/14 ở Chromium, WebKit. gzip module 2977 → 3230. Chưa kiểm: thêm nhanh → ngăn giỏ → đóng trên trang thật; Firefox. Chưa code-reviewer.
- 2026-12-24, **(b) xong:** hold ≥ một màn hình khi lưới đang là dòng rỗng do lọc (nhận biết bằng `[data-facets-clear]` trong vùng kết quả). Trang thật, bản nháp: 1440 end 0,308 → 0,0002; top 0,0002; 375 end 0. gzip module 3257. Lead chấp nhận: Back/Forward giữa hai trạng thái ĐỀU rỗng, CLS 0,15 (1440) / 0,26 (375) trên giả lập (hiếm; đổi lại Back từ rỗng về 24 thẻ giảm 0,244 → 0,152). Chép 2 file từ thư mục nháp sang thư mục chính (nhánh FIX-45), chưa commit; code-reviewer rà phần mới và functional-qa chấm trang thật.
- 2026-12-24, **code-reviewer rà phần mới Task.04: 0 P0/P1, 4 P2;** theme check 0 error, validate_theme sạch 2 file. Sửa P2-1 (chú thích hợp đồng `aria-busy`), P2-2 (dọn `used`/`findUsed`) ở thư mục nháp, chép sang sau khi functional-qa chấm xong rồi chạy lại `chips`. Ghi backlog: P2-3, P2-4. Cho a11y-auditor: sau khi đóng xem nhanh bằng CHUỘT có hiện vòng focus thừa không.
- 2026-12-24, **functional-qa chấm Task.04 trang thật: T04-N1, P1 và phần chức năng A1, A2 ĐẠT.** Chromium 1440 đủ ca; Chromium 375: delay, http500, pagelink, live 8/8, cls; WebKit 1440: delay, hang, pagelink, live 8/8, chips 8/8, Back sau khi bấm link. CLS cao nhất 0,0162 (1440), 0,0728 (375), trừ `early-close*` end đã chấp nhận: 0,759 (1440), 0,96 (375). Hồi quy: rời trang WebKit 2/2, behaviour Chromium history/race/zero/focus/fallback PASS; behaviour WebKit chưa chạy lại. Thêm nhanh khi đang chờ → ngăn giỏ → Escape: focus về thẻ trong lưới. Sau đó chép bản sửa P2-1, P2-2 (listener `click` nay ở document), lead đọc diff và chạy lại chips 8/8, live 8/8 Chromium 1440; validate_theme sạch, theme check 0 error. Còn a11y-auditor.
- 2026-12-24, **a11y-auditor Task.04 (Chromium 1440, 375): T04-A1 vùng live, T04-A2, AX-1, AX-3, AX-4 ĐẠT; KHÔNG ĐẠT tương phản khi đang chờ (P0):** mờ 0,75 làm giá gạch 3,42:1, "+23" 4,45:1. Nguyên nhân: lead đặt ngưỡng 3:1 cho nội dung đang tải trong khi thẻ vẫn bấm được (1.4.3 không miễn). Lead chốt (quyền 24-12): mọi chữ ≥ 4,5:1 khi chờ (opacity khoảng 0,9) + thanh chạy mảnh bằng CSS ở mép trên vùng kết quả (được: đủ tương phản mà vẫn thấy đang tải; mất: thêm tối đa 420 B CSS min). P2 sửa luôn: "Clear all" ở dòng rỗng đưa focus về nút Filter. P2 ghi backlog: nhóm "Active filters" rỗng cao 0 px khi nhận focus. Chưa kiểm: WebKit cho AX-1, scheme khác trên trang thật.
- 2026-12-24, **đang chờ: BỎ mờ, chỉ còn thanh chạy** (lead, quyền 24-12): chữ phụ scheme 3 lúc nghỉ đã chỉ 4,63:1 nên mờ tối đa 0,977, mắt không thấy. Được: mọi chữ giữ nguyên tương phản, bớt CSS. Mất: khách đã cuộn quá mép trên lưới (bấm phân trang) không thấy thanh. **Bản cuối, trang thật:** axe khi chờ 0 vi phạm (1440, 375); Chromium 1440: busy 6/6 (delay, ticks, http500, zero, back, pagelink), chips 8/8, live 8/8, cls end chỉ còn 2 ca early-close đã chấp nhận; cls 375 top 8/8; WebKit 1440: delay, back, pagelink, chips 8/8, live 8/8, rời trang PASS. "Clear all" ở dòng rỗng về nút Filter. validate_theme 2/2, theme check 0 error, lessons-check scan 0 mới. Chưa đo lại hang, bfcache sau bản cuối (đạt ở bản trước, phần đó không đổi).
- 2026-12-24, **Task.06: ĐẠT, không đổi file nào.** T06-P1: Perf 93 mobile / 95 desktop, A11y 100, LCP 2778 / 1206 ms, CLS 0 / 0,0006 (2026-12-24, trung vị 5 lượt, theme dev qua proxy, `BLOCK=theme`); trước PRD-22: 93 / 95, 2768 / 1184 ms, tức trong nhiễu. LCP mobile còn trên 2,5 s, xử lý ở đợt refactor. CSS nối +1048 B gzip, JS lúc tải khoảng +3,4 KB gzip (loader 3297 B); FCP không đổi quá nhiễu nên giữ CSS +5,5 KB. T06-P2 (tham khảo, CPU ×4, 375, 28 thẻ): tác vụ dài nhất 83, 78, 103 ms. **Task.07:** các AC a11y đã chấm trong từng task (axe 0 ở nghỉ và khi chờ, bàn phím, 320 px, forced-colors); CÒN CHỜ NGƯỜI: NVDA/VoiceOver, iPhone thật, theme editor thật.
