# Kế hoạch menu-drawer (PRD-05, header điều hướng) — ĐÃ CHỐT

Spec: `docs/specs/menu-drawer.md` (ảnh `Sources/Menu_drawer.png`, `Header-01.1.png`, `Header-02/03_Setting.png`; không Figma). Nguyên liệu: `snippets/overlay-dialog.liquid` + `assets/overlay-dialog.js` (PRD-01), `snippets/icon.liquid`, `sections/site-header.liquid` (PRD-04, hook `data-site-header-menu`).

## 0. Biên bản chốt
- 2026-11-30, người dùng "chốt A, ok": **Phương án A**: snippet mới `snippets/menu-drawer.liquid` render trong `sections/site-header.liquid`, bọc `overlay-dialog` variant `drawer-start`; cấp con bằng `<details>` (accordion, không JS); nút Menu của header mở drawer bằng invoker command (`commandfor` + `command="show-modal"`), fallback do `overlay-dialog.js` có sẵn; KHÔNG thêm JS.
- Đã loại: B drill-down panel (+~1 KB JS, focus/`aria-live` phức tạp, thiết kế không thể hiện); drawer thành section riêng trong overlay-group (setting Navigation thuộc section Header theo ảnh setting; overlay-group thuộc PRD-07).
- Mặc định nhận (người dùng "ok"): (1) Setting PRD-05: Menu, Drawer menu, Secondary menu, Customer account menu, Show arrow for nested menus. HOÃN "Drop-down menus style" và "Open dropdown items on" (chỉ có tác dụng ở layout inline — chưa làm). (2) Thứ tự trong drawer: menu chính (chữ lớn) → Secondary menu (chữ nhỏ) → Customer account menu cuối. (3) Rộng drawer theo `overlay-dialog` (`--stf-size-600` từ 48em, full-width dưới); chữ mục cấp 1 class `.heading-6xl` có sẵn (spec ≈ 44px desktop = 6xl; ghi chưa ánh xạ nếu lệch); mobile theo preset mobile.
- 2026-11-30 (lead, G2a, mặc định câu hỏi task-planner): (1) `customer_account_menu` bỏ default (MCP). (2) Cả 3 menu rỗng → không render drawer, nút Menu không render. (3) Tiêu đề "MENU" trong drawer cỡ nhỏ: ghi đè h2 của overlay-dialog trong `.menu-drawer` bằng biến preset `body-sm` (không số thô, có chú thích — ngoại lệ ghi nhận của AC lặp tầng thấp); không thêm tham số cho overlay-dialog. (4) Mục cha có cấp con: `summary` không mang URL (theo §5). (5) Baseline T06 dùng `prd04_t05_6f247e6_x10` (đo 2026-11-30; sau đó chỉ +94 B CSS từ FR-SH/FIX-MENU-ICON), không đo lại dev để giảm request (cửa hàng hay 429).
- 2026-11-30 (người dùng "ok", sau css-builder T04 đo 1.368 B): trần CSS cả snippet = 1,4 KB min (cũ 1,3 KB ước tính; +5%, trong biên CLAUDE §14); giữ `text-underline-offset` cho gạch chân mục hiện tại.
- 2026-11-30 (người dùng "ok", sau a11y T04: hover opacity 50% = 3,54:1 < 4,5 cho chữ nhỏ): hover của drawer VÀ nút/icon header đổi sang gạch chân khi hover, giữ màu (không token mới). Drawer sửa trong T04; header sửa bằng nhánh `fix/` riêng cho site-header. Gạch chân mục hiện tại dùng offset token `--stf-size-4` (forced-colors không vẽ offset 0,25em ở chữ 44px).
- 2026-11-30 (người dùng "chốt A, ok", sau ảnh `Sources/Drop-down menus style-below-01/02.png`, `-sidebar-01/02.png`): PRD-05 hoàn tất với accordion hiện tại (T04, T05). Kiểu drawer Below/Sidebar (drill-down, nút Back) = block mới **PRD-05b** (setting `drawer_style` below/sidebar, default sidebar; ~1–1,5 KB JS; accordion là dự phòng không JS). Thẻ ảnh cấp con (Sidebar) → mega menu PRD sau; tiền tệ + account đáy panel Sidebar → PRD-06. Thứ tự: PRD-05 → PRD-05b → Countdown timer.
- 2026-12-01 (người dùng "ok", sau T06 so baseline PRD-04 mobile −3, p 0,005): đo A/B cùng thời điểm thay baseline cũ — A `dev` @24734ea 89 (81–93), B @3209782 87 (85–93), Δ −2, Mann–Whitney p 0,59 → AC-T06-P1 ĐẠT; baseline chuẩn cho block = `ab_dev_24734ea_mobile_x10`. Ngân sách DOM drawer theo §9 = 15 + 3 × mọi mục (kể cả cấp con); đo 38 ≤ 39.
- Câu hỏi designer (không chặn, mặc định như trên): tỉ lệ ảnh/panel 477 vs 600; dải trắng 60px là thanh drawer hay header đè; hình dạng cấp con, secondary, account; chuyển động; mobile.

## 1. AC của block
1. Cho trước header layout Drawer, Khi bấm nút "Menu" (chuột/Enter/Space), Thì drawer mở từ trái, focus vào nút đóng, nền phía sau bị chặn (modal), Esc/nút X/bấm backdrop đóng và focus trả về nút Menu. (A11y: 2.1.1, 2.1.2, 2.4.3; tên dialog "Menu".)
2. Cho trước setting `menu` (mặc định `main-menu`), Khi drawer render, Thì liệt kê link cấp 1 bằng chữ `.heading-6xl` in theo `type_menu_*`; link trang hiện tại có `aria-current="page"`; `drawer_menu` có giá trị thì thay `menu` trong drawer.
3. Cho trước link có cấp con, Khi kích hoạt `<summary>`, Thì cấp con mở/đóng tại chỗ (`<details>`), có mũi tên khi `show_nested_arrow` bật; tối đa 3 cấp Shopify; không dùng `role="menu"`.
4. Cho trước `secondary_menu`/`customer_account_menu` có giá trị, Thì hiện dưới menu chính (secondary chữ nhỏ, chỉ cấp 1), mỗi nhóm là một `<nav>` có nhãn riêng.
5. Perf: 0 byte JS mới; CSS snippet ≤ 1,3 KB min (ước tính, chốt sau lần đo đầu); drawer không gây CLS khi tải/mở; markup drawer chỉ render khi menu có link.
6. A11y: axe 0 vi phạm drawer mở 1440/375; tương phản ≥ 4.5; vùng chạm ≥ 24px (khuyến nghị 44); reduced-motion không trượt; forced-colors hiện viền/focus; 320px không cuộn ngang, chữ dài xuống dòng không cắt.
7. Editor: đổi menu/secondary/account/arrow render lại không lỗi; theme check 0; upload OK.
Issue 5W1H: What menu drawer cho header · Why điều hướng chính (ảnh Menu_drawer) · Who khách mua · Where header mọi trang · When bấm Menu · How snippet + overlay-dialog, 0 JS.

## 2. File và tầng task
| File | Loại | Chủ | Task |
|---|---|---|---|
| `snippets/menu-drawer.liquid` | MỚI | liquid-builder (markup, LiquidDoc) · css-builder (`{% stylesheet %}`) | 01, 02, 04 |
| `sections/site-header.liquid` | sửa: schema nhóm Navigation, nút Menu thêm `commandfor`/`command`, `render 'menu-drawer'` | liquid-builder | 01, 05 |
| `locales/en.default.json` | sửa: `site_header.drawer.*` (nhãn nav, mở/đóng cấp con) | liquid-builder | 01, 05 |
| `locales/en.default.schema.json` | sửa: nhãn/info setting Navigation | liquid-builder | 01, 05 |
| `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/*.svg`, base.css | KHÔNG động | — | — |
| `templates/index.qa-menu-drawer.json` | fixture (gitignored) | liquid-builder | 01 |
| `docs/menu-drawer-liquid.md`, `docs/site-header-liquid.md`, `docs/impact-map.md` | tài liệu | doc-writer | C2 |

## 3. Cây block
Không block. Section `site-header` giữ không block; drawer là snippet.

## 4. Schema (thêm vào `site-header`, header "Navigation")
`menu` link_list default `main-menu` · `drawer_menu` link_list (trống = dùng `menu`) · `secondary_menu` link_list + `info` "This menu won't show dropdown items and will only be visible in drawer mode." · `customer_account_menu` link_list KHÔNG default (MCP: `link_list` chỉ nhận default `main-menu`/`footer`) · `show_nested_arrow` checkbox true. Nhãn `t:site_header.settings.*`.

## 5. Hợp đồng DOM
Nút header: `<button class="site-header__menu" data-site-header-menu commandfor="MenuDrawer-{{ section.id }}" command="show-modal" aria-haspopup="dialog">` (icon + "Menu" giữ nguyên). Drawer: `render 'overlay-dialog', id: 'MenuDrawer-' + section.id, variant: 'drawer-start', title: 'site_header.menu' | t, class: 'menu-drawer', content: …` (title hiển thị "MENU" cạnh X theo thiết kế). Body: `<nav class="menu-drawer__nav" aria-label>` > `<ul class="menu-drawer__list">` > `<li>`: link `<a class="menu-drawer__link heading-6xl">` hoặc `<details class="menu-drawer__details"><summary class="menu-drawer__summary heading-6xl">…{% if arrow %}icon chevron{% endif %}</summary><ul class="menu-drawer__sublist">…`. Secondary: `<nav class="menu-drawer__secondary" aria-label>`; account: `<nav class="menu-drawer__account" aria-label>`. Id duy nhất theo `section.id`.

## 6. Hợp đồng CSS
| Nhóm quy tắc | Tầng | File |
|---|---|---|
| Danh sách, khoảng dòng, lề, cấp con, mũi tên xoay (`transform`), secondary/account chữ nhỏ | 3 | `menu-drawer.liquid` `{% stylesheet %}` |
| Thanh trên: X trần bên trái cạnh tiêu đề "MENU", kẻ dưới — ghi đè trình bày `.overlay-dialog__close`/title trong phạm vi `.menu-drawer` (chỉ class một cấp + modifier, không `!important`) | 3 | như trên |
| Chữ mục | preset `.heading-6xl`, `--stf-ff-menu` | base.css (có sẵn) |
Không `{% style %}` (không biến theo instance). Token: `--stf-size-*`, `--stf-scheme-*`, `--stf-border-thin`, `--stf-duration-*`, `--stf-ease-*`. Thiếu → `docs/foundation-requests.md`.

## 7. Hợp đồng JS
Không JS mới. Mở: invoker command → `overlay-dialog.js` (fallback cho trình duyệt chưa hỗ trợ). Đóng/Esc/backdrop/trả focus: overlay-dialog (FIX-02). `<details>` tự quản `open`. site-header.js không đổi (không ẩn header khi focus trong drawer — dialog modal ở top layer).

## 8. Ảnh & asset
Không ảnh. Icon `close`, `chevron-down` qua `icon.liquid` (SVG inline).

## 9. Ngân sách
CSS snippet ≤ 1,3 KB min (ước tính, chốt sau lần đo đầu) · JS 0 · DOM ≈ 15 + 3/mục (+ cấp con) · request 0 · CLS 0 (dialog top layer).

## 10. Phạm vi ảnh hưởng
`sections/site-header.liquid` (mọi trang, header group); dùng `overlay-dialog` (đã dùng ở announcement-bar modal — kiểm lại không ảnh hưởng); locale. Kiểm lại: header PRD-04 (sticky/ẩn/trong suốt, nút Menu), modal thanh thông báo.

## 11. Kiểm thử
Fixture `?view=qa-menu-drawer` + `/`; tổ hợp 1440/375/320 × scheme drawer mặc định; trạng thái: đóng/mở, cấp con mở, menu rỗng, link rất dài, 3 cấp, không secondary/account; bàn phím, axe, reduced-motion, forced-colors; Firefox/WebKit cho invoker fallback.

## 12. Rủi ro
Invoker command chưa có trên mọi trình duyệt → fallback overlay-dialog.js phải bắt `commandfor` (đã có từ PRD-01; kiểm). Ghi đè trình bày header của overlay-dialog từ snippet khác: giữ trong `.menu-drawer`, ghi impact-map.
