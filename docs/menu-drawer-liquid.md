# menu-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/menu-drawer.liquid`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [menu-drawer-js.md](menu-drawer-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/menu-drawer.md`, `docs/plans/menu-drawer-styles.md` · spec `docs/specs/menu-drawer.md`, `docs/specs/menu-drawer-styles.md` · task `docs/tasks/menu-drawer.md`, `docs/tasks/menu-drawer-styles.md` · báo cáo `docs/reports/menu-drawer.md`, `docs/reports/menu-drawer-styles.md` · số đo `docs/perf/prd05-t06.json`

Snippet này vẽ ngăn kéo điều hướng (drawer) mở từ bên trái khi khách bấm nút "Menu" ở header (PRD-05; PRD-05b thêm hai kiểu Below/Sidebar và drill-down). Nó KHÔNG tự vẽ khung dialog: nó dựng nội dung menu rồi giao cho snippet `overlay-dialog` (variant `drawer-start`). Cấp con mặc định là thẻ `<details>` (không JS); khi `assets/menu-drawer.js` chạy, `<details>` được nâng cấp thành panel drill-down ([menu-drawer-js.md](menu-drawer-js.md)). Viết tay, tầng 3 của kiến trúc CSS (snippet render markup thì snippet sở hữu CSS). Chỉ `sections/site-header.liquid` gọi nó.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet (`snippets/menu-drawer.liquid`), không phải block, không phải section |
| Nơi dùng | `sections/site-header.liquid` (Grep `menu-drawer`: đúng một chỗ gọi) |
| Mã PRD | PRD-05; PRD-05b (hai kiểu drawer, drill-down) |
| JS | Snippet không có JS inline, nhưng in `<script src="{{ 'menu-drawer.js' \| asset_url }}" defer>` (chỉ khi drawer render). Mở dialog bằng Invoker Commands; fallback là `assets/overlay-dialog.js` (PRD-01) |
| Ngân sách | CSS ≤ 6,8 KB min (trần PRD-05b sau T04; cũ 1,4 KB của PRD-05) · JS ≤ 3 KB min · DOM drawer sau JS ≤ 15 + 4 × mục + 10 × panel · CLS 0 |
| Đo thật | CSS **6.030 B min** sau PRD-06 (raw 11.235 B, gzip 1.443 B; đo 2026-12-02 @d3fdc4a; trước PRD-06: 5.732 B; đo lại bằng `node tools/qa/minify-stylesheet.cjs snippets/menu-drawer.liquid`, 2026-12-01) · JS 2.945 B min / 1.164 B gzip (báo cáo) · DOM 60 với 8 mục, 2 panel (trần 67; báo cáo T06) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/menu-drawer.md` và `docs/plans/menu-drawer-styles.md` (nhiều dòng ngày 2026-11-30 và 2026-12-01).
- Không có generator ghi đè. Không có `{% style %}`: drawer không có biến theo instance (biến `--stf-md-shift` do JS đặt `data-direction` rồi CSS đổi, mục 4.7).
- **Hợp đồng hai chiều với `overlay-dialog`.** Snippet này ghi đè class `.overlay-dialog__header`, `__close`, `__title`, `__body` trong phạm vi `.menu-drawer` (mục 4.3). Đổi tên các class đó, hoặc đổi cấu trúc header của dialog, thì drawer vỡ mà không báo lỗi. Cùng chiều: `site-header.liquid` và snippet này phải khớp id `MenuDrawer-<section.id>` (mục 3.1).
- **Hợp đồng ba chiều với `assets/menu-drawer.js`** (mục 3.3): JS tìm theo tên class `menu-drawer__nav|secondary|account|panel|open|back|back-text|panel-title|summary-text`, `template[data-menu-drawer-back]`, `details.menu-drawer__details`. Đổi tên class ở đây mà không đổi JS thì JS tắt hoặc nâng cấp sai; **không báo lỗi**, chỉ còn accordion hoặc panel hỏng.
- Chú thích `FR-SH-3` trong CSS (tiêu đề "Menu" chưa theo setting in hoa) là luật chờ chủ dự án thêm biến (xem [foundation-requests.md](foundation-requests.md)).

## 1. Quyết định kiến trúc
### 1.1 Phương án A: snippet + `overlay-dialog` + `<details>`, 0 JS
**Vấn đề.** Header cần menu điều hướng mở thành ngăn kéo, có tối đa 3 cấp (giới hạn của menu Shopify), focus bị giữ trong ngăn kéo, Esc đóng, trả focus về nút Menu. Tự viết bằng JS thì lặp lại thứ `overlay-dialog` đã làm.
**Giải pháp (người dùng "chốt A, ok" 2026-11-30).** Snippet mới `snippets/menu-drawer.liquid` render trong `site-header.liquid`, bọc `overlay-dialog` variant `drawer-start`. Cấp con là `<details>`/`<summary>` (accordion). Nút Menu mở bằng `commandfor` + `command="show-modal"`; trình duyệt chưa hỗ trợ thì `overlay-dialog.js` bắt thay. KHÔNG thêm JS.
**Ưu.** 0 byte JS; mở/đóng cấp con do trình duyệt quản (Enter/Space trên `summary`, trạng thái `aria-expanded` tự có trong cây truy cập); tận dụng focus-trap, backdrop, khóa cuộn của dialog. **Nhược.** Mọi cấp con cùng nằm trong DOM từ đầu (DOM tăng theo số mục: 15 + 3 × mục); không làm được kiểu "đi sâu từng bước, có nút Back" (drill-down); phải ghi đè một phần trình bày của `overlay-dialog` từ snippet khác (mục 4.3).
**Cách khác đã cân nhắc (Biên bản).**
| Phương án | Vì sao loại |
|---|---|
| B: drill-down panel (mỗi cấp thay panel, có nút Back) | ~+1 KB JS, focus và `aria-live` phức tạp, thiết kế không thể hiện. **Không bỏ hẳn:** người dùng chốt 2026-11-30 làm thành block riêng **PRD-05b** (setting `drawer_style` below/sidebar, ~1–1,5 KB JS), accordion này là dự phòng không JS |
| Drawer là section riêng trong overlay-group | Setting Navigation thuộc section Header theo ảnh setting; overlay-group thuộc PRD-07 |

### 1.2 Cấp con là accordion, `summary` không mang URL
**Giải pháp (lead, mặc định, G2a).** Mục cha có cấp con: `<summary>` chỉ mở/đóng, không là link. (PRD-05b: khi JS nâng cấp, `<summary>` thành `<button class="menu-drawer__open">`, cũng không có URL.) Mục không có con là `<a>`. **Hệ quả cần biết:** mục cha có URL trong menu Shopify (ví dụ "Collections") KHÔNG có đường vào trang đó từ drawer; khách chỉ vào được các con. Biên bản ghi quyết định này nhưng không ghi lý do cụ thể ngoài "theo §5 của kế hoạch"; nếu merchant cần link cha thì phải bàn lại với chủ dự án (xem Câu hỏi mở).

### 1.3 Không dựng drawer khi cả ba menu rỗng
**Vấn đề.** Nút Menu mở ra drawer trống là lỗi a11y và UX. **Giải pháp (lead, 2026-11-30).** `site-header.liquid` tính `has_drawer`; false thì không render cả nút Menu lẫn snippet này (mục 3.1). Trong snippet, từng `<nav>` chỉ in khi menu của nó có link.

### 1.4 PRD-05b: hai kiểu drawer và drill-down bằng custom element (phương án A)
**Vấn đề.** Thiết kế mới (4 ảnh `Drop-down menus style-below-01/02`, `-sidebar-01/02`) cần hai kiểu drawer và kiểu "đi sâu từng bước": mỗi cấp con thay panel hiện tại, có nút Back. Accordion `<details>` của PRD-05 không làm được (mục 1.1, bảng "Cách khác" dòng B).
**Giải pháp (người dùng "Chốt A, Ok" 2026-12-01).** Custom element `<menu-drawer>` (`assets/menu-drawer.js`) làm drill-down cho cả hai kiểu, vẫn dựng trên `overlay-dialog`. Kiểu chọn bằng setting `drawer_style` (`below`/`sidebar`, mặc định `sidebar`). Không JS (hoặc JS lỗi) thì giữ accordion `<details>`: tăng cường dần.
**Ưu.** Truy cập tốt: nút Back là `<button>` thật, focus được quản lý (tiêu đề panel nhận focus); không phụ thuộc JS để dùng được. **Nhược.** Thêm 1 request JS (2.945 B min / 1.164 B gzip, trần 3 KB); JS đổi DOM lúc tải nên DOM sau nâng cấp lớn hơn (công thức mới: 15 + 4 × mục + 10 × panel; đo 60 ≤ 67); CSS tăng từ 1,4 KB lên 5.732 B min.
**Cách khác đã cân nhắc (Biên bản).** Drill-down chỉ bằng CSS (radio ẩn): loại vì nút Back không có ngữ nghĩa nút, a11y kém.
**Hệ quả cần biết:** default `sidebar` đổi giao diện drawer PRD-05 hiện có trên mọi cửa hàng (chưa có giá trị lưu); người dùng đã chọn default này (Biên bản mục 0).

### 1.5 Kiểu Below: thanh trên cao bằng header, backdrop dưới header, chấp nhận lệch khi có thanh thông báo
> **Đã thay một phần bởi FIX-06 (2026-12-05/06): dialog Below nay bắt đầu đúng đỉnh header thật, backdrop từ đáy header, nhờ `--stf-md-top`/`--stf-md-bottom` do JS ghi (mục 4.9). Selector `:root:has(site-header[data-sticky]…) .menu-drawer--below::backdrop` và "Không đo header bằng JS" bên dưới là lịch sử PRD-05b, KHÔNG còn trong code.** Giữ `min-height: var(--stf-sh-height, …)` của thanh trên (mục 4.3).
**Vấn đề.** Ảnh Below cho thấy header vẫn nhìn thấy, panel nằm dưới và "X MENU" đè đúng chỗ nút Menu. Nhưng `overlay-dialog` có `overflow: hidden` nên không đặt dialog dưới header được (task T02 lưu ý 2).
**Giải pháp (lead, G2a 2026-12-01, mục 3).** Dialog VẪN từ `top: 0`. Thanh trên của dialog (`.overlay-dialog__header`) cao bằng header (`min-height: var(--stf-sh-height, var(--stf-size-56))`) và chứa "X MENU" đè lên nút Menu. CHỈ `::backdrop` bắt đầu dưới header, để phần phải header vẫn thấy (inert). Selector backdrop: `:root:has(site-header[data-sticky]:not([data-hidden])) .menu-drawer--below::backdrop { inset-block-start: var(--stf-sh-height, var(--stf-size-56)) }`; mặc định backdrop phủ toàn khung. Lý do selector (CSS ghi): header chỉ nhìn thấy khi ghim và đang hiện; nếu không, phủ toàn khung.
**Giới hạn chấp nhận (người dùng chọn "B", 2026-12-01).** Chỉ dùng CSS, căn theo header ở y=0 (sticky). Trang ở đầu có thanh thông báo phía trên → thanh trên dialog và `::backdrop` lệch header đúng bằng chiều cao thanh thông báo (~38 px). **Không đo header bằng JS.** Hệ quả cần biết: `--stf-sh-height` chỉ có khi sticky bật (JS `site-header.js` ghi); khi tắt sticky, dùng fallback `--stf-size-56`.
**Cách khác đã cân nhắc.** Đo vị trí header bằng JS: loại theo quyết định "B" (Biên bản). Lý do sâu hơn ngoài Biên bản: chưa ghi nhận.

## 2. Tham số `render` (LiquidDoc)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `section_id` | string | Có | — | Id section. Id dialog = `MenuDrawer-<section_id>`; nút mở phải trỏ đúng id này |
| `menu` | object (linklist) | Có | — | Menu chính. Trong `site-header` đã là `drawer_menu` nếu có link, không thì `menu` |
| `secondary_menu` | object (linklist) | Không | không hiện | Chỉ cấp 1, chữ nhỏ (`.body-sm`) |
| `account_menu` | object (linklist) | Không | không hiện | Chỉ cấp 1, chữ nhỏ, đặt cuối |
| `show_arrow` | boolean | Không | `false` (nil) | Hiện mũi tên ở mục có cấp con. Icon theo kiểu: Below `arrow-right`, Sidebar `chevron-left` (lật bằng `transform`, mục 4.6) |
| `drawer_style` | string | Không | `sidebar` | `below` hoặc `sidebar`; giá trị khác (kể cả sai chính tả) rơi về `sidebar` (vòng `if style_name != 'below'`). Thêm class `menu-drawer--<kiểu>` vào dialog và `data-style` vào `<menu-drawer>` |
| `logo` | object (image) | Không | rỗng | Chỉ Sidebar. Rỗng thì hiện `shop_name` |
| `logo_width` | number | Không | 85 (`default: 85`) | Chỉ Sidebar, px; tính `height` từ `logo.aspect_ratio`, `widths` = 2×, `sizes` = `<width>px` |
| `shop_name` | string | Không | rỗng | Chỉ Sidebar; chữ hiện khi không có `logo` (in qua `escape`) |
Đầu ra: một `<dialog id="MenuDrawer-<section_id>" class="overlay-dialog … menu-drawer menu-drawer--<kiểu>">` (do `overlay-dialog` in) chứa `<menu-drawer>` bao tối đa ba `<nav>`. Tiêu đề dialog = khóa `site_header.menu` ("Menu"), cũng là tên truy cập của dialog; Sidebar ẩn tiêu đề bằng `title_hidden: true` (vẫn là tên dialog).
Ví dụ gọi (từ chú thích `{% doc %}` trong file):
```liquid
{%- render 'menu-drawer', section_id: section.id, menu: linklists['main-menu'], show_arrow: true, drawer_style: 'sidebar' -%}
```
**Class chữ theo kiểu (Liquid gán, CSS không ép font).** Biến `class_top`, `class_child`, `class_leaf`, `class_secondary` chọn preset chữ có sẵn:
| Biến | Below | Sidebar | Dùng cho |
|---|---|---|---|
| `class_top` | `heading-6xl` | `heading-3xl` | Mục cấp 1 (link/summary) |
| `class_child` | `body-sm` | `body-lg` | Mục cấp 2 |
| `class_leaf` | `body-sm` | `body-lg` | Mục cấp 3 |
| `class_secondary` | `body-sm` | `body-lg` | `secondary_menu`, `account_menu` |
Lý do (Biên bản 2026-12-01, "css-builder T02"): class chữ theo kiểu đặt ở markup để CSS không phải ép `font-size`/`line-height`/`weight` (CLAUDE.md mục 3: chữ dùng preset có sẵn). Cỡ chữ là preset gần nhất, ghi "chưa ánh xạ" (12 giá trị cần designer).
**Bẫy.** `menu` là bắt buộc nhưng snippet không kiểm: truyền menu rỗng thì `<nav>` chính không in, drawer chỉ còn secondary/account (hoặc rỗng). Việc chặn drawer rỗng nằm ở `site-header.liquid`, không nằm ở đây.

## 3. Hợp đồng DOM và class
### 3.1 Nối với `site-header`
| Bên | Thuộc tính | Giá trị |
|---|---|---|
| Nút (`site-header.liquid`) | `commandfor` | `MenuDrawer-{{ section.id }}` |
| Nút | `command` | `show-modal` |
| Nút | `aria-haspopup` | `dialog` |
| Dialog (snippet này, qua `overlay-dialog`) | `id` | `'MenuDrawer-' \| append: section_id` |
Sai một ký tự id thì nút không mở gì và **không báo lỗi**.

### 3.2 Cây HTML rút gọn
```
dialog#MenuDrawer-<id>.overlay-dialog.overlay-dialog--drawer-start.menu-drawer.menu-drawer--<below|sidebar>   (do overlay-dialog in)
  .overlay-dialog__panel
    .overlay-dialog__header: h2.overlay-dialog__title "Menu" (Sidebar: visually-hidden) · button.overlay-dialog__close
    .overlay-dialog__body                                   <- nội dung của snippet này
      menu-drawer.menu-drawer__content[data-style]          <- custom element (JS thêm data-enhanced, data-level, data-direction)
        .menu-drawer__logo                                  // chỉ Sidebar: img (alt="", lazy) hoặc span.menu-drawer__logo-text
        template[data-menu-drawer-back]                     // JS nhân bản cho mỗi panel
          button.menu-drawer__back > icon.menu-drawer__back-icon + span.menu-drawer__back-text > span.menu-drawer__back-label + " "
        nav.menu-drawer__nav[aria-label="Main menu"]
          ul.menu-drawer__list[role=list]
            li.menu-drawer__item
              a.menu-drawer__link.<class_top>[aria-current=page?]          // mục không có con
              details.menu-drawer__details#MenuDrawer-<id>-<i>              // mục có con
                summary.menu-drawer__summary.<class_top>
                  span.menu-drawer__summary-text + span.icon.menu-drawer__arrow?
                ul.menu-drawer__sublist[role=list]
                  li.menu-drawer__item > a.menu-drawer__link.<class_child>  |  details#MenuDrawer-<id>-<i>-<j> (cấp 3: a.<class_leaf>)
        nav.menu-drawer__secondary[aria-label="Secondary menu"]  (a.menu-drawer__link.<class_secondary>)
        nav.menu-drawer__account[aria-label="Account menu"]       (a.menu-drawer__link.<class_secondary>)
  script[src=menu-drawer.js][defer]                          // cùng chuỗi `content`, sau </menu-drawer>
```
Sau khi JS nâng cấp: mỗi `details` bị thay bằng `button.menu-drawer__open` (cùng chỗ), và panel `div.menu-drawer__panel#<id của details>[hidden]` được thêm vào CUỐI `<menu-drawer>` (phẳng, không lồng). Chi tiết ở [menu-drawer-js.md](menu-drawer-js.md).
| Chọn | Vì sao |
|---|---|
| Mỗi nhóm một `<nav>` có `aria-label` riêng (khóa `site_header.drawer.main_nav`/`secondary_nav`/`account_nav`) | AC-4: ba landmark trùng tên là lỗi; nhãn riêng để người dùng trình đọc phân biệt |
| `<ul role="list">` | `list-style: none` trong base.css làm Safari/VoiceOver bỏ ngữ nghĩa danh sách; `role="list"` giữ lại (`ul[role='list']` có trong base.css) |
| `<details>`/`<summary>` | Trình duyệt tự cấp Enter/Space, trạng thái mở/đóng; không `role="menu"` (AC-3) |
| `aria-current="page"` khi `link.current` | Trình đọc báo "current page"; CSS gạch chân thêm một dấu hiệu ngoài màu (mục 4.4) |
| `{{ link.url \| escape }}` và `{{ link.title \| escape }}` | Escape thêm do review T01 (P2 "escape href") |
| Class chữ theo kiểu (`class_top/child/leaf/secondary`, mục 2) | Dùng class preset có sẵn, không tự khai cỡ chữ (CLAUDE.md mục 3). **Đã đổi so với PRD-05:** cũ cấp 1 `heading-6xl`, cấp 2 `heading-xl`, cấp 3 `body-lg`; số đo cũ "44/34 px" (T02 PRD-05) chỉ còn đúng cho cấp 1 của Below. Đo lại khi sửa |
| Id `details` = `MenuDrawer-<section.id>-<i>` (cấp 2: `-<i>-<j>`) | Id trở thành id panel và `aria-controls` của nút mở. Phải duy nhất trong trang |
| `<template data-menu-drawer-back>` | Biên bản G2a-1: JS không chứa chuỗi/SVG; nhãn `site_header.drawer.back` và icon do Liquid cấp qua `<template>` (không render ra trang, `template.content` chỉ JS đọc) |
| Logo Sidebar: không link, `alt=""` | Biên bản G2a-2: trang trí, trùng logo header. **Lưu ý:** designer có thể đổi, chưa xác nhận |
**Giới hạn 3 cấp:** menu Shopify chỉ có tối đa 3 cấp; markup cũng chỉ lồng 3 cấp, không đệ quy.

### 3.3 Hợp đồng DOM với `menu-drawer.js`
| Hook | Ai đặt | Ai đọc | Ghi chú |
|---|---|---|---|
| `<menu-drawer data-style="below\|sidebar">` | Liquid | CSS (`.menu-drawer--<kiểu>` chủ yếu theo class dialog) | JS không đọc `data-style` |
| `template[data-menu-drawer-back]` > `button` > `.menu-drawer__back-text` | Liquid | JS (`tpl.content.firstElementChild.cloneNode(true)`) | JS thêm `span.menu-drawer__back-parent` (tên cha) vào `.menu-drawer__back-text`; thiếu span này thì thêm thẳng vào nút |
| `details.menu-drawer__details` + `:scope > summary .menu-drawer__summary-text` + `:scope > ul` | Liquid | JS | Tên mục lấy từ `.menu-drawer__summary-text` |
| `.menu-drawer__nav`, `__secondary`, `__account` | Liquid | JS (ẩn/hiện khi đổi cấp) | "roots" |
| `data-enhanced`, `data-level` (0..2), `data-direction` (`forward`/`back`) | JS | CSS | `data-enhanced` bật luật drill-down và animation |
| `.menu-drawer__open`, `.menu-drawer__panel`, `.menu-drawer__panel-title`, `.menu-drawer__back`, `.menu-drawer__back-parent` | JS | CSS | Chỉ có sau nâng cấp |
**Tên truy cập của nút Back = "Back <tên cha>".** Sidebar ẩn chữ bằng `visually-hidden` trên `.menu-drawer__back-text`, nên khoảng trắng sau `<span class="menu-drawer__back-label">Back</span>` là chỗ DUY NHẤT ngăn "BackCollections" dính liền trong cây truy cập (lỗi "tên Back dính chữ" đã sửa ở vòng sửa T04, báo cáo "Vòng sửa"; tên CHA sai ở cấp 3 là lỗi khác, sửa ở `b61c124`, xem [menu-drawer-js.md](menu-drawer-js.md)). **Bẫy:** trình định dạng Liquid/HTML xóa khoảng trắng này thì tên nút dính chữ, không báo lỗi.

## 4. CSS
### 4.1 Nhà của từng quy tắc (5 tầng)
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 | Chữ mục (preset `heading-6xl`, `heading-3xl`, `body-lg`, `body-sm`…); `.visually-hidden`; `ul[role=list]` reset; reduced-motion; token `--stf-size-*`, `--stf-duration-base`, `--stf-ease-out`, `--stf-radius-full`, `--stf-border-thin` | `assets/base.css` (có sẵn) |
| 2a | Font menu `--stf-ff-menu`, màu scheme drawer (`drawer_color_scheme`, qua `overlay-dialog`) | `snippets/css-variables.liquid` |
| 3 | Mọi luật `.menu-drawer*` | `{% stylesheet %}` của snippet này |
| 4, 5 | — | **Không dùng** (không `{% style %}`, không biến theo instance) |
Nhóm luật PRD-05b theo kế hoạch §6: bố cục hai kiểu, panel, Back, X tròn, kẻ, chữ secondary → tầng 3 ở đây. Tổng CSS 5.732 B min (mục 7).

### 4.2 Bảng quy tắc chính
| Luật | Việc | Lý do ghi nhận |
|---|---|---|
| `.menu-drawer__link`, `.menu-drawer__summary` | `display: flex`, `min-height: var(--stf-size-32)`, `color: inherit`, bỏ gạch chân | `color: inherit` để thắng màu accent của `a` trong base.css |
| `.menu-drawer .menu-drawer__link, … __summary` | `font-family: var(--stf-ff-menu)` | Setting font menu thay font của preset (`heading-6xl` dùng `--stf-ff-heading`) |
| `.menu-drawer__summary` | `justify-content: space-between`, `list-style: none`, ẩn `::-webkit-details-marker` | Chữ trái, mũi tên phải; bỏ tam giác mặc định của `<details>` |
| `.menu-drawer__secondary`, `__account` | `margin-block-start: var(--stf-size-32)` | Khoảng cách nhóm |
| `.menu-drawer .overlay-dialog__body` | `padding-block-start: var(--stf-size-28)` | Khoảng từ thanh trên đến mục đầu |

### 4.3 Ghi đè `.menu-drawer .overlay-dialog__*` (ngoại lệ có chủ đích)
**Vấn đề.** Thiết kế khác mặc định của `overlay-dialog`: nút X nằm bên TRÁI tiêu đề, trần (không nền tròn); tiêu đề "MENU" cỡ chữ nhỏ chứ không phải cỡ `h2` (`heading-5xl`).
**Giải pháp.** Ghi đè trong phạm vi `.menu-drawer`, selector hai class, không `!important`, không thêm tham số cho `overlay-dialog` (Biên bản 2026-11-30 G2a mục 3). **PRD-05b đổi phạm vi:** luật X trần bên trái và tiêu đề `body-sm` nay chỉ đúng kiểu Below, nên selector là `.menu-drawer--below .overlay-dialog__*`; Sidebar giữ X tròn bên phải của overlay-dialog (task T02 lưu ý 1). **Code viết tay theo selector cũ `.menu-drawer .overlay-dialog__close` sẽ không có tác dụng ở Below (không báo lỗi).**
| Selector | Ghi đè | Ghi chú |
|---|---|---|
| `.menu-drawer--below .overlay-dialog__close` | `--stf-icon-size: var(--stf-sh-icon-size, var(--stf-size-16))`; `order: -1`; `align-self: center`; `justify-items: start`; `margin-inline: 0 calc(var(--stf-icon-size) - var(--stf-size-36))`; `background: none` | X trần thay hamburger của header: glyph bằng cỡ icon header, đặt ở đầu hộp (x = layout padding), vùng chạm 36×36 giữ nguyên; margin âm cho hộp đè lên khoảng gap để khoảng X → "MENU" bằng khoảng icon → nhãn của header. **Không khai `border`**: để viền `forced-colors` của overlay-dialog còn nguyên; ở forced-colors bỏ margin âm (`margin-inline-end: 0`) để tiêu đề không đè viền |
| `.menu-drawer--below .overlay-dialog__title` | `font-family: var(--stf-ff-body)`; `font-weight: var(--stf-fw-text-body-sm)`; `font-size: var(--stf-fs-sm)`; `--stf-lh-text: var(--stf-lh-sm)`; `--stf-ls-text: var(--stf-ls-text-body-sm)`; `text-transform: var(--stf-tt-menu, none)` (FIX-06; trước đó `none`) | **Ngoại lệ ghi nhận với quy tắc "không tự định nghĩa lại font"** (G2a): dùng biến của preset `body-sm`, không số thô. Khai `text-transform` ở đây để thắng luật `h2` của base.css; nay theo setting `type_menu_uppercase` (mục 4.9). Tiêu đề vẫn là `<h2>` |
| `.menu-drawer--below .overlay-dialog__header` | `min-height: var(--stf-sh-height, var(--stf-size-56))`; `padding-block: 0`; `gap: var(--stf-size-12)` | Thanh trên cao bằng header (mục 1.5); gap = gap icon → nhãn của `site-header__menu` |
| `.menu-drawer .overlay-dialog__body` | `overflow-x: clip` | Dịch chuyển trượt không được làm hiện thanh cuộn ngang |
| `.menu-drawer.overlay-dialog` | `width: min(var(--stf-size-480), 100%)` | Panel 480 ở cả hai kiểu (Biên bản mục 0), mobile full-width; đè 600 của `drawer-start` từ 48em. Đổi từ 600 (mới) vì thiết kế ~477 |
**Bẫy.**
- ~~Chữ "Menu" không in hoa, chờ FR-SH-3~~ **Đã sửa ở FIX-06 (2026-12-06):** tiêu đề "MENU", nhãn nút Menu header và các mục theo `var(--stf-tt-menu, none)`; setting `type_menu_uppercase` đang bật trong `config/settings_data.json`. Các chỗ `uppercase` viết cứng của PRD-05b đã đổi sang biến (mục 4.9). **Tắt `type_menu_uppercase` thì cả drawer về chữ thường (hệ quả được chấp nhận, Biên bản 2026-12-06).**
- Tiêu đề là `h2` nên `line-height`/`letter-spacing` vẫn theo `--stf-lh-heading`/`--stf-ls-heading` khi merchant đổi; được chấp nhận (P2, chú thích trong CSS).
- Đổi `overlay-dialog` đặt lại thứ tự flex hoặc margin của nút đóng: ghi đè ở đây có thể mất tác dụng. Kiểm lại khi sửa [overlay-dialog-liquid.md](overlay-dialog-liquid.md).
**Ưu.** Không phình API của `overlay-dialog`. **Nhược.** Hai snippet khác nhau cùng sở hữu giao diện một phần tử; thứ tự nạp bundle không đảm bảo nên phải dựa vào độ đặc hiệu (hai class > một class). **Cách khác.** Thêm tham số `title_size`/`close_position` cho overlay-dialog: loại vì mở rộng snippet dùng chung (R2+) cho nhu cầu của một nơi (Biên bản G2a).

### 4.4 Cấp con: `margin` thay `padding`
`.menu-drawer__sublist` thụt lề bằng `margin-inline-start: var(--stf-size-16)` và `margin-block-end: var(--stf-size-8)`. **Bẫy:** viết `padding-inline-start` sẽ KHÔNG có tác dụng, vì `ul[role='list'] { padding: 0 }` của base.css có độ đặc hiệu (0,1,1) cao hơn một class (0,1,0). Đây là lý do duy nhất dùng `margin` (chú thích trong CSS).

### 4.5 Trạng thái
| Trạng thái | Cách làm | Lý do ghi nhận |
|---|---|---|
| Mũi tên mở cấp con | `.menu-drawer__details[open] > .menu-drawer__summary .menu-drawer__arrow { transform: rotate(180deg) }`, transition `transform` bằng `--stf-duration-base` / `--stf-ease-out` | Chỉ `transform` (compositor). **Dấu `>` quan trọng**: không có nó, cha mở sẽ xoay luôn mũi tên của mọi cấp con (selector hậu duệ khớp cả `details[open]` cha). Đo T04-N2: 0° đóng, 180° mở, cha mở không xoay con |
| Mục hiện tại | `.menu-drawer__link[aria-current='page'] { text-decoration: underline }` | Không chỉ dựa vào màu (WCAG 1.4.1) |
| Offset gạch chân | `text-underline-offset: var(--stf-size-4)` (hằng 4 px) | **Bẫy forced-colors:** offset theo `em` (0,25em) trên chữ 44 px = 11 px, và ở chế độ forced-colors gạch chân không được vẽ (phát hiện T04 vòng 1). Dùng px cố định thì vẽ được |
| Hover | `@media (hover: hover)`: `.menu-drawer__link:hover` và `.menu-drawer__summary:hover .menu-drawer__summary-text` gạch chân, GIỮ màu | Lúc đầu dùng `opacity` 50% nhưng chữ nhỏ còn 3,54:1 < 4,5 (a11y T04). Người dùng "ok" 2026-11-30 đổi sang gạch chân; đo màu giữ 18,88:1. Bọc `hover: hover` để chạm cảm ứng không để gạch chân dính |
| Reduced motion | Snippet không viết luật riêng; `base.css` (`@media (prefers-reduced-motion: reduce)`) đặt `transition-duration: 0.01ms !important` cho mọi phần tử | Đo T04-A1: 0,01 ms |
**Lưu ý:** hover gạch chân dùng cho `summary` chỉ gạch phần chữ (`__summary-text`), không gạch mũi tên. PRD-05b thêm hover cho `.menu-drawer__back:hover .menu-drawer__back-text` (cùng cách, cùng `@media (hover: hover)`).

### 4.6 PRD-05b: Below, Sidebar (bảng luật theo kiểu)
| Kiểu | Luật chính | Ghi chú |
|---|---|---|
| Below | Thanh trên + X + "MENU" (mục 4.3); `.overlay-dialog__body { padding-block-start: var(--stf-size-32) }`; summary `justify-content: flex-start` + `gap: var(--stf-size-20)`; mũi tên `--stf-icon-size: var(--stf-size-36)` ở cấp 1, `var(--stf-size-16)` trong panel | Mục trong panel: `min-height: var(--stf-size-28)`, `text-transform: var(--stf-tt-menu, none)` (FIX-06; trước là `uppercase` cứng). Mũi tên đứng sau chữ (không đẩy sang phải) |
| Below, nút Back | Viên thuốc: `border-radius: var(--stf-radius-full)`, nền `var(--stf-scheme-bg-secondary)`, `padding-inline: var(--stf-size-10)`, `min-height: var(--stf-size-28)`, `text-transform: var(--stf-tt-menu, none)` (FIX-06), icon `--stf-size-12`; tên cha `.menu-drawer__back-parent { color: var(--stf-scheme-text-secondary) }` | Màu xám của tên cha = 5,92:1 (Biên bản mục 0) |
| Below, tiêu đề panel | `.menu-drawer__panel-title`: `body` font, `font-size: var(--stf-fs-sm)`, `text-transform: var(--stf-tt-menu, none)` (FIX-06), `color: var(--stf-scheme-text-secondary)` | **Ngoại lệ:** JS sao chép class preset của summary (`heading-6xl`) lên tiêu đề panel; thiết kế chỉ cần chữ nhỏ in hoa, nên CSS đè bằng biến của `body-sm`. Đổi preset trong Liquid thì nhớ đè này |
| Below, backdrop | **FIX-06:** `.menu-drawer--below::backdrop { inset-block-start: var(--stf-md-bottom, 0) }`. Luật `:root:has(site-header[data-sticky]:not([data-hidden])) …::backdrop` của PRD-05b **đã xóa** | Mục 4.9. Không có biến (JS chưa chạy) thì backdrop phủ toàn khung như cũ |
| Sidebar | Header của dialog `position: absolute` (`inset-block-start: var(--stf-size-6)`, `inset-inline-end: var(--stf-size-8)`) để logo trong body cùng hàng với X tròn; `.overlay-dialog__body { grid-row: 2 }` | Header rời luồng grid nên body phải ghim `grid-row: 2` để giữ hàng `1fr` có cuộn (nếu bỏ, thân dialog không cuộn) |
| Sidebar, logo | `.menu-drawer__logo`: `flex`, `min-height: var(--stf-size-36)`, `padding-inline-end: var(--stf-size-48)` (tránh X) | |
| Sidebar, kẻ ngang | `.menu-drawer__secondary` và `.menu-drawer__panel > .menu-drawer__sublist`: `margin-inline: calc(-1 * var(--stf-layout-padding))` + `padding-inline: var(--stf-layout-padding)` + `border-block-start: var(--stf-border-thin) solid var(--stf-scheme-border)` | Margin âm triệt tiêu padding của body để kẻ tràn mép; padding trả lại cho chữ |
| Sidebar, panel | `display: grid` (chung) + `grid-template-columns: auto minmax(0, 1fr)`, `column-gap: var(--stf-size-16)`; sublist `grid-column: 1 / -1` | **Bẫy:** `1fr` đơn lẻ có `min-width: auto`, một tiêu đề dài sẽ nới rộng panel. Phải `minmax(0, 1fr)` (chú thích trong CSS) |
| Sidebar, mũi tên | `[data-enhanced] .menu-drawer__arrow { transform: rotate(180deg) }` | Icon `chevron-left` (‹) lật thành › bằng `transform`, không cần asset mới (Biên bản mục 0). Chỉ khi có `data-enhanced`. Không JS: icon giữ ‹ và xoay 180° khi `details[open]` (luật mục 4.5) |
| Sidebar, Back | `min-width: var(--stf-size-24)`, `min-height: var(--stf-size-44)`; chữ "Back" `visually-hidden` (qua class ở markup), chỉ còn icon | Tên truy cập vẫn đủ (mục 3.3) |
| Sidebar, tiêu đề panel | `font-size: var(--stf-fs-lg)`, `font-weight: var(--stf-fw-text-heading-lg)`, `text-transform: var(--stf-tt-menu, none)` (FIX-06), `font-family: var(--stf-ff-menu)` | Ngoại lệ, như Below. Mục trong panel Sidebar giữ chữ gốc (ảnh `style-sidebar-02`) |

### 4.7 PRD-05b: chuyển cảnh, hướng, forced-colors
| Trạng thái | Cách làm | Lý do ghi nhận |
|---|---|---|
| Vào view mới | `@keyframes menu-drawer-enter { from { opacity: 0; transform: translateX(var(--stf-md-shift, var(--stf-size-24))) } }`, gán bằng `animation: menu-drawer-enter var(--stf-duration-base) var(--stf-ease-out)` cho `[data-enhanced] :is(.menu-drawer__nav, .menu-drawer__secondary, .menu-drawer__account, .menu-drawer__panel)` | Chỉ `transform` + `opacity` (compositor). **Thoát tức thì:** không animate được `display: none` mà không JS (comment CSS). Không viết riêng reduced-motion: `base.css` ép 0,01 ms (đo 0,01 ms, T04-A1) |
| Hướng lùi | `[data-direction='back'] { --stf-md-shift: calc(-1 * var(--stf-size-24)) }` | JS đặt `data-direction` = `forward`/`back` mỗi lần đổi cấp; `reset` (sự kiện `overlay:close`) xóa thuộc tính để lần mở lại không trượt ngược (sửa P2 direction, vòng T04) |
| Forced-colors, Back Below | `@media (forced-colors: active) { .menu-drawer--below .menu-drawer__back { outline: var(--stf-border-thin) solid ButtonText } }` | Viên Back mất nền ở forced-colors; outline giữ hình dạng |
| Forced-colors, X | bỏ margin âm (mục 4.3) | Viền của overlay-dialog đè tiêu đề nếu giữ margin âm (P2 T04) |
| Offset gạch chân của Back | `text-underline-offset: var(--stf-size-4)` ở `.menu-drawer__back-text` | Như mục 4.5, không dùng `em` |
**Lưu ý:** selector `[data-direction='back']` khớp mọi phần tử có thuộc tính này, không giới hạn theo `menu-drawer`; hiện chỉ JS đặt nó trên `<menu-drawer>`.

### 4.8 PRD-06: chân bộ chọn quốc gia/ngôn ngữ (thêm 2026-12-02)
Cuối `<menu-drawer>` snippet render `localization-form` (`part: 'toggle'`, `location: 'drawer'`), sau nav account; thêm 4 tham số `show_country_selector`, `show_country_name`, `show_country_flag`, `show_language_selector` (cùng giá trị với header). Xem [localization-form-liquid.md](localization-form-liquid.md).
| Luật | Việc | Lý do |
|---|---|---|
| `.menu-drawer__content:has(> .localization-form__trigger--drawer)` | `display: flex; flex-direction: column; min-height: 100%` | Chỉ khi có toggle: chân nằm đáy panel khi menu ngắn, và theo sau mục cuối khi menu dài (`sticky` sẽ che mục menu). Không có toggle thì vẫn `display: block` như trước |
| `…:has(…)::after` | `content: ''; order: 1; flex: 1 0 var(--stf-size-32)` | Khoảng đệm co giãn, không bao giờ dưới 32px |
| `.menu-drawer__content > .localization-form__trigger--drawer` | `order: 2` | Giữ chân sau các panel drill-down mà `menu-drawer.js` thêm vào cuối |
**Bẫy:** luật nhận diện theo class của snippet khác (`.localization-form__trigger--drawer`); đổi tên class ở `localization-form.liquid` mà không đổi ở đây thì chân drawer không còn dính đáy, không báo lỗi. Trần CSS PRD-05b (6,8 KB) chưa đo lại sau PRD-06: **chưa đo** (báo cáo chỉ ghi trần của snippet localization).

### 4.9 FIX-06: vị trí Below theo biến JS và chữ hoa theo setting
**Vấn đề.** Xem [menu-drawer-js.md](menu-drawer-js.md) mục 4.1 (dialog Below `top 0` phủ thanh thông báo; header bị mờ). Ngoài ra ảnh thiết kế `Drop-down menus style-below-01.png` cho thấy chữ hoa; code chỉ hoa ở vài chỗ viết cứng `uppercase`, nhãn nút Menu và mục cấp 1 thì không.
**Giải pháp, vị trí (người dùng "Chốt 1 theo đề xuất", 2026-12-05).**
| Luật | Việc | Lý do |
|---|---|---|
| `.menu-drawer--below { inset-block-start: var(--stf-md-top, 0) }` | Dialog bắt đầu ở đỉnh header thật | Biến do `menu-drawer.js` ghi lúc `overlay:open`; vắng thì `0` = hành vi cũ |
| `.overlay-dialog.menu-drawer--below { height: calc(100% - var(--stf-md-top, 0px)) }` | Bù chiều cao để đáy dialog = đáy khung | **Hai class, có chủ đích:** `.overlay-dialog--drawer-start { height: 100% }` cùng độ đặc hiệu (một class) và có thể nạp SAU bundle này, nên một class sẽ thua và dialog tràn đáy (lead ghi "LỆCH được chấp nhận", `docs/progress.md`). Đây cũng là chỗ "hai class > một class" của mục 4.3. **Fallback phải là `0px` (có đơn vị)**: `calc(100% - 0)` không hợp lệ |
| `.menu-drawer--below::backdrop { inset-block-start: var(--stf-md-bottom, 0) }` | Backdrop từ đáy header; logo/icon header không bị phủ mờ | `::backdrop` đọc được biến đặt trên dialog (đo Chromium + Firefox), nên không cần ghi lên `documentElement` |
**Giải pháp, chữ hoa (người dùng "chọn a" + "gộp luôn panel cấp 2 vào theo setting", 2026-12-06).** Mọi chữ hoa đọc `text-transform: var(--stf-tt-menu, none)`. Biến `--stf-tt-menu` do `snippets/css-variables.liquid` (vòng lặp nhóm `menu`) in `uppercase` hoặc `none` theo `settings.type_menu_uppercase`.
| Chỗ (6) | Selector |
|---|---|
| Cấp 1 nav chính (cả Below và Sidebar, kể cả `button.menu-drawer__open` sau JS) | `.menu-drawer__nav > .menu-drawer__list > .menu-drawer__item > :is(.menu-drawer__link, .menu-drawer__open, .menu-drawer__details > .menu-drawer__summary)` |
| Tiêu đề "MENU" Below | `.menu-drawer--below .overlay-dialog__title` |
| Nút Back Below | `.menu-drawer--below .menu-drawer__back` |
| Mục panel cấp 2 Below | `.menu-drawer--below .menu-drawer__panel :is(.menu-drawer__link, .menu-drawer__open)` |
| Tiêu đề panel Below | `.menu-drawer--below .menu-drawer__panel-title` |
| Tiêu đề panel Sidebar | `.menu-drawer--sidebar .menu-drawer__panel-title` |
Giữ chữ gốc: menu phụ (`nav.menu-drawer__secondary`), tài khoản (`__account`) và mục trong panel Sidebar. **Bẫy:** selector cấp 1 phải đi qua `.menu-drawer__nav >` vì `ul.menu-drawer__list` được tái dùng cho menu phụ/tài khoản; bản đầu (`.menu-drawer__list > .menu-drawer__item > …`) làm menu phụ thành chữ hoa và thiếu `.menu-drawer__open` (dfqa N7 vòng 1 KHÔNG ĐẠT, đã sửa). Nhãn nút Menu header: [site-header-liquid.md](site-header-liquid.md).
**Ưu.** Một setting điều khiển cả header lẫn drawer; không đụng `overlay-dialog` dùng chung; merchant tắt được. **Nhược.** Tắt `type_menu_uppercase` thì mọi chỗ trên về chữ thường (kể cả panel cấp 2 đã hoa từ PRD-05b); thêm khoảng +393 B min cho 2 file (mục 7); biến chỉ đúng khi JS chạy (Below), nên không JS thì dialog về top 0 như cũ.
**Cách khác đã cân nhắc (Biên bản, khuôn Được/Mất/Hợp bối cảnh theo CLAUDE.md §0.1).**
| Phương án | Được | Mất | Kết luận |
|---|---|---|---|
| Non-modal (`dialog.show()`/popover) | Header bấm được | Sửa `overlay-dialog.js` dùng chung, focus, rủi ro a11y | Loại (2026-12-05) |
| Viết cứng `uppercase` trong drawer | Không phụ thuộc setting | Merchant không tắt được; lệch nhãn header | Loại (2026-12-06) |
| Một class cho `height` (`.menu-drawer--below`) | Ít byte | Không thắng `.overlay-dialog--drawer-start`, dialog tràn đáy | Không thắng (đo; lead ghi "LỆCH được chấp nhận") |
| Thêm class vào markup để rút byte CSS | Giảm vài chục byte gzip | Đổi markup, ngoài phạm vi | Loại; người dùng chọn **nâng trần CSS** thay vì giảm ("A nhé", 2026-12-06) |

## 5. JavaScript
Snippet không có JS inline; nó in `<script src="{{ 'menu-drawer.js' | asset_url }}" defer>` ngay sau `</menu-drawer>`, nên file chỉ được nạp khi drawer render (không render khi cả ba menu rỗng, mục 1.3). Hành vi drill-down: [menu-drawer-js.md](menu-drawer-js.md). Phụ thuộc:
| Việc | Ai làm |
|---|---|
| Mở (chuột/Enter/Space) | Trình duyệt, qua `command="show-modal"`; không hỗ trợ thì `assets/overlay-dialog.js` bắt `commandfor` (đã có từ PRD-01) |
| Đóng (Esc ở cấp 1, nút X, bấm backdrop), trả focus về nút Menu | `overlay-dialog.js` (hợp đồng focus FIX-02, xem [overlay-dialog-js.md](overlay-dialog-js.md)) |
| Đổi cấp, Back, Esc ở cấp con | `assets/menu-drawer.js` |
| Mở/đóng cấp con khi JS chưa chạy/lỗi | `<details>` gốc |
| Header sticky khi drawer mở | `site-header.js` không đổi: drawer là dialog modal ở top layer, không bị header che |
Đã kiểm Chromium, Firefox, WebKit × 8 lượt (mở: click/Enter/Space; đóng: Esc/X/backdrop): cả ba đều dùng invoker gốc (T01-N2). **Chưa xác minh:** nhánh fallback của `overlay-dialog.js` (trình duyệt chưa có invoker) chưa chạy thực, vì cả 3 engine thử đều native (báo cáo, "Nợ nhỏ").

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| axe `dialog[open]` | 0 vi phạm (bình thường và forced-colors, cấp con mở, 1440 và 375) | báo cáo, AC-6 |
| Tương phản chữ mục / nền panel | 18,88:1 (secondary/account ≥ 6,16 ở 3 scheme) | spec, T02-A1 |
| Focus | Mở drawer: focus vào nút X; Esc/X/backdrop đóng, focus về nút Menu | T01-N2, T07-A1 |
| Reduced motion | ≤ 0,01 ms | T04-A1 |
| Reflow | 320 px và zoom 400%: 0 cuộn ngang | báo cáo |
| Cây truy cập | `summary` có expanded true/false | T04-A1 (CDP) |
| NVDA, VoiceOver | **CHỜ NGƯỜI** (T07-A2); kịch bản 6 bước ở `docs/reports/menu-drawer.md` | |
| PRD-05b, axe | 0 vi phạm: 2 kiểu × 1440/375 × cấp 1/2/3 | báo cáo T07-A1 |
| PRD-05b, drill-down | Esc/Back trả focus đúng, 12 tổ hợp; Back tên "Back Collections" ở cấp 3 (sau fix `b61c124`) | T07-A1, T03-A1 |
| PRD-05b, tương phản | Tên cha `--stf-scheme-text-secondary` 5,92:1 (Biên bản); scheme-3 thấp nhất 4,63:1 (sát ngưỡng 4,5) | T02-A1, báo cáo "Còn mở" |
| PRD-05b, ring focus của body | Vẽ vào trong bằng `outline-offset` âm ở `overlay-dialog` (WCAG 2.4.7): [overlay-dialog-liquid.md](overlay-dialog-liquid.md) | fix `8f1e51e` |
| PRD-05b, NVDA/VoiceOver, editor thật | **CHỜ NGƯỜI**: kịch bản `docs/reports/menu-drawer-styles-t07-a2.md`, `docs/reports/menu-drawer-styles-t04-n3.md` | |
**P2 đã biết (cần quyết định):** nút X 36×36; mục cấp 2/3 cao 32 px (đều < 44 khuyến nghị, vẫn ≥ 24); tiêu đề DOM đứng trước nút X (đọc "heading Menu" rồi "Close"); `.overlay-dialog__body` có `tabindex="0"` nên thừa một lần Tab khi nội dung không cuộn (lỗi ở file dùng chung `overlay-dialog`, không sửa ở snippet này).

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| CSS snippet (PRD-05b) | ≤ 6,0 KB min sau T02, ≤ 6,8 KB sau T04 (Biên bản 2026-12-01, "ok" người dùng; trần ước tính, cũ 3,4/4,0) | **5.732 B** min, 1.371 B gzip, raw 10.136 B | `node tools/qa/minify-stylesheet.cjs snippets/menu-drawer.liquid`, đo 2026-12-01 tại `a11y/PRD-05b-menu-drawer-styles-t07` @b27c6b2. Số đo T02 đầu: 5.681 B |
| CSS FIX-06 (tổng `menu-drawer.liquid` + `site-header.liquid`, so HEAD @e530038) | **+450 B min** (Biên bản 2026-12-06, nâng từ ±200; mở rộng phạm vi hai lần) | **+393 B min** (AC-T02-04-P1): `menu-drawer.liquid` 6.030 → 6.358 (+328), `site-header.liquid` +65. Số đầu +356 (trước khi sửa selector cấp 1) | `node tools/qa/minify-stylesheet.cjs`; số theo `docs/progress.md`, `docs/reports/fix-drawer-below.md` ghi +393 ≤ 450. CLS 0 ở 4 tổ hợp. Trần PRD-05b 6,8 KB: 6.358 B còn dưới |
| CSS snippet (PRD-05, lịch sử) | ≤ 1,4 KB min | 1.403 B min, 520 B gzip | Số cũ trước PRD-05b. Câu hỏi "1,4 KB = 1.400 hay 1.434 B" hết ý nghĩa vì trần đã đổi |
| JS `assets/menu-drawer.js` | ≤ 3 KB min (cũ ước tính 1,5 KB; người dùng "ok" 2026-12-01 sau đo 2.812 B) | 2.945 B min / 1.164 B gzip (báo cáo); raw 5.429 B | Xem [menu-drawer-js.md](menu-drawer-js.md); `defer`, 1 request khi drawer render |
| DOM drawer (PRD-05, trước JS) | 15 + 3 × số mục (mọi cấp) | 38 ≤ 39 | Menu thử 8 mục (suy ra từ công thức) |
| DOM drawer (PRD-05b, sau JS nâng cấp) | 15 + 4 × số mục + 10 × số panel (công thức cũ không tính panel/Back) | 59 → 60 với 8 mục, 2 panel; trần 67 | Báo cáo T06 (59) và báo cáo block (60); hai số này lệch 1, chưa rõ vì sao: xem Câu hỏi mở |
| Lighthouse mobile PRD-05b | Δ ≤ 2 và p ≥ 0,05 | 91 vs 91,5, p = 0,846 (10×2 xen kẽ, theme A = `dev` @60f76d3); desktop 100/100 | Báo cáo block; CLS 0 (T04-P1); 0 long task (T03-P2) |
| Thời gian render Liquid | — | 8,82 ms | 1 lần `shopify theme profile` (2026-11-30); `sections/site-header` 14,05 ms, `snippets/icon` 9,06 ms (số ở `prd05-t06-profile.json` đổi ns sang ms) |
| CLS | 0 | 0 ngoài input (tải, mở drawer ×3, mở cấp con ×3; 1440/375; chặn font) | Shift có input ≤ 0,0044 khi khóa cuộn: xem mục 8 và FR-SH-4 |
| Lighthouse `/` mobile (trung vị 10 lần, A/B cùng thời điểm) | không hồi quy (Δ ≤ 2) | A `dev` @24734ea **89** (81–93) · B @3209782 **87** (85–93) · Δ −2 · Mann–Whitney p = 0,59 | LH 13.6.0, mobile giả lập, theme dev, lạnh, tuần tự |
| Lighthouse `/` desktop | không hồi quy | 100 | 10 lần |
| Long task từ file theme > 50 ms | 0 | 0/20 lần | |
**Vì sao A/B chứ không so baseline cũ.** Lần đo đầu so với baseline PRD-04 (đo trưa 2026-11-30) ra Δ −3, p = 0,005 (nghĩa là có khác biệt). Lệch do khác thời điểm đo và các thay đổi khác trên `dev`. Người dùng "ok" 2026-12-01 đo A/B cùng thời điểm; baseline chuẩn của block = `ab_dev_24734ea_mobile_x10` trong `docs/perf/baseline.json`.
**Lưu ý.** Mobile 87 và 89 đều < mục tiêu dự án 90 (điểm cả trang, do script nền tảng Shopify trên cửa hàng dev); đo lại ở mốc template. Sàn Theme Store (≥ 60) đạt.

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Cả 3 menu rỗng | Không render drawer, không render nút Menu (do `site-header.liquid`) |
| `menu` rỗng, có secondary/account | Không có `<nav>` chính; vẫn có 2 nav còn lại; nút Menu vẫn hiện |
| `drawer_menu` có link | Thay `menu` trong drawer (do `site-header.liquid`) |
| Secondary/account không chọn | Không in `<nav>` |
| Link rất dài | Xuống dòng, không cắt (`overflow-wrap: anywhere` của body overlay-dialog); 320 px không cuộn ngang |
| Mục cấp 3 | Là `<a class="<class_leaf>">`; không có cấp 4 |
| Trang hiện tại | `aria-current="page"` + gạch chân |
| JS chưa chạy / lỗi | Không có `data-enhanced`: accordion `<details>`, đủ mục (T01-N2, T03-N3) |
| Sidebar không có `logo` | Hiện `shop_name` (chữ); không có cả hai thì `<span>` rỗng |
| Below, trang ở đầu có thanh thông báo | **FIX-06:** dialog bắt đầu đúng đỉnh header (đo 38/94 ở 1440, lệch 0 px); không JS thì top 0 như cũ (mục 4.9) |
| Below, header không sticky đã cuộn khỏi khung | **FIX-06:** biến kẹp ≥ 0 → dialog top 0, backdrop từ 0 (đo 0/0); thanh trên vẫn cao `--stf-sh-height` (hoặc 56px dự phòng) |
| Mở lại sau khi đóng ở cấp con | Về cấp 1 (`overlay:close` → reset) |
| Khóa cuộn trang khi drawer mở | `overlay-dialog` đặt `html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden }`; **từ PRD-10 (FR-NP-2, 2026-12-03) `scrollbar-gutter: stable` nằm ở `html` trong base.css**, không còn trong luật này ([overlay-dialog-liquid.md](overlay-dialog-liquid.md) 4.2b). Số đo shift dưới đây là TRƯỚC FR-NP-2, **chưa đo lại**. Shift có input ≤ 0,0044 vẫn được ghi nhận, **nguyên nhân chưa xác minh** (nghi thanh cuộn; có thể cùng gốc với shift 0,98 ở PRD-03): xem FR-SH-4 trong [foundation-requests.md](foundation-requests.md) |
Lệch thiết kế đã biết (chờ designer): thanh trên 69 so với 61 (PRD-05, lịch sử); hover/focus, chuyển cảnh panel, mobile, cấp 3, màu đúng "NEWS", 12 giá trị chưa ánh xạ (Biên bản PRD-05b). Panel nay 480 (đã đổi từ 600).

## 9. Phạm vi ảnh hưởng
- Gọi bởi `sections/site-header.liquid` (header group → mọi trang, R4). Xem [impact-map.md](impact-map.md).
- PRD-06: gọi thêm `snippets/localization-form.liquid` (toggle chân drawer), mục 4.8; kiểm lại drawer Sidebar/Below × 1440/375 cả khi có và không có bộ chọn.
- Phụ thuộc `snippets/overlay-dialog.liquid` (lớp `.overlay-dialog__panel`, `__header`, `__title`, `__close`, `__body`, tham số `variant`, `class`, `title_hidden`, `content`, `title`, `id`), `snippets/icon.liquid` (`arrow-right`, `arrow-left`, `chevron-left`; `close` do overlay-dialog), `assets/overlay-dialog.js` (sự kiện `overlay:close`), `assets/menu-drawer.js` (cũng GHI `--stf-md-top`/`--stf-md-bottom` ở Below, mục 4.9), `snippets/css-variables.liquid` (`--stf-tt-menu` từ `type_menu_uppercase`), `assets/base.css` (`.visually-hidden`, reduced-motion), `site-header.js` (`--stf-sh-height`, `data-sticky`/`data-hidden` ở Below).
- Icon đổi so với PRD-05: `chevron-down` không còn dùng ở đây (Grep `render 'icon'` trong snippet: `back_icon` + `item_icon` = `arrow-left`/`arrow-right`/`chevron-left`).
- Khóa dịch: `site_header.menu`, `site_header.drawer.main_nav|secondary_nav|account_nav|back` ([en-default-json.md](en-default-json.md)); setting Navigation (kể cả `drawer_style`) nằm ở schema `site-header` ([site-header-liquid.md](site-header-liquid.md) mục 2.1).
- Locale ngôn ngữ khác: chỉ có `en.default*` trong `locales/` (Grep 2026-12-01), chưa có việc "cần dịch".
- Kiểm lại khi sửa: header PRD-04 (sticky, ẩn, trong suốt, nút Menu), modal thanh thông báo (cũng dùng overlay-dialog).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (báo cáo ghi 35 file, 0 offense).
2. `/` ở 1440: bấm "Menu" → `dialog#MenuDrawer-<section.id>` mở từ trái; focus ở nút X; Esc đóng, focus về nút Menu.
3. Drawer mở: cấp 1 computed `font-size` = 44 px (desktop, **Below**: `heading-6xl`; số đo PRD-05 T02-N1, cấp 2 = 34 px là của cấu hình cũ); font = `--stf-ff-menu`. Sidebar cấp 1 = preset `heading-3xl` (chưa đo trong tài liệu này).
4. **JS tắt** (chặn `menu-drawer.js`): bấm `summary` cấp 1: cấp con mở tại chỗ, mũi tên 180°; cấp 2 mở: mũi tên cấp 1 vẫn 180°, mũi tên cấp 2 chuyển 180° và cấp 2 khác không xoay. **JS bật:** `dialog.menu-drawer [data-enhanced]` có mặt; bấm mục có con → panel con hiện, panel cha `hidden`, focus ở `.menu-drawer__panel-title`.
4b. Back: tên truy cập "Back <tên cha>" ở cả hai kiểu và cả cấp 3 (cây AX, ví dụ "Back Collections"); Esc ở cấp con lùi một cấp, dialog vẫn `open`; Esc ở cấp 1 đóng, focus về nút Menu; đóng ở cấp con rồi mở lại → cấp 1.
4c. Below ở 1440, header ghim và hiện (FIX-06: đang ở đầu trang có thanh thông báo thì dialog top = đỉnh header, ví dụ 38 px; đã cuộn thì 0): dialog `top` = rect header.top, panel rộng 480 ±2, thanh trên cao bằng header ±1, "X MENU" trùng rect nút Menu ±2, `::backdrop` bắt đầu ở đáy header ±1. Sidebar: panel cao 100% từ y=0, logo trái + X tròn 36 phải.
5. Trang catalog: mục "Catalog" có `aria-current="page"` và gạch chân; thử `forced-colors: active`: gạch chân vẫn thấy.
6. Rê chuột lên link: có gạch chân, màu chữ không đổi (18,88:1).
7. Chỉ 1 setting menu rỗng thử lần lượt: 3 menu rỗng → 0 `dialog.menu-drawer` và 0 `[data-site-header-menu]` trong DOM.
8. `node tools/qa/minify-stylesheet.cjs snippets/menu-drawer.liquid` → `minBytes` ≈ 6.030 sau PRD-06 (trần 6,8 KB; đổi nhiều thì báo lead trước khi vượt trần).
9. Đếm `dialog.menu-drawer *` sau JS ≤ 15 + 4 × số mục + 10 × số panel (8 mục, 2 panel → ≤ 67; đo 59–60). Trước JS (accordion): ≤ 15 + 3 × số mục.
10. 320 px, chữ 1,5×: 0 cuộn ngang; tab tới mọi mục, vòng focus không bị cắt.
11. `?preview_theme_id=…` log theme dev không có "Failed" cho `sections/header-group.json` sau khi đổi nhánh.

4d. FIX-06 chữ hoa: `type_menu_uppercase` bật (đang bật): computed `text-transform` = `uppercase` ở cấp 1 (cả `button.menu-drawer__open` "Collections"), "MENU", Back/mục/tiêu đề panel Below, tiêu đề panel Sidebar; menu phụ/tài khoản và mục panel Sidebar = `none`. Tắt setting: cả sáu chỗ = `none`.
4e. FIX-06 vị trí: Below đóng rồi mở lại: `getComputedStyle(dialog).height` = innerHeight − top; Sidebar: top 0, cao = innerHeight, không có `--stf-md-*`; chặn JS: top 0, cao = viewport.
## 11. FIX-33 (2026-12-18): drawer theo `type_menu_weight` và `type_menu_letter_spacing`

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (mục 2 F5; dòng "ok phương án B"); báo cáo `docs/reports/settings-audit-fixes.md`. Mục THÊM, không đổi số mục cũ.

**Vấn đề:** `--stf-fw-menu`/`--stf-ls-menu` được in nhưng chưa nơi nào đọc (impact-map FR-SH-3), nên đổi hai setting không làm drawer đổi.

**Giải pháp:** trong `{% liquid %}` đầu snippet, biến `content_class` = `menu-drawer__content` + `menu-drawer__content--menu-weight` khi `settings.type_menu_weight != 'inherit'` + `menu-drawer__content--menu-spacing` khi `settings.type_menu_letter_spacing != 0`. Hai luật cuối `{% stylesheet %}`:
```css
.menu-drawer__content--menu-weight :is(.menu-drawer__link, .menu-drawer__summary, .menu-drawer__open, .menu-drawer__back, .menu-drawer__panel-title) { font-weight: var(--stf-fw-menu); }
.menu-drawer__content--menu-spacing :is(<cùng danh sách>) { letter-spacing: var(--stf-ls-menu); }
```
Điều kiện phản chiếu `css-variables.liquid` (chỉ in biến khi khác mặc định). **Bẫy:** lệch điều kiện giữa hai file thì class có mà biến chưa in: `font-weight: var(--stf-fw-menu)` thành không hợp lệ lúc tính giá trị, rơi về kế thừa.

**Cách khác đã cân nhắc (Biên bản dòng "ok phương án B"):**
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| `var(--stf-fw-menu, <fallback theo preset>)` cho từng luật | Không cần class | Danh sách fallback theo preset dài: đo lần đầu CSS +2276 B, vượt trần 200 B | Không |
| Class modifier bằng Liquid (chọn) | 1–2 luật; mặc định không đổi | Điều kiện Liquid phải khớp css-variables | Có (người dùng "ok") |

**Số đo (báo cáo):** mặc định = trước sửa (fw 500, ls normal, không class); `type_menu_weight` 700 + ls 2px: 4 link fw 700, ls 2px; axe drawer 375 0 vi phạm. CSS +1082 B toàn block.

**Nợ (báo cáo):** menu desktop (`sections/site-header.liquid`, `snippets/header-nav.liquid`) chưa theo hai setting; làm cùng PRD-04c vì hai file đang có thay đổi chưa commit (Biên bản mục 2). `.overlay-dialog__title` ("MENU") không theo setting (P2). Menu cấp 2 chưa đo (menu thử không có menu con).

Cập nhật tài liệu này khi: đổi tham số `render`, id dialog hoặc class `menu-drawer__*` (và `menu-drawer.js` đổi cùng lượt), `overlay-dialog` đổi cấu trúc header, đổi tên `--stf-md-top`/`--stf-md-bottom`/`--stf-tt-menu`, đổi selector cấp 1 hoặc thêm chỗ `text-transform`, FR-MD-1 áp, thêm kiểu drawer thứ ba hoặc layout inline desktop, hoặc CSS vượt trần 6,8 KB.

## Câu hỏi mở
1. ~~Trần CSS "1,4 KB"~~ Hết ý nghĩa: trần PRD-05b là 6,8 KB (mục 7). Giữ dòng này để số câu không đổi.
2. **Designer:** mục cha có URL có cần đường vào từ drawer không (hiện `summary` không có link)? Lý do chọn "không mang URL" chưa được ghi nhận ngoài Biên bản.
3. **Designer:** `--stf-size-28` (padding trên thân), `--stf-size-32` (khoảng nhóm, `min-height` mục), `--stf-size-16` (thụt lề cấp con), `--stf-size-8` là giá trị người làm tự chọn gần ảnh; chưa có số đo khớp. Cần xác nhận.
4. **Designer:** panel 600 vs 477, thanh trên 69 vs 61, dải trắng 60 px là thanh drawer hay header đè, hình dạng cấp con/secondary/account, chuyển động, mobile (Biên bản dòng 14).
5. **Chủ dự án:** FR-SH-3 (in hoa "Menu" theo `type_menu_uppercase`) và FR-SH-4 (`scrollbar-gutter`).
6. **Chưa xác minh:** fallback `overlay-dialog.js` cho trình duyệt không có invoker; theme editor thật (T04-N3); NVDA/VoiceOver (T07-A2); 2 instance (T03-N4 phần 2); Firefox/WebKit ở T07.
7. **Designer (PRD-05b):** logo Sidebar không link, `alt=""` (G2a-2, mặc định lead); hover/focus, chuyển cảnh, mobile, cấp 3, màu "NEWS", 12 giá trị chưa ánh xạ; giá trị chọn gần nhất như `--stf-size-6`, `-10`, `-14`, `-18` (padding/margin trong Sidebar, Back) là người làm tự chọn, cần xác nhận.
8. **Lead:** DOM sau JS đo 59 (T06) hay 60 (báo cáo block)? Chưa rõ nguyên nhân lệch 1 node.
9. **Lead/designer:** `info` của `drawer_style` nói Below "opens the drawer under the header", nhưng code đặt dialog từ `top: 0` với thanh trên đè header (mục 1.5). Có cần sửa chữ không?
9. **Chủ dự án / lead:** FR-SH-3 trong `docs/foundation-requests.md` vẫn ghi "ĐỀ XUẤT" nhưng `snippets/css-variables.liquid` đã in `--stf-tt-menu` (vòng lặp nhóm `menu`; Grep 2026-12-06). Cần cập nhật trạng thái FR (tôi không sửa file đó). Hai biến `--stf-fw-menu`/`--stf-ls-menu` chỉ in khi khác mặc định; chưa kiểm có chỗ nào đọc.
10. **Lý do chưa được ghi nhận:** vì sao `.overlay-dialog--drawer-start` có thể nạp sau bundle (Biên bản/PR chỉ nêu "có thể load sau"); chưa có thứ tự nạp đo được.
