# slide-frame.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/slide-frame.liquid`
Liên quan: [slideshow-liquid.md](slideshow-liquid.md) · [_slide-image-liquid.md](_slide-image-liquid.md) · [_slide-video-liquid.md](_slide-video-liquid.md) · [slide-video-js.md](slide-video-js.md) · [carousel-liquid.md](carousel-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [base-css.md](base-css.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/slideshow.md` · báo cáo `docs/reports/slideshow.md`

Snippet này vẽ **một slide** của slideshow: thẻ gốc `.carousel__slide`, khung media (`<picture>`, link, placeholder), lớp phủ và nội dung. Hai block `_slide-image` và `_slide-video` gọi nó; mỗi block chỉ lo phần riêng (ảnh hay video) rồi truyền vào. Viết tay, tầng 3 của kiến trúc CSS (snippet render markup thì sở hữu CSS), có `{% stylesheet %}` riêng.

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/slideshow.md` (dòng 2026-12-05 "ĐỔI HƯỚNG" và các dòng 2026-12-04).
- Không có generator ghi đè.
- **Sửa tham số `render` = sửa CẢ HAI block** (`_slide-image`, `_slide-video`). Thiếu một tham số Liquid không báo lỗi, chỉ ra markup thiếu.
- Luật CSS video **không** nằm ở đây (R02, Biên bản 2026-12-05): nằm trong `{% stylesheet %}` của [_slide-video-liquid.md](_slide-video-liquid.md).

## 1. Vì sao có snippet này
**Vấn đề.** Sau khi tách `_slide` thành `_slide-image` và `_slide-video`, hai block cùng có link, nội dung, vị trí, lớp phủ, khung slide và quy tắc LCP. Chép hai nơi thì sửa một nơi quên nơi kia (ví dụ luật alt hay lớp phủ).
**Giải pháp (người dùng "Chốt 3 theo đề xuất", 2026-12-05).** Phần chung vào snippet; mỗi block chỉ giữ schema của mình và việc riêng. Snippet giữ `<picture>` + quy tắc LCP để poster video đi cùng một đường với ảnh.
**Ưu điểm.** Một nhà cho phần chung; schema hai block gọn theo đúng ảnh thiết kế 04/05.
**Nhược điểm.** Hợp đồng tham số giữa 3 file (mục 2). Hai block phải lặp schema chung (link, nội dung, lớp phủ, ~70 dòng JSON) vì schema không dùng lại được qua snippet.
**Cách khác.** Giữ một block `_slide` chung chứa cả setting ảnh lẫn video (hướng cũ): bỏ theo quyết định 2026-12-05, mỗi loại chỉ có setting của mình theo ảnh 04/05; Biên bản không ghi thêm lý do.

## 2. Tham số `render`
Đọc từ `{% doc %}` đầu file.

| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `block` | object | Có | — | Block slide; snippet đọc `block.settings.link`, `content_width`, `content_position_desktop`, `content_position_mobile`, `overlay_color`, `overlay_opacity`, `block.id`, `block.shopify_attributes` |
| `slide_index` | number | Có | — | Vị trí 1..5; vào `aria-label` "i of N" |
| `slide_count` | number | Có | — | Số slide hiển thị (tối đa 5). Bằng 1 thì gốc không có `role`, `aria-roledescription`, `aria-label` (PRD-31, mục 3.1) |
| `content` | string (HTML) | Có | — | Kết quả `content_for 'blocks'` **đã capture ở block** |
| `image` | image | Không | — | Ảnh slide hoặc poster video |
| `mobile_image` | image | Không | — | Ảnh cho < 48em; vào `<source media="(max-width: 47.99em)">` |
| `decorative` | boolean | Không | falsy | true (poster video) → `alt=""` |
| `loading` | string | Không | `lazy` | `high` → `loading="eager"` + `fetchpriority="high"`; `eager` → eager, không `fetchpriority`; khác → `lazy`. Giá trị lấy từ [image-loading-liquid.md](image-loading-liquid.md) (thay tham số boolean `priority`, FIX-23) |
| `ratio` | number | Không | — | Tỉ lệ ảnh slide 1 cho chế độ `adapt` |
| `section_id` | string | Không | — | `section.id`, neo biến `--stf-slideshow-ratio` |
| `media` | string (HTML) | Không | — | Markup đặt trong link, sau `<picture>` (phần tử video) |
| `controls` | string (HTML) | Không | — | Markup đặt sau link, trong `.slide__media` (nút play/pause), chỉ in khi có `media` |

**Bẫy: `content_for 'blocks'` không gọi được trong snippet.** Block phải `capture` rồi truyền chuỗi vào `content` (đúng như cả hai block đang làm). Giá trị trống `ratio`/`section_id` làm biến `--stf-slideshow-ratio` không được phát.

## 3. Đầu ra (DOM rút gọn)
```
div.carousel__slide.slide.slide--{block.id}.slide--w-{xs|sm|md|lg|xl}[.color-{scheme}]
    [data-pos][data-mpos] data-block-id {{ block.shopify_attributes }}
    [role=group aria-roledescription=slide aria-label="i of N"]   ← chỉ khi slide_count > 1 (PRD-31)
  {% style %}  (chỉ khi cần: lớp phủ khác mặc định, hoặc có ratio)
  div.slide__media
    [a.slide__link]  (khi có link và có ảnh hoặc media)
      [picture.slide__picture > [source media] + img.slide__image]
      [media]
      [svg.slide__placeholder]  (khi không ảnh và không media)
    [controls]
  div.slide__overlay
  div.slide__content  → content
```
- `content_width` ngoài 5 giá trị hợp lệ thì về `md` (code gán lại `width_key`).
- Class màu: `color-{{ settings.slideshow_color_scheme.id }}` (mục 5).

### 3.1 Một slide thì không có nhãn "slide" (PRD-31, 2026-12-26)
**Vấn đề.** Banner chỉ có một ảnh mà trình đọc màn hình vẫn đọc "slide, 1 of 1", khiến khách tưởng còn slide khác.
**Giải pháp.** Ba thuộc tính `role`, `aria-roledescription`, `aria-label` chỉ in khi `slide_count > 1`. Khung carousel cũng đổi theo cùng quy tắc ([carousel-liquid.md](carousel-liquid.md) mục 3.1).
**Ưu.** Chỉ đổi thuộc tính, giao diện giữ nguyên. Đo trên trang thật (A-A1, 2026-12-26): một slide không còn `aria-roledescription`; hai slide như trước.
**Nhược.** **Nơi gọi quên truyền `slide_count` thì mọi slide mất nhãn, không có lỗi nào báo.** Hai block hiện tại đều truyền.

## 4. `<picture>` và quy tắc LCP
**Vấn đề.** Ảnh slide 1 thường là LCP. Nếu để `lazy` thì LCP chậm; nếu mọi slide đều `eager` thì tải thừa. Từ FIX-23 mức ưu tiên theo vị trí section (`CLAUDE.md` §7 đã đổi; trước đó cấm dùng `section.index`).
**Giải pháp.** Quyết bằng tham số `loading` (tham số `priority` và setting `image_priority` đã bỏ). Block gán `lazy` cho slide 2+; slide 1 lấy từ snippet `image-loading` theo `section.index`. Trong snippet: `high` → `eager` + `fetchpriority="high"`; `eager` → `eager`; còn lại `lazy`. `image_tag` luôn truyền `fetchpriority: image_fetchpriority` (`nil` thì không in). `image_tag` luôn có `widths: '375, 550, 750, 1100, 1500, 1800, 2200'`, `sizes: '100vw'`, `image_url: width: 2800`. Ảnh mobile qua `<source media="(max-width: 47.99em)">` với srcset dựng bằng vòng `for` (các mức 375/550/750/1100/1500 nhỏ hơn bề rộng ảnh, cộng mức tối đa `at_most: 1500`).
**Ưu điểm.** Một quy tắc cho ảnh và poster video. Tablet/desktop để trình duyệt chọn cỡ theo `widths`.
**Nhược điểm.** Chromium vẫn tải sớm ảnh lazy slide 2+ (track ngang): đo A/B mobile 10 lần, LCP 2.063 ms so với 1 ảnh, +118 ms, CLS 0 (Biên bản 2026-12-04, T06); giữ code.
**Cách khác.** Preload ảnh: loại (giới hạn resource hint ≤ 2). Setting merchant `image_priority`: đã bỏ ở FIX-23 theo người dùng (xem [image-loading-liquid.md](image-loading-liquid.md)).

**`sizes` dưới 48em là 75vw (FIX-26, 2026-12-17).** Ảnh vẫn phủ hết chiều ngang, nhưng khai 75vw để trình duyệt chọn bản nhỏ hơn: 412 px DPR 1,75 tải 550 thay vì 750 (77 → 42 KB), 375 px DPR 3 tải 1100; desktop giữ 100vw. Áp cho cả `<img>` và `<source>` (ảnh mobile riêng, ảnh chờ của video mobile). **Được:** home mobile Perf 91 → 93, LCP ~3,2 → 2,9 s. **Mất:** kém nét hơn một chút trên điện thoại. Cùng cách với banner collection (FIX-21). Kế hoạch: `docs/plans/fix-slide-mobile-image.md`.

**Cỡ ảnh lớn nhất là 2800 (FIX-27, 2026-12-17).** Màn 1440 px DPR 2 cần khoảng 2850 px, nên `widths_list` kết thúc ở 2800, bằng cỡ ảnh khuyến nghị. Shopify không phóng to: ảnh gốc nhỏ hơn thì vẫn trả về cỡ gốc. **Được:** nét hơn trên Mac Retina khi ảnh gốc đủ lớn. **Mất:** các máy đó tải nặng hơn.
**Số đo nghiệm thu.** LCP trung vị 2.277 ms (mobile, 7 lần), phần tử LCP là ảnh slide 1 (`docs/reports/slideshow.md`, R06-P1).

## 5. Màu: `slideshow_color_scheme`
`assign scheme_id = settings.slideshow_color_scheme.id` rồi in `color-{{ scheme_id | escape }}` trên gốc slide. Setting toàn cục (type `color_scheme`, mặc định `scheme-2`) thay `color_scheme` theo slide cũ. Lý do (Biên bản 2026-12-05, người dùng "ok"): block mới bỏ setting scheme theo slide; khuôn theo `header_color_scheme`/`announcement_color_scheme`. Mặc định `scheme-2` giữ từ `_slide` cũ vì chữ trắng như thiết kế; scheme-1 (chữ đen) trên lớp phủ tối trượt tương phản (Biên bản 2026-12-04 (c)). Trạng thái hiệu lực: **Ngay**. Xem [settings-schema-json.md](settings-schema-json.md).
**Nhược điểm.** Mọi slide của mọi slideshow dùng chung một scheme.

## 6. Luật alt: luôn render
`slide_alt = image.alt | default: ''` (rỗng khi `decorative`). `alt` **luôn được in** (kể cả rỗng), nhờ vậy ảnh trang trí đúng `alt=""` (nhánh `fix/PRD-11-slideshow-image-alt`, commit f36661e). Khi `slide_alt` trống mà slide có link bọc, link nhận `aria-label` từ khóa `slideshow.slide_link` ("Slide {{ index }} link") để link có tên.

## 7. Lớp phủ và tương phản
| Tham số | Mặc định | Cách phát |
|---|---|---|
| `overlay_color` | `#000000` | Chỉ khi khác `#000000` → `--stf-slide-overlay-color` trong `{% style %}` neo `.slide--{{ block.id }}` |
| `overlay_opacity` | **60** (%) | Chỉ khi khác 60 → `--stf-slide-overlay-opacity` |
| ratio | — | `#shopify-section-{{ section_id }} { --stf-slideshow-ratio }` |

CSS: `color-mix(in srgb, var(--stf-slide-overlay-color, var(--stf-color-overlay)) var(--stf-slide-overlay-opacity, 60%), transparent)`. **Không dùng `opacity`** (tạo stacking context, phủ lên nội dung). **Bẫy: số 60 nằm ở hai nơi** (default setting trong schema hai block, và `60` trong `has_overlay_opacity` + CSS fallback); đổi mặc định phải sửa cả 4 chỗ.

**Vì sao 60%, không phải 40% hay 20% của thiết kế.** Thiết kế 20% trượt tương phản (2,34/2,05, Biên bản 2026-12-04). 40% rồi bị a11y-auditor đo trượt với ảnh sáng (p10 2,89–3,39; Biên bản 2026-12-04 T07) nên nâng lên 60% (commit 97968fb). Công thức WCAG, chữ trắng trên nền trắng đã phủ đen:

| Lớp phủ | Nền sau chữ | Tương phản |
|---|---|---|
| 20% | #cccccc | 1,61 |
| 40% | #999999 | 2,85 |
| 60% | #666666 | 5,74 |
| 80% | #333333 | 12,63 |

(Tự tính bằng node, trường hợp xấu nhất nền trắng thuần.) Ảnh thật 60%: tiêu đề ≥ 6,02:1, mô tả ≥ 5,81:1 (R07-A2). **Lưu ý:** 60% làm ảnh tối hơn thiết kế; merchant hạ được ở setting. Cần designer xác nhận mặc định này (spec ghi 20%).
Token `--stf-color-overlay: rgb(0 0 0)` là FR-SL-1, đã áp vào `assets/base.css` ([foundation-requests.md](foundation-requests.md)). Lý do không dùng `--stf-color-scrim`: nó đã mang alpha 0,7, nhân với opacity ra sai.

## 8. CSS: nhà của từng quy tắc
| Tầng | Nội dung ở file này |
|---|---|
| 1 base.css | `--stf-color-overlay`, `--stf-z-raised` (token mới), `--stf-space-*`, `--stf-size-*` |
| 3 `{% stylesheet %}` snippet | Lưới 1 ô (`.slide` grid, media/overlay/content cùng `grid-area: 1 / 1`), ảnh `object-fit: cover`, lớp phủ, nội dung, 5 mức `slide--w-*`, 9 vị trí (`data-mpos` mobile, `data-pos` trong `@media (min-width: 48em)`), focus link ảnh, forced-colors |
| 5 `{% style %}` | 2 biến lớp phủ + biến ratio, chỉ khi khác mặc định |
| 4 | Không có (slideshow có luật riêng trong section) |

Bẫy:
- **Vòng focus link ảnh** vẽ trên `.slide__overlay` bằng `:has(.slide__link:focus-visible)`, vì link/picture/img đều `absolute` và đè vòng focus của chính chúng. Trong `forced-colors` lớp phủ bị ẩn (`display: none`) rồi chỉ hiện lại, trong suốt, khi link có focus (outline `Highlight`).
- **Không đặt `z-index` ở đây.** Điều khiển carousel đứng TRƯỚC track trong DOM nên bị media/overlay/content phủ; section nâng `.carousel__controls` bằng `--stf-z-raised` ([slideshow-liquid.md](slideshow-liquid.md)).
- Vòng focus nút CTA trong slide có thêm quầng tối ngoài vòng trắng (`.slide__content .button:focus-visible`), phạm vi chỉ `.slide__content` (Biên bản 2026-12-04, a11y vòng 1). `.slide__content :is(a, button)` mới bật `pointer-events`; `summary`, `input`, `select` trong nội dung **không** nhận chuột (không có block nào thuộc loại đó được phép trong slide).
- `content_width` áp cho CỘT CHỮ, padding nằm ngoài (md = cột chữ 576): lệch chủ đích so với thiết kế (Biên bản 2026-12-04 D2).
- Dùng chữ/nút theo preset Theme settings, không ghi đè.

Byte CSS min (R02): snippet 2.446 B; tổng slideshow 3.920 B (trần chốt lại 2026-12-05), trang chỉ slide ảnh 2.840 B.

### 8.1 Biến `--stf-slide-px-end` (PRD-11d, 2026-12-18)
Nguồn lý do: Biên bản chốt `docs/plans/slideshow-controls-all.md` mục 0 (G2a, 2026-12-18).
**Vấn đề.** Slideshow Right ở < 48em đặt cột điều khiển 36px cách mép 16px (chiếm ~52px) lên slide; lề chữ 24px hai bên làm chữ chui dưới cột.
**Giải pháp.** Biến công khai `--stf-slide-px-end`, do nơi gọi đặt trên tổ tiên. `.slide__content` đọc `var(--stf-slide-px-end, var(--stf-slide-px))` cho cả `padding-inline` (`padding-inline: var(--stf-slide-px) var(--stf-slide-px-end, …)`) và `width` (`slide-w + px + px-end`). Không đặt thì bằng `--stf-slide-px`: mọi nơi gọi khác tính như trước. `sections/slideshow.liquid` đặt `--stf-space-64` khi Right và < 48em.
**Ưu.** Chữ rộng 232/287 px ở 320/375 thay vì 192/247 (đo T02-N3). HTML không đổi.
**Nhược.** Chữ căn giữa lệch trái ~20px ở Right mobile (cái mất đã chấp nhận, Biên bản). Hai biến lề thay một: sửa công thức `width` phải sửa cả hai.

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **Chỉ nới inline-end (đã chọn)** | Chữ rộng hơn (232/287) | Chữ căn giữa lệch ~20px | Có: người dùng "ok" G2a |
| Nới cả hai bên lên 64 | Chữ vẫn cân giữa | Chữ chỉ 192/247 px ở 320/375 | Không (Biên bản nêu số 192/247 làm lý do không chọn) |

## 9. Placeholder và P2 đã biết
Không ảnh và không media: `placeholder_svg_tag: 'slide__placeholder'`, thêm `aria-hidden="true" focusable="false"` bằng `replace`. **P2 đã biết:** SVG do Shopify tạo có id `clip0_779_1238` trùng khi nhiều slide trống cùng trang (axe best-practice). Chỉ hiện khi merchant chưa chọn ảnh; chưa sửa (ghi nợ, báo cáo nghiệm thu mục P2). Placeholder ~63 node/slide, **không tính vào ngân sách DOM** (≤ 30 + 20/slide, Biên bản 2026-12-04 T06).

## 10. Nơi gọi (Grep `render 'slide-frame'`)
| Nơi gọi | Ghi chú |
|---|---|
| `blocks/_slide-image.liquid` | `image`, `mobile_image`, `loading`, `ratio` |
| `blocks/_slide-video.liquid` | `loading` như trên, thêm `decorative: true`, `media`, `controls` |

## 11. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| Không ảnh, không video | Placeholder SVG (ẩn với trình đọc màn hình) |
| Có link + có ảnh/media | Link bọc ảnh; có `aria-label` nếu `alt` trống |
| Có link, không ảnh/media | **Không bọc** (không có gì để bọc), link bị bỏ |
| Chuỗi cực dài | `overflow-wrap: anywhere` trên `.slide__content`; `xs` + chuỗi cực đoan ở 320 có thể tràn (D4, P2) |
| `slide_index` 0 hoặc > 5 | Block không gọi snippet (kiểm ở block) |

## 12. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. Mở `/` và `?view=qa-slideshow`: 1440 và 375, tab Ảnh và Video đều hiện, 0 lỗi console.
3. HTML thô khi slideshow là section 1: đúng 1 `<img … fetchpriority="high">` + `loading="eager"` (slide 1), các slide sau `loading="lazy"`; 0 `rel="preload"`.
4. Trang chỉ slide ảnh: bundle CSS không chứa `.slide__video` (≈ 2.840 B tổng slideshow).
5. Ảnh trang trí (poster video): `alt=""` có mặt trong HTML thô.
6. Đo tương phản chữ trên lớp phủ mặc định: nền trắng giả ≥ 5,74:1.
7. Tab vào link ảnh: vòng focus hiện ở mép slide; bật forced-colors: viền `Highlight`.
8. Đổi tham số: sửa cả hai block, rồi lặp bước 2.
9. Slideshow 1 slide: `.carousel__slide` có 0 `role`, 0 `aria-roledescription`. 2 slide: mỗi slide có đủ, nhãn "1 of 2", "2 of 2".

Cập nhật tài liệu này khi: đổi `--stf-slide-px-end` hoặc công thức `width` của `.slide__content`, đổi tham số `render`, điều kiện `slide_count > 1`, mặc định lớp phủ 60, nhà của CSS video, hoặc FR-SL-1/FR-SL-2 đổi.

## Câu hỏi mở
- (PRD-11d) Lỗi có sẵn: dòng `overflow-wrap: anywhere; p */` trong luật `.slide__content` có `p */` dư (từ commit c5e3538) làm mất `--stf-parent-align`, nên header-text/header-button trong slide luôn căn trái. **Đã sửa ở FIX-30 (2026-12-18)**: xóa ` p */`; `.slide__content` đặt lại `--stf-parent-align: var(--stf-slide-x, center)`, header-text/header-button căn start/center/end theo slide (đo `tools/qa/slide-parent-align.cjs`: 30/30 khớp ở 1440 và 375; axe 0). Block `header` ngoài slideshow tự khai biến này nên không đổi. Bài học: mảnh chú thích lạc trong `{% stylesheet %}` không bị `theme check` hay `stylesheet-comments.cjs` bắt (không có `/*` mở) — trình duyệt lặng lẽ bỏ khai báo kế tiếp.
- (PRD-11d) Chữ lệch trái ~20px ở Right mobile: cần designer xác nhận.
- Lý do cụ thể chọn snippet thay vì dùng lại `_slide` một block có `type`: chưa ghi nhận ngoài "theo `Sources/slideshow_04/05_setting.png`". Hỏi chủ dự án.
- Mặc định lớp phủ 60% lệch thiết kế 20%: cần designer xác nhận.
