# fix-menu-icon — kế hoạch task (PRD-04)
Nguồn: `docs/specs/site-header.md` (mục "Cập nhật 2026-11-30 từ Header-01.1.png"), `docs/plans/site-header.md` mục 0 (dòng Biên bản FIX-MENU-ICON), 2026-11-30, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh, 1 task gộp `t01` (liquid + css). Theo 12.2: (1) không JS; (2) chỉ sửa `sections/site-header.liquid`, gọi snippet `icon` có sẵn; (3) 0 setting mới, 0 trạng thái hiển thị mới; (4) không ảnh LCP (icon SVG inline); (5) không dữ liệu động. Lượt kiểm: code-reviewer + a11y-auditor + design-fidelity-qa một lượt sau t01; bỏ functional-qa (không hành vi).
**Rủi ro perf:** (a) ảnh LCP: không, SVG inline · (b) JS lúc tải: không · (c) xê dịch: không, nút giữ min 44px, icon cỡ cố định 16 · (d) file nạp mọi trang: không (chỉ section site-header; `assets/hamberger.svg` đã có, `icon` có sẵn) → perf-auditor cấp block: không.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| t01 (gộp 01+02) | Có | liquid-builder, rồi css-builder | `sections/site-header.liquid` | 1–2 giờ (chưa hiệu chỉnh) | nhánh `fix/FIX-SCHEME-theme-color-scheme-t01` @57a90d2 | `fix/FIX-MENU-ICON-site-header-menu-icon-t01` |

Tầng 03, 04, 05, 06, 07: N/A (không JS; không trạng thái mới; 0 khóa `t` mới, dùng lại `site_header.menu`; Lighthouse đo ở mốc template).

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| Icon 2 vạch trái chữ MENU, khớp Header-01.1 | AC-T01-N1, N2 | N |
| Tên truy cập "Menu", icon ẩn | AC-T01-A1 | A |
| Không phình DOM/CSS | AC-T01-P1 | P |
| Đúng file, đúng tầng | AC-T01-R1, R2 | R |

## 2. Thứ tự và phụ thuộc
liquid-builder (markup) rồi css-builder (gap) trong cùng nhánh; một lượt kiểm sau. Cần nhánh FIX-SCHEME đã có (không cần merge thêm). Không foundation request chặn.

## 3. Chi tiết
### Task.t01 — Khung + style (gộp)
- **Mục tiêu:** nút `.site-header__menu` hiển thị icon `hamberger` trái chữ "Menu". **Agent:** liquid-builder + css-builder. **Ước tính:** 1–2 giờ.
- **Đầu vào:** `snippets/icon.liquid` (tham số `name`, cỡ qua `--stf-icon-size`), `assets/hamberger.svg`, khóa `site_header.menu`.
- **Làm:** (1) trong `<button class="site-header__menu body-sm" data-site-header-menu>` (dòng 16) thêm `{%- render 'icon', name: 'hamberger' -%}` trước chữ; cỡ theo `icon_size` đúng cách ba icon phải (dòng 56–62, `sh_icon`) · (2) trong `{% stylesheet %}` thêm vào `.site-header__menu` `gap: var(--stf-size-12)` (đã `inline-flex`, `align-items:center`) · (3) màu icon thừa kế `currentColor` từ `--stf-scheme-text`.
- **KHÔNG làm:** đổi tên truy cập; thêm setting/khóa locale; đổi `data-site-header-menu`; JS; sửa `icon.liquid`, `hamberger.svg`, `base.css`; đổi chiều cao hàng.
- **File được phép sửa:** `sections/site-header.liquid`, `docs/specs/site-header.md`, `docs/plans/site-header.md`, `docs/tasks/fix-menu-icon.md`.
- **LƯU Ý:**
  1. Icon phải `aria-hidden` (kiểm `icon.liquid` đã gắn chưa; chưa thì truyền tham số có sẵn, không sửa snippet). Nếu nút có `aria-label` thì tên không đổi; nếu không, tên lấy từ chữ "Menu": icon không được thêm text. Nguồn: kế hoạch FIX-MENU-ICON.
  2. Cỡ icon lấy từ `--stf-icon-size` mà section đã phát theo `icon_size` (dòng ~242); kiểm biến có phủ tới nút menu (cùng cha với icon phải) trước khi viết, không hard-code 16.
  3. SVG khoảng vạch ~6,7px so với ảnh ~4px: lệch đã chấp nhận; không chỉnh SVG, ghi FR cho chủ dự án. Nguồn: Biên bản.
  4. `gap` đã có token `--stf-size-12`; ảnh 13px chưa ánh xạ, không tự đặt biến. Đo `--stf-size-12` tồn tại trong `token-map.csv` trước khi dùng.
  5. Không chạm `min-width/min-height` 44px (2.75rem) để giữ vùng chạm và hàng 3.5rem; nút chứa icon + chữ nên không đặt `width` cố định (chữ dịch dài, 320px).
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Ở `/` 1440 và 375, trạng thái trong suốt và đặc, icon 2 vạch nằm trái chữ MENU, cỡ 16px, gap 12px ±1, lệch dọc tâm icon-chữ ≤ 1px | `getBoundingClientRect` + so `Sources/Header-01.1.png` | design-fidelity-qa | số đo, ảnh | AC block icon |
| AC-T01-N2 | N | Màu icon = `getComputedStyle(nút).color` ở trong suốt, đặc, hover; không lệch P0/P1 ngoài khoảng vạch đã chấp nhận | computed `stroke/fill` vs color, 3 trạng thái | design-fidelity-qa | log | AC block icon |
| AC-T01-A1 | A | Tên truy cập nút vẫn "Menu"; icon `aria-hidden="true"`, không focus; focus ring bao trọn icon+chữ (2.4.7); forced-colors icon hiện; 320px không cuộn ngang, hàng 56px (1.4.10) | `ariaSnapshot`, Tab, `forced-colors: active`, viewport 320 | a11y-auditor | snapshot, ảnh, số đo | DoD a11y |
| AC-T01-P1 | P | Stylesheet site-header (min) tăng ≤ trần ước tính (gốc + 1 khai báo × ~60 B + 15%; "chốt sau lần đo đầu"); DOM +≤ 5 node (span `.icon` + `svg` + 2 `path` của hamberger.svg + span `.site-header__menu-label`); 0 request mới | so byte trước/sau, đếm node | code-reviewer | số byte, diff | CLAUDE §14 |
| AC-T01-R1 | R | Diff chỉ `sections/site-header.liquid` + danh sách docs; 0 hard-code (grep); 0 khai báo lặp `base.css` (mục 7, 8) hoặc `icon.liquid` (bảng đối chiếu) | `git diff --stat`, grep | code-reviewer | bảng đối chiếu | DoD tầng |
| AC-T01-R2 | R | `shopify theme check --path .` 0 error; `validate_theme` sạch; theme dev upload section HTTP 200/302 | lệnh + log | code-reviewer | log | CLAUDE §9, §13 |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9 (Task.01/02); ngân sách CSS như AC-T01-P1.
- **Lượt kiểm chứng:** code-reviewer, a11y-auditor, design-fidelity-qa (một lượt song song).
- **Đầu ra bàn giao:** markup nút menu mới (icon + chữ), `gap: var(--stf-size-12)` trên `.site-header__menu`; doc-writer cập nhật `docs/site-header-liquid.md` (nút menu có icon, FR khoảng vạch SVG).

## 4. Rủi ro và điểm cần người quyết
- Mobile giống desktop (icon + "MENU"): chờ designer Q-A5; mặc định theo Biên bản.
- Khoảng vạch SVG lệch ảnh: mặc định giữ, ghi FR.

## 5. Câu hỏi mở
1. Designer: mobile 375 có giữ chữ "MENU" cạnh icon? (Q-A5; mặc định: có.)
2. Chủ dự án: thay `hamberger.svg` khớp khoảng vạch ảnh ~4px? (mặc định: FR sau, không chặn.)

## Lịch sử thay đổi
- 2026-11-30: AC-T01-P1 đổi DOM "+≤ 3 node" thành "+≤ 5 node". Lý do: code-reviewer đo +5; ngưỡng cũ không khả thi vì riêng icon đã 4 node (span `.icon` + `svg` + 2 `path`); người dùng "ok" giữ span nhãn `.site-header__menu-label`. Nguồn: Biên bản FIX-MENU-ICON trong `docs/plans/site-header.md`. Không đổi AC khác.
