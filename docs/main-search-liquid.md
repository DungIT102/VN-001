# main-search.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-search.liquid`
Liên quan: [search-json.md](search-json.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md`

Section chính của trang `/search`, bản TỐI THIỂU (form, danh sách kết quả, phân trang). Viết tay, không setting, không preset. Đây là đường không JS của search-drawer: icon → `/search` có form và kết quả.

## 0. Trước khi sửa tay
Nguồn: file. Thiết kế đầy đủ của `/search` chưa có; designer sẽ làm cùng đợt trang collection (Biên bản §0, câu 3). Đừng coi bố cục hiện tại là thiết kế cuối.

## 1. Vì sao có file này
- **Vấn đề.** Theme chưa có template search; Theme Store bắt buộc (Biên bản §0).
- **Giải pháp:** `templates/search.json` ([search-json.md](search-json.md)) + section này, tối thiểu. Phân trang 12 kết quả mỗi trang (`paginate search.results by 12`, lead G2a).
- **Nhược:** không phải thiết kế đã duyệt; link kết quả trang/bài viết giữ gạch chân UA (comment trong code: không dựa màu một mình).

## 2. Cấu trúc
```
div.main-search#MainSearch-<section.id>
├─ h1.main-search__title (search.title)
├─ form[role=search][aria-label=search.page_form_label] (label ẩn, input q, button snippet 'button')
├─ p.main-search__count[role=status]
├─ ul.main-search__results (product → search-result-card; còn lại li > a.main-search__link)
└─ nav.main-search__pagination[aria-label=main_search.pagination_label]
```
Khóa dùng: `search.title/input_label/placeholder/submit/no_results/page_form_label`, `main_search.results_count/pagination_label/previous/next/page_status`. Form `GET` với `options[prefix]=last`. Giá trị ô nhập: `terms | escape`. `{% render 'button', tag: 'button', type: 'submit' %}` dùng snippet có sẵn.

## 3. CSS (tầng 4, trong file)
`.main-search { grid-template-columns: minmax(0, 1fr); overflow-wrap: anywhere }`.
- **Vấn đề.** Cột `auto` ngầm co theo min-content nên từ dài 1,5× làm trang rộng 549–629 px ở 320 (a11y-auditor T05-A1 KHÔNG ĐẠT).
- **Giải pháp** (css-builder, vòng sửa 1 T05): `minmax(0, 1fr)` + `overflow-wrap: anywhere` (kế thừa xuống title, count, link, tên/giá thẻ). Sau sửa: doc 320, 0 tràn, axe 0.
- **Nhược:** `anywhere` cắt từ ở bất kỳ chữ cái, kể cả tên hợp lệ khi hẹp; CSS +4 B làm tổng thành 3.104 B (> 3.100, người dùng "ok" nâng trần 3,2 KB).
Lưới kết quả: `repeat(auto-fill, minmax(min(100%, var(--stf-size-148)), 1fr))`; vùng chạm link và phân trang ≥ 44.

## 4. Số đo
| Mục | Giá trị | Điều kiện |
|---|---|---|
| CSS main-search | 899 B min | T02 (trước sửa reflow) |
| CSS tổng drawer + main-search | 3.104 B min | sau T05 |
| axe `/search?q=a` | 0 | Chromium + Firefox, T07-A1 |
| Reflow 320 (base/spaced/word) | doc 320, 0 tràn | T05 |
| Phân trang | **CHƯA KIỂM**: catalog dev ≤ 12 kết quả | nợ mốc template |

## 5. Trạng thái biên
Không có `q`: chỉ form. 0 kết quả: dòng `search.no_results`. Ghi nhận a11y: axe báo `region` ở skip-link của `/search` (layout, ngoài block); `h1` có.

## 6. Tự kiểm tra
1. `/search`: h1 "Search", form có `aria-label="Search store"`; drawer có "Quick search".
2. `/search?q=a`: "N results for “a”" và thẻ có style.
3. 320 px, từ dài: `scrollWidth` = 320.
4. >12 kết quả: nav phân trang hiện, "Page 1 of N" (chưa kiểm được).
5. `?q=<script>`: không thực thi (XSS 0, T04-N2).

Cập nhật tài liệu này khi: designer giao thiết kế `/search`, PRD-08 đổi thẻ, hoặc đổi số kết quả mỗi trang.
