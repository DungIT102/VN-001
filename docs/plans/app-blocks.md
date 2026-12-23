# Kế hoạch: khối ứng dụng trên các trang (PRD-21)

## 1. Biên bản chốt
- 2026-12-23, người dùng nêu: các trang cần có block app để sau này merchant cài ứng dụng lên theme.
- 2026-12-23, người dùng: "Ok" với **phương án B** và ba mặc định:
  1. Làm sau khi merge PRD-20b và FIX-40, trước PRD-20c.
  2. Các trang còn thiếu (F01: trang, liên hệ, blog, bài viết, 404…) là đợt riêng, nhận `@app` ngay từ đầu.
  3. Tới bước kiểm, người dùng cài một ứng dụng đánh giá miễn phí lên store dev; lead gửi từng bước.
- Loại: A (chỉ phần Theme Store bắt buộc: ứng dụng bán thêm, quà tặng không đặt được trong giỏ); C (mọi section nhận `@app`: dễ vỡ bố cục, nhiều chỗ phải kiểm mà ít dùng).
- Cái mất đã nhận: thêm việc ở giỏ; phải kiểm bằng ứng dụng thật; ứng dụng có thể làm tụt điểm tốc độ, ngoài tầm theme.

## 2. Hiện trạng (đọc code 2026-12-23)
- Chỉ `sections/main-product.liquid` khai `@app`; chưa thử với ứng dụng thật.
- Ứng dụng đặt thành section riêng trên template JSON: chưa có `apps.liquid` hay `_blocks.liquid` nên Shopify dùng khung bọc của nền tảng.
- `main-cart`: `content_for 'blocks'` nằm trong `<form>` và trong `[data-cart-content]`. `cart-drawer`: không có vùng block.
- `home`: chỉ nhận `@theme`.

## 3. Ràng buộc từ tài liệu Shopify (đã tra 2026-12-23)
- `@app` không dùng được trong section nhúng tĩnh; không nhận `limit`.
- `apps.liquid`: schema phải có `@app` và một preset; không được có `templates`, kể cả trong `enabled_on`/`disabled_on`.
- Theme block nhận `@app` qua `blocks` trong schema và in bằng `content_for 'blocks'`.
- Theme Store bắt buộc `@app` ở section sản phẩm chính và section sản phẩm nổi bật; khuyên thêm Custom Liquid ở những nơi hay đặt ứng dụng.

## 4. Phạm vi
| Phần | Nội dung | File chính |
|---|---|---|
| **21a** | Khung bọc ứng dụng đúng lề theme | `sections/apps.liquid` (mới) |
| | Vùng ứng dụng trong trang giỏ và ngăn giỏ | `blocks/_cart-apps.liquid` (mới), `sections/main-cart.liquid`, `sections/cart-drawer.liquid` |
| | Section trang chủ nhận ứng dụng | `sections/home.liquid` |
| | Custom Liquid (F11): section và block | `sections/custom-liquid.liquid`, `blocks/custom-liquid.liquid` (mới) |
| **21b** | Section sản phẩm nổi bật có `@app` (F13) | phụ thuộc F12 (tách khối thông tin sản phẩm), `docs/plans/theme-store-gaps.md`; cần thiết kế hoặc người dùng đồng ý để lead đề xuất giao diện → bàn riêng |

File đi kèm 21a: `locales/en.default.schema.json` (và `en.default.json` nếu có chuỗi cho khách). KHÔNG sửa `templates/*.json`, `sections/*-group.json` (file của người dùng).

## 5. Kiến trúc 21a
- **Vùng ứng dụng trong giỏ nằm NGOÀI phần HTML bị thay.** Mỗi lần giỏ đổi, `cart-drawer-update.js` thay toàn bộ `[data-cart-content]` (trang giỏ), `#CartDrawer-Content` và `.overlay-dialog__footer` (ngăn giỏ). Ứng dụng nằm trong đó sẽ mất DOM và trạng thái JS. Nằm trong `<form>` giỏ thì form của ứng dụng cũng hỏng (form lồng form).
- Một section chỉ có một vùng `content_for 'blocks'`, và ở `main-cart` vùng đó đang nằm trong phần bị thay. Vì vậy dùng **static block** `_cart-apps` (đặt bằng `content_for 'block'`), schema của nó chỉ nhận `@app` và `custom-liquid`, in con bằng `content_for 'blocks'`.
- Vị trí: trang giỏ ở sau `[data-cart-content]`, vẫn trong `<cart-page>`; ngăn giỏ ở trong thân dialog, sau `#CartDrawer-Content`. Chưa có ứng dụng thì không để khoảng trống.
- Ứng dụng tự đổi giỏ: tài liệu ghi cách gọi `cart:refresh` để giỏ vẽ lại, và nghe `cart:updated`. Không thêm API mới.
- Không JS mới. CSS: chỉ lề và khoảng cách, theo tên §5.1.

## 6. Setting
Dùng lại độ rộng trang và khoảng cách toàn cục. Setting mới dự kiến: `apps` có "Full width" (checkbox, vì ứng dụng dạng dải cần tràn viền còn dạng nội dung thì không); `custom-liquid` có ô `liquid`. task-planner không thêm setting nào khác.

## 7. AC của block (21a)
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| N1 | Editor cho thêm ứng dụng vào: section Apps trên mọi template JSON đang có, vùng ứng dụng trang giỏ, ngăn giỏ, section `home`; thêm, kéo, xóa, tải lại không lỗi | người dùng + FQ, ứng dụng thật |
| N2 | Trong giỏ: đánh dấu DOM của vùng ứng dụng rồi đổi số lượng, xóa dòng, áp mã: cùng node, trạng thái còn nguyên, ở cả hai giỏ. Chạy được với `custom-liquid` khi chưa có ứng dụng | FQ |
| N3 | Custom Liquid: Liquid và HTML hợp lệ in ra đúng; để trống thì không in khoảng trống | FQ |
| P1 | Không có ứng dụng: 0 request thêm; CSS thêm ≤ 0,5 KB (ước tính, chốt sau lần đo đầu); CLS không đổi | FQ, CR |
| A1 | axe 0 vi phạm; thứ tự Tab trong ngăn giỏ hợp lý; Checkout vẫn thấy và bấm được ở 320×640 khi vùng ứng dụng cao 300 px | AX |
| R1 | theme check 0 error, `validate_theme` sạch; `naming.cjs` FAIL=0; hồi quy `cart-line-key`, `cart-discount`, `cart-after-add n3` | CR, lead |

## 8. Phải thử trước khi xây (T0, trên theme dev)
1. Static block `_cart-apps` nhận khối con trong editor, cả ở section nằm trong overlay group.
2. Section Rendering API trả section có static block mà không làm lệch cách giỏ thay HTML.
3. `apps.liquid` được editor dùng thay khung bọc của nền tảng.

Mục 1 hoặc 2 không chạy được thì dừng và bàn lại với người dùng, không tự đổi phương án.

## 9. Phạm vi ảnh hưởng
`main-cart`, `cart-drawer` (mọi trang), `home`. Bảo mật: Custom Liquid do merchant tự nhập nên tin cậy như code theme; không đưa dữ liệu khách nhập vào đó.
