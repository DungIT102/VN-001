# fr-sh — kế hoạch task (FR-SH, gắn PRD-04)
Nguồn: `docs/foundation-requests.md` (FR-SH-1/2), `docs/progress.md` dòng 23 (quyền), `docs/plans/site-header.md` (dòng 11). Ngày 2026-11-30, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh, 1 task gộp (như FIX). 12.2: (1) không JS: đạt; (2) sửa base.css nhưng là việc áp FR đã chốt, có quyền người dùng, không block mới; (3) 0 setting, 0 trạng thái mới: đạt; (4) không ảnh: đạt; (5) không dữ liệu động: đạt. Bỏ functional-qa.
**Rủi ro perf (quy tắc 4 AC):** (a) không, không ảnh · (b) không, 0 JS · (c) không, skip link dùng `transform`, `position: fixed` không chiếm chỗ · (d) CÓ, `base.css` nạp mọi trang → perf-auditor cấp block: có (chỉ AC-T01-P1, byte).
Task.02–05 N/A (0 markup mới, skip link đã ở `layout/theme.liquid:16`; 0 JS, trạng thái, chuỗi). Task.06/07 N/A.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 | có | css-builder | `assets/base.css` (chủ dự án, quyền tạm), `sections/site-header.liquid` (PRD-04) | 0,5–1 h + đo | nhánh `docs/PRD-04-site-header` @e4e2204 (dev chưa chứa PRD-04) | `feat/FR-SH-foundation-t01`, xếp chồng lên `docs/PRD-04-site-header` |
Ước tính ban đầu, chưa hiệu chỉnh.

## 1. Yêu cầu → AC task
FR-SH-1 → T01-N1, R1, R2 · FR-SH-2 → T01-N2, A1 · không đổi hiển thị + byte → T01-N1, P1.

## 2. Thứ tự và phụ thuộc
Một task, xếp chồng lên nhánh PRD-04 chưa merge `dev`. Sau task: doc-writer (C2) cập nhật `docs/base-css.md`, `docs/site-header-liquid.md`, `docs/impact-map.md`.

## 3. Chi tiết từng task
### Task.01 — áp FR-SH-1/2 vào base.css, gỡ phần tạm (tầng 1 + 4)
- **Mục tiêu:** chuyển z-index, wrapper header, skip link từ tầng 4 sang nhà đúng (tầng 1), hiển thị không đổi. **Agent:** css-builder. **Ước tính:** 0,5–1 h.
- **Đầu vào:** CSS dán của FR-SH-1/2; `site-header.liquid` dòng 82–86 và 97–110.
- **Làm:** base.css: thêm `--stf-z-header: 100; --stf-z-dropdown: 200; --stf-z-overlay: 300; --stf-z-skip: 400;` vào `:root` mục 5 (token toàn cục) · thêm `.shopify-section:has(> site-header)` (relative + z-index) và `.skip-link` + `.skip-link:focus-visible` cạnh `.visually-hidden` (dòng ~478) · site-header.liquid: xóa 2 khối có chú thích `MOVE→base.css FR-SH-1/2` (kèm chú thích); giữ `.shopify-section:has(> site-header[data-sticky])` và `:root:has(...)` · ghi "ĐÃ ÁP (FR-SH t01)" vào FR-SH-1/2 trong `docs/foundation-requests.md`.
- **KHÔNG làm:** đổi gì khác trong site-header.liquid; FR-SH-3; sửa `layout/theme.liquid`, token-map.csv; cắt bớt base.css; sửa impact-map/tài liệu.
- **File được phép sửa:** `assets/base.css`, `sections/site-header.liquid`, `docs/foundation-requests.md`, `docs/tasks/fr-sh.md`.
- **LƯU Ý riêng:**
  1. Fallback `var(--stf-z-header, 100)` bỏ được: token ở `:root` base.css nạp mọi trang; luật dùng `--stf-z-skip` chuyển hẳn sang base.css.
  2. Luật sticky ở bundle (đặc hiệu cao hơn nhờ `[data-sticky]`) vẫn thắng `position: relative` của base.css; xác nhận `position` vẫn `sticky` khi bật sticky.
  3. 4 tên `--stf-z-*` CHƯA có trong `docs/design-system/token-map.csv` (Grep 2026-11-30: không thấy `--stf-z-` ngoài chính các file này) → ghi "chưa ánh xạ", không tự sửa CSV (CLAUDE §4).
  4. Skip link phải có style ở trang KHÔNG có site-header (trước đây style chỉ trong bundle site-header): kiểm trên fixture không header, không chỉ trên `/` (CLAUDE §2: markup ở `layout/theme.liquid:16`).
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Wrapper header: computed `z-index` 100 và `position` (relative, hoặc sticky khi bật sticky) giống hệt trước, ở `/` 1440 và 375 | Playwright `tools/qa/preview.cjs`, so trước (nhánh PRD-04) / sau; chênh 0 | code-reviewer | JSON trước/sau | FR-SH-1, không đổi hiển thị |
| AC-T01-N2 | N | Skip link: khi chưa focus `transform` = translateY(-100%) (ngoài khung nhìn); khi `:focus-visible` `transform` none, `z-index` 400 và bbox đè lên header; chạy trên `/` VÀ trên fixture/trang không có site-header, 1440 và 375 | Playwright: đọc computed + `getBoundingClientRect` trước/sau Tab | a11y-auditor | JSON + ảnh 4 ca | FR-SH-2 |
| AC-T01-P1 | P | Báo số byte base.css minified (esbuild) trước/sau và bundle `{% stylesheet %}` site-header trước/sau; tổng (base + site-header) tăng ≤ 71 B (đã chốt sau lần đo đầu: base 14.587 → 15.002, bundle 3.199 → 2.855); base.css 15.002 B ≈ mục tiêu mềm 15 KB, chỉ BÁO, không cắt | esbuild minify (`tools/`), `minify-stylesheet.cjs` cho bundle; trần ước tính, chốt sau lần đo đầu | perf-auditor | bảng 4 số | CLAUDE §3 tầng 1, §14 |
| AC-T01-A1 | A | Tab đầu tiên ở `/` focus vào `.skip-link`, viền focus thấy rõ; tương phản chữ/nền skip link ≥ 4.5:1 ở scheme mặc định (nêu số); không cuộn ngang ở 320 px | axe + Tab order script; công thức WCAG từ `--stf-scheme-text`/`--stf-scheme-bg` đã resolve; `scrollWidth ≤ innerWidth` ở 320 | a11y-auditor | số tương phản, ảnh focus, log | WCAG 1.4.3, 2.4.7, 1.4.10 |
| AC-T01-R1 | R | Diff chỉ 4 file danh sách; 0 luật lặp giữa base.css và site-header (Grep `.skip-link`, `z-index: var(--stf-z-`, `.shopify-section:has(> site-header)` mỗi cái đúng 1 nơi cho luật `position`/`z-index`; riêng selector `.shopify-section:has(> site-header)` được phép xuất hiện lồng trong `body:has(...)` ở site-header.liquid khi chỉ đặt thuộc tính KHÁC (margin-bottom trạng thái trong suốt), không lặp `position`/`z-index`; không còn `MOVE→base.css FR-SH`); 0 khai báo lặp base.css mục 7 Reset/8 Kiểu chữ hoặc snippet tầng 3 | `git diff --stat`, Grep, bảng đối chiếu khai báo với dòng base.css | code-reviewer | diff stat + bảng | CLAUDE §3 |
| AC-T01-R2 | R | `shopify theme check --path .` 0 error; warning `ValidScopedCSSClass` ở `layout/theme.liquid:16` biến mất; theme dev upload OK (base.css + site-header.liquid HTTP 200/302, không "Failed" trong log) | log theme check, đuôi log theme dev | code-reviewer | log | DoD, CLAUDE §13 |

  **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; ngân sách riêng: tổng tăng ≤ 71 B (AC-T01-P1); `validate_theme` sạch hoặc nợ kiểm (§13).
- **Lượt kiểm chứng:** code-reviewer, a11y-auditor, perf-auditor (song song, một lượt).
- **Đầu ra bàn giao:** 4 tên `--stf-z-*` + file:dòng; byte base.css min trước/sau (mốc so cho block sau); danh sách luật đã chuyển cho doc-writer C2.

## 4. Rủi ro
- base.css đã vượt 15 KB mềm: chỉ báo số, mặc định không cắt.
- AC-T01-N1 trượt do cascade relative/sticky: sửa trong task, không `!important`.

## 5. Câu hỏi mở
1. 4 token `--stf-z-*` chưa có trong `token-map.csv`: chủ dự án thêm; mặc định ghi "chưa ánh xạ", không chặn task.
2. `--stf-z-dropdown`/`--stf-z-overlay` chưa ai dùng (mega menu PRD-05, drawer): thêm ngay theo FR-SH-1 (mặc định) hay đợi block dùng? Chủ dự án.

## Lịch sử thay đổi
- 2026-11-30: lập (task-planner).
- 2026-11-30: AC-T01-P1 trần tổng đổi ≤ +50 B → ≤ +71 B (người dùng "ok" sau lần đo đầu: base 14.587 → 15.002, bundle 3.199 → 2.855; giữ đủ 4 token `--stf-z-*` theo FR-SH-1, dropdown/overlay để sẵn cho PRD-05/drawer); base.css 15.002 B ≈ mục tiêu mềm 15 KB, chỉ báo. DoD tầng đổi theo.
- 2026-11-30: AC-T01-R1 làm rõ "mỗi luật đúng một nơi": `.shopify-section:has(> site-header)` được lồng trong `body:has(...)` ở site-header.liquid khi chỉ đặt thuộc tính khác (margin-bottom trạng thái trong suốt), không lặp `position`/`z-index`.
