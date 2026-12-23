# recently-viewed.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/recently-viewed.liquid`
Liên quan: [recently-viewed-js.md](recently-viewed-js.md) · [product-recommendations-liquid.md](product-recommendations-liquid.md) · [product-recommendations-js.md](product-recommendations-js.md) · [product-card-liquid.md](product-card-liquid.md) · kế hoạch `docs/plans/product-page-plus.md` · tasks `docs/tasks/product-page-plus-e.md`

Section này không bao giờ nằm trên trang. Nó chỉ in các thẻ cho tab "Recently viewed" (PRD-19e) khi JS gọi `/search?q=id:..&type=product&section_id=recently-viewed`. Viết tay. Trách nhiệm duy nhất: biến `search.results` thành các `<li>` thẻ sản phẩm.

```
localStorage (id) → recently-viewed.js → GET /search?...&section_id=recently-viewed
  → file này in <li> → JS xếp theo thứ tự xem → product-recommendations.js chèn vào scroll-row
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator.
- Không có `presets`, nên chủ shop không thêm được section này trong theme editor. Đây là chủ ý (chú thích đầu file).
- **Ba thứ là hợp đồng với JS:** tên file (`section_id=recently-viewed`), thuộc tính `data-product-id` trên `<li>`, và việc `<li>` nằm trong phản hồi của section. Đổi một thứ thì tab đã xem gãy.

## 1. Quyết định: `/search` + section tĩnh
- **Vấn đề:** trình duyệt chỉ nhớ id sản phẩm. Cần biến vài id thành thẻ giống thẻ ở nơi khác.
- **Giải pháp:** MỘT request tìm kiếm cho mọi id (`q=id:A OR id:B`), render bằng section này.
- **Ưu:** một request; thẻ do Liquid in, giống mọi nơi; đúng tài liệu Section Rendering.
- **Nhược:** thêm một file section; section tĩnh **không đọc được setting của section cha**.
- **Cách khác đã cân nhắc** (Biên bản 2026-12-23):

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| **A. `/search` + section tĩnh (chọn)** | Một request; thẻ do Liquid in | Thêm file; không đọc setting của cha | Có |
| B. Mỗi sản phẩm một request | Không cần tìm kiếm | Tới 10 request | Không |
| C. `/search` với id động của section cha | Dùng được setting | Tài liệu Shopify nói không chạy ở trang khác (thử thì chạy, nhưng không dựa vào) | Không |

Hệ quả của A: thuộc tính `sizes` của ảnh phụ thuộc số cột, mà section này không biết số cột. Cách bù: section cha in chuỗi `sizes` vào `data-card-sizes`, JS chép vào từng `img` trước khi chèn (xem [product-recommendations-js.md](product-recommendations-js.md) mục 2.7).

## 2. Setting và tham số
`settings: []`, không có setting. Tên trong schema là `t:recently_viewed.name` ("Recently viewed cards").

Đầu vào là URL: `q` (chuỗi `id:… OR id:…`), `type=product`, `section_id=recently-viewed`. JS ghép `q`; phần còn lại in ở `data-recent-url` của section cha.

## 3. Đầu ra HTML
Với mỗi kết quả:
```
<li class="scroll-row__item product-recommendations__item" data-product-id="{id}">
  {% render 'product-card', product: item, id_prefix: section.id, loading: 'lazy' %}
</li>
```

| Chi tiết | Vì sao |
|---|---|
| Lọc `item.object_type == 'product'` | Chỉ đưa sản phẩm vào `product-card` |
| `id_prefix: section.id` | Id trong thẻ không trùng thẻ gợi ý của section cha |
| `loading: 'lazy'` | Thẻ nằm trong tab, dưới màn hình đầu |
| Không truyền `sizes` | JS gắn sau (mục 1) |
| `data-product-id` | JS xếp lại theo lịch sử |

Dòng `theme-check-disable ValidScopedCSSClass`: class `product-recommendations__item` thuộc CSS của section cha, không phải của file này.

## 4. CSS và JavaScript
Không có `{% stylesheet %}`, `{% style %}` hay thẻ script. CSS thẻ do `product-card` và section cha lo. Hành vi thẻ (`product-card.js`) đã được section cha nạp trước khi có tab.

## 6. Khả năng truy cập
Chỉ là các mục danh sách. Panel, tab, câu trạng thái nằm ở section cha.

## 8. Trạng thái và nội dung biên
| Trường hợp | Kết quả mong đợi (AC T01a-N2) |
|---|---|
| Hai id hợp lệ | 2 `<li>` |
| Thêm id không tồn tại | vẫn 2 `<li>` |
| `q` rỗng | 0 `<li>`, HTTP 200 |

## 9. Phạm vi ảnh hưởng
Nơi gọi duy nhất: `assets/recently-viewed.js`, qua `data-recent-url` do `sections/product-recommendations.liquid` in. Đổi `product-card` thì thẻ ở đây đổi theo.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Mở `/search?q=id:A OR id:B&type=product&section_id=recently-viewed` (A, B là id thật): đúng 2 `<li>` có `data-product-id`.
3. Thêm `OR id:1`: vẫn 2 `<li>`.
4. Theme editor, "Add section": không thấy "Recently viewed cards".

Cập nhật tài liệu này khi: đổi tên file, đổi markup `<li>`, hoặc đổi cách lấy thẻ.

## Câu hỏi mở
1. Phép đo "4 id trả đúng 4 sản phẩm" (12-23) là trên store dev. Store có ứng dụng tìm kiếm khác: chưa xác minh.
