# overlay-dialog.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/overlay-dialog.liquid`
Liên quan: [overlay-dialog-js.md](overlay-dialog-js.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/overlay-dialog.md` · báo cáo `docs/reports/overlay-dialog.md`

Snippet này render một thẻ `<dialog>` modal (tiêu đề, nút đóng, thân cuộn được, chân tùy chọn) có 4 biến thể. Nó là "nguyên liệu" dùng chung cho cart, search, menu, announcement, newsletter (PRD-03, 05, 07, 09, 10). Viết tay, tầng 3 của kiến trúc CSS (snippet sở hữu markup thì sở hữu CSS). Không có schema, không có setting theo instance. Hành vi mở/đóng nâng cao nằm ở [overlay-dialog-js.md](overlay-dialog-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file này, rồi Biên bản chốt §0 của `docs/plans/overlay-dialog.md`.
- Không có generator ghi đè file này. Nhưng các dòng chú thích `MOVE→base.css` (FR-OD-1, 2, 4) sẽ bị XÓA/ĐỔI khi chủ dự án áp dụng FR tương ứng; giữ [foundation-requests.md](foundation-requests.md) làm bản đối chiếu.
- Hợp đồng DOM (mục 3) là hợp đồng với JS và với mọi nơi dùng: đổi tên class/thuộc tính `data-overlay-dialog` là gãy cả JS lẫn luật khóa cuộn.

## 1. Vì sao dùng `<dialog>` + Invoker Commands
**Vấn đề.** Cart, search, menu... cần cùng một lớp phủ: nền bị vô hiệu (inert), focus bị giữ trong lớp phủ, Esc đóng, trả focus về nút mở. Mỗi block tự viết sẽ lặp JS và dễ sai a11y.

**Giải pháp.** `<dialog>` gốc mở bằng `showModal()`; nút mở khai báo `command="show-modal" commandfor="<id>"` (Invoker Commands) nên không cần JS ở trình duyệt mới. Trình duyệt tự làm top layer (không cần `z-index`), `::backdrop`, inert nền, bẫy focus, Esc.

**Ưu điểm.** Ít JS (582 B gzip, xem [overlay-dialog-js.md](overlay-dialog-js.md)); a11y do trình duyệt đảm nhiệm.
**Nhược điểm.** `<dialog>` có style mặc định của trình duyệt phải ghi đè (width, padding, border, max-size, margin). `@starting-style` và `allow-discrete` chưa có ở trình duyệt cũ: chỉ mất hiệu ứng, không mất chức năng (kế hoạch §12).

**Cách khác đã cân nhắc (Biên bản §0).**
| Phương án | Vì sao loại |
|---|---|
| Popover API | Không modal, không bẫy focus, nền không inert |
| `<div role="dialog">` + JS tự bẫy focus | JS gấp khoảng 3 lần, tái phát minh thứ trình duyệt đã có |

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | string | Có | — | Id dialog, duy nhất trong trang. Id tiêu đề là `<id>-title` |
| `title` | string | Có | — | Chuỗi **đã dịch**. Là tên truy cập của dialog (`aria-labelledby`); **không để trống** |
| `variant` | string | Không | `drawer-end` | `drawer-end` · `drawer-start` · `modal` · `popup` |
| `title_hidden` | boolean | Không | false | Ẩn tiêu đề về mặt hình ảnh (thêm `visually-hidden`), trình đọc vẫn đọc |
| `content` | string (HTML) | Không | — | Nội dung thân; truyền bằng `capture` |
| `footer` | string (HTML) | Không | — | Chân; chỉ render khi không blank |
| `scheme` | string | Không | xem dưới | Id color scheme, ví dụ `scheme-2` |
| `class` | string | Không | — | Class thêm vào `<dialog>` |

Scheme mặc định: biến thể chứa chữ `drawer` → `settings.drawer_color_scheme.id`; còn lại (modal, popup) → `settings.modal_color_scheme.id`. Hai setting này có trong `config/settings_schema.json`.

Đầu ra: một `<dialog>` (không in gì khác). Nơi gọi hiện tại (Grep): chỉ fixture `sections/qa-overlay-dialog.liquid` (gitignored). Nơi dùng sau: PRD-03, 05, 07, 09, 10.

Ví dụ gọi (trích `{% doc %}` của file):
```liquid
{%- capture dialog_body -%}<p>Body</p>{%- endcapture -%}
{%- render 'overlay-dialog', id: 'cart-dialog', title: 'Cart', content: dialog_body -%}
```
Nút mở (đặt ở file nơi dùng):
```html
<button type="button" command="show-modal" commandfor="cart-dialog" aria-haspopup="dialog">…</button>
```
**Bẫy:** nút phải có `type="button"`. Nếu không, trong form nó là nút submit; và JS fallback không `preventDefault` (xem [overlay-dialog-js.md](overlay-dialog-js.md)).

## 3. Hợp đồng DOM
```
<dialog id class="overlay-dialog overlay-dialog--{variant} color-{scheme}" aria-labelledby="{id}-title" data-overlay-dialog>
  .overlay-dialog__panel
    .overlay-dialog__header  → h2#{id}-title.overlay-dialog__title  +  button.overlay-dialog__close[command=close]
    .overlay-dialog__body[tabindex=0]
    [.overlay-dialog__footer]
```
| Chọn thế này | Lý do (đã ghi nhận) |
|---|---|
| `<h2>` cho tiêu đề | Thứ tự heading trong dialog; tên dialog lấy từ nó |
| Nút đóng `command="close" commandfor=<id>` | Cùng cơ chế Invoker, JS fallback xử lý chung |
| `aria-label="{{ 'accessibility.close' \| t }}"` | Mọi chuỗi qua `t`; xem [en-default-json.md](en-default-json.md) |
| `data-overlay-dialog` | Móc cho JS và luật khóa cuộn; chỉ dialog có thuộc tính này được JS quản |
| Body `tabindex="0"` | Axe `scrollable-region-focusable`. Đánh đổi (người dùng "ok" 2026-11-29): thêm một điểm dừng Tab, kể cả khi nội dung không cuộn |
| Panel lấp đầy dialog | JS coi click có target là chính `<dialog>` là click backdrop |

## 4. CSS: nhà của từng quy tắc
| Tầng | Có trong file không | Nội dung |
|---|---|---|
| 1 base.css | Không (chỉ đọc) | Token `--stf-size-*`, reset `dialog { margin:auto; … }` — snippet chỉ ghi đè margin |
| 2a css-variables | Không (chỉ đọc) | `--stf-overlay-backdrop-blur`, `--stf-overlay-backdrop-opacity` |
| 3 snippet `{% stylesheet %}` | Có | Toàn bộ luật |
| 5 `{% style %}` | Không | Không có setting theo instance |

Biến dùng (đã đọc trong code): `--stf-layout-gutter`, `--stf-layout-padding`, `--stf-space-16`, `--stf-size-36`, `--stf-size-480`, `--stf-size-1200`, `--stf-radius-full`, `--stf-border-thin`, `--stf-scheme-border`, `--stf-scheme-bg-secondary`, `--stf-overlay-backdrop-blur`, `--stf-overlay-backdrop-opacity`. Biến nội bộ: `--stf-od-motion`, `--stf-od-inset` (= 2 × gutter), `--stf-od-pad`, `--stf-od-from`, `--stf-od-line`.

Bảng biến thể:
| Biến thể | < 48em | ≥ 48em |
|---|---|---|
| `drawer-end` | rộng 100%, cao 100%, bám phải, trượt `translateX(100%)` | `min(37.5rem,100%)` |
| `drawer-start` | như trên, bám trái, `translateX(-100%)` | như trên |
| `modal` | `min(var(--stf-size-1200), 100% - inset)` giữa màn hình, fade | như trái |
| `popup` | trải ngang đáy (`margin: auto 0 0`) | `min(var(--stf-size-480), 100% - inset)`, góc dưới-trái cách `gutter` |

### 4.1 Chuyển động
**Vấn đề.** `<dialog>` đổi `display: none` ↔ `block` nên transition thường không chạy. **Giải pháp.** `@starting-style` cho trạng thái đầu khi mở, và `transition: … display …allow-discrete, overlay …allow-discrete` để lúc đóng vẫn chạy hết hiệu ứng. Chỉ `transform` và `opacity` (compositor). Thời lượng/easing đọc `var(--stf-overlay-duration,.3s)` và `var(--stf-overlay-ease,…)`: token chưa có trong base.css nên fallback đang là giá trị thật (FR-OD-1). **Đã chấp nhận:** backdrop vẫn fade 0.3s khi `prefers-reduced-motion` (chỉ opacity). **Lưu ý:** snippet này không có khối `@media (prefers-reduced-motion)` riêng; báo cáo ghi AC "reduced-motion: không transition transform" đạt (T0204-A). Chưa xác minh cơ chế cụ thể (có thể từ base.css); cần hỏi css-builder.

### 4.2 Khóa cuộn + `scrollbar-gutter`
```css
html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden; scrollbar-gutter: stable; }
```
- **Vấn đề:** cuộn nền khi dialog mở; ẩn thanh cuộn làm trang dịch ngang ~15 px (Chromium Windows), CLS 0.002–0.013 đo được.
- **Giải pháp:** CSS thuần, không JS; `scrollbar-gutter: stable` giữ chỗ (Biên bản 2026-11-29, người dùng chọn "b").
- **Ưu:** không cần JS khóa cuộn; CLS 0 khi mở. **Nhược (P2):** drawer-end cách mép phải ~15 px trên thanh cuộn cổ điển (x = 825, w = 600); trang ngắn thêm 15 px khi mở; drawer dịch 15 px khi đóng bằng click (hadRecentInput). **Bẫy:** luật ảnh hưởng MỌI trang có dialog mở, vì selector nằm ở `html`. Xem FR-OD-3.
- **Cách khác:** (a) không gutter: trang dịch 15 px dưới lớp mờ; (c) `html{scrollbar-gutter:stable}` toàn cục: FR-OD-3 tùy chọn, chưa áp.

### 4.3 Backdrop
`background: color-mix(in srgb, black calc(opacity*100%), transparent)` + `backdrop-filter: blur()`. Màu đen là tạm (FR-OD-2): dùng `--stf-scheme-text` sẽ ra lớp phủ trắng ở scheme tối. Blur luôn bật kể cả = 0 (`blur(0px)` vẫn tạo lớp lọc); FR-OD-5 sửa ở css-variables.

### 4.4 forced-colors
`@media (forced-colors: active)`: dialog có viền `CanvasText`, nút đóng viền `ButtonText` (vì ngoài forced-colors nút không viền).

### 4.5 Nút đóng
36px (`--stf-size-36`), tròn, nền `--stf-scheme-bg-secondary`, **không viền**. Biên bản dòng 12: viền bằng `--stf-scheme-border` chỉ ~1.24:1 nên bỏ; nhận diện bằng icon X (14.56:1, đủ WCAG 1.4.11). Lệch ảnh thiết kế: nút luôn ở bên phải (ảnh Cart để trái). `align-self: flex-start` giữ nút ở đỉnh khi tiêu đề xuống nhiều dòng.

### 4.6 Bẫy CSS
- Chú thích `MOVE→base.css` trong file: FR-OD-1 (duration, ease), FR-OD-2 (màu backdrop), FR-OD-4 (rộng drawer 37.5rem chưa có token). Giá trị `37.5rem` chờ designer xác nhận.
- `margin` của drawer/popup ghi đè `margin:auto` của base.css; xóa sẽ làm panel nhảy ra giữa.
- `overflow-wrap: anywhere` ở body để không cuộn ngang ở 320px.

## 5. JavaScript
Snippet không có JS riêng; xem [overlay-dialog-js.md](overlay-dialog-js.md).

## 6. Khả năng truy cập
Đã đo (báo cáo): axe 0 vi phạm, 16 ô × Chromium + WebKit (T07-A1); icon X 14.56:1 trên nền nút; Tab ×15 không ra nền; Lighthouse a11y 100 (home). **Chờ người:** NVDA/VoiceOver (AC-T07-A2) ở mốc template.

## 7. Hiệu năng
| Hạng mục | Ngân sách | Số đo |
|---|---|---|
| CSS snippet (min) | 2.8 KB (nâng từ 1.5 KB theo người dùng) | 2712 B min · 913 B gzip |
| DOM | ≤ 10 node/instance | 8 node không footer / 9 có footer (đếm tay từ markup, tính cả `<span class="icon">` và `<svg>`; chưa đo bằng công cụ) |
| CLS | 0 | 0 (không tính hadRecentInput) |
| Long task mở lần đầu (375, CPU 4×) | ≤ 150 ms | trung vị 69–90 ms, max 141 ms; từ lần 2: 17/18 chu kỳ 0 long task |
Nguyên nhân long task: Layout lần đầu của cây dialog + cache chữ, không do blur/transition (đo tách).

## 8. Trạng thái biên
| Trường hợp | Hành vi |
|---|---|
| `footer` blank | Không in `.overlay-dialog__footer`; lưới panel vẫn 3 hàng, hàng cuối cao 0 |
| `title_hidden` | Tên vẫn có; nút đóng dồn phải nhờ `margin-inline-start:auto` |
| Nội dung dài | Chỉ body cuộn; header/footer cố định |
| `title` trống | Dialog mất tên truy cập: **lỗi người gọi** |

## 9. Phạm vi ảnh hưởng
Chi tiết ở [impact-map.md](impact-map.md). Nay R0 (chỉ fixture); R2 khi PRD-03.. gọi. Luật `html:has(dialog[data-overlay-dialog]:modal)` ảnh hưởng mọi trang có dialog mở. Tên khóa `accessibility.close` dùng chung locale.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Mở fixture `?view=qa-overlay-dialog`, bấm nút mở từng biến thể ở 1440 và 375: drawer cao 100% bám mép; ở 375 drawer rộng 375 (360 nếu có gutter cổ điển).
3. Minify phần stylesheet: ≤ 2867 B (trần đã chốt).
4. Axe trên dialog mở: 0 vi phạm.
5. Mở/đóng trên Chromium: CLS 0; Esc đóng và focus về nút mở.
6. Tắt `command` (xóa `HTMLButtonElement.prototype.command`) → vẫn mở/đóng (fallback JS).

## Câu hỏi mở
1. Kích thước drawer 37.5rem, popup 30rem, modal 75rem chỉ là ước lượng từ ảnh: designer xác nhận (spec Q2).
2. Cơ chế reduced-motion cụ thể (xem 4.1): css-builder xác nhận.
3. Lý do chọn `border-bottom` header chỉ cho drawer (`--stf-od-line` chỉ đặt ở drawer) chưa được ghi nhận: hỏi css-builder/designer.

Cập nhật tài liệu này khi: đổi tham số, đổi hợp đồng DOM, FR-OD-1..5 được áp dụng, hoặc designer chốt kích thước.
