# Kế hoạch PRD-02 — carousel (nguyên liệu trượt dùng chung)

Spec: `docs/specs/carousel.md` (nguồn ảnh `Sources/`, không Figma). Lộ trình: `docs/tasks/_roadmap.md`. Người dùng: PRD-03 announcement-bar (biến thể `bar`), PRD-11 slideshow (biến thể `hero`).

## 0. Biên bản chốt
- 2026-11-29 · người dùng: "chốt" (phương án A + 3 mặc định + 2 bổ sung).
- Phương án A: track CSS scroll-snap + custom element `<carousel-slider>` (`assets/carousel-slider.js`), snippet `snippets/carousel.liquid` (markup khung + CSS tầng 3). JS nạp bằng `<script type="module">` do snippet chèn (trình duyệt khử trùng module cùng URL; chỉ trang có carousel tải).
- Đã loại: B slide xếp chồng + JS (không vuốt sẵn, +0,8 KB JS vuốt, không JS chỉ thấy slide 1); CSS thuần `::scroll-marker/::scroll-button` (chỉ Chromium, autoplay vẫn cần JS).
- Quyết định: (1) autoplay mặc định bật, 5 s, LẶP VÒNG (không ping-pong); nút tạm dừng luôn có khi autoplay (WCAG 2.2.2); không autoplay khi `prefers-reduced-motion: reduce`; nút tròn 2.25rem như nút đóng overlay-dialog. (2) Tham số `controls_position`: `end` (cột dọc mép phải, mặc định hero), `start` (cột dọc mép trái), `bottom` (hàng ngang giữa đáy); DOM thứ tự cố định trước → chấm → tạm dừng → sau, CSS sắp xếp. (3) Hướng chuyển theo vị trí: `end`/`start` → DỌC (`scroll-snap-type: y`, `overflow-y: hidden`, JS `scrollTo`, cuộn chuột trên slideshow vẫn cuộn trang); `bottom` → NGANG (`scroll-snap-type: x`, vuốt có sẵn). (4) < 48em: điều khiển luôn `bottom` (ngang, vuốt được). (5) Mũi tên: dọc ↑ ↓ = xoay `arrow-left/right` bằng CSS (không xuất icon mới); ngang ‹ ›. (6) Chế độ dọc chỉ bật khi `carousel-slider:defined`; không JS/JS lỗi → track ngang vuốt được. (7) Chế độ dọc không vuốt tay (tablet ≥ 48em dùng mũi tên/chấm/autoplay/phím) — chấp nhận. (8) Announcement (`bar`): mũi tên hai bên, tạm dừng góc phải, không chấm; không dùng `controls_position`.
- Lead quyết: custom element (không ủy quyền document) vì mỗi carousel có trạng thái riêng (timer, slide hiện tại, observer), dọn trong `disconnectedCallback` bằng `AbortController`.
- 2026-11-29 (lead, G2a — trả lời task-planner): (1) chiều cao: nơi gọi khai `--stf-carousel-height` trên phần tử `carousel-slider` (qua `{% style %}` của section); snippet đọc `block-size: var(--stf-carousel-height, auto)` cho track; chế độ dọc cần biến này (fixture đặt). (2) thẻ module chỉ in khi `count > 1`. (3) đếm DOM báo cả hai số (có/không `span.icon`). (4) track có `tabindex="0"` (như quyết định body overlay-dialog người dùng đã chấp nhận: axe `scrollable-region-focusable`; thêm 1 điểm dừng Tab). (5) bấm Play khi focus đang trong carousel thì chạy ngay (người dùng chủ động). (6) track `aria-live="polite"` khi dừng (kể cả dừng tạm do hover/focus), `off` khi đang tự chạy. (7) không JS (`:not(:defined)`): điều khiển `visibility: hidden` (giữ chỗ, không CLS, ra khỏi thứ tự Tab).
- 2026-11-29 (người dùng "ok", sau lần đo đầu T02): trần CSS snippet 1843 B → 3.2 KB minified (3277 B); đo 3137 B / gzip 953 B; phần vượt là chức năng đã chốt (3 vị trí, dọc/ngang, bar, chấm + pill, forced-colors). Lead: từ block sau, trần CSS ước tính dựa trên số thực đo của nguyên liệu trước (overlay-dialog 2.7 KB/4 biến thể, carousel 3.1 KB).
- 2026-11-29 (người dùng "c", sau design-fidelity-qa P2 kiểu nút hero): hero theo ảnh — mũi tên và chấm KHÔNG nền (bỏ nền tròn sáng và pill), có viền bóng tối mảnh quanh icon/chấm (`filter: drop-shadow`) để đạt 3:1 trên mọi ảnh; nút tạm dừng tròn nền TỐI như ảnh. Bar không đổi. Đo lại tương phản trên ảnh thật ở PRD-11.
- 2026-11-29 (lead, sau T02 kiểm chứng): `data-paused` chỉ đặt trên root `carousel-slider` (bỏ nhánh trên nút); AC-T02-P2 đổi lời thành "0 shift từ phần tử `.carousel*` ở các pha define/đổi trục/data-paused; tổng toàn trang ≤ 0.1" (nguồn CLS dư là thanh preview Shopify 24px + font fallback của fixture, không do carousel).
- 2026-11-29 (người dùng "c1. ok cho trần 3,4 KB", THAY kiểu "c" sau a11y-auditor đo: chấm thường trên nền sáng ~1.9:1, mũi tên 2.3–3.7:1, focus #111 trên slide tối 1.0:1): mọi điều khiển hero (prev, next, pause) nền tròn TỐI mờ `--stf-carousel-dim`, icon `--stf-carousel-fg`; dải chấm trong "pill" tối cùng màu; bỏ `filter: drop-shadow`. Focus của điều khiển hero: viền 2 lớp (outline sáng `--stf-carousel-fg` + quầng tối `--stf-carousel-dim`) để ≥ 3:1 trên nền sáng và tối. Trần CSS 3277 → 3482 B (3.4 KB) minified. Bar không đổi.
- 2026-11-29 (người dùng: "Ngân sách JS có thể cho thêm chút, không fix cứng"): trần JS 1843 B gzip là trần MỀM; lead chấp nhận vượt tới ~20% (≈ 2.2 KB gzip) không cần hỏi lại nếu phần vượt là chức năng đã chốt; vượt hơn thì báo người dùng. Tổng JS theme vẫn ≤ 16 KB.
- 2026-11-29 (người dùng "Ok", sau a11y-auditor T04: track `aria-live` không thông báo khi Next vì nội dung DOM không đổi): hợp đồng DOM thêm, chỉ khi `count > 1`, `<div class="visually-hidden" role="status" data-carousel-status></div>` bên trong `carousel-slider` (sau controls, trước track) và thuộc tính root `data-label-slide="{{ 'carousel.slide_label' | t: index: '[i]', count: count }}"`. JS ghi "x of y" (thay `[i]`) vào status khi slide đổi DO NGƯỜI DÙNG hoặc khi đang dừng; không ghi khi đang tự chạy. Track giữ `aria-live` như cũ. Không thêm khóa locale.
- 2026-11-29 (người dùng "b", sau perf-auditor T06: mỗi tick autoplay CLS 0.00017–0.00025 do `.carousel__dot[aria-current='true']` đổi `inline-size` 24→48 làm chấm giữa dịch): chấm giữ hộp kích thước CỐ ĐỊNH; chỉ báo chấm hiện tại kéo dài bằng `transform` (không đổi thuộc tính layout); AC-T06-P2 giữ "CLS = 0". Thay đổi CSS đi nhánh `perf/PRD-02-carousel-t06`; đo lại CLS, tương phản chấm (đang 3.53 sát ngưỡng) và độ trung thực.
- 2026-11-29 (lead, trả lời doc-writer C2 — ghi các phương án kiểu nút hero đã trình bày trong chat): (a) nền tròn SÁNG `--stf-scheme-bg-secondary` cho mọi nút + pill sáng (bản đầu; đạt a11y, kém giống ảnh); (b) đúng ảnh: mũi tên/chấm trơn trắng, pause tròn tối (không đảm bảo 3:1 trên ảnh sáng — loại); (c) như (b) + `drop-shadow` tối mảnh (người dùng chọn, a11y đo trượt: chấm 1.9, mũi tên 2.3–3.7, focus 1.0); (c1) mọi điều khiển nền tròn TỐI mờ + pill tối, focus 2 lớp (CHỌN CUỐI); (c2) giữ trơn + dải gradient tối dọc mép điều khiển (≈ +80 B, cần đo — không chọn). Lệch kế hoạch đã biết: §7 editor lọc theo `data-block-id` → code lọc bằng `contains(event.target)` (đúng hơn, `data-block-id` vẫn trong DOM slide); §5 nay có vùng status (dòng "Ok" ở trên).
- Mở: màu nền bar, độ phủ tối ảnh, preset chữ → PRD-03/PRD-11 (không chặn).

## 1. AC của block
1. Cho trước carousel ≥ 2 slide, khi bấm trước/sau/chấm hoặc phím ← → (ngang) / ↑ ↓ (dọc) khi focus trong carousel, thì chuyển đúng slide (lặp vòng), chấm `aria-current="true"` đúng slide; 3 engine.
2. Cho trước autoplay bật, thì tự chuyển mỗi `interval`; dừng khi hover, focus trong carousel, carousel ra ngoài viewport, tab ẩn, hoặc người dùng bấm tạm dừng (bấm lại mới chạy; nhãn nút đổi Pause/Play); không autoplay khi reduced-motion; trong theme editor không autoplay, `shopify:block:select` nhảy tới slide.
3. Cho trước `controls_position` = end/start/bottom ở ≥ 48em, thì điều khiển ở đúng vị trí và hướng chuyển dọc/ngang như Biên bản (4); < 48em luôn đáy + ngang; 1 slide → không có điều khiển, không autoplay.
4. A11y: vùng `role="region"` + `aria-roledescription="carousel"` + `aria-label`; mỗi slide `role="group"` `aria-roledescription="slide"` nhãn "x of y"; nút có tên qua `t`, ≥ 24×24 (thiết kế 36); `:focus-visible` rõ; track `aria-live="off"` khi autoplay chạy, `polite` khi dừng; axe 0 vi phạm; forced-colors thấy nút/chấm.
5. Perf: JS ≤ 1,8 KB min+gzip, tải 1 lần dù n instance, chỉ trang có carousel; CSS ≤ 1,8 KB min (trần ước tính, chốt sau lần đo đầu); 0 đọc layout trong vòng lặp (slide hiện tại bằng IntersectionObserver); CLS 0 (slide giữ chỗ do nơi gọi qua `aspect-ratio`/chiều cao); chuyển động chỉ scroll (smooth, `instant` khi reduced-motion).
6. Nhiều instance độc lập; thay markup section (Section Rendering) → disconnect dọn timer/observer/listener, connect lại chạy đúng.
7. theme check 0 error; 0 chuỗi cứng; chỉ token (ngoại lệ có `/* MOVE→base.css */`).

Issue 5W1H: What: carousel dùng chung · Why: announcement + slideshow cần trượt, autoplay đạt 2.2.2, ít JS · Where: snippet + asset · Who: liquid/css/js-builder · When: trước PRD-03 · How: scroll-snap + custom element.

## 2. File và chủ sở hữu
| File | Việc | Chủ | Task |
|---|---|---|---|
| `snippets/carousel.liquid` (mới) | `{% doc %}`, markup, tham số, thẻ `<script type="module">` | liquid-builder | 01 (script tag ở 03 cùng file JS) |
| `snippets/carousel.liquid` | `{% stylesheet %}` tầng 3 | css-builder | 02, 04 |
| `assets/carousel-slider.js` (mới) | custom element | js-builder | 03, 04 |
| `locales/en.default.json` | khóa `carousel.*` | liquid-builder | 01, 05 |
| `sections/qa-carousel.liquid`, `templates/index.qa-carousel.json` | fixture gitignored: bar 3 slide; hero 3 slide × end/start/bottom; 1 slide; 2 instance | liquid-builder | 01 |
Không động: base.css, css-variables, config, `snippets/icon.liquid` (chỉ gọi `arrow-left`, `arrow-right`, `pause`, `play`), overlay-dialog.

## 3–4. Tham số snippet (không schema)
`id` (bắt buộc) · `label` (bắt buộc, đã dịch) · `slides` (HTML capture; mỗi slide là phần tử `class="carousel__slide"` — snippet KHÔNG tự bọc, nơi gọi theo hợp đồng §5; gợi ý `{% render 'carousel-slide-attrs' %}` KHÔNG làm, thay bằng ví dụ trong `{% doc %}`) · `count` (số slide, để render chấm + nhãn) · `variant` (`hero` mặc định | `bar`) · `controls_position` (`end` mặc định | `start` | `bottom`; bỏ qua với `bar`) · `autoplay` (bool, mặc định true) · `interval` (giây, mặc định 5) · `show_dots` (mặc định true với hero, false với bar) · `class`.

## 5. Hợp đồng DOM
```
<carousel-slider id="{id}" class="carousel carousel--{variant} carousel--controls-{pos}" role="region" aria-roledescription="carousel" aria-label="{label}" data-autoplay data-interval="{ms}" data-label-pause="{t}" data-label-play="{t}">
  {% if count > 1 %}
  <div class="carousel__controls">
    <button type="button" class="carousel__button carousel__prev" aria-controls="{id}-track" aria-label="{t carousel.previous}">icon arrow-left</button>
    [<div class="carousel__dots">{% for %}<button type="button" class="carousel__dot" aria-controls="{id}-track" aria-label="{t carousel.go_to_slide index count}" aria-current="true|false"></button>{% endfor %}</div>]
    [<button type="button" class="carousel__button carousel__pause" aria-label="{t carousel.pause}">icon pause + icon play</button>]   (chỉ khi autoplay)
    <button type="button" class="carousel__button carousel__next" aria-controls="{id}-track" aria-label="{t carousel.next}">icon arrow-right</button>
  </div>
  {% endif %}
  <div class="carousel__track" id="{id}-track" aria-live="off|polite">{slides}</div>
</carousel-slider>
```
Slide (nơi gọi): `<div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="{t carousel.slide_label index count}" data-block-id="{block.id}" {{ block.shopify_attributes }}>…</div>`. Điều khiển đặt TRƯỚC track (nút tạm dừng đến sớm trong thứ tự Tab — APG). Khóa: `carousel.previous`, `carousel.next`, `carousel.pause`, `carousel.play`, `carousel.go_to_slide` (`{{ index }}`, `{{ count }}`), `carousel.slide_label`.

## 6. Hợp đồng CSS
| Nhóm quy tắc | Tầng | Nhà |
|---|---|---|
| Track scroll-snap ngang/dọc, slide 100% khung, ẩn thanh cuộn, điều khiển 3 vị trí, biến thể bar/hero, nút tròn, chấm, xoay mũi tên dọc, forced-colors, < 48em về bottom | 3 | `{% stylesheet %}` snippet |
| Dọc chỉ khi `carousel-slider:defined` | 3 | snippet |
| Ẩn icon play/pause theo trạng thái (`[data-paused]`) | 3 | snippet (JS chỉ đổi thuộc tính) |
| Chiều cao/aspect của hero, màu nền bar | 4/5 của PRD-03/11 | section nơi gọi |
Nút tròn: dùng lại giá trị nút đóng overlay-dialog (2.25rem, `--stf-scheme-bg-secondary`, icon `currentColor`) — tách thành class chung là việc sau (không trong PRD này; ghi nợ nếu lặp > 2 nơi). Không `{% style %}`. Không lặp reset base.css.

## 7. Hợp đồng JS (`<carousel-slider>`)
- `connectedCallback`: tìm track/slide/nút; `IntersectionObserver` (root = track, threshold 0.6) → slide hiện tại → `aria-current` chấm; autoplay nếu `data-autoplay`, không reduced-motion, không `Shopify.designMode`; nghe pointerenter/leave, focusin/out, `visibilitychange`, IntersectionObserver trên chính element (ngoài viewport → dừng); editor: `shopify:block:select/deselect` (lọc theo `data-block-id` trong element), `shopify:section:select` → dừng.
- Chuyển: `track.scrollTo({left|top: slide.offsetLeft|offsetTop, behavior})` — chỉ đọc offset KHI chuyển (không trong vòng lặp); trục theo computed `scroll-snap-type` đọc MỘT lần khi connect và khi `matchMedia('(min-width:48em)')` đổi.
- Phím: ← → / ↑ ↓ trên element khi focus bên trong (không chặn phím trong input).
- Nút tạm dừng: đổi `data-paused`, `aria-label` (từ `data-label-*`), `aria-live` track.
- `disconnectedCallback`: `AbortController.abort()`, `clearTimeout`, `observer.disconnect()`.
- Không custom event công khai (không cần ở PRD này).

## 8. Ảnh/asset: carousel không chứa ảnh; ảnh slide và quyết định LCP (`first_slide_lcp`) thuộc PRD-11. Icon có sẵn.
## 9. Ngân sách: JS ≤ 1,8 KB gzip (tổng theme sau PRD-02 ≈ 2,4/16 KB) · CSS ≤ 1,8 KB min · DOM điều khiển ≤ 6 + 1/chấm · request +1 module (chỉ trang có carousel) · CLS 0.
## 10. Phạm vi ảnh hưởng: snippet + asset mới; `locales/en.default.json` +6 khóa; chưa có nơi gọi thật (PRD-03, PRD-11). Không chạm layout.
## 11. Kiểm thử: `?view=qa-carousel` (preview qua `tools/qa/preview.cjs`); 3 engine; 1440/768/375; end/start/bottom × bar/hero; 1 slide; reduced-motion; forced-colors; Section Rendering mô phỏng; editor thật ở PRD-03.
## 12. Rủi ro: `overflow-y: hidden` + focus vào link trong slide ẩn → trình duyệt tự cuộn track (chấp nhận, IntersectionObserver cập nhật chấm); smooth scroll dọc trên Safari cũ; `:defined` chưa có với module lỗi → vẫn ngang (an toàn).
