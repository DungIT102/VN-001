# FIX-84: khung xem nhanh cao thêm khi chuyển ảnh (cỡ S)

Nguồn: lead thấy khi kiểm FIX-81 (2026-12-28), lỗi có sẵn. File: `sections/quick-view.liquid` (chỉ `{% stylesheet %}`).

**Lỗi:** từ 48em, sang ảnh thứ ba thì hộp thoại cao từ 689 lên 768 px, hàng nút nhảy 79 px.
**Nguyên nhân:** `aspect-ratio: auto` làm kích thước tự nhiên lấy theo ảnh đã tải; ảnh dài hơn 4:5 tải lười xong thì kéo hộp thoại cao lên.
**Cách làm:** `aspect-ratio: 4 / 5` cho ảnh và video ở bố cục hai cột, giữ `height: 100%` (+1 byte CSS).
**Mất:** ảnh dài hơn 4:5 bị cắt bớt trên dưới; sản phẩm chỉ có video ngang có dải nền trên và dưới. Chấp nhận vì khung đứng yên quan trọng hơn khi bấm nút.

| AC | Tiêu chuẩn | Kết quả |
|---|---|---|
| QV-1 | Hộp thoại 0 px chênh khi ảnh sau tải xong | ĐẠT: tĩnh ba trình duyệt (bản cũ FAIL 640 → 768); cửa hàng Chromium 1440×900: 689 ở cả ba lần bấm; `qa-video` 640 ở bốn ảnh |
| QV-2 | Ảnh lấp đầy khung, cột thông tin dài cuộn được, không vượt cửa sổ | ĐẠT tĩnh (8 loại gallery, 3 cửa sổ) |
| QV-3 | Dưới 48em 0 khác | ĐẠT tĩnh (375, 767) |
| QV-4 | theme check 0 lỗi | ĐẠT |

Script: `tools/qa/.state/resume-20261228/qv-khung/qv-frame.cjs`, `fix81-frame2.cjs`. Nợ: Firefox, WebKit trên cửa hàng.
