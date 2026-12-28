# slideshow.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/slideshow.liquid`
Liên quan: [_slide-image-liquid.md](_slide-image-liquid.md) · [_slide-video-liquid.md](_slide-video-liquid.md) · [slide-frame-liquid.md](slide-frame-liquid.md) · [slide-video-js.md](slide-video-js.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [site-header-js.md](site-header-js.md) · [en-default-schema-json.md](en-default-schema-json.md) · [settings-schema-json.md](settings-schema-json.md) · [impact-map.md](impact-map.md) · task `docs/tasks/home-feedback-3.md` · spec `docs/specs/slideshow.md` · kế hoạch `docs/plans/slideshow.md` · báo cáo `docs/reports/slideshow.md` · banner một slide: `docs/tasks/store-pages.md` (PRD-31)

Section slideshow đầu trang chủ (PRD-11): ảnh hoặc video toàn màn hình, chữ và nút trên mỗi slide. Viết tay. Nó dựng khung bằng snippet `carousel` (biến thể `hero`), nhận slide từ hai block riêng tư `_slide-image`/`_slide-video`, và ngoài ra chỉ có ít CSS cho chiều cao, nền và vài sửa lớp. Người đọc: merchant (editor) và trình duyệt.

```
templates/index.json ─▶ sections/slideshow.liquid ─▶ snippets/carousel.liquid ─▶ assets/carousel-slider.js
                              │  capture content_for 'blocks'
                              ▼
        blocks/_slide-image | _slide-video ─▶ snippets/slide-frame.liquid
                                  │ (video)               ▲ settings.slideshow_color_scheme
                                  └─▶ assets/slide-video.js
```

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Section |
| Nơi dùng | `templates/index.json` (section đầu, `transparent_header` = false); `page.about.json` (một `_slide-video`, `medium`) và `page.contact.json` (một `_slide-image`, `small`), cả hai làm banner đầu trang với `h1`, `autoplay` tắt, `transparent_header` bật; có thể thêm ở template khác |
| Mã PRD | PRD-11; PRD-31 thêm hai chiều cao và preset "Banner" |
| JS | Dùng lại `carousel-slider.js` (chỉ khi `count > 1`); `slide-video.js` chỉ khi có slide video; section không tự có JS |
| CSS | 1.345 B min, 450 B gzip (`node tools/qa/css-size.cjs sections/slideshow.liquid`, 2026-12-28, sau `home-feedback-4`) trong `{% stylesheet %}`; sau FIX-68 là 1.036 / 396; trước FIX-68 là 857 B, trước nữa 394 B (R02 PR). Tổng slideshow 3.920 B (trần chốt lại 2026-12-05) và trang chỉ ảnh 2.840 B là số cũ, chưa cộng lại |
| Ngân sách khác | DOM ≤ 30 + 20/slide (không tính placeholder SVG); CLS 0; LCP trung vị 2.277 ms mobile |

## 0b. Trước khi sửa tay
- Nguồn sự thật: code; Biên bản `docs/plans/slideshow.md` (đọc dòng 2026-12-04 và 2026-12-05).
- **`_slide` đã xóa.** Template còn `"type": "_slide"` sẽ lỗi. Theme A/B 192388989224 chưa chuyển: không đẩy code lên đó trước khi chuyển template.
- `templates/index.json` do task slideshow viết lại (người dùng tự bỏ 4 JSON editor-sync, Biên bản 2026-12-05).
- `slide-frame` và hai block chia sẻ hợp đồng tham số; sửa một nơi, kiểm cả ba.

## 1. Quyết định kiến trúc
**Vấn đề.** Cần slideshow đa slide, autoplay đạt WCAG 2.2.2, ít JS, ảnh/video đúng cỡ theo thiết bị, LCP tốt.
**Giải pháp (người dùng "Chốt" A, 2026-12-04).** Section `slideshow` + theme block riêng tư chứa `header-text`/`header-button` có sẵn; dùng lại `carousel` + `carousel-slider.js` (PRD-02) → 0 JS carousel mới. Video thêm sau (A1) với JS riêng ~1,3–1,65 KB. Tách thành 2 block + snippet: 2026-12-05 (xem [slide-frame-liquid.md](slide-frame-liquid.md)).
**Ưu điểm.** Tái dùng carousel đã qua kiểm thử a11y; merchant sắp/thêm/xóa slide trong editor.
**Nhược điểm.** Carousel giả định slide là con trực tiếp của track và không tạo lớp định vị (mục 4); mỗi giả định phải vá ở section.
**Cách khác đã loại (Biên bản 2026-12-04).** Block cục bộ thay theme block (lệch cây block ảnh setting, không kéo thả nội dung); chữ một bộ cho section; Distortion (canvas, nặng JS); Split image, thanh tiến độ (ngoài phạm vi).

## 2. Setting
Mặc định in đậm. Tất cả hiệu lực **Ngay** (section đọc trực tiếp).

| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu |
|---|---|---|---|
| (paragraph) `limit_note` | Nhắc tối đa 5 slide | — | Chỉ nhãn |
| `accessibility_info` | Nhãn region | text, trống → `slideshow.label` ("Slideshow") | `label` của carousel; cần khác nhau khi 2 slideshow cùng trang (axe `landmark-unique`) |
| `image_size` | Chiều cao | **fit_screen** (100svh, có ca cao hơn, mục 4.1) · medium (70svh, không dưới 480px) · small (45svh, không dưới 384px) · adapt (tỉ lệ ảnh slide 1) | class `slideshow--{…}`; giá trị khác → `fit_screen`. `medium`, `small` có từ PRD-31, xem mục 4.1 |
| `controls_position` | Vị trí điều khiển | **end** (nhãn "Right") · bottom (nhãn "Bottom") | tham số `controls_position` của carousel; **Right chỉ là cột dọc từ 48em**, dưới đó hiện như Bottom (mục 4.3); `info` trong editor nói: "Phones always show them at the bottom, and shoppers swipe sideways. Right applies to larger screens, where scrolling over the slideshow goes through the slides first."; giá trị khác (kể cả `start` đã lưu trước PRD-11c) → `end`. `end` là phía CUỐI dòng chữ (`inset-inline-end`), nên ở ngôn ngữ phải-sang-trái cột nằm bên TRÁI. PRD-11c: người dùng bỏ vị trí `start` ("bỏ vị trí bên trái đi"); mất: merchant đã chọn `start` nay thấy cột ở phía cuối; section không còn nhánh `start`. Section còn truyền `controls_style: 'minimal'` cho carousel (điều khiển phẳng + thanh tiến độ ở mọi viewport, [carousel-liquid.md](carousel-liquid.md) mục 5.8 và 5.9), không phải setting của merchant |
| `autoplay` | Tự chuyển | checkbox, **true** | carousel (boolean thật, không chuỗi) |
| `interval` | Chu kỳ | range 3–10 s bước 1, **5** | carousel |
| ~~`image_priority`~~ | (đã bỏ ở FIX-23) | — | Mức ưu tiên ảnh slide 1 nay tự quyết theo `section.index`, xem [image-loading-liquid.md](image-loading-liquid.md). Giá trị cũ còn trong JSON template là dữ liệu mồ côi vô hại |
| `transparent_header` | Header trong suốt | checkbox, **false** | thuộc tính `data-transparent-header-ready` |
| `background` | Màu nền | color, trống = trong suốt | `--stf-slideshow-background` (`{% style %}`) |

Khối con cho phép: `_slide-image`, `_slide-video`. Hai preset:
- **Slideshow:** 2 `_slide-image`, slide 1 `header-text.heading_tag = h1`, mỗi slide 1 `header-button` có 1 `button`.
- **Banner** (PRD-31): 1 `_slide-image`, `image_size` là `small`, `autoplay` tắt, 1 `header-text` và 1 `header-button`. Tiêu đề để `h2` mặc định, vì trang có thể đã có `h1` (task mục 4, A3). Dùng Banner làm phần đầu trang thì đổi sang `h1` nếu trang chưa có.
**Màu chữ:** `settings.slideshow_color_scheme` (Theme setting, không phải setting section), đọc ở `slide-frame` ([settings-schema-json.md](settings-schema-json.md)).
Giới hạn 5 slide: `slide_count = section.blocks.size | at_most: 5`; slide thứ 6 không render (theme block không có `max_blocks`, CLAUDE.md mục 13).

## 3. Cấu trúc HTML
```
div.slideshow.slideshow--{fit_screen|medium|small|adapt}[data-transparent-header-ready]
  carousel-slider (snippet carousel, variant hero)
    controls ... track > div.shopify-block (display:contents) > .carousel__slide ...
```
- `content_for 'blocks'` phải được `capture` rồi truyền `slides:` cho carousel (snippet không gọi `content_for` được).
- Id carousel `Slideshow-{{ section.id }}`, nhãn `accessibility_info` hoặc `slideshow.label`.
- Slide 1 = h1, các slide sau h2 (preset Slideshow); một h1 / trang (axe và kiểm tay: 1 h1).
- **Một slide:** không điều khiển, không JS, khung không còn được đọc là "carousel" và không nhận Tab ([carousel-liquid.md](carousel-liquid.md) mục 3.1). Section truyền `landmark: false`, nên gốc là `role="group"`, vẫn mang tên "Slideshow" (hoặc `accessibility_info`); từ 2 slide gốc giữ `role="region"`. Lý do: trang có hai banner cùng tên thì axe báo `landmark-unique` (FIX-74). **Bẫy:** hai slideshow cùng có từ 2 slide mà chưa đặt `accessibility_info` thì vẫn trùng tên.

## 4. CSS: nhà của từng quy tắc
| Quy tắc | Tầng | Lý do ghi nhận |
|---|---|---|
| `.slideshow { background-color: var(--stf-slideshow-background) }` | 4 | nền; chưa đặt = trong suốt |
| `.slideshow .carousel__controls { z-index: var(--stf-z-raised) }` | 4 | **Override z của điều khiển.** Điều khiển hero là `absolute` và đứng TRƯỚC track trong DOM; media/overlay/content của slide có `position` nên đè lên → nút bị che (không thấy, không click, mất vòng focus). Sửa trong section, không sửa `carousel.liquid` (Biên bản 2026-12-04 a11y vòng 2) |
| `.slideshow .carousel__track > .shopify-block { display: contents }` | 4 | `content_for 'blocks'` bọc mỗi slide trong `div.shopify-block`; không có luật này, wrapper (không phải `.carousel__slide`) là flex item của track |
| `.slideshow--fit_screen { --stf-carousel-height: 100svh }` | 4 | khung cao bằng cửa sổ. Chỉ track dọc (Right, từ 2 slide, từ 48em) cần nó là chiều cao xác định; ca khác nó là mức tối thiểu (luật `:is()` bên dưới, mục 4.1) |
| `.slideshow--fit_screen .carousel--controls-minimal.carousel--controls-end { --stf-carousel-height: max(100svh, min(var(--stf-size-576), (1rem - 16px) * 999)) }` | 4 (FIX-68; trong `@media (min-width: 48em)` từ `home-feedback-4`) | Right từ 2 slide: thêm sàn 36rem chỉ khi chữ phóng to, mục 4.1 |
| `.slideshow--medium { --stf-carousel-height: max(70svh, var(--stf-size-480)) }`, `.slideshow--small { … max(45svh, var(--stf-size-384)) }` | 4 (PRD-31) | mục 4.1 |
| `:is(.slideshow--fit_screen, .slideshow--medium, .slideshow--small) :not(.carousel--controls-minimal.carousel--controls-end) > .carousel__track` | 4 (PRD-31; thêm `fit_screen` ở FIX-68) | một slide hoặc Bottom: chiều cao thành mức tối thiểu, mục 4.1 |
| Dưới 48em: `.carousel--controls-end > .carousel__track` của `fit_screen`, `medium`, `small` có `block-size: auto` + `min-block-size`; `.slideshow--adapt` đặt `container-type` và `min-block-size: calc(100cqi * 4 / 3)`; `.slideshow .carousel { overflow-x: clip }` | 4 (`home-feedback-4`) | mục 4.3. (Luật cũ chừa lề chữ cho cột Right, biến `--stf-slide-px-end`, đã xóa: cột đó không còn trên điện thoại) |
| `@media (width < 48em) { .slideshow .carousel__prev, .slideshow .carousel__next { display: none } }` | 4 (home-feedback-3) | điện thoại không còn nút trước/sau, mục 4.2 |
| `.slideshow--adapt .carousel__track { aspect-ratio: 3 / 4 }`, ≥ 48em `var(--stf-slideshow-ratio, 16 / 9)` | 4 | ảnh mobile hoặc 3:4; desktop theo ảnh slide 1 |
| `--stf-slideshow-background` | 5 `{% style %}` | chỉ khi `background` không trống, neo `#shopify-section-{{ section.id }}` |
| `--stf-slideshow-ratio` | 5 (do `slide-frame` phát) | chỉ slide 1, chế độ `adapt` |

Token mới `--stf-z-raised: 1` và `--stf-color-overlay` thêm vào `assets/base.css` (FR-SL-1, FR-SL-2, `docs/foundation-requests.md`, đã áp).

**Bẫy:**
- **`:nth-child` sai** vì `{% style %}` phát thẻ `<style>` anh em (CLAUDE.md mục 13): snippet dùng class (`slide--w-*`), không đếm con.
- `.slideshow .carousel__track > .shopify-block` thay đổi nếu Shopify đổi thẻ bọc: chưa xác minh với phiên bản khác.
- `fit_screen`: ở cỡ chữ 100%, slide cao đúng `100svh`; trên màn thấp, slide phủ cả màn; chữ đặt `bottom_*` nằm cao hơn dải điều khiển do đệm 64 px. **Đừng coi nó luôn bằng màn hình:** chữ phóng to hoặc nội dung dài làm khung cao hơn (mục 4.1).

### 4.1 Chiều cao và chữ phóng to: `fit_screen`, `medium`, `small` (PRD-31, FIX-68)
**Vấn đề.** `.slide` có `overflow: hidden`. Khung có chiều cao cố định cộng chữ phóng to 200% thì chữ và nút bị cắt. `medium`, `small` (banner thấp của trang about, contact) được xử lý ở PRD-31; `fit_screen` bị bỏ sót và được sửa ở FIX-68 (`docs/tasks/fix-slideshow-clip.md`).

**Giải pháp.** Hai lớp cho `medium`, `small`; `fit_screen` dùng lớp 2, và có sàn riêng cho Right (mục con bên dưới):
1. Chiều cao có sàn. Sàn tính bằng `rem` nên cao lên theo cỡ chữ. Ví dụ `small` ở màn cao 900px: 45% là 405px, dùng 405. Ở màn cao 500px: 45% là 225px, dùng sàn 384px.
2. Khi chỉ có một slide, hoặc điều khiển ở Bottom, chiều cao đó đổi thành `min-block-size`: chữ dài hơn khung thì khung cao lên.

**Ưu.** Đo trên trang thật (A-N2, 2026-12-26) ở 320, 375, 1440, 1440×500, chữ 200%: 0 chữ bị cắt; ở 1440×900 `small` < `medium` < `fit_screen`.

**Nhược.** Trước `home-feedback-4`, `medium`, `small` từ 2 slide, nút ở Right, chữ 200%, 320 và 375px bị cắt chữ vì track dọc cần chiều cao xác định. Dưới 48em nay không còn track dọc và chiều cao là mức tối thiểu (mục 4.3). Từ 48em giới hạn của track dọc vẫn còn.

#### `fit_screen` với Right từ 2 slide (FIX-68)
**Vấn đề.** Track dọc xếp các slide thành cột nên cần chiều cao xác định: nó không cao lên theo nội dung. Với đúng `100svh`, chữ phóng to làm nội dung bị cắt.

**Giải pháp.** Nâng chiều cao bằng một sàn `rem`, nhưng chỉ khi chữ phóng to:

```css
.slideshow--fit_screen .carousel--controls-minimal.carousel--controls-end {
  --stf-carousel-height: max(100svh, min(var(--stf-size-576), (1rem - 16px) * 999));
}
```

**Vì sao có `(1rem - 16px) * 999`.** `1rem` là cỡ chữ gốc của trình duyệt, mặc định `16px`. `--stf-size-576` là `36rem`.

| Cỡ chữ gốc | `(1rem - 16px) * 999` | `min(...)` chọn | Chiều cao slide |
|---|---|---|---|
| 16px (chữ 100%) | 0 | 0 | đúng `100svh`, kể cả điện thoại xoay ngang |
| 32px (chữ 200%) | 15.984px | 36rem = 1152px | số lớn hơn giữa `100svh` và 1152px |

Số 999 chỉ để tích vượt qua sàn ngay khi chữ lớn hơn mặc định một chút (từ khoảng 104%). Nhờ vậy sàn gần như "bật/tắt". Không có nó thì sàn 36rem (576px ở chữ 100%) áp cả ở cỡ mặc định: bản đầu của FIX-68 làm cửa sổ cao 500px bị vượt 76px (lịch sử trong file task).

**Được.** Chữ 100% không đổi. Chữ 200%, 3 slide Right với 1 hoặc 3 nút ngắn: mất 0px ở 320 và 375, cao 600 và 900 (đo trang thật 2026-12-26, Chromium). Không thêm JS.

**Mất.**
- Số đo 2026-12-26 (Right, 5 nút, 320px, chữ 200%: mất 18 px Chromium và Firefox, 40 px WebKit) là của track dọc trên điện thoại. Track đó không còn dưới 48em. Từ 48em nội dung rất dài vẫn có thể bị cắt.
- **Cỡ chữ mặc định từ khoảng 17px** cũng bật sàn: slide Right cao hơn màn hình khi xoay ngang điện thoại.
- Khi chữ phóng to, slide cao hơn màn hình (ví dụ 1152px trên cửa sổ cao 900px).
- Phóng to cả trang (zoom) giữ `1rem` = `16px`, nên sàn không bật.
- Công thức khó đọc, phải có chú thích đi kèm.

**Cách khác đã cân nhắc** (bảng chốt trong `docs/tasks/fix-slideshow-clip.md`):

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| Khung cao lên + sàn `rem` (chọn) | Hết cắt khi 1 slide hoặc Bottom; Right hết cắt ở nội dung thường; không JS | Công thức cần chú thích; slide Right cao hơn màn khi chữ to; nội dung rất dài vẫn có thể bị cắt | Có: chỉ CSS |
| JS đo slide cao nhất | Right hết cắt mọi ca | Thêm JS, dễ gây CLS trên ảnh LCP | Không |
| Cho cuộn trong slide | Không đổi chiều cao | Cuộn lồng nhau, thêm điểm Tab, khó nhận ra | Không |

**Đổi hành vi có chủ ý (FIX-68).** `fit_screen` một slide, dưới 48em, điều khiển Right: chữ nay căn giữa, thay vì chừa 64px bên phải cho cột nút không tồn tại.

**Bẫy.**
- Đặt chiều cao qua `--stf-carousel-height`, đừng thay bằng `min-height` ở mọi trường hợp: track dọc sẽ mất chỗ cuộn.
- `flex-direction: row` ở luật thứ hai là cần thiết: trang có carousel khác thì phần tử `carousel-slider` được đăng ký, và track của banner một slide sẽ bị xếp dọc.
- Luật sàn `rem` của Right nằm trong `@media (min-width: 48em)`: đưa ra ngoài thì điện thoại lại nhận sàn 36rem dù đã là track ngang.

### 4.2 Điện thoại: ẩn hai nút trước, sau (home-feedback-3)
- **Vấn đề:** người dùng: "Slideshow ở mobile chưa ẩn 2 buttion next/prev ở control."
- **Giải pháp:** dưới 48em đặt `display: none` cho `.carousel__prev`, `.carousel__next` bên trong `.slideshow`. Nút bị ẩn cũng ra khỏi thứ tự Tab. Dấu và nút dừng còn nguyên. Luật đặt ở section nên `carousel` nơi khác (trang sản phẩm, quick view) không đổi. Từ 48em như cũ.
- **Được:** khung ảnh gọn hơn trên điện thoại; vẫn còn nút dừng (WCAG 2.2.2) và dấu để chuyển slide.
- **Mất:** **cửa sổ hẹp dùng chuột (ví dụ cửa sổ desktop thu nhỏ) chỉ còn dấu để bấm.**

Cách chuyển slide dưới 48em: bấm dấu hoặc vuốt ngang, ở cả Right lẫn Bottom (mục 4.3). Vuốt bằng tay trên thiết bị thật: chưa xác minh.

### 4.3 Điện thoại: Right cũng vuốt ngang, khung lớn theo chữ (home-feedback-4)
- **Vấn đề:** Right trên điện thoại là cột dấu vuốt dọc; chữ phóng to thì nút video, nút dừng và chữ slide đè nhau.
- **Giải pháp:** Right dưới 48em hiện như Bottom ([carousel-liquid.md](carousel-liquid.md) mục 5.12). Section chỉ lo chiều cao:

| Luật (dưới 48em) | Làm gì |
|---|---|
| `fit_screen`, `medium`, `small` + Right: `min-block-size: var(--stf-carousel-height)` | Chiều cao là mức tối thiểu, chữ dài thì khung cao lên |
| `adapt`, cả hai vị trí: bỏ `aspect-ratio`, đặt `min-block-size: calc(100cqi * 4 / 3)` | Vẫn 3:4 khi nội dung vừa; khung cuộn có tỉ lệ không tự cao lên nên phải đổi sang mức tối thiểu |
| `.slideshow .carousel { overflow-x: clip }` | Thanh tiến độ chỉ bị cắt bằng `clip-path`, chiều dài đầy đủ của nó ở chữ 200% vẫn tính vào bề rộng trang khi hàng không có nút dừng |

- **Được:** vuốt dọc cuộn trang ngay; chữ không lệch vì chừa cột; chữ phóng to không bị cắt ở `adapt`.
- **Mất:** merchant không chọn được cột bên phải trên điện thoại. Bottom `adapt` có nội dung dài ở 320 cao 407 → 440 px thay vì cắt chữ. Chữ phóng to thì nút video nằm trên hàng dấu và không to theo chữ ([_slide-video-liquid.md](_slide-video-liquid.md)).
- **Đo** (file task): trang tĩnh 1.704 ca, Chromium 390 lỗi → 0, Firefox và WebKit 0; theme dev `slide-video-controls.cjs` Chromium 7 → 0, Firefox 0, WebKit 0. Kiểm a11y (A1, `a11y-auditor`, Chromium, 2026-12-29): bàn phím, vùng chạm, nút dừng, reduced motion, forced-colors và axe ĐẠT; dấu còn lại trượt tương phản, sửa ở Task.06.
- **Hàng dấu dưới 48em (Task.06).** Dấu nằm trên ảnh nên có đĩa đen 50 % phía sau, cùng kiểu nút dừng, và dấu còn lại màu đặc; dấu hiện tại khác bằng độ dài. Đo trên theme dev, 375 px: 4,0:1 trên nền trắng, từ 18:1 trên ảnh thật (trước 1,22 và 1,92–2,31). Mất: có thêm nền tối sau hàng dấu; rãnh mờ của dấu hiện tại trên nền trắng chỉ 2,18:1. Từ 48em CHƯA đổi, chờ người dùng quyết.

## 5. Header trong suốt
`data-transparent-header-ready` là hook sẵn có của PRD-04 (xem [site-header-js.md](site-header-js.md)). Bật thì header đè lên slideshow nếu section này đứng đầu trang. `index.json` đặt `false`; `page.about.json` và `page.contact.json` đặt `true` (PRD-31, C6). Hành vi đổi nền header khi cuộn tách thành FIX-07, người dùng tự kiểm (`docs/reports/slideshow.md`).

## 6. JavaScript
Section gọi `render 'carousel'` với `glide: true` (FIX-25): mỗi bước trượt đúng một khung, kể cả cuối → đầu; hợp đồng và cơ chế ở [carousel-liquid.md](carousel-liquid.md), [carousel-slider-js.md](carousel-slider-js.md). Section không có JS riêng. `carousel-slider.js` (type module do `snippets/carousel.liquid` in, chỉ khi `count > 1`): autoplay, dừng khi hover/focus, phím, editor `shopify:block:select`. 1 slide: không điều khiển, không JS carousel. Pause hover: carousel luôn dừng khi hover/focus (Biên bản 2026-12-04 bỏ setting "Pause on hover"). Xem [carousel-slider-js.md](carousel-slider-js.md), [slide-video-js.md](slide-video-js.md).

## 7. Khả năng truy cập
| Mục | Kết quả (nguồn) |
|---|---|
| axe 1440/375, 1 và 3 slide | 0 vi phạm (R07-A1) |
| Landmark / nhãn | từ 2 slide: `region` có tên, nhóm slide "i of N"; 1 slide: gốc là `group` có tên, slide không nhãn (mục 3) |
| Tương phản chữ trên lớp phủ 60% | tiêu đề ≥ 6,02:1; mô tả ≥ 5,81:1 (R07-A2) |
| 2.4.11 | Tab qua CTA 16/16 lần vào khung, không bị che (R07) |
| Focus | ≥ 5,74:1; forced-colors `Highlight` (R02-A1) |
| reduced-motion | không tự chạy |
| Dưới 48em (home-feedback-3): không thấy, không Tab tới được next/prev; dấu và nút dừng còn; chữ slide không bị che (T02-N4) | ĐẠT (css-builder, trang tĩnh, ba trình duyệt). `home-feedback-3.cjs` kiểm ẩn/hiện nút và bấm dấu trên theme dev 375, 1440: FAIL=0 |
| NVDA / VoiceOver | **CHỜ NGƯỜI** (T07-A3) |
Hành vi chủ đích: Tab vào slide ẩn giữ như carousel PRD-02 (focus vào link slide khác thì slide đó hiện vào khung; Biên bản 2026-12-04 G2a).

## 8. Hiệu năng
| Chỉ số | Số đo | Điều kiện |
|---|---|---|
| CSS min | 3.920 B (trần); chỉ ảnh 2.840 B | R02-P1 |
| CLS | 0 | 16 lần đo (R02-P2) |
| LCP | 2.277 ms trung vị, phần tử = ảnh slide 1 | mobile, 7 lần (R06-P1) |
| Liquid | 9,55 ms (`_slide-image` + snippet) | R06-P2 |
| Lighthouse 10 lần | chưa đo (nợ mốc template; R06 mới chạy 7 lần, TBT 250–740 ms) | desktop qa-hero-4 |

## 9. Trạng thái biên
| Trường hợp | Kết quả |
|---|---|
| 0 slide | Chưa kiểm trong báo cáo (chưa xác minh) |
| 1 slide | Không điều khiển, không JS carousel, khung và slide không mang vai trò carousel (đo 2026-12-26, A-A1) |
| ≥ 6 slide | Slide 6+ không render; `count` = 5 |
| Ảnh sáng | Giảm rủi ro bằng lớp phủ mặc định 60% |
| Không ảnh | Placeholder SVG |

## 10. Phạm vi ảnh hưởng
Xem [impact-map.md](impact-map.md): `snippets/carousel.liquid` (giả định carousel), `slide-frame`, `assets/base.css`, header trong suốt, `templates/index.json` (hồi quy `main`), popup PRD-10 tự mở ở `/` (QA đặt `stf-newsletter-dismissed`).

## 11. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. `/` ở 1440: slideshow cao = viewport ±1 px (`fit_screen`); đặt `adapt` với ảnh 2800×1000: ≈ 514 px (tính tay, chưa đo). `medium` ở 1440×900: 630px; `small`: 405px (tính từ công thức, nội dung ngắn hơn khung).
3. Đủ 2 vị trí điều khiển (Right = `end`, Bottom); ở 375 Right và Bottom đều là hàng ngang ở đáy, vuốt ngang đổi slide, **không** thấy next/prev, còn dấu (nhiều hơn 1) và 1 nút dừng khi `autoplay` bật; ở 1440 có đủ 2 nút next/prev, Right cách mép 32px. Giá trị `start` cũ trong dữ liệu đã lưu → hiện như `end`.
4. Từ 48em nút Prev/Next/Pause, dưới 48em dấu và Pause: click được và thấy vòng focus (kiểm z-index).
5. HTML thô khi slideshow là section 1: đúng 1 h1; `fetchpriority="high"` ×1; ở vị trí > 3 slide 1 `lazy`.
6. Thêm 6 slide: chỉ 5 hiện.
7. Editor: chọn slide → carousel tới slide đó (CHỜ NGƯỜI cho editor thật).
8. CLS = 0 khi tải (1 instance).
9. `fit_screen`, cửa sổ 320px cao 900, cỡ chữ 200% (`tools/qa/equal-buttons.cjs` với `HEIGHT=900`): 1 slide và Bottom mất 0px; 3 slide Right với 1 hoặc 3 nút ngắn mất 0px; riêng Right 5 nút còn mất 18 px trên Chromium và Firefox, 40 px trên WebKit (đo trang thật; số trước vòng 3; phần 320px không còn áp vì Right dưới 48em là track ngang, chưa đo lại).
10. `node tools/qa/home-feedback-4.cjs <chromium|firefox|webkit> 375` và `... 1440`: FAIL=0. `QA_BASE=<theme dev> node tools/qa/slide-video-controls.cjs <engine>`: FAIL=0.

Cập nhật tài liệu này khi: đổi luật dưới 48em của mục 4.3 hoặc lề cột Right, đổi setting section (kể cả vị trí điều khiển hoặc `controls_style`), đổi giả định carousel (con trực tiếp của track, lớp định vị), đổi chiều cao hoặc sàn ở mục 4.1, đổi class `carousel--controls-minimal`, `carousel--controls-end` hay luật `:defined` của `snippets/carousel.liquid`, hoặc thêm template đặt sẵn section.

## Câu hỏi mở
- Vuốt ngang bằng tay trên máy thật: CHỜ NGƯỜI.
- `docs/refactor-backlog.md` còn ghi hai nợ (chữ bị cắt ở Right mobile, `adapt` + Bottom đè chữ) mà `home-feedback-4` có vẻ đã xử lý: cần lead đối chiếu.
- 13 câu designer ở spec §12 vẫn giữ mặc định spec (Biên bản "Còn mở").
- Header trong suốt trên ảnh sáng (Q14 designer): chưa có quyết định.
- Font tiêu đề nét mảnh khác heading font: theo Theme settings, lệch chủ đích; cần designer xác nhận.
