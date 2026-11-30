# fr-ab-colors — kế hoạch task (FR-AB-1, FR-AB-2)
Nguồn: `docs/foundation-requests.md`, quyền người dùng 2026-11-30 (`docs/progress.md`), mẫu `fr-tokens.md`. 2026-11-30, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh, MỘT task `t01`. 12.2: (1) không JS đạt · (2) sửa file dùng chung KHÔNG đạt về chữ, nhưng chỉ dữ liệu + 1 custom property theo quyền đã cấp: lead duyệt ngoại lệ · (3) 0 setting/trạng thái mới đạt · (4) không ảnh đạt · (5) không dữ liệu động đạt.
**Rủi ro perf:** (a) không · (b) không · (c) không · (d) CÓ: base.css, css-variables lặp scheme (+2 scheme ≈ +29 biến × 2 trong `<head>`) → perf-auditor cấp block: không; code-reviewer đo byte.
Task.02–07 N/A (không JS, trạng thái, chuỗi mới); đo ở mốc template.

| Task | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|
| t01 | liquid-builder + css-builder (song song) | §3 | 1–2 h | xếp chồng `docs/PRD-03-announcement-bar` @54ce271 | `feat/FR-AB-colors-t01` |
Ước tính ban đầu, chưa hiệu chỉnh. Sau t01: doc-writer: `settings-data-json`, `base-css`, `impact-map`, `header-group-json`. FR-AB-1 → N1, N2, A1, R1 · FR-AB-2 → N3, P1, R2.

## 3. Task.t01 (tầng 1 + settings)
- **Làm:** (liquid-builder) `config/settings_data.json`: thêm `scheme-3` (bg `#785c43`) và `scheme-4` (bg `#352323`), text/accent `#ffffff`, vào `current` VÀ mọi preset (khối scheme-1/2 ở dòng 24, 95, 165, 235, 305); 26 trường còn lại chép từ scheme-2 đúng thứ tự; `sections/header-group.json`: `color_scheme` announcement-bar = `scheme-3`. (css-builder) `assets/base.css`: `--stf-color-divider: #ebebeb;` ở mục token màu (đọc file, ghi mục); `sections/announcement-bar.liquid` `{% stylesheet %}`: `border-top` của `.announcement-bar__list-item + .announcement-bar__list-item` → `var(--stf-color-divider)`, bỏ chú thích `MOVE→ FR-AB-2`; `docs/foundation-requests.md`: FR-AB-1/2 ĐÃ ÁP (2026-11-30, nhánh trên), FR-AB-3 giữ chờ.
- **KHÔNG làm:** sửa `settings_schema.json`, `theme-settings.csv`, `css-variables.liquid`; đổi scheme-1/2; FR-AB-3.
- **File được phép sửa:** `config/settings_data.json`, `sections/header-group.json`, `assets/base.css`, `sections/announcement-bar.liquid`, `docs/foundation-requests.md`, `docs/tasks/fr-ab-colors.md`.
- **LƯU Ý:** (1) sót một trong 5 khối thì preset đó mất scheme mới → R1 đếm từng khối. (2) `color_scheme_group` tự nhận scheme mới: liquid-builder xác minh qua tài liệu Shopify (chưa tra); sai thì báo lead. (3) Hex từ ảnh, designer chưa xác nhận (spec Q8): đổi sau phải sửa 10 chỗ.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Thanh trang chủ computed nền rgb(120,92,67), chữ rgb(255,255,255); thanh carousel fixture đặt scheme-4 nền rgb(53,35,35) | Playwright `tools/qa/preview.cjs`, 1440 + 375, so `Sources/Announcement bar-01..03.png`; lệch màu 0 | design-fidelity-qa | computed + ảnh | FR-AB-1 |
| AC-T01-N2 | N | scheme-3/4 có trong picker; settings_data upload được | `shopify theme dev` upload OK, preview 200; editor thật CHỜ NGƯỜI | design-fidelity-qa (HTTP); người dùng (editor) | log, ảnh | FR-AB-1 |
| AC-T01-N3 | N | Kẻ modal `border-top-color` rgb(235,235,235) ở mục 2+, mục 1 không kẻ | Playwright mở modal, đọc computed | design-fidelity-qa | JSON | FR-AB-2 |
| AC-T01-A1 | A | Chữ/link/icon ≥ 4,5:1; focus ring, UI ≥ 3:1 trên scheme-3 và 4 (1.4.3, 1.4.11, 2.4.7) | công thức WCAG nêu số (spec §10: 6,16 và 14,83) + đo ring bằng pixel | a11y-auditor | bảng số | FR-AB-1 |
| AC-T01-P1 | P | base.css tăng ≤ 40 B min; CSS section không tăng; inline css-variables home trước/sau báo số | esbuild min + `curl` home; > 15 KB min chỉ BÁO | code-reviewer | bảng byte | FR-AB-2 |
| AC-T01-R1 | R | File đổi ⊆ danh sách; mỗi scheme mới đủ 26 trường ở cả 5 khối; JSON hợp lệ; `theme check --path .` 0 error; `validate_theme` sạch | `git diff --stat`, script đếm khóa, log | code-reviewer | log | DoD |
| AC-T01-R2 | R | 0 khai báo lặp base.css/snippet tầng 3; 0 hard-code màu và 0 `MOVE→ FR-AB-2` trong `announcement-bar.liquid` | Grep + bảng đối chiếu | code-reviewer | log | CLAUDE §3, §6 |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng (N2 editor CHỜ NGƯỜI), DoD tầng (CLAUDE.md mục 9) đạt, cổng lead qua.
- **Lượt kiểm chứng:** code-reviewer, design-fidelity-qa, a11y-auditor (song song).
- **Bàn giao:** `scheme-3`/`scheme-4`, `--stf-color-divider` (file:dòng), byte trước/sau.

## 4. Rủi ro
Hex chưa xác nhận (mặc định dùng hex ảnh).

## 5. Câu hỏi mở
1. Chủ dự án thêm scheme-3/4 vào `theme-settings.csv`; không chặn task.
2. Designer xác nhận hex (spec Q8); mặc định hex ảnh.

## Lịch sử thay đổi
- 2026-11-30: lập (task-planner).
