# main-product.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-product.liquid`
Liên quan: [_product-media-liquid.md](_product-media-liquid.md) · [product-json.md](product-json.md) · [carousel-liquid.md](carousel-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/main-product.md` · spec `docs/specs/pre-order-product.md` (mục 2.1) · báo cáo `docs/reports/main-product.md`

Section của trang sản phẩm (`/products/<handle>`). Viết tay. Hiện nó chỉ làm hai việc: chọn color scheme và chia bố cục hai cột; cột trái chứa static block `_product-media` (gallery). Cột phải (tiêu đề, giá, chọn biến thể, nút mua) là việc của PRD-17b/17c, chưa có. Người đọc: Shopify (render theo `templates/product.json`) và merchant (editor).

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section (lấy `product` + bố cục vùng, kế hoạch §6b) |
| Nơi dùng | `templates/product.json` (id `main`); `enabled_on` chỉ template `product` |
| Mã PRD | PRD-17a |
| JS | Không. JS duy nhất của trang là `assets/carousel-slider.js` do snippet `carousel` nạp |
| Ngân sách CSS | 298 B min / 204 B gzip (báo cáo nghiệm thu `docs/reports/main-product.md`) |

## 1. Trước khi sửa tay
- Nguồn sự thật: code file này. Không generator.
- `docs/plans/main-product.md` §2 giao cho section "chỗ cho static block 17b/17c": hiện mới có static block `media`.
- Preset khai static block `media` (`type: _product-media`). Static block trong preset phải khớp `id: 'media'` ở `content_for 'block'`: đổi một nơi mà quên nơi kia thì block không hiện trong editor.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `color_scheme` | Bộ màu của cả section | **`scheme-1`** (mặc định schema); nếu rỗng, Liquid rơi về `scheme-1` | class `color-<scheme>` trên `.main-product`; con cháu đọc `--stf-scheme-*` (nền khung ảnh, chữ nút zoom) | Ngay |

Một setting duy nhất, dùng lại kiểu `color_scheme` có sẵn (CLAUDE §0.2). Khóa dịch: `main_product.name`, `main_product.settings.color_scheme.label`.

## 3. Quyết định
### 3.1 Cột media 47%, khoảng cách 64
- **Vấn đề.** Spec mục 2.1 cho cột media rộng 580 trên khung 1440 trong container; không có breakpoint nào trong kế hoạch ngoài 48em của theme.
- **Giải pháp.** Từ `48em`: `grid-template-columns: 47% minmax(0, 1fr)`, `gap: var(--stf-space-64)`, `align-items: start`. Dưới 48em: một cột (khối thường). Chú thích trong file ghi: gap 64 là token gần nhất với 90 của thiết kế (CM17, chưa có token).
- **Ưu.** Không setting "Product media width" (Biên bản 2026-12-13: cố định 47% theo spec). `minmax(0, 1fr)` để cột phải không đẩy tràn khi có nội dung dài.
- **Nhược.** **Số 47 nằm ở hai nơi**: CSS `.main-product` (đây) và biến Liquid `media_column_percent` trong `blocks/_product-media.liquid` (gợi ý `sizes`). Xem mục 5.
- **Cách khác.** Chưa có phương án nào được ghi nhận riêng (Biên bản chỉ chốt "cố định 47% theo spec, không setting").

### 3.2 Không `{% style %}`
Không có giá trị nào khác nhau giữa các instance (section chỉ có `color_scheme`, đi qua class). Theo CLAUDE §3, không in thẻ `<style>` thừa.

## 4. CSS: nhà của từng quy tắc
| Tầng | Có | Nội dung |
|---|---|---|
| 1 base.css | Chỉ đọc | `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-24/64` |
| 4 `{% stylesheet %}` | Có | `.main-product` (container, padding) + `@media (min-width: 48em)` lưới 2 cột |
| 5 `{% style %}` | Không | — |

Chú thích "vì sao" nằm trong `{% comment %}` ngay trên thẻ stylesheet (CLAUDE §3, không chú thích trong `{% stylesheet %}`). **Bẫy:** `max-width` đọc `var(--stf-page-width, var(--stf-container-xl))`; setting trang đổi thì cả cột media đổi, `sizes` ở block cũng phải theo (xem mục 5).

## 5. Ràng buộc đổi cùng nhau
| Số | Nơi 1 | Nơi 2 | Nếu chỉ sửa một nơi |
|---|---|---|---|
| **47** (cột media, % từ 48em) | CSS `grid-template-columns: 47% …` ở file này | Liquid `media_column_percent = 47` trong `blocks/_product-media.liquid` (dựng `sizes`) | Không báo lỗi; trình duyệt chọn ảnh sai cỡ (mờ nếu `sizes` nhỏ, tải thừa nếu lớn) |
| **40** (lề mobile = 2 × `--stf-space-20`) | `padding` của `.main-product` (qua `--stf-layout-padding`, file này + base.css) | Liquid `mobile_page_margins_px = 40` trong `blocks/_product-media.liquid` | Như trên, cho màn dưới 48em |

`sizes` không đọc được biến CSS nên buộc phải lặp số. Đây là P2 code-reviewer (T05/T06), ghi nợ, đã chấp nhận.

## 6. Khả năng truy cập
Section không tạo landmark mới; trang đã có `<main>` từ layout. Nút zoom, thumbnail, dialog do block lo ([_product-media-liquid.md](_product-media-liquid.md) mục 6). Kết quả nghiệm thu: axe 0/0/0/0 ở nghỉ, Tab, dialog mở, 1440 và 375; zoom 400% `scrollWidth` 305 ≤ 320 (T07-A1). NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 7. Hạn chế đã chấp nhận
- Mới có gallery; chưa có cột thông tin (17b/17c). Cột phải của lưới hiện trống.
- Không có thiết kế mobile (Biên bản 2026-12-13, mặc định 3); mobile là một cột, gallery dùng chấm.
- Section dùng `section.settings.color_scheme.id`: nếu merchant xóa scheme đã chọn, `.id` rỗng và Liquid rơi về `scheme-1`.

## 8. Phạm vi ảnh hưởng
Nơi dùng: chỉ `templates/product.json`. Section gọi block `_product-media`. Không sửa file dùng chung. Xem [impact-map.md](impact-map.md).

## 9. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error; theme dev upload 200 (section mới).
2. `/products/<handle>` 1440: `.main-product` hiện lưới 2 cột, cột 1 = 47% (với `--stf-page-width` mặc định đo `getBoundingClientRect` của `.main-product__media` ≈ 47% bề ngang `.main-product` trừ padding); 375: một cột, không cuộn ngang (`scrollWidth` ≤ 375).
3. Editor: section "Product page" có đúng 1 setting "Color scheme"; static block "Product media" hiện bên trong.
4. Đổi `color_scheme` sang scheme tối: nền khung ảnh và chữ nhãn zoom đổi theo (độ tương phản nút zoom ≥ 3:1).
5. Sửa số 47 hoặc 40: đổi cả hai nơi ở mục 5, tải lại ở 375 và 1440, xem `currentSrc` của ảnh đầu (báo cáo: 1080 ở 375 DPR3, 720 ở 1440).
6. CSS minified ≈ 298 B (trần ghi trong báo cáo); vượt thì báo lead.

Cập nhật tài liệu này khi: thêm block 17b/17c vào section, đổi cột media, thêm setting, hoặc tạo `{% style %}`.

## Câu hỏi mở
- Lý do chọn `align-items: start` chưa được ghi nhận (suy ra là để cột trái không kéo giãn); cần hỏi người viết (css-builder T02) nếu quan trọng.
- Cột phải khi 17b/17c vào: có cần `position: sticky` không? Chưa có quyết định.
