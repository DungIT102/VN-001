# overlay-dialog.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/overlay-dialog.liquid`
Liên quan: [overlay-dialog-js.md](overlay-dialog-js.md) · [menu-drawer-liquid.md](menu-drawer-liquid.md) · [theme-liquid.md](theme-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) · kế hoạch `docs/plans/overlay-dialog.md` · báo cáo `docs/reports/overlay-dialog.md`

Snippet này render một thẻ `<dialog>` modal (tiêu đề, nút đóng, thân cuộn được, chân tùy chọn) có 6 biến thể: `drawer-end`, `drawer-start`, `drawer-top` (PRD-37), `modal`, `popup`, `dropdown`. Nó là "nguyên liệu" dùng chung cho cart, search, menu, announcement, newsletter (PRD-03, 05, 07, 09, 10). Viết tay, tầng 3 của kiến trúc CSS (snippet sở hữu markup thì sở hữu CSS). Không có schema, không có setting theo instance. Hành vi mở/đóng nâng cao nằm ở [overlay-dialog-js.md](overlay-dialog-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file này, rồi Biên bản chốt §0 của `docs/plans/overlay-dialog.md`.
- Không có generator ghi đè file này. FR-OD-1, 2, 4, 5 đã áp (FR-TOKENS t02): không còn chú thích `MOVE→base.css` hay giá trị tạm trong file. Snippet nay đọc token của `assets/base.css` và `snippets/css-variables.liquid`; đổi tên token ở đó là gãy snippet này. Giữ [foundation-requests.md](foundation-requests.md) làm bản đối chiếu; xem [base-css.md](base-css.md) và [css-variables-liquid.md](css-variables-liquid.md).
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
| `variant` | string | Không | `drawer-end` | `drawer-end` · `drawer-start` · `drawer-top` · `modal` · `popup` · `dropdown` (mục 4.7, 4.9) |
| `title_hidden` | boolean | Không | false | Ẩn tiêu đề về mặt hình ảnh (thêm `visually-hidden`), trình đọc vẫn đọc |
| `content` | string (HTML) | Không | — | Nội dung thân; truyền bằng `capture` |
| `footer` | string (HTML) | Không | — | Chân; chỉ render khi không blank |
| `header` | string (HTML) | Không | — | (PRD-09) HTML thêm trong thanh trên, in NGAY SAU `<h2>` tiêu đề và TRƯỚC nút đóng; truyền bằng `capture`. Trống → HTML không đổi so với trước (cart, menu, localization, announcement không truyền) |
| `scheme` | string | Không | xem dưới | Id color scheme, ví dụ `scheme-2` |
| `class` | string | Không | — | Class thêm vào `<dialog>` |

Scheme mặc định: biến thể chứa chữ `drawer` → `settings.drawer_color_scheme.id`; còn lại (modal, popup) → `settings.modal_color_scheme.id`. Hai setting này có trong `config/settings_schema.json`.

Đầu ra: một `<dialog>` (không in gì khác). Nơi gọi (Grep `render 'overlay-dialog'` 2026-12-03): `sections/announcement-bar.liquid`, `sections/cart-drawer.liquid`, `sections/search-drawer.liquid`, `snippets/menu-drawer.liquid`, `snippets/localization-form.liquid` (+ fixture gitignored). Chỉ `search-drawer` truyền `header`. Grep lại 2026-12-22 (PRD-19b) còn có thêm: `blocks/_product-media.liquid`, `sections/main-collection.liquid`, `sections/newsletter-popup.liquid`, `snippets/quick-view-dialog.liquid`, và nơi gọi mới `snippets/size-chart.liquid` (`class: 'size-chart'`, variant mặc định `drawer-end`). **Danh sách đủ, Grep 2026-12-26: 13 lượt gọi**, xem mục 9.

**`header` (PRD-09).** Lý do (Biên bản search-drawer §0, lead): thanh trên cần ô nhập cùng hàng nút đóng. Code: `</h2>{% if header != blank %}{{ header }}{% endif %}` viết liền nhau trên một dòng, không thêm khoảng trắng nên khi không truyền thì đầu ra giống hệt cũ (T01-R2: diff 3 trang chỉ thêm section + 1 thuộc tính). **Bẫy:** `header` in thô (không escape): người gọi chịu trách nhiệm; phần tử truyền vào phải tự `flex: 1 1 auto` để nằm giữa tiêu đề ẩn và nút đóng (search-drawer làm ở `.search-drawer__form`). Xem [search-drawer-liquid.md](search-drawer-liquid.md).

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
| `drawer-end` | rộng 100%, cao 100%, bám phải, trượt `translateX(100%)` | `min(var(--stf-size-600),100%)` (`--stf-size-600` = 37.5rem; FR-OD-4) |
| `drawer-start` | như trên, bám trái, `translateX(-100%)` | như trên |
| `modal` | `min(var(--stf-size-1200), 100% - inset)` giữa màn hình, fade | như trái |
| `drawer-top` | rộng 100%, bám đỉnh, cao theo nội dung, trần `100dvh - var(--stf-size-64)`, `translateY(-100%)` (mục 4.9) | như trái |
| `popup` | trải ngang đáy (`margin: auto 0 0`) | `min(var(--stf-size-480), 100% - inset)`, góc dưới-trái cách `gutter` |

### 4.1 Chuyển động
**Vấn đề.** `<dialog>` đổi `display: none` ↔ `block` nên transition thường không chạy. **Giải pháp.** `@starting-style` cho trạng thái đầu khi mở, và `transition: … display …allow-discrete, overlay …allow-discrete` để lúc đóng vẫn chạy hết hiệu ứng. Chỉ `transform` và `opacity` (compositor). Thời lượng/easing: `--stf-od-motion: var(--stf-duration-base) var(--stf-ease-out)` (0.3s, `cubic-bezier(0.32, 0.72, 0, 1)`; token chung trong base.css mục 2, FR-OD-1 đã áp, không còn fallback). **Đã chấp nhận:** backdrop vẫn fade 0.3s khi `prefers-reduced-motion` (chỉ opacity). **Lưu ý:** snippet này không có khối `@media (prefers-reduced-motion)` riêng; báo cáo ghi AC "reduced-motion: không transition transform" đạt (T0204-A). Chưa xác minh cơ chế cụ thể (có thể từ base.css); cần hỏi css-builder.

### 4.2 Khóa cuộn + `scrollbar-gutter`
> **ĐÃ LỖI THỜI từ PRD-10 (2026-12-03):** `scrollbar-gutter: stable` trong luật dưới đây đã gỡ khỏi snippet, nay ở `html` trong base.css. Phương án (c) bên dưới đã được áp (FR-NP-2). Xem 4.2b.

```css
html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden; scrollbar-gutter: stable; }
```
- **Vấn đề:** cuộn nền khi dialog mở; ẩn thanh cuộn làm trang dịch ngang ~15 px (Chromium Windows), CLS 0.002–0.013 đo được.
- **Giải pháp:** CSS thuần, không JS; `scrollbar-gutter: stable` giữ chỗ (Biên bản 2026-11-29, người dùng chọn "b").
- **Ưu:** không cần JS khóa cuộn; CLS 0 khi mở. **Nhược (P2):** drawer-end cách mép phải ~15 px trên thanh cuộn cổ điển (x = 825, w = 600); trang ngắn thêm 15 px khi mở; drawer dịch 15 px khi đóng bằng click (hadRecentInput). **Bẫy:** luật ảnh hưởng MỌI trang có dialog mở, vì selector nằm ở `html`. Xem FR-OD-3.
- **Cách khác:** (a) không gutter: trang dịch 15 px dưới lớp mờ; (c) `html{scrollbar-gutter:stable}` toàn cục: FR-OD-3 tùy chọn, chưa áp.

### 4.2b Cập nhật PRD-10 (2026-12-03): gutter chuyển sang base.css, variant `popup` có đệm 48
**Tên cũ → mới (đổi nơi ở, không đổi tên):** `scrollbar-gutter: stable` không còn trong luật `html:has(dialog[data-overlay-dialog]:modal)` của snippet; nay là `html { scrollbar-gutter: stable }` trong `assets/base.css` ([base-css.md](base-css.md) mục 2.5, FR-NP-2). Luật khóa cuộn hiện chỉ còn `html:has(dialog[data-overlay-dialog]:modal) { overflow: hidden; }`. Đoạn 4.2 ở trên là lịch sử (người dùng chọn "b" 2026-11-29); **code viết tay theo 4.2 vẫn chạy nhưng thừa**.
- **Vấn đề.** Giữ gutter chỉ khi có modal mở khiến header dịch 15 px lúc dialog TỰ MỞ (newsletter-popup), bị tính CLS 0,007 (1440) / 0,011 (375).
- **Giải pháp.** Gutter luôn có ở `html`, bỏ khai báo thừa ở snippet. Người dùng chọn "B" (2026-12-03).
- **Nhược.** Trang ngắn không cuộn trên thanh cuộn cổ điển (Windows) có dải 15 px bên phải; drawer-end bám mép cách phải 15 px ở thanh cuộn cổ điển (đã ghi từ 4.2, chưa đo lại sau FR-NP-2).
- **Variant `popup` từ 48em** (chỉ newsletter-popup dùng; Grep `variant: 'popup'` chỉ thấy `sections/newsletter-popup.liquid`):
  | Luật | Giá trị | Lý do |
  |---|---|---|
  | `.overlay-dialog--popup { --stf-od-pad }` | `var(--stf-space-48)` | đệm 48 bốn phía theo thiết kế (Biên bản T02) |
  | `.overlay-dialog--popup .overlay-dialog__header` | `padding-block-end: 0` | header và body cùng đệm 48 sẽ thành khe 96 |
  | `.overlay-dialog--popup .overlay-dialog__body` | `padding-block-start: var(--stf-space-24)` | tiêu đề → mô tả 24 (thiết kế ~30) |
  Đo (lead, T02 vòng 2): popup 1440 cao 424, đệm trên 48; cart/search drawer vẫn đệm 16/32, không đổi. Dưới 48em popup giữ đệm cũ.
- **Bẫy.** `localization-form` đọc giá trị ĐẦU của `--stf-od-pad` làm margin âm ([impact-map.md](impact-map.md) dòng PRD-06): luật mới chỉ gán lại biến trong `.overlay-dialog--popup`, không chạm các variant khác.

### 4.3 Backdrop
`background: var(--stf-overlay-backdrop-color)` (= `rgb(0 0 0 / var(--stf-overlay-backdrop-opacity))`, FR-OD-2) + `backdrop-filter: var(--stf-overlay-backdrop-filter,none)`. Màu đen cố định vì dùng `--stf-scheme-text` sẽ ra lớp phủ trắng ở scheme tối. **FR-OD-5 (đổi có chủ đích):** blur = 0 nay ra `none` thay vì `blur(0px)`, nên không còn lớp lọc/backdrop root khi merchant tắt blur; blur mặc định 12 vẫn là `blur(12px)`. Hai biến này do css-variables phát; `--stf-overlay-backdrop-blur` vẫn còn (script QA đọc).

### 4.4 forced-colors
`@media (forced-colors: active)`: dialog có viền `CanvasText`, nút đóng viền `ButtonText` (vì ngoài forced-colors nút không viền).

### 4.5 Nút đóng
36px (`--stf-size-36`), tròn, nền `--stf-scheme-bg-secondary`, **không viền**. Biên bản dòng 12: viền bằng `--stf-scheme-border` chỉ ~1.24:1 nên bỏ; nhận diện bằng icon X (14.56:1, đủ WCAG 1.4.11). Lệch ảnh thiết kế: nút luôn ở bên phải (ảnh Cart để trái). `align-self: flex-start` giữ nút ở đỉnh khi tiêu đề xuống nhiều dòng.

### 4.6 Bẫy CSS
- Token đang dùng: `--stf-duration-base`, `--stf-ease-out` (`--stf-od-motion`), `--stf-overlay-backdrop-color`, `--stf-overlay-backdrop-filter` (`.overlay-dialog::backdrop`), `--stf-size-600` (rộng drawer). Giá trị 600 px (37.5rem) vẫn chờ designer xác nhận.
- `margin` của drawer/popup ghi đè `margin:auto` của base.css; xóa sẽ làm panel nhảy ra giữa.
- `overflow-wrap: anywhere` ở body để không cuộn ngang ở 320px.
- **Ring focus của body vẽ vào trong (PRD-05b, fix `8f1e51e`).** `.overlay-dialog__body:focus-visible { outline-offset: calc(-1 * var(--stf-border-bold)) }`.
  - **Vấn đề.** Body có `tabindex="0"` (để cuộn bằng bàn phím) và phủ kín panel của drawer. Ring toàn cục của base.css là `outline: var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset: 2px` (vẽ RA NGOÀI 2px), nên viền bị viewport/`overflow: hidden` của dialog cắt: focus không nhìn thấy (WCAG 2.4.7). Phát hiện bởi a11y-auditor ở T04 của PRD-05b (P1).
  - **Giải pháp.** Offset âm bằng đúng độ dày viền (2px) → ring nằm vừa trong body. Dùng token `--stf-border-bold`, không số thô.
  - **Ưu.** Sửa gốc ở file dùng chung, mọi dialog có body phủ kín đều được; không cần luật riêng ở từng nơi gọi. **Nhược.** Ngoại lệ có chủ đích với "không sửa overlay-dialog" của kế hoạch PRD-05b (người dùng "ok" 2026-12-01); file dùng chung R2 nên phải kiểm lại announcement-bar modal (impact-map). Ring nay ở trong, đè lên nội dung mép body.
  - **Cách khác.** Luật riêng trong `menu-drawer` (`.menu-drawer .overlay-dialog__body:focus-visible`): không được ghi nhận lý do loại; Biên bản chọn "sửa gốc". Cần hỏi lead nếu muốn xác nhận.
  - Đã kiểm: modal announcement-bar 1440/375 — ĐẠT (báo cáo block, "Tích hợp").

### 4.7 PRD-22: biến thể `dropdown` và class `overlay-dialog--compact`
| Thứ | Cách dùng | Ai dùng |
|---|---|---|
| `variant: 'dropdown'` | Người gọi phải đặt `--stf-od-anchor` = `anchor-name` của nút mở. Có anchor positioning: menu neo dưới nút, tiêu đề ẩn khỏi mắt (vẫn là tên dialog), nút đóng chỉ hiện khi có focus. Không có: bảng trượt đáy đủ tiêu đề và nút đóng | menu sắp xếp ở `main-collection` (truyền `scheme` của drawer vì biến thể không chứa chữ `drawer`) |
| `class: 'overlay-dialog--compact'` | Tiêu đề nhỏ in hoa, không kẻ dưới đầu bảng, nền không làm nhòe | bảng lọc ở `main-collection` |

**Vị trí menu.** Ở dưới nút khi đủ chỗ; lật lên khi dưới thiếu và trên đủ; hai phía đều thiếu thì ở dưới, thu chiều cao và cuộn (`position-try-fallbacks`, `@position-try --stf-od-fit`). Đặt `max-height` ở trạng thái gốc sẽ làm trình duyệt không bao giờ lật.

| Lựa chọn (chữ tiêu đề bảng lọc, lead 12-24) | Được | Mất |
|---|---|---|
| Biến thể `--compact` trong snippet (chọn) | Không chép preset của `base.css`, ít byte hơn | Thêm một class công khai |
| Luật `:where` ở drawer-start chép preset h2 và nút chỉnh tiêu đề (bản đầu, đã bỏ) | Không thêm class | Trùng lặp, nhiều byte hơn |

**Bẫy.** Selector hai class của `--compact` phải thắng preset `h2` của `base.css`. Cả hai thứ mới đều chỉ thêm luật, dialog khác không đổi.
**Phụ thuộc ngược:** `collection-facets.js` và `collection-facets-update.js` dựa vào việc `overlay-dialog.js` trả focus đúng một task sau `close` ([overlay-dialog-js.md](overlay-dialog-js.md)).
**Chưa kiểm:** Safari/iPhone thật (WebKit hiện vòng focus khi mở bằng chuột hoặc chạm, dialog nào có `autofocus` cũng vậy).

### 4.8 FIX-69: chữ phóng to 200 % (2026-12-26)

**Cột của panel: `grid-template-columns: minmax(0, 1fr)`, mọi biến thể.**
- **Vấn đề.** Panel là grid không khai cột thì cột là `auto`: đầu hoặc chân hộp thoại rộng bao nhiêu, cột giãn theo bấy nhiêu. Ngăn tìm kiếm ở 375px, chữ 200 % (Chromium): nội dung rộng 493 trong hộp 401, nút Close nằm ở x 381–453, ngoài màn hình.
- **Giải pháp.** `minmax(0, 1fr)` cho cột co nhỏ hơn nội dung, nên panel luôn rộng bằng hộp thoại.
- **Ai hưởng.** Cả 13 lượt gọi (mục 9), rõ nhất là `search-drawer` vì có ô nhập trong đầu hộp. Chữ 100 %: kích thước không đổi.
- **Mất.** Phần tử con không co được thì tự tràn trong panel, không còn kéo panel rộng theo.

**Popup dưới 48em: cả hộp thoại cuộn thành một khối.** Vấn đề: popup nhận tin ở chữ 200 %, cao 600: phần đầu cao 568 trong khung 536, thân chỉ còn 64px, ô email bị che. Bốn khai báo trong `@media (width < 48em)`:

| Khai báo | Đặt ở | Vì sao |
|---|---|---|
| `overflow-y: auto` | `.overlay-dialog--popup` | Hộp thoại là vùng cuộn, thay cho `overflow: hidden` |
| `scroll-padding-block-end: var(--stf-bh-md)` | `.overlay-dialog--popup` | Firefox không cuộn tới ô đang focus nếu ô đã lộ một phần: ở 375×900, chữ 200 %, ô email bị cắt 8px. Khoảng đệm 44px buộc nó cuộn đủ |
| `flex-shrink: 0` | `__panel` | Không có nó, panel co lại cho vừa hộp và hộp không có gì để cuộn |
| `overscroll-behavior: auto` | `__body` | Thân không còn cuộn dọc nhưng vẫn mang `contain`, có thể chặn con lăn chuột, không cho tới hộp thoại |

| Lựa chọn | Được | Mất |
|---|---|---|
| **`<dialog>` cuộn, chỉ dưới 48em (chọn)** | Focus đầu tiên vẫn vào nút Close; popup từ 48em không đổi | Dưới 48em, nội dung cao hơn khung thì Close và chân cuộn theo. Mở bằng `showModal()` thì Esc vẫn đóng |
| Panel cuộn | Cũng cuộn cả khối | Trên Chromium, focus đầu tiên rơi vào panel thay vì Close |
| `<dialog>` cuộn ở mọi bề rộng | Không cần `@media` | Popup có ảnh ở 1440×600 và 1366×640, chữ 100 %: thanh cuộn chuyển sang hộp thoại, đầu hộp hẹp 15px (480 còn 465), Close trôi khi cuộn |

Lead chấp nhận việc Close cuộn theo, vì dùng được biểu mẫu quan trọng hơn. `em` trong `@media` tính theo cỡ chữ mặc định của trình duyệt: 48em là 768px ở cỡ 16px, là 1536px khi khách đặt cỡ 32px.

**Đã kiểm trên trang tĩnh** (Chromium, Firefox, WebKit): kích thước ở chữ 100 % không đổi, có ca popup có ảnh; popup ở chữ 200 % 12/12 ca, có con lăn chuột; axe 72/72; nơi gọi 36/36. **Trang thật** (Chromium, 375 và 320, chữ 100 % và 200 %): 136 ca, axe 0 vi phạm, Close luôn trong khung: popup nhận tin, tìm kiếm, giỏ, menu kiểu Below, lọc, sắp xếp, chọn quốc gia ở chân trang, thanh thông báo, thư viện ảnh, xem nhanh, video sản phẩm, menu kiểu Sidebar, bảng cỡ. Riêng bảng cỡ: bảng số đo rộng hơn khung nên thân hộp cuộn ngang như trước, phím mũi tên tới được cột cuối; người dùng duyệt giữ (2026-12-26), WCAG 1.4.10 miễn cho bảng dữ liệu. Popup thử thêm trên Firefox: focus đầu vào Close, ô email và nút gửi hiện trọn, Esc đóng. **Chưa kiểm:** popup báo lỗi, WebKit trên trang thật, NVDA/VoiceOver, điện thoại thật. **Còn lại (P2):** Chromium, popup chữ 200 % có thêm một điểm dừng Tab trên chính hộp thoại.

### 4.9 PRD-37: biến thể `drawer-top` và `--stf-od-scroll-pad` (2026-12-28)
Nguồn: kế hoạch `docs/plans/home-upgrade-10.md` (mục 0, mục 2), Task.08. Nơi dùng: chỉ `sections/search-drawer.liquid`.

**Vấn đề.** Theo video thiết kế, ô tìm kiếm là bảng trắng thả từ trên xuống, ngang cả trang, thay cho ngăn bên phải.

**Giải pháp.** Thêm một biến thể, chỉ thêm luật, biến thể cũ không đổi.
| Luật | Vì sao (chú thích code) |
|---|---|
| `--stf-od-pad` ngang `max(min(layout-padding, 6vw), (100% - var(--stf-container-xl)) / 2)` | đầu và thân thẳng hàng với khung xl của trang |
| `--stf-od-pad` dọc `min(var(--stf-space-16), 2dvh)`, nút đóng `min(var(--stf-size-44), 14vw)` | chữ 200% trong cửa sổ hẹp hoặc thấp không làm đầu hộp và nút to gấp đôi; từ rộng 320px nút vẫn ≥ 44px |
| `max-height: calc(100dvh - var(--stf-size-64))` | chừa một dải nền bên dưới |
| `::backdrop { backdrop-filter: none }` | không làm mờ nền (nặng trên điện thoại, đã quyết 2026-12-23) |
| `.overlay-dialog__body { padding-block: 0 }` | phần dính của nơi gọi chạm được hai mép; nội dung tự lo khoảng cách |

Scheme mặc định là `drawer_color_scheme` (tên có chữ `drawer`); `search-drawer` truyền `scheme` riêng của section.

**`--stf-od-scroll-pad`** (biến công khai). `.overlay-dialog__body` nhận `scroll-padding-block: var(--stf-od-scroll-pad, auto)`.
| Biến | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-od-scroll-pad` | chừa chỗ cho phần dính trong thân hộp, để mục được focus không nằm dưới nó | `auto` | `.search-drawer`: `calc(var(--stf-size-64) + var(--stf-size-4)) var(--stf-size-80)`; trong `@media (max-height: 40em)` vế dưới là `0` |

**Ưu.** Một khung `<dialog>` cho cả ngăn tìm kiếm, không viết hộp thoại riêng. **Nhược.** Thêm CSS cho mọi trang dùng snippet; `search-drawer` còn phải viết CSS kết quả trong section.

### 4.10 Byte sau PRD-37
`css-size.cjs` (2026-12-28): **5.448 B min / 1.452 B gzip** (ở ba96d9be: 4.801 / 1.335). **Vượt trần 5.120 B** đã duyệt 2026-12-26 (mục 7); không thấy lượt duyệt trần mới trong kế hoạch hay task PRD-37. Cần lead hoặc người dùng quyết.

## 5. JavaScript
Snippet không có JS riêng; xem [overlay-dialog-js.md](overlay-dialog-js.md).

## 6. Khả năng truy cập
Đã đo (báo cáo): axe 0 vi phạm, 16 ô × Chromium + WebKit (T07-A1); icon X 14.56:1 trên nền nút; Tab ×15 không ra nền; Lighthouse a11y 100 (home). **Chờ người:** NVDA/VoiceOver (AC-T07-A2) ở mốc template. FIX-69 (2026-12-26): kết quả ở mục 4.8.

## 7. Hiệu năng
| Hạng mục | Ngân sách | Số đo |
|---|---|---|
| CSS snippet (min) | 2.8 KB (nâng từ 1.5 KB theo người dùng) | **2.721 B min / 890 B gzip** (đo 2026-12-01 bằng `tools/qa/minify-stylesheet.cjs`, sau luật ring body +85 B so với 2636 B; trước FR-TOKENS: 2712 B) |
| CSS snippet (min), đo lại 2026-12-26 bằng `tools/qa/css-size.cjs` | Trần 5 KB (5.120 B), người dùng duyệt 2026-12-26; trần 2.8 KB ở dòng trên hết hiệu lực | **4.801 B min / 1.335 B gzip** sau FIX-69; ngay trước đó 4.534 / 1.286 |
| DOM | ≤ 10 node/instance | 8 node không footer / 9 có footer (đếm tay từ markup, tính cả `<span class="icon">` và `<svg>`; chưa đo bằng công cụ) |
| CLS | 0 | 0 (không tính hadRecentInput) |
| Long task mở lần đầu (375, CPU 4×) | ≤ 150 ms | trung vị 69–90 ms, max 141 ms; từ lần 2: 17/18 chu kỳ 0 long task |
Nguyên nhân long task: Layout lần đầu của cây dialog + cache chữ, không do blur/transition (đo tách).

## 8. Trạng thái biên
| Trường hợp | Hành vi |
|---|---|
| `footer` blank | Không in `.overlay-dialog__footer`; lưới panel vẫn 3 hàng, hàng cuối cao 0 |
| `title_hidden` | Tên vẫn có; nút đóng dồn phải nhờ `margin-inline-start:auto` |
| Nội dung dài | Chỉ body cuộn; header/footer cố định. **Ngoại lệ:** `popup` dưới 48em cuộn cả khối (mục 4.8) |
| `title` trống | Dialog mất tên truy cập: **lỗi người gọi** |

## 9. Phạm vi ảnh hưởng
Chi tiết ở [impact-map.md](impact-map.md). Nơi gọi (Grep `render 'overlay-dialog'` 2026-12-01): `sections/announcement-bar.liquid`, `snippets/menu-drawer.liquid` (hai kiểu; ghi đè `.overlay-dialog__header|__close|__title|__body` trong `.menu-drawer`, xem [menu-drawer-liquid.md](menu-drawer-liquid.md)), `sections/qa-overlay-dialog.liquid` (fixture, gitignored). Mức R2. Luật ring body của PRD-05b áp cho mọi nơi gọi: kiểm modal announcement-bar. Luật `html:has(dialog[data-overlay-dialog]:modal)` ảnh hưởng mọi trang có dialog mở. PRD-10: thêm nơi gọi `sections/newsletter-popup.liquid` (`variant: 'popup'`, Grep 2026-12-04; nơi duy nhất dùng variant này): kiểm lại cart, search, menu, localization không đổi (T02-R2 đã kiểm). PRD-09: thêm nơi gọi `sections/search-drawer.liquid` với tham số `header` (R2): kiểm lại cart-drawer, menu-drawer, localization không đổi HTML khi không truyền. Ghi nhận T06: trên trang KHÔNG cuộn có thanh cuộn cổ điển (Windows), mở dialog làm header dịch 15 px (cart cùng hiện tượng, CLS 0 vì `hadRecentInput`); người dùng chỉ ghi nhận, không FR. P2: `overlay-dialog__body` có `tabindex=0` thành điểm dừng Tab không tên (nợ mốc template). Tên khóa `accessibility.close` dùng chung locale.

PRD-19b (2026-12-22): thêm nơi gọi `snippets/size-chart.liquid`. Nó đè `.size-chart .overlay-dialog__title` (cỡ chữ, viết hoa) và đặt `overflow-wrap: normal` cho ô bảng để chống `overflow-wrap: anywhere` của body. Đổi `__title` hoặc `__body` thì kiểm lại [size-chart-liquid.md](size-chart-liquid.md).

**Danh sách đủ (Grep 2026-12-26, 13 lượt gọi, không tính fixture):** `announcement-bar`, `cart-drawer`, `main-collection` (2 lượt: bảng lọc, sắp xếp), `newsletter-popup`, `search-drawer`; `_gallery-image`, `_product-media`, `_product-videos`; `localization-form`, `menu-drawer`, `quick-view-dialog`, `size-chart`. Chỉ `newsletter-popup` dùng `popup`.

**Bẫy (FIX-69).** Dưới 48em, thân popup không cuộn dọc nữa: JS đọc `scrollTop` của `.overlay-dialog__body` trong popup luôn được 0, phải đọc ở `<dialog>`. Hiện chưa có JS nào làm vậy với popup.

**PRD-37 (Grep `render 'overlay-dialog'` 2026-12-28, 13 lượt gọi, không tính fixture, thay danh sách trên):** `announcement-bar`, `cart-drawer`, `newsletter-popup`, `search-drawer` (`drawer-top`), `shoppable-gallery` (`modal`, class `s-shoppable-gallery__dialog`); `_product-media`, `_product-videos`; `facet-dialogs` (2 lượt), `localization-form`, `menu-drawer`, `quick-view-dialog`, `size-chart`. `shoppable-gallery` đè class `overlay-dialog__*` dưới class riêng (lead nhận là ngoại lệ, gộp khi refactor).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Mở fixture `?view=qa-overlay-dialog`, bấm nút mở từng biến thể ở 1440 và 375: drawer cao 100% bám mép; ở 375 drawer rộng 375 (360 nếu có gutter cổ điển).
3. Đo phần stylesheet bằng `tools/qa/css-size.cjs`: hiện 5448 B min, **đang vượt** trần 5120 B (người dùng duyệt 2026-12-26), xem mục 4.10.
4. Axe trên dialog mở: 0 vi phạm.
5. Mở/đóng trên Chromium: CLS 0; Esc đóng và focus về nút mở.
6. Tắt `command` (xóa `HTMLButtonElement.prototype.command`) → vẫn mở/đóng (fallback JS).
8. (PRD-09) Render không `header`: HTML thanh trên khớp bản cũ (không dư khoảng trắng giữa `</h2>` và `<button`). Render drawer search: ô nhập nằm giữa tiêu đề ẩn và nút đóng.
7. Ring body: mở drawer, Tab tới body (khi nội dung cuộn được; body có `tabindex="0"`): ring 2px nằm TRONG panel, cạnh trên/dưới/trái/phải đều thấy (không bị cắt) ở 1440 và 375; `getComputedStyle(body).outlineOffset` = `-2px`. Kiểm lại modal announcement-bar.
9. (FIX-69) Ngăn tìm kiếm, 375px, chữ 200 %, cao 600 và 900: `dialog.scrollWidth` không lớn hơn `clientWidth`, nút Close nằm trọn trong khung.
10. (FIX-69) Popup nhận tin, chữ 200 %, 320 và 375, cao 600 và 900: mới mở thì focus ở Close và Close hiện; Tab tới ô email và nút gửi thì mỗi cái hiện trọn; lăn chuột trên chữ thì hộp cuộn; 0 cuộn ngang.
11. (FIX-69) Popup **có ảnh**, 1440×600 và 1366×640, chữ 100 %: đầu hộp rộng 480px, chỉ thân cuộn, Close đứng yên. Phải để trình duyệt hiện thanh cuộn: chế độ headless ẩn nó nên không thấy lỗi.
12. (PRD-37) Mở tìm kiếm ở 1440 và 375: hộp bám đỉnh, rộng bằng cửa sổ, chiều cao ≤ cửa sổ trừ 64px, nền không mờ nhòe; Tab qua kết quả không có mục nào bị hàng tab che hết.

## Câu hỏi mở
1. Kích thước drawer 37.5rem, popup 30rem, modal 75rem chỉ là ước lượng từ ảnh: designer xác nhận (spec Q2).
2. Cơ chế reduced-motion cụ thể (xem 4.1): css-builder xác nhận.
3. Lý do chọn `border-bottom` header chỉ cho drawer (`--stf-od-line` chỉ đặt ở drawer) chưa được ghi nhận: hỏi css-builder/designer.

Cập nhật tài liệu này khi: đổi tham số, đổi hợp đồng DOM, FR-OD-1..5 đổi (đã áp 2026-11-29), hoặc designer chốt kích thước.
