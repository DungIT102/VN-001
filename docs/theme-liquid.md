# theme.liquid — lý do, giải pháp, ưu nhược điểm

File: `layout/theme.liquid`
Liên quan: [cart-drawer-js.md](cart-drawer-js.md) · [overlay-group-json.md](overlay-group-json.md) · [site-header-liquid.md](site-header-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [header-group-json.md](header-group-json.md) · [footer-group-json.md](footer-group-json.md) · [trust-icons-liquid.md](trust-icons-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [policy-styles-liquid.md](policy-styles-liquid.md) · [back-to-top-liquid.md](back-to-top-liquid.md) · [reveal-on-scroll-liquid.md](reveal-on-scroll-liquid.md) · [impact-map.md](impact-map.md)

Layout gốc của mọi trang. Viết tay. Tài liệu này ghi từng phần được thêm vào layout, mỗi phần một mục (1 đến 1k); phần có từ trước PRD-01 chưa được tài liệu hóa.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. Thứ tự `<head>`: `base.css` → `css-variables` → `content_for_header` (giữ nguyên, không bọc).

## 1. Thẻ script overlay-dialog
Dòng thêm (cuối `<body>`, sau `<main>`):
```liquid
<script src="{{ 'overlay-dialog.js' | asset_url }}" defer></script>
```
- **Vấn đề:** JS phải có mặt ở mọi trang có thể mở dialog; nạp ở từng block sẽ lặp.
- **Giải pháp:** một thẻ ở layout, `defer` (không chặn render; đo Lighthouse T06-P1: không chặn render, tải 1 lần).
- **Ưu:** một request, cache giữa các trang. **Nhược:** +1 request mọi trang kể cả trang không có dialog (R4 trong [impact-map.md](impact-map.md)).
- **Thời điểm thêm:** Task.03 cùng lúc tạo file JS, để thẻ không trỏ asset chưa có (Biên bản G2a).
- **Cách khác:** nạp theo block khi cần — kế hoạch §2 chọn thẻ ở layout; lý do loại phương án nạp theo block chưa được ghi nhận.

## 1b. Header group (PRD-03)
Dòng thêm (đầu `<body>`, ngay trước `<main>`):
```liquid
{% sections 'header-group' %}
```
- **Vấn đề:** thanh thông báo phải hiện đầu mọi trang, trước nội dung chính, mà không chép vào từng template.
- **Giải pháp:** một dòng ở layout, đặt trước `<main role="main" tabindex="-1">` (Biên bản PRD-03: "đầu `<body>`, trước `<main>`"). Group nằm ngoài `<main>` nên thanh không nằm trong landmark chính.
- **Ưu:** mọi template có thanh; merchant sắp xếp được. **Nhược:** R4, mọi trang; group hoặc section lỗi ảnh hưởng mọi trang. Thứ tự upload lên theme dev: xem [header-group-json.md](header-group-json.md) mục 3.
- **Cách khác:** đặt section trong từng template. Biên bản chỉ ghi quyết định dùng group; lý do loại phương án này chưa được ghi nhận.

## 1c. Skip link và `#MainContent` (PRD-04)
Hai thay đổi trong `<body>`:
```liquid
<a class="skip-link" href="#MainContent">{{ 'accessibility.skip_to_content' | t }}</a>
{% sections 'header-group' %}
<main role="main" tabindex="-1" id="MainContent">
```
(Bản hiện nay: skip link nằm trong `<nav>`, mục 1c-bis; thẻ `<main>` có thêm thuộc tính có điều kiện, mục 1k.)
- **Vấn đề:** người dùng bàn phím phải Tab qua header mỗi trang trước khi tới nội dung (WCAG 2.4.1).
- **Giải pháp:** link "Skip to content" là link đầu tiên theme in trong `<body>`, trỏ tới `id="MainContent"`; `main` đã có `tabindex="-1"` nên nhận focus được khi nhảy tới.
- **Ưu:** Tab đầu tiên là skip link (đã đo T07-A1: Tab skip → Menu → logo → Account → Search → Cart → main). **Nhược:** link chỉ hiện khi có `:focus-visible`, người dùng chuột không thấy. Kiểu `.skip-link` nằm ở `assets/base.css` (FR-SH-2 đã áp, [base-css.md](base-css.md) mục 2.4), không phụ thuộc section site-header.
- **Khóa dịch:** `accessibility.skip_to_content` = "Skip to content" ([en-default-json.md](en-default-json.md)).
- **Cách khác:** lý do chọn link đầu body thay cách khác chưa được ghi nhận (kế hoạch ghi thẳng "skip link trước `{% sections 'header-group' %}`").

### 1c-bis. Bọc skip link trong `<nav>` (FIX-09, 2026-12-06)
```liquid
<nav aria-label="{{ 'accessibility.skip_links_label' | t }}">
  <a class="skip-link" href="#MainContent">{{ 'accessibility.skip_to_content' | t }}</a>
</nav>
```
- **Vấn đề:** axe báo `region` (moderate) ở `.skip-link` trên mọi trang. Nguyên nhân: Shopify chèn banner cookie `section#shopify-pc__banner` (từ `content_for_header`, lúc runtime, curl không thấy) làm con đầu của `<body>`. Banner chứa link "Privacy Policy", nên skip link không còn đứng trước link trang đầu tiên và mất miễn trừ `isSkipLink` của axe.
- **Giải pháp:** đặt skip link trong landmark `navigation "Skip links"`, không còn phụ thuộc thứ tự chèn của banner.
- **Ưu:** sửa 3 dòng + 1 khóa locale; CSS `.skip-link` (`position: fixed`) không đổi; base.css không có luật chọn `nav`. Đã đo: axe 0 vi phạm toàn trang `/`, `/cart`, `/search?q=a` × 375/1440 khi banner hiện; Tab: 4 phần tử banner → skip link (hiện, transform none) → Enter đưa focus vào `main#MainContent` (Chromium + Firefox).
- **Nhược:** thêm một landmark `navigation` chỉ chứa skip link.
- **Cách khác đã loại:** dời skip link vào `<header>` của site-header (sửa file khác, không còn là phần tử đầu, header ẩn khi cuộn); `inert` cho banner (axe vẫn báo); gỡ banner (của Shopify); ghi ngoại lệ (trái mục tiêu axe 0).
- **Khóa dịch:** `accessibility.skip_links_label` = "Skip links".
- **Nợ kiểm:** storefront thật không qua theme dev, WebKit, NVDA/VoiceOver đọc landmark.
Liên quan: [site-header-liquid.md](site-header-liquid.md).

## 1d. Overlay group và script cart-drawer (PRD-07)
Hai dòng thêm (cuối `<body>`):
```liquid
{% sections 'overlay-group' %}
<script src="{{ 'overlay-dialog.js' | asset_url }}" defer></script>
<script src="{{ 'cart-drawer.js' | asset_url }}" defer></script>
```
`{% sections 'overlay-group' %}` nằm sau `</main>` và TRƯỚC hai thẻ script; `cart-drawer.js` đứng sau `overlay-dialog.js`.
- **Vấn đề.** Drawer giỏ cần có ở mọi trang và cần JS mở/đóng.
- **Giải pháp** (Biên bản PRD-07 §0 và G2a 2026-12-02): group riêng `overlay-group` ([overlay-group-json.md](overlay-group-json.md)); thẻ `cart-drawer.js` thêm cùng lúc file JS có thật (T03a), không ở T01 (theo quy ước ở mục 1). `defer`, không chặn render.
- **Ưu:** một thẻ nhỏ (1.933 B min), module cập nhật nạp lười ([cart-drawer-js.md](cart-drawer-js.md)). **Nhược:** +1 request JS mọi trang (R4); toàn theme 7,7 KB min (báo cáo T06, trần 16 KB).
- **Cách khác:** xem [cart-drawer-js.md](cart-drawer-js.md) mục 1.
- **Thứ tự hai script:** lý do đặt `cart-drawer.js` sau `overlay-dialog.js` chưa được ghi nhận; hai script `defer` chạy theo thứ tự trong tài liệu.

## 1e. Script search-drawer (PRD-09)
Một dòng thêm, đứng ngay sau `cart-drawer.js`:
```liquid
<script src="{{ 'search-drawer.js' | asset_url }}" defer></script>
```
- **Vấn đề.** Icon search ở header phải mở drawer bằng JS; section `search-drawer` nằm trong `overlay-group` đã render ở trên.
- **Giải pháp** (Biên bản PRD-09 T03a): file nhỏ mọi trang (1.294 B min / 637 B gzip), module kết quả nạp lười ([search-drawer-js.md](search-drawer-js.md)). Thẻ thêm cùng lúc file JS có thật (T03a).
- **Nhược:** +1 request mọi trang (R4); JS layout mọi trang 4.621 B min / 2.118 B gzip (overlay-dialog + cart-drawer + search-drawer, T03b-P1). Lighthouse mobile A/B 91 → 93, TBT 317 vs 314 ms (T06). Nợ mốc template: gộp trình mở drawer của cart và search (~1 KB).
- Lý do thứ tự đặt sau `cart-drawer.js`: chưa được ghi nhận.

## 1f. Footer group (PRD-12a)
Dòng thêm, giữa `</main>` và `{% sections 'overlay-group' %}`:
```liquid
<footer>
  {% sections 'footer-group' %}
</footer>
```
(Bản hiện nay: ngay sau footer group, vẫn trong `<footer>`, có thêm lời gọi `back-to-top` có điều kiện, mục 1j.)
- **Vấn đề.** Dải trust-icons phải hiện ở chân mọi template và nằm trong một landmark (axe `region`, mục tiêu a11y 100).
- **Giải pháp** (Biên bản PRD-12a và G2a, 2026-12-06): group `footer` ([footer-group-json.md](footer-group-json.md)); layout bọc bằng `<footer>` (landmark `contentinfo`), section không tự là `<footer>`.
- **Ưu:** mọi template có dải; một landmark cho cả footer (PRD-12b thêm `site-footer` vào cùng group). **Nhược:** R4 mọi trang; `<footer>` luôn có trong HTML kể cả khi group trống; group hoặc section lỗi ảnh hưởng mọi trang. Bẫy thứ tự upload như [header-group-json.md](header-group-json.md) mục 3.
- **Cách khác:** `<footer>` trong section: lý do loại chưa được ghi nhận.
- Chi tiết block: [trust-icons-liquid.md](trust-icons-liquid.md).

## 1g. Favicon (FIX-31, 2026-12-18)
Dòng thêm, trong `<head>`, ngay sau `<meta name="viewport">`:
```liquid
{%- if settings.favicon != blank -%}
  <link rel="icon" type="image/png" href="{{ settings.favicon | image_url: width: 32, height: 32 }}">
{%- endif -%}
```
- **Vấn đề.** Setting `favicon` (`config/settings_schema.json`) có sẵn nhưng không file nào đọc: merchant tải ảnh lên mà tab trình duyệt không đổi.
- **Giải pháp.** Thẻ `<link rel="icon">` chỉ in khi có ảnh (không ảnh thì 0 thẻ). `image_url` với `width: 32, height: 32` cho ảnh 32×32. **Không `preload`** (kế hoạch §5); CLAUDE.md giới hạn resource hint ≤ 2 mỗi template, nên preload favicon cũng tốn một suất.
- **Ưu.** 1 node trong `<head>`, 0 request chặn render. **Nhược.** R4: nằm ở layout mọi trang; `type="image/png"` cố định, chưa kiểm khi ảnh nguồn là định dạng khác. Ảnh nguồn nhỏ hơn 32 px: chưa xác minh.
- **Cách khác.** Biên bản FIX-31 không ghi phương án thay thế cho favicon. Lý do chọn 32×32 chưa được ghi nhận, cần hỏi chủ dự án.
- **Số đo (báo cáo FIX-31, T0102-N3).** Lượt L1 (có ảnh): đúng 1 `link[rel=icon]`, đứng sau meta viewport, URL có `width=32&height=32`, 0 `preload`. Lượt S0 và R (không ảnh): 0 thẻ. **CHỜ NGƯỜI:** nhìn favicon thật trên tab.

## 1h. Meta mạng xã hội (FIX-36, 2026-12-22)
Dòng thêm, trong `<head>`, ngay sau `</title>` và trước `base.css`:
```liquid
{% render 'social-meta' %}
```
- **Vấn đề.** Link chia sẻ đúng sản phẩm nhưng trang thiếu mô tả, `og:title`, `og:url`, `og:type`.
- **Giải pháp.** Một snippet gọi ở layout: [social-meta-liquid.md](social-meta-liquid.md).
- **Ưu.** Mọi trang dùng layout này có thẻ, không CSS/JS. **Nhược.** R4: thêm vài trăm byte HTML mỗi trang (ước tính ở task, chưa đo).

## 1i. Kiểu cho trang chính sách (PRD-31, 2026-12-26)
Dòng thêm, trong `<main>`, ngay trước `{{ content_for_layout }}`:
```liquid
{%- if request.page_type == 'policy' -%}{%- render 'policy-styles' -%}{%- endif -%}
```
- **Vấn đề.** Shopify tự in trang `/policies/*` và không có loại template `policy`, nên không có file section nào để gắn CSS.
- **Giải pháp.** Layout gọi một snippet chỉ chứa CSS: [policy-styles-liquid.md](policy-styles-liquid.md).
- **Ưu.** Không in thẻ HTML nào. **Nhược.** R4: CSS của snippet nằm trong bundle chung nên tới **mọi** trang (700 B min); `if` không giảm được phần này.

## 1j. Nút lên đầu trang (back-to-top, 2026-12-26)
Hai chỗ đổi, cùng điều kiện `settings.back_to_top_enable` (mặc định tắt):
```liquid
<html lang="{{ request.locale.iso_code }}"{% if settings.back_to_top_enable %} id="top"{% endif %}>
```
```liquid
{% sections 'footer-group' %}{% if settings.back_to_top_enable %}
  {% render 'back-to-top',
    scheme: settings.back_to_top_color_scheme.id,
    position: settings.back_to_top_position,
    show_after: settings.back_to_top_show_after,
    show_mobile: settings.back_to_top_show_mobile
  %}
{%- endif %}
```
- **Vấn đề.** Tám setting `back_to_top_*` có trong theme editor nhưng không có nút nào.
- **Giải pháp.** Layout giữ điều kiện và truyền setting thành tham số; HTML và CSS nằm trong [back-to-top-liquid.md](back-to-top-liquid.md). Ba setting cỡ và khoảng cách đi qua biến ở `snippets/css-variables.liquid`, nên không có trong lời gọi.
- **Vì sao `id="top"` ở `<html>`.** Link `#top` cuộn được mà không cần id, nhưng khi đó Tab có thể đi tiếp từ cuối trang. Có id thì Tab kế tiếp vào skip link. Đặt ở `<body>` đã bị loại: Firefox bỏ qua skip link.
- **Vì sao trong `<footer>`.** Đặt sau `</footer>` thì nút nằm ngoài mọi landmark, axe báo `region`. CSS của nút dựa vào quan hệ `body > footer > .sn-back-to-top`: **đừng bọc thêm thẻ hay chuyển chỗ.**
- **Vì sao `{% if %}` viết liền sau footer group.** Lý do chưa được ghi trong code; task chỉ yêu cầu khi tắt setting thì HTML giống bản trước.
- **Được.** 0 JS; tắt thì không in phần tử nào. **Mất.** R4: bật là có ở mọi trang, `body` thành `position: relative`; id `top` không dùng lại được cho phần tử khác.
- **Cách khác.** Nghe cuộn bằng JS: loại, vì thêm JS trên mọi trang.

## 1k. Section trượt vào khi cuộn (reveal-on-scroll, 2026-12-26)
Thẻ `<main>`:
```liquid
<main role="main" tabindex="-1" id="MainContent"{% if settings.animations_enable and settings.animations_reveal_on_scroll %} {% render 'reveal-on-scroll' %}{% endif %}>
```
- **Vấn đề.** Hai setting `animations_enable`, `animations_reveal_on_scroll` mặc định bật nhưng không có tác dụng.
- **Giải pháp.** Snippet in đúng một thuộc tính `data-reveal-on-scroll` vào thẻ và mang theo CSS: [reveal-on-scroll-liquid.md](reveal-on-scroll-liquid.md). Điều kiện dùng `and`: tắt một trong hai là hết hiệu ứng, thẻ `<main>` trở về như cũ. Dấu cách trước `render` nằm trong `if` cũng vì vậy.
- **Vì sao gắn ở `<main>`.** CSS chỉ chọn section là con trực tiếp của `<main>`, nên header, footer và overlay group không bị chạm.
- **Được.** Một điều kiện, 0 JS, không sửa section nào. **Mất.** R4: mặc định bật ở mọi cửa hàng; snippet chạy *bên trong* thẻ mở, **in thêm thẻ HTML là vỡ `<main>`**; tắt rồi CSS (554 B minified) vẫn có thể nằm trong bundle.
- **Cách khác.** `{% style %}` trong snippet để tắt là 0 byte: loại, vì luật tĩnh nằm sai tầng CSS.

**Trạng thái kiểm của 1j và 1k (2026-12-26):** code đã rà, đạt trên trang tĩnh ở ba trình duyệt. Trang thật, axe và Lighthouse đạt; số đo ở [back-to-top-liquid.md](back-to-top-liquid.md) và [reveal-on-scroll-liquid.md](reveal-on-scroll-liquid.md). NVDA/VoiceOver **CHƯA kiểm**.

## 1l. Phần nạp JS hoãn ở trang chủ (PRD-37 vòng 5, 2026-12-29)
Dòng thêm, cuối `<head>`, ngay sau `content_for_header` và trước `</head>`:
```liquid
{%- if template.name == 'index' and request.design_mode != true %}
  <script>{{ 'late-scripts.js' | inline_asset_content }}</script>
{%- endif %}
```
- **Vấn đề.** JS của các section trang chủ tranh tải với ảnh LCP.
- **Giải pháp.** Nhúng thẳng [late-scripts-js.md](late-scripts-js.md) vào HTML, nên không thêm request. Thẻ hoãn do [late-script-liquid.md](late-script-liquid.md) in.
- **Vì sao chỉ trang chủ, không editor.** Trang chủ là phạm vi người dùng chốt. Editor thêm, đổi section lúc đang chạy nên được giữ thẻ thường.
- **Được.** Trang khác không đổi. **Mất.** HTML trang chủ nặng thêm khoảng 15.000 byte raw (file 14.985 byte); file không được trình duyệt cache riêng; có trần 15.000 byte.
- **Bẫy.** Điều kiện ở đây phải bao trùm điều kiện hoãn của snippet, nếu không thẻ `text/late` không ai chạy.

## 2. Tự kiểm tra
0k. (hoãn JS) `/`: đúng 1 `<script>` nhúng chứa phần nạp, 0 request cho nó. `/collections/all` và theme editor: 0.
0j. (reveal-on-scroll) Hai setting bật: `#MainContent` có đúng 1 `data-reveal-on-scroll`. Tắt một trong hai: 0 thuộc tính.
0i. (back-to-top) Bật: `<html>` có `id="top"`, đúng 1 `footer > .sn-back-to-top`. Tắt: `<html>` không có `id`, 0 `.sn-back-to-top`.
0h. (PRD-31) `/policies/terms-of-service`: `.shopify-policy__container` rộng tối đa 960px, đúng 1 `h1` trong `main`.
0g. (FIX-36) Trang dùng layout: đúng 1 thẻ `og:title` và đúng 1 `og:url` trong `<head>`.
0f. (FIX-31) Có ảnh `favicon`: đúng 1 `link[rel=icon]` trong `<head>`, `href` chứa `width=32&height=32`, 0 `link[rel=preload]` cho nó. Không ảnh: 0 `link[rel=icon]`.
0e. (PRD-12a) `/`, `/cart`, `/search`: đúng 1 `<footer>` sau `</main>`, trước overlay-group, chứa 1 `.trust-icons`; overlay-group vẫn đứng sau footer.
0d. (PRD-09) Mọi trang: đúng 1 `script[src*="search-drawer.js"]` có `defer`; Network không có `search-drawer-results.js` trước khi mở drawer.
0b. (PRD-07) Mọi trang: đúng 1 `script[src*="cart-drawer.js"]` có `defer`; Network không có `cart-drawer-update.js` trước khi mở drawer; đúng 1 `#CartDrawer`.
1. Mở trang bất kỳ: có đúng 1 thẻ `script[src*="overlay-dialog.js"]` với `defer`.
2. Tab Network: 1 request tới `overlay-dialog.js`, không nằm trong danh sách chặn render.
3. `theme check --path .` → 0 error.
4. Mọi template: đúng 1 `.announcement-bar` nằm trước `<main>` (với header group mặc định).
5. Tab lần đầu (đóng banner cookie trước): focus ở `.skip-link`, Enter đưa focus vào `#MainContent`; trang có đúng 1 phần tử `id="MainContent"`.

Cập nhật tài liệu này khi: đổi vị trí/thuộc tính thẻ script, đổi vị trí `{% sections 'header-group' %}`, thêm script toàn cục khác, đổi `{% sections 'overlay-group' %}`, đổi `<footer>`/`{% sections 'footer-group' %}`, hoặc thẻ `cart-drawer.js`/`search-drawer.js`, đổi thẻ favicon (mục 1g), đổi dòng render `social-meta` (mục 1h), đổi dòng render `policy-styles` (mục 1i), đổi `id="top"` hoặc lời gọi `back-to-top` (mục 1j), hoặc đổi thuộc tính của `<main>` (mục 1k).
