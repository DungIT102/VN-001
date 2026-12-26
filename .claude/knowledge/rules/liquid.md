# Luật Liquid, schema, ảnh, dữ liệu

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Ai viết hay rà file `.liquid`.

## 3. Gợi ý thứ tự `<head>` trong `layout/theme.liquid` (theo best practice của Shopify về tài nguyên first-paint)
1. meta, title → 2. `base.css` (`stylesheet_tag`, có thể `preload: true`) → 3. render `css-variables`, `text-style-presets` → 4. font (`font_face`, preload tối đa một font quan trọng) → 5. `{{ content_for_header }}` (giữ nguyên, không filter/capture/bọc điều kiện/đưa vào snippet).

## 7. Liquid và schema
- Liquid KHÔNG có toán tử ba ngôi; dùng `{% liquid %}` với `assign`/`if`. Không có `request.variant_id`; dùng `product.selected_or_first_available_variant`.
- Mọi chuỗi hiển thị qua `t` filter, kể cả `aria-label` và văn bản ẩn cho trình đọc màn hình.
- Phần tử gốc của theme block mang `{{ block.shopify_attributes }}`. Theme block có ít nhất một `preset`, không khai local block, không đọc `settings` của block con từ cha.
- `product.variants` bị cắt ở 250: dùng `product_option_value` và Section Rendering API.
- Không hard-code `http(s)://`, không host ngoài, không chức năng phụ thuộc app, không nội dung giả (đếm ngược/tồn kho/lượt xem).

### 7 Ảnh
- `image_tag`: luôn truyền `width`/`height`/`sizes`/`widths`; `loading` đặt tường minh; ảnh có thể là LCP do theme tự quyết, KHÔNG làm setting cho merchant (người dùng chốt 2026-12-17, FIX-23): theo `section.index`: 1 → `eager` + `fetchpriority="high"`; > 3 → `lazy`; còn lại, gồm `nil` (editor, section tĩnh, Section Rendering API) → `eager` (so sánh dạng `section.index > 3` vì so với `nil` luôn sai); không dùng cho ảnh trong `assets/`. **Ngoại lệ hàng nhiều thẻ `featured-collections` (người dùng "Ok" 2026-12-23; đo ở vị trí 3 trang sản phẩm mobile: LCP 2,56 → 3,59 s, Perf 96 → 89):** đứng đầu trang → chỉ thẻ 1 `eager` + `high`; trên trang sản phẩm (không đứng đầu) hoặc vị trí > 3 → `lazy` hết; còn lại → chỉ thẻ 1 `eager`.

### 7 Dữ liệu không do theme viết
- **Dữ liệu không do theme viết** (tham số URL, từ khóa tìm kiếm, thuộc tính dòng giỏ, ghi chú, metafield, `localStorage`): in bằng đúng filter của ngữ cảnh (`escape` trong HTML, `json` trong `<script>`, `url_encode` trong tham số URL); URL do người khác nhập chỉ thành link khi khớp danh sách cho phép; JS dùng `textContent`, không `innerHTML`. Bảng đầy đủ: `.claude/knowledge/security.md` mục 3 (người dùng 2026-12-23).

## 13. Kinh nghiệm đã thử thật
- **Shopify (đã thử thật 2026-10-31):** theme block KHÔNG hỗ trợ `max_blocks` ("Invalid schema: 'max_blocks' is not a valid attribute") → giới hạn số block con bằng CSS. Static block trong theme block: `{% content_for 'block', type: '<type>', id: '<id>' %}` + preset `"blocks": { "<id>": { "type": …, "static": true, … } }`; schema cha KHÔNG cần khai `"blocks"`. Block có `{% style %}` phát `<style>` là phần tử anh em → đếm con bằng `:nth-of-type`/class, không `:nth-child`.
- **Schema `range` phải có ≥ 3 bước** (thử thật 2026-11-28): `min 1, max 2, step 1` bị theme dev từ chối ("Range settings must have at least 3 steps") → MỌI trang dev 500. `theme check` và `validate_theme` KHÔNG bắt lỗi này: 2 giá trị thì dùng `select`. Section/block mới phải được theme dev upload thành công (HTTP 200/302) mới tính R1 đạt.
- **Filter `t` tự escape giá trị nội suy** với khóa không đuôi `_html` (thử thật 2026-11-01): viết `{{ 'k' | t: value: v }}`, KHÔNG `| t: … | escape` (escape kép `&amp;amp;`) và không cần escape `v` trước.
