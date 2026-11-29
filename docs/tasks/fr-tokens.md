# fr-tokens — kế hoạch task (FR-TOKENS)
Nguồn: `docs/foundation-requests.md` (FR-OD-1, 2, 4, 5; FR-CAR-1, 2), quyết định người dùng 2026-11-29 (`docs/progress.md` "Quyền đã cấp" + dòng 32–36). Không có spec/kế hoạch riêng: đây là áp đề xuất nền tảng, không phải block mới. Ngày 2026-11-29, task-planner. Trạng thái: ĐÃ DUYỆT (G2a, lead + người dùng "ok" 2026-11-29: dùng progress.md làm Biên bản; Q1 mục 5; Q2 giữ `--stf-size-600` + ghi chú; Q3 ghi "chưa ánh xạ").

## 0. Tóm tắt
**Đường:** đầy đủ, rút gọn còn 2 task theo yêu cầu lead. Lý do 12.2: (1) không JS: đạt; (2) KHÔNG đạt: sửa `assets/base.css` + `snippets/css-variables.liquid` (nạp mọi trang) và 2 snippet dùng chung; (3) 0 setting mới, 0 trạng thái mới: đạt; (4) không ảnh: đạt; (5) không dữ liệu động: đạt. Vì (2) → đầy đủ.
**Rủi ro perf (quy tắc 4 AC):** (a) không, không có ảnh · (b) không, không JS · (c) không, chỉ đổi nguồn giá trị, không đổi trạng thái · (d) CÓ, base.css và css-variables nạp mọi trang → perf-auditor cấp block: có (chỉ AC-T01-P1, byte).
Task.03 N/A (không JS) · Task.04 N/A (không trạng thái mới; FR-OD-5 chỉ đổi giá trị biến) · Task.05 N/A (0 chuỗi) · Task.06/07 cấp block N/A: perf duy nhất là byte (AC-T01-P1), a11y duy nhất là tương phản chấm (AC-T02-A1); Lighthouse/axe đo ở mốc template.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến (xếp chồng từ `dev`) |
|---|---|---|---|---|---|---|
| 01 tokens | có | css-builder | base.css, css-variables (chủ dự án; quyền tạm cho 6 FR) | 0,5–1 h | không | `feat/FR-TOKENS-tokens-t01-tokens` |
| 02 apply | có | css-builder | overlay-dialog.liquid (PRD-01), carousel.liquid (PRD-02) | 1–2 h + đo | Task.01 | `refactor/FR-TOKENS-tokens-t02-apply` |
Ước tính ban đầu, chưa hiệu chỉnh.

## 1. Yêu cầu → AC task chứng minh
| Yêu cầu | AC task | Nhóm |
|---|---|---|
| FR-OD-1 `--stf-duration-base`/`--stf-ease-out` | T01-N1, T02-N1 | N |
| FR-OD-2 `--stf-overlay-backdrop-color` | T01-N2, T02-N1 | N |
| FR-OD-4 `--stf-size-600` | T01-N1, T02-N1 | N |
| FR-OD-5 `--stf-overlay-backdrop-filter` | T01-N2, T02-N2 | N |
| FR-CAR-1 `--stf-opacity-50` | T01-N1, T02-N1, T02-A1 | N, A |
| FR-CAR-2 `--stf-color-on-media`/`--stf-color-scrim` | T01-N1, T02-N1, T02-A1 | N, A |
| Không đổi hiển thị · byte base.css báo số | T02-N1 · T01-P1 | N, P |

## 2. Thứ tự và phụ thuộc
Task.01 → Task.02 (Task.02 dùng token của Task.01). Không phụ thuộc block chưa merge: overlay-dialog, carousel đã ở `dev` (@f6f26ec). Sau Task.02: doc-writer nhánh C2 cập nhật `docs/impact-map.md` (dòng 18, 20), `docs/base-css.md`, `docs/css-variables-liquid.md`, `docs/overlay-dialog-liquid.md`, `docs/carousel-liquid.md` (không thuộc 2 task này).

## 3. Chi tiết từng task
### Task.01 — tokens (tầng 1 + 2a)
- **Mục tiêu:** thêm 7 custom property vào nền tảng, chưa ai dùng → hiển thị không đổi. **Agent:** css-builder. **Ước tính:** 0,5–1 h.
- **Đầu vào:** đoạn "CSS để dán" của 6 FR; FR-OD-1 đổi tên thành `--stf-duration-base: 0.3s` / `--stf-ease-out: cubic-bezier(0.32, 0.72, 0, 1)`.
- **Làm:** base.css khối `:root`: `--stf-size-600: 37.5rem` cạnh `--stf-size-576` (mục 1); `--stf-opacity-50: 0.5` (mục 1); `--stf-duration-base`, `--stf-ease-out` (mục 2); `--stf-color-on-media`, `--stf-color-scrim` (mục 5 mặc định, xem Q1) · css-variables khối "Overlays" (dòng ~309–310): thêm `--stf-overlay-backdrop-color` SAU dòng opacity, thêm `--stf-overlay-backdrop-filter` (Liquid `if > 0` theo FR-OD-5) · ghi "ĐÃ ÁP (FR-TOKENS t01)" vào 6 mục trong foundation-requests.md.
- **KHÔNG làm:** sửa snippet nào (Task.02); FR-OD-3; xóa `--stf-overlay-backdrop-blur` (token-map dòng 912 và `tools/qa/measure-dialogs.cjs` còn đọc); sửa token-map.csv/xlsx (của chủ dự án).
- **File được phép sửa:** `assets/base.css`, `snippets/css-variables.liquid`, `docs/foundation-requests.md`, `docs/tasks/fr-tokens.md`.
- **LƯU Ý riêng:**
  1. 7 tên mới CHƯA ÁNH XẠ trong `docs/design-system/token-map.csv` (Grep 2026-11-29: không thấy) → ghi một dòng "chưa ánh xạ — cần chủ dự án thêm vào token-map" ở mỗi FR; không tự sửa CSV (CLAUDE §4).
  2. `--stf-size-600` trùng TÊN với biến Figma `size-600` = 24 px (token-map dòng 12, code là `--stf-size-24`): theo quy ước code (số = px, như `--stf-size-576: 36rem`) thì đúng, nhưng dễ nhầm khi đối chiếu Figma → nêu trong dòng ghi chú của FR-OD-4 (Q2).
  3. Token màu FR-CAR-2 đặt ở `:root` toàn cục, KHÔNG trong khối color scheme / `light-dark()`: điều khiển hero nằm trên ảnh, độc lập scheme (FR-CAR-2).
  4. Thêm vào `:root` có sẵn, không mở selector mới, không `!important`; base.css nạp trước bundle nhưng custom property không tranh cascade với snippet.
  5. css-variables nằm trong `<head>` mọi trang: chỉ thêm 2 dòng khai biến, không `for`, không luật (CLAUDE §3 tầng 2a).
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | 5 token base.css có đúng tên, giá trị như "Làm" | Grep từng tên: đúng 1 khai báo, trong `:root` | code-reviewer | file:dòng × 5 | FR-OD-1, 4, CAR-1, CAR-2 |
| AC-T01-N2 | N | css-variables phát 2 biến đúng: blur 12 → `blur(12px)`, blur 0 → `none`; color = `rgb(0 0 0 / var(--stf-overlay-backdrop-opacity))` | đọc nhánh Liquid + `curl` trang preview, Grep `<style>` trong `<head>` (mặc định 12) | code-reviewer | file:dòng + chuỗi HTML trích | FR-OD-2, 5 |
| AC-T01-P1 | P | Báo byte base.css minified + gzip trước/sau và byte css-variables render trên home trước/sau | esbuild minify base.css (`tools/` có esbuild; `minify-stylesheet.cjs` chỉ đọc `{% stylesheet %}`) · curl home; tăng ≤ 400 B min (đề xuất); > 15 KB min thì BÁO số, không cắt | perf-auditor | bảng 4 số trước/sau | Yêu cầu lead, CLAUDE §3 tầng 1 |
| AC-T01-R1 | R | Chỉ 4 file trong danh sách đổi; 0 luật mới (chỉ custom property); 0 `for` thêm vào css-variables; `theme check --path .` 0 error | `git diff --stat dev`, Grep diff | code-reviewer | diff stat, log theme check | DoD |
| AC-T01-R2 | R | Không đổi giá trị/tên token có sẵn | diff chỉ có dòng `+` trong base.css/css-variables (trừ chú thích) | code-reviewer | trích diff | "không đổi hiển thị" |

  **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; `validate_theme` sạch hoặc nợ kiểm (§13).
- **Lượt kiểm chứng:** code-reviewer, perf-auditor (song song).
- **Đầu ra bàn giao:** 7 tên token + file:dòng; byte base.css min/gzip sau Task.01 (mốc so cho Task.02).

### Task.02 — apply (tầng 3)
- **Mục tiêu:** thay giá trị tạm `MOVE→base.css` bằng token Task.01, xóa 4 chú thích MOVE; computed không đổi (trừ FR-OD-5 khi blur = 0, có chủ đích). **Agent:** css-builder. **Ước tính:** 1–2 h + đo.
- **Đầu vào:** bàn giao Task.01; vị trí: overlay-dialog.liquid dòng 60–61 (motion), 84–86 (backdrop), 135–136 (drawer width); carousel.liquid dòng 188 (opacity chấm), 198–202 (`--stf-carousel-fg`/`-dim`).
- **Làm:** `--stf-od-motion: var(--stf-duration-base) var(--stf-ease-out)` (bỏ fallback) · `::backdrop` → `background: var(--stf-overlay-backdrop-color); backdrop-filter: var(--stf-overlay-backdrop-filter, none);` · drawer `width: min(var(--stf-size-600),100%)` · chấm `opacity: var(--stf-opacity-50)` · giữ alias `--stf-carousel-fg: var(--stf-color-on-media); --stf-carousel-dim: var(--stf-color-scrim);` (ít diff, các luật dùng alias giữ nguyên).
- **KHÔNG làm:** đổi class, markup, `data-*`, JS, luật khác; đổi alpha scrim; sửa base.css/css-variables (Task.01); sửa `docs/impact-map.md` (doc-writer C2).
- **File được phép sửa:** `snippets/overlay-dialog.liquid`, `snippets/carousel.liquid`, `docs/tasks/fr-tokens.md`.
- **LƯU Ý riêng:**
  1. `color-mix(in srgb, black X%, transparent)` và `rgb(0 0 0 / X)` có thể serialize KHÁC chuỗi (`color(srgb …)` vs `rgba(…)`) dù cùng màu → so 4 số RGBA (sai số alpha ≤ 0,005), không so chuỗi.
  2. FR-OD-5: blur mặc định 12 → computed `blur(12px)` như cũ; nhánh 0 → `none` (đổi có chủ đích, FR-OD-5). Không sửa `config/settings_data.json` để thử nhánh 0: kiểm nhánh bằng đọc Liquid (AC-T01-N2).
  3. Không có script so computed đủ: `measure-dialogs.cjs` có backdrop bg/filter nhưng không có transition/width ở 1440; `measure-carousel.cjs` không đo `::before` opacity, nền nút hero. Người đo ghi một script so trước (nhánh Task.01) / sau, giá trị dùng lại thì lưu `tools/qa/` + dòng README (CLAUDE §14).
  4. `contrast-carousel-hero.cjs` viết cho kiểu "c" (README dòng 24), code là "c1" (scrim) → xác nhận script đo đúng c1 trước khi dùng; không đúng thì đo pixel như lần ra 3.53.
  5. Cascade: snippet nằm trong bundle nạp SAU base.css; chỉ đổi giá trị, giữ nguyên selector, không `!important`.
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Computed trước = sau: dialog `transition-duration` 0.3s, `transition-timing-function` cubic-bezier(0.32,0.72,0,1); drawer-end/start width 600 px ở 1440; `::backdrop` RGBA (0,0,0,0.3), `backdrop-filter` blur(12px); chấm `::before` opacity 0.5 / 1 (hiện tại); hero controls color (255,255,255), nền nút/dải chấm (0,0,0,0.7) | script Playwright qua `tools/qa/preview.cjs`, `?view=qa-overlay-dialog` + `?view=qa-carousel`, 1440 và 375, so nhánh Task.01 vs Task.02; chênh 0 | design-fidelity-qa | JSON trước/sau + bảng | "không đổi hiển thị", 6 FR |
| AC-T02-N2 | N | `backdrop-filter` đọc `var(--stf-overlay-backdrop-filter, none)` | Grep snippet | code-reviewer | file:dòng | FR-OD-5 |
| AC-T02-A1 | A | Chấm thường hero vẫn ≥ 3:1 (1.4.11), lệch so 3.53 ≤ 0,05; chấm hiện tại vẫn ≥ 5.31 ± 0,05 | đo pixel trên slide sáng và tối, 1440 + 375 | a11y-auditor | ảnh + số | FR-CAR-1, 2 |
| AC-T02-R1 | R | 0 chú thích `MOVE→base.css` của FR-OD-1/2/4, CAR-1/2 còn lại; 0 giá trị thô `.3s`, `cubic-bezier(`, `37.5rem`, `opacity: 0.5`, `rgb(255 255 255)`, `rgb(0 0 0 / 0.7)`, `color-mix(in srgb,black` trong 2 snippet | Grep | code-reviewer | log Grep | 6 FR |
| AC-T02-R2 | R | Lặp tầng thấp: 0 khai báo lặp luật base.css (mục 7 Reset, 8 Kiểu chữ) hoặc snippet tầng 3 được render, trừ khai báo có chú thích lý do | bảng đối chiếu khai báo đã đổi với dòng base.css | code-reviewer | bảng | CLAUDE §3 |
| AC-T02-R3 | R | Chỉ 3 file danh sách đổi; `theme check --path .` 0 error; `validate_theme` sạch | `git diff --stat`, log | code-reviewer | log | DoD |

  **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9; CSS bundle 2 snippet (`minify-stylesheet.cjs`) không tăng quá +40 B mỗi file (trần ước tính, chốt sau lần đo đầu) — code-reviewer ghi số trong AC-T02-R3.
- **Lượt kiểm chứng:** code-reviewer, design-fidelity-qa, a11y-auditor (song song).
- **Đầu ra bàn giao:** danh sách chỗ đã dùng token (file:dòng) cho doc-writer cập nhật impact-map dòng 18, 20 và tài liệu 4 file.

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- base.css đã 19 758 B thô trước Task.01 (`wc -c`); bản minified có thể đã > 15 KB → AC-T01-P1 chỉ báo số, chủ dự án quyết. Mặc định: không cắt.
- `docs/foundation-requests.md` đang có thay đổi chưa commit (`git status` M, mục FR-OD-3) → sẽ đi cùng commit Task.01. Mặc định: chấp nhận, git-branch-manager ghi rõ trong thân commit.
- Task.01 đứng riêng không đổi hiển thị; nếu Task.02 trượt AC-T02-N1 thì sửa ở Task.02, không quay lại token trừ khi giá trị token sai.

## 5. Câu hỏi mở
1. FR-CAR-2 ghi mục 1 "token gốc", nhưng base.css có mục 5 "Màu toàn cục cố định" → đặt mục 5? Chủ dự án; mặc định mục 5.
2. `--stf-size-600` (600 px) trùng tên Figma `size-600` (24 px); designer chưa chốt 600 (spec overlay-dialog Q2)? Chủ dự án/designer; mặc định giữ `--stf-size-600`, ghi chú nhầm lẫn.
3. 7 tên mới chưa có trong token-map.csv: chủ dự án thêm vào bảng; mặc định ghi "chưa ánh xạ" trong foundation-requests, không chặn task.

## Lịch sử thay đổi
- 2026-11-29: lập (task-planner).
