# settings_schema.json — lý do, giải pháp, ưu nhược điểm (phần setting màu header / thanh thông báo)

File: `config/settings_schema.json`
Liên quan: [settings-data-json.md](settings-data-json.md) · [site-header-liquid.md](site-header-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [header-group-json.md](header-group-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

**Tài liệu CHƯA phủ toàn file.** Đây là file khai báo Theme settings (vùng nền tảng của chủ dự án, CLAUDE.md mục 4), viết tay. Tài liệu này chỉ ghi hai setting màu thêm ở FIX-SCHEME. Giá trị người dùng lưu nằm ở `config/settings_data.json`.

## 0. Trước khi sửa tay
- Nguồn sự thật: chính file; bảng `docs/design-system/theme-settings.csv` là của chủ dự án.
- **Chủ dự án cần thêm 2 dòng vào `theme-settings.csv`** (`header_color_scheme`, `announcement_color_scheme`); agent không sửa CSV (Biên bản FIX-SCHEME, `docs/plans/site-header.md`).
- Đổi `id` của hai setting này: Liquid đọc `settings.<id>` thiếu id không báo lỗi, chỉ ra rỗng (section mất class `color-<id>`).

## 1. Hai setting mới (nhóm Colors, ngay sau `color_schemes`)
| Setting · id | Kiểu | Mặc định | Nơi đọc (Grep) | Hiệu lực |
|---|---|---|---|---|
| `header_color_scheme` | `color_scheme` | **`scheme-1`** | `sections/site-header.liquid` (`settings.header_color_scheme.id`) | Ngay |
| `announcement_color_scheme` | `color_scheme` | **`scheme-3`** | `sections/announcement-bar.liquid` | Ngay |
| `countdown_color_scheme` (PRD-05c, 2026-12-01) | `color_scheme` | **`scheme-2`** (`settings_data.json`) | `sections/countdown-timer.liquid` (`settings.countdown_color_scheme.id`) | Ngay |
| `slideshow_color_scheme` (PRD-11, 2026-12-05; đặt ngay sau `countdown_color_scheme`) | `color_scheme` | **`scheme-2`** (cả schema `default` và `settings_data.json`) | `snippets/slide-frame.liquid` (`settings.slideshow_color_scheme.id` → class `color-<id>` trên mỗi slide); do `_slide-image`, `_slide-video` gọi. Chữ trắng như thiết kế; scheme-1 (chữ đen) trên lớp phủ tối trượt tương phản (Biên bản 2026-12-04). Thay `color_scheme` theo slide của `_slide` cũ (đã bỏ) | Ngay |
| `footer_color_scheme` (PRD-12a, 2026-12-06; đặt ngay sau `slideshow_color_scheme`) | `color_scheme` | **`scheme-2`** (cả schema `default` và `settings_data.json`) | `sections/trust-icons.liquid` (`settings.footer_color_scheme.id` → class `color-<id>`); dùng chung với `site-footer` (PRD-12b). Nền scheme-2 `#111111` thay `#1c1c1c` của ảnh (Câu hỏi mở của designer). Xem [trust-icons-liquid.md](trust-icons-liquid.md) | Ngay |
| `countdown_timezone` (nhóm riêng, có sẵn) | `select` `shop`/`local` | **`local`** | `sections/countdown-timer.liquid` + `assets/countdown-timer.js`; trước PRD-05c: Chưa nối | Ngay (PRD-05c nối; mốc "shop" dùng múi giờ store, Biên bản plan §0) |
Nhãn: khóa `settings.header_color_scheme`, `settings.announcement_color_scheme`, `settings.countdown_color_scheme`, `settings.slideshow_color_scheme`, `settings.footer_color_scheme` ([en-default-schema-json.md](en-default-schema-json.md)).

## 2. Vì sao là Theme setting, không phải setting của section
**Vấn đề.** Mỗi section "khung" (header, thanh thông báo) có `color_scheme` riêng thì merchant phải sửa từng nơi và `header-group.json` mang giá trị màu. **Giải pháp (người dùng "ok theo A", 2026-11-30, đổi hướng sau chốt).** Đặt `header_color_scheme` và `announcement_color_scheme` ở Theme settings cùng nhóm/kiểu với `drawer_color_scheme`; gỡ `color_scheme` khỏi hai section. Quy tắc áp cho header, thanh thông báo và mọi section khung về sau (footer, drawer…); section nội dung (slideshow, newsletter…) vẫn có `color_scheme` riêng.
**Ưu.** Một nơi đổi màu cho toàn khung; group JSON gọn. **Nhược.** Mọi instance của cùng một section dùng chung scheme (ví dụ nhiều thanh thông báo); dữ liệu `color_scheme` cũ trong theme đã có merchant bị bỏ (chưa xác minh). **Cách khác.** Giữ `color_scheme` ở section: bị loại theo Biên bản, lý do chi tiết ngoài Biên bản chưa ghi nhận.

## 3b. Thẻ sản phẩm (PRD-08, 2026-12-09)
Quyền sửa config CHỈ PRD-08 (Biên bản). Thêm vào nhóm `product_cards`: checkbox `card_secondary_image_hover` (true), checkbox `card_show_vendor` (false), range `card_title_max_lines` (0–3, bước 1, 0 = không giới hạn, đủ 4 bước), checkbox `card_show_rating` (true, `info` "chỉ khi có đánh giá"), và option `image_top_right` cho select `card_swatch_position` (default schema vẫn `top`). Lý do mỗi setting "không có sẵn": xem bảng §4 của `docs/plans/product-card.md`. Trạng thái hiệu lực: cả 4 **Ngay** (đọc trực tiếp ở `snippets/product-card.liquid`); bảng đầy đủ ở [product-card-liquid.md](product-card-liquid.md) mục 4. Khóa dịch: [en-default-schema-json.md](en-default-schema-json.md) mục 1h. `card_image_hover_zones`, `card_quick_add_icon`, `card_quick_view_*` vẫn **Chưa nối**.

## 3c. Xóa `card_quick_view_action` (PRD-14, 2026-12-11)
- **Vấn đề:** setting select `card_quick_view_action` (`drawer` mặc định / `modal`) buộc quick view hỗ trợ hai dạng; thiết kế chỉ có modal.
- **Giải pháp:** người dùng yêu cầu quick view LUÔN là modal và cho phép sửa đúng phần này của vùng nền tảng (Biên bản `docs/plans/quick-view.md`, 2026-12-11). Xóa setting khỏi nhóm `product_cards` và 3 khóa schema: `settings.quick_view_action`, `options.open_quick_view_drawer`, `options.open_modal` ([en-default-schema-json.md](en-default-schema-json.md) mục 1k).
- **Còn lại trong nhóm:** `card_quick_view_show` (**Ngay**: `sections/main-collection.liquid` đọc), `card_quick_view_color_scheme` (**Ngay**: truyền vào vỏ), `card_quick_view_icon` (**Chưa nối**: Grep ngoài schema không thấy; PRD-08c).
- **Ưu:** bỏ nhánh drawer ở `quick-view-dialog` và `main-collection`; bớt một lựa chọn khó hiểu cho merchant (CLAUDE §0.2).
- **Nhược:** `config/settings_data.json` trong repo không chứa khóa `card_quick_view_*` nào (Grep 2026-12-11), nên không có dữ liệu repo bị mồ côi; store đã lưu giá trị trong editor thì chưa kiểm. **Bảng nguồn `docs/design-system/theme-settings.csv` (dòng 126, "Quick view action") vẫn còn setting này** và thuộc chủ dự án: cần chủ dự án cập nhật (FR-QV-1 đã ghi "THAY THẾ").
- **Cách khác:** giữ setting và hỗ trợ cả drawer, đề xuất mặc định `modal` (FR-QV-1 ban đầu): Biên bản 12-11 thay bằng quyết định bỏ hẳn; lý do ngoài yêu cầu người dùng chưa ghi.

## 3. Tự kiểm tra
0. (PRD-14) Grep `card_quick_view_action` trong `config/` và `locales/`: 0 kết quả; Grep `card_quick_view` trong `config/settings_schema.json`: đúng 3 id (`_show`, `_color_scheme`, `_icon`). Editor: nhóm Product cards không còn "Quick view action".
1. Grep `header_color_scheme` và `announcement_color_scheme` trong `config/settings_schema.json`: mỗi id 1 lần; trong `settings_data.json`: `scheme-1` và `scheme-3`.
2. Trang chủ: `<site-header>` có class `color-scheme-1`, `.announcement-bar` có `color-scheme-3` (nền computed `rgb(120, 92, 67)`).
3. Editor: nhóm Colors có hai picker, đổi header sang `scheme-2` thì header đổi, thanh không đổi (CHƯA kiểm editor thật).
4. `shopify theme check --path .`: 0 error (`ValidSchemaTranslations` cho hai nhãn).

Cập nhật tài liệu này khi: đổi id/mặc định hai setting, thêm setting màu khung khác (footer…), hoặc chủ dự án đã thêm dòng vào `theme-settings.csv`.
