# PRD-29 Mô hình 3D và video trong khung ảnh sản phẩm (F10)

## 0. Biên bản chốt
- 2026-12-25, người dùng: "ok" cho F10 sau F06, F07; hỏi mô hình 3D là gì, lead giải thích (chỉ tải khi bấm), người dùng "ok"; sau đó "Hãy làm tất cả phần việc còn lại". Lead tự chọn cách làm dưới đây, báo lại, đổi được.
- Theme Store: bắt buộc (rich media ở trang sản phẩm và xem nhanh; `docs/reports/theme-store-audit-20261223.md` F10). Tài liệu shopify.dev (Support product media, Product media UX) đọc 2026-12-25: cần biểu tượng 3D trên ảnh nhỏ và trên khung lớn, nút "View in your space" nằm DƯỚI khung, chỉ hiện ở thiết bị hỗ trợ, luôn thấy khi sản phẩm có mô hình.

| Cách | Được | Mất |
|-|-|-|
| **A. Ảnh bìa + nút "View in 3D"; bấm mới đưa `model_viewer_tag` vào trang và nạp trình xem của Shopify (chọn)** | Tải trang không chậm thêm; vuốt đổi ảnh vẫn chạy khi chưa mở | Thêm một lần bấm, một file JS nhỏ |
| B. In thẳng `model_viewer_tag` | Không JS của theme | Trình xem nặng tải cùng trang; vuốt trên mô hình xoay thay vì đổi ảnh |
| C. Mở mô hình trong hộp thoại riêng | Tách khỏi vuốt | Thêm một lớp giao diện, lệch thói quen của Shopify |

Đổi ý nếu: bản thử cho thấy Shopify tự chèn script trình xem vào `<head>` chỉ vì filter có chạy, kể cả khi thẻ nằm trong `<template>`: khi đó dựng thẻ qua Section Rendering API lúc bấm.

**Tách snippet:** nhánh video, video ngoài, 3D gom vào `snippets/product-model.liquid` (chỉ 3D) và giữ video như hiện có; xem nhanh gọi lại đúng snippet đó.

## 1. AC của block
- N1 Trang sản phẩm có mô hình: ảnh bìa, nút "View in 3D"; bấm thì mô hình thay ảnh bìa, xoay và phóng to được; đổi sang ảnh khác rồi quay lại vẫn dùng được; nhiều mô hình chạy riêng.
- N2 Xem nhanh: hiện đủ ảnh, video, YouTube/Vimeo, 3D theo đúng thứ tự; đóng hộp thoại thì video dừng.
- N3 Nút "View in your space": dưới khung, chỉ hiện khi thiết bị hỗ trợ, mở mô hình đang xem hoặc mô hình đầu tiên.
- N4 JS tắt, trình xem không tải được: ảnh bìa vẫn thấy, nút không hiện hoặc báo lỗi đọc được.
- N5 Sản phẩm không có mô hình: HTML và số request không đổi.
- A1 Nút có tên gồm tên mô hình; bấm xong focus vào mô hình; mũi tên của mô hình không làm đổi slide; Tab ra được; axe 0; biểu tượng 3D trên ảnh nhỏ có tên đọc được.
- P1 Chưa bấm: 0 byte trình xem, 0 request `.glb`; LCP không tăng quá nhiễu; đổi ảnh bìa sang mô hình CLS 0.
- R1 theme check, validate_theme sạch; hồi quy khung ảnh, phóng to, chọn màu, xem nhanh.

## 2. File (task-planner rà lại)
`snippets/product-model.liquid`, `assets/product-model.js` (mới); `blocks/_product-media.liquid`, `sections/quick-view.liquid`, `snippets/icon.liquid` (biểu tượng 3D), `snippets/carousel.liquid` (biểu tượng trên ảnh nhỏ, nếu chưa có), `locales/en.default.json`.

## 3. Thứ tự
Bản thử: `model_viewer_tag` trong `<template>` có làm Shopify tự chèn script không → T01-02 khung, giao diện → T03-04 hành vi, xem nhanh. Bản thử và phần thử thật cần MỘT sản phẩm có file `.glb` trên store dev (chờ người dùng cho file hoặc đồng ý file mẫu).
