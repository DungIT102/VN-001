# PRD-39 `product-info`: Designer note, Care, Shipping & Returns, Size & Fit trên trang sản phẩm

## 0. Biên bản chốt
- **30-12:** người dùng yêu cầu tạo trường và điền dữ liệu (ảnh "Tạo thông tin cho trang sản phẩm__01..03"); "Cho quyền" (metaobject); **"Chốt"** cách hiển thị dưới đây, làm trên `demo-02`.
- **Chọn:** dùng lại block `_product-accordion`, thêm ô chọn "Content source"; thêm sẵn 4 mục như ảnh 3; mục "Shipping and returns" cũ chuyển sang lấy dữ liệu mới.
- **Được:** kéo thả, đổi thứ tự, đổi tên như cũ; sản phẩm không có dữ liệu thì mục tự ẩn; block cũ giữ nguyên. **Mất (chấp nhận):** nội dung lấy từ sản phẩm phải sửa ở trang sản phẩm, không sửa trong theme editor.
- **Quyền:** tạo và điền metafield, metaobject cho bốn phần này, trên sản phẩm thật; KHÔNG sửa, xóa trường khác. Đẩy theme: chỉ `demo-02` #193458077992, `--nodelete --only`. **30-12, người dùng:** "Xong thì đẩy lên demo-02 luôn rồi báo tôi": đạt cổng thì đẩy ngay, không hỏi lại, báo sau.
- **30-12 12:48, CHẶN:** `demo-02` nay là theme LIVE (không phải lead publish); CLI từ chối đẩy, KHÔNG dùng `--allow-live`. Danh sách theme chỉ còn `demo-02`, `demo-01`, Development; `dev-test` không còn. Code đã rà (0 P0/P1), nằm ở nháp; chưa file nào của PRD-39 lên cửa hàng. Kéo `demo-02` về lại NGAY trước mỗi lần đẩy: người dùng đang chỉnh `settings_data.json`.
- **30-12, người dùng "Có nhé":** cho đẩy bốn mục này thẳng lên `demo-02` đang live. ĐÃ ĐẨY 2 bước, đúng 5 file, kéo về khớp; mục Shipping cũ in y hệt sau bước 1; 4 sản phẩm thử đúng dữ liệu, 0 lỗi JS, 320 và 375 px không cuộn ngang. Bản trước khi đẩy: `tools/qa/.state/demo02-before-prd39-20261230`. Người dùng 30-12: "Tìm ra lỗi thì sửa? rồi đẩy nha": được đẩy bản sửa lỗi của bốn mục (gồm font "How to measure") lên `demo-02` live, không hỏi lại. Quyền này chỉ cho bốn mục; việc khác lên theme live thì hỏi lại.
- Đang làm: sửa font "How to measure" (nháp), a11y-auditor trên trang thật. Chưa đo LCP sau khi đẩy.
- Đường NHANH, cỡ M: một block, một snippet mới, không JS, không ảnh.

## 1. AC của block
1. Khách mở trang sản phẩm có đủ dữ liệu: thấy 4 mục DESIGNER NOTE, CARE INSTRUCTIONS, SHIPPING & RETURNS, SIZE & FIT GUIDE theo thứ tự đó, đóng sẵn; mở ra đúng nội dung của sản phẩm đó.
2. Sản phẩm thiếu dữ liệu của mục nào thì mục đó không in ra. Shipping thiếu thì dùng chữ nhập trong block; chữ đó cũng trống thì ẩn.
3. Block đã lưu trước đây (không có `content_source`): HTML ra y như cũ.
4. axe 0 vi phạm ở 375 và 1440; bảng size có tên, tiêu đề cột, tiêu đề hàng; 320 px trang không cuộn ngang.
5. LCP, CLS trang sản phẩm không xấu hơn bản trước quá nhiễu đo; CLS lúc tải của block ≤ 0,01.

## 2. Dữ liệu (đã có trên cửa hàng, đọc lại khớp 56/56)
| Phần | Nơi lưu | Sản phẩm |
|---|---|---|
| Designer note | metafield `custom.designer_note` (rich text) | 56 |
| Fit note | metafield `custom.fit_note` (chữ nhiều dòng) | 56 |
| Care | metaobject `care_guide` {`title`, `instructions` rich text}, 7 bộ; `custom.care_guide` tham chiếu | 56 |
| Shipping & Returns | metaobject `shipping_returns` {`title`, `content` rich text}, bộ `standard`; `custom.shipping_returns` tham chiếu | 56 |
| Size guide | metaobject `size_guide` {`title`, `size_table` nhiều dòng, `how_to_measure` rich text}, bộ `dresses`, `shoes`; `custom.size_guide` tham chiếu | 46 (10 túi không có) |

- `size_table`: mỗi dòng một hàng, ô cách nhau bằng `|`, dòng đầu là tên cột (rich text của Shopify không có bảng).
- Bỏ qua 21 sản phẩm `qa-test` và `free-shipping-threshold-international`.
- Nội dung là chữ mẫu: chất liệu đoán từ tên và ảnh; số đo, thời gian giao, hạn trả 30 ngày do lead đặt. Người dùng phải thay trước khi bán thật.
- Trường cũ giữ nguyên: `size_chart`, `fit_guide`, `model_info` (đang hiện ở bảng chọn biến thể).
- Script: `tools/qa/.state/product-info-run.cjs`, `product-info-data.cjs`. KHÔNG chạy lại: ghi đè chỉnh sửa của người dùng.

## 3. File
| File (nháp `../VN-003-lifestyle`) | Việc | Trách nhiệm |
|---|---|---|
| `blocks/_product-accordion.liquid` | sửa | chọn nguồn, quyết ẩn hay hiện, in khung `<details>` |
| `snippets/product-size-fit.liquid` | tạo | in fit note, bảng size, cách đo; tham số `product`; in rỗng khi không có gì |
| `locales/en.default.schema.json`, `locales/en.default.json` | sửa | nhãn setting, tên preset; chữ "How to measure" |
| `<bản dựng demo-02>/templates/product.json` | lead sửa khi đẩy | 4 mục; không sửa `templates/product.json` của nháp, bản chính |

Không động: `main-product.liquid`, `_product-variant-picker.liquid`, `size-chart.liquid`, `product-fit.liquid`, vùng nền tảng.

## 4. Schema của `_product-accordion`
- Thêm `content_source` (`select`, đặt sau `heading`): `custom` "Text below" (mặc định) · `designer_note` "Designer note" · `care` "Care instructions" · `shipping_returns` "Shipping and returns" · `size_fit` "Size and fit". `info` nói rõ: nội dung sửa ở phần Metafields của từng sản phẩm; sản phẩm không có thì mục bị ẩn.
- `content`: `visible_if` khi nguồn là `custom` hoặc `shipping_returns`; `info` nêu ở Shipping đây là chữ dùng khi sản phẩm chưa chọn bộ nào. ID, kiểu, mặc định giữ nguyên.
- Preset: giữ preset cũ; thêm 4 preset cho 4 nguồn, mỗi preset đặt sẵn `heading`, `content_source`; preset Shipping đặt `content` trống để chữ mẫu không lọt ra cho khách.
- Không thêm setting màu, cỡ chữ, khoảng cách.

## 5. DOM và a11y
- Khung `<details>`/`<summary>`/`h2` giữ nguyên. Sản phẩm lấy từ `closest.product`.
- Rich text: in bằng `metafield_tag` rồi qua `safe-rich-text`. Chữ thường: `escape`, fit note thêm `newline_to_br`.
- Bảng: vùng cuộn ngang riêng (`role="region"`, tên, `tabindex="0"`), `<table>` có `<caption>` là `title`, hàng đầu `<th scope="col">`, ô đầu mỗi hàng `<th scope="row">`. Bỏ dòng trống; hàng thiếu ô không vỡ.
- "How to measure": `h3` dưới `h2` của mục.

## 6. CSS
- Rich text của metafield có thẻ bọc `metafield-rich_text_field`: nhịp đoạn, danh sách bên trong phải giống nội dung nhập tay. Nhà: `{% stylesheet %}` của `_product-accordion`.
- Bảng: `{% stylesheet %}` của snippet mới, theo kiểu `.size-chart__content table` (`snippets/size-chart.liquid`), chỉ token. Không sửa giá trị sẵn có của accordion.

## 7. Kiểm
- Trang thật, `demo-02`: `short-halter-dress` (váy, đủ 4), `flat-leather-sandals` (giày), `beaded-handbag` (không bảng size), một sản phẩm `qa-*` (không dữ liệu: mục tự ẩn).
- Bề rộng 320, 375, 1440; chữ 200 %; `forced-colors`.
