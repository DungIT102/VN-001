# countdown-timer — kế hoạch task (PRD-05c)
Nguồn: `docs/specs/countdown-timer.md`, `docs/plans/countdown-timer.md` (ĐÃ CHỐT 2026-12-01, phương án A). 2026-12-01, task-planner. Trạng thái: ĐÃ DUYỆT (lead G2a, 2026-12-01).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS `countdown-timer.js` → vi phạm; (2) sửa `sections/header-group.json` + `config/settings_*` (mọi trang) → vi phạm; (3) 10 setting, ≥ 5 trạng thái (đang đếm, tạm dừng, hết giờ ×3, không ngày) → vi phạm; (4) không ảnh → đạt; (5) không product → đạt.
**Rủi ro perf:** (a) không: không ảnh, chữ thanh nhỏ không phải LCP · (b) có: JS `defer` tính lại ngay khi kết nối, tick mỗi giây · (c) có: số đổi bề rộng, nút dừng hiện khi JS nâng cấp, hết giờ ẩn timer/thanh · (d) có: header group + config nạp mọi trang → perf-auditor cấp block: **có**.
Ước tính 3–4 ngày; ban đầu, chưa hiệu chỉnh (sổ không ghi giờ).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section (markup, schema), header-group, config, 2 locale | 0,75–1 | `dev` @60f76d3 | `feat/PRD-05c-countdown-timer-t01-frame` |
| 02 Style | có (không cần DOM do JS tạo: mọi phần tử do Liquid in) | css-builder | `{% stylesheet %}` section | 0,75–1 | 01 | `…-t02-content-style` |
| 03 Hành vi | có | js-builder (+ liquid-builder thẻ script) | `assets/countdown-timer.js` | 0,75–1 | 02 | `…-t03-behavior` |
| 04 Trạng thái | có | js-builder → css-builder | JS, stylesheet | 0,5–0,75 | 03 | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, thẻ `t` | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-05c-countdown-timer-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25–0,5 | 05 | `a11y/PRD-05c-countdown-timer-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 hiển thị, múi giờ cửa hàng ±1 s, mỗi giây, Split 1440 | T01-N1, T03-N1, T02-N1 | N |
| 2 layout/inline/connect/3 kiểu nút, 320 | T01-N2, T02-N2, T02-A2 | N, A |
| 3 hết giờ 3 hành vi; ngày rỗng/sai | T01-N3, T04-N1 | N |
| 4 a11y | T01-A1, T03-A1, T02-A1, T02-A2, T04-A1, T07-A1, T07-A2 | A |
| 5 perf | T01-P1, T02-P1, T03-P1, T03-P2, T04-P1, T06-P1 | P |
| 6 editor, không rò | T03-N2, T04-N2 (CHỜ NGƯỜI) | N |
Lỗ hổng: không. AC-6 chỉ ĐẠT khi người dùng xác nhận T04-N2.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03 → 04 → 05 → 06 ∥ 07. Tách từ `dev` @60f76d3; PRD-05b chưa merge, countdown không phụ thuộc. KHÔNG sửa: `snippets/button.liquid`, `snippets/text-link.liquid`, `snippets/icon.liquid`, `assets/pause.svg`, `assets/play.svg`, `assets/base.css`, `snippets/css-variables.liquid`.
**Fixture:** `templates/index.qa-countdown-timer.json` (gitignored, `?view=qa-countdown-timer`), liquid-builder tạo ở T01: các instance ngày xa (> 99 ngày), ngày gần trong năm, rỗng, sai (`abc`, `2030-13-45`), chỉ ngày (`2030-07-03`), quá khứ × 3 `expiry_behavior`, Center, inline tắt, connect tắt, outline/solid/link, heading dài. Instance trong `header-group.json` giữ `disabled`. Hết giờ khi đang xem: dùng `page.clock` của Playwright tua, KHÔNG sửa JSON theo giờ.
**Script:** dùng lại `preview.cjs`, `minify-stylesheet.cjs`, mẫu `site-header-cls.cjs`, `site-header-longtask.cjs`, `menu-drawer-t03.cjs` (Section Rendering ×5, CDP listener), `liquid-profile-file.cjs`, `lighthouse-ab.mjs`; mới lưu `tools/qa/countdown-timer-*.cjs` + một dòng README.
**Tra MCP (2026-12-01, Shopify Dev MCP, liquid):** (a) filter `date` (shopify.dev/docs/api/liquid/filters/date): tài liệu chỉ ví dụ chuỗi CÓ offset (`-0400`), KHÔNG nói chuỗi `YYYY-MM-DD HH:MM` không offset parse theo múi giờ cửa hàng hay UTC → chưa tra được, T01 thử thật (AC-T01-N1); `'now'` = lúc render, có thể lệch cache. Hệ quả cho js-builder: chỉ dùng epoch tuyệt đối `data-end`, KHÔNG `new Date(chuỗi)` (parse theo múi giờ người xem). (b) Section groups: section data có `"disabled"` (Boolean, mặc định false; "không render nhưng vẫn tùy chỉnh trong editor") → dùng được, giữ kế hoạch §2.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu/Đầu vào:** kế hoạch §0–5, mục 2. **Agent:** liquid-builder · 0,75–1.
- **Làm:** 10 setting + preset chỉ `name`; đọc `settings.countdown_timezone` (đã có, KHÔNG sửa `config/settings_schema.json` cho nó): `shop` → `data-end` (epoch giây) + 4 ô + `<time datetime>` có offset + áp hết giờ lúc render; `local` → `data-tz="local"` + `data-local="YYYY-MM-DDTHH:MM"` (đã kiểm hợp lệ) + `<time datetime>` không offset, KHÔNG áp hết giờ ở server (JS áp; 4 ô in `00`/trống giữ chỗ); quá khứ (shop) → `expiry_behavior` (`hide_section` + `request.design_mode` → thanh `00`); info header "Timer" mô tả theo setting toàn cục; đổi modifier `--inline` → `--inline-timer` (T02 dùng tên này); `countdown_color_scheme`; header-group: ĐẦU `order`, `"disabled": true`; khóa `t` tối thiểu.
- **KHÔNG làm:** CSS, JS, `<script>`; sửa snippet.
- **File được phép sửa:** `sections/countdown-timer.liquid` (ngoài `{% stylesheet %}`), `sections/header-group.json`, `config/settings_schema.json`, `config/settings_data.json`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/countdown-timer.md`, `docs/plans/countdown-timer.md`, `docs/tasks/countdown-timer.md`.
- **LƯU Ý riêng:**
  1. Múi giờ parse chưa tra được (mục 2): thử thật (N1); ra UTC thì báo lead, không tự cộng offset (sai qua DST).
  2. Chuỗi sai: kiểm kết quả `date` là số.
  3. header-group đang M (CRLF): diff chỉ phần countdown; sau `git switch` xem log "Failed".
  5. `local`: giờ đồng hồ truyền nguyên, không đổi qua `date` có offset; `data-local` chỉ in khi khớp `YYYY-MM-DDTHH:MM` hợp lệ (Biên bản §0, dòng nối 2026-12-01).
  4. `role="region"` + `aria-label` qua `t` (mẫu announcement-bar:22); không `aria-live`; nút dừng tên cố định, `aria-pressed="false"`, in sẵn icon pause + play.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | `data-end` của `2030-07-03 12:00` = mốc múi giờ cửa hàng ±0 s (ghi `%z`; store UTC → phần phân biệt múi giờ CHƯA KIỂM); 4 ô = còn lại ±2 s; > 99 ngày → `99`; `<time datetime>` có offset. Nhánh `local`: `data-tz="local"`, `data-local="2030-07-03T12:00"`, `<time datetime>` không offset, không `data-end` | tính tay, đổi setting `shop`/`local` | code-reviewer | HTML, bảng | AC-1 |
| AC-T01-N2 | N | Mỗi tổ hợp: class `--center/--split`, cờ inline/connect; outline/solid → `button`, link → `text-link`, nhãn rỗng → 0 nút; id theo `section.id` | `qa/preview.cjs` | code-reviewer | HTML | AC-2 |
| AC-T01-N3 | N | Rỗng/`abc`/`2030-13-45` → 0 timer, còn heading+nút; chỉ ngày = 00:00; quá khứ: leave_zero `00`×4, hide_timer 0 timer+nút dừng, hide_section 0 thanh (`request.design_mode`: thanh `00`); nhánh `local`: quá khứ KHÔNG bị server áp (vẫn in timer, JS áp ở T04), rỗng/sai vẫn 0 timer | fixture, cả `shop` và `local` | code-reviewer | HTML | AC-3 |
| AC-T01-P1 | P | DOM thanh ≤ 40 node, ghi số; 0 `<script>` | đếm DOM | code-reviewer | số | AC-5 |
| AC-T01-A1 | A | Region có tên, 0 id trùng, không live region, mốc hết hạn ẩn trực quan, nút dừng có tên + `aria-pressed` (1.3.1, 4.1.2) | CDP AX | a11y-auditor | cây AX | AC-4 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0 error; `validate_theme` sạch; upload 200/302; 0 `range` < 3 bước | lệnh | code-reviewer | log | DoD 01 |
| AC-T01-R2 | R | Preset trùng default: 0; id/kiểu/default đúng §4; config chỉ thêm `countdown_color_scheme` = `scheme-2` | bảng, diff | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua. **Lượt:** code-reviewer, a11y-auditor. **Đầu ra:** class, `data-*`, múi giờ, DOM, fixture.

### Task.02 — Style
- **Mục tiêu:** Split/Center/inline/connect/mobile theo Biên bản (2). **Agent:** css-builder · 0,75–1 · **Đầu vào:** class T01.
- **Làm:** `{% stylesheet %}`; class preset `body-md` ở markup (liquid-builder), số bold, `tabular-nums`, in hoa; ô số giữ bề rộng; thiếu token → `docs/foundation-requests.md`.
- **KHÔNG làm:** hover/forced-colors/trạng thái (04); `{% style %}` (không giá trị theo instance); đè chiều cao `.button`.
- **File được phép sửa:** `sections/countdown-timer.liquid` (`{% stylesheet %}`; class preset ở markup do liquid-builder), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. `.button` cao `--stf-bh` (theo `button_input_height`) có thể > 42 px: thanh cao theo nút, không ép chiều cao nút; báo số đo.
  2. `.text-link` chỉ đệm `--stf-space-4` dọc: vùng chạm < 24 → tăng bằng class truyền qua `class`, chú thích lý do; không sửa snippet.
  3. Nút dừng giữ chỗ trước JS: `countdown-timer:not(:defined)` dùng `visibility`, không `display`/`hidden` (tránh xê dịch).
  4. 320: timer ~236 px + nút dừng + lề có thể > 320 → giảm khoảng trước khi bỏ nhãn (spec Q6).
  5. 5 giá trị chưa ánh xạ: token gần nhất, lệch P2, không đặt biến mới.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Split 1440 scheme-2 so `Sources/Countdown timer.png`: 1 hàng, heading trái, timer phải, lề ±4 px, cao thanh ±4 px (nút link); 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | ảnh, bảng | AC-1 |
| AC-T02-N2 | N | Center 1 hàng giữa; inline tắt → timer hàng dưới; connect tắt → nút cạnh timer; 375: 2 hàng căn giữa; outline/solid/link đúng snippet | ảnh 1440/375 | design-fidelity-qa | ảnh | AC-2 |
| AC-T02-P1 | P | CSS ≤ 2,5 KB min (trần ước tính, chốt sau lần đo đầu); 0 transition thuộc tính layout | `qa/minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Scheme 1–4: chữ, số, nhãn, link ≥ 4,5:1; nút dừng, viền outline ≥ 3:1; ghi số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-4 |
| AC-T02-A2 | A | Nút/link/nút dừng ≥ 24×24 (ghi so 44) (2.5.8); 320 và 1280@400%: 0 cuộn ngang (1.4.10); heading 60 ký tự xuống dòng | rect, ảnh | a11y-auditor | ảnh | AC-2, 4 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6); 0 khai báo lặp base.css Reset (295–516), Kiểu chữ (517+, `.body-*`), stylesheet `button.liquid` (118–217), `text-link.liquid` (73–116), `icon.liquid`, trừ khai báo có chú thích | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS, cao thanh theo kiểu nút, FR (nếu có).

### Task.03 — Hành vi
- **Mục tiêu:** custom element §7. **Agent:** js-builder (thẻ script: liquid-builder) · 0,75–1 · **Đầu vào:** `data-end`, `data-expiry`, class ô số T01.
- **Làm:** đọc `data-tz`: `local` → mốc `new Date(y, m-1, d, h, min)` từ `data-local` (tách số, KHÔNG `new Date(chuỗi)`); `shop` → `data-end`; tick `setTimeout` canh mốc giây, ghi chỉ ô đổi; nút dừng đổi `aria-pressed`; tab ẩn → hủy tick, hiện lại → tính lại; `AbortController`; `<script src defer>` chỉ khi timer render.
- **KHÔNG làm:** CSS, hành vi hết giờ ẩn/hiện (04), chuỗi, sự kiện mới.
- **File được phép sửa:** `assets/countdown-timer.js`, `sections/countdown-timer.liquid` (chỉ thẻ script).
- **LƯU Ý riêng:**
  1. Tính từ `Date.now()` mỗi tick (không đếm lùi cộng dồn: trôi khi tab ngủ); kết nối → ghi ngay, không chờ 1 s.
  2. Đọc rồi ghi, không đọc layout; `textContent` chỉ ô đổi.
  3. Nút dừng: tên KHÔNG đổi, chỉ `aria-pressed`; icon đổi do CSS (04).
  4. Editor/Section Rendering thay element: `disconnectedCallback` hủy timeout + listener; nhiều instance độc lập.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-N1 | N | Sau kết nối ≤ 1 s, ô = còn lại ±1 s; 10 tick liên tiếp giảm đúng 1 s; dừng → 3 s không đổi, tiếp → nhảy đúng giờ thật; 3 engine | Playwright `page.clock` | functional-qa | log | AC-1 |
| AC-T03-N2 | N | Section Rendering ×5: listener element cũ 0 (CDP), timeout đang chờ 1/instance; 2 instance dừng độc lập | CDP, chromium | functional-qa | log | AC-6 |
| AC-T03-N3 | N | `data-tz="local"` cùng `data-local`: Playwright `timezoneId` `Asia/Ho_Chi_Minh` vs `America/Los_Angeles` → cùng giờ đồng hồ đích (mốc dựng từ cùng `data-local`), mốc epoch khác nhau đúng chênh múi giờ ±1 s; `shop` không đổi theo `timezoneId` | Playwright 2 context | functional-qa | log | AC-1 |
| AC-T03-P1 | P | `countdown-timer.js` ≤ 1,7 KB min (giữ nguyên sau khi thêm nhánh `local`), ghi gzip; `defer`; instance rỗng/hết giờ ẩn → 0 request | esbuild, network | code-reviewer | byte, log | AC-5 |
| AC-T03-P2 | P | 0 long task > 50 ms (tải + 30 tick, CPU ×4); tab ẩn 10 s → 0 lần ghi DOM | script kiểu `site-header-longtask.cjs` | perf-auditor | JSON | AC-5 |
| AC-T03-A1 | A | Tab tới nút dừng, Enter/Space đổi `aria-pressed` false↔true, focus giữ nguyên (2.1.1, 2.2.2, 4.1.2) | cây AX + bàn phím | a11y-auditor | log | AC-4 |
| AC-T03-R1 | R | `AbortController` cho mọi listener; 0 chuỗi/SVG cứng; 0 `setInterval`; diff ⊆ danh sách | đọc code, grep | code-reviewer | file:dòng | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** API element, byte JS.

### Task.04 — Trạng thái
- **Mục tiêu:** hết giờ lúc đang xem, tạm dừng, hover/focus nút dừng, forced-colors. **Agent:** js-builder → css-builder · 0,5–0,75 · **Đầu vào:** T03.
- **Làm:** JS về 0 thì dừng tick, áp `data-expiry` (`hidden` trên timer+nút dừng hoặc phần tử gốc); CSS icon theo `aria-pressed`, hover trong `@media (hover: hover)`, forced-colors.
- **KHÔNG làm:** markup, base.css, sự kiện mới.
- **File được phép sửa:** `assets/countdown-timer.js`, `sections/countdown-timer.liquid` (`{% stylesheet %}`).
- **LƯU Ý riêng:**
  1. `hide_timer`/`hide_section` lúc đang xem đổi chiều cao thanh (mọi trang dời) → xem mục 4. Nhánh `local` quá hạn > 26 h theo giờ cửa hàng: server áp như `shop` (tránh CLS mỗi lần tải); ≤ 26 h: JS áp khi kết nối (co thanh 1 lần, P2). Hết giờ khi focus trong phần tử: hoãn ẩn đến khi focus rời (2.4.3). Xem mục 4.
  2. Không opacity cho hover; reduced-motion đã có ở base.css:471, không viết lại.
  3. Icon SVG `currentColor` để forced-colors thấy được.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Tua qua mốc: leave_zero `00`×4, tick dừng; hide_timer ẩn timer+nút; hide_section ẩn thanh (trừ `request.design_mode`: giữ thanh `00`); console 0 lỗi mọi instance fixture (cả rỗng/sai) | `page.clock`, 3 engine | functional-qa | log | AC-3 |
| AC-T04-N2 | N | Editor thật: đổi ngày, layout, kiểu nút → render lại, đếm đúng, không nhân đôi nhịp | kịch bản (functional-qa soạn) | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |
| AC-T04-P1 | P | CLS = 0: tải (chặn font) + 30 tick + dừng/tiếp ×3, 1440/375; leave_zero qua mốc = 0; hide_* qua mốc: thanh co đúng 1 lần (được phép) | script kiểu `site-header-cls.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Forced-colors: icon, viền focus nút dừng thấy TRÊN ẢNH; icon pause/play khác nhau theo trạng thái, không chỉ màu (1.4.1, 2.4.7) | ảnh | a11y-auditor | ảnh | AC-4 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 `!important`; CSS ≤ 2,5 KB min; diff ⊆ danh sách | bảng, minify | code-reviewer | bảng | DoD 04 |
**Task xong khi:** như T01 (N2 cần người dùng). **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer; functional-qa soạn kịch bản N2.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01.
- **Làm:** đơn vị, tên vùng, tên nút dừng, văn bản mốc hết hạn "Ends …" (ngày dạng dễ đọc theo locale, nội suy), nhãn/info/option schema theo ảnh panel.
- **KHÔNG làm:** class, markup ngoài `t`, CSS, JS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/countdown-timer.liquid` (chỉ thẻ `t`).
- **LƯU Ý riêng:** chỉ locale `en`; `t` tự escape nội suy, không `| escape` (CLAUDE §13); đơn vị viết thường trong locale, in hoa do CSS.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, schema); 0 MissingTranslation; info nguyên văn ảnh panel | grep + theme check | code-reviewer | log | AC-3, 4 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, tên nút/vùng đúng (1.4.10, 4.1.2) | thay DOM + cây AX | a11y-auditor | ảnh | AC-4 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25 · `/` thật, bật instance header group TẠM (trả lại sau đo).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B xen kẽ (theme `dev` vs nhánh t05), mobile ≥ 10 lần/chân: chênh trung vị ≤ 2 điểm, CLS ≤ 0,1; `theme profile` ms render section; JS trang ≤ 16 KB nén | `qa/lighthouse-ab.mjs`, `liquid-profile-file.cjs` | perf-auditor | JSON | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,25–0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Mọi instance fixture × 1440/375 × scheme 1–3: axe 0; Tab trọn thanh (link heading, nút, nút dừng), ring thấy (2.1.1, 2.4.7) | Playwright + axe | a11y-auditor | log | AC-4 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên vùng, mốc hết hạn đọc được, nút dừng "nhấn/không nhấn", đồng hồ không đọc liên tục | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-4 |

## 4. Rủi ro và điểm cần người quyết
- `hide_timer`/`hide_section` khi hết giờ lúc đang xem (hoặc HTML cache cũ hơn mốc) làm thanh đổi cao → dời cả trang. ĐÃ CHỐT (G2a): chấp nhận co thanh một lần; CLS 0 chỉ cho tải trang + leave_zero (AC-T04-P1).
- P2, chấp nhận (Biên bản nối `countdown_timezone`): `local` + ngày đã qua: quá hạn > 26 h theo giờ cửa hàng (độ trễ tối đa của khách = offset cửa hàng + 12 h) thì server áp hết giờ như `shop`; ≤ 26 h thì JS áp sau tải nên `hide_section`/`hide_timer` co thanh một lần (P2, chấp nhận). Hết giờ khi focus đang trong phần tử: JS hoãn ẩn đến khi focus rời (2.4.3). CLS 0 lúc tải vẫn là mục tiêu cho mọi trường hợp khác (AC-T04-P1 đo `leave_zero` và ngày tương lai).
- Kết luận múi giờ (T01-N1) là UTC → cách bù offset phải bàn lại (DST).
- Nút solid/outline cao hơn 42 px → thanh cao hơn ảnh; chờ designer (nút Outline/Solid), không chặn.

## 5. Câu hỏi mở
Đã đóng theo Biên bản G2a (2026-12-01): (1) múi giờ store chưa biết → UTC thì T01-N1 CHƯA KIỂM phần phân biệt; (2) `hide_section` + `request.design_mode` hiện thanh `00`; (3) CLS 0 cho tải + `leave_zero`, `hide_*` được co một lần. Không còn câu mở.

## Lịch sử thay đổi
- 2026-12-01: lập bản đầu (task-planner).
- 2026-12-01: ĐÃ DUYỆT (lead G2a); đóng 3 câu hỏi mở theo Biên bản, áp vào AC-T01-N1/N3, AC-T04-N1/P1, mục 4; rút Task.01.
- 2026-12-01: theo Biên bản nối `countdown_timezone` (shop/local): sửa T01 (Làm, lưu ý 5, N1/N3, `--inline-timer`), T03 (đọc `data-tz`, AC-T03-N3), T04 (lưu ý 1), mục 4 (rủi ro P2), T05 (mốc "Ends …").
- 2026-12-01: theo Biên bản (nâng trần, lead T02, lead perf T04): trần JS 1,5 → 1,7 KB (AC-T03-P1); T02 preset `body-md` thay `body-sm`; T04 lưu ý 1 + mục 4: local quá hạn > 26 h server áp, ≤ 26 h JS áp, hoãn ẩn khi focus trong phần tử.
