# fix-header-shadow — kế hoạch task (FIX-22)
Nguồn: `docs/plans/fix-header-shadow.md` (ĐÃ CHỐT 2026-12-17; không có spec Figma, nguồn là góp ý test tay của người dùng), 2026-12-17, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ, gộp tối thiểu. (1) có JS (`site-header.js` ghi `data-stuck`) → vi phạm nhanh; (2) chỉ sửa file riêng của site-header, không file dùng chung: đạt; (3) 0 setting; trạng thái đổi giao diện: 3 (không bóng ở đầu trang/trong suốt/ẩn, có bóng khi dính) → đạt; (4) không ảnh LCP; (5) không dữ liệu product. Một vi phạm đủ chuyển sang đầy đủ, nhưng việc nhỏ nên chỉ MỘT task code `t02-03` (một nhánh, một commit): js-builder làm trước, css-builder làm sau, trong cùng task.
| Lựa chọn | Được | Mất |
|---|---|---|
| Một task `t02-03` (đề xuất) | 1 nhánh, 1 lượt kiểm, ít hạn mức | JS và CSS cùng một cổng: JS sai thì CSS chờ |
| Tách t03 (JS) + t02 (CSS) | cổng riêng | 2 nhánh, 2 lượt kiểm cho ~0,3 ngày việc |
Đề xuất: gộp; mất chấp nhận được vì hai phần chỉ kiểm được cùng nhau (CSS không quan sát được khi chưa có `data-stuck`).
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP: không, không đổi markup/ảnh · (b) JS lúc tải: có nhỏ, `site-header.js` đã `defer` nạp khi sticky, thêm ≤ 150 B gz, không thêm request · (c) xê dịch: có, bóng đổi lúc cuộn (box-shadow không đổi box; đo CLS bằng script) · (d) file nạp mọi trang: có (`site-header.liquid`/`.js` ở mọi trang qua header group). perf-auditor cấp block: **không**: byte/listener đọc được → code-reviewer; CLS và long task đo trên fixture → design-fidelity-qa (`site-header-cls.cjs`, `site-header-longtask.cjs`); điểm Lighthouse ở mốc template.
**Ước tính:** 0,3–0,5 ngày (JS 0,15–0,25; CSS 0,15–0,25); ước tính ban đầu, chưa hiệu chỉnh.
| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | N/A: không đổi markup/schema/setting (kế hoạch §2, §3) | — | — | 0 | — | — |
| 02 Style + 03 Hành vi (`t02-03`) | có | js-builder rồi css-builder | `assets/site-header.js`, `sections/site-header.liquid` (chỉ `{% stylesheet %}` + `{% comment %}` trên thẻ) | 0,3–0,5 | không | `fix/FIX-22-header-shadow-t02-03-sticky-shadow` |
| 04 Trạng thái | gộp vào `t02-03`: 3 trạng thái là chính tính năng | — | — | — | — | — |
| 05 i18n | N/A: 0 chuỗi/khóa mới | — | — | 0 | — | — |
| 06/07 | mốc template, không lập cấp block | — | — | — | — | — |

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| B1 không viền, không bóng ở scrollY 0 (đặc và trong suốt) | N1 | N |
| B2 dính + đã cuộn có bóng; về đầu hết; đúng khi `hide_on_scroll` tắt | N2, N3 | N |
| B3 `data-hidden`/trong suốt/sticky tắt: không bóng | N4, N5 | N |
| B4 CLS 0, 0 long task mới, không đọc sau ghi | P1, P2, P3 | P |
| B5 axe 0, forced-colors dùng được | A1, A2 | A |
| B6 theme check, §0.5, không lặp base.css | R1–R4 | R |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 N/A → `t02-03` (JS trước, CSS sau, một commit) → (06/07 ở mốc template). Không phụ thuộc block chưa merge (nhánh từ `dev`).
**Cần storefront** (theme dev do người dùng bật, hiện tắt): N1–N5, P1–P2, A1–A2; chưa bật thì CHƯA KIỂM, ghi nợ kiểm (quyền cả dự án). Mỗi lượt kiểm một agent, tối đa 2 AC, trần ~22 lượt; 429/`blocked.json` → CHƯA KIỂM (CLAUDE §13).

## 3. Chi tiết từng task

### Task.01 / 05 — N/A
01: không đổi markup, schema, setting id (kế hoạch §3, §4). 05: không chuỗi mới. Doc (`docs/site-header-liquid.md`, `docs/site-header-js.md`, `docs/impact-map.md`) do doc-writer ở nhánh C2.

### Task.02-03 — Bóng khi dính (JS rồi CSS)
- **Mục tiêu:** `<site-header data-stuck>` khi header đang dính VÀ trang đã cuộn; CSS bỏ viền dưới và vẽ bóng chỉ khi `data-stuck`, không `data-hidden`, không trong suốt. **Agent:** js-builder (bước 1) rồi css-builder (bước 2) · 0,3–0,5 ngày · **Đầu vào:** kế hoạch §3–§6; `assets/site-header.js` (IO `observe`, scroll rAF chỉ khi `data-hide-on-scroll`); `site-header.liquid` dòng 175–183 (viền), 288 (`data-hidden`), 292–316 (trong suốt).
- **Làm:** (1) JS: ghi/gỡ `data-stuck` theo định nghĩa ở LƯU Ý 1, kể cả khi `hide_on_scroll` tắt; chọn cơ chế rẻ nhất, nêu lý do trong báo cáo; (2) `disconnectedCallback` dọn mọi thứ mới; (3) CSS: xóa `border-bottom` của `.site-header__bar` (dòng 182) và `border-color: currentcolor` (dòng 303); (4) CSS: `box-shadow: var(--stf-shadow-sm)` trên `.site-header__bar` khi `[data-stuck]`, loại trừ `[data-hidden]` và trạng thái trong suốt (`:not([data-solid])` dưới `body:has(...)`); (5) ghi chú CSS mới trong `{% comment %}` trên thẻ, mỗi dòng mở bằng selector.
- **KHÔNG làm:** JSON template/group (9 file JSON đang M là chỉnh sửa của người dùng: KHÔNG đụng, KHÔNG stage); schema/locale/setting; `base.css`, `css-variables`; JS đặt style bóng; chú thích trong `{% stylesheet %}`; `animation-timeline`/scroll-state (kế hoạch §0); đổi `.site-header__icon` border hover.
- **File được phép sửa:** `sections/site-header.liquid` (chỉ `{% stylesheet %}` và `{% comment %}` ngay trên), `assets/site-header.js`, `docs/specs/fix-header-shadow.md` (nếu có), `docs/plans/fix-header-shadow.md`, `docs/tasks/fix-header-shadow.md`.
- **LƯU Ý riêng:**
  1. Header group thật: countdown (tắt) + announcement-bar + site-header; header chỉ dính sau khi bar trôi hết. "Dính" = scrollY > 0 VÀ scrollY ≥ A (A = tổng `offsetHeight` các `.shopify-section` đứng trước wrapper, như vòng lặp `limit` đang có). KHÔNG dùng `getBoundingClientRect().top` của wrapper: khi `data-hidden` hoặc đang trượt, `translateY(-100%)` làm top âm và cho kết quả sai. Trạng thái phải đúng ngay khi kết nối (trang tải lại ở vị trí đã cuộn), không chờ lần cuộn đầu; chiều cao bar đổi (nhiều dòng ở 375, editor thêm/gỡ section phía trên) vẫn đúng ở lần cuộn kế (kế hoạch §3).
  2. Bỏ viền: `--stf-sh-height` có thể đổi 1 px; nơi đọc: lề âm header trong suốt (dòng 294) và drawer "below" (`--stf-md-top/bottom`, FIX-06; `docs/impact-map.md` dòng `--stf-sh-height`). Kiểm cao header = 56 px ở 1440/375.
  3. Header trong suốt trên hero ở scrollY > 0 vẫn trong suốt (chưa `data-solid`): không bóng. `data-solid` mới có bóng. Đừng suy "trong suốt" từ `data-stuck`.
  4. Đọc layout rồi ghi attribute trong cùng rAF, đọc trước ghi sau; tái dùng rAF của listener cuộn nếu có (không thêm listener thứ hai); `sticky` tắt thì JS không nạp, 0 bóng (CLAUDE §7).
  5. Bóng chuyển tức thời hoặc ngắn; thuộc tính `box-shadow` chỉ chấp nhận hiệu ứng ngắn, vùng nhỏ và phải tôn trọng `prefers-reduced-motion` (CLAUDE §6). Bóng ở `.site-header__bar` nằm trong wrapper trượt: header ẩn thì bóng trượt cùng, vẫn loại trừ `[data-hidden]` để không lộ cạnh.
  6. Ngân sách: JS +≤ 150 B gz, CSS +≤ 60 B min (trần ước tính, chốt sau lần đo đầu; vượt ≤ 20% lead chốt một câu).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-03-N1 | N | Cho `sticky` bật, `/` (group thật) và `/?view=qa-site-header`, 1440×900 và 375×812, scrollY 0, cả trạng thái đặc (fixture không hero) và trong suốt (trang có slideshow hero đầu): `getComputedStyle(.site-header__bar)` `border-bottom-width` = `0px` VÀ `box-shadow` = `none`; không có `data-stuck` | Playwright qua `tools/qa/preview.cjs`, script mới `tools/qa/site-header-shadow.cjs` + dòng README | functional-qa | bảng computed (2 URL × 2 viewport × 2 trạng thái) | AC-B1 |
| AC-T02-03-N2 | N | Cuộn tới A+200 px (A = tổng `offsetHeight` các `.shopify-section` đứng trước header trong group, đọc lúc đo), header hiện, đã `data-solid` hoặc fixture không hero: `data-stuck` có và `box-shadow` ≠ `none` (bằng `--stf-shadow-sm`); cuộn lại 0: `data-stuck` mất, `box-shadow` = `none`. Ranh giới: scrollY = A−10 (đã cuộn nhưng chưa dính): `none` | như N1, thêm `data-hide-on-scroll` tắt/bật; Không tính: lúc `data-hidden` (N4) | functional-qa | số scrollY, A, computed | AC-B2 |
| AC-T02-03-N3 | N | Với `hide_on_scroll` TẮT, làm như N2 (cuộn A+200 rồi về 0): kết quả giống hệt; và đổi chiều cao announcement-bar (đặt `min-height` tạm 120 px bằng `page.evaluate`) rồi cuộn lại: bóng xuất hiện đúng ở ngưỡng A mới ±2 px | đặt `data-hide-on-scroll` bằng bỏ attribute trên element hoặc sửa tạm group (trả lại, không stage) | functional-qa | số ngưỡng trước/sau | AC-B2 |
| AC-T02-03-N4 | N | Hide_on_scroll bật, cuộn xuống 600 px (header `data-hidden`): `box-shadow` của bar vẫn `none` (đọc computed); cuộn lên một chút, header hiện: `box-shadow` ≠ `none`; trên hero trong suốt ở scrollY 300 (chưa `data-solid`): `none` | cuộn bằng `mouse.wheel` (CLAUDE §13), `settle()` trước đọc | design-fidelity-qa | bảng computed 3 trạng thái | AC-B3 |
| AC-T02-03-N5 | N | Với `sticky` TẮT (đổi tạm `settings.sticky` trong `sections/header-group.json`, trả lại, không stage; hoặc xóa `data-sticky` + chặn `site-header.js` bằng `page.route`): sau cuộn 600 px `box-shadow` = `none` ở mọi vị trí, 0 lỗi console | Playwright | design-fidelity-qa | computed, log console | AC-B3 |
| AC-T02-03-P1 | P | CLS = 0 khi đổi trạng thái bóng: cuộn qua ngưỡng dính ×3 và ẩn/hiện ×3 ở 1440 và 375; `offsetHeight` của `site-header` = 56 px (±0) trước/sau bỏ viền | `node qa/site-header-cls.cjs "/?view=qa-site-header" 1440 900` (và 375 812), chặn font | design-fidelity-qa | CLS, cao header | AC-B4 |
| AC-T02-03-P2 | P | 0 long task > 50 ms do `site-header.js` (connect + 20 lần cuộn, CPU ×4); JS gz tăng ≤ 150 B so với trước FIX | `node qa/site-header-longtask.cjs "/?view=qa-site-header" 4 3 20`; `node qa/js-size.cjs ../assets/site-header.js` trước/sau | design-fidelity-qa (long task), code-reviewer (byte) | số long task, byte | AC-B4 |
| AC-T02-03-P3 | P | Trong `site-header.js` mới: 0 đọc layout (`getBoundingClientRect`, `offsetHeight`) sau ghi attribute trong cùng khối rAF; số `addEventListener('scroll'` ≤ 1; 0 `setInterval`; CSS +≤ 60 B min | đọc code + `grep`; `node qa/css-size.cjs ../sections/site-header.liquid` trước/sau | code-reviewer | file:dòng, byte | AC-B4 |
| AC-T02-03-A1 | A | Header ở vị trí nghỉ (phần tử cuộn vào giữa viewport, `settle()`), có bóng và không bóng, 1440 và 375: axe 0 vi phạm mọi mức kể cả minor, phạm vi `site-header`; tương phản chữ/icon header không đổi (1.4.3, 1.4.11); 0 `outline` bị mất ở focus | `node qa/axe-scope.cjs` hoặc `node qa/site-header-a11y.cjs <outDir> "/?view=qa-site-header"` | a11y-auditor | báo cáo axe | AC-B5 |
| AC-T02-03-A2 | A | `emulateMedia({forcedColors:'active'})`, scrollY A+200: header đọc được, logo/menu/icon hiện, Tab đi hết các điều khiển header, focus nhìn thấy (2.4.7); bóng bị bỏ là chấp nhận | Playwright + ảnh chụp | a11y-auditor | ảnh, Tab order | AC-B5 |
| AC-T02-03-R1 | R | `git diff --stat` ⊆ danh sách; `site-header.liquid` chỉ đổi trong `{% stylesheet %}`/`{% comment %}` trên; 0 chú thích trong `{% stylesheet %}`; `theme check --path .` 0 error; `validate_theme` sạch; 9 file JSON đang M không có trong diff của nhánh | `git diff --stat`, `node tools/qa/stylesheet-comments.cjs`, lệnh | code-reviewer | log | AC-B6 |
| AC-T02-03-R2 | R | 0 khai báo lặp luật `base.css` mục 7 Reset, 8 Kiểu chữ hay snippet tầng 3 được render (trừ khai báo có chú thích lý do); 0 hard-code màu/độ đậm bóng (dùng `--stf-shadow-sm`); 0 `!important`; CSS đúng tầng 4 | bảng khai báo → dòng base.css; `grep` | code-reviewer | bảng, grep | AC-B6, DoD 02 |
| AC-T02-03-R3 | R | Code sạch: §0.5 luật 1–5 không còn P1: JS chỉ ghi `data-stuck` (không `style`, không chuỗi markup); CSS không đổi hành vi; hợp đồng `data-stuck` đúng kế hoạch §3 (chỉ JS ghi, chỉ CSS site-header đọc); `disconnectedCallback` dọn mọi listener/observer/rAF mới; hàm ≤ ~40 dòng, lồng ≤ 3 | đọc diff, bảng "Luật §0.5 → kết quả" | code-reviewer | bảng | DoD 03, AC-B6 |
| AC-T02-03-R4 | R | 0 setting/khóa locale/schema mới (`git diff` 0 dòng ở `{% schema %}` và `locales/`) | `git diff` | code-reviewer | diff | AC-B6, CLAUDE §0.2 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
**DoD tầng:** CLAUDE.md mục 9; ngân sách JS +≤ 150 B gz, CSS +≤ 60 B min, DOM 0, request 0.
**Lượt kiểm chứng:** code-reviewer (P3, P2-byte, R1–R4); functional-qa (lượt 1: N1+N2; lượt 2: N3); design-fidelity-qa (lượt 1: N4+N5; lượt 2: P1+P2-long task); a11y-auditor (A1+A2, sau design-fidelity-qa, không song song storefront). Không gọi perf-auditor.
**Đầu ra bàn giao:** thuộc tính `<site-header data-stuck>`; viền dưới bar đã bỏ; token `--stf-shadow-sm`; cao header 56 px không đổi; tài liệu cho doc-writer: `docs/site-header-liquid.md`, `docs/site-header-js.md`, `docs/impact-map.md` (dòng `--stf-sh-height`).

### Task.06 / 07 — mốc template
Cấp block không lập: header ở mọi trang, điểm Lighthouse (Accessibility 100, Performance ≥ 91) đo ở mốc template; NVDA/VoiceOver cho người dùng ở mốc cuối.

## 4. Rủi ro và điểm cần người quyết
- Cơ chế "dính" lệch khi bar đổi cao: N3 phủ; cách đo ở LƯU Ý 1.
- Bỏ viền làm header liền nền ở đầu trang: người dùng đã chấp nhận (Biên bản).

## 5. Câu hỏi mở
1. Bóng đặt trên `.site-header__bar` (đề xuất, nơi viền cũ nằm) hay wrapper `.shopify-section`? Lead; mặc định: bar. AC đọc computed của bar.
2. Fixture có hero trong suốt cho N1/N4: dùng `/` nếu section đầu có `data-transparent-header-ready`, không thì `/?view=qa-site-header`? Lead; mặc định: ghi URL dùng trong bằng chứng.
3. Theme dev đang tắt: người dùng bật, hoặc ghi nợ kiểm (quyền đã có)? Người dùng; mặc định: ghi nợ kiểm.

Lịch sử: 2026-12-17 bản đầu. 2026-12-17 lead duyệt G2a: đổi cách đo "dính" từ rect wrapper sang tổng chiều cao phía trên (transform làm rect sai), thêm yêu cầu đúng ngay khi kết nối; chốt câu 1 = bóng trên `.site-header__bar`, câu 2 = ghi URL đã dùng.
