# Khuôn file task (task-planner chép khi tạo file mới)

## Khuôn `docs/tasks/<id>.md`
```
# <id> — kế hoạch task (PRD-xx)
Nguồn: spec, kế hoạch, ngày, người lập. Trạng thái: DỰ THẢO | ĐÃ DUYỆT.

## 0. Tóm tắt
**Đường:** nhanh | đầy đủ — lý do theo từng tiêu chí 12.2 (nhanh: nêu task gộp, lượt kiểm bị bỏ/gộp)
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP có/không vì … · (b) JS lúc tải … · (c) trạng thái xê dịch … · (d) file nạp mọi trang … → perf-auditor cấp block: có | không
| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
## 1. AC của block → AC task chứng minh
| AC block | AC task (ID) | Nhóm |
## 2. Thứ tự và phụ thuộc
## 3. Chi tiết từng task
### Task.NN — <tầng>
- **Mục tiêu** (1–2 câu) · **Agent** · **Ước tính**
- **Đầu vào** · **Làm** (≤ 5 gạch) · **KHÔNG làm** (ranh giới với task khác)
- **File được phép sửa**: đường dẫn đầy đủ, đúng thư mục theo loại (git-branch-manager stage theo danh sách này). Task.01 (hoặc `t01-02`) luôn gồm `docs/specs/<id>.md`, `docs/plans/<id>.md`, `docs/tasks/<id>.md`; KHÔNG đưa sổ làm việc (`docs/progress.md`, `docs/reports/`, `docs/perf/`)
- **LƯU Ý riêng** (điều cần tránh + vì sao + nguồn: spec §, kế hoạch §, CLAUDE.md §, mã kiến thức, tài liệu Shopify đã tra)
- **AC của task** (bảng dưới) + "**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua"
- **DoD tầng**: "theo CLAUDE.md mục 9" + số riêng của block (ngân sách)
- **Lượt kiểm chứng**: danh sách agent suy từ cột Người kiểm
- **Đầu ra bàn giao**
## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
## 5. Câu hỏi mở (đánh số, ai trả lời, mặc định; mỗi câu 1 dòng)
```
