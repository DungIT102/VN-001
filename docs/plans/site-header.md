# Kế hoạch site-header (PRD-04, header khung) — ĐÃ CHỐT

Spec: `docs/specs/site-header.md` (ảnh `Sources/Header-01..03`, `Home page.png`; không Figma). Nguyên liệu: `snippets/icon.liquid`, header group (PRD-03).

## 0. Biên bản chốt
- 2026-11-30, người dùng "Chốt" theo đề xuất: **Phương án A**: section `sections/site-header.liquid` trong `header-group` (sau announcement-bar), chưa có block (PRD-05 thêm local block Mega menu), + custom element nhỏ `assets/site-header.js` (IntersectionObserver trong suốt → đặc; scroll listener thụ động cho hướng cuộn; chỉ nạp khi sticky hoặc ẩn khi cuộn bật).
- Đã loại: B chỉ CSS (bỏ "Hide on scroll"; trong suốt dính đè nội dung → trượt tương phản); theme block logo/icon (chỉ trong header); scroll-state query (thiếu Firefox/Safari). Không động: `snippets/icon.liquid`, `assets/*.svg`, base.css (trừ FR duyệt).
- Mặc định nhận: (1) theo mặc định spec §12, hỏi designer song song: mobile logo trái + MENU + 3 icon; nền đặc theo scheme + kẻ dưới `--stf-border-thin`/`--stf-scheme-border`; ẩn/hiện `transform` 0,3s `--stf-ease-out`, reduced-motion không chuyển; cao 3.5rem, vùng chạm icon 2.75rem; thanh thông báo cuộn đi, header dính `top:0`. (2) Setting chỉ khung (mục 4); menu PRD-05, localization PRD-06; "MENU" `<button>` chữ dịch được (chưa mở gì, hook PRD-05); logo ảnh, không ảnh thì tên shop dạng chữ; KHÔNG `h1`. (3) Lớp phủ gradient (mặc định 0%) + `info` cảnh báo tương phản.
- 2026-11-30 (lead, sau task-planner, mặc định câu hỏi mở): link cart KHÔNG `aria-label` (tên = chữ ẩn "Cart" + số, để số đọc được); logo trong suốt `lazy`; cho phép từ khóa `transparent`; FR-SH-3 biến chữ menu (weight/uppercase/ls).
- Hợp đồng PRD-07 (code-reviewer T01 #4): `[data-cart-count]` bọc số hiển thị (`aria-hidden`) + chữ ẩn "N items"; JS cập nhật giỏ phải đổi CẢ HAI (hoặc render lại section).
- 2026-11-30 (người dùng "ok theo mặc định", sau đo T02 2.084 B): trần CSS Task.02 = 2,1 KB min; trần cả block = 2,8 KB min (T04 thêm trong suốt/ẩn/lớp phủ ~0,6 KB). Skip link + z-index rời section khi FR-SH-1/2 được áp.
- 2026-11-30 (người dùng "ok", sau js-builder T03 đo 1.098 B min / 567 gzip): trần `site-header.js` = 1,1 KB min (cũ 0,8 KB ước tính). JS theme trang xấu nhất ~7,2 KB/16 KB.
- 2026-11-30 (lead, sau code-reviewer T03: 3 P1): (a) JS quét lại section ready khi `shopify:section:load/unload` (editor); (b) ngưỡng ẩn KHÔNG phụ thuộc vị trí scroll lúc connect (đo chiều cao phần group phía trên + chiều cao header, cập nhật khi resize); (c) hợp đồng T04: CSS đọc `var(--stf-sh-height, var(--stf-size-56))` (JS không nạp khi tắt sticky và hide); (d) không ẩn khi focus trong header (2.4.11), chỉ ẩn khi sticky bật. Trần JS 1,3 KB (≤ +20%, CLAUDE §14) → đo sau sửa 1.516 B / 727 gzip → người dùng "ok" 2026-11-30: trần `site-header.js` = 1,55 KB min. Sau đó người dùng yêu cầu sửa luôn 3 P2 (ngưỡng tương đối, được nới): (1) ngưỡng ẩn tính lại lười trong rAF khi cuộn (đúng khi section phía trên đổi cao); (2) script chỉ nạp khi `sticky`; (3) không còn section ready → gỡ `data-transparent`/`data-solid`. Trần mới ≤ 1,7 KB min. Ghi chú hợp đồng: trong suốt ở đầu trang do CSS `:has()` (không cần JS); JS (chỉ nạp khi sticky) chỉ chuyển sang đặc khi cuộn — header không sticky cuộn đi theo trang nên không cần.
- 2026-11-30 (người dùng "ok", sau css-builder T04 đo 3.051 B): trần CSS cả block = 3,2 KB min (phần T04 ≈ 1,15 KB), giữ đủ tính năng (hover, lớp phủ, stacking khi trong suốt + không sticky). Lead: logo ảnh `max-height` trong hàng 56 + `object-fit: contain` để header luôn 3.5rem (lề âm trong suốt đúng khi không sticky; logo khuyến nghị 280×80 không bị ảnh hưởng).
- 2026-11-30 (người dùng "ok" mặc định, C2): (1) `scroll-padding-top` giữ hằng `--stf-size-56`, không đọc `--stf-sh-height` (biến do JS đặt trên `html`, JS chỉ nạp khi sticky; hằng luôn đúng vì header cố định 3.5rem); rời section cùng FR-SH-1/2. (2) T03 bỏ sentinel: IntersectionObserver quan sát thẳng section ready → bớt 1 node DOM và byte JS; T03-N2 và T04-P1 (CLS 0) vẫn ĐẠT. (3) FR-SH-1/2 giữ chế độ ĐỀ XUẤT, chủ dự án tự áp; lead nhắc trước PRD-05. (Sau đó người dùng cho agent áp FR-SH-1/2 → `feat/FR-SH-foundation-t01` @443a633.)
- 2026-11-30 (người dùng "ok theo A", ĐỔI HƯỚNG sau chốt — FIX-SCHEME): màu section "khung" theo Theme settings: thêm `header_color_scheme` (default `scheme-1`) và `announcement_color_scheme` (default `scheme-3`) vào `config/settings_schema.json` (cùng nhóm/kiểu với `drawer_color_scheme`); GỠ setting `color_scheme` khỏi `site-header` và `announcement-bar` (+ giá trị trong `header-group.json`, khóa locale schema thừa). Phạm vi quy tắc: header, thanh thông báo và mọi section khung về sau (footer, drawer...); section nội dung (slideshow, newsletter...) vẫn có `color_scheme` riêng. Thay quyết định lộ trình "1 color_scheme/section" cho section khung. Chủ dự án thêm 2 dòng vào `theme-settings.csv`.
- 2026-11-30 (người dùng "Chốt, giữ số", FIX-MENU-ICON, sau ảnh mới `Sources/Header-01.1.png`): thêm icon `hamberger.svg` (qua `snippets/icon.liquid`, `aria-hidden`) bên trái chữ "MENU" trong nút menu; tên truy cập giữ "Menu". Giỏ GIỮ bong bóng có số như hiện tại (ảnh chỉ thấy chấm — không theo). Settings Navigation (PRD-05) và Country/Language (PRD-06) giữ theo lộ trình, không thêm setting chưa có chức năng. Chi tiết (người dùng "ok" mặc định, sau spec cập nhật Header-01.1): dùng `assets/hamberger.svg` có sẵn (khoảng vạch ~6,7px ở 16px, ảnh ~4px — chấp nhận lệch; SVG khớp ảnh → FR cho chủ dự án), cỡ icon theo `icon_size` như icon phải (16), gap icon↔chữ `--stf-size-12` (ảnh 13px, chưa ánh xạ), mobile giống desktop (icon + "MENU"; hỏi designer Q-A5). Hàng giữ 3.5rem (Q-A1 designer). Ngân sách DOM nút menu ≤ +5 node (span icon + svg + 2 path + span nhãn; người dùng "ok" sau code-reviewer, ngưỡng cũ ≤ +3 không khả thi). "MENU" in hoa: không ép trong code, theo `type_menu_uppercase` khi FR-SH-3 áp.
- 2026-11-30 (người dùng "ok", phát hiện ở PRD-05 T04): hover opacity 50% làm chữ nhỏ ("Menu") còn 3,54:1 < 4,5 (1.4.3) → hover header đổi sang gạch chân khi hover cho nút chữ (giữ màu); icon (account/search/cart) không có chữ: giữ chỉ báo không giảm tương phản (lead đề xuất: không opacity, dùng gạch dưới/viền theo currentColor — chốt trong task FIX-HOVER). Sửa bằng nhánh `fix/` riêng (FIX-HOVER), chung quyết định với `docs/plans/menu-drawer.md`.
- 2026-11-30 (người dùng chọn B, sau a11y T04: lớp phủ 40% chỉ 3,61:1 vì gradient mờ dần × scrim alpha 0,7): giữ gradient mờ dần; `transparent_overlay` nâng max 100 (step 10); AC-T04-A1 đổi: đo mức lớp phủ tối thiểu để chữ trắng ≥ 4,5 / icon + focus ≥ 3 trên #B29888 (kỳ vọng ~70%), ghi mức đó vào `info` của setting. Kèm sửa: logo chữ + icon kế thừa `--stf-scheme-text` (P1: đang lấy màu `a` accent), bỏ `height:auto` lặp base.css, FR-SH-1 thêm luật `position: relative` wrapper.
- Nền tảng: thang z-index (FR-SH-1) và kiểu skip link (FR-SH-2) → `docs/foundation-requests.md`; tạm tầng 4 kèm `/* MOVE→base.css FR-SH-n */`.
- Còn mở (designer, không chặn): 13 câu spec §12 (Q1 mobile, Q6 nền đặc, Q9 overlay…).

## 1. AC của block
1. Cho trước header group, Khi render mọi trang, Thì có `<header>` (banner) sau thanh thông báo: nút "MENU", logo (ảnh có `alt` = tên cửa hàng hoặc chữ) là `<a href="/">`, ba `<a>` account/search/cart có tên truy cập; bong bóng giỏ có chỗ (hook `data-cart-count`, ẩn khi 0) đọc được bằng chữ ẩn.
2. Cho trước sticky bật, Khi cuộn, Thì header dính `top:0`, chiều cao không đổi (CLS do header = 0); ẩn khi cuộn bật: cuộn xuống quá chiều cao header thì ẩn (`transform`), cuộn lên thì hiện; focus vào phần tử trong header thì header hiện; `scroll-padding-top` = chiều cao header (2.4.11).
3. Cho trước section đầu template tương thích (đánh dấu `data-transparent-header-ready`), Khi ở đầu trang, Thì header trong suốt đè section đó (không đẩy nội dung), chữ/icon theo setting màu trong suốt; cuộn qua → nền đặc theo scheme. Trang khác: nền đặc từ đầu.
4. (A11y) axe 0; skip link "Skip to content" là điểm Tab đầu, tới `<main id="MainContent">`; vùng chạm icon ≥ 44×44; tương phản nền đặc ≥ 4.5 (chữ), ≥ 3 (icon, focus); trong suốt có lớp phủ đo được ≥ ngưỡng với ảnh mẫu; reduced-motion không trượt; reflow 320 không cuộn ngang.
5. (Perf) JS `site-header.js` ≤ 0,8 KB min, `defer`, 0 long task > 50 ms, chỉ nạp khi sticky/ẩn bật; CSS section ≤ 1,5 KB min (ước tính, chốt sau lần đo đầu); DOM ≤ 40 node; logo `loading="eager"`, không `fetchpriority`, có width/height; không hồi quy Lighthouse `/` so baseline (cùng cách AC-T06-P1 PRD-03).
6. Theme editor: chọn/đổi setting, section render lại không lỗi, JS kết nối lại (CHỜ NGƯỜI phần editor thật); `theme check` 0, `validate_theme` sạch, upload OK.

5W1H: header khung · điều hướng toàn trang · khách/merchant · header group · PRD-04 · section + custom element nhỏ.

## 2. File (đường dẫn · chủ · tầng)
| File | Việc | Chủ | Task |
|---|---|---|---|
| `sections/site-header.liquid` | mới: markup, schema, `{% stylesheet %}`, `{% style %}` | liquid-builder (markup/schema) · css-builder (2 thẻ style) | 01, 02, 04 |
| `assets/site-header.js` | mới: custom element `site-header` | js-builder | 03 |
| `sections/header-group.json` | thêm section `site-header` sau announcement-bar | liquid-builder | 01 |
| `layout/theme.liquid` | skip link trước `{% sections 'header-group' %}`; `<main id="MainContent">` | liquid-builder | 01 |
| `locales/en.default.json`, `en.default.schema.json` | khóa `site_header.*`, `accessibility.skip_to_content` | liquid-builder | 01, 05 |
| `docs/foundation-requests.md` | FR-SH-1 z-index, FR-SH-2 skip link | css-builder | 02 |
| `templates/index.qa-site-header.json` | fixture (gitignored) | liquid-builder | 01 |

## 3. Cây block / preset
Không block ở PRD-04 (section khai `"blocks": []` để PRD-05 thêm local block). Header group chỉ đặt section; giá trị khác default: không.

## 4. Schema (setting id · type · default)
`sticky` checkbox true · `hide_on_scroll` checkbox true · `mobile_layout` select `logo_left` (một option, PRD sau mở rộng) · `desktop_layout` select `drawer` · `logo` image_picker · `logo_width` range 40–200 step 5 px default 85 · `logo_width_mobile` range 40–150 step 5 px default 70 · `icon_size` range 12–24 step 2 px default 16 · `color_scheme` color_scheme default `scheme-1` · `transparent_text` color `#ffffff` · `transparent_logo` image_picker · `transparent_overlay` range 0–60 step 10 % default 0 (+ `info` cảnh báo tương phản). Nhãn `t:` ở `en.default.schema.json`. Range ≥ 3 bước (CLAUDE §13).

## 5. Hợp đồng DOM
`<site-header class="site-header color-{{scheme}}" data-sticky data-hide-on-scroll>` > `<header class="site-header__bar">` > `__menu` (`<button type="button" aria-label?>` chữ "Menu", `data-site-header-menu` hook PRD-05) · `__logo` (`<a href="/">` + `image_tag` hoặc tên shop) · `__icons` (`<a>` account/search/cart có `aria-label` t; cart chứa `<span class="site-header__cart-count" data-cart-count hidden>` + chữ ẩn). Vùng trống chừa cho localization (PRD-06) trước icon. Trạng thái bằng attribute trên `site-header`: `data-transparent`, `data-solid`, `data-hidden` (JS đặt). Trong suốt chỉ bật khi `body:has(main > .shopify-section:first-child [data-transparent-header-ready])`.

## 6. Hợp đồng CSS
| Nhóm | Tầng | Nhà |
|---|---|---|
| Bố cục hàng, logo, icon, sticky, trong suốt/đặc/ẩn, bubble chỗ, scroll-padding | 4 | `{% stylesheet %}` section |
| logo width, icon size, màu chữ trong suốt, độ mờ lớp phủ | 5 | `{% style %}` neo `#shopify-section-{{ section.id }}`, chỉ khi khác default → `--stf-sh-*` |
| z-index header | 1 (FR-SH-1) | tạm tầng 4 + MOVE |
| skip link | 1 (FR-SH-2) | tạm tầng 4 + MOVE |
Chuyển động chỉ `transform`/`opacity`; `prefers-reduced-motion`; `forced-colors`. Chữ dùng preset/biến menu có sẵn (`--stf-ff-menu`…), không định nghĩa lại cỡ.

## 7. Hợp đồng JS
`site-header` (custom element): `connectedCallback` tạo IntersectionObserver quan sát thẳng section đánh dấu ready (trong suốt ↔ đặc; không sentinel, Biên bản 2026-11-30 C2) và scroll listener `{ passive: true }` + rAF (hướng cuộn, ngưỡng = chiều cao header); `focusin` → bỏ `data-hidden`; `disconnectedCallback` dọn bằng `AbortController` + `observer.disconnect()`. Không đọc-ghi layout xen kẽ. Không phát sự kiện. Nạp `<script src defer>` trong section chỉ khi `sticky` (Biên bản dòng 13, P2 (2)).

## 8–9. Ảnh · ngân sách
Logo `image_tag` widths 1×/2× độ rộng, `sizes` px, eager, không preload (hint ≤ 2); logo trong suốt chỉ render khi có `transparent_logo`. CSS ≤ 1,5 KB min (ước tính) · JS ≤ 0,8 KB min (theme ≤ ~7/16 KB) · DOM ≤ 40 · +1 request JS có điều kiện · CLS 0.

## 10. Ảnh hưởng · kiểm thử · rủi ro
Chạm `layout/theme.liquid` (mọi trang), `header-group.json`, locale; kiểm lại announcement-bar, overlay-dialog (scroll lock + sticky), fixture PRD-01/02/03. Kiểm: fixture `?view=qa-site-header` + `/`; sticky × hide × trong suốt × 1440/768/375 × scheme-1/2/3 × lớp phủ 0/40%; cực đoan: không logo, logo rộng, tên shop dài, Tab khi đang ẩn. Rủi ro: chưa có slideshow (PRD-11) → trong suốt kiểm bằng fixture có `data-transparent-header-ready`; z-index chờ FR-SH-1.
