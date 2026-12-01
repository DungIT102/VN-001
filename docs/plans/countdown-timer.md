# Kế hoạch: countdown-timer (PRD-05c) — ĐÃ CHỐT
Spec: `docs/specs/countdown-timer.md` · Nguồn ảnh `Sources/Countdown timer*.png` (không Figma).

## 0. Biên bản chốt
- 2026-12-01, người dùng "ok" rồi "chốt theo đề xuất" (một lượt trình bày): **Phương án A** — section nguyên khối `sections/countdown-timer.liquid` trong header group, setting phẳng (không block con), dùng lại `snippets/button.liquid` (Outline/Solid) và `snippets/text-link.liquid` (Link); custom element `countdown-timer` (`assets/countdown-timer.js`) đếm từng giây.
- Đã loại: chia theme block con (ảnh panel không có "Add block", thừa); không JS chỉ hiện ngày (không đúng thiết kế đếm ngược).
- Người dùng nhận mặc định 3 câu:
  1. Màu: thêm `countdown_color_scheme` vào Theme settings > Colors (mẫu FIX-SCHEME), mặc định `scheme-2`; người dùng cho phép agent sửa `config/settings_schema.json` + `config/settings_data.json` CHỈ cho setting này (+ khóa locale schema).
  2. Mặc định spec cho điều thiếu thiết kế: Center = một hàng căn giữa; "Show inline timer" bật = timer cùng hàng với heading (tắt = timer xuống hàng dưới); "Connect with heading" bật = nút đứng sát heading ở nhóm trái (tắt = nút sang nhóm phải cạnh timer); mobile 2 hàng (heading + nút / timer), căn giữa; hết giờ: `leave_zero` (mặc định) | `hide_timer` | `hide_section`; ngày rỗng/sai định dạng → không render timer; ngày đã qua → áp hành vi hết giờ ngay; số ngày hiển thị tối đa 99.
  3. WCAG 2.2.2: có nút tạm dừng/tiếp tục nhỏ cạnh đồng hồ (`assets/pause.svg`, `assets/play.svg` qua `snippets/icon.liquid`).
- 2026-12-01 (người dùng "ok", G2a): múi giờ store chưa biết → nếu store UTC thì phần phân biệt múi giờ T01-N1 CHƯA KIỂM; `hide_section` trong editor (`request.design_mode`) vẫn hiện thanh `00`; CLS = 0 áp cho tải trang + `leave_zero`, `hide_timer`/`hide_section` lúc đang xem được phép co thanh một lần.
- 2026-12-01 (người dùng "ok", review T01): NỐI setting toàn cục `countdown_timezone` (theme-settings.csv dòng 145, `shop`|`local`, default `local`): `shop` → epoch server (`data-end`); `local` → Liquid truyền giờ đồng hồ `data-local="YYYY-MM-DDTHH:MM"` (+ `<time datetime>` không offset), JS tạo mốc theo giờ máy người xem; server chỉ áp hết giờ lúc render khi `shop` (local: JS áp). Info "Timer" mô tả theo setting toàn cục, không cố định "store primary timezone". Modifier `--inline` → `--inline-timer` (T02); mốc "Ends …" dạng dễ đọc theo locale (T05).
- 2026-12-01 (lead, T02 vòng 1): preset chữ thanh `body-md` (13/12 px, = cỡ nút toàn cục) thay `body-sm` theo đo ảnh; khoảng quanh ":" `clamp(size-6, 2.5vw, size-10)` chấp nhận (CLAUDE §6 ưu tiên clamp).
- 2026-12-01 (người dùng "nâng trần", T04): trần `countdown-timer.js` 1,5 → 1,7 KB min (đo 1.612 B sau logic hết giờ 3 kiểu + ngoại lệ editor).
- 2026-12-01 (lead, perf T04): nhánh `local` đã quá hạn > 26 h theo giờ cửa hàng (độ trễ tối đa của khách = offset cửa hàng + 12 h ≤ 26 h; bản đầu ghi nhầm 14 h, code-reviewer bắt P1) → server áp hết giờ như `shop` (tránh CLS mỗi lần tải); trong cửa sổ ≤ 26 h JS áp (co thanh 1 lần, P2 đã chấp nhận). Hết giờ lúc focus trong phần tử → JS hoãn ẩn đến khi focus rời (2.4.3).
- Designer (không chặn): Q1 màu nền, Q2/Q3/Q6 hình Center/inline/connect/mobile, Q8 preset chữ, Q13 ảnh hết giờ, nút Outline/Solid, 5 giá trị chưa ánh xạ (token gần nhất).

## 1. AC của block
1. Cho trước ngày hết hạn hợp lệ trong tương lai, Khi tải trang, Thì thanh hiện heading + nút + `DD DAYS : HH HRS : MM MIN : SS SEC` (2 chữ số, ngày ≤ 99) đúng thời gian còn lại tính theo múi giờ chính của cửa hàng (±1 s), cập nhật mỗi giây. So ảnh Split 1440: 0 lệch P0/P1.
2. Cho trước `layout` center/split, `show_inline_timer`, `connect_with_heading`, `button_style` outline/solid/link, Khi đổi setting, Thì bố cục và nút đúng mặc định Biên bản (2); 320 px: 0 cuộn ngang (1.4.10).
3. Cho trước hết giờ (lúc đang xem hoặc khi tải), Thì áp `expiry_behavior`: `leave_zero` hiện `00` cả 4 ô; `hide_timer` ẩn timer (+ nút dừng); `hide_section` ẩn cả thanh. Ngày rỗng/sai → không timer, không lỗi console.
4. A11y: nút dừng/tiếp tục là `<button>` có tên và `aria-pressed` đúng, bàn phím dùng được (2.2.2, 2.1.1, 4.1.2); đồng hồ KHÔNG là live region, có văn bản truy cập mô tả mốc hết hạn; vùng chạm nút ≥ 24×24 (2.5.8); tương phản ≥ 4.5:1 các scheme; axe 0.
5. Perf: JS ≤ 1,5 KB min, `defer`, chỉ nạp khi section có timer; 1 timer/instance (setTimeout canh giây), dừng khi section bị gỡ hoặc tab ẩn; CLS = 0 (ô số giữ chỗ, `tabular-nums`, chiều cao thanh không đổi khi JS chạy); CSS ≤ 2,5 KB min (trần ước tính, chốt sau đo đầu).
6. Editor: đổi setting/ngày → render lại, timer chạy lại, không rò listener/timer (disconnect).

Issue 5W1H: thanh đếm ngược khuyến mãi (What) trong header group mọi trang (Where), tới `expiration_date` theo múi giờ cửa hàng (When), section + custom element có nút dừng (How).

## 2. File (đường dẫn đầy đủ · chủ · tầng)
| File | Việc | Chủ | Task |
|---|---|---|---|
| `sections/countdown-timer.liquid` | mới: schema, markup, `{% stylesheet %}`, `{% style %}` nếu cần | liquid-builder (markup/schema) · css-builder (2 thẻ style) | 01, 02, 04 |
| `assets/countdown-timer.js` | mới: custom element | js-builder | 03, 04 |
| `sections/header-group.json` | thêm section `countdown-timer` ĐẦU nhóm (ảnh: trên Header), mặc định `"disabled": true` để không hiện ngay trên mọi trang; task-planner xác minh khóa `disabled` bằng Shopify Dev MCP, ghi lý do nếu đổi | liquid-builder | 01 |
| `config/settings_schema.json`, `config/settings_data.json` | `countdown_color_scheme` (color_scheme, default scheme-2) — chỉ mục này | liquid-builder | 01 |
| `locales/en.default.json` | đơn vị DAYS/HRS/MIN/SEC, tên vùng, nhãn dừng/tiếp tục, văn bản mốc hết hạn | liquid-builder | 01 (tối thiểu), 05 |
| `locales/en.default.schema.json` | nhãn/info/option setting | liquid-builder | 01, 05 |
| Dùng lại, KHÔNG sửa | `snippets/button.liquid`, `snippets/text-link.liquid`, `snippets/icon.liquid`, `assets/pause.svg`, `assets/play.svg`, `assets/base.css` | — | — |

## 3. Cây block / preset
Không block con. Preset (nếu có) chỉ ghi giá trị khác default. Fixture `templates/index.qa-countdown-timer.json` (gitignored); tài liệu C2: `docs/countdown-timer-liquid.md`, `docs/countdown-timer-js.md`, impact-map.

## 4. Schema (id ổn định)
`heading` (inline_richtext, default "End of season soon") · `layout` (select `center`/`split`, default `split`) · header "Timer" + info múi giờ · `expiration_date` (text, info định dạng `YYYY-MM-DD HH:MM`) · `expiry_behavior` (select `leave_zero`/`hide_timer`/`hide_section`, default `leave_zero`) · `show_inline_timer` (checkbox, true) · header "Button" · `button_label` (text, "Last chance") · `button_link` (url) · `button_style` (select `outline`/`solid`/`link`, default `link`; dùng select, không range) · `connect_with_heading` (checkbox, true). Không có `color_scheme` trong section. Nhãn nguyên văn theo ảnh panel.

## 5. Hợp đồng DOM
`<div class="countdown-timer countdown-timer--{layout} color-{scheme}" …>` (không landmark trùng; tên vùng qua `aria-label` nếu dùng `<section>`/`role=region`: task-planner chọn, ghi lý do) chứa nhóm heading + nút; `<countdown-timer data-end="{epoch giây}" data-expiry="{behavior}">` gồm 4 cặp `<span class="countdown-timer__value">` + `<span class="countdown-timer__unit">`, dấu `:` `aria-hidden`; văn bản ẩn trực quan mô tả mốc hết hạn (`<time datetime>`); `<button class="countdown-timer__toggle" aria-pressed>` icon pause/play + tên qua `t`. Id duy nhất theo `section.id`. Server render sẵn giá trị theo thời điểm render (có thể lệch cache) để giữ chỗ; JS tính lại ngay khi kết nối.

## 6. Hợp đồng CSS (5 tầng)
Tầng 4 `{% stylesheet %}`: split/center/mobile, `tabular-nums`, in hoa, nút. Tầng 5 chỉ khi có giá trị theo instance. Chữ: preset có sẵn (`body-sm` gần nhất, số bold). Màu: class scheme từ `settings.countdown_color_scheme`. Không sửa base.css.

## 7. Hợp đồng JS
Custom element `countdown-timer`: đọc `data-end`; tick `setTimeout` canh giây, chỉ ghi ô đổi; hết giờ áp `data-expiry`; nút dừng `aria-pressed`; dừng khi tab ẩn; `disconnectedCallback` hủy timer + `AbortController`; chịu editor nạp lại, nhiều instance; không sự kiện mới, không chuỗi cứng.

## 8. Asset
`<script defer>` chỉ khi timer render. Không ảnh/LCP.

## 9. Ngân sách
JS ≤ 1,5 KB min (≈ 0,7 KB gzip) · CSS ≤ 2,5 KB min · DOM ≤ 40 node · +1 request (chỉ khi bật) · CLS 0.

## 10. Phạm vi ảnh hưởng
`sections/header-group.json` (mọi trang), `config/settings_*` (+1 setting); kiểm lại announcement-bar + site-header vẫn render.
## 11. Kiểm thử
Ngày gần (2 phút), rỗng, sai, quá khứ, > 99 ngày; 3 kiểu nút × 2 layout × inline/connect; 1440/375/320; scheme 1–3; reduced-motion; forced-colors.

## 12. Rủi ro
- Xác minh `| date: '%s'` parse `YYYY-MM-DD HH:MM` theo múi giờ cửa hàng (MCP) ở T01.
- HTML cache: JS tính lại ngay; khóa rộng ô số.
