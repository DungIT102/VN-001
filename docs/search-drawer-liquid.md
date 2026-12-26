# search-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/search-drawer.liquid`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-group-json.md](overlay-group-json.md) · [search-drawer-js.md](search-drawer-js.md) · [search-drawer-results-js.md](search-drawer-results-js.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md` · `docs/reports/search-drawer.md`

Section PRD-09: ngăn kéo tìm kiếm mở từ icon kính lúp ở header. Nó là khung HTML (form, vùng "Empty search", vùng nhận kết quả) và sở hữu cả CSS của tab, lưới và thẻ kết quả. Viết tay. Nằm trong `overlay-group` (mọi trang), bọc `overlay-dialog` kiểu `drawer-end`. Logic gõ-và-tìm nằm ở [search-drawer-results-js.md](search-drawer-results-js.md); kết quả do [predictive-search-liquid.md](predictive-search-liquid.md) render.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (không block, không preset), `enabled_on.groups: ["custom.overlay"]` |
| Nơi dùng | `sections/overlay-group.json` (khóa `search-drawer`), mọi trang kể cả `/search` |
| Mã PRD | PRD-09 |
| JS | Có: `search-drawer.js` (mọi trang, defer) + `search-drawer-results.js` (module nạp lười lần mở đầu) |
| Ngân sách (Biên bản) | JS mọi trang ≤ 1,3 KB min; module ≤ 3 KB min; CSS tổng (search-drawer + main-search) ≤ 3,2 KB min |
| Số đo cuối (báo cáo G5) | JS mọi trang 1.294 B min; module 2.479 B min; CSS 3.104 B min (search-drawer + main-search cộng lại) |

**Trước khi sửa tay.** Nguồn sự thật là file thật; không có generator. Tên id `SearchDrawer-*`, `data-error-text`, `data-results-src`, wrapper `.search-drawer__stack` là hợp đồng với JS: đổi là gãy mà Liquid/JS không báo lỗi (xem mục 3). Editor có thể ghi đè `sections/overlay-group.json`, không ghi đè file này.

## 1. Vì sao chọn kiến trúc này
Nguồn: Biên bản chốt §0 (người dùng "ok" 2026-12-03, "phương án duy nhất khả thi").

### 1.1 Section trong overlay-group + `overlay-dialog` `drawer-end`
- **Vấn đề.** Thiết kế là ngăn kéo bên phải mở từ icon, có ở mọi trang, ngoài `<main>`. Cart đã có cùng nhu cầu (PRD-07).
- **Giải pháp.** Section `search-drawer` thêm vào group `overlay-group`; khung là snippet `overlay-dialog` (kế thừa `showModal`, Esc, focus trap, backdrop).
- **Ưu:** dùng lại hạ tầng dialog; hiện trong editor như section của group. **Nhược:** mỗi trang render thêm 1 section (Liquid 0,6 ms khi trống, 9–13 ms khi đủ setting; người dùng chấp nhận, Biên bản T06); thêm 1 script mọi trang.
- **Cách khác:** chỉ link tới `/search` không drawer. Loại vì lệch thiết kế (Biên bản §0); được giữ làm đường không JS.

### 1.2 Kết quả = Predictive Search API dạng section response
- **Vấn đề.** Kết quả phải đúng giá theo market.
- **Giải pháp.** JS gọi `/search/suggest?...&section_id=predictive-search`; Shopify render Liquid nên `| money` đúng market ([predictive-search-liquid.md](predictive-search-liquid.md)).
- **Cách khác:** `/search/suggest.json` + dựng HTML bằng JS. Loại: lặp markup, sai tiền tệ market, như PRD-07 (Biên bản §0).

### 1.3 Tham số `header` trong overlay-dialog
Ô nhập phải cùng hàng nút đóng. Lead thêm tham số tùy chọn `header` vào `snippets/overlay-dialog.liquid` thay vì chép khung dialog (Biên bản §0, dòng "chi tiết trong phương án đã chốt"). Xem [overlay-dialog-liquid.md](overlay-dialog-liquid.md) mục 2.

### 1.4 Wrapper `.search-drawer__stack` (grid một ô)
- **Vấn đề.** Dòng "Searching…"/lỗi đặt bằng `margin` âm bị cắt (padding body 16 px < chiều cao dòng), sát vạch header, chữ dài đè Results (code-reviewer T04 P1).
- **Giải pháp** (lead, Biên bản §0 dòng "T04 code-reviewer P1 + fidelity"): `Loading`, `Message`, `Results` chung một ô grid; dòng trạng thái chồng lên đầu Results, nền `--stf-scheme-bg` che hàng tab cũ.
- **Ưu:** bật/tắt `hidden` hay lỗi nhiều dòng không đẩy gì (CLS 0, T04-P1). **Nhược:** dải trạng thái che hàng tab cũ khi busy (`min-height: var(--stf-size-44)`); đổi chiều cao hàng tab phải đổi cả dải.
- **Cách khác:** margin âm (v1 của css-builder), bị loại vì các lỗi trên.

### 1.5 CSS tab/lưới/thẻ đặt ở đây (tầng 4)
- **Vấn đề.** Fragment từ `/search/suggest` không mang `<style data-section-stylesheet>` (đã kiểm T02); `{% stylesheet %}` được Shopify lọc theo cây render, mà thẻ chỉ render khi có featured products.
- **Giải pháp:** gom CSS của `.predictive-search__*` và `.search-result-card__*` vào stylesheet của search-drawer (có mặt mọi trang). Byte không đổi.
- **Nhược:** CSS của predictive-search và card sống ở file khác file markup; linter không thấy nên predictive-search bọc markup bằng cặp `theme-check-disable ValidScopedCSSClass`. PRD-08 sẽ xem lại khi thay thẻ.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Scheme của drawer | **scheme-1** | class `color-<scheme>` do overlay-dialog in (`scheme:` truyền vào) | Ngay |
| `popular_searches_title` | Tiêu đề nhóm gợi ý | inline_richtext, **"Popular searches"** (khóa `search_drawer.settings.popular_searches_title.default`) | `h3.search-drawer__heading` trong `#SearchDrawer-Empty` | Ngay |
| `popular_searches_menu` | Menu gợi ý | link_list, **trống** | `ul.search-drawer__links`; chỉ mục cấp 1 (`menu.links`) | Ngay |
| `featured_products_title` | Tiêu đề nhóm sản phẩm | inline_richtext, **"Featured products"** | `h3` thứ hai | Ngay |
| `featured_products` | Sản phẩm nổi bật | product_list, `limit: 4`, **trống** | `render 'search-result-card'` ≤ 4 thẻ | Ngay |

Hai tiêu đề `popular_searches_title`, `featured_products_title` in qua `safe-rich-text` (`inline: true`), không còn in thẳng (FIX-40; HTML trước/sau của hai chỗ này chưa đo). Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Trống cả menu lẫn sản phẩm: `#SearchDrawer-Empty` rỗng (0 con, cao 0) giống ảnh thiết kế 01 (T01-N3). Section mặc định trong group có `settings: {}` ([overlay-group-json.md](overlay-group-json.md)).
**Đừng nhầm với `search_empty_collection`** (Theme settings, nhóm Search). Setting đó là collection gợi ý khi tìm KHÔNG RA kết quả, do `sections/predictive-search.liquid` và `sections/main-search.liquid` đọc; file này không đọc. `featured_products` ở bảng trên hiện khi khách CHƯA nhập gì. Lead chọn nghĩa này ngày 2026-12-26 (`docs/plans/search-empty-collection.md`), người dùng chưa duyệt từng chi tiết. Xem [predictive-search-liquid.md](predictive-search-liquid.md) mục 1.4.

## 3. Cấu trúc HTML (hợp đồng DOM)
```
search-drawer#SearchDrawer[data-section-id][data-error-text][data-results-src]
└─ dialog#SearchDrawer-Dialog (overlay-dialog, drawer-end, title ẩn "Search")
   ├─ header slot: form#SearchDrawer-Form[role=search][aria-label="Quick search"]
   │    input[type=search]#SearchDrawer-Input[name=q][aria-controls=SearchDrawer-Results] + input hidden options[prefix]=last
   └─ body: p#SearchDrawer-Status[aria-live=polite].visually-hidden
            div#SearchDrawer-Empty
            div.search-drawer__stack > p#SearchDrawer-Loading[hidden] + p#SearchDrawer-Message[hidden] + div#SearchDrawer-Results
```
| Chọn | Lý do (nguồn) |
|---|---|
| `<form action=routes.search_url role="search">` | Không JS: Enter → `/search` (Biên bản §0) |
| `type="search"` | Esc trong ô có chữ giữ hành vi gốc: lần 1 xóa chữ, lần 2 đóng (người dùng "ok" T03b). Không thêm JS |
| `data-error-text` có `| escape` | Chặn `"` trong bản dịch (code-reviewer T04 P1, bài học commit faf5139) |
| `options[prefix]=last` | Có trong Hợp đồng DOM §5 của kế hoạch; lý do chưa được ghi nhận (xem Câu hỏi mở) |
| `aria-label` form = `search.drawer_form_label` ("Quick search") | Hai landmark search (drawer và `/search`) phải có tên khác nhau (T05) |
| `h3` heading Empty | Tiêu đề dialog là `h2` |
**Bẫy:** `id` `SearchDrawer-*` do JS tìm bằng `querySelector`; đổi tên không báo lỗi. Wrapper chỉ THÊM, id giữ nguyên (Biên bản §0).

## 4. CSS
| Tầng | Nội dung | Nhà |
|---|---|---|
| 1 | reset, `visually-hidden`, focus ring (2px viền, Q12) | `assets/base.css` |
| 3 | khung dialog, padding body, nút đóng | `snippets/overlay-dialog.liquid` |
| 4 | form, ô nhập, Empty, stack/loading/message, tab, lưới, link, thẻ | `{% stylesheet %}` của file này |
| 5 | không có `{% style %}` | — |
Giá trị lấy từ token (`--stf-space-*`, `--stf-size-*`, `--stf-scheme-*`, `--stf-border-thin`). Các ghi chú "overrides base.css" trong code: input `background-color: transparent`, `appearance: none`, `text-transform: uppercase` (spec Q7), `a` màu chữ.
**Bẫy:** (1) dải `.search-drawer__loading/__message` có `min-height: var(--stf-size-44)` che đúng hàng tab; đổi `min-height` tab thì đổi cả hai. (2) Tab dùng `text-decoration: underline` thay border để không dịch bố cục và vẫn thấy ở forced-colors. (3) `.search-result-card__*` ở đây, không ở snippet ([search-result-card-liquid.md](search-result-card-liquid.md)). (4) `.search-drawer__empty` dùng ở HAI nơi: `#SearchDrawer-Empty` của file này và lớp bọc câu "không có kết quả" + gợi ý trong `sections/predictive-search.liquid`. Đổi class hay luật thì kiểm cả hai.

**`.search-drawer__empty { grid-template-columns: minmax(0, 1fr) }`** (2026-12-26)
- **Vấn đề.** Từ khi có gợi ý, câu "không có kết quả" nằm trong grid này. Cột ngầm `auto` không co nhỏ hơn từ dài nhất, nên một từ khóa dài viết liền đẩy cột rộng ra: đo trên trang tĩnh, nội dung rộng 960 px trong khung 335 px.
- **Giải pháp.** Khai cột rõ ràng với mức tối thiểu 0, cột luôn bằng khung. Sau sửa: từ khóa 120 ký tự không tràn ngang ở 320 và 375 (Chromium, Firefox, WebKit).
- **Được:** một khai báo, không thêm class. **Mất:** luật áp cho cả `#SearchDrawer-Empty`, nên sửa vì gợi ý vẫn phải kiểm trạng thái chưa nhập.
- **Cách khác đã cân nhắc:** chưa được ghi nhận.
**Chưa ánh xạ token (FR-SD-1, FR-SD-2):** nền thẻ #ECEBE9 → tạm `--stf-scheme-bg-secondary`; nút đóng #EDEDED; cỡ 148/200. Xem `docs/foundation-requests.md`.

## 5. JavaScript
Có. Xem [search-drawer-js.md](search-drawer-js.md) và [search-drawer-results-js.md](search-drawer-results-js.md). Section chỉ phải cung cấp: thẻ `<search-drawer>`, `data-results-src` (`asset_url` chỉ dùng được trong Liquid), `data-error-text`.

## 6. Khả năng truy cập
| Hạng mục | Kết quả đo (nguồn) |
|---|---|
| axe | 0 vi phạm: 6 trạng thái × 1440/375 × Chromium/Firefox + `/search?q=a` (T07-A1) |
| id trùng | 0, cùng trang cart/menu/localization (T07-A1) |
| Tương phản | ≥ 5,62:1 giá/text-secondary scheme 1, 5–7 trên bg-secondary; focus ring ≥ 6,16; dải tải/lỗi ≥ 6,16 scheme 1–7 (T02-A1, T04-A1) |
| Vùng chạm | tab 44, nút đóng và ô nhập 36 (≥ 24, < 44 khuyến nghị) |
| Reflow | 320 px 0 cuộn ngang, chuỗi dài 1,5× (T05-A1) |
| Tab / Esc | Tab vòng trong dialog; Esc đóng, trả focus icon |
| Live | 1 lần mỗi truy vấn, kể cả trùng nội dung (T04-A1) |
| NVDA/VoiceOver | **CHỜ NGƯỜI**: `docs/reports/search-drawer-t07-sr.md` |
**Scheme 2–4:** `--stf-scheme-text-secondary` gần bằng chữ chính, mất phân cấp (token scheme, chủ dự án). P2: `overlay-dialog__body` có `tabindex=0` thành điểm dừng Tab không tên (dùng chung cart/menu).

## 7. Hiệu năng
| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Lighthouse mobile perf | 91 → 93 (A/B, p 0,47) | 10 lần xen kẽ, https preview, A = dev@dcf77c2, B = t05; a11y 100/100; CLS 0/0 (T06-P1) |
| JS mọi trang thêm | +2,3 KB | `search-drawer.js` (T06) |
| Liquid | 0,57 ms (Empty tối thiểu) · 8,8–13,2 ms (đủ setting: menu + 4 sản phẩm) | `theme profile`, 5 lần; trang tổng 31–38 ms |
| Ảnh Featured | 0 request trước khi mở, 4 sau khi mở | lazy (T06-P2) |
| CLS | 0 ở tải/busy/đổi tab/không kết quả/lỗi | 1440/375, chặn font (T04-P1) |
| Header dịch 15 px khi mở dialog | chỉ ghi nhận | trang không cuộn + thanh cuộn cổ điển (Windows); cùng hiện tượng ở cart; `hadRecentInput` nên CLS 0 |

## 8. Trạng thái và nội dung biên
| Trạng thái | Hiển thị |
|---|---|
| Chưa nhập / xóa hết | `#SearchDrawer-Empty` theo setting; trống setting → vùng trắng |
| Đang tải | "Searching…" (`search_drawer.loading`) che hàng tab cũ |
| Có kết quả | tab + lưới ([predictive-search-liquid.md](predictive-search-liquid.md)) |
| Không kết quả | dòng `search.no_results`; thêm tiêu đề và tối đa 4 thẻ nếu `search_empty_collection` có sản phẩm (từ fragment, [predictive-search-liquid.md](predictive-search-liquid.md) mục 1.4) |
| Lỗi mạng/500/429 | `data-error-text` vào `#SearchDrawer-Message`; kết quả cũ bị xóa, truy vấn giữ |
| Không JS | icon là link `/search`; form gửi `GET` |

## 9. Phạm vi ảnh hưởng
Chi tiết [impact-map.md](impact-map.md). Dùng: `snippets/overlay-dialog.liquid` (tham số `header`), `snippets/search-result-card.liquid`, `snippets/icon.liquid` (`search`), `sections/overlay-group.json`. Gọi bởi JS qua `sections/predictive-search.liquid`. Cần kiểm lại khi đổi: cart-drawer/menu-drawer/localization (overlay-dialog), site-header (trigger).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error (cặp `theme-check-disable` ở predictive-search còn nguyên).
2. 1440 và 375, mở drawer: focus ở `#SearchDrawer-Input`; Esc đóng và focus về icon (chuỗi search→cart→menu một dialog).
3. Gõ "a": đúng 1 request `/search/suggest` sau 295–304 ms với 5 tham số; trước khi gõ 0 request.
4. Các trạng thái busy/lỗi/không kết quả: top của `#SearchDrawer-Results` = 85 px ở 1440/375/320 (T04-N1); dải trạng thái cao 44.
5. Chuỗi dài 1,5× ở 320: `scrollWidth` = 320, không cuộn ngang.
6. JS tắt: icon là link; Enter ở form → `/search?q=`.
7. `#SearchDrawer-Empty` có 0 con khi 2 setting trống.
8. Minify CSS (search-drawer + main-search): 3.104 B ≤ 3.200 B (số trước 2026-12-26; sau khi thêm `grid-template-columns` ở `.search-drawer__empty` chưa đo lại).
9. Id trùng cùng trang: 0.
10. Có `search_empty_collection`, gõ `title:zzzzqx`: đúng 4 thẻ. Gõ một từ 120 ký tự liền không ra kết quả ở 320 và 375: vùng cuộn của ngăn có `scrollWidth ≤ clientWidth`.

## Câu hỏi mở
1. Lý do `options[prefix]=last` chưa được ghi nhận ở Biên bản: hỏi liquid-builder/lead.
2. Thứ tự `["cart-drawer", "search-drawer"]` trong group: lý do chưa ghi nhận: hỏi lead.
3. Designer xác nhận: nút đóng 28 hay 36 (đang 36); mobile = drawer toàn chiều rộng; placeholder #8D8D8D (tương phản 3,32) và giá #6F6F6E (4,22) đang thay bằng `--stf-scheme-text-secondary`; nền thẻ #ECEBE9 (FR-SD-1).
4. Đã trả lời 2026-12-26 (lead): `search_empty_collection` không thay setting nào của section, hai bên dùng cho hai trạng thái khác nhau (mục 2).

Cập nhật tài liệu này khi: đổi setting, id `SearchDrawer-*`, wrapper stack, trần CSS/JS, hoặc PRD-08 thay thẻ.
