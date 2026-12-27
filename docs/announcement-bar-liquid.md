# announcement-bar.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/announcement-bar.liquid`
Liên quan: [header-group-json.md](header-group-json.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) (FR-AB-1..3) · kế hoạch `docs/plans/announcement-bar.md` · báo cáo `docs/reports/announcement-bar.md`

Section thanh thông báo trên đầu mọi trang (PRD-03). Viết tay, không sinh bằng script. Nó không tự vẽ carousel hay modal: nó **ghép** hai snippet có sẵn là `carousel` (variant `bar`) và `overlay-dialog` (variant `modal`), rồi thêm CSS riêng (tầng 4). Không có JS riêng: JS đến từ `carousel-slider.js` (chỉ khi có từ 2 thông báo) và `overlay-dialog.js` (layout nạp mọi trang). Được đặt vào trang qua [header-group-json.md](header-group-json.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt mục 0 của `docs/plans/announcement-bar.md` (nhiều dòng ngày 2026-11-30).
- Không có generator ghi đè. Không có `{% style %}` (không biến theo instance ngoài color scheme).
- **Chú thích trong code có `MOVE→`** (còn FR-AB-3; ghi chú FR-AB-2 đã bỏ khi FR được áp): đó là luật tạm chờ chủ dự án đưa vào `base.css`/preset. Khi FR được áp thì sửa file này theo, đừng giữ hai bản.
- **Tên khóa dịch `announcement_bar.shop_now` có hai nơi dùng:** Liquid (nhãn mặc định của link trong modal) và chuỗi `info` của `link_label` trong `locales/en.default.schema.json` có chữ "Shop now" viết thẳng. Đổi giá trị khóa này thì phải đổi cả `info` (mục 2.3).

## 1. Quyết định kiến trúc
### 1.1 Vì sao là một section (không phải theme block) ghép hai snippet
**Vấn đề.** Cần thanh một dòng, trượt nhiều thông báo, có nút mở danh sách đầy đủ. Carousel và dialog đều đã có (PRD-01, PRD-02), nên viết lại là lặp.
**Giải pháp (phương án A, người dùng "chốt" 2026-11-29).** Section `announcement-bar` với section block `announcement`. Từ 2 thông báo: `render 'carousel'` (`variant: 'bar'`) cộng `render 'overlay-dialog'` (`variant: 'modal'`). Đúng 1 thông báo: một đoạn `<p>`, không điều khiển carousel; **từ FIX-34** có thêm chevron và dialog khi thông báo đó có Text (mục 1.2). Không JS mới, không sửa snippet.
**Ưu.** 0 JS mới của block; 1 thông báo không tải `carousel-slider.js` (đo T06-P2: 0 request ở trang chủ thật). **Nhược.** Phải ghi đè một phần lưới của carousel bằng selector `.announcement-bar .carousel--bar …` (mục 4.2), nên đổi lưới của carousel là phải kiểm lại bar. Mỗi slide có một nút chevron riêng (n nút cùng tên, cùng mở một modal): người dùng chấp nhận.
**Cách khác đã cân nhắc (Biên bản).**
| Phương án | Vì sao loại |
|---|---|
| B: theme block `blocks/announcement.liquid` | Không nơi nào khác dùng block này; thêm file và preset; quyết định một chiều |
| C: bỏ modal | Lệch thiết kế V3 (có danh sách đầy đủ) |

### 1.2 Một thông báo khác nhiều thông báo (đổi hình dạng DOM)
| | 1 thông báo | ≥ 2 thông báo |
|---|---|---|
| Gốc | `<div class="announcement-bar body-lg color-<scheme>" role="region" aria-label>` | `<div class="announcement-bar body-lg color-<scheme>">` **không** `role`/`aria-label` |
| Vì sao | Cần landmark | `carousel` đã là `region`; hai landmark lồng trùng tên là lỗi (Biên bản 2026-11-30 (a)) |
| Điều khiển | chỉ khi có Text: 1 chevron, thấy dưới 48em (từ 48em `display: none`) | prev/next/pause (carousel), chevron mỗi slide |
| Dialog | chỉ khi có Text: 1 `<dialog>` | 1 `<dialog>` chung |
| Script | không có `carousel-slider.js` (`overlay-dialog.js` vẫn nạp mọi trang) | `carousel-slider.js` (module) |

**FIX-34: số thông báo `bar_count` chỉ đếm block có `heading` không rỗng.** **Bẫy:** block trống Heading (dù có Text và Link) bị bỏ ở cả ba vòng lặp: không vào thanh, không thành slide, không vào bảng, không được đếm, ở MỌI thiết bị. `aria-label` "x of y" dùng `bar_count`, không dùng số block. Còn 0 thông báo hợp lệ thì không có thanh; còn 1 thì dạng đơn.

Dialog và `bar_list` chỉ dựng khi `bar_has_dialog` (`bar_count > 1`, hoặc thông báo duy nhất có Text). Nút chevron viết một lần trong `capture bar_more` cho cả hai dạng, danh sách viết một lần trong `capture bar_list`.

### 1.4 FIX-34: dưới 48em thanh chỉ hiện Heading (Biên bản `docs/plans/mobile-real-device.md` mục 0)
Nguồn: người dùng thử theme trên iPhone 8 Plus rồi chốt ngày 2026-12-22.

**(a) Ẩn Text trên thanh**
- **Giải pháp:** `@media (width < 48em) { .announcement-bar__text { display: none } }`. Chỉ tác động lên thanh; Text trong bảng (`.announcement-bar__list-text`) vẫn hiện.
- **Ưu:** thanh một dòng.
- **Nhược:** Text không hiện trên thanh ở mobile; muốn đọc phải mở bảng bằng chevron.

**(b) Trống Heading thì không hiện ở đâu**
- **Giải pháp:** điều kiện hợp lệ chỉ xét `heading`.
- **Ưu:** quy tắc đơn giản, không có thanh trống.
- **Nhược:** thông báo chỉ có Text trước đây hiện ở desktop nay biến mất. Vì thế setting Heading có `info` (mục 2.2).
- **Cách khác đã cân nhắc:** đề xuất đầu của lead là vẫn hiện Text; người dùng thay bằng quy tắc này.

**(c) Chevron cho cả thanh một thông báo**
- **Vấn đề:** thanh đơn ẩn Text mà không có bảng thì Text không đọc được ở mobile, và ở desktop zoom 200% (a11y-auditor nêu WCAG 1.4.10, 1.4.4, tùy nội dung).
- **Giải pháp:** thông báo duy nhất CÓ Text thì có chevron và dialog. Không có Text thì không có cả hai. Từ 48em chevron của thanh đơn ẩn.
- **Ưu:** Text vẫn đọc được; dùng lại `overlay-dialog`, 0 JS mới.
- **Nhược:** thêm DOM của một dialog khi có đúng một thông báo có Text.
- **Cách khác đã cân nhắc:** giữ thanh đơn không có bảng (cách của vòng 1): bỏ vì lý do ở "Vấn đề".

Font của Heading giữ nguyên (mặc định đã chốt cùng lượt).

### 1.3 Chữ dùng class preset trong markup, không khai tay
**Vấn đề.** Khai `font-size` bằng token tay bỏ qua setting line-height của merchant (code-reviewer T02 P2 #2). **Giải pháp (Biên bản 2026-11-30).** Thêm class preset vào markup.
| Phần tử | Class preset |
|---|---|
| Gốc thanh | `body-lg` |
| Tiêu đề từng mục trong modal | `heading-xl` |
| Link trong modal | `body-md` |
`.announcement-bar__heading` (chữ Heading trên thanh: hoa, đậm, letter-spacing rộng) chưa có preset nên ghi bằng token kèm chú thích `MOVE→text-style-presets FR-AB-3`. **Nhược:** hai chỗ giữ chữ (class + luật tạm) cho tới khi FR-AB-3 được áp.

## 2. Schema
### 2.1 Setting của section
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| ~~`color_scheme`~~ (ĐÃ GỠ, FIX-SCHEME 2026-11-30) | — | — | Thay bằng Theme setting `announcement_color_scheme` (color_scheme, **`scheme-3`**, nhóm Colors): class `color-<id>` ở gốc đọc từ `settings.announcement_color_scheme`. Xem [settings-schema-json.md](settings-schema-json.md) | Ngay |
| `autoplay` | Tự đổi thông báo | checkbox, **true** | Tham số `autoplay` của `carousel` (chỉ có tác dụng khi ≥ 2 thông báo) | Ngay (khi ≥ 2) |
| `interval` | Giây giữa hai thông báo | range 3–10, bước 1, đơn vị `s`, **5** | Tham số `interval` của `carousel` | Ngay (khi ≥ 2) |
Khác: `"max_blocks": 5` (section được phép; theme block thì không, xem CLAUDE.md mục 13). `range` 3–10 bước 1 có 8 bước, đạt yêu cầu ≥ 3 bước.
**Lưu ý:** `unit: "s"` của `interval` chưa qua `t:` (P2 đã biết, báo cáo C1).
**Hệ quả FIX-SCHEME (Biên bản `docs/plans/announcement-bar.md` và `site-header.md`, 2026-11-30, người dùng "ok theo A").** Màu thanh là cài đặt TOÀN THEME: đổi `announcement_color_scheme` thì MỌI thanh thông báo đổi cùng lúc; không còn chọn scheme riêng từng instance, và `header-group.json` không còn khóa `color_scheme` ([header-group-json.md](header-group-json.md)). Giá trị `color_scheme` đã lưu ở theme cũ sẽ không còn ai đọc (chưa xác minh trên theme có dữ liệu merchant). **Bẫy:** thanh một thông báo và thanh nhiều thông báo trước đây có thể chọn `scheme-3`/`scheme-4` khác nhau; nay cùng một scheme, `scheme-4` không còn tự dùng ở đâu.

### 2.2 Block `announcement`
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` | Chữ nhấn (hoa, đậm). **Để trống là ẩn cả thông báo** (`info`: "Leave blank to hide this announcement.") | text, **`t:announcement_bar.block.heading.default`** = "Hassle-free returns" | Thanh + `<p>` đầu mục trong modal; quyết định thông báo có render không | Ngay |
| `text` | Nội dung | text, **`t:announcement_bar.block.text.default`** = "30-day postage paid returns" | Thanh (chỉ từ 48em) + đoạn trong modal; thông báo duy nhất có Text thì sinh chevron + dialog | Ngay |
| `link` | Địa chỉ | url, rỗng | Bọc heading+text bằng `<a>` ở thanh; thêm link ở modal | Ngay |
| `link_label` | Nhãn link trong modal | text, rỗng → khóa `announcement_bar.shop_now` | Chỉ modal (thanh dùng chính chữ của thanh làm link; dưới 48em tên link là Heading) | Ngay |
Block `announcement` là loại khai trong section (`"blocks"`), không phải theme block. Tên block trong editor là tên cố định `t:announcement_bar.block.name`.
Preset section: một block `announcement`. `sections/header-group.json` đặt sẵn một thông báo mặc định.

### 2.3 Chuỗi dịch trong schema
Khóa nằm ở [en-default-schema-json.md](en-default-schema-json.md). FIX-34 thêm `announcement_bar.block.heading.info` (lead tự quyết khi ghi kế hoạch: để merchant biết thông báo trống Heading bị ẩn); setting `text` không có `info`. Hai điểm bẫy:
- `default` của `heading`/`text` dùng `t:` (Biên bản 2026-11-30, đường siêu nhanh): merchant ngôn ngữ khác không thấy chữ mẫu tiếng Anh cứng. Thêm khóa vào `en.default.schema.json` là đủ cho tiếng Anh.
- `info` của `link_label` chứa chữ `"Shop now"` viết thẳng trong chuỗi. Đổi giá trị của `announcement_bar.shop_now` mà quên đổi `info` thì editor nói một đằng, storefront hiện một nẻo. Không báo lỗi.

## 3. Cấu trúc HTML
```
1 thông báo
  div.announcement-bar.body-lg.color-X[role=region][aria-label]
    p.announcement-bar__item  {{ block.shopify_attributes }}
      a.announcement-bar__link?   (chỉ khi có link)
        span.announcement-bar__heading + " " + span.announcement-bar__text?
    button.announcement-bar__more   (chỉ khi có Text; anh em của p)
    dialog                          (chỉ khi có Text; cùng cấu trúc như dưới, 1 li)

≥ 2 thông báo
  div.announcement-bar.body-lg.color-X
    carousel (variant bar, id "announcement-<section.id>-carousel")
      div.carousel__slide.announcement-bar__slide[role=group][aria-roledescription=slide][data-block-id]  {{ block.shopify_attributes }}
        p.announcement-bar__item  (như trên)
        button.announcement-bar__more[command=show-modal][commandfor="announcement-<section.id>"][aria-haspopup=dialog][aria-label]
          icon chevron-down
    dialog (overlay-dialog, id "announcement-<section.id>", variant modal, tiêu đề ẩn)
      ul.announcement-bar__list > li.announcement-bar__list-item
        p.announcement-bar__list-heading.heading-xl · p.announcement-bar__list-text · a.announcement-bar__list-link.body-md
```
| Chọn | Vì sao (nguồn) |
|---|---|
| `<p>` + `<span>`, không heading thật | Thanh/modal là chữ đoạn, không phải đề mục trang (kế hoạch mục 5) |
| `<button type="button" command="show-modal" commandfor>` | Mở `<dialog>` bằng Invoker Commands; `overlay-dialog.js` làm fallback |
| `aria-label` của slide = `carousel.slide_label` với `index`, `count` | Hợp đồng slide của carousel |
| `{{ block.shopify_attributes }}` trên `.carousel__slide` | Editor phát `shopify:block:select` với target nằm trong slide; `carousel-slider.js` tìm slide bằng `slide.contains(event.target)` rồi nhảy tới đó. Với 1 thông báo thì thuộc tính nằm trên `<p>` |
| `data-block-id` trên slide | Section in thêm thuộc tính này; Grep `carousel-slider.js` không thấy nơi đọc nó. Mục đích chưa được ghi nhận (hỏi liquid-builder) |
**Bẫy:** từ 48em, `p` ở slide dùng `display: inline` để chevron nằm cạnh dòng chữ cuối (dưới 48em slide là lưới, mục 4.4). Chữ trong `<p>` không được thêm khối (block) vào trong.
**Bẫy:** dialog phải là anh em của `<p>`, không nằm trong `<p>` (`ul`, `h2` làm trình phân tích HTML đóng `<p>` sớm). Dialog giữ trong `.announcement-bar`, id `announcement-<section.id>`.

## 4. CSS
### 4.1 Nhà của từng quy tắc (5 tầng)
| Quy tắc | Tầng | Nhà |
|---|---|---|
| Nền, màu chữ scheme | 2a | `css-variables.liquid` + class `color-<id>` |
| Cỡ/dòng chữ thanh, tiêu đề modal, link modal | 1 | `base.css` (class `body-lg`, `heading-xl`, `body-md`) |
| Lưới carousel bar mặc định | 3 | `snippets/carousel.liquid` |
| Mọi luật `.announcement-bar*` còn lại | 4 | `{% stylesheet %}` của section |
| `{% style %}` theo instance | 5 | **Không dùng** |

### 4.2 Lưới 3 cột (mobile) → 7 cột (≥ 48em)
Carousel bar mặc định là `auto | 1fr | auto | auto` (prev, track, next, pause). Section ghi đè, chỉ khi có điều khiển (`:has(> .carousel__controls)`).
| Viewport | `grid-template-columns` | Điều khiển |
|---|---|---|
| < 48em | `var(--stf-local-s-announcement-bar-side) minmax(0,1fr) var(--stf-local-s-announcement-bar-side)`, `column-gap: 0` (bề ngang 36 px ở chữ 100 %, mục 4.5) | Prev/next ẩn (`display: none`). Pause ở cột 3. Cột 1 trống đối xứng với pause để chữ ở giữa. Track giữ `grid-area: 1 / 2` do `carousel.liquid` đặt |
| ≥ 48em | `36 · 1fr · 36 · minmax(0, page-width − 2×36) · 36 · 1fr · 36` | Prev cột 3, track cột 4, next cột 5, pause cột 7 |
Công thức cột giữa: `calc(var(--stf-page-width, var(--stf-container-xl)) - 2 * var(--stf-size-36))`. Cột prev + giữa + next cộng lại đúng bằng `--stf-page-width`, nên hai mũi tên nằm ở mép khung nội dung căn giữa; hai cột `1fr` hai bên là gutter bằng nhau; pause sát mép viewport (Biên bản 2026-11-30, nhánh fix P2 @ae6b330). Biến `--stf-page-width` do `css-variables.liquid` in từ setting `page_width`; nếu thiếu thì lùi về `--stf-container-xl`.
Ví dụ số (đo ở T02/fix P2 theo báo cáo, 1904px): mũi tên cách nhau ~1375px quanh tâm, pause nằm ngoài cặp mũi tên. Viewport hẹp hơn khung thì hai gutter về 0 và bố cục là prev | track | next | pause cạnh nhau (như trước fix).
**Bẫy:** `display: none` ở mobile bị `.carousel__button` đặt lại `display`; bản ≥ 48em phải viết `display: grid` để khôi phục. Quên dòng này thì mũi tên mất vĩnh viễn trên desktop.
**Bẫy:** cả bar mobile phụ thuộc `.carousel--bar .carousel__track { grid-area: 1 / 2 }` trong `snippets/carousel.liquid` (mobile section không tự đặt lại track). Đổi lưới carousel thì kiểm lại ([impact-map.md](impact-map.md)).

### 4.4 FIX-34: bố cục dưới 48em (đọc cùng 4.2)
**Vấn đề.** Chevron đứng sau chữ thì chạy theo độ dài Heading. Yêu cầu đã chốt: chevron ở vị trí cố định bên phải, cạnh nút tạm dừng; Heading ở giữa.
**Giải pháp.** Lưới ba cột đối xứng cho slide và thanh đơn: cột trống rộng bằng chevron | chữ | chevron. Chỉ CSS trong section, không sửa `carousel`.
| Selector (trong `@media (width < 48em)`) | Luật | Vì sao |
|---|---|---|
| `.announcement-bar__slide`, `.announcement-bar:has(> .announcement-bar__item)` | `grid-template-columns: calc(var(--stf-local-s-announcement-bar-side) * 2 / 3) minmax(0, 1fr) calc(var(--stf-local-s-announcement-bar-side) * 2 / 3)`, `align-items: center`, `min-height: var(--stf-size-36)` | Cột bên 24 px ở chữ 100 % (mục 4.5). `minmax(0, 1fr)` cho Heading dài xuống dòng; `:has` chỉ khớp thanh đơn; `min-height` giữ thanh đơn không chevron cao bằng slide |
| `.announcement-bar > .announcement-bar__item` | `padding-block: var(--stf-space-4)` | `space-8` làm thanh cao 37px, cao hơn slide |
| `.announcement-bar:has(> .announcement-bar__more)` | `padding-inline: var(--stf-local-s-announcement-bar-side)` | Chừa lề bằng cột nút tạm dừng để chevron cùng hoành độ với thanh nhiều thông báo |
| `.announcement-bar__item` / `.announcement-bar__more` | `grid-area: 1 / 2` / `1 / 3`; nút `margin-inline-start: 0` | Cột 1 trống không có phần tử nên phải gán ô; còn margin thì nút lệch khỏi mép cột |
| `.announcement-bar__heading` | `margin-inline-end: 0` | Text đã ẩn; còn margin thì Heading lệch tâm |

Từ 48em: `.announcement-bar > .announcement-bar__more { display: none }`. **Bẫy:** phải giữ selector con `>`; ẩn cả class `.announcement-bar__more` thì mất chevron của mọi slide.
**Ưu:** chevron đứng cùng một chỗ ở mọi slide đang đứng yên. **Nhược:** chevron nằm trong slide nên khi đang trượt nó đi cùng slide. Cú pháp `(width < 48em)` cần Safari 16.4 trở lên; lead giữ, chờ xác nhận trên máy thật (`docs/tasks/mobile-real-device.md`, Lịch sử).

### 4.3 Các quyết định CSS nhỏ
| Luật | Lý do ghi nhận |
|---|---|
| `.announcement-bar__slide { align-content: center }` | Track kéo mọi slide cao bằng slide cao nhất; slide thấp hơn căn chữ + chevron ở giữa. Đặt trên slide dạng block, không đổi `display` (Task.04) |
| Link: `text-decoration: none`, gạch chân ở `:focus-visible`; `:hover` gạch chân chỉ trong `@media (hover: hover)` | Gạch chân là dấu hiệu ngoài màu (WCAG 1.4.1). Bọc `hover: hover` để chạm cảm ứng không để lại gạch chân dính (Biên bản dòng 13) |
| `.announcement-bar__more:focus-visible { outline-offset: calc(-1 * var(--stf-border-bold)) }` | Track có `overflow` cắt, cao bằng nút: vòng focus offset dương bị cắt 1–2 cạnh. Offset âm vẽ vòng bên trong hộp nên đủ 4 cạnh (a11y-auditor phát hiện P1 ở T02, AC-T02-A3) |
| Nút chevron: rộng `calc(var(--stf-local-s-announcement-bar-side) * 2 / 3)` (24 px ở chữ 100 %), cao `var(--stf-size-36)`, glyph 12px (`--stf-size-12`) | Vùng chạm ≥ 24×24 (WCAG 2.5.8); cao 36 vì cao bằng dòng thanh. Bề ngang bị chặn theo viewport khi chữ to (mục 4.5) |
| Danh sách modal: cột `--stf-size-720`, `margin-inline: auto`, `padding: 0` | `base.css` chỉ zero margin; `ul` có padding mặc định |
| Kẻ giữa mục chỉ ở `+` (không kẻ cuối) | Theo thiết kế; `border-top: var(--stf-border-thin) solid var(--stf-color-divider)`; token `#ebebeb` ở base.css mục 5 (FR-AB-2 ĐÃ ÁP @f158e6b, xem [base-css.md](base-css.md)); không đổi theo scheme |
| **Bẫy:** `.announcement-bar__list { text-align: start }` | Modal nằm TRONG `.announcement-bar` (có `text-align: center`) nên thừa hưởng canh giữa: chữ nhiều dòng của `.announcement-bar__list-text` bị canh giữa, thiết kế canh trái. Lỗi tìm thấy sau t02, sửa @7752055 ở tầng 4. Đặt dialog trong phần tử có `text-align` riêng thì nhớ đặt lại |
| `.announcement-bar__list-heading { text-transform: uppercase }` | Hoa là thiết kế; preset `heading-xl` có `text-transform: none` trừ khi setting đổi |

### 4.5 FIX-77: chữ 200 % không còn ép mỗi dòng một từ
**Vấn đề.** Cột bên và nút dùng token `rem`. Ở 320 px, chữ 200 %, chúng ăn 240 px trong 320. Tiêu đề "Only Today Sale Up to 80%" mỗi dòng một từ, chữ TODAY bị bẻ (WCAG 1.4.4, 1.4.10).

**Giải pháp.** Giới hạn **bề ngang** theo viewport, đặt trên `.announcement-bar`:

```css
--stf-local-s-announcement-bar-side: min(var(--stf-size-36), 11.25vw);
--stf-carousel-button-size: var(--stf-local-s-announcement-bar-side);
```

`11.25vw` ở 320 px bằng 36 px. Mũi tên chevron và cột của nó lấy `2/3` biến này, bằng 24 px. Nên chữ 100 % không đổi từ 320 px trở lên.

`--stf-carousel-button-size` là biến công khai của `snippets/carousel.liquid` (mặc định 36 px). Carousel dùng nó cho cả `width` và `height`. Nên nút tạm dừng bị chặn **cả cao lẫn rộng**.

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-carousel-button-size` | Cạnh nút prev/next/pause | 36 px | `.announcement-bar` = `--stf-local-s-announcement-bar-side` |

**Ưu.** Chỉ CSS. Không sửa `carousel.liquid`. **Nhược.** Dưới 320 px, mũi tên chevron hẹp hơn 24 px (tính, chưa đo); chấp nhận vì ngoài phạm vi hỗ trợ. Nút tạm dừng không to thêm theo chữ trên màn hẹp. `11.25vw` gắn với mốc 320 px.

**Số đo** (trang tĩnh, Chromium, 320 px, chữ 200 %, 3 font, tiêu đề trên):

| | Chiều cao thanh | Số dòng | Bẻ từ |
|---|---|---|---|
| Trước | 280 px | 7 | có |
| Sau | 120 px | 3 | không |

Chữ 100 %: 36 ca lệch 0 px. CSS +66 B gzip (818 → 884, gồm vòng focus của nút tạm dừng vẽ vào trong vì nút sát mép màn hình). Trang thật (2026-12-27, theme dev, Chromium, chữ 200 % giả lập bằng html font-size): cao 123 px ở 320, 82 px ở 375; 0 từ bị bẻ; nút nhỏ nhất 24×36; focus thấy trọn ở 375; axe 0; CLS 0. Firefox và WebKit cũng đạt (ở 375, Firefox cao 123 px). Chưa kiểm: NVDA/VoiceOver, focus và axe khi chỉ có một thông báo.

## 5. JavaScript
Section không có JS riêng. Phụ thuộc:
| File | Khi nào chạy | Ghi chú |
|---|---|---|
| `assets/carousel-slider.js` | Chỉ khi `bar_count` ≥ 2 (snippet in `<script type="module">`) | 1 request dù n instance |
| `assets/overlay-dialog.js` | Mọi trang (layout) | Hợp đồng focus mới ở [overlay-dialog-js.md](overlay-dialog-js.md) mục 2b: đóng modal trả focus về đúng chevron đã bấm |
**FIX-25:** section truyền thêm `glide: true` cho `render 'carousel'` (khối `variant: 'bar'`, không có setting cho merchant): mỗi bước trượt đúng một khung, kể cả thông báo cuối → đầu (trước: tua ngược qua các thông báo giữa, 838 ms ở 1440). `data-glide` chỉ in khi có điều khiển (từ 2 thông báo). Hợp đồng: [carousel-liquid.md](carousel-liquid.md), [carousel-slider-js.md](carousel-slider-js.md) mục 13. Số đo AC 25-N1 (600 ± 60 ms): chưa đọc trong báo cáo, xem `docs/tasks/fix-motion.md`.
Không có `{% javascript %}`. Trong theme editor, section render lại: `carousel-slider.js` xử lý `shopify:block:select` (đã mô phỏng, T04-N2 ĐẠT); **editor thật chưa kiểm** (nợ, mục 9).

## 6. Khả năng truy cập
| Hạng mục | Kết quả đo (nguồn: báo cáo C1) |
|---|---|
| Tương phản chữ (scheme mặc định) | 18,88:1 (T02-A1) |
| axe (thanh 1/3 tb, modal mở) | 0 vi phạm (T01-A1, T02-A2, T07-A1) |
| Vùng chạm | mọi nút ≥ 24×24 (T02-A2) |
| Reflow | 320px và 1280px@400%: 0 cuộn ngang (T02-A2) |
| Focus chevron | vòng khép kín 4 cạnh (T02-A3) |
| Dấu hiệu ngoài màu của link | gạch chân hover/focus ở thanh, luôn gạch ở modal; forced-colors OK (T04-A1) |
| Chuỗi dài 1,5× | 320px 0 cuộn ngang (T05-A1) |
| Luồng Tab prev → pause → next → chevron → modal → đóng → về chevron | ĐẠT trên Chromium + WebKit, 1440/375 (T07-A1) |
| NVDA / VoiceOver | **CHỜ NGƯỜI** (T07-A2) |
**FIX-34** (báo cáo `docs/reports/mobile-real-device.md`): T01-A1…A3 ĐẠT trên Chromium (axe 0; chevron thanh đơn mở bằng Enter và chạm, Escape trả focus về nút; từ 48em không nhận Tab; 320px Heading dài không bị cắt, không đè chevron). NVDA/VoiceOver, theme editor, iPhone thật: chưa kiểm.
reduced-motion: carousel không tự chạy. P2 đã biết: vùng chạm 24×36/36×36 < 44 khuyến nghị; chữ lệch tâm dọc ~1,5px (metric font); n chevron cùng tên.

## 7. Hiệu năng
| Hạng mục | Ngân sách | Đo | Nguồn |
|---|---|---|---|
| CSS section (min) | ≤ 2,6 KB (nâng từ 1,4 KB ước tính; lần đo đầu 2.516 B) | **2.461 B** (trước đó 2.444 B, +17 B do `text-align: start`; gzip chưa đo lại) | T02-P1, T04-R1 |
| JS mới của block | 0 B | 0 B | T04-R1 |
| DOM phần cố định (carousel + dialog) | ≤ 32 node | 31 (suy ra) | T01-P1 |
| DOM mỗi thông báo | ≤ 14 node | — | Biên bản dòng 10, 13 |
| DOM 5 thông báo đủ link | ≤ 100 | 96 (suy ra, chưa đo trực tiếp) | T01-P1 |
| CLS | ≤ 0,1 (AC: 0) | 0 (tính điểm); ≤ 0,0003 trang chủ | T04-P1, T06-P1 |
| Lighthouse `/` mobile | không hồi quy vs baseline `dev` | 88 vs 88,5 (10 lần, Mann–Whitney p=0,85) | T06-P1 |
| Lighthouse `/` desktop | | 100 | T06-P1 |
**FIX-34:** CSS section tăng +627 B min (trần của block ≤ 650 B); đo lại lúc viết tài liệu bằng `node qa/minify-stylesheet.cjs`: **3.088 B min, 818 B gzip**. Con số này vượt trần ≤ 2,6 KB của PRD-03 ở bảng trên; trần tổng mới chưa được ghi nhận (Câu hỏi mở). 0 JS mới; CLS trong thanh = 0 (báo cáo FIX-34). DOM của dialog ở thanh một thông báo có Text: chưa đếm.
Điều kiện: theme dev, Lighthouse 13.6.0, 10 lần mỗi thiết bị, trung vị. **Lưu ý:** TBT mobile ~426–458 ms gần như toàn bộ do script Shopify (wpm, perf-kit), nằm ngoài theme. Mục tiêu dự án mobile ≥ 90 chuyển sang mốc template (Biên bản dòng 15). LCP của trang chủ là chữ thanh (~1,85 s trong lượt đo T06).

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| 0 block, hoặc mọi block trống Heading | `bar_count` = 0: không in gì (cả `<div>` gốc) |
| 1 thông báo hợp lệ | Dạng một thông báo (mục 1.2); có Text thì thêm chevron + dialog |
| Block trống Heading (có hoặc không Text, link) | Bị bỏ ở mọi thiết bị (FIX-34) |
| Text dài (120 ký tự) ở 375/320 | Dưới 48em Text ẩn trên thanh, đọc trong bảng. Số đo T02-N2 (xuống dòng) là trước FIX-34 |
| Heading dài ở 320 | Xuống dòng trong cột giữa, không cắt, không đè chevron (FIX-34, T01-A3) |
| `link_label` rỗng | "Shop now" từ `announcement_bar.shop_now` |
| Nhiều hơn 5 block | Editor chặn bằng `max_blocks: 5` |
| `autoplay` tắt hoặc reduced-motion | Không tự chạy |

## 9. Phạm vi ảnh hưởng và nợ kiểm
- Section dùng ở `sections/header-group.json` → hiện ở mọi template (xem [header-group-json.md](header-group-json.md)).
- Gọi `snippets/carousel.liquid`, `snippets/overlay-dialog.liquid`, `snippets/icon.liquid` (`chevron-down`): đây là nơi gọi production đầu tiên của hai snippet đầu. Chi tiết [impact-map.md](impact-map.md).
- **FR:** FR-AB-1 (nền nâu) và FR-AB-2 (kẻ `--stf-color-divider`) ĐÃ ÁP @f158e6b: `scheme-3`/`scheme-4` trong `config/settings_data.json`, header-group dùng `scheme-3` (xem [settings-data-json.md](settings-data-json.md)). Còn chờ chủ dự án: FR-AB-3 (preset Heading của thanh).
- **Nợ kiểm** (phải trả trước merge `dev` → `staging`): (1) theme editor thật, kịch bản 10 bước (AC-T04-N3); (2) NVDA + VoiceOver (AC-T07-A2); (3) luồng carousel + modal trên TRANG THẬT khi header group có ≥ 2 thông báo (hiện 1, đã kiểm trên fixture); (4) Lighthouse mobile ≥ 90 ở mốc template.
- Locale ngôn ngữ khác: chỉ có `en.default*` trong `locales/` (Grep ngày ghi), chưa có bản dịch nào cần đồng bộ.

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (kể cả `ValidSchemaTranslations`, `TranslationKeyExists`).
2. Header group với 1 thông báo CÓ Text: có `role="region"`, 1 `.announcement-bar__more`, 1 `<dialog>` (1 `<li>`), 0 request `carousel-slider.js`. Ở 375 chevron hiện; ở 1440 `display: none`, Tab không dừng ở đó. 1 thông báo KHÔNG Text: 0 nút, 0 `<dialog>`.
3. Với 3 thông báo: gốc không có `role`; 3 `.announcement-bar__more`, 1 `<dialog id="announcement-<section.id>">`, 3 `<li>` đúng thứ tự. Xóa Heading của 1 trong 3: còn 2 slide, 2 `<li>`, nhãn "x of 2".
4. 1440px, `page_width` mặc định: hai mũi tên cách nhau đúng `page_width` (±2px); 375px: 0 mũi tên hiện, chevron + pause còn; mọi `.announcement-bar__text` `display: none` (767px cũng vậy, 768px thì hiện); tâm Heading lệch tâm thanh ≤ 1px; mép phải chevron trong slide = mép phải slide (±0,5px), thanh đơn = mép phải thanh trừ 36px (±0,5px).
5. Tab tới chevron (375px với thanh đơn), Enter mở modal, Esc đóng: focus về chính chevron; vòng focus đủ 4 cạnh.
6. Rê chuột lên link ở thanh (thiết bị có hover): có gạch chân; chạm trên cảm ứng: không dính gạch chân.
7. `node qa/minify-stylesheet.cjs ../sections/announcement-bar.liquid` (trong `tools/`) → `minBytes` 3.088 sau FIX-34 (trước đó 2.461; tăng quá con số này thì báo lead).
8. Đếm DOM với 5 thông báo đủ link ≤ 100.
10. FIX-25: từ 2 thông báo, `<carousel-slider>` có `data-glide`; bấm mũi tên ở thông báo cuối → ~600 ms, trượt đúng một khung sang thông báo đầu.
9. Đổi giá trị khóa `announcement_bar.shop_now` → mở lại `info` của `link_label` trong editor và sửa cùng lượt.
11. FIX-77: 320 px, chữ 100 % → cột bên thanh nhiều thông báo 36 px, chevron 24 px. Chữ 200 % → vẫn 36 và 24 px, tiêu đề "Only Today Sale Up to 80%" khoảng 3 dòng, không bẻ từ, không cuộn ngang. Kịch bản: `node tools/qa/announcement-text-zoom.cjs`; đạt 2026-12-27 (Chromium).

## Câu hỏi mở
1. **Designer:** hex hai nền nâu (FR-AB-1 đã áp bằng số từ ảnh; `#785C43`/`#352323` chưa xác nhận là bản cuối, spec Q8); kiểu chuyển động, hover, preset chữ gần nhất (Biên bản dòng 16: "không chặn").
2. **Chủ dự án:** áp FR-AB-3; thêm scheme-3/4 vào `theme-settings.csv`; kiểm scheme-3/4 trong picker editor thật (AC-T01-N2, CHỜ NGƯỜI).
3. **Chủ dự án/lead:** lý do chọn tối đa 5 thông báo và khoảng `interval` 3–10 s chưa được ghi nhận ngoài Biên bản (dòng 8 chỉ ghi "tối đa 5"); cần hỏi người quyết định.
4. **liquid-builder:** mục đích của `data-block-id` trên slide (không thấy JS đọc).
5. Chưa xác minh: số node DOM thật của 5 thông báo đủ link (96 là suy ra, không đo trực tiếp).
6. **Lead/chủ dự án (FIX-34):** CSS section 3.088 B min vượt trần 2,6 KB của PRD-03; trần tổng mới là bao nhiêu? Kế hoạch FIX-34 chỉ ghi trần phần tăng.
7. **Người dùng (FIX-34, AC-F34-8):** xem thanh trên iPhone 8 Plus thật.

Cập nhật tài liệu này khi: đổi schema/khóa dịch, đổi lưới carousel bar, áp FR-AB-3, thêm locale ngôn ngữ khác, hoặc trả nợ kiểm ở mục 9.
