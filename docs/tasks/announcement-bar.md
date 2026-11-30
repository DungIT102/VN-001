# announcement-bar — kế hoạch task (PRD-03)
Nguồn: `docs/specs/announcement-bar.md`, `docs/plans/announcement-bar.md` (ĐÃ CHỐT 2026-11-29). 2026-11-29, task-planner. Trạng thái: ĐÃ DUYỆT (lead 2026-11-30): Câu hỏi 1 → ≥ 2 thông báo gốc KHÔNG role/aria-label (plan §0, §5 đã sửa); Câu hỏi 2 → bỏ chồng lưới (plan §6); Câu hỏi 4 → không `enabled_on`; Câu hỏi 3 ĐÃ ĐÓNG (Biên bản 2026-11-30, xem AC-T06-P1).

## 0. Tóm tắt
**Đường:** đầy đủ. (1) không JS mới nhưng nạp `carousel-slider.js` khi ≥ 2 → đạt một phần; (2) sửa `layout/theme.liquid` (mọi trang), tạo `header-group.json` → vi phạm; (3) 3 setting section + 4 setting block, trạng thái 1/nhiều, modal mở, tạm dừng, xuống dòng → > 3, vi phạm; (4) không ảnh → đạt; (5) không dữ liệu product → đạt.
**Rủi ro perf:** (a) ảnh LCP: không (chữ thanh có thể là LCP văn bản trên trang ít chữ) · (b) JS lúc tải: có (module carousel trên MỌI trang khi ≥ 2 thông báo) · (c) xê dịch: có (thanh đầu trang, đổi slide, chữ dài xuống dòng, mở modal) · (d) file mọi trang: có (`layout/theme.liquid`, header group) → perf-auditor cấp block: **có**.
Ước tính 2–2,75 ngày, ban đầu, chưa hiệu chỉnh (sổ không có số giờ; PRD-02 mất 8 vòng sửa → lấy biên trên).

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, group, layout, 2 locale, fixture | 0,5–0,75 | PRD-01/02 ở `dev` | `feat/PRD-03-announcement-bar-t01-frame` |
| 02 Style | có (chỉ CSS) | css-builder | `{% stylesheet %}`, FR | 0,5–0,75 | 01 | `feat/PRD-03-announcement-bar-t02-content-style` |
| 03 Hành vi | N/A: 0 JS mới, chỉ tham số snippet (kế hoạch §7); kiểm hành vi tích hợp chuyển sang 04 | — | — | — | — | — |
| 04 Trạng thái | có | css-builder (+ functional-qa kiểm) | `{% stylesheet %}` | 0,5 | 02 | `feat/PRD-03-announcement-bar-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, section | 0,25 | 04 | `feat/PRD-03-announcement-bar-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25 | 05 | `perf/PRD-03-announcement-bar-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,25 | 05 | `a11y/PRD-03-announcement-bar-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| 1 một thông báo | T01-N1, T01-N2, T01-P1 | N, P |
| 2 nhiều thông báo, modal, focus | T01-N1, T04-N1, T04-N2 | N |
| 3 a11y | T01-A1, T02-A1, T02-A2, T04-A1, T05-A1, T07-A1, T07-A2 | A |
| 4 perf | T01-P1, T02-P1, T04-P1, T06-P1, T06-P2 | P |
| 5 editor thật | T04-N2 (mô phỏng), T04-N3 (CHỜ NGƯỜI) | N |
| 6 header group, check, upload | T01-N3, T01-R1, T05-R1 | N, R |
Lỗ hổng: không; AC-5 chỉ ĐẠT khi người dùng xác nhận T04-N3.

## 2. Thứ tự và phụ thuộc
01 → 02 → 04 → 05 → 06 ∥ 07. PRD-01, PRD-02, FR-TOKENS đã merge `dev` (@2d9eb67). Gọi có sẵn: `snippets/carousel.liquid` (variant `bar`), `snippets/overlay-dialog.liquid` (variant `modal`), `snippets/icon.liquid` + `assets/chevron-down.svg`. Không sửa snippet/JS. Script kiểm: `tools/qa/` (README) trước, chỉ viết mới khi thiếu.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** schema §4, markup §5, group, fixture. **Agent:** liquid-builder · 0,5–0,75 ngày · **Đầu vào:** kế hoạch §3–5.
- **Làm:** markup 1 / ≥ 2 thông báo; group; `{% sections 'header-group' %}` trước `<main>`; khóa `t` tối thiểu; fixture 1/3/5, slide 2 chữ 120 ký tự + Link, 2 instance scheme-1/2, trang cao > 2 viewport.
- **KHÔNG làm:** CSS, snippet/JS, `enabled_on` (Câu hỏi 4).
- **File được phép sửa:** `sections/announcement-bar.liquid`, `sections/header-group.json`, `layout/theme.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `docs/specs/announcement-bar.md`, `docs/plans/announcement-bar.md`, `docs/tasks/announcement-bar.md`. Không stage: `templates/index.qa-announcement-bar.json`.
- **LƯU Ý riêng:**
  1. 1 thông báo không gọi 2 snippet (AC-1). ≥ 2: `autoplay` boolean, `interval` số (`docs/impact-map.md`).
  2. Mọi chevron `commandfor` = id dialog `announcement-{{ section.id }}`; group cũng in trên fixture.
  2b. Fixture 5 thông báo hiện chỉ 1 link (gitignored): người đo bổ sung tổ hợp 5 thông báo đều có Link + heading + text để đo AC-T01-P1.
  3. `max_blocks` hợp lệ ở SECTION (§13 cấm ở theme block); range 8 bước; id `heading` thành tên block (Shopify block titles, đã tra).
  4. Group JSON cần `type: header`, `name` ≤ 50 ký tự, `sections`, `order` (Shopify section-groups, đã tra).
  5. Landmark: ≥ 2 thông báo thì gốc KHÔNG `role`/`aria-label` (carousel là region); 1 thông báo thì gốc là region có nhãn (plan §5, sửa 2026-11-30). Chữ mẫu ở `default`, preset/group chỉ khai `blocks`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Cho trước fixture, Khi render, Thì 1: 0 nút, 0 dialog, 0 script carousel; 3/5: carousel bar 0 chấm, n chevron trỏ 1 dialog, n `<li>` đúng thứ tự; 0 id trùng | `qa/preview.cjs`, đếm | code-reviewer | HTML | AC-1, 2 |
| AC-T01-N2 | N | Có Link: `<a>` ở thanh và modal, nhãn rỗng → "Shop now"; không Link: 0 `<a>` | 2 tổ hợp | code-reviewer | HTML | AC-1, 2 |
| AC-T01-N3 | N | `/` và fixture: 1 header group chứa thanh, trước `<main>` | HTML | code-reviewer | trích | AC-6 |
| AC-T01-P1 | P | Section tự in 0 script/`{% style %}`; DOM (`section.querySelectorAll('*')` trong wrapper section) ≤ 32 node cố định (carousel + dialog) + ≤ 14 node/thông báo; ≤ 100 với 5 thông báo đủ Link + heading + text | đếm node, đo cả fixture 5 và tổ hợp "5 đủ link" | code-reviewer | số | AC-1, 4 |
| AC-T01-A1 | A | axe 0 (trừ `target-size`) thanh 1/3, modal mở; region, dialog, chevron có tên (1.3.1, 4.1.2) | `qa/axe-dialog.cjs` | a11y-auditor | log | AC-3 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0 error; upload OK (`/`, fixture 200); `validate_theme` sạch | lệnh | code-reviewer | log | AC-6 |
| AC-T01-R2 | R | Preset trùng default: 0 (preset section, preset block, group so `default`) | bảng so khóa | code-reviewer | bảng | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md 9) đạt, cổng lead qua. **Lượt:** code-reviewer, a11y-auditor.
- **Đầu ra:** class, id, setting id, khóa theo §4–5; bảng instance fixture.

### Task.02 — Style
- **Mục tiêu:** bố cục, chữ §6. **Agent:** css-builder (+ liquid-builder chỉ thêm class preset vào markup) · 0,5–0,75 ngày · **Đầu vào:** T01; Biên bản (1)–(3); spec §2–4.
- **Làm:** `{% stylesheet %}` §6 tầng 4; FR nền nâu, kẻ #EBEBEB, preset chữ.
- **KHÔNG làm:** markup ngoài việc thêm class preset, hover/forced-colors (04), snippet.
- **File được phép sửa:** `sections/announcement-bar.liquid` (`{% stylesheet %}`; markup CHỈ thêm class preset `body-lg`/`heading-xl`/`body-md`), `docs/foundation-requests.md`.
- **LƯU Ý riêng:**
  1. Track carousel là flex ngang scroll-snap (`carousel.liquid:122-140`): KHÔNG đổi `display`/chồng grid track hay slide (gãy cuộn + JS); hàng flex đã cao bằng slide cao nhất (Câu hỏi 2).
  2. Override snippet chỉ qua `.announcement-bar …`; ẩn prev/next < 48em: kiểm khe cột thừa không lệch tâm.
  3. base.css:726 `a` = `--stf-scheme-accent`: link thanh theo màu chữ scheme, đo cả scheme-1/2.
  4. Chữ dùng class preset có sẵn: `body-lg` trên gốc `.announcement-bar`, `heading-xl` trên tiêu đề modal, `body-md` trên link modal; không khai lại font-size/line-height/letter-spacing/weight mà class đã có. Heading của thanh chưa có preset → FR-AB-3 (ghi chưa ánh xạ).
  5. Glyph chevron 12px: nút ≥ 24×24; cột modal tối đa 45rem, 320px không tràn.
  6. Nút chevron cao bằng track carousel (`overflow: auto hidden`): vòng `:focus-visible` không được bị cắt (đo bằng ảnh focus).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | So ảnh `Sources/Announcement bar-01..03.png` ở 1440: thanh 1 dòng 36px ±2, chevron cách chữ 16px ±2, cột modal 720px ±4, kẻ giữa mục, 0 kẻ cuối; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | bảng, ảnh | AC-2 |
| AC-T02-N2 | N | Chữ 120 ký tự ở 375/320: xuống dòng, không cắt; < 48em 0 mũi tên hiển thị, chevron + pause còn | `qa/measure-carousel.cjs` + ảnh | design-fidelity-qa | rect, ảnh | AC-3, Biên bản (3) |
| AC-T02-P1 | P | CSS ≤ 2,6 KB min (đã chốt sau lần đo đầu 2.516 B min / 712 B gzip); 0 transition/animation thuộc tính layout | `node qa/minify-stylesheet.cjs ../sections/announcement-bar.liquid` | code-reviewer | byte | AC-4 |
| AC-T02-A1 | A | Tương phản chữ/link ≥ 4,5, icon + focus ring ≥ 3, scheme-1 và scheme-2 + modal, có số (1.4.3, 1.4.11) | công thức WCAG trên computed | a11y-auditor | bảng tỉ lệ | AC-3 |
| AC-T02-A2 | A | axe 0 kể cả `target-size`; mọi nút ≥ 24×24 (2.5.8); 320px và 1280px@400% 0 cuộn ngang (1.4.10) | `qa/a11y-carousel-t02.cjs`, `qa/a11y-dialog-t0204.cjs` | a11y-auditor | rect, log | AC-3 |
| AC-T02-A3 | A | Vòng focus chevron (`.announcement-bar__more:focus-visible`) hiển thị khép kín 4 cạnh, không bị overflow track cắt, scheme-1 và scheme-2 (2.4.7) | Tab thật + ảnh chụp + rect outline so rect track | a11y-auditor | ảnh, rect | AC-3 |
| AC-T02-R1 | R | 0 hard-code (màu, px chữ/khoảng ngoài ngoại lệ CLAUDE §6); file ⊆ danh sách | grep | code-reviewer | log grep | DoD 02 |
| AC-T02-R2 | R | Lặp tầng thấp: 0 khai báo lặp base.css mục 7 Reset, 8 Kiểu chữ, `:focus-visible` (base.css:453) hoặc stylesheet carousel/overlay-dialog, trừ khai báo có chú thích lý do | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor.
- **Đầu ra:** selector override, token, mã FR, số byte.

### Task.04 — Trạng thái (+ kiểm hành vi tích hợp thay Task.03)
- **Mục tiêu:** đổi slide, tạm dừng, modal, hover/focus link, forced-colors không xê dịch; xác nhận hành vi snippet trong section. **Agent:** css-builder · 0,5 ngày · **Đầu vào:** T02; kế hoạch AC-2, 3, 5; §12.
- **Làm:** CSS tầng 4: gạch chân link, căn giữa dọc trong slide, forced-colors; functional-qa soạn kịch bản editor thật.
- **KHÔNG làm:** JS, sửa snippet, markup.
- **File được phép sửa:** `sections/announcement-bar.liquid` (chỉ `{% stylesheet %}`).
- **LƯU Ý riêng:**
  1. Chữ dài đặt ở slide 2 (không phải 1): thanh phải cao ngay từ khi tải, không nhảy khi tới slide 2 (Biên bản (3)).
  2. Chevron trong slide khuất vẫn nhận Tab: dựa hành vi carousel đưa slide vào khung, không thêm `tabindex`/`inert`.
  3. n chevron cùng mở một dialog: đóng phải trả focus về ĐÚNG chevron đã bấm.
  4. Mô phỏng `shopify:block:select` không thay editor thật (nợ PRD-01/02).
  5. Hover gạch chân link thanh bọc `@media (hover: hover)` (tránh dính trên cảm ứng, tiền lệ snippets/button.liquid:191, text-link.liquid:106); `:focus-visible` để ngoài media.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Chevron (chuột, Enter, Space) ở slide 1 và 3 mở đúng 1 dialog liệt kê đủ thông báo theo thứ tự; Esc và nút đóng trả focus về chevron đã bấm; 2 instance độc lập; Chromium, Firefox, WebKit | `qa/overlay-dialog-focus.cjs` | functional-qa | log 3 engine | AC-2 |
| AC-T04-N2 | N | Autoplay đổi theo `interval` (5s, 3s), pause dừng; reduced-motion 0 tự chạy; mô phỏng `shopify:block:select` hiện đúng slide; thay outerHTML section ×3: 0 lỗi console, listener không tăng | `qa/carousel-autoplay.cjs` | functional-qa | log, số listener | AC-2, 3, 5 |
| AC-T04-N3 | N | Editor thật: thêm/xóa/kéo block, chọn block → thanh hiện đúng slide; section render lại không lỗi | kịch bản functional-qa | người dùng (CHỜ NGƯỜI) | xác nhận người dùng | AC-5 |
| AC-T04-P1 | P | CLS có nguồn trong `.announcement-bar` = 0 khi tải, đổi slide ×3, pause/play, mở/đóng modal; 1440 + 375, chặn font | `qa/cls-carousel.cjs` tall=1, `qa/cls-dialog-toggle.cjs` | perf-auditor | JSON nguồn | AC-4 |
| AC-T04-A1 | A | Link có gạch chân khi hover và focus ở thanh, luôn có ở modal (dấu hiệu ngoài màu); forced-colors: chevron, kẻ, focus ring hiện | ảnh + computed `text-decoration-line` | a11y-auditor | ảnh, log | AC-3 |
| AC-T04-R1 | R | 0 JS mới (`git diff --stat` ngoài section = 0); Lặp tầng thấp: 0 (như T02-R2) cho luật mới | diff, bảng | code-reviewer | log, bảng | DoD 04 |
**Task xong khi:** như T01 (T04-N3 cần người dùng xác nhận). **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer.
- **Đầu ra:** bảng trạng thái đã phủ, số CLS, kịch bản editor.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 ngày · **Đầu vào:** khóa T01.
- **Làm:** hoàn thiện `announcement_bar.{label,view_all,all_title,shop_now}` + nhãn schema; rà chuỗi cứng.
- **KHÔNG làm:** đổi class, markup, CSS.
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/announcement-bar.liquid` (chỉ thẻ `t`), `sections/header-group.json` (chỉ `name`).
- **LƯU Ý riêng:**
  1. Chỉ có locale `en` (2 file); không lặp khóa `carousel.*`/`accessibility.close` có sẵn.
  2. `t` tự escape giá trị nội suy, không `| escape` thêm (CLAUDE §13).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (văn bản, `aria-label`, nhãn schema); mọi khóa dùng có trong locale | grep + theme check (0 MissingTranslation) | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Chuỗi giao diện dài 1,5×: 320px 0 cuộn ngang, nhãn không cắt (1.4.10); tên chevron/region/dialog đúng (4.1.2) | sửa tạm locale ở fixture, ariaSnapshot | a11y-auditor | ảnh, snapshot | AC-3 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0 error; upload OK | lệnh | code-reviewer | log | AC-6 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.05b — Siêu nhanh: `default` dịch được (CLAUDE 12.6)
- **Agent:** liquid-builder · **File:** `sections/announcement-bar.liquid` (chỉ `default` của setting `heading`, `text` trong `{% schema %}`), `locales/en.default.schema.json`. Nhánh `fix/PRD-03-announcement-bar-default-i18n`.
- **Làm:** `default` → `t:announcement_bar.block.heading.default` / `t:announcement_bar.block.text.default`, giá trị tiếng Anh giữ nguyên chữ cũ. Preset không khai lại giá trị trùng default.
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T05b-N1 | 2 khóa có trong `en.default.schema.json`, giá trị = chữ cũ; `default` dùng `t:`; 0 chuỗi cứng khác trong `default` | code-reviewer |
| AC-T05b-R1 | Diff chỉ 2 file trên; `theme check --path .` 0 error (ValidSchemaTranslations); theme dev upload 200 | code-reviewer |

### Task.06 — Perf (cấp block)
- **Agent:** perf-auditor · 0,25 ngày · trang chủ thật (header group), không fixture.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/` mobile + desktop, ≥ 10 lần/thiết bị, cùng điều kiện với baseline `dev` @2d9eb67 (`docs/perf/baseline.json`): không hồi quy (chênh trung vị Perf ≤ 2 điểm VÀ Mann–Whitney p ≥ 0,05); 0 long task > 50 ms từ file theme; CLS ≤ 0,1. Mục tiêu dự án mobile ≥ 90 đo ở mốc template (3 trang), không ở cấp block | `qa/lighthouse-store.mjs` | perf-auditor | JSON | AC-4 |
| AC-T06-P2 | P | ≥ 2 thông báo: `carousel-slider.js` 1 request, 0 long task > 50 ms do connect (CPU ×4); 1 thông báo: 0 request; ghi `shopify theme profile` | `qa/carousel-longtask.cjs` | perf-auditor | log, trace | AC-4 |

### Task.07 — A11y (cấp block)
- **Agent:** a11y-auditor · 0,25 ngày.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | `/` thật 1440/375: axe 0 (thanh + modal mở); Tab trọn luồng prev → pause → next → chevron → modal → đóng → về chevron, không bẫy (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Playwright + axe | a11y-auditor | log | AC-3 |
| AC-T07-A2 | A | NVDA + VoiceOver: region, slide "x of y", chevron "dialog", tên modal, link đọc đúng | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-3 |

## 4. Rủi ro và điểm cần người quyết
- Hợp đồng §5 tạo 2 region lồng cùng tên (≥ 2 thông báo) và trùng tên khi nhiều instance. Mặc định: giữ §5, axe báo thì lead quyết.
- §6/§12 nói "chồng lưới slide"; track carousel là flex scroll-snap đã cao bằng slide cao nhất. Mặc định: không chồng grid, T04-P1 chứng minh.
- Header group in trên mọi trang, kể cả fixture: đo theo id instance.
- Tầng nâu/kẻ/preset chờ designer (FR), không chặn.

## 5. Câu hỏi mở
1. Landmark trùng (lead + người dùng). Mặc định: ≥ 2 thông báo thì gốc bỏ `role`/`aria-label` (carousel đã là region).
2. Bỏ "chồng lưới" ở §6 (lead). Mặc định: bỏ, dựa flex.
3. ĐÃ ĐÓNG theo Biên bản 2026-11-30: ngưỡng hồi quy Lighthouse `/` xem AC-T06-P1.
4. `enabled_on` chỉ header group (lead). Mặc định: không khai (fixture cần đặt section vào template).

## Lịch sử thay đổi
- 2026-11-30: AC-T01-P1 ngân sách DOM sửa thành ≤ 30 cố định + ≤ 14/thông báo, ≤ 100 với 5 đủ link (cũ: 15/tb, 90). Lý do: bỏ quên phần cố định carousel + dialog ≈ 28 node. Người dùng đã duyệt.
- 2026-11-30: AC-T02-P1 trần CSS sửa thành ≤ 2,6 KB min (cũ: 1,4 KB ước tính). Lý do: lần đo đầu 2.516 B min (+80%), phần lớn do override lưới carousel 5 cột (~0,7 KB) và luật danh sách modal. Người dùng đã duyệt 2026-11-30.
- 2026-11-30: Task.02 cho liquid-builder thêm class preset vào markup; LƯU Ý 4 sửa, thêm LƯU Ý 6 và AC-T02-A3 (focus chevron bị cắt, a11y-auditor phát hiện P1). Người dùng đã duyệt.
- 2026-11-30: AC-T01-P1 phần cố định ≤ 32 (cũ ≤ 30; đo bù ở T04 suy ra 31, tổng 5 đủ link 96 ≤ 100); Task.04 thêm LƯU Ý 5 hover (hover: hover). Người dùng đã duyệt.
- 2026-11-30: AC-T06-P1 đổi sang "không hồi quy so baseline (≥ 10 lần, Mann–Whitney) + 0 long task theme + CLS ≤ 0,1"; mobile ≥ 90 chuyển mốc template. Lý do: baseline không có block mobile 88,5 do TBT script Shopify. Người dùng duyệt.
