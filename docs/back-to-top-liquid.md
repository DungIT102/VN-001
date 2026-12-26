# back-to-top.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/back-to-top.liquid`
Liên quan: [theme-liquid.md](theme-liquid.md) mục 1j · [sticky-buy-liquid.md](sticky-buy-liquid.md) · [newsletter-popup-liquid.md](newsletter-popup-liquid.md) · [css-variables-liquid.md](css-variables-liquid.md) · [base-css.md](base-css.md) · [settings-schema-json.md](settings-schema-json.md) · [en-default-json.md](en-default-json.md) · kế hoạch [back-to-top](plans/back-to-top.md) · task [back-to-top](tasks/back-to-top.md)

Snippet in nút nổi "Back to top": một link về `#top`, chỉ hiện sau khi khách cuộn một quãng. Viết tay, không có JavaScript. Trách nhiệm duy nhất: HTML và CSS của nút này. Nơi gọi duy nhất là `layout/theme.liquid`, và layout cũng là nơi quyết định bật hay tắt.

**Trạng thái kiểm (2026-12-26):** code đã rà; chức năng và axe đạt trên trang thật, số đo ở mục 6.3. Hiệu năng đạt (mục hiệu năng). **Chưa kiểm:** NVDA/VoiceOver, Safari thật.

## 0. Trước khi sửa tay

| Câu hỏi | Trả lời |
|---|---|
| Nguồn sự thật | File snippet. Không có script nào sinh ra hay ghi đè nó |
| Thiết kế Figma | Không có. Giải pháp do lead chọn theo nhãn setting, người dùng chưa duyệt từng chi tiết (kế hoạch mục 0) |
| Mặc định | **Tắt** (`back_to_top_enable` = `false`): cửa hàng chưa bật thì HTML không có gì thêm |
| JavaScript | 0 byte |
| CSS | 1.396 B minified, 586 B gzip (`tools/qa/css-size.cjs`); trần của task: 1.400 B minified |
| Ghi chú trong CSS | Nằm ở khối `{% comment %}` phía trên `{% stylesheet %}`, không nằm trong CSS |

**Bẫy:** snippet dựa vào hai thứ ở layout, thiếu là hỏng mà không báo lỗi: `id="top"` trên `<html>` và vị trí con trực tiếp của `<footer>` (mục 4).

```
settings_schema.json ─┬─ enable, color_scheme, position, show_after, show_mobile
                      │      └─> layout/theme.liquid ─ render ─> snippets/back-to-top.liquid
                      └─ size, bottom_offset, side_offset
                             └─> css-variables.liquid ─ --stf-back-to-top-* ─┘
```

## 1. Setting và tham số

### 1.1 Tham số `render`

| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `scheme` | string | có | — | Id color scheme, thành class `color-<id>` trên link |
| `position` | string | không | bên phải | `left` hoặc `right`; là bên logic nên lật ở trang RTL |
| `show_after` | number | không | `400` | Số px phải cuộn trước khi nút bắt đầu vào màn hình |
| `show_mobile` | boolean | không | hiện | Chỉ giá trị `false` mới ẩn nút dưới 48em (768px) |

### 1.2 Tám setting (Theme settings, nhóm Back to top)

Cả tám đều **Ngay**, với điều kiện setting đầu tiên đang bật.

| Setting id | Giá trị (mặc định đậm) | Đi tới đâu |
|---|---|---|
| `back_to_top_enable` | bật, **tắt** | Layout: in `id="top"` và gọi snippet |
| `back_to_top_color_scheme` | color scheme, **scheme-1** | Tham số `scheme` |
| `back_to_top_position` | `left`, **`right`** | Tham số `position` |
| `back_to_top_show_after` | 100–1200px, bước 50, **400** | Tham số `show_after` |
| `back_to_top_show_mobile` | **bật**, tắt | Tham số `show_mobile` |
| `back_to_top_size` | `small` 40px, **`medium`** 44px, `large` 48px | Biến `--stf-back-to-top-size` |
| `back_to_top_bottom_offset` | 8–120px, bước 4, **24** | Biến `--stf-back-to-top-bottom-offset` |
| `back_to_top_side_offset` | 8–120px, bước 4, **24** | Biến `--stf-back-to-top-side-offset` |

Ba biến cuối in ra đơn vị `rem` nên nút to theo cỡ chữ khách chọn. Riêng `show_after` là `px`: nó là quãng cuộn, không phải kích thước chữ.

## 2. Cấu trúc HTML

```html
<div class="sn-back-to-top" style="--stf-sn-back-to-top-show-after: 400px">
  <a class="sn-back-to-top__link color-scheme-1" href="#top">
    <span class="visually-hidden">Back to top</span>
    <!-- icon chevron-up, aria-hidden -->
  </a>
</div>
```

- **`<a>`, không phải `<button>`:** đây là điều hướng tới một vị trí, và chạy được không cần JS.
- **Tên truy cập** lấy từ khóa `accessibility.back_to_top` ("Back to top"), giấu bằng `.visually-hidden`; icon chỉ để trang trí.
- **Class scheme đặt trên link, không đặt trên khung.** `base.css` tô nền cho mọi phần tử có class `color-scheme-…`; đặt trên khung thì hiện một cột màu dài gần bằng trang.
- **Icon `chevron-up`** có sẵn. Thêm file `arrow-up` là phương án bị loại để khỏi thêm asset.

## 3. Hiện sau khi cuộn mà không cần JS

**Vấn đề.** Nút chỉ có ích khi khách đã cuộn xa. CSS không có điều kiện "đã cuộn 400px", nên cách quen thuộc là nghe sự kiện cuộn bằng JS ở mọi trang.

**Giải pháp.** Dùng một khung cao, vô hình, và một link `position: sticky` bên trong:

```css
.sn-back-to-top {
  position: absolute;
  inset-block: min(100%, calc(100svh + var(--stf-sn-back-to-top-show-after, 0rem))) 0;
}
.sn-back-to-top__link {
  position: sticky;
  inset-block-end: calc(var(--stf-back-to-top-bottom-offset) + var(--stf-sticky-buy-space, 0rem));
}
```

Khung bắt đầu ở "một màn hình + quãng cuộn" và kết thúc ở đáy trang. Link muốn dính ở đáy màn hình nhưng không được ra khỏi khung. Ví dụ màn hình cao 900px, quãng 400px, nút 44px, cách đáy 24px:

| Đã cuộn | Đáy màn hình nằm ở | Kết quả |
|---|---|---|
| 0 | 900px | Khung bắt đầu ở 1300px: chưa thấy nút |
| 400px | 1300px | Đáy màn hình chạm mép khung: nút sắp vào |
| 468px (400 + 44 + 24) | 1368px | Nút hiện trọn, từ đây dính cách đáy 24px |

| Lựa chọn | Được | Mất |
|---|---|---|
| **CSS sticky (chọn)** | 0 JS, chạy ở mọi trình duyệt | Nút trượt vào theo tay cuộn, không mờ dần; `body` phải là `position: relative` |
| JS nghe cuộn hoặc `IntersectionObserver` | Mờ dần được | Thêm JS trên mọi trang |
| Animation theo cuộn | Mờ dần, 0 JS | Phụ thuộc hỗ trợ của Firefox |

Điện thoại: `100svh` là chiều cao màn hình khi thanh địa chỉ đang hiện. Thanh thu lại thì nút vào sớm hơn đúng phần chênh đó. Đã chấp nhận.

### 3.1 Vì sao có `min(100%, …)`

- **Vấn đề.** Trang cao 800px mà khung bắt đầu ở 1300px thì khung nằm dưới đáy `body`. Trình duyệt có thể tính nó vào vùng cuộn, trang ngắn bỗng dài thêm.
- **Giải pháp.** `100%` ở đây là chiều cao của `body`. `min()` lấy số nhỏ hơn, nên mép trên của khung không bao giờ vượt đáy trang; trang ngắn thì khung cao 0.
- **Nhược.** Khung cao 0 vẫn chứa một link nhận Tab được. Mục 3.2 xử lý phần này.

### 3.2 Trang ngắn: `container-type: size` và `@container (height < 3rem)`

- **Vấn đề.** Khung thấp hơn nút thì link tràn ra ngoài, hoặc bị giấu mà bàn phím vẫn Tab vào được (WCAG 2.4.7).
- **Giải pháp.** `container-type: size` cho phép CSS hỏi chiều cao khung. Dưới `3rem` (cỡ nút lớn nhất, 48px) thì link `display: none`: mất cả hình lẫn điểm dừng Tab.
- **Ưu.** Không cần JS đo trang. `rem` đi theo cỡ chữ khách chọn (WCAG 1.4.4), giống cỡ nút.
- **Nhược.** `3rem` viết cứng, vì điều kiện `@container` không đọc được `var()`. **Thêm cỡ nút lớn hơn 48px thì phải sửa số này.**
- **Cách khác.** `overflow: clip` trên khung: loại vì link bị cắt vẫn nhận Tab, và viền focus cũng bị cắt.

## 4. Vì sao đặt trong `<footer>` và cần `id="top"`

### 4.1 Trong `<footer>`, sau footer group

- **Vấn đề.** Kế hoạch đầu đặt nút sau `</footer>`. Nội dung đứng ngoài mọi landmark làm axe báo lỗi `region`.
- **Giải pháp.** Đặt trong `<footer>`. Thẻ này không có `position`, nên khung vẫn neo vào `body`, nhờ luật `body:has(> footer > .sn-back-to-top) { position: relative; }`.
- **Được.** Nằm trong landmark `contentinfo`; `body` chỉ đổi khi nút có thật, trang tắt setting không bị đụng.
- **Mất.** Hai file ràng buộc nhau: chuyển lời gọi ra khỏi `<footer>`, bọc thêm thẻ, hoặc đặt `position` cho `<footer>` là khung neo sai chỗ. Khi bật, `body` thành mốc cho mọi phần tử `absolute` chưa có cha định vị.

### 4.2 `id="top"` trên `<html>`

- **Vấn đề.** Không có phần tử nào mang id `top` thì trình duyệt vẫn cuộn lên đầu, nhưng không dời điểm bắt đầu Tab. Khách bấm nút rồi nhấn Tab có thể đi tiếp từ cuối trang.
- **Giải pháp.** Layout in `id="top"` lên `<html>` khi setting bật. Tab kế tiếp vào skip link.
- **Cách khác.** Đặt id ở `<body>`: loại, vì Firefox bỏ qua link đầu tiên (chính là skip link).
- **Mất.** Id `top` đã có chủ: đừng dùng lại cho phần tử khác.

Về đầu trang là nhảy ngay. Không thêm `scroll-behavior: smooth`, vì nó đổi mọi link neo của trang.

## 5. Mọi luật CSS còn lại

| Luật | Vì sao | Cái giá hoặc cách khác |
|---|---|---|
| Khung: `inset-inline: auto <side-offset>`, `--left` đảo lại | Thuộc tính logic nên RTL tự lật | "Left" ở trang RTL nằm bên phải; giữ bên vật lý là cách đã loại |
| Khung: `z-index: calc(var(--stf-z-header) - 2)` | Dưới header (100) và thanh mua dính (99) | Cao hơn popup không modal: xem dòng `dialog` |
| Khung: `display: flex`, `align-items: flex-end`; link `flex: 1` | Link nằm ở đáy khung (điều kiện để dính đáy) và rộng bằng khung | — |
| Khung: `inline-size: var(--stf-back-to-top-size)` | `container-type: size` không lấy cỡ từ nội dung, phải khai chiều rộng | — |
| Khung `pointer-events: none`, link `auto` | Khung cao gần bằng trang, không được nuốt cú bấm vào nội dung bên dưới | — |
| Link: cộng `--stf-sticky-buy-space` vào khoảng cách đáy | Nút nằm trên thanh mua dính của trang sản phẩm, không bị che | Cộng cả khi thanh đang ẩn. Theo trạng thái thanh thì nút nhảy khoảng 80px giữa lúc cuộn |
| Link: `display: grid`, `place-content: center`, `block-size` | Nút vuông, icon ở giữa | — |
| Link: `border` bằng `--stf-scheme-border` | Lý do chưa được ghi nhận | — |
| Link: `border-radius` theo `--stf-button-r` | Lý do chưa được ghi nhận; kết quả là bo góc theo setting nút của theme | — |
| Link: `transition: background-color`, `:hover` trong `@media (hover: hover)` | Đổi nền êm; màn cảm ứng không bị kẹt màu hover. Giảm chuyển động đã có luật chung ở `base.css` | — |
| `:focus-visible`: `outline-offset` âm | Viền focus lấy màu chữ của scheme nút. Mặc định vẽ ngoài nút: scheme tối trên trang sáng thành viền trắng trên nền trắng. Số âm đưa viền vào nền nút | Viền ăn vào trong nút 4px (2 lần 2px) |
| `body:has(:focus-visible…)`: `opacity: 0` | Mục 6.1 | Mục 6.1 |
| `body:has(dialog[open]:not(:modal))`: `visibility: hidden` | Popup bản tin mở không modal (tắt JS) không nằm ở lớp trên cùng, nút sẽ đè lên | Mục 6.2. Viết thành luật riêng để trình duyệt không hiểu `:modal` chỉ bỏ đúng luật này |
| `--desktop-only` dưới `48em`: `display: none` | Setting `back_to_top_show_mobile` tắt | — |

Biến riêng của file: `--stf-sn-back-to-top-show-after`, đặt qua thuộc tính `style` của khung; người gọi truyền tham số `show_after`, không đặt biến trực tiếp.

## 6. Khả năng truy cập và giới hạn đã chấp nhận

### 6.1 Nút tự ẩn khi bàn phím đang focus ở nơi khác

- **Vấn đề.** Nút 44px nổi ở góc có thể che trọn một điều khiển nhỏ đang focus. WCAG 2.4.11 cấm việc này.
- **Giải pháp.** Có phần tử khác đang `:focus-visible` thì nút có `opacity: 0` và không nhận bấm. Tab tới chính nút thì nó hiện lại, vì `opacity` không lấy nó khỏi thứ tự Tab.
- **Ngoại lệ.** Ô nhập chữ (`:read-write`) và `select` không làm nút ẩn, vì chúng khớp `:focus-visible` cả khi bấm bằng chuột. Riêng ô số (`[type=number]`) vẫn làm nút ẩn, kể cả khi bấm bằng chuột: ô số lượng rộng 40px, nhỏ hơn nút 44px nên có thể bị che trọn. Áp dụng cho ô số lượng (`snippets/quantity-input.liquid`) và hai ô giá của bộ lọc (`snippets/facet-filters.liquid`).
- **Mất.** Khách dùng bàn phím không thấy nút cho tới khi Tab tới nó; ô nhập chữ và `select` đang focus vẫn có thể bị nút đè. Lead chọn vì a11y đứng trước.

### 6.2 Giới hạn đã chấp nhận

| Giới hạn | Hệ quả |
|---|---|
| App mở `<dialog>` không modal | Nút ẩn suốt lúc dialog đó mở |
| Shopify Inbox, thanh cookie nằm cùng góc | Có thể đè nhau. Theme không biết vị trí của chúng: merchant chỉnh `back_to_top_bottom_offset`, `back_to_top_side_offset` hoặc đổi bên |
| WebKit trên Windows không Tab vào link | Script gắn `tabindex` khi thử; ca bàn phím trên Safari thật **chưa kiểm** |
| Viền nút ở `scheme-1` chỉ 1,24:1 trên nền trắng | Không sửa: icon 18,88:1 đủ để nhận ra nút. Merchant đổi màu scheme thì phải đo lại |

### 6.3 Kết quả trên trang thật (2026-12-26)

Setting mặc định, trừ khi ghi khác.

| AC | Trình duyệt | Kết quả |
|---|---|---|
| N1 hiện sau khi cuộn | Chromium, Firefox, WebKit | 18/18, ở 375×812 và 1440×900 |
| N2 bấm và Enter, mỗi cách hai lần | Chromium, Firefox, WebKit | Đạt (WebKit 8/8) |
| N3 tám setting | Chromium | 8/8, hai khoảng cách lệch 0px |
| N4 tắt thì HTML như cũ; trang ngắn không dài thêm; phần tử khác không dịch | HTML thô; hai ý sau trên cả ba | Đạt |
| N5 thanh mua dính, popup không modal | Chromium | Cách thanh 24px, 88px ở chữ 200 %; popup mở thì nút ẩn |
| A1 axe, tên truy cập | Chromium | Đạt |
| A2 tương phản, vùng chạm, chữ 200 % | Chromium | Đạt; icon `scheme-1` 18,88:1 |
| A3 không che phần tử đang focus | Chromium, Firefox | Đạt |
| A3, ca xấu nhất: bên trái, cách mép 60, `show_after` 100 và 400, sản phẩm 375×812 và 375×600 | Chromium, Firefox | 8/8: ô số lượng thấy đủ 5/5 điểm, nút `opacity: 0` |

Ca xấu nhất từng trượt: nút che trọn ô số lượng. Đã sửa bằng `:not([type=number])` trong selector ở mục 6.1. Các dòng khác đo trước lần sửa này; lần rà sau đó cho thấy chỉ `input` số đổi hành vi (15 loại phần tử, ba trình duyệt).

## 7. Hiệu năng

0 JS, 0 request, không có ảnh. CSS vào bundle chung của theme nên có thể tới cả trang không bật nút. CLS và LCP khi bật so với khi tắt (AC P1): xê dịch 0 và 0, cùng phần tử LCP, số thẻ script bằng nhau (Chromium, trang chủ và sản phẩm, 375 và 1440). Lighthouse trước/sau trên tên miền thật (mobile, đo chung 4 block): LCP trang chủ 2.643 → 2.508, collection 2.566 → 2.511, sản phẩm 3.162 → 3.164 ms; A11y 100, CLS 0; chi tiết ở tasks/reveal-on-scroll.md.

## 8. Phạm vi ảnh hưởng

Gọi ở `layout/theme.liquid` nên bật là có ở mọi trang (R4). Cần kiểm lại khi đổi: trang sản phẩm có thanh mua dính, trang có popup bản tin, trang ngắn (`/search` chưa nhập từ khóa), trang có phần tử `absolute` neo vào `body`.

Đổi `--stf-sticky-buy-space` (khai ở `snippets/sticky-buy.liquid`), `--stf-z-header` hay ba biến `--stf-back-to-top-*` thì nút đổi theo, **đổi tên thì không báo lỗi**.

## 9. Tự kiểm tra khi sửa file này

Mặc định để so: quãng 400, cỡ `medium`, hai khoảng cách 24, bên phải. Script: `tools/qa/back-to-top.cjs` với `show`, `press`, `still`, `focus`.

1. Tắt setting: 0 phần tử `.sn-back-to-top`, `<html>` không có `id`.
2. Bật, trang chủ, 375×812 và 1440×900: cuộn 0 và 400px thì chưa thấy nút; cuộn 500px thì nút cách đáy màn hình 24 ± 1px.
3. Bấm nút hoặc Enter: `scrollY` = 0; Tab một lần thì focus ở `.skip-link`. Làm lại lần hai khi URL đã có `#top`: kết quả y hệt.
4. `/search` ở 1440×1400: `scrollHeight` khi bật bằng khi tắt; link là `display: none`.
5. Cỡ `small`, `medium`, `large`: nút 40, 44, 48px.
6. Tắt "Show on mobile": rộng 767px thì ẩn, 768px thì hiện.
7. Trang sản phẩm khi thanh mua dính đang hiện: nút cách thanh ít nhất 8px.
8. Tab từ đầu tới cuối trang: 0 phần tử đang focus bị nút che trọn. Thử thêm bên trái, khoảng cách bên 60: focus ô số lượng thì nút có `opacity: 0`.
9. `theme check --path .`: 0 error. `tools/qa/css-size.cjs`: không quá 1.400 B minified.

## 10. Câu hỏi mở

- Lý do chọn viền và bo góc theo nút của theme chưa được ghi nhận, cần hỏi lead. Không có Figma để đối chiếu.
- Đã chốt với chủ dự án (2026-12-26): icon `chevron-up`, "left/right" lật ở RTL, nút tự ẩn khi dùng bàn phím.

Cập nhật tài liệu này khi: đổi tham số, đổi cỡ nút tối đa, đổi chỗ gọi trong layout, thêm phần tử nổi mới ở góc màn hình, hoặc có kết quả đo hiệu năng.
