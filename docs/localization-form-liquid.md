# localization-form.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/localization-form.liquid`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [menu-drawer-liquid.md](menu-drawer-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/localization.md` · spec `docs/specs/localization.md` · task `docs/tasks/localization.md` · báo cáo `docs/reports/localization.md`

Snippet này vẽ bộ chọn quốc gia/vùng, tiền tệ và ngôn ngữ (Shopify Markets, PRD-06). Nó chia làm hai phần gọi riêng: `part: 'toggle'` là nút mở (ở header desktop và chân drawer), `part: 'dialog'` là MỘT hộp thoại chứa form `localization` của Shopify. Viết tay, tầng 3 CSS (snippet render markup thì snippet sở hữu CSS). Hai nơi gọi: `sections/site-header.liquid` và `snippets/menu-drawer.liquid`. **0 JS mới**: nút mở là Invoker Command, hộp thoại do `overlay-dialog` lo.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet (không phải block/section) |
| Nơi dùng | `site-header.liquid` (toggle header + dialog), `menu-drawer.liquid` (toggle chân drawer), `site-footer.liquid` (toggle `location: 'footer'` + dialog; PRD-12b, xem mục 3.1) |
| Mã PRD | PRD-06 |
| JS | Không. Mở/đóng/focus: `assets/overlay-dialog.js` (đã nạp mọi trang) |
| Ngân sách | CSS ≤ 2,8 KB min (Biên bản 2026-12-02) · DOM ≤ 12 + 6 × số nước · CLS 0 |
| Đo thật (báo cáo) | CSS **2.747 B min** · DOM +179 với 29 nước (trần 186) · CLS 0 · 0 JS mới |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/localization.md` mục 0.
- Không có generator. Không có `{% style %}`.
- **Hợp đồng với `overlay-dialog`:** id dialog là `'Localization-' | append: section_id`; nút mở có `commandfor` đúng giá trị đó. Sai một ký tự thì nút không mở gì và không báo lỗi.
- **Phụ thuộc ngầm:** luật `.localization-form__trigger--drawer` dùng `margin-block-end: calc(-1 * var(--stf-space-16))` để triệt padding đáy body của drawer; số 16 là giá trị ĐẦU của `--stf-od-pad` trong `overlay-dialog`. Đổi padding đó thì chân drawer lệch mà không báo lỗi. `menu-drawer.liquid` cũng ghi đè order/flex cho `.menu-drawer__content` theo class `.localization-form__trigger--drawer` ([menu-drawer-liquid.md](menu-drawer-liquid.md) mục 4.8).

## 1. Quyết định kiến trúc
### 1.1 Phương án A: snippet + form `localization` + `overlay-dialog`, 0 JS
- **Vấn đề.** Cần đổi quốc gia/tiền tệ/ngôn ngữ theo Markets (không cứng "VND ₫"), ở header và drawer.
- **Giải pháp.** Nút mở `overlay-dialog`; trong dialog, mỗi dòng là một `<button type="submit">` của form `localization` (`name="country_code"` hoặc `language_code`). Người dùng chốt 2026-12-01 ("Chốt đề xuất").
- **Ưu.** 0 JS; dùng lại dialog đã có (Tab, Esc, trả focus); cờ và mã tiền tệ hiện được trong từng dòng.
- **Nhược.** Danh sách dài (29 nước ở store dev) là DOM 6 nút/nước: +179 node. Chưa có ô tìm kiếm (người dùng nhận mặc định).
- **Cách khác đã loại (Biên bản).** (B) popover thả xuống: cần CSS anchor positioning chưa đủ hỗ trợ, danh sách dài khó dùng, chồng lên dialog drawer. (C) `<select>` tự submit: cần JS, không hiện cờ.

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
| `sections/site-footer.liquid` (PRD-12b, Grep 2026-12-07) | `part: 'toggle', location: 'footer', section_id: section.id, show_country_selector, show_country_name, show_country_flag, show_language_selector` (trong `capture sf_toggle`, hàng dưới) và `part: 'dialog'` (một lần, chỉ khi `sf_toggle != blank`). Không truyền `always_visible` |

### 3.1 PRD-12b: `location: 'footer'` (thêm 2026-12-07)
**Vấn đề.** Footer cần bộ chọn quốc gia/ngôn ngữ giống header nhưng không có vạch ngăn, luôn hiện ở mọi khổ, và nằm ở cuối trang (cờ không phải ứng viên LCP).
**Giải pháp** (Biên bản `docs/plans/site-footer.md`: "thêm `location: 'footer'`"). Diff duy nhất của snippet (6 dòng): `toggle_location` nhận thêm `'footer'`; `flag_loading = 'lazy'` khi `drawer` hoặc `footer`; doc-comment cập nhật. Toggle in class `localization-form__trigger localization-form__trigger--footer`. **Snippet không có CSS riêng cho `--footer`**: bố cục (cột trái span 2 hàng từ 48em) do `{% stylesheet %}` của `site-footer` đặt: `.localization-form__trigger--footer { grid-area: 1 / 1 / span 2 }`.
**Ưu.** CSS snippet không đổi (2746 B min, đo T06-P1: 0 thay đổi). Một dialog và một form dùng lại. **Nhược.** Phụ thuộc ngầm hai chiều: đổi tên class `--footer` ở snippet mà quên footer thì hàng dưới mất vị trí, không báo lỗi. Bộ chọn đắt nhất footer về Liquid: 2,13 ms trong lô đo (T06-P2, chiếm ~40% của ~5,2 ms; ngưỡng 3 ms cho cả footer đang chờ người dùng xác nhận).
**Cách khác.** Không có phương án nào được ghi nhận riêng cho phần này.
Dialog của footer có id `Localization-<section.id của footer>`, khác id của header (mỗi section id riêng) nên 2 dialog cùng trang không trùng id. Tab từ toggle footer: Enter mở modal, Esc đóng và focus về toggle FOOTER (`keyboard.json`, 375 và 1440).

## 4. Cấu trúc HTML
```
.localization-form__trigger.localization-form__trigger--{header|drawer}[--always]
  button.localization-form__toggle.body-sm [command=show-modal commandfor=Localization-<id> aria-haspopup=dialog]
    span.visually-hidden  (tên truy cập: nước + mã + ký hiệu)
    span.localization-form__toggle-content [aria-hidden]
      img.localization-form__flag (alt="", 20x15) · span.__country-name · span.__currency  |  span.__language-name
      icon chevron-down-small
  span.localization-form__divider [aria-hidden]   (chỉ header)
dialog#Localization-<id>.localization-dialog  (render 'overlay-dialog', variant drawer-end)
  form#LocalizationForm-<id>.localization-form--dialog
    [h3.__heading + ] ul[role=list].__list > li > button[type=submit name=country_code value=ISO aria-current]
    [h3.__heading + ] ul[role=list].__list > li > button[type=submit name=language_code lang=ISO aria-current]
```
- Tên truy cập nằm trong `.visually-hidden`, phần hiển thị `aria-hidden`: nút luôn có tên đầy đủ (nước + tiền tệ), không chỉ cờ.
- Heading `h3` chỉ in khi có CẢ nước và ngôn ngữ (để phân biệt hai danh sách); một danh sách thì `aria-labelledby` trỏ vào tiêu đề dialog (`<dialog-id>-title`).
- Cờ: `image_url: width: 40`, `image_tag` với `width 20/height 15`, `widths '20, 40'`, `sizes '20px'`. Toggle header `loading: eager`, toggle drawer và danh sách `lazy`.
- Tên nước/ngôn ngữ in qua `| escape` (commit d3fdc4a sửa lỗi escape nhãn).

## 5. Khóa locale (`locales/en.default.json`, nhóm `localization_form`)
| Khóa | Nội suy | Dùng ở |
|---|---|---|
| `toggle_label` | `country`, `code`, `symbol` | Tên truy cập toggle (có nước) |
| `toggle_label_language` | `language` | Tên truy cập toggle (chỉ ngôn ngữ) |
| `currency` | `code`, `symbol` | Chữ "VND ₫" trong toggle và mỗi dòng |
| `title_both` / `title_country` / `title_language` | — | Tiêu đề dialog |
| `country_heading` / `language_heading` | — | `h3` trong dialog |

Filter `t` tự escape giá trị nội suy: KHÔNG thêm `| escape` sau `| t:` (CLAUDE.md mục 13). Locale ngôn ngữ khác: chỉ có `en.default*`, chưa có việc "cần dịch".

## 6. CSS
| Tầng | Nội dung | Nơi |
|---|---|---|
| 1 | `.visually-hidden`, `body-sm`, token `--stf-size-*`, `--stf-border-thin/bold`, `--stf-radius-3xs` | base.css |
| 3 | Mọi luật `.localization-form*` | `{% stylesheet %}` của snippet (2.747 B min) |
| 4, 5 | — | Không dùng |

Điểm chính:
- `.localization-form__trigger { color: var(--stf-scheme-text) }` đặt tường minh: header trong suốt gán lại `--stf-scheme-text` sau khi body đã tính `color`, nên không thừa hưởng được.
- Header: ẩn mặc định, `display: flex` từ `min-width: 48em`; `--always` thắng ở mọi độ rộng (cùng độ đặc hiệu, đặt sau).
- Drawer: `margin-inline: calc(-1 * var(--stf-layout-padding))` cho vạch kẻ tràn mép; vị trí đáy và khoảng 32px do `menu-drawer` lo.
- Vạch ngăn: `color-mix(in srgb, currentcolor 30%, transparent)` vì không có token độ mờ (đúng quy tắc thiết kế, chú thích trong code). Forced-colors: `CanvasText`, toggle có viền `ButtonText`.
- Hover chỉ gạch chân (`@media (hover: hover)`), không đổi opacity hay cỡ.
- **Bẫy:** `.localization-form__trigger--header` và `--always` có cùng độ đặc hiệu; đổi thứ tự khai báo thì mobile không hiện toggle.

## 7. Khả năng truy cập và hiệu năng (theo báo cáo, chưa tự đo lại)
- Vùng chạm: toggle và dòng `min-height` 44 (`--stf-size-44`).
- Báo cáo: axe 0 (T07-A1), forced-colors và gạch chân `aria-current` (T04-A1), chữ 1,5× (T05-A1), Tab vòng và Esc trả focus (header, chân drawer, Sidebar/Below × 1440/375). **CHỜ NGƯỜI:** NVDA/VoiceOver (T07-A2, `docs/reports/localization-t07-a2.md`) và editor thật (T04-N2).
- Perf: Lighthouse mobile dev 90 vs t05 90,5 (nhiễu), desktop 100/100.
- **Chưa kiểm:** nhánh ngôn ngữ thứ hai (store dev chỉ có 1 ngôn ngữ).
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
2. Store ≥ 2 market, 1440: toggle header hiện cờ + "VND ₫" (theo market hiện tại); bấm → dialog mở từ phải, focus trong dialog; Esc đóng, focus về nút.
3. Chọn nước khác: trang tải lại, toggle và giá đổi theo market mới (AC-1).
4. 375 có drawer: toggle header ẩn (`display: none`), toggle chân drawer hiện, cách đáy panel 8px (padding) và có vạch kẻ tràn mép.
5. Ba menu rỗng ở 375: toggle header hiện (`localization-form__trigger--always`).
6. Tắt `show_country_selector` và `show_language_selector`, hoặc market chỉ 1 nước + 1 ngôn ngữ: `.localization-form__trigger`, `.localization-form__divider`, `dialog.localization-dialog` = 0 node.
7. Mục đang chọn có `aria-current="true"` và gạch chân dày 2px (`--stf-border-bold`); hover mảnh.
8. `node tools/qa/minify-stylesheet.cjs snippets/localization-form.liquid` → ≈ 2.747 B (trần 2,8 KB).
9. Đếm node cụm: ≤ 12 + 6 × số nước (29 nước ≤ 186; báo cáo +179).
10. Trang có `dialog.localization-dialog` của header và (PRD-12b) của footer: id khác nhau (`Localization-<id section>`), 0 id trùng (editor thêm/xóa header hoặc footer vẫn vậy). Trước PRD-12b là "đúng 1 dialog"; nay tối đa 1 mỗi section.
11. (PRD-12b) Footer: toggle `.localization-form__trigger--footer` hiện ở mọi khổ; Tab 1440 và 375 dừng ở nó; Enter mở modal; Esc đóng, focus về toggle footer; cờ `loading="lazy"`.
12. (PRD-12b) CSS snippet vẫn 2.746 B min (không đổi so với `dev`).

Cập nhật tài liệu này khi: đổi tham số `render` hoặc class `localization-form__trigger--footer`, id dialog/form, class `localization-form__*`, khóa `localization_form.*`, giá trị đầu `--stf-od-pad` của overlay-dialog, hoặc CSS vượt 2,8 KB.

## Câu hỏi mở
1. **Designer:** trạng thái mở thật, cờ tròn hay chữ nhật, mobile, ngôn ngữ, 9 giá trị chưa ánh xạ (token gần nhất đang dùng) (Biên bản mục 0; không chặn).
2. **Chủ dự án:** ô tìm kiếm cho danh sách dài chưa làm (mặc định đã nhận); có muốn thêm không.
3. Nhánh ngôn ngữ ≥ 2 CHƯA KIỂM (cần store dev thêm ngôn ngữ).
4. Các P2 còn mở nằm trong `docs/reports/localization.md` mục "P2 mở" (chưa chép lại ở đây).
