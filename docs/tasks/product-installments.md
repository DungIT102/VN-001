# PRD-27 F06 trả góp: Task.01-02 (một nhánh, một commit)

Kế hoạch: `docs/plans/product-installments.md`. Task.03, 04, 05: N/A (không JS, không trạng thái mới, chữ do Shopify). Task.06, 07: ở lượt rà bốn trang.
Rủi ro perf: ảnh LCP không · JS lúc tải: script của Shopify, chỉ ở cửa hàng đủ điều kiện · xê dịch: có, xử lý bằng P1 · file nạp mọi trang: CSS +≤ 200 B.
Viết code ở `../VN-003-product` (nhánh `feat/PRD-27-product-page-draft`), không theme dev, không commit ở đó.

**File được sửa:** `snippets/product-form.liquid`, `blocks/_product-buy-buttons.liquid`.

**Làm**
1. (liquid-builder) Tham số `show_payment_terms` (boolean, mặc định false) khai trong `{% doc %}`. Trong nhánh `is_available`, sau `.product-form__actions`: `<div class="product-form__terms">{{ form | payment_terms }}</div>`. `_product-buy-buttons` truyền `true`.
2. (css-builder) `.product-form__terms`: hết hàng cột; ẩn khi không có `shopify-payment-terms`; có thì giữ chỗ trước.

**LƯU Ý**
1. Bộ lọc chỉ chạy trong `{% form 'product' %}`; không tự viết thẻ `<shopify-payment-terms>`.
2. `.product-form__actions` là `display: contents`: khối mới là con trực tiếp của form (grid).
3. `main-product.js` thay toàn bộ con của form khi đổi biến thể, nên không cần JS.
4. Không `overflow: hidden`: bảng chi tiết của Shopify mở đè lên trang.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|Trang sản phẩm còn hàng: HTML thô có đúng 1 `product-form__terms` trong `[data-product-form]`; biến thể hết hàng: 0; `/products/…?section_id=quick-view`: 0|curl|CR/FN|
|N2|Cửa hàng thử (không đủ điều kiện): khối `display: none`; rect của ô số lượng, "Add to cart", nút ví lệch 0 px so với trước khi sửa, 375 và 1440|rect trước, sau|FN|
|N3|Thay thẻ giả vào HTML máy chủ (route): đổi biến thể thì thẻ giả mới thay thẻ cũ; `form` vẫn là phần tử của lần tải đầu; thêm vào giỏ đúng biến thể|Playwright, Chromium và WebKit|FN|
|A1|Thẻ giả có một dòng chữ và một nút: axe 0 trong form, chữ kế thừa màu scheme, Tab tới nút|axe|FN|
|P1|Thẻ giả hiện nội dung sau 1 s (cao 2 dòng ở 375, 1440): CLS ≤ 0,01|layout-shift|FN|
|R1|theme check 0 error; validate_theme sạch; stylesheet 0 chú thích; ≤ 200 B min; 0 đoạn diff ngoài mục đích|lệnh|CR|

**Lịch sử 2026-12-25:** markup và CSS xong ở thư mục nháp. Trang tĩnh: không có thẻ thì lệch 0 px (320, 375, 1440, Chromium, WebKit); giữ chỗ 2 dòng (`2lh`), CLS 0 ở 1 và 2 dòng, 3 dòng 0,0174 ở 375. Lead giữ 2 dòng: chưa biết số dòng thật, giữ 3 thì banner ngắn để khoảng trống. +174 B min. `naming.cjs` FAIL do class cũ của file: chấp nhận (§5.1).

**CR 2026-12-25:** 0 P0/P1/P2; R1 ĐẠT, N1 đọc code ĐẠT; đổi biến thể chuyển thẻ của Shopify vào form gốc đúng một lần. Còn FN: N1 (curl), N2, N3, A1, P1, sau khi chép hai file vào thư mục chính. Lỗi có sẵn tìm thấy: tắt "show_quantity" thì nút "Add to cart" co lại (FIX-55, làm sau commit của task này, cùng file).

**FN 2026-12-25 (trang thật, thẻ giả), QUA CỔNG:** N1 ĐẠT; N2 ĐẠT (lệch 0 px, 375 và 1440); N3 ĐẠT (Chromium 1440, WebKit 375); A1 ĐẠT (Chromium, axe 0 ở scheme 1–3); P1 ĐẠT (CLS 0 ở 375 và 1440). FIX-55 tái hiện: nút 102,7 px trên cột 649 px (`tools/qa/product-installments.cjs fix55`).

Không kiểm được ở cửa hàng thử (CHỜ NGƯỜI, cần cửa hàng dùng Shopify Payments ở nước hỗ trợ): banner thật, bảng chi tiết thật.
