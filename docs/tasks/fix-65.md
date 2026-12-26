# FIX-65: danh sách liên kết do người bán gõ quá sát (cỡ S)
**Phát hiện:** 2026-12-26, Lighthouse /products/qa-3d-only Accessibility 97, target-size: hai link chữ mẫu trong khối _product-accordion (templates/product.json của người dùng).
**File:** blocks/_product-accordion.liquid, snippets/rich-text.liquid (chỉ CSS).
**AC:** F1 tâm hai link liền nhau >= 24 px ở 375, 1440, axe target-size 0 · F2 đoạn văn, danh sách không link không đổi · F3 320 px, chữ 200 % không vỡ · R1 theme check, validate_theme sạch · A1 Lighthouse Accessibility 100 trên trang sản phẩm.
**Kết quả (nháp, trang tĩnh Chromium):** F1 nhỏ nhất 26 px, axe 11 về 0 (accordion), 7 về 0 (rich-text); F2, F3 ĐẠT; theme check 0 error; validate_theme: xem Lịch sử. A1 chờ trang thật.
**Giới hạn:** hai link ngăn bằng <br> trong một đoạn chưa xử lý; trình duyệt không có :has giữ như cũ.
## Lịch sử
- 2026-12-26: css-builder xong ở nháp. Lead nhận cách :has (danh sách không link đổi 0 px).
- 2026-12-26: validate_theme 2/2 VALID; code-reviewer 0 P0/P1, 1 P2 (luật lặp hai file, chờ FR-FIX65-1). C2: impact-map rich-text.liquid. Còn A1 trên trang thật.
- 2026-12-26 04:53, trang thật (theme dev + proxy, Lighthouse 1 lượt mỗi thiết bị, /products/qa-3d-only): Accessibility 97 lên 100, điện thoại và máy tính, 0 audit trượt. Theme check: chạy lại trước commit.
