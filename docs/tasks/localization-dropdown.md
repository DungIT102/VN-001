# localization-dropdown — kế hoạch task (PRD-06b)
Nguồn: `docs/plans/localization-dropdown.md` (ĐÃ CHỐT 2026-12-17; không có spec Figma, nguồn là góp ý người dùng + token có sẵn), 2026-12-17, task-planner. Trạng thái: ĐÃ DUYỆT G2a (lead, 2026-12-17).

## 0. Tóm tắt
**Đường:** đầy đủ, gộp còn 2 task code. (1) có JS → vi phạm; (2) sửa snippet dùng chung (header, footer, drawer) → vi phạm; (3) 0 setting, nhưng > 3 trạng thái (dropdown/drawer, lật lên, đang lọc, không kết quả) → vi phạm; (4) không ảnh LCP: đạt; (5) không dữ liệu product: đạt.
**Rủi ro perf:** (a) ảnh LCP: không, chỉ cờ 20 px · (b) JS lúc tải: có, `localization-search.js`, 1 request ở mọi trang có ≥ 8 lựa chọn · (c) xê dịch: có, mở/đóng, lật hướng, lọc · (d) nạp mọi trang: có, snippet nằm trong header/footer group → perf-auditor cấp block: **có**, MỘT lượt ở cuối `t03-04`.
**Ngân sách (trần ước tính, chốt sau lần đo đầu):** CSS snippet đo hôm nay 2.746 B min / 757 B gz; thêm ~1.450 B + 15% → file ≤ 4.700 B min (chốt 2026-12-17 sau lần đo đầu; ước tính cũ 4.400). JS ≤ 0,6 KB gz (614 B). Thêm tối đa 1 request (JS), 0 ảnh. DOM mỗi dialog ≤ +9 node.

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| `t01-02` Dropdown (khung + style + i18n) | có | liquid-builder → css-builder | snippet, locale | 0,5–0,75 ngày | không | `feat/PRD-06b-localization-dropdown-t01-02-dropdown` |
| `t03-04` Tìm kiếm (hành vi + trạng thái) | có | js-builder → liquid-builder (thẻ script) | JS mới, snippet | 0,4–0,6 ngày | `t01-02` | `feat/PRD-06b-localization-dropdown-t03-04-search` |
| 05 i18n | gộp vào `t01-02`: 3 chuỗi mới; `locales/` chỉ có `en` | — | — | — | — | — |
| 06 / 07 | N/A cấp block: perf và a11y kiểm trong `t03-04`; Lighthouse, NVDA/VO ở mốc template | — | — | — | — | — |

Ước tính ban đầu, chưa hiệu chỉnh. Gộp thành một task thì > 1 ngày.

### Lựa chọn kỹ thuật (lead duyệt ở G2a)
| # | Đề xuất | Được | Mất |
|---|---|---|---|
| D1 Enter | Ô tìm kiếm NẰM NGOÀI `<form>`, không thuộc tính `form` | Enter không thể submit, không cần JS chặn | `<localization-search>` bọc cả ô lẫn form |
| D2 Script | `<script type="module">` in cạnh dialog có ô tìm kiếm | Module map: 1 request, chạy 1 lần dù có 2 thẻ; không sửa layout | HTML có thể có 2 thẻ (Mâu thuẫn M1) |
| D3 Menu drawer | Ẩn nút ≥ 48em từ snippet localization, KHÔNG sửa `menu-drawer` | Không chạm file dùng chung thứ hai | Menu dài hơn panel còn dư 32 px ở cuối vùng cuộn; menu ngắn không thấy gì |
| D4 Focus | Con trỏ chính xác (`(hover: hover) and (pointer: fine)`): focus ô tìm kiếm. Cảm ứng: giữ nút đóng | Gõ được ngay; bàn phím ảo không che danh sách | JS đặt thuộc tính `autofocus` (M3) |
| D5 Tiêu đề, nút đóng | Vẫn HIỆN, một hàng gọn: tiêu đề cỡ `sm`, X 36×36 | Không chép luật visually-hidden; không rẽ nhánh khi không có ô tìm | Thêm ~50 px chiều cao |
| D6 Chiều cao | Có ô tìm: chiều cao CỐ ĐỊNH; không có: theo nội dung | Lọc không làm hộp co, không nhảy hướng | Ít kết quả thì còn khoảng trống (M2) |

## 1. AC của block → AC task
| AC block | AC task |
|---|---|
| B1 dropdown header, submit | T01-02-N1, N3 |
| B2 footer, lật lên | T01-02-N2 |
| B3 mobile / menu drawer | T01-02-N4 |
| B4 chỉ mã tiền | T01-02-N5 |
| B5 tìm kiếm | T03-04-N1, N2, R2 (ngưỡng 8) |
| B6 a11y | T01-02-A1, T03-04-A1, A2, A3 |
| B7 perf | T03-04-P1, P2; T01-02-P1 |
| B8 không JS | T03-04-N3 |

**Không chứng minh được trên store dev (29 nước, 1 ngôn ngữ):** lọc nhóm ngôn ngữ phải giả lập (T03-04-N1b); nhánh `has_languages` và ngưỡng 8 chỉ đọc code (T03-04-R2); submit `language_code` (B1) là CHƯA KIỂM, ghi nợ.

## 2. Thứ tự và điều kiện đo chung
`t01-02` → snapshot → `t03-04` → snapshot → C2 (doc-writer).
**Điều kiện đo (mọi AC dùng storefront):** `?view=qa-localization` qua `openPreview({ noPopup: true })` của `tools/qa/preview.cjs`; 1440 = 1440×900; hộp = `getBoundingClientRect()` của `<dialog>` sau `settle()`; sai số ±1 px. Header đang `hide_on_scroll`: cuộn 600 rồi cuộn lên đến khi hết `data-hidden`, bấm bằng `page.mouse.click`. Mỗi lúc MỘT agent dùng storefront, ≤ 2 AC mỗi lượt, trần ~22 lượt.
**Cấm mọi agent:** tạo/sửa/stage JSON trong `templates/`, `sections/*-group.json` (9 file đang có chỉnh sửa của người dùng, theme editor đồng bộ hai chiều). KHÔNG chạy script sửa tạm group: `localization-t04-cfg.cjs`, `menu-drawer-t04-a11y2-both.cjs`, `menu-drawer-styles-cls.cjs`. Giả lập bằng DOM hoặc `page.route`.

## 3. Chi tiết

### Task.01-02 — Dropdown desktop (gồm i18n)
- **Mục tiêu:** từ 48em, danh sách mở thành dropdown neo vào nút ở header/footer; dưới 48em giữ drawer; bỏ ký hiệu tiền; có sẵn markup ô tìm kiếm đang ẩn. **Agent:** liquid-builder rồi css-builder · 0,5–0,75 ngày.
- **Đầu vào:** kế hoạch §2–§4; `localization-form.liquid`; `overlay-dialog.liquid` dòng 72–146.
- **Làm:**
  1. Liquid: `{% style %}` trong `part: 'dialog'`: `#shopify-section-<section_id> { --stf-localization-anchor: --localization-<section_id>; }`; nút và dialog cùng thừa hưởng.
  2. Liquid: đếm lựa chọn (nước nếu `has_countries` + ngôn ngữ nếu `has_languages`); ≥ 8 thì bọc nội dung bằng `<localization-search>`: khối ô tìm (`hidden`) → form → `<p role="status">`, theo mục Bàn giao. Thêm class `localization-dialog--search` qua tham số `class`.
  3. Locale: bỏ `symbol` khỏi `currency`, `toggle_label` và mọi lời gọi; thêm `search_label` "Search this list" (nhãn + placeholder), `results` "Results: {{ total }}", `no_results` "No results found".
  4. CSS dropdown trong `@media (min-width: 48em)` + `@supports (position-area: block-end)`; hàng tiêu đề gọn (D5); ô tìm dính trên đầu vùng cuộn.
  5. (BỎ 2026-12-17) Không ẩn `.localization-form__trigger--drawer` từ 48em.
- **KHÔNG làm:** JS, thẻ `<script>` (task sau); file ngoài danh sách; setting mới.
- **File được phép sửa:** `snippets/localization-form.liquid`, `locales/en.default.json`, `docs/plans/localization-dropdown.md`, `docs/tasks/localization-dropdown.md` (không có spec).
- **LƯU Ý:**
  1. Trong `position-area`, `%` tính theo VÙNG NEO: `width: min(…, 100%)` ở footer co còn ~46 px, `max-height: 100%` khiến hộp luôn "vừa" nên không lật. Dùng rộng `var(--stf-size-360)`, cao `min(var(--stf-size-480), 50dvh - var(--stf-size-32))` (ít nhất một phía nút luôn đủ chỗ). Nguồn: kế hoạch §4.
  2. Fallback đủ ba: `flip-block, flip-inline, flip-block flip-inline`. Nút footer sát cả trái lẫn đáy nên cần cái thứ ba.
  3. Ghi đè `.overlay-dialog--drawer-end` (height 100%, max-height none, margin, width, `--stf-od-from: translateX(100%)`) bằng HAI class `.overlay-dialog.localization-dialog`: thứ tự bundle không bảo đảm. Không `!important`. Hiện bằng opacity (`--stf-od-from: none`) vì hướng lật không biết trước.
  4. (ĐỔI 2026-12-17) Nút trong menu drawer CŨNG mang `anchor-name` đó: trùng tên thì trình duyệt lấy phần tử sau cùng có hộp, nên menu mở → neo nút trong menu, menu đóng (không có hộp) → neo nút header. Lead đã thử 3 engine.
  5. Nền tối gồm cả `background` và `backdrop-filter` của `::backdrop`; bỏ cả hai, nhưng giữ `::backdrop` nhận bấm (đóng khi bấm ngoài).
  7. (lead) Ô tìm, dòng và nhóm ẩn bằng thuộc tính `hidden`: không đặt `display` trên đúng phần tử mang `hidden` nếu base.css chưa có luật `[hidden]` thắng; cần flex/grid thì đặt ở phần tử con.
  8. (lead) `anchor-name` đặt trên NÚT (`.localization-form__toggle`) của trigger header và footer, không đặt trên wrapper (wrapper header còn vạch ngăn nên lệch mép phải).
  6. Ô dính che dòng đang focus khi Shift+Tab (2.4.11): đặt `scroll-padding-block-start` cho vùng cuộn của dialog này.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-02-N1 | Cho trước 1440, Khi bấm nút header, Thì hộp sát dưới nút, trọn viewport, không nền tối | scrollY 0 và lúc header dính (~600). Đáy nút → đỉnh hộp 0–12 px; \|mép phải hộp − mép phải nút\| ≤ 1; rộng 360 ±1; cao ≤ 480; 4 cạnh trong viewport; `::backdrop` nền alpha 0, `backdrop-filter: none`. Lặp vị trí ở 768×1024. Không tính: thanh preview | design-fidelity-qa | JSON rect + ảnh | B1 |
| AC-T01-02-N2 | Cho trước 1440, Khi bấm nút footer, Thì mở lên nếu dưới thiếu chỗ, mở xuống nếu dưới đủ chỗ | (a) cuộn hết trang: đáy hộp → đỉnh nút 0–12 px; (b) chèn DOM đệm cao 900 px sau footer, cuộn để đỉnh nút ở y = 100: hộp ở dưới nút 0–12 px. Cả hai: rộng 360 ±1, 4 cạnh trong viewport | design-fidelity-qa | JSON rect + ảnh | B2 |
| AC-T01-02-N3 | Chromium, Firefox, WebKit ở 1440: vị trí đúng, chọn nước submit được, Esc và bấm ngoài đều đóng | Mỗi engine: hộp header và footer (cuối trang) đạt số của N1/N2; ở header chọn AT → trang tải lại, nút AT có `aria-current`, rồi chọn lại VN. Mỗi lượt một engine; Firefox + WebKit là lượt riêng | functional-qa | log theo engine | B1, B2 |
| AC-T01-02-N4 | Nút hiện đúng nơi theo bề rộng | 375×800: nút header `display: none`; Menu → nút trong drawer hiện, mở dialog cao 100% viewport, sát mép phải (như cũ). 767/768: chuyển đúng mốc. 1440, mở Menu: nút trong drawer VẪN HIỆN (người dùng 2026-12-17, thay D3); bấm nút đó → hộp rộng 360 neo vào chính nút, cách 0–12 px, 4 cạnh trong viewport; đóng hộp thì menu còn mở, focus về nút trong menu; đóng menu rồi mở từ header → hộp lại nằm dưới nút header. `always_visible`: thêm class `localization-form__trigger--always` bằng DOM ở 375 → nút hiện, mở dạng drawer | functional-qa | JSON + ảnh | B3 |
| AC-T01-02-N5 | 0 ký hiệu tiền trong bộ chọn | Trong mọi `.localization-form__trigger` và `.localization-dialog`: chữ mỗi phần tiền tệ khớp `^[A-Z]{3}$`; chữ `visually-hidden` của nút kết thúc bằng mã 3 chữ; Grep `symbol` trong snippet và khối `localization_form` = 0. Không tính: giá sản phẩm | code-reviewer | Grep + HTML curl | B4 |
| AC-T01-02-P1 | CSS và DOM trong trần; danh sách không in thêm lần nào | `node qa/css-size.cjs ../snippets/localization-form.liquid` ≤ 4.700 B min (người dùng chốt 2026-12-17, trước 4.400); số `button[name=country_code]` trong HTML bằng trước khi sửa; `{% style %}` chỉ khai 1 custom property mỗi section | code-reviewer | số đo trước/sau | B7 |
| AC-T01-02-A1 | Dropdown đạt a11y khi chưa có JS tìm kiếm | 1440 header và footer: axe 0 vi phạm mọi mức trong dialog; dialog có tên = tiêu đề; nút đóng và mỗi dòng ≥ 24×24; Esc trả focus về đúng nút đã mở; chữ ≥ 4.5:1 trên scheme 1–4 (đổi class `color-scheme-N` của dialog bằng DOM); header trong suốt (`--stf-scheme-text` trắng) không đổi màu chữ trong hộp; `forced-colors`: hộp có viền | a11y-auditor | axe JSON, bảng tương phản | B6 |
| AC-T01-02-R1 | Đúng ranh giới | `git diff --name-only` ⊆ danh sách file; 0 thay đổi ở `overlay-dialog.*`, `menu-drawer.liquid`, base.css; 9 JSON của người dùng không stage; `theme check --path .` 0 error | code-reviewer | lệnh + kết quả | DoD |
| AC-T01-02-R2 | 0 khai báo lặp base.css (mục 7, 8) hoặc lặp `overlay-dialog`, trừ ghi đè có chú thích lý do; 0 chú thích trong `{% stylesheet %}`; 0 `!important`; 0 giá trị hard-code ngoài `50dvh`; mọi luật dropdown nằm trong `@media` + `@supports` | Bảng khai báo mới → dòng gốc; `node tools/qa/stylesheet-comments.cjs` | code-reviewer | bảng | DoD |
| AC-T01-02-R3 | Code sạch: CLAUDE §0.5 luật 1–5 không còn P1; `{% doc %}` và ghi chú CSS cập nhật theo dropdown | Bảng "Luật → kết quả" | code-reviewer | bảng | DoD |

- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE §9) đạt, cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer (không storefront, trừ một curl) · design-fidelity-qa (N1, N2) · functional-qa L1 (N4 + N3 Chromium), L2 (N3 Firefox + WebKit) · a11y-auditor (A1).
- **Bàn giao cho `t03-04`:** `<localization-search data-results="… [total]" data-no-results="…">` (chuỗi `results` gọi `t` với `total: '[total]'`); `data-localization-search-field` (khối ô tìm, `hidden`); `data-localization-search-input` (`type="search"`, `autocomplete="off"`, có `<label>`, KHÔNG nằm trong form); `data-localization-search-group` (bọc tiêu đề nhóm + `<ul>`); `data-localization-search-item` (`<li>`); `data-localization-search-status` (`<p role="status">` rỗng, đặt SAU form để không đẩy danh sách).

### Task.02b — Ẩn chữ "Menu" trên mobile (người dùng yêu cầu 2026-12-17)
- **File được phép sửa:** `sections/site-header.liquid`. Nhánh `feat/PRD-06b-localization-dropdown-t02b-menu-icon`, sau `t01-02`.
- **Làm:** liquid-builder: `aria-label` = `site_header.menu` trên nút Menu. css-builder: `.site-header__menu-label` ẩn dưới 48em, hiện từ 48em (dùng khối `@media` có sẵn). Không setting mới, không JS.

| ID | Tiêu chuẩn và ngưỡng | Người kiểm |
|---|---|---|
| AC-T02b-N1 | 375 và 767: chữ không hiển thị (0 client rect), icon hiện; 768 và 1440: chữ hiện như cũ. Bấm nút mở menu ở cả bốn bề rộng | lead (script) |
| AC-T02b-A1 | Tên truy cập của nút = "Menu" ở 375 và 1440; vùng chạm ≥ 44×44 ở 375; axe 0 trong `site-header` | a11y-auditor |
| AC-T02b-P1 | CSS `site-header.liquid` tăng ≤ 80 B min (trước 3.318); header cao 56 px ở 375 (logo trái trên mobile là thiết lập đã chốt của PRD-04, không đo "ở giữa") | lead (script) |
| AC-T02b-R1 | Diff chỉ trong file trên; 0 chú thích stylesheet; theme check 0 error | code-reviewer |

### Task.03-04 — Tìm kiếm và trạng thái lọc
- **Mục tiêu:** `<localization-search>` bật ô tìm, lọc tức thì, báo kết quả, reset khi đóng. **Agent:** js-builder; sau đó liquid-builder thêm một thẻ script; css-builder chỉ khi AC trượt vì style · 0,4–0,6 ngày.
- **Đầu vào:** hợp đồng `data-*` ở trên.
- **Làm:** (1) `assets/localization-search.js`: khi gắn vào DOM thì bỏ `hidden` của ô tìm, đặt `autofocus` theo D4; (2) lọc bằng `hidden` trên `<li>`, nhóm không còn dòng nào thì `hidden` cả nhóm; (3) ghi số kết quả hoặc "không có" vào status, ô rỗng thì status rỗng; (4) reset khi `overlay:close`, dọn bằng `AbortController`; (5) liquid-builder: in `<script type="module">` chỉ khi có ô tìm (D2).
- **KHÔNG làm:** mở/đóng/trả focus (của `overlay-dialog`); style inline; dựng markup.
- **File được phép sửa:** `assets/localization-search.js` (mới), `snippets/localization-form.liquid`, `docs/tasks/localization-dropdown.md`.
- **LƯU Ý:**
  1. `overlay:close` phát trên `<dialog>` và nổi LÊN; `<localization-search>` là con nên không nhận được. Nghe trên `this.closest('dialog')`. Không `preventDefault`, không dời focus trong handler: `overlay-dialog` sẽ bỏ việc trả focus.
  2. `normalize('NFD')` + bỏ dấu kết hợp KHÔNG tách "đ/Đ"; thay riêng thành "d". Chuẩn hóa cả chuỗi gõ lẫn chữ của dòng.
  3. Chữ để so: `textContent` của `<li>` (tên + mã tiền, hoặc tên ngôn ngữ); tính khi gõ lần đầu, không tính lúc tải.
  4. `type="search"`: Esc khi đang có chữ có thể xóa chữ trước rồi mới đóng, tùy engine. Không chặn (tiền lệ `search-drawer`).
  5. Thẻ script thêm CÙNG commit với file JS; thẻ có trước file thì 404 ở mọi trang.

| ID | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T03-04-N1 | Lọc đúng theo tên, mã tiền, dấu, "đ" và nhóm ngôn ngữ | 1440, dialog header, Chromium. (a) Dữ liệu thật: "viet", "VIÊT", "vnd" → chỉ còn các dòng có chữ đã bỏ dấu chứa chuỗi gõ (so với danh sách tự tính từ DOM); "zzzz" → 0 dòng, 0 nhóm, status = "No results found"; xóa chữ → 29 dòng, status rỗng. (b) `page.route` sửa HTML trước khi tải: đổi tên 2 nước thành "Đan Mạch", "Åland"; thêm nhóm ngôn ngữ theo đúng markup (Français, Deutsch). Gõ "dan mach", "aland", "francais" → đúng 1 dòng mỗi lần; nhóm còn lại ẩn CẢ tiêu đề | functional-qa | bảng chuỗi gõ → số dòng + ảnh | B5 |
| AC-T03-04-F4 | Gõ sau khi đã cuộn danh sách: kết quả đầu hiện ngay (lead thêm 2026-12-17) | Cuộn vùng danh sách 700 px, gõ "eur": `scrollTop` = 0, dòng đầu nằm dưới ô tìm và trong vùng thấy, trang nền dời 0 px; header và footer; 3 engine | lead (script) | JSON | B5 |
| AC-T03-04-N2 | Enter không submit; đóng mở lại thì đầy đủ; header và footer độc lập | Enter khi ô rỗng và khi có "viet": 0 request POST `/localization`, URL không đổi, dialog còn mở. Gõ "viet", đóng (X, Esc, bấm ngoài), mở lại: ô rỗng, 29 dòng. Lọc ở header không đổi danh sách footer. Chromium; lặp trên Firefox + WebKit ở lượt riêng | functional-qa | log mạng theo engine | B5 |
| AC-T03-04-N3 | Không JS: mở và chọn được, không có ô tìm | `javaScriptEnabled: false`, 1440 và 375, Chromium: dialog mở bằng nút, ô tìm không hiển thị, chọn AT submit được, chọn lại VN (`localization-t01.cjs n3`) | functional-qa | log + ảnh | B8 |
| AC-T03-04-P1 | JS và request trong trần | `node qa/js-size.cjs ../assets/localization-search.js` ≤ 614 B gz; tải lạnh trang có cả dialog header và footer: đúng 1 request `localization-search.js`, không chặn render. Không tính: số thẻ `<script>` (M1) | perf-auditor | số đo + log mạng | B7 |
| AC-T03-04-P2 | CLS 0, hộp không nhảy khi lọc | Chặn font; 1440 (header, footer cuối trang) và 375 (từ menu): tải, mở/đóng ×3 → CLS 0,00 tính cả shift có `hadRecentInput`. Khi gõ "viet" rồi "zzzz" ở 1440: đỉnh và đáy hộp, đỉnh ô tìm dời ≤ 1 px. Không tính: các dòng danh sách dời chỗ do lọc | perf-auditor | JSON theo pha | B7 |
| AC-T03-04-A1 | Ô tìm có tên, kết quả được báo, axe 0 | 1440 và 375: tên truy cập = "Search this list"; `role="status"` nằm trong dialog, đổi chữ sau mỗi lần số kết quả đổi (4.1.3); axe 0 mọi mức ở 3 trạng thái (đầy đủ, "viet", "zzzz"). Viền ô ≥ 3:1 trên scheme 1–2; scheme 3–4 đo và ghi số, trượt thì thuộc nợ token FR-NP-1/FR-MC-1, không tính KHÔNG ĐẠT | a11y-auditor | axe JSON, cây AX | B6 |
| AC-T03-04-A2 | Focus và bàn phím đúng | 1440 chuột: mở → focus ở ô tìm. 375 `isMobile` + `hasTouch` (Chromium): focus ở nút đóng. Tab/Shift+Tab đi hết vòng, không dừng ở dòng ẩn, dòng focus không bị ô dính che; Esc ≤ 2 lần thì đóng, focus về nút đã mở | a11y-auditor | thứ tự Tab + rect | B6 |
| AC-T03-04-A3 | Dùng được ở 320 và zoom 400% | 320×640 và 320×256, mở từ menu: `scrollWidth` ≤ `clientWidth` ở trang và dialog; cuộn tới và bấm được dòng cuối; ô tìm cao ≥ 24 px (1.4.10, 2.5.8) | a11y-auditor | JSON + ảnh | B6 |
| AC-T03-04-R1 | Đúng ranh giới và hợp đồng | Diff ⊆ danh sách file; JS chỉ truy vấn `data-*` và `closest('dialog')`, 0 class nội bộ, 0 `style`; `disconnectedCallback` hủy mọi listener; `theme check` 0 error | code-reviewer | bảng + lệnh | DoD |
| AC-T03-04-R2 | Ngưỡng và nhánh Liquid đúng; code sạch | Đọc code với 4 ca: 29 nước + 1 ngôn ngữ → có ô; 7 nước + 1 ngôn ngữ → không (ngôn ngữ đơn không tính); 5 + 3 → có; tắt bộ chọn nước + 8 ngôn ngữ → có. Không có ô thì 0 thẻ script. CLAUDE §0.5 luật 1–5 không còn P1 | code-reviewer | bảng 4 ca + bảng luật | B5 |

- **Task xong khi:** mọi AC ĐẠT (nợ ngôn ngữ thứ hai ghi theo CLAUDE §12.4), DoD tầng đạt, cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer · functional-qa L1 (N1), L2 (N2 Chromium, N3), L3 (N2 Firefox + WebKit) · a11y-auditor L1 (A1, A2), L2 (A3) · perf-auditor (P1, P2).
- **Đầu ra:** doc-writer (C2): `docs/localization-form-liquid.md`, `docs/localization-search-js.md`, `docs/en-default-json.md`, `docs/impact-map.md`.

## 4. Mâu thuẫn và rủi ro
- **M1** "Script in tối đa một lần": Liquid không làm được, vì `render` cô lập biến và hai section không biết nhau. D2 bảo đảm 1 request, chạy 1 lần. Chỉ in ở header thì gãy khi header tắt bộ chọn mà footer bật.
- **M2** Kế hoạch §4 ghi "cao tối đa"; D6 dùng chiều cao cố định khi có ô tìm, vì hộp footer mở lên sẽ co từ trên xuống làm ô đang gõ chạy chỗ.
- **M3** Kế hoạch §6b ghi JS "chỉ lọc"; D4 thêm việc đặt `autofocus`. Không duyệt thì focus ở nút đóng mọi nơi và sửa AC-T03-04-A2.
- **Engine không hỗ trợ anchor:** cả 3 bản trong `tools/` đều hỗ trợ, nên giao diện dự phòng chỉ xác nhận bằng đọc code (T01-02-R2).

## 5. Câu hỏi mở
1. (lead) Duyệt D1–D6: ĐÃ DUYỆT 2026-12-17 (nút đóng của overlay-dialog không có `autofocus`, nên D4 khả thi).
2. (người dùng) Có thêm ngôn ngữ thứ hai vào store dev để kiểm nhánh ngôn ngữ? Mặc định: không, ghi nợ kiểm.

## Lịch sử thay đổi
- 2026-12-17: tạo (task-planner).
- 2026-12-17: lead duyệt G2a, D1–D6; thêm LƯU Ý 7, 8 của Task.01-02.
- 2026-12-17: lead rà CSS lần đo đầu (4.533 B min, trần ước tính 4.400, +3%). Thêm AC-T01-02-F1 (vùng `role="status"` luôn nằm trong cây trợ năng khi dialog mở: computed `display` ≠ `none` cả khi rỗng, và cao 0 px khi rỗng) và AC-T01-02-F2 (dropdown có viền 1 px `--stf-scheme-border` để thấy mép trên nền cùng màu; rộng vẫn 360 ±1). Người kiểm: code-reviewer (F1, đọc CSS), design-fidelity-qa (F2). Trần P1: người dùng "Đồng ý" 4.700 B min (cùng ngày); sau khi sửa F1, F2 đo 4.548 B.
- 2026-12-17: code-reviewer T01-02: 0 P0/P1; N5, P1 (theo 4.700), R1, R2, R3, F1 ĐẠT. Lead quyết 6 P2. SỬA trong task: #1 tiêu đề nhóm sát vạch khi không JS (đệm 8 px phía trên `.localization-form__heading`, chỉ hiện khi có cả nước lẫn ngôn ngữ), #2 ghi chú "four values" sai (chỉ 3, vì weight hai preset bằng nhau), #3 thụt lề, #4 `search_threshold`, #6 `| escape` cho `data-results`, `data-no-results` (bản dịch có dấu `"` sẽ vỡ thuộc tính; theme đã có 9 chỗ `| t | escape`; `[total]` không có ký tự bị escape nên không escape kép). KHÔNG sửa: #5 (ô dính đã đo: 155 = 155 khi cuộn).
- 2026-12-17: functional-qa L1 (Chromium): N3 ĐẠT, N4b ĐẠT, N4c nửa vế (menu dài chưa đo, chuyển L2); N4a/N4d báo trượt "hở 15 px bên phải" = ARTIFACT: giả lập desktop 375 có `scrollbar-gutter: stable` (base.css:318), mọi drawer (giỏ, tìm kiếm, menu) đều 360. Lead đo lại với `isMobile: true, hasTouch: true`: 375/375 → N4a, N4d ĐẠT. Cách hiểu AC: "sát mép phải" ở 375 đo với `isMobile` + `hasTouch`.
- 2026-12-17: P2 đã sửa, CSS 4.586 B min. L2 do lead chạy bằng script của functional-qa: Firefox N3 ĐẠT đủ; WebKit vị trí, Esc, X, bấm ngoài, trả focus ĐẠT (focus đọc sau 300 ms); WebKit đổi quốc gia CHƯA KIỂM (mất phiên mật khẩu qua proxy http, nợ chung của dự án). N4c menu 29 mục: dư 32 px ≤ 32, ĐẠT. Chromium chạy lại sau sửa: 10/10.
- 2026-12-17: a11y-auditor A1: (a)–(c), (e)–(h) ĐẠT; (d) KHÔNG ĐẠT, vòng focus dòng sát mép vùng cuộn bị cắt 4 px (P1). Lead: `outline-offset` âm cho `.localization-form__option` (như `.overlay-dialog__body:focus-visible`), không dùng đệm vùng cuộn vì không xử lý được dòng nằm dưới ô tìm dính. P2 "nút đóng cuối thứ tự Tab": loại, nút đóng đứng trước danh sách trong DOM và nhận focus đầu tiên. P2 mã tiền scheme 3 4,63:1: đạt ngưỡng, không sửa.
- 2026-12-17: người dùng giữ bộ chọn trong menu trên desktop, ẩn chữ Menu trên mobile. Đổi LƯU Ý 4, Làm 5, AC-N4 (D3 hết hiệu lực); thêm Task.02b.
- 2026-12-17: A1(d) sửa xong vòng 1: 7/29 → 0/29 dòng bị cắt (header, footer, ô tìm ẩn/hiện). Lead thêm đệm ngang 4 px cho dòng để vòng không đè chữ (AC-T01-02-F3: vòng focus không giao rect của cờ và chữ mã tiền).
- 2026-12-17: css-builder xong D3 + T02b: CSS snippet 4.561 B, site-header 3.371 B (+53); F3, A1(d) 0/29 ĐẠT. Lead sửa AC-T02b-P1 (vế logo giữa viết sai tiền đề). Lead chạy `tools/qa/localization-dropdown-menu.cjs`: N4 mới, T02b-N1, A1 (axe 0, tên "Menu"), P1 ĐẠT ở Chromium + Firefox; WebKit: N4 ĐẠT, T02b CHƯA KIỂM (mất phiên mật khẩu qua proxy).
- 2026-12-17 (t03-04): F4 sửa xong 3 engine; functional-qa N1, N2 (3 engine), N3, editor ĐẠT; code-reviewer R1, R2, P1 ĐẠT. Lead thêm AC-T03-04-F5: dòng status cùng cỡ chữ `body-sm` với danh sách, màu chữ phụ, cách mép dòng trên ≥ 8 px khi có chữ, cao 0 px khi rỗng. P2-2 (tách vòng lọc) sửa nếu ≤ 614 B gz; P2-1, P2-3 chấp nhận.
- 2026-12-17 (t03-04): a11y-auditor A1, A2, A3 ĐẠT (axe 0; viền ô tìm scheme 3 = 2,35:1, nợ token FR-NP-1/FR-MC-1). P1, P2 do lead đo bằng `tools/qa/localization-search-perf.cjs` (thay perf-auditor, lead không viết code block): 613 B gz, 1 request non-blocking, CLS 0, hộp dời 0 px khi lọc. F5 ĐẠT. Chạy lại N1–N3 sau khi sửa P2-2: ĐẠT.
