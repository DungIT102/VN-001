# image-loading.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/image-loading.liquid`
Liên quan: [slide-frame-liquid.md](slide-frame-liquid.md) · [_slide-image-liquid.md](_slide-image-liquid.md) · [_slide-video-liquid.md](_slide-video-liquid.md) · [collection-banner-liquid.md](collection-banner-liquid.md) · [slideshow-liquid.md](slideshow-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/fix-motion.md` (FIX-23)

Snippet này quyết mức ưu tiên tải của **ảnh hero** (ảnh có thể là LCP) theo vị trí của section trong template. Nó không in HTML: chỉ in đúng MỘT từ (`high`, `eager` hoặc `lazy`). Viết tay, không CSS, không JS. Người gọi: block slide ảnh/video và section banner collection.

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này; quyết định ở Biên bản chốt `docs/plans/fix-motion.md` (2026-12-17) và quy ước `CLAUDE.md` §7 (`image_tag`).
- Đây là **nơi duy nhất** định nghĩa luật vị trí. Nơi gọi không được lặp lại phép so sánh `1` / `> 3`.
- Sửa luật = đổi kết quả mọi nơi gọi (mục 5). Không có generator ghi đè.

## 1. Tham số và kết quả
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `index` | number | Không | `nil` | Vị trí section trong template; nơi gọi truyền `section.index` |

| `index` | Kết quả in ra | Nơi gọi dịch thành |
|---|---|---|
| 1 | `high` | `loading="eager"` + `fetchpriority="high"` |
| 2, 3 | `eager` | `loading="eager"`, không `fetchpriority` |
| `nil` (editor, section tĩnh, Section Rendering API) | `eager` | như trên |
| > 3 | `lazy` | `loading="lazy"` |

Chỉ slide 1 của slideshow hỏi snippet này; slide 2 trở đi luôn `lazy` (hai block gán `'lazy'` trước, chỉ `slide_index == 1` mới gọi snippet).

## 2. Vì sao `nil` ra `eager`
**Vấn đề.** `section.index` là `nil` ở trình soạn thảo, section tĩnh và Section Rendering API. Liquid so `nil == 1` và `nil > 3` đều sai, nên nếu code viết `if index > 3 → lazy` mà để `nil` rơi vào nhánh sai thì ảnh hero có thể bị `lazy`.
**Giải pháp.** Code kiểm `position == 1` → `high`, `position > 3` → `lazy`, **còn lại** (gồm `nil`) → `eager`. So sánh `> 3` luôn sai với `nil` nên `nil` tự rơi xuống nhánh `eager`.
**Ưu điểm.** Không bao giờ vô tình `lazy` cho ảnh có thể là LCP.
**Nhược điểm.** Section ở vị trí 2–3 tải ảnh `eager` dù có thể nằm dưới màn hình đầu. Lead ghi nhận đây là khác với điều đã nói với người dùng lúc đầu ("lazy") và báo ở nghiệm thu (Biên bản fix-motion dòng "Lead (kỹ thuật)"). Lý do kỹ thuật được ghi: tài liệu Shopify "use-section-index" cho rằng ảnh ở vị trí 2–3 vẫn có thể là LCP.

## 3. Vì sao không phải setting của merchant
Người dùng chốt 2026-12-17 (nguyên văn trong Biên bản): đây là việc dev phải tự làm để tối ưu, không để merchant quyết. Hệ quả: hai setting `image_priority` (slideshow, collection-banner) đã bị xóa cùng hai nhóm khóa trong `locales/en.default.schema.json`; `CLAUDE.md` §7 ghi quy tắc `section.index`. Giá trị `image_priority` cũ còn trong JSON template của người dùng là dữ liệu mồ côi vô hại, chủ ý không sửa.
**Cách khác đã cân nhắc:** giữ setting (cũ): loại theo quyết định trên. Inline trong từng nơi gọi: loại vì lặp luật (§0.5 luật 4); Lead chốt snippet riêng (Lịch sử fix-motion, G2a Q1), mất thêm một file.

## 4. Cách dùng: `capture` + `strip`
Snippet chỉ `echo`, nên nơi gọi phải bắt đầu ra bằng `capture`, rồi `strip` vì có thể thừa khoảng trắng/xuống dòng:
```liquid
{%- capture hero_loading -%}{%- render 'image-loading', index: section.index -%}{%- endcapture -%}
{%- assign hero_loading = hero_loading | strip -%}
```
**Bẫy:** quên `strip` thì `loading == 'high'` có thể sai vì chuỗi mang khoảng trắng. Snippet nhận `section.index` qua tham số; không đọc `section` trực tiếp vì snippet không thấy biến ngoài phạm vi (§0.5 luật 3).
Chỉ dùng cho ảnh từ Shopify CDN trong section; không dùng cho ảnh trong `assets/` (quy ước `CLAUDE.md` §7).

## 5. Nơi gọi (Grep `render 'image-loading'`)
| Nơi gọi | Cách dùng kết quả |
|---|---|
| `blocks/_slide-image.liquid` | chỉ khi `slide_index == 1`; truyền `loading: slide_loading` cho `slide-frame` |
| `blocks/_slide-video.liquid` | như trên (poster) |
| `sections/collection-banner.liquid` | `high` → đổi thành `loading: 'eager'` + `fetchpriority: 'high'`; còn lại truyền thẳng |

## 6. Tự kiểm tra
1. `grep -rn "render 'image-loading'" sections blocks snippets` → 3 nơi (mục 5).
2. HTML thô `/` khi slideshow là section 1: đúng 1 `fetchpriority="high"`, thuộc slide 1, `loading="eager"`; slide 2+ `loading="lazy"` (AC 23-P1; kết quả đo: xem `docs/reports/fix-motion.md` nếu có, chưa xác minh trong lượt viết này).
3. Section ở vị trí > 3: slide 1 `lazy`, 0 `high`. Vị trí 2: `eager`, 0 `high`.
4. `shopify theme check --path .` → 0 error.

Cập nhật tài liệu này khi: đổi bảng vị trí, thêm nơi gọi, hoặc `CLAUDE.md` §7 đổi quy tắc.

## Câu hỏi mở
- Số đo thực của AC 23-P1/23-P2 chưa được tôi đọc trong báo cáo; cần lead cung cấp đường dẫn báo cáo.
