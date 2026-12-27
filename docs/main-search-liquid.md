# main-search.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-search.liquid`
Liên quan: [search-json.md](search-json.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [facet-buttons-liquid.md](facet-buttons-liquid.md) · [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [facet-sort-liquid.md](facet-sort-liquid.md) · [collection-facets-js.md](collection-facets-js.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/tasks/search-facets.md`

Section của trang `/search`: ô tìm, kết quả 12 mục mỗi trang, lọc và sắp xếp (PRD-35), phân trang, sản phẩm gợi ý khi không ra gì. Viết tay. Đây cũng là đường không JS của search-drawer. Bản PRD-35 ở thư mục chính, **chưa commit, chưa vào `dev`** (2026-12-27). Số dòng trong tài liệu là của bản này.

## 0. Trước khi sửa tay
- Nguồn: file, không có generator. Ghi chú CSS nằm ở khối `{% comment %}` trước `{% stylesheet %}`.
- `/search` chưa có thiết kế riêng. Đừng coi bố cục hiện tại là thiết kế cuối.
- **Sửa phần lọc thì thử cả collection**: snippet và JS dùng chung.

## 1. Vì sao có file này
- **Vấn đề.** Theme Store bắt buộc có template search; khách cần lọc và sắp xếp kết quả.
- **Giải pháp.** `templates/search.json` ([search-json.md](search-json.md)) + section này. Phần lọc dùng lại `facet-buttons`, `facet-dialogs` và JS của collection.
- **Ưu điểm.** Sửa một nơi, hai trang cùng chạy; không viết thêm JS.
- **Nhược điểm.** Đổi snippet hay `data-facets-*` phải thử hai trang. Class `main-collection__*` xuất hiện ở trang tìm kiếm.
- **Cách khác đã cân nhắc** (`docs/tasks/search-facets.md` mục 1, chọn A):

| Cách | Được | Mất | Hợp? |
|---|---|---|---|
| **A. Hai snippet chung, dùng nguyên JS** | Sửa một nơi | Phải thử lại collection; class cũ tới đợt refactor | có |
| B. Viết riêng trong `main-search` | Không chạm collection | Chép khoảng 130 dòng Liquid, 2 KB CSS | không |
| C. `main-collection` nhận cả `search` | Ít file nhất | Một file ôm hai việc; đổi `templates/search.json` | không |

## 2. Cấu trúc
```
div.main-search#MainSearch-<section.id>
├─ h1.main-search__title
├─ form[role=search] (label ẩn, input q, options[prefix]=last, snippet button)
└─ khi search.performed:
   CÓ thanh công cụ:
   collection-facets#SearchFacets-<id>.main-search__facets
   ├─ p.visually-hidden[role=status][data-facets-status=page]
   ├─ div.main-search__toolbar (facet-buttons + p[data-facets-count])
   ├─ div.main-search__results-area.main-collection__results[data-facets-results]
   │    └─ lưới + nav phân trang, hoặc khối "0 kết quả sau lọc"
   └─ facet-dialogs (bảng lọc, menu sắp xếp)
   KHÔNG có thanh công cụ:
   p.main-search__count[role=status] + lưới / phân trang / gợi ý
```
Giá trị ô tìm: `terms | escape`. Khóa: `search.title`, `input_label`, `placeholder`, `submit`, `no_results`, `suggestions_heading`, `page_form_label`; `main_search.results_count`, `show_results` (one/other), `pagination_label`, `previous`, `next`, `page_status`; `main_collection.empty_filtered`; `facets.clear_all`.

| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `show_filters` (section) | Nút Filter và bảng lọc | **bật** / tắt | `has_filters`, `active_count` | Ngay |
| `show_sort` (section) | Nút và menu sắp xếp | **bật** / tắt | `has_sort` | Ngay |
| `search_empty_collection` (Theme settings) | Collection gợi ý | collection, **trống** | mục 5.1 và ngăn tìm kiếm | Ngay |

**Vì sao hai setting section.** Theme không có setting toàn cục cho việc này, mà app Search & Discovery đặt bộ lọc chung cho collection và tìm kiếm. Merchant dùng app tìm kiếm riêng thì tắt ở đây. Tắt cả hai: không thanh công cụ, không script. Bộ lọc nào có thì do app quyết định.

### 2.1 Khi nào có thanh công cụ
| Tình huống (`active_count` = số lọc đang chọn) | Thanh công cụ | Vùng kết quả |
|---|---|---|
| Chưa tìm | không | chỉ form |
| 0 kết quả, `active_count` = 0 | không | `search.no_results`, gợi ý |
| 0 kết quả, `active_count` > 0 | **có**, câu đếm ghi 0 | `empty_filtered` + "Clear all", không gợi ý |
| Có sản phẩm | có, nếu ít nhất một trong hai setting cho ra nút | lưới, phân trang |
| Chỉ bài viết, trang | không | danh sách link |

- **Vấn đề.** Bài viết và trang không lọc, không sắp theo giá được. Còn khi lọc ra 0, mất thanh công cụ thì khách không gỡ được lọc.
- **Giải pháp.** `has_products` đúng khi: `active_count > 0`; hoặc có kết quả và `search.filters.size > 0`; hoặc trang hiện tại có mục `product` (một trang phân trang có thể toàn bài viết dù trang khác có sản phẩm, nên hỏi bộ lọc trước).
- **Vì sao còn khi lọc ra 0.** `collection-facets-update.js` có danh sách `REQUIRED`. Phản hồi thiếu một vùng mà trang đang có (ví dụ nút sắp xếp) thì JS **tải lại cả trang**.
- **Nhược điểm.** Điều kiện ba nhánh, dễ sửa thiếu.

**Giới hạn đã nhận** (lead, 2026-12-27): link cũ chỉ có **một** giá trị lọc không còn tồn tại thì Shopify không trả bộ lọc nào. Trang ghi "No results", không có "Clear all"; khách tìm lại bằng ô tìm.

### 2.2 URL gốc: vì sao đổi `search.terms` về ký tự gốc (dòng 38–48)
- **Vấn đề.** Object `search` không có `url`, nên phải tự dựng. `search.terms` **đã được Shopify escape HTML**: khách gõ `A&B` thì biến chứa `A&amp;B`. `url_encode` thẳng cho `A%26amp%3BB`, máy chủ đi tìm chữ `A&amp;B`. `unescape_once` không giúp (lead đo thật).
- **Giải pháp.** `replace` `&lt;` `&gt;` `&quot;` `&#39;` về ký tự, rồi **`&amp;` sau cùng**, sau đó mới `url_encode`. Đổi `&amp;` trước thì khách gõ đúng chữ `&lt;` (biến là `&amp;lt;`) sẽ bị biến thành `<`.
- **Kết quả.** `base_url` = `routes.search_url?q=…[&type=…]&options%5Bprefix%5D=last`. `type` chỉ in khi `search.types.size < 3`.
- **Ưu điểm.** Chip, sắp xếp, "Clear all" giữ đúng chữ khách gõ.
- **Nhược điểm.** Danh sách thực thể viết tay. Shopify đổi cách escape thì sai mà không báo lỗi. **Đừng dùng `raw_terms` để in ra HTML**: nó chưa escape. Ô tìm vẫn dùng `terms | escape` (đo thật: không bị escape hai lần).

### 2.3 `clear_url` escape ở đâu (dòng 50–58)
`clear_url` = `base_url` + `view` (nếu có template suffix) + `sort_by` (nếu khác `search.default_sort_by`). Nó được giữ **thô**, nối bằng `&` thường, và escape tại chỗ in:

| Nơi in | Ai escape |
|---|---|
| Link "Clear all" trong khối 0 kết quả (dòng 152) | section: `clear_url \| escape` |
| "Clear all" và chip trong bảng lọc | `facet-dialogs`, khi `results.performed` ([mục 2](facet-dialogs-liquid.md)) |

**Đừng escape khi gán**, và đừng nối bằng `&amp;`: `facet-dialogs` sẽ escape lần nữa. `base_url` không mang `view=` vì `facet-sort` tự thêm.

### 2.4 Câu đếm và `role="status"` (dòng 201–202, 231)
- **Vấn đề.** Khi lọc bằng JS, script đổi câu đếm và cũng ghi vào vùng live riêng. Nếu câu đếm cũng là `role="status"` thì trình đọc màn hình đọc **hai lần**.
- **Giải pháp.** Có thanh công cụ: câu đếm chỉ có `data-facets-count`; vùng live là `p[data-facets-status="page"]`. Không có thanh công cụ (không có script): giữ `role="status"`.
- **Nhược điểm.** Hai nhánh in cùng một câu; kịch bản `search-empty-collection.cjs live` dựa vào `role` ở nhánh không thanh công cụ.
- NVDA, VoiceOver: **CHỜ NGƯỜI**.

### 2.5 Ảnh ưu tiên cho sản phẩm đầu có ảnh (dòng 115–139)
- **Vấn đề.** Ảnh LCP (ảnh lớn đầu màn hình) mà `lazy` thì hiện trễ. Mục đầu danh sách có thể là bài viết, không có ảnh.
- **Giải pháp.** `card_loading = 'eager'`, `card_fetchpriority = 'high'`; chỉ sau khi render một **sản phẩm có ảnh** mới đổi sang `lazy`/`nil`. Hàng gợi ý khi không có kết quả làm y như vậy.
- **Ưu điểm.** Đúng một ảnh `high` dù bài viết hoặc sản phẩm không ảnh đứng trước.
- **Nhược điểm.** Phép chọn ảnh (`featured_image`, thiếu thì `featured_media.preview_image`) phải khớp với `search-result-card` và `product-card`: đổi ở thẻ thì đổi cả ở đây.
- **Cách khác.** `forloop.first`: loại, vì mục đầu có thể là bài viết.

Đo LCP: **CHƯA KIỂM**.

## 3. CSS (tầng 4, trong file)
| Quy tắc | Vì sao |
|---|---|
| `.main-search`: `minmax(0, 1fr)` + `overflow-wrap: anywhere` | Cột `auto` co theo min-content nên từ dài làm trang rộng quá 320. `anywhere` cắt ở bất kỳ chữ cái |
| `.main-search__facets`, `__results-area`: flex cột, gap 24 | Cùng nhịp với `.main-search`. Không dùng grid: lúc tải vùng kết quả giữ chiều cao cũ, hàng grid sẽ giãn ra |
| `.main-search__count` trong toolbar | Dưới 48em một dòng riêng; từ 48em chiếm phần còn lại. Bề rộng không phụ thuộc chữ nên từ khóa dài không đẩy nút. `min-width: 0` |
| `.main-search__results` | `repeat(auto-fill, minmax(min(100%, var(--stf-size-148)), 1fr))` |
| Link, phân trang, "Clear all" | Cao ≥ 44; link giữ gạch chân (không dựa màu) |

Class `.main-collection__results` (thanh tải, giữ chiều cao) có CSS ở `facet-dialogs`. `{% style %}` đặt `--stf-od-anchor: --SearchSort-<section.id>` cho menu sắp xếp (chỉ khi `has_sort`).

JS: không có JS riêng. `collection-facets.js` (`defer`) chỉ in khi có thanh công cụ. Không JS: nút Show gửi form; chip, sắp xếp, phân trang là link.

## 4. Số đo và trạng thái kiểm (2026-12-27)
| Mục | Giá trị | Điều kiện |
|---|---|---|
| CSS main-search | 1.534 B minified, 524 B gzip | trần AC-T01b-P2: 1.558 B |
| T01b-N1: K1–K5, không `q` | ĐẠT, **trừ** 0 kết quả có collection gợi ý: CHƯA KIỂM | cửa hàng, Chromium, 375 và 1440 |
| T01b-N2: tắt JS | ĐẠT | Chromium, 375 và 1440 |
| T01b-N3: bảo mật | ĐẠT, 0 phát hiện | Chromium, 1440, `tools/qa/security-search.cjs` |
| T01b-A1, A2 | CHƯA KIỂM (đang đo) | |
| T01b-N4, Task.03, Perf, WebKit, Firefox, theme editor | CHƯA KIỂM | |

## 5. Trạng thái biên
Không có `q`: chỉ form. 0 kết quả: bảng ở mục 2.1. Khách lọc thì Shopify tự bỏ bài viết và trang; trang không có câu báo trước (theo mặc định G2a). Tắt `show_filters` mà URL còn tham số lọc: `active_count` = 0, nên 0 kết quả sẽ không có "Clear all" (suy từ code, chưa thử).

**Nợ tới đợt refactor** (`docs/tasks/search-facets.md`, `docs/refactor-backlog.md`): đếm lọc, chọn mục sắp xếp và khối 0 kết quả có **hai bản** ở file này và `main-collection` (sửa một thì sửa cả hai); `| t | escape` ở dòng 64 và 139.

### 5.1 Sản phẩm gợi ý khi không ra kết quả
- **Vấn đề.** Tìm không ra thì khách không có lối đi tiếp.
- **Giải pháp.** Khi 0 kết quả, `active_count` = 0, collection `search_empty_collection` có sản phẩm: `h2.heading-xl` + tối đa 4 `product-card` theo thứ tự collection.
- **Ưu điểm.** Máy chủ in sẵn, tắt JS vẫn thấy; quick add chạy.
- **Nhược điểm.** Nạp thêm `product-card.js`. Ở 1440 bốn thẻ chỉ chiếm khoảng nửa hàng. Thẻ khác thẻ kết quả.
- **Cách khác.** Snippet chung cho trang và ngăn: loại, vì khác thẻ, cấp tiêu đề, class lưới, `loading`; phần trùng khoảng 3 dòng mà cần hơn 5 tham số.

Dễ làm hỏng: gợi ý phải nằm ngoài `p[role=status]` (nếu không trình đọc đọc cả danh sách); thẻ đầu CÓ ẢNH `eager` + `high`, còn lại `lazy`; **đổi lưới thì tính lại `suggestion_sizes`**; không truyền `quick_view` vì trang không có khung xem nhanh.

**Lưu ý:** không có thiết kế Figma cho trạng thái này. Cần designer xác nhận chữ và `heading-xl`.

Trạng thái gợi ý **trên bản PRD-35: CHƯA KIỂM**.

## 6. Tự kiểm tra
Từ khóa trên store dev: K1 `qa` (23 kết quả, 2 trang), K3 `title:privacy`, K4 `title:zzzzqx`, K5 = K1 + `filter.v.price.gte=999999999`.
1. `shopify theme check --path .` → 0 error.
2. `/search`: 1 `h1`, 0 `collection-facets`, 0 script lọc.
3. `/search?q=qa`: 1 thanh công cụ; đúng 1 ảnh lưới `fetchpriority="high"`; `collection-facets.js` in 1 lần; "Page 1 of 2".
4. K5: thanh công cụ còn, câu đếm "0 results", có "Clear all", 0 `h2` gợi ý.
5. K3, K4: 0 thanh công cụ; câu đếm có `role="status"`.
6. Tắt hai setting: 0 thanh công cụ, 0 script.
7. Tắt JS, K1: lọc, Show, sắp xếp, gỡ chip, trang 2: URL còn `q` và `options[prefix]=last`.
8. `node tools/qa/security-search.cjs <chế độ>` (lệnh đầy đủ ở đầu file script): 0 phát hiện; chế độ `bad` phải thoát 1.
9. Chọn collection gợi ý, mở K4: 1 `h2`, tối đa 4 `.product-card`, 1 ảnh `high`. Đừng dùng `zzzzqx` trần: tìm kiếm chấp nhận gõ sai.
10. Ở 320 px với từ dài: `scrollWidth` = 320.

## Câu hỏi mở
- Designer: thiết kế `/search` và trạng thái gợi ý.
- File làm nhiều việc (tìm, lọc, phân trang, gợi ý). `/search` tự viết phân trang, không dùng `snippets/pagination.liquid` (theo mặc định G2a, ghi backlog).

Cập nhật tài liệu này khi: có thiết kế `/search`, đổi setting, điều kiện thanh công cụ, cách dựng URL, lưới, số kết quả mỗi trang, trả nợ ở mục 5, hoặc có kết quả đo mới cho mục 4.
