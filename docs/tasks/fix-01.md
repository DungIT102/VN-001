# fix-01 — kế hoạch task (FIX-01)
Nguồn: `docs/plans/fix-01.md` (đã chốt 2026-11-29). Spec: N/A — sửa lỗi, nguồn là bản đồ codebase (`docs/codebase-map.md` mục 10, bất thường #8, #9, #10; #2 và #11 ngoài phạm vi). Lập 2026-11-29. DỰ THẢO.

## 0. Tóm tắt
**Đường:** NHANH, 12.2: (1) không JS · (2) không sửa file dùng chung (locale chỉ THÊM 2 khóa) · (3) `home` 0 setting, 0 trạng thái · (4) không ảnh · (5) không dữ liệu động. Gộp `Task.01-02`; Task.03/04 N/A (không JS/trạng thái); Task.05 N/A vì khóa locale làm ngay trong task (chỉ có `en.default.schema.json`); Task.06/07 ở mốc template. Không functional-qa; design-fidelity-qa không áp dụng (không có Figma); a11y-auditor không gắn (không đổi tương phản/focus).
**Rủi ro perf:** (a) ảnh LCP: không, không có ảnh · (b) JS lúc tải: không, 0 script · (c) xê dịch: không, không trạng thái động; `gap` 19.2→20px là tĩnh · (d) file nạp mọi trang: không, không chạm `base.css`/`theme.liquid`/`css-variables`; `home.liquid` chỉ ở index, `header-button` chỉ khi có block → perf-auditor cấp block: không.
| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01-02 | có | liquid-builder rồi css-builder | `sections/home.liquid`, `locales/en.default.schema.json` (liquid) · `blocks/header-button.liquid`, `{% stylesheet %}` của home (css) | 0,25–0,5 ngày (chưa hiệu chỉnh) | không (`dev` sạch) | `fix/FIX-01-p1-cleanup-t01-02` |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 (`--stf-header-align: end`) | AC-T01-02-N1 | N |
| 2 (`<style>` thô, gap 20px, h1) | AC-T01-02-N2, N3, P1 | N, P |
| 3 (schema `t:`) | AC-T01-02-N4 | N |
| 4 (`t:settings.rounded`) | AC-T01-02-N5 | N |
| 5 (theme check, 200, DOM, JS, CSS) | AC-T01-02-R2, R3, P1 | R, P |

Thứ tự: liquid-builder → css-builder → code-reviewer; một nhánh, một commit.

## 3. Chi tiết
### Task.01-02 — Khung + nội dung/style (gộp)
- **Mục tiêu:** sửa 4 lỗi P1 (typo class, CSS sai tầng, chuỗi cứng, thiếu khóa locale). **Ước tính:** 0,25–0,5 ngày.
- **Đầu vào:** `dev` sạch.
- **Làm, phần liquid-builder (làm trước):**
  - `sections/home.liquid`: xóa `<h1>Home</h1>`; class `section-wrapper` → `home__wrapper`; xóa thẻ `<style>` thô; `name` và `presets[0].name` → `"t:names.home"`.
  - `locales/en.default.schema.json`: thêm `names.home` = "Home" và `settings.rounded` = "Rounded" (mục `settings`, hiện chỉ có ở `options`, dòng 221).
- **Làm, phần css-builder (sau liquid):**
  - `sections/home.liquid`: thêm MỘT `{% stylesheet %}` cho `.home__wrapper`: `display:flex; flex-direction:column; justify-content:center; align-items:center; gap:var(--stf-space-20)` (token có ở `base.css:109`).
  - `blocks/header-button.liquid:58`: `.header-buttons--algin-right` → `.header-buttons--align-right`.
- **KHÔNG làm:** đổi section type `home`, `templates/index.json`, `config/*`, `base.css`, header/footer group (#11), đổi giá trị default radius (#2).
- **File được phép sửa:** `blocks/header-button.liquid`, `sections/home.liquid`, `locales/en.default.schema.json`, `docs/plans/fix-01.md`, `docs/tasks/fix-01.md`.
- **LƯU Ý:**
  1. `settings.rounded` KHÁC `options.rounded` đã có (dòng 221); `config/settings_schema.json:1429` đọc `t:settings.rounded`. Không sửa `config/*` (CLAUDE.md mục 4).
  2. Grep `names.home` trước khi thêm (lúc lập kế hoạch chưa có); đã có thì không thêm trùng khóa.
  3. `{% stylesheet %}` không Liquid, tối đa một thẻ, không `{% style %}`.
  4. Giữ section type `home` và `"blocks": [{"type":"@theme"}]`; đổi type mất dữ liệu `templates/index.json`.
  5. Không lặp reset `base.css` mục 7 trong `.home__wrapper`; preset chỉ `name`.
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-02-N1 | N | Luật `--stf-header-align: end` áp lên `.header-buttons--align-right` | grep `algin` = 0 kết quả trong `blocks/`; selector `.header-buttons--align-right` có ở `header-button.liquid` và khớp class markup dòng 5; nếu có Playwright: computed `--stf-header-align` = `end` trên fixture `alignment=right` | code-reviewer | grep, file:dòng, (computed) | AC-1 block |
| AC-T01-02-N2 | N | `home.liquid` không còn `<style>`/`<h1>`, có đúng 1 `{% stylesheet %}` không Liquid | grep `<style`, `<h1`, `section-wrapper` = 0; `{% stylesheet %}` = 1; `curl http://127.0.0.1:9239/` không có `<h1>Home</h1>` | code-reviewer | grep + curl | AC-2 |
| AC-T01-02-N3 | N | `gap` = `var(--stf-space-20)` (20px), 0 hard-code | grep `1.2rem` = 0 trong file; computed `gap` = 20px nếu có Playwright, không thì `base.css:109`→`--stf-size-20` = 1.25rem | code-reviewer | file:dòng | AC-2 |
| AC-T01-02-N4 | N | Schema `home` không còn chuỗi cứng | `name` và `presets[0].name` = `t:names.home`; `names.home` có trong `en.default.schema.json`; JSON hợp lệ | code-reviewer | file:dòng | AC-3 |
| AC-T01-02-N5 | N | Khóa `settings.rounded` có trong mục `settings` | grep `"rounded"` trong khối `settings` (ngoài `options`) = 1 | code-reviewer | file:dòng | AC-4 |
| AC-T01-02-P1 | P | Ngân sách không tăng | JS thêm = 0; DOM trang chủ −1 node (h1); CSS home ± 100 B so bản cũ (trần ước tính, chốt sau lần đo đầu, CLAUDE.md 14) | code-reviewer | diff, `wc -c` | AC-5 |
| AC-T01-02-R1 | R | Chỉ sửa file trong danh sách; 0 khai báo lặp `base.css` mục 7/8; preset trùng default: 0 | `git diff --name-only dev` ⊆ danh sách; bảng đối chiếu khai báo `.home__wrapper` với `base.css`; preset chỉ `name` | code-reviewer | bảng đối chiếu | DoD tầng, 6b |
| AC-T01-02-R2 | R | `shopify theme check --path .` 0 error mới | so với baseline `dev` | code-reviewer | log | AC-5 |
| AC-T01-02-R3 | R | Theme dev upload không lỗi | GET `http://127.0.0.1:9239/` = 200 (CHƯA KIỂM nếu preview tắt) | code-reviewer | `curl -s -o <scratchpad>/x.html -w "%{http_code}"` | AC-5 |

Nhóm A: không áp dụng riêng (không đổi tương phản, focus, tương tác; xóa h1 xem Rủi ro 2).
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE.md mục 9; ngân sách trên), cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer (một lượt, 9 AC).
- **Bàn giao:** class `home__wrapper`; khóa `names.home`, `settings.rounded`; luật `header-buttons--align-right`.

## 4. Rủi ro
1. `gap` lệch +0,8px: đã chấp nhận (Biên bản chốt).
2. Xóa `<h1>` có thể khiến trang chủ không còn h1 (1.3.1). Mặc định: theo quyết định đã chốt; heading thật do block sau cung cấp.

## 5. Câu hỏi mở
1. Có Playwright để đo computed không? (lead; mặc định: không, đọc code + curl, phần computed CHƯA KIỂM).
