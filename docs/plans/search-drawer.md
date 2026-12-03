# Kế hoạch search-drawer (PRD-09)

Spec: `docs/specs/search-drawer.md` (nguồn ảnh PNG `Sources/Search-0*.png`, không Figma). Đường: ĐẦY ĐỦ (JS, dữ liệu động predictive search, 4 trạng thái: chưa nhập, đang tải, có kết quả, không có kết quả/lỗi).

## 0. Biên bản chốt
- 2026-12-03, người dùng "ok" (chốt đề xuất, phương án duy nhất khả thi): section `search-drawer` trong `overlay-group`, khung `overlay-dialog` `drawer-end`; ô nhập trong `<form action="{{ routes.search_url }}" role="search">` (không JS: Enter → trang /search); kết quả = Predictive Search API dạng SECTION RESPONSE (`/search/suggest?q=…&section_id=predictive-search`, Liquid render nên giá đúng market); JS = đoạn mở nhỏ nạp mọi trang + module nạp lười khi mở lần đầu (debounce 300 ms, hủy request cũ, tab bàn phím, `aria-live`); thêm `templates/search.json` + `sections/main-search.liquid` tối thiểu (theme chưa có template search, Theme Store bắt buộc).
- Loại: JSON `/search/suggest.json` + dựng HTML bằng JS (lặp markup, sai tiền tệ market, như PRD-07); chỉ link /search không drawer (lệch thiết kế; giữ làm đường không JS).
- 3 câu "ok" theo mặc định: (1) chấm màu (swatch) trên thẻ HOÃN sang PRD-08 product-card; PRD-09 dùng snippet thẻ gọn `search-result-card` (ảnh 4:5, tên, giá), PRD-08 sẽ thay; (2) "Empty search" làm theo setting: chưa nhập thì hiện Popular searches (menu, mục cấp 1) + Featured products (cùng thẻ); trống setting thì vùng trắng như ảnh 01; (3) trang /search bản tối thiểu trong PRD-09 (form, danh sách kết quả cùng thẻ, phân trang), thiết kế đầy đủ chờ designer, làm cùng đợt trang collection.
- Designer (mặc định đến khi có trả lời): mobile = drawer toàn chiều rộng (overlay-dialog đã `min(600px,100%)`); đang tải / không có kết quả / lỗi = một dòng chữ; placeholder #8D8D8D (3,32) và giá #6F6F6E/#ECEBE9 (4,22) → `--stf-scheme-text-secondary`; nền thẻ #ECEBE9 → token nền phụ của scheme gần nhất (FR nếu không có); tab COLLECTIONS/PAGES = danh sách link chữ; nút đóng giữ kích thước của overlay-dialog (36) đến khi designer trả lời 28/36.
- 2026-12-03 (người dùng, câu hỏi designer T04): hover thẻ sản phẩm = đổi giữa 2 ảnh đầu của sản phẩm; còn lại lead quyết: focus giữ vòng viền 2px base.css (Q12), dòng tải/lỗi cùng vị trí dòng no-results, tab không hover riêng. Nơi làm hover (người dùng "ok"): PRD-08 product-card; search drawer dùng lại khi thay thẻ. PRD-09 chưa có hover thẻ.
- 2026-12-03 (lead, T04 code-reviewer P1 + fidelity): dòng tải/lỗi KHÔNG đặt bằng margin âm (bị cắt bởi padding body 16 < lh, sát vạch header, chữ dài đè Results). Thêm wrapper `.search-drawer__stack` (grid một ô) bọc Loading, Message, Results: dòng chồng lên đầu vùng kết quả (cùng vị trí dòng "no results"), nền scheme, nhiều dòng vẫn không đẩy gì; lỗi → JS xóa kết quả cũ. Hợp đồng DOM chỉ THÊM wrapper, id giữ nguyên.
- 2026-12-03 (người dùng "ok", C2 câu hỏi mở): debounce 300 ms (cân bằng độ nhạy và số request, tránh 429); limit 8 sản phẩm + Liquid cắt collections/pages 5 (khuôn lưới 2×4 của thiết kế); tab không có kết quả bỏ khỏi DOM (không đọc tab rỗng); search-drawer có mặt mọi trang qua overlay-group (icon mở ở mọi nơi); thứ tự group [cart-drawer, search-drawer] và script search-drawer.js sau cart-drawer.js không ràng buộc (theo thứ tự làm); /search giữ `options[prefix]=last` (mặc định Shopify, tìm khi gõ dở chữ cuối). Câu designer/chủ dự án giữ hiện trạng tới khi có trả lời: nút đóng 36 (thiết kế 28), mobile drawer toàn chiều rộng, placeholder/giá dùng text-secondary, FR-SD-1/2, scheme 2–4 text-secondary ≈ chữ chính, `search_empty_collection` (theme-settings.csv) chưa thay 4 setting section.
- 2026-12-03 (người dùng "ok", T06): chấp nhận Liquid search-drawer 9–13 ms/trang khi đủ setting (không lazy-render Empty); header dịch 15 px khi mở overlay-dialog trên trang không cuộn (Windows) chỉ ghi nhận, không FR scrollbar-gutter.
- 2026-12-03 (người dùng "ok", T05): trần CSS tổng (search-drawer + main-search) 3,1 → 3,2 KB min (đo 3.104 B sau sửa reflow /search: `.main-search` minmax(0,1fr) + overflow-wrap anywhere; dư cho PRD-08).
- 2026-12-03 (người dùng "ok", T04): trần CSS tổng (search-drawer + main-search) 2,9 → 3,1 KB min (đo 3.077 B; phần tăng là 3 dòng trạng thái tải/lỗi/không kết quả, đặt trong khoảng trống sẵn có để CLS 0).
- 2026-12-03 (người dùng "ok", T03b): Esc trong ô tìm kiếm có chữ giữ hành vi gốc `type=search` (Chromium + Firefox: lần 1 xóa chữ, lần 2 đóng); nút X và backdrop đóng ngay. Không thêm JS.
- 2026-12-03 (người dùng "chốt", T03a): trần `search-drawer.js` 0,8 → 1,3 KB min (đo 1.294 B / 637 gzip; giữ trả focus về icon theo 2.4.3; toàn theme 9 file 9,2 KB gzip ≤ 16 KB). NỢ mốc template: gộp trình mở drawer chung cho cart + search (sửa cart-drawer.js, tiết kiệm ~1 KB).
- 2026-12-03 (lead, T02 code-reviewer P1): CSS thẻ `search-result-card` chuyển từ snippet (tầng 3) sang stylesheet search-drawer (tầng 4) — Shopify subset `styles.css` theo render tree; drawer chỉ render thẻ khi có featured products, fragment suggest không mang stylesheet → thẻ chèn vào có thể thiếu CSS. search-drawer có mặt mọi trang (overlay-group, kể cả /search). Byte không đổi. PRD-08 sẽ xem lại khi thay thẻ.
- 2026-12-03 (người dùng "ok", T02): trần CSS tổng 4 file nâng 2,8 → 2,9 KB min (đo lần đầu 2.872 B: search-drawer 1.406 gồm CSS tab/lưới vì fragment suggest không mang stylesheet, main-search 899, card 567).
- 2026-12-03 (lead, G2a): limit 8 mỗi loại + Liquid cắt 5 cho collections/pages; /search 12 kết quả/trang; trần DOM drawer chốt sau lần đo ở T01; CSS của predictive-search/snippet đến qua `<style data-section-stylesheet>` trong section response (T01 xác minh; không có → dời CSS vào stylesheet search-drawer).
- 2026-12-03 (lead, chi tiết trong phương án đã chốt): thanh trên cần ô nhập cùng hàng nút đóng → thêm tham số TÙY CHỌN `header` vào `snippets/overlay-dialog.liquid` (in giữa tiêu đề và nút đóng; trống = như cũ, không đổi cart/menu/localization). Kết quả render bằng section riêng `sections/predictive-search.liquid` (tên file = `section_id`, theo mẫu tài liệu Shopify), không render lại cả drawer.

## 1. AC của block
1. Bấm icon kính lúp (JS bật) → drawer mở (`showModal`), focus vào ô nhập; Esc/nút đóng đóng và trả focus về icon. Không JS: icon → /search có form và kết quả.
2. Gõ ≥ 1 ký tự → sau 300 ms gọi `/search/suggest` (q, `resources[type]=product,collection,page`, `resources[limit]=8`, `resources[limit_scope]=each` (mặc định của API là `all`); Liquid cắt collections/pages `limit: 5`, `section_id=predictive-search`); request cũ bị hủy; chỉ áp kết quả của truy vấn mới nhất; Enter → /search?q=.
3. Có kết quả: 3 tab PRODUCTS/COLLECTIONS/PAGES theo mẫu ARIA tabs (←/→/Home/End, tab trống ẩn hoặc vô hiệu); lưới 2 cột thẻ sản phẩm; `aria-live` đọc "N results" một lần mỗi truy vấn.
4. Chưa nhập / xóa hết: hiện Empty search theo setting; không có kết quả: dòng "No results for “q”"; lỗi mạng: dòng lỗi, giữ truy vấn.
5. Perf: JS nạp mọi trang mới ≤ 0,8 KB min, module ≤ 3 KB min (trần ước tính, chốt sau lần đo đầu; JS mọi trang toàn theme ≤ 16 KB); 0 request suggest trước khi gõ; ảnh thẻ lazy + width/height (giữ tỉ lệ 4:5); CLS 0 khi đổi trạng thái/tab.
6. A11y: axe 0; form `role="search"`, ô nhập có nhãn (`t`); tab đúng role/aria-selected/aria-controls; vùng chạm ≥ 24×24; tương phản ≥ 4,5:1 mọi scheme; Tab vòng trong dialog.
7. Editor: section trong overlay-group render, setting đổi hiển thị đúng; JS chịu nạp lại section; 0 id trùng (cùng trang với cart-drawer, menu-drawer, localization).

## 2. File (đường dẫn · chủ · task)
| File | Việc | Chủ | Task |
|---|---|---|---|
| `sections/search-drawer.liquid` | MỚI: drawer, form, Empty search, vùng kết quả, schema 5 setting, stylesheet | liquid / css | 01, 02, 04, 05 |
| `sections/predictive-search.liquid` | MỚI: chỉ render qua `section_id` (đối tượng `predictive_search`), tab + panel, không preset | liquid / css | 01, 02 |
| `snippets/search-result-card.liquid` | MỚI: thẻ gọn (ảnh 4:5, tên, giá) + stylesheet tầng 3 | liquid / css | 01, 02 |
| `sections/main-search.liquid`, `templates/search.json` | MỚI: trang /search tối thiểu | liquid / css | 01, 02 |
| `snippets/overlay-dialog.liquid` | SỬA: tham số tùy chọn `header` | liquid | 01 |
| `sections/overlay-group.json` | SỬA: thêm `search-drawer` | liquid | 01 |
| `sections/site-header.liquid` | SỬA nhỏ: `data-search-drawer-trigger` trên link search | liquid | 01 |
| `layout/theme.liquid` | SỬA: `<script src search-drawer.js defer>` (khi file có, T03) | liquid | 03 |
| `assets/search-drawer.js` | MỚI: custom element `search-drawer` (mở, nạp lười) | js | 03 |
| `assets/search-drawer-results.js` | MỚI: ES module (gọi suggest, debounce, hủy, tab, live) | js | 03, 04 |
| `locales/en.default.json`, `en.default.schema.json` | khóa `search_drawer.*`, `predictive_search.*`, `main_search.*` | liquid | 01, 05 |
Không động: `assets/overlay-dialog.js`, `config/*`, base.css, css-variables, text-style-presets.

## 3. Cây block / preset
Không block, không preset; search-drawer `enabled_on: { groups: ["custom.overlay"] }`. Chỉ ghi giá trị preset khác default (không có).

## 4. Schema (search-drawer)
`color_scheme` (color_scheme, mặc định drawer scheme), `popular_searches_title` (inline_richtext), `popular_searches_menu` (link_list), `featured_products_title` (inline_richtext), `featured_products` (product_list, limit 4). Đối chiếu `theme-settings.csv` (chỉ có `search_empty_collection`, "Chưa nối") → FR xác nhận với chủ dự án. predictive-search, main-search: không setting.

## 5. Hợp đồng DOM
- `<search-drawer id="SearchDrawer" data-results-src="{{ 'search-drawer-results.js' | asset_url }}">` bọc `overlay-dialog` id `SearchDrawer-Dialog`, title ẩn ("Search"), `header` = form.
- Form `id="SearchDrawer-Form"`: `<input type="search" name="q" id="SearchDrawer-Input" autocomplete="off" aria-controls="SearchDrawer-Results">` + nhãn ẩn; `<input type="hidden" name="options[prefix]" value="last">`.
- `#SearchDrawer-Empty` (Empty search), `#SearchDrawer-Results` (nhận HTML từ `#shopify-section-predictive-search`), `#SearchDrawer-Status` (`aria-live="polite"`, visually-hidden), `#SearchDrawer-Message` (không kết quả / lỗi, chữ thấy được).
- predictive-search: `[role=tablist]` + `button[role=tab][aria-controls=PredictiveSearch-Panel-<type>]`, panel `role=tabpanel`; `data-results-count` cho live.
- Icon search header: `<a … data-search-drawer-trigger>`; JS nâng cấp `role="button"` + `aria-haspopup="dialog"`, Enter/Space (như cart).

## 6. Hợp đồng CSS
| Nhóm | Tầng | File |
|---|---|---|
| Thanh trên (form trong header), Empty search, trạng thái | 4 | search-drawer stylesheet |
| Tab, lưới 2 cột, danh sách link | 4 | predictive-search stylesheet |
| Thẻ | 3 | search-result-card stylesheet |
| Trang /search | 4 | main-search stylesheet |
| Đang tải (`aria-busy`, không mờ chữ), lỗi | 4 (T04) | search-drawer |
Không `{% style %}` ngoài scheme (class `color-<scheme>` theo overlay-dialog). Chữ: preset có sẵn. Không lặp reset base.css. Chưa ánh xạ (#ECEBE9, #EDEDED, placeholder, viên "+n" — hoãn) → token gần nhất + FR-SD.

## 7. JS
`search-drawer` (classic, mọi trang): nâng cấp trigger, `open()`, `import()` module lần mở đầu (URL từ `data-results-src`), AbortController khi gỡ, chịu `shopify:section:load`. Module `attach(el, signal)`: input → debounce 300 → `fetch` với AbortController riêng mỗi truy vấn → `DOMParser` lấy `#shopify-section-predictive-search` → thay `#SearchDrawer-Results`; tab roving tabindex; `aria-busy`; live 1 lần/truy vấn; locale-aware URL (`routes.root_url`).

## 8. Asset / ảnh
Thẻ: `image_tag` widths 165/255/330/510, sizes `(min-width: 600px) 255px, 50vw`, lazy, width/height theo 4:5 (crop center). Icon có sẵn: search, close.

## 9. Ngân sách
JS mọi trang mới ≤ 1,3 KB min (Biên bản T03a); module ≤ 3 KB min; CSS tổng ≤ ~2,8 KB min (ước tính, chốt sau lần đo đầu); DOM kết quả ≤ 8 thẻ + 5 + 5 link; 1 request suggest mỗi truy vấn dừng gõ.

## 10. Phạm vi ảnh hưởng
overlay-dialog (tham số mới; kiểm lại cart-drawer, menu-drawer, localization không đổi HTML khi không truyền), site-header (1 thuộc tính), layout (1 script mọi trang), overlay-group.

## 11. Kiểm thử
Fixture `templates/index.qa-search-drawer.json` (gitignored); truy vấn có/không kết quả, 1 ký tự, gõ nhanh, lỗi mạng (abort route); Empty search có/không setting; 1440/375/320; JS tắt (/search); editor CHỜ NGƯỜI; tiếng Việt (predictive search hỗ trợ).

## 12. Rủi ro
- `section_id` cho section không nằm trong template/group: đúng theo tài liệu Shopify (file `sections/<id>.liquid`); T01 xác minh bằng curl thật.
- JS mọi trang tăng (N8 bản đồ): xem xét gộp trình mở drawer chung ở mốc template.
