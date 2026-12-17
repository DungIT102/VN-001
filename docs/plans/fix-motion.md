# Kế hoạch: fix-motion (FIX-23, FIX-24, FIX-25)

## 0. Biên bản chốt
- 2026-12-17, góp ý test tay của người dùng (nguyên văn): "Ở phần Slideshow: Bỏ Load first image with high priority vì cái này là cái dĩ nhiên dev phải làm để tối ưu không được cho merchant quyết định. Phần setting Transparent header khi bật on tức là header không được scroll thì transparent header là đúng nhưng khi scroll thì phải không còn hiệu ứng transparent nữa. Khi scroll lên tới vị trí của header thì hiệu ứng transparent header lại được bất. Ngoài ra, các hiệu ứng di chuyển của các announcement bar con và image của slideshow hay hiệu ứng di chuyển của header khi scroll và khi chuyển cần chỉnh lại cho mượt mà hơn".
- 2026-12-17, người dùng "ok" đề xuất của lead: phương án A (trượt liền mạch); bỏ setting ưu tiên ảnh ở CẢ slideshow và banner collection, kèm sửa quy ước `CLAUDE.md` §7; ba mặc định: (1) thư viện ảnh sản phẩm giữ cách chuyển hiện tại; (2) "giảm chuyển động" thì slide đổi ngay; (3) thứ tự FIX-23 → FIX-24 → FIX-25.
- 2026-12-17, người dùng (sau khi chốt, nguyên văn): "Chuyển động nào có thể dùng transition trong css thì dùng nhé. Không được mới dùng js nha". Hệ quả: mọi hiệu ứng khai trong CSS (transition; @keyframes khi cần điểm xuất phát); JS chỉ ghi trạng thái (`data-*`, biến CSS) và chọn slide. FIX-25 bỏ `element.animate()`.
- 2026-12-17, người dùng: "Các hạn mức js thì bỏ mức trần đi. các yêu cầu ay11 là 100 và perf > 90". Byte JS chỉ đo và ghi.
- Loại: B mờ dần (chữ hai thông báo chồng nhau, không khớp vuốt); C chỉ sửa lúc quay về đầu (tốc độ vẫn do trình duyệt quyết).
- Đã nói với người dùng: ngưỡng ẩn/hiện header khoảng 8 px; nền và màu chữ chuyển 0,3 s; slide 0,6 s ở mọi máy; mất: thêm ít JS.
- Lead (kỹ thuật): vị trí 2–3 tải `eager` thường, không `lazy` như đã nói với người dùng, theo tài liệu Shopify "use-section-index" (ảnh ở vị trí 2–3 vẫn có thể là LCP). Báo người dùng ở nghiệm thu.

## 1. Hiện trạng (đo 2026-12-17, `tools/qa/motion-trace.cjs`, Chromium, trang chủ)
- Header: `data-transparent` giữ đến hết slideshow (IntersectionObserver trên section đầu); y = 700 nền vẫn `rgba(0,0,0,0)`.
- Cuộn rung ±2 px × 10: `data-hidden` đổi 10 lần.
- Slide cuối → đầu: tua ngược 2 slide, 703 ms (slideshow 1440), 838 ms (thanh thông báo 1440). Một bước: ~500–580 ms ở 1440, ~280–320 ms ở 375.

## 2. FIX-23: ảnh ưu tiên tự động (thay setting `image_priority`)
Quy tắc chung, theo tài liệu Shopify:
| `section.index` | Ảnh slide 1 / ảnh banner |
|---|---|
| 1 | `eager` + `fetchpriority="high"` |
| 2, 3, hoặc `nil` (editor, section tĩnh, Section Rendering API) | `eager`, không `fetchpriority` |
| > 3 | `lazy` |
Viết phép so sánh dạng `section.index > 3` → lazy, còn lại eager (so với `nil` luôn sai). Slide 2 trở đi: luôn `lazy` như cũ. Thẻ `loading` luôn tường minh.

File: `sections/slideshow.liquid`, `sections/collection-banner.liquid` (schema, logic), `blocks/_slide-image.liquid`, `blocks/_slide-video.liquid`, `snippets/slide-frame.liquid` (tham số), `locales/en.default.schema.json` (xóa 2 nhóm khóa).
Giá trị `image_priority` còn lưu trong JSON template của người dùng: KHÔNG sửa JSON; kiểm theme dev vẫn 200.
AC:
- 23-N1: setting không còn ở schema hai section, không còn khóa locale thừa; grep `image_priority` trong `sections blocks snippets locales` = 0.
- 23-P1: HTML thô `/`: đúng 1 ảnh `fetchpriority="high"`, thuộc slide 1, `eager`; slide 2+ `lazy`. `/collections/all`: ảnh banner (khi có) `eager` + `high`. Section ở vị trí > 3: 0 `high`, slide 1 `lazy`. Vị trí 2: `eager`, 0 `high`.
- 23-P2: LCP trang chủ không xấu đi: ảnh LCP vẫn là slide 1, không bị `lazy`.
- 23-R1: `/`, `/collections/all` và fixture slideshow 200 với JSON còn giá trị cũ; theme check 0 error; không file ngoài danh sách.

## 3. FIX-24: header trong suốt chỉ ở vị trí gốc, chuyển mượt
- **Nguồn trạng thái duy nhất: `data-stuck`** (đã có từ FIX-22: header dính và đã cuộn qua vị trí gốc). CSS trong suốt áp khi có section đầu đánh dấu và KHÔNG `data-stuck`. Bỏ IntersectionObserver, `data-transparent`, `data-solid` nếu không còn nơi dùng.
- `sticky` tắt: header cuộn đi cùng trang nên luôn trong suốt, đúng ý.
- Bóng FIX-22: khi đã có nền và dính thì có bóng, kể cả trên slideshow.
- Toàn bộ chuyển động header là CSS `transition`; JS chỉ ghi `data-stuck`, `data-hidden`. Nền, màu chữ/icon và bóng chuyển trong `--stf-duration-base` + `--stf-ease-out`, chỉ khi `prefers-reduced-motion: no-preference`. Không animate thuộc tính layout. Logo trong suốt đổi ảnh tức thì là chấp nhận được.
- Ẩn/hiện: chỉ đổi hướng khi đã đi ≥ 8 px theo hướng mới (hằng có tên). Về vị trí gốc luôn hiện. Giữ: không ẩn khi focus trong header; đọc layout trước, ghi sau, một rAF mỗi khung.
- Dùng lại `--stf-sh-height`; CLS 0 vì hộp không đổi.
File: `assets/site-header.js`, `sections/site-header.liquid` (`{% stylesheet %}` + ghi chú).
AC:
- 24-N1: trang chủ, transparent bật, 1440 và 375: y = 0 và mọi y < vị trí gốc → nền trong suốt; y qua vị trí gốc → nền đặc theo scheme, chữ theo scheme; cuộn ngược về → trong suốt lại. Đúng cả khi tải lại trang ở giữa trang và khi không có thanh thông báo.
- 24-N2: rung ±2 px × 10 → 0 lần đổi `data-hidden`; cuộn xuống 100 px → ẩn; cuộn lên 20 px → hiện.
- 24-N3: hồi quy: trang không có section đánh dấu vẫn nền đặc; sticky tắt; `hide_on_scroll` tắt; editor nạp lại section (mô phỏng); bóng FIX-22.
- 24-P1: byte JS ghi nhận (hiện 806 B gz); CSS section ≤ 3.700 B min (hiện 3.371, ước tính, chốt sau lần đo đầu); CLS 0; không thêm long task khi cuộn.
- 24-A1: chữ/icon ≥ 4,5:1 (icon ≥ 3:1) ở trạng thái nền đặc, đo sau khi hết chuyển; axe 0 ở cả hai trạng thái; reduced-motion không chuyển dần; forced-colors dùng được; focus khi header đang ẩn vẫn hiện header.

## 4. FIX-25: trượt liền mạch cho slideshow và thanh thông báo
Cách làm (lead đã thử bằng script chèn tạm, Chromium + Firefox 1440/375, WebKit 1440: lệch 0 px, hở 0 px, không giật lùi, dừng đúng chỗ; WebKit 375 chưa thử được):
1. Tạm tắt `scroll-snap` và scroll anchoring (`overflow-anchor: none`) của track bằng `data-sliding` + CSS. Bắt buộc cả hai: còn snap thì trình duyệt kéo track giữa hiệu ứng; còn anchoring thì Firefox trôi tới 900 px ở slideshow dọc (đo 2026-12-17).
2. `scrollTo` tức thì tới slide đích.
3. Hiệu ứng do CSS chạy: JS đặt `data-slide-move` và hai biến `--stf-carousel-move-from/-to` lên hai slide (đi và đến); `@keyframes` trong `snippets/carousel.liquid` di chuyển `translate`, 600 ms, `var(--stf-ease-out)`. Không dùng `transition` thuần vì sau khi nhảy scroll cần điểm xuất phát khác 0 (phải ép trình duyệt tính lại bố cục); `@keyframes` không cần. KHÔNG dùng `element.animate()`, `requestAnimationFrame` hay bộ đếm để chạy hiệu ứng. Hướng: "tiếp" luôn tiến, kể cả cuối → đầu; "trước" ngược lại; chấm: theo thứ tự.
4. `animationend`/`animationcancel`: JS gỡ `data-sliding`, `data-slide-move` và hai biến, CSS tự bật lại `scroll-snap`.
- Chỉ bật khi nơi gọi yêu cầu (tham số mới của `snippets/carousel.liquid` in ra một `data-*`): slideshow và announcement-bar. Gallery sản phẩm, quick-view không đổi.
- Bấm nhanh khi đang chạy: kết thúc hiệu ứng cũ rồi chạy bước mới, không nhảy loạn. Khách chạm/vuốt/lăn khi đang chạy: hủy hiệu ứng, cho khách điều khiển.
- `prefers-reduced-motion`: đổi ngay. Vuốt tay, autoplay, Pause, `aria-live`, slide-video, RTL giữ nguyên hành vi.
- Không thêm phần tử DOM, không nhân bản slide, không style inline ngoài biến CSS điểm đầu/điểm cuối.
File: `assets/carousel-slider.js`, `snippets/carousel.liquid`, `sections/slideshow.liquid`, `sections/announcement-bar.liquid` (chỉ tham số gọi).
AC:
- 25-N1: 1440 và 375, slideshow và thanh thông báo: mỗi bước (gồm cuối → đầu và đầu → cuối) đi đúng 1 slide, đúng hướng; 600 ± 60 ms; trong lúc chạy `scrollTop/Left` không trôi, không hở giữa hai slide, không giật lùi; kết thúc đúng slide. Chromium + Firefox; WebKit 1440.
- 25-N2: bấm "tiếp" 3 lần trong 500 ms → dừng ở slide +3, chấm đúng; vuốt/lăn giữa hiệu ứng → không kẹt, scroll-snap bật lại; Pause, autoplay, dừng khi hover/focus, phím mũi tên, chấm, editor `shopify:block:select` như trước.
- 25-N3: hồi quy gallery sản phẩm, lightbox và quick-view: cách chuyển không đổi; slide-video phát đúng slide đang hiện.
- 25-P1: byte `carousel-slider.js` ghi nhận (hiện 2.050 B gz); chỉ animate `transform`; CLS 0; 0 request thêm.
- 25-A1: reduced-motion đổi ngay; Tab không dừng ở slide ngoài khung trong lúc chạy theo cách khác trước; axe 0; thông báo slide như trước.

## 5. Module và trách nhiệm (§0.5)
- `site-header.js`: chỉ ghi cờ trạng thái; giao diện do CSS. Bớt một nguồn trạng thái.
- `carousel-slider.js`: sở hữu chuyển động; nơi gọi chỉ bật qua tham số snippet. Không tách file mới (thêm request).
- Ảnh ưu tiên: section tính mức ưu tiên, `slide-frame` chỉ nhận tham số.

## 6. Phạm vi ảnh hưởng
Header: mọi trang. Carousel: trang chủ, thanh thông báo (mọi trang), sản phẩm, quick-view (hồi quy). Sau cụm này: đo lại Lighthouse ở mốc template.
KHÔNG sửa: `base.css`, `overlay-dialog`, JSON theme của người dùng.
