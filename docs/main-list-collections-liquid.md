# main-list-collections.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-list-collections.liquid` (kèm `templates/list-collections.json`)
Liên quan: [_collection-card-liquid.md](_collection-card-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [base-css.md](base-css.md) · [css-variables-liquid.md](css-variables-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Section của trang `/collections` (PRD-13). Nó in tiêu đề `<h1>`, lặp `collections` trong `{% paginate %}`, mỗi collection là một static block `_collection-card`, rồi gọi snippet `pagination`. Viết tay, 0 JS. Người đọc: template `list-collections.json` và editor.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | section + static block riêng tư `_collection-card` + snippet `pagination` (phương án A) |
| Nơi dùng | chỉ `templates/list-collections.json` (`enabled_on.templates = ["list-collections"]`) |
| Mã PRD | PRD-13 |
| JS | không |
| Ngân sách CSS | trần 3,45 KB minified cho cả 3 file; đo 572 + 1799 + 1037 = 3408 B (section + card + pagination) |
| Đường | đầy đủ |

## 0b. Trước khi sửa tay
Nguồn sự thật là file thật. Template `list-collections.json` là file tracked, chỉ khai section `main` và static block `collection-card`. **`id: 'collection-card'` ở `content_for` phải trùng khóa `collection-card` trong preset và trong template**, nếu lệch thì block không nhận setting của merchant (không báo lỗi).

## 1. Quyết định kiến trúc (Biên bản chốt 2026-12-09, "chốt a")
- **Vấn đề.** Cần thẻ collection dùng lại được và hiện đúng trong editor. Người dùng mô tả cấu trúc section → block.
- **Giải pháp.** Section lặp `collections`; mỗi vòng: `content_for 'block', type: '_collection-card', id: 'collection-card', closest.collection: collection, …`.

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **A. Section + static block `_collection-card`** (chọn) | Khớp editor; card dùng lại được | Thêm 1 file; render block tốn hơn snippet chút ít | Có: 0 JS, setting thẻ nằm đúng chỗ |
| B. Section + snippet card (loại) | Ít file hơn | Lệch cách editor người dùng mô tả | Kém: không có setting riêng của thẻ |

**Đề xuất (đã chốt): A.** Cái MẤT (thêm 1 file, render hơi tốn) được chấp nhận vì khớp editor.
- **Nhược (giá thật).** Mọi thẻ dùng CHUNG id và setting của một block, nên `_collection-card` không được sinh HTML id từ `block.id`. Block cha không đọc được setting của block con: vì vậy `overlay_opacity` dùng `visible_if` đọc setting section (**chưa xác minh trong editor**, xem mục 9).

## 2. Setting và tham số
Setting của section, hiệu lực **Ngay** (đọc trực tiếp trong file này). Không có setting color scheme/collection/image/button (AC-B6).

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` · text | Tiêu đề `<h1>` | **"All collections"** (khóa `list_collections.settings.heading.default`); để trống → `list_collections.default_heading` | `.list-collections__heading` | Ngay |
| `columns_desktop` · range | Số cột từ 768px | 2–5, bước 1, **3** | `--stf-lc-cols-d`; page size; `sizes` ảnh; `eager_count` | Ngay |
| `columns_mobile` · select | Số cột dưới 768px | **`1`**, `2` | `--stf-lc-cols-m`; `sizes` ảnh | Ngay |
| `rows_per_page` · range | Số dòng mỗi trang | 1–10, bước 1, **4** | `paginate by rows × columns_desktop` (mặc định 12) | Ngay |
| `content_position` · select | Chỗ đặt tên | **`outside`**, `inside` | class `collection-card--<giá trị>`; hiện `overlay_opacity` | Ngay |
| `image_ratio` · select | Tỉ lệ khung ảnh | `square`, **`portrait_3_4`**, `portrait_2_3`, `landscape_4_3` | class `collection-card__media--<giá trị>` | Ngay |

Biến truyền sang card: `index`, `eager_count` (= `columns_desktop`), `position`, `ratio`, `columns_desktop`, `columns_mobile`.
**Lưu ý:** kích thước trang = `rows_per_page × columns_desktop` nên đổi số cột desktop đổi cả số thẻ mỗi trang. Trên mobile 1 cột trang vẫn có 12 thẻ.
Khoảng cách cột lấy từ setting toàn cục `listing_column_gap` qua `--stf-product-grid-gap` (người dùng giữ; ảnh thiết kế 16 px).

## 3. Cấu trúc HTML
```
div.list-collections
├─ h1.list-collections__heading.heading-6xl
├─ ul.list-collections__grid[role=list]
│  └─ li.list-collections__item  → a.collection-card (từ block)
├─ nav.pagination (snippet; ẩn khi chỉ 1 trang)
└─ (rỗng) p.list-collections__empty.body-lg  "No collections"
```
- `<h1>` duy nhất của trang; tên collection trong thẻ KHÔNG phải heading (kế hoạch §5).
- `role="list"` trên `ul` vì `list-style: none` trong reset khiến Safari/VoiceOver bỏ ngữ nghĩa danh sách.
- Tiêu đề in bằng `| escape` vì giá trị text của merchant.

## 4. CSS: nhà của từng quy tắc
| Quy tắc | Tầng | Nơi |
|---|---|---|
| lưới, lề trang, heading, câu rỗng | 4 | `{% stylesheet %}` của section |
| `--stf-lc-cols-d`, `--stf-lc-cols-m` | 5 | `{% style %}` neo `#shopify-section-{{ section.id }}` |
| `.heading-6xl`, `.body-lg`, reset | 1/2b | base.css, text-style-presets (chỉ dùng) |
| thẻ | 4 | [_collection-card-liquid.md](_collection-card-liquid.md) |
| phân trang | 3 | [pagination-liquid.md](pagination-liquid.md) |

`{% style %}` chỉ phát khi khác mặc định: `--stf-lc-cols-d` khi cột desktop ≠ 3, `--stf-lc-cols-m: 2` khi mobile = 2. Stylesheet đọc `var(--stf-lc-cols-m, 1)` và `var(--stf-lc-cols-d, 3)`; breakpoint `@media (min-width: 48em)` (768px). **Bẫy:** đổi mặc định 3 hoặc 1 ở cả `{% if %}` lẫn `var(…, mặc định)`, lệch một bên thì lưới sai mà không báo lỗi. Gap = `var(--stf-product-grid-gap)`; lề `max-width: var(--stf-page-width, var(--stf-container-xl))`.

## 5. JavaScript
Không. Phân trang là liên kết thường, hover/focus là CSS, nên không cần custom element.

## 6. Khả năng truy cập
Kết quả từ `docs/reports/main-list-collections.md` (sổ làm việc, không commit) (Chromium, tự động): axe 0 vi phạm mọi mức ở 1440 và 375, Outside và Inside, trang 1 và trang cuối; Tab/Shift+Tab đúng; 400% (360/320) không cuộn ngang. **CHỜ NGƯỜI:** NVDA/VoiceOver (AC-T07-A2). Chưa kiểm: Firefox/WebKit, text spacing 1.4.12.

## 7. Hiệu năng (store 12 collection, Lighthouse 13.6, 3 lần lạnh, trung vị, `/collections?pb=0` trên theme dev)
| Thiết bị | Perf | A11y | LCP | CLS | TBT |
|---|---|---|---|---|---|
| Mobile | 93 (80–94) | 100 | 2,84 s | 0 | 264 ms |
| Desktop | 100 | 100 | 0,66 s | 0,0007 | 6 ms |

**LCP mobile 2,84 s > 2,5 s mục tiêu lab**; chỉ 3 lần đo, đo lại ≥ 10 lần ở mốc template. Phần tử LCP: thẻ 1 (375px), thẻ 2 (1440px). Người dùng chọn phương án B: chỉ thẻ 1 có `fetchpriority="high"` (cả hàng high làm mobile tranh băng thông; chấp nhận LCP 1440 có thể là thẻ 2).

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| 0 collection | `<p>` "No collections", không nav |
| 1 trang | nav không in |
| Không ảnh | khung màu `--stf-scheme-bg-secondary` giữ tỉ lệ |
| Tên dài | `overflow-wrap: anywhere` (card) |
| Trang cuối thiếu thẻ | lưới giữ cột đều, **không** giãn thẻ cuối (người dùng: "tạm thời không làm") |

Collection thật không ảnh/tên dài chưa có trong store; chỉ kiểm bằng fixture.

## 9. Phạm vi ảnh hưởng và câu hỏi mở
- File dùng chung: `snippets/pagination.liquid` (PRD-16 sẽ dùng), `snippets/icon.liquid`, locale — xem [impact-map.md](impact-map.md).
- Câu hỏi mở: (1) editor chưa kiểm: `overlay_opacity` chỉ hiện khi Inside (AC-T01-N3), nhãn không hiện khóa thô (AC-T05-N2). (2) Mobile 1 cột: thẻ 2–3 vẫn eager vì eager theo `columns_desktop`; xét ở mốc template nếu LCP mobile vẫn > 2,5 s. (3) Lý do chọn mặc định `rows_per_page` 4 chưa ghi riêng trong Biên bản; cần chủ dự án xác nhận.

## 10. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error ở 3 file PRD-13.
2. `/collections` store 12 collection mặc định → 12 thẻ trang 1, `<h1>` đúng 1.
3. Đặt `rows_per_page` 1, cột 3 → 3 thẻ/trang, store 12 → 4 trang; trang 1 không nút Trước, trang 4 không nút Sau, trang 4 còn 3 thẻ.
4. Cột mobile = 2 ở 375px → 2 cột; ở 1440px vẫn 3.
5. `<img>` đầu có `fetchpriority="high"`, ảnh thẻ 4+ có `loading="lazy"` (cột 3).
6. axe 1440 và 375 → 0 vi phạm; 320px không cuộn ngang.
7. CSS 3 file ≈ 3408 B minified (trần 3450 B).

Cập nhật tài liệu này khi: đổi id/mặc định setting, đổi id static block, đổi công thức page size, hoặc PRD-16 đổi cách dùng `pagination`.
