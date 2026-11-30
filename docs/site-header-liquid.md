# site-header.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/site-header.liquid`
Liên quan: [site-header-js.md](site-header-js.md) · [header-group-json.md](header-group-json.md) · [theme-liquid.md](theme-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) (FR-SH-1..3) · spec `docs/specs/site-header.md` · kế hoạch `docs/plans/site-header.md` · báo cáo `docs/reports/site-header.md`

Section header khung (PRD-04): nút "Menu", logo, ba icon (account, search, cart). Viết tay, không sinh bằng script. Nằm trong header group, ngay sau thanh thông báo ([header-group-json.md](header-group-json.md)). Tự có `{% stylesheet %}` (tầng 4) và `{% style %}` (tầng 5); JS nằm ở [site-header-js.md](site-header-js.md). Menu thật (PRD-05) và bộ chọn quốc gia/ngôn ngữ (PRD-06) **chưa có**: section chỉ chừa chỗ.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (`sections/site-header.liquid`) + custom element `site-header` (JS riêng) |
| Nơi dùng | `sections/header-group.json` (mọi trang) |
| Mã PRD | PRD-04 |
| JS | Có, `assets/site-header.js`, chỉ nạp khi bật `sticky` |
| Ngân sách | CSS stylesheet ≤ 3,2 KB min (trần chốt 2026-11-30; đo T04 = 3.199 B) · JS 1.581 B min (xem JS doc) · DOM ≤ 40 node · CLS 0 |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt mục 0 của `docs/plans/site-header.md` (nhiều dòng ngày 2026-11-30).
- Không có generator ghi đè. Header group là file editor có thể ghi đè (xem [header-group-json.md](header-group-json.md)), còn file section này thì không.
- **Ba giá trị mặc định lặp ở hai nơi** (schema và `{% style %}`/`{% stylesheet %}`): 85, 70, 16 (px) và `#ffffff`. Đổi default trong schema mà quên đổi `{% style %}` (so sánh `!= 85`…) và fallback CSS (`5.3125rem`, `4.375rem`) thì kết quả sai mà không báo lỗi (mục 4.3).
- Chú thích `MOVE→base.css FR-SH-1` và `FR-SH-2` trong stylesheet: luật tạm chờ chủ dự án đưa vào `base.css`. Khi FR được áp thì sửa file này theo, đừng giữ hai bản.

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
**Ưu.** Trạng thái đầu trang đúng ngay khi vẽ, không cần JS (JS chỉ đổi sang đặc khi cuộn). **Nhược.** Phụ thuộc `:has()`; section đầu trang phải tự đặt `data-transparent-header-ready` (hiện chỉ fixture `sections/qa-transparent-ready.liquid`; slideshow thật là PRD-11, chưa có). **Header không sticky** thì JS không nạp, `--stf-sh-height` không có: lề âm rơi về fallback `var(--stf-size-56)`, đúng vì chiều cao hàng luôn 56 px (logo bị `max-height: var(--stf-size-44)`).
**Cách khác.** Chỉ có trong Biên bản: logo ảnh `max-height` + `object-fit: contain` để header luôn 3.5rem (lead, 2026-11-30). Phương án khác chưa được ghi nhận.

### 1.3 Lớp phủ tương phản (gradient scrim)
**Vấn đề.** Chữ trắng trên ảnh sáng mất tương phản.
**Giải pháp.** Setting `transparent_overlay` (0–100, bước 10) vẽ gradient từ `--stf-color-scrim` mờ dần xuống trong suốt, đặt trên `.site-header__bar` (không pseudo-element, không tạo stacking context). Mặc định 0 = không vẽ.
**Số đo.** Trên nền mẫu `#B29888`, mức tối thiểu để chữ trắng ≥ 4,5:1 là **80% = 4,77:1** (T04-A1; lớp phủ 40% chỉ 3,61:1 vì gradient mờ dần nhân với alpha 0,7 của scrim). Mức này ghi trong `info` của setting.
**Nhược.** Mặc định 0 nên merchant phải tự bật; chữ trắng trên ảnh sáng KHÔNG đạt nếu để 0. Người dùng đã chọn giữ gradient mờ dần (phương án B, 2026-11-30) thay vì scrim phẳng.

## 2. Schema
### 2.1 Setting
Cột "Hiệu lực": **Ngay** = đã có CSS/markup đọc.
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `sticky` | Header dính đầu trang | checkbox, **true** | Thuộc tính `data-sticky`; `position: sticky`; nạp `site-header.js`; `scroll-padding-top` trên `:root` | Ngay |
| `hide_on_scroll` | Ẩn khi cuộn xuống | checkbox, **true** | Thuộc tính `data-hide-on-scroll`; **chỉ có tác dụng khi `sticky` bật** (JS không nạp nếu tắt sticky) | Ngay (khi sticky) |
| `mobile_layout` | Bố cục mobile | select, một giá trị `logo_left`, **`logo_left`** | Chưa nơi nào đọc (`section.settings.mobile_layout` không xuất hiện ngoài schema) | **Chưa nối, có chủ đích** (giữ chỗ: PRD sau mở rộng thêm lựa chọn) |
| `desktop_layout` | Bố cục desktop | select, một giá trị `drawer`, **`drawer`** | Như trên | **Chưa nối, có chủ đích** |
| `color_scheme` | Color scheme của header | color_scheme, **`scheme-1`** | Class `color-<id>` ở `<site-header>` | Ngay |
| `logo` | Ảnh logo | image_picker, rỗng | `image_tag`; rỗng thì hiện tên cửa hàng (chữ, cắt 40 ký tự) | Ngay |
| `logo_width` | Rộng logo desktop | range 40–200, bước 5, px, **85** | `--stf-sh-logo-width` (≥ 768px), `width`/`height`/`widths`/`sizes` của ảnh | Ngay |
| `logo_width_mobile` | Rộng logo mobile | range 40–150, bước 5, px, **70** | `--stf-sh-logo-width-mobile`, `sizes` | Ngay |
| `icon_size` | Cỡ icon | range 12–24, bước 2, px, **16** | `--stf-sh-icon-size` → `--stf-icon-size` trên `.site-header__bar` | Ngay |
| `transparent_text` | Màu chữ/icon khi trong suốt | color, **`#ffffff`** | `--stf-sh-transparent-text` | Ngay (khi trong suốt) |
| `transparent_logo` | Logo riêng khi trong suốt | image_picker, rỗng | Ảnh thứ hai (`lazy`, `alt=""`), chỉ hiện khi trong suốt; chỉ render khi đã có `logo` | Ngay (khi trong suốt) |
| `transparent_overlay` | Độ đậm lớp phủ | range 0–100, bước 10, %, **0** | `--stf-sh-overlay` (số 0–100) | Ngay (khi trong suốt) |
Còn có `header` và `paragraph` trong schema (nhãn nhóm "Logo", "Icons", "Transparent header" và đoạn hướng dẫn). Mọi `range` có ≥ 3 bước (CLAUDE.md mục 13). Preset: một preset tên `t:site_header.name`. Chuỗi `t:` nằm ở [en-default-schema-json.md](en-default-schema-json.md).
**Bẫy.** `mobile_layout` và `desktop_layout` mỗi cái chỉ có một lựa chọn: merchant thấy ô chọn nhưng không đổi được gì. Có ghi trong `info` ("More layouts will be available in a later update."). Đây là quyết định theo kế hoạch ("một option, PRD sau mở rộng"): giữ sẵn id setting để khi PRD sau thêm lựa chọn, merchant không mất giá trị đã lưu. Không phải lỗi.

## 3. Cấu trúc HTML
```
<site-header.site-header.color-X [data-sticky] [data-hide-on-scroll]>
  <header.site-header__bar>                 // landmark banner
    <button.site-header__menu.body-sm [data-site-header-menu]>Menu
    <a.site-header__logo href="/">
      <img.site-header__logo-image>  (+ img--transparent nếu có)  |  <span.site-header__logo-text>
    <div.site-header__icons>
      <a.site-header__icon aria-label=Account> icon
      <a.site-header__icon aria-label=Search>  icon
      <a.site-header__icon.site-header__cart>  icon + .visually-hidden "Cart"
        <span.site-header__cart-count.body-2xs [data-cart-count] [hidden]>
          <span aria-hidden>N</span> <span.visually-hidden>"N items"</span>
<script src=site-header.js defer>  (chỉ khi sticky)
```
| Thẻ | Vì sao |
|---|---|
| `<header>` | Landmark banner; không có `h1` (Biên bản: trang chủ có `h1` là việc của PRD-11) |
| `<button type="button">` "Menu" | Là hành động, chưa mở gì; `data-site-header-menu` là hook để PRD-05 gắn menu |
| `<a href="{{ routes.root_url }}">` cho logo | Điều hướng. Ảnh có `alt: shop.name`; ảnh logo trong suốt `alt=""` vì trang trí |
| Link cart **không** `aria-label` | Tên truy cập = chữ ẩn "Cart" + số trong bong bóng, để số đọc được (Biên bản 2026-11-30). Giỏ 2 món đọc "Cart 2 items" (đã đo, không đọc lặp số nhờ `aria-hidden` ở số hiển thị) |
| `loading="eager"` cho logo | Logo trên màn hình đầu; không `fetchpriority`, không preload (hạn chế resource hint ≤ 2) |
**Hợp đồng PRD-07 (code-reviewer T01 #4).** `[data-cart-count]` bọc số hiển thị (`aria-hidden`) và chữ ẩn "N items". JS cập nhật giỏ (PRD-07) phải đổi CẢ HAI, hoặc render lại section.
**Chỗ chừa.** Comment trong markup: PRD-06 đặt bộ chọn quốc gia/ngôn ngữ trước các icon.

## 4. CSS
### 4.1 Nhà của từng quy tắc
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 (tạm ở 4, `MOVE→base.css FR-SH-1`) | `.shopify-section:has(> site-header)` có `position: relative; z-index: var(--stf-z-header, 100)` | `{% stylesheet %}` |
| 1 (tạm ở 4, `MOVE→base.css FR-SH-2`) | `.skip-link` (fixed, `translateY(-100%)`, hiện khi `:focus-visible`), z-index `var(--stf-z-skip, 400)` | `{% stylesheet %}` |
| 4 | Hàng, logo, icon, sticky, ẩn, trong suốt, bong bóng, hover, `scroll-padding-top` | `{% stylesheet %}` |
| 5 | `--stf-sh-*` khi khác mặc định | `{% style %}` neo `#shopify-section-{{ section.id }}` |
`--stf-z-header` và `--stf-z-skip` **chưa được định nghĩa** ở file nào (Grep): luôn dùng giá trị dự phòng 100 và 400 cho tới khi FR-SH-1 được áp.

### 4.2 Biến `--stf-sh-*` và hợp đồng chiều cao
| Biến | Ai ghi | Ai đọc | Mặc định khi vắng |
|---|---|---|---|
| `--stf-sh-logo-width` | `{% style %}` (`logo_width / 16.0` rem) | `.site-header__logo-image` ≥ 48em | `5.3125rem` (85px) |
| `--stf-sh-logo-width-mobile` | `{% style %}` | `.site-header__logo-image` | `4.375rem` (70px) |
| `--stf-sh-icon-size` | `{% style %}` | `.site-header__bar` → `--stf-icon-size` | `var(--stf-size-16)` |
| `--stf-sh-transparent-text` | `{% style %}` (`color_to_hex`) | khi trong suốt, gán vào `--stf-scheme-text` | `var(--stf-color-on-media)` |
| `--stf-sh-overlay` | `{% style %}` (0–100) | gradient scrim (`calc(var(--stf-sh-overlay, 0) * 1%)`) | `0` |
| `--stf-sh-height` | **JS**, trên `<html>` (`style.setProperty`) | lề âm của wrapper khi trong suốt | `var(--stf-size-56)` |
**Hợp đồng `--stf-sh-height`.** Biến này do JS ghi vào `document.documentElement` và gỡ khi `<site-header>` bị gỡ. JS chỉ nạp khi `sticky` bật, nên CSS luôn đọc kèm giá trị dự phòng 56 px. Người dùng khác (PRD-05 mega menu…) muốn đọc chiều cao header cũng phải kèm giá trị dự phòng. Ai đọc hiện nay: chỉ chính file này (Grep).
**`scroll-padding-top` dùng hằng.** `:root:has(site-header[data-sticky])` dùng cố định `var(--stf-size-56)`, không dùng `--stf-sh-height`. Lý do (người dùng "ok" mặc định, Biên bản 2026-11-30 C2): `--stf-sh-height` do JS đặt trên `html` và JS chỉ nạp khi sticky; hằng luôn đúng vì header cố định 3.5rem. Luật này sẽ rời section cùng FR-SH-1/2.

### 4.3 Bẫy
- **`<style>` anh em.** `{% style %}` in một `<style>` sau `<site-header>`; đừng dùng `:nth-child` để đếm.
- **Mặc định lặp.** `{% style %}` so sánh `!= 85`, `!= 70`, `!= 16`, `!= '#ffffff'`, `!= 0` để chỉ in khi khác mặc định (CLAUDE.md mục 3). Đổi default schema là phải đổi các số này và fallback trong stylesheet.
- **`.site-header__menu` chỉ đổi `font-family`** theo `--stf-ff-menu`. FR-SH-3 (đề xuất biến `--stf-fw-menu`, `--stf-tt-menu`, `--stf-ls-menu`) là ĐỀ XUẤT để chủ dự án thêm ba biến này; section sẽ đọc chúng khi FR được áp. **Không phải lệch:** code chỉ đọc `--stf-ff-menu` theo quyết định câu mở 7 của `docs/tasks/site-header.md`. Hiện chữ Menu dùng weight/uppercase/letter-spacing của class `body-sm`.
- **Màu liên kết.** `.site-header__logo` và `.site-header__icon` ghi đè màu `a` (accent) của base.css bằng `--stf-scheme-text`; ở trạng thái trong suốt biến này được gán lại nên logo chữ và icon đổi màu theo.
- **`forced-colors`.** Khối trong suốt bọc trong `@media (forced-colors: none)`: màu hệ thống thắng, scrim và đổi logo bị tắt.
- **Reduced motion.** Chỉ khi `prefers-reduced-motion: no-preference` mới có `transition: transform`. Trượt ẩn dùng `transform: translateY(-100%)` trên wrapper (chỉ compositor).

## 5. JavaScript
Xem [site-header-js.md](site-header-js.md). Section chỉ in `<script src defer>` khi `sticky` bật.

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| axe (header group) tại `/` và fixture × 1440/375 | 0 vi phạm | T07-A1, `docs/reports/site-header.md` |
| Thứ tự Tab | skip link → Menu → logo → Account → Search → Cart → main | T07-A1 |
| Vùng chạm | Menu/icon ≥ 44×44 (`min-width/min-height: var(--stf-size-44)`) | code |
| Tương phản nền đặc | chữ ≥ 4,5 / icon, focus ≥ 3 | T02-A1 (con số riêng: xem `docs/reports/`; chưa trích lại ở đây) |
| Tương phản trong suốt | 80% lớp phủ = 4,77:1 trên `#B29888` | T04-A1 |
| Không ẩn khi focus trong header | `focusin` bỏ `data-hidden`; không ẩn khi `:focus-within` (WCAG 2.4.11) | T03-A1 |
| Reflow 320, chuỗi 1,5× | `scrollWidth = 320`, hàng 56 px, Menu/skip link không cắt | T05-A1 |
| NVDA, VoiceOver | **CHỜ NGƯỜI** (T07-A2). Kịch bản ở `docs/reports/site-header.md` | |
Ngoài theme: banner cookie Shopify chiếm 4 lần Tab đầu trên storefront; thanh preview gây lỗi axe (không có trên storefront thật).

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo | Điều kiện |
|---|---|---|---|
| CSS stylesheet | ≤ 3,2 KB min | 3.199 B (T04) | Đo min, sau T04; T05 chỉ đổi chuỗi |
| JS | ≤ 1,7 KB min | 1.581 B | xem JS doc |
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
- `layout/theme.liquid`: skip link và `id="MainContent"` ([theme-liquid.md](theme-liquid.md)). **Class `skip-link` được định nghĩa trong file này**: gỡ header (hoặc xóa section khỏi group) là skip link mất style (hiện chữ lộ ra), cho tới khi FR-SH-2 vào `base.css`.
- `sections/header-group.json`: thêm `site-header` sau `announcement-bar`.
- Locale: khóa `site_header.*` và `accessibility.skip_to_content`.
- `snippets/icon.liquid` + `assets/account.svg`, `search.svg`, `cart.svg`.
- Phụ thuộc: chiều cao thanh thông báo (ngưỡng ẩn tính cả các section phía trên trong group); khóa cuộn `html` của overlay-dialog; `scroll-padding-top` trên `:root`.
Chi tiết ở [impact-map.md](impact-map.md).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error. Cảnh báo `ValidScopedCSSClass` cho `skip-link` ở `layout/theme.liquid` là đã biết (chờ FR-SH-1/2).
2. Upload theme dev: `sections/site-header.liquid` HTTP 200/302; log không có "Failed" (nhất là `header-group.json` sau khi đổi nhánh; xem [header-group-json.md](header-group-json.md) mục 3).
3. `/` ở 1440: `.site-header__bar` cao 56 px; icon 44×44; có đúng 1 `<header>` trong `<site-header>`.
4. Mặc định: `<style>` của section KHÔNG được in (mọi setting bằng default). Đổi `logo_width` thành 100 → có `--stf-sh-logo-width: 6.25rem`.
5. Tắt sticky: không có request `site-header.js`; `getComputedStyle(wrapper).position` = `relative`.
6. Bật sticky + hide: cuộn xuống quá chiều cao (header + section phía trên) → wrapper `translateY(-100%)`; cuộn lên → hiện; Tab vào Menu khi đang ẩn → hiện.
7. Fixture có `data-transparent-header-ready`: đầu trang nền trong suốt, `margin-bottom` wrapper = `-56px`; cuộn qua → `data-solid`, nền đặc.
8. Tab đầu tiên là "Skip to content", Enter đưa focus vào `#MainContent`.
9. Giỏ có 2 món: tên link cart "Cart 2 items", không đọc lặp số.
10. CLS = 0 (chặn font) ở 1440 và 375.

Cập nhật tài liệu này khi: đổi setting hoặc default, thêm block (PRD-05), thêm bộ chọn ngôn ngữ (PRD-06), FR-SH-1/2/3 được áp (xóa các luật `MOVE→`), PRD-07 đổi `data-cart-count`, hoặc `base.css` định nghĩa `--stf-z-header`/`--stf-z-skip`.

## Câu hỏi mở
Đã được người dùng trả lời (Biên bản 2026-11-30 C2): hằng 56px của `scroll-padding-top`, bỏ sentinel, `mobile_layout`/`desktop_layout` một option, FR-SH-3 (không lệch). FR-SH-1/2 giữ chế độ ĐỀ XUẤT, chủ dự án tự áp, lead nhắc trước PRD-05; trong lúc chờ: cảnh báo `ValidScopedCSSClass` (`layout/theme.liquid`, `skip-link`) vẫn còn, và skip link mất style nếu gỡ header. Còn mở: 13 câu thiết kế của spec §12 (mặc định tạm đang dùng), giá trị `max-height` logo 44px (cần designer xác nhận), số đo bù ở mốc template (mục 7).
