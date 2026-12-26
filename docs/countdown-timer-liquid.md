# countdown-timer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/countdown-timer.liquid`
Liên quan: [countdown-timer-js.md](countdown-timer-js.md) · [header-group-json.md](header-group-json.md) · [settings-schema-json.md](settings-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [en-default-json.md](en-default-json.md) · [base-css.md](base-css.md) · Kế hoạch `docs/plans/countdown-timer.md` · Báo cáo `docs/reports/countdown-timer.md`

Đây là section thanh đếm ngược khuyến mãi (PRD-05c), viết tay, đặt ĐẦU `header-group` (trên announcement-bar và site-header). Server (Liquid) tính sẵn số ngày/giờ/phút/giây để giữ chỗ và tránh nhảy layout; custom element [countdown-timer.js](countdown-timer-js.md) đếm từng giây sau đó. Người đọc file: Shopify (render), trình duyệt, và người chỉnh trong theme editor.

## 0. Trước khi sửa tay
- Nguồn sự thật: code trong file; lý do chốt nằm ở Biên bản chốt (§0) của `docs/plans/countdown-timer.md`.
- Không có generator ghi đè file này. Nhưng schema dùng khóa locale `countdown_timer.*` (xem [en-default-json.md](en-default-json.md)); đổi id/khóa ở đây mà quên locale thì editor hiện khóa thô.
- **Id setting là hợp đồng với dữ liệu merchant đã lưu**: đổi id = mất giá trị đã nhập.
- Section chỉ gọi `snippets/button.liquid`, `snippets/text-link.liquid`, `snippets/icon.liquid`, không sửa chúng.

## 1. Vì sao là một section nguyên khối + custom element
**Phương án chốt (A):** section `countdown-timer` trong header group, setting phẳng (không block con), dùng lại `button`/`text-link`; custom element `countdown-timer` đếm từng giây (Biên bản §0, 2026-12-01, người dùng "chốt theo đề xuất").
- **Cách khác đã loại** (theo Biên bản): (1) chia thành theme block con: ảnh panel thiết kế không có "Add block", nên thừa; (2) không JS, chỉ hiện ngày: không đúng thiết kế đếm ngược.
- **Nhược:** thêm 1 request JS (chỉ khi có timer, mục 6) và 1 section cố định trong header group (cần `disabled: true`, mục 8).

## 2. Setting (10 setting, schema `countdown_timer.*`)
| Id | Kiểu | Mặc định | Ghi chú |
|---|---|---|---|
| `heading` | `inline_richtext` | "End of season soon" (qua locale) | rỗng thì không in `<p>` |
| `layout` | `select` `center`/`split` | **`split`** | thành modifier `--center`/`--split` |
| `expiration_date` | `text` | (rỗng) | định dạng `YYYY-MM-DD HH:MM`, xem mục 3 |
| `expiry_behavior` | `select` `leave_zero`/`hide_timer`/`hide_section` | **`leave_zero`** | đi vào `data-expiry` |
| `show_inline_timer` | `checkbox` | **true** | modifier `--inline-timer`; tắt thì timer xuống hàng dưới (≥ 48em) |
| `button_label` | `text` | "Last chance" (qua locale) | |
| `button_link` | `url` | (rỗng) | |
| `button_style` | `select` `outline`/`solid`/`link` | **`link`** | `link` → `text-link`, còn lại → `button` |
| `connect_with_heading` | `checkbox` | **true** | true: nút nằm cạnh heading (nhóm trái); false: nút sang nhóm phải cạnh timer |
| (header "Timer", "Button") | `header` | — | chỉ nhóm hiển thị |

`heading` in qua `safe-rich-text` (`inline: true`): ô này nối được metafield, nên HTML lạ hiện thành chữ. Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

`button_style` dùng `select`, không `range`: Shopify cần ≥ 3 bước cho `range` (CLAUDE.md §13).
Section KHÔNG có `color_scheme` riêng; màu lấy từ Theme settings:

| Setting toàn cục | Kiểu · mặc định | Tác dụng |
|---|---|---|
| `countdown_color_scheme` | `color_scheme` · `scheme-2` (trong `settings_data.json`) | `settings.countdown_color_scheme.id` → class `color-<id>` trên root. Người dùng cho phép sửa `config/settings_*` CHỈ cho setting này (Biên bản §0) |
| `countdown_timezone` | `shop`/`local` · **`local`** (theme-settings.csv dòng 145) | quyết định mốc và ai áp hết giờ, xem mục 3 |

## 3. Tính mốc hết hạn và múi giờ (quyết định lớn)
**Vấn đề.** Merchant nhập giờ đồng hồ, không kèm múi giờ. Hiểu theo giờ cửa hàng hay giờ máy người xem là hai nghĩa khác nhau; server không biết múi giờ khách.

**Giải pháp** (Biên bản §0, 2026-12-01, "review T01"; nối `countdown_timezone`):
| `countdown_timezone` | Thuộc tính truyền cho JS | Ai áp hết giờ lúc render |
|---|---|---|
| `shop` | `data-end="<epoch giây>"` + `<time datetime>` có offset | server, ngay khi quá hạn |
| `local` | `data-local="YYYY-MM-DDTHH:MM"` (giờ đồng hồ, JS tạo mốc theo giờ máy khách) + `<time datetime>` không offset | server CHỈ khi quá hạn > 26 h (93600 s); trong ≤ 26 h JS quyết |

**Vì sao 26 h:** độ trễ tối đa của khách = offset cửa hàng + 12 h ≤ 26 h (lead tính ở perf T04; bản đầu ghi nhầm 14 h, code-reviewer bắt P1). Quá 26 h thì khách nào cũng đã hết hạn → server áp luôn, tránh CLS mỗi lần tải.

**Kiểm tra ngày hợp lệ** (không có regex trong Liquid): chuỗi dài ≥ 10, ký tự thứ 5 là `-`, `date: '%s'` ra số dương và chuỗi trả về bằng đúng số đó (`cd_epoch == cd_epoch_text`). Chuỗi sai thì filter trả nguyên chuỗi, không thỏa → `cd_end = 0` → không render timer, không lỗi.
**Bẫy:** Liquid chia số nguyên bỏ phần thập phân (`cd_left | divided_by: 86400`), dùng đúng ý đồ để tách ngày/giờ/phút/giây; ngày > 99 bị kẹp 99, giờ/phút là phần dư thật.

- **Ưu:** `shop` cho mọi khách cùng một khoảnh khắc; `local` cho khách thấy "hết ngày" của chính họ.
- **Nhược:** múi giờ cửa hàng chưa biết lúc làm (nếu UTC thì phần phân biệt múi giờ T01-N1 CHƯA KIỂM, Biên bản G2a). Nhánh `shop` "Ends …" không ghi tên múi giờ (P2). Trong cửa sổ ≤ 26 h ở `local`, thanh có thể co một lần khi JS ẩn (P2 đã chấp nhận).

## 4. Hợp đồng DOM
```
div#countdown-{section.id}.countdown-timer.countdown-timer--{layout}[--inline-timer][--connected].body-md.color-{scheme}  role="region" aria-label
  div.countdown-timer__start   > p.countdown-timer__heading, (nút nếu connected)
  div.countdown-timer__end     (chỉ khi có timer hoặc chưa connected)
    (nút nếu không connected)
    countdown-timer[data-tz][data-local|data-end][data-expiry]
      time.visually-hidden[datetime]   "Ends {date_at_time}"
      span.countdown-timer__clock[aria-hidden]  4 × (__value[data-unit] + __unit), 3 × __separator ":"
      button.countdown-timer__toggle[aria-pressed="false"][aria-label]  icon pause + play
    script[src defer]
```
| Chọn | Lý do (nguồn) |
|---|---|
| `role="region"` + `aria-label` | Kế hoạch §5: không landmark trùng, tên vùng qua `aria-label`. Hệ quả đã biết: merchant đặt nhiều thanh thì nhãn trùng (P2; axe chỉ báo `landmark-unique` do fixture 14 thanh) |
| `body-md` | lead T02 vòng 1: 13/12 px, bằng cỡ nút toàn cục, theo đo ảnh (thay `body-sm`) |
| `<time class="visually-hidden">` | đồng hồ KHÔNG là live region; trình đọc màn hình đọc mốc hết hạn thay vì đếm từng giây (AC 4) |
| `.countdown-timer__clock` `aria-hidden` | tránh đọc số nhảy mỗi giây |
| Nút dừng: `aria-pressed`, tên cố định `countdown_timer.toggle` | WCAG 2.2.2; tên không đổi theo trạng thái, trạng thái nằm ở `aria-pressed` |
| Số render sẵn 2 chữ số: `append: '' \| prepend: '00' \| slice: -2, 2` | giữ chỗ, JS tính lại khi kết nối |
| Id `countdown-{{ section.id }}` | duy nhất theo instance |

Thanh KHÔNG render (`cd_render = false`) khi hết giờ + `hide_section` + `request.design_mode == false`; trong editor vẫn hiện thanh `00` (Biên bản G2a). `hide_timer` đã hết giờ → không in `<countdown-timer>`, và không nạp script.

## 5. CSS (tầng 4, một `{% stylesheet %}`, không `{% style %}`)
Không có giá trị theo instance, nên không cần tầng 5. Màu do class `color-<scheme>`, chữ do preset `body-md`.
| Quy tắc | Nhà | Ghi chú |
|---|---|---|
| Khung flex, mobile 2 hàng căn giữa | `.countdown-timer` | mobile first |
| Từ `48em`: hàng ngang, `column-gap` space-24, `padding-inline` space-28 | `@media (min-width: 48em)` | `--split.--inline-timer` dùng `space-between`; `__end` `flex-basis:100%` (timer xuống hàng) trừ khi `--inline-timer` |
| `tabular-nums` trên `__value` | `.countdown-timer__value` | đổi số không đổi bề rộng → CLS 0 |
| Clock wrap | `.countdown-timer__clock { flex-wrap: wrap }` + `__item { white-space: nowrap }` | nhãn dài (de/fr) xuống dòng thay vì tràn (1.4.10); cặp số+nhãn không tách |
| Vùng chạm link gạch chân | `.text-link--underline::before { inset: calc(-1 * var(--stf-size-4)) 0 }` | mở 4 px mỗi phía; bằng gap hàng nên không phủ phần tử kề (T07 vòng sửa) |
| `:not(:defined)` giữ chỗ nút dừng | `visibility: hidden` | không dùng `display`/`hidden` để khỏi xê dịch |
| `forced-colors: active` | nút dừng viền `ButtonText` | `box-shadow` bị bỏ trong forced-colors |
| Hover nút dừng | `@media (hover: hover)` viền `inset box-shadow` `currentColor` | không dùng opacity |
**Bẫy:** `.text-link`/`.button` tự đặt `text-transform` trên thẻ gốc, nên in hoa đặt trên `.text-link__label, .button__label`. `{% stylesheet %}` không chạy Liquid: mọi giá trị đi qua `var(--stf-*)`. Các giá trị lệch thiết kế (P2): min-height `size-40` (~42 px), gap `space-24` (~26 px), `space-28` (~27/30 px); nền #111111 so với ảnh #1C1C1C chờ designer.
Dung lượng: **2.502 B minified** (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64; báo cáo T06 trước đó ghi 2.492 B). Trần ghi là 2,5 KB; bước 7 ở mục 10 ghi ≤ 2.500 B, số hiện tại vượt 2 B.

**Vùng chạm 24 px (FIX-64).** Chỉ áp cho link: `.countdown-timer__button.text-link { min-height: var(--stf-size-24) }`. Nút `.button` không nhận luật này, giữ chiều cao tối thiểu của theme.

## 6. Thẻ script chỉ khi có timer
`<script src="{{ 'countdown-timer.js' | asset_url }}" defer>` nằm TRONG nhánh `cd_has_timer`. Ngày rỗng/sai, hoặc `hide_timer` đã hết giờ → không +1 request. Mỗi instance in một thẻ; trình duyệt chỉ nạp file một lần, và `customElements.get` chặn định nghĩa lặp (xem [countdown-timer-js.md](countdown-timer-js.md)).

## 7. Đo (báo cáo T06/T07, các điều kiện xem báo cáo)
| Mục | Số đo | Nguồn |
|---|---|---|
| CSS min | 2.492 B (trần 2,5 KB) | báo cáo |
| DOM | 32 node (trần 40) | báo cáo |
| CLS | tải 0, tick/dừng 0; `hide_*` co 1 lần | T04-P1 |
| Lighthouse `/` mobile 10×2 | 89 vs 90,5 (p=0,21); desktop 100/100 | T06 |
| Tương phản | ≥ 6,16:1 (scheme đã thử 1–4) | T02-A1 |
| Axe | 0, trừ `landmark-unique` do fixture | T07-A1 |

## 8. Phạm vi ảnh hưởng
| File | Ảnh hưởng |
|---|---|
| `sections/header-group.json` | section đứng đầu `order`, `"disabled": true` mặc định (Kế hoạch §2) để không hiện ngay trên mọi trang; bật trong editor. Kiểm lại announcement-bar và site-header vẫn render. Xem [header-group-json.md](header-group-json.md) |
| `config/settings_schema.json`, `settings_data.json` | +`countdown_color_scheme`, `countdown_timezone` |
| `locales/en.default.json`, `en.default.schema.json` | khóa `countdown_timer.*` |
| `snippets/button`, `text-link`, `icon`; `assets/pause.svg`, `play.svg` | dùng lại; sửa chúng thì kiểm lại thanh này |
`docs/impact-map.md`: chưa cập nhật trong lượt này (lead chỉ giao 2 file); cần thêm dòng cho `button`, `text-link`, `icon`, `countdown-timer.js`.

## 9. Nợ kiểm và P2
| Mục | Trạng thái |
|---|---|
| T01-N3 nhánh `request.design_mode` | CHƯA KIỂM (editor thật) |
| T04-N2 editor thật | CHỜ NGƯỜI |
| T07-A2 NVDA/VoiceOver | CHỜ NGƯỜI |
| Firefox/WebKit ở T07 | nợ (T03/T04 đã đủ 3 engine) |
| ":" có thể đứng riêng đầu dòng khi nhãn wrap | P2, cần đổi DOM |
| Đích chạm < 44 px (nút dừng 24, link 27–29) | P2 |
| Preset chữ 2–4 chưa phủ; Center/mobile/hết giờ chưa có ảnh thiết kế | P2 / designer |
| > 99 ngày: giờ/phút là phần dư thật | P2 |

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .`: 0 error trong file này.
2. Fixture ngày +2 phút, `local`: thanh hiện `00 DAYS : 00 HRS : 01 MIN : xx SEC`, đếm mỗi giây.
3. Ngày rỗng và `2026-13-99`: không có `<countdown-timer>`, không có thẻ `<script>`, console 0 lỗi.
4. Ngày quá khứ + `leave_zero`: cả 4 ô `00`; `hide_timer`: không timer; `hide_section`: không thanh (ngoài editor).
5. `shop` quá hạn: server áp ngay; `local` quá hạn < 26 h: DOM có timer; > 26 h: áp ngay.
6. Đo 320 px: không cuộn ngang. 1440 px split + inline: một hàng.
7. CSS min ≤ 2.500 B; DOM ≤ 40 node.
8. Đổi id setting? Dừng: cập nhật locale schema và dữ liệu mẫu.

## Câu hỏi mở
- Lý do chọn mặc định `countdown_timezone = local` chưa được ghi nhận (Biên bản chỉ ghi giá trị): cần hỏi chủ dự án.
- Ngưỡng 24/26 h phụ thuộc múi giờ cửa hàng chưa biết; cần chủ dự án xác nhận múi giờ thật.

Cập nhật tài liệu này khi: đổi/thêm setting id, đổi quy tắc 26 h, đổi cấu trúc DOM hoặc modifier, đổi ngân sách CSS, hoặc bật `disabled` của section trong header-group.
