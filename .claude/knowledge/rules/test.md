# Luật kiểm và đo

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Agent kiểm. Cách mở trang đầy đủ: `.claude/knowledge/testing.md`.

## 1. Đo điểm
- **Cách đo Perf và LCP:** điểm tính trên phần THEME kiểm soát (chặn script nền tảng Shopify), trung vị 5 lượt; LCP < 2,0 s mong muốn, 2,0–2,5 s ĐẠT nhưng báo cáo phải ghi phần tử LCP và nguyên nhân, > 2,5 s KHÔNG ĐẠT (giữ hai mức: người dùng "ok" 2026-12-26); TBT ≤ 200 ms cũng tính trên phần theme; mỗi trang tự đạt, không lấy trung bình; block mới không được làm LCP trang tăng quá nhiễu đo. Cách đo đầy đủ và thời điểm bắt buộc: `.claude/knowledge/testing.md` mục 1.
- Điểm Lighthouse là điểm của CẢ TRANG. Ở cấp block ta kiểm bằng ngân sách (byte, DOM, CLS, ứng viên LCP); đo điểm thật ở mốc template.
- Lighthouse a11y 100 KHÔNG chứng minh tuân thủ WCAG: công cụ tự động chỉ bắt một phần. Vẫn phải kiểm bàn phím, zoom, tương phản, trình đọc màn hình.

## 9. AC một nghĩa
- **U1 AC một nghĩa.** AC có đếm, thời điểm hay phạm vi đo phải ghi rõ: đếm ở đâu (trang, section, phần tử), fixture và vị trí của nó (ví dụ section ở top ≈ 941 px), và **Không tính** (log trình duyệt, vùng có sẵn của snippet dùng chung…). task-planner viết; lead hỏi ở G2a "AC này còn hiểu hai cách được không?". Người kiểm gặp AC hiểu được hai cách: báo kết quả theo CẢ HAI cách, không tự chọn; lead quyết rồi ghi Lịch sử task.

## 12.3 Quay lại từ đâu khi kiểm chứng thấy lỗi
Sửa ở TẦNG GÂY RA LỖI, không vá bù ở tầng sau. Người kiểm đề xuất nguyên nhân gốc (markup → liquid-builder; style → css-builder; hành vi → js-builder; hợp đồng, ngân sách, spec → lead; công cụ, môi trường → lead); lead quyết. Bảng đầy đủ: `.claude/knowledge/workflow.md` mục 12.3.

## 13. Mở trang thật
- **Mở trang thật hoặc đo trang:** đọc `.claude/knowledge/testing.md` TRƯỚC. Tối thiểu: mở qua `tools/qa/preview.cjs`; gặp 429 hay bị đẩy về `/password` thì thử lại tối đa 1 lần rồi báo CHƯA KIỂM, không vòng chờ; mỗi lúc MỘT agent dùng storefront; gọi `settle()` trước axe, đo style, chụp ảnh; tới trần lượt thì dừng và nộp báo cáo dở.

## 14. Hạ tầng kiểm thử
- Fixture theo block `templates/index.qa-<id>.json`, xem qua `?view=qa-<id>`; tìm script có sẵn bằng `node tools/qa/find.cjs <từ khóa>` trước khi viết mới; agent kiểm không ghi README của `tools/qa/`. Đầy đủ: `.claude/knowledge/testing.md` mục 14.
