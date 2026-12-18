# Kế hoạch đã chốt: product-card-refine (PRD-08d)

Không có node Figma; kế hoạch này thay spec (như PRD-11c). Đối tượng: `snippets/product-card.liquid` (thẻ sản phẩm dùng ở collection, search, recommendations, carousel sản phẩm, quick view).

## 0. Biên bản chốt
- 2026-12-18, người dùng "ok" ba mặc định lead đề xuất:
  - (a) Hai checkbox `card_secondary_image_hover` và `card_image_hover_zones` GỘP thành MỘT select `card_image_hover` = `none` | `second_image` | `zones`, mặc định `second_image` (khớp `settings_data.json` hiện tại: secondary bật, zones tắt). Được: không thể bật đồng thời, bớt một setting. Mất: đổi id setting, giá trị đã lưu của hai checkbox cũ không còn được đọc (chuyển một lần trong `settings_data.json`).
  - (b) Ô "+N" (số màu vượt `card_swatches_max`) thành liên kết tới trang sản phẩm; khi trang có quick view và `card_quick_view_show` bật thì mang `data-quick-view` để click/Enter mở quick view (dùng trình xử lý có sẵn trong `assets/product-card.js`, không thêm JS).
  - (c) Lưới size: dưới 48em chỉ hiện khi sản phẩm có ≤ 6 size (3 cột × 2 dòng, nút ~44px ở 375px). Nhiều hơn 6 thì dưới 48em ẩn lưới (CSS), chỉ còn nút quick view. Từ 48em giữ trần 10 như cũ. Trần 6 chốt sau lần đo đầu; nếu nút < 44px rộng hoặc chữ bị cắt thì báo lead.
- 2026-12-18, người dùng cho phép agent sửa `config/settings_schema.json`, `config/settings_data.json` và khóa locale schema đi kèm, CHỈ cho mục (a) của block này.
- 2026-12-18 (G2a), người dùng "ok" 4 mặc định: (1) KHÔNG sửa `config/settings_data.json` (file có chỉnh sửa editor chưa commit của người dùng); `card_image_hover` lấy default schema `second_image` = hành vi hiện tại; 2 khóa cũ còn trong settings_data, code không đọc. Thay cho câu "chuyển một lần trong settings_data" ở (a) và dòng settings_data ở mục 3. (2) LiquidComplexity > 120: chấp nhận WARNING của theme check, không tách snippet swatch trong block này (vẫn ở `docs/refactor-backlog.md`). (3) Thêm sp thử `qa-six-sizes`, `qa-seven-sizes` (tag `qa-test`) vào `tools/qa/qa-products.mjs`; người dùng chạy `create`; xóa cùng lô qa-test trước staging. (4) Dưới 48em nơi không có quick view, thẻ 7–10 size chỉ còn link tới trang sản phẩm; nhãn editor "Image on hover": None / Second image / Hover zones.
- `docs/design-system/theme-settings.csv` (nguồn sự thật của chủ dự án) vẫn ghi hai checkbox: ghi `docs/foundation-requests.md` để chủ dự án cập nhật CSV; agent không sửa CSV.
- Nguyên tắc người dùng: hiệu ứng bằng CSS `transition`; JS chỉ ghi trạng thái.

- 2026-12-18 (T02, đổi hướng), người dùng "ok" phương án A: đo thật lưới size là 5 cột (`product-card-sizes.liquid:65`), ô F-6 ở 375 = 24,7×32 px, không phải ~44 px như (c) giả định. Chốt: dưới 48em lưới 3 cột × 2 hàng (ô ~44×32 px ở 375), trần 6 giữ nguyên; ≥ 48em giữ 5 cột, trần 10. Thêm `snippets/product-card-sizes.liquid` (CHỈ `{% stylesheet %}` + comment trên nó) vào file của Task.02. Ngân sách AC-5 nâng: CSS thêm ≤ 550 B min, tổng 2 snippet thẻ ≤ 14.300 B (đo trước: 13.732 B). Đã cân nhắc: B 4 cột/trần 8 (~32 px), C giữ 5 cột (24,7 px); loại vì nút nhỏ hơn khuyến nghị 44 px.

- 2026-12-18 (T02, a11y 2.5.8), người dùng "ok" A: "+N" 27×16 px, vòng 24 px giao `::after` của link tiêu đề phủ thẻ → đọc nghiêm là KHÔNG ĐẠT miễn trừ khoảng cách. Chốt: nới vùng bấm "+N" lên ≥ 24 px cao bằng pseudo-element trong suốt (hình dáng và chiều cao hàng swatch không đổi). Ngân sách tổng 2 snippet nâng lên ≤ 14.400 B (tăng so với dev ≤ 670 B). Đã cân nhắc B (giữ nguyên, coi `::after` không phải đích chồng): loại vì a11y số 1, dễ bấm nhầm. Swatch 16 px có sẵn cùng tình huống → ghi `docs/refactor-backlog.md`, không làm ở 08d.

## 1. Hành vi
| Mục | Hiện tại | Sau |
|---|---|---|
| (a) Ảnh khi hover | 2 checkbox, zones thắng khi bật cả hai | 1 select; `none`: không đổi ảnh; `second_image`: như `card_secondary_image_hover` cũ; `zones`: như `card_image_hover_zones` cũ |
| (b) "+N" | `<span>` không tương tác | `<a href="{{ product.url }}">`, có `data-quick-view` khi `has_quick_view`; không có quick view thì là liên kết thường tới trang sản phẩm |
| (c) Size < 48em | lưới hiện khi 2–10 size | lưới hiện khi 2–6 size; 7–10 size: ẩn lưới, quick view icon giữ đúng vị trí như thẻ không có lưới |

## 2. Hợp đồng DOM/JS
- (a) Chỉ đổi điều kiện Liquid (`has_zones`, `has_secondary`); HTML với giá trị mặc định `second_image` GIỐNG HỆT hiện tại (so diff HTML trang collection).
- (b) `a.product-card__swatch-more` nằm trong fieldset swatch như cũ. Chữ thấy được giữ "+N" (`product_card.swatch_more`); tên truy cập phải CHỨA "+N" ở đầu (WCAG 2.5.3) rồi tới ý "xem nhanh <tên sản phẩm>" hoặc "xem <tên sản phẩm>" khi không có quick view: khóa mới trong `locales/en.default.json`, có dạng số nhiều. `product-card.js` đã đổi `href` của mọi `a[data-quick-view]` theo màu được chọn: chấp nhận (quick view mở đúng màu đang chọn). Liên kết nằm trên lớp phủ của title link (bấm được).
- (c) Liquid gắn class `product-card--sizes-many` trên gốc thẻ khi `has_size_grid` và số size > 6 (hằng có tên trong `{% liquid %}`, không số ma thuật). CSS tầng 4 trong product-card.liquid ẩn lưới dưới 48em. Lưới ẩn bằng `display: none` (không focus được). Không đổi JS.

## 3. File và trách nhiệm (§0.5)
| File | Trách nhiệm | Sửa |
|---|---|---|
| `snippets/product-card.liquid` | markup + CSS thẻ (tầng 3/4) | điều kiện (a), thẻ `a` (b), class (c), CSS (b)(c), LiquidDoc, `{% comment %}` trên stylesheet |
| `config/settings_schema.json` | setting toàn cục | gỡ 2 checkbox, thêm select `card_image_hover` cùng vị trí trong nhóm Images |
| `config/settings_data.json` | giá trị đã lưu | gỡ 2 khóa cũ, thêm `"card_image_hover": "second_image"` |
| `locales/en.default.schema.json` | chuỗi schema | nhãn + 3 option của select; gỡ khóa cũ nếu không còn nơi dùng |
| `locales/en.default.json` | chuỗi khách | khóa tên truy cập "+N" |
| `docs/foundation-requests.md` | đề xuất cho chủ dự án | cập nhật `theme-settings.csv` |
Không JS mới, không token mới, không setting cấp block. `sections/qa-*` (gitignored) đọc khóa cũ: builder cập nhật nếu cần cho fixture, không stage.

## 4. Nhà của quy tắc CSS
- Kiểu "+N" khi là liên kết (focus-visible, hover trong `@media (hover: hover)` bằng `transition` màu ngắn, forced-colors): tầng 4 trong product-card.liquid, dùng lại token có sẵn của swatch.
- Ẩn lưới size dưới 48em: tầng 4, selector một class + `:has` nếu cần; không `!important`.

## 5. AC của block
- AC-1 (N) Editor/schema chỉ còn MỘT setting ảnh hover với 3 giá trị; mỗi giá trị cho đúng hành vi bảng mục 1 trên `/collections/all` (desktop hover, mobile).
- AC-2 (N) Với giá trị mặc định, HTML các thẻ trên `/collections/all` giống hệt trước khi sửa (trừ (b), (c)).
- AC-3 (N) "+N": click chuột, Enter mở quick view của đúng sản phẩm khi trang có quick view; không có quick view (hoặc tắt JS) thì mở trang sản phẩm.
- AC-4 (N) 375px: sản phẩm 2–6 size hiện lưới ≤ 2 dòng, chữ không bị cắt; 7–10 size không hiện lưới, quick view icon đúng vị trí; ≥ 48em không đổi.
- AC-5 (P) Không thêm request, không thêm JS; CLS do thẻ = 0; CSS thêm ≤ 400 B min (trần ước tính, chốt sau lần đo đầu).
- AC-6 (A) Axe 0 vi phạm trên collection 375/1440 (gồm target-size, label-in-name); "+N" focus-visible rõ ≥ 3:1, tương phản chữ ≥ 4.5:1; Tab thứ tự hợp lý; forced-colors thấy được "+N".
- AC-7 (R) `theme check --path .` 0 lỗi; theme dev upload settings_schema và snippet thành công (trang 200); không còn tham chiếu tới 2 id cũ trong theme (trừ qa-*); §0.5 không có P1.

## 6. Ngân sách và ảnh hưởng
File chung: `product-card.liquid` (đối chiếu `docs/impact-map.md` dòng product-card: collection, search, recommendations, quick view), `settings_schema.json`. Đường: ĐẦY ĐỦ (sửa file dùng chung và vùng nền tảng).
