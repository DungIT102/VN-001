# menu-drawer.js — lý do, giải pháp, ưu nhược điểm

File: `assets/menu-drawer.js`
Liên quan: [menu-drawer-liquid.md](menu-drawer-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/menu-drawer-styles.md` · task `docs/tasks/menu-drawer-styles.md` · báo cáo `docs/reports/menu-drawer-styles.md`

Custom element `<menu-drawer>` (PRD-05b). Snippet `menu-drawer.liquid` render sẵn menu dạng accordion `<details>`; file này, khi chạy, đổi accordion thành drill-down: mỗi mục có cấp con mở ra một panel thay cho panel hiện tại, có nút Back. Viết tay, không build, không sinh bằng script. Người đọc nó: trình duyệt (nạp bằng `<script src defer>` do snippet in ngay sau `</menu-drawer>`) và `{% stylesheet %}` của snippet (đọc các thuộc tính nó đặt).

## 0. Tóm tắt và trước khi sửa tay
| Mục | Giá trị |
|---|---|
| Tên thẻ | `menu-drawer` (guard `customElements.get('menu-drawer') \|\| …define`) |
| Nạp | `<script src="{{ 'menu-drawer.js' \| asset_url }}" defer>` trong `snippets/menu-drawer.liquid`; chỉ khi drawer render (3 menu rỗng → 0 request) |
| Byte | raw 5.429 B · **2.945 B min / 1.164 B gzip** (báo cáo block, esbuild) · trần 3 KB min (Biên bản 2026-12-01; ước tính đầu 1,5 KB) |
| Mã PRD | PRD-05b |
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 `docs/plans/menu-drawer-styles.md` và mục AC-T03 của `docs/tasks/menu-drawer-styles.md`.
- **Hợp đồng với snippet** (chi tiết bảng ở [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 3.3). Đổi tên class ở một bên mà không đổi bên kia: không báo lỗi, chỉ còn accordion hoặc panel hỏng.
- Không dùng thư viện, không `import`. Không phát sự kiện mới (kế hoạch §7).

## 1. Vì sao có JS (quyết định A)
**Vấn đề.** Accordion `<details>` không làm được drill-down có nút Back; drill-down chỉ CSS (radio ẩn) làm nút Back không phải `<button>` (a11y kém).
**Giải pháp (người dùng "Chốt A, Ok" 2026-12-01).** Custom element nâng cấp dần: JS lỗi hoặc chưa chạy thì accordion vẫn dùng được (AC-3).
**Ưu.** Nút thật, focus có kiểm soát, tên truy cập đầy đủ. **Nhược.** +1 request, 2.945 B min; JS đổi DOM lúc tải nên DOM lớn hơn (mục 6). **Cách khác.** Chỉ CSS (radio): đã loại ở trên. Cách "đọc panel do Liquid render sẵn" (không đổi DOM): kế hoạch §7 để js-builder chọn "cách ít DOM thay đổi nhất, ghi lý do"; lý do chọn dựng panel bằng JS thay vì Liquid render sẵn chưa được ghi nhận ngoài task T01 lưu ý 2 ("KHÔNG in sẵn panel thứ hai: DOM nhân đôi"). 

## 2. Giao diện (thuộc tính, sự kiện)
| Thứ | Hướng | Giá trị | Ai dùng |
|---|---|---|---|
| `data-enhanced` | JS đặt | thuộc tính rỗng, một lần | CSS: bật luật panel, animation, mũi tên Sidebar (`[data-enhanced]`) |
| `data-level` | JS đặt | `0`..`2` (số panel đang mở) | Hook cho CSS; hiện không có luật nào đọc (Grep trong snippet) |
| `data-direction` | JS đặt | `forward` hoặc `back`; xóa khi reset | CSS: `[data-direction='back']` đảo `--stf-md-shift` |
| `data-style` | Liquid | `below`/`sidebar` | Không dùng trong JS |
| `template[data-menu-drawer-back]` | Liquid | mẫu nút Back | JS nhân bản cho mỗi panel |
| `overlay:close` | Nhận (trên `dialog`) | từ `overlay-dialog.js` | Gọi `reset()` về cấp 1 |
| `keydown` (Esc), `cancel` | Nhận | trên `dialog` | Esc ở cấp con: lùi một cấp (mục 4) |
| `click` | Nhận | trên `<menu-drawer>` | Ủy quyền: `.menu-drawer__open` → mở; `.menu-drawer__back` → lùi |
JS **không phát sự kiện nào**.

## 3. Nâng cấp `<details>` → panel phẳng
Cho mỗi `details.menu-drawer__details` (mọi cấp): một `button.menu-drawer__open` thay chỗ `details` (kế thừa class của `summary`, `aria-expanded="false"`, `aria-controls=<id details>`), và một `div.menu-drawer__panel#<id details>[hidden]` chứa: nút Back (nhân bản từ `<template>`, kèm `span.menu-drawer__back-parent` tên cha), `h3.menu-drawer__panel-title[tabindex="-1"]` (tên mục, kế thừa class preset của summary) và `ul` con. Các panel đều được `append` vào CUỐI `<menu-drawer>`, phẳng, không lồng.
**Đọc tên trước, ghi sau (lỗi từng gặp).** Vòng 1 lấy tên mọi `details` vào `Map` (`names`), TRƯỚC khi di chuyển bất kỳ node nào. Cơ chế theo code: `open.append(...summary.childNodes)` chuyển `.menu-drawer__summary-text` ra khỏi `summary` của `details` đó; đọc tên sau khi đã chuyển thì không còn tìm thấy. Lỗi từng gặp: Back cấp 3 sai tên cha (báo cáo: "Lỗi tên Back cấp 3 có ở t03/t02/t04", sửa ở commit `b61c124` "name Back button after parent panel"). Chi tiết nguyên nhân của lỗi gốc trong lịch sử: chưa xác minh, suy từ code hiện tại.
Thứ tự: đọc hết → dựng node rời → ghi (`replaceWith`, `append`). Đặt `data-enhanced` ở cuối.
**Bẫy.** Id panel = id `details` cũ = `MenuDrawer-<section.id>-<i>[-<j>]`; hai section header cùng trang thì trùng. Hiện header chỉ 1 instance/trang (báo cáo "Tích hợp").

## 4. Điều hướng, focus, Esc
| Việc | Cách làm | Lý do ghi nhận |
|---|---|---|
| Mở cấp con | `go(next, true)`: `stack.push`, `aria-expanded="true"`, ẩn view cũ (`hidden`), hiện panel, `data-direction="forward"`, focus vào `.menu-drawer__panel-title` | Tiêu đề có `tabindex="-1"` nhận focus để trình đọc đọc tên panel (AC-4, 2.4.3) |
| Back | `go(prev, false)`: `stack.pop`, `aria-expanded="false"`, hiện panel cha hoặc các "roots" (nav chính, secondary, account), `data-direction="back"`, focus trả về nút mở của mục vừa đóng | Focus trả về mục đã mở (AC-2) |
| Ẩn view cha | Gán `hidden` (kể cả secondary/account khi vào cấp con) | Tab không lọt vào view ẩn (task T03 lưu ý 4, 2.4.3) |
| Esc ở cấp con | `keydown` trên `dialog`: nếu `stack.length` thì `e.preventDefault()` + đặt cờ `escaped` (xóa bằng `setTimeout`) + `back()` | **`stopPropagation` không chặn được `cancel` của dialog** (G2a-5); phải `preventDefault()` ngay ở keydown |
| `cancel` dự phòng | `dialog` `cancel`: nếu `escaped` hoặc đang ở cấp con → `preventDefault()`; nếu cấp con và chưa `escaped` → `back()` | Một số engine vẫn bắn `cancel` sau keydown bị chặn. Kiểm 3 engine (T03-N1/N2) |
| Esc ở cấp 1 | Bỏ qua (`!stack.length`) → dialog tự đóng, `overlay-dialog.js` trả focus nút Menu | |
| Đóng dialog | Sự kiện `overlay:close` → `reset()`: mọi panel `hidden`, `aria-expanded="false"`, hiện roots, `stack.length = 0`, `data-level = 0`, **xóa `data-direction`**; KHÔNG gọi `focus()` | Tránh tranh focus với `overlay-dialog.js`; xóa `data-direction` để lần mở sau không trượt ngược (P2 T04) |
| Click | Ủy quyền một listener trên `<menu-drawer>`; không `preventDefault` ngoài nút của mình | Tránh chặn click backdrop/nút của dialog (task T03 lưu ý 3) |

## 5. Vòng đời và dọn dẹp
- `connectedCallback`: tạo `AbortController` (`this.a`), mọi listener (`click`, `keydown`, `cancel`, `overlay:close`) dùng `{ signal }`.
- `try/catch` bao phần nâng cấp: lỗi → `abort()` và `return`, **accordion giữ nguyên, không có `data-enhanced`** (AC-3; kiểm T03-N3 bằng route sửa JS).
- `disconnectedCallback`: `this.a && this.a.abort()` → 0 listener còn lại.
- Đã nâng cấp (`data-enhanced` còn trên phần tử): kết nối lại chỉ `reset()` + gắn lại listener, không dựng lại panel. Section Rendering API thay cả cây nên `<menu-drawer>` mới nâng cấp từ đầu.
- Theme editor: Section Rendering ×5 → listener của element cũ = 0 (CDP). **Chưa kiểm:** 2 instance (fixture chỉ 1 section); editor thật (T04-N3, CHỜ NGƯỜI, kịch bản `docs/reports/menu-drawer-styles-t04-n3.md`). Script chèn bằng Section Rendering khi editor bật menu từ rỗng có thể không chạy → accordion (task §4).

## 6. Hiệu năng và kiểm
| Hạng mục | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| JS min / gzip | ≤ 3 KB min | 2.945 B / 1.164 B | Báo cáo block (esbuild); T03 đo đầu 2.857 B / 1.126 B; raw 5.429 B (`wc -c`, 2026-12-01) |
| Long task > 50 ms | 0 | 0 | T03-P2, CPU ×4, tải + 10 lần đổi cấp |
| DOM drawer sau JS | 15 + 4 × mục + 10 × panel | 60 (8 mục, 2 panel; trần 67) | Báo cáo T06 / block |
| JS toàn theme ≤ 16 KB | — | chưa có số tổng trong tài liệu này | Xem báo cáo perf; **chưa đo ở đây** |
Cách đo byte: báo cáo ghi "esbuild"; lệnh cụ thể chưa có trong tài liệu (xem Câu hỏi mở 1). `node tools/qa/minify-stylesheet.cjs` chỉ cho CSS.

## 7. Khả năng truy cập
| Hạng mục | Kết quả |
|---|---|
| Nút mở | `<button>` có tên = tên mục, `aria-expanded` false/true (T03-A1) |
| Nút Back | Tên "Back <tên cha>", cả 2 kiểu, cả cấp 3 (T03-A1 sau fix `b61c124`; T04-A2) |
| Tiêu đề panel | `h3` nhận focus khi vào; không `role="menu"` |
| axe | 0 vi phạm: 2 kiểu × 1440/375 × cấp 1/2/3 (T07-A1) |
| Bàn phím | Esc/Back trả focus đúng, 12 tổ hợp (T07-A1) |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (T07-A2) |
Không có `aria-live`: thay đổi cấp được báo bằng focus chuyển vào tiêu đề panel.

## 8. Phạm vi ảnh hưởng
- Gọi bởi `snippets/menu-drawer.liquid` (Grep `menu-drawer.js`: một chỗ). Xem [impact-map.md](impact-map.md).
- Đọc `overlay:close` của `assets/overlay-dialog.js`: đổi tên/ngữ nghĩa sự kiện này thì drawer không reset về cấp 1.
- Kiểm lại khi sửa: 2 kiểu × 3 cấp; JS tắt; Esc ở cấp 1/2/3; editor đổi `drawer_style`.

## 9. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. Mở drawer bằng nút Menu, 1440: `menu-drawer[data-enhanced]` có mặt; `data-level="0"`; mỗi mục có con là `button.menu-drawer__open[aria-expanded="false"]`.
3. Bấm mục có con: panel con hiện, panel cha `hidden`, `document.activeElement` = `.menu-drawer__panel-title` của panel con; `data-level="1"`, `data-direction="forward"`.
4. Bấm Back: focus về nút mở; `aria-expanded="false"`; `data-direction="back"`.
5. Esc ở cấp 2 và 3: lùi 1 cấp, `dialog.open` vẫn true. Esc ở cấp 1: dialog đóng, focus ở nút Menu. Thử cả Chromium, Firefox, WebKit.
6. Đóng ở cấp con rồi mở lại: về cấp 1, `data-direction` không còn.
7. Chặn `menu-drawer.js` (`page.route`): accordion mở/đóng đủ mục, 0 `data-enhanced`.
8. Cây AX: nút Back tên chứa tên mục cha ở cấp 2 và cấp 3 (ví dụ "Back Collections").
9. Kích thước: raw `wc -c assets/menu-drawer.js` ≈ 5.429 B; min ≤ 3.072 B.

Cập nhật tài liệu này khi: đổi class/thuộc tính trong bảng mục 2 hoặc hợp đồng mục 3, đổi logic Esc/`cancel`, `overlay-dialog.js` đổi `overlay:close`, hoặc byte vượt trần.

## Câu hỏi mở
1. **Lead:** cách đo byte JS (esbuild) chưa có script trong `tools/qa/` (Grep `minify-stylesheet.cjs` chỉ cho CSS). Số 2.945/1.164 lấy từ báo cáo; cần nguồn lệnh tái lập.
2. **Chưa xác minh:** 2 instance cùng trang; editor thật; NVDA/VoiceOver; Firefox/WebKit ở T07.
3. **Lý do chưa được ghi nhận:** vì sao dựng panel bằng JS thay vì Liquid render sẵn (chỉ có lý do "DOM nhân đôi" ở task T01); cần hỏi lead nếu muốn ghi rõ.
