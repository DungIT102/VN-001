# Block Spec: carousel (PRD-02)

Nguồn: ảnh PNG và file mẫu trong `Sources/` (KHÔNG dùng Figma). Số đo đọc từ ảnh có scale, chỉ là ƯỚC LƯỢNG (quy ra rem gần nhất, 1rem = 16px). Màu đọc bằng mắt (không có công cụ lấy mẫu điểm ảnh trong môi trường): hex là xấp xỉ, cần designer xác nhận.

## 1. Tổng quan
- Thành phần nền dùng chung cho: thanh Announcement bar (PRD-03) và Slideshow trang chủ (PRD-11). Chưa có Figma node.
- Ảnh tham chiếu: `Sources/Announcement bar-01.png`, `Announcement bar-02.png`, `Announcement bar-04.png` (setting mỗi announcement), `Sources/slideshow_02.png`. Bỏ qua khung theme editor bên trái trong ảnh.
- `Sources/slideshow-01.liquid`: MẪU CŨ có nhiều vi phạm quy ước, KHÔNG phải yêu cầu; chỉ trích hành vi (mục 5/6).
- Thiếu so với đầu vào chuẩn: không có frame mobile, không có trạng thái hover/focus/disabled, không có ảnh hưởng của slideshow_01 (chỉ có `_02`). `Announcement bar-03.png` tồn tại nhưng không nằm trong phạm vi yêu cầu, chưa đọc.

## 2. Biến thể và cấu trúc vùng
### V1. Announcement, một dòng (bar-01)
- Một thanh ngang tràn rộng, chiều cao ước lượng ~2.25-2.5rem. Nền nâu (~#7A5C44, ước lượng). Một dòng căn giữa: heading in hoa, đậm, chữ nhỏ có letter-spacing rộng ("HASSLE-FREE RETURNS") + text thường ("30-day postage paid returns"), chữ trắng ~0.6875-0.75rem. Không thấy điều khiển (chỉ 1 announcement trong ảnh).
- Cả dòng có thể là liên kết (setting Link, bar-04); trong ảnh không thấy dấu hiệu liên kết (gạch chân/icon).
### V2. Announcement, có điều khiển (bar-02)
Từ trái sang phải, một hàng ~2.5rem cao, nền tối (~#33201F, ước lượng), chữ trắng ~0.875rem:
1. Mũi tên trái (nằm cách mép trái ~13.7% chiều rộng, tức là không sát mép; vị trí tuyệt đối ở 1904px: x≈262).
2. Nội dung giữa: "Student sale 20%" (một chuỗi, không thấy heading in hoa ở bar này) + chevron xuống ngay bên phải; chevron mở modal xem tất cả announcement (theo mô tả của lead; ảnh không cho thấy modal).
3. Mũi tên phải (x≈1636 của 1904, tức ~86%; đối xứng với mũi tên trái quanh tâm nội dung).
4. Nút pause (hai vạch đứng) ở góc phải, sát mép (x≈1886), không nền riêng nhìn thấy, icon ~0.75rem.
- Không rõ khi nào bar-01 (không điều khiển) và bar-02 (có điều khiển) xuất hiện: có phải theo số lượng announcement (1 so với nhiều)? Xem câu hỏi 1.
### V3. Slideshow, slide toàn khung (slideshow_02)
- Slide ảnh nền tràn rộng ~1909x~995 (tỉ lệ ~1.92:1; có thể là khung 1920 x ~1000). Ảnh có lớp phủ tối nhẹ (nhìn thấy ảnh hơi tối; giá trị độ mờ chưa xác định).
- Nội dung căn giữa theo cả hai trục (hơi dưới tâm): heading in hoa lớn trắng ("MADE FOR OCCASIONS", cap-height ~30px, tức font ước lượng ~2.5rem), mô tả trắng ~0.8125rem ("Discover polished pieces ...", một dòng ~530px), nút chữ in hoa nền trắng chữ tối (~226x48px = ~14rem x 3rem, "SHOP OCCASION DRESSES", góc vuông). Khoảng cách heading-mô tả ~0.75rem, mô tả-nút ~1.5rem (ước lượng).
- Điều khiển dọc ở mép phải, căn giữa theo trục dọc (x≈1876, cách mép phải ~33px = ~2rem). Từ trên xuống: mũi tên lên (icon ~0.75rem, trắng) / cụm chỉ báo dọc / nút pause tròn / mũi tên xuống. Thứ tự đọc thực tế: mũi tên lên, chỉ báo, pause, mũi tên xuống.
  - Chỉ báo: dọc, các chấm nhỏ (~4px, mờ) cho slide chưa hiện và MỘT thanh dài (~4px x ~48px = ~0.25rem x ~3rem, trắng đậm) cho slide hiện tại (giả định, cần xác nhận; có thể là thanh tiến trình).
  - Nút pause: tròn ~32px (~2rem), nền xám tối (~#555 trên ảnh, có vẻ bán trong suốt), icon pause trắng ~0.5-0.75rem.
  - Mũi tên lên/xuống: không có nền, chỉ icon ~0.75rem. Vùng chạm thật không hiển thị.
- Hướng slide chuyển: dọc (theo điều khiển lên/xuống)? ảnh tĩnh không xác nhận. Xem câu hỏi 4.
### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Mẫu cũ dùng `region` + `aria-roledescription="carousel"`, mỗi slide `role="group"` `aria-roledescription="slide"` `aria-label="Slide x of y"`; chấm là `<button>` trong `<ul>`, `aria-current` cho slide hiện tại, live region polite khi không autoplay. Mũi tên/pause/chấm là `<button>`; nội dung announcement có link là `<a>`.
- Heading slideshow: mức heading cần quyết (mẫu cũ cho chọn h1-h3).

## 3. Bố cục và responsive
- Chỉ có frame desktop (~1920). Mobile chưa có: chưa xác định vị trí điều khiển dọc, cỡ chữ, chiều cao slide, bar-02 trên mobile (3 điều khiển + chữ có vừa 320px không?). Câu hỏi 6.
- Chiều rộng: bar và slideshow tràn hết khung (full-bleed), không thấy giới hạn container; chữ announcement căn giữa.
- Slide ảnh: tỉ lệ ảnh/chiều cao khung chưa xác định (mẫu cũ: chiều cao setting 400-800px, mặc định 600 — mẫu cũ, không phải yêu cầu; ảnh thiết kế cao ~995px nên khác).
- Nội dung dài/ngắn: ảnh thể hiện heading 1 dòng, mô tả 1 dòng. Hành vi khi xuống dòng, cắt hay co chưa xác định (câu hỏi 7).
- Mẫu cũ: số slide tối đa 5 (`limit: 5`). Số slide, số announcement tối đa chưa có trong thiết kế (câu hỏi 7).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` và `assets/base.css`. Dải scheme chỉ có hai scheme trong settings_data: scheme-1 (nền #ffffff, chữ #111111) và scheme-2 (nền #111111, chữ #ffffff); ảnh dùng nâu và nâu tối không khớp scheme nào.

| Thuộc tính | Giá trị (ước lượng ảnh) | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền bar V1 | ~#7A5C44 | CHƯA ÁNH XẠ | động theo setting instance | Không khớp scheme-1/2. Có thể là màu tùy chỉnh trong setting hay một scheme khác (Q2) |
| Nền bar V2 | ~#33201F | CHƯA ÁNH XẠ | như trên | tương tự; gần scheme-2 nhưng ấm hơn #111111 |
| Chữ/icon trên bar | #FFFFFF | `--stf-scheme-text` (scheme-2 = #FFFFFF) | động theo scheme | khớp nếu bar dùng scheme tối |
| Chữ/icon trên slide | #FFFFFF | `--stf-scheme-text` (scheme-2) | động theo scheme | trên ảnh phủ tối |
| Nút nền trắng chữ tối | #FFFFFF / ~#111111 | `--stf-scheme-bg` / `--stf-scheme-text` (scheme-1) hoặc style của `snippets/button.liquid` | dùng chung | góc vuông (radius 0?) cần xác nhận so với `--stf-button-radius-factor` |
| Nền nút pause (slideshow) | ~#555 trên ảnh, bán trong suốt | CHƯA ÁNH XẠ (gần `--stf-scheme-bg-secondary` scheme-2 = #202020 nhưng có độ mờ) | tĩnh riêng block | |
| Chỉ báo chấm / thanh | trắng, chấm mờ | CHƯA ÁNH XẠ độ mờ (`--stf-scheme-text` cho màu) | tĩnh riêng block | cỡ 0.25rem, độ dài thanh ~3rem không có token chuẩn |
| Chiều cao bar | ~2.25-2.5rem | `--stf-size-36` (2.25rem) / `--stf-size-40` (2.5rem) | tĩnh riêng block | chưa chốt giá trị đúng |
| Nút pause tròn | ~2rem | `--stf-size-32` (2rem); bo `--stf-radius-full` | tĩnh riêng block | |
| Nút slide (CTA) cao | ~3rem | `--stf-bh-lg` (48px) | dùng chung (button) | |
| Icon mũi tên | ~0.75rem | `--stf-icon-size` (mặc định `--stf-size-20`) | | icon.liquid mặc định 1.25rem; 0.75rem cần ghi đè (Q5) |
| Nút đóng overlay-dialog (tham khảo tái dùng) | 2.25rem, nền `--stf-scheme-bg-secondary` | `--stf-size-36` | | sự thật có sẵn, chưa chắc áp dụng |
| Focus ring | không có trong ảnh | `:focus-visible` toàn cục base.css: `--stf-border-bold` (2px) solid `--stf-scheme-text`, offset 2px | tĩnh toàn theme | trên bar tối/ảnh dùng được nếu scheme text là trắng |
| Chữ heading/mô tả/announcement | xem ảnh | preset chữ 1-4 chưa xác định | | cần designer ghi preset nào (Q3) |
| Đổ bóng | không thấy | N/A | | |

Chưa ánh xạ: xem mục 12.

## 5. Trạng thái
Có trong ảnh: default (đang chạy), slide thứ ba trong cụm chỉ báo của slideshow (chỉ một slide được đánh dấu). Biểu tượng pause được hiển thị trong cả bar-02 và slideshow_02, nên ảnh cho thấy trạng thái ĐANG CHẠY.

| Trạng thái | Có thiết kế? | Ghi chú |
|---|---|---|
| Đang chạy (icon pause) | Có | bar-02, slideshow_02 |
| Tạm dừng (icon play) | Không | chỉ có `assets/play.svg` |
| Hover (mũi tên, nút, chấm, link) | Không | |
| Focus-visible | Không trong thiết kế | base.css có ring toàn cục |
| Active/pressed | Không | |
| Disabled mũi tên ở slide đầu/cuối | Không | tuỳ có lặp vòng hay không (Q4) |
| Một slide/announcement duy nhất | Có gián tiếp (bar-01 không điều khiển) | cần xác nhận (Q1) |
| Nhiều announcement | Có (bar-02) | |
| Rỗng (không có slide) | Không | |
| Loading ảnh | Không | |
| Mobile | Không | |
| prefers-reduced-motion | Không | |

Hành vi mong muốn trích từ mẫu cũ `Sources/slideshow-01.liquid` (MẪU CŨ, không phải yêu cầu; cần lead/người dùng xác nhận trước khi coi là yêu cầu):
- Autoplay có setting trễ 3000-8000 ms (bước 500), mặc định 5000.
- Dừng khi: hover, focus trong, ngoài màn hình (IntersectionObserver threshold 0.1), tab ẩn; nút play/pause do người dùng bấm thì giữ dừng đến khi bấm lại.
- Nút play/pause đổi `aria-label`; chấm chọn slide có `aria-current`; phím ArrowLeft/ArrowRight đổi slide (không vòng).
- Live region "Slide x of y" polite, CHỈ khi không autoplay.
- Trong theme editor: không autoplay; chọn block thì nhảy tới slide đó; chọn section thì dừng.
- Hướng chạy ping-pong (đến cuối thì quay ngược), không lặp vòng.
- Mẫu cũ không thực hiện đúng: chỉ có chấm + pause (không mũi tên), chỉ bố trí ngang dưới, không dọc.

## 6. Chuyển động
Ảnh tĩnh KHÔNG cho thấy chuyển động nào. Mẫu cũ (chỉ tham khảo): `transform: translateX(...)` 0.48s ease; chấm đổi `background-color` 0.2s; tắt khi `prefers-reduced-motion: reduce`. Chưa có yêu cầu thiết kế về: kiểu chuyển (trượt/mờ dần/dọc), thời lượng, easing, thanh tiến trình có chạy theo thời gian không. Câu hỏi 4.
- Cờ layout: mẫu cũ dùng transform nên không animate thuộc tính layout. Slide dọc, nếu theo chiều trượt dọc, cũng nên transform (chỉ lưu ý, không quyết).

## 7. Tài nguyên
Đối chiếu `assets/*.svg` hiện có (viewBox 24x24, stroke hoặc fill currentColor, đều hợp lệ):
| Cần | Có sẵn? | Ghi chú |
|---|---|---|
| arrow-left | CÓ (`arrow-left.svg`, `arrow-left-small.svg`) | cho bar-02 |
| arrow-right | CÓ (`arrow-right.svg`, `arrow-right-small.svg`) | cho bar-02 |
| chevron-down | CÓ (`chevron-down.svg`, `chevron-down-small.svg`) | mở modal bar-02 |
| chevron-up | CÓ (`chevron-up.svg`, `-small`) | |
| chevron-left | CÓ (`chevron-left.svg`, `-small`) | |
| chevron-right | KHÔNG thấy (không có trong danh sách `ls assets`) | cần chỉ khi thiết kế dùng |
| pause | CÓ (`pause.svg`, hai thanh đứng, fill) | |
| play | CÓ (`play.svg`, tam giác, fill) | |
| arrow-up | KHÔNG (chỉ có `arrow-up-right`) | slideshow_02 dùng mũi tên lên: có phải mũi tên (mũi tên) hay chevron? Ảnh hiện mũi tên có thân, giống arrow-up |
| arrow-down | KHÔNG | tương tự |
| chấm / thanh tiến trình | không phải SVG, vẽ bằng CSS | |
| close | CÓ (`close.svg`, `close-small.svg`) | cho modal |
- Bảng xuất icon cần người dùng bổ sung (tên | kích thước khung | dùng ở đâu): `arrow-up` | 24x24 | slideshow điều khiển dọc; `arrow-down` | 24x24 | như trên. Node-id: không có (không dùng Figma). Nếu thiết kế dùng chevron thay mũi tên thì chỉ cần `chevron-right` nếu có hướng ngang.
- Hiển thị: `snippets/icon.liquid` inline SVG qua `inline_asset_content`, wrapper `span.icon` `aria-hidden`, kích thước mặc định `--stf-size-20`, đọc `--stf-icon-size`; stroke-width từ `--stf-icon-stroke-width`. `snippets/button.liquid` có `icon_position: only` + `accessible_label` cho nút chỉ icon, và các style solid/outline/soft; nút CTA slide (nền trắng) cần xác nhận khớp style nào. Nút đóng `snippets/overlay-dialog.liquid` (2.25rem, nền `--stf-scheme-bg-secondary`) là ví dụ nút icon có sẵn. Chỉ ghi sự thật: chưa quyết tái dùng.
- Ảnh: slide đầu của slideshow là ứng viên LCP (ảnh toàn khung ~1920 rộng, đầu trang). Announcement không có ảnh. Font/weight: không đọc được từ ảnh (bar-01 heading đậm in hoa + text thường; slideshow heading regular in hoa lớn).

## 8. Nội dung và i18n
- Mỗi announcement (bar-04): Heading (text ngắn), Text, Link (có biểu tượng database = hỗ trợ dynamic source); mẫu: "Hassle-free returns", "30-day postage paid returns". Không rõ heading/text/link nào bắt buộc (Q7). Bar-02 hiển thị chỉ một chuỗi "Student sale 20%" (heading hay text?).
- Slideshow: heading, mô tả, nhãn nút, link nút (tên các setting chưa có trong thiết kế). Độ dài hợp lý: heading ~20 ký tự/1 dòng, mô tả ~80 ký tự/1 dòng (từ ảnh), nút ~22 ký tự.
- Chuỗi giao diện cần dịch: nhãn nút trước/sau/lên/xuống, pause/play, "chọn slide", "Slide x of y", nhãn mở modal xem tất cả, tên region carousel.
- Hướng RTL: không có trong thiết kế; mũi tên trái/phải cần lật? (Q8).
- Nội dung merchant nhập: heading/text (text thuần hay richtext?), ảnh, link.

## 9. Setting đề xuất cho merchant (dữ kiện)
- Trong bar-04: Heading, Text, Link (cho mỗi announcement block).
- Từ mẫu cũ (chưa là yêu cầu): bật autoplay, độ trễ autoplay 3000-8000 ms mặc định 5000.
- Chưa có thiết kế cho: chọn color scheme của bar/slide, độ phủ tối ảnh, căn lề nội dung, chiều cao slide. Chưa có `docs/design-system/theme-settings.csv` được đối chiếu (chưa kiểm sự tồn tại; setting cấp block/section do PRD-03/11 quyết).

## 10. Kiểm tra a11y từ thiết kế
Tỉ lệ tương phản (công thức WCAG, Node), trên MÀU ƯỚC LƯỢNG bằng mắt, cần đo lại khi có hex thật:
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Chữ trắng / nền bar V1 ~#7A5C44 (chữ nhỏ ~0.6875-0.75rem) | 6.10:1 | 4.5 | Đạt |
| Chữ/icon trắng / nền bar V2 ~#33201F | 15.36:1 | 4.5 / 3 | Đạt |
| Icon pause trắng / nút tròn ~#555 | 7.46:1 | 3 | Đạt (nền thật bán trong suốt trên ảnh, phụ thuộc ảnh) |
| Chữ nút ~#111 / nền #FFFFFF | 18.88:1 | 4.5 | Đạt |
| Chữ trắng (heading, mô tả) / ảnh có phủ tối | KHÔNG đo được (nền là ảnh) | 4.5 (mô tả 0.8125rem), 3 (heading lớn) | CHƯA XÁC ĐỊNH; ảnh mẫu có vùng sáng (váy trắng, đá nhạt) ngay sau mô tả; nghi ngờ trượt phụ thuộc độ phủ (Q3) |
| Icon trắng mũi tên/chấm / ảnh | KHÔNG đo được | 3 | CHƯA XÁC ĐỊNH, tương tự; chấm mờ trên nền đá sáng nghi ngờ trượt |
- Vùng chạm: icon ~0.75rem, vùng chạm thực không hiển thị trong ảnh; nếu bằng icon thì DƯỚI 24x24 (không đạt). Nút pause tròn ~2rem (~32px, đạt tối thiểu 24, dưới khuyến nghị 44). Cần xác nhận vùng chạm (Q5).
- Focus: không có thiết kế. Thông tin không chỉ dựa vào màu: chỉ báo slide hiện tại khác bằng độ dài/độ đậm (không chỉ màu), tốt.
- Autoplay + nút pause: có nút tạm dừng trong cả hai biến thể (phù hợp WCAG 2.2.2). Mẫu cũ dừng khi hover/focus.

## 11. Rủi ro hiệu năng từ thiết kế
- Slide đầu ảnh toàn khung lớn là ứng viên LCP; các slide sau nạp lazy sẽ nhảy khi lật nếu chưa tải kịp.
- Slide dọc/ảnh cao ~995px: cần chỗ giữ trước (aspect-ratio) để tránh CLS.
- Lớp phủ tối và nút pause bán trong suốt: không thấy blur/backdrop-filter. Nhiều slide ảnh lớn có thể tốn băng thông mobile.
- Mẫu cũ dùng `will-change: transform` (chỉ ghi nhận).

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (6):
1. Nền bar nâu ~#7A5C44 và nâu tối ~#33201F (không khớp scheme-1/2).
2. Nền nút pause (~#555 bán trong suốt) và độ mờ.
3. Độ mờ chấm chưa chọn; kích thước chấm 0.25rem; chiều dài thanh hiện tại ~3rem.
4. Lớp phủ tối trên ảnh slide (giá trị độ mờ).
5. Preset chữ cho heading/mô tả/announcement (chưa xác định, không tra được từ ảnh).
6. Kích thước icon 0.75rem (ghi đè `--stf-icon-size`, không có token tương ứng ngoài `--stf-size-12`; nếu tồn tại thì dùng token đó, chưa kiểm).

Cặp tương phản trượt: 0 trên các cặp đo được; 2 cặp chữ/icon trên ảnh CHƯA XÁC ĐỊNH (nghi ngờ).

Câu hỏi (mỗi câu kèm mặc định đề xuất):
1. Bar-01 (không điều khiển) và bar-02 (có điều khiển): khác nhau do số announcement (1 so với nhiều)? Mặc định: có, một announcement thì ẩn mũi tên/chevron/pause.
2. Màu nền bar là scheme hay màu tuỳ chọn? Mặc định: dùng color scheme của theme, hai nâu trong ảnh là màu scheme tương lai.
3. Preset chữ nào cho heading/mô tả/nút/announcement, và độ phủ tối ảnh bao nhiêu để chữ trắng đủ tương phản 4.5:1? Mặc định: lớp phủ cố định đủ đạt.
4. Slideshow chuyển dọc hay ngang? Mũi tên lên/xuống nghĩa là slide trước/sau? Có lặp vòng, ping-pong hay dừng ở cuối (disable mũi tên)? Kiểu chuyển, thời lượng, easing? Chỉ báo dọc: chấm + thanh hiện tại hay thanh tiến trình chạy theo thời gian? Mặc định: trượt dọc 0.5s, mũi tên disable ở đầu/cuối, thanh hiện tại là điểm đánh dấu (không chạy).
5. Vùng chạm các mũi tên/chấm là bao nhiêu? Mặc định: 2.75rem (44px) cho mũi tên, icon 0.75rem nằm giữa. Có cần `arrow-up`/`arrow-down` mới hay dùng chevron có sẵn?
6. Layout mobile cho bar-02 và slideshow (điều khiển dọc ở mép phải còn không, hay chuyển xuống dưới)? Mặc định: bar-02 giữ 3 điều khiển, rút gọn chữ; slideshow đưa điều khiển xuống dưới ngang.
7. Số announcement/slide tối đa? Chữ dài hơn khung thì cắt, xuống dòng hay cuộn? Heading/text/link bắt buộc hay không? Mặc định: tối đa 5; xuống dòng; không bắt buộc.
8. Chevron xuống ở bar-02 mở modal (đối chiếu `overlay-dialog`): nội dung modal (danh sách đầy đủ?) chưa có thiết kế. RTL có lật mũi tên? Mặc định: danh sách tất cả announcement, có lật.
9. Trạng thái hover/focus/tạm dừng (icon play) của mọi điều khiển và link announcement? Mặc định: theo focus ring toàn cục và opacity giảm khi hover.
10. Màu ước lượng: xác nhận hex thật của hai nền nâu, nút pause, chấm.
