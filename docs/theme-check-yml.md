# .theme-check.yml — lý do, giải pháp

File: `.theme-check.yml`
Liên quan: `docs/plans/overlay-dialog.md`

Cấu hình `shopify theme check`. Viết tay.

## 0. Nội dung
```yaml
ignore:
  - Sources/**
  - tools/**
  - docs/**
```
- **Vấn đề:** `Sources/` (ảnh/tài liệu thiết kế), `tools/` (script QA) và `docs/` không phải file theme; quét chúng gây nhiễu hoặc lỗi giả.
- **Giải pháp:** bỏ qua ba thư mục. Chú thích trong file: "Bỏ qua thư mục tài liệu tham khảo thiết kế (không phải file theme)".
- **Nhược:** file Liquid đặt nhầm vào ba thư mục này sẽ không được kiểm. Quy tắc thư mục của dự án cấm file `.liquid` ngoài các thư mục theme nên rủi ro thấp.
- Thêm ở commit `70e88b6` (PRD-01).

## 1. Tự kiểm tra
1. `shopify theme check --path .` chạy xong, không liệt kê file trong `Sources/`, `tools/`, `docs/`.
2. Báo cáo PRD-01: 22 files, 0 offense.

Cập nhật tài liệu này khi: thêm thư mục không-phải-theme mới hoặc đổi luật kiểm.
