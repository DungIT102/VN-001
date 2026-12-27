# facet-sort.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/facet-sort.liquid`
Liên quan: [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [main-collection-liquid.md](main-collection-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [collection-facets-js.md](collection-facets-js.md) · [impact-map.md](impact-map.md)

Snippet in danh sách link sắp xếp (PRD-22), cho collection hoặc kết quả tìm kiếm. Từ PRD-35, `snippets/facet-dialogs.liquid:146` render nó vào dialog `dropdown`; `main-collection` không còn gọi trực tiếp. Viết tay. CSS tầng 3 nằm trong file.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. Giữ `{% doc %}` khớp mục 2.
- **JS đọc `href` và `data-facets-sort`.** Đổi cấu trúc link là gãy lọc tại chỗ mà không báo lỗi.

## 1. Vì sao là link, không phải `<select>`
**Vấn đề.** Menu phải giống video (danh sách có dấu tick), chạy được khi không có JS, và không làm rơi bộ lọc đang bật.

**Giải pháp** (kế hoạch mục 4). Mỗi kiểu là `<a href>` do Liquid dựng từ bộ lọc đang bật (`param_name`, `value`, giá min/max chia `100.0`), thêm `view` nếu là template phụ, rồi `sort_by`. Tên và giá trị qua `url_encode`; không có `page` (cố ý, về trang 1).

| Được | Mất |
|---|---|
| Chạy không cần JS; không trùng tham số | Liquid chỉ biết bộ lọc có trong `collection.filters`: tham số URL lạ bị rơi khi không có JS |

Có JS thì chỉ lấy `sort_by` từ link rồi ghép vào URL hiện tại, nên không mất tham số (câu 1 của task).

**Hiện mọi kiểu Shopify trả về, gồm "Most relevant"** (người dùng chốt 12-23, đảo quyết định PRD-16). Task đã nêu trường hợp "Most relevant" không đổi thứ tự: vẫn hiện theo chốt.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `results` | object | có | — | `collection` hoặc `search`. Lấy `sort_options`, `filters`, và `url` nếu có |
| `current` | string | có | — | Giá trị kiểu đang chọn; link đó có `aria-current="true"` và `autofocus` |
| `base_url` | string | khi `results` là `search` | `results.url` | Đầu của mọi link, ví dụ `/search?q=shirt`. Mỗi giá trị đã `url_encode` (`facet-sort.liquid:8`, `:40`) |

Ví dụ (từ `facet-dialogs.liquid:146`): `render 'facet-sort', results: results, current: sort_value, base_url: base_url`.

**Vì sao có `base_url` (PRD-35).** Object `search` không có `url` (`docs/tasks/search-facets.md:22`). **Quên truyền ở `/search` thì link bắt đầu bằng `?…` và mất `q`**: khách bấm sắp xếp là mất từ khóa, không có lỗi nào hiện ra.
- `base_url` đã có `?` thì snippet nối tiếp bằng `&` (dòng 41–44).
- **Đừng đưa `view`, `sort_by` hay bộ lọc vào `base_url`**: snippet tự thêm (dòng 15–39, 45), đưa vào là trùng tham số.
- Nối bằng `&` thường, không `&amp;`: cả URL được escape một lần khi in (dòng 57).

Nơi gọi (Grep 2026-12-27): chỉ `snippets/facet-dialogs.liquid:146`, và ví dụ trong `{% doc %}`. Qua nó, `main-collection` dùng snippet này; `main-search` cũng vậy nhưng **đang ở nháp PRD-35**, chưa vào `dev`.

## 3. Đầu ra
```
ul.sn-facet-sort.body-md[role=list][data-facets-sort]
└─ li.sn-facet-sort__item > a.sn-facet-sort__link[href][aria-current?][autofocus?]
                              └─ tên kiểu + icon check-tick-or-done (class sn-facet-sort__icon)
```
Là link vì chọn một kiểu = đi tới một URL. Dấu tick luôn được in, chỉ ẩn bằng `visibility`, nên chữ không dịch chuyển.

## 4. CSS
| Luật | Vì sao |
|---|---|
| `.sn-facet-sort__link` `color: inherit`, bỏ gạch chân | Đây là hàng menu |
| `min-height: var(--stf-size-44)` | Vùng chạm 44 px |
| `:focus-visible` vẽ vào trong | Thân dialog cuộn sẽ cắt vòng focus vẽ ra ngoài |

## 5. Khả năng truy cập
Mở menu thì focus vào kiểu đang chọn (`autofocus`); đo bởi a11y-auditor: đạt. Link cao 44 px. **Nợ:** WebKit hiện vòng focus khi mở dialog bằng chuột hoặc chạm (Chromium không), chung cho mọi dialog có `autofocus`; cần xem trên Safari thật. NVDA/VoiceOver chưa kiểm.

## 6. Tự kiểm tra khi sửa
1. Lọc 1 màu và giá tối đa, mở menu: mọi link có đúng các tham số của URL, chỉ khác `sort_by`, không `page`.
2. Đúng 1 link có `aria-current="true"`.
3. Tắt JS, bấm một link: lưới đổi thứ tự, lọc giữ nguyên.
4. `?view=qa-main-collection`: mọi link còn `view=`.
5. `node tools/qa/naming.cjs check snippets/facet-sort.liquid` → `FAIL=0`; `theme check` 0 error.
6. Từ `tools/`: `node qa/collection-facets.cjs sort --width 375`, rồi `1440` → 0 FAIL. Cần đặt `QA_BASE`, `STORE_PASSWORD`, `QA_NO_POPUP=1`, `MSYS_NO_PATHCONV=1`. Sau Task.01a đã đạt trên Chromium; WebKit, Firefox, theme editor **chưa kiểm** (`docs/tasks/search-facets.md:195`).
7. Khi `main-search` vào `dev`: ở `/search?q=qa`, mọi link sắp xếp còn `q` và `options%5Bprefix%5D=last`.

Cập nhật tài liệu này khi: đổi tham số, class `sn-facet-sort*`, `data-facets-sort`, hoặc cách dựng URL.
