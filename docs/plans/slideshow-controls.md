# Kế hoạch đã chốt: slideshow-controls (PRD-11c)

Nguồn hình: `Desktop/Sources/carousel__controls_style.png` (79×237, ảnh thu nhỏ ~0,78 so với nút 36px). Không có node Figma; kế hoạch này thay spec.

## 0. Biên bản chốt
- 2026-12-17, người dùng "Chốt" phương án điều khiển slideshow desktop, kèm ba mặc định: (1) có thanh tiến độ (đổi quyết định PRD-11 ngày 2026-12-04 "không thanh tiến độ"); (2) bỏ nền tối sau mũi tên và dot, thay bằng viền bóng tối mảnh; (3) giữ bước 24px giữa các dot (vùng chạm WCAG 2.5.8), chấp nhận cột thưa hơn hình.
- 2026-12-17, người dùng chỉnh: "Dot của ảnh đang xem thì thanh dài trắng mờ và trắng sáng cả thanh". Lead hiểu: nền thanh trắng mờ, phần trắng sáng chạy đầy đến HẾT thanh lúc chuyển ảnh; khi dừng (Pause, autoplay tắt, giảm chuyển động) cả thanh trắng sáng. Đã nói lại cách hiểu này với người dùng.
- 2026-12-17, người dùng: "Vị trí của carousel__controls trong phần setting bỏ vị trí bên trái đi. Chỉ để bên phải hoặc bottom" → setting Controls position của slideshow còn `end` (mặc định) và `bottom`; giá trị `start` đã lưu thì rơi về `end`. Gỡ khóa locale của option `start` và sửa `info` nếu còn nhắc bên trái. Snippet carousel cũng gỡ `start` nếu không còn nơi gọi nào ngoài fixture (tránh CSS chết).
- 2026-12-17, lead (sau đo T03, báo người dùng): khi có thanh tiến độ và ≥ 48em, focus chỉ dừng autoplay nếu là focus bàn phím (`:focus-visible`). Trước đó bấm Next bằng chuột rồi rời chuột thì nút còn focus, thanh đứng ở 0 đến khi bấm chỗ khác, trái lời đã nói với người dùng "rời chuột thì chạy tiếp". Được: thanh chạy tiếp. Mất: sau khi bấm chuột, slideshow tự chạy dù nút còn focus; vẫn có nút Pause (WCAG 2.2.2).
- Phạm vi: chỉ slideshow, chỉ ≥ 48em. Mobile, trang sản phẩm, quick view, announcement bar giữ nguyên.
- Nguyên tắc người dùng: hiệu ứng bằng CSS; JS chỉ ghi trạng thái.

## 1. Giao diện (≥ 48em)
| Phần | Nghỉ | Hover | 
|---|---|---|
| Prev/Next | glyph trắng, không đĩa nền, bóng tối mảnh quanh glyph | đĩa trắng, glyph xám đậm (≥ 4,5:1 trên trắng), không bóng |
| Pause/Play | đĩa đen 50%, glyph trắng (3,95:1 trên nền trắng) | đĩa trắng, glyph xám đậm |
| Dot nghỉ | chấm 4px trắng mờ + viền bóng tối | không đổi |
| Dot hiện tại | thanh dài ~56px × 4px: nền trắng mờ, lớp trắng sáng đầy dần | không đổi |
Nút giữ 36px. Đổi màu hover dùng `transition` ngắn, chỉ trong `@media (hover: hover)`. Focus-visible giữ vòng hai lớp hiện có, nhìn rõ trên ảnh sáng và tối. forced-colors: nút và dot vẫn thấy, dot hiện tại phân biệt được.

## 2. Chuyển động của dot (CSS)
- Chiều dài cột không đổi. Dot hiện tại giãn từ đầu của nó; các dot đứng SAU dot hiện tại dời bằng `translate` đúng bằng (dài − 4px). Selector: `[aria-current='true'] ~ .carousel__dot`.
- Giãn/co bằng `clip-path: inset(… round …)` trên pseudo-element có kích thước cố định; KHÔNG animate width/height/inline-size. Mọi phần dùng CHUNG thời lượng và easing của ảnh trượt (`calc(2 * var(--stf-duration-base))`, `--stf-ease-out`), nhờ đó khe giữa hai dot kề nhau không đổi trong suốt hiệu ứng.
- Trục: dọc (`end`) và ngang (`bottom`); ngang phải đúng cả RTL.
- Vì clip-path cắt box-shadow, bóng tối đặt bằng `filter: drop-shadow` ở phần tử cha.
- Lớp trắng sáng: pseudo-element thứ hai, animation `scale` tuyến tính 0 → 1 dọc trục, thời lượng = interval. Mặc định (không animation) là đầy 100%.
- Giảm chuyển động: đổi trạng thái ngay; autoplay vốn đã dừng nên thanh trắng sáng đầy.

## 3. Hợp đồng DOM/JS
- `snippets/carousel.liquid`: tham số mới `controls_style` = `default` (mặc định) | `minimal`. `minimal` và có controls → class `carousel--controls-minimal`; có thêm autoplay → `data-progress` trên gốc. Thời lượng truyền cho CSS bằng custom property `--stf-carousel-interval` (JS đặt từ `data-interval`). Nơi gọi không truyền tham số thì HTML KHÔNG đổi một byte.
- `assets/carousel-slider.js`, chỉ khi có `data-progress`:
  - gắn/gỡ `data-running` trên gốc theo `isRunning`; CSS dùng nó cho `animation-play-state`. `data-paused` (người dùng dừng, giảm chuyển động, editor) → không animation, thanh đầy.
  - Dừng tạm (hover, focus, ngoài màn hình, tab ẩn) giữ thời gian CÒN LẠI và chạy tiếp từ đó, để thanh và bộ đếm khớp nhau. Đổi slide hoặc bấm Play → đếm lại từ đầu, thanh lại từ 0.
  - Không có `data-progress`: hành vi hẹn giờ như cũ.
- JS không đặt thời lượng hiệu ứng, không `requestAnimationFrame`/`element.animate()`.

## 4. File và trách nhiệm (mục 6b, §0.5)
| File | Trách nhiệm | Sửa |
|---|---|---|
| `snippets/carousel.liquid` | khung carousel + toàn bộ CSS của biến thể `minimal` (tầng 3) | tham số, class, CSS, LiquidDoc, ghi chú CSS |
| `assets/carousel-slider.js` | trạng thái chạy/dừng, thời gian còn lại | như mục 3 |
| `sections/slideshow.liquid` | truyền `controls_style: 'minimal'`; setting còn 2 vị trí | 1 dòng + schema |
| `locales/en.default.schema.json` | chuỗi schema | gỡ option `start`; nhãn `end` đổi từ "End (vertical)" thành "Right" (giá trị vẫn là `end`) |
Không setting mới, không chuỗi mới, không token mới (thiếu token thì ghi `docs/foundation-requests.md`, dùng `color-mix` từ token có sẵn). Không đặt luật `minimal` trong slideshow.liquid.

## 5. AC của block
- AC-1 (N) Nghỉ và hover của ba nút đúng bảng mục 1 ở 768/1440, hai vị trí `end`/`bottom`.
- AC-2 (N) Trong lúc chuyển slide (tiến, lùi, nhảy cách, cuối về đầu), khe nhìn thấy giữa các dot kề nhau lệch ≤ 1px so với lúc nghỉ ở mọi mẫu đo; cột dot không đổi kích thước.
- AC-3 (N) Lớp sáng đầy hết thanh lúc chuyển slide (lệch ≤ 150 ms); hover/focus thì đứng yên và chạy tiếp; Pause thì cả thanh sáng.
- AC-4 (P) Không animate thuộc tính layout; CLS do điều khiển = 0; Lighthouse trang chủ phần theme ≥ 91 mobile và desktop.
- AC-5 (A) Axe 0 vi phạm (gồm target-size); glyph và dot nhìn được trên nền trắng và đen (bóng tối ≥ 3:1 với glyph trắng); hover glyph ≥ 4,5:1; bàn phím, focus, forced-colors, giảm chuyển động đạt; Lighthouse A11y 100.
- AC-6 (R) Dưới 48em và ở mọi nơi gọi khác (product, quick view, announcement bar, qa-carousel): HTML, computed style và nhịp autoplay như trước.

## 6. Ngân sách và ảnh hưởng
CSS thêm ước tính ≤ 2,5 KB min (chốt sau lần đo đầu). JS không trần, ghi nhận byte. File chung: đối chiếu `docs/impact-map.md` dòng carousel. Đường: ĐẦY ĐỦ (có JS, sửa file dùng chung).
