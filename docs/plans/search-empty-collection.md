# Kế hoạch: search-empty-collection (nối search_empty_collection)

## 0. Biên bản
- 2026-12-26: người dùng yêu cầu làm luôn các setting không có tác dụng, song song nếu được. Giải pháp do LEAD chọn theo nhãn "Empty state collection"; người dùng chưa duyệt từng chi tiết. Không có thiết kế Figma cho trạng thái này.
- Nghĩa đã chọn: collection gợi ý khi tìm KHÔNG RA kết quả. Khác với `featured_products` của `sections/search-drawer.liquid:271` (hiện khi CHƯA nhập gì): giữ nguyên, không thay.
- Mặc định trống, nên cửa hàng hiện tại không đổi gì.

## 1. Giải pháp
- `sections/main-search.liquid` (câu "không có kết quả" ở dòng 30) và `sections/predictive-search.liquid` (dòng 77-78): khi không có kết quả và collection có sản phẩm thì in tiêu đề và tối đa 4 thẻ có sẵn: `/search` dùng `product-card`, ngăn dùng `search-result-card` (lead đổi 2026-12-26, lý do ở task mục 1). Tiêu đề là chữ dịch được trong locale, không dùng tên collection.
- Phần chung hai nơi: một snippet mới nếu trùng hơn vài dòng (§0.5), ngược lại viết tại chỗ; task-planner quyết và nêu lý do.
- Không JS mới. Vùng live vẫn chỉ đọc câu "không có kết quả" một lần, không đọc danh sách gợi ý.

## 2. Ràng buộc
- Không sửa `config/`, `product-card.liquid`, `search-drawer.js`. Lưới dùng lại cách bày thẻ sẵn có của từng nơi.
- Cấp tiêu đề nối đúng thứ tự trang. Ảnh gợi ý lazy ở trang tìm kiếm trừ khi nằm màn hình đầu.

## 3. File
Sửa: `sections/main-search.liquid`, `sections/predictive-search.liquid`, `locales/en.default.json`. Có thể mới: một snippet.

## 4. AC của block
- B1 có collection, từ khóa không ra: /search và ngăn tìm kiếm hiện ≤ 4 thẻ; bấm mở đúng sản phẩm; quick add vẫn chạy ở /search.
- B2 setting trống, collection rỗng, hoặc có kết quả: HTML không đổi so với trước.
- B3 (a11y) axe 0; thông báo đọc đúng một lần. B4 (perf) CLS không tăng khi kết quả chèn vào ngăn.
