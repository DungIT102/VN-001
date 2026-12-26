# Kế hoạch PRD-01 — overlay-dialog (nguyên liệu lớp phủ dùng chung)

Spec: `docs/specs/overlay-dialog.md` (nguồn ảnh `Sources/`, không Figma). Lộ trình: `docs/tasks/_roadmap.md`.

## 0. Biên bản chốt
- 2026-11-29 · người dùng: "Ok" cho phương án duy nhất + 3 câu hỏi mặc định (lead ghi nhận là chốt; người dùng có thể phản đối trước khi builder bắt đầu).
- Phương án: snippet `overlay-dialog` render `<dialog>` (header / body cuộn / footer tùy chọn), 4 biến thể `drawer-end`, `drawer-start`, `modal`, `popup`; mở bằng invoker `command="show-modal" commandfor="<id>"`; JS nhỏ nạp MỘT lần từ layout.
- Đã loại: Popover API (không modal, không bẫy focus, nền không inert); `<div role="dialog">` + JS tự bẫy focus (JS gấp ~3, tái phát minh).
- Quyết định: (1) nút đóng một cỡ 2.25rem, luôn góc trên phải (end), nền `--stf-scheme-bg-secondary` + viền 1px `--stf-scheme-border` để ranh giới ≥ 3:1 (lệch ảnh: cart để trái, ảnh không viền); (2) < 48em: drawer 100% rộng, modal gần toàn màn, popup trải ngang đáy; (3) chuyển động: drawer trượt ngang, modal/popup + backdrop fade; chỉ theo `prefers-reduced-motion`; `animations_enable` để sau (FR).
- Lead quyết theo lộ trình: JS cart/search nạp lười qua sự kiện của dialog; header section tên `site-header`.
- 2026-11-29 (lead, G2a): thẻ script layout chuyển sang Task.03 (cùng lúc tạo file JS, tránh trỏ asset chưa có). `title` bắt buộc (ghi trong `{% doc %}`). WebKit trả focus về body sau click chuột: P2, không mở rộng hợp đồng JS. Agent được lưu script dùng lại vào `tools/qa/`.
- 2026-11-29 (người dùng "ok" — ĐÃ CHỐT, thay quyết định (1)): quyết định (1) sai số liệu — `--stf-scheme-border` chỉ ~1.24:1. Đề xuất: bỏ viền, nút đóng nhận diện bằng icon X (14.56:1 ≥ 3:1, đủ WCAG 1.4.11 vì icon là chỉ báo của nút), giữ nền như ảnh.
- 2026-11-29 (người dùng "ok", sau lần đo đầu T02-04): (a) trần CSS snippet nâng 1.5 KB → 2.8 KB minified (đo 2666 B / gzip 894 B; phần vượt là chức năng bắt buộc; giảm thêm khi FR-OD-1/2 áp dụng); (b) hợp đồng DOM: `.overlay-dialog__body` thêm `tabindex="0"` (axe `scrollable-region-focusable`; đánh đổi: thêm một điểm dừng Tab). Lead quyết: backdrop màu đen tạm (FR-OD-2); `scrollbar-gutter` không đưa vào snippet (FR-OD-3); backdrop fade 0.3s khi reduced-motion chấp nhận (chỉ opacity).
- 2026-12-26 (người dùng duyệt): trần CSS snippet nâng 2,8 lên 5 KB min (đo 4.801 B min, 1.335 B gzip sau FIX-69). Lý do: rút gọn gần như không đổi điểm Performance mà phải kiểm lại mọi nơi gọi.
- 2026-11-29 (người dùng "b", sau perf-auditor đo CLS 0.002–0.013 với thanh cuộn cổ điển, dịch ngang 15px): thêm `scrollbar-gutter: stable` vào luật khóa cuộn `html:has(dialog[data-overlay-dialog]:modal)` trong snippet; chấp nhận drawer cách mép phải ~15px (dải gutter) khi mở trên desktop có thanh cuộn cổ điển. Thay quyết định "scrollbar-gutter không đưa vào snippet". AC-T0204-P2 giữ "CLS 0".
- 2026-11-29 (người dùng "chọn 2 + 4", sau T06: lần mở lạnh có 1 long task 53–141 ms ở CPU 4× mobile): `::backdrop` làm mờ CHỈ ≥ 48em, < 48em chỉ phủ tối (opacity); khi merchant đặt `overlay_backdrop_blur` = 0 thì không khai `backdrop-filter` (FR cho css-variables phát `none` khi 0). Thay đổi CSS đi nhánh `perf/PRD-01-overlay-dialog-t06`. Nguyên nhân gốc long task đang đo tách (blur / transition / `:has()` recalc); nếu do nguyên nhân khác thì sửa thêm theo số đo.
- 2026-11-29 (người dùng "ok", THAY dòng "chọn 2 + 4" ở trên sau khi đo tách nguyên nhân): long task lần mở lạnh (trung vị 69–90 ms, CPU 4×) do Layout lần đầu của cây dialog + cache chữ, KHÔNG do blur/transition (bỏ blur 101 ms, bỏ transition 92 ms, làm ấm 48 ms). Quyết định: giữ blur mọi thiết bị như thiết kế (bỏ phương án 2); giữ phương án 4 dưới dạng FR-OD-5 (css-variables phát `none` khi `overlay_backdrop_blur` = 0) — snippet chưa đổi; AC-T06-P2 sửa thành "lần mở đầu ≤ 150 ms ở CPU 4×; từ lần thứ hai 0 long task > 50 ms; CLS (không hadRecentInput) 0"; không thêm JS làm ấm; thử `contain` ở PRD-07 với nội dung thật.
- 2026-11-29 (lead, trả lời câu hỏi doc-writer): ủy quyền trên `document` thay custom element vì (a) mỗi dialog không cần trạng thái riêng, (b) không phải init/dọn theo instance khi editor/Section Rendering thay markup, (c) JS nhỏ hơn; thẻ script ở layout (không nạp theo block) vì snippet render n lần sẽ sinh n thẻ script và overlay group sẽ có ở mọi trang. Reduced-motion: snippet không viết khối riêng, dùng base.css:450 (đặt transition 0.01ms cho mọi phần tử, trừ `::backdrop`). Impact-map: mức R lấy từ báo cáo code-reviewer T01/T0204/T03 (snippet R0→R2; `html:has(...:modal)` và layout script R4; JS R1).
- 2026-11-29 (người dùng, đóng câu hỏi mở): đường kẻ dưới header chỉ ở drawer là CỐ Ý; kích thước giữ như đề xuất (drawer `min(37.5rem,100%)`, popup 30rem, modal `min(75rem, 100% - 2×gutter)`) → FR-OD-4 (`--stf-size-600`) giữ nguyên.
- Mở (đã đóng 2026-11-29, xem dòng trên): kích thước thật chờ designer (dùng spec ước lượng: drawer `min(37.5rem, 100%)`, popup `30rem`, modal `min(75rem, 100% - 2×gutter)`); thiếu token thời lượng/easing và màu backdrop → `docs/foundation-requests.md`, tạm tầng 4 kèm `/* MOVE→base.css */`.

## 1. AC của block
1. Cho trước nút `command="show-modal" commandfor=X`, khi bấm chuột/Enter/Space, thì dialog X mở dạng modal, focus vào trong dialog, nền inert, trang không cuộn; Esc, nút đóng, bấm backdrop đều đóng và focus về nút mở — đúng trên Chromium, Firefox, WebKit, kể cả trình duyệt không hỗ trợ `command` (fallback JS).
2. Cho trước 4 biến thể, ở 1440 và 375 px, thì bố cục khớp spec mục 2–4 (drawer bám mép, cao 100dvh; modal giữa; popup góc dưới-trái desktop, trải đáy mobile; drawer 100% rộng < 48em).
3. Cho trước nội dung dài, thì chỉ body cuộn; header/footer cố định; không cuộn ngang ở 320 px/zoom 400%.
4. A11y: axe 0 vi phạm ở trạng thái mở; dialog có tên qua `aria-labelledby` (tiêu đề có thể ẩn bằng `.visually-hidden`); nút đóng có tên qua `t`, vùng chạm ≥ 24×24, icon X ≥ 3:1 so với nền nút (1.4.11; nút không viền), `:focus-visible` rõ; forced-colors thấy nút đóng và mép panel; reduced-motion: không transition transform.
5. Perf: `assets/overlay-dialog.js` ≤ 1 KB min+gzip, nạp một lần `defer`, không chặn render; CSS snippet ≤ 1.5 KB min (trần ước tính, chốt sau lần đo đầu); chuyển động chỉ `transform`/`opacity`; CLS 0 khi mở/đóng; không đọc-ghi layout xen kẽ.
6. Nhiều instance id khác nhau trên một trang chạy độc lập; theme editor thay markup section (Section Rendering) vẫn mở/đóng được (ủy quyền sự kiện trên `document`, không init theo instance).
7. `theme check --path .` 0 error; 0 chuỗi cứng; chỉ token (trừ mục FR tạm có chú thích).

Issue 5W1H: What: lớp phủ dùng chung · Why: cart/search/menu/announcement/newsletter cần cùng một hành vi modal đạt a11y, tiết kiệm JS · Where: snippet + asset + layout · Who: liquid/css/js-builder · When: trước PRD-03 · How: `<dialog>` gốc + invoker commands.

## 2. File và chủ sở hữu
| File | Việc | Chủ | Task |
|---|---|---|---|
| `snippets/overlay-dialog.liquid` (mới) | `{% doc %}`, markup, tham số | liquid-builder | 01 |
| `snippets/overlay-dialog.liquid` | `{% stylesheet %}` (tầng 3) | css-builder | 02, 04 |
| `assets/overlay-dialog.js` (mới) | fallback `command`, đóng khi bấm backdrop, phát sự kiện | js-builder | 03 |
| `layout/theme.liquid` | thêm `<script src="{{ 'overlay-dialog.js' \| asset_url }}" defer></script>` trước `</body>` (hoặc trong head, defer) | liquid-builder | 01 (thẻ) |
| `locales/en.default.json` | khóa `accessibility.close` ("Close") | liquid-builder | 01, 05 |
| `docs/foundation-requests.md` (mới) | FR token thời lượng/easing, màu backdrop, `scrollbar-gutter` | css-builder ghi | 02 |
| `sections/qa-overlay-dialog.liquid`, `templates/index.qa-overlay-dialog.json` | fixture 4 biến thể + nội dung dài (gitignored, KHÔNG stage) | liquid-builder | 01 |
Không động: `assets/base.css`, `snippets/css-variables.liquid`, `config/*`, `snippets/icon.liquid` (chỉ gọi).

## 3–4. Tham số snippet (không có schema)
`id` (bắt buộc, duy nhất) · `variant` (`drawer-end` mặc định | `drawer-start` | `modal` | `popup`) · `title` (chuỗi đã dịch) · `title_hidden` (bool) · `content` (HTML capture) · `footer` (HTML capture, tùy chọn) · `scheme` (id color scheme; mặc định drawer → `settings.drawer_color_scheme`, modal/popup → `settings.modal_color_scheme`) · `class`.

## 5. Hợp đồng DOM
```
<dialog id="{id}" class="overlay-dialog overlay-dialog--{variant} color-{scheme}" aria-labelledby="{id}-title" data-overlay-dialog>
  <div class="overlay-dialog__panel">
    <div class="overlay-dialog__header">
      <h2 id="{id}-title" class="overlay-dialog__title[ visually-hidden]">{title}</h2>
      <button type="button" class="overlay-dialog__close" command="close" commandfor="{id}" aria-label="{{ 'accessibility.close' | t }}">{% render 'icon', name: 'close' %}</button>
    </div>
    <div class="overlay-dialog__body" tabindex="0">{content}</div>
    [<div class="overlay-dialog__footer">{footer}</div>]
  </div>
</dialog>
```
Nút mở (ở file của nơi dùng): `<button type="button" command="show-modal" commandfor="{id}" aria-haspopup="dialog">`. Dialog là top layer: không cần z-index.

## 6. Hợp đồng CSS (nhà của từng quy tắc)
| Nhóm quy tắc | Tầng | Nhà |
|---|---|---|
| Khung panel, 4 biến thể, header/body/footer, nút đóng, responsive 48em | 3 | `{% stylesheet %}` của snippet |
| `::backdrop` blur/opacity | 3 | đọc `--stf-overlay-backdrop-blur`, `--stf-overlay-backdrop-opacity` (đã có, css-variables:309–310) |
| Khóa cuộn: `html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden }` | 3 | snippet (CSS thuần, không JS) |
| Chuyển động `@starting-style` + `transition-behavior: allow-discrete` (transform/opacity) | 3 | snippet; thời lượng/easing tạm tầng 4 `/* MOVE→base.css */` chờ FR |
| Màu backdrop | FR | tạm `color-mix` từ `--stf-scheme-text` kèm chú thích MOVE |
| Lặp reset `dialog { margin:auto; color; background }` của base.css:285 | — | KHÔNG lặp; chỉ ghi đè thứ cần (vị trí, kích thước) |
Không `{% style %}` (snippet không có setting theo instance).

## 7. Hợp đồng JS (`assets/overlay-dialog.js`)
- Không custom element; ủy quyền `click` trên `document` (chịu editor nạp lại, nhiều instance).
- Fallback khi `!('command' in HTMLButtonElement.prototype)`: `[commandfor]` + `command="show-modal"|"close"` → `showModal()`/`close()`.
- Bấm backdrop (target là chính `dialog[data-overlay-dialog]`) → `close()`.
- Phát `overlay:open` / `overlay:close` (bubbles, `detail.id`) trên dialog để cart/search nạp lười.
- Không ghi style inline, không đọc layout.

## 8. Ảnh/asset: không ảnh. Icon `close.svg` qua snippet `icon`.
## 9. Ngân sách: JS ≤ 1 KB gzip (một lần, mọi trang) · CSS ≤ 1.5 KB min · DOM ≤ 10 node/instance · request +1 (JS) · CLS 0.
## 10. Phạm vi ảnh hưởng: `layout/theme.liquid` (mọi trang: +1 script defer); snippet mới chưa có nơi gọi ngoài fixture. Người dùng sau: PRD-03, 05, 07, 09, 10.
## 11. Kiểm thử: `http://127.0.0.1:9239/?view=qa-overlay-dialog`; 4 biến thể × 1440/375 × scheme 1/2 × nội dung ngắn/dài; Chromium/Firefox/WebKit; ép thiếu `command` (xóa prototype) để thử fallback; editor: chưa có (nợ ở PRD-03).
## 12. Rủi ro: kích thước ước lượng từ ảnh có scale; `@starting-style` chưa có ở trình duyệt cũ (chỉ mất hiệu ứng, không mất chức năng).
