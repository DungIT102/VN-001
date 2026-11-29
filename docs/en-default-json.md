# en.default.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.json`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [impact-map.md](impact-map.md)

Chuỗi giao diện khách, ngôn ngữ mặc định. Viết tay. Tài liệu này mới ghi phần PRD-01 thêm; các khóa khác chưa được tài liệu hóa.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Các locale ngôn ngữ khác (nếu có) cần khóa cùng cấu trúc: chưa xác minh có file nào; Grep `locales/` trước khi kết luận.

## 1. Khóa PRD-01 thêm
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `accessibility.close` | `Close` | `aria-label` nút đóng trong `snippets/overlay-dialog.liquid` |
Nằm cạnh `accessibility.opens_new_window` và `accessibility.label_opens_new_window`.

**Bẫy:** khóa nay dùng chung; đổi nghĩa là đổi tên truy cập mọi nút đóng dùng khóa này. Đổi tên khóa: snippet không báo lỗi, chỉ hiện chuỗi thiếu dịch.

## 2. Tự kiểm tra
1. Nút đóng trong fixture có `aria-label="Close"`.
2. `theme check --path .` không báo `TranslationKeyExists` cho khóa này.

Cập nhật tài liệu này khi: thêm ngôn ngữ, đổi khóa `accessibility.close`.
