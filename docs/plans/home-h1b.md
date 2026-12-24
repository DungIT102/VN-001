# home-h1b (PRD-23): `media-columns`, `image-with-text`

## 0. Biên bản chốt
- Nguồn đã chốt (người dùng 2026-12-23): `docs/plans/reference-home-cart.md` mục 2, dòng 2 và 3. Biên bản chung: `docs/plans/home-h1.md` mục 0.
- 2026-12-24, lead chốt theo quyền tự quyết ngày 24-12: ba quyết định dưới đây.
- Theme Store (tra 2026-12-24): section ảnh kèm chữ là nội dung thông thường, không thuộc danh sách cấm.
- Thiết kế đã xem: `Home__Desktop.mp4` giây 24–27 (hai ảnh sát nhau, mép tới mép, chữ giữa ở dưới), 76–81 (ảnh trái, chữ giữa cột phải); `Home__mobile.mp4` giây 8–20 (vuốt ngang), 92–96.

| Chữ của mỗi mục | Được | Mất |
|-|-|-|
| **A. Setting ngay trong mục: heading, text, link label, link (chọn)** | Cả thẻ bấm được mà chỉ MỘT link, một tên, một điểm Tab; merchant sửa ở một chỗ | Không kéo thêm block lạ vào mục |
| B. Block lồng `header-text`, `text-link` | Tự do hơn | Ảnh muốn bấm được phải thêm link thứ hai không tên; thêm một cấp trong sidebar |

| Vuốt trên điện thoại | Được | Mất |
|-|-|-|
| **A. Cuộn ngang bằng CSS `scroll-snap`, ló một phần mục sau (chọn)** | 0 JS, 0 request | Không có nút mũi tên trên điện thoại |
| B. Snippet `scroll-row` | Có mũi tên | Nạp JS, đầu hàng riêng không hợp bố cục mép tới mép |

| Ảnh đứng yên khi cuộn | Được | Mất |
|-|-|-|
| **A. `position: sticky` cho ảnh trong hàng của nó (chọn, đã chốt 23-12)** | 0 JS, đọc trọn vẹn mọi hàng | Chỉ thấy khi cột chữ cao hơn ảnh; không có hiệu ứng ảnh chồng lên nhau |
| B. Đổi ảnh theo vị trí cuộn | Giống video | Cần JS, khó cho trình đọc |

Hệ quả A: hàng phải đủ cao để ảnh có chỗ đứng yên. Bật setting thì mỗi hàng trên màn hình rộng cao tối thiểu bằng ảnh cộng một đoạn đệm; task-planner nêu con số và cách làm, không được tạo khoảng trắng quá nửa màn hình. Không đạt thì báo lead bỏ setting này.

## 1. AC của block
- N1: `media-columns` 1–4 mục, chia đều một hàng từ 768 px; sát nhau hoặc có khoảng cách; ba dáng ảnh; điện thoại vuốt hoặc xếp dọc.
- N2: `image-with-text`: ảnh trái, phải, so le; điện thoại ảnh luôn ở trên chữ và thứ tự DOM là ảnh rồi chữ.
- N3: cả thẻ bấm được khi có link; không link thì không có gì trông như bấm được; có link mà thiếu nhãn thì vẫn có tên (tiêu đề).
- N4: thiếu ảnh: editor hiện khung chờ, ngoài trang thật không in khung ảnh trống; mục trống hẳn không in.
- A1: axe 0; thứ tự tiêu đề; focus thấy đủ, không bị cắt trong hàng cuộn; hàng cuộn dùng được bằng bàn phím kể cả khi không mục nào có link; 320 px và zoom 400 % không cuộn ngang trang.
- P1: đứng đầu trang: chỉ ảnh đầu `eager` + `fetchpriority="high"`, ảnh khác không tranh; vị trí > 3: lazy hết. `sizes` đúng (ảnh tải ≤ 1,5 lần cần thiết ở 375 DPR 2 và 1440). CLS ≤ 0,01. 0 JS.
- R1: theme check 0 error, `validate_theme` sạch, naming FAIL=0.

**Issue:** Merchant cần khối ảnh lớn dẫn tới bộ sưu tập và khối kể chuyện ảnh cạnh chữ trên trang chủ, như trang mẫu.

## 2. File
| File | Việc |
|-|-|
| `sections/media-columns.liquid`, `blocks/_media-column.liquid` | mới |
| `sections/image-with-text.liquid`, `blocks/_image-text-row.liquid` | mới |
| `snippets/media-caption.liquid` | mới: tiêu đề, chữ, link của một mục; hai block trên dùng chung |
| `locales/en.default.schema.json`, `locales/en.default.json` | thêm khóa |
| `templates/index.qa-home-h1b.json` | fixture, gitignored |

## 3. Cây block
- `media-columns`: static `header-text` (id `heading`, preset để trống nội dung vì thiết kế không có tiêu đề) + `_media-column` (tối đa 4 hiện trên một hàng; mục thứ 5 trở đi xuống hàng). Preset 2 mục.
- `image-with-text`: `_image-text-row`; preset 1 hàng. Không có block tiêu đề section (dùng `rich-text` phía trên nếu cần).

## 4. Schema
| Setting | Kiểu, mặc định | Lý do |
|-|-|-|
| `media-columns`: `image_ratio` "Image shape" | Portrait / Square / Landscape, **Portrait** | khác nhau từng section |
| `mobile_layout` "On phones" | **Swipe** / Stack | như trên |
| `gap` "Space between images" | checkbox, **tắt** | như trên |
| `image-with-text`: `image_side` "Image side" | **Left** / Right / Alternate | như trên |
| `sticky_image` "Keep image in view while scrolling" | checkbox, **tắt**; `info` nói chỉ có tác dụng trên màn hình rộng khi chữ dài hơn ảnh | như trên |
| Block: `image`, `heading`, `text`, `link_label`, `link`; hàng ảnh chữ thêm `subheading` | nội dung | |
| Cả hai section: `color_scheme` | có sẵn | |
Chữ thay thế của ảnh lấy từ ảnh trong thư viện (`image.alt`); ảnh trang trí để trống thì in `alt=""`.

## 5. Hợp đồng DOM
- Danh sách mục là `<ul>`/`<li>` khi ≥ 2 mục nếu cấu trúc block cho phép; không thì `div`. Tiêu đề mục `h3` nếu section có tiêu đề, không thì `h2`: section không báo xuống được cho block con, task-planner chọn cách đúng thứ tự nhất, nêu Được/Mất.
- Link: một `<a>` duy nhất ở nhãn link (snippet `text-link`), phủ cả thẻ bằng `::after` trên chính `<a>`, qua class riêng truyền cho `text-link` (không sửa CSS của `text-link`). Không link thì không có `<a>`.
- Ảnh: `image_tag` đủ `width`, `height`, `widths`, `sizes`, `alt`; khung `aspect-ratio` có sẵn chỗ. Ảnh đầu: block in token, section thay (block thường không nhận được tham số).
- `image-with-text` giữ tỉ lệ gốc của ảnh, có trần chiều cao.

## 6. CSS
Tầng 4 (`{% stylesheet %}`); không `{% style %}`. Không khuếch đại ảnh khi rê chuột ngoài `transform`, chỉ trong `(hover: hover)`, tôn trọng giảm chuyển động. `media-columns` mép tới mép (không `page-width`).

## 6b. Module
Section: bố cục. Block: một mục và ảnh của nó. `media-caption`: chữ và link. Không module nào đọc class của module khác; truyền qua tham số `{% doc %}`.

## 7–9. JS, ảnh, ngân sách
0 JS. CSS ≤ 3,5 KB min cho năm file (trần ước tính, chốt sau lần đo đầu). DOM ≤ 15 node mỗi mục.

## 10–11. Ảnh hưởng, kiểm thử
Không sửa file dùng chung. Đo LCP khi section đứng đầu trang và ở vị trí 3 trang chủ (perf-auditor một lượt, vì ảnh có thể là LCP → đường ĐẦY ĐỦ). Fixture: 1, 2, 3, 5 mục; thiếu ảnh; chữ dài; không link; hai instance; ảnh dọc và ngang lẫn lộn; `sticky` bật với chữ ngắn và chữ dài.

## 12. Rủi ro
Ảnh lớn đứng đầu trang trên điện thoại: LCP phụ thuộc `sizes`; đo trước khi merge, tăng thì sửa trước.
