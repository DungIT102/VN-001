# facet-dialogs.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/facet-dialogs.liquid`
Liên quan: [facet-buttons-liquid.md](facet-buttons-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [facet-sort-liquid.md](facet-sort-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [collection-facets-update-js.md](collection-facets-update-js.md) · [impact-map.md](impact-map.md)

Snippet in bảng lọc (chip đang lọc, form, nút Show) và menu sắp xếp. Cả hai là hộp thoại, do nút của `facet-buttons` mở. Viết tay, tách từ `main-collection` ở PRD-35 Task.01a. Lý do tách và lý do giữ class cũ: [facet-buttons-liquid.md](facet-buttons-liquid.md) mục 1.

Số dòng trong tài liệu này là của bản 2026-12-27.

```
main-collection ─┬─ facet-buttons ── commandfor ──┐
main-search ─────┤                                ▼
                 └─ facet-dialogs ─┬─ overlay-dialog drawer-start ── facet-filters
                                   └─ overlay-dialog dropdown ────── facet-sort
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file. Không có generator. Giữ `{% doc %}` (dòng 1–23) khớp bảng mục 1.
- **`collection` và `search` khác nhau.** `search` không có `url` (`docs/tasks/search-facets.md:22`) và URL của nó chứa chữ khách gõ. Snippet nhận ra trang tìm kiếm bằng `results.performed` (dòng 31, 76). Sửa phần URL thì thử cả hai loại.
- File còn giữ CSS của `.main-collection__results`, là phần tử do **nơi gọi** in ra (mục 4).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Khi trống | Ý nghĩa | Dòng |
|---|---|---|---|---|---|
| `results` | object | **có** | — | `collection`, hoặc `search` sau khi đã tìm | 37, 115, 146 |
| `panel_id` | string | không | Không in bảng lọc | id của bảng lọc | 25, 135 |
| `sort_id` | string | không | Không in menu | id của menu sắp xếp. Có thì nơi gọi phải đặt `--stf-od-anchor` | 144, 151 |
| `form_id` | string | khi có `panel_id` | Nút Show không gửi form | id riêng của form trên trang | 117, 125 |
| `active_count` | number | không | Không in chip, "Clear all" | Số lọc gỡ được đang bật | 104 |
| `clear_url` | string | không | Link "Clear all" trống | URL không còn bộ lọc nào, xem mục 2 | 30–33, 107 |
| `sort_value` | string | khi có `sort_id` | Không link nào có `aria-current` | Giá trị kiểu sắp xếp đang chọn | 146 |
| `base_url` | string | khi `results` là `search` | `facet-sort` dùng `results.url` | Đầu của mọi link sắp xếp, ví dụ `/search?q=shirt` | 146 |
| `apply_label` | string | không | Nút Show không có chữ khi có JS | Nhãn **đã dịch**, in thẳng, không escape | 128 |
| `show_count` | boolean | không | Không in | In số sản phẩm sau mỗi giá trị lọc | 118 |
| `show_group_name` | boolean | không | Không in | Chip ghi "Color: Red" thay vì "Red" | 63–65 |
| `open_default` | boolean | không | Nhóm đóng | Mở sẵn mọi nhóm lọc | 120 |
| `swatch_size` | string | không | `small` | `small` hoặc `large` | 119 |

`show_count`, `open_default`, `swatch_size` chỉ được chuyển tiếp cho `facet-filters`, nơi có giá trị mặc định thật.

Ví dụ: `main-collection.liquid:218-231`. Collection không truyền `base_url` vì đã có `collection.url`.

**Chỗ đặt:** trong `<collection-facets>`, ngoài `[data-facets-results]` (dòng 3). Nội dung vùng kết quả bị JS thay sau mỗi lần lọc. `main-search` gọi snippet ở `main-search.liquid:209`, truyền `base_url`, `clear_url` thô và `show_count: true` ([main-search-liquid.md](main-search-liquid.md) mục 2.2, 2.3).

## 2. Quyết định: ai mã hóa URL
**Vấn đề.** Trên `/search`, `clear_url` và URL gỡ chip mang chữ khách gõ. In thô vào `href` thì ký tự như `"` có thể phá thuộc tính. Còn trên collection, escape thêm sẽ làm HTML khác mốc.

**Giải pháp.**

| Bước | Ai làm | Ở đâu |
|---|---|---|
| `url_encode` từng giá trị, nối bằng `&` thường | Nơi gọi | Ví dụ `main-collection.liquid:35-43` |
| Escape cả URL cho HTML, chỉ khi `results.performed` | Snippet | Dòng 31–33 (`clear_url`), 76–78 (chip) |
| Nối thêm `view=` cho link gỡ chip | Snippet | Dòng 67–74 |

**Nhược điểm.** Nơi gọi phải nhớ đúng quy ước:
- **Đừng nối bằng `&amp;`**: trên `/search` nó bị escape lần nữa.
- **Tự thêm `view=` vào `clear_url`** (như `main-collection.liquid:40-43`). **Nhưng đừng thêm vào `base_url`**, vì `facet-sort.liquid:36-39` đã tự thêm.
- `search.terms` đã được Shopify escape sẵn. `url_encode` thẳng biến `A&B` thành `A%26amp%3BB`. Phải đổi các thực thể về ký tự gốc trước, `&amp;` đổi sau cùng (`docs/tasks/search-facets.md:187`).

## 3. Cấu trúc HTML
```
overlay-dialog drawer-start (class overlay-dialog--compact)          chỉ khi có panel_id
├─ p.visually-hidden[role=status][data-facets-status=drawer]
├─ div[role=group][tabindex=-1][data-facets-active]                  luôn in, có thể rỗng
│  ├─ "2 selected" + a[data-facets-clear]                            chỉ khi active_count > 0
│  └─ ul > li > a[data-facets-chip][aria-label]
├─ facet-filters
└─ footer: button[type=submit][form=form_id][data-facets-apply]
   ├─ span.main-collection__apply-fallback   "Show results"          khi chưa có JS
   └─ span[data-facets-apply-label]          apply_label             khi có JS
overlay-dialog dropdown (class main-collection__sort-dialog)         chỉ khi có sort_id
└─ facet-sort
```

- **Chip giá.** Bộ lọc giá không có `active_values`, nên code tạo một danh sách giả một phần tử khi có giá min hoặc max (dòng 42–48). Nhờ đó chip giá và chip thường dùng chung một đoạn markup. Cả khoảng giá chỉ là **một** chip.
- **Nút Show nằm ngoài form**, nối bằng `form="<form_id>"` (dòng 125). Sai id thì bấm không có gì xảy ra và không báo lỗi.
- **Khối `[data-facets-active]` luôn được in** vì JS thay nội dung của nó (`collection-facets-update.js:286-287`).
- **Menu sắp xếp phải truyền `scheme`** (dòng 149, 154). `overlay-dialog` chỉ chọn màu ngăn kéo khi tên biến thể có chữ `drawer`; `dropdown` sẽ rơi vào màu của modal.

## 4. CSS (tầng 3, dòng 169–267)
| Luật | Vì sao | Dòng |
|---|---|---|
| `.main-collection__results` giữ `min-height` | Lưới co khi lọc không kéo phần dưới lên. Bảng đang mở thì giữ đủ; đã đóng thì tối đa một màn hình (ghi chú dòng 163) | 170–177 |
| `[aria-busy='true']::after` | Thanh chạy ở mép trên khi đang tải. Không làm mờ lưới, vì chữ phụ ở scheme nâu là 4,63:1 nên mờ dưới 0,977 là trượt tương phản (ghi chú dòng 164) | 179–192 |
| `collection-facets:defined` / `:not(:defined)` | Đổi giữa hai chữ của nút Show, không cần JS ghi | 211–214 |
| Chip, "Clear all" cao 44 px | Vùng chạm | 238 |
| Viền trong suốt của chip | Hiện ra ở `forced-colors` (ghi chú dòng 165) | 249 |

**Chỉ animate `transform`:** thanh tải phóng bằng `scaleX`, không đổi kích thước hay bố cục. Hai `transition` còn lại trong file chỉ đổi màu (nền nút Show, viền chip).

**Nơi gọi phải đặt class `main-collection__results`** lên phần tử `[data-facets-results]` (dòng 4–5). Quên thì lọc vẫn chạy, nhưng mất thanh tải và trang giật.

| Biến công khai | Tác dụng | Mặc định | Nơi đặt |
|---|---|---|---|
| `--stf-main-collection-results-hold` | Chiều cao cần giữ | `0px` | `collection-facets-update.js:12` |
| `--stf-od-anchor` | Tên neo của menu sắp xếp | không có | `{% style %}` của nơi gọi |

## 5. JavaScript
Snippet không có JS riêng. JS tìm phần tử bằng `data-facets-*`. Các vùng `active`, `form`, `sort`, `apply-label` nằm trong `REQUIRED` (`collection-facets-update.js:8`): phản hồi thiếu một vùng mà trang đang có thì tải lại cả trang.

Không có JS: nút Show gửi form, chip và link sắp xếp là link thường.

## 6. Khả năng truy cập
- `aria-label` của chip nói rõ việc: "Remove filter: Color: Red" (dòng 85).
- Khối chip có `tabindex="-1"` để nhận focus khi không còn chip.
- Vùng `role="status"` riêng trong bảng: khi bảng mở, JS báo kết quả ở đây, không ở vùng của trang (`collection-facets-update.js:269`).
- axe 0 vi phạm ở 320, 375, 1440, Chromium (`docs/tasks/search-facets.md:195`). NVDA, VoiceOver: chờ người (`:161`).

## 7. Số đo
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| CSS | 2.224 B minified, 729 B gzip | `css-size.cjs`, 2026-12-27 |
| CLS khi lọc trên collection | cao nhất 0,073 | Chromium, 375 và 1440 (`docs/tasks/search-facets.md:195`) |
| HTML, computed style so với mốc | 6/6 và 18/18, 0 khác | `:194`; computed ở 375 và 1440 |
| WebKit, Firefox, theme editor | **chưa kiểm** | `:195` |

## 8. Nơi gọi và nợ
| Nơi gọi (Grep 2026-12-27) | Trạng thái |
|---|---|
| `sections/main-collection.liquid:218` | Có ở thư mục chính |
| `sections/main-search.liquid:209` | PRD-35 Task.01b: ở thư mục chính, chưa commit, chưa vào `dev` |

Nợ tới đợt refactor (`docs/tasks/search-facets.md:178`, `:193`):
- Phần chip lồng 5 cấp.
- **Phép đếm lọc và khối "0 kết quả" có hai bản**, ở `main-collection` (dòng 16–27, 204–209) và ở `main-search` (dòng 14–26, 148–153). Snippet này chỉ nhận `active_count`, không tự đếm. Sửa cách đếm ở một bên mà quên bên kia thì số trên nút và số chip lệch nhau.
- Class `main-collection__*` không theo tên file.

## 9. Sửa file này thì phải kiểm gì
Kiểm trên collection và `/search` (checklist ở [main-search-liquid.md](main-search-liquid.md) mục 6). `/search` trên WebKit, Firefox, theme editor: chưa kiểm. Lệnh 1–6 chạy từ `tools/`; lệnh 3–6 cần đặt `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`.

1. `node qa/css-size.cjs ../snippets/facet-dialogs.liquid` → `min` 2224 nếu không đổi CSS.
2. `node qa/naming.cjs check snippets/facet-dialogs.liquid` → `FAIL=10`, toàn N1. Nhiều hơn 10 là lỗi mới.
3. `node qa/collection-facets.cjs nojs --width 375`, rồi `parity`, `sort` → 0 FAIL.
4. `node qa/collection-facets-states.cjs busy --width 375`, rồi `live`, `chips`, `cls` → 0 FAIL.
5. `node qa/collection-facets-layout.cjs 375 drawer <thư-mục>`, rồi `menu` → thoát 0.
6. `node qa/collection-facets-a11y.cjs 375 <thư-mục>` → mỗi dòng `AXE` có số vi phạm 0, `dupIds` rỗng.
7. Lặp bước 3–5 với bề rộng 1440; bước 6 với 1440 và 320.
8. Bằng tay: `/collections/all?view=qa-main-collection`, lọc một giá trị. `href` của chip và "Clear all" đều còn `view=`.
9. `shopify theme check --path .` → 0 error.

Cập nhật tài liệu này khi: đổi tham số, đổi `data-facets-*`, đổi quy ước mã hóa URL, trả một khoản nợ ở mục 8, hoặc thêm nơi gọi.
