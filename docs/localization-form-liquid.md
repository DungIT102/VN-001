# localization-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/localization-form.liquid`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [menu-drawer-liquid.md](menu-drawer-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/localization.md` và `docs/plans/localization-dropdown.md` (PRD-06b) · spec `docs/specs/localization.md` · task `docs/tasks/localization.md` · báo cáo `docs/reports/localization.md`

Snippet này vẽ bộ chọn quốc gia/vùng, tiền tệ và ngôn ngữ (Shopify Markets, PRD-06, PRD-06b). Nó chia làm hai phần gọi riêng: `part: 'toggle'` là nút mở (ở header desktop, chân drawer, footer), `part: 'dialog'` là MỘT `<dialog>` chứa form `localization` của Shopify. **Từ 48em hộp thoại là dropdown neo dưới nút; dưới 48em là drawer bên phải** (PRD-06b). Viết tay, tầng 3 CSS. Nơi gọi: `site-header.liquid` (×2), `site-footer.liquid` (×2), `menu-drawer.liquid` (×1). Nút mở là Invoker Command, hộp thoại do `overlay-dialog` lo. **JS riêng: chỉ khi dialog có ô tìm (từ 8 lựa chọn)**: `assets/localization-search.js`, xem [localization-search-js.md](localization-search-js.md). Các câu "0 JS" và "drawer" bên dưới là bản PRD-06; mục 1.5–1.11 là trạng thái hiện tại.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet (không phải block/section) |
| Nơi dùng | `site-header.liquid` (toggle header + dialog), `menu-drawer.liquid` (toggle chân drawer), `site-footer.liquid` (toggle `location: 'footer'` + dialog; PRD-12b, xem mục 3.1) |
| Mã PRD | PRD-06, PRD-12b, PRD-06b |
| JS | Mở/đóng/focus: `assets/overlay-dialog.js` (mọi trang). Ô tìm: `assets/localization-search.js` (chỉ khi có ô tìm; 613 B gzip) |
| Ngân sách | CSS ≤ **4.700 B min** (người dùng chốt 2026-12-17; trước đó 2,8 KB) · DOM ≤ 12 + 6 × số nước (chưa đo lại sau PRD-06b) · CLS 0 |
| Đo thật | CSS **2.746 → 4.676 B min** (PRD-06b) · CLS 0 · axe 0 · hộp rộng 360 px, cách nút 8 px · 1 request JS không chặn render |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/localization.md` mục 0.
- Không có generator. Một `{% style %}` duy nhất, chỉ khai `--stf-localization-anchor` (mục 1.6).
- **Hợp đồng với `overlay-dialog`:** id dialog là `'Localization-' | append: section_id`; nút mở có `commandfor` đúng giá trị đó. Sai một ký tự thì nút không mở gì và không báo lỗi.
- **Phụ thuộc ngầm:** luật `.localization-form__trigger--drawer` dùng `margin-block-end: calc(-1 * var(--stf-space-16))` để triệt padding đáy body của drawer; số 16 là giá trị ĐẦU của `--stf-od-pad` trong `overlay-dialog`. Đổi padding đó thì chân drawer lệch mà không báo lỗi. `menu-drawer.liquid` cũng ghi đè order/flex cho `.menu-drawer__content` theo class `.localization-form__trigger--drawer` ([menu-drawer-liquid.md](menu-drawer-liquid.md) mục 4.8).

## 1. Quyết định kiến trúc
### 1.1 Phương án A: snippet + form `localization` + `overlay-dialog`, 0 JS
- **Vấn đề.** Cần đổi quốc gia/tiền tệ/ngôn ngữ theo Markets (không cứng "VND ₫"), ở header và drawer.
- **Giải pháp.** Nút mở `overlay-dialog`; trong dialog, mỗi dòng là một `<button type="submit">` của form `localization` (`name="country_code"` hoặc `language_code`). Người dùng chốt 2026-12-01 ("Chốt đề xuất").
- **Ưu.** 0 JS; dùng lại dialog đã có (Tab, Esc, trả focus); cờ và mã tiền tệ hiện được trong từng dòng.
- **Nhược.** Danh sách dài (29 nước ở store dev) là DOM 6 nút/nước: +179 node. (Ô tìm đã thêm ở PRD-06b, mục 1.7.)
- **Cách khác đã loại (Biên bản PRD-06).** (B) popover thả xuống: cần CSS anchor positioning chưa đủ hỗ trợ, danh sách dài khó dùng, chồng lên dialog drawer. (C) `<select>` tự submit: cần JS, không hiện cờ. **Lịch sử:** PRD-06b rồi dùng chính anchor positioning cho dropdown, kèm giao diện dự phòng (mục 1.5); lý do đổi hướng nằm ở `docs/plans/localization-dropdown.md` §0.

### 1.2 Một form + một dialog mỗi trang, hai nút mở (đổi §5 ngày 2026-12-01)
- **Vấn đề.** Hai form (header, drawer) nhân đôi danh sách trong DOM, và dialog đặt trong `<site-header>` hay drawer thừa hưởng CSS cha (chữ trắng header trong suốt, luật drawer Sidebar/Below).
- **Giải pháp.** `part: 'dialog'` render một lần trong `site-header.liquid`, NGOÀI `<site-header>` và ngoài dialog drawer. Hai `part: 'toggle'` (`location: 'header'` và `'drawer'`) cùng trỏ `commandfor` vào dialog đó. Form dùng `id: 'LocalizationForm-' | append: section_id` (không dùng id mặc định `localization_form`); không thêm `return_to` (form tag tự in).
- **Ưu.** DOM danh sách 1 lần; 0 id trùng; không dính CSS cha.
- **Nhược.** Toggle và dialog cách nhau trong tệp gọi: truyền cùng 4 cờ cho cả hai lời gọi, lệch cờ là hai nơi hiển thị khác nhau.
- **Cách khác.** Form riêng mỗi vị trí (id theo `location`, ý ban đầu §5): loại vì trùng DOM và dính CSS cha.

### 1.3 `always_visible`: header không có drawer vẫn có bộ chọn trên mobile
- **Vấn đề.** Nút header ẩn dưới 48em (mobile dùng chân drawer). Khi cả ba menu rỗng (`has_drawer` false) không có drawer, mobile không mở được bộ chọn.
- **Giải pháp.** `site-header.liquid` tính `localization_always_visible` (true khi không có drawer) và truyền `always_visible`; snippet thêm class `localization-form__trigger--always` (`display: flex` ở mọi độ rộng). Người dùng "ok" 2026-12-02 (T04 vòng sửa c).
- **Cách khác đã loại.** `:has()` dò `.site-header__menu` từ snippet: ghép snippet với class của site-header.

### 1.4 Gạch chân dày cho mục đang chọn
Mục `aria-current="true"` gạch chân dày (`--stf-border-bold`), hover gạch mảnh: hai trạng thái khác nhau bằng hình dạng chứ không bằng màu (WCAG 1.4.1, cả forced-colors). Trần CSS vì thế nâng từ 2,6 lên 2,8 KB (Biên bản 2026-12-02).

### 1.5 PRD-06b: dropdown neo từ 48em, drawer dưới 48em, cùng một `<dialog>`
- **Vấn đề.** Trên desktop, drawer bên phải che cả trang chỉ để chọn nước.
- **Giải pháp.** Cùng một `<dialog>` (một cho mọi nút). `@media (min-width: 48em)` + `@supports (position-area: block-end) and (position-try-fallbacks: flip-block)`: `.overlay-dialog.localization-dialog` đặt `position-anchor`, `position-area: block-end span-inline-start` (hộp dưới nút, mép phải thẳng hàng), `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`, `width: var(--stf-size-360)`, `margin: var(--stf-size-8) 0` (khoảng cách nút-hộp), viền mảnh, bóng `--stf-shadow-lg`, `::backdrop` không mờ (backdrop vẫn nhận click nên bấm ra ngoài vẫn đóng).
- **Giao diện dự phòng.** Trình duyệt không hiểu `position-area` thì cả khối nằm trong `@supports` bị bỏ, dialog giữ dạng drawer phải kể cả từ 48em (nút header vẫn mở drawer). **Chỉ đọc code, CHƯA kiểm trên trình duyệt thiếu anchor positioning.**
- **Ưu.** Không JS để định vị; nút và hộp liên kết bằng tên neo.
- **Nhược.** Phụ thuộc hỗ trợ trình duyệt (có dự phòng); CSS tăng 2.746 → 4.676 B (trần 4.700).
- **Mất (chấp nhận).** Trang khóa cuộn khi dropdown mở, vì vẫn là `<dialog>` modal.
- **Cách khác đã loại.** Popover riêng cho header: danh sách in hai lần ở mọi trang (~170 node với 29 nước) (`docs/plans/localization-dropdown.md` §0).

### 1.6 `anchor-name` trùng giữa nút header, nút footer và nút trong menu
- **Vấn đề.** Dialog chỉ có một `position-anchor`, nhưng có nhiều nút mở nó.
- **Giải pháp.** Mọi `.localization-form__toggle` dùng chung `anchor-name: var(--stf-localization-anchor)`; snippet (part dialog) đặt `--stf-localization-anchor: --localization-<section_id>` trên `#shopify-section-<id>` bằng `{% style %}`. Trình duyệt lấy phần tử SAU CÙNG trong DOM có hộp: menu mở thì nút trong drawer (sau trong DOM), menu đóng thì nút header (nút drawer `display: none`/không có hộp).
- **Đặt trên nút, không trên wrapper**: wrapper header chứa cả vạch ngăn, sẽ lệch mép phải.
- **Bẫy.** Phụ thuộc thứ tự DOM; đổi thứ tự thì hộp neo nhầm nút. Hai section dùng id khác nhau nên tên neo khác nhau (header và footer không đè nhau). **CHƯA kiểm nút Menu mobile và đổi quốc gia trên WebKit.**

### 1.7 Ô tìm từ 8 lựa chọn; chiều cao cố định
- **Giải pháp.** `search_threshold = 8` (chủ dự án quyết), `choice_count` = số nước (nếu bật) + số ngôn ngữ (nếu > 1 và bật). Từ 8 thì thêm class `localization-dialog--search`, ô tìm trong `<localization-search>` (xem [localization-search-js.md](localization-search-js.md)). Ô tìm `position: sticky` trong vùng cuộn; `scroll-padding-block-start` = 44 + 2×8 để dòng đang focus không nằm dưới ô (WCAG 2.4.11); body `padding-block-start: 0`.
- **Chiều cao cố định khi có ô tìm** (`height: var(--stf-localization-max)`): lọc ra ít dòng thì hộp không co lại. Không có ô tìm thì hộp theo nội dung đến `max-height`. `--stf-localization-max` = `min(var(--stf-size-480), 50dvh - var(--stf-size-32))`. Dùng đơn vị tuyệt đối thay vì %: % ở đây tính theo vùng neo (nút rộng 46 px), và một hộp luôn "vừa" thì không bao giờ lật.
- **Nhược.** Danh sách ngắn trong hộp cao để trống. Đây là đánh đổi chọn để hộp không nhảy.

### 1.8 Ghi đè hai class lên `overlay-dialog`
`.overlay-dialog.localization-dialog` (2 class) thắng `.overlay-dialog--drawer-end` (height 100%, max-height none, margin-left auto, width) mà không cần `!important`; thứ tự bundle không được đảm bảo (CLAUDE.md §3). Cũng đặt `--stf-od-from: none` (chỉ hiện bằng opacity vì chưa biết hướng lật) và `--stf-od-pad: var(--stf-space-12) var(--stf-space-16)` (nhỏ gọn). Tiêu đề dùng cỡ heading-sm vì không thêm được class vào snippet chung. **Phụ thuộc ngầm:** đổi class/biến `--drawer-end`, `__body`, `__title`, `--stf-od-*` của `overlay-dialog` có thể làm gãy dropdown (xem [impact-map.md](impact-map.md)).

### 1.9 Bỏ ký hiệu tiền
Chỉ còn mã 3 chữ ("VND"): khóa `currency` = `{{ code }}`, `toggle_label` bỏ `symbol`. Chủ dự án yêu cầu khi test tay ngày 2026-12-17 và chỉ áp dụng trong bộ chọn: giá sản phẩm vẫn theo cài đặt cửa hàng. Mọi chỗ cũ nói "VND ₫" trong tài liệu này là lịch sử.

### 1.10 Vùng `role="status"` không được `display: none`
`.localization-form__status` rỗng vẫn có hộp (cao 0), chỉ thêm margin và màu khi `:not(:empty)`. Vùng live bị `display: none` thì trình đọc màn hình không theo dõi thay đổi. Cỡ chữ từ class `body-sm`.

### 1.11 Vòng focus offset âm
`.localization-form__option:focus-visible { outline-offset: calc(-1 * var(--stf-border-bold)) }`: vùng cuộn có `overflow` cắt vòng ngoài 2px+offset ở dòng sát mép trên/dưới (WCAG 2.4.7). `padding-inline` 4px của dòng giữ vòng khỏi cờ và mã tiền.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `part` | string | Có | — | `'toggle'` hoặc `'dialog'`; giá trị khác thì không in gì |
| `section_id` | string | Có | — | Sinh id `Localization-<id>`, `LocalizationForm-<id>` |
| `location` | string | Không | `'header'` | Chỉ cho toggle: `'header'` (in thêm vạch ngăn), `'drawer'` hoặc `'footer'` (PRD-12b); giá trị lạ về `'header'`. `drawer` và `footer` nạp cờ `loading="lazy"`, `header` là `eager` |
| `always_visible` | boolean | Không | false | Chỉ toggle + `location` header: thêm `--always` |
| `show_country_selector` | boolean | Không | falsy | Bật nhánh nước |
| `show_country_name` | boolean | Không | falsy | Hiện tên nước trong toggle |
| `show_country_flag` | boolean | Không | falsy | Hiện cờ (toggle và danh sách) |
| `show_language_selector` | boolean | Không | falsy | Bật nhánh ngôn ngữ |

**Đầu ra rỗng.** `has_countries` = bật selector VÀ `localization.available_countries.size > 1`; `has_languages` tương tự. Cả hai false thì in 0 node (không nút, không vạch, không dialog). Chỉ ngôn ngữ (không có nước) thì toggle hiện tên ngôn ngữ (`endonym_name`) và tên truy cập dùng `toggle_label_language`.

## 3. Nơi gọi (Grep `render 'localization-form'`)
| Nơi | Lời gọi |
|---|---|
| `sections/site-header.liquid` | `part: 'toggle', location: 'header', always_visible` (trong `.site-header__icons`) và `part: 'dialog'` (sau drawer, ngoài `<site-header>`) |
| `snippets/menu-drawer.liquid` | `part: 'toggle', location: 'drawer'` (cuối `<menu-drawer>`, sau nav account) |
| Tổng (Grep 2026-12-17) | 5 lời gọi: site-header ×2, site-footer ×2, menu-drawer ×1 |
| `sections/site-footer.liquid` (PRD-12b, Grep 2026-12-07) | `part: 'toggle', location: 'footer', section_id: section.id, show_country_selector, show_country_name, show_country_flag, show_language_selector` (trong `capture sf_toggle`, hàng dưới) và `part: 'dialog'` (một lần, chỉ khi `sf_toggle != blank`). Không truyền `always_visible` |

### 3.1 PRD-12b: `location: 'footer'` (thêm 2026-12-07)
**Vấn đề.** Footer cần bộ chọn quốc gia/ngôn ngữ giống header nhưng không có vạch ngăn, luôn hiện ở mọi khổ, và nằm ở cuối trang (cờ không phải ứng viên LCP).
**Giải pháp** (Biên bản `docs/plans/site-footer.md`: "thêm `location: 'footer'`"). Diff duy nhất của snippet (6 dòng): `toggle_location` nhận thêm `'footer'`; `flag_loading = 'lazy'` khi `drawer` hoặc `footer`; doc-comment cập nhật. Toggle in class `localization-form__trigger localization-form__trigger--footer`. **Snippet không có CSS riêng cho `--footer`**: bố cục (cột trái span 2 hàng từ 48em) do `{% stylesheet %}` của `site-footer` đặt: `.localization-form__trigger--footer { grid-area: 1 / 1 / span 2 }`.
**Ưu.** CSS snippet không đổi (2746 B min, đo T06-P1: 0 thay đổi). Một dialog và một form dùng lại. **Nhược.** Phụ thuộc ngầm hai chiều: đổi tên class `--footer` ở snippet mà quên footer thì hàng dưới mất vị trí, không báo lỗi. Bộ chọn đắt nhất footer về Liquid: 2,13 ms trong lô đo (T06-P2, chiếm ~40% của ~5,2 ms; ngưỡng 3 ms cho cả footer đang chờ người dùng xác nhận).
**Cách khác.** Không có phương án nào được ghi nhận riêng cho phần này.
Dialog của footer có id `Localization-<section.id của footer>`, khác id của header (mỗi section id riêng) nên 2 dialog cùng trang không trùng id. Tab từ toggle footer: Enter mở modal, Esc đóng và focus về toggle FOOTER (`keyboard.json`, 375 và 1440).

## 4. Cấu trúc HTML
```
.localization-form__trigger.localization-form__trigger--{header|drawer|footer}[--always]
  button.localization-form__toggle.body-sm [command=show-modal commandfor=Localization-<id> aria-haspopup=dialog]
    span.visually-hidden  (tên truy cập: nước + mã tiền tệ)
    span.localization-form__toggle-content [aria-hidden]
      img.localization-form__flag (alt="", 20x15) · span.__country-name · span.__currency  |  span.__language-name
      icon chevron-down-small
  span.localization-form__divider [aria-hidden]   (chỉ header)
dialog#Localization-<id>.localization-dialog  (render 'overlay-dialog', variant drawer-end)
  [localization-search[data-results data-no-results]  (từ 8 lựa chọn; con trực tiếp của .overlay-dialog__body)
     div.__search[hidden] > label.visually-hidden + input[type=search]]
  form#LocalizationForm-<id>.localization-form--dialog
    [div[data-localization-search-group] >] [h3.__heading + ] ul[role=list].__list > li > button[type=submit name=country_code value=ISO aria-current]
    [h3.__heading + ] ul[role=list].__list > li > button[type=submit name=language_code lang=ISO aria-current]
```
- Tên truy cập nằm trong `.visually-hidden`, phần hiển thị `aria-hidden`: nút luôn có tên đầy đủ (nước + tiền tệ), không chỉ cờ.
- Heading `h3` chỉ in khi có CẢ nước và ngôn ngữ (để phân biệt hai danh sách); một danh sách thì `aria-labelledby` trỏ vào tiêu đề dialog (`<dialog-id>-title`).
- Cờ: `image_url: width: 40`, `image_tag` với `width 20/height 15`, `widths '20, 40'`, `sizes '20px'`. Toggle header `loading: eager`, toggle drawer và danh sách `lazy`.
- Tên nước/ngôn ngữ in qua `| escape` (commit d3fdc4a sửa lỗi escape nhãn).

## 5. Khóa locale (`locales/en.default.json`, nhóm `localization_form`)
| Khóa | Nội suy | Dùng ở |
|---|---|---|
| `toggle_label` | `country`, `code` (đã bỏ `symbol`) | Tên truy cập toggle (có nước) |
| `toggle_label_language` | `language` | Tên truy cập toggle (chỉ ngôn ngữ) |
| `currency` | `code` (đã bỏ `symbol`) | Chữ "VND" trong toggle và mỗi dòng |
| `search_label` | — | Nhãn ẩn và placeholder ô tìm |
| `results` | `total` (truyền `[total]`, JS thay số) | Vùng trạng thái |
| `no_results` | — | Vùng trạng thái khi 0 kết quả |
| `title_both` / `title_country` / `title_language` | — | Tiêu đề dialog |
| `country_heading` / `language_heading` | — | `h3` trong dialog |

Filter `t` tự escape giá trị nội suy: KHÔNG thêm `| escape` sau `| t:` (CLAUDE.md mục 13). Locale ngôn ngữ khác: chỉ có `en.default*`, chưa có việc "cần dịch".

## 6. CSS
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 | `.visually-hidden`, `body-sm`, token `--stf-size-*`, `--stf-border-thin/bold`, `--stf-radius-3xs` | base.css |
| 3 | Mọi luật `.localization-form*`, `.localization-dialog*` | `{% stylesheet %}` của snippet (**4.676 B min**, trần 4.700) |
| 5 | `--stf-localization-anchor` (một thẻ `{% style %}` mỗi lời gọi `part: 'dialog'`) | `{% style %}` của snippet |
| 4 | — | Không dùng |

Điểm chính:
- `.localization-form__trigger { color: var(--stf-scheme-text) }` đặt tường minh: header trong suốt gán lại `--stf-scheme-text` sau khi body đã tính `color`, nên không thừa hưởng được.
- Header: ẩn mặc định, `display: flex` từ `min-width: 48em`; `--always` thắng ở mọi độ rộng (cùng độ đặc hiệu, đặt sau).
- Drawer: `margin-inline: calc(-1 * var(--stf-layout-padding))` cho vạch kẻ tràn mép; vị trí đáy và khoảng 32px do `menu-drawer` lo.
- Vạch ngăn: `color-mix(in srgb, currentcolor 30%, transparent)` vì không có token độ mờ (đúng quy tắc thiết kế, chú thích trong code). Forced-colors: `CanvasText`, toggle có viền `ButtonText`.
- Hover chỉ gạch chân (`@media (hover: hover)`), không đổi opacity hay cỡ.
- **Ô tìm quốc gia theo `radius_inputs` (FIX-31, 2026-12-18; người dùng chọn B).** `.localization-form__search-input` mất dòng `border-radius: var(--stf-radius-sm)`; ô nay bo theo luật chung `:where(input…)` của [base-css.md](base-css.md) mục 2.6 (hệ số `radius_inputs` × `--stf-button-r`), giống mọi ô nhập. **Vấn đề:** ô tìm bo cố định, không theo setting merchant chọn. **Ưu:** mọi ô nhập một quy tắc; −1 dòng CSS. **Nhược (chấp nhận):** ở Square (mặc định) ô thành vuông góc (0 px) thay vì bo nhỏ; đây là thay đổi hình có chủ đích, ngoại lệ duy nhất của AC-2 "mặc định không đổi hình". **Cách khác (A, Biên bản FIX-31 §0):** giữ `--stf-radius-sm` cố định: được hình cũ, mất tính nhất quán với setting. Trần CSS 4.700 B min: số đo sau FIX-31 chưa có (chạy lại `minify-stylesheet.cjs`; chỉ giảm). Số đo T0102-N1: ô tìm quốc gia = factor × 6px ở 375 và 1440.
- **iOS (FIX-41).** Ô tìm quốc gia nhận `font-size` tối thiểu 16px từ luật `@supports` của [base-css.md](base-css.md) mục 2.7 (chống Safari iOS phóng to khi focus); snippet không còn bản lặp, đừng thêm lại (CHƯA thử trên iPhone thật).
- **Bẫy:** `.localization-form__trigger--header` và `--always` có cùng độ đặc hiệu; đổi thứ tự khai báo thì mobile không hiện toggle.

## 7. Khả năng truy cập và hiệu năng (theo báo cáo, chưa tự đo lại)
- Vùng chạm: toggle và dòng `min-height` 44 (`--stf-size-44`).
- Báo cáo: axe 0 (T07-A1), forced-colors và gạch chân `aria-current` (T04-A1), chữ 1,5× (T05-A1), Tab vòng và Esc trả focus (header, chân drawer, Sidebar/Below × 1440/375). **CHỜ NGƯỜI:** NVDA/VoiceOver (T07-A2, `docs/reports/localization-t07-a2.md`) và editor thật (T04-N2).
- Perf: Lighthouse mobile dev 90 vs t05 90,5 (nhiễu), desktop 100/100.
- **Chưa kiểm:** nhánh ngôn ngữ thứ hai (store dev chỉ có 1 ngôn ngữ).
- **PRD-06b, kết quả báo cáo:** axe 0, CLS 0, hộp 360 px cách nút 8 px. Script: `tools/qa/localization-dropdown-{pos,fn,menu,a11y}.cjs`, `localization-search-{fn,a11y,perf}.cjs`.
- **CHƯA KIỂM (PRD-06b):** (1) gửi `language_code` và nhóm ngôn ngữ thật (mới giả lập); (2) đổi quốc gia và nút Menu mobile trên WebKit; (3) giao diện dự phòng khi không có anchor positioning (chỉ đọc code); (4) theme editor thật; (5) NVDA/VoiceOver.
- **Nợ token:** viền ô tìm (`--stf-input-border`) trên scheme 3 = 2,35:1, dưới 3:1 cho thành phần UI (FR-NP-1/FR-MC-1, chủ dự án sửa token).
- Tương phản chữ trắng trên hero (3,42:1): theo quyết định PRD-04 (lớp phủ gradient merchant chỉnh), snippet không thêm gì.

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| Tắt selector, hoặc 1 nước và 1 ngôn ngữ | 0 node |
| Chỉ có ngôn ngữ ≥ 2 | Toggle hiện tên ngôn ngữ; dialog 1 danh sách |
| Tên nước dài | Header: `__country-name` cắt `…` ở 120px (`--stf-size-120`); dòng dialog: tên co theo `flex: 1; min-width: 0` |
| Header không có drawer | `--always`: toggle hiện cả mobile |

## 9. Phạm vi ảnh hưởng
Gọi bởi `site-header.liquid` (mọi trang), `menu-drawer.liquid` và (PRD-12b) `site-footer.liquid` (mọi trang có footer; footer đặt `grid-area` cho `.localization-form__trigger--footer`). Phụ thuộc `overlay-dialog` (id, `variant: 'drawer-end'`, `class`, `content`, `title`; giá trị đầu `--stf-od-pad`), `icon` (`chevron-down-small`), `assets/chevron-down-small.svg`. Chi tiết [impact-map.md](impact-map.md).

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. Store ≥ 2 market, 1440: toggle header hiện cờ + "VND" (không ký hiệu); bấm → dropdown rộng 360 px, cách nút 8 px, mép phải thẳng nút; focus trong dialog; Esc đóng, focus về nút. Ở 375: mở drawer bên phải.
3. Chọn nước khác: trang tải lại, toggle và giá đổi theo market mới (AC-1).
4. 375 có drawer: toggle header ẩn (`display: none`), toggle chân drawer hiện, cách đáy panel 8px (padding) và có vạch kẻ tràn mép.
5. Ba menu rỗng ở 375: toggle header hiện (`localization-form__trigger--always`).
6. Tắt `show_country_selector` và `show_language_selector`, hoặc market chỉ 1 nước + 1 ngôn ngữ: `.localization-form__trigger`, `.localization-form__divider`, `dialog.localization-dialog` = 0 node.
7. Mục đang chọn có `aria-current="true"` và gạch chân dày 2px (`--stf-border-bold`); hover mảnh.
8. `node tools/qa/minify-stylesheet.cjs snippets/localization-form.liquid` → ≈ 4.676 B (trần 4.700).
9. Đếm node cụm: ≤ 12 + 6 × số nước (29 nước ≤ 186; báo cáo +179).
10. Trang có `dialog.localization-dialog` của header và (PRD-12b) của footer: id khác nhau (`Localization-<id section>`), 0 id trùng (editor thêm/xóa header hoặc footer vẫn vậy). Trước PRD-12b là "đúng 1 dialog"; nay tối đa 1 mỗi section.
11. (PRD-12b) Footer: toggle `.localization-form__trigger--footer` hiện ở mọi khổ; Tab 1440 và 375 dừng ở nó; Enter mở modal; Esc đóng, focus về toggle footer; cờ `loading="lazy"`.
12. (PRD-12b, lịch sử) CSS snippet lúc đó 2.746 B min; nay 4.676 B (PRD-06b).
13. (PRD-06b) ≥ 8 lựa chọn: có `localization-search`, 1 thẻ `<script type="module">` mỗi dialog (1 request); < 8: không có cả hai. Gõ lọc xem [localization-search-js.md](localization-search-js.md).
14. (PRD-06b) Nút header và nút trong menu: mở menu rồi mở bộ chọn, hộp neo vào nút trong menu; đóng menu, neo về nút header (CHƯA kiểm Menu mobile/WebKit).
15. (PRD-06b) Tab tới dòng đầu/cuối: vòng focus nhìn thấy đủ (offset âm), dòng không nằm dưới ô tìm.
16. (FIX-31) Ô `.localization-form__search-input` computed `border-radius`: Square 0px, Rounded 6px, Pill 9999×6px (theo `radius_inputs`).

Cập nhật tài liệu này khi: đổi tham số `render` hoặc class `localization-form__trigger--footer`, id dialog/form, class `localization-form__*`, khóa `localization_form.*`, giá trị đầu `--stf-od-pad` của overlay-dialog, hoặc CSS vượt 4.700 B min.

## Câu hỏi mở
1. **Designer:** trạng thái mở thật, cờ tròn hay chữ nhật, mobile, ngôn ngữ, 9 giá trị chưa ánh xạ (token gần nhất đang dùng) (Biên bản mục 0; không chặn).
2. (Đã xử lý ở PRD-06b: ô tìm từ 8 lựa chọn.)
3. Nhánh ngôn ngữ ≥ 2 CHƯA KIỂM (cần store dev thêm ngôn ngữ).
4. Các P2 còn mở nằm trong `docs/reports/localization.md` mục "P2 mở" (chưa chép lại ở đây).
