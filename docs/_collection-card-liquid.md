# _collection-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_collection-card.liquid`
Liên quan: [main-list-collections-liquid.md](main-list-collections-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [base-css.md](base-css.md) · [css-variables-liquid.md](css-variables-liquid.md) · text-style-presets.md (không có trong `docs/` ngày 2026-12-09) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Thẻ collection: một `<a>` bọc ảnh và tên. Theme block riêng tư (tên bắt đầu bằng `_`), dùng qua static block trong vòng lặp ở `main-list-collections` và `featured-collections` (PRD-19e, [featured-collections-liquid.md](featured-collections-liquid.md)). Viết tay, 0 JS.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | theme block riêng tư, static |
| Nơi dùng | `sections/main-list-collections.liquid`, `sections/featured-collections.liquid` (và template QA gitignored) |
| JS | không |
| CSS | 1799 B minified (đo ở PRD-13) |
| DOM | ≤ 10 node/thẻ (ngân sách kế hoạch §9) |

## 0b. Trước khi sửa tay
Block cần `closest.collection` và 6 tham số từ caller (xem mục 2). Thiếu tham số **không báo lỗi**: `index` rỗng làm `index <= eager_count` sai, ảnh rơi về lazy hoặc eager sai.

## 1. Quyết định
### 1.1 Cả thẻ là một liên kết, tên không phải heading
- **Vấn đề.** Thẻ có ảnh và tên cùng tới một URL; hai link riêng làm trình đọc màn hình đọc đôi.
- **Giải pháp.** Một `<a class="collection-card">` bọc tất cả; ảnh `alt=""` (trang trí), tên là nội dung của link (Biên bản mặc định 2: không có nút).
- **Ưu:** một tab stop mỗi thẻ; tên link = tên collection. **Nhược:** không có `<h2>` mỗi thẻ nên điều hướng theo heading không thấy các collection (danh sách `ul` thay thế).

### 1.2 Static block chung id cho mọi thẻ
Xem [main-list-collections-liquid.md](main-list-collections-liquid.md) mục 1. Hệ quả: **không dùng `block.id` làm HTML id**; `{{ block.shopify_attributes }}` đặt trên `<a>`.

### 1.3 Overlay Inside tối thiểu 45%
- **Vấn đề.** Chữ trắng trên ảnh phải ≥ 4.5:1 (chữ lớn ≥ 3:1).
- **Giải pháp.** `overlay_opacity` min 45 (đổi 2026-12-09: 40% đo 2,85:1 trên nền trắng). Đo T02-A1: Inside 45% thấp nhất 3,37:1 (điều kiện: ảnh trắng, đạt ngưỡng chữ lớn).
- **Được:** đạt chữ lớn ≥ 3:1. **Mất:** tối hơn ảnh thiết kế 01.
- **Lưu ý:** tên Inside dùng `heading_size` 3xl–5xl (chữ lớn); chữ nhỏ hơn sẽ không đảm bảo. Cần designer xác nhận độ tối.

### 1.4 Ảnh: eager theo hàng đầu, `fetchpriority` chỉ thẻ 1
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| Cả hàng đầu `high` | LCP desktop chắc | Mobile tranh băng thông | Kém (perf) |
| **B. Hàng đầu eager, chỉ thẻ 1 `high`** (chọn 2026-12-09) | Cân bằng | LCP 1440 có thể là thẻ 2 | Có |
| Không `high` | Đơn giản | LCP chậm | Kém |

Công thức: `loading=eager` khi `index <= eager_count` (nơi gọi quyết: `main-list-collections` đưa số cột desktop, `featured-collections` chỉ tính ảnh có thể là LCP, xem `featured-collections-liquid.md` mục 1.1); `fetchpriority="high"` khi `index == 1`. **Bẫy:** mobile 1 cột thì thẻ 2–3 vẫn eager (P2 dời).

## 2. Tham số và setting
Tham số `content_for` (theo `{% doc %}`; bắt buộc trừ `sizes`):
| Tên | Kiểu | Ý nghĩa |
|---|---|---|
| `closest.collection` | object | collection của vòng lặp |
| `index` | number | vị trí 1-based (`forloop.index`) |
| `eager_count` | number | thẻ có index ≤ giá trị này load eager |
| `position` | string | `outside` / `inside` |
| `ratio` | string | `square`, `portrait_3_4`, `portrait_2_3`, `landscape_4_3` |
| `columns_desktop`, `columns_mobile` | number/string | tính `sizes` |
| `sizes` | string, không bắt buộc | cho nơi gọi không phải lưới cột; thay hẳn chuỗi tính từ số cột. Không truyền thì như cũ |

Thêm `sizes` (PRD-19e) để ảnh mobile đúng cỡ ở hàng cuộn, nơi thẻ rộng khoảng 1/1,2 màn hình; cái giá là chạm file dùng chung (task 3.3). `columns_desktop`, `columns_mobile` vẫn phải truyền.

Setting của block (hiệu lực **Ngay**):
| Setting · id | Giá trị (mặc định đậm) | Ảnh hưởng | Hiệu lực |
|---|---|---|---|
| `heading_size` · select | `3xl`, `4xl`, **`5xl`** | class `heading-<giá trị>` (chỉ khi Inside); ẩn trong editor khi tên nằm dưới ảnh (`visible_if` section `content_position == 'inside'`) | Ngay |
| `overlay_opacity` · range | 45–80, bước 5, đơn vị %, **45**; `visible_if` section `content_position == 'inside'` | `--stf-lc-overlay` | Ngay |

Outside dùng cố định `body-lg`. `overlay_opacity` chỉ phát `{% style %}` khi `index == 1`, Inside và ≠ 45, neo `#shopify-section-{{ section.id }}`; **bẫy:** `index == 1` vì mọi thẻ chung một giá trị, phát n lần là thừa DOM.

## 3. Cấu trúc HTML
```
a.collection-card.collection-card--{position}[href][shopify_attributes]
├─ span.collection-card__media.collection-card__media--{ratio}
│  └─ img.collection-card__image  |  span.collection-card__placeholder[aria-hidden]
└─ span.collection-card__title.{body-lg|heading-*}
   └─ span.collection-card__title-text
```
Dùng `<span>` (không `<div>`) vì nội dung của `<a>` nên là phrasing content; `display: block` ở CSS. Ảnh `image_tag` với `widths: '240, 360, 480, 720, 960, 1440'`, `sizes` = `(min-width: 768px) calc((100vw - 4rem) / <cột>), 50vw|100vw`. **Lưu ý:** `4rem` là xấp xỉ lề trang do builder chọn; cần xác nhận với `--stf-layout-padding`.

## 4. CSS: nhà của từng quy tắc
| Quy tắc | Tầng | Ghi chú |
|---|---|---|
| thẻ, ảnh, overlay, gạch chân | 4 (`{% stylesheet %}`) | |
| `--stf-lc-overlay` | 5 (`{% style %}`) | chỉ khi ≠ 45 |
| `--stf-lc-zoom`, `--stf-lc-line` | đặt trong `:hover`/`:focus-visible` | đổi biến, không viết lại luật |

Hover/focus: `scale(1.05)` và gạch chân `background-size` 0 → 100% bằng `--stf-duration-base`/`--stf-ease-out`. Hover bọc trong `@media (hover: hover)`; focus-visible luôn bật. Gạch chân vẽ trên `span` trong với `box-decoration-break: clone` để tên 2 dòng gạch cả hai. RTL: `:dir(rtl)` đổi `background-position`. `prefers-reduced-motion` do base.css xử lý (đo reduce 0,01 ms, gạch chân hiện ngay). **Bẫy:** `height: 100%` và `color: inherit` ghi đè base.css (có chú thích trong code); `scale` dùng `transform` (compositor).

## 5. JavaScript
Không. Hover và focus là CSS thuần.

## 6. Khả năng truy cập
Ảnh `alt=""` vì tên đã ở link. Placeholder `aria-hidden`. Focus ring không bị cắt (đo T07). Inside 45%: 3,37:1. **P2:** thêm `scroll-margin-block-end` ~1rem (ring 4px đáy có thể ngoài viewport khi Tab).

## 7. Hiệu năng
CSS 1799 B. Ảnh có `aspect-ratio` giữ chỗ → CLS 0 (số đo ở mục 7 của [main-list-collections-liquid.md](main-list-collections-liquid.md)).

## 8. Trạng thái biên
Không ảnh → placeholder cùng tỉ lệ. Tên dài → `overflow-wrap: anywhere`. Collection không ảnh/tên dài thật: chưa có trong store (đã kiểm bằng thay DOM).

## 9. Phạm vi ảnh hưởng
`sections/main-list-collections.liquid` và `sections/featured-collections.liquid` (R2). Đổi tên tham số → đổi cả hai nơi gọi (không báo lỗi). Kiểm lại `/collections` và một trang có Featured collections. Section sau không có setting `content_position`, nên hai setting của block đều ẩn ở đó.

## 10. Tự kiểm tra
1. `theme check --path .` 0 error.
2. Cột 3, 1440px: `<img>` thẻ 1 có `fetchpriority="high"`, thẻ 1–3 `loading="eager"`, thẻ 4 `lazy`.
3. Hover: ảnh `scale(1.05)`; gạch chân 100%; reduce motion → thời lượng ≈ 0,01 ms.
4. Inside, opacity 45: overlay `opacity: 0.45` mặc định (không có `<style>` thừa); đặt 60 → `--stf-lc-overlay: 0.6` đúng một lần.
5. Không ảnh: khung giữ tỉ lệ (3:4 → rộng/cao = 0,75).
6. Editor: `heading_size` và `overlay_opacity` chỉ hiện khi Inside (nợ kiểm AC-T01-N3).
7. Smoke `/collections`: HTML không đổi so trước PRD-19e (T01b-R1).

Cập nhật tài liệu này khi: đổi tham số `content_for`, tên class, setting id hoặc công thức `sizes`/eager.
