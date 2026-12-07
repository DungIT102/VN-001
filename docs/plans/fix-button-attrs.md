# FIX-10 fix-button-attrs — kế hoạch (đường nhanh, 1 task)

## Biên bản chốt
- **2026-12-07, người dùng:** "Sau khi sửa nhỏ ở button thì tạm dừng … Chưa làm product-card" → làm FIX này, xong thì DỪNG (không mở PRD-08). Một phương án khả thi duy nhất (sửa tại tầng gây lỗi: markup snippet + schema preset), không cần bảng Được/Mất.

## Vấn đề (lead đọc code @4997ec0)
1. `snippets/button.liquid:86–98`: thẻ `{%- … -%}` xóa khoảng trắng nên thuộc tính in dính nhau: `class="…"type="submit"`, `class="…"href="…"target=…`, `…disabled`, `name=`, `value=`, `form=`, `aria-label=` (chỉ nhánh `type="button"` có sẵn dấu cách). Trình duyệt vẫn tự sửa nhưng đây là lỗi phân tích HTML (missing-whitespace-between-attributes), validator HTML báo lỗi; rủi ro khi thêm thuộc tính mới.
2. `blocks/header-button.liquid:127–128`: preset `button_1`, `button_2` khai `"settings": { "label": "Button", "style": "solid" }`, trùng `default` của `blocks/button.liquid` (`label` "Button" :73, `style` "solid" :56) → 4 giá trị preset trùng default (luật FIX-04/05).

## Giải pháp
- Snippet: mỗi thuộc tính có điều kiện in kèm MỘT dấu cách đứng trước, trong phần nội dung của `if` (không dựa vào khoảng trắng ngoài thẻ). Không đổi tham số, thứ tự hay giá trị thuộc tính, không đổi CSS.
- Preset: bỏ khóa `settings` của 2 block con (chỉ còn `"type": "button"`).

## AC của block
- AC-1 (N): mọi nơi gọi `snippets/button.liquid` in thuộc tính cách nhau đúng một khoảng trắng; tập thuộc tính và giá trị mỗi nút không đổi so với `dev` @4997ec0.
- AC-2 (R): preset trùng default = 0 trong `blocks/header-button.liquid`; thêm block header-button trong editor vẫn ra 2 nút "Button" kiểu solid.
- AC-3 (A/P): 0 thay đổi DOM ngoài khoảng trắng giữa thuộc tính; axe không có vi phạm mới; 0 byte CSS/JS đổi.

## File và chủ sở hữu
`snippets/button.liquid` (dùng chung: blocks/button, cart-drawer, countdown-timer, main-cart, main-search, newsletter-form → impact-map), `blocks/header-button.liquid` — liquid-builder. CSS: không. JS: không.

## Phạm vi ảnh hưởng
R2: markup mọi nút dùng snippet trên `/`, `/cart`, `/search`, drawer giỏ, countdown, newsletter (popup + footer), slide CTA. Kiểm bằng so sánh HTML chuẩn hóa trước/sau.
