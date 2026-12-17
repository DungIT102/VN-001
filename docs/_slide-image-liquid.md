# _slide-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_slide-image.liquid`
Liên quan: [slideshow-liquid.md](slideshow-liquid.md) · [slide-frame-liquid.md](slide-frame-liquid.md) · [_slide-video-liquid.md](_slide-video-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/slideshow.md`

Block riêng tư (tên bắt đầu bằng `_`: chỉ block cha khai đích danh mới thêm được) cho một slide ảnh của `slideshow`. Viết tay. Nó chỉ lo phần riêng của ảnh (setting ảnh, tính LCP, tính tỉ lệ), còn khung slide do snippet [slide-frame-liquid.md](slide-frame-liquid.md) vẽ. Block này **thay `_slide` cũ** (cùng với `_slide-video`).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư |
| Nơi dùng | `sections/slideshow.liquid` (`"blocks": [{ "type": "_slide-image" }, …]`); `templates/index.json` |
| Mã PRD | PRD-11 (đổi hướng 2026-12-05) |
| JS | Không |
| CSS riêng | Không có `{% stylesheet %}` (R02: không luật riêng) |
| Ngân sách | Cộng chung CSS slideshow ≤ 3.920 B min; trang chỉ slide ảnh 2.840 B |

## 0b. Trước khi sửa tay
- Nguồn sự thật: code; Biên bản `docs/plans/slideshow.md` (2026-12-05); hợp đồng ở `docs/tasks/slideshow.md` mục 6.4.
- **`_slide` đã bị xóa.** Template nào còn `"type": "_slide"` sẽ lỗi. Grep hiện không còn trong `templates/`, `sections/`, `config/` của repo. **Theme A/B 192388989224 chưa chuyển:** không đẩy code này lên đó trước khi chuyển template ở đó.
- Giữ nguyên id setting `image`: đổi id là merchant mất ảnh, Shopify không báo lỗi.

## 1. Vì sao tách thành block riêng
**Vấn đề.** `_slide` cũ gom setting ảnh và video trong một block, trong khi ảnh thiết kế 04/05 cho thấy mỗi loại có bộ setting riêng.
**Giải pháp.** `_slide-image` chỉ có setting ảnh; phần chung ở snippet (người dùng "Chốt 3 theo đề xuất", 2026-12-05).
**Ưu điểm.** Editor nhãn "Image"/"Video" rõ; không setting thừa. **Nhược điểm.** Schema chung (link, nội dung, vị trí, lớp phủ) lặp ở hai block; sửa phải sửa cả hai. **Cách khác.** Một block `_slide` chung: bỏ theo quyết định trên.

## 2. Setting
Mặc định in đậm. Mọi setting có hiệu lực **Ngay** (đọc ở block hoặc snippet).

| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu |
|---|---|---|---|
| `image` | Ảnh slide | image_picker | `<picture>` (LCP slide 1), tỉ lệ `adapt` |
| `mobile_image` | Ảnh < 48em | image_picker, tùy chọn | `<source media>` |
| `link` | Link slide | url | Link bọc ảnh (snippet) |
| `content_width` | Rộng cột chữ | xs 320 · sm 480 · **md 576** · lg 768 · xl 1024 px | `slide--w-*` |
| `content_position_desktop` | Vị trí chữ ≥ 48em | 9 vị trí, **middle_center** | `data-pos` |
| `content_position_mobile` | Vị trí chữ < 48em | 9 vị trí, **middle_center** | `data-mpos` |
| `overlay_color` | Màu lớp phủ | color, **#000000** | `--stf-slide-overlay-color` (chỉ khi khác) |
| `overlay_opacity` | Độ đậm | range 0–80 bước 10 %, **60** | `--stf-slide-overlay-opacity` |

Khối con: `header-text`, `header-button` (`"blocks": [{ "type": "header-text" }, { "type": "header-button" }]`). Preset: `header-text` (`subheading: ""`, ảnh không có dòng phụ) + `header-button` chứa 1 `button`. Slide 1 h1: preset của **section** đặt `heading_tag: h1` cho slide đầu; slide thêm bằng "Add block" dùng h2 mặc định.

## 3. Cách block làm việc
1. **Thứ tự slide:** vòng `for sibling in section.blocks` tìm vị trí của `block.id` (Biên bản 2026-12-04: "đã thử, ĐẠT"). Vị trí 0 hoặc > 5 → không render gì (tối đa 5 slide; theme block không có `max_blocks`, CLAUDE.md mục 13).
2. `slide_count = section.blocks.size | at_most: 5`.
3. **LCP (FIX-23):** `slide_loading = 'lazy'`; chỉ khi `slide_index == 1` thì `capture` `render 'image-loading', index: section.index` + `strip`. Kết quả truyền vào tham số `loading` của `slide-frame` ([image-loading-liquid.md](image-loading-liquid.md)). Setting `image_priority` đã bỏ.
4. **adapt:** chỉ slide 1, khi `section.settings.image_size == 'adapt'` và có `image` → `ratio = image.aspect_ratio`.
5. **`content_for 'blocks'`** phải capture rồi truyền: `capture slide_content` → `render 'slide-frame', content: slide_content`.

## 4. Khả năng truy cập
- Ảnh giữ `alt` của merchant, luôn in `alt` (kể cả rỗng). Link có tên: `aria-label` khi `alt` trống. Chi tiết [slide-frame-liquid.md](slide-frame-liquid.md) mục 6.
- Kết quả axe 0 (1440/375), lớp phủ 60%: tiêu đề ≥ 6,02:1, mô tả ≥ 5,81:1 (R07-A2, `docs/reports/slideshow.md`). NVDA/VoiceOver: CHỜ NGƯỜI.

## 5. Trạng thái biên
| Trường hợp | Kết quả |
|---|---|
| Chưa chọn ảnh | Placeholder SVG; slide 1 `adapt` không có `ratio` → 16/9 desktop |
| Slide thứ 6 trở đi | Không render |
| Chỉ 1 slide | Section không tạo điều khiển, không nạp JS carousel |

## 6. Phạm vi ảnh hưởng
`slide-frame` (đổi tham số thì sửa cả hai block), `sections/slideshow.liquid` (type trong `blocks` và preset), `templates/index.json`, khóa locale `slide.image_name` và `slide.settings.*`. Xem [impact-map.md](impact-map.md).

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error; theme dev tải lên HTTP 200/302.
2. Editor: "Add block" trong slideshow hiện "Image" và "Video"; "Image" có 8 setting ở mục 2 (CHỜ NGƯỜI kiểm editor thật).
3. HTML thô `/` khi slideshow là section 1: slide 1 `fetchpriority="high"` ×1; ở vị trí > 3 → 0 `high`, slide 1 `lazy`.
4. `image_size = adapt`, ảnh slide 1 2800×1000: track 1440 rộng cao ≈ 514 px (tỉ lệ 2,8, tự tính; chưa đo).
5. Thêm 6 slide: chỉ 5 hiện, chấm = 5.

Cập nhật tài liệu này khi: đổi id setting, thêm setting ảnh, hoặc đổi tham số gọi `slide-frame`.

## Câu hỏi mở
- Lý do nhãn "Image"/"Video" và thứ tự setting: theo ảnh `Sources/slideshow_04/05_setting.png` (không có trong repo để xác minh). Hỏi designer nếu cần.
