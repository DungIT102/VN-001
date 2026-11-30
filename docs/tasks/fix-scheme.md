# fix-scheme — kế hoạch task (PRD-04, PRD-03)
Nguồn: Biên bản `docs/plans/site-header.md` dòng 16 và `docs/plans/announcement-bar.md` dòng 16 (người dùng "ok theo A", 2026-11-30); quyền `docs/progress.md` dòng 24. Lập 2026-11-30, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** FIX một task (CLAUDE 12.3 quy tắc 1, nhánh fix xếp chồng), kiểm chứng gọn như đường nhanh. KHÔNG khớp nhanh 12.2 theo nghĩa chặt: (1) không JS: đạt (Grep: chỉ đổi nguồn `assign`, 0 CSS/JS) · (2) sửa file dùng chung `config/settings_schema.json`, `config/settings_data.json`, `sections/header-group.json`: TRƯỢT, chấp nhận vì đổi hướng đã chốt và có quyền dòng 24 · (3) 0 setting mới trong section, 0 trạng thái: đạt · (4)(5) không ảnh LCP, không dữ liệu product: đạt.
**Rủi ro perf:** (a) không ảnh · (b) 0 JS · (c) không trạng thái động mới · (d) chạm file nạp mọi trang (header-group, settings) nhưng HTML/CSS render phải GIỐNG HỆT trước khi sửa (AC-T01-P1) → perf-auditor: không.
| Task | Áp dụng | Agent chính | File | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| Task.01 | có | liquid-builder | 7 file theme + docs (dưới) | 1–2 giờ (ước tính ban đầu, chưa hiệu chỉnh) | `feat/FR-SH-foundation-t01` @443a633 CHƯA merge `dev` | `fix/FIX-SCHEME-theme-color-scheme-t01` |
| Task.02–07 | N/A | — | — | — | — | — |
Lý do N/A: 02 không đổi CSS/nội dung (class scheme giữ nguyên giá trị); 03 không JS; 04 không trạng thái mới; 05 khóa nhãn mới tối thiểu làm ngay ở Task.01, chỉ có `en.default*` (không ngôn ngữ khác); 06/07 HTML render không đổi nên không có gì mới để đo.

## 1. AC của block → AC task
| AC (Biên bản FIX-SCHEME) | AC task | Nhóm |
|---|---|---|
| Header/thanh lấy màu từ Theme settings, mặc định giữ nguyên | AC-T01-N1, N2, P1 | N, P |
| Gỡ setting `color_scheme` của 2 section, giá trị group, khóa thừa | AC-T01-R1, R2 | R |
| Setting mới đúng id/kiểu/default, cùng nhóm/kiểu `drawer_color_scheme` | AC-T01-R3 | R |

## 2. Thứ tự và phụ thuộc
Chỉ Task.01. Xếp chồng `feat/FR-SH-foundation-t01` (chưa merge `dev`, cùng chạm `sections/site-header.liquid`): git-branch-manager dừng hỏi người dùng theo CLAUDE 11 nếu chưa được cho phép xếp chồng.

## 3. Chi tiết
### Task.01 — Chuyển color scheme của header và thanh thông báo sang Theme settings
- **Mục tiêu:** 2 section khung đọc scheme từ setting toàn cục; merchant không còn chọn scheme ở section. · **Agent:** liquid-builder · **Ước tính:** 1–2 giờ.
- **Đầu vào:** Biên bản trên; mẫu `config/settings_schema.json:1889-1899` (`drawer_color_scheme`, nhóm `t:names.overlays`); nhãn mẫu `locales/en.default.schema.json:260-261`.
- **Làm:**
  - TRƯỚC khi sửa: lưu HTML `/` (curl) vào scratchpad làm mốc cho AC-T01-N1/P1.
  - `settings_schema.json`: thêm `header_color_scheme` (`scheme-1`) và `announcement_color_scheme` (`scheme-3`), `type: color_scheme`, ngay trước `drawer_color_scheme`; nhãn `t:settings.header_color_scheme`, `t:settings.announcement_color_scheme`.
  - `settings_data.json` khối `current`: 2 khóa = `scheme-1`, `scheme-3`. Không chạm `color_schemes`, không chạm `presets`.
  - `site-header.liquid:2` → `settings.header_color_scheme.id`; `announcement-bar.liquid:2` → `settings.announcement_color_scheme.id`; gỡ setting `color_scheme` (site-header 297–302, announcement-bar 232–237); `header-group.json` gỡ `"color_scheme"` (dòng 8, để `"settings": {}`).
  - `en.default.schema.json`: gỡ `announcement_bar.settings.color_scheme` (dòng 15), `site_header.settings.color_scheme` (dòng 57); thêm 2 nhãn trong `settings` (cạnh dòng 260). GIỮ `settings.color_scheme` dòng 152 (dùng chung).
- **KHÔNG làm:** không sửa CSS (`{% stylesheet %}` site-header 211 rebind `--stf-scheme-text` giữ nguyên); không thêm tham số `scheme` cho `render 'overlay-dialog'` (announcement-bar:76, modal vẫn dùng `modal_color_scheme`); không sửa `docs/design-system/`, `snippets/css-variables.liquid`; không sửa tài liệu `docs/*-liquid.md` (doc-writer).
- **File được phép sửa:** `config/settings_schema.json`, `config/settings_data.json`, `sections/site-header.liquid`, `sections/announcement-bar.liquid`, `sections/header-group.json`, `locales/en.default.schema.json`, `docs/tasks/fix-scheme.md`, `docs/plans/site-header.md`, `docs/plans/announcement-bar.md` (dòng Biên bản FIX-SCHEME đang chưa commit).
- **LƯU Ý riêng:**
  1. Gỡ setting và gỡ giá trị trong `header-group.json` phải cùng commit: group còn `color_scheme` mà schema đã gỡ → upload group lỗi, header mất ở MỌI trang (impact-map dòng 26–27, R3/R4).
  2. Schema cũ announcement-bar default `scheme-2`, group đang `scheme-3`: default toàn cục mới là `scheme-3` (Biên bản), không phải `scheme-2`; nền nâu không đổi.
  3. Sau mỗi lần lưu/đổi nhánh xem đuôi log theme dev; "Failed … header-group.json" thì `touch` group rồi kiểm lại (CLAUDE 13). `theme check` không bắt lỗi upload schema (CLAUDE 13, range).
  4. Thanh nhiều thông báo mất lựa chọn `scheme-4` riêng (header-group-json.md:29): đã trong quyết định, không tự thêm cơ chế. Section presets (site-header:379, announcement-bar:287) không có `color_scheme`: giữ nguyên.
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Cho trước settings mặc định, khi mở `/` ở 1440, thì gốc header có class `color-scheme-1`, gốc thanh `color-scheme-3`, computed `background-color`/`color` của 2 gốc khớp mốc trước sửa | Playwright 1440 + so mốc: 4/4 giá trị computed trùng, 2/2 class đúng | functional-qa | bảng trước/sau | Biên bản |
| AC-T01-N2 | N | Cho trước settings_data đổi tạm `header_color_scheme`=`scheme-2`, `announcement_color_scheme`=`scheme-4`, khi tải lại `/`, thì 2 gốc đổi class tương ứng; trả lại giá trị cũ sau kiểm | curl sau khi log theme dev báo sync: 2/2 class đổi; `git diff config/settings_data.json` sau trả lại = diff của builder | functional-qa | HTML trích, log, diff | Biên bản |
| AC-T01-P1 | P | outerHTML của `#shopify-section-*announcement-bar` và `*site-header` giống mốc trước sửa; 0 byte CSS/JS đổi | diff 2 khối HTML: 0 dòng khác; `git diff --stat` không chứa `{% stylesheet %}`/`assets/` | functional-qa | diff | DoD (không xê dịch) |
| AC-T01-R1 | R | 0 `section.settings.color_scheme` và 0 setting id `color_scheme` trong 2 section; 0 `color_scheme` trong `header-group.json`; 0 khóa locale mồ côi/thiếu | Grep 3 mẫu = 0; mọi `t:` mới có khóa; khóa đã gỡ không còn được dùng (Grep) | code-reviewer | lệnh + kết quả | Biên bản |
| AC-T01-R2 | R | diff ⊆ "File được phép sửa"; `shopify theme check --path .` 0 offense trong file đã sửa; theme dev upload settings_schema, 2 section, header-group thành công | `git diff --name-only`; theme check; log theme dev 0 "Failed" + `/` HTTP 200 | code-reviewer | log | DoD |
| AC-T01-R3 | R | 2 setting đúng id/`type: color_scheme`/default (`scheme-1`, `scheme-3`), cùng nhóm `t:names.overlays` cạnh `drawer_color_scheme`; giá trị `current` trùng default; preset trùng default: 0 (không preset nào khai `color_scheme`) | đọc JSON, bảng so 2 dòng | code-reviewer | bảng | Biên bản |

Nhóm A: không lập AC, không gọi a11y-auditor vì AC-T01-P1 chứng minh HTML render giống từng byte và class scheme không đổi → tương phản (1.4.3, 1.4.11) và focus giữ nguyên số đã đo ở PRD-03/PRD-04; nhãn picker mới đi qua `t:` (R1).
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng lead qua. `validate_theme` chạy được thì chạy; lỗi MCP → nợ kiểm (CLAUDE 13).
- **DoD tầng:** theo CLAUDE.md mục 9; ngân sách: 0 byte CSS/JS thay đổi.
- **Lượt kiểm chứng:** functional-qa (N1, N2, P1) + code-reviewer (R1–R3), một lượt song song.
- **Đầu ra bàn giao (doc-writer, nhánh C2 `docs/FIX-SCHEME-theme-color-scheme`):** `docs/site-header-liquid.md:56` và `docs/announcement-bar-liquid.md:48` gỡ dòng `color_scheme`, ghi nguồn `settings.*_color_scheme`; `docs/header-group-json.md:18,29` gỡ giá trị; `docs/settings-data-json.md:16` đổi nơi dùng scheme-3; tạo `docs/settings-schema-json.md` (chưa có) hoặc mục 2 setting mới; `docs/en-default-schema-json.md`; `docs/impact-map.md` dòng 27 (bỏ "color_scheme: scheme-3" của group) và thêm dòng `config/settings_schema.json` → 2 section khung. Chủ dự án thêm 2 dòng vào `docs/design-system/theme-settings.csv` (mẫu dòng 159–160).

## 4. Rủi ro và điểm cần người quyết
1. Nhánh xếp chồng lên block chưa merge `dev` (CLAUDE 11) — mặc định: xếp chồng `feat/FR-SH-foundation-t01` như lead đề xuất, người dùng xác nhận.
2. `theme-settings.csv` chưa có 2 dòng (CLAUDE 4 quy tắc 2) — mặc định: Biên bản là nguồn tạm, chủ dự án bổ sung CSV.

## 5. Câu hỏi mở
1. (lead/người dùng) Nhóm "Overlays" cho scheme header/thanh thông báo có hợp nhãn không, hay tạo nhóm mới? Mặc định: theo Biên bản, đặt trong `t:names.overlays` trước `drawer_color_scheme`.
2. (lead) Nhãn: "Header color scheme", "Announcement bar color scheme". Mặc định: như trên.

Lịch sử: 2026-11-30 lập bản đầu. · 2026-11-30 lead trả lời câu hỏi mở: (1) đặt 2 setting trong nhóm `t:names.colors`, ngay sau `color_scheme_group` `color_schemes` (không phải Overlays); (2) nhãn "Header color scheme" / "Announcement bar color scheme" (`t:settings.header_color_scheme`, `t:settings.announcement_color_scheme`).
