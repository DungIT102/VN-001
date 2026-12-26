# _product-style-with.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-style-with.liquid`
Liên quan: [scroll-row-liquid.md](scroll-row-liquid.md) · [scroll-row-js.md](scroll-row-js.md) · [product-card-liquid.md](product-card-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [product-recommendations-liquid.md](product-recommendations-liquid.md) · task `docs/tasks/product-page-plus-d.md`, `docs/tasks/product-complementary.md` · kế hoạch `docs/plans/product-complementary.md`

Block riêng tư, viết tay, PRD-19d; PRD-28 (commit 00abf327) thêm nguồn thứ hai. Đó là hàng "Style it with": thẻ của những món merchant chọn trong metafield `custom.style_with`. Danh sách đó không cho ra thẻ nào thì hàng dùng sản phẩm bổ sung (`complementary products`) của Shopify, tối đa 10 thẻ. Trách nhiệm duy nhất: chọn nguồn và đưa từng thẻ vào hàng cuộn. Thẻ do `product-card` vẽ, hàng do `scroll-row` vẽ.

```
lượt 1: metafield custom.style_with ───────────┐
        │ 0 thẻ                                ├─► _product-style-with ─► product-card (mỗi món) ─► scroll-row
        ▼                                      │
lượt 2: metafield shopify--discovery--         │
        product_recommendation                 │
        .complementary_products (tối đa 10) ───┘
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không JS riêng.
- **Bẫy:** `card_sizes` và độ rộng `.product-style-with__item` là một cặp. Đổi 78% hay 44% trong CSS mà không đổi `sizes` thì trình duyệt tải ảnh sai cỡ, không báo lỗi.

| Mục | Giá trị |
|---|---|
| Nơi dùng | khai trong `blocks` của `sections/main-product.liquid`; merchant tự thêm |
| Mã PRD | PRD-19d, PRD-28 |
| JS | chỉ `scroll-row.js` (qua snippet) |

## 1. Quyết định

### 1.1 Merchant chọn sản phẩm bằng metafield
**Vấn đề.** Gợi ý phối đồ khác nhau theo từng sản phẩm; setting của block trên template dùng chung cho mọi sản phẩm.
**Giải pháp.** `main_product.metafields.custom.style_with.value` (danh sách sản phẩm). Mục có `title` rỗng bị bỏ.
**Ưu.** Mỗi sản phẩm một danh sách, sửa trong trang sản phẩm ở admin.
**Nhược.** Phải tạo định nghĩa metafield trước; `info` của setting hướng dẫn. Từ PRD-28, sản phẩm chưa chọn món nào thì dùng nguồn thứ hai (mục 1.4); cả hai nguồn trống mới không hiện gì.
**Cách khác.** Kế hoạch PRD-19d đã chốt metafield; không ghi phương án khác (xem Câu hỏi mở).

### 1.2 Dùng lại `product-card`, không truyền `quick_view`
`render 'product-card', product: style_product, id_prefix: block.id, loading: 'lazy', sizes: card_sizes`. Giống `product-recommendations` (task T01a, LƯU Ý 5).
Được: thẻ giống toàn site. Mất: không có quick view trong hàng này (task 3.7). `id_prefix: block.id` tránh trùng id khi cùng sản phẩm xuất hiện hai nơi.

### 1.3 `sizes` theo kiểu ảnh của section
`sizes` không đọc được `var()`, nên tính tay:

| `section.settings.media_layout` | `card_sizes` |
|---|---|
| mặc định (trượt) | `(min-width: 48em) 22vw, calc((100vw - 40px) * 0.78)` |
| `grid` | `(min-width: 75em) 13vw, (min-width: 48em) 20vw, calc((100vw - 40px) * 0.78)` |

Cách ra số: cột thông tin khoảng nửa trang (lưới: 45% từ 48em, 30% từ 75em), thẻ 44% cột. Ví dụ 0,5 × 44% = 22vw. 40px là padding trang ở mobile.
**Nhược.** Đổi tỉ lệ cột ở `main-product` phải sửa hai nơi. Lỗi chỉ lộ ở dung lượng ảnh.

### 1.4 Danh sách tay trống thì dùng sản phẩm bổ sung của Shopify (PRD-28)
**Vấn đề.** Merchant chưa điền `custom.style_with` thì hàng trống. Kế hoạch ghi Theme Store bắt buộc có gợi ý sản phẩm bổ sung. Gợi ý này **không tự sinh**: người bán chọn từng món trong app Search & Discovery.
**Giải pháp.** Vòng `for source in (1..2)`. Lượt 1 đọc danh sách tay. Lượt 2 đọc `main_product.metafields['shopify--discovery--product_recommendation'].complementary_products.value`, và chỉ chạy khi lượt 1 không in được thẻ nào.

| Quy tắc | Lượt 1 (tay) | Lượt 2 (bổ sung) |
|---|---|---|
| Món không có `title` | bỏ | bỏ, không tính vào trần |
| Số thẻ tối đa | không giới hạn trong block | 10 (`card_count`) |
| Thứ tự | theo metafield | theo metafield |

Hai nguồn **không trộn**: danh sách tay có 1 thẻ thì hàng chỉ có 1 thẻ đó.

**Ưu.** Không JS mới, không request thêm, thẻ có sẵn trong HTML nên tắt JS vẫn thấy.
**Nhược.**
- shopify.dev không mô tả cách đọc metafield này cho theme. **Shopify đổi nơi lưu thì hàng biến mất, không báo lỗi.**
- API gợi ý tự bỏ món hết hàng, giá 0, thẻ quà tặng và món đã trong giỏ. Metafield thì không, nên các món đó vẫn có thể hiện. Lead chốt không lọc, để giữ đúng lựa chọn của người bán.

**Cách khác** (chép từ Biên bản chốt):

| Cách | Được | Mất |
|---|---|---|
| **D. Liquid đọc thẳng metafield (chọn)** | 0 JS, 0 request, chạy cả khi tắt JS | Cách đọc không có trong tài liệu Shopify |
| A. Section trả thẻ và một file JS (chọn trước, đã bỏ) | Đi qua API chính thức | 1 request, thêm 2 file; **trượt CLS: 0,139–0,482** khi khối đang trong màn hình lúc chèn thẻ |
| B. Khối mới riêng | Tách bạch | Hai khối cùng việc, người bán dễ thêm cả hai |
| C. Mở rộng `product-recommendations.js` | Không thêm file | File đó đã lo hai tab và lịch sử xem |

## 2. Setting
| Setting · id | Chỉnh gì | Mặc định | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` (`text`) | tiêu đề hàng | **Style it with** | `<h2>` (đã `escape`) và tên nút mũi tên | Ngay |

Để trống: không in `<h2>`; tên mũi tên dùng `products.style_with.title`.

Chữ `info` của `heading` (đổi ở PRD-28) chỉ hai cách chọn sản phẩm: app Search & Discovery, hoặc metafield `custom.style_with`; làm cả hai thì danh sách tay được dùng. Không có setting để chọn nguồn.

Đầu vào: `closest.product` (dự phòng `product`). Khóa schema: `product_style_with.{name,settings.heading.{label,info,default}}`. Schema có `"tag": null` và một preset.

## 3. Cấu trúc HTML
```
div.product-style-with#ProductStyleWith-<block.id>  (+ block.shopify_attributes)
└─ scroll-row#ProductStyleWithRow-<block.id>.product-style-with__row
     └─ ul → li.scroll-row__item.product-style-with__item → product-card
```
Gốc là `div`: không phải landmark. Tiêu đề `h2` do snippet in.

## 4. CSS (tầng 4, không `{% style %}`)
| Quy tắc | Vì sao |
|---|---|
| `.product-style-with__row { --stf-scroll-row-gap: var(--stf-size-2); }` | thẻ gần sát nhau như thiết kế |
| `.product-style-with__item { width: 78%; }` | dưới 48em thấy một phần thẻ kế |
| từ `48em`: `width: 44%` | theo video thiết kế |

## 5. JavaScript
Không có JS riêng: cuộn và mũi tên là của [scroll-row.js](scroll-row-js.md). Hành vi của thẻ thuộc `product-card`.

## 6. Khả năng truy cập
Nguồn: báo cáo đợt d.
- T07-A1: axe 4.14.1, 375 và 1440: 0 vi phạm ở các trạng thái đã đo.
- T06a-N1: ở cảm ứng, chọn màu trên thẻ hiện đúng 1 ảnh.
- Dưới 48em ô size trên thẻ ẩn theo thiết kế; khách chạm thẻ sang trang sản phẩm.
- Nút "+" của thẻ `qa-one-image` trong hàng này (đợt d chưa kiểm được ở 375): một lần bấm thêm đúng món vào giỏ, Chromium 1440 và WebKit 375 (N4 ĐẠT, `docs/tasks/product-complementary.md`, 2026-12-26).

Hàng dùng nguồn bổ sung (AC A1 của `docs/tasks/product-complementary.md`, Chromium, 2026-12-26): **ĐẠT**. axe 0 vi phạm ở 375 và 1440; ở 1440 Tab qua 32 điểm dừng đều thấy focus, không kẹt; 320 không cuộn ngang. **Lưu ý:** lead tự chạy bằng script, chưa có agent kiểm độc lập. **CHỜ NGƯỜI:** NVDA/VoiceOver, iPhone.

## 7. Hiệu năng
PRD-28, nguồn bổ sung với 3 món (`/products/qa-stock-states`, 2026-12-26, lead chạy):

| Mục | Kết quả | Điều kiện |
|---|---|---|
| P1: CLS cả trang, trước → sau khi có hàng | trượt 1440: 0,00234 → 0,00066; trượt 375: 0,00516 → 0,00041; lưới 1440: 0,00218 → 0,00059; lưới 375: 0,00516 → 0,00041 | trung vị 3 lượt, chặn font, hàng nằm trong màn hình |
| P2 mobile: không hàng → có hàng | Perf 94 → 94, LCP 2.640 → 2.717 ms (+77, ngưỡng +150) | `BLOCK=theme`, proxy H2, 9/9 lượt hợp lệ |
| P2 desktop | Perf 98 → 98, LCP 892 → 828 ms | như trên; Accessibility 100 |

PRD-19d:

| Mục | Kết quả | Điều kiện |
|---|---|---|
| Ảnh | `lazy` cho mọi thẻ | đọc code |
| Request ảnh hover ở cảm ứng | 0 (trước đó 4 khi ép hiện) | 375, Chromium, 4 thẻ |
| Ảnh thẻ tải trước LCP | 4 (trước 8) | T06a, mobile |
| LCP trang đủ đợt d | 2.644 ms so 2.571 (+74) | `BLOCK=theme`, 12 lượt; vẫn > 2,5 s, để đợt refactor |

Việc bỏ ảnh hover ở cảm ứng nằm trong `product-card` (dùng chung), không ở block này. Lợi ích chắc chắn là ít byte hơn, không phải mili giây.

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| Có danh sách tay | chỉ danh sách tay; HTML không đổi so với trước PRD-28 (N1 ĐẠT, giống từng ký tự) |
| Danh sách tay trống, hoặc mọi món đều không có tiêu đề; có sản phẩm bổ sung | thẻ bổ sung, đúng thứ tự (N2 ĐẠT với 3 món, tắt JS) |
| Cả hai nguồn trống | không in gì (N3 ĐẠT: 0 chuỗi `product-style-with` trong HTML) |
| Nhiều hơn 10 món bổ sung | dừng ở 10 thẻ; theo code, chưa thử trên trang thật |
| Mục rỗng tiêu đề | bỏ qua |
| Món bổ sung hết hàng | thẻ hiện huy hiệu Sold out và link, không có nút thêm |
| Ít thẻ, thấy đủ | mũi tên ẩn (`data-static`) |
| Đổi biến thể sản phẩm chính | hàng giữ nguyên (ngoài các `data-product-region`) |
| Không JS | cuộn tay được, không mũi tên |

Sản phẩm ngừng bán có còn trong `.value` không: chưa tra được (task T01a).

**CHỜ NGƯỜI:** giá trị thử của N2 do script ghi vào metafield. App Search & Discovery thật có ghi vào đúng metafield này, đúng thứ tự hay không: **chưa chứng minh**. Theme editor thật: E29 trong `docs/tasks/editor-debts.md`.

## 9. Phạm vi ảnh hưởng
Chỉ `main-product` khai block. Từ PRD-28, sản phẩm chỉ có gợi ý bổ sung cũng có hàng này, nên trang đó nay chứa thêm `product-card` và `scroll-row`. File dùng chung: `product-card`, `scroll-row`. Sửa `product-card` phải kiểm hàng này: xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm có 4 món: 4 `li.product-style-with__item`, đúng thứ tự metafield.
3. 375: thẻ rộng 78% cột (±2 điểm %). 1440, kiểu lưới: 44% (±2).
4. Sản phẩm trống cả hai metafield: 0 `.product-style-with`.
5. Thêm giỏ từ một thẻ ở 1440: 1 POST, đúng sản phẩm của thẻ.
6. Thêm 2 block: 0 id trùng.
7. Sản phẩm trống `custom.style_with`, có 3 món bổ sung, tắt JS: 3 thẻ mỗi khối, đúng thứ tự metafield. Fixture `?view=qa-complementary` và `-grid`; kiểm bằng `tools/qa/style-with-metafield.cjs`. Giá trị thử ghi bằng `tools/qa/complementary-metafield.mjs` (chỉ lead chạy) và phải xóa sau khi đo.

Cập nhật tài liệu này khi: đổi một trong hai metafield, trần 10 thẻ, tỉ lệ thẻ, tỉ lệ cột của `main-product`, hoặc tham số `product-card`.

## Câu hỏi mở
- App Search & Discovery thật có ghi vào metafield mà lượt 2 đọc không? Cần người dùng cài app và thử.
- Với danh sách tay, setting `product_list` có được cân nhắc không? Chưa thấy ghi; hỏi lead. (Gợi ý của Shopify đã có câu trả lời ở mục 1.4.)
- Sản phẩm ngừng bán có còn trong danh sách metafield không? Chưa kiểm.
- 78% và 44% lấy từ video tham khảo; designer chưa xác nhận bằng số.
