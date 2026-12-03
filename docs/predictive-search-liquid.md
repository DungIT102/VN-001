# predictive-search.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/predictive-search.liquid`
Liên quan: [search-drawer-liquid.md](search-drawer-liquid.md) · [search-drawer-results-js.md](search-drawer-results-js.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md`

Section chỉ để render qua Section Rendering API: `/search/suggest?q=…&section_id=predictive-search`. Không nằm trong template hay group nào, không preset, không setting. Viết tay. Người đọc: `search-drawer-results.js` lấy `#shopify-section-predictive-search` từ phản hồi và chèn vào `#SearchDrawer-Results`.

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

## 2. Hợp đồng đầu ra
| Phần tử | Điều kiện | Dùng bởi |
|---|---|---|
| `.predictive-search[data-results-count="N"]` | luôn | số liệu |
| `p[hidden][data-live-text]` | `total_count > 0`: `predictive_search.results_count` (`count: total_count`); không kết quả: `search.no_results` (`terms: predictive_search.terms`) | JS đọc `textContent` đưa vào `#SearchDrawer-Status` |
| `p.predictive-search__message` | chỉ khi `predictive_search.performed` và 0 kết quả | hiển thị dòng "No results for “q”" |
| `ul.predictive-search__grid` + `search-result-card` | tab Products | |
| `ul.predictive-search__links` | Collections, Pages (`| escape` tiêu đề) | |
**Bẫy:** `data-live-text` là hợp đồng với JS (đã đổi từ `data-results-live`, code-reviewer T04). Bỏ nó thì người đọc màn hình không nghe số kết quả, không có lỗi nào.

## 3. Bẫy CSS và linter
Markup bọc trong `theme-check-disable/enable ValidScopedCSSClass` vì class `predictive-search__*` được định nghĩa ở file khác; bỏ cặp này → 7 offense (T02). Section `schema` chỉ có `name` (`t:predictive_search.name`) và `settings: []`.

## 4. CSS
Fragment từ `/search/suggest` không mang `<style data-section-stylesheet>` (đo T02: 0). Vì thế `.predictive-search__tabs/__tab/__grid/__link` nằm trong stylesheet search-drawer ([search-drawer-liquid.md](search-drawer-liquid.md) mục 1.5, 4).

## 5. Khả năng truy cập, hiệu năng
- axe 0 tab 1/2/3; tablist tên "Search result types"; roving tabindex; mũi tên/Home/End vòng (T03b-A1).
- Áp 8 thẻ vào DOM: 0 long task, response→DOM trung vị 9,7 ms, max 12,1 ms (CPU ×4, 5 lượt Chromium, T03b-P1).

## 6. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| 1 ký tự | vẫn gọi API (AC 2: ≥ 1 ký tự) |
| 0 kết quả | dòng no_results |
| Chỉ collections | tab Collections được chọn, không có tab Products |
| Tiếng Việt | "áo" mã hóa `%C3%A1o`, hoạt động (T03b-N1) |
| >8 thẻ, phân trang `/search` | **CHƯA KIỂM** (catalog dev ≤ 12 kết quả): nợ mốc template |

## 7. Phạm vi ảnh hưởng
Gọi: Shopify (qua `section_id`), `search-drawer-results.js`. Dùng: `snippets/search-result-card.liquid`; khóa `predictive_search.*`, `search.no_results`. Xem [impact-map.md](impact-map.md).

## 8. Tự kiểm tra
1. `curl "<store>/search/suggest?q=a&section_id=predictive-search&resources[type]=product,collection,page&resources[limit]=8&resources[limit_scope]=each"` → có `id="shopify-section-predictive-search"` và `data-results-count` bằng số thẻ + link.
2. Truy vấn "zzzzqx": `data-results-count="0"`, `data-live-text` = "No results for “zzzzqx”".
3. Tab đầu `aria-selected="true"`, tab còn lại `tabindex="-1"`.
4. `theme check --path .` → 0 offense.
5. Live: "7 results for “a”" ở dev store (T05).

## Câu hỏi mở
1. Lý do chọn 8 / 5 ngoài G2a: hỏi lead.
2. Lý do tab trống bị bỏ khỏi DOM thay vì vô hiệu (kế hoạch AC 3 cho phép cả hai): chưa ghi nhận.

Cập nhật tài liệu này khi: đổi `section_id`, `data-live-text`, id tab/panel, giới hạn 8/5/5, hoặc PRD-08 đổi thẻ.
