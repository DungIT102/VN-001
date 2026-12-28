# predictive-search.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/predictive-search.liquid`
Liên quan: [search-drawer-liquid.md](search-drawer-liquid.md) · [search-drawer-results-js.md](search-drawer-results-js.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [main-search-liquid.md](main-search-liquid.md) · `docs/plans/search-drawer.md` · `docs/plans/search-empty-collection.md`

Section chỉ để render qua Section Rendering API: `/search/suggest?q=…&section_id=predictive-search`. Không nằm trong template hay group nào, không preset, không có setting riêng; chỉ đọc một Theme setting là `search_empty_collection` (mục 1.4). Viết tay. Người đọc: `search-drawer-results.js` lấy `#shopify-section-predictive-search` từ phản hồi và chèn vào `#SearchDrawer-Results`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file. **Tên file = `section_id`** (theo mẫu tài liệu Shopify, Biên bản §0): đổi tên file là gãy request mà Shopify không báo lỗi rõ.
- CSS của file này KHÔNG ở đây mà ở `sections/search-drawer.liquid` (mục 4).

## 1. Quyết định
### 1.1 Section riêng thay vì render lại cả drawer
Lead chốt (Biên bản §0, dòng chi tiết phương án): section riêng, "không render lại cả drawer". Lý do ngoài câu này chưa được ghi nhận. Ưu: phản hồi nhỏ (chỉ kết quả). Nhược: một section không dùng được trong editor.

### 1.2 Giới hạn và cắt
- **Giải pháp** (Biên bản G2a): API gọi `resources[limit]=8` + `resources[limit_scope]=each` (mặc định API là `all`, nên tổng bị chia chung); Liquid cắt sản phẩm 8, collections 5, pages 5. Đếm bằng `count_products/collections/pages` rồi `total_count`.
- Lý do chọn con số 8 và 5 ngoài G2a chưa được ghi nhận.

### 1.3 Mẫu ARIA tabs
`div[role=tablist]` + `button[role=tab]` với `id=PredictiveSearch-Tab-<type>`, `aria-controls=PredictiveSearch-Panel-<type>`, `aria-selected`; panel `role=tabpanel`, `aria-labelledby`. Tab đầu có kết quả được chọn (`selected_type`: products → collections → pages). Tab trống bị bỏ khỏi DOM (không vô hiệu). Roving tabindex: tab không chọn có `tabindex="-1"`. JS ở [search-drawer-results-js.md](search-drawer-results-js.md).

### 1.4 Sản phẩm gợi ý khi không ra kết quả (2026-12-26)
- **Vấn đề.** Tìm không ra thì ngăn chỉ có một câu. Theme setting `search_empty_collection` đã có nhưng chưa file nào đọc.
- **Giải pháp.** Khi 0 kết quả, collection khác `blank` và `products_count > 0`: in câu "không có kết quả", rồi `h3` (`search.suggestions_heading`) và tối đa 4 `search-result-card`. Không có collection hoặc collection rỗng thì chỉ in câu như cũ. Câu này viết một lần trong `{% capture no_results_message %}`, hai nhánh cùng in ra.
- **Chọn thẻ nào trong ngăn:**

| Lựa chọn | Được | Mất |
|---|---|---|
| **`search-result-card` (chọn)** | Không thêm JS. CSS chắc chắn có mặt. Giống lưới `featured_products` của ngăn | Không có quick add trong ngăn (trang `/search` có) |
| `product-card`, kèm in script và CSS của thẻ ở `search-drawer.liquid` | Có quick add | Thêm 13 KB JS (chưa nén) và CSS của thẻ ở MỌI trang; giỏ mở chồng lên ngăn đang mở |

**Bẫy: đừng đổi sang `product-card` mà không làm gì thêm.** Có hai lý do:
1. Phản hồi đi qua `DOMParser` rồi mới chèn vào trang, nên thẻ `<script>` bên trong không chạy. Trang chưa có sẵn thẻ sản phẩm nào thì quick add rời sang `/cart`, còn swatch, lưới size và ảnh hover không phản hồi.
2. Theo tài liệu Shopify (tra 2026-12-26), `styles.css` chỉ gồm CSS của file trong cây render của trang. Section này không nằm trong cây đó nên thẻ có thể mất hết CSS. **Preview của dự án chưa lọc CSS, nên lỗi này không lộ khi thử.**

Không tách snippet chung với `/search`: xem [main-search-liquid.md](main-search-liquid.md) mục 5.1.

### 1.5 Cột gợi ý có tô chữ khớp (PRD-37)
- **Vấn đề.** Video mẫu có cột "Suggestions" bên cạnh kết quả, phần khớp với chữ đang gõ được tô (`docs/plans/home-upgrade-10.md` mục 2).
- **Giải pháp.** Lấy `predictive_search.resources.queries` (JS thêm `query` vào `resources[type]`). Có gợi ý thì in `div.predictive-search__suggestions`: `h3` (`predictive_search.suggestions_heading`) và tối đa 5 link tới `routes.search_url?q=…&options[prefix]=last`; gốc nhận thêm class `predictive-search--suggestions`. Không có gợi ý thì không in cột.
- **Tô chữ:**

```liquid
assign query_label = query.text | escape
if query_label == query.text
  assign query_label = query_label | highlight: predictive_search.terms
endif
```
  `escape` đổi `&` thành `&amp;`. Nếu tô trên chuỗi đó, từ khóa "a" có thể chèn thẻ vào giữa `&amp;` và làm hỏng chữ. Nên chỉ tô khi escape không đổi gì.
- **Ưu:** không JS để tô; chữ khách gõ luôn in dạng chữ. **Nhược:** gợi ý có ký tự `' & " < >` thì không được tô (đã duyệt); tô bằng `--stf-scheme-bg-secondary` và chữ đậm, không vàng như video.
- **Cách khác:** in `query.styled_text` có sẵn. Task PRD-37 ghi "KHÔNG in `styled_text`"; lý do không được ghi thêm.
- **Lưu ý nền tảng:** `resources.queries` không có trong tài liệu Liquid; đã xác nhận trên cửa hàng với "bag" (H5, 10-N2). Không có thì cột tự ẩn.

### 1.6 "View all" và thẻ bộ sưu tập (PRD-37)
- **"View all":** `button[type=submit][form="SearchDrawer-Form"]`, chữ `predictive_search.view_all`. Nút gửi chính form tìm, nên đi tới `/search?q=…` với từ đang gõ mà không cần JS riêng. Chỉ in khi `total_count > 0`. **Bẫy:** đổi id form ở `search-drawer.liquid` thì nút thành vô tác dụng, không báo lỗi.
- **Bộ sưu tập** là thẻ ảnh 4:5 (trước là danh sách link): ảnh `collection.image`, thiếu thì `collection.products.first.featured_image`; `alt=""` vì tên nằm trong cùng link. Ảnh ngang bị cắt về 4:5 nên `sizes` xin gấp khoảng hai (`(min-width: 48em) 50vw, 170vw`).

## 2. Hợp đồng đầu ra
| Phần tử | Điều kiện | Dùng bởi |
|---|---|---|
| `.predictive-search[data-results-count="N"]` | luôn (N không đếm gợi ý) | số liệu |
| `div.predictive-search__suggestions` | có `resources.queries`, kể cả khi 0 kết quả | hiển thị (mục 1.5) |
| `div.predictive-search__main` | luôn | bọc tab, panel, "View all" hoặc phần "không có kết quả" |
| `p[hidden][data-live-text]` | `total_count > 0`: `predictive_search.results_count` (`count: total_count`); không kết quả: `search.no_results` (`terms: predictive_search.terms`) | JS đọc `textContent` đưa vào `#SearchDrawer-Status` |
| `p.predictive-search__message` | chỉ khi `predictive_search.performed` và 0 kết quả | hiển thị dòng "No results for “q”" |
| `div.search-drawer__empty` > `p.predictive-search__message` + `div.search-drawer__group` (`h3.search-drawer__heading`, `ul.search-drawer__grid`, ≤ 4 `search-result-card`) | 0 kết quả và collection gợi ý có sản phẩm (mục 1.4) | hiển thị; JS không đọc |
| `ul.predictive-search__grid` + `search-result-card` | tab Products | |
| `ul.predictive-search__grid` + `li.predictive-search__collection` | tab Collections (thẻ ảnh, mục 1.6) | |
| `ul.predictive-search__links` | tab Pages (`| escape` tiêu đề) | |
| `button.predictive-search__view-all[form="SearchDrawer-Form"]` | `total_count > 0` | gửi form sang `/search` |
**Bẫy:** `data-live-text` là hợp đồng với JS (đã đổi từ `data-results-live`, code-reviewer T04). Bỏ nó thì người đọc màn hình không nghe số kết quả, không có lỗi nào. JS chỉ lấy phần tử `[data-live-text]` ĐẦU TIÊN: giữ nó ngoài `div.search-drawer__empty` để vùng live không đọc tên sản phẩm gợi ý.

## 3. Bẫy CSS và linter
Markup bọc trong `theme-check-disable/enable ValidScopedCSSClass` vì class `predictive-search__*` và `search-drawer__*` được định nghĩa ở file khác; bỏ cặp này → 7 offense (T02). Section `schema` chỉ có `name` (`t:predictive_search.name`) và `settings: []`.

## 4. CSS
Fragment từ `/search/suggest` không mang `<style data-section-stylesheet>` (đo T02: 0). Vì thế mọi class `.predictive-search__*` (gợi ý, tab, lưới, link, thẻ bộ sưu tập, "View all") nằm trong stylesheet search-drawer ([search-drawer-liquid.md](search-drawer-liquid.md) mục 1.5, 4). Phần gợi ý dùng lại `.search-drawer__empty/__heading/__grid` của chính stylesheet đó, nên đổi các class này phải kiểm cả hai file.

## 5. Khả năng truy cập, hiệu năng
- PRD-37: 10-N2 ĐẠT trên theme dev (gợi ý, chữ tô, 3 cột, View all, Clear, chữ `<b>` in dạng chữ); axe 0 bảng tìm ở 375 và 1440 (10-A1, Chromium). Số đo dưới đây là trước PRD-37.
- axe 0 tab 1/2/3; tablist tên "Search result types"; roving tabindex; mũi tên/Home/End vòng (T03b-A1).
- Áp 8 thẻ vào DOM: 0 long task, response→DOM trung vị 9,7 ms, max 12,1 ms (CPU ×4, 5 lượt Chromium, T03b-P1).
- Phần gợi ý (2026-12-26, trang thật): câu "không có kết quả" đọc đúng một lần (Chromium, Firefox, WebKit); CLS 0 ở 375 và 1440 (Chromium). axe 0 (Chromium). Lighthouse: **chưa kiểm**.

## 6. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| 1 ký tự | vẫn gọi API (AC 2: ≥ 1 ký tự) |
| 0 kết quả, setting trống hoặc collection rỗng | chỉ dòng no_results, HTML như trước khi có gợi ý |
| 0 kết quả, collection có sản phẩm | dòng no_results + tiêu đề + tối đa 4 thẻ (mục 1.4) |
| 0 kết quả, từ khóa 120 ký tự liền | ngăn không tràn ngang ở 320 và 375, ba trình duyệt ([search-drawer-liquid.md](search-drawer-liquid.md) mục 4) |
| Chỉ collections | tab Collections được chọn, không có tab Products |
| Chỉ có gợi ý (0 sản phẩm, bộ sưu tập, trang) | cột gợi ý + câu "không có kết quả" (và sản phẩm gợi ý của merchant nếu có) |
| Tiếng Việt | "áo" mã hóa `%C3%A1o`, hoạt động (T03b-N1) |
| >8 thẻ, phân trang `/search` | **CHƯA KIỂM** (catalog dev ≤ 12 kết quả): nợ mốc template |

## 7. Phạm vi ảnh hưởng
Gọi: Shopify (qua `section_id`), `search-drawer-results.js`. Dùng: `snippets/search-result-card.liquid` (2 nơi: tab Products và gợi ý, cả hai truyền `sizes` và `show_sale: true`); form `#SearchDrawer-Form`; khóa `predictive_search.*`, `search.no_results`, `search.suggestions_heading`; Theme setting `search_empty_collection`; class `.search-drawer__*` của `sections/search-drawer.liquid`. Xem [impact-map.md](impact-map.md).

## 8. Tự kiểm tra
1. `curl "<store>/search/suggest?q=a&section_id=predictive-search&resources[type]=product,collection,page&resources[limit]=8&resources[limit_scope]=each"` → có `id="shopify-section-predictive-search"` và `data-results-count` bằng số thẻ + link.
2. Truy vấn `title:zzzzqx`: `data-results-count="0"`, `data-live-text` = "No results for “title:zzzzqx”". Collection gợi ý có ≥ 5 sản phẩm: đúng 4 `.search-result-card`; setting trống: 0 thẻ. Đừng dùng `zzzzqx` trần: ngày 2026-12-26 từ này vẫn ra kết quả ở dev store.
3. Tab đầu `aria-selected="true"`, tab còn lại `tabindex="-1"`.
4. `theme check --path .` → 0 offense.
5. Live: "N results" (`predictive_search.results_count`); T05 đo "7 results" khi gõ "a" ở dev store.
6. Trong bảng tìm, gõ "bag": có cột gợi ý, chữ "bag" được tô, tối đa 5 link; bấm "View all search results" tới `/search?q=bag`. (`curl` ở bước 1 phải thêm `query` vào `resources[type]` mới có gợi ý.)

## Câu hỏi mở
1. Lý do chọn 8 / 5 ngoài G2a: hỏi lead.
2. Lý do tab trống bị bỏ khỏi DOM thay vì vô hiệu (kế hoạch AC 3 cho phép cả hai): chưa ghi nhận.

Cập nhật tài liệu này khi: đổi `section_id`, `data-live-text`, id tab/panel hoặc id form, giới hạn 8/5/5, cột gợi ý, sản phẩm gợi ý, hoặc thẻ kết quả.
