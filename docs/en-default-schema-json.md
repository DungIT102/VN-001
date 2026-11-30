# en.default.schema.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.schema.json`
Liên quan: [announcement-bar-liquid.md](announcement-bar-liquid.md) · [header-group-json.md](header-group-json.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Chuỗi dùng TRONG schema (tên setting, `info`, tên block, giá trị `default`), tham chiếu bằng tiền tố `t:` (ví dụ `t:announcement_bar.name`). Khác `en.default.json` (chuỗi khách hàng thấy, dùng bằng filter `t`). Tên file theo CLAUDE.md mục 2: `<ngôn-ngữ>.default.schema.json`. Tài liệu này mới ghi khối `announcement_bar` (PRD-03); các khối khác (`names`, `content`, `settings`, `options`, `info`) chưa được tài liệu hóa.

## 0. Trước khi sửa tay
- Đầu file có chú thích "auto-generated … may be overwritten" (mẫu của Shopify). Dự án sửa tay; **chưa xác minh** Shopify admin có ghi đè file này không. Giữ git làm bản đối chiếu.
- File có khối chú thích `/* … */` ở đầu (không phải JSON thuần); **đừng xóa** khi sửa, và công cụ JSON thường sẽ báo lỗi cú pháp trên file này.
- Locale ngôn ngữ khác: chỉ có `en.default.schema.json` trong `locales/` (Grep ngày ghi).

## 1. Khối `announcement_bar`
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `announcement_bar.name` | `Announcement bar` | Tên section và preset |
| `announcement_bar.group_name` | `Header` | Tên header group (`sections/header-group.json`) |
| `announcement_bar.settings.color_scheme.label` | `Color scheme` | Setting `color_scheme` |
| `announcement_bar.settings.autoplay.label` | `Auto-rotate announcements` | Setting `autoplay` |
| `announcement_bar.settings.autoplay.info` | `Applies when there are two or more announcements.` | Giải thích `autoplay` |
| `announcement_bar.settings.interval.label` | `Change every` | Setting `interval` |
| `announcement_bar.block.name` | `Announcement` | Tên block |
| `announcement_bar.block.heading.label` / `.default` | `Heading` / `Hassle-free returns` | Setting `heading` (default là chuỗi dịch được) |
| `announcement_bar.block.text.label` / `.default` | `Text` / `30-day postage paid returns` | Setting `text` |
| `announcement_bar.block.link.label` | `Link` | Setting `link` |
| `announcement_bar.block.link_label.label` | `Link label` | Setting `link_label` |
| `announcement_bar.block.link_label.info` | `Shown in the list of all announcements. Leave blank to use "Shop now".` | Giải thích `link_label` |

## 2. Hai điểm cần biết
- **`default` dùng `t:`** (Biên bản PRD-03 2026-11-30, đường siêu nhanh): merchant ngôn ngữ khác không thấy chữ mẫu tiếng Anh cứng. Thêm ngôn ngữ mới thì thêm cả hai khóa `.default`.
- **`info` của `link_label` nhúng chữ "Shop now"** trong chuỗi. Phải đổi cùng khóa `announcement_bar.shop_now` của `en.default.json`. Hệ thống không báo lỗi nếu hai chỗ lệch nhau.
- `unit: "s"` của setting `interval` chưa đi qua `t:` (P2 đã biết).

## 3. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (`ValidSchemaTranslations`, `MatchingTranslations`).
2. Editor: mở section "Announcement bar": nhãn hiện đủ, không hiện khóa thô `t:…`.
3. Thêm block mới: heading hiện "Hassle-free returns", text hiện "30-day postage paid returns".
4. Đổi giá trị `announcement_bar.shop_now` (nếu cần) và `info` của `link_label` cùng lượt.

Cập nhật tài liệu này khi: thêm khóa hoặc ngôn ngữ, đổi giá trị `shop_now`, hoặc đã tài liệu hóa các khối còn lại.
