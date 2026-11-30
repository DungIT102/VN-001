# en.default.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.json`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Chuỗi giao diện khách, ngôn ngữ mặc định. Viết tay. Tài liệu này mới ghi phần PRD-01, PRD-02 và PRD-03 thêm; các khóa khác chưa được tài liệu hóa.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Các locale ngôn ngữ khác (nếu có) cần khóa cùng cấu trúc: chưa xác minh có file nào; Grep `locales/` trước khi kết luận.

## 1. Khóa PRD-01 thêm
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `accessibility.close` | `Close` | `aria-label` nút đóng trong `snippets/overlay-dialog.liquid` |
Nằm cạnh `accessibility.opens_new_window` và `accessibility.label_opens_new_window`.

**Bẫy:** khóa nay dùng chung; đổi nghĩa là đổi tên truy cập mọi nút đóng dùng khóa này. Đổi tên khóa: snippet không báo lỗi, chỉ hiện chuỗi thiếu dịch.

## 1b. Khối `carousel` (PRD-02, 6 khóa)
Dùng ở `snippets/carousel.liquid` ([carousel-liquid.md](carousel-liquid.md)); nơi dùng sau: PRD-03, PRD-11.
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `carousel.previous` | `Previous slide` | `aria-label` nút trước |
| `carousel.next` | `Next slide` | `aria-label` nút sau |
| `carousel.pause` | `Pause` | `aria-label` nút tạm dừng và `data-label-pause` |
| `carousel.play` | `Play` | `data-label-play` (JS đổi `aria-label` khi dừng) |
| `carousel.go_to_slide` | `Go to slide {{ index }} of {{ count }}` | `aria-label` mỗi chấm |
| `carousel.slide_label` | `{{ index }} of {{ count }}` | `aria-label` mỗi slide (nơi gọi dựng), và `data-label-slide` (truyền `index: '[i]'`, JS thay `[i]` bằng số) |

**Bẫy:** `slide_label` được dùng ở nơi gọi (mỗi slide) lẫn trong snippet; đổi tên khóa không báo lỗi, chỉ hiện chuỗi thiếu dịch. Đổi `{{ index }}`/`{{ count }}` mà quên `[i]` thì status "x of y" sai. Locale ngôn ngữ khác: chưa xác minh có file nào (Grep `locales/`); nếu có thì cần thêm 6 khóa, giá trị tạm tiếng Anh, ghi "cần dịch".

## 1c. Khối `announcement_bar` (PRD-03, 4 khóa)
Dùng ở `sections/announcement-bar.liquid` ([announcement-bar-liquid.md](announcement-bar-liquid.md)). Khóa trong schema nằm ở [en-default-schema-json.md](en-default-schema-json.md).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `announcement_bar.label` | `Announcement` | `aria-label` vùng (1 thông báo) và tên carousel (nhiều) |
| `announcement_bar.view_all` | `View all announcements` | `aria-label` mỗi nút chevron |
| `announcement_bar.all_title` | `Announcements` | Tiêu đề (ẩn) của dialog |
| `announcement_bar.shop_now` | `Shop now` | Nhãn link trong modal khi `link_label` rỗng |
**Bẫy:** `shop_now` còn được viết thẳng trong chuỗi `info` của `link_label` (schema). Đổi giá trị mà không đổi `info` thì editor và storefront lệch. Đổi tên khóa: Liquid không báo lỗi, chỉ hiện chuỗi thiếu dịch. Locale ngôn ngữ khác: chỉ có `en.default*` trong `locales/` (Grep ngày ghi).

## 2. Tự kiểm tra
1. Nút đóng trong fixture có `aria-label="Close"`.
2. `theme check --path .` không báo `TranslationKeyExists` cho `accessibility.close` và 6 khóa `carousel.*`.
3. Carousel 3 slide: nút trước `aria-label="Previous slide"`, chấm 2 là "Go to slide 2 of 3", slide 2 là "2 of 3".
4. Thanh thông báo ≥ 2 thông báo: chevron có `aria-label="View all announcements"`; dialog có tên "Announcements"; link modal không nhãn hiện "Shop now".

Cập nhật tài liệu này khi: thêm ngôn ngữ, đổi khóa `accessibility.close` hoặc `carousel.*`.
