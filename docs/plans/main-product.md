# Kế hoạch đã chốt: main-product — gallery + zoom (PRD-17a)

Cụm: `docs/plans/pre-order-product.md` (Biên bản cụm, AC-B1..B7, §6b, §10) · Spec: `docs/specs/pre-order-product.md` mục 2.1, 2.2, 13 (P01, P05, P06) · Lộ trình: `docs/tasks/_roadmap.md` dòng 17a.

## 0. Biên bản chốt
- **2026-12-13, người dùng "chốt theo đề xuất" = A + Z1 + 3 mặc định.**
- Gallery **A: dùng lại `snippets/carousel.liquid`**, thêm kiểu thumbnail (chấm hiện bằng ảnh nhỏ, đè đáy khung, gạch chân ô đang chọn). Được: một nguồn code carousel, scroll-snap đã kiểm a11y, `carousel-slider.js` có sẵn (≈1,9 KB gzip, chỉ nạp khi ≥ 2 slide). Mất (chấp nhận): sửa snippet dùng chung 3 nơi → kiểm hồi quy announcement-bar, slideshow, quick view. Loại B (gallery riêng không JS: lặp logic carousel, §0.5 P1; gạch chân không theo khi vuốt), C (lưới dọc: lệch thiết kế).
- Zoom **Z1: dialog toàn màn hình mở bằng lệnh HTML gốc (`command="show-modal"`, fallback `overlay-dialog.js` có sẵn), bên trong là carousel (snippet carousel) có trước/sau; ảnh lớn trong khung cuộn được để xem chi tiết.** Mất (chấp nhận): không có mức phóng 1x→3x, không setting "Max zoom level". Loại Z2 (bấm phóng 3x + kéo bằng JS: +1,5–2 KB, đổi hợp đồng "zoom không JS").
- Mặc định đã chốt: (1) setting mới CHỈ "Hiện thumbnail" và "Bật zoom"; KHÔNG làm Desktop media layout (Grid/Grid 2x2), kiểu điều khiển Lines/Dots/Numbers, autoplay/loop video, Product media width (cố định 47% theo spec, không setting); có thiết kế thì thêm sau. (2) Video/3D hiện trong carousel bằng thẻ media chuẩn của Shopify, không tự phát; zoom chỉ áp cho ảnh. (3) Mobile: cùng carousel, ẩn thumbnail, dùng chấm có sẵn; mở lại khi có ảnh designer.
- 2026-12-13 người dùng "ok" 3 mặc định: (1) trần CSS carousel 4.950 B min / 1.360 B gzip (đo T01a sau 3 vòng sửa: 4.928 / 1.341; tăng do gạch chân + chỗ cho vòng focus — a11y); (2) tạo sp thử `qa-no-media`, `qa-video` tag `qa-test` (xóa trước dev → staging); (3) 3D = `preview_image`, 0 JS.
- 2026-12-13 người dùng "ok": trần CSS carousel 4.950 → 5.000 B min, gzip giữ 1.360 (T02 LƯU Ý 4: gạch chân ô thumb chọn 1:1 trên ảnh tối → thêm vạch sáng `box-shadow` 2px; đo 4.987 / 1.353; a11y 1.4.11 đứng trên byte).
- 2026-12-13 người dùng "đồng ý" phương án A (T02 fidelity 3 P1): carousel biến thể thumbnails ≥ 48em canh trái, ẩn prev/next hàng đáy, chừa chỗ nút zoom, ô 56×72; nút sides dialog 48 nền sáng qua biến `--stf-carousel-*`; trần CSS carousel → ~5.250 B min (gzip chốt sau đo).
- 2026-12-14 người dùng "ok" (T04): (1) trần CSS block `_product-media` 2.300 B min (đo 2.297/787 gzip sau nhãn ZOOM + ẩn zoom ở video; ≤ 20% CLAUDE §14); (2) chấp nhận giới hạn P2: `show_thumbnails` tắt → chấm không có `data-media-type` → nút zoom vẫn hiện ở slide video (bấm mở ảnh đầu); gom vào FIX carousel sau nếu cần. Nhãn ZOOM bên trái nút, không fade: chờ designer.
- 2026-12-14 người dùng "A" (T06): slide 2+ giữ `loading=lazy`; trình duyệt tải sớm slide kề trong track ngang (đo 375: 6 ảnh, 1440: 4 + thumb) được chấp nhận, AC-T06-P1 sửa khớp AC-A3 (0 JS thêm; Lighthouse mốc template xác nhận, bị gắn cờ thì xét lazy bằng JS). `sizes` mobile sửa `calc(100vw - 40px)` (lề 2×space-20).
- 2026-12-14 người dùng "đồng ý": trần CSS carousel 5.450 B min / 1.410 B gzip, block `_product-media` 2.000 B min (đo sau vòng sửa 1 T02: 5.447/1.410, 1.958; tăng do biến thể thumbnails + nút dialog 48 = sửa 3 P1 fidelity; ≤ 20% CLAUDE §14).
- Ngân sách JS: `carousel-slider.js` có sẵn tính vào JS lúc tải của product khi ≥ 2 media (đã nêu ở "Được" của A); trần "+≤ 1 KB" của kế hoạch cụm §9 áp cho CODE MỚI. Trần cứng: tổng JS lúc tải product ≤ 16 KB gzip.

## 1. AC của block (17a)
- AC-A1 (N) Cho `templates/product.json` có `main-product`, sản phẩm ≥ 2 ảnh: carousel có thumbnail đè đáy khung (desktop); bấm/Enter thumbnail → slide tương ứng; thumbnail đang chọn có gạch chân và `aria-current`; vuốt/Next đổi slide thì thumbnail theo. 1 media: không điều khiển, không request `carousel-slider.js`. 0 media: ô giữ chỗ cùng tỷ lệ, không lỗi.
- AC-A2 (N, a11y = AC-B3 cụm) Nút zoom (tên truy cập đủ, ≥ 24×24, nhãn "ZOOM" khi hover không đổi kích thước layout) mở dialog toàn màn hình tại ảnh đang xem; focus vào dialog; Esc/nút đóng trả focus về nút zoom; trước/sau đổi ảnh; ảnh lớn cuộn được bằng chuột/cảm ứng/bàn phím; tôn trọng reduced-motion. "Bật zoom" tắt hoặc slide là video/3D: không có nút zoom.
- AC-A3 (perf) Ảnh media đầu eager + `fetchpriority="high"`, `sizes`/`widths` đúng bề rộng 47% desktop / 100% mobile; ảnh còn lại và thumbnail lazy; ảnh trong dialog zoom KHÔNG tải trước khi mở; CLS ≤ 0.1 (aspect-ratio giữ chỗ); JS mới lúc tải 0 B ngoài `carousel-slider.js` có sẵn.
- AC-A4 (a11y) axe 0 vi phạm mọi mức ở nghỉ / Tab / dialog mở, 1440 và 375; thumbnail là `<button>` có tên ("Ảnh i/N" qua `t`); thứ tự Tab hợp lý; forced-colors thấy ô đang chọn; tương phản nút zoom/trước/sau ≥ 3:1 theo token scheme.
- AC-A5 (hồi quy) Slideshow (home), announcement-bar, quick view (collection) không đổi: markup/điều khiển như trước khi không truyền tham số thumbnail; lặp lại bộ kiểm FIX-17 (320/375/1440).
- AC-A6 (R) Đúng 2 setting mới; khóa `t:` có ở locale schema; theme check 0 error, validate_theme sạch; §0.5 (snippet carousel giữ một trách nhiệm, thumbnail là tham số không phải bản sao); preset trùng default 0.
- Issue 5W1H: Ai: khách xem sản phẩm; Gì: gallery + zoom trang sản phẩm; Ở đâu: `templates/product.json`; Khi: sau FIX-19; Vì sao: chưa có PDP; Thế nào: A + Z1.

## 2. File, chủ sở hữu (task-planner cắt task)
| File | Việc | Chủ |
|---|---|---|
| `sections/main-product.liquid` (mới) | section 2 cột (media 47%), `color_scheme`, static block media; chỗ cho static block 17b/17c | liquid + css |
| `blocks/_product-media.liquid` (mới, riêng tư) | dựng slide (ảnh `image_tag`, video/3D `media_tag`), thumbnail, nút zoom, dialog zoom; 2 setting | liquid + css |
| `snippets/carousel.liquid` (sửa) | tham số tùy chọn cho thumbnail (HTML theo thứ tự slide); không truyền thì y như cũ | liquid + css |
| `assets/carousel-slider.js` (sửa nếu cần) | thumbnail dùng chung cơ chế chấm; mở zoom tại slide đang xem nếu cần — chỉ khi Liquid/CSS không đủ, ≤ +150 B gzip | js |
| `snippets/overlay-dialog.liquid` (dùng lại, sửa chỉ nếu thiếu biến thể toàn màn hình) | vỏ dialog zoom | liquid + css |
| `templates/product.json` (mới) | đặt `main-product` | liquid |
| `locales/en.default.json`, `locales/en.default.schema.json` | nhãn thumbnail/zoom/đóng/trước/sau; nhãn 2 setting | liquid |

## 3–4. Cây block, setting
- `main-product` → static `_product-media` (id `media`). Preset chỉ ghi giá trị khác default.
- Dùng lại: `color_scheme` (section), token radius (`radius_*`), preset chữ. Mới (block media): `show_thumbnails` checkbox default true; `enable_zoom` checkbox default true — vì sao không toàn cục: thuộc riêng gallery trang sản phẩm, merchant cần tắt từng template.

## 5–7. Hợp đồng
- DOM: id theo `section.id`/`block.id` (nhiều instance an toàn); dialog zoom id riêng; nút zoom `command="show-modal" commandfor=<dialog id>`; class BEM `product-media__*`; không đổi class/`data-*` hiện có của carousel (đổi = gãy `carousel-slider.js`).
- JS: không custom element mới; `carousel-slider.js` giữ hợp đồng cũ, chỉ mở rộng nếu thật cần (ghi lý do). J1 (T03, 12-14): carousel `data-carousel-follow` trong dialog nghe `overlay:open`; nguồn = phần tử `[commandfor=<dialog id>]` ĐẦU TIÊN theo thứ tự DOM (nút zoom phải đứng trước nút đóng trong dialog; thêm `[command=show-modal]` vượt trần byte), carousel nguồn là ANH EM của nút đó (cùng cha `.product-media__frame`), đọc hook công khai `index`/`slides[].dataset.mediaId`. Bọc nút zoom hay tách khỏi carousel = gãy follow.
- CSS: snippet carousel sở hữu luật thumbnail (tầng 3); bố cục 2 cột và vỏ zoom trong block/section (tầng 4); không `{% style %}` nếu không có biến theo instance. Token thiếu (spec CM2, CM13, CM14, CM16, CM19) → `docs/foundation-requests.md`, dùng gần nhất có sẵn.

## 6b. Module và trách nhiệm
| Module | Trách nhiệm | Giao diện |
|---|---|---|
| `carousel.liquid` + `carousel-slider.js` | khung trượt + điều khiển (chấm hoặc thumbnail) | `{% doc %}` params; `data-carousel*` |
| `_product-media` | chọn media của sản phẩm → slide, thumbnail, zoom | setting block |
| `main-product` | lấy `product`, bố cục cột | static blocks |

## 9. Ngân sách
CSS: task-planner ước tính (CLAUDE §14), chốt sau lần đo đầu; carousel hiện có trần 3.550 B (Biên bản FIX-17) → đề xuất trần mới kèm lý do. JS mới lúc tải 0 B (+≤ 150 B nếu sửa carousel-slider). DOM: ≤ 8 thumbnail hiển thị. Request: 0 mới ngoài carousel-slider khi ≥ 2 media.

## 10. Phạm vi ảnh hưởng
`snippets/carousel.liquid`, `assets/carousel-slider.js` (R2: slideshow, announcement-bar, quick view); `snippets/overlay-dialog.liquid` nếu sửa (mọi dialog). Kiểm theo `docs/impact-map.md` dòng 14–25.

## 12. Rủi ro
Mở zoom đúng slide đang xem có thể cần vài dòng JS → đặt trong carousel-slider (đã nạp), không file mới. Gallery mobile chưa có thiết kế. Lighthouse product đo thật ở mốc template sau 17c.
