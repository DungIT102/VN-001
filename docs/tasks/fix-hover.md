# fix-hover — kế hoạch task (PRD-04)
Nguồn: dòng Biên bản FIX-HOVER cuối §0 `docs/plans/site-header.md`; dòng tương ứng `docs/plans/menu-drawer.md` §0; quyết định của lead. Ngày 2026-12-01, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh (một task gộp, CHỈ sửa `{% stylesheet %}`). (1) không JS; (2) không sửa file dùng chung, chỉ sửa chính `sections/site-header.liquid`, không đổi schema; (3) 0 setting mới, 0 trạng thái mới; (4) không đổi ảnh LCP; (5) không nạp dữ liệu động. Chỉ kiểm bằng code-reviewer + design-fidelity-qa + a11y-auditor, một lượt.
**Rủi ro perf:** (a) ảnh LCP: không đổi markup/ảnh · (b) JS lúc tải: không · (c) xê dịch: có tiềm ẩn do viền hover, chặn bằng AC-T01-P2 (đo rect, không cần perf-auditor) · (d) file nạp mọi trang: không, tầng 4 của riêng section → perf-auditor cấp block: không.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| T01 | CSS hover; Task.02–07 N/A (không JS, chuỗi, markup) | css-builder | `sections/site-header.liquid` (stylesheet) | 1–2 giờ, ước tính ban đầu, chưa hiệu chỉnh | nhánh `docs/PRD-05-menu-drawer` @2916086 (dev chưa có PRD-05) | `fix/FIX-HOVER-site-header-hover-t01` |

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| Quyết định FIX-HOVER: hover không giảm tương phản (1.4.3), chỉ báo gạch dưới | N1, N2, A1, A2 | N, A |
| Không xê dịch bố cục (CLS 0), giữ ngân sách | P1, P2 | P |
| Đúng tầng, không phá nền | R1–R3 | R |

## 2. Thứ tự và phụ thuộc
Một task. Xếp chồng lên `docs/PRD-05-menu-drawer` (chưa merge `dev`): git-branch-manager tạo nhánh từ đó. Không foundation request chặn (token `--stf-size-4`, `--stf-border-thin` đã có theo kế hoạch; css-builder Grep xác nhận trong `css-variables`/`token-map.csv`, thiếu thì ghi `docs/foundation-requests.md`).

## 3. Chi tiết
### Task.01 — Style hover (gộp)
- **Mục tiêu:** bỏ `opacity` hover; phần tử có chữ gạch chân, phần tử không chữ gạch dưới bằng viền, giữ nguyên màu.
- **Agent:** css-builder. **Ước tính:** 1–2 giờ.
- **Đầu vào:** luật hiện tại `site-header.liquid:265-270` (`.site-header__menu:hover, .site-header__icon:hover { opacity }`); cách drawer làm: `snippets/menu-drawer.liquid:141,178-183`.
- **Làm:**
  - Trong `@media (hover: hover)`: `.site-header__menu:hover .site-header__menu-label` → `text-decoration: underline; text-underline-offset: var(--stf-size-4)`; không opacity, không đổi màu.
  - Icon `.site-header__icon` (account/search/cart): khai sẵn `border-block-end: var(--stf-border-thin) solid transparent` ở luật thường; hover đổi `border-block-end-color: currentcolor`. Nếu box đổi 1px thì chọn phương án tương đương không đổi box (ghi lý do trong chú thích).
  - Trạng thái trong suốt/đặc: dùng `currentcolor` nên theo `--stf-scheme-text`, không thêm luật riêng.
- **KHÔNG làm:** đổi markup, schema, locale, JS; sửa `base.css`, `menu-drawer`; đổi focus ring; thêm hover cho phần tử khác.
- **File được phép sửa:** `sections/site-header.liquid`, `docs/plans/site-header.md` (dòng Biên bản), `docs/tasks/fix-hover.md`. Không đưa `docs/plans/menu-drawer.md` nếu không đổi trong nhánh này; `docs/site-header-liquid.md` do doc-writer cập nhật sau (mục "Hover" dòng 143 đang ghi "chưa làm").
- **LƯU Ý:**
  1. Viền `transparent` trong forced-colors có thể bị ép thành `CanvasText` và hiện thường trực: phải đo ở chế độ này, không suy đoán (rủi ro riêng của phương án viền). Phương án thay `box-shadow` không dùng vì bị ẩn ở forced-colors.
  2. `.site-header__icon` có `min-height: var(--stf-size-44)`: kiểm `box-sizing` (base.css) để viền không làm cao 45px; icon căn giữa không lệch quá 0,5px.
  3. Offset phải cố định `var(--stf-size-4)`, không `em` (nguồn: `menu-drawer.liquid:141`, em không vẽ ở forced-colors trên chữ lớn).
  4. Trạng thái trong suốt: `--stf-scheme-text` bị gán lại ở `:not([data-solid])`; chỉ dùng `currentcolor`, không hard-code màu.
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Hover "Menu": gạch chân, `opacity` computed = 1, màu computed bằng lúc thường | `/` 1440, `?view=qa-site-header`, scheme đặc và trong suốt; `getComputedStyle` trước/sau hover | design-fidelity-qa | bảng computed, ảnh | quyết định FIX-HOVER |
| AC-T01-N2 | N | Hover icon account/search/cart: viền dưới 1px `currentcolor` hiện, opacity = 1; không hover thì viền không thấy (alpha 0) | như N1, computed `border-block-end-*` + ảnh crop | design-fidelity-qa | bảng, ảnh | quyết định FIX-HOVER |
| AC-T01-P1 | P | Byte `{% stylesheet %}` sau ≤ trước + 0,4 KB (trần ước tính theo CLAUDE §14, chốt sau lần đo đầu; trước: 4600 B) | `wc -c` đoạn stylesheet trước/sau | code-reviewer | hai số byte | DoD tầng, CLAUDE §14 |
| AC-T01-P2 | P | Rect (width/height) của menu, icon, logo trước và sau hover lệch 0px | Playwright `getBoundingClientRect` 1440 và 390, cả hai scheme; hoặc `tools/qa/cls.cjs` = 0 khi hover | code-reviewer | log đo | CLS ≤ 0.1, mục 1 |
| AC-T01-A1 | A | Hover không làm giảm tương phản: chữ "Menu" ≥ 4,5:1, icon ≥ 3:1 (1.4.3, 1.4.11), đo cả scheme đặc và trong suốt | công thức WCAG, nêu số cặp màu; nêu số cũ 3,54:1 để so | a11y-auditor | bảng tỉ lệ | quyết định FIX-HOVER |
| AC-T01-A2 | A | `forced-colors: active`: chỉ báo hover thấy được (gạch chân/viền hiện), và lúc không hover icon không có viền thường trực; focus ring giữ nguyên (2.4.7) | Playwright `forcedColors: 'active'`, ảnh hover/không hover; Tab so ring trước/sau | a11y-auditor | ảnh, log | 1.4.11, 2.4.7 |
| AC-T01-R1 | R | 0 `!important`, 0 giá trị thô (màu, cỡ, thời lượng), 0 khai báo lặp luật tầng thấp (`base.css` mục 7–8, menu-drawer) trừ có chú thích | Grep diff + bảng đối chiếu với dòng base.css | code-reviewer | bảng | CLAUDE §3, §6 |
| AC-T01-R2 | R | Diff chỉ nằm trong `{% stylesheet %}` của `sections/site-header.liquid` (+ file docs trong danh sách); `shopify theme check --path .` 0 error | `git diff --stat`, lệnh theme check | code-reviewer | log | file được phép sửa |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; ngân sách riêng: P1.
- **Lượt kiểm chứng:** một lượt song song: code-reviewer, design-fidelity-qa, a11y-auditor (functional-qa bỏ: không hành vi).
- **Đầu ra bàn giao:** hook hover không đổi class/`data-*`; doc-writer cập nhật `docs/site-header-liquid.md` (dòng 143) ở nhánh tài liệu.

## 4. Rủi ro và điểm cần người quyết
- Viền transparent hiện ở forced-colors (LƯU Ý 1): mặc định phương án viền, nếu AC-A2 trượt thì đổi sang `text-decoration` trên một span ẩn hoặc `outline` offset, trở lại lead.
- Lệch spec–mã: logo hiện KHÔNG có luật hover (chỉ menu và icon); lead yêu cầu xử lý logo (xem câu 1).

## 5. Câu hỏi mở
1. Logo hiện chưa có hover nào; thêm chỉ báo hover cho logo (chữ: gạch chân, ảnh: viền) hay giữ không hover? Lead trả lời; mặc định: làm đúng danh sách lead (có thêm), nêu trong báo cáo.
2. `--stf-border-thin` và `--stf-size-4` đã có trong token? css-builder Grep `token-map.csv`; thiếu thì dừng, ghi foundation request.

## Lịch sử thay đổi
- 2026-12-01 (lead): câu 1 = KHÔNG thêm hover cho logo (logo không có hover, spec ghi hover KHÔNG có trong thiết kế); bỏ logo khỏi "Làm" và AC-T01-N1/N2. Câu 2 = token `--stf-border-thin` (1px) và `--stf-size-4` đã xác minh có trong `token-map.csv`.
