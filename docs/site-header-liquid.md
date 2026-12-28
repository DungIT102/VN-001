# site-header.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/site-header.liquid`
Liên quan: [header-nav-liquid.md](header-nav-liquid.md) · [header-nav-js.md](header-nav-js.md) · [account-loader-js.md](account-loader-js.md) · [site-header-js.md](site-header-js.md) · [header-group-json.md](header-group-json.md) · [theme-liquid.md](theme-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) (FR-SH-1..4) · [menu-drawer-liquid.md](menu-drawer-liquid.md) · [base-css.md](base-css.md) · [settings-data-json.md](settings-data-json.md) · [settings-schema-json.md](settings-schema-json.md) · spec `docs/specs/site-header.md` · kế hoạch `docs/plans/site-header.md` · báo cáo `docs/reports/site-header.md`

Section header khung (PRD-04): nút "Menu" (mở ngăn kéo điều hướng của PRD-05), logo, ba icon (account, search, cart). Viết tay, không sinh bằng script. Nằm trong header group, ngay sau thanh thông báo ([header-group-json.md](header-group-json.md)). Tự có `{% stylesheet %}` (tầng 4) và `{% style %}` (tầng 5); JS nằm ở [site-header-js.md](site-header-js.md). Từ PRD-05, section còn `render 'menu-drawer'` ([menu-drawer-liquid.md](menu-drawer-liquid.md)) và có nhóm setting Navigation. Màu nền/chữ không còn setting riêng của section: lấy từ Theme settings `header_color_scheme` (FIX-SCHEME). Bộ chọn quốc gia/ngôn ngữ (PRD-06) **chưa có**: section chỉ chừa chỗ.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (`sections/site-header.liquid`) + custom element `site-header` (JS riêng) |
| Nơi dùng | `sections/header-group.json` (mọi trang) |
| Mã PRD | PRD-04; sửa thêm: FR-SH (z-index, skip link), FIX-SCHEME (màu theo Theme settings), FIX-MENU-ICON (icon Menu), PRD-05 (nút Menu mở drawer + nhóm Navigation) |
| JS | Có, `assets/site-header.js`, chỉ nạp khi bật `sticky` |
| Ngân sách | CSS stylesheet ≤ 3,2 KB min (trần chốt 2026-11-30) · **đo lại 2026-12-01: 2.878 B min / 945 B gzip** (`tools/qa/minify-stylesheet.cjs`; thấp hơn 3.199 B của T04 vì FR-SH chuyển 2 luật sang `base.css`, dù đã thêm luật icon Menu) · JS 1.581 B min (xem JS doc) · DOM ≤ 40 node (**chưa đo**; nút Menu thêm tối đa 5 node, xem mục 3) · CLS 0 |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt mục 0 của `docs/plans/site-header.md` (nhiều dòng ngày 2026-11-30).
- Không có generator ghi đè. Header group là file editor có thể ghi đè (xem [header-group-json.md](header-group-json.md)), còn file section này thì không.
- **Ba giá trị mặc định lặp ở hai nơi** (schema và `{% style %}`/`{% stylesheet %}`): 85, 70, 16 (px) và `#ffffff`. Đổi default trong schema mà quên đổi `{% style %}` (so sánh `!= 85`…) và fallback CSS (`5.3125rem`, `4.375rem`) thì kết quả sai mà không báo lỗi (mục 4.3).
- **FR-SH-1/2 ĐÃ ÁP** (nhánh `feat/FR-SH-foundation-t01`, @443a633): z-index, wrapper header và skip link nay nằm ở `assets/base.css` (mục 4.1). Không còn chú thích `MOVE→base.css FR-SH-1/2` trong section. Đừng thêm lại luật `.skip-link` hay wrapper vào đây (hai bản).
- **Màu section theo Theme settings** (FIX-SCHEME): `site-header.liquid` đọc `settings.header_color_scheme.id`. Setting `color_scheme` của section đã gỡ; giá trị `color_scheme` đã lưu ở theme cũ (nếu có) sẽ không còn ai đọc (chưa xác minh trên theme đã có dữ liệu merchant).

## 1. Quyết định kiến trúc
### 1.1 Section + custom element nhỏ (phương án A)
**Vấn đề.** Header cần dính đầu trang, ẩn khi cuộn xuống, trong suốt đè hero rồi chuyển đặc. Chỉ bằng CSS thì "ẩn khi cuộn" và "đặc sau khi cuộn qua hero" không làm được ổn định.
**Giải pháp (người dùng "Chốt" 2026-11-30).** Section trong `header-group`, chưa có block (PRD-05 sẽ thêm local block mega menu; section khai `"blocks": []`), cộng `assets/site-header.js` chỉ nạp khi `sticky` bật.
**Ưu.** Markup, schema, style gom một chỗ; tắt sticky thì 0 byte JS. **Nhược.** Trạng thái trong suốt/đặc/ẩn bị chia hai nơi (CSS đọc `data-*`, JS đặt `data-*`): sửa một bên phải kiểm bên kia.
**Cách khác đã cân nhắc (Biên bản).**
| Phương án | Vì sao loại |
|---|---|
| B: chỉ CSS | Phải bỏ "Hide on scroll"; trong suốt + dính đè nội dung nên trượt tương phản |
| Theme block cho logo/icon | Chỉ dùng trong header, không nơi khác |
| Scroll-state query (CSS) | Thiếu Firefox/Safari |

### 1.2 Trong suốt đè hero bằng lề âm cố định
**Vấn đề.** Header trong suốt phải nằm đè lên section đầu mà không đẩy nội dung, và không làm layout nhảy (CLS) khi chuyển sang đặc.
**Giải pháp.** Khi `body:has(main > .shopify-section:first-child [data-transparent-header-ready])` thì wrapper header có `margin-bottom: calc(-1 * var(--stf-sh-height, var(--stf-size-56)))`. Hộp header giữ nguyên kích thước ở cả hai trạng thái; chỉ đổi màu nền/chữ nên CLS = 0 (đo T04-P1).
**FIX-24 (2026-12-17).** Điều kiện trong suốt đổi từ `:not([data-solid])` sang `:not([data-stuck])` (khối `@media (forced-colors: none)`): `data-stuck` là nguồn trạng thái duy nhất, ghi bởi [site-header-js.md](site-header-js.md). Sticky tắt thì không bao giờ có `data-stuck` nên header luôn trong suốt trên hero. Luật `box-shadow: none` trong khối trong suốt đã xóa: không `data-stuck` thì luật bóng (`[data-stuck]:not([data-hidden])`) tự không áp.

**FIX-28 (2026-12-17).** Khi dialog menu kiểu Below đang mở, header có nền lại: selector thành `.site-header:not([data-stuck], :has(~ .menu-drawer--below[open]))`. *Vấn đề:* chỉ ô menu bên trái có nền, phần header còn lại vẫn trong suốt, khác hình mẫu. *Vì sao CSS:* dialog là phần tử anh em đứng sau `<site-header>` trong cùng section, nên không cần JS. Lề âm của section giữ nguyên nên không xê dịch. Kiểu Sidebar không đổi. *Bẫy:* dời dialog ra khỏi section thì luật này mất tác dụng. Kiểm: `tools/qa/header-below-solid.cjs`.
**Ưu.** Trạng thái đầu trang đúng ngay khi vẽ, không cần JS (JS chỉ ghi `data-stuck` khi cuộn). **Nhược.** Phụ thuộc `:has()`; section đầu trang phải tự đặt `data-transparent-header-ready` (hiện có `sections/slideshow.liquid`, `sections/collection-banner.liquid` và fixture `sections/qa-transparent-ready.liquid`). **Header không sticky** thì cả script sớm lẫn JS đều không được in, `--stf-sh-height` không có: lề âm rơi về fallback `var(--stf-size-56)`, đúng vì chiều cao hàng luôn 56 px (logo bị `max-height: var(--stf-size-44)`).
**Cách khác.** Chỉ có trong Biên bản: logo ảnh `max-height` + `object-fit: contain` để header luôn 3.5rem (lead, 2026-11-30). Phương án khác chưa được ghi nhận.

### 1.3 Lớp phủ tương phản (gradient scrim)
**Vấn đề.** Chữ trắng trên ảnh sáng mất tương phản.
**Giải pháp.** Setting `transparent_overlay` (0–100, bước 10) vẽ gradient từ `--stf-color-scrim` mờ dần xuống trong suốt, đặt trên `.site-header__bar` (không pseudo-element, không tạo stacking context). Mặc định 0 = không vẽ.
**Số đo.** Trên nền mẫu `#B29888`, mức tối thiểu để chữ trắng ≥ 4,5:1 là **80% = 4,77:1** (T04-A1; lớp phủ 40% chỉ 3,61:1 vì gradient mờ dần nhân với alpha 0,7 của scrim). Mức này ghi trong `info` của setting.
**Nhược.** Mặc định 0 nên merchant phải tự bật; chữ trắng trên ảnh sáng KHÔNG đạt nếu để 0. Người dùng đã chọn giữ gradient mờ dần (phương án B, 2026-11-30) thay vì scrim phẳng.

### 1.4 Màu theo Theme settings, không theo section (FIX-SCHEME)
**Vấn đề.** Trước đây `site-header` và `announcement-bar` mỗi section có `color_scheme` riêng; merchant phải chọn lặp ở nhiều nơi và có thể chọn lệch nhau.
**Giải pháp (người dùng "ok theo A" 2026-11-30, ĐỔI HƯỚNG sau khi chốt).** Thêm hai setting toàn cục `header_color_scheme` (mặc định `scheme-1`) và `announcement_color_scheme` (mặc định `scheme-3`) vào `config/settings_schema.json`, cùng kiểu và nhóm với `drawer_color_scheme`; gỡ `color_scheme` khỏi hai section, khỏi `header-group.json` và gỡ khóa locale thừa. Phạm vi quy tắc: header, thanh thông báo và mọi section "khung" về sau (footer, drawer…); section nội dung (slideshow, newsletter…) vẫn có `color_scheme` riêng.
**Ưu.** Một nơi chỉnh màu khung. **Nhược.** Đổi giá trị chung là đổi mọi trang cùng lúc; không còn cách đặt header khác màu theo từng instance. Thay thế quyết định lộ trình cũ "một `color_scheme` mỗi section" cho section khung. Chi tiết: [settings-schema-json.md](settings-schema-json.md), [settings-data-json.md](settings-data-json.md).
**Bẫy.** Phần CSS không đổi: stylesheet vẫn rebind `--stf-scheme-text` ở trạng thái trong suốt. Class `color-<id>` vẫn phải có trong `css-variables.liquid` (mọi scheme được sinh biến).

### 1.5 Icon trước chữ "Menu" (FIX-MENU-ICON)
**Vấn đề.** Ảnh thiết kế `Header-01.1.png` có icon hai vạch bên trái chữ "MENU"; ảnh cũ bị nhãn editor che nên spec cũ ghi "không có icon".
**Giải pháp (người dùng "Chốt, giữ số" 2026-11-30).** `{%- render 'icon', name: 'hamberger' -%}` trước `<span class="site-header__menu-label">`; icon `aria-hidden` (do `icon.liquid`), tên truy cập vẫn là chữ "Menu"; cỡ icon theo `icon_size` như ba icon phải (qua `--stf-icon-size` đặt trên `.site-header__bar`); `gap: var(--stf-size-12)` giữa icon và chữ. Hàng giữ 3.5rem. Ngân sách DOM nút Menu ≤ +5 node (span icon + svg + 2 path + span nhãn).
**Lệch đã chấp nhận.** Tên file là `hamberger.svg` (viết sai chính tả của "hamburger"; `render 'icon', name: 'hamberger'` phải khớp đúng tên này). SVG hiện có: 2 vạch dài 20 trong khung 24, cách nhau 10 (tỉ lệ 0,5); ở khung 16 px vạch dài 13,3 và cách 6,7. Ảnh cho vạch dài ~16, cách ~4 (tỉ lệ 0,25). Người dùng "ok" dùng `hamberger.svg` có sẵn; SVG khớp ảnh và đổi tên thành `hamburger` là FR-SH-5 trong [foundation-requests.md](foundation-requests.md). Gap 12 px: ảnh ~13 px (chưa có token 13, dùng `--stf-size-12`).
**Cách khác.** Chỉnh SVG ngay: loại vì `assets/*.svg` là vùng không động trong PRD-04/05 (kế hoạch). "MENU" in hoa: không ép trong code, chờ FR-SH-3.
**Bẫy đổi tên.** Khi FR-SH-5 đổi `hamberger` → `hamburger`, `render 'icon', name: 'hamberger'` vẫn KHÔNG báo lỗi: `icon.liquid` rơi về `arrow-right.svg` khi không tìm thấy file, nên nút Menu sẽ hiện mũi tên thay vì icon. Đổi tên file thì đổi cả chỗ gọi cùng lượt.

### 1.6 Chữ "Menu" ẩn dưới 48em (PRD-06b, commit 5446abb)
**Vấn đề.** Chủ dự án muốn mobile chỉ còn icon.
**Giải pháp (chủ dự án quyết).** `.site-header__menu-label` mặc định `display: none`, hiện lại từ `@media (min-width: 48em)`. Vì `display: none` cũng gỡ chữ khỏi cây truy cập, nút có `aria-label="{{ 'site_header.menu' | t | escape }}"` làm tên. **Bẫy:** gỡ `aria-label` thì mobile mất tên nút.
**Đo.** CSS section **3.371 B min** (`tools/qa/css-size.cjs`; số 2.878 B ở mục 0 là bản cũ 2026-12-01). Ở 375: nút 44×44, header 56 px, axe 0 (Chromium, Firefox); WebKit CHƯA KIỂM.

## 2. Schema
### 2.1 Setting
Cột "Hiệu lực": **Ngay** = đã có CSS/markup đọc.
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `sticky` | Header dính đầu trang | checkbox, **true** | Thuộc tính `data-sticky`; `position: sticky`; nạp `site-header.js`; `scroll-padding-top` trên `:root` | Ngay |
| `hide_on_scroll` | Ẩn khi cuộn xuống | checkbox, **true** | Thuộc tính `data-hide-on-scroll`; **chỉ có tác dụng khi `sticky` bật** (JS không nạp nếu tắt sticky) | Ngay (khi sticky) |
| `mobile_layout` (PRD-04c) | Bố cục mobile | select: `logo_left_menu_right`, **`logo_left`**, `logo_center` | Modifier `site-header__bar--mobile-<giá trị, `_` → `-`>`; vị trí nút Menu và icon tìm kiếm (mục 2.2) | Ngay (chỉ dưới 48em) |
| `desktop_layout` (PRD-04c) | Bố cục desktop | select: `logo_left_inline`, `logo_left_center`, `logo_center_inline`, **`drawer`** | Modifier `site-header__bar--desktop-<…>`; có render `header-nav` hay không (mục 2.2) | Ngay (từ 75em; menu `menu` rỗng thì ép về `drawer`) |
| `dropdown_open_on` (PRD-04c) | Mở dropdown bằng gì (nhãn "Open dropdown items on") | select: **`hover`**, `click` | `data-open-on` của `<header-nav>` ([header-nav-js.md](header-nav-js.md)). `visible_if`: chỉ hiện khi `desktop_layout != 'drawer'`. Cảm ứng luôn là Click (nêu trong `info`) | Ngay (khi có menu ngang) |
| ~~`color_scheme`~~ (ĐÃ GỠ, FIX-SCHEME) | — | — | Thay bằng Theme setting `header_color_scheme` (color_scheme, **`scheme-1`**, nhóm Colors): `assign header_scheme = settings.header_color_scheme.id` → class `color-<id>` ở `<site-header>`. Xem [settings-schema-json.md](settings-schema-json.md) | Ngay |
| `menu` | Menu hiện ở drawer (cấp 1 trở xuống) | link_list, mặc định `main-menu` | `drawer_menu` trống hoặc 0 link thì drawer dùng `menu`; truyền vào `menu-drawer` | Ngay |
| `drawer_menu` | Menu riêng cho drawer | link_list, rỗng (trống = dùng `menu`) | Ưu tiên hơn `menu` khi có ít nhất 1 link | Ngay |
| `secondary_menu` | Menu phụ | link_list, rỗng | `<nav>` thứ hai trong drawer; chỉ cấp 1, chữ nhỏ | Ngay |
| `customer_account_menu` | Menu tài khoản | link_list, rỗng (**không default**: link_list chỉ nhận default `main-menu`/`footer`, CLAUDE.md mục 13 và Biên bản) | `<nav>` thứ ba, cuối drawer | Ngay |
| `show_nested_arrow` | Mũi tên ở mục có cấp con | checkbox, **true** | Tham số `show_arrow` của `menu-drawer` | Ngay |
| `drawer_style` (PRD-05b) | Kiểu drawer (nhãn editor "Drop-down menus style") | select: `below` ("Below"), `sidebar` ("Sidebar"); **`sidebar`** | Tham số `drawer_style` của `menu-drawer`: class `menu-drawer--<kiểu>`, bố cục, logo, class chữ. Sidebar còn nhận `logo`, `logo_width`, `shop_name` từ section | Ngay |
| `logo` | Ảnh logo | image_picker, rỗng | `image_tag`; rỗng thì hiện tên cửa hàng (chữ, cắt 40 ký tự) | Ngay |
| `logo_width` | Rộng logo desktop | range 40–200, bước 5, px, **85** | `--stf-sh-logo-width` (≥ 768px), `width`/`height`/`widths`/`sizes` của ảnh | Ngay |
| `logo_width_mobile` | Rộng logo mobile | range 40–150, bước 5, px, **70** | `--stf-sh-logo-width-mobile`, `sizes` | Ngay |
| `icon_size` | Cỡ icon | range 12–24, bước 2, px, **16** | `--stf-sh-icon-size` → `--stf-icon-size` trên `.site-header__bar` | Ngay |
| `transparent_text` | Màu chữ/icon khi trong suốt | color, **`#ffffff`** | `--stf-sh-transparent-text` | Ngay (khi trong suốt) |
| `transparent_logo` | Logo riêng khi trong suốt | image_picker, rỗng | Ảnh thứ hai (`lazy`, `alt=""`), chỉ hiện khi trong suốt; chỉ render khi đã có `logo` | Ngay (khi trong suốt) |
| `transparent_overlay` | Độ đậm lớp phủ | range 0–100, bước 10, %, **0** | `--stf-sh-overlay` (số 0–100) | Ngay (khi trong suốt) |
| `show_country_selector` (PRD-06) | Hiện bộ chọn nước/tiền tệ | checkbox, **true** (theo Biên bản) | Tham số cùng tên của `localization-form` (toggle header, toggle chân drawer, dialog). Chỉ có tác dụng khi store có > 1 nước | Ngay |
| `show_country_name` (PRD-06) | Hiện tên nước trong nút | checkbox, **false** | Như trên; tên cắt `…` ở 120px | Ngay |
| `show_country_flag` (PRD-06) | Hiện cờ | checkbox, **true** | Như trên (nút và danh sách) | Ngay |
| `show_language_selector` (PRD-06) | Hiện bộ chọn ngôn ngữ | checkbox, **true** | Như trên; chỉ có tác dụng khi > 1 ngôn ngữ | Ngay |
**PRD-06: bộ chọn quốc gia/ngôn ngữ.** Nhóm 4 setting nằm sau Transparent header, dưới hai `header` "Country/region selector" và "Language selector" (kèm `info` link tới markets/languages). Section render `localization-form`: `part: 'toggle'` đầu `.site-header__icons` (với `always_visible: localization_always_visible`, true khi `has_drawer` false để mobile vẫn mở được), truyền 4 cờ vào `menu-drawer` (toggle chân drawer), và `part: 'dialog'` MỘT lần sau drawer, ngoài `<site-header>`. Xem [localization-form-liquid.md](localization-form-liquid.md). Mặc định (đã đối chiếu `default` trong schema, site-header.liquid:478–501): selector true, name false, flag true, language true.
**Nhóm Navigation (PRD-05 5 setting + PRD-05b 1 = 6 setting).** `menu`, `drawer_menu`, `secondary_menu`, `customer_account_menu`, `show_nested_arrow`, `drawer_style` (đặt sau `show_nested_arrow`), đặt sau `desktop_layout`, dưới `header` "Navigation" (`t:site_header.headers.navigation`). **`drawer_style` đổi nghĩa so với dự kiến PRD-05:** PRD-05 HOÃN "Drop-down menus style" vì nghĩ nó chỉ có tác dụng ở layout inline; Biên bản PRD-05b (2026-12-01, mục 0 mặc định 1) dùng chính setting đó cho KIỂU DRAWER (`drawer_style`) và viết lại `info`; layout inline desktop sau này dùng lại. "Open dropdown items on" vẫn HOÃN. **Default `sidebar` đổi giao diện drawer của PRD-05 trên mọi cửa hàng** (người dùng chọn default). `info` hiện tại: "Below opens the drawer under the header, with a close (X) and Menu title. Sidebar opens a full-height panel that includes the logo." (so với code Below: dialog từ top 0, thanh trên đè header: xem [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 1.5). Nhóm Logo, Icons, Transparent header (nhãn nhóm "Logo", "Icons", "Transparent header" và đoạn hướng dẫn) là `header`/`paragraph` trong schema. Mọi `range` có ≥ 3 bước (CLAUDE.md mục 13). Preset: một preset tên `t:site_header.name`. Chuỗi `t:` nằm ở [en-default-schema-json.md](en-default-schema-json.md).
**Bẫy (đã lỗi thời từ PRD-04c).** Bản cũ ghi `mobile_layout`/`desktop_layout` chỉ có một lựa chọn và chưa nối; nay đã nối (hàng ở bảng 2.1 và mục 2.2). `drawer_style` nay có `info` "Applies to the Menu drawer only…": menu con của menu ngang LUÔN xổ xuống dưới, không theo Below/Sidebar (Biên bản PRD-04c mục 0).
**Bẫy giá trị đã lưu.** `mobile_layout = logo_left` vẫn có nghĩa "menu trái, logo, icon phải" (giao diện cũ); chỉ NHÃN đổi thành "Logo with menu left, navigation right" (`site_header.options.logo_left`). Đổi giá trị thay vì nhãn thì mất giao diện của merchant.

### 2.2 Bố cục desktop × mobile (PRD-04c)
Phạm vi và chủ đích: Biên bản `docs/plans/header-layouts.md` mục 0. Hai bậc breakpoint: **48em** (768 px) và **75em** (1200 px).
| Khung rộng | Bố cục áp | Thứ tự trong hàng |
|---|---|---|
| < 48em | `mobile_layout` | `logo_left`: Menu, logo \| tài khoản, tìm kiếm, giỏ. `logo_left_menu_right`: logo \| tài khoản, tìm kiếm, giỏ, Menu. `logo_center`: Menu + tìm kiếm \| logo giữa \| tài khoản, giỏ |
| 48em – 74.99em | Mọi `desktop_layout` trông như Drawer | Menu trái, logo giữa, icon phải; tìm kiếm thứ hai và Menu cuối bị ẩn |
| ≥ 75em, `drawer` | Như cũ | Menu, logo giữa, icon phải |
| ≥ 75em, `logo_left_inline` | cột `auto minmax(0,1fr) auto`, khoảng cách 32 px | logo, menu ngang liền sau, icon phải |
| ≥ 75em, `logo_left_center` | cột `minmax(max-content,1fr) minmax(0,auto) minmax(max-content,1fr)`, `--stf-header-nav-justify: center` | logo trái, menu giữa, icon phải |
| ≥ 75em, `logo_center_inline` | cột `minmax(0,1fr) auto minmax(max-content,1fr)`, `--stf-header-nav-panel-end: 0 auto` | menu trái, logo giữa, icon phải |
Từ 75em, bố cục khác `drawer` ẩn nút Menu (`display: none`). **Menu rỗng:** `menu` không có link thì `desktop_layout` bị ép về `drawer` (đoạn đầu file: `if nav_menu == blank or nav_menu.links.size == 0`), nên không render `header-nav`. Hiện `secondary_menu` và `drawer_menu` KHÔNG xuất hiện ở menu ngang, chỉ trong drawer (Biên bản G2a).
Dòng `dropdown_open_on` ở 2.1 có `visible_if`; giá trị còn lưu khi `desktop_layout = drawer` nhưng không ai đọc.

## 3. Cấu trúc HTML
```
<site-header.site-header.color-X [data-sticky] [data-hide-on-scroll]>
  <header.site-header__bar>                 // landmark banner
    {% if has_drawer %}
    <button.site-header__menu.body-sm [data-site-header-menu] commandfor="MenuDrawer-<section.id>" command="show-modal" aria-haspopup="dialog">
      span.icon (hamberger, aria-hidden) + span.site-header__menu-label "Menu"   // button có aria-label = site_header.menu; chữ ẩn dưới 48em (xem 1.6)
    {% endif %}
    <a.site-header__logo href="/">
      <img.site-header__logo-image>  (+ img--transparent nếu có)  |  <span.site-header__logo-text>
    <div.site-header__icons>
      {% if shop.customer_accounts_enabled %} (PRD-04b, xem mục 3.1; thay link Account cũ)
        khách đã đăng nhập: <shopify-account.site-header__account> + <noscript><a.site-header__icon aria-label=Account></noscript>
        chưa đăng nhập: <account-loader.site-header__account-loader> <a.site-header__icon> + <template><shopify-account></template>
      <a.site-header__icon[data-search-drawer-trigger] aria-label=Search>  icon
      <a.site-header__icon.site-header__cart>  icon + .visually-hidden "Cart"
        <span.site-header__cart-count.body-2xs [data-cart-count] [hidden]>
          <span aria-hidden>N</span> <span.visually-hidden>"N items"</span>
<script> ghi --stf-sh-height  (nội tuyến, chỉ khi sticky; PHẢI đứng ngay sau </site-header>)
<dialog#MenuDrawer-<section.id>.menu-drawer>  (render 'menu-drawer', chỉ khi has_drawer; nằm NGOÀI <site-header>, sau nó)
<script src=site-header.js defer>  (chỉ khi sticky)
```
**Điều kiện render nút Menu và drawer (`has_drawer`).** `has_drawer` = đúng khi `drawer_menu` (hoặc `menu` nếu `drawer_menu` rỗng/0 link), `secondary_menu` hoặc `customer_account_menu` có ít nhất 1 link. Cả ba rỗng thì KHÔNG render nút Menu và KHÔNG render drawer (lead, 2026-11-30). **Rủi ro chưa xác minh:** ở ≥ 48em hàng là lưới 3 cột (`minmax(max-content, 1fr) auto minmax(max-content, 1fr)`) và các phần tử con được đặt tự động; khi nút Menu vắng chỉ còn 2 con, theo đọc CSS logo sẽ rơi vào cột 1 và cụm icon vào cột 2 (không còn logo ở giữa). Chưa ai kiểm bằng ảnh trạng thái này (báo cáo chỉ kiểm "0 nút Menu trong DOM"). Cần lead/css-builder kiểm.
### 3.0 Nút Menu và tìm kiếm in hai chỗ, không dùng `order` (PRD-04c)
**Vấn đề.** `logo_left_menu_right` cần Menu ở cuối hàng; `logo_center` cần tìm kiếm ở đầu hàng, trong khi icon tìm kiếm vốn nằm trong cụm icon bên phải. **Giải pháp.** Section `capture` ba mảnh: `menu_button`, `search_link`, `header_nav`, rồi in theo cờ: `{{ menu_button }}` đầu hàng khi `has_drawer`, bản thứ hai cuối hàng khi `has_end_menu` (`has_drawer` và `mobile_layout == 'logo_left_menu_right'`); `{{ search_link }}` đầu hàng khi `has_start_search` (`mobile_layout == 'logo_center'`) cộng bản trong `.site-header__icons`; `header_nav` trước logo khi `nav_before_logo` (`logo_center_inline`), sau logo ở các bố cục còn lại. Bản thừa ẩn bằng `display: none` theo breakpoint (loại khỏi cả thứ tự Tab và cây truy cập). **Vì sao không CSS `order`:** Biên bản mục 5 cấm đảo thứ tự nhìn bằng CSS, vì AC 5 đòi thứ tự Tab khớp thứ tự nhìn. **Ưu:** DOM đúng thứ tự đọc ở mọi bố cục. **Nhược:** hai nút Menu hoặc hai link tìm kiếm cùng tồn tại trong DOM (có nút `commandfor` trùng id dialog, hợp lệ vì nhiều nút trỏ một dialog; `data-search-drawer-trigger` cũng bắt nhiều nút); đổi markup nút phải đổi một chỗ vì chúng là `capture`, nhưng CSS ẩn bản thừa dựa vào vị trí (`:first-child`, `> .site-header__icon`, `.site-header__icons ~ .site-header__menu`): thêm phần tử đầu hàng làm lệch các selector này. **Bẫy:** `search_link` in 2 lần ở `logo_center` mobile: bản trong cụm icon bị ẩn (`.site-header__icons > [data-search-drawer-trigger]`), bản đầu hàng thắng; ở ≥ 48em `.site-header__bar > .site-header__icon` ẩn bản đầu hàng.
Gọi `header-nav`: hai chỗ trong section loại trừ nhau theo `nav_before_logo`, nhưng cùng dùng một biến `header_nav` (render một lần).

**Bộ ba thuộc tính nút → dialog.** `commandfor` + `command="show-modal"` + `aria-haspopup="dialog"`; giá trị `commandfor` phải bằng id dialog do snippet in (`'MenuDrawer-' | append: section_id`). Sai một ký tự thì nút không mở gì và không báo lỗi. `data-site-header-menu` giữ làm hook; Grep `assets/` và `snippets/` (2026-12-01) không thấy chỗ nào đọc nó (`overlay-dialog.js` bắt theo `[commandfor]`).
| Thẻ | Vì sao |
|---|---|
| `<header>` | Landmark banner; không có `h1` (Biên bản: trang chủ có `h1` là việc của PRD-11) |
| `<button type="button">` "Menu" | Là hành động (mở dialog), không phải điều hướng; từ PRD-05 mở drawer bằng Invoker Commands |
| `<a href="{{ routes.root_url }}">` cho logo | Điều hướng. Ảnh có `alt: shop.name`; ảnh logo trong suốt `alt=""` vì trang trí |
| Link cart **không** `aria-label` | Tên truy cập = chữ ẩn "Cart" + số trong bong bóng, để số đọc được (Biên bản 2026-11-30). Giỏ 2 món đọc "Cart 2 items" (đã đo, không đọc lặp số nhờ `aria-hidden` ở số hiển thị) |
| `loading="eager"` cho logo | Logo trên màn hình đầu; không `fetchpriority`, không preload (hạn chế resource hint ≤ 2) |
### 3.1 Khối tài khoản (PRD-04b, commit f0adcbb)
Khi `shop.customer_accounts_enabled`, header in hai biến capture: `account_component` (`<shopify-account class="site-header__account" menu="…">` với icon trong slot) và `account_link` (`<a class="site-header__icon" href="{{ routes.account_url }}">`). Menu lấy từ setting `customer_account_menu`, rỗng thì dùng handle `customer-account-main-menu`.
- **Đã đăng nhập (`customer`):** in `account_component` ngay + `<noscript>{{ account_link }}</noscript>`; không JS của theme. CSS `@media (scripting: none)` ẩn component, chỉ còn link.
- **Chưa đăng nhập:** `<account-loader>` chứa link + `<template>{{ account_component }}</template>`, kèm `<script src="account-loader.js" defer>`. Lý do và đường lui: [account-loader-js.md](account-loader-js.md).
- **Bẫy CSS:** màu bảng dùng `--stf-input-*` và cặp nút primary, không dùng `--stf-scheme-text` (header trong suốt đổi thành trắng). Chi tiết trong comment `.site-header__account` của file.
- Chưa kiểm: avatar đã đăng nhập, tắt tài khoản ở cửa hàng, WebKit/iPhone, theme editor, NVDA/VoiceOver.

**Hợp đồng PRD-07 (code-reviewer T01 #4).** `[data-cart-count]` bọc số hiển thị (`aria-hidden`) và chữ ẩn "N items". JS cập nhật giỏ (PRD-07) phải đổi CẢ HAI, hoặc render lại section.
**PRD-07 đã áp (2026-12-03).** (1) Link giỏ có thêm `data-cart-drawer-trigger`; `assets/cart-drawer.js` bắt click/Space trên thuộc tính này, mở drawer và nâng cấp link thành `role="button"` + `aria-haspopup="dialog"` (không JS: vẫn là link tới `routes.cart_url`). Chuột giữa/Ctrl+click vẫn mở `/cart`. (2) `[data-cart-count]` được `cart-drawer-update.js` **thay nguyên node** bằng bản sao từ `<template id="CartDrawer-CountTemplate">` (chứa số `aria-hidden` + chữ ẩn đã pluralize bằng `site_header.cart_items`), không sửa chữ tại chỗ: giữ tham chiếu node cũ sẽ trỏ vào node đã gỡ. Template dùng class `site-header__cart-count body-2xs`: đổi markup bong bóng ở đây thì đổi cả template trong `sections/cart-drawer.liquid`. Xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 2.
**Chỗ chừa (đã dùng, PRD-06).** Bộ chọn quốc gia/ngôn ngữ nay là `render 'localization-form'` (toggle) đầu `.site-header__icons`, trước link Account; thêm `<dialog.localization-dialog>` sau drawer, ngoài `<site-header>`. Cả hai in 0 node khi tắt hoặc store chỉ có 1 nước và 1 ngôn ngữ.

## 4. CSS
### 4.1 Nhà của từng quy tắc
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 (FR-SH-1, ĐÃ ÁP) | `.shopify-section:has(> site-header)` có `position: relative; z-index: var(--stf-z-header)`; 4 token `--stf-z-header/-dropdown/-overlay/-skip` | `assets/base.css` ([base-css.md](base-css.md) mục 2.4) |
| 1 (FR-SH-2, ĐÃ ÁP) | `.skip-link` (fixed, `translateY(-100%)`, hiện khi `:focus-visible`), z-index `var(--stf-z-skip)` | `assets/base.css` |
| 4 | Hàng, logo, icon, sticky, ẩn, trong suốt, bong bóng, hover, bóng khi cuộn (FIX-22), `scroll-padding-top` | `{% stylesheet %}` |
| 5 | `--stf-sh-*` khi khác mặc định | `{% style %}` neo `#shopify-section-{{ section.id }}` |
Hai token z-index nay có trong `base.css` (100 và 400, Grep 2026-12-01); section không còn đọc chúng trực tiếp, chỉ `base.css` đọc. Luật sticky của section (`.shopify-section:has(> site-header[data-sticky])`, `position: sticky`) có độ đặc hiệu cao hơn luật `relative` của base.css nên vẫn thắng; kiểm bằng computed `position` = `sticky` khi bật sticky (AC FR-SH T01-N1).

### 4.2 Biến `--stf-sh-*` và hợp đồng chiều cao
| Biến | Ai ghi | Ai đọc | Mặc định khi vắng |
|---|---|---|---|
| `--stf-sh-logo-width` | `{% style %}` (`logo_width / 16.0` rem) | `.site-header__logo-image` ≥ 48em | `5.3125rem` (85px) |
| `--stf-sh-logo-width-mobile` | `{% style %}` | `.site-header__logo-image` | `4.375rem` (70px) |
| `--stf-sh-icon-size` | `{% style %}` | `.site-header__bar` → `--stf-icon-size` | `var(--stf-size-16)` |
| `--stf-sh-transparent-text` | `{% style %}` (`color_to_hex`) | khi trong suốt, gán vào `--stf-scheme-text` | `var(--stf-color-on-media)` |
| `--stf-sh-overlay` | `{% style %}` (0–100) | gradient scrim (`calc(var(--stf-sh-overlay, 0) * 1%)`) | `0` |
| `--stf-sh-height` | **Script nội tuyến** của section (giá trị đầu) và `assets/site-header.js` (khi chiều cao đổi), đều trên `<html>` | lề âm của wrapper khi trong suốt; nhiều section và snippet khác | `var(--stf-size-56)` (tùy nơi đọc) |
**Hợp đồng `--stf-sh-height`.** Hai nơi ghi vào `document.documentElement`: script nội tuyến (mục 5) và `assets/site-header.js`; JS gỡ biến khi `<site-header>` bị gỡ. Cả hai chỉ có khi `sticky` bật, nên nơi đọc phải kèm giá trị dự phòng. Nơi đọc (Grep 2026-12-28): `sections/` `collection-banner`, `contact-form`, `main-product`, `shop-the-image`, `site-header`; `snippets/` `article-comments`, `header-nav`, `menu-drawer`, `notify-form` (không tính fixture `qa-contact-error`). Dự phòng không giống nhau: ví dụ `collection-banner` dùng `0px`, `header-nav` dùng `var(--stf-size-80)`.
**`scroll-padding-top` dùng hằng.** `:root:has(site-header[data-sticky])` dùng cố định `var(--stf-size-56)`, không dùng `--stf-sh-height`. Lý do (người dùng "ok" mặc định, Biên bản 2026-11-30 C2): `--stf-sh-height` do script đặt trên `html` và chỉ có khi sticky; hằng luôn đúng vì header cố định 3.5rem. Luật này **vẫn nằm trong section** (Biên bản dự kiến rời cùng FR-SH-1/2, nhưng FR-SH-1/2 chỉ chuyển z-index, wrapper và skip link; Grep 2026-12-01 xác nhận `scroll-padding-top` còn ở `site-header.liquid`).

### 4.3 Bẫy
- **`<style>` anh em.** `{% style %}` in một `<style>` sau `<site-header>`; đừng dùng `:nth-child` để đếm.
- **Mặc định lặp.** `{% style %}` so sánh `!= 85`, `!= 70`, `!= 16`, `!= '#ffffff'`, `!= 0` để chỉ in khi khác mặc định (CLAUDE.md mục 3). Đổi default schema là phải đổi các số này và fallback trong stylesheet.
- **Nút Menu và icon dùng chung một luật** (`.site-header__menu, .site-header__icon`: `inline-flex`, màu `--stf-scheme-text`, `min-height: var(--stf-size-44)`, `min-width: var(--stf-local-s-site-header-box-width)`). Bề ngang là 44 px ở chữ 100 % từ viewport 320 px, và bị chặn theo viewport khi chữ to (mục 4.5). `.site-header__menu` thêm `gap: var(--stf-size-12)` (FIX-MENU-ICON) và `font-family`. Bỏ luật chung thì nút Menu mất căn giữa và vùng chạm.
- **Header không còn viền dưới; bóng chỉ hiện khi dính và đã cuộn (FIX-22, 2026-12-17, commit `6079a77`).** *Vấn đề:* `.site-header__bar` từng có `border-bottom` thường trực (kể cả khi trong suốt, `border-color: currentcolor`); chủ dự án yêu cầu bỏ viền, chỉ thêm bóng khi cuộn và sticky. *Giải pháp:* xóa `border-bottom`; luật `.site-header[data-stuck]:not([data-hidden]) .site-header__bar { box-shadow: var(--stf-shadow-sm); }`; (đến FIX-24: trong khối trong suốt `.site-header__bar` đặt `box-shadow: none`; luật này đã xóa, vì trong suốt = không `data-stuck` = không có bóng). `data-stuck` do JS ghi ([site-header-js.md](site-header-js.md) mục 2.6). Loại `data-hidden` vì wrapper trượt đi và mép bóng sẽ lộ. *Ưu:* không đổi chiều cao (header vẫn 56 px, `--stf-sh-height` không đổi, CLS 0). *Mất:* ở đầu trang header trắng liền với nội dung trắng, không còn đường phân cách cho tới khi cuộn; **forced-colors không còn đường ranh giới header** (bóng bị hệ thống bỏ; P2, backlog). *Cách khác đã cân nhắc:* chỉ CSS, không JS: bị loại (CSS không biết "đã cuộn qua các section phía trên"; lý do đầy đủ ở Biên bản chốt `docs/plans/fix-header-shadow.md`). **Viền `border-block-end` của `.site-header__icon` khi hover KHÔNG đổi** (mục dưới).
- **Hover dùng chỉ báo gạch, không còn `opacity`** (FIX-HOVER, commit `60f76d3`; mục này cũ ghi "chưa làm", đã lỗi thời). Hover opacity 50% từng làm chữ "Menu" còn 3,54:1 < 4,5 (WCAG 1.4.3). Nay, trong `@media (hover: hover)`: `.site-header__menu:hover .site-header__menu-label` gạch chân (`text-underline-offset: var(--stf-size-4)`, hằng px vì offset `em` không vẽ ở forced-colors trên chữ lớn); `.site-header__icon:hover` đổi `border-block-end-color: currentcolor`. `.site-header__icon` khai sẵn `border-block-end: var(--stf-border-thin) solid transparent` để hộp không đổi kích thước khi hover. **Bẫy forced-colors:** viền `transparent` bị ép thành màu hệ thống và hiện thường trực, nên trong `@media (forced-colors: active)` icon đặt `border-block-end-width: 0` và chỉ `:hover` mới trả `var(--stf-border-thin)`. Màu giữ nguyên (không đổi tương phản). Số đo của FIX-HOVER: chưa có trong báo cáo đã đọc (xem `docs/tasks/fix-hover.md`).
- **`.site-header__menu` đổi `font-family`** theo `--stf-ff-menu`. FR-SH-3 (đề xuất biến `--stf-fw-menu`, `--stf-tt-menu`, `--stf-ls-menu`): **từ FIX-06 (2026-12-06) section đọc `--stf-tt-menu`** qua luật `.site-header__menu-label { text-transform: var(--stf-tt-menu, none); /* type_menu_uppercase setting */ }` (Grep `sections/site-header.liquid`). `--stf-fw-menu` và `--stf-ls-menu` vẫn chưa được section đọc: weight và letter-spacing còn theo class `body-sm`.
- **Nhãn "Menu" in hoa theo setting `type_menu_uppercase` (FIX-06).** Lý do: khớp ảnh `Sources/Header-01.png` và `style-below-01.png`, và dùng setting toàn cục có sẵn thay vì viết cứng `uppercase` (viết cứng bị loại vì merchant không tắt được và lệch với drawer; Biên bản 2026-12-06). `config/settings_data.json` đang bật `type_menu_uppercase: true` ([settings-data-json.md](settings-data-json.md) mục 5). **Bẫy:** `--stf-tt-menu` do `snippets/css-variables.liquid` in; tên class `.site-header__menu-label` đổi mà luật này không đổi theo thì nhãn mất chữ hoa, không báo lỗi. CSS +65 B min. Nhãn truy cập vẫn là "Menu" (chỉ đổi hiển thị).
- **Chữ logo dự phòng in hoa theo cùng setting (FIX-06 Task.02-05, @dd8d7b5).** `.site-header__logo-text` (tên cửa hàng, chỉ hiện khi chưa có ảnh logo) thêm `text-transform: var(--stf-tt-menu, none)` (site-header.liquid:201). Lý do: ảnh `Header-01.png` có "MENU", "DEV-SOMEHOW", "VND" cùng chữ hoa; cả hàng header theo một setting (Biên bản 2026-12-06 "chọn đề xuất a"). Đã loại: `--stf-tt-heading` (bật làm mọi heading toàn site hoa); không sửa (store dev lệch ảnh). Mất chấp nhận: nghĩa `type_menu_uppercase` giãn sang chữ logo → FR-FIX06-1 đề xuất `info` cho setting. CSS +40 B min (tổng FIX-06 +433 ≤ 450). Tên AX link logo = chữ đã hoa "DEV-SOMEHOW" (Chromium). Ở 320 chữ vốn ellipsis, khung hẹp thêm 2 px.
- **Màu liên kết.** `.site-header__logo` và `.site-header__icon` ghi đè màu `a` (accent) của base.css bằng `--stf-scheme-text`; ở trạng thái trong suốt biến này được gán lại nên logo chữ và icon đổi màu theo.
- **`forced-colors`.** Khối trong suốt bọc trong `@media (forced-colors: none)`: màu hệ thống thắng, scrim và đổi logo bị tắt.
- **Reduced motion.** Chỉ khi `prefers-reduced-motion: no-preference` mới có `transition` (trượt ẩn và, từ FIX-24, đổi nền/màu/bóng). Trượt ẩn dùng `transform: translateY(-100%)` trên wrapper (chỉ compositor).
- **Chuyển trong suốt ↔ đặc là CSS `transition` (FIX-24).** *Vấn đề:* đổi `data-stuck` làm nền, màu chữ/icon và bóng nhảy tức thì. *Giải pháp:* trong khối `no-preference`, `.site-header { transition: background-color }`, `.site-header__bar { transition: box-shadow }`, `.site-header__menu, .site-header__icon, .site-header__logo { transition: color }`, đều `var(--stf-duration-base)` + `var(--stf-ease-out)` (0,3 s theo Biên bản fix-motion mục 0). **Vì sao đặt trên thuộc tính thật, không chuyển biến `--stf-scheme-text`:** `--stf-scheme-text` là custom property chưa đăng ký (không có `@property`) nên không nội suy; chỉ thuộc tính đọc nó (`color`) mới chuyển dần được (ghi chú trong `{% comment %}` của section). **Không đặt `transition` lên wrapper `.shopify-section:has(> site-header[data-sticky])`:** nó đã dùng `transition: transform` để ẩn/hiện, khai thêm sẽ ghi đè. Scrim và đổi logo vẫn đổi tức thì (chấp nhận, Biên bản mục 3). *Mất:* thêm vài luật CSS (3.728 B min sau A2 theo lead G2a, vượt ước tính 3.700 B 28 B, không cắt vì là sửa a11y; CSS chưa đo lại bởi tôi).
- **Tab trong header kéo trang lên ~450 px (FIX-24, AC-F24-A2).** *Vấn đề:* `:root:has(site-header[data-sticky])` có `scroll-padding-top: var(--stf-size-56)`; điều khiển nằm trong header dính cũng chịu padding đó nên mỗi lần Tab trình duyệt cuộn trang lên (a11y-auditor đo ~450 px, Chromium; lead đo bản cũ giống bản mới = lỗi có sẵn). *Giải pháp:* `.site-header a, .site-header button { scroll-margin-top: calc(-1 * var(--stf-size-56)); }`: lề âm cùng cỡ triệt tiêu padding, chỉ cho điều khiển trong header. *Nhược:* gắn với hằng 56 px; đổi `scroll-padding-top` thì phải đổi cả hai. Số đo sau sửa: chưa xác minh trong lượt viết này.

### 4.4 CSS bố cục PRD-04c
Nhà: tầng 4, trong `{% stylesheet %}` (khối `@media (max-width: 47.99em)` cho `--mobile-*`, `@media (min-width: 75em)` cho `--desktop-*`). Menu ngang và dropdown ở tầng 3 trong [header-nav-liquid.md](header-nav-liquid.md). Không token mới.
- **Cột lưới `minmax(0, …)`.** Cột cũ `minmax(max-content, 1fr)` làm menu ngang tràn; cột menu giờ `minmax(0, …)` để co và danh sách xuống dòng.
- **`logo_center` mobile:** lề ngang 8 px (`--stf-size-8`), hai cột bên ≥ `2 × --stf-local-s-site-header-box-width` (FIX-75, mục 4.5; trước là `2 × --stf-size-44`), cột logo co được (tên shop cắt `…`, ảnh logo co), Menu và tìm kiếm chung ô lưới 1 (tìm kiếm dịch `margin-inline-start: var(--stf-local-s-site-header-box-width)` khi đứng sau Menu). Lý do ghi trong Lịch sử T02: ở 320 px logo 106 px chồng hộp icon 1,1 px trước khi sửa. **Nhược:** ở 320 có thanh cuộn (chỉ desktop) tên shop có thể cắt "…": chấp nhận.
- **Header có nền khi dropdown mở.** Điều kiện trong suốt thêm `:has(header-nav details[open])` vào selector FIX-28 (cùng khối `.site-header:not([data-stuck], :has(~ .menu-drawer--below[open]), …)`): không luật mới. Lý do: chữ trắng của header trong suốt sẽ nằm trên bảng nền trắng. **Bẫy:** `:has` cần `<details>` thật; đổi sang phần tử khác không `open` thì header vẫn trong suốt.
- **Canh giữa menu:** đặt biến `--stf-header-nav-justify`, panel cuối neo `--stf-header-nav-panel-end` (xem lý do ở [header-nav-liquid.md](header-nav-liquid.md) mục 3).
- Số đo: CSS +4.318 B min cho PRD-04c (trần chốt 4,5 KB, Lịch sử task). Lighthouse và CLS: đo ở Task.06, xem báo cáo.

### 4.5 FIX-75: header không làm trang cuộn ngang ở chữ 200 %
**Vấn đề.** `--stf-size-44` là `2.75rem`. Chữ 200 % thì mỗi ô bấm thành 88 px. Bốn ô là 352 px, chưa kể khe và đệm. Ở 375 và 320 px, trang bị cuộn ngang (WCAG 1.4.4, 1.4.10).

**Giải pháp.** Một biến trên `.site-header__bar`, chỉ dùng trong file này:

```css
--stf-local-s-site-header-box-width: min(var(--stf-size-44), 13.75vw);
```

`13.75vw` ở 320 px bằng đúng 44 px. Nên chữ 100 % không đổi từ 320 px trở lên.

| Chỗ dùng | Giá trị |
|---|---|
| `min-width` của `.site-header__menu`, `.site-header__icon`, `.site-header__account` | biến trên |
| `--shopify-account-avatar-size` | biến trên |
| Cột bên của `logo_center` mobile (`2 ×`) và khoảng dời nút tìm kiếm | biến trên |
| `--stf-icon-size` | `min(var(--stf-sh-icon-size, var(--stf-size-16)), <biến trên>)`: `icon_size` 24 ở chữ 200 % là 48 px, rộng hơn ô |
| `padding-inline` của `.site-header__bar` | `min(var(--stf-layout-padding), 6.25vw)` |
| `.site-header__logo-image` dưới 48em | `flex-shrink: 1; min-width: 0` ở **mọi** bố cục mobile (trước chỉ `logo_center`) |

- **Vì sao chỉ giới hạn bề ngang.** Lỗi là cuộn ngang. Chiều cao vẫn theo `rem` (`min-height: var(--stf-size-44)`), nên ô cao lên theo cỡ chữ.
- **Vì sao đệm `6.25vw`.** Ở 320 px là 20 px, bằng đệm mobile. Nó chỉ có tác dụng khi chữ to, để link logo còn rộng ít nhất 44 px.
- **Vì sao chặn cỡ icon.** Icon không được rộng hơn ô chứa nó.
- **Vì sao cho ảnh logo co.** Để logo không nằm dưới các icon. `max-width: 100%` đã có ở luật `img` của `base.css`, nên bỏ khỏi section.

**Ưu.** Chỉ CSS, 0 JS. Chữ 100 % không đổi. CSS +43 B nén (đo ở bản đề xuất).
**Nhược.** Khi chữ 200 % trên màn hẹp, ô và icon không to thêm theo bề ngang như chữ. `13.75vw` và `6.25vw` là số tính theo mốc 320 px: đổi `--stf-size-44` hay đệm mobile thì phải tính lại.

**Cách khác đã cân nhắc.**

| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| Chỉ đổi bề ngang ô | Ít CSS hơn | Trượt 60/432 ca ở 320 px chữ 200 %: link logo còn 32 px, icon 24 làm nút Menu đè nút tìm kiếm | Loại |
| Thêm đệm `6.25vw`, chặn icon, cho logo co | 432 ca FAIL 0 | Thêm ba luật | **Đã chọn** (lead duyệt 2026-12-27) |

**Số đo.**

| Điều kiện | Kết quả |
|---|---|
| Trang tĩnh, Chromium, trước sửa, chữ 200 % | rộng 401 px ở 375; 400 px ở 320 (`logo_left*`: 424) |
| Trang tĩnh, Chromium, bản đề xuất | 432 ca: 0 FAIL; chữ 100 %: 288 ca lệch 0 px |
| Trang thật, 320 px, chữ 200 %, giỏ trống, tài khoản dạng link | rộng 320/320, năm ô ≥ 44×44, không đè |
| 375 px, giỏ có hàng, nút `<shopify-account>`, focus, CLS | Đạt (2026-12-27, theme dev, Chromium, chữ 200 % giả lập bằng html font-size): trang 320/320 và 375/375, giỏ 10 món; ô nhỏ nhất 44×44; nút tài khoản không dịch ô khác; focus trọn ở cao 600 và 900; axe 0; CLS 0. Firefox và WebKit cũng đạt. Chưa kiểm: `logo_left_menu_right` và giỏ 99 trên trang thật |

## 5. JavaScript
Xem [site-header-js.md](site-header-js.md). Menu ngang có JS riêng: [header-nav-js.md](header-nav-js.md). Section chỉ in hai script khi `sticky` bật: script nội tuyến dưới đây và `<script src defer>`.

### 5.1 Script nội tuyến ghi `--stf-sh-height` sớm (FIX-85)
**Vấn đề.** `site-header.js` nạp `defer`; nó ghi biến lên `<html>` sau khi cả trang đã dựng, làm trình duyệt tính lại style toàn trang (số đo: [site-header-js.md](site-header-js.md) mục 2.7).

**Giải pháp.**
```js
{
  const header = document.currentScript?.previousElementSibling;
  if (header?.matches('site-header') && header.offsetHeight) {
    document.documentElement.style.setProperty('--stf-sh-height', header.offsetHeight + 'px');
  }
}
```
| Chi tiết | Vì sao |
|---|---|
| `previousElementSibling` và `matches('site-header')` | lấy đúng header của section này |
| `header.offsetHeight` khác 0 | header đang ẩn (cao 0) thì không ghi `0px`, để giá trị dự phòng của CSS còn tác dụng |
| Khối `{ }` | header thứ hai khai lại `const` không ném lỗi |

**Bẫy: chèn bất cứ phần tử nào giữa `</site-header>` và script thì script im lặng không ghi gì** (không có lỗi). Trang vẫn đúng vì JS ghi sau, nhưng mất phần tối ưu.

**Ưu.** Ghi khi DOM còn nhỏ, áp dụng mọi trang. **Nhược.** Thêm script nội tuyến, một lần đọc layout sớm. **Điểm Lighthouse trang thật CHƯA chứng minh được là tăng.**

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| axe (header group) tại `/` và fixture × 1440/375 | 0 vi phạm | T07-A1, `docs/reports/site-header.md` |
| Thứ tự Tab | skip link → Menu → logo → Account → Search → Cart → main | T07-A1 |
| Vùng chạm | Menu/icon ≥ 44×44 ở chữ 100 % từ 320 px (`min-width: var(--stf-local-s-site-header-box-width)`, `min-height: var(--stf-size-44)`) | code; chữ 200 %: mục 4.5 |
| Tương phản nền đặc | chữ ≥ 4,5 / icon, focus ≥ 3 | T02-A1 (con số riêng: xem `docs/reports/`; chưa trích lại ở đây) |
| Tương phản trong suốt | 80% lớp phủ = 4,77:1 trên `#B29888` | T04-A1 |
| Không ẩn khi focus trong header | `focusin` bỏ `data-hidden`; không ẩn khi `:focus-within` (WCAG 2.4.11) | T03-A1 |
| Reflow 320, chuỗi 1,5× | `scrollWidth = 320`, hàng 56 px, Menu/skip link không cắt | T05-A1 |
| NVDA, VoiceOver | **CHỜ NGƯỜI** (T07-A2). Kịch bản ở `docs/reports/site-header.md` | |
Ngoài theme: banner cookie Shopify chiếm 4 lần Tab đầu trên storefront; thanh preview gây lỗi axe (không có trên storefront thật).

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| CSS stylesheet | ≤ 3,2 KB min | 3.199 B (T04). FIX-22: 3.302 → 3.318 B min (+16 B) | Đo min; số T04 cũ trước các FIX sau; FIX-22 theo `docs/tasks/fix-header-shadow.md` |
| JS | không còn trần (bỏ 2026-12-17); ghi nhận | 3.054 B raw, 1.174 B gzip của file raw (2026-12-17, **trước FIX-85**); FIX-85 vòng 1: +23 B gzip; chưa đo lại, chưa đo byte script nội tuyến | xem [site-header-js.md](site-header-js.md) mục 6 |
| CLS / chiều cao FIX-22 | 0 / không đổi | CLS 0; header 56 px, `--stf-sh-height` không đổi; axe 0 | Chỉ Chromium, 1440 và 375. **Chưa kiểm:** Firefox, WebKit, theme editor thật, NVDA/VoiceOver |
| CLS | 0 | 0 ở 1440 và 375: tải, trong suốt↔đặc ×3, ẩn/hiện ×3 | font bị chặn, Chromium, theme dev |
| Lighthouse `/` mobile (trung vị 10 lần) | không hồi quy | 89 (86–93) so baseline 85,5 | LH 13.6.0 giả lập mobile; Mann–Whitney p = 0,040 theo chiều tốt lên |
| Lighthouse `/` desktop | không hồi quy | 100 so 100 | p = 1 |
| Thời gian render section | — | 6,99 ms (header group 16,62 ms, trang 68,78 ms) | 1 lần `shopify theme profile` |
Mobile 89 < mục tiêu dự án 90 là điểm cả trang, sẽ đo lại ở mốc template. Theme thêm 0 resource hint. DOM ≤ 40: chưa đo, đo bù ở mốc template. Gzip bản min cuối và tương phản chữ/icon trên nền đặc (con số cụ thể): cũng đo bù ở mốc template.

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Không có `logo` | Hiện `shop.name` (cắt 40 ký tự), một dòng, `text-overflow: ellipsis` |
| Có `transparent_logo` nhưng không có `logo` | Không render (chỉ render khi đã có logo ảnh chính) |
| Giỏ rỗng | `data-cart-count` có `hidden`; tên link = "Cart" |
| Giỏ ≥ 1 | Tên = "Cart 1 item" / "Cart 2 items" |
| Logo cao | `max-height: 44px` + `object-fit: contain`; header luôn 56 px. Logo nên rộng ~3:1 (info) |
| Chuỗi dài 1,5× ở 320 | Không cuộn ngang |
| Section đầu trang không đánh dấu `data-transparent-header-ready` | Header đặc từ đầu |
| Sticky tắt | Không JS; header cuộn đi theo trang; trong suốt (nếu có hero tương thích) chỉ ở đầu trang, không bao giờ chuyển đặc khi cuộn vì header đã cuộn khỏi màn hình |

## 9. Phạm vi ảnh hưởng
- `layout/theme.liquid`: skip link và `id="MainContent"` ([theme-liquid.md](theme-liquid.md)). Class `skip-link` nay được định nghĩa ở `base.css` (FR-SH-2): gỡ header không làm skip link mất style nữa.
- `sections/header-group.json`: thêm `site-header` sau `announcement-bar`; `settings: {}` (không còn `color_scheme`).
- `config/settings_schema.json` + `settings_data.json`: `header_color_scheme`.
- `snippets/menu-drawer.liquid` (gọi; truyền thêm `drawer_style`, `logo`, `logo_width`, `shop_name` từ PRD-05b), `snippets/overlay-dialog.liquid` (qua menu-drawer), `assets/menu-drawer.js` (qua menu-drawer). Chữ logo-text của header nay in qua `| escape` (`site-header__logo-text`).
- Locale: khóa `site_header.*` (kể cả `site_header.drawer.*`, `site_header.headers.navigation`, nhãn Navigation) và `accessibility.skip_to_content`.
- PRD-06: `snippets/localization-form.liquid` (2 lời gọi ở đây; `menu-drawer` gọi thêm một); khóa `site_header.settings.show_*` và `site_header.headers.country_selector*`, `language_selector*`.
- PRD-04b: `assets/account-loader.js` ([account-loader-js.md](account-loader-js.md)); component `<shopify-account>` do Shopify nạp `account.js`. Kiểm lại bằng `tools/qa/shopify-account.cjs`.
- `snippets/icon.liquid` + `assets/account.svg`, `search.svg`, `cart.svg`, `hamberger.svg`.
- PRD-09: link search có thêm thuộc tính `data-search-drawer-trigger` (R1, diff 1 dòng). `assets/search-drawer.js` bắt click/Space trên selector này và nâng cấp thành `role="button"` + `aria-haspopup="dialog"`; không JS vẫn là link tới `routes.search_url`. Đổi/xóa thuộc tính: icon quay về điều hướng `/search`, không báo lỗi. Xem [search-drawer-js.md](search-drawer-js.md).
- - PRD-04c: `snippets/header-nav.liquid` (render khi `desktop_layout != 'drawer'` và `menu` có link) và `assets/header-nav.js` (qua snippet); khóa `site_header.nav.view_all`, `site_header.settings.dropdown_open_on`, `site_header.options.*`. Kiểm lại `/` ở 375, 768, 1199, 1440; drawer Below và Sidebar; search drawer, cart drawer; 5 script ở kế hoạch §10 (`site-header-transparent`, `header-below-solid`, `shopify-account`, `localization-dropdown-fn`, `header-sticky-nohide`).
- Phụ thuộc: chiều cao thanh thông báo (ngưỡng ẩn tính cả các section phía trên trong group); khóa cuộn `html` của overlay-dialog; `scroll-padding-top` trên `:root`.
Chi tiết ở [impact-map.md](impact-map.md).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error. (Cảnh báo `ValidScopedCSSClass` cho `skip-link` từng ghi nhận trước FR-SH; báo cáo PRD-05 ghi 35 file 0 offense. Còn thấy cảnh báo này thì báo lead.)
2. Upload theme dev: `sections/site-header.liquid` HTTP 200/302; log không có "Failed" (nhất là `header-group.json` sau khi đổi nhánh; xem [header-group-json.md](header-group-json.md) mục 3).
3. `/` ở 1440: `.site-header__bar` cao 56 px; icon 44×44; có đúng 1 `<header>` trong `<site-header>`.
4. Mặc định: `<style>` của section KHÔNG được in (mọi setting bằng default). Đổi `logo_width` thành 100 → có `--stf-sh-logo-width: 6.25rem`.
5. Tắt sticky: không có script ghi `--stf-sh-height`, không có request `site-header.js`; `getComputedStyle(wrapper).position` = `relative`.
6. Bật sticky + hide: cuộn xuống quá chiều cao (header + section phía trên) → wrapper `translateY(-100%)`; cuộn lên → hiện; Tab vào Menu khi đang ẩn → hiện.
7. Fixture có `data-transparent-header-ready`: đầu trang nền trong suốt, `margin-bottom` wrapper = `-56px`; cuộn qua vị trí gốc → `data-stuck`, nền đặc theo scheme; cuộn ngược về → trong suốt lại (FIX-24; tên cũ `data-solid` đã bỏ).
8. Tab đầu tiên là "Skip to content", Enter đưa focus vào `#MainContent`.
9. Giỏ có 2 món: tên link cart "Cart 2 items", không đọc lặp số.
10. CLS = 0 (chặn font) ở 1440 và 375.
11. Nút Menu: `/` ở 1440 có icon 16×16 nằm trái chữ, khoảng cách icon-chữ = 12 px (`--stf-size-12`), nút ≥ 44×44; tên truy cập = "Menu". Ở 375 chỉ thấy icon, tên truy cập vẫn "Menu" (mục 1.6).
12. Bấm Menu: `dialog#MenuDrawer-<section.id>` mở (xem [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 10). Đặt cả 3 menu rỗng: 0 `[data-site-header-menu]` và 0 `dialog.menu-drawer`.
13. Header dùng `settings.header_color_scheme`: đổi trong Theme settings → Colors thì class `color-<id>` của `<site-header>` đổi theo (mặc định `scheme-1` → class `color-scheme-1`).
14. `node tools/qa/minify-stylesheet.cjs sections/site-header.liquid` → ≈ 2.878 B (≤ 3.200) trước FIX-06; FIX-06 thêm +65 B min (so HEAD @e530038; giá trị tuyệt đối sau FIX-06 chưa đo trong tài liệu này).
15. FIX-06: computed `text-transform` của `.site-header__menu-label` = `uppercase` khi `type_menu_uppercase` bật (hiện bật), `none` khi tắt; tên truy cập vẫn "Menu".
16. FIX-06 T02-05: computed `text-transform` của `.site-header__logo-text` = `uppercase` khi `type_menu_uppercase` bật, `none` khi tắt; không có ảnh logo thì chữ hiển thị "DEV-SOMEHOW" trên store dev.
17. FIX-22: `/` ở 1440 và 375, `scrollY = 0` → `.site-header__bar` computed `box-shadow` = `none`, `border-bottom-width` = `0px`; cuộn qua section phía trên → `data-stuck` có, `box-shadow` ≠ `none`; cuộn tiếp tới `data-hidden` → `none`; header trong suốt trên hero → `none`; cao 56 px mọi lúc.
18. PRD-04c bố cục: `node tools/qa/header-layouts-rects.cjs` (vị trí logo/menu/icon theo từng bố cục) và `header-layouts-a11y.cjs` (axe 0 vi phạm, đã đo 36/36 ô); ở 1440 `logo_left_inline`: `.header-nav` hiện, nút `.site-header__menu` `display: none`; ở 1199: ngược lại (menu ngang ẩn, nút Menu hiện).
19. Mobile 375 và 320: `logo_center` không cuộn ngang, vùng chạm 44×44, tên shop dài cắt `…` không chồng icon.
20. Menu `menu` rỗng + `desktop_layout = logo_left_inline`: 0 `header-nav` trong DOM, nút Menu hiện ở 1440 (về Drawer).
21. Dropdown mở trên header trong suốt: `<site-header>` có nền scheme (computed `background-color` không trong suốt). Hành vi dropdown: [header-nav-js.md](header-nav-js.md) mục 6.
22. FIX-75: đặt `html { font-size: 200% }` ở 375 và 320 px, thử cả `logo_center` và `logo_left_menu_right`, giỏ trống và giỏ 99 → `scrollWidth` = `clientWidth`; mọi ô bấm trong header ≥ 44×44, không đè nhau, không đè logo. Trả chữ về 100 %: ở 320 px ô rộng đúng 44 px. Kịch bản: `node tools/qa/header-text-zoom.cjs`; `logo_center` đạt 2026-12-27 (Chromium).
23. FIX-85: header sticky, tải trang: `<html>` có `--stf-sh-height` bằng `offsetHeight` của header (± 0,5 px) kể cả khi chặn request `site-header.js`; 0 lỗi console.

Cập nhật tài liệu này khi: đổi script nội tuyến hoặc chèn phần tử giữa `</site-header>` và nó, đổi `--stf-local-s-site-header-box-width` hoặc `--stf-size-44`, đổi `.site-header__menu-label` hoặc nguồn `--stf-tt-menu`, đổi setting hoặc default, thêm block, thêm bộ chọn ngôn ngữ (PRD-06), FIX-HOVER xong, FR-SH-3 / FR-SH-5 được áp, PRD-07 đổi `data-cart-drawer-trigger`/`data-cart-count`, hoặc `base.css` đổi `--stf-z-header`/`--stf-z-skip`.

## Câu hỏi mở
Đã được người dùng trả lời (Biên bản 2026-11-30 C2): hằng 56px của `scroll-padding-top`, bỏ sentinel, `mobile_layout`/`desktop_layout` một option, FR-SH-3 (không lệch). FR-SH-1/2 đã áp (mục 0.1). Còn mở: ~~`.site-header__menu` chữ "Menu" in hoa chưa theo setting~~ (đã nối `--stf-tt-menu` ở FIX-06; `--stf-fw-menu`/`--stf-ls-menu` còn chưa nối); icon Menu lệch tỉ lệ so ảnh (FR-SH-5, cần designer xác nhận Q-A2: bản vẽ icon nào); hàng 3.5rem so ảnh (Q-A1); mobile có icon + chữ như desktop hay chỉ icon (Q-A5); hover header (FIX-HOVER đã làm ở `60f76d3`, mục 4.3; chờ designer xác nhận kiểu gạch dưới); trạng thái nút Menu vắng ở desktop chưa kiểm bằng ảnh. Còn mở khác: 13 câu thiết kế của spec §12 (mặc định tạm đang dùng), giá trị `max-height` logo 44px (cần designer xác nhận), số đo bù ở mốc template (mục 7).
