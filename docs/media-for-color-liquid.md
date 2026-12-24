# media-for-color.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/media-for-color.liquid`
Liên quan: [_product-media-liquid.md](_product-media-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [main-product-js.md](main-product-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-page-plus.md`

Snippet viết tay, không in markup. Nó trả lời một câu hỏi: "media nào của sản phẩm thuộc màu của biến thể này?" và in ra danh sách id. Bốn nơi gọi (mục 1) đọc kết quả bằng `capture` rồi tự lọc. Trách nhiệm duy nhất: chọn id. Sắp thứ tự, giới hạn số ảnh và dựng HTML là việc của nơi gọi.

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này. Không generator.
- **Luật khớp màu có HAI bản:** ở đây và ở phần swatch của `snippets/product-card.liquid`. Sửa một bên thì sửa bên kia, không thì thẻ sản phẩm và trang sản phẩm hiện ảnh khác nhau mà không báo lỗi. Đây là nợ đã ghi (`docs/refactor-backlog.md`, dòng 2026-12-22).

## 1. Giao diện
| Tham số | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `product` | product | Có | — | Sản phẩm sở hữu media |
| `variant` | variant | Có | — | Biến thể cần lấy màu |

**Đầu ra:** chuỗi `,id,id,` (dấu phẩy ở cả hai đầu), theo thứ tự media của sản phẩm. Ví dụ minh họa: `,111,333,`. Không có gì khớp thì in chuỗi rỗng.

Vì sao có phẩy hai đầu: nơi gọi kiểm `matched_media_ids contains ',111,'`. Không có phẩy thì id `11` sẽ "khớp" bên trong `111`.

**Cách gọi** (nhớ `strip` sau `capture`, rồi mới so với `''`):
```liquid
capture matched_media_ids
  render 'media-for-color', product: product, variant: current_variant
endcapture
assign matched_media_ids = matched_media_ids | strip
```

**Nơi gọi** (Grep 2026-12-24):
| File | Dùng kết quả để |
|---|---|
| `blocks/_product-media.liquid` | lọc gallery trang sản phẩm |
| `sections/quick-view.liquid` | lọc ảnh quick view (chỉ `media_type == 'image'`) |
| `snippets/sticky-buy.liquid` | ảnh của thanh mua dính khi biến thể chưa gán ảnh |
| `snippets/cart-line-item.liquid` (FIX-54) | ảnh dòng giỏ khi biến thể chưa gán ảnh |

**Lưu ý:** `sticky-buy` và `cart-line-item` lấy media khớp ĐẦU TIÊN, kể cả video hay 3D; khi đó ảnh hiện ra là ảnh bìa của nó (`docs/refactor-backlog.md`).

## 2. Quyết định: lọc theo alt và tên file
- **Vấn đề.** Đổi màu mà gallery vẫn hiện đủ ảnh mọi màu thì khách phải tự tìm ảnh đúng màu.
- **Giải pháp** (người dùng 2026-12-22, Biên bản): so tên màu với alt và tên file của ảnh.
- **Ưu.** Merchant không phải cấu hình gì ngoài đặt alt hoặc tên file. Máy chủ lọc nên tải trang và đổi màu dùng chung một luật.
- **Nhược** (người dùng chấp nhận): tên màu phải có ĐỦ trong alt hoặc tên file; kiểu Trượt cũng đổi khác trước ở sản phẩm có ảnh khớp màu.
- **Cách khác.** Chỉ đưa ảnh của biến thể lên đầu (vế cũ của AC-19a): bị thay theo yêu cầu người dùng. Không có bảng so sánh nào khác được ghi.

## 3. Luật khớp
| Bước | Luật |
|---|---|
| 1. Option nào là màu | Option ĐẦU TIÊN (theo thứ tự `product.options_with_values`) có ít nhất một giá trị mang `swatch`. Không dựa vào tên "Color". Không option nào có swatch: in rỗng |
| 2. Tên màu | `variant.options[vị trí - 1]`, qua `handleize` ("Chocolate Brown" thành `chocolate-brown`), rồi bọc hai gạch: `-chocolate-brown-`. Sau `handleize` không còn gì: in rỗng |
| 3. Chuỗi của mỗi media | `-<alt>--<tên file>-`, cả hai đã `handleize`. Alt và tên file lấy từ `preview_image`, nên video và model 3D theo cùng luật |
| 4. Alt trùng tên sản phẩm | Bỏ qua alt đó (nó có thể là giá trị thay cho alt trống); tên file vẫn được xét. So chuỗi nguyên văn |
| 5. Khớp | Chuỗi ở bước 3 chứa chuỗi ở bước 2 |
| 6. Giới hạn | Chỉ 50 media đầu (`for ... limit: 50`; không phân trang thì Liquid dừng ở đó) |
| 7. Không khớp gì | In rỗng; nơi gọi hiện đủ ảnh như khi không lọc |

**Vì sao bọc `-…-`:** để chỉ khớp nguyên từ. Màu `red` thành `-red-`, không tìm thấy trong `textured`. Alt và tên file cách nhau bằng `--` nên tên màu không thể khớp nửa ở alt, nửa ở tên file.

**Bẫy.**
- **Tên màu nhiều từ phải có đủ, liền nhau, đúng thứ tự.** Màu "Chocolate Brown": alt "Dress chocolate brown front" khớp. Alt "Brown dress" KHÔNG khớp (thiếu một từ). Alt "Brown chocolate" hay "Chocolate dress brown" cũng KHÔNG khớp (đủ từ nhưng không liền, hoặc sai thứ tự).
- **Màu ngắn khớp cả màu dài hơn.** Màu "Brown" khớp ảnh có alt "Chocolate Brown", vì `-brown-` nằm trong đó. Nếu sản phẩm có cả hai màu, ảnh Chocolate Brown cũng hiện khi chọn Brown.
- Từ trùng tên màu ở chỗ khác trong alt ("red carpet") cũng tính là khớp.

## 4. Hướng dẫn cho merchant
1. Mở sản phẩm trong admin, bấm vào ảnh, điền alt.
2. Viết đúng tên màu như trong option, đủ mọi từ, liền nhau. Ví dụ màu "Chocolate Brown": `Satin dress, chocolate brown, front view`.
3. Đừng để alt chỉ là tên sản phẩm (bị bỏ qua).
4. Cách thay thế: đặt tên file chứa tên màu trước khi tải lên, ví dụ `dress-chocolate-brown-1.jpg`.
5. Đặt cho MỌI ảnh của màu đó. Khi một màu có ít nhất một ảnh khớp, các ảnh không khớp bị ẩn (kể cả ảnh chung như bảng chất liệu).
6. Màu không có ảnh nào khớp: khách thấy đủ mọi ảnh.
7. Option màu phải có swatch, nếu không thì không lọc.

## 5. Checklist khi sửa file này
1. `shopify theme check --path .`: 0 error.
2. `/products/strappy-back-midi-dress?section_id=quick-view&variant=<id>`: Red 6 ảnh, Ivory 6, Black 5 (dữ liệu store dev, AC-T03b-N1).
3. Sản phẩm `qa-five-images` (không ảnh khớp): đủ 5 ảnh.
4. Màu "Chocolate Brown" không có ảnh khớp: hiện như trước khi lọc.
5. Đổi luật: sửa cả `snippets/product-card.liquid`, rồi kiểm trên collection: ảnh lúc tải và ảnh sau khi bấm ô màu.
6. (FIX-54) Thêm Gathered knot midi dress, Black / L vào giỏ: ngăn giỏ và `/cart` hiện ảnh đen.

Cập nhật tài liệu này khi: đổi cách nhận option màu, chuỗi so khớp, giới hạn 50, định dạng đầu ra, hoặc gộp với luật của `product-card`.
