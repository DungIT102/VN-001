# _product-media.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-media.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [product-json.md](product-json.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-product.md` · spec `docs/specs/pre-order-product.md` (mục 2.1, 2.2, 13) · báo cáo `docs/reports/main-product.md`

Block riêng tư (tên bắt đầu bằng `_`) làm gallery của trang sản phẩm: một carousel ảnh/video/3D, hàng thumbnail tùy chọn, nút zoom tùy chọn mở dialog toàn màn hình chứa carousel thứ hai chỉ gồm ảnh. Viết tay. Block KHÔNG tự dựng carousel hay dialog: nó chọn media, dựng HTML từng slide rồi giao cho snippet `carousel` và `overlay-dialog`. Section [main-product-liquid.md](main-product-liquid.md) gọi nó bằng `content_for 'block'`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư, một đơn vị nội dung: "media của sản phẩm → slide, thumbnail, zoom" (kế hoạch §6b) |
| Nơi dùng | Static block `media` của `sections/main-product.liquid` (Grep `_product-media`: chỉ section đó + `templates/product.json` gián tiếp) |
| Mã PRD | PRD-17a |
| JS | Không có file JS riêng. Dùng `carousel-slider.js` (có sẵn, nạp khi ≥ 2 slide) và `overlay-dialog.js` (nạp ở layout) |
| Ngân sách | CSS block 2.300 B min / 775 B gzip (trần 2.300); carousel 5.447 / 1.410; JS lúc tải product 15.518 B min / 6.708 B gzip (trần 16 KB); `carousel-slider.js` 2.050 B gzip |

## 1. Trước khi sửa tay
- Nguồn sự thật: code, rồi Biên bản chốt `docs/plans/main-product.md` §0. Không generator.
- Chú thích "vì sao" nằm trong `{% comment %}` ngay trên `{% stylesheet %}`; mỗi dòng mở đầu bằng selector. Sửa CSS thì sửa dòng chú thích tương ứng.
- Block ghi đè dialog bằng selector hai class (`.overlay-dialog--modal.product-media__dialog`): nếu `snippets/overlay-dialog.liquid` đổi tên class `overlay-dialog__panel/__header/__body/__close`, luật ở đây gãy mà không báo lỗi.

## 2. Vì sao chọn đơn vị này
### 2.1 Gallery dùng lại `carousel` (Biên bản 2026-12-13, phương án A)
- **Vấn đề.** Cần gallery trượt có thumbnail mà không viết lại logic carousel.
- **Giải pháp.** Gọi `render 'carousel'` với `controls_position: 'bottom'` và `thumbnails: thumbnail_list`; snippet biến mỗi chấm thành ô thumbnail (không render hai bộ nút).
- **Ưu.** Một nguồn code carousel, scroll-snap đã kiểm a11y, `carousel-slider.js` có sẵn (khoảng 2 KB gzip).
- **Nhược.** Sửa snippet dùng chung 3 nơi nữa (announcement-bar, slideshow, quick view), phải kiểm hồi quy ([carousel-liquid.md](carousel-liquid.md) mục 9; AC-A5 đạt: 10 ô FIX-17 Δ0).
- **Cách khác đã cân nhắc** (Biên bản 2026-12-13):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: dùng lại carousel** (chọn) | một nguồn code, a11y đã kiểm | sửa snippet 3 nơi dùng | Có |
| B: gallery riêng không JS | không động snippet dùng chung | lặp logic carousel (§0.5 P1); gạch chân không theo khi vuốt | Không |
| C: lưới dọc | đơn giản | lệch thiết kế | Không |

### 2.2 Zoom Z1: dialog toàn màn hình (Biên bản 2026-12-13)
- **Vấn đề.** Thiết kế P06 có zoom mở toàn màn hình với nút trước/sau.
- **Giải pháp.** Nút zoom `command="show-modal" commandfor="<dialog id>"` (lệnh HTML gốc; `overlay-dialog.js` là fallback). Trong dialog là carousel thứ hai (`controls_position: 'sides'`, `follow: true`, chỉ ảnh), ảnh rộng 55% (từ 48em) cuộn dọc trong `.overlay-dialog__body`.
- **Ưu.** 0 JS mới ngoài mở rộng `data-carousel-follow` (J1, [carousel-slider-js.md](carousel-slider-js.md)). Ảnh dialog `lazy` và dialog đóng không có layout nên không tải trước khi mở (đo T06: 0 ảnh zoom trước khi mở).
- **Nhược.** Không có mức phóng 1x→3x và không có setting "Max zoom level" (chấp nhận, Biên bản).
- **Cách khác.**
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Z1: dialog + carousel** (chọn) | 0 JS thêm, a11y có sẵn | không phóng 3x | Có |
| Z2: bấm phóng 3x + kéo bằng JS | giống zoom thương mại | +1,5–2 KB JS, đổi hợp đồng "zoom không JS" | Không |

### 2.3 Hai setting, không thêm
Theo Biên bản mặc định (1): chỉ `show_thumbnails` và `enable_zoom`. Không làm Desktop media layout, kiểu Lines/Dots/Numbers, autoplay/loop video, Product media width. Vì sao không là setting toàn cục: thuộc riêng gallery trang sản phẩm; merchant tắt theo template (kế hoạch §3–4).

## 3. Setting và tham số
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `show_thumbnails` | Hàng ảnh nhỏ đè đáy khung (từ 48em); mobile luôn là chấm | checkbox, **bật** | `thumbnails:` truyền cho carousel khi bật; tắt thì `thumbnail_list` rỗng, chấm thường | Ngay |
| `enable_zoom` | Nút zoom + dialog | checkbox, **bật** | `show_zoom = enable_zoom và có ≥ 1 ảnh`; tắt hoặc 0 ảnh: không in nút, không in dialog | Ngay |

Tham số block nhận: `closest.product` (từ section; thiếu thì dùng `product` toàn cục). Khóa schema: `product_media.name`, `product_media.settings.show_thumbnails.{label,info}`, `product_media.settings.enable_zoom.{label,info}`. Preset: một preset trùng default (0 khác biệt, AC-A6).

Biến Liquid đáng biết:
| Biến | Giá trị | Vai trò |
|---|---|---|
| `ordered_media` | media của variant đang chọn (`featured_media`) đứng đầu, rồi phần còn lại | thứ tự slide |
| `media_id_base` | `ProductMedia-<section.id>-<block.id>` | gốc của mọi id; nhiều instance không đụng nhau |
| `dialog_id` / `carousel_id` / `zoom_carousel_id` | gốc + `-zoom` / `-carousel` / `-zoom-carousel` | `commandfor`, `aria-controls` |
| `media_column_percent` | 47 | cột media (khớp CSS section) |
| `mobile_page_margins_px` | 40 | lề mobile (khớp padding section) |
| `main_sizes` | `(min-width: 48em) min(47vw, <page_width×47/100>px), calc(100vw - 40px)` | `sizes` ảnh chính |

## 4. Cấu trúc HTML
```
div.product-media#<media_id_base>  {{ block.shopify_attributes }}
├─ div.product-media__frame            (khung 5/6, position: relative)
│  ├─ carousel-slider (snippet carousel, controls bottom, thumbnails)
│  │   └─ div.carousel__slide.product-media__slide[data-media-id][data-media-type]  (image_tag | video_tag | external_video_tag)
│  └─ button.product-media__zoom[command=show-modal][commandfor][aria-haspopup=dialog]
│      └─ span.product-media__zoom-label.body-sm  "Zoom"  + icon plus
└─ dialog (snippet overlay-dialog, variant modal, class product-media__dialog)
    └─ carousel-slider[data-carousel-follow] (sides, chỉ ảnh)
0 media: div.product-media__frame--empty > placeholder_svg_tag
```
Vì sao các thẻ:
- Slide là `div role="group" aria-roledescription="slide"` có `aria-label` "i of N" (`carousel.slide_label`): khớp hợp đồng carousel.
- Nút zoom là `<button>` (hành động), có tên từ chữ "Zoom" luôn nằm trong cây truy cập (mục 6).
- **Slide dựng bằng `capture`/`append` chuỗi trong Liquid** rồi truyền `slides:`: snippet không tự bọc slide ([carousel-liquid.md](carousel-liquid.md) mục 2). Chú ý `zoom_index` đếm riêng (chỉ ảnh), nhãn zoom "i of zoom_count".
- Ảnh chính: `image_url: width: 1500`, `widths: '360, 540, 720, 1080, 1500'`; ảnh đầu `loading: eager` + `fetchpriority: high`, còn lại `lazy`. Ảnh đầu quyết theo `forloop.first` (không theo `section.index`).
- Ảnh zoom: `width: 2400`, `widths: '720, 1080, 1440, 1920, 2400'`, `sizes: '100vw'`, `lazy`. `alt` = `media.alt` hoặc tiêu đề sản phẩm.
- Video: `video_tag` (`controls`, `autoplay: false`, `preload: 'metadata'`); video ngoài: `external_video_tag`; 3D: dùng `preview_image` (0 JS, Biên bản mặc định 2026-12-13 (3)). Zoom chỉ áp cho ảnh.

## 5. CSS: nhà của từng quy tắc
| Tầng | Có | Nội dung |
|---|---|---|
| 1 base.css | Chỉ đọc | token `--stf-space-*`, `--stf-size-*`, `--stf-radius-full`, `--stf-border-*`, `--stf-scheme-*`, lớp `.body-sm` |
| 3 snippet | Không (thuộc carousel) | luật thumbnail/gạch chân nằm trong `snippets/carousel.liquid` |
| 4 `{% stylesheet %}` | Có | khung, nút zoom, nhãn ZOOM, ghi đè dialog |
| 5 `{% style %}` | Không | không có giá trị theo instance |

Block chỉ chạm biến công khai `--stf-carousel-*` (không `.carousel__*`, §0.5 luật 3), trừ một luật: `.product-media__dialog .carousel { position: static }` (xem bẫy).

Biến carousel mà block đặt:
| Biến | Đặt ở | Giá trị | Mục đích |
|---|---|---|---|
| `--stf-carousel-height` | `.product-media__frame` | `100cqb` | track lấy đúng chiều cao khung (`container-type: size`), ảnh khác tỷ lệ không làm lệch layout |
| `--stf-carousel-controls-end` | `.product-media__frame` | `24 + 44 + 8` (space-24 + size-44 + space-8) | chừa chỗ nút zoom cuối hàng thumbnail |
| `--stf-od-inset` | `.overlay-dialog--modal.product-media__dialog` | `0px` | dialog phủ toàn viewport (giữ đơn vị vì overlay-dialog trừ nó trong `calc()`) |
| `--stf-carousel-button-size/-sides-inset/-fg/-dim` | cùng selector dialog | size-48 / space-32 / `--stf-scheme-text` / `--stf-scheme-bg-secondary` | nút trước/sau 48px nền xám nhạt, mũi tên tối (P06) |

Lý do từng quy tắc (trích từ `{% comment %}` trong file):
- Khung 5/6 = thiết kế 580×695 (P01); nền `--stf-scheme-bg-secondary` (CM2, khác #EFF1F5 của thiết kế vì chưa có token).
- `.product-media__zoom-label`: luôn có hộp cuối cùng (absolute, bên trái nút), chỉ `opacity` 0→1 khi hover/`:focus-visible`: CLS 0 và tên nút vẫn trong cây truy cập (WCAG 2.5.3; `visibility`/`display` sẽ gỡ nó). `pointer-events: none`, không transition (ngân sách byte).
- Ẩn nút zoom ở video: `.product-media__frame:has([aria-current='true'][data-media-type]:not([data-media-type='image'])) .product-media__zoom { visibility: hidden }`: không Tab stop, không lệch layout.
- Zoom ở đỉnh phải dưới 48em, đáy phải từ 48em: dưới 48em hàng thumbnail (tối đa 12 chấm, 288px) rộng cả khung; nút đáy phải sẽ che chấm (WCAG 2.5.8). Chưa có thiết kế mobile.
- `.product-media__zoom-image`: 100% dưới 48em, 55% từ 48em = 711/1303 của P06; hẹp hơn khung để ←/→ thuộc carousel, ↑/↓ cuộn body.
- `.product-media__image { height: 100% }` thắng `height:auto` của `img` trong base.css.

**Bẫy.**
- **`text-transform: uppercase` của nhãn ZOOM dựa thứ tự bundle với `.body-sm`** (cùng độ đặc hiệu một class, block nạp sau). Ghi nợ P2.
- **`.product-media__dialog .carousel { position: static }`** để nút `sides` canh giữa dialog thay vì giữa nội dung cao đang cuộn. Đổi `position` của `.carousel` ở snippet là gãy.
- Selector hai class ghi đè `.overlay-dialog--modal` (width) và `.overlay-dialog` (max-height) không cần `!important`, không phụ thuộc thứ tự bundle.

## 6. Khả năng truy cập
| Mục | Hiện trạng | Nguồn |
|---|---|---|
| Thumbnail | `<button>` có `aria-label` "Go to slide i of N", `aria-current` | carousel; T01a-N1 |
| Nút zoom | `<button>`, 44×44, `aria-haspopup="dialog"`, tên "Zoom" | T02/T04 |
| Dialog | `<dialog>` modal có tên (tiêu đề ẩn "Product images, zoomed"), Esc trả focus về nút zoom (1440 và 375) | T07-A1 |
| Bàn phím | ←/→ trong carousel zoom, ↑/↓ cuộn body | T02 LƯU Ý 2 |
| Focus ẩn nút | zoom ẩn ở video bằng `visibility` nên focus không rơi vào nút ẩn (T04 LƯU Ý 2) | T04 |
| forced-colors | nút zoom có viền `ButtonText`; thumbnail chọn dùng `Highlight` | code |
| axe | 0/0/0/0 ở nghỉ, 14 điểm Tab (1440), 16 (375), dialog mở; zoom 400% `scrollWidth` 305 ≤ 320 | T07-A1 |
| Tương phản | 8–18:1 (T02/T04) | báo cáo |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (AC-T07-A2) | báo cáo |

## 7. Hiệu năng
| Mục | Ngân sách | Đo |
|---|---|---|
| CSS block | 2.300 B min | 2.300 B min / 775 B gzip |
| CSS carousel | 5.450 / 1.410 | 5.447 / 1.410 |
| JS lúc tải product | ≤ 16 KB gzip | 15.518 B min / 6.708 B gzip (còn dư 866 B so với 16 KB bản min: 17b/17c nạp lười form mua) |
| Ảnh đầu (LCP) | eager, `fetchpriority=high` | chọn 1080 @375 DPR3, 720 @1440 (`docs/perf/main-product-t06.json`) |
| Ảnh zoom trước khi mở | 0 | 0 |
| CLS | ≤ 0.1 | 0 (`.main-product`); hover 0 |
Lighthouse thật: mốc template sau 17c (chưa đo).

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| 0 media | khung giữ tỷ lệ 5/6 với `placeholder_svg_tag`, không carousel, không zoom |
| 1 media | không điều khiển, không `<script>` carousel (chỉ thẻ phần tử) |
| Nhiều media (10–12) | thumbnail hiện tối đa 8, còn lại cuộn ngang; mobile: chấm |
| Có video | slide video với `controls`; zoom ẩn khi thumbnail đang chọn là video/3D; dialog chỉ chứa ảnh |
| Chỉ video | `zoom_count = 0` nên không in nút |
| Variant chọn có `featured_media` | media đó đứng đầu |

## 9. Hạn chế đã chấp nhận (nợ)
1. **`show_thumbnails` tắt → nút zoom còn ở slide video.** Chấm thường không có `data-media-type` nên luật `:has` không bắt được; bấm mở ảnh đầu (Biên bản 2026-12-14, T04).
2. **Slide kề tải sớm.** Slide 2+ vẫn `loading=lazy` nhưng trình duyệt tải trước slide kề trong track ngang (375: 6 ảnh; 1440: 4 + thumbnail). Biên bản 2026-12-14 "A". Lighthouse mốc template xác nhận; bị gắn cờ thì xét lazy bằng JS.
3. **Focus rơi `body` khi đóng zoom rồi vuốt sang video** (nút zoom bị ẩn). P2 ghi nợ.
4. **Số 47 và 40 lặp ở Liquid và CSS** (mục 10).
5. Viền nút zoom ≈ 1,05:1 trên nền khung (cần designer; báo cáo).
6. Chưa kiểm: Firefox/WebKit cho Tab hết vòng, text spacing 1.4.12.

## 10. Ràng buộc đổi cùng nhau
| Số / quy ước | Nơi 1 | Nơi 2 | Hậu quả khi lệch |
|---|---|---|---|
| **47** (cột media từ 48em) | biến `media_column_percent` trong block (đầu file, dựng `main_sizes`) | CSS `.main-product` trong `sections/main-product.liquid` | ảnh sai cỡ, không báo lỗi |
| **40** (2 × `--stf-space-20`, lề mobile) | biến `mobile_page_margins_px` trong block | `padding` `.main-product` (`--stf-layout-padding`, `sections/main-product.liquid` + base.css) | như trên dưới 48em |
| Nút zoom đứng TRƯỚC nút đóng trong dialog và là ANH EM của carousel nguồn | markup block | `followSource()` trong `assets/carousel-slider.js` | mở zoom luôn ở slide 0 |
| `data-media-id` trên slide chính và slide zoom | block | `followSource()` | như trên |

## 11. Phạm vi ảnh hưởng
Gọi: `snippets/carousel.liquid` (×2: gallery + zoom), `snippets/overlay-dialog.liquid` (modal, `class`, `content`), `snippets/icon.liquid` (`plus`, đọc `assets/plus.svg`). Locale: `product_media.*`, `carousel.*`, `accessibility.close`. Đổi các file này phải kiểm lại trang sản phẩm. Chi tiết trong [impact-map.md](impact-map.md).

## 12. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; `node tools/qa/stylesheet-comments.cjs` → 0 chú thích; theme dev upload 200.
2. Sản phẩm 8 ảnh, 1440: 8 ô thumbnail hiện, ô đầu `aria-current="true"` có gạch chân; bấm ô 3 → slide 3; request `carousel-slider.js` = 1.
3. Sản phẩm 1 ảnh: 0 ô thumbnail, 0 `<script>` carousel-slider. Sản phẩm 0 media: placeholder, không lỗi Liquid.
4. Ảnh đầu: `loading="eager"` + `fetchpriority="high"`; `currentSrc` 720 @1440, 1080 @375 DPR3; 0 request ảnh `-zoom` trước khi mở dialog.
5. Rê chuột vào nút zoom: nhãn "ZOOM" hiện bên trái, CLS 0, rect nút không đổi.
6. Bấm zoom ở slide 4: dialog mở tại ảnh 4 (khớp `data-media-id`); Esc → focus về nút zoom (1440 và 375).
7. Sản phẩm có video: thumbnail video đang chọn → nút zoom `visibility: hidden`; `enable_zoom` tắt → không nút, không dialog.
8. axe 0 vi phạm ở nghỉ / Tab / dialog mở (1440 và 375); zoom 400% không cuộn ngang (`scrollWidth` ≤ 320).
9. CSS block ≤ 2.300 B min; JS lúc tải product ≤ 16 KB gzip.
10. Sau khi đổi `snippets/overlay-dialog.liquid` hoặc `snippets/carousel.liquid`: mở lại dialog zoom và gallery (mục 5 bẫy).

Cập nhật tài liệu này khi: thêm setting, đổi `sizes`/số 47/40, đổi hợp đồng nút zoom ↔ `follow`, đổi trần byte, hoặc designer xác nhận các giá trị tự chọn.

## Câu hỏi mở
| Câu hỏi | Ai trả lời |
|---|---|
| Nhãn ZOOM đặt bên TRÁI nút, nền `--stf-scheme-bg-secondary`, hoa, đệm 12, cách 4, không fade: lựa chọn riêng của người làm; P05 để nhãn bên phải dấu "+" (sẽ để khung cách mép 24) | designer |
| Vị trí nút zoom trên mobile (đỉnh phải) chưa có thiết kế | designer |
| Nền khung `--stf-scheme-bg-secondary` thay cho #EFF1F5 (CM2); tỷ lệ khung 5/6; ảnh zoom 55%; viền nút zoom ~1,05:1 | designer / chủ dự án |
| Lý do chọn `container-type: size` + `100cqb` thay vì `aspect-ratio` trên ảnh: chú thích file nêu lợi ích (CLS 0 khi ảnh khác tỷ lệ), không có Biên bản riêng | chủ dự án nếu cần ghi nhận |
| Block làm hai việc nhẹ (dựng slide + dựng dialog zoom); kế hoạch §6b coi là một trách nhiệm "media → slide/thumbnail/zoom". Có tách snippet khi 17b/17c thêm tính năng không? | lead |
