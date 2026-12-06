# Kế hoạch fix-drawer-below (FIX-06, sửa PRD-05b menu-drawer kiểu Below) — ĐÃ CHỐT

Nguồn: `Sources/Drop-down menus style-below-01.png`, `-below-02.png` (thư mục Desktop/Sources); nền: `docs/plans/menu-drawer-styles.md` (PRD-05b), `docs/plans/menu-drawer.md` (PRD-05). Không Figma.

## 0. Biên bản chốt
- 2026-12-05, người dùng "Chốt 1 theo đề xuất": kiểu **Below** phải mở DƯỚI header thật; hàng logo/icon header giữ rõ (không bị backdrop phủ mờ). Lúc mở, đo vị trí thật của header một lần và đặt drawer theo đó.
- Lỗi đã chẩn đoán (lead, 1440×900, "/", Chromium, ảnh scratchpad diag/menu-0.png): dialog Below `top 0, h 900`, phủ cả announcement bar; thanh "X Menu" của dialog ở y=0 trong khi header thật ở y=36; `::backdrop` chỉ chừa `--stf-sh-height` (56 px) từ mép trên → header bị mờ, trông như Sidebar. Sidebar đúng thiết kế, KHÔNG đổi.
- Đã loại: đổi drawer sang non-modal (`dialog.show()`/popover) để header bấm được — phải sửa file dùng chung `assets/overlay-dialog.js` và quản lý focus, rủi ro a11y.
- Thứ tự: làm SAU thay đổi slideshow (PRD-11). Header trong suốt (FIX-07) chưa làm.
- 2026-12-05, người dùng "ok" sau T03 vòng 1: (1) trần JS nâng +300 → **+600 B min** (đo thật +577 B min / +242 B gzip; 300 là ước tính thấp, code đã gọn); (2) **giữ** `--stf-md-top/bottom` sau khi đóng (lần mở sau đo lại và ghi đè), chỉ gỡ khi `disconnectedCallback`. Lý do: gỡ lúc `overlay:close` làm dialog/backdrop nhảy về top 0 trong lúc hiệu ứng đóng ~0,3 s còn chạy. `overlay:close` vẫn abort listener resize.
- 2026-12-06, người dùng "fix luôn" + "chọn a" (khớp ảnh `Sources/Drop-down menus style-below-01.png`, `Header-01.png`): (1) **chữ hoa** theo setting toàn cục có sẵn `type_menu_uppercase` (§0.2 CLAUDE.md): mục cấp 1 drawer, tiêu đề "MENU" của drawer và nhãn nút Menu trên header đọc `text-transform: var(--stf-tt-menu, none)`; bật `type_menu_uppercase = true` trong `config/settings_data.json` (người dùng cho phép sửa vùng nền tảng cho đúng một khóa này). Phạm vi mở rộng: thêm `sections/site-header.liquid` (chỉ `{% stylesheet %}`) và `config/settings_data.json`. Loại: viết cứng `uppercase` trong drawer (merchant không tắt được, lệch header). (2) **blur nền**: ĐÃ có qua setting `overlay_backdrop_blur` (mặc định 12 → `blur(12px)`); không đổi code, chỉ thêm AC kiểm trên trang có ảnh.
- 2026-12-06, người dùng "gộp luôn panel cấp 2 vào theo setting": 4 chỗ đang viết cứng `text-transform: uppercase` trong `snippets/menu-drawer.liquid` (Below: nút Back `.menu-drawer__back`, mục panel `.menu-drawer__panel :is(.menu-drawer__link, .menu-drawer__open)`, tiêu đề panel `.menu-drawer__panel-title`; Sidebar: `.menu-drawer--sidebar .menu-drawer__panel-title`) đổi sang `var(--stf-tt-menu, none)`. Hệ quả chấp nhận: tắt `type_menu_uppercase` thì cả drawer về chữ thường (nhất quán một setting). `.menu-drawer__secondary` giữ nguyên.
- 2026-12-06, người dùng "A nhé": trần CSS Task.02-04 nâng ±200 → **+450 B min** (tổng `snippets/menu-drawer.liquid` + `sections/site-header.liquid`, so HEAD @e530038). Đo hiện tại +356 B min (+65 vị trí, phần còn lại chữ hoa theo setting). Lý do: phạm vi mở rộng 2 lần; giảm thêm phải sửa markup (ngoài phạm vi), lợi chỉ vài chục byte gzip.
- 2026-12-06, người dùng "chọn đề xuất a" (ảnh `Header-01.png`: "MENU", "DEV-SOMEHOW", "VND" cùng chữ hoa): chữ logo dự phòng `.site-header__logo-text` (tên cửa hàng khi chưa có ảnh logo) đọc `text-transform: var(--stf-tt-menu, none)` — cả hàng header theo một setting `type_menu_uppercase`. Loại: `--stf-tt-heading` (bật làm mọi heading toàn site hoa); không sửa (store dev lệch ảnh). Hệ quả chấp nhận: nghĩa setting giãn sang chữ logo → đề xuất sửa `info` setting ở `docs/foundation-requests.md` (FR-FIX06-1, chủ dự án). Nhánh xếp chồng `fix/FIX-06-drawer-below-t02-05-logo-case`.

## 1. AC của block
1. Cho trước kiểu Below, header sticky, đang ở đầu trang (có announcement/countdown phía trên) – Khi mở Menu – Thì dialog bắt đầu ĐÚNG ở mép trên của header thật (sai lệch ≤ 1 px), thanh "X Menu" trùng hàng header, `::backdrop` bắt đầu ở đáy header; vùng header bên phải panel (logo, icon) không bị backdrop phủ.
2. Như trên nhưng đã cuộn (header dính ở top 0, announcement đã trôi) – Thì dialog top = 0, backdrop từ đáy header (≈ `--stf-sh-height`).
3. Header không sticky và đã cuộn khỏi khung nhìn (hoặc đáy header < 0) – Thì dialog bám top 0 (kẹp ≥ 0), không để khoảng trống phía trên.
4. Đổi kích thước cửa sổ khi đang mở (1440 → 375) – Thì vị trí cập nhật, không cuộn ngang; mobile 375 và 1440 đều đạt AC-1.
5. Không JS – Thì giữ hành vi cũ (top 0, toàn chiều cao), không lỗi.
6. Perf (phi chức năng): đo một lần lúc mở (+ lúc resize khi đang mở), không listener scroll mới; JS tăng ≤ 300 B min; CLS 0 khi mở/đóng; không long task mới.
7. A11y (phi chức năng): focus đầu vào nút X như cũ, Esc/X/backdrop đóng và trả focus về nút Menu; axe 0 trong dialog; reflow 320 không cuộn ngang; forced-colors không đổi.
8. Sidebar không hồi quy (ảnh trước/sau giống, toàn chiều cao, phủ header).

## 2. File và tầng
| File | Việc | Chủ | Tầng |
|---|---|---|---|
| `assets/menu-drawer.js` | khi dialog Below phát `overlay:open` (và `resize` trong lúc mở, gỡ bằng AbortController khi `overlay:close`/disconnect): đọc `site-header` `getBoundingClientRect()` MỘT lần/khung, ghi `--stf-md-top` = max(0, top) và `--stf-md-bottom` = max(0, bottom) lên phần tử dialog | js-builder | 03 |
| `snippets/menu-drawer.liquid` (chỉ `{% stylesheet %}`) | `.menu-drawer--below`: `inset-block-start: var(--stf-md-top, 0)`, chiều cao/max-height trừ phần này; `::backdrop` dùng `var(--stf-md-bottom, …)` thay luật `:root:has(site-header[data-sticky]:not([data-hidden]))` hiện có | css-builder | 02/04 |
| Không động | `assets/overlay-dialog.js`, `sections/site-header.liquid`, `assets/site-header.js`, locale, schema | — | — |
Không đổi markup, không khóa locale mới. Tài liệu `docs/menu-drawer-js.md`, `docs/menu-drawer-liquid.md` + impact-map: doc-writer ở C2.

## 5–7. Hợp đồng
- DOM: giữ nguyên (`dialog.menu-drawer.menu-drawer--below`, `menu-drawer[data-style="below"]`).
- CSS: biến `--stf-md-top`, `--stf-md-bottom` (px, do JS ghi inline lên dialog, chỉ kiểu below); fallback 0 = hành vi cũ.
- JS: trong custom element `menu-drawer` sẵn có; lắng nghe `overlay:open`/`overlay:close` của dialog cha; đọc layout trước, ghi sau, trong `requestAnimationFrame`; dọn trong `disconnectedCallback`.

## 9. Ngân sách
JS +≤ 300 B min (toàn theme ≤ 16 KB); CSS ± ≤ 200 B; DOM +0; request +0; CLS 0.

## 10. Phạm vi ảnh hưởng
`menu-drawer` chỉ render từ `sections/site-header.liquid`; mọi template có header. Kiểm lại: Sidebar, PRD-05/05b AC drill-down, Esc/back, header ẩn khi cuộn (`data-hidden`).

## 11. Kiểm thử
`/` và `/?view=qa-menu-drawer`; kiểu Below (đổi tạm `header-group.json` bằng `tools/qa/menu-drawer-t04-n1-both.cjs` hoặc qua fixture), 1440×900 và 375×812; đầu trang / đã cuộn / header ẩn rồi cuộn lên; Chromium + Firefox; `tools/qa/menu-drawer-styles-measure.cjs` đo rect dialog + backdrop.

## 12. Rủi ro
Header đổi chiều cao khi đang mở (font tải muộn) → resize listener không bắt; chấp nhận (ResizeObserver không cần). Không JS giữ lỗi cũ (chấp nhận, tăng cường dần).
