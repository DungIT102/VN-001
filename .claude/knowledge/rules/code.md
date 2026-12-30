# Luật code chung

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Ai viết, lập kế hoạch hay rà code theme.

## 0.5 Code sạch, module hóa, phân tách trách nhiệm (người dùng yêu cầu 2026-12-11; mọi agent viết, lập kế hoạch hoặc kiểm code)
Mục tiêu: mỗi đơn vị code làm MỘT việc, có giao diện rõ, thay được mà không phải sửa nơi khác. Sáu luật kiểm được (code-reviewer chấm mức; mức trong ngoặc):
1. **Một trách nhiệm mỗi đơn vị.** Section: lấy dữ liệu + bố cục vùng. Block: một đơn vị nội dung merchant kéo thả. Snippet: một mảnh markup dùng lại, kèm CSS của chính nó (tầng 3). File JS: một custom element hoặc một hành vi; phần nạp sớm (loader) tách khỏi phần nặng nạp lười bằng `import()`. File làm hai việc không liên quan (P1 nếu mới viết, P2 nếu có sẵn).
2. **Tách lớp theo công nghệ.** Liquid không chứa luật style (chỉ class, `data-*`, custom property trong `{% style %}`); CSS không thay hành vi; JS không đặt style inline và không dựng chuỗi markup mà máy chủ render được (đổi trạng thái bằng class/`aria-*`/`data-*`; markup lấy qua Section Rendering API hoặc `<template>`) (P1).
3. **Giao diện rõ, không chọc vào ruột nhau.** Snippet nhận dữ liệu qua tham số khai trong `{% doc %}`, không đọc biến ngoài phạm vi. JS giao tiếp qua `data-*`, sự kiện tùy biến, hoặc phương thức công khai ghi trong "Hợp đồng JS" của kế hoạch; không truy vấn class nội bộ (`__phần-tử`) hay sửa DOM của component khác (P1 khi phá hợp đồng; P2 khi hợp đồng chưa ghi mà code đã dựa vào).
4. **Không lặp từ lần thứ hai.** Logic hay markup giống nhau ở ≥ 2 nơi → dùng lại hoặc tách snippet/module chung. Nơi cần sửa nằm ngoài "File được phép sửa" thì ghi đề xuất cho lead, không tự sửa (P2; P1 nếu task vừa tạo bản sao của thứ đã có trong `docs/codebase-map.md`).
5. **Dễ đọc.** Tên nói đúng ý nghĩa (không `x`, `tmp`, `data2`); hàm ≤ ~40 dòng, lồng `if`/`for` ≤ 3 cấp (cả Liquid); không code chết, code bị chú thích, `console.log`; chú thích giải thích VÌ SAO, không kể lại code (nhánh làm việc giữ chú thích đầy đủ; CHỈ bản nộp GitHub, Theme Store rút còn ≤ 2 dòng, do lead chạy `tools/qa/comment-lines.cjs`, người dùng 2026-12-30); không số ma thuật (dùng token hoặc hằng có tên) (P2 khi vượt mà không có lý do ghi cạnh code).
6. **Module hóa không trả bằng perf** (§0 đứng trên): không tách file làm tăng request lúc tải hay vượt ngân sách byte; tách theo THỜI ĐIỂM NẠP (lúc tải vs theo ý định) là cách module hóa được ưu tiên. Hai mục tiêu mâu thuẫn thì trình bày theo §0.1, không tự chọn.

## 9. Sửa có tái hiện, diff có lý do
- **U2 Tái hiện trước khi sửa.** AC KHÔNG ĐẠT (và block FIX): người kiểm nộp kèm MỘT lệnh tái hiện (`tools/qa/…` hoặc lệnh đọc) ra FAIL. Builder sửa xong chạy lại đúng lệnh đó, nộp PASS trước khi bàn giao (lệnh cần storefront: lead xếp lượt, mỗi lúc một agent). Người kiểm lượt sau chỉ xác nhận, không dựng lại kịch bản.
- **U3 Mỗi đoạn diff có lý do.** Báo cáo builder có bảng "đoạn diff → AC/LƯU Ý phục vụ"; không định dạng lại, không sửa ké code không liên quan (kể cả trong file được phép sửa). code-reviewer: đoạn diff không gắn AC/LƯU Ý nào = P2 (P1 nếu đổi hành vi).

## 13. Kinh nghiệm: theme check
- **theme check:** `shopify theme check <file>` lỗi non-interactive; luôn dùng `shopify theme check --path .` cho cả theme rồi lọc file của mình.
