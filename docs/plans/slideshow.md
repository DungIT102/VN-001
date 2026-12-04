# Kế hoạch đã chốt: slideshow (PRD-11)

Spec `docs/specs/slideshow.md`. Nguồn ảnh: Sources/slideshow_02.png, Desktop/Sources/slideshow_03–05_setting.png; slideshow.liquid chỉ tham khảo logic.

## 0. Biên bản chốt
- 2026-12-04, người dùng "Chốt" → **A**: section `slideshow` + theme block riêng tư `_slide` chứa `header-text`/`header-button` có sẵn; dùng lại snippet `carousel` + `carousel-slider.js` (PRD-02), 0 JS mới.
- Loại: B block cục bộ (lệch cây block ảnh setting, không kéo thả nội dung, không dùng lại header-*); chữ một bộ cho section (lệch ảnh); Distortion (canvas, nặng JS); slide Video (rủi ro LCP, chưa thiết kế).
- Mặc định chốt: (1) chỉ slide Image (ảnh desktop + mobile tùy chọn); không Video/Split/Distortion/thanh tiến độ; điều khiển = setting `controls_position` end|start|bottom (Biên bản PRD-02), không block Controls; tối đa 5 slide (CSS/Liquid, theme block không có `max_blocks`); bỏ Pause on hover (carousel luôn dừng khi hover/focus). (2) Lớp phủ theo slide mặc định **40%** (thiết kế 20% trượt tương phản 2,34/2,05). (3) Chiều cao `fit_screen` (100svh) | `adapt` (aspect-ratio ảnh slide đầu); mobile ảnh mobile hoặc 3:4; CLS 0.
- Lead ghi kèm: slide đầu h1, sau h2 (preset); LCP do `image_priority` (bật, chỉ slide đầu); `transparent_header` bật dấu `data-transparent-header-ready`; chữ theo Theme settings (nguyên tắc PRD-10).
- 2026-12-04, người dùng: "Ngân sách kích thước files có thể tăng thêm nếu cần thiết" → trần CSS và trần cỡ kế hoạch là ước tính; vượt có lý do chức năng thì lead báo số và chốt lại, không coi builder sai.
- 2026-12-04 (G2a, người dùng "Ok"): (1) Tab vào slide ẩn: giữ hành vi carousel PRD-02 — AC-6 đổi thành "focus vào link slide khác thì slide đó hiện vào khung, focus luôn thấy được (2.4.11)"; (2) ảnh fixture sáng/tối dùng Files sẵn có của store, thiếu thì báo người dùng tải, AC tương phản CHƯA KIỂM đến khi có; (3) `transparent_header` trong `index.json` = false. Lead quyết: slide ≥ 6 không render, `count` = min(n,5); `adapt`: slide 1 phát `--stf-slideshow-ratio` neo `#shopify-section-{{ section.id }}`; preset slide đặt `subheading` rỗng (ảnh không có dòng phụ).
- 2026-12-04, người dùng: "ảnh và video xử lý tốt cho mobile, tablet, desktop, mỗi thiết bị tải kích thước phù hợp" → "Chốt" **A1 (đổi phạm vi)**: THÊM video vào slide trong PRD-11 (thay mục "không Video" ở (1) trên; Split/Distortion/tiến độ vẫn loại). Ảnh slide là poster + ứng viên LCP (video không bao giờ là LCP); video `preload="none"`, nguồn chọn theo thiết bị từ `video.sources` (mobile ≤ 720p, ưu tiên `mobile_video`; ≥ 48em 1080p) qua `<source media>`; JS mới `assets/slide-video.js` ≈ 1 KB min (classic defer, chỉ nạp khi có slide video): phát chỉ video của slide đang hiện (IntersectionObserver trong track), dừng khi carousel `data-paused`/ra khỏi màn hình/tab ẩn, không tự phát khi reduced-motion; KHÔNG sửa `carousel-slider.js`. Đã loại A2 (tách PRD-11b). T03 không còn N/A.
- 2026-12-04 (lead, T01): `content_width` và vị trí nội dung dùng class modifier (`slide--w-*`, `slide--pos-*`, `slide--mpos-*`) thay `--stf-slide-content-width` (§6): giá trị hữu hạn, không cần `{% style %}` mỗi slide. `_slide` lấy thứ tự bằng vòng `section.blocks` (đã thử, ĐẠT). Slide ≥ 6 không render và dấu `data-transparent-header-ready` làm sớm ở T01 (thay vì T04): giữ, thêm `paragraph` "tối đa 5 slide" trong schema section. A1 vòng 1 (axe `landmark-unique` khi 2 instance cùng nhãn): thêm setting section `accessibility_info` (text, tùy chọn, như Dawn; trống → `slideshow.label`).
- 2026-12-04 (T02, người dùng "ok"): Shopify chỉ tạo 1 mp4 theo độ phân giải gốc (+ m3u8). Mobile nhỏ hơn chỉ đạt khi merchant đặt `mobile_video` (720p dọc); thêm `info` cho `mobile_video` hướng dẫn điều này. Loại HLS (cần hls.js ~60 KB). AC nhánh `<source media>` mobile CHƯA KIỂM đến khi có video 720p.
- 2026-12-04 (lead, T02 CSS): (a) trần CSS section + `_slide` 1,8 → **2,5 KB min** (đo đầu 2.451 B / gzip 890; lưới 9 vị trí × desktop/mobile + 5 mức width), theo cho phép tăng ngân sách của người dùng; (b) `content_for 'blocks'` bọc slide trong `div.shopify-block` → section đặt `.slideshow .shopify-block { display: contents }` để `.carousel__slide` là flex item (ghi impact-map: carousel giả định slide là con trực tiếp của track); (c) default `_slide.color_scheme` = **scheme-2** (chữ trắng như thiết kế; scheme-1 chữ đen trên lớp phủ tối trượt tương phản); (d) lớp phủ dùng tạm `rgb(0 0 0)` + FR-SL-1 (`--stf-color-overlay`); (e) video mobile `hero-video-mobile` (720p) cho fixture.
- 2026-12-04 (T02 fidelity vòng 1, người dùng "ok"): (D2) `content_width` áp cho CỘT CHỮ, padding nằm ngoài (md = cột chữ 576); cỡ mô tả theo preset Theme settings (16 vs 14 thiết kế) = lệch chủ đích. (D5) nút cao/bo/chữ theo preset nút Theme settings (44/40 vs 48) = lệch chủ đích, không ghi đè trong slide. D4 (chuỗi cực đoan ở xs tràn) dời T04 (P2).
- 2026-12-04 (T02 a11y vòng 1, người dùng "ok" (a)): vòng focus CTA trong slide thêm quầng tối ngoài vòng trắng (2 lớp, như link ảnh), CHỈ phạm vi `.slide__content` trong `_slide` (~60 B), không sửa button dùng chung — ngoại lệ có chủ đích với LƯU Ý "không style nút" (chỉ focus ring, a11y 1.4.11). Giữ 2 tab stop (link ảnh + CTA). Chữ trắng trên ảnh trắng 2,85:1 → T07 + cân nhắc `info` setting lớp phủ.
- 2026-12-04 (người dùng "ok"): trần CSS section + `_slide` nâng 2,5 → **2,8 KB min** (đo 2.719 / 1.000 gzip sau sửa a11y vòng 2).
- 2026-12-04 (lead, T02 a11y vòng 2): media/overlay/content `position: relative|absolute` (sửa D1/D3) đè `.carousel__controls` (absolute, đứng TRƯỚC track trong DOM) → nút điều khiển bị che khi slide có ảnh. Sửa trong phạm vi section: `.slideshow .carousel__controls { z-index: 1 }` (tạm, `/* MOVE→base.css */` + FR-SL-2 token `--stf-z-raised`), KHÔNG sửa `snippets/carousel.liquid`; ghi impact-map: carousel giả định slide không tạo lớp định vị.
- 2026-12-04 (người dùng "duyệt theo đề xuất"): FR-SL-1 và FR-SL-2 duyệt, agent áp vào base.css ở T04 (thêm `assets/base.css` vào file T04); vùng chạm nút carousel 36/24 px = P2 mốc template.
- 2026-12-04 (người dùng "ok" (a)): giữ lớp phủ mặc định 40%; thêm `info` cho `overlay_opacity` ("ảnh sáng: tăng lên 60% để chữ dễ đọc") ở T05. Tương phản trường hợp xấu nhất đã đo bằng ảnh trắng giả (40% → 2,85; 60% → ~5,9): không cần ảnh sáng/tối thật cho T07; chỉ cần 1 ảnh bất kỳ cho slide 1 `index.json` để trả nợ AC-T02-P1 và đo LCP T06.
- 2026-12-04 (lead, T03, theo cho phép tăng ngân sách của người dùng): trần `slide-video.js` 1 → **1,3 KB min** (đo 1.279 min / 624 gzip; 5 điều kiện phát + vòng đời đủ guard).
- 2026-12-04 (T03 review, người dùng "ok" (a)): WCAG 2.2.2 — video lặp tự phát không có cách dừng khi slideshow tắt autoplay hoặc chỉ 1 slide (carousel chỉ tạo Pause khi autoplay; count ≤ 1 không controls). Thêm NÚT PLAY/PAUSE RIÊNG cho video trong slide video (`<button>` trong/ cạnh `<slide-video>`, `aria-label` qua `t` "Pause video"/"Play video", hiện mọi trường hợp kể cả 1 slide; người dùng bấm dừng → video giữ dừng cho đến khi bấm phát, độc lập với điều kiện tự động; carousel `data-paused` vẫn dừng video). Không sửa carousel dùng chung. Trần `slide-video.js` → **1,6 KB min**. CSS nút làm ở T04 (vị trí góc slide, không đè điều khiển carousel, vùng chạm ≥ 24, focus 2 lớp). Đã loại (b) sửa carousel (file dùng chung, không phủ 1 slide), (c) chỉ phát khi autoplay (không phủ 1 slide).
- 2026-12-04 (lead, T03 nút video): (1) trần `slide-video.js` chốt **1.650 B min** (đo 1.625 / 773 gzip; theo cho phép tăng ngân sách). (2) Nút chưa có CSS thì `<video>` đè lên → không click được, focus không thấy: CHUYỂN style `.slide__video-toggle` (vị trí góc, lớp trên media, ẩn/hiện icon theo `[data-paused]` trên nút, vùng chạm, focus 2 lớp, forced-colors) từ T04 sang T03 (css-builder); AC-T04-N5/A2 chuyển sang T03. (3) Nhãn nút phản ánh cờ người dùng (`pref`): giữ dừng → "Play video"; reduced-motion mặc định giữ dừng, bấm phát = hành động chủ động (bỏ qua reduced-motion và `data-paused` của carousel).
- 2026-12-04 (lead, T03 xong): trần CSS section + `_slide` tạm **3,7 KB min** (đo 3.681 / 1.202 gzip; tăng do nút video + sửa chồng ở 320) theo cho phép tăng ngân sách — người dùng "ok" 2026-12-04, chốt 3,7 KB. Nút video < 48em 36 px inset 8 (tránh chồng Next ở 320). P2 perf: poster `video.preview_image` có thể gần trống → khung video thành LCP; T05 thêm `info` cho `video`: "đặt ảnh slide làm ảnh bìa".
- 2026-12-04 (người dùng "ok", T04): trần CSS section + `_slide` **3,8 KB min** (đo 3.799 / 1.240 gzip; tăng do placeholder, 2 token FR-SL, overflow-wrap). Gỡ fallback focus không-`:has` (a11y đo 1,00:1, vô hiệu). AC-T04-N4 (editor thật) CHỜ NGƯỜI, người dùng kiểm ở mốc template.
- Còn mở: 13 câu designer (spec §12), giữ mặc định spec.

## 1. AC của block
1. 2–5 slide: hiện slide 1; điều khiển đúng `controls_position`, dọc/ngang như PRD-02 (< 48em đáy, ngang); autoplay/interval, lặp vòng, có tạm dừng.
2. Chữ/nút đúng của từng slide (header-text + header-button), theo `content_position` desktop/mobile và `content_width`; merchant thêm/xóa/sắp được.
3. `image_priority` bật: ảnh slide 1 eager + `fetchpriority="high"`, còn lại lazy; đủ width/height/sizes/widths; ảnh mobile qua `<picture>`. 1 slide: không điều khiển, không JS carousel.
4. `transparent_header` bật + section đầu: header đè lên (dấu sẵn có); tắt: header đặc.
4b. Slide có video: lúc tải 0 byte video (chỉ poster ảnh, đúng cỡ theo thiết bị); slide hiện → video `muted loop playsinline` phát, nguồn ≤ 720p ở < 48em, 1080p ở ≥ 48em; chuyển đi/tạm dừng carousel/ra khỏi màn hình → video dừng; reduced-motion → không tự phát (poster đứng yên); không JS → poster hiện, không lỗi. Không có nhãn/âm thanh (video trang trí, `aria-hidden`).
5. Perf: CSS section + `_slide` ≤ 1,8 KB min (ước tính, được tăng nếu cần; chốt sau đo đầu); JS mới chỉ `slide-video.js` ≤ 1 KB min, chỉ nạp khi có slide video; CLS 0 khi tải/chuyển; A/B `/` không hồi quy (perf, LCP); Liquid ghi ms.
6. A11y: axe 0 (1440/375, 1 và 3 slide); region có tên, slide group "i of N", đúng một h1; tương phản chữ trên ảnh fixture với lớp phủ mặc định ≥ 3:1 tiêu đề lớn, ≥ 4,5:1 mô tả; focus vào link slide khác thì slide đó hiện vào khung, focus luôn thấy được (2.4.11; Biên bản G2a); reduced-motion không tự chạy; forced-colors thấy điều khiển.
7. Editor: chọn slide → carousel tới slide đó; nạp lại section 0 lỗi.

Issue 5W1H: slideshow ảnh đầu trang chủ (What) để dẫn chiến dịch (Why); merchant soạn, khách xem (Who); section đầu `index.json` (Where/When); section + `_slide` (ảnh/video theo thiết bị) + carousel, JS mới ≈ 1 KB cho video (How).

## 2. File
| File | Việc | Chủ · task |
|---|---|---|
| `sections/slideshow.liquid` | mới: schema, gọi carousel (capture `content_for 'blocks'`), dấu header trong suốt | liquid 01/02; css 02 |
| `blocks/_slide.liquid` | mới: `.carousel__slide`, ảnh desktop/mobile, video (`<slide-video>`), lớp phủ, `content_for 'blocks'`, thẻ `<script src defer>` slide-video khi có video | liquid 01/02; css 02 |
| `assets/slide-video.js` | mới: custom element `slide-video` | js-builder 03 |
| `locales/en.default.json`, `locales/en.default.schema.json` | khóa `slideshow.*`, schema `t:` | liquid 01 (tối thiểu), 05 |
| `templates/index.json` | thêm `slideshow` ĐẦU trang (2–3 slide mẫu), giữ `main` | liquid 02 |
| `templates/index.qa-slideshow.json` | fixture gitignored: 1/3/5 slide, ảnh sáng/tối | liquid 01 |
| `blocks/header-text.liquid`, `blocks/header-button.liquid`, `snippets/carousel.liquid`, `assets/carousel-slider.js` | KHÔNG sửa (dùng chung); cần → báo lead | — |
| `docs/slideshow-liquid.md`, `docs/slide-liquid.md`, `docs/impact-map.md` | C2 | doc-writer |

## 3. Cây block / preset
`slideshow` → `blocks: [{ "type": "_slide" }]` → `_slide` → `blocks: [{ "type": "header-text" }, { "type": "header-button" }]`. Preset section "Slideshow": 2 `_slide`, mỗi slide có header-text + header-button. Chỉ ghi giá trị KHÁC default: slide 1 `header-text.heading_tag` = `h1` (default h2).

## 4. Schema (nhãn `t:`; không có trong theme-settings.csv → id do kế hoạch đặt, ổn định)
Section: `image_size` (select fit_screen|adapt, fit_screen) · `controls_position` (select end|start|bottom, end) · `autoplay` (checkbox, true) · `interval` (range 3–10 s step 1, 5) · `image_priority` (checkbox, true; info: chỉ khi ở đầu trang) · `transparent_header` (checkbox, false; info: chỉ khi là section đầu) · `background` (color, rỗng → nền scheme).
`_slide`: `color_scheme` · `image` (info 2800×1000; là poster khi có video) · `mobile_image` (info 1200×1600) · `video` (video, info: tắt tiếng, lặp; ảnh làm poster) · `mobile_video` (video, tùy chọn) · `link` (url, bọc ảnh khi không có nút) · `content_width` (theo token, liquid-builder chọn range/select) · `content_position_desktop` / `content_position_mobile` (select 9 vị trí, middle_center) · `overlay_color` (#000000) · `overlay_opacity` (range 0–80 step 10 %, 40).

## 5. Hợp đồng DOM
- `<div class="slideshow slideshow--{image_size}" data-transparent-header-ready?>` bọc `render 'carousel', id: 'Slideshow-{{ section.id }}', label: t, slides: (capture content_for 'blocks'), count, variant: 'hero', controls_position, autoplay, interval`.
- `_slide` gốc: `<div class="carousel__slide slide slide--{{ block.id }}" role="group" aria-roledescription="slide" aria-label="{t carousel.slide_label}" data-block-id {{ block.shopify_attributes }}>` gồm `.slide__media` (`<picture>`/`image_tag`; khi có video thêm `<slide-video class="slide__video"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"><source media="(max-width: 47.99em)" src=…≤720p><source src=…1080p></video></slide-video>` phủ trên ảnh poster), `.slide__overlay`, `.slide__content` (`content_for 'blocks'`).
- Thứ tự slide (ảnh ưu tiên, nhãn): `_slide` tra `section.blocks` theo `block.id`; thử ở T01, không được → báo lead.

## 6. Hợp đồng CSS
Tầng 4 `{% stylesheet %}`: section (khung, 2 chế độ chiều cao, nền); `_slide` (ảnh cover, lớp phủ, lưới 9 vị trí, ẩn slide ≥ 6). Tầng 5 `{% style %}` (chỉ custom property, neo `.slide--{{ block.id }}`, chỉ khi khác default): `--stf-slide-overlay-color`, `--stf-slide-overlay-opacity`, `--stf-slide-content-width`, nền section. Chữ/nút: preset + kiểu nút của scheme slide. Điều khiển: của carousel. Không lặp reset base.css. Thiếu token → FR.

## 7. JS
Carousel: `carousel-slider.js` (không sửa) xử lý autoplay, pause, phím, editor `shopify:block:select`, reduced-motion; chỉ nạp khi count > 1.
Video: `assets/slide-video.js`, custom element `slide-video` (classic `defer`, in một lần trong `_slide` khi có video; guard `customElements.get`). `connectedCallback`: IntersectionObserver (root = track gần nhất, threshold 0,6) → slide hiện thì `play()` (bắt lỗi promise), ẩn thì `pause()`; MutationObserver `data-paused` trên `carousel-slider` gần nhất → dừng/phát; `visibilitychange`; `matchMedia('(prefers-reduced-motion: reduce)')` → không phát. Không tự gán src (trình duyệt chọn `<source media>`; `preload="none"` nên chỉ tải khi `play()`). Dọn bằng AbortController + disconnect observer trong `disconnectedCallback`. Không đọc-ghi layout. Chịu nạp lại section, nhiều instance.

## 8. Ảnh
`image_tag` `widths: '375, 550, 750, 1100, 1500, 1800, 2200'`, `sizes: '100vw'`, `width`/`height` tường minh. Slide 1 + `image_priority`: eager + `fetchpriority="high"`; còn lại lazy. Ảnh mobile qua `<picture><source media="(max-width: 47.99em)">`. Tablet/desktop: trình duyệt chọn cỡ theo bề rộng × DPR từ `widths` (không cần ảnh tablet riêng). Video: chọn trong `video.sources` (mp4) nguồn có CẠNH NGẮN (min width/height, đúng cả video dọc) lớn nhất ≤ 720 cho `<source media="(max-width: 47.99em)">` (từ `mobile_video` nếu có, không thì `video`) và ≤ 1080 cho nguồn mặc định; thiếu cỡ thì lấy cỡ gần nhất bên dưới. Ảnh slide là poster (LCP), không dùng `preview_image` của video khi đã có ảnh; slide có video mà không có `image` → poster = `video.preview_image` qua `image_tag`, cùng quy tắc ưu tiên/lazy (lead quyết G2a 2026-12-04). Không ảnh: `placeholder_svg_tag`. Không thêm preload (resource hint ≤ 2).

## 9. Ngân sách
CSS ≤ 1,8 KB min (ước tính, tăng được khi cần) · JS mới `slide-video.js` ≤ 1 KB min (ước tính; JS theme hiện 10,97 KB gzip / 16) · 0 byte video lúc tải · DOM ≤ 30 + 20/slide · request: ảnh slide 1 (LCP), còn lại lazy · CLS 0 (khung giữ chỗ).

## 10. Phạm vi ảnh hưởng
`index.json` (hồi quy `main`); header trong suốt (luật `:has` sẵn có, logo/icon trên ảnh sáng); popup PRD-10 tự mở trên `/` → QA đặt `stf-newsletter-dismissed`. Không sửa file dùng chung.

## 11. Kiểm thử
`?view=qa-slideshow`: 1/3/5 slide × end/start/bottom × 1440/768/375 × ảnh sáng/tối × lớp phủ 0/40/80 × 2 chế độ chiều cao; `/` thật (header trong suốt bật/tắt); editor thật CHỜ NGƯỜI.

## 12. Rủi ro
- Thứ tự slide trong theme block (§5): thử ở T01.
- `content_for 'blocks'` trong track: `<style>` anh em (CLAUDE §13) lệch `:nth-child` → dùng class.
- Header trong suốt trên ảnh sáng (Q14 designer).
- Font tiêu đề nét mảnh khác heading font hiện tại: theo Theme settings, lệch chủ đích.
