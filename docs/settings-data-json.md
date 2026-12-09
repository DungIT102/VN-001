# settings_data.json — lý do, giải pháp, ưu nhược điểm (phần scheme-3 / scheme-4 và `type_menu_uppercase`)

File: `config/settings_data.json`
Liên quan: [css-variables-liquid.md](css-variables-liquid.md) · [header-group-json.md](header-group-json.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [base-css.md](base-css.md) · [impact-map.md](impact-map.md) · [foundation-requests.md](foundation-requests.md) (FR-AB-1)

**Tài liệu CHƯA phủ toàn file.** Đây là file giá trị Theme settings (vùng nền tảng của chủ dự án, mục 4 CLAUDE.md). Tài liệu này chỉ ghi phần FR-AB-1 thêm (@f158e6b): hai color scheme nâu cho thanh thông báo, và (mục 5) khóa `type_menu_uppercase` do FIX-06 bật. `snippets/css-variables.liquid` đọc file này và in biến CSS trong `<head>` mọi trang.

## 0. Trước khi sửa tay
- Nguồn sự thật: chính file. **Theme editor ghi đè file này** khi merchant lưu setting: giữ bản git làm bản đối chiếu.
- Hex nâu lấy từ ảnh thiết kế, **chưa được designer xác nhận** (spec announcement-bar, Q8).
- Chủ dự án cần thêm scheme-3/4 vào `docs/design-system/theme-settings.csv` (agent không sửa CSV).

## 1. Hai scheme mới
| Scheme | Nền | Dùng cho | Nơi đang dùng (Grep) |
|---|---|---|---|
| `scheme-3` | `#785c43` | Thanh thông báo | Theme setting `announcement_color_scheme` (mặc định, xem mục 1b); `header-group.json` không còn khóa `color_scheme` (FIX-SCHEME) |
| `scheme-4` | `#352323` | Thanh nhiều thông báo | Chưa nơi nào chọn; merchant chọn tay trong editor |

Mỗi scheme có mặt trong **5 khối** `color_schemes` của file (Grep `"scheme-N"` ra 5 kết quả).

## 1b. Giá trị scheme của header và thanh thông báo (FIX-SCHEME)
Khối `current` của file có hai khóa (Grep ngày ghi):
| Khóa | Giá trị | Ai đọc |
|---|---|---|
| `header_color_scheme` | `scheme-1` | `sections/site-header.liquid` |
| `announcement_color_scheme` | `scheme-3` | `sections/announcement-bar.liquid` |
| `countdown_color_scheme` | `scheme-2` | `sections/countdown-timer.liquid` |
| `slideshow_color_scheme` (PRD-11, 2026-12-05; ngay sau `countdown_color_scheme`) | `scheme-2` | `snippets/slide-frame.liquid` (qua `_slide-image`, `_slide-video`); hiệu lực **Ngay**. Xem [slideshow-liquid.md](slideshow-liquid.md) |
| `footer_color_scheme` (PRD-12a, 2026-12-06; ngay sau `slideshow_color_scheme`) | `scheme-2` | `sections/trust-icons.liquid`; hiệu lực **Ngay**; PRD-12b sẽ dùng chung. Xem [trust-icons-liquid.md](trust-icons-liquid.md) |
Khai báo setting: [settings-schema-json.md](settings-schema-json.md). Chỉ khối `current` có hai khóa này theo Grep (các khối preset khác chưa kiểm).

## 2. Quyết định: chép 26 trường từ scheme-2, chỉ đổi nền
**Vấn đề.** Thiết kế cần hai nền nâu mà scheme-1/2 không có. **Giải pháp.** Thêm scheme-3/4 với 26 trường chép từ scheme-2, chỉ đổi nền. **Ưu:** chữ, nút, viền giữ quan hệ của scheme-2 (nền tối), không phải đặt tên biến mới. **Nhược:** các trường phụ như `background_secondary`, `input_bg` **chưa hợp tông nâu** (vẫn là giá trị scheme-2); chưa đo tương phản trên nền nâu. **Cách khác:** biến riêng cho thanh trong css-variables (FR-AB-1 nêu như lựa chọn); lý do chọn thêm scheme chưa ghi chi tiết ngoài FR-AB-1, cần hỏi chủ dự án.
**Lưu ý:** Cần designer xác nhận hex nâu và các trường phụ.

## 3. Ảnh hưởng
- `css-variables.liquid` sinh biến cho mọi scheme nên in thêm 2 khối trên MỌI trang: **~+3,4 KB chưa nén, ước tính, chưa đo** (file `css-variables.liquid` hiện 16.759 B).
- scheme-3/4 hiện trong picker `color_scheme` của mọi section/block: chưa kiểm editor thật (AC-T01-N2, CHỜ NGƯỜI).

## 4. Tự kiểm tra / Checklist
1. Grep `"scheme-3"` và `"scheme-4"` trong `config/settings_data.json`: mỗi tên 5 lần.
2. Thanh thông báo ở trang chủ: nền computed `rgb(120, 92, 67)`.
3. Mở editor, picker scheme của thanh: đủ scheme-1..4.
4. Đo kích thước phần inline của `css-variables` trước/sau, ghi số thật thay cho ~3,4 KB.
5. `shopify theme check --path .`: 0 error.
6. Grep `type_menu_uppercase` trong `config/settings_data.json`: `true` (1 kết quả). Computed `--stf-tt-menu` trên `:root` = `uppercase`; nhãn Menu header computed `text-transform: uppercase`.

## 5. FIX-06: `type_menu_uppercase` = `true` (2026-12-06)
**Vấn đề.** Ảnh thiết kế (`Sources/Drop-down menus style-below-01.png`, `Header-01.png`) cho chữ Menu và mục menu in hoa. Setting `type_menu_uppercase` (checkbox, mặc định schema `false`, `config/settings_schema.json`) có sẵn nhưng `settings_data.json` không đặt, nên giá trị là `false` và `--stf-tt-menu` = `none`.
**Giải pháp.** Thêm một dòng đầu khối `current`: `"type_menu_uppercase": true`. Người dùng cho phép sửa vùng nền tảng này cho ĐÚNG MỘT khóa này (Biên bản `docs/plans/fix-drawer-below.md`, 2026-12-06, "chọn a"). `snippets/css-variables.liquid` in `--stf-tt-menu: uppercase`; người đọc: nhãn nút Menu (`sections/site-header.liquid`) và 6 chỗ trong `snippets/menu-drawer.liquid` ([menu-drawer-liquid.md](menu-drawer-liquid.md) mục 4.9). Trạng thái hiệu lực của setting: **Ngay** (có `var(--stf-tt-menu` trong code theme; `base.css` không dùng nhưng section/snippet dùng).
**Ưu.** Khớp thiết kế bằng giá trị dữ liệu, không đổi code của setting. **Nhược.** Là giá trị toàn cục, không phải mặc định schema: **theme editor ghi đè file này khi merchant lưu**, và tắt checkbox thì cả header lẫn drawer về chữ thường. Cửa hàng mới cài theme (mặc định schema `false`) sẽ KHÔNG hoa nếu không nhập `settings_data`.
**Cách khác đã cân nhắc.** Đổi `default` trong `settings_schema.json`: Lý do chưa được ghi nhận (Biên bản chỉ nêu sửa `settings_data.json`), cần hỏi chủ dự án. Viết cứng `uppercase` trong CSS: loại (Biên bản).

## 6. PRD-08: `card_swatch_position` và `card_image_ratio` (2026-12-09)
`settings_data.json` thêm `"card_swatch_position": "image_top_right"` và `"card_image_ratio": "portrait_4_5"` (Biên bản PRD-08 chốt hai giá trị này; default của schema vẫn `top` và `adapt`. Lý do chọn riêng `portrait_4_5` ngoài "ok" của người dùng: chưa được ghi nhận). Đổi hai giá trị này đổi mọi thẻ sản phẩm. Xem [product-card-liquid.md](product-card-liquid.md) mục 4.

## Câu hỏi mở
1. **Designer:** hex #785c43 / #352323 là bản cuối (Q8)? Giá trị `background_secondary`, `input_bg` hợp tông nâu?
2. **Chủ dự án:** thêm scheme-3/4 vào `theme-settings.csv`.
3. **Lead:** thanh nhiều thông báo có cần tự dùng scheme-4 không (hiện merchant chọn tay)?
4. **Chủ dự án:** có nên đổi `default` của `type_menu_uppercase` trong schema thành `true` để cửa hàng mới khớp thiết kế không (hiện chỉ `settings_data.json` bật)?

Cập nhật tài liệu này khi: đổi `type_menu_uppercase` hoặc hex scheme-3/4, thêm scheme, hoặc đo xong kích thước phần inline.
