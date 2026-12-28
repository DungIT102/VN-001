# Foundation requests (đề xuất cho vùng nền tảng)

Chủ dự án tự sửa các file nền tảng. Mỗi mục: tầng đích, CSS sẵn để dán, lý do, block dùng. Trong lúc chờ, block giữ giá trị tạm tầng 4 kèm `/* MOVE→base.css */`.

## FR-OD-1 — Token thời lượng và easing chuyển động
- **Tầng đích:** 1, `assets/base.css` mục 2 "Token theme" (khối `:root`).
- **CSS để dán:**
```css
  /* Motion */
  --stf-overlay-duration: 0.3s;
  --stf-overlay-ease: cubic-bezier(0.32, 0.72, 0, 1);
```
  Nếu chủ dự án muốn token chung (không riêng overlay), đổi tên thành `--stf-duration-base` / `--stf-ease-out` rồi báo để block đổi theo.
- **Lý do:** base.css không có token thời lượng/easing (spec mục 5, dòng "Thời lượng/easing"). `snippets/overlay-dialog.liquid` đọc `var(--stf-overlay-duration, .3s)` và `var(--stf-overlay-ease, …)`: khi token có thật thì tự dùng, chỉ cần xóa fallback.
- **Block dùng:** overlay-dialog (PRD-01), sau đó cart drawer, search, newsletter, announcement.
- **ĐÃ ÁP (FR-TOKENS t01):** đổi tên thành `--stf-duration-base` / `--stf-ease-out`, `assets/base.css` mục 2. Chưa ánh xạ: cần chủ dự án thêm vào token-map.

## FR-OD-2 — Màu lớp phủ backdrop
- **Tầng đích:** 2a, `snippets/css-variables.liquid` (cạnh `--stf-overlay-backdrop-blur/-opacity`, dòng ~309–310), hoặc `base.css` mục 5 nếu là màu cố định.
- **CSS để dán:**
```css
--stf-overlay-backdrop-color: rgb(0 0 0 / var(--stf-overlay-backdrop-opacity));
```
  Khối `::backdrop` của snippet khi đó đổi thành `background: var(--stf-overlay-backdrop-color);`.
- **Lý do:** chỉ có độ mờ và blur, chưa có màu gốc. Tạm dùng `color-mix(in srgb, black <opacity>, transparent)`. Không dùng `--stf-scheme-text` vì scheme tối có chữ sáng, lớp phủ thành màu trắng (đã thấy ở fixture scheme-2).
- **Block dùng:** overlay-dialog.
- **ĐÃ ÁP (FR-TOKENS t01):** `snippets/css-variables.liquid` sau dòng opacity. Chưa ánh xạ: cần chủ dự án thêm `--stf-overlay-backdrop-color` vào token-map.

## FR-OD-3 — Giữ chỗ thanh cuộn khi khóa cuộn (`scrollbar-gutter`)
- **ĐÃ GIẢI QUYẾT qua FR-NP-2** (2026-12-03): `html { scrollbar-gutter: stable }` trong base.css.
- **Đã giải quyết qua FR-NP-2 (2026-12-03):** luật `scrollbar-gutter` trong snippet `overlay-dialog` đã gỡ, nay ở `html` trong base.css. Đoạn dưới là LỊCH SỬ, không còn đúng với code.
- **Trạng thái (2026-11-29, người dùng chọn phương án b; lịch sử):** snippet `overlay-dialog` ĐÃ tự áp `scrollbar-gutter: stable` trong luật khóa cuộn `html:has(dialog[data-overlay-dialog]:modal)`, nên CHỈ có hiệu lực khi có modal mở. Trang không còn dịch 15 px khi mở/đóng (đo: bề rộng nội dung 1425 không đổi). Đánh đổi đã chấp nhận: drawer-end cách mép phải 15 px (x = 825, w = 600). FR này nay CHỈ CÒN LÀ TÙY CHỌN cho chủ dự án, không chặn block nào.
- **Tùy chọn toàn cục (không bắt buộc):** `html { scrollbar-gutter: stable; }` ở `assets/base.css` mục 7. Ưu: gutter luôn có sẵn, trang không đổi bề rộng giữa các trang dài/ngắn. Nhược: trang ngắn không cuộn vẫn mất 15 px bên phải trên thanh cuộn cổ điển (dải trống lệch với nền full-bleed); không ảnh hưởng overlay-scrollbar (macOS, di động). Nếu thêm, có thể bỏ khai báo trong snippet.
- **Tầng đích (nếu làm):** 1, `assets/base.css` mục 7 Reset.
- **CSS để dán:**
```css
html {
  scrollbar-gutter: stable;
}
```
- **Lý do:** khóa cuộn `html:has(dialog[data-overlay-dialog]:modal){overflow:hidden}` làm thanh cuộn biến mất và trang dịch ngang bằng bề rộng thanh cuộn (đo ở Chromium Windows: 15 px). Cần lưu ý: khi bật `scrollbar-gutter: stable` (đã thử trong snippet), khung `position: fixed` (kể cả dialog ở top layer) thu lại còn viewport trừ gutter. Số đo: drawer-end ở desktop có x = 825 thay vì 840 (cách mép phải 15 px, lộ dải trang phía sau); mobile w = 360 thay vì 375. (Đoạn trên là phân tích ban đầu; quyết định cuối xem dòng "Trạng thái" ở đầu mục: snippet đã tự áp gutter khi có modal mở.)
- **Block dùng:** mọi block mở dialog (PRD-03, 05, 07, 09, 10).

## FR-OD-4 — Chiều rộng drawer 37.5rem chưa có token kích thước
- **Tầng đích:** 1, `assets/base.css` mục 1 (token gốc `--stf-size-*`).
- **CSS để dán:**
```css
--stf-size-600: 37.5rem;
```
  Rồi `@media (min-width: 48em)` của snippet đổi `min(37.5rem,100%)` thành `min(var(--stf-size-600),100%)`.
- **Lý do:** token gốc có 480, 576, 640, 1200 nhưng không có 600 (spec mục 2: drawer ước lượng ~600 px). Giá trị chờ designer xác nhận (spec Q2); nếu designer chốt 576 hoặc 640 thì dùng token có sẵn, không cần FR này.
- **Block dùng:** overlay-dialog (drawer-end, drawer-start).
- **ĐÃ ÁP (FR-TOKENS t01):** `assets/base.css` mục 1, kèm chú thích: số = px theo quy ước code, khác biến Figma `size-600` (24 px). Chưa ánh xạ: cần chủ dự án thêm `--stf-size-600` vào token-map.

## FR-OD-5 — Tắt hẳn làm mờ backdrop khi merchant đặt blur = 0
- **Tầng đích:** 2a, `snippets/css-variables.liquid` (thay dòng `--stf-overlay-backdrop-blur`, ~309).
- **CSS/Liquid để dán:**
```liquid
--stf-overlay-backdrop-filter: {% if settings.overlay_backdrop_blur > 0 %}blur({{ settings.overlay_backdrop_blur }}px){% else %}none{% endif %};
```
  Rồi snippet `overlay-dialog` đổi `backdrop-filter: blur(var(--stf-overlay-backdrop-blur));` thành `backdrop-filter: var(--stf-overlay-backdrop-filter, none);` (một dòng, css-builder làm khi FR được áp dụng). Có thể giữ `--stf-overlay-backdrop-blur` nếu nơi khác cần.
- **Lý do:** hiện biến luôn xuất `0px` nên `blur(0px)` vẫn tạo lớp lọc (backdrop root, compositing) dù merchant muốn tắt. Người dùng chốt 2026-11-29 (Biên bản `docs/plans/overlay-dialog.md`): giữ blur mọi thiết bị như thiết kế, merchant tắt được bằng setting. Cân nhắc thêm (chủ dự án quyết): đổi mặc định `overlay_backdrop_blur` (config) nếu muốn mặc định nhẹ hơn. Đo 2026-11-29: blur KHÔNG gây long task lần mở (Layout lần đầu mới là nguyên nhân), nên FR này là tùy chọn cho merchant/GPU máy yếu, không phải sửa lỗi perf.
- **Block dùng:** overlay-dialog (mọi biến thể).
- **ĐÃ ÁP (FR-TOKENS t01):** `snippets/css-variables.liquid`; giữ `--stf-overlay-backdrop-blur`. Chưa ánh xạ: cần chủ dự án thêm `--stf-overlay-backdrop-filter` vào token-map.

## FR-CAR-1 — Token độ mờ cho chấm chỉ báo (carousel)
- **Tầng đích:** 1, `assets/base.css` mục 1 (token gốc).
- **CSS để dán:**
```css
--stf-opacity-50: 0.5;
```
  Rồi snippet `carousel` đổi `opacity: 0.5;` (đang có chú thích `MOVE→base.css`) thành `opacity: var(--stf-opacity-50);`.
- **Lý do:** spec carousel mục 12.3: độ mờ chấm chưa có token; chấm chưa hiện cần ≥ 3:1 (1.4.11). Giá trị 0.5 là tạm, a11y-auditor đo lại; designer có thể chọn giá trị khác.
- **Block dùng:** carousel (chấm `.carousel__dot`).
- **ĐÃ ÁP (FR-TOKENS t01):** `assets/base.css` mục 1. Chưa ánh xạ: cần chủ dự án thêm `--stf-opacity-50` vào token-map.

## FR-CAR-2 — Token màu phủ trên media (carousel hero)
- **Tầng đích:** 1, `assets/base.css` mục 1 (token gốc).
- **CSS để dán:**
```css
--stf-color-on-media: rgb(255 255 255);
--stf-color-scrim: rgb(0 0 0 / 0.7);
```
  Rồi snippet `carousel` đổi hai biến cục bộ `--stf-carousel-fg` / `--stf-carousel-dim` (đang có chú thích `MOVE→base.css`) sang `var(--stf-color-on-media)` / `var(--stf-color-scrim)`.
- **Lý do:** kiểu nút hero "c1" (chốt 2026-11-29, thay "c"): mọi điều khiển hero nền tròn tối mờ (scrim) + dải chấm trong pill tối, icon/chấm sáng (on-media), focus 2 lớp sáng + quầng tối — độc lập color scheme vì nằm trên ảnh. Chưa có token trắng/đen cố định; giá trị tạm đã được a11y-auditor đo đạt (icon 6.6–14:1, chấm thường 3.53/5.31, focus ≥ 7.2). Không đổi alpha scrim xuống dưới 0.7 (chấm thường sát ngưỡng).
- **Block dùng:** carousel (hero); các block có điều khiển phủ trên ảnh sau này.
- **ĐÃ ÁP (FR-TOKENS t01):** đặt ở `assets/base.css` mục 5 (màu toàn cục cố định, ngoài color scheme). Chưa ánh xạ: cần chủ dự án thêm `--stf-color-on-media`, `--stf-color-scrim` vào token-map.

## FR-CFG-1 — Bo góc mặc định: schema `square` lệch bảng `rounded`
- **Tầng đích:** `config/settings_schema.json` (vùng chủ dự án), hoặc `docs/design-system/theme-settings.csv`.
- **Hiện trạng:** schema mặc định `square` (5 setting bo góc), `theme-settings.csv` ghi `rounded` (codebase-map 2026-11-29).
- **Quyết định tạm (người dùng 2026-11-29):** giữ `square`, không agent nào sửa. Chủ dự án đồng bộ một trong hai nguồn khi rảnh.

## FR-AB-1 — Hai nền nâu của thanh thông báo (announcement-bar)
- **Tầng đích:** 2a, `snippets/css-variables.liquid` (color scheme) hoặc thêm hai scheme vào `config/settings_data.json` (chủ dự án chọn).
- **Giá trị để dán:** scheme nền `#785C43` (V1, một thông báo) và `#352323` (V2, nhiều thông báo), chữ `#FFFFFF` (tương phản 6.16:1 và 14.83:1, spec §10).
- **Lý do:** scheme-1/2 là `#FFFFFF`/`#111111`, không khớp ảnh. Hiện tạm: setting `color_scheme` mặc định `scheme-2`; hex thật chưa có từ designer (Q8); V1 khác V2 nên cần hai scheme.
- **Block dùng:** announcement-bar.
- **ĐÃ ÁP 2026-11-30 (nhánh `feat/FR-AB-colors-t01`).** Ghi chú: scheme-3/4 đã thêm trong `config/settings_data.json`; `header-group` dùng scheme-3; hex chờ designer xác nhận; chủ dự án cần thêm hai scheme vào `docs/design-system/theme-settings.csv`.

## FR-AB-2 — Màu kẻ giữa các mục modal #EBEBEB
- **ĐÃ ÁP 2026-11-30 (nhánh `feat/FR-AB-colors-t01`):** `--stf-color-divider` ở base.css mục 5; announcement-bar đã dùng.
- **Tầng đích:** 1, `assets/base.css` mục 5 (hoặc scheme border).
- **CSS để dán:** `--stf-color-divider: #ebebeb;` rồi block đổi `border-top` sang `var(--stf-color-divider)`.
- **Lý do:** thiết kế #EBEBEB (trang trí, 1.19:1 với trắng); `--stf-scheme-border` ≈ #E7E7E7. Hiện tạm dùng `--stf-scheme-border` (chú thích `MOVE→ FR-AB-2` trong stylesheet).
- **Block dùng:** announcement-bar (modal); có thể overlay-dialog.

## FR-AB-3 — Preset Heading cho thanh thông báo (chưa ánh xạ)
- **Tầng đích:** 1, `assets/base.css` mục 8 (class preset) + `snippets/text-style-presets.liquid` (fw/ls).
- **Đề xuất:** thêm preset "Announcement heading" (hoa, đậm, letter-spacing rộng, cỡ ~0.8125rem). CSS để dán: `.announcement-heading { font-family: var(--stf-ff-heading); font-weight: var(--stf-fw-semibold); letter-spacing: var(--stf-ls-wider-10); text-transform: uppercase; }` (cỡ chữ: chủ dự án chọn token).
- **Hiện tạm:** `.announcement-bar__heading` ghi bằng token, chú thích `MOVE→ FR-AB-3`. Chữ Text của thanh đã dùng `.body-lg`, modal dùng `.heading-xl`/`.body-md` có sẵn: không cần đề xuất thêm.
- **Block dùng:** announcement-bar.

## FR-SH-1 — Thang z-index (header / dropdown / overlay / skip link)
- **Trạng thái: ĐÃ ÁP (FR-SH t01, 2026-11-30)** tại `assets/base.css`: token trong `:root` mục 5; wrapper `.shopify-section:has(> site-header)` ngay sau `.skip-link` (trước mục 8). Fallback và luật tạm đã gỡ khỏi `site-header.liquid`. Tên `--stf-z-*` chưa có trong token-map.csv (chưa ánh xạ).
- **Tầng đích:** 1, `assets/base.css` mục 5 (token toàn cục).
- **CSS để dán:** `--stf-z-header: 100; --stf-z-dropdown: 200; --stf-z-overlay: 300; --stf-z-skip: 400;`
- **Lý do:** header dính (wrapper `.shopify-section`) nằm trên nội dung; dropdown mega menu (PRD-05) trên header; overlay/drawer trên dropdown; skip link trên tất cả. ĐÃ ÁP: fallback `var(--stf-z-header, 100)`, `var(--stf-z-skip, 400)` và chú thích `MOVE→base.css FR-SH-1` đã gỡ khỏi `site-header.liquid`.
- **CSS để dán (wrapper header, cùng FR-SH-1):** `.shopify-section:has(> site-header) { position: relative; z-index: var(--stf-z-header); }` (dính/sticky: `site-header.liquid` thêm `position: sticky` ở tầng 4, giữ nguyên). ĐÃ ÁP ở `assets/base.css`.
- **Block dùng:** site-header; về sau mega menu, drawer.

## FR-SH-2 — Skip link ẩn đến khi focus
- **Trạng thái: ĐÃ ÁP (FR-SH t01, 2026-11-30)** tại `assets/base.css`, `.skip-link` ngay sau `.visually-hidden`; luật tạm đã gỡ khỏi `site-header.liquid`.
- **Tầng đích:** 1, `assets/base.css` (cạnh `.visually-hidden`). Markup có sẵn ở `layout/theme.liquid:16` (`.skip-link`).
- **CSS để dán:** `.skip-link { position: fixed; inset: 0 auto auto 0; z-index: var(--stf-z-skip); padding: var(--stf-size-12) var(--stf-size-16); color: var(--stf-scheme-text); background-color: var(--stf-scheme-bg); transform: translateY(-100%); } .skip-link:focus-visible { transform: none; }`
- **Lý do:** cần ở mọi trang; hiện nằm trong stylesheet site-header (chỉ có khi trang có header) kèm `MOVE→base.css FR-SH-2`.
- **Block dùng:** mọi trang qua layout.

## FR-SH-3 — Biến weight / uppercase / letter-spacing của menu
- **Tầng đích:** 2a, `snippets/css-variables.liquid`, theo `type_menu_weight`, `type_menu_uppercase`, `type_menu_letter_spacing` (theme-settings.csv dòng 89-92). Hiện chỉ có `--stf-ff-menu` (dòng 208).
- **Đề xuất tên:** `--stf-fw-menu`, `--stf-tt-menu` (`uppercase`/`none`), `--stf-ls-menu`.
- **Hiện tạm:** `.site-header__menu` đọc `var(--stf-fw-menu, var(--stf-fw-regular))`, `var(--stf-tt-menu, none)`, `var(--stf-ls-menu, var(--stf-ls-normal))`; chưa có biến thì dùng mặc định. Chưa ánh xạ trong token-map.
- **Block dùng:** site-header (và menu PRD-05).

## FR-SH-4 — `scrollbar-gutter: stable` toàn cục (liên quan FR-OD-3)
- **ĐÃ GIẢI QUYẾT qua FR-NP-2** (2026-12-03): `html { scrollbar-gutter: stable }` trong base.css.
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án. Cùng nội dung tùy chọn của FR-OD-3 (CSS để dán và đánh đổi xem mục đó), nay có thêm bằng chứng.
- **Tầng đích:** 1, `assets/base.css` mục 7 Reset: `html { scrollbar-gutter: stable; }`.
- **Lý do:** drawer menu (PRD-05) khóa cuộn bằng luật của `overlay-dialog` (đã có `scrollbar-gutter: stable` khi có modal mở) nhưng đo vẫn còn shift có input ≤ 0,0044 khi mở/đóng. **Nguyên nhân chưa xác minh**; nghi cùng gốc với shift 0,98 đã thấy ở PRD-03. Gutter có sẵn từ đầu có thể loại bỏ dịch ngang khi khóa cuộn, nhưng chưa thử.
- **Block dùng:** mọi block mở dialog; đo ở [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 7–8.

## FR-SH-5 — SVG icon menu khớp ảnh Header-01.1 và đổi tên `hamberger` → `hamburger`
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án (Biên bản FIX-MENU-ICON ghi "SVG khớp ảnh → FR cho chủ dự án").
- **Tầng đích:** file `assets/hamberger.svg` (của chủ dự án).
- **Đề xuất:** (1) SVG hai vạch cách nhau khoảng 4px ở khung 16px (ảnh `Header-01.1.png`); bản hiện tại khoảng vạch ~6,7px (số từ Biên bản). (2) Đổi tên file `hamberger.svg` → `hamburger.svg` (lỗi chính tả).
- **Bẫy đổi tên:** `render 'icon', name: 'hamberger'` ở `sections/site-header.liquid` KHÔNG báo lỗi khi file đổi tên; `icon.liquid` rơi về `arrow-right.svg`. Đổi file và chỗ gọi cùng lượt.
- **Block dùng:** site-header (nút Menu).

## FR-MD-1 — Reduced-motion phủ cả `::backdrop`
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án (a11y-auditor PRD-05b T04, P2, WCAG 2.3.3 khuyến nghị; người dùng ok 2026-12-01).
- **Tầng đích:** tầng 1 `assets/base.css` (khối `@media (prefers-reduced-motion: reduce)`, khoảng dòng 471–481).
- **Vấn đề:** selector chỉ phủ `*`, `::before`, `::after`; `.overlay-dialog::backdrop` (snippets/overlay-dialog.liquid:82–87, fade opacity) vẫn transition 0,3 s khi người dùng chọn giảm chuyển động.
- **Đoạn để dán:** thêm một dòng vào danh sách selector: `*:not([data-motion='essential'])::backdrop`.
- **Block dùng:** mọi overlay-dialog (menu-drawer, announcement-bar modal, cart/search drawer sau này).

## FR-CD-1 — Setting toàn cục cho cart drawer chưa có trong theme
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án (Biên bản PRD-07 2026-12-02, người dùng "ok": không lặp `cart_*` trong section).
- **Tầng đích:** `config/settings_schema.json` (nhóm Cart) + `docs/design-system/theme-settings.csv`.
- **Đề xuất (từ `Sources/Cart drawer-03_setting.png`):** `cart_show_checkout_button` (checkbox, mặc định true), `cart_show_taxes_text` (checkbox, true), `cart_show_view_cart` (checkbox, false), `cart_terms_checkbox` (checkbox, false). Ảnh cũng có "Allow discount application" TẮT trong khi `cart_discounts` mặc định true — chủ dự án chọn mặc định. (Đóng: `cart_discounts` đã gỡ 2026-12-24, PRD-20c.)
- **Trong lúc chờ:** PRD-07 luôn hiện nút Checkout và dòng thuế/ship; View cart, điều khoản, mã giảm giá HOÃN.
- **Block dùng:** cart-drawer, main-cart.

## FR-CD-2 — Giá trị chưa ánh xạ của cart drawer
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án / designer (spec docs/specs/cart-drawer.md §12).
- **Giá trị:** rộng ảnh dòng 88 px, rộng stepper 105 px, cao thanh tiêu đề 72 px, cao nút 45 px (token 44/48), khoảng biến thể → stepper 14 px, nền nút đóng #EDEDED.
- **Trong lúc chờ:** builder dùng token gần nhất, ghi chú tại chỗ.
- **Block dùng:** cart-drawer, cart-line-item, quantity-input.
- **Task.02 đã dùng:** 88 = `calc(var(--stf-size-80) + var(--stf-size-8))` (khớp đúng); 105 = 32 + 40 + 32 + 2 viền = 106 (token size-32/40); thanh note 50 → `--stf-size-48`; 72 thanh tiêu đề: overlay-dialog giữ nguyên (không đụng); 45 nút: dùng `--stf-bh` của button; 14 → 12 (`space-4` gap + `space-8` margin); #EDEDED: không đụng (nút đóng thuộc overlay-dialog).
- **Task.02 vòng 1 (2026-12-03):** rộng nút giỏ rỗng 210 px = `calc(var(--stf-size-200) + var(--stf-size-10))` (chưa có token 210).

## FR-CD-3 — Móc kiểu chữ (preset) cho markup giỏ hàng
- **Trạng thái:** ĐÓNG. Đóng 2026-12-03: markup có class preset; font-size/line-height đã xóa khỏi 4 stylesheet.
- **Vấn đề:** markup T01 không có class preset (`body-sm`, `heading-5xl`…) nên T02 tạm đặt `font-size`/`line-height` bằng token (`--stf-fs-sm|md|5xl`, `--stf-lh-sm|5xl`) trên các class `cart-line-item__name|variant|price`, `cart-drawer__total|taxes|note-summary|empty-message`, `quantity-input__field`, `main-cart__*`.
- **Đề xuất:** thêm class preset vào markup rồi xóa các khai báo font-size/line-height tương ứng khỏi stylesheet (in hoa vẫn bằng `text-transform` ở CSS, chưa có token; spec Q10).
- **Block dùng:** cart-drawer, cart-line-item, quantity-input, main-cart.

## FR-CD-4 — Overlay dialog: vùng cuộn quá thấp khi màn hình thấp
- **Trạng thái:** ĐỀ XUẤT, chờ chủ dự án (Biên bản cart-drawer 2026-12-03, người dùng "ok").
- **Vấn đề:** ở 320×256 (≈ 1280@400%) thanh tiêu đề + chân dính chiếm gần hết, `.overlay-dialog__body` chỉ cao 32 px; control 30–32 px + focus ring 8 px không lọt nên ring bị cắt khi Tab (2.4.7, P2) và nội dung khó đọc (1.4.10 khả dụng).
- **Đề xuất:** trong `snippets/overlay-dialog.liquid`, khi chiều cao nhỏ (`@media (max-height: …)` theo token) bỏ chân dính để body + footer cuộn chung. File dùng chung (impact-map) → cần task riêng.
- **Block dùng:** cart-drawer và mọi overlay-dialog có chân.

## FR-CD-5 — Token độ mờ cho trạng thái đang tải
- **Trạng thái:** ĐÓNG (2026-12-03, Biên bản T04 A1 `docs/plans/cart-drawer.md`): busy không còn mờ chữ; chỉ mờ ảnh sản phẩm (`.cart-line-item__media` `opacity: 0.6`, trang trí, không ảnh hưởng tương phản) nên không cần token. Mở lại nếu vùng tải khác cần mờ nội dung có chữ.
- **Vấn đề:** `token-map.csv` không có token opacity cho trạng thái busy/loading; `sections/cart-drawer.liquid` đang dùng `opacity: 0.7` cho `.cart-drawer__content[aria-busy='true']`.
- **Đề xuất:** thêm `--stf-opacity-busy: 0.7` vào base.css (tầng 1) rồi block đổi sang `var(--stf-opacity-busy)`.
- **Block dùng:** cart-drawer (và các vùng tải khác sau này).

## FR-CD-6 — Màu chữ lỗi đạt tương phản ở mọi color scheme
- **Trạng thái:** ĐỀ XUẤT (2026-12-03, a11y-auditor PRD-07 T04).
- **Tầng đích:** `config/settings_data.json` (màu `status_error` từng scheme) và/hoặc `snippets/css-variables.liquid` (token mới).
- **Vấn đề:** `--stf-status-danger` (= `status_error`) trên nền scheme: scheme-1 #ce2c31/#fff 5,21 đạt; scheme-2 #e5484d/#111 4,82 đạt; **scheme-3 #e5484d/#785c43 1,57 trượt**; **scheme-4 #e5484d/rgb(53,35,35) 3,79 trượt** (WCAG 1.4.3, chữ 16px cần ≥ 4,5).
- **Đề xuất:** (a) đổi `status_error` scheme 3/4 sang màu đạt ≥ 4,5 với nền scheme; hoặc (b) thêm token chữ lỗi riêng `--stf-status-danger-text` theo scheme (đạt ≥ 4,5).
- **Trong lúc chờ:** cart-drawer dùng `--stf-scheme-text` cho `.cart-line-item__error` (kèm chú thích `/* FR-CD-6: back to status-danger when it passes on all schemes */`); lỗi vẫn nhận biết qua `role=alert` + chữ.
- **Block dùng:** cart-drawer (cart-line-item), các thông báo lỗi khác sau này.

## FR-SD-1 — Nền khối chữ thẻ kết quả tìm kiếm (#ECEBE9) và nền nút đóng (#EDEDED)
- **Trạng thái:** ĐỀ XUẤT (PRD-09 Task.02, 2026-12-03).
- **Tầng đích:** `snippets/css-variables.liquid` (token scheme) hoặc chấp nhận `--stf-scheme-bg-secondary` (#F9F9F9).
- **Vấn đề:** nền thẻ thiết kế #ECEBE9 không có token (scheme-1 bg-secondary = #F9F9F9); nút đóng #EDEDED cũng lệch (đã ghi ở FR-CD-1/overlay-dialog, 36 px thay vì 28 px).
- **Đề xuất:** thêm token nền "card" theo scheme (ví dụ `--stf-scheme-bg-card`), hoặc duyệt dùng `bg-secondary`. Nếu thêm: `.search-result-card__body { background-color: var(--stf-scheme-bg-card, var(--stf-scheme-bg-secondary)); }`.
- **Trong lúc chờ:** `.search-result-card__body` dùng `--stf-scheme-bg-secondary` (chú thích FR-SD-1 tại chỗ). Giá/placeholder/tab chưa chọn dùng `--stf-scheme-text-secondary` (Biên bản).
- **Block dùng:** search-drawer, main-search (search-result-card).

## FR-SD-2 — Không có token cho chiều rộng cột/ô nhập nhỏ
- **Trạng thái:** GHI NHẬN (không chặn).
- **Vấn đề:** lưới `/search` dùng `--stf-size-148` làm cột tối thiểu và ô nhập `--stf-size-200` làm flex-basis (chọn bậc gần nhất có sẵn; chưa có thiết kế `/search`).
- **Block dùng:** main-search.

## FR-FIX06-1 — `info` cho setting `type_menu_uppercase` (FIX-06, 2026-12-06)
- **Tầng đích:** `config/settings_schema.json` (setting `type_menu_uppercase`, dòng ~1063) + `locales/en.default.schema.json`.
- **Lý do:** từ FIX-06, `--stf-tt-menu` áp cho nhãn nút Menu header, chữ logo dự phòng (tên cửa hàng khi chưa có ảnh logo) và drawer menu (cấp 1, tiêu đề, panel cấp 2 Below, tiêu đề panel Sidebar). Nhãn hiện chỉ là "Uppercase" trong nhóm "Header top-level menu" nên merchant không biết các chỗ trên cũng đổi theo.
- **Đề xuất:** thêm `"info": "t:settings.type_menu_uppercase_info"`, chuỗi en: "Also applies to the menu drawer and to the store name shown when no logo image is set." Cân nhắc thêm: đổi `default` thành `true` để cửa hàng mới khớp thiết kế (doc-writer hỏi, chủ dự án quyết).
- **Block dùng:** site-header, menu-drawer.
- **Cập nhật FR-SH-3:** biến `--stf-fw-menu`/`--stf-tt-menu`/`--stf-ls-menu` ĐÃ được `snippets/css-variables.liquid` sinh qua vòng lặp nhóm `menu` (doc-writer phát hiện 2026-12-06) → FR-SH-3 coi như ĐÃ ÁP; chủ dự án xác nhận rồi đóng.

## FR-NP-1 — Viền ô nhập (`--stf-input-border`) dưới 3:1 trên scheme nâu (scheme-3)
- **Trạng thái:** ĐỀ XUẤT, ưu tiên P2 (PRD-10 Task.02, 2026-12-03). Đo thật (a11y-auditor, `tools/qa/newsletter-popup-t02-a11y.cjs`): scheme-3 viền/nền popup 2,35:1 (trượt nếu xét riêng viền), nhưng nền ô #111/nền popup 3,07:1 và viền/nền ô 3,82:1 → ranh giới ô vẫn nhận ra nhờ nền ô; scheme-1 3,32, scheme-2 3,82, scheme-4 3,62 đạt. Chữ phụ scheme-3 4,63 (sát ngưỡng).
- **Tầng đích:** `config/settings_data.json` (màu `input_border`) hoặc `snippets/css-variables.liquid`.
- **Vấn đề (WCAG 1.4.11, UI ≥ 3:1):** scheme-1 `#8d8d8d` trên `#ffffff` ≈ 3,3:1 (đạt; computed rgb(141,141,141)). scheme-2 (`rgba(255,255,255,.4)` trên `#111111`) ≈ 3,8:1 và scheme-4 (trên `#352323`) ≈ 4:1, đạt sơ bộ. scheme-3 trên `#785c43` ≈ 2,3:1, TRƯỢT sơ bộ.
- **Đề xuất:** nâng alpha `input_border` của scheme-3 (khoảng `rgba(255,255,255,.6)`) hoặc dùng màu đặc đủ 3:1.
- **Trong lúc chờ:** `.newsletter-popup__input` dùng `--stf-input-border` nguyên trạng.
- **Block dùng:** newsletter-popup (cũng ô nhập của search-drawer, quantity-input).

## FR-NP-2 — Luôn chừa chỗ thanh cuộn: `html { scrollbar-gutter: stable }`
- **Trạng thái:** ĐÃ ÁP (agent, người dùng cho phép 2026-12-03). PRD-10 Task.04, người dùng chọn "B".
- **Tầng đích:** `assets/base.css`, luật `html` (dòng ~313).
- **Vấn đề:** `snippets/overlay-dialog.liquid` khóa cuộn bằng `html:has(dialog[data-overlay-dialog]:modal){overflow:hidden; scrollbar-gutter:stable}` → trên trang KHÔNG cuộn (thanh cuộn cổ điển, Windows/Chromium headless) header dịch 15 px khi dialog mở. Drawer mở do khách bấm (hadRecentInput, không tính CLS); newsletter-popup TỰ MỞ → tính CLS: 0,007 (1440) / 0,011 (375) (perf-auditor, `tools/qa/newsletter-popup-t04-cls.cjs`).
- **Đề xuất (dán):**
```css
html {
  scrollbar-gutter: stable;
}
```
(gộp vào luật `html` sẵn có). Sau khi áp: bỏ `scrollbar-gutter: stable` thừa ở `snippets/overlay-dialog.liquid` (luật khóa cuộn) — css-builder, file tầng 3.
- **Đánh đổi đã chấp nhận:** trang ngắn trên hệ có thanh cuộn cổ điển có dải trống 15 px bên phải.
- **Block dùng:** newsletter-popup (AC-T04-P1), mọi overlay-dialog (cart, search, menu, localization).

## FR-NP-3: Chữ hoa riêng một block (newsletter-popup ghi đè `--stf-tt-*`)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. Tạm chấp nhận bản hiện tại (người dùng "OK", 2026-12-04; bản đồ N17).
- **Hiện trạng:** `sections/newsletter-popup.liquid`, khối `{% stylesheet %}`, `.newsletter-popup { --stf-tt-heading: uppercase; --stf-tt-body: uppercase; --stf-tt-button: uppercase; }`. Đây là luật tầng 4 ghi đè biến tầng 2a. Biến này sinh từ Theme settings `type_heading_uppercase` / `type_body_uppercase` / preset (`snippets/css-variables.liquid:213–253`), và `base.css:723,738` đọc nó.
- **Mâu thuẫn cần quyết:** popup luôn in hoa vì thiết kế (spec, Q6 mặc định), bất kể merchant tắt chữ hoa trong Theme settings. Điều này đi ngược nguyên tắc ở Biên bản T02 PRD-10: "giá trị nào Theme settings đã có cài đặt thì theo theme settings".
- **Phương án:** (a) giữ nguyên, ghi lệch chủ đích. (b) Bỏ ghi đè, để popup theo Theme settings (lệch ảnh thiết kế). (c) Thêm setting block `uppercase` (checkbox, mặc định bật) rồi phát biến qua `{% style %}` tầng 5. (d) Thêm token/setting toàn cục cho "chữ hoa của overlay/popup" ở `css-variables.liquid`.
- **Block dùng:** newsletter-popup.

## FR-SL-1: Token màu đen đặc cho lớp phủ trên ảnh (slideshow)
- **Trạng thái:** ĐÃ ÁP 2026-12-04 (Task.04 PRD-11): `--stf-color-overlay` đã thêm vào `assets/base.css`; `blocks/_slide.liquid` (`.slide__overlay`) dùng `var(--stf-color-overlay)`, đã gỡ `/* MOVE→base.css */`.
- **Tầng đích:** `assets/base.css`, khối "Điều khiển phủ trên media" (cạnh `--stf-color-scrim`, dòng ~272).
- **Vấn đề:** `--stf-color-scrim` đã mang alpha 0,7 nên nhân với `overlay_opacity` (mặc định 40%) ra 28%, sai spec (đen 40%). Không có token đen đặc nào.
- **Đề xuất (dán):** `--stf-color-overlay: rgb(0 0 0);`. Sau khi áp: đổi fallback `rgb(0 0 0)` thành `var(--stf-color-overlay)`.
- **Block dùng:** slideshow (`_slide`); các block có lớp phủ trên ảnh sau này.
- **Cập nhật 2026-12-05:** `_slide` đã xóa; `.slide__overlay` nay ở `snippets/slide-frame.liquid`.

## FR-SL-2: Token z-index cho lớp nổi cục bộ trong component (`--stf-z-raised`)
- **Trạng thái:** ĐÃ ÁP 2026-12-04 (Task.04 PRD-11): `--stf-z-raised: 1` đã thêm vào `assets/base.css`; `sections/slideshow.liquid` (`.carousel__controls`) và `blocks/_slide.liquid` (`.slide__video-toggle`) dùng `var(--stf-z-raised)`, đã gỡ `/* MOVE→base.css */`.
- **Tầng đích:** `assets/base.css`, thang z-index (cạnh `--stf-z-header: 100 … --stf-z-skip: 400`, thêm mức nhỏ nhất).
- **Vấn đề:** thang hiện có chỉ từ 100 trở lên (toàn trang). Component cần nâng một phần tử lên trên anh em định vị trong cùng khối (nút điều khiển carousel đứng trước track trong DOM nên bị media/overlay/content của slide đè: không thấy, không click, mất vòng focus) thì không có mức dùng.
- **Đề xuất (dán):** `--stf-z-raised: 1;`. Sau khi áp: đổi `z-index: 1` thành `z-index: var(--stf-z-raised)`.
- **Block dùng:** slideshow; các component có lớp điều khiển phủ trên media.
- **Cập nhật 2026-12-05:** `_slide` đã xóa; `.slide__video-toggle` nay ở `blocks/_slide-video.liquid`.

## FR-CB-1: Token độ mờ 60% và bề rộng đoạn văn hẹp (collection-banner, PRD-15)
- **Trạng thái:** CHỜ chủ dự án (2026-12-10). Trong lúc chờ: tầng 4 trong `sections/collection-banner.liquid` kèm `/* MOVE→base.css */`.
- **Tầng đích:** `assets/base.css` (cạnh `--stf-opacity-50`, dòng ~65; nhóm khoảng cách/bề rộng).
- **Vấn đề:** lớp phủ banner = màu nền scheme × độ mờ. 50% cho chữ trắng trên ảnh trắng (scheme tối) chỉ 3.55:1 (trượt 4.5:1); 60% đạt ~4.95:1 (scheme tối) và ~6.6:1 (scheme sáng trên ảnh đen). Không có token 60%. Mô tả banner rộng ~570 px (~36rem): không có token bề rộng đoạn văn.
- **Đề xuất (dán):** `--stf-opacity-60: 0.6;` và `--stf-measure-narrow: 36rem;` (tên chờ chủ dự án đặt theo token-map).
- **Block dùng:** collection-banner; banner/hero có chữ trên ảnh sau này.

## FR-TI-1: Class preset .subheading (trust-icons, header-text lặp 6 thuộc tính)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. Tạm giữ ở tầng 4 kèm `/* MOVE→text-style-presets: FR-TI-1 */`.
- **Tầng đích:** 2b `snippets/text-style-presets.liquid` (theo khuôn preset hiện có).
- **Vấn đề:** `sections/trust-icons.liquid` (`.trust-icons__heading--subheading`) và `blocks/header-text.liquid:84-90` cùng viết lại 6 thuộc tính (font-family/size/weight/letter-spacing/text-transform + line-height) đọc `--stf-ff/fs/fw/ls/tt-subheading`; base.css không có class subheading.
- **Đề xuất (dán, đổi tên theo khuôn preset):**
```css
.subheading {
  font-family: var(--stf-ff-subheading);
  font-size: var(--stf-fs-subheading, var(--stf-fs-md));
  line-height: var(--stf-lh-md);
  font-weight: var(--stf-fw-subheading, var(--stf-fw-regular));
  letter-spacing: var(--stf-ls-subheading, 0);
  text-transform: var(--stf-tt-subheading, none);
}
```
- **Block dùng:** trust-icons, header-text. Sau khi áp: markup đổi sang class preset, xóa luật modifier ở hai file.

## PRD-08 product-card: setting toàn cục không dùng (chủ dự án quyết 2026-12-09)
- **Trạng thái:** KHÔNG DÙNG trong `snippets/product-card.liquid`; giữ nguyên trong `config/settings_schema.json`.
- `card_quick_add_icon`: thẻ dùng nút chữ ("Add to cart", "Choose options"), không icon (spec §10, kế hoạch Q3).
- `card_image_hover_zones`: khác nghĩa với `card_secondary_image_hover` (đổi ảnh khi hover cả thẻ; mũi tên carousel cho từ 3 ảnh); chưa nối.
- `card_quick_view_*`: giữ cho PRD-14 (quick view).
- **Đề xuất cho chủ dự án:** ẩn hoặc xóa hai setting đầu khỏi editor nếu không có kế hoạch dùng, để merchant không chỉnh một setting vô tác dụng.

## PRD-08 product-card (T02): các hệ số bo góc đang RỖNG
- **Tầng đích:** 2a `snippets/css-variables.liquid` (:268–272). **Lý do:** `--stf-card-radius-factor`, `--stf-badge-radius-factor`, `--stf-input-radius-factor` (:269) và `--stf-block-radius-factor` (:270) in ra rỗng (K1, không có assign), nên `calc(var(--stf-card-radius-factor, 0) * …)` trong thẻ sản phẩm vô hiệu: ảnh và badge luôn vuông dù merchant chọn bo góc.
- **Đề xuất:** gán giá trị như `button_radius_factor` (:47–51). Card: chỉ 0/1 theo `settings.radius_product_cards` (square/rounded, schema:105–117). Badge: 0/1/9999 theo `settings.radius_product_badges` (schema:121–133). Sửa luôn `input_radius_factor` và `block_radius_factor` để chủ dự án làm một lần. Không cần sửa CSS thẻ: đã đọc sẵn hai biến.
- **Block dùng:** product-card (media, badge); input/block factor: các block sau.

## FR-MC-1: Viền và nền ô nhập trượt tương phản ở scheme 3–4 (main-collection, PRD-16)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** `config/settings_data.json` (màu `input_border`/`input_bg` của scheme-3, scheme-4) hoặc 2a `snippets/css-variables.liquid`.
- **Số đo (spec main-collection §11):** viền ô nhập / nền trang s3 = 1,24:1, s4 = 2,99:1 (cần ≥ 3:1, WCAG 1.4.11); nền ô nhập #111 / nền trang s4 = 1,27:1. Scheme 3–4 đang dùng `input_bg` #111 và `input_border` #FFFFFF66 như scheme-2.
- **Đề xuất:** scheme-3/4 đặt `input_border` ≥ 3:1 so với cả nền trang và nền ô (ví dụ trắng đặc, hoặc `input_bg` trùng nền scheme + viền trắng ≥ 60%). Chủ dự án chọn giá trị theo design system.
- **Block dùng:** facet-filters (ô giá, checkbox), mọi form dùng token input. Trong lúc chờ: main-collection mặc định scheme-1 (đạt 3,32:1).

## FR-QV-1: Mặc định card_quick_view_action = modal (quick-view, PRD-14) — THAY THẾ 2026-12-11: người dùng bỏ hẳn setting, quick view luôn modal (Task.03c); chủ dự án cập nhật dòng 125 `docs/design-system/theme-settings.csv`
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** `config/settings_schema.json:1597` (default) và `config/settings_data.json`.
- **Lý do:** ảnh thiết kế quick view là modal; mặc định hiện là `drawer` (theme-settings.csv dòng 125). Người dùng chốt 2026-12-10: hỗ trợ cả hai, đề xuất đổi mặc định sang `modal`.
- **Block dùng:** quick-view. Trong lúc chờ: quick view theo giá trị setting hiện có (drawer).

## FR-QV-2: Mâu thuẫn --stf-size-1200 (quick-view, PRD-14)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** `docs/design-system/token-map.csv` dòng 18 hoặc `assets/base.css:57`.
- **Số đo:** base.css `--stf-size-1200` = 75rem (1200 px), token-map ghi 48. Một trong hai sai.
- **Block dùng:** overlay-dialog modal (`min(--stf-size-1200, 100% - inset)`), quick-view.

## FR-PCH-1: SVG icon cho card_quick_add_icon / card_quick_view_icon (product-card-hover, PRD-08c)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN (người dùng "ok" 2026-12-11). **Tầng đích:** `assets/` (SVG icon) + bảng `docs/design-system/theme-settings.csv`.
- **Vấn đề:** hai setting có sẵn trong `config/settings_schema.json` nhưng chưa file nào đọc; `assets/` thiếu SVG cho các lựa chọn expand, magnifier, eye. Thẻ mới tạm dùng icon cố định `plus` (thêm giỏ) và `zoom-in` (quick view).
- **Cần:** thêm SVG còn thiếu theo quy ước `snippets/icon.liquid`; khi có, builder nối setting vào `snippets/product-card.liquid` (một task nhỏ). Hoặc chủ dự án gỡ hai setting nếu không cần cho merchant chọn.
- **Block dùng:** product-card (thẻ sản phẩm, mọi lưới).

## FR-PCR-1: card_image_hover thay hai checkbox ảnh hover (product-card-refine, PRD-08d)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** `docs/design-system/theme-settings.csv` (dòng 110 `card_image_hover_zones`, và dòng `card_secondary_image_hover` nếu có).
- **Đổi:** gỡ hai checkbox `card_secondary_image_hover`, `card_image_hover_zones`; thêm MỘT dòng ngay sau `card_image_ratio`: Product cards / Images / "Image on hover" / `card_image_hover` / select `none = None | second_image = Second image | zones = Hover zones` / mặc định `second_image` (khớp hành vi hiện tại). Không thể bật hai kiểu cùng lúc.
- **Lưu ý:** `config/settings_data.json` (chưa commit) còn hai khóa cũ mồ côi; code không đọc (Biên bản G2a mục 1).
- **Block dùng:** product-card (collection, search, recommendations, quick view).

## FR-PM-1: Token màu/kích thước thư viện media sản phẩm (main-product, PRD-17a T02)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** `docs/design-system/token-map.csv`, `assets/base.css` mục token. Spec `docs/specs/pre-order-product.md` §4.
- **CM2** nền khung media #EFF1F5: dùng tạm `--stf-scheme-bg-secondary` (#F9F9F9). **CM13/CM14** nền nút đóng/trước #EDEDED, nút sau #1C1C1C: nút đóng dùng `--stf-scheme-bg-secondary`; nút trước/sau do carousel (scrim). **CM16** thumbnail 58x72: carousel dùng `--stf-size-56`; cần token 58 và 72 nếu muốn khớp. **CM19** thời lượng/easing: `--stf-duration-base`, `--stf-ease-out` có trong base.css nhưng thiếu token-map (T02 chưa dùng; T04 dùng).
- **Tầng 4 tạm:** tỷ lệ khung `5 / 6` (= 580x695 P01) và bề rộng ảnh zoom 55% (= 711/1303 P06) là custom property có tên trong `_product-media.liquid`; khoảng cách cột 64 (thiết kế 90, CM17 không token).
- **Block dùng:** main-product, product-media.

## FR (FIX-33, 2026-12-18): khối viền lưới sản phẩm dùng chung khi listing_column_gap = none
- **Trạng thái: HẾT CẦN (2026-12-23, PRD-19e).** `product-recommendations` chuyển sang hàng cuộn nên viền khác hẳn (chỉ đường giữa thẻ); khối dưới đây chỉ còn một nơi dùng là `main-collection`. Mở lại khi có lưới sản phẩm thứ hai.
- Tầng đích: 1 (base.css) hoặc snippet tầng 3 dùng chung cho lưới thẻ sản phẩm.
- Lý do: `sections/main-collection.liquid` và `sections/product-recommendations.liquid` lặp y hệt khối (~380 B mỗi file): lưới `clip-path: inset(calc(-1 * var(--stf-space-16)) var(--stf-product-grid-border-width) var(--stf-product-grid-border-width) calc(-1 * var(--stf-space-16)))` + item `border-inline-end`/`border-block-end: var(--stf-product-grid-border-width) solid var(--stf-scheme-border)`. Khi có class lưới chung (ví dụ `.product-grid` / `.product-grid__item`), hai section bỏ khối riêng.
- Block dùng: FIX-33 (main-collection, product-recommendations), PRD-24 (collection-tabs: `.s-collection-tabs__grid--bordered`; shop-the-image: `.s-shop-the-image__grid--bordered`); các lưới sản phẩm sau này.

## FR-PB-1: Luật nhãn Sale / Sold out dùng chung (product-info, PRD-19b T02)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** 1 (`assets/base.css`), một class nhãn chung.
- **Lý do:** `snippets/product-badges.liquid` (`.product-badges__badge`) và `snippets/product-card.liquid` (`.product-card__badge`) lặp cùng bộ kiểu chữ, đệm, bo góc `--stf-badge-*`. Đoạn CSS sẵn để dán: khối `.product-badges__badge` và hai modifier trong `product-badges.liquid`.
- **Cách khác không cần sửa nền tảng:** thẻ sản phẩm gọi `product-badges` (ghi ở `docs/refactor-backlog.md`).
- **Block dùng:** product-card, _product-info.

## FR-PRD20a-1: Bảng Theme settings thiếu ô mức miễn phí quốc tế (2026-12-23)
- **Trạng thái:** schema ĐÃ SỬA (người dùng duyệt); CHỜ CHỦ DỰ ÁN thêm dòng vào file Excel rồi xuất lại `docs/design-system/theme-settings.csv`.
- **Dòng cần thêm:** `cart_free_shipping_product_international` · kiểu `product` · không mặc định · nhóm Cart · "Mức miễn phí vận chuyển cho khách ở nước khác nước của cửa hàng; để trống thì dùng `cart_free_shipping_product`".
- **Dùng ở:** `snippets/cart-free-shipping.liquid`.

## FR-PRD21a-1: Khung trang dùng chung (apps, custom-liquid; 2026-12-23)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN, xem ở đợt refactor. **Tầng đích:** 1 (`assets/base.css`), một class tiện ích.
- **Đoạn sẵn:** `max-width: var(--stf-page-width, var(--stf-container-xl)); margin-inline: auto; padding-inline: var(--stf-layout-padding);`
- **Lý do:** `sections/apps.liquid`, `sections/custom-liquid.liquid`, `sections/main-product.liquid`, `sections/main-list-collections.liquid` lặp cùng khung (~100 B mỗi file).
- **Block dùng:** bốn file trên, và các trang còn thiếu (F01).

## FR-HF4-1: Setting tiếng của video (2026-12-28)
- **Trạng thái:** ĐÃ DUYỆT 2026-12-28 (người dùng "Chọn A"), làm ở `home-feedback-4` Task.04. Người dùng yêu cầu: "Bật hay tắt tiếng của video cho vào setting nhé", mặc định tắt.
- **Tầng đích:** `config/settings_schema.json`, một checkbox `video_sound`, default `false`, nhãn "Play videos with sound"; khóa ở `locales/en.default.schema.json`.
- **Lý do:** một chỗ cho section Video, video ở trang sản phẩm, quick view và cửa sổ video. Video tự chạy (nền slideshow, video lặp, rê chuột) luôn tắt tiếng: trình duyệt chặn tự phát có tiếng.
- **Không duyệt thì:** checkbox riêng ở section Video; video sản phẩm luôn bắt đầu tắt tiếng, khách bật bằng thanh điều khiển.

## FR-FIX65-1: Giãn mục danh sách có liên kết (2026-12-26)
- **Trạng thái:** CHỜ CHỦ DỰ ÁN. **Tầng đích:** 1 (`assets/base.css`).
- **Đoạn sẵn:** `:where(li:has(a) + li:has(a), li:has(a) > :is(ul, ol):has(a)) { margin-block-start: var(--stf-space-8); }` (cần loại menu, danh sách thẻ, `role="list"` trước khi áp chung; phải đo hồi quy).
- **Lý do:** người bán gõ danh sách liên kết trong ô richtext thì hai link cách nhau dưới 24 px (WCAG 2.5.8), Lighthouse Accessibility tụt còn 97. Đã sửa riêng ở `_product-accordion`, `rich-text` (FIX-65).
- **Nơi còn lại, suy từ CSS, chưa đo:** _faq-item, header-text, site-footer, newsletter-popup, contact-form, size-chart, collection-banner.
- **Không duyệt thì:** sửa từng file như FIX-65, khoảng 120 B mỗi file.
