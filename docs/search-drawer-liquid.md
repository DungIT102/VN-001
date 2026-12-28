# search-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/search-drawer.liquid`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-group-json.md](overlay-group-json.md) · [search-drawer-js.md](search-drawer-js.md) · [search-drawer-results-js.md](search-drawer-results-js.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md` · `docs/reports/search-drawer.md`

Section PRD-09, sửa ở PRD-37: bảng tìm kiếm thả từ trên xuống, ngang cả trang, mở từ icon kính lúp ở header (tên file và class vẫn là "drawer"). Nó là khung HTML (form, vùng "Empty search", vùng nhận kết quả) và sở hữu cả CSS của gợi ý, tab, lưới và thẻ kết quả. Viết tay. Nằm trong `overlay-group` (mọi trang), bọc `overlay-dialog` kiểu `drawer-top`. Logic gõ-và-tìm nằm ở [search-drawer-results-js.md](search-drawer-results-js.md); kết quả do [predictive-search-liquid.md](predictive-search-liquid.md) render.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (không block, không preset), `enabled_on.groups: ["custom.overlay"]` |
| Nơi dùng | `sections/overlay-group.json` (khóa `search-drawer`), mọi trang kể cả `/search` |
| Mã PRD | PRD-09, PRD-37 (mục 2 "tìm kiếm") |
| JS | Có: `search-drawer.js` (mọi trang) + `search-drawer-results.js` (module nạp lười lần mở đầu) |
| Ngân sách | Trần byte JS đã bỏ (2026-12-17). Trần CSS 3,2 KB min (search-drawer + main-search) của Biên bản PRD-09: PRD-37 đã vượt, chưa thấy ghi quyết định mới (Câu hỏi mở 5) |
| Số đo (2026-12-28, code 7b7afcb4) | CSS `search-drawer` 5.696 B min / 1.352 B gzip; `main-search` 1.534 B min (`tools/qa/minify-stylesheet.cjs`). JS `search-drawer.js` 1.680 B min / 716 gzip; module 3.067 B min / 1.414 gzip (`tools/qa/js-size.cjs`) |

**Trước khi sửa tay.** Nguồn sự thật là file thật; không có generator. Tên id `SearchDrawer-*`, `data-error-text`, `data-results-src`, wrapper `.search-drawer__stack` là hợp đồng với JS: đổi là gãy mà Liquid/JS không báo lỗi (xem mục 3). Editor có thể ghi đè `sections/overlay-group.json`, không ghi đè file này.

## 1. Vì sao chọn kiến trúc này
Nguồn: Biên bản chốt §0 (người dùng "ok" 2026-12-03, "phương án duy nhất khả thi").

### 1.1 Section trong overlay-group + `overlay-dialog` `drawer-top`
- **Vấn đề.** Bảng tìm kiếm mở từ icon, có ở mọi trang, ngoài `<main>`. Cart đã có cùng nhu cầu (PRD-07). (Hình dạng: PRD-09 là ngăn kéo bên phải, PRD-37 đổi thành bảng thả từ trên, mục 1.6.)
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
- **Ưu:** bật/tắt `hidden` hay lỗi nhiều dòng không đẩy gì (CLS 0, T04-P1). **Nhược:** dải trạng thái che hàng tab cũ khi busy (`min-height: var(--stf-size-64)`); đổi chiều cao hàng tab phải đổi cả dải.
- Dải này `position: sticky; top: 0` (vẫn thấy khi đã cuộn xuống) và `z-index` cao hơn hàng tab dính một bậc (`calc(var(--stf-z-raised) + 1)`).
- **Cách khác:** margin âm (v1 của css-builder), bị loại vì các lỗi trên.

### 1.5 CSS tab/lưới/thẻ đặt ở đây (tầng 4)
- **Vấn đề.** Fragment từ `/search/suggest` không mang `<style data-section-stylesheet>` (đã kiểm T02); `{% stylesheet %}` được Shopify lọc theo cây render, mà thẻ chỉ render khi có featured products.
- **Giải pháp:** gom CSS của `.predictive-search__*` và `.search-result-card__*` vào stylesheet của search-drawer (có mặt mọi trang). Byte không đổi.
- **Nhược:** CSS của predictive-search và card sống ở file khác file markup; linter không thấy nên predictive-search bọc markup bằng cặp `theme-check-disable ValidScopedCSSClass`. PRD-37 thêm class cho cột gợi ý và thẻ bộ sưu tập cũng phải viết ở đây (lead nhận ngoại lệ quy tắc đặt tên, để đợt refactor).

### 1.6 Bảng thả từ trên, ngang cả trang (PRD-37)
- **Vấn đề.** Video mẫu người dùng gửi là bảng trắng thả từ trên, ngang cả trang, nền sau tối; có chỗ cho cột gợi ý cạnh lưới sản phẩm (`docs/plans/home-upgrade-10.md` mục 2).
- **Giải pháp.** Thêm biến thể `drawer-top` vào `snippets/overlay-dialog.liquid` và truyền `variant: 'drawer-top'`. Biến thể này: rộng cả trang, cao theo nội dung đến tối đa `calc(100dvh - var(--stf-size-64))`, trượt từ `translateY(-100%)`, body không có đệm trên dưới (phần dính chạm được hai mép), lề ngang canh theo container `--stf-container-xl`. Vùng cuộn duy nhất vẫn là `.overlay-dialog__body`.
- **Nền sau** tối đi nhưng KHÔNG làm mờ (`backdrop-filter: none`): nặng trên điện thoại, đã quyết 2026-12-23 (kế hoạch mục 2).
- **Ưu:** dùng lại dialog sẵn có; các biến thể cũ không đổi. **Nhược:** `overlay-dialog` (dùng chung) thêm một biến thể phải bảo trì; chữ 200 % ở cửa sổ thấp thì chỗ cho kết quả hẹp (mục 1.8).
- **Cách khác:** giữ ngăn kéo bên phải. Bỏ vì người dùng yêu cầu theo video.

### 1.7 Nút Clear
- **Vấn đề.** Kế hoạch PRD-37 theo video: hàng đầu có kính lúp, ô nhập, "Clear" khi có chữ, nút đóng tròn.
- **Giải pháp.** `button[type=button][data-search-clear]` in sẵn với `hidden`, chữ `search_drawer.clear`, tên truy cập `search_drawer.clear_label` ("Clear search"). Module hiện nút khi ô có chữ; bấm thì focus ô nhập, xóa chữ, về trạng thái trống ([search-drawer-results-js.md](search-drawer-results-js.md)). Nút xóa gốc của trình duyệt (`::-webkit-search-cancel-button`) bị ẩn để không có hai nút.
- **Chi tiết giữ bố cục:** form có `min-height: var(--stf-size-44)` để hàng đầu không nhảy khi Clear hiện. Khi form hẹp hơn `12rem` (chữ lớn, cửa sổ hẹp) thì `@container` ẩn kính lúp để ô nhập còn chỗ.
- **Nhược:** nút không hiện khi module chưa nạp được (nó cần JS).

### 1.8 Phần chừa cuộn: trên 68 px, dưới 80 px
- **Vấn đề.** Hàng tab dính trên và nút "View all" dính đáy che phần tử đang được focus.
- **Giải pháp.** Đặt nút chỉnh `--stf-od-scroll-pad` của `overlay-dialog` (thành `scroll-padding-block` của body):

```css
.search-drawer {
  --stf-od-scroll-pad: calc(var(--stf-size-64) + var(--stf-size-4)) var(--stf-size-80);
}
```
  `--stf-size-64` + `--stf-size-4` = 4rem + 0,25rem = 68 px ở chữ 100 %, bằng chiều cao hàng tab. Ban đầu lead ghi 80 px: ở chữ 200 % thẻ bị che thêm và WebKit cuộn thừa 32 px.
- Hàng tab và nút "View all" có `scroll-margin` âm bằng đúng phần chừa đó, để focus vào chính chúng không làm trang cuộn.
- **Cửa sổ thấp (`max-height: 40em`):** "View all" hết dính (`position: static`), nằm cuối danh sách; phần chừa dưới thành 0.
- **Nhược (nợ):** ở cao 600 và chữ 200 %, thẻ đang focus chỉ còn thấy khoảng 40 % (thẻ cao 557 px hơn khoảng trống). Ngưỡng 60 % lead tự đặt KHÔNG ĐẠT; WCAG 2.4.11 (không bị che HẾT) vẫn ĐẠT. Hướng refactor đã ghi: `min(…, 15dvh)` hoặc bỏ dính tab ở cửa sổ thấp.

### 1.9 Bóng mờ báo còn tab
- **Vấn đề.** Ở chữ 200 % hàng tab không xuống dòng mà vuốt ngang (xuống dòng thì hết chỗ cho kết quả); tab thứ ba có thể bắt đầu ngoài mép, khách không biết còn.
- **Giải pháp.** Hai lớp nền trên `.predictive-search__tabs`: bóng mờ cố định ở mép phải, và một lớp che cùng màu nền cuộn theo nội dung (`local`). Cuộn đến cuối, hoặc hàng đủ chỗ, thì lớp che đè lên bóng nên bóng biến mất. Không cần JS.
- **Nhược:** bóng là `linear-gradient` theo mép phải vật lý (`90deg`/`270deg`), RTL chưa kiểm. Ở `forced-colors` chưa kiểm (nợ).

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Scheme của drawer | **scheme-1** | class `color-<scheme>` do overlay-dialog in (`scheme:` truyền vào) | Ngay |
| `popular_searches_title` | Tiêu đề nhóm gợi ý | inline_richtext, **"Popular searches"** (khóa `search_drawer.settings.popular_searches_title.default`) | `h3.search-drawer__heading` trong `#SearchDrawer-Empty` | Ngay |
| `popular_searches_menu` | Menu gợi ý | link_list, **trống** | `ul.search-drawer__links`; chỉ mục cấp 1 (`menu.links`) | Ngay |
| `featured_products_title` | Tiêu đề nhóm sản phẩm | inline_richtext, **"Featured products"** | `h3` thứ hai | Ngay |
| `featured_products` | Sản phẩm nổi bật | product_list, `limit: 4`, **trống** | `render 'search-result-card'` ≤ 4 thẻ | Ngay |

Hai tiêu đề `popular_searches_title`, `featured_products_title` in qua `safe-rich-text` (`inline: true`), không còn in thẳng (FIX-40; HTML trước/sau của hai chỗ này chưa đo). Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Thẻ `featured_products` được gọi với `sizes` riêng (`card_sizes`) và `show_sale: true` ([search-result-card-liquid.md](search-result-card-liquid.md)). Lưới này 2 cột, từ 48em 4 cột.

**Nút chỉnh công khai** (biến không có `local`): `--stf-od-scroll-pad` (của `overlay-dialog`, chừa chỗ cho phần dính; mặc định `auto`; đặt ở `.search-drawer`, mục 1.8).

Trống cả menu lẫn sản phẩm: `#SearchDrawer-Empty` không có con nào, giống ảnh thiết kế 01 (T01-N3). Section mặc định trong group có `settings: {}` ([overlay-group-json.md](overlay-group-json.md)).
**Đừng nhầm với `search_empty_collection`** (Theme settings, nhóm Search). Setting đó là collection gợi ý khi tìm KHÔNG RA kết quả, do `sections/predictive-search.liquid` và `sections/main-search.liquid` đọc; file này không đọc. `featured_products` ở bảng trên hiện khi khách CHƯA nhập gì. Lead chọn nghĩa này ngày 2026-12-26 (`docs/plans/search-empty-collection.md`), người dùng chưa duyệt từng chi tiết. Xem [predictive-search-liquid.md](predictive-search-liquid.md) mục 1.4.

## 3. Cấu trúc HTML (hợp đồng DOM)
```
search-drawer#SearchDrawer[data-section-id][data-error-text][data-results-src]
└─ dialog#SearchDrawer-Dialog (overlay-dialog, drawer-top, title ẩn "Search")
   ├─ header slot: form#SearchDrawer-Form[role=search][aria-label="Quick search"]
   │    icon search + input[type=search]#SearchDrawer-Input[name=q][aria-controls=SearchDrawer-Results]
   │    + button[data-search-clear][hidden] + input hidden options[prefix]=last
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
| 4 | form, ô nhập, Clear, Empty, stack/loading/message, cột gợi ý, tab, "View all", lưới, link, thẻ sản phẩm và thẻ bộ sưu tập | `{% stylesheet %}` của file này |
| 5 | không có `{% style %}` | — |
Giá trị lấy từ token (`--stf-space-*`, `--stf-size-*`, `--stf-scheme-*`, `--stf-border-thin`). Các ghi chú "overrides base.css" trong code: input `background-color: transparent`, `appearance: none`, `text-transform: uppercase` (spec Q7), `a` màu chữ.
Ghi chú CSS nằm trong khối `{% comment %}` ngay trên `{% stylesheet %}` (không gửi xuống trình duyệt).

**Bố cục theo bề rộng**

| | Dưới 48em | Từ 48em |
|---|---|---|
| Gợi ý | một hàng vuốt ngang phía trên | cột trái, tỉ lệ 1 : 3 với phần kết quả (`.predictive-search--suggestions`) |
| Lưới kết quả (`.predictive-search__grid`) | 1 cột | 3 cột |
| Lưới ô trống và "không có kết quả" (`.search-drawer__grid`) | 2 cột | 4 cột |

**Bẫy:** `sizes` của ảnh trong Liquid bám theo số cột này; đổi số cột thì sửa cả `card_sizes` ở `search-drawer.liquid` và `predictive-search.liquid`.

**Bẫy:** (1) dải `.search-drawer__loading/__message` có `min-height: var(--stf-size-64)` để che hàng tab cũ; đổi chiều cao hàng tab thì đổi cả dải và phần chừa ở mục 1.8. (2) Tab dùng `text-decoration: underline` thay border để không dịch bố cục và vẫn thấy ở forced-colors. (3) `.search-result-card__*` ở đây, không ở snippet ([search-result-card-liquid.md](search-result-card-liquid.md)). (4) `.search-drawer__empty` dùng ở HAI nơi: `#SearchDrawer-Empty` của file này và lớp bọc câu "không có kết quả" + gợi ý trong `sections/predictive-search.liquid`. Đổi class hay luật thì kiểm cả hai.

**`.search-drawer__empty { grid-template-columns: minmax(0, 1fr) }`** (2026-12-26)
- **Vấn đề.** Từ khi có gợi ý, câu "không có kết quả" nằm trong grid này. Cột ngầm `auto` không co nhỏ hơn từ dài nhất, nên một từ khóa dài viết liền đẩy cột rộng ra: đo trên trang tĩnh, nội dung rộng 960 px trong khung 335 px.
- **Giải pháp.** Khai cột rõ ràng với mức tối thiểu 0, cột luôn bằng khung. Sau sửa: từ khóa 120 ký tự không tràn ngang ở 320 và 375 (Chromium, Firefox, WebKit).
- **Được:** một khai báo, không thêm class. **Mất:** luật áp cho cả `#SearchDrawer-Empty`, nên sửa vì gợi ý vẫn phải kiểm trạng thái chưa nhập.
- **Cách khác đã cân nhắc:** chưa được ghi nhận.
**Chưa ánh xạ token (FR-SD-1, FR-SD-2):** nền thẻ #ECEBE9 → tạm `--stf-scheme-bg-secondary`; nút đóng #EDEDED; cỡ 148/200 (ghi từ PRD-09). Xem `docs/foundation-requests.md`.

## 5. JavaScript
Có. Xem [search-drawer-js.md](search-drawer-js.md) và [search-drawer-results-js.md](search-drawer-results-js.md). Section chỉ phải cung cấp: thẻ `<search-drawer>`, `data-results-src` (`asset_url` chỉ dùng được trong Liquid), `data-error-text`.

## 6. Khả năng truy cập
| Hạng mục | Kết quả (nguồn: cuối `docs/tasks/home-upgrade-10.md`) |
|---|---|
| axe | 0 vi phạm, bảng tìm ở 375 và 1440, theme dev, Chromium (10-A1) |
| Tab / Esc / focus | Tab hai chiều không bẫy; hộp giữ và trả focus; Shift+Tab trong hộp không nhảy cuộn (10-A1). Ô nhập có chữ thì Chromium, Firefox cần Esc 2 lần (lần đầu xóa chữ, hành vi gốc) |
| Chữ lớn, cửa sổ thấp | 36/36 tổ hợp ĐẠT (08-A2, trang tĩnh); phần chừa và nợ ở mục 1.8 |
| Vùng chạm | ô nhập `min-height` 44 px; Clear tối thiểu 44×44; nút đóng `min(44px, 14vw)`; tab `min(44px, 12dvh)`; link gợi ý `min-height` 44 px (đọc code) |
| Tương phản | số đo mới cho chữ tô gợi ý: chưa có ở nguồn |
| Vòng focus thẻ kết quả | **Nợ P2:** bị đè cạnh trên và dưới ([search-result-card-liquid.md](search-result-card-liquid.md) mục 4) |
| NVDA/VoiceOver, Safari thật | **CHỜ NGƯỜI** (10-A2) |

P2 cũ từ PRD-09: `overlay-dialog__body` có `tabindex=0` thành điểm dừng Tab không tên (dùng chung cart/menu).

## 7. Hiệu năng
Byte của bản PRD-37 ở mục 0. CLS: 0 lỗi ở bước gõ → tải → kết quả → đổi tab → Clear (08-P1, trang tĩnh). Lighthouse trang chủ sau PRD-37 (10-P2, cả lô, không riêng bảng tìm): mobile 85 (chưa đạt 91), desktop 97, A11y 100.

Các số dưới đây đo ở PRD-09, trên ngăn kéo bên phải cũ; **chưa đo lại** cho bảng thả từ trên.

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
| Có kết quả | cột gợi ý (nếu có) + tab + lưới + "View all" ([predictive-search-liquid.md](predictive-search-liquid.md)) |
| Không kết quả | dòng `search.no_results`; thêm tiêu đề và tối đa 4 thẻ nếu `search_empty_collection` có sản phẩm (từ fragment, [predictive-search-liquid.md](predictive-search-liquid.md) mục 1.4) |
| Lỗi mạng/500/429 | `data-error-text` vào `#SearchDrawer-Message`; kết quả cũ bị xóa, truy vấn giữ |
| Không JS | icon là link `/search`; form gửi `GET` |

## 9. Phạm vi ảnh hưởng
Chi tiết [impact-map.md](impact-map.md). Dùng: `snippets/overlay-dialog.liquid` (tham số `header`), `snippets/search-result-card.liquid`, `snippets/icon.liquid` (`search`), `sections/overlay-group.json`. Gọi bởi JS qua `sections/predictive-search.liquid`. Cần kiểm lại khi đổi: cart-drawer/menu-drawer/localization (overlay-dialog), site-header (trigger).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error (cặp `theme-check-disable` ở predictive-search còn nguyên).
2. 1440 và 375, mở bảng: rộng bằng cửa sổ, thả từ trên, focus ở `#SearchDrawer-Input`; Esc (ô trống) đóng và focus về icon.
3. Gõ "a": đúng 1 request `/search/suggest` sau khoảng 300 ms với 5 tham số; trước khi gõ 0 request. Clear hiện; bấm Clear: ô trống, focus ở ô nhập, Clear ẩn.
4. Trạng thái busy/lỗi: dải trạng thái cao 64 px (`--stf-size-64`), không đẩy kết quả.
5. Chuỗi dài 1,5× ở 320: `scrollWidth` = 320, không cuộn ngang.
6. JS tắt: icon là link; Enter ở form → `/search?q=`.
7. `#SearchDrawer-Empty` có 0 con khi 2 setting trống.
8. `node tools/qa/minify-stylesheet.cjs sections/search-drawer.liquid` → 5.696 B min (2026-12-28). Chữ 100 %: computed `scroll-padding-top` của `.overlay-dialog__body` = 68px, `scroll-padding-bottom` = 80px (cửa sổ cao ≤ 40em: 0).
9. Id trùng cùng trang: 0.
10. Có `search_empty_collection`, gõ `title:zzzzqx`: đúng 4 thẻ. Gõ một từ 120 ký tự liền không ra kết quả ở 320 và 375: vùng cuộn của bảng có `scrollWidth ≤ clientWidth`.
11. Chữ 200 %, 375: hàng tab vuốt ngang, mép phải có bóng mờ; vuốt đến cuối thì bóng mất.

## Câu hỏi mở
1. Lý do `options[prefix]=last` chưa được ghi nhận ở Biên bản: hỏi liquid-builder/lead.
2. Thứ tự `["cart-drawer", "search-drawer"]` trong group: lý do chưa ghi nhận: hỏi lead.
3. Designer xác nhận (từ PRD-09): placeholder #8D8D8D (tương phản 3,32) và giá #6F6F6E (4,22) đang thay bằng `--stf-scheme-text-secondary`; nền thẻ #ECEBE9 (FR-SD-1).
4. Đã trả lời 2026-12-26 (lead): `search_empty_collection` không thay setting nào của section, hai bên dùng cho hai trạng thái khác nhau (mục 2).
5. Trần CSS 3,2 KB min của PRD-09 còn hiệu lực không? PRD-37 đo 5.696 + 1.534 B min: hỏi lead/chủ dự án.
6. Lệch so video còn để ở vòng rà: chữ khớp tô đậm và nền xám thay vì vàng; thẻ không có badge giảm giá.

Cập nhật tài liệu này khi: đổi setting, id `SearchDrawer-*`, `data-search-clear`, wrapper stack, biến thể `drawer-top`, chiều cao hàng tab, hoặc số cột lưới.
