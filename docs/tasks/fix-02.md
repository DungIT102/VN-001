# FIX-02 — kế hoạch task: trả focus về nút mở của overlay-dialog
Nguồn: yêu cầu người dùng 2026-11-30, `assets/overlay-dialog.js`, `docs/impact-map.md` dòng 9–10, `docs/reports/overlay-dialog.md:30`. Lập: task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh rút gọn, một task `t01` (tầng 03). Không markup/CSS/schema/chuỗi mới nên 01, 02, 04, 05 N/A; 06/07 N/A cấp fix (hồi quy ở mốc template). File dùng chung (PRD-03/05/07/09/10) nên vẫn đủ lượt functional-qa + a11y-auditor + code-reviewer.
**Rủi ro perf:** (a) ảnh LCP: không · (b) JS lúc tải: có, nạp mọi trang, ngân sách +≤ 150 B min+gzip · (c) xê dịch: không (chỉ `focus()`) · (d) file mọi trang: byte đọc được bằng esbuild → perf-auditor cấp block: không.

| Task | Áp dụng | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| t01 | 03 | js-builder | `assets/overlay-dialog.js` | 2–4 giờ (chưa hiệu chỉnh) | Chồng lên `fix/PRD-03-announcement-bar-p2-cleanup`; CSS Task.04 PRD-03 chưa commit: KHÔNG stage | `fix/FIX-02-overlay-dialog-focus-return` |

AC block: không có (FIX); nguồn AC là yêu cầu người dùng, DoD tầng 03, hợp đồng sự kiện trong impact-map.

## 3. Task.01 — Hành vi (JS)
- **Mục tiêu:** đóng `dialog[data-overlay-dialog]` (Esc, nút đóng, backdrop) thì focus về đúng nút đã mở, mở bằng chuột/Enter/Space, có hoặc không có Invoker Commands. · **Agent:** js-builder · **Ước tính:** 2–4 giờ.
- **Đầu vào:** `opener` chỉ gán ở nhánh fallback (`hasCommand` false); nhánh trả focus bỏ qua khi active có `tabIndex >= 0` (track carousel, WebKit).
- **Làm:** (1) ghi `opener` cho MỌI đường mở, kể cả native, trong listener `click` trước `if (hasCommand) return`, chỉ khi nút có `command=show-modal` và `commandfor` trỏ tới dialog khớp selector; (2) đổi điều kiện trả focus theo LƯU Ý 2; (3) giữ delegated trên document, `overlay:open`/`overlay:close`, `detail.id`.
- **KHÔNG làm:** sửa markup/CSS/snippet/section/locale, carousel, thêm `tabindex`, thêm phụ thuộc, sửa `docs/` ngoài file này (doc-writer lo).
- **File được phép sửa:** `assets/overlay-dialog.js`, `docs/tasks/fix-02.md`.
- **LƯU Ý:**
  1. WebKit không focus nút khi nhấn chuột: không dựa `activeElement` lúc mở; lấy nút từ `event.target.closest('[commandfor]')` (reports/overlay-dialog.md:30).
  2. Điều kiện không cướp focus (đề xuất, câu hỏi 1): trả focus ở tác vụ kế sau `close`, TRỪ khi `opener.isConnected` false, hoặc có `pointerdown`/`keydown` của người dùng ngoài dialog sau `close` (không dùng `focusin`: trình duyệt tự đặt focus khi đóng cũng sinh `focusin`; keydown Esc xảy ra trước `close` nên không tính). Bỏ điều kiện `tabIndex >= 0` (gốc lỗi).
  3. n nút cùng `commandfor`: mỗi lần mở ghi đè `opener`; đóng xong đặt `null`.
  4. Editor thay `outerHTML` section làm nút cũ bị gỡ: `isConnected` false thì bỏ qua, không ném lỗi.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Sau đóng, `activeElement` là đúng nút đã mở: {chuột, Enter, Space} × {Esc, nút đóng, backdrop} × Chromium/Firefox/WebKit, fixture `/?view=qa-overlay-dialog` | `tools/qa/overlay-dialog-focus.cjs` mở rộng nếu thiếu, 27 tổ hợp, 0 lệch | functional-qa | log từng tổ hợp | Yêu cầu |
| AC-T01-N2 | N | Announcement-bar (≥ 2 chevron cùng `commandfor`): mở chuột từng nút, đóng 3 cách, focus về chính nút đó, không phải `DIV.carousel__track` | `announcement-bar-t04.cjs` + kịch bản chuột WebKit ≥ 8 lần, 0 lệch; thêm Chromium, Firefox | functional-qa | log `activeElement` | Yêu cầu |
| AC-T01-N3 | N | Sau đóng, người dùng click/Tab sang phần tử khác thì focus ở lại đó; xoá nút mở trước khi đóng thì 0 lỗi | Playwright: đóng, `pointerdown` ngoài, chờ 100 ms, kiểm `activeElement`; 0 pageerror | functional-qa | log | LƯU Ý 2, 4 |
| AC-T01-N4 | N | `overlay:open`/`overlay:close` bắn đúng 1 lần mỗi lần mở/đóng, `detail.id` đúng; thay `outerHTML` section 3 lần rồi mở/đóng vẫn 1 lần | `overlay-dialog-behavior.cjs` + đếm sự kiện; chạy cả nhánh native và nhánh giả (xoá `command` khỏi prototype bằng `addInitScript`) | functional-qa | đếm = 1 | impact-map |
| AC-T01-P1 | P | Tăng ≤ 150 B min+gzip | esbuild `--minify` trong `tools/`, Node `zlib` gzip -9, trước và sau | code-reviewer | hai số byte | Ngân sách yêu cầu |
| AC-T01-A1 | A | Mở bằng Enter/Space, đóng bằng Esc: nút nhận focus và `:focus-visible` đúng (vòng ≥ 3:1, 2.4.7), Tab kế tiếp đi từ nút (2.4.3); đóng sau mở bằng chuột không hiện vòng thừa | Playwright `matches(':focus-visible')` true (bàn phím) / false (chuột), 3 engine | a11y-auditor | log + ảnh | WCAG 2.4.3, 2.4.7 |
| AC-T01-R1 | R | `git diff --name-only` chỉ `assets/overlay-dialog.js` + `docs/tasks/fix-02.md`; 0 console error/pageerror trong kịch bản N; `shopify theme check --path .` 0 error | git, log console, theme check | code-reviewer | lệnh + kết quả | DoD tầng 03 |
| AC-T01-R2 | R | Listener vẫn trên `document` (0 `addEventListener` trên dialog/nút), 0 phụ thuộc mới | đọc diff | code-reviewer | file:dòng | CLAUDE.md mục 7 |

Nhóm A khác (aria, markup) không áp dụng: không đổi markup. **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE.md mục 9), cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer, functional-qa, a11y-auditor (một lượt song song).
- **Đầu ra bàn giao:** hợp đồng không đổi (`overlay:open`/`overlay:close` bubbles, `detail.id`, `command=show-modal|close` + `commandfor`); hành vi mới: focus trả về nút mở mọi đường. doc-writer (nhánh tài liệu sau): cập nhật `docs/overlay-dialog-js.md` (quy tắc trả focus, điều kiện không cướp), `docs/impact-map.md` dòng 9–10 (kiểm lại PRD-03 ở mốc template), đóng ghi chú "hành vi trình duyệt" ở `docs/reports/overlay-dialog.md:30`.

## 3b. Task.02 — follow-up (P2 sau review)
- **Mục tiêu:** đóng 2 P2 code-reviewer của Task.01. · **Agent:** js-builder · **Ước tính:** 1–2 giờ (chưa hiệu chỉnh). · **Nhánh:** `fix/FIX-02-overlay-dialog-focus-followup` xếp chồng lên `feat/PRD-03-announcement-bar-t04-states` @e412146.
- **Đầu vào:** `assets/overlay-dialog.js` sau Task.01 (opener cho mọi đường mở; trả focus sau `close`).
- **Làm:** (1) `overlay:close` thành `cancelable: true`; consumer gọi `event.preventDefault()` thì KHÔNG trả focus về nút mở; ghi `doc.activeElement` ngay trước dispatch, sau dispatch nếu đã đổi sang phần tử ngoài dialog (handler tự chuyển focus đồng bộ) thì không trả focus. (2) Sau click mở, ở tác vụ kế (hoặc microtask sau activation) nếu dialog vẫn không `open` thì xóa `opener`/`byPointer`.
- **KHÔNG làm:** dùng điều kiện `tabIndex` (gốc lỗi Task.01); đổi tên/`detail.id` của `overlay:open`/`overlay:close`; thêm listener ngoài `document`; sửa markup/CSS/locale; sửa `docs/` ngoài file này.
- **File được phép sửa:** `assets/overlay-dialog.js`, `docs/tasks/fix-02.md`.
- **LƯU Ý:**
  1. WebKit tự đặt focus SAU sự kiện close (tác vụ kế): phép so `activeElement` trước/sau dispatch đồng bộ không bị ảnh hưởng.
  2. Handler đổi focus BẤT ĐỒNG BỘ không được bảo vệ: phải dùng `preventDefault()`; ghi vào tài liệu cho doc-writer.
  3. Click mở bị `preventDefault` (listener capture trên nút) thì dialog không mở: `opener` cũ không được sống sang lần mở/đóng khác bằng JS.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Handler `overlay:close` gọi `preventDefault()` thì focus không về nút mở, ở lại nơi handler đặt/không bị kéo; handler gọi `.focus()` đồng bộ vào phần tử ngoài dialog thì focus ở lại đó; không handler thì về nút mở như Task.01 | Playwright 3 kịch bản × nhánh native và fallback × Chromium/Firefox/WebKit, 0 lệch | functional-qa | log `activeElement` | P2 review #1 |
| AC-T02-N2 | N | Click mở bị `preventDefault` (listener capture trên nút) thì dialog không mở; sau đó mở/đóng dialog khác bằng JS (`showModal()`/`close()`) thì focus KHÔNG nhảy về nút cũ | Playwright 3 engine, 0 lệch | functional-qa | log `activeElement` | P2 review #2 |
| AC-T02-N3 | N | Hồi quy: ma trận Task.01 (N1, N2, A1) vẫn ĐẠT | Chạy lại `fix02.cjs` của a11y-auditor + script N1/N2 Task.01, 0 lệch | functional-qa + a11y-auditor | log | AC-T01-N1, N2, A1 |
| AC-T02-P1 | P | Tổng tăng so HEAD trước FIX-02 (582 B gzip) ≤ 150 B | esbuild `--minify` + gzip -9, trước và sau | code-reviewer | hai số byte | AC-T01-P1 |
| AC-T02-R1 | R | Chỉ sửa file được phép; listener chỉ trên `document`; `shopify theme check --path .` 0 error; `validate_theme` sạch | `git diff --name-only`, đọc diff, theme check, validate_theme | code-reviewer | lệnh + kết quả, file:dòng | DoD tầng 03 |

Nhóm A: không áp dụng riêng (hồi quy 2.4.3/2.4.7 nằm ở AC-T02-N3). **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer, functional-qa, a11y-auditor.
- **Đầu ra bàn giao:** doc-writer ghi hợp đồng `overlay:close` cancelable (preventDefault chặn trả focus; handler đổi focus đồng bộ được phát hiện; bất đồng bộ phải dùng preventDefault) vào `docs/overlay-dialog-js.md`.

## 4. Rủi ro
PRD-05/07/09/10 chưa build: kiểm qua fixture, hồi quy thật ở các block đó. Mặc định giữ cuộn mặc định của `focus()`; chỉ thêm `preventScroll` nếu đo thấy CLS.

## 5. Câu hỏi mở
1. Lead/người dùng: định nghĩa "cố ý chuyển focus" ở LƯU Ý 2 đủ chưa? Mặc định: đủ.
2. Lead: thêm Safari thật (CHỜ NGƯỜI)? Mặc định: không, WebKit Playwright đủ.

## Lịch sử thay đổi
- 2026-11-30: lập bản DỰ THẢO.
- 2026-11-30: thêm Task.02 follow-up (overlay:close cancelable + phát hiện handler đổi focus đồng bộ; xóa opener khi dialog không mở). Người dùng duyệt.
- 2026-11-30: LƯU Ý 2 bỏ tín hiệu focusin (trình duyệt tự đặt focus khi đóng sinh focusin, chặn đúng ca lỗi); chỉ pointerdown/keydown của người dùng sau close (lead).
