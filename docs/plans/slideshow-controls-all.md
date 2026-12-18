# Kế hoạch đã chốt: slideshow-controls-all (PRD-11d)

Nối tiếp PRD-11c (`docs/plans/slideshow-controls.md`, đọc trước: giao diện, chuyển động dot, hợp đồng JS giữ nguyên). Không có Figma mới; kế hoạch này thay spec.

## 0. Biên bản chốt
- 2026-12-18, người dùng "ok": kiểu điều khiển minimal và setting Controls position (Right / Bottom) áp dụng cho CẢ mobile, không chỉ ≥ 48em. Mobile không có hover: chỉ trạng thái nghỉ và focus.
- 2026-12-18, người dùng chốt ba câu chi tiết:
  1. **Right trên mobile = như desktop (phương án B có chỉnh):** ảnh trượt DỌC, nhưng khách KHÔNG vuốt được (không vuốt dọc, không vuốt ngang); chỉ chuyển slide bằng `carousel__controls` (Prev/Next, dot, Pause). **Bottom trên mobile:** ảnh trượt ngang và khách vuốt ngang được như hiện tại. Được: Right giống nhau ở mọi màn hình; vuốt dọc trên slideshow vẫn cuộn trang (track không nhận cuộn của người dùng). Mất: ở Right, khách mobile không vuốt được ảnh, phải bấm nút (WCAG 2.5.1 vẫn đạt vì thao tác một điểm chạm có sẵn).
  2. **Thanh tiến độ chạy trên mobile như desktop (A):** sửa `assets/carousel-slider.js` bỏ điều kiện 48em của chế độ tiến độ. Được: đúng ý "áp dụng cả mobile". Mất: sửa file JS dùng chung, phải kiểm hồi quy gallery, quick view, thanh thông báo (chúng không có `data-progress` nên không được đổi hành vi).
  3. **Lề cột Right trên mobile 16px (desktop giữ 32px)**; chữ và CTA của slide không nằm dưới điều khiển ở 320/375 (đo; chồng thì slideshow chừa lề bằng biến CSS, không thêm setting).
- 2026-12-18 (G2a), người dùng "ok": lề chữ slide khi Right ở < 48em = chỉ nới bên PHẢI (inline-end) lên `--stf-space-64`, bên trái giữ `--stf-space-24`; Bottom giữ 24px hai bên. Thêm một biến lề inline-end trong `snippets/slide-frame.liquid` (file thêm vào phạm vi), slideshow đặt biến này. Được: chữ 232/287 px ở 320/375 thay vì 192/247. Mất: chữ căn giữa lệch trái ~20px ở Right mobile.
- 2026-12-18 (G2a), lead: luật cột dọc `.carousel--controls-end` áp MỌI viewport cho mọi nơi gọi `end` (production chỉ slideshow dùng `end`; quick view/gallery dùng bottom/sides), không khai lặp riêng cho minimal (§0.5 luật 4, ~−250 B). Chỉ fixture `qa-car-hero-end` đổi ở < 48em; AC-7 không tính fixture đó ở < 48em.
- 2026-12-18 (T02, sau lần đo đầu +241 B), người dùng "ok": trần CSS tăng ≤ 220 B min so với Bước 0 (12312), sau khi gộp 2 `@media (min-width: 48em)` liền kề. Lỗi có sẵn `p */` ở `snippets/slide-frame.liquid` (từ c5e3538, mất `--stf-parent-align`) sửa ở block FIX-30 riêng ngay sau PRD-11d, không trong block này.
- 2026-12-18 (T02-N3 vòng 1), người dùng "A": Bottom + `adapt` ở < 48em, nội dung cao hơn khung 3/4 (tiêu đề 80, phụ đề 120, 2 nút) tràn xuống hàng điều khiển → ngoại lệ của AC-4 (có sẵn trước block: hàng Bottom mobile cùng chỗ; thêm lề dưới không cứu được vì nội dung cao hơn khung). Việc "khung adapt mobile giãn theo nội dung" vào `docs/refactor-backlog.md`, ưu tiên cao (rủi ro chữ bị cắt). Mất: chữ rất dài + adapt + mobile + Bottom vẫn bị nút đè như trước.
- `info` của Controls position đổi từ "On small screens the controls are always at the bottom." thành "Applies on all screen sizes."
- Nguyên tắc người dùng: hiệu ứng bằng CSS (`transition` / `@keyframes` như PRD-11c); JS chỉ ghi trạng thái.

## 1. Giao diện theo viewport
| Viewport | Right (`end`) | Bottom |
|---|---|---|
| ≥ 48em | như PRD-11c (không đổi) | như PRD-11c (không đổi) |
| < 48em | cột dọc bên phải, lề `--stf-space-16`, căn giữa theo chiều cao khung; glyph Prev/Next xoay 90°; dot dọc, thanh dài dọc; track trượt dọc, `overflow: hidden` (không cuộn bởi người dùng) | hàng ngang ở đáy như hiện tại nhưng kiểu minimal (không nền viên thuốc, thanh dot dài ngang); track ngang, vuốt được |
Nút giữ 36px, dot giữ ô 24px (vùng chạm 2.5.8). Hover chỉ trong `@media (hover: hover)` như cũ. Focus-visible, forced-colors, giảm chuyển động như PRD-11c ở mọi viewport.

## 2. Cách làm (CSS trước)
- Luật `.carousel--controls-minimal …` hiện nằm trong `@media (min-width: 48em)`: đưa ra khỏi media (áp mọi viewport). Luật minimal của hover giữ `(hover: hover)`, bỏ điều kiện 48em.
- Luật `.carousel--controls-end` (cột dọc, xoay glyph, dot dọc, track dọc `overflow: hidden` + `scroll-snap-type: y`) hiện chỉ ≥ 48em: áp mọi viewport CHO SLIDESHOW (có `carousel--controls-minimal`, hoặc nơi gọi `end` duy nhất là slideshow: task-planner xác nhận bằng grep nơi gọi). Quick view, gallery, thanh thông báo không được đổi.
- Lề cột: `inset-inline-end` = `--stf-space-16` dưới 48em, `--stf-space-32` từ 48em.
- Track dọc cần chiều cao xác định: `adapt` mobile 3/4 và `fit_screen` 100svh đã có; kiểm `image_size` còn lại.
- Không JS cho hiệu ứng; không thêm token (thiếu thì `docs/foundation-requests.md`).

## 3. Hợp đồng DOM/JS
- HTML không đổi (class/`data-*` của PRD-11c giữ nguyên). Nơi gọi khác của `carousel.liquid`: HTML không đổi một byte.
- `assets/carousel-slider.js`: `isProgress` = có `data-progress` (bỏ `this.wide.matches`). Quy tắc focus của PRD-11c (chỉ `:focus-visible` dừng autoplay khi có thanh tiến độ) áp mọi viewport. Trục vẫn đọc từ `scroll-snap-type` đã tính (CSS quyết), đọc lại khi qua 48em. Không có `data-progress`: hành vi hẹn giờ như cũ ở mọi viewport.
- Không `requestAnimationFrame`, `element.animate()`, không đặt thời lượng hiệu ứng trong JS.

## 4. File và trách nhiệm (§0.5)
| File | Trách nhiệm | Sửa |
|---|---|---|
| `snippets/carousel.liquid` | khung carousel + CSS biến thể minimal và cột end (tầng 3) | CSS, ghi chú CSS trong `{% comment %}`, LiquidDoc nếu mô tả đổi |
| `assets/carousel-slider.js` | trạng thái chạy/dừng, thời gian còn lại | `isProgress` + chú thích đầu file |
| `sections/slideshow.liquid` | truyền tham số, đặt biến lề inline-end cho Right ở < 48em | biến CSS, ghi chú CSS |
| `snippets/slide-frame.liquid` | khung slide | thêm biến lề inline-end (mặc định = `--stf-slide-px`, HTML không đổi) |
| `locales/en.default.schema.json` | chuỗi schema | `info` của `controls_position` |
Không setting mới, không chuỗi mới (chỉ sửa `info`), không token mới.

## 5. AC của block
- AC-1 (N) Ở 320/375/768/1440 × Right/Bottom: điều khiển đúng bảng mục 1 (vị trí, lề 16/32px, kiểu minimal, cột dọc ở Right).
- AC-2 (N) Mobile Right: chạm vuốt dọc và ngang trên ảnh KHÔNG đổi slide và vuốt dọc cuộn trang; Prev/Next/dot đổi slide dọc. Mobile Bottom: vuốt ngang đổi slide như trước.
- AC-3 (N) Thanh tiến độ ở < 48em chạy và đầy hết lúc chuyển slide (lệch ≤ 150 ms), dừng khi focus bàn phím, đầy khi Pause; khe dot lệch ≤ 1px trong lúc chuyển (như AC-2/3 PRD-11c).
- AC-4 (N) Chữ và CTA của slide không chồng điều khiển ở 320/375 × Right/Bottom (hình chữ nhật giao nhau = 0).
- AC-5 (P) Không animate thuộc tính layout; CLS do điều khiển = 0 mobile và desktop; Lighthouse trang chủ phần theme ≥ 91 mobile và desktop.
- AC-6 (A) Axe 0 vi phạm (gồm target-size) ở 320/375/1440; reflow 320 không cuộn ngang; bàn phím, focus, forced-colors, giảm chuyển động đạt ở mobile; Lighthouse A11y 100.
- AC-7 (R) Quick view, gallery sản phẩm, thanh thông báo, qa-carousel: HTML, computed style và nhịp autoplay như trước ở 375 và 1440; desktop slideshow như PRD-11c.

## 6. Ngân sách và ảnh hưởng
CSS: dời luật ra khỏi media, mục tiêu tăng ≤ 300 B min (chốt sau lần đo đầu). JS không trần, ghi nhận byte (dự kiến giảm vài byte). File chung: `docs/impact-map.md` dòng `snippets/carousel.liquid` và `assets/carousel-slider.js` (FIX-25: chạy `carousel-glide.cjs`, `product-media-follow.cjs`). Script có sẵn: `slideshow-controls-*.cjs` (PRD-11c). Đường: ĐẦY ĐỦ (JS, file dùng chung).
