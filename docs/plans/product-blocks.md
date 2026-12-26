# PRD-30 Tách khối trang sản phẩm (F12)

## 0. Biên bản chốt
- **2026-12-25 tối, người dùng: "Chốt cách A và cho sửa nhé"**: tách hết cột thông tin thành khối kéo được, ảnh giữ cố định, được sửa `templates/product.json` (lead sao lưu trước, giữ nguyên nội dung người dùng đã nhập, chỉ thêm khối mới vào thứ tự).
- Theme Store, bắt buộc: "elements such as product price, product vendor, and product description should each be individual blocks within the main product section" (requirements mục 5, đọc 2026-12-25).

| Cách | Được | Mất |
|-|-|-|
| **A. Mọi khối cột thông tin kéo được, ảnh cố định (chọn)** | Đúng yêu cầu; app chèn được vào giữa; dùng lại cho section sản phẩm nổi bật (F13) | Đổi dữ liệu `product.json`; thử lại cả trang; merchant có thể xóa nhầm khối (như Dawn) |
| B. Chỉ tách phần đầu, picker, nút mua, mô tả cố định | Ít việc | Mô tả vẫn không kéo được, dễ bị từ chối |
| C. Để tới refactor | Không làm hai lần | Trái thứ tự đã chốt |

**Quyết định của lead (chi tiết kỹ thuật, đổi lại được)**
1. `_product-info` thay bằng năm khối: `_product-vendor`, `_product-badges`, `_product-title`, `_product-price` (kèm dòng thuế), `_product-stock`. `_product-variant-picker`, `_product-buy-buttons`, `_product-description` giữ file, tên, setting; chỉ đổi từ static sang khối thường. `_product-media` vẫn static.
2. Setting: bỏ các ô bật tắt `show_vendor`, `show_badges`, `show_stock` (ẩn hoặc xóa khối là đủ). Còn lại: `show_tax_note` ở khối giá, `stock_full_at` ở khối tồn kho, giữ nguyên id.
3. Mỗi khối thông tin có phần tử gốc LUÔN được in, kể cả khi trống (không chiếm chỗ), mang `data-product-region="info"`: `main-product.js` ghép vùng theo thứ tự nên số vùng phải bằng nhau ở mọi biến thể.
4. Trang vẫn đổi được màu, cỡ khi merchant xóa hết khối `info`: vùng này không còn bắt buộc. Xóa picker hoặc nút mua: trang không lỗi JS.
5. Khoảng cách và đường kẻ giữa phần thông tin và phần chọn hàng do `main-product` giữ (theo con trực tiếp, `[data-product-region]`), không do từng khối, để kéo thứ tự nào cũng không vỡ. Mặc định phải trông Y HỆT hiện tại.
6. Tên file mới theo CLAUDE §5.1 (class `b-product-price`…, không trùng class của snippet `product-price`).

## 1. AC của block
- N1 Section mới thêm và `templates/product.json` đã chuyển: thứ tự mặc định vendor → badges → title → price → stock → picker → buy buttons → description → khối phụ; nội dung merchant đã nhập còn đủ từng ký tự.
- N2 Kéo, ẩn, xóa từng khối; thêm app giữa giá và picker: đúng thứ tự trong DOM, 0 lỗi console của theme.
- N3 Đổi biến thể ở mọi thứ tự khối (mặc định; giá dưới nút mua; không có khối info; app nằm giữa): giá, nhãn, tồn kho, picker, nút mua, thanh mua dính cập nhật đúng; form gốc và trường của app còn nguyên (FIX-50, FIX-51); chèn khối app không bị thay.
- N4 Sản phẩm hết hàng, thẻ quà tặng, trên 250 biến thể, không ảnh, tổ hợp không tồn tại: như trước.
- A1 Đúng một `h1` khi có khối tiêu đề; axe 0; thứ tự Tab theo thứ tự nhìn thấy; câu trạng thái vẫn đọc.
- P1 Trang mặc định: ảnh chụp trước và sau khớp ở 375, 768, 1440 (kiểu slide và kiểu lưới); CLS ≤ 0,01 khi đổi biến thể; LCP không tăng quá nhiễu đo; 0 file JS mới.
- R1 theme check 0 error; `validate_theme` sạch; `naming.cjs` FAIL=0; 0 khóa locale mồ côi; mọi fixture `product.qa-*.json` đã chuyển.

## 2. File
Mới: `blocks/_product-{vendor,badges,title,price,stock}.liquid`. Bỏ: `blocks/_product-info.liquid`. Sửa: `sections/main-product.liquid`, `assets/main-product.js`, `blocks/_product-{variant-picker,buy-buttons,description}.liquid` (chỉ chú thích, khoảng cách nếu cần), hai locale `en`, `templates/product.json`. Fixture `templates/product.qa-*.json` chuyển bằng script `tools/qa/`.

## 3. Rủi ro
- Hai khối picker hoặc hai nút mua cùng trang: JS chỉ biết cái đầu. Theme block không có `limit`; task-planner tra lại tài liệu và đề xuất cách xử lý.
- Theme editor đồng bộ `product.json` ngược từ cửa hàng: tắt theme dev trước khi chuyển dữ liệu.
- `_product-buy-buttons` chứa `sticky-buy` (fixed): kéo đi đâu cũng phải chạy.
- PRD-28 sửa `_product-style-with`, PRD-29 sửa `_product-media`: hai việc đó commit TRƯỚC khi builder F12 bắt đầu.
