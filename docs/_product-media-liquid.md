# _product-media.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-media.liquid`
Liên quan: [main-product-liquid.md](main-product-liquid.md) · [product-json.md](product-json.md) · [carousel-liquid.md](carousel-liquid.md) · [carousel-slider-js.md](carousel-slider-js.md) · [product-media-video-liquid.md](product-media-video-liquid.md) · [product-model-liquid.md](product-model-liquid.md) · [product-model-js.md](product-model-js.md) · [product-model-ar-liquid.md](product-model-ar-liquid.md) · [product-model-ar-js.md](product-model-ar-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-product.md` · spec `docs/specs/pre-order-product.md` (mục 2.1, 2.2, 13) · báo cáo `docs/reports/main-product.md`

Block riêng tư (tên bắt đầu bằng `_`) làm gallery của trang sản phẩm: ảnh/video/3D của màu đang chọn, ở một trong hai kiểu do section chọn (Trượt: carousel + thumbnail; Lưới: lưới 2 cột từ 48em, carousel vuốt dưới 48em), và dialog zoom tùy chọn chứa carousel thứ hai chỉ gồm ảnh. Viết tay. Block KHÔNG tự dựng carousel hay dialog: nó chọn media, dựng HTML từng slide rồi giao cho snippet `carousel` và `overlay-dialog`. Mô hình 3D giao cho `product-model` (trong slide) và `product-model-ar` (nút AR dưới khung). Việc chọn media theo màu do [media-for-color-liquid.md](media-for-color-liquid.md). Section [main-product-liquid.md](main-product-liquid.md) gọi block bằng `content_for 'block'`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Block riêng tư, một đơn vị nội dung: "media của sản phẩm → slide, thumbnail, zoom" (kế hoạch §6b) |
| Nơi dùng | Static block `media` của `sections/main-product.liquid` (Grep `_product-media`: chỉ section đó + `templates/product.json` gián tiếp) |
| Mã PRD | PRD-17a · PRD-19a (lưới, lọc theo màu) · PRD-29 (video qua snippet, xem 3D, commit 57ea2c95) |
| JS | Block không tự in thẻ script. Dùng `carousel-slider.js` (nạp khi ≥ 2 slide), `overlay-dialog.js` (nạp ở layout). Sản phẩm có mô hình 3D: [main-product-loader.js](main-product-loader-js.md) nạp `product-model.js` ở lần bấm nút 3D đầu tiên và `product-model-ar.js` sau khi trang tải xong |
| Ngân sách | Hiện tại (2026-12-26): CSS block 3.728 B min / 1.112 B gzip, xem mục 7. Số 17a: CSS block 2.300 B min / 775 B gzip; carousel 5.447 / 1.410. PRD-19a thêm khoảng 2 KB CSS min (tổng cả đợt); số riêng từng file sau 19a chưa đo |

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

### 2.4 Một bộ markup cho hai kiểu (PRD-19a)
- **Vấn đề.** Cần thêm kiểu lưới 2 cột mà giữ kiểu Trượt cũ, không in ảnh hai lần.
- **Giải pháp.** Vẫn gọi `carousel`, thêm `static_wide: is_grid` và `counter: is_grid`. CSS của snippet biến track thành lưới từ 48em; dưới 48em vẫn là carousel vuốt có số "1/N" ([carousel-liquid.md](carousel-liquid.md) mục 5.10). Lớp `product-media__frame--grid` do Liquid in để khung bỏ tỷ lệ cố định từ 48em.
- **Ưu.** Ảnh không tải đôi; một nơi dựng slide.
- **Nhược.** Kiểu lưới phải tắt hành vi carousel bằng JS từ 48em ([carousel-slider-js.md](carousel-slider-js.md) mục 15).
- **Vì sao lớp Liquid, không `:has()`:** Safari < 15.4 cắt mất lưới (Lịch sử task, 2026-12-22).

### 2.5 Lọc ảnh theo màu ở máy chủ (PRD-19a)
- **Vấn đề.** Trước đó gallery chỉ đưa media của biến thể lên đầu.
- **Giải pháp.** Gọi `media-for-color`. Có id khớp thì `ordered_media` chỉ gồm media khớp, giữ thứ tự gốc; media gắn biến thể được đưa lên đầu nếu nó nằm trong tập khớp (không thì không thêm lại). Không khớp: đủ media, media của biến thể đứng đầu. Số đếm, nhãn "i of N", `sizes`, eager, thumbnail và dialog đều tính trên tập đã lọc. Khi khách đổi màu, [main-product-js.md](main-product-js.md) thay cả `.product-media` nếu `data-media-key` khác.
- **Mô hình 3D (PRD-29).** Màu đang chọn khớp vài media nhưng không khớp mô hình nào: giữ MỌI mô hình của sản phẩm, thêm vào tập khớp theo thứ tự gốc. Lý do ghi trong code: một mô hình thường đại diện cho mọi màu. Có ít nhất một mô hình khớp thì chỉ giữ mô hình khớp.
- **Ưu.** Một luật cho cả tải trang lẫn đổi màu; ít JS hơn; ít ảnh phải tải hơn (Lịch sử task).
- **Nhược.** Gallery dựng lại khi đổi màu.
- **Cách khác đã thử** (Lịch sử task): sắp lại slide bằng JS. Dời một slide làm xê dịch bố cục 0,238–0,268 (ngưỡng 0,1); đổi chỗ hai slide đạt 0. Sau đó người dùng yêu cầu lọc theo màu nên lọc ở máy chủ thay cho cách này.

### 2.6 Trình phát video tách ra snippet (PRD-29 T03b, 2026-12-25)
- **Vấn đề.** Xem nhanh cũng phải phát video. Chép hai filter video sang đó là lặp markup.
- **Giải pháp.** Media `video` hoặc `external_video`: block gọi `render 'product-media-video', media: media, class: 'product-media__video', loading: media_loading` trong `capture main_html`, rồi `strip` để bỏ khoảng trắng snippet in ra. Block vẫn sở hữu slide bao ngoài và CSS `.product-media__video`.
- **Ưu.** Một nơi giữ cách phát và bản vá `alt=""`. HTML của `.product-media` và số request giữ như trước (AC A-N5 đạt, Lịch sử `docs/tasks/product-3d-media.md`).
- **Nhược.** Sửa snippet là đổi cả trang sản phẩm lẫn xem nhanh.

## 3. Setting và tham số
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `show_thumbnails` | Hàng ảnh nhỏ đè đáy khung (từ 48em); mobile luôn là chấm | checkbox, **bật** | `thumbnails:` truyền cho carousel khi bật; tắt thì `thumbnail_list` rỗng, chấm thường | Ngay |
| `enable_zoom` | Nút zoom + dialog | checkbox, **bật** | `show_zoom = enable_zoom và có ≥ 1 ảnh`; tắt hoặc 0 ảnh: không in nút, không in dialog | Ngay |
| `media_layout` (của SECTION `main-product`, truyền vào) | Kiểu gallery | **`carousel`** (Trượt) / `grid` (Lưới 2 cột) | `is_grid`: bỏ dots và thumbnail, thêm số đếm, mỗi slide ảnh một nút zoom, `sizes` khác | Ngay |

Tham số block nhận: `closest.product` (từ section; thiếu thì dùng `product` toàn cục) và `media_layout` (`@param` tùy chọn; chỉ chuỗi `grid` bật lưới, mọi giá trị khác là Trượt). `show_thumbnails` chỉ có tác dụng ở kiểu Trượt. Khóa schema: `product_media.name`, `product_media.settings.show_thumbnails.{label,info}`, `product_media.settings.enable_zoom.{label,info}`. Preset: một preset trùng default (0 khác biệt, AC-A6).

Biến Liquid đáng biết:
| Biến | Giá trị | Vai trò |
|---|---|---|
| `ordered_media` | media khớp màu (hoặc tất cả), media của biến thể đứng đầu | thứ tự slide |
| `media_key` | id của `ordered_media`, nối bằng `,` | in ra `data-media-key` |
| `is_grid` / `gallery_has_dots` | theo `media_layout` | chọn kiểu |
| `grid_half_sizes` | `(min-width: 75em) 35vw, (min-width: 48em) 27.5vw, 100vw` | `sizes` ô lưới |
| `grid_full_sizes` | `(min-width: 75em) 70vw, (min-width: 48em) 55vw, 100vw` | ảnh lẻ cuối chiếm cả hàng |
| `media_id_base` | `ProductMedia-<section.id>-<block.id>` | gốc của mọi id; nhiều instance không đụng nhau |
| `dialog_id` / `carousel_id` / `zoom_carousel_id` | gốc + `-zoom` / `-carousel` / `-zoom-carousel` | `commandfor`, `aria-controls` |
| `media_column_percent` | 47 | cột media (khớp CSS section) |
| `mobile_page_margins_px` | 40 | lề mobile (khớp padding section) |
| `main_sizes` | `(min-width: 48em) min(47vw, <page_width×47/100>px), calc(100vw - 40px)` | `sizes` ảnh chính |

## 4. Cấu trúc HTML
```
div.product-media#<media_id_base>[data-media-key]  {{ block.shopify_attributes }}
├─ div.product-media__frame[--grid]    (khung 5/6; lưới: 4/5, từ 48em bỏ tỷ lệ)
│  ├─ carousel-slider (snippet carousel, controls bottom, thumbnails)
│  │   └─ div.carousel__slide.product-media__slide[data-media-id][data-media-type]  (image_tag | video_tag | external_video_tag | product-model)
│  │       └─ product-model.sn-product-model   ← chỉ media 3D (snippet product-model, ảnh bìa truyền qua poster)
│  └─ button.product-media__zoom[command=show-modal][commandfor][aria-haspopup=dialog]   ← chỉ kiểu Trượt
│     (kiểu Lưới: trong mỗi slide ảnh, sau ảnh: button.product-media__open, tên "Zoom image i of N")
│      └─ span.product-media__zoom-label.body-sm  "Zoom"  + icon plus
├─ product-model-ar.sn-product-model-ar   ← chỉ khi sản phẩm có mô hình 3D; nút bên trong in ẩn
└─ dialog (snippet overlay-dialog, variant modal, class product-media__dialog)
    └─ carousel-slider[data-carousel-follow] (sides, chỉ ảnh)
0 media: div.product-media__frame--empty > placeholder_svg_tag
```
Vì sao các thẻ:
- Slide là `div`. **Chỉ khi có từ 2 media** nó mới có `role="group"`, `aria-roledescription="slide"` và `aria-label` "i of N" (`carousel.slide_label`), khớp hợp đồng carousel. 1 media (Trượt lẫn Lưới) thì không có cả ba, vì không có gì để chuyển (FIX-74). Hộp phóng to xét riêng theo số ẢNH (`zoom_count`): 1 ảnh kèm video thì slide ở khung chính có nhãn, slide trong hộp thì không.
- **Nút zoom của lưới là anh em của ảnh, không bọc ảnh**, để `alt` vẫn được đọc (chú thích code). Số trong tên là thứ tự trong dialog (chỉ ảnh), khóa `product_media.zoom_image`.
- Nút zoom là `<button>` (hành động), có tên từ chữ "Zoom" luôn nằm trong cây truy cập (mục 6).
- **Slide dựng bằng `capture`/`append` chuỗi trong Liquid** rồi truyền `slides:`: snippet không tự bọc slide ([carousel-liquid.md](carousel-liquid.md) mục 2). Chú ý `zoom_index` đếm riêng (chỉ ảnh), nhãn zoom "i of zoom_count".
- Ảnh chính: `image_url: width: 1500`, `widths` `360, 540, 720, 1080, 1500` (kiểu Trượt) hoặc `360, 540, 750, 1080, 1500` (kiểu Lưới, FIX-35: ảnh rộng 100vw, máy 412px DPR 1,75 cần 721px nên mức 720 khiến trình duyệt tải bản 1080); media đầu đang hiện `loading: eager` + `fetchpriority: high`; từ media thứ 2 đều `lazy` ở cả hai kiểu (FIX-35: trên điện thoại ảnh hai nằm ngoài màn hình mà tải 88 KB ngay). Quyết theo `forloop` (không theo `section.index`). `sizes`: `main_sizes` (Trượt) hoặc `grid_half_sizes`/`grid_full_sizes` (Lưới).
- Ảnh zoom: `width: 2400`, `widths: '720, 1080, 1440, 1920, 2400'`, `sizes: '100vw'`, `lazy`. `alt` = `media.alt` hoặc tiêu đề sản phẩm.
- Video và video ngoài: in bởi snippet `product-media-video` ([product-media-video-liquid.md](product-media-video-liquid.md)): `video_tag` (`controls`, `autoplay: false`, `preload: 'metadata'`) hoặc `external_video_tag`. Zoom chỉ áp cho ảnh.
- Mô hình 3D (PRD-29, thay quyết định "chỉ hiện `preview_image`" của Biên bản 2026-12-13): block dựng ảnh bìa từ `preview_image` như ảnh thường, rồi truyền vào `render 'product-model', media: media, poster: model_poster, name: media_alt`. Khách bấm thì trình xem mới tải ([product-model-liquid.md](product-model-liquid.md)). Nút AR nhận MỌI mô hình của sản phẩm (`product_models`), không theo màu, và phải là con trực tiếp của `.product-media` vì script tìm carousel từ phần tử cha ([product-model-ar-js.md](product-model-ar-js.md)).
- **Ảnh dự phòng của `video_tag` có `alt=""` (FIX-38).** Filter này sinh thêm một `<img>` cho trình duyệt không phát được video, và `<img>` đó không có `alt` (WCAG 1.1.1). Từ PRD-29 T03b việc chèn nằm trong `snippets/product-media-video.liquid`, bằng `| replace: '<img ', '<img alt="" '`, giống `_product-videos.liquid`. `alt=""` nghĩa là ảnh trang trí. **Bẫy:** `replace` dựa vào chuỗi `<img ` do Shopify sinh ra; nếu Shopify đổi markup, việc chèn mất mà không báo lỗi.

## 5. CSS: nhà của từng quy tắc
| Tầng | Có | Nội dung |
|---|---|---|
| 1 base.css | Chỉ đọc | token `--stf-space-*`, `--stf-size-*`, `--stf-radius-full`, `--stf-border-*`, `--stf-scheme-*`, lớp `.body-sm` |
| 3 snippet | Không (thuộc carousel) | luật thumbnail/gạch chân nằm trong `snippets/carousel.liquid` |
| 4 `{% stylesheet %}` | Có | khung, nút zoom, nhãn ZOOM, ghi đè dialog |
| 5 `{% style %}` | Không | không có giá trị theo instance |

Block chỉnh carousel bằng biến công khai `--stf-carousel-*` (§0.5 luật 3). Class của carousel còn xuất hiện ở ba chỗ: `.product-media__dialog .carousel { position: static }` (xem bẫy), `.carousel--static-wide` làm tổ tiên cho luật của slide lưới, và `.carousel__dot--thumb` trong `:has()` để biết đang có ảnh nhỏ hay chấm. Đổi tên một trong ba ở snippet thì luật ở đây mất tác dụng, không báo lỗi.

Biến carousel mà block đặt:
| Biến | Đặt ở | Giá trị | Mục đích |
|---|---|---|---|
| `--stf-carousel-height` | `.product-media__frame` | `100cqb` | track lấy đúng chiều cao khung (`container-type: size`), ảnh khác tỷ lệ không làm lệch layout |
| `--stf-carousel-controls-end` | `.product-media__frame > *`, từ 48em và khi khung ≥ 18rem | `--stf-product-media-zoom-room` (24 + 44 + 8 = 76px ở cỡ chữ thường) | chừa chỗ nút zoom ở góc dưới phải cho hàng ảnh nhỏ hoặc hàng chấm |
| `--stf-sn-product-model-controls-top` (của snippet `product-model`) | khung có nút zoom và không có ảnh nhỏ; trả về `initial` từ 48em khi khung ≥ 18rem | `--stf-product-media-zoom-room` | hàng nút của trình xem 3D nằm dưới nút zoom đang ở góc trên phải |
| `--stf-od-inset` | `.overlay-dialog--modal.product-media__dialog` | `0px` | dialog phủ toàn viewport (giữ đơn vị vì overlay-dialog trừ nó trong `calc()`) |
| `--stf-carousel-button-size/-sides-inset/-fg/-dim` | cùng selector dialog | size-48 / space-32 / `--stf-scheme-text` / `--stf-scheme-bg-secondary` | nút trước/sau 48px nền xám nhạt, mũi tên tối (P06) |

Biến của chính block, đặt ở `.product-media__frame` (FIX-60). Trước đó nút zoom dùng thẳng `rem`, nên chữ 200% làm nút to gấp đôi và che nút 3D cùng câu lỗi 3D:
| Biến | Công thức | Nghĩa |
|---|---|---|
| `--stf-product-media-zoom-size` | `min(var(--stf-size-44), 17.7cqi)` | cỡ nút zoom. 17,7% của khung 249px (khung hẹp nhất, màn 320px có thanh cuộn) là 44px, nên cỡ chữ thường luôn ra 44px |
| `--stf-product-media-zoom-inset` | `clamp(var(--stf-space-4), 100cqi - 2 * var(--stf-size-120), var(--stf-space-24))` | cách mép: 4px khi khung ≤ 15rem (chữ phóng to), 24px khi khung rộng hơn 15rem ít nhất 24px |
| `--stf-product-media-zoom-room` | inset + size + `--stf-space-8` | chỗ nút zoom chiếm, dùng cho hai biến ở bảng trên |

**Bẫy: đổi cùng lúc.** `min(44px, 17.7cqi)` và mốc `15rem` lặp ở `snippets/product-model.liquid` (`--stf-local-sn-product-model-corner` và `@container` của trạng thái lỗi). Sửa một nơi thì nút 3D và nút zoom lệch hàng hoặc đè nhau, không báo lỗi.

Lý do từng quy tắc (trích từ `{% comment %}` trong file):
- Khung 5/6 = thiết kế 580×695 (P01); nền `--stf-scheme-bg-secondary` (CM2, khác #EFF1F5 của thiết kế vì chưa có token).
- `.product-media__zoom-label`: luôn có hộp cuối cùng (absolute, bên trái nút), chỉ `opacity` 0→1 khi hover/`:focus-visible`: CLS 0 và tên nút vẫn trong cây truy cập (WCAG 2.5.3; `visibility`/`display` sẽ gỡ nó). `pointer-events: none`, không transition (ngân sách byte).
- Ẩn nút zoom ở video: `.product-media__frame:has([aria-current='true'][data-media-type]:not([data-media-type='image'])) .product-media__zoom { visibility: hidden }`: không Tab stop, không lệch layout.
- Zoom ở đỉnh phải dưới 48em, đáy phải từ 48em **khi khung ≥ 18rem** (`@container`). Từ 48em mà khung hẹp hơn 18rem nghĩa là chữ đang phóng to: hàng ảnh nhỏ và nút không đứng cạnh nhau được, nên nút ở lại góc trên phải. Vì sao không ở đáy dưới 48em: dưới 48em hàng thumbnail (tối đa 12 chấm, 288px) rộng cả khung; nút đáy phải sẽ che chấm (WCAG 2.5.8). Chưa có thiết kế mobile.
- `.product-media__zoom-image`: 100% dưới 48em, 55% từ 48em = 711/1303 của P06; hẹp hơn khung để ←/→ thuộc carousel, ↑/↓ cuộn body.
- `.product-media__image { height: 100% }` thắng `height:auto` của `img` trong base.css.
- Lưới (PRD-19a): khung `--grid` có `aspect-ratio: 4 / 5` (video thiết kế 535×667); từ 48em gỡ `container-type`, `aspect-ratio`, `overflow` và nền để lưới cao thêm được. Ô trong `.carousel--static-wide` có `position: relative` (giữ nút zoom), ảnh `object-fit: cover`; video và 3D vẫn `contain` trên nền xám.
- `.product-media__open`: phủ cả ô, `cursor: zoom-in`; focus vẽ vào TRONG (ô có thể sát mép màn hình) bằng viền sáng cộng bóng tối, để một trong hai đạt 3:1 trên mọi ảnh.

**Bẫy.**
- **`text-transform: uppercase` của nhãn ZOOM dựa thứ tự bundle với `.body-sm`** (cùng độ đặc hiệu một class, block nạp sau). Ghi nợ P2.
- **`.product-media__dialog .carousel { position: static }`** để nút `sides` canh giữa dialog thay vì giữa nội dung cao đang cuộn. Đổi `position` của `.carousel` ở snippet là gãy.
- Selector hai class ghi đè `.overlay-dialog--modal` (width) và `.overlay-dialog` (max-height) không cần `!important`, không phụ thuộc thứ tự bundle.

## 6. Khả năng truy cập
| Mục | Hiện trạng | Nguồn |
|---|---|---|
| Thumbnail | `<button>` có `aria-label` "Go to slide i of N", `aria-current` | carousel; T01a-N1 |
| Nút zoom (Trượt) | `<button>`, `min(44px, 17.7cqi)`: 44×44 ở cỡ chữ thường, theo bề rộng khung khi chữ phóng to (mục 5), `aria-haspopup="dialog"`, tên "Zoom" | T02/T04, code |
| Mô hình 3D | tên nút, focus, phím, trạng thái lỗi: [product-model-liquid.md](product-model-liquid.md) mục 5 | PRD-29 |
| Nút zoom (Lưới) | mỗi ảnh một nút, tên "Zoom image i of N", không nút ở video | T01-A1, T03-N2 |
| Lưới từ 48em | không còn thông báo là carousel/slide, track không nhận Tab, Tab đi qua các nút theo thứ tự nhìn | T03-A1 |
| Focus nút lưới, số đếm | đạt ngưỡng (số đo ở mô tả PR T02) | T02-A1 |
| Iframe video ở slide khuất (đã sửa FIX-38) | slide có `iframe` mang `inert` khi không phải slide hiện tại, nên Tab không vào được ([carousel-slider-js.md](carousel-slider-js.md) mục 16) | FIX-38 |
| `<img>` dự phòng của video | `alt=""` (mục 4) | FIX-38 |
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
| CSS block | số 17a: 2.300 B min | **3.728 B min / 1.112 B gzip** (57ea2c95; 17a: 2.300 / 775) |
| CSS carousel | số 17a: 5.450 / 1.410 | **11.996 B min / 2.470 B gzip** (57ea2c95; 17a: 5.447 / 1.410) |
| JS lúc tải product | trần 16 KB gzip đã bỏ (2026-12-17), chỉ ghi số đo | 15.518 B min / 6.708 B gzip (còn dư 866 B so với 16 KB bản min: 17b/17c nạp lười form mua) |
| Ảnh đầu (LCP) | eager, `fetchpriority=high` | chọn 1080 @375 DPR3, 720 @1440 (`docs/perf/main-product-t06.json`) |
| Ảnh zoom trước khi mở | 0 | 0 |
| CLS | ≤ 0.1 | 0 (`.main-product`); hover 0 |
Lighthouse thật: mốc template sau 17c (chưa đo).
Hai số CSS in đậm đo 2026-12-26, chạy từ `tools/`: `node qa/css-size.cjs ../blocks/_product-media.liquid ../snippets/carousel.liquid`.

**PRD-19a (2026-12-22).** Điều kiện: Lighthouse 5 lượt, lấy trung vị, proxy H2 + REPLAY 300 ms, chặn script nền tảng Shopify, trang sản phẩm 12 ảnh. Các số ở bảng trên là của 17a, đo trước khi có lọc và lưới.
| Kiểu, thiết bị | Perf | A11y | LCP | TBT | CLS |
|---|---|---|---|---|---|
| Lưới, mobile (sau FIX-35) | 96 (95–97) | 100 | 2540 ms (2156–2751) | 6 | 0 |
| Trượt, mobile | 96 (95–97) | 100 | 2502 ms | chưa đo | 0 |
| Lưới, desktop (sau FIX-35) | 97 (96–98) | 100 | 1131 ms (1037–1339) | 0 | 0,001 |
| Trượt, desktop | 98 (97–98) | 100 | 1026 ms (983–1103) | 0 | 0,01 |

Trượt mobile trước khi sửa: Perf 96, LCP 2495 ms. Trước FIX-35, lưới mobile: Perf 93, LCP 2901 ms. Nay ngang kiểu Trượt đo cùng lượt (2488 ms); cả hai sát mục tiêu 2,5 s, dao động theo lượt.

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| 0 media | khung giữ tỷ lệ (5/6; lưới 4/5 dưới 48em) với `placeholder_svg_tag`, không carousel, không zoom |
| 1 media | không điều khiển, không `<script>` carousel (chỉ thẻ phần tử); slide không có `role`, `aria-roledescription`, `aria-label` (FIX-74) |
| Nhiều media (10–12) | thumbnail hiện tối đa 8, còn lại cuộn ngang; mobile: chấm |
| Có video | slide video với `controls`; zoom ẩn khi thumbnail đang chọn là video/3D; dialog chỉ chứa ảnh |
| Chỉ video | `zoom_count = 0` nên không in nút |
| Variant chọn có `featured_media` | media đó đứng đầu nếu nằm trong tập đang hiện |
| Có media khớp màu | chỉ hiện media khớp (xét 50 media đầu) |
| Có media khớp màu, không mô hình 3D nào khớp | media khớp cộng mọi mô hình 3D |
| Không media nào khớp màu | hiện đủ, như không lọc |
| Có mô hình 3D | slide là ảnh bìa với nút mở 3D; nút AR in ẩn dưới khung, script chỉ hiện khi máy mở được AR |
| Lưới, số media lẻ | media cuối chiếm cả hàng |
| Lưới, 1 media | không số đếm; slide như hàng "1 media" |

## 9. Hạn chế đã chấp nhận (nợ)
1. **`show_thumbnails` tắt → nút zoom còn ở slide video.** Chấm thường không có `data-media-type` nên luật `:has` không bắt được; bấm mở ảnh đầu (Biên bản 2026-12-14, T04).
2. **Slide kề tải sớm.** Slide 2+ vẫn `loading=lazy` nhưng trình duyệt tải trước slide kề trong track ngang (375: 6 ảnh; 1440: 4 + thumbnail). Biên bản 2026-12-14 "A". Lighthouse mốc template xác nhận; bị gắn cờ thì xét lazy bằng JS.
3. **Focus rơi `body` khi đóng zoom rồi vuốt sang video** (nút zoom bị ẩn). P2 ghi nợ.
4. **Số 47 và 40 lặp ở Liquid và CSS** (mục 10).
5. Viền nút zoom ≈ 1,05:1 trên nền khung (cần designer; báo cáo).
6. Chưa kiểm: Firefox/WebKit cho Tab hết vòng, text spacing 1.4.12.
7. LCP mobile của cả hai kiểu sát 2,5 s (mục 7): thêm ảnh hay CSS lúc tải thì đo lại.
8. ~~Tab vào iframe video ngoài khung dưới 48em~~ Đã sửa ở FIX-38. Còn lại: hai trường hợp hiếm về focus ở [carousel-slider-js.md](carousel-slider-js.md) mục 16.3; chưa kiểm sản phẩm có video tải lên thật.
9. Bấm màu rồi mở zoom trước khi phản hồi về (0,5–0,7 s): gallery bị thay nên dialog đóng (backlog, chưa làm).
10. Luật khớp màu có 2 bản ([media-for-color-liquid.md](media-for-color-liquid.md) mục 0).

## 10. Ràng buộc đổi cùng nhau
| Số / quy ước | Nơi 1 | Nơi 2 | Hậu quả khi lệch |
|---|---|---|---|
| **47** (cột media từ 48em) | biến `media_column_percent` trong block (đầu file, dựng `main_sizes`) | CSS `.main-product` trong `sections/main-product.liquid` | ảnh sai cỡ, không báo lỗi |
| **40** (2 × `--stf-space-20`, lề mobile) | biến `mobile_page_margins_px` trong block | `padding` `.main-product` (`--stf-layout-padding`, `sections/main-product.liquid` + base.css) | như trên dưới 48em |
| Trượt: nút `.product-media__zoom` là ANH EM của carousel nguồn. Lưới: nút nằm TRONG `.carousel__slide` | markup block | `followSource()` trong `assets/carousel-slider.js` | mở zoom sai ảnh |
| % cột lưới 55 / 70 | `grid_half_sizes`, `grid_full_sizes` | CSS `.main-product--grid` trong `sections/main-product.liquid` | ảnh sai cỡ, không báo lỗi |
| `data-media-key` trên `.product-media` | block | `swapGallery()` trong `assets/main-product.js` | đổi màu mà gallery không đổi |
| `data-media-id` trên slide chính và slide zoom | block | `followSource()` | như trên |

## 11. Phạm vi ảnh hưởng
Gọi: `snippets/media-for-color.liquid`, `snippets/product-media-video.liquid` (dùng chung với `sections/quick-view.liquid`), `snippets/product-model.liquid` (`sections/quick-view.liquid` cũng gọi, PRD-29 T03c), `snippets/product-model-ar.liquid` (chỉ block này), `snippets/carousel.liquid` (×2: gallery + zoom), `snippets/overlay-dialog.liquid` (modal, `class`, `content`), `snippets/icon.liquid` (`plus`, đọc `assets/plus.svg`). Locale: `product_media.*`, `carousel.*`, `accessibility.close`. Đổi các file này phải kiểm lại trang sản phẩm. Chi tiết trong [impact-map.md](impact-map.md).

## 12. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; `node tools/qa/stylesheet-comments.cjs` → 0 chú thích; theme dev upload 200.
2. Sản phẩm 8 ảnh, 1440: 8 ô thumbnail hiện, ô đầu `aria-current="true"` có gạch chân; bấm ô 3 → slide 3; request `carousel-slider.js` = 1.
3. Sản phẩm 1 ảnh: 0 ô thumbnail, 0 `<script>` carousel-slider. Sản phẩm 0 media: placeholder, không lỗi Liquid.
4. Ảnh đầu: `loading="eager"` + `fetchpriority="high"`; `currentSrc` 720 @1440, 1080 @375 DPR3; 0 request ảnh `-zoom` trước khi mở dialog.
5. Rê chuột vào nút zoom: nhãn "ZOOM" hiện bên trái, CLS 0, rect nút không đổi.
6. Bấm zoom ở slide 4: dialog mở tại ảnh 4 (khớp `data-media-id`); Esc → focus về nút zoom (1440 và 375).
7. Sản phẩm có video: thumbnail video đang chọn → nút zoom `visibility: hidden`; `enable_zoom` tắt → không nút, không dialog.
8. axe 0 vi phạm ở nghỉ / Tab / dialog mở (1440 và 375); zoom 400% không cuộn ngang (`scrollWidth` ≤ 320).
9. Đo CSS block bằng `css-size.cjs`: hiện 3.728 B min / 1.112 B gzip; tăng thì ghi lý do. JS lúc tải product: ghi số đo, không có trần.
10. Sau khi đổi `snippets/overlay-dialog.liquid` hoặc `snippets/carousel.liquid`: mở lại dialog zoom và gallery (mục 5 bẫy).
11. Kiểu Lưới, sản phẩm 5 ảnh, 1440: hàng 2+2+1, 5 nút `.product-media__open` tên khác nhau, ảnh 1 `eager`+`high`, ảnh 2–5 `lazy`; 412px DPR 1,75 ảnh 1 tải bản 750; 375: số "1/5", 0 chấm.
12. `strappy-back-midi-dress`, chọn lần lượt 3 màu: 6 ảnh (Red), 6 (Ivory), 5 (Black); đổi size cùng màu: node gallery giữ nguyên; scrollY lệch ≤ 1px.
13. (FIX-38) 375, sản phẩm có video ngoài (`/products/qa-video`): slide video khuất có `inert`, bấm Next tới nó thì hết; sản phẩm có video tải lên: mọi `<img>` trong `video_tag` có `alt=""`.
14. (PRD-29) `/products/qa-3d`, chưa bấm: mỗi mô hình 1 `<product-model>`, 1 `<product-model-ar>`, 0 request `product-model.js`. Chữ 200% ở 320, 375, 768: nút zoom không đè nút 3D, câu lỗi 3D hay hàng chấm.

Cập nhật tài liệu này khi: thêm setting, đổi `sizes`/số 47/40/55/70, đổi luật lọc hay `data-media-key`, đổi hợp đồng nút zoom ↔ `follow`, đổi trần byte, hoặc designer xác nhận các giá trị tự chọn.

## Câu hỏi mở
| Câu hỏi | Ai trả lời |
|---|---|
| Nhãn ZOOM đặt bên TRÁI nút, nền `--stf-scheme-bg-secondary`, hoa, đệm 12, cách 4, không fade: lựa chọn riêng của người làm; P05 để nhãn bên phải dấu "+" (sẽ để khung cách mép 24) | designer |
| Vị trí nút zoom trên mobile (đỉnh phải) chưa có thiết kế | designer |
| Nền khung `--stf-scheme-bg-secondary` thay cho #EFF1F5 (CM2); tỷ lệ khung 5/6; ảnh zoom 55%; viền nút zoom ~1,05:1 | designer / chủ dự án |
| Lý do chọn `container-type: size` + `100cqb` thay vì `aspect-ratio` trên ảnh: chú thích file nêu lợi ích (CLS 0 khi ảnh khác tỷ lệ), không có Biên bản riêng | chủ dự án nếu cần ghi nhận |
| Block làm hai việc nhẹ (dựng slide + dựng dialog zoom); kế hoạch §6b coi là một trách nhiệm "media → slide/thumbnail/zoom". Có tách snippet khi 17b/17c thêm tính năng không? | lead |
