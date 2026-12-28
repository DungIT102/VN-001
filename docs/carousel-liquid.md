# carousel.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/carousel.liquid`
Liên quan: [carousel-slider-js.md](carousel-slider-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) (FR-CAR-1, FR-CAR-2) · kế hoạch `docs/plans/carousel.md` · báo cáo `docs/reports/carousel.md`

Snippet này render khung carousel: vùng `region`, nút trước/sau, chấm, nút tạm dừng và một track cuộn `scroll-snap`. Nó là "nguyên liệu" dùng chung cho PRD-03 (announcement-bar, biến thể `bar`) và PRD-11 (slideshow, biến thể `hero`). Viết tay, tầng 3 của kiến trúc CSS (snippet render markup thì sở hữu CSS). Không có schema, không có setting theo instance. Hành vi (chuyển slide, autoplay) nằm ở [carousel-slider-js.md](carousel-slider-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code của file này, rồi Biên bản chốt §0 của `docs/plans/carousel.md`.
- Không có generator ghi đè. FR-CAR-1 và FR-CAR-2 đã áp (FR-TOKENS t02): độ mờ chấm đọc `--stf-opacity-50`; `--stf-carousel-fg`/`--stf-carousel-dim` đọc `--stf-color-on-media`/`--stf-color-scrim` (base.css mục 1 và 5, xem [base-css.md](base-css.md)). Không còn chú thích `MOVE→base.css`. Giữ [foundation-requests.md](foundation-requests.md) làm bản đối chiếu.
- **Lệch cần biết:** văn bản FR-CAR-2 trong `foundation-requests.md` vẫn mô tả kiểu nút hero "c" (không nền, viền bóng). Code thật là "c1" (mục 5). Giá trị `rgb(255 255 255)` / `rgb(0 0 0 / 0.7)` vẫn đúng.
- Hợp đồng DOM (mục 3) là hợp đồng với JS: đổi tên class `carousel__*`, `data-carousel-status`, `data-label-*` là gãy JS mà không báo lỗi.

## 1. Vì sao track scroll-snap + custom element
**Vấn đề.** Announcement và slideshow đều cần trượt, autoplay đạt WCAG 2.2.2, ít JS.

**Giải pháp (phương án A, người dùng "chốt" 2026-11-29).** Track CSS `scroll-snap` (vuốt có sẵn của trình duyệt) + custom element `<carousel-slider>` lo nút, chấm, phím, autoplay. Snippet chèn `<script type="module">` (trình duyệt khử trùng module cùng URL).

**Ưu điểm.** Vuốt cảm ứng miễn phí; không JS thì vẫn là track ngang vuốt được; 1 request dù n instance.
**Nhược điểm.** Chế độ dọc (`end`) từ PRD-37 cuộn và vuốt được nhưng cần thêm JS cho con lăn chuột (mục 5.11). Thanh cuộn ẩn nên phụ thuộc nút/chấm/phím.

**Cách khác đã cân nhắc (Biên bản §0).**
| Phương án | Vì sao loại |
|---|---|
| B: slide xếp chồng + JS | Không vuốt sẵn, thêm ~0,8 KB JS để vuốt; không JS chỉ thấy slide 1 |
| CSS thuần `::scroll-marker`/`::scroll-button` | Chỉ Chromium; autoplay vẫn cần JS |

## 2. Tham số `render` (17 tham số; thêm `glide` ở FIX-25, `controls_style` ở PRD-11c, `static_wide` và `counter` ở PRD-19a)
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | string | Có | — | Id duy nhất trong trang; id track là `<id>-track` (cho `aria-controls`) |
| `label` | string | Có | — | Tên truy cập của carousel, **đã dịch** |
| `slides` | string (HTML) | Có | — | HTML các slide, truyền bằng `capture`; snippet **không tự bọc** |
| `count` | number | Có | — | Số slide; dùng cho chấm và nhãn. Nơi gọi phải khớp số slide thật |
| `variant` | string | Không | `hero` | `hero` · `bar`; giá trị khác → `hero` |
| `controls_position` | string | Không | `end` | `end` · `bottom` · `sides`; giá trị khác (kể cả `start` cũ) → `end`; bỏ qua với `bar`. `sides` (PRD-17a): trước/sau ở hai bên, canh giữa khung; dùng với `show_dots: false`, không kết hợp `thumbnails` (bố cục thumbnail thắng) |
| `autoplay` | **boolean** | Không | true | Chỉ `false` (boolean) mới tắt. **Bẫy:** chuỗi `'false'` không tắt (code so `autoplay != false`) |
| `interval` | number (giây) | Không | 5 | Trống hoặc ≤ 0 → 5; in ra `data-interval` dạng ms |
| `show_dots` | **boolean** | Không | true với `hero`, false với `bar` | `bar` chỉ hiện chấm khi `show_dots == true`; `hero` chỉ ẩn khi `show_dots == false` |
| `class` | string | Không | — | Class thêm vào `<carousel-slider>` (đã `escape`) |
| `landmark` | **boolean** | Không | true | Thêm 2026-12-09 (PRD-08). Chỉ `false` (boolean) đổi root từ `role="region"` sang `role="group"` (code: `landmark == false`). Dùng khi nhiều carousel lặp trên một trang (thẻ sản phẩm) để tránh axe `landmark-unique`. **Bẫy:** chuỗi `'false'` không tắt, như `autoplay` |
| `thumbnails` | list media | Không | — | Thêm 2026-12-13 (PRD-17a). Media theo thứ tự slide (`media.preview_image`, `media.media_type`). Có truyền thì mỗi chấm thành ô thumbnail (`carousel__dot--thumb`) có ảnh nhỏ và `data-media-type`, KHÔNG render bộ nút thứ hai. Ảnh nhỏ của mô hình 3D (`media_type` là `model`) có thêm huy hiệu `carousel__thumb-badge` (icon `model-3d`) và tên "Go to slide i of N, 3D model" (khóa `carousel.go_to_model_slide`), từ PRD-29. **Chỉ dùng với `controls_position: 'bottom'`**: với `end` cột thumbnail dọc tràn khung (đo 1440: điều khiển cao 400px trong khung 320px). Phần tử thiếu → chấm thường |
| `follow` | **boolean** | Không | false | Thêm 2026-12-14. Chỉ `true` mới in `data-carousel-follow` trên root. JS: carousel trong `<dialog>` nhảy tới slide khớp `data-media-id` của carousel cạnh nút mở khi `overlay:open` ([carousel-slider-js.md](carousel-slider-js.md) mục 12) |
| `glide` | **boolean** | Không | false | Thêm 2026-12-17 (FIX-25). Chỉ `glide == true` **và** có điều khiển (`has_controls`, tức `count > 1`) mới in `data-glide` trên root. Có `data-glide`, mỗi bước trượt đúng một khung theo hướng đi, kể cả cuối → đầu; không truyền thì giữ cuộn như cũ. **Bẫy:** chuỗi `'true'` không bật. Cơ chế: [carousel-slider-js.md](carousel-slider-js.md) mục 13 |
| `controls_style` | string | Không | `default` | Thêm 2026-12-17 (PRD-11c). `default` · `minimal`. Chỉ khi `minimal` **và** `variant: 'hero'` **và** có điều khiển **và** `controls_position` là `end`/`bottom` **và** không truyền `thumbnails` thì `is_minimal` bật: root thêm class `carousel--controls-minimal`; có thêm autoplay thì thêm `data-progress`. Thiếu điều kiện nào thì bỏ qua êm, HTML y như cũ. Chỉ `sections/slideshow.liquid` truyền `'minimal'`. Hiệu lực ở MỌI viewport từ PRD-11d (2026-12-18, mục 5.9); trước PRD-11d chỉ từ 48em |
| `static_wide` | **boolean** | Không | false | PRD-19a. Từ 48em CSS xếp slide thành lưới 2 cột và ẩn điều khiển, số đếm; thiết bị cảm ứng ẩn thêm prev/next dưới 48em. Root thêm class `carousel--static-wide` và `data-static-wide`. Trước PRD-31, chỉ tham số này mới làm carousel một slide bỏ `tabindex` và `aria-roledescription`; nay áp cho mọi nơi gọi (mục 3.1). Chỉ `blocks/_product-media.liquid` truyền (kiểu Lưới) |
| `counter` | **boolean** | Không | false | PRD-19a. In `div.carousel__counter[data-carousel-counter][aria-hidden]` "1/N" sau track, chỉ khi `count > 1`. JS cập nhật số |

Quy tắc suy ra (trong khối `liquid` đầu file): `count <= 1` → không điều khiển, không autoplay, không thẻ script, root không `aria-roledescription`, track không `tabindex` (PRD-31, mục 3.1). Autoplay cần `count > 1`. `aria-live` của track: `off` nếu có autoplay, `polite` nếu không (JS đổi lại lúc chạy).

**Gỡ `start` (PRD-11c, 2026-12-17):** snippet không còn nhánh `start`; giá trị `start` do nơi gọi truyền rơi về `end` (điều kiện `unless carousel_pos == 'bottom' or carousel_pos == 'sides'`). Grep `controls_position` ở `sections/`, `blocks/`: không nơi gọi nào truyền `start` (còn `end` mặc định, `bottom`, `sides`). Lý do và cái mất: mục 5.8.

**Cập nhật 2026-12-26 (Grep `render 'carousel'`):** 4 file production, 5 lần gọi: `sections/announcement-bar.liquid` (`bar`, chỉ gọi khi có từ 2 mục, giữ `region`), `sections/slideshow.liquid` (`hero`, `landmark: false` khi có 1 slide), `sections/quick-view.liquid` (`hero`, `landmark: false`), `blocks/_product-media.liquid` hai lần (khung chính và hộp phóng to, `landmark: false`). Ngoài ra có fixture `sections/qa-carousel.liquid` (gitignored). `snippets/product-card.liquid` không còn gọi.

Nơi gọi (Grep 2026-11-29): chỉ fixture `sections/qa-carousel.liquid` (gitignored). Nơi dùng sau: PRD-03 (`bar`), PRD-11 (`hero`).
**Cập nhật 2026-12-05 (Grep `render 'carousel'`):** `sections/announcement-bar.liquid` (`bar`) và `sections/slideshow.liquid` (`hero`, [slideshow-liquid.md](slideshow-liquid.md)). Slideshow giả định thêm hai điều ở carousel và vá ngoài snippet: (1) `content_for 'blocks'` bọc slide trong `div.shopify-block` nên section đặt `.slideshow .carousel__track > .shopify-block { display: contents }` (carousel giả định slide là con trực tiếp của track); (2) slide có media/overlay/content định vị che `.carousel__controls` (absolute, đứng trước track trong DOM) nên section đặt `z-index: var(--stf-z-raised)` cho điều khiển. Đổi cấu trúc DOM hay vị trí điều khiển ở đây thì kiểm lại slideshow. `assets/slide-video.js` đọc `data-paused` trên `carousel-slider` ([slide-video-js.md](slide-video-js.md)).

## 3. Hợp đồng DOM
```
carousel-slider#id.carousel.carousel--{variant}[.carousel--controls-{pos}]  role=region aria-label
  [aria-roledescription=carousel]                                ← chỉ khi count > 1 (PRD-31)
  [data-label-slide="{{ index }} of N" với [i] thay chỗ index]   ← chỉ khi count > 1
  [data-autoplay data-interval data-label-pause data-label-play] ← chỉ khi có autoplay
  [data-glide]                                                   ← chỉ khi glide: true và count > 1 (FIX-25)
  [data-sliding]                                                 ← JS ghi trong lúc trượt, gỡ sau (FIX-25)
  (slide) [data-slide-move] + --stf-carousel-move-from/-to       ← JS ghi lên 2 slide trong lúc trượt (FIX-25)
  .carousel__controls                                            ← chỉ khi count > 1
    button.carousel__button.carousel__prev
    [.carousel__dots > button.carousel__dot[aria-current] × count]
        (có thumbnails: .carousel__dot--thumb[data-media-type] > img.carousel__thumb [+ icon.carousel__thumb-badge nếu là mô hình 3D])
    [button.carousel__button.carousel__pause > icon pause + icon play]
    button.carousel__button.carousel__next
  .visually-hidden[role=status][data-carousel-status]            ← vùng status rỗng, JS ghi "x of y"
  .carousel__track#id-track[role=group][aria-label=label][aria-live]
    [tabindex=0]                                                 ← chỉ khi count > 1 (PRD-31)
  .carousel__counter[data-carousel-counter][aria-hidden=true]  ← chỉ khi counter: true và count > 1 (PRD-19a)
  (static_wide: root thêm class carousel--static-wide + data-static-wide)
```
(Root là `role=region`, hoặc `role=group` khi `landmark: false`.)
Thứ tự DOM cố định (trước → chấm → tạm dừng → sau → status → track); CSS sắp vị trí. Nút tạm dừng đến sớm trong thứ tự Tab (APG).

**Slide do nơi gọi dựng** (snippet không bọc):
```html
<div class="carousel__slide" role="group" aria-roledescription="slide"
     aria-label="{{ 'carousel.slide_label' | t: index: forloop.index, count: count }}"
     data-block-id="{{ block.id }}" {{ block.shopify_attributes }}>…</div>
```
| Chọn thế này | Lý do (đã ghi nhận) |
|---|---|
| Track `tabindex="0"`, chỉ khi `count > 1` | Axe `scrollable-region-focusable`; người dùng chấp nhận thêm 1 điểm dừng Tab (như body overlay-dialog). Một slide thì không có gì để cuộn, nên không có điểm dừng (mục 3.1) |
| `role=status` + `data-label-slide` | Sau a11y-auditor T04: `aria-live` trên track không đọc khi nhấn Next vì DOM không đổi; JS ghi chữ "x of y" vào status. Không thêm khóa locale |
| `data-block-id` trên slide | Kế hoạch §5 ghi hợp đồng này. Lệch: JS thật không đọc `data-block-id`, nó tìm slide chứa `event.target` (xem [carousel-slider-js.md](carousel-slider-js.md)). Thuộc tính vô hại, giữ theo kế hoạch |
| Điều khiển trước track | Thứ tự Tab theo APG |
| Track `role="group"` + `aria-label` = đúng `label` của root (C1-FIX1, 2026-12-09, commit 08af97f) | Track nhận Tab (`count > 1`) mà không tên bị a11y-auditor bắt (T07); Biên bản PRD-08: file chung nên dùng nhánh `fix/`, kiểm lại slideshow/announcement-bar. **`label` không được rỗng:** nơi gọi truyền chuỗi rỗng thì track mất tên. **Lưu ý:** tên track lặp tên carousel (ở thẻ sản phẩm là tên sản phẩm); P2 chờ NVDA/VoiceOver (AC-T07-A2, CHỜ NGƯỜI) |

### 3.1 Một slide thì không phải carousel (PRD-31, 2026-12-26)
**Vấn đề.** Slideshow một slide không có nút, chấm hay JS, nhưng vẫn được đọc là "carousel", và khung vẫn nhận Tab dù không cuộn được. Khách bàn phím dừng ở một chỗ không làm được gì.

**Giải pháp.** Cả hai thuộc tính theo biến có sẵn `has_controls` (đúng khi `count > 1`):
```liquid
{% if has_controls %}aria-roledescription="carousel"{% endif %}
```
Track dùng cùng điều kiện cho `tabindex="0"`. Biến `has_track_tabindex` cũ, chỉ xét `static_wide`, đã xóa.

| Thuộc tính | `count` là 1 | `count` từ 2 |
|---|---|---|
| root `role`, `aria-label` | có | có |
| root `aria-roledescription="carousel"` | **không** | có |
| track `tabindex="0"` | **không** | có |
| track `role="group"`, `aria-label`, `aria-live` | có | có |

**Ưu.** Bớt một điểm Tab và một câu đọc sai. Từ 2 slide, HTML như trước. Đo trên trang thật với banner (A-A1, 2026-12-26).

**Nhược.** Áp cho mọi nơi gọi: gallery sản phẩm, hộp thoại zoom, xem nhanh khi chỉ có một media. **Tám ca hồi quy ở `docs/tasks/store-pages.md` chưa có kết quả ghi lại (CHƯA KIỂM)**, ví dụ sản phẩm một ảnh: cuộn ảnh zoom bằng phím, Esc trả focus. Snippet không sửa được slide do nơi gọi dựng: nơi gọi phải tự bỏ `role`, `aria-roledescription`, `aria-label` khi chỉ có 1 slide. `_product-media` và `quick-view` làm vậy từ FIX-74, slideshow qua `slide-frame`. Thanh thông báo chỉ gọi snippet khi có từ 2 mục nên không đổi.

## 4. Chiều cao: `--stf-carousel-height`
Track đọc `block-size: var(--stf-carousel-height, auto)`. **Nơi gọi tự khai biến** trên phần tử `carousel-slider` (ví dụ trong `{% style %}` của section, neo `#<id>`). Hero có điều khiển dọc (`end`, từ 48em) **cần** chiều cao này để track dọc có chỗ cuộn; fixture đặt sẵn. Dưới 48em `end` là track ngang (mục 5.12). Quy tắc CLS chung: slide phải giữ chỗ bằng `aspect-ratio` hoặc chiều cao.

## 5. CSS: nhà của từng quy tắc
| Tầng | Có trong file | Nội dung |
|---|---|---|
| 1 base.css | Chỉ đọc | `--stf-size-*`, `--stf-space-*`, `--stf-radius-full`, `--stf-border-bold/thin`, `:focus-visible`, `.visually-hidden` |
| 3 `{% stylesheet %}` | Có | Toàn bộ luật |
| 5 `{% style %}` | Không | Chiều cao do nơi gọi khai |

**FIX-25: ba luật glide trong `{% stylesheet %}` (tầng 3).**
| Selector | Làm gì | Vì sao |
|---|---|---|
| `.carousel[data-sliding] .carousel__track` | `scroll-snap-type: none; overflow-anchor: none` | Còn snap thì trình duyệt kéo track giữa hiệu ứng; còn anchoring thì Firefox trôi tới 900 px ở slideshow dọc (đo 2026-12-17). Độ đặc hiệu 0,3,0 bằng luật snap dọc `:defined`, thắng nhờ đứng sau, không `!important` |
| `.carousel__slide[data-slide-move]` | `animation: carousel-slide-move calc(2 * var(--stf-duration-base)) var(--stf-ease-out) both` | 600 ms (2 × base) khai ở MỘT nơi; `both`: slide đi giữ điểm cuối tới khi JS dọn (không nháy một khung), slide đến giữ điểm đầu. Luật reduced-motion của `base.css` đã rút `animation-duration`, không thêm luật riêng |
| `@keyframes carousel-slide-move` | `from { translate: var(--stf-carousel-move-from) } to { translate: var(--stf-carousel-move-to) }` | Chỉ `translate` (compositor). Hai biến do JS ghi dạng giá trị đầy đủ |
CSS carousel 5.447 → 5.771 B min sau FIX-25 vòng 1 (số lead ghi trong Lịch sử `docs/tasks/fix-motion.md`; ghi nhận, tôi chưa đo lại).

Biến: `--stf-carousel-height` (nơi gọi khai). **Từ PRD-17a, `--stf-carousel-fg` và `--stf-carousel-dim` không còn được khai trên `.carousel--hero`**: luật đọc `var(--stf-carousel-fg, var(--stf-color-on-media))` và `var(--stf-carousel-dim, var(--stf-color-scrim))`, nên nơi gọi đặt biến ở bất kỳ tổ tiên nào cũng thắng. Mặc định giữ nguyên `rgb(255 255 255)` / `rgb(0 0 0 / 0.7)`. Xem mục 5.7 cho 5 biến công khai.

### 5.1 Vị trí điều khiển và hướng chuyển
| `controls_position` | < 48em | ≥ 48em | Hướng track |
|---|---|---|---|
| `bottom` | Hàng ngang giữa đáy. Từ FIX-60: luôn một hàng nút, nhiều chấm thì chấm xuống dòng BÊN TRONG viên thuốc (trừ `minimal`) | Như < 48em; nơi gọi đặt `--stf-carousel-controls-end` thì hàng hẹp lại và lệch trái vừa đủ để không chạm chỗ đã chừa | Ngang (`scroll-snap-type: x`) |
| `end` (mặc định) | **Từ `home-feedback-4`:** hàng ngang hero ở đáy khung, vuốt ngang (mục 5.12). Từ PRD-11d đến trước đó là cột dọc cách mép 16px | Cột dọc mép cuối (`inset-inline-end: --stf-space-32`) | Ngang (`x`) dưới 48em; dọc (`y`) từ 48em, chỉ khi `:defined`; từ 2 slide thì vuốt và lăn chuột được (PRD-37, mục 5.11) |
| `bar` | Lưới `auto minmax(0,1fr) auto auto`: prev \| track \| next \| pause; chấm hàng 2 | Như < 48em | Ngang |

- Dọc: mũi tên xoay `rotate(90deg)` (không xuất icon mới), `writing-mode: vertical-lr` cho dải chấm, từ 2 slide `overflow: hidden auto` để cuộn và vuốt (mục 5.11).
- **FIX-34: `writing-mode` còn khai trên `.carousel--controls-end .carousel__dot::before` và `::after`.** Vì sao: Safari cũ ép `writing-mode` của `button` về ngang, nên `vertical-lr` ở `.carousel__dots` không tới được vạch (vạch nằm ngang, tràn khung trên iPhone 8 Plus). Khai thẳng trên pseudo-element thì kích thước logic của vạch tính theo trục dọc, không phụ thuộc `button`. Không đổi markup, không JS (Biên bản `docs/plans/mobile-real-device.md` mục 0, Phần 2). **Bẫy:** khai `writing-mode` trên `button` là vô ích. **Bẫy kiểm:** WebKit của Playwright là bản mới, không tự lộ lỗi; phải ép `.carousel__dot { writing-mode: horizontal-tb !important }` (`FORCE_HTB=1 node qa/fix34-dots.cjs`, từ `tools/`). Kết quả: trước sửa 15 điều kiện trượt, sau sửa 0 (Chromium, WebKit). **Chỉ mới giả lập; iPhone / Safari cũ thật chưa xác nhận.** CSS tăng +116 B min (báo cáo).
- `:defined` (chỉ chọn custom element đã đăng ký): không JS hoặc module lỗi → track vẫn ngang, vuốt được. Điều khiển `:not(:defined)` là `visibility: hidden` (giữ chỗ, CLS 0, ra khỏi thứ tự Tab).
- `.carousel--bar:has(> .carousel__controls)`: bar 1 slide (không điều khiển) vẫn là block thường, không có cột trống.
- Track dọc của `end` chỉ có từ 48em (`home-feedback-4`, mục 5.12; trong khoảng PRD-11d thì có ở mọi viewport). Các gạch đầu dòng trên về cột dọc (xoay mũi tên, `writing-mode`, FIX-34) cũng chỉ áp từ 48em. JS đọc lại trục khi media query `(min-width: 48em)` đổi.

### 5.2 Kiểu nút hero: a/b/c/c1/c2 (lịch sử c → c1)
Biên bản chỉ ghi các kiểu "c" và "c1"; nội dung a, b, c2 trong nguồn tôi đọc **chưa được ghi nhận** (xem Câu hỏi mở).
| Kiểu | Trạng thái | Nội dung (Biên bản) |
|---|---|---|
| c | Đã thay | Mũi tên và chấm KHÔNG nền, viền bóng tối `filter: drop-shadow`; nút tạm dừng tròn tối. Người dùng chọn sau design-fidelity-qa P2 |
| c1 | **Đang dùng** | Prev, next, pause đều nền tròn tối mờ `--stf-carousel-dim`, icon `--stf-carousel-fg`; dải chấm trong "pill" tối cùng màu; bỏ `drop-shadow`; focus 2 lớp: outline sáng + quầng tối (`box-shadow`) |

**Vấn đề (vì sao c → c1).** a11y-auditor đo kiểu c: chấm thường trên nền sáng ~1.9:1, mũi tên 2.3–3.7:1, focus `#111` trên slide tối 1.0:1. **Giải pháp.** c1; người dùng "c1. ok cho trần 3,4 KB". **Ưu.** Tương phản độc lập ảnh: chấm thường 3.53, chấm hiện tại 5.31, icon 6.6–14, focus ≥ 7.2 (báo cáo T02-A1/A2, tỷ lệ tương phản đo trên slide thử). **Nhược.** +205 B CSS (3277 → 3482 B trần); chấm thường 3.53:1 sát ngưỡng 3:1 (P2, không giảm opacity/alpha pill); tương phản trên **ảnh thật** chưa đo, làm ở PRD-11. **Cách khác:** kiểu c (loại vì đo trượt).

### 5.3 Chấm: hộp cố định + `scale` (lý do CLS)
**Vấn đề.** Bản đầu đổi `inline-size` của `.carousel__dot[aria-current='true']` từ 24 → 48; mỗi tick autoplay làm chấm giữa dịch, CLS 0.00017–0.00025 mỗi lần (perf-auditor T06).
**Giải pháp (người dùng chọn "b").** Hộp chấm cố định 1.5rem (vùng chạm; từ FIX-60 đọc `--stf-carousel-dot-size`, mặc định `--stf-size-24`, xem mục 5.6); `::before` là thanh 20×4 px (rộng bằng 5/6 hộp); chấm thường là thanh đó `scale: 0.2 1` (4 px), chấm hiện tại `scale: 1`. Chỉ `transform`/`opacity`. Ở cột dọc đổi trục: `scale: 1 0.2`. `scale` là thuộc tính vật lý nên phải tự đổi trục (**bẫy**: quên thì chấm dọc bị dẹt sai chiều).
**Ưu.** CLS carousel = 0 sau sửa. **Nhược.** Phải duy trì quy tắc đổi trục; opacity chấm thường = `var(--stf-opacity-50)` (0.5; FR-CAR-1 đã áp, đo chấm 3.53 / 5.31 không đổi). **Cách khác:** giữ đổi `inline-size` — loại vì CLS.

### 5.4 forced-colors
`@media (forced-colors: active)`: nút có `border: var(--stf-border-thin) solid ButtonText`; chấm `background-color: ButtonText; opacity: 1`; bỏ `box-shadow` focus. Kết quả kiểm: nút/chấm hiện (AC-T07, báo cáo).

### 5.5 Bẫy CSS
- `.carousel__pause .icon:last-child { display:none }` rồi `[data-paused] … :last-child { display:inline-flex }`: phần phục hồi cần vì snippet `icon` đặt `display` bằng `:where` (độ đặc hiệu 0). `data-paused` chỉ đặt trên root `carousel-slider`.
- `outline-offset` của track âm (`--stf-border-bold`) để viền focus nằm trong, vì mép track có thể sát viewport.
- Luật hero ghi đè màu/offset của `:focus-visible` trong base.css.

### 5.6 Hàng điều khiển hero tự xuống hàng (FIX-17, 2026-12-12)
Luật `.carousel--hero .carousel__controls` có thêm 3 khai báo (Grep `snippets/carousel.liquid`): `max-inline-size: 100%`, `flex-wrap: wrap`, `justify-content: center` (cạnh `width: max-content` và `margin-inline: auto` có sẵn).

**Cập nhật FIX-60 (57ea2c95, 2026-12-26): `bottom` không còn xuống hàng.** Phần còn lại của mục này là lịch sử FIX-17; `flex-wrap: wrap` nay chỉ còn tác dụng với `bottom` kiểu `minimal`.
- **Vấn đề.** Chấm và nút tính bằng `rem`. Chữ 200% làm chúng to gấp đôi: sáu slide chiếm ba hàng, đè giữa khung ảnh trên điện thoại, che nút 3D; nút Next có thể che nút zoom.
- **Cập nhật `home-feedback-4`:** dưới 48em, cùng các mức chặn và `nowrap` còn áp cho kiểu `minimal` của `end` và của hàng có autoplay (mục 5.12). Selector hiện tại của luật `bottom` là `.carousel--controls-bottom:not([data-progress])`.
- **Giải pháp.** Ở `.carousel--controls-bottom:not([data-progress])`: hàng nút `flex-wrap: nowrap`; dải chấm tự `wrap` bên trong viên thuốc; cỡ chấm và nút có mức chặn theo bề rộng khung (`cqi`):

| Biến nội bộ (nơi gọi không đặt) | Công thức | Ở cỡ chữ thường |
|---|---|---|
| `--stf-carousel-dot-size` | `min(var(--stf-size-24), max(var(--stf-container-xs) * 0.075, 7cqi))` | 24px; không bao giờ dưới 24px |
| `--stf-carousel-button-fit` | `min(var(--stf-size-36), max(var(--stf-container-xs) * 0.1125, 12cqi))` | 36px; không bao giờ dưới 36px |
| `--stf-carousel-controls-gap` | `min(var(--stf-space-8), 2.5vw)` | 8px |
| `--stf-carousel-controls-room` | bằng `--stf-carousel-controls-end`, chỉ từ 48em | 0 |

- Hàng `bottom` (cả `minimal`) còn có `z-index: var(--stf-z-raised)` để nằm trên nút zoom và trình xem 3D trong slide, và `pointer-events: none` (từng nút nhận lại `auto`) để khoảng giữa vẫn bấm được slide.
- **Bẫy.** `cqi` đo theo khung chứa gần nhất có `container-type`: trang sản phẩm là khung ảnh, xem nhanh là cả bảng hộp thoại, nên ở đó mức chặn lỏng hơn khi ảnh chỉ chiếm nửa bảng. `--stf-carousel-button-size` do nơi gọi đặt thì không bị chặn.

**Vấn đề.** `width: max-content` = 2 nút 36 px + n chấm 24 px + gap. Quick view ở 320 px, sản phẩm 8 ảnh: 280 px > khung 273 px, nút Next bị cắt, dialog cuộn ngang 7 px (WCAG 1.4.10). Nguồn: PRD-17r AC-T05-A1 / AC-T07-A1; lỗi có từ PRD-02/PRD-14 (Biên bản `docs/plans/fix-carousel-overflow.md` mục 0).

**Giải pháp.** `max-inline-size: 100%` chặn hàng rộng hơn khung; `flex-wrap: wrap` cho phép dải chấm xuống hàng riêng; `justify-content: center` giữ các hàng ở giữa.

| Trường hợp | Kết quả |
|---|---|
| Đủ chỗ | Không đổi: Δ 0 px (9 ô đo) |
| Thiếu chỗ (320 px, 8 ảnh) | 2 hàng: Previous + chấm, rồi Next; cao 36 → 80 px |
| `carousel--bar` | Không chạm: `.carousel__controls` là `display: contents` |
| Cột dọc `end` ≥ 48em | Không wrap: `height: max-content` |

Đo (báo cáo FIX-17, `docs/reports/fix-carousel-overflow/`: baseline.json, after.json, cls.json, a11y.json): `.overlay-dialog__body` 280/273 → 273/273; CSS +59 B min (trần 60 B); CLS 0; axe 0; nút ≥ 36, chấm 24.

**Ưu.** CSS thuần, không mất chức năng, vùng chạm giữ nguyên. **Nhược.** Rất hẹp + nhiều ảnh thì điều khiển 2 hàng, che thêm đáy ảnh.

**Cách khác đã cân nhắc (chép từ Biên bản).**
| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| A: wrap (chọn) | CSS thuần, đủ chỗ thì không đổi | 2 hàng khi rất hẹp | Chọn |
| B: ẩn chấm bằng container query | Một hàng | Mất nhảy tới ảnh; thêm `container-type` rủi ro bố cục nơi khác | Loại |
| Bộ đếm "3 / 8" | Gọn | Cần JS | Loại |

**Đã biết (có sẵn, không do FIX-17).** Cột dọc `end` có thể tràn khi slideshow thấp hơn cột; announcement-bar ở 375 px Tab chỉ tới Pause.

### 5.7 Thumbnail, `sides` và 5 biến công khai (PRD-17a, 2026-12-13/14)
**Vấn đề.** Gallery sản phẩm cần hàng thumbnail đè đáy khung và nút trước/sau hai bên cho dialog zoom, mà không viết carousel thứ hai và không để block chọc vào `.carousel__*` (§0.5 luật 3).

**Giải pháp.** Thumbnail là tham số `thumbnails` (mục 2); nút hai bên là `controls_position: 'sides'`; tùy biến bằng 5 biến CSS công khai, đã ghi mặc định trong khối `{% doc %}` đầu snippet:
| Biến | Mặc định (khi không đặt) | Dùng cho |
|---|---|---|
| `--stf-carousel-fg` | `--stf-color-on-media` | màu glyph và vòng focus điều khiển hero |
| `--stf-carousel-dim` | `--stf-color-scrim` | nền đĩa/viên thuốc điều khiển hero, halo focus |
| `--stf-carousel-button-size` | `--stf-size-36`; với `bottom` không `minimal` là `--stf-carousel-button-fit` (nội bộ, mục 5.6) | rộng/cao nút trước/sau/tạm dừng |
| `--stf-carousel-sides-inset` | `--stf-space-16` | đệm hàng điều khiển `sides` |
| `--stf-carousel-controls-end` | `0px` | với `bottom`, từ 48em: chỗ chừa ở **bên phải** khung (cả khi chữ chạy phải sang trái) cho nút nơi gọi đặt (zoom). Từ FIX-60 áp cho cả hàng: ảnh nhỏ dừng trước chỗ đó; hàng chấm giữ ở giữa tới khi sắp chạm rồi lệch trái. Hàng chấm chỉ đặt đúng khi khung carousel là size container rộng bằng carousel |

Hành vi từ 48em khi có thumbnail: hàng nằm 28px từ mép đầu và 28px từ đáy (P01), nút trước/sau bị ẩn (vẫn trong DOM cho màn dưới 48em), tối đa 8 ô hiện (`--stf-carousel-thumb-max`), thừa thì cuộn ngang; ô rộng tối đa `--stf-size-56` (từ FIX-60: `min(var(--stf-size-56), max(var(--stf-container-xs) * 0.175, 12cqi))`, tức 56px ở cỡ chữ thường, bị chặn theo khung khi chữ phóng to nhưng không dưới 56px), cách `--stf-size-10`, tỷ lệ 56/72. Ô của mô hình 3D có huy hiệu `.carousel__thumb-badge` ở góc trên phải, cũng chỉ hiện từ 48em, dùng cùng màu glyph và nền với nút hero. Dưới 48em `.carousel__thumb` là `display: none` nên ảnh lazy không được tải; chấm `::before` hiện thay. Ô đang chọn: gạch chân 2px màu `--stf-scheme-text` cộng vạch sáng `box-shadow` 2px màu `--stf-scheme-bg` bên dưới (đo 1:1 trên ảnh tối trước khi thêm vạch sáng; Biên bản 2026-12-13, T02 LƯU Ý 4). forced-colors: ô nghỉ `Canvas`, ô chọn `Highlight`.

**Ưu.** Một carousel, hai dạng; block chỉ đặt biến.
**Nhược.** Trần CSS tăng 3.482 → 5.447 B min / 1.410 B gzip (Biên bản: 4.950 → 5.000 → ~5.250 → 5.450; người dùng "ok/đồng ý" từng bước). **Bẫy:** hàng chấm thumbnail có `padding 4px + margin -4px` để chừa vòng focus (outline 2px + halo 4px) vì `overflow-x: auto` cắt cả hai trục; đổi hai số này là mất vòng focus. `border-radius: 0` ở `.carousel__dots` thumbnail ghi đè viên thuốc của hero.
**Cách khác (Biên bản 2026-12-13).** Gallery riêng không JS: lặp logic carousel (§0.5 P1). Loại.

### 5.8 Biến thể `minimal` cho slideshow (PRD-11c, 2026-12-17)
Nguồn lý do: Biên bản chốt `docs/plans/slideshow-controls.md` mục 0; số đo: `docs/reports/slideshow-controls.md`. Hình mẫu: `Desktop/Sources/carousel__controls_style.png`. Khi viết (PRD-11c) chỉ từ 48em; **PRD-11d (2026-12-18) mở ra mọi viewport, xem mục 5.9**. Nơi gọi khác (không truyền `controls_style`) vẫn giữ HTML như trước.

**Quyết định đã chốt (chép từ Biên bản).**
| Quyết định | Được | Mất |
|---|---|---|
| Có thanh tiến độ ở dot hiện tại (đổi quyết định PRD-11 2026-12-04 "không thanh tiến độ") | Người xem thấy thời gian tới slide kế | Thêm JS giữ thời gian còn lại ([carousel-slider-js.md](carousel-slider-js.md) mục 14) |
| Bỏ nền tối sau mũi tên và dot, thay bằng viền bóng tối mảnh | Giống hình mẫu | Tương phản dựa vào bóng: 3 lớp `drop-shadow` để dot nghỉ (50%) đạt 3:1 trên nền trắng; thấp nhất đo 3,95:1 |
| Giữ bước 24px giữa các dot (vùng chạm WCAG 2.5.8) | Vùng chạm đạt | Cột dot thưa hơn hình mẫu |
| Dot hiện tại: nền thanh trắng mờ, lớp trắng sáng đầy dần tới hết thanh lúc chuyển ảnh; dừng thì cả thanh sáng | Theo lời người dùng | Đây là cách hiểu của lead, đã nói lại với người dùng |
| Gỡ vị trí `start` (người dùng: "bỏ vị trí bên trái đi") | Bớt CSS chết, bớt một tổ hợp phải kiểm | Giá trị `start` đã lưu rơi về `end` |

**Dot di chuyển ăn khớp (clip-path + translate cùng nhịp).**
**Vấn đề.** Đổi `width` của dot hiện tại gây layout shift (mục 5.3) và các dot kề không co giãn đồng bộ.
**Giải pháp.** Hộp dot 24px giữ nguyên (vùng chạm). Thanh là pseudo-element cố định 56px × 4px (`--stf-size-56`, `--stf-size-4`) bị cắt bằng `clip-path: inset(… round …)`: `--stf-carousel-bar-idle` (còn 4px = dot nghỉ) và `--stf-carousel-bar-full`. Các dot đứng SAU dot hiện tại dời bằng `translate` đúng `--stf-carousel-bar-travel` = 56 − 4 = 52px (selector `.carousel__dot[aria-current='true'] ~ .carousel__dot`). Clip-path và translate dùng chung `--stf-carousel-bar-motion` = `calc(2 * var(--stf-duration-base)) var(--stf-ease-out)` (cùng nhịp với ảnh trượt) và đổi trong cùng một lần cập nhật style, nên khe giữa hai dot kề luôn 20px. `.carousel__dots` chừa chỗ đi tới bằng `padding-inline-end` nên khung dải chấm không đổi kích thước.
**Ưu.** Không animate width/height; CLS trong điều khiển = 0; khe lệch ≤ 0,5px (RTL 1,0px) ở mọi mẫu đo.
**Nhược.** Nhiều biến `--stf-carousel-bar-*` phải lật theo trục (ngang LTR mặc định; `:dir(rtl)` đảo; `controls-end` dọc): quên một biến là sai trục mà không báo lỗi. `clip-path` cắt `box-shadow` nên bóng phải là `filter: drop-shadow` ở `.carousel__dots`.
**Cách khác.** Animate `inline-size` của dot: loại (layout shift, như mục 5.3).

**Lớp sáng và bóng.** `::before` = thanh mờ (`color-mix(in srgb, var(--stf-color-on-media) 50%, transparent)`, **không dùng `opacity`** vì bóng vẽ từ alpha); `::after` = lớp sáng `--stf-color-on-media`, `opacity: 0` ở dot nghỉ, `1` ở dot hiện tại. Có `data-progress` và không `data-paused`: `::after` chạy `@keyframes carousel-bar-fill` (chỉ `scale` từ `--stf-carousel-bar-from` về 1, tuyến tính, thời lượng `var(--stf-carousel-interval, 0s)`); không có `data-running` thì `animation-play-state: paused` (đứng yên khi hover/focus/ngoài màn hình); có `data-paused` thì không animation, thanh đầy. Prev/next/dots: nền trong suốt, `filter` 3 lớp `drop-shadow` màu `--stf-carousel-shadow` (= `--stf-color-overlay`). Pause: đĩa `color-mix(in srgb, var(--stf-color-overlay) 50%, transparent)` (không dùng `--stf-color-scrim` vì 70%). Hover (chỉ trong `@media (hover: hover)`): đĩa trắng `--stf-color-on-media`, glyph `color-mix(in srgb, var(--stf-color-overlay) 60%, var(--stf-color-on-media))`, bỏ bóng; glyph hover đo 5,74:1. Không dùng `--stf-scheme-*` cho glyph vì scheme tối cho chữ sáng.
**forced-colors.** Thanh mờ = `ButtonText`, lớp sáng = `Highlight`, `filter: none`, nền prev/next/dots = `Canvas` (biến thể trong suốt nên `ButtonText` sẽ nằm thẳng trên ảnh); nút giữ viền `ButtonText` của luật chung. **Giảm chuyển động:** đổi trạng thái ngay; autoplay đã dừng nên thanh đầy.

**Đo (báo cáo, Chromium).** CSS carousel 5.771 → 9.472 B min. Lighthouse `/` phần theme (trung vị 5): mobile 93, desktop 95; A11y 100; axe 0; chu kỳ lớp sáng 5000 ± 17 ms. Nợ: NVDA/VoiceOver, editor thật, iPhone thật, Firefox.
**Đã biết (P2 chấp nhận, báo cáo).** Viền focus chỉ ôm 24px đầu thanh; bấm Next giữa chừng thì lớp sáng của dot cũ bật đầy rồi co.

### 5.9 Minimal và cột `end` ở mọi viewport (PRD-11d, 2026-12-18)
**Lịch sử một phần.** Từ `home-feedback-4`, cột `end` và track dọc chỉ còn từ 48em (mục 5.12). Kiểu `minimal` vẫn áp mọi viewport.

Nguồn lý do: Biên bản chốt `docs/plans/slideshow-controls-all.md` mục 0 (2026-12-18); số đo: `docs/reports/slideshow-controls-all.md`.

**Vấn đề.** Sau PRD-11c, kiểu minimal và cột `end` chỉ có từ 48em. Trên mobile slideshow vẫn dùng hàng điều khiển cũ có nền, không có thanh tiến độ; setting Controls position không có tác dụng (`info` cũ: "On small screens the controls are always at the bottom.").
**Giải pháp.** (1) Mọi luật `.carousel--controls-minimal …` ra khỏi `@media (min-width: 48em)`; hover minimal chỉ còn `@media (hover: hover)`. (2) Luật `.carousel--controls-end` (cột dọc, xoay glyph 90°, dot dọc, track dọc) cũng ra khỏi media. `inset-inline-end` = `--stf-space-16` mặc định, `--stf-space-32` từ 48em. (3) Hai khối `@media (min-width: 48em)` liền kề được gộp (giữ CSS +217 B, trần 220 B). Luật minimal phải đứng SAU khối `controls-end` vì cùng độ đặc hiệu trên `scale` của dot.
**Ưu.** Một bộ luật cho mọi viewport, không khai lặp riêng cho minimal (Biên bản G2a, §0.5 luật 4, ước ~−250 B). Right giống nhau ở mọi màn hình.
**Nhược.** Luật `end` áp cho MỌI nơi gọi `end`: **fixture `qa-car-hero-end` đổi hình ở < 48em** (production chỉ slideshow dùng `end`; Grep `render 'carousel'` 2026-12-18: announcement-bar `bar`, quick-view `bottom`, `_product-media` bottom/sides). Ở Right, PRD-11d chấp nhận cái mất là khách không vuốt được ảnh; **PRD-37 đã đổi quyết định này**: vuốt dọc sang slide, tới slide đầu hoặc cuối thì trang cuộn tiếp (mục 5.11). Nút vẫn còn (WCAG 2.5.1). Bottom + `adapt` + nội dung cao hơn khung 3/4 ở mobile vẫn bị nút đè (ngoại lệ AC-4, có sẵn từ trước; vào `docs/refactor-backlog.md`).

Bảng dưới là so sánh lúc chốt PRD-11d; phần "không vuốt" không còn đúng với code.

| Lựa chọn (Right trên mobile) | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **Dọc, không vuốt (đã chọn)** | Giống desktop; vuốt dọc cuộn trang | Khách mobile không vuốt ảnh được | Có: a11y giữ (có nút), người dùng chốt |
| Right mobile vẫn hàng ngang như trước | Không đổi hành vi | Setting không có tác dụng ở mobile, trái ý "áp dụng cả mobile" | Không |
Biên bản chỉ ghi phương án đã chọn ("phương án B có chỉnh") và cái được/mất của nó; các phương án bị loại là cách tôi diễn đạt lại từ bối cảnh, **chưa xác minh với lead** ngoài hai dòng trên. Cái mất "không vuốt được" đã hết từ PRD-37.

**Không đổi chỗ khác.** Quick view, gallery, thanh thông báo: HTML và computed style như trước (T02-N5: 0 khác biệt ở 375 và 1440).
**Lề chữ slide (lịch sử).** Khi Right còn là cột dọc trên điện thoại, slideshow đặt biến `--stf-slide-px-end` để chữ không nằm dưới cột. `home-feedback-4` bỏ cột đó nên biến đã bị xóa khỏi code ([slide-frame-liquid.md](slide-frame-liquid.md) mục 8.1).

### 5.10 Danh sách tĩnh và số đếm (PRD-19a)
- **Vấn đề.** Gallery kiểu lưới cần cùng một markup là lưới trên màn rộng và carousel trên điện thoại.
- **Giải pháp.** Từ 48em: `.carousel--static-wide` ẩn `.carousel__controls`, `.carousel__counter`; track `display: grid` 2 cột, `gap: var(--stf-size-2)`, `block-size: auto`, `overflow-anchor: none`; slide lẻ cuối `grid-column: 1 / -1`. Khối này phải đứng SAU luật `.carousel--hero` (cùng độ đặc hiệu về `display`). `.carousel__counter` là viên thuốc ở góc dưới phía cuối, `pointer-events: none` để chạm xuyên xuống ảnh.
- **Bẫy.** Nơi gọi đặt `position` cho slide (nút zoom) thì slide vẽ đè lên prev/next đứng trước nó trong DOM. Từ FIX-60 luật chung của `bottom` lo việc này: `.carousel--controls-bottom .carousel__controls` có `z-index: var(--stf-z-raised)` và `pointer-events: none`, từng nút nhận lại `auto` (mục 5.6). Luật cũ `.carousel--static-wide .carousel__button { z-index: 1 }` đã gỡ.
- **Ưu.** Không in ảnh hai lần. **Nhược.** Snippet thêm luật chỉ một nơi dùng; hành vi phải tắt bằng JS ([carousel-slider-js.md](carousel-slider-js.md) mục 15).

### 5.11 Track dọc cuộn và vuốt được (PRD-37, 2026-12-28)
Từ `home-feedback-4`, mục này chỉ đúng **từ 48em**.

Nguồn: kế hoạch `docs/plans/home-upgrade-10.md` (mục 0 và mục 2) và Lịch sử `docs/tasks/home-upgrade-10.md` (Task.02).

**Vấn đề.** Người dùng yêu cầu slideshow, ngoài nút bấm, cuộn được bằng chuột; tới slide cuối thì trang cuộn tiếp. Bản cũ để track dọc `overflow: hidden`.

**Giải pháp.** Thử nền tảng trước (CSS), chỉ thêm JS ở chỗ CSS không đủ.
```css
.carousel--controls-end:defined .carousel__controls ~ .carousel__track {
  overflow: hidden auto;

  .carousel__slide {
    scroll-snap-stop: always;
  }
}
```
| Phần | Vì sao |
|---|---|
| `.carousel__controls ~` | Class `--controls-end` in cả khi chỉ có 1 slide; điều khiển chỉ có từ 2 slide |
| `.carousel__slide` là con cháu, không phải con trực tiếp | Slide là theme block thì bị bọc trong `div.shopify-block` |
| `scroll-snap-stop: always` | Một cú vuốt không nhảy qua nhiều slide |
| Không khai `overscroll-behavior-y` | Giữ `auto`: hết slide thì cuộn chuyền sang trang |

Con lăn chuột: Firefox và WebKit đạt chỉ bằng CSS, còn Chromium (bản của Playwright) bị snap kéo nấc 100px về, khách kẹt. Phần JS ở [carousel-slider-js.md](carousel-slider-js.md) mục 17.

**Ưu.** Đúng yêu cầu; vuốt dùng cuộn sẵn có của trình duyệt. **Nhược.** Vuốt hoặc lăn trên khung nay đổi slide trước rồi mới tới trang, nên qua khỏi slideshow tốn thêm thao tác. Không có JS thì track vẫn ngang như trước.

**Giới hạn đã biết (lead nhận).** Firefox: cuộn ngược một mạch từ dưới trang lên thì trang về đầu nhưng slideshow vẫn ở slide 3, vì trình duyệt giữ chuỗi cuộn cho trang và JS không nhận được sự kiện. Khách không kẹt: nghỉ một nhịp rồi cuộn là đổi slide. Chuột và trackpad thật: **CHỜ NGƯỜI**.

### 5.12 Right dưới 48em: vuốt ngang, một hàng dấu ở đáy (home-feedback-4, 2026-12-28)
Nguồn: `docs/tasks/home-feedback-4.md` mục 0, Task.02, Task.05.

**Vấn đề.** Right trên điện thoại là cột dấu bên cạnh ảnh và vuốt dọc: khách phải vuốt qua hết các slide mới cuộn được trang. Người dùng chọn đổi (phương án B).

**Giải pháp.** Mọi luật cột dọc của `.carousel--controls-end` nằm trong `@media (min-width: 48em)`. Dưới đó không còn luật `end` riêng, nên hàng ngang hero và track ngang mặc định được dùng. Từ 48em như cũ. Setting `controls_position` không đổi id và giá trị đã lưu.

| | Nội dung |
|---|---|
| Được | Vuốt ngang đổi slide, vuốt dọc cuộn trang ngay; dấu và nút dừng một hàng ở đáy khung |
| Mất | Merchant không còn chọn được cột dấu bên phải trên điện thoại |

**Vì sao CSS, không sửa JS.** `carousel-slider.js` đọc trục từ `scroll-snap-type` đã tính của track, và đọc lại khi qua mốc 48em. CSS đổi trục thì JS tự theo.

**Bẫy: `end` dưới 48em không phải `bottom`.** Nó chỉ nhận hàng và track hero gốc. Nó KHÔNG nhận phần thêm của `bottom`: `z-index` trên hàng, khe bấm xuyên (`pointer-events`), `--stf-carousel-controls-end`. Slideshow tự nâng `z-index` ở section. Nơi gọi mới có nút đặt trong slide phải tự lo.

**Trần cỡ khi chữ phóng to (dưới 48em).** Áp cho `:is(.carousel--controls-end, [data-progress]).carousel--controls-minimal`, tức `end` và hàng `minimal` có autoplay (slideshow ở cả hai vị trí). Hàng `nowrap`, cỡ dấu, nút và thanh tiến độ chặn theo khung như mục 5.6. Lý do: năm dấu ở chữ 200 % tràn khung 320px và nút dừng rớt xuống chữ của slide. Ở cỡ chữ thường token vẫn thắng.

**Một công thức, ba bản.** `min(var(--stf-size-36), max(var(--stf-container-xs) * 0.1125, 12cqi))` nằm ở: luật `bottom` không `data-progress`, luật dưới 48em ở trên (cả hai trong `carousel.liquid`), và `--stf-local-b-slide-video-size` trong `blocks/_slide-video.liquid`. **Đổi một chỗ phải đổi cả ba**, nếu không nút video và nút carousel lệch cỡ mà không có lỗi nào báo.

## 6. Khả năng truy cập (tóm tắt, số đo trong báo cáo)
axe 0 vi phạm (112 lượt, T07-A1). Nút ≥ 36 px (thiết kế 36, chấm 24). `prefers-reduced-motion`: JS chuyển `instant`, không autoplay. NVDA/VoiceOver: **CHỜ NGƯỜI** (kịch bản 10 bước trong báo cáo).

## 7. Hiệu năng (báo cáo 2026-11-29)
| Mục | Trần | Đo |
|---|---|---|
| CSS snippet, minified | 3482 B (đã nâng 1843 → 3277 → 3482 B, người dùng "ok" mỗi lần) | 3435 B min (trước FR-TOKENS: 3400 B, +35 B); gzip chưa đo lại |
| CSS sau PRD-17a | 5.450 B min / 1.410 B gzip | 5.447 / 1.410 (`docs/reports/main-product.md`) |
| CSS sau FIX-25 | không còn trần cứng (trần ước tính cũ không áp) | 5.771 B min (lead, Lịch sử fix-motion); gzip chưa đo |
| JS | không còn trần (bỏ 2026-12-17); xem [carousel-slider-js.md](carousel-slider-js.md) | 1916 B gzip trước PRD-17a; 2.050 B sau; 2.418 B sau FIX-25 |
| Request | 1 module dù n instance | 1 request / 7 instance; trang không carousel: 0 |
| CLS thuộc carousel | 0 | 0 sau sửa chấm. Tải trang QA 0.0296 là do BODY dịch 24 px (thanh preview Shopify + font fallback), không do carousel |
| Lighthouse mobile (1 lần, tham khảo) | — | trang QA perf 0.90, a11y 0.98, LCP 1.0 s; home perf 0.88, a11y 1.00; TBT ~430 ms từ script Shopify |

## 8. Cách gọi mẫu
**PRD-03 announcement (bar, không chấm):**
```liquid
{%- capture bar_slides -%}
  {%- for block in section.blocks -%}
    <div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="{{ 'carousel.slide_label' | t: index: forloop.index, count: section.blocks.size }}" data-block-id="{{ block.id }}" {{ block.shopify_attributes }}>…</div>
  {%- endfor -%}
{%- endcapture -%}
{%- render 'carousel', id: 'announcement', label: 'Announcements', slides: bar_slides, count: section.blocks.size, variant: 'bar' -%}
```
**PRD-11 slideshow (hero):** như trên, thêm `variant: 'hero', controls_position: section.settings.controls_position, autoplay: section.settings.autoplay, interval: section.settings.interval` (**setting `checkbox` cho `autoplay` là boolean thật; đừng truyền chuỗi**), và `{% style %}` khai `#<id> { --stf-carousel-height: …; }`. Tên setting ở đây là ví dụ minh họa, **không** lấy từ code hiện có (chưa có nơi gọi thật).

## 9. Phạm vi ảnh hưởng
**PRD-17a (Grep `render 'carousel'` 2026-12-14):** nơi gọi production gồm `sections/announcement-bar.liquid`, `sections/slideshow.liquid`, `sections/quick-view.liquid` và `blocks/_product-media.liquid` (×2: gallery `bottom` + `thumbnails`; zoom `sides` + `follow`). Grep không thấy `render 'carousel'` trong `snippets/product-card.liquid`, trái với đoạn "Cập nhật 2026-12-09" ở mục 2 (xem Câu hỏi mở).
**PRD-19a (Grep 2026-12-22):** nơi gọi production không đổi (announcement-bar, slideshow, quick-view, `_product-media` ×2). Chỉ gallery của `_product-media` truyền `static_wide`/`counter`; không truyền thì HTML như cũ (T01-N1).
Gọi `snippets/icon.liquid` với `arrow-left`, `arrow-right`, `pause`, `play` (`assets/*.svg` đã có). Dùng `.visually-hidden` của base.css. Khóa locale `carousel.*` ([en-default-json.md](en-default-json.md)). Chi tiết ở [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error; không `TranslationKeyExists` cho 7 khóa `carousel.*` (PRD-29 thêm `carousel.go_to_model_slide`).
2. Gọi `count: 1` → DOM không có `.carousel__controls`, không `<script>`, không `data-autoplay`.
3. Gọi `count: 3` mặc định → 1 request `carousel-slider.js`; `data-interval="5000"`; track `aria-live="off"`.
4. `autoplay: false` → không có `.carousel__pause`, track `aria-live="polite"`.
5. `controls_position: end`: 1440 px → cột dọc cách mép cuối 32px, từ 2 slide track có `overflow-y: auto` (vuốt, lăn đổi slide, tới đầu/cuối thì trang cuộn), 1 slide thì `overflow: hidden`; 375 px → hàng ngang ở đáy, `scroll-snap-type` của track là `x`. `bottom` ở 375 → hàng ngang ở đáy, vuốt ngang được.
6. CLS từ phần tử `.carousel*` qua 5 tick autoplay = 0.
7. CSS minified ≤ 3482 B (vượt thì báo người dùng).
8. Chấm thường vẫn ≥ 3:1 (đo hiện tại 3.53).
9. `landmark: false` → root `role="group"`; không truyền → `role="region"`; track luôn `role="group"` và `aria-label` bằng `label`. Kiểm slideshow, announcement-bar, product-card: axe 0 vi phạm về track.
10. FIX-17: chạy từ `tools/`: `node qa/carousel-controls-rects.cjs <out.json> <imgDir>` (10 ô). Mong đợi: quick view 320 `.overlay-dialog__body` scrollWidth = clientWidth = 273; mọi nút nằm trong khung; các ô đủ chỗ lệch ≤ 1 px so với baseline.

11. (PRD-17a) `controls_position: 'bottom'` + `thumbnails` ở 1440: mỗi chấm là `.carousel__dot--thumb` có `data-media-type`, tối đa 8 ô hiện; ở 375 `.carousel__thumb` là `display: none`, 0 request ảnh thumbnail; ô chọn có gạch chân và `aria-current="true"`. Không truyền `thumbnails`/`follow`: HTML như trước (kiểm lại 10 ô FIX-17 Δ0 cho slideshow, announcement-bar, quick view). `follow: true` → root có `data-carousel-follow`.
12. Ghi nhận byte CSS snippet (**hiện tại, sau `home-feedback-4`: 13.533 B min / 2.658 B gzip**; 7b7afcb4: 13.052 / 2.621; trước PRD-37, ở ba96d9be: 12.920 / 2.597; đo 2026-12-28; số cũ hơn ở 57ea2c95: 11.996 / 2.470; lệnh từ `tools/`: `node qa/css-size.cjs ../snippets/carousel.liquid`; PRD-11d: +217 B min so với trước block, bundle styles 12312 → 12529 B theo `docs/reports/slideshow-controls-all.md`, phạm vi bundle chưa xác minh; 9.472 B min sau PRD-11c; 5.771 B min sau FIX-25; PRD-17a: 5.447 B). Không còn trần.
13. FIX-25: `glide: true`, `count: 3` → root có `data-glide`; `count: 1` hoặc không truyền → không có. Bấm Tiếp ở slide cuối: ~600 ms (595–632 ms đo của lead, Chromium + Firefox), slide 1 đi vào từ cùng phía, track không tua qua slide giữa. Trong lúc trượt root có `data-sliding`; xong thì mất, cùng `data-slide-move`. Reduced-motion: đổi ngay, không `data-sliding`. Gallery sản phẩm và quick-view (không `glide`): cách chuyển không đổi.

14. (PRD-19a) `static_wide: true`, `counter: true`, `count: 5`: 1440 lưới 2 cột, điều khiển và số đếm ẩn; 375 thấy "1/5", cảm ứng không có prev/next, chuột thì có. `count: 1`: không số đếm.
15. (PRD-31) `count: 1` ở mọi biến thể: root 0 `aria-roledescription`, track 0 `tabindex`, 0 thẻ script. `count: 2`: root có `aria-roledescription="carousel"`, track có `tabindex="0"`.
15. (FIX-60) `bottom` không `minimal`, 6 và 12 slide, 375, chữ 200%: Previous, dải chấm và Next cùng một hàng; mỗi chấm ≥ 24px, mỗi nút ≥ 36px. Chữ 100%: chấm 24px, nút 36px như trước. Từ 48em có `--stf-carousel-controls-end`: hàng không chạm nút zoom.
16. (PRD-29) `thumbnails` có một mô hình 3D, 1440: ô đó có 1 `.carousel__thumb-badge`, `aria-label` kết thúc bằng ", 3D model"; ô khác không có.
17. (PRD-37) Slideshow Right 3 slide, 1440×900, trang ở đầu, chuột trên khung: 1 nấc cuộn = 1 slide; ở slide 3 nấc kế làm `scrollY` > 0; 30 nấc lên cách 50ms thì về `scrollY` 0 (Firefox: xem giới hạn ở mục 5.11).
18. (`home-feedback-4`, theme dev) `node tools/qa/home-feedback-4.cjs <chromium|firefox|webkit> 375` và `... 1440`: FAIL=0. `node tools/qa/slide-video-controls.cjs <engine>` (cần view `qa-slideshow-video`): FAIL=0.

Cập nhật tài liệu này khi: đổi luật cuộn của track dọc (mục 5.11), đổi lề cột `end` (32px), đổi mốc 48em của cột `end`, đổi công thức trần cỡ (mục 5.12, ba bản), đổi tham số/mặc định (kể cả `glide`, `controls_style`), đổi luật `carousel--controls-minimal` hoặc `data-progress`, đổi hợp đồng `data-glide`/`data-sliding`/`data-slide-move`/`--stf-carousel-move-*`, đổi class hoặc `data-*`, đổi tên token FR-CAR-1/2 (đã áp 2026-11-29), đổi trần byte, hoặc PRD-03/PRD-11 có nơi gọi thật.

## Câu hỏi mở
- (PRD-11d, đã đóng ở `home-feedback-4`) Bottom + `adapt` + mobile + chữ rất dài bị nút đè: khung `adapt` dưới 48em nay lớn theo chữ ([slideshow-liquid.md](slideshow-liquid.md) mục 4.3).
- Nội dung các kiểu nút a, b, c2 (mục 5.2): chưa đọc được bản ghi; hỏi lead hoặc người dùng.
- Tên track lặp tên carousel: NVDA/VoiceOver có đọc thừa không (CHỜ NGƯỜI, AC-T07-A2).
- Setting tên gì ở PRD-03/PRD-11 để truyền `controls_position`/`autoplay` (mục 8 chỉ là ví dụ).
- (PRD-17a, lead xác minh 2026-12-14) `snippets/product-card.liquid` KHÔNG còn gọi carousel (Grep `carousel` trong file: 0 kết quả); ghi chú 2026-12-09 ở mục 2 là lịch sử. Nơi gọi hiện tại: xem đoạn "PRD-17a (Grep …)" ở mục 7.
