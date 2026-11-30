# theme.liquid — lý do, giải pháp, ưu nhược điểm

File: `layout/theme.liquid`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [header-group-json.md](header-group-json.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [impact-map.md](impact-map.md)

Layout gốc của mọi trang. Viết tay. Tài liệu này mới chỉ ghi phần PRD-01 (script overlay-dialog) PRD-03 (header group) và PRD-04 (skip link, `#MainContent`) thêm vào; phần còn lại của layout chưa được tài liệu hóa.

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
- **Vấn đề:** người dùng bàn phím phải Tab qua header mỗi trang trước khi tới nội dung (WCAG 2.4.1).
- **Giải pháp:** link "Skip to content" là phần tử đầu của `<body>`, trỏ tới `id="MainContent"`; `main` đã có `tabindex="-1"` nên nhận focus được khi nhảy tới.
- **Ưu:** Tab đầu tiên là skip link (đã đo T07-A1: Tab skip → Menu → logo → Account → Search → Cart → main). **Nhược:** class `skip-link` **không có style ở base.css**: luật nằm trong `{% stylesheet %}` của `sections/site-header.liquid` (tạm, `MOVE→base.css FR-SH-2`). Trang không có section site-header (gỡ khỏi group) thì skip link hiện chữ thô không ẩn. `theme check` cảnh báo `ValidScopedCSSClass` cho `skip-link` ở file này (đã biết, chờ FR-SH-1/2).
- **Khóa dịch:** `accessibility.skip_to_content` = "Skip to content" ([en-default-json.md](en-default-json.md)).
- **Cách khác:** lý do chọn link đầu body thay cách khác chưa được ghi nhận (kế hoạch ghi thẳng "skip link trước `{% sections 'header-group' %}`").
Liên quan: [site-header-liquid.md](site-header-liquid.md).

## 2. Tự kiểm tra
1. Mở trang bất kỳ: có đúng 1 thẻ `script[src*="overlay-dialog.js"]` với `defer`.
2. Tab Network: 1 request tới `overlay-dialog.js`, không nằm trong danh sách chặn render.
3. `theme check --path .` → 0 error.
4. Mọi template: đúng 1 `.announcement-bar` nằm trước `<main>` (với header group mặc định).
5. Tab lần đầu (đóng banner cookie trước): focus ở `.skip-link`, Enter đưa focus vào `#MainContent`; trang có đúng 1 phần tử `id="MainContent"`.

Cập nhật tài liệu này khi: đổi vị trí/thuộc tính thẻ script, đổi vị trí `{% sections 'header-group' %}`, thêm script toàn cục khác, hoặc FR-SH-2 được áp (skip link chuyển sang base.css).
