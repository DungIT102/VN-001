# Kế hoạch: main-list-collections (PRD-13, trang Collection list)
Spec `docs/specs/main-list-collections.md` · ảnh `Desktop/sources/Collection-*.png`.

## 0. Biên bản chốt
- **2026-12-09, người dùng: "chốt a"** (nhận 3 mặc định).
- **Trước đó 2026-12-09:** bỏ color scheme ở section và card; bỏ collection, image khỏi setting card; thêm "số dòng mỗi trang" + phân trang; hover: ảnh zoom nhẹ, tiêu đề gạch chân chạy tới 100%. **Đổi:** thẻ hàng cuối tự giãn = KHÔNG làm ("tạm thời không làm"); lưới giữ cột đều.
- **Phương án A (chọn):** `sections/main-list-collections.liquid` lặp `collections` trong `{% paginate %}`, mỗi vòng `{% content_for 'block', type: '_collection-card', id: 'collection-card', closest.collection: collection %}` (static block, mẫu shopify.dev). 0 JS
  - Được: khớp editor trong ảnh; card dùng lại được sau này.
  - MẤT (chấp nhận): thêm 1 file; render qua block tốn hơn snippet một chút (không đáng kể ở ≤ 50 thẻ/trang).
- **Đã loại:** B section + snippet card (lệch editor người dùng mô tả).
- **Mặc định 1:** `content_position` mặc định Outside. Inside: overlay đen, độ mờ tối thiểu 45% (đổi 12-09: 40% đo 2,85:1 trên trắng). MẤT: tối hơn ảnh 01.
- **Mặc định 2:** card không có nút; cả thẻ là một liên kết.
- **Mặc định 3:** phân trang có Trước/Sau, ẩn khi không có trang; viền nút `--stf-input-border` (3,32:1). Hàng đầu ảnh eager, ảnh đầu `fetchpriority="high"`, còn lại lazy. Không ảnh: khung `--stf-scheme-bg-secondary` giữ tỉ lệ. Rỗng: câu "No collections".
- **Lead tự quyết (gỡ G1 "chưa ánh xạ"):** lề trang `--stf-pd-desktop`; khoảng cột = `--stf-product-grid-gap` (`listing_column_gap`; người dùng giữ, ảnh 16 px); zoom `scale(1.05)` (hằng tầng 4); tỉ lệ ảnh theo setting, mặc định 3:4; cỡ tên dùng class preset `.heading-*` có sẵn; mobile 1 cột.

## 1. AC của block
- AC-B1 (N): Cho trước shop có > `rows_per_page × columns_desktop` collection, khi mở `/collections`, thì trang 1 hiện đúng số đó, có nav phân trang; trang cuối hiện phần còn lại; không có nút Sau ở trang cuối, không có nút Trước ở trang 1.
- AC-B2 (N): thẻ = ảnh collection + tên, một `<a>` tới `collection.url`; không ảnh → khung giữ tỉ lệ; 0 collection → "No collections".
- AC-B3 (N): Hover/focus-visible: ảnh `transform: scale` ~1.05, gạch chân tên chạy 0 → 100% (cả khi tên 2 dòng); `prefers-reduced-motion: reduce` → không chuyển động (gạch chân hiện ngay).
- AC-B4 (A): axe 0 vi phạm mọi mức (desktop 1440, mobile 375; Outside và Inside 45%); một `<h1>`; nav phân trang có `aria-label`, trang hiện tại `aria-current="page"`; ô phân trang ≥ 24×24 px; focus-visible thấy rõ; reflow 320 px không cuộn ngang; forced-colors vẫn thấy viền/trang hiện tại.
- AC-B5 (P): 0 byte JS mới; CSS (section + card + pagination) ≤ trần ước tính task-planner (chốt sau lần đo đầu); ảnh có `width/height`/`sizes`/`widths` đúng cột; CLS trang ≤ 0,1; chỉ hàng đầu eager.
- AC-B6 (R): không setting color scheme, collection, image, button; không sửa file nền tảng; `theme check --path .` 0 error; theme dev upload 200; preset ≠ default; không lặp base.css.

**Issue PRD-13:** Collection list, lưới, phân trang, `templates/list-collections.json`, section + static block + snippet, 0 JS.

## 2. File và chủ sở hữu
| File | Loại | Chủ | Tầng task |
|---|---|---|---|
| `sections/main-list-collections.liquid` | mới | liquid-builder (markup/schema) · css-builder (`{% stylesheet %}`/`{% style %}`) | 01, 02 |
| `blocks/_collection-card.liquid` | mới | như trên | 01, 02 |
| `snippets/pagination.liquid` | mới, DÙNG CHUNG (PRD-16 sẽ dùng) | như trên; CSS tầng 3 trong snippet | 01, 02 |
| `templates/list-collections.json` | mới (tracked) | liquid-builder | 01 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa | liquid-builder | 01 (tối thiểu), 05 |
| `templates/list-collections.qa*.json` (index.qa không có `collections`) | QA, gitignored | liquid-builder | 01 |
| `docs/<tên-file>.md` ×3, `docs/impact-map.md` | tài liệu | doc-writer | C2 |
Không động tới: base.css, css-variables, config/*, layout/*, main-search.liquid.

## 3. Cây block
Section `main-list-collections` (không `blocks` động) → static block `_collection-card` id `collection-card` (private, `closest.collection`). Preset section: `blocks: { "collection-card": { "type": "_collection-card", "static": true } }` — chỉ khai giá trị KHÁC default.

## 4. Schema
Dùng lại: scheme mặc định theme (không setting scheme); `listing_column_gap` → `--stf-product-grid-gap`; ảnh/tên từ admin.
| id | type | default | ghi chú / vì sao cần |
|---|---|---|---|
| `heading` | text | "All collections" (locale) | tiêu đề trang; không có setting toàn cục |
| `columns_desktop` | range 2–5 bước 1 | 3 | ảnh có |
| `columns_mobile` | select 1/2 | 1 | thay "Stack on mobile" |
| `rows_per_page` | range 1–10 bước 1 | 4 | người dùng yêu cầu; page size = rows × columns_desktop |
| `content_position` | select outside/inside | outside | ảnh có; mặc định theo tương phản |
| `image_ratio` | select (adapt?, square, portrait 3:4, portrait 2:3, landscape 4:3) | portrait 3:4 | khác `card_image_ratio` (sản phẩm) |
Card: `heading_size` (select 3 class `.heading-*`; vì: preset toàn cục không có cỡ tên collection) · `overlay_opacity` (range 45–80 bước 5, default 45; vì: overlay toàn cục dành drawer; `visible_if` content_position = inside (không đọc được setting section từ block thì chuyển lên section)).

## 5. Hợp đồng DOM
Section: `<div class="list-collections">` → `<h1 class="list-collections__heading">` → `<ul class="list-collections__grid" role="list">` → `<li>` mỗi thẻ → card. Card gốc `<a class="collection-card collection-card--{{ position }}" href {{ block.shopify_attributes }}>` chứa `.collection-card__media` (img hoặc khung rỗng `aria-hidden`) và `<span class="collection-card__title"><span class="collection-card__title-text">` (gạch chân trên span trong). Tên không phải heading. Pagination: `<nav class="pagination" aria-label="t:pagination.label">` → `<ul>` → link số, `aria-current="page"` trang hiện tại, Trước/Sau có `aria-label` dịch, icon `chevron-*` `aria-hidden`.

## 6. Hợp đồng CSS (5 tầng)
| Nhóm quy tắc | Tầng | File |
|---|---|---|
| lưới, số cột (`--stf-lc-cols-d`, `--stf-lc-cols-m`), heading | 4 + 5 | section `{% stylesheet %}`; `{% style %}` neo `#shopify-section-{{ section.id }}` chỉ phát cột/ratio khác default |
| thẻ, zoom, gạch chân (`background-size` 0→100%, `--stf-duration-base`, `--stf-ease-out`), overlay | 4 + 5 | `_collection-card` `{% stylesheet %}`; độ mờ qua biến instance |
| phân trang | 3 | `snippets/pagination.liquid` `{% stylesheet %}` |
| reset, focus, visually-hidden, `.heading-*` | 1 | base.css, chỉ dùng |

## 7. JS
Không. 

## 8. Ảnh
`image_tag` `widths: '240,360,480,720,960,1440'`, `sizes` theo số cột (mobile 100vw/50vw, desktop `calc((100vw - lề) / cols)`), `loading` eager cho `forloop.index <= columns_desktop`, ảnh đầu `fetchpriority: high`; còn lại lazy. `aspect-ratio` giữ chỗ.

## 9. Ngân sách
CSS trần 3,45 KB min (người dùng "ok" 2026-12-09; 0,6/1,8/1,05) (chốt sau lần đo đầu) · JS 0 · DOM ≤ 10 node/thẻ · CLS: ratio cố định.

## 10. Ảnh hưởng, kiểm thử, rủi ro
File mới; `pagination` sẽ dùng ở PRD-16 (impact-map ở C2). Kiểm: `/collections` + fixture; 1440/768/375 × Outside/Inside × trang 1/giữa/cuối; tên dài, không ảnh, 0 collection, 1 trang. Store ít collection → fixture `rows_per_page` 1. `visible_if` block→section chưa xác minh.
