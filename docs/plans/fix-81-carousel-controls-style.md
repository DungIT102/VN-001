# FIX-81: nút và chấm của xem nhanh, trang sản phẩm theo kiểu slideshow

## 0. Biên bản chốt
- 2026-12-27 19:4x, người dùng: "style css của dot và next and prev của quick view và casual__control nên giống nhau. Khác nhau cái là ở quick view không cần ảnh chạy tự động". Lead hiểu `casual__control` = `carousel__control`, kiểu của slideshow trang chủ, đã nói rõ với người dùng.
- 2026-12-27 19:54, người dùng: **"Chọn phương án B"**: đổi ở xem nhanh VÀ gallery trang sản phẩm trên điện thoại. Lead đã nêu ba chỗ phải xử lý kèm và đề nghị giữ nền tối cho nút khi sản phẩm có video trên điện thoại.
- Đã bác: A (chỉ xem nhanh: hai nơi cùng ảnh sản phẩm lại khác kiểu), C (giữ nguyên).

| Được | Mất |
|---|---|
| Slideshow, xem nhanh, gallery cùng một kiểu, sửa một nơi (`carousel.liquid`) | Nút kém nổi hơn viên nền tối; phải thử lại ảnh nhỏ, zoom, video, 3D, chữ 200 % |
| Không thêm JS, setting, khóa locale | `carousel.liquid` thêm vài luật CSS |

## 1. Hiện trạng (Grep 2026-12-27, thư mục chính)
- `sections/quick-view.liquid:116-126`: `variant: 'hero'`, `controls_position: 'bottom'`, `autoplay: false`, `class: carousel_class` (`quick-view__carousel--video` khi có video, `:71`). `:237-249`: có video, dưới 48em nút là `position: static`, nằm DƯỚI ảnh trên nền scheme của hộp thoại; từ 48em nổi cách đáy 136px.
- `blocks/_product-media.liquid:170-182`: gallery `bottom` + `thumbnails` + `show_dots: gallery_has_dots` + `static_wide`/`counter` khi là lưới. Ảnh nhỏ chỉ hiện từ 48em (nút Prev, Next ẩn ở đó); dưới 48em là chấm thường. `:203-213`: zoom `sides`, không chấm, có biến riêng (`:321-324`): KHÔNG đổi.
- `snippets/carousel.liquid`: `is_minimal` chỉ bật khi `controls_style == 'minimal'`, `hero`, có nút, **không có `thumbnails`**, vị trí `end`/`bottom`. CSS kiểu minimal `:510-677`. Chấm minimal dài: mỗi chấm 24px, chấm đang chọn thêm 52px (`--stf-carousel-bar-travel`).
- FIX-60 (hàng `bottom` một dòng, chấm và nút co theo khung `cqi`, chữ 200 %) loại trừ minimal: `:not(.carousel--controls-minimal)`.
- Nơi gọi khác không được đổi: slideshow (đã minimal), announcement-bar (`bar`), zoom (`sides`).

## 2. Giải pháp
1. `quick-view.liquid` và gallery `_product-media.liquid` truyền `controls_style: 'minimal'`. Không tự chạy: không `data-progress`, không nút tạm dừng, vạch đang chọn sáng đầy (đã có sẵn).
2. `carousel.liquid`: cho minimal dùng cùng `thumbnails`; từ 48em ảnh nhỏ giữ NGUYÊN như hiện nay (luật minimal không được chạm `.carousel__dot--thumb` ở đó); dưới 48em là vạch minimal.
3. `carousel.liquid`: minimal + `bottom` cũng phải một hàng, không tràn, co theo khung như FIX-60 (nhiều ảnh, 320px, chữ 200 %). Cách làm: task-planner và css-builder chọn, ưu tiên gộp luật chứ không chép lại.
4. Có video, dưới 48em ở xem nhanh: nút nằm trên nền scheme, nên giữ kiểu nền tối (không minimal, hoặc giữ nền cho riêng ca này).
5. Tương phản trên ảnh trắng: mũi tên, vạch nghỉ, vạch chọn ≥ 3:1 so với nền ngay cạnh (bóng tính vào). Không đạt thì tăng bóng ở biến `--stf-carousel-shadow` cho nơi gọi này, không đổi slideshow.

**JS:** không. **Setting:** không. **Cỡ:** L (chạm file dùng chung), task gộp `t01-02` rồi rà, a11y, thử trên cửa hàng.

## 3. File và chủ
| File | Ai | Đổi gì |
|---|---|---|
| `snippets/carousel.liquid` | liquid-builder (điều kiện `is_minimal`, `{% doc %}`), css-builder | mục 2.2, 2.3 |
| `sections/quick-view.liquid` | liquid-builder, css-builder | tham số; ca video |
| `blocks/_product-media.liquid` | liquid-builder, css-builder | tham số; chỗ chừa nút zoom, viewer 3D (`:251`, `:377`) nếu kích thước hàng đổi |

Viết ở nháp `../VN-003-blog`: `carousel.liquid` và `quick-view.liquid` ở đó giống thư mục chính; `_product-media.liquid` khác 14 dòng (PRD-34), chép sang chính thì GHÉP.

## 4. AC của block
| Mã | Đạt khi |
|---|---|
| B-N1 | Xem nhanh và gallery (dưới 48em): nút, vạch có computed style giống slideshow `bottom` cùng bề rộng (màu, cỡ, bóng, thời gian chuyển); không tự chạy, không nút tạm dừng |
| B-N2 | Ảnh nhỏ từ 48em, lưới (`static_wide`), zoom, announcement-bar, slideshow: 0 khác so với trước (`slideshow-controls-regress.cjs`, computed) |
| B-N3 | 2, 6, 12 ảnh ở 320, 375; chữ 100 và 200 %: một hàng nút, không ra ngoài khung, không che nút zoom, 3D, điều khiển video |
| B-A1 | Vùng chạm ≥ 24×24; vòng focus thấy trọn trên ảnh sáng và tối; forced-colors, reduced-motion đúng; axe 0 |
| B-A2 | Tương phản ≥ 3:1 trên ảnh trắng, ảnh tối, và ca video trên nền cả ba scheme |
| B-P1 | CLS của carousel 0 khi chuyển ảnh, đổi biến thể; `carousel.liquid` tăng ≤ 600 B minified (đang 11.996); không thêm request; ảnh LCP trang sản phẩm không đổi thuộc tính |
| B-R1 | Không lặp luật (§0.5), không giá trị cứng thiếu lý do, theme check 0 lỗi, validate_theme hợp lệ |

Ảnh hưởng: `docs/impact-map.md` dòng `carousel.liquid` (R3). Tài liệu: `carousel-liquid.md`, `quick-view-liquid.md`, tài liệu `_product-media`.
