# menu-drawer.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/menu-drawer.liquid`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/menu-drawer.md` · spec `docs/specs/menu-drawer.md` · task `docs/tasks/menu-drawer.md` · báo cáo `docs/reports/menu-drawer.md` · số đo `docs/perf/prd05-t06.json`

Snippet này vẽ ngăn kéo điều hướng (drawer) mở từ bên trái khi khách bấm nút "Menu" ở header (PRD-05). Nó KHÔNG tự vẽ khung dialog: nó dựng nội dung menu rồi giao cho snippet `overlay-dialog` (variant `drawer-start`). Cấp con mở/đóng bằng thẻ `<details>`, không có JS. Viết tay, tầng 3 của kiến trúc CSS (snippet render markup thì snippet sở hữu CSS). Chỉ `sections/site-header.liquid` gọi nó.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet (`snippets/menu-drawer.liquid`), không phải block, không phải section |
| Nơi dùng | `sections/site-header.liquid` (Grep `menu-drawer`: đúng một chỗ gọi) |
| Mã PRD | PRD-05 |
| JS | **0 byte mới.** Mở bằng Invoker Commands; fallback là `assets/overlay-dialog.js` có sẵn (PRD-01) |
| Ngân sách | CSS ≤ 1,4 KB min (trần chốt 2026-11-30) · JS 0 · DOM drawer ≤ 15 + 3 × số mục menu · CLS 0 |
| Đo thật | CSS 1.403 B min / 520 B gzip (đo lại hôm nay bằng `tools/qa/minify-stylesheet.cjs`; raw 2.935 B) · DOM 38 · Liquid 8,82 ms |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt §0 của `docs/plans/menu-drawer.md` (nhiều dòng ngày 2026-11-30 và 2026-12-01).
- Không có generator ghi đè. Không có `{% style %}`: drawer không có biến theo instance.
- **Hợp đồng hai chiều với `overlay-dialog`.** Snippet này ghi đè class `.overlay-dialog__close` và `.overlay-dialog__title` trong phạm vi `.menu-drawer` (mục 4.3). Đổi tên hai class đó, hoặc đổi cấu trúc header của dialog, thì drawer vỡ mà không báo lỗi. Cùng chiều: `site-header.liquid` và snippet này phải khớp id `MenuDrawer-<section.id>` (mục 3.1).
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
**Giải pháp (lead, mặc định, G2a).** Mục cha có cấp con: `<summary>` chỉ mở/đóng, không là link. Mục không có con là `<a>`. **Hệ quả cần biết:** mục cha có URL trong menu Shopify (ví dụ "Collections") KHÔNG có đường vào trang đó từ drawer; khách chỉ vào được các con. Biên bản ghi quyết định này nhưng không ghi lý do cụ thể ngoài "theo §5 của kế hoạch"; nếu merchant cần link cha thì phải bàn lại với chủ dự án (xem Câu hỏi mở).

### 1.3 Không dựng drawer khi cả ba menu rỗng
**Vấn đề.** Nút Menu mở ra drawer trống là lỗi a11y và UX. **Giải pháp (lead, 2026-11-30).** `site-header.liquid` tính `has_drawer`; false thì không render cả nút Menu lẫn snippet này (mục 3.1). Trong snippet, từng `<nav>` chỉ in khi menu của nó có link.

## 2. Tham số `render` (LiquidDoc)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `section_id` | string | Có | — | Id section. Id dialog = `MenuDrawer-<section_id>`; nút mở phải trỏ đúng id này |
| `menu` | object (linklist) | Có | — | Menu chính. Trong `site-header` đã là `drawer_menu` nếu có link, không thì `menu` |
| `secondary_menu` | object (linklist) | Không | không hiện | Chỉ cấp 1, chữ nhỏ (`.body-sm`) |
| `account_menu` | object (linklist) | Không | không hiện | Chỉ cấp 1, chữ nhỏ, đặt cuối |
| `show_arrow` | boolean | Không | `false` (nil) | Hiện mũi tên (icon `chevron-down`) ở mục có cấp con |
Đầu ra: một `<dialog id="MenuDrawer-<section_id>" class="overlay-dialog … menu-drawer">` (do `overlay-dialog` in) chứa tối đa ba `<nav>`. Tiêu đề dialog = khóa `site_header.menu` ("Menu"), cũng là tên truy cập của dialog.
Ví dụ gọi (từ chú thích `{% doc %}` trong file):
```liquid
{%- render 'menu-drawer', section_id: section.id, menu: linklists['main-menu'], show_arrow: true -%}
```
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
dialog#MenuDrawer-<id>.overlay-dialog.overlay-dialog--drawer-start.menu-drawer   (do overlay-dialog in)
  .overlay-dialog__panel
    .overlay-dialog__header: h2.overlay-dialog__title "Menu" · button.overlay-dialog__close
    .overlay-dialog__body                                   <- nội dung của snippet này
      nav.menu-drawer__nav[aria-label="Main menu"]
        ul.menu-drawer__list[role=list]
          li.menu-drawer__item
            a.menu-drawer__link.heading-6xl[aria-current=page?]          // mục không có con
            details.menu-drawer__details                                  // mục có con
              summary.menu-drawer__summary.heading-6xl
                span.menu-drawer__summary-text + span.icon.menu-drawer__arrow?
              ul.menu-drawer__sublist[role=list]
                li.menu-drawer__item > a.menu-drawer__link.heading-xl  |  details (cấp 3: summary.heading-xl, a.body-lg)
      nav.menu-drawer__secondary[aria-label="Secondary menu"]  (a.menu-drawer__link.body-sm)
      nav.menu-drawer__account[aria-label="Account menu"]       (a.menu-drawer__link.body-sm)
```
| Chọn | Vì sao |
|---|---|
| Mỗi nhóm một `<nav>` có `aria-label` riêng (khóa `site_header.drawer.main_nav`/`secondary_nav`/`account_nav`) | AC-4: ba landmark trùng tên là lỗi; nhãn riêng để người dùng trình đọc phân biệt |
| `<ul role="list">` | `list-style: none` trong base.css làm Safari/VoiceOver bỏ ngữ nghĩa danh sách; `role="list"` giữ lại (`ul[role='list']` có trong base.css) |
| `<details>`/`<summary>` | Trình duyệt tự cấp Enter/Space, trạng thái mở/đóng; không `role="menu"` (AC-3) |
| `aria-current="page"` khi `link.current` | Trình đọc báo "current page"; CSS gạch chân thêm một dấu hiệu ngoài màu (mục 4.4) |
| `{{ link.url \| escape }}` và `{{ link.title \| escape }}` | Escape thêm do review T01 (P2 "escape href") |
| Cấp 1 `.heading-6xl`, cấp 2 `.heading-xl`, cấp 3 `.body-lg`, secondary/account `.body-sm` | Dùng class preset có sẵn, không tự khai cỡ chữ (CLAUDE.md mục 3). Spec ước 44 px desktop cho cấp 1 = `heading-6xl`; đo T02: cấp 1/2 = 44/34 px (báo cáo, T02-N1) |
**Giới hạn 3 cấp:** menu Shopify chỉ có tối đa 3 cấp; markup cũng chỉ lồng 3 cấp, không đệ quy.

## 4. CSS
### 4.1 Nhà của từng quy tắc (5 tầng)
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 | Chữ mục `.heading-6xl`, `.heading-xl`, `.body-lg`, `.body-sm`; `ul[role=list]` reset; token `--stf-size-*`, `--stf-duration-base`, `--stf-ease-out` | `assets/base.css` (có sẵn) |
| 2a | Font menu `--stf-ff-menu`, màu scheme drawer (`drawer_color_scheme`, qua `overlay-dialog`) | `snippets/css-variables.liquid` |
| 3 | Mọi luật `.menu-drawer*` | `{% stylesheet %}` của snippet này |
| 4, 5 | — | **Không dùng** (không `{% style %}`, không biến theo instance) |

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
**Giải pháp.** Ghi đè trong phạm vi `.menu-drawer`, selector hai class, không `!important`, không thêm tham số cho `overlay-dialog` (Biên bản 2026-11-30 G2a mục 3).
| Selector | Ghi đè | Ghi chú |
|---|---|---|
| `.menu-drawer .overlay-dialog__close` | `order: -1`; `margin-inline-start: 0`; `background: none` | Đưa X sang trái; bỏ `margin-inline-start: auto` và nền tròn của overlay-dialog. **Không khai `border`**: để viền `forced-colors` của overlay-dialog còn nguyên (task LƯU Ý 1) |
| `.menu-drawer .overlay-dialog__title` | `font-family: var(--stf-ff-body)`; `font-weight: var(--stf-fw-text-body-sm)`; `font-size: var(--stf-fs-sm)`; `--stf-lh-text: var(--stf-lh-sm)`; `--stf-ls-text: var(--stf-ls-text-body-sm)`; `text-transform: none` | **Ngoại lệ ghi nhận với quy tắc "không tự định nghĩa lại font"**: dùng biến của preset `body-sm`, không số thô. `text-transform: none` để luật `h2` của base.css không áp. Tiêu đề vẫn là `<h2>` |
**Bẫy.**
- Chữ "Menu" **không in hoa** dù ảnh thiết kế in hoa: chờ FR-SH-3 (biến `--stf-tt-menu`). Đã ghi nhận là lệch đã biết (báo cáo, "Còn mở").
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
**Lưu ý:** hover gạch chân dùng cho `summary` chỉ gạch phần chữ (`__summary-text`), không gạch mũi tên.

## 5. JavaScript
Snippet không có JS. Phụ thuộc:
| Việc | Ai làm |
|---|---|
| Mở (chuột/Enter/Space) | Trình duyệt, qua `command="show-modal"`; không hỗ trợ thì `assets/overlay-dialog.js` bắt `commandfor` (đã có từ PRD-01) |
| Đóng (Esc, nút X, bấm backdrop), trả focus về nút Menu | `overlay-dialog.js` (hợp đồng focus FIX-02, xem [overlay-dialog-js.md](overlay-dialog-js.md)) |
| Mở/đóng cấp con | `<details>` gốc |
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
**P2 đã biết (cần quyết định):** nút X 36×36; mục cấp 2/3 cao 32 px (đều < 44 khuyến nghị, vẫn ≥ 24); tiêu đề DOM đứng trước nút X (đọc "heading Menu" rồi "Close"); `.overlay-dialog__body` có `tabindex="0"` nên thừa một lần Tab khi nội dung không cuộn (lỗi ở file dùng chung `overlay-dialog`, không sửa ở snippet này).

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| CSS snippet | ≤ 1,4 KB min (cũ 1,3 KB ước tính; +5% do người dùng "ok" 2026-11-30) | **1.403 B** min, 520 B gzip | `tools/qa/minify-stylesheet.cjs`, đo lại hôm nay. **Vượt trần 1.400 B đúng 3 B** (1,4 KB = 1.400 B); báo cáo T06 ghi "≤ 1,4 KB" với cách hiểu 1,4 KB ≈ 1.434 B (1,4 × 1024). Chưa rõ người dùng hiểu hệ nào: cần lead xác nhận |
| JS | 0 | 0 | |
| DOM drawer | 15 + 3 × số mục (mọi cấp) | 38 ≤ 39 | Menu thử trên `/`; 39 = 15 + 3 × 8 nên menu thử có 8 mục (suy ra từ công thức, không ghi trực tiếp trong báo cáo). Tính cả icon (`span` + `svg` + `path`) |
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
| Mục cấp 3 | Là `<a class="body-lg">`; không có cấp 4 |
| Trang hiện tại | `aria-current="page"` + gạch chân |
| Khóa cuộn trang khi drawer mở | `overlay-dialog` đặt `html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden; scrollbar-gutter: stable }`. Shift có input ≤ 0,0044 vẫn được ghi nhận, **nguyên nhân chưa xác minh** (nghi thanh cuộn; có thể cùng gốc với shift 0,98 ở PRD-03): xem FR-SH-4 trong [foundation-requests.md](foundation-requests.md) |
Lệch thiết kế đã biết (chờ designer): panel 600 px so với ảnh 477; thanh trên 69 so với 61; hình dạng cấp con, secondary, account, chuyển động, mobile (Biên bản dòng "Câu hỏi designer").

## 9. Phạm vi ảnh hưởng
- Gọi bởi `sections/site-header.liquid` (header group → mọi trang, R4). Xem [impact-map.md](impact-map.md).
- Phụ thuộc `snippets/overlay-dialog.liquid` (lớp `.overlay-dialog__panel`, `__header`, `__title`, `__close`, `__body`, tham số `variant`, `class`, `content`, `title`, `id`), `snippets/icon.liquid` (`chevron-down`; `close` do overlay-dialog), `assets/overlay-dialog.js`.
- Khóa dịch: `site_header.menu`, `site_header.drawer.main_nav|secondary_nav|account_nav` ([en-default-json.md](en-default-json.md)); setting Navigation nằm ở schema `site-header` ([site-header-liquid.md](site-header-liquid.md) mục 2.1).
- Locale ngôn ngữ khác: chỉ có `en.default*` trong `locales/` (Grep 2026-12-01), chưa có việc "cần dịch".
- Kiểm lại khi sửa: header PRD-04 (sticky, ẩn, trong suốt, nút Menu), modal thanh thông báo (cũng dùng overlay-dialog).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (báo cáo ghi 35 file, 0 offense).
2. `/` ở 1440: bấm "Menu" → `dialog#MenuDrawer-<section.id>` mở từ trái; focus ở nút X; Esc đóng, focus về nút Menu.
3. Drawer mở: cấp 1 computed `font-size` = 44 px (desktop), cấp 2 = 34 px (đo T02-N1), font = `--stf-ff-menu`.
4. Bấm `summary` cấp 1: cấp con mở tại chỗ, mũi tên 180°; cấp 2 mở: mũi tên cấp 1 vẫn 180°, mũi tên cấp 2 chuyển 180° và cấp 2 khác không xoay.
5. Trang catalog: mục "Catalog" có `aria-current="page"` và gạch chân; thử `forced-colors: active`: gạch chân vẫn thấy.
6. Rê chuột lên link: có gạch chân, màu chữ không đổi (18,88:1).
7. Chỉ 1 setting menu rỗng thử lần lượt: 3 menu rỗng → 0 `dialog.menu-drawer` và 0 `[data-site-header-menu]` trong DOM.
8. `node tools/qa/minify-stylesheet.cjs snippets/menu-drawer.liquid` → ≈ 1.403 B (đổi nhiều thì báo lead trước khi vượt trần).
9. Đếm `dialog.menu-drawer *` ≤ 15 + 3 × số mục (menu 8 mục → ≤ 39; đo trước 38).
10. 320 px, chữ 1,5×: 0 cuộn ngang; tab tới mọi mục, vòng focus không bị cắt.
11. `?preview_theme_id=…` log theme dev không có "Failed" cho `sections/header-group.json` sau khi đổi nhánh.

Cập nhật tài liệu này khi: đổi tham số `render`, id dialog hoặc class `menu-drawer__*`, `overlay-dialog` đổi cấu trúc header, FR-SH-3 áp (bỏ `text-transform: none`), PRD-05b (drill-down) vào, hoặc CSS vượt trần.

## Câu hỏi mở
1. **Chủ dự án/lead:** trần CSS "1,4 KB": hiểu là 1.400 B hay 1.434 B? Hiện 1.403 B (mục 7).
2. **Designer:** mục cha có URL có cần đường vào từ drawer không (hiện `summary` không có link)? Lý do chọn "không mang URL" chưa được ghi nhận ngoài Biên bản.
3. **Designer:** `--stf-size-28` (padding trên thân), `--stf-size-32` (khoảng nhóm, `min-height` mục), `--stf-size-16` (thụt lề cấp con), `--stf-size-8` là giá trị người làm tự chọn gần ảnh; chưa có số đo khớp. Cần xác nhận.
4. **Designer:** panel 600 vs 477, thanh trên 69 vs 61, dải trắng 60 px là thanh drawer hay header đè, hình dạng cấp con/secondary/account, chuyển động, mobile (Biên bản dòng 14).
5. **Chủ dự án:** FR-SH-3 (in hoa "Menu" theo `type_menu_uppercase`) và FR-SH-4 (`scrollbar-gutter`).
6. **Chưa xác minh:** fallback `overlay-dialog.js` cho trình duyệt không có invoker; theme editor thật (T04-N3); NVDA/VoiceOver (T07-A2).
