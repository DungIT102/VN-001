# facet-buttons.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/facet-buttons.liquid`
Liên quan: [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [collection-facets-js.md](collection-facets-js.md) · [collection-facets-update-js.md](collection-facets-update-js.md) · [impact-map.md](impact-map.md)

Snippet in hai nút của thanh công cụ: nút Filter (mở bảng lọc) và nút sắp xếp (mở menu). Hai hộp thoại mà chúng mở nằm ở `facet-dialogs`. Viết tay, tách từ `main-collection` ở PRD-35 Task.01a để `/search` dùng lại.

Số dòng trong tài liệu này là của bản 2026-12-27.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. Không có generator. Giữ `{% doc %}` (dòng 1–13) khớp bảng mục 2.
- **Đừng đổi tên `data-facets-selected` và `data-facets-sort-label`.** `collection-facets-update.js:8` liệt kê chúng trong `REQUIRED`: trang đang có mà phản hồi thiếu thì JS bỏ bản vẽ (`:276`) và tải lại cả trang (`:220`).
- Class vẫn là `main-collection__*` dù file tên khác (ghi chú dòng 50). Đây là chủ ý, xem mục 1.

## 1. Vì sao tách, và vì sao giữ class cũ
**Vấn đề.** `/search` cần cùng thanh lọc với collection. Viết riêng thì phải chép khoảng 130 dòng Liquid và 2 KB CSS (`docs/tasks/search-facets.md:38`).

**Giải pháp.** Cách A của task: hai snippet chung, dùng nguyên JS.

| Cách | Được | Mất | Chọn |
|---|---|---|---|
| A. Hai snippet chung | Sửa một nơi, hai trang cùng chạy; ít CSS | Phải thử lại collection; snippet mới mang class cũ | **có** |
| B. Viết riêng trong `main-search` | Không chạm collection | Chép Liquid và CSS | không |
| C. `main-collection` nhận cả `search` | Ít file nhất | File 787 dòng ôm hai việc; đổi `templates/search.json` | không |

Nguồn: `docs/tasks/search-facets.md:35-41`.

**Vì sao hai file, không phải một.** Nút nằm trong thanh công cụ, còn hộp thoại nằm sau vùng kết quả (`main-collection.liquid:112` và `:218`). Đó là hai vị trí khác nhau trong HTML.

**Giữ class `main-collection__*`** để HTML của collection không đổi một ký tự nào có nghĩa, nhờ đó so được bằng máy. Cái mất: tên không khớp file, `naming.cjs` báo 6 lỗi N1. Lead chấp nhận, đổi tên ở đợt refactor (`docs/tasks/search-facets.md:178`).

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Khi trống | Ý nghĩa | Dòng |
|---|---|---|---|---|---|
| `panel_id` | string | không | Không in nút Filter | id của bảng lọc, đi vào `commandfor` | 15, 20 |
| `active_count` | number | không | Không in số | Số lọc gỡ được đang bật; chỉ in khi lớn hơn 0 | 26–29 |
| `sort_id` | string | không | Không in nút sắp xếp | id của menu sắp xếp, đi vào `commandfor` | 34, 39 |
| `sort_label` | string | không | Nút không có tên kiểu | Tên kiểu đang chọn. **Truyền bản chưa escape**: snippet tự `escape` | 43 |

`panel_id` và `sort_id` phải trùng với giá trị truyền cho `facet-dialogs`. **Lệch một bên thì nút bấm không mở gì.**

Ví dụ (từ `main-collection.liquid:112-117`):
```liquid
{%- render 'facet-buttons',
  panel_id: mc_drawer_id,
  active_count: mc_active_count,
  sort_id: mc_sort_id,
  sort_label: mc_sort_option.name
-%}
```

### Việc của nơi gọi
| Việc | Vì sao |
|---|---|
| Đặt trong `<collection-facets>` | JS tìm vùng cần cập nhật bên trong thẻ này; luật xoay mũi tên cũng dựa vào nó (dòng 78) |
| Đặt đầu tiên trong thanh công cụ | Vạch ngăn dùng `:not(:first-child)` (dòng 100–101) |
| Có nút sắp xếp thì đặt `--stf-od-anchor` là một tên `--…` riêng cho từng instance | Menu neo theo biến này (dòng 70). Ví dụ ở `main-collection.liquid:258` |

## 3. Đầu ra
```
button.main-collection__filter-button[command=show-modal][commandfor=panel_id][aria-haspopup=dialog]
├─ icon filter
├─ span  "Filter"
└─ span[data-facets-selected]      (rỗng khi không lọc)
   ├─ span[aria-hidden]  "2"
   └─ span.visually-hidden  "2 selected"
button.main-collection__sort-button[command=show-modal][commandfor=sort_id][aria-haspopup=dialog]
├─ span.visually-hidden  "Sort by"
├─ span[data-facets-sort-label]  tên kiểu
└─ icon chevron-down-small
```
`[data-facets-selected]` luôn được in, kể cả khi rỗng, vì JS cần chỗ để ghi số mới (`collection-facets-update.js:281-282`). CSS ẩn nó bằng `:empty` (dòng 89). **Đừng để khoảng trắng lọt vào trong thẻ khi không lọc**: thẻ có khoảng trắng không còn là `:empty` và hiện ra một chấm tròn trống.

## 4. CSS (tầng 3, dòng 55–107)
| Luật | Vì sao |
|---|---|
| `min-height: var(--stf-size-44)` | Vùng chạm 44 px (dòng 61) |
| Nút Filter `text-transform: uppercase` | Cố định, không theo setting chữ của menu (ghi chú dòng 51) |
| `margin-inline-start: auto` dưới 48em | Đẩy nút sắp xếp về cuối hàng, chỉ khi có nút Filter (dòng 93–97) |
| Vạch ngăn bằng `border-image`, từ 48em | Vạch cao 16 px mà nút vẫn cao 44 px (ghi chú dòng 53) |

**Bẫy.**
- Luật vạch ngăn có cả `.main-collection__size` (dòng 101), là nút cỡ lưới của `main-collection`. Nó nằm ở đây vì chỉ có vạch khi đứng sau một trong hai nút này (ghi chú dòng 53). Đừng xóa vì tưởng nhầm chỗ.
- `main-collection.liquid:365` ẩn số sản phẩm dưới 48em dựa vào `.main-collection__filter-button`. Đổi class phải sửa cả ở đó.

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đặt |
|---|---|---|---|
| `--stf-od-anchor` | Tên neo của menu sắp xếp | không có | `{% style %}` của nơi gọi |

## 5. JavaScript
Snippet không có JS riêng. `command`/`commandfor` mở hộp thoại; JS lọc chỉ ghi lại số và tên kiểu.

## 6. Khả năng truy cập
Nút là `<button>`. Số đang lọc có hai bản: chữ số cho mắt (`aria-hidden`) và câu "2 selected" cho trình đọc màn hình (dòng 27–28). Kết quả kiểm: xem mục 8.

## 7. Nơi gọi (Grep 2026-12-27)
| Nơi gọi | Trạng thái |
|---|---|
| `sections/main-collection.liquid:112` | Có ở thư mục chính |
| `sections/main-search.liquid` | **Đang ở nháp PRD-35** (Task.01b), chưa vào `dev` |

## 8. Số đo
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| CSS | 1.243 B minified, 476 B gzip | `css-size.cjs`, 2026-12-27 |
| CSS của `main-collection` và hai snippet mới | 5.938 B (trước khi tách 5.812, trần 5.962) | `docs/tasks/search-facets.md:106`, `:188` |
| HTML collection so với mốc | 6/6 ca, 0 khác | `docs/tasks/search-facets.md:194` |
| Computed style so với mốc | 18/18, 0 khác | 375 và 1440; 768 không có mốc (`:194`) |
| Script lọc của collection, axe | 0 FAIL, axe 0 | Chromium, 375 và 1440; axe thêm 320 (`:195`) |
| WebKit, Firefox, theme editor | **chưa kiểm** | `:195` |

## 9. Sửa file này thì phải kiểm gì
Kiểm trên collection. Khi Task.01b vào `dev` thì kiểm cả `/search`. Lệnh 1–4 chạy từ `tools/`; lệnh 3–4 cần đặt `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`.

1. `node qa/css-size.cjs ../snippets/facet-buttons.liquid` → `min` 1243 nếu không đổi CSS.
2. `node qa/naming.cjs check snippets/facet-buttons.liquid` → `FAIL=6`, toàn N1. Nhiều hơn 6 là lỗi mới.
3. `node qa/collection-facets-layout.cjs 1440 bar <thư-mục>` và `menu`, rồi lặp với `375` → thoát 0.
4. `node qa/collection-facets-a11y.cjs 375 <thư-mục>` → mỗi dòng `AXE` có số vi phạm 0, `dupIds` rỗng.
5. Mở `/collections/all`, lọc một giá trị: nút Filter hiện "1". Bỏ lọc: chấm tròn biến mất.
6. `shopify theme check --path .` → 0 error.

Cập nhật tài liệu này khi: đổi tham số, đổi `data-facets-*`, đổi tên class ở đợt refactor, hoặc thêm nơi gọi.
