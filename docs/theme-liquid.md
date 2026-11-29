# theme.liquid — lý do, giải pháp, ưu nhược điểm

File: `layout/theme.liquid`
Liên quan: [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [impact-map.md](impact-map.md)

Layout gốc của mọi trang. Viết tay. Tài liệu này mới chỉ ghi phần PRD-01 thêm vào; phần còn lại của layout chưa được tài liệu hóa.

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

## 2. Tự kiểm tra
1. Mở trang bất kỳ: có đúng 1 thẻ `script[src*="overlay-dialog.js"]` với `defer`.
2. Tab Network: 1 request tới `overlay-dialog.js`, không nằm trong danh sách chặn render.
3. `theme check --path .` → 0 error.

Cập nhật tài liệu này khi: đổi vị trí/thuộc tính thẻ script, hoặc thêm script toàn cục khác.
