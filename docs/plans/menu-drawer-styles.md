# Kế hoạch menu-drawer-styles (PRD-05b, drawer Below/Sidebar) — ĐÃ CHỐT

Spec: `docs/specs/menu-drawer-styles.md` (ảnh `Sources/Drop-down menus style-below-01/02.png`, `-sidebar-01/02.png`, `Header-02/03_Setting.png`; không Figma). Nền: PRD-05 `docs/plans/menu-drawer.md` (snippet `menu-drawer` + `overlay-dialog` drawer-start, accordion `<details>`, 0 JS).

## 0. Biên bản chốt
- 2026-12-01, người dùng "Chốt A, Ok": **Phương án A** — custom element `menu-drawer` (`assets/menu-drawer.js`, ~1,5 KB min) làm drill-down cho cả 2 kiểu, vẫn dựng trên `overlay-dialog`; KHÔNG JS thì giữ accordion `<details>` (tăng cường dần).
- Đã loại: drill-down chỉ CSS (radio ẩn — nút Back không có ngữ nghĩa nút, a11y kém).
- Mặc định nhận: (1) setting "Drop-down menus style" = `drawer_style` (select `below`/`sidebar`, default `sidebar`) điều khiển KIỂU DRAWER; viết lại `info` cho đúng; layout inline desktop sau này dùng lại. (2) Panel `--stf-size-480` cả 2 kiểu (đổi từ 600), mobile full-width; nền viên Back + nút X tròn `--stf-scheme-bg-secondary`; chữ tên cha xám `--stf-scheme-text-secondary` (5,92:1); dấu › = icon `chevron-left` lật bằng `transform`, → = `arrow-right` có sẵn, ← = `arrow-left`; cỡ chữ = preset có sẵn gần nhất (ghi chưa ánh xạ). (3) Sidebar: logo trong panel dùng chung setting `logo` của header; chân panel (tiền tệ/account) → PRD-06, chưa render; thẻ ảnh cấp con → mega menu sau.
- 2026-12-01 (lead, G2a, mặc định câu hỏi task-planner): (1) nhãn + icon nút Back đưa cho JS bằng `<template>`. (2) Logo trong panel Sidebar không link, `alt=""` (trang trí, trùng logo header; hỏi designer). (3) Sửa mâu thuẫn §6/§12: kiểu Below — dialog VẪN từ `top: 0`, thanh trên của dialog cao bằng header (`--stf-sh-height`, fallback `--stf-size-56`) chứa "X MENU" đè đúng chỗ nút Menu; CHỈ `::backdrop` bắt đầu dưới header để phần phải header vẫn thấy (inert). Header không hiện (không sticky đã cuộn / đang ẩn) → backdrop phủ toàn khung (css-builder chọn selector, ghi lý do). (4) Trần CSS snippet ước tính 3,4 KB sau T02, 4,0 KB sau T04, chốt sau lần đo đầu. (5) §7 sửa: Esc ở cấp con dùng `preventDefault()` trên `keydown` (và/hoặc `cancel`) — `stopPropagation` không chặn được `cancel`; kiểm 3 engine. Default `sidebar` đổi giao diện drawer PRD-05 hiện có — đã chấp nhận (người dùng chọn default).
- 2026-12-01 (người dùng "ok", sau js-builder T03 đo 2.812 B min / 1.105 B gzip): trần `menu-drawer.js` = 3 KB min (cũ 1,5 KB ước tính); giữ đủ chức năng (Esc 3 nhánh gồm `cancel` dự phòng, tên cha trong nút Back, panel phẳng không lồng).
- 2026-12-01 (người dùng "ok", sau css-builder T02 đo 5.681 B min / 1.284 B gzip): trần CSS snippet 6,0 KB min sau T02, 6,8 KB sau T04 (chốt sau đo); class chữ theo kiểu ở markup (Sidebar `heading-3xl`/`body-lg`), `visually-hidden` cho nhãn Back Sidebar → CSS không ép font-size (CLAUDE §3).
- 2026-12-01 (người dùng "xử lý luôn", P2 code-reviewer T02): T04 gỡ luật sr-only chép tay (`.menu-drawer--sidebar .menu-drawer__back > :not(.icon)`): template bọc nhãn Back trong `span.menu-drawer__back-text` (+ `visually-hidden` khi Sidebar), JS gắn tên cha vào span đó; dùng `.visually-hidden` của base.css.
- 2026-12-01 (người dùng chọn "B", P1 fidelity T02): Below chỉ dùng CSS, căn theo header ở y=0 (sticky). Trang ở đầu có thanh thông báo phía trên → thanh trên dialog và `::backdrop` lệch header đúng bằng chiều cao thanh thông báo (~38 px): CHẤP NHẬN LỆCH, không đo header bằng JS.
- 2026-12-01 (người dùng "ok", a11y T04): P1 ring `.overlay-dialog__body` bị viewport cắt → sửa gốc ở `snippets/overlay-dialog.liquid` (outline-offset âm) bằng nhánh `fix/` riêng sau T04 (ngoại lệ có chủ đích cho "không sửa overlay-dialog"; impact-map). P1 crumb cấp 3 sai tên cha (lỗi T03) → nhánh `fix/` riêng. P2: X forced-colors đè "Menu" sửa trong T04; `::backdrop` reduced-motion → foundation-requests; RTL translateX ghi nợ.
- 2026-12-01 (người dùng "ok", perf T06): A/B Lighthouse bằng theme thứ hai UNPUBLISHED chứa `dev` @60f76d3, đo xen kẽ cùng thời điểm; ngưỡng DOM drawer (sau JS nâng cấp) = 15 + 4 × số mục + 10 × số panel (công thức cũ không tính panel/Back; đo 59 với 8 mục, 2 panel → trần 67).
- Designer (không chặn): hover/focus, chuyển cảnh panel, mobile, cấp 3, màu đúng "NEWS", 12 giá trị chưa ánh xạ.

## 1. AC của block
1. Cho trước `drawer_style`, Khi mở drawer, Thì đúng bố cục kiểu đó (Below: header vẫn thấy nhưng không tương tác, panel dưới header, "X MENU" đè vị trí nút Menu; Sidebar: panel cao toàn khung, logo + X tròn, kẻ ngang, secondary chữ nhỏ). So 4 ảnh, 0 lệch P0/P1.
2. Cho trước mục có cấp con, Khi kích hoạt (chuột/Enter/Space), Thì panel cấp con thay panel hiện tại, focus vào tiêu đề/nút Back của panel con; Back (và Esc khi ở cấp con) quay về panel cha, focus trả về mục đã mở; Esc ở cấp 1 đóng drawer, focus về nút Menu. Tối đa 3 cấp. (2.1.1, 2.4.3)
3. Cho trước JS chưa chạy/lỗi, Thì drawer vẫn dùng được bằng accordion `<details>` (không mất mục nào).
4. Thay đổi cấp được thông báo cho trình đọc màn hình (tiêu đề panel nhận focus có tên; không `role="menu"`). axe 0 ở mọi panel 1440/375.
5. Perf: JS `menu-drawer.js` ≤ 1,5 KB min, `defer`, chỉ nạp khi drawer render; 0 long task > 50 ms; CSS snippet tăng trần chốt sau lần đo đầu; chuyển cảnh chỉ `transform`/`opacity`, reduced-motion tức thì; CLS 0.
6. Editor: đổi `drawer_style`, menu → render lại, JS gắn lại (section load/unload), không rò listener.

## 2. File
| File | Loại | Chủ | Task |
|---|---|---|---|
| `snippets/menu-drawer.liquid` | sửa: markup panel/nút cấp con/Back, nhánh kiểu, `<script src defer>` | liquid-builder (markup) · css-builder (`{% stylesheet %}`) | 01, 02, 04 |
| `assets/menu-drawer.js` | MỚI | js-builder | 03, 04 |
| `sections/site-header.liquid` | sửa: setting `drawer_style` trong nhóm Navigation; truyền tham số | liquid-builder | 01, 05 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa: `site_header.drawer.back`, nhãn/option/info `drawer_style` | liquid-builder | 01, 05 |
| `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/*.svg`, base.css | KHÔNG động | — | — |
| `templates/index.qa-menu-drawer.json` | fixture (gitignored) | liquid-builder | 01 |
| docs: `menu-drawer-liquid.md`, `menu-drawer-js.md` (mới), `site-header-liquid.md`, impact-map | doc-writer | C2 |

## 3–4. Schema
`drawer_style` select: `below` ("Below"), `sidebar` ("Sidebar"), default `sidebar`; `info` mới (kiểu drawer). Đặt trong header "Navigation" sau `show_nested_arrow`. Không preset mới.

## 5. Hợp đồng DOM
`<menu-drawer data-style="below|sidebar">` bọc nội dung body dialog (custom element trong `content` của overlay-dialog). Không JS: `details > summary` như PRD-05. Có JS: element đặt `data-enhanced`, mỗi mục có con thành `<button type="button" class="menu-drawer__open" aria-controls="<panel-id>" aria-expanded="false">`; panel con `<div class="menu-drawer__panel" id hidden>` có `<button class="menu-drawer__back">` (nhãn `site_header.drawer.back` + tên cha) và tiêu đề panel (`tabindex="-1"`, nhận focus). Id duy nhất theo `section.id` + vị trí link. Sidebar: logo đầu panel; Below: không logo. Giữ `aria-current` theo `link.current`.

## 6. CSS
| Nhóm | Tầng | File |
|---|---|---|
| Bố cục 2 kiểu, panel trượt (`transform`), Back viên, X tròn, kẻ, chữ secondary | 3 | `menu-drawer` `{% stylesheet %}` |
| Below: dialog dưới header — `inset-block-start: var(--stf-sh-height, var(--stf-size-56))`, backdrop từ dưới header | 3 | như trên (chỉ `.menu-drawer--below`) |
Không `{% style %}`. Ghi đè overlay-dialog chỉ `.menu-drawer… .overlay-dialog__*`, không `!important`. Thiếu token → `docs/foundation-requests.md`.

## 7. JS
Custom element `menu-drawer`: `connectedCallback` nâng cấp markup (chuyển `details` → nút + panel, hoặc đọc markup panel do Liquid render sẵn — js-builder chọn cách ít DOM thay đổi nhất, ghi lý do), `click`/`keydown` (Esc ở cấp con → lùi, `stopPropagation` để dialog không đóng), quản lý focus; `disconnectedCallback` dọn bằng `AbortController`; nghe `overlay:close` để reset về cấp 1. Không phát sự kiện mới. Nạp `<script src="{{ 'menu-drawer.js' | asset_url }}" defer>` chỉ khi drawer render.

## 9. Ngân sách
JS ≤ 1,5 KB min (JS theme trang xấu nhất cộng thêm, ghi số); CSS snippet hiện 1.403 B → trần mới chốt sau lần đo đầu (CLAUDE §14); DOM drawer ≤ 15 + 4 × mục (thêm nút Back/tiêu đề mỗi panel); 1 request mới (JS); CLS 0.

## 10. Phạm vi ảnh hưởng
`snippets/menu-drawer.liquid`, `sections/site-header.liquid` (mọi trang). Kiểm lại PRD-05 (accordion khi không JS), PRD-04 header (Below: header inert, sticky/ẩn), modal thanh thông báo (overlay-dialog chung).

## 11. Kiểm thử
Fixture `?view=qa-menu-drawer` (menu 3 cấp) × 2 kiểu × 1440/375/320; JS tắt; 3 engine; editor đổi kiểu; reduced-motion, forced-colors.

## 12. Rủi ro
Below: dialog modal làm header inert — nút "X MENU" phải là nút của dialog đặt trùng vị trí (không phải nút header). Esc lùi cấp phải chặn trước `cancel` của dialog. Trần CSS site-header đã sát 3,2 KB — PRD-05b chỉ sửa CSS trong `menu-drawer`, không thêm vào site-header.
