# main-search.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-search.liquid`
Liên quan: [search-json.md](search-json.md) · [search-result-card-liquid.md](search-result-card-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · `docs/plans/search-drawer.md` · `docs/plans/search-empty-collection.md`

Section chính của trang `/search`, bản TỐI THIỂU (form, danh sách kết quả, phân trang, sản phẩm gợi ý khi không ra kết quả). Viết tay, không có setting riêng, không preset; chỉ đọc một Theme setting là `search_empty_collection` (mục 5.1). Đây là đường không JS của search-drawer: icon → `/search` có form và kết quả.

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
├─ nav.main-search__pagination[aria-label=main_search.pagination_label]
└─ chỉ khi 0 kết quả và collection gợi ý có sản phẩm (mục 5.1):
   h2.heading-xl (search.suggestions_heading) + ul.main-search__results (≤ 4 × li > product-card)
```
Khóa dùng: `search.title/input_label/placeholder/submit/no_results/suggestions_heading/page_form_label`, `main_search.results_count/pagination_label/previous/next/page_status`. Form `GET` với `options[prefix]=last`. Giá trị ô nhập: `terms | escape`. `{% render 'button', tag: 'button', type: 'submit' %}` dùng snippet có sẵn.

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
Không có `q`: chỉ form. 0 kết quả: dòng `search.no_results`, thêm sản phẩm gợi ý nếu merchant đã chọn collection (mục 5.1). Ghi nhận a11y: axe báo `region` ở skip-link của `/search` (layout, ngoài block); `h1` có.

### 5.1 Sản phẩm gợi ý khi không ra kết quả (2026-12-26)
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `search_empty_collection` (Theme settings, nhóm Search) | Collection lấy sản phẩm gợi ý | collection, **trống** | trang `/search` và ngăn tìm kiếm ([predictive-search-liquid.md](predictive-search-liquid.md) mục 1.4) | Ngay |

- **Vấn đề.** Tìm không ra thì trang chỉ có một câu, khách không có lối đi tiếp. Setting `search_empty_collection` đã có trong Theme settings nhưng chưa file nào đọc, merchant đổi mà không thấy gì.
- **Giải pháp.** Nhánh `elsif suggestions != blank and suggestions.products_count > 0` in `h2` và tối đa 4 `product-card` theo thứ tự của collection. Setting trống hoặc collection rỗng thì không vào nhánh này, HTML như cũ.
- **Ưu điểm.** Không thêm JS hay CSS vào file. Máy chủ in sẵn nên tắt JS vẫn thấy. Quick add của thẻ chạy, vì ở trang này script và CSS của `product-card` nằm trong cây render.
- **Nhược điểm.** Khi hiện gợi ý, trang nạp thêm `product-card.js` do chính thẻ in ra. Ở 1440, bốn thẻ chỉ chiếm khoảng nửa hàng vì dùng lại lưới `auto-fill` của trang kết quả. Thẻ gợi ý (`product-card`) khác thẻ kết quả (`search-result-card`).
- **Cách khác đã cân nhắc.** Một snippet chung cho trang và ngăn: loại, vì hai nơi khác thẻ, cấp tiêu đề, class lưới và `loading`; phần trùng chỉ khoảng 3 dòng, còn snippet cần hơn 5 tham số.

Bốn chi tiết dễ làm hỏng:
1. **Gợi ý nằm NGOÀI `p[role=status]`.** Đưa vào trong thì trình đọc màn hình đọc cả danh sách sản phẩm.
2. Thẻ 1 dùng `loading: 'eager'`, `fetchpriority: 'high'` vì có thể là ảnh LCP; từ thẻ 2 trở đi là `lazy`.
3. `suggestion_sizes` khai bề rộng cột thật: 148–228 px từ khung nhìn 348 px, hẹp hơn thì một cột đầy hàng. Mặc định của `product-card` là `25vw`, tức 360 px ở 1440, nên sẽ tải ảnh lớn hơn cần thiết. **Đổi lưới `.main-search__results` thì tính lại chuỗi này.**
4. Không truyền `quick_view`, vì trang không có khung xem nhanh.

**Lưu ý:** trạng thái này không có thiết kế Figma. Chữ "You may also like" và class `heading-xl` (nhỏ hơn `h1` `heading-3xl`) theo mặc định của kế hoạch task. Cần designer xác nhận.

| Đã kiểm (2026-12-26, trang thật) | Kết quả |
|---|---|
| Đủ 4 thẻ, bấm thẻ, quick add; có JS và tắt JS; 375 và 1440 | đạt, Chromium, Firefox, WebKit |
| Từ khóa 120 ký tự liền, 320 và 375 | không tràn ngang, ba trình duyệt |
| HTML khi setting trống, collection rỗng, hoặc có kết quả | giống bản trước |
| axe; ảnh gợi ý | axe 0 (Chromium); thẻ 1 là ảnh duy nhất fetchpriority high, tải 533 px cho khung 162 px ở mật độ 3; CLS 0. Lighthouse trang này: **chưa kiểm** |

## 6. Tự kiểm tra
1. `/search`: h1 "Search", form có `aria-label="Search store"`; drawer có "Quick search".
2. `/search?q=a`: "N results for “a”" và thẻ có style.
3. 320 px, từ dài: `scrollWidth` = 320.
4. >12 kết quả: nav phân trang hiện, "Page 1 of N" (chưa kiểm được).
5. `?q=<script>`: không thực thi (XSS 0, T04-N2).
6. Chọn collection có ≥ 5 sản phẩm, mở `/search?q=title:zzzzqx`: trong `.main-search` có 1 `h2`, đúng 4 `.product-card`, đúng 1 ảnh `fetchpriority="high"` (thẻ 1). Thêm `&page=2`: vẫn 4 thẻ. Đừng dùng `zzzzqx` trần: tìm kiếm chấp nhận gõ sai, ngày 2026-12-26 từ này vẫn ra 17 kết quả ở dev store.
7. Bỏ trống setting: trong `.main-search` có 0 `h2`, 0 `.product-card`.

Cập nhật tài liệu này khi: designer giao thiết kế `/search`, đổi `search_empty_collection` hoặc lưới kết quả, PRD-08 đổi thẻ, hoặc đổi số kết quả mỗi trang.
