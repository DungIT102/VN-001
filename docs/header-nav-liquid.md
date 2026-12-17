# header-nav.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/header-nav.liquid`
Liên quan: [header-nav-js.md](header-nav-js.md) · [site-header-liquid.md](site-header-liquid.md) · [menu-drawer-liquid.md](menu-drawer-liquid.md) · [impact-map.md](impact-map.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · kế hoạch `docs/plans/header-layouts.md` · kế hoạch task `docs/tasks/header-layouts.md`

Snippet in menu ngang của header (PRD-04c) cho ba bố cục desktop có menu inline. Viết tay. Chỉ `sections/site-header.liquid` gọi nó. Snippet có `{% stylesheet %}` riêng (tầng 3) và in thẻ `<script src="header-nav.js" defer>` ngay sau markup. Trách nhiệm duy nhất: markup và CSS của menu ngang + dropdown. Hành vi mở/đóng nằm ở [header-nav-js.md](header-nav-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/header-layouts.md` mục 0.
- Không có generator. Không ai ghi đè file này.
- **Ba chỗ phải khớp nhau:** breakpoint `75em` ở CSS của snippet, `INLINE_NAV_QUERY = '(min-width: 75em)'` trong `assets/header-nav.js`, và `@media (min-width: 75em)` trong `{% stylesheet %}` của `sections/site-header.liquid`. Đổi một nơi mà quên hai nơi kia: không báo lỗi, chỉ ra sai hành vi (menu ẩn mà vẫn hover, hoặc nút Menu và menu ngang cùng hiện).
- Hai biến CSS đi vào từ section: `--stf-header-nav-justify`, `--stf-header-nav-panel-end` (mục 4.2). Section đặt, snippet đọc kèm giá trị dự phòng.

## 1. Giao diện công khai
Tham số `render` (khai trong `{% doc %}`):
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `menu` | linklist | có | không | Menu hiện ra. Section truyền `section.settings.menu` |
| `section_id` | string | có | không | Làm `name` của nhóm `<details>` duy nhất: `header-nav-<section_id>` |
| `open_on` | string | không | `hover` (`open_mode = open_on \| default: 'hover'`) | `hover` hoặc `click`, ghi vào `data-open-on` |

Gọi: `{%- render 'header-nav', menu: nav_menu, section_id: section.id, open_on: section.settings.dropdown_open_on -%}` (Grep: chỉ `sections/site-header.liquid`, hai chỗ nhưng loại trừ nhau, xem [site-header-liquid.md](site-header-liquid.md) mục 3.0). Đầu ra: một `<header-nav>` + một thẻ `<script defer>`.

## 2. Cấu trúc DOM
```
<header-nav.header-nav data-open-on="hover|click">
  <nav.header-nav__nav aria-label="Main menu">           // site_header.drawer.main_nav
    <ul.header-nav__list role="list">
      <li.header-nav__item>
        mục lá có url   → <a.header-nav__link [aria-current]>
        mục không url   → <span.header-nav__label>
        mục có con      → <details.header-nav__details name="header-nav-<section.id>">
                            <summary.header-nav__summary>Tên + svg chevron-down-small
                            <div.header-nav__panel>
                              <ul.header-nav__sublist>
                                <li><a.header-nav__sublink--parent [data-header-nav-parent-link]>View all {title}</a>   // chỉ khi mục cha có url
                                <li.header-nav__subitem> a.header-nav__sublink | span.header-nav__sublabel
                                  <ul.header-nav__sublist--nested> (cấp 3, thụt vào, không bay ngang)
```
| Lựa chọn | Vì sao (Biên bản mục 0 và 5) |
|---|---|
| `<details>`/`<summary>` cho mục có con | Chạy không cần JS (AC 4). JS chỉ ghi thuộc tính `open` |
| Không `role="menu"` | Biên bản mục 5; đây là điều hướng, không phải menu ứng dụng |
| `<nav aria-label>` | Landmark. Dùng lại khóa `site_header.drawer.main_nav`, không thêm khóa mới |
| `name` duy nhất theo `section.id` | Trình duyệt hỗ trợ tự đóng bảng khác; hai header không đóng nhầm nhau |
| Dòng đầu "View all" | Chế độ Hover: bấm tên mục không mở bảng mà đi tới trang mục cha, nên cần chỗ riêng cho link đó trong bảng |
| `aria-current="page"` | Theo `link.current` |

### 2.1 Mục không có link
Url rỗng hoặc `#` (`link_has_url = false`): mục lá in `<span.header-nav__label>`, không phải `<a>` (tránh link chết). Mục cha vẫn là `<details>`, nhưng không in dòng "View all" và `followParentLink` trong JS thấy không có `[data-header-nav-parent-link]` thì chỉ giữ bảng mở. Mục con/cháu không url in `<span.header-nav__sublabel>` màu `--stf-scheme-text-secondary`.
**Bẫy:** tên mục rỗng thì `summary` chỉ còn chevron, không có tên truy cập. Menu của Shopify không cho tên rỗng; chưa kiểm tra cách khác.

## 3. Bốn quyết định CSS
Bản ghi lý do nằm trong `{% comment %}` trên thẻ stylesheet của file (không chú thích trong stylesheet, CLAUDE.md §3).

### 3.1 Ẩn dưới 75em
**Vấn đề.** Dưới 1200 px menu ngang không đủ chỗ, và Biên bản chốt dùng nút Menu thay thế. **Giải pháp.** `.header-nav { display: none }`, `@media (min-width: 75em) { display: flex; align-self: stretch }`. `display: none` cũng gỡ link khỏi thứ tự Tab (AC 5). **Mất:** 48em–74.99em trông như bố cục Drawer; ai muốn menu ngang ở iPad ngang không có.

### 3.2 Panel neo phải khi là mục cuối từ mục thứ 5
**Vấn đề.** Panel rộng tới 320 px và đặt `inset-inline-start: 0` so với mục. Mục ở sát mép phải sẽ đẩy bảng ra ngoài màn hình. **Giải pháp.**
```css
.header-nav__item:nth-child(n + 5):last-child .header-nav__panel {
  inset-inline: var(--stf-header-nav-panel-end, auto 0);
}
```
Chỉ mục cuối và menu từ 5 mục trở lên mới đổi: `:nth-child(n + 5)` = mục thứ 5 trở đi, `:last-child` = cuối. Menu ngắn (≤ 4) mục cuối vẫn ở phía trái màn hình nên không cần. **Ngoại lệ `logo_center_inline`:** menu nằm đầu thanh (bên trái logo), mục cuối ở giữa màn hình, neo phải sẽ đẩy bảng sang trái ra ngoài. Section đặt `--stf-header-nav-panel-end: 0 auto` ở bố cục này (neo trái). **Mất:** ngưỡng "5" là con số tự chọn của người làm, chưa đo với menu thật dài; lý do chưa được ghi nhận, cần hỏi lead. **Bẫy:** `inset-inline` nhận hai giá trị (start end): `auto 0` = bỏ neo trái, neo phải.

### 3.3 `max-block-size` của panel
**Vấn đề.** Menu con dài hơn màn hình thì không cuộn tới được cuối. **Giải pháp.** `max-block-size: calc(100dvh - 2 * var(--stf-sh-height, var(--stf-size-80)))` cùng `overflow-y: auto; overscroll-behavior: contain`. Trừ hai lần chiều cao header: một cho chính header, một cho phần đệm phía trên (thanh thông báo hoặc section phía trên khi chưa cuộn). `--stf-sh-height` do JS của header ghi, **chỉ có khi sticky bật**, nên dự phòng 80 px (`--stf-size-80`), vì header 2 dòng hoặc có thanh thông báo cao hơn 56. **Mất:** hằng "2 lần" là suy ra từ lý do trong chú thích code, chưa đo trên mọi tổ hợp.

### 3.4 Canh giữa qua `--stf-header-nav-justify`
`.header-nav__list` đọc `justify-content: var(--stf-header-nav-justify, flex-start)`. Section đặt `center` chỉ ở `logo_left_center`. Dùng biến thay vì viết lại `.header-nav__list` ở section để mỗi file chỉ đụng luật của mình. Danh sách `flex-wrap: wrap` và cột lưới là `minmax(0, …)` nên nhiều mục thì xuống dòng, không tràn (AC 7).

### 3.5 Các luật còn lại (không phải quyết định)
| Luật | Lý do |
|---|---|
| `align-self: stretch` + `display:flex` chuỗi `__nav/__item/__details` | Mỗi mục cao bằng hàng thanh, `top: 100%` của panel chạm mép header, không có khe làm mất hover (WCAG 1.4.13) |
| Panel dùng `--stf-scheme-bg`, `--stf-scheme-text` | Không dùng chữ trắng của header trong suốt |
| `.header-nav__sublink:focus-visible` `outline-offset` âm | Vòng focus vẽ vào trong, vì hộp cuộn của panel sẽ cắt vòng ngoài |
| Chevron xoay 180° khi `[open]` | Chỉ `transform`, nằm trong `prefers-reduced-motion: no-preference` |
| Panel vào bằng `@keyframes header-nav-panel-in` | Chỉ `opacity`/`transform`, cũng trong `no-preference` |
| `font-size: var(--stf-fs-sm)` | Markup không dùng class preset chữ nên lặp cỡ `body-sm`; chữ theo `--stf-ff-menu`, `--stf-tt-menu` |
| `z-index: var(--stf-z-dropdown)` | Token có sẵn ở base.css |

Số đo CSS: +4.318 B min cho cả đợt PRD-04c (tính cả `site-header.liquid` và snippet; chưa tách riêng từng file). Trần chốt 4,5 KB.

## 4. Khả năng truy cập
| Hạng mục | Kết quả |
|---|---|
| axe | 0 vi phạm 36/36 ô (T07-A1, đóng và mở; xem `docs/tasks/header-layouts.md` Lịch sử) |
| Tab | Phần tử ẩn ở breakpoint (`display: none`) không nhận Tab |
| Vùng chạm | `min-height: var(--stf-size-44)` ở link/summary; hàng con `--stf-size-32` |
| NVDA/VoiceOver | Chưa kiểm (CHỜ NGƯỜI) |
| Theme editor | Chưa kiểm |

## 5. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Menu rỗng | Section không render snippet; về bố cục Drawer (xem [site-header-liquid.md](site-header-liquid.md)) |
| Mục không url | `<span>` thay `<a>` (mục 2.1) |
| Menu 3 cấp | Cấp 3 thụt vào dưới cấp 2. **Chưa kiểm menu 3 cấp thật** (mới dùng fixture mô phỏng). Code có chú thích nhận cả cấp 4 |
| Tên dài | `overflow-wrap: anywhere` ở panel; rộng tối đa 320 px |
| Menu nhiều mục | Danh sách xuống dòng, header cao hơn; ghi số CLS ở Task.06 (xem báo cáo, chưa tự điền) |

## 6. Phạm vi ảnh hưởng
Chỉ `sections/site-header.liquid` gọi. Dùng: `snippets/icon.liquid` (`chevron-down-small` → `assets/chevron-down-small.svg`; tên sai rơi về `arrow-right.svg`), khóa `site_header.drawer.main_nav`, `site_header.nav.view_all`. Chi tiết: [impact-map.md](impact-map.md).

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .`: 0 error (lead chạy).
2. Ở 1440, bố cục `logo_left_inline`: `.header-nav` có `display: flex`; ở 1199: `display: none`, 0 phần tử của nó nhận Tab.
3. Menu ≥ 5 mục: panel của mục cuối có `right: 0` so với mục (không tràn khung nhìn) ở `logo_left_inline`; ở `logo_center_inline` neo trái.
4. Menu dài: mở panel ở 1440×600, panel cuộn bên trong, `max-block-size` ≤ `100dvh − 2 × cao header`.
5. Mục url `#`: không có dòng "View all"; mục lá là `span`.
6. `node tools/qa/header-nav-behavior.cjs chromium hover` rồi `click`, `keyboard`, `close`: mọi dòng PASS (xem [header-nav-js.md](header-nav-js.md) mục 6).
7. Đo CSS: `node tools/qa/minify-stylesheet.cjs snippets/header-nav.liquid` (số của riêng snippet chưa đo).

Cập nhật tài liệu này khi: đổi breakpoint 75em, đổi class `header-nav__*` hoặc `data-header-nav-parent-link`, đổi tham số `render`, hoặc section đổi hai biến `--stf-header-nav-*`.

## Giới hạn đã biết
- Ngưỡng "mục thứ 5" là ước lượng của lead, không phải số đo: menu ≤ 4 mục thường kết thúc xa mép phải ở 1200 px. Menu rất dài (xuống dòng) vẫn có thể có mục giữa nằm sát mép phải.
- Menu 3 cấp thật chưa được kiểm; số CLS khi menu xuống 2 dòng nằm ở Task.06.
- Snippet làm hai việc nhỏ cùng lúc (markup + nạp script). Chấp nhận theo kế hoạch §6b, ghi lại để reviewer biết.
