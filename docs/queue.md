# Đang làm và hàng đợi (tách khỏi `docs/progress.md` 2026-12-28)

> Điểm dừng, việc dở dang, hàng đợi: chỉ ghi ở đây. Mỗi việc MỘT dòng ≤ 220 ký tự, trỏ tới file giữ chi tiết (`ledger-check.cjs` kiểm).
> `tools/qa/streams.cjs` đọc hai bảng dưới: giữ nguyên dòng tiêu đề. Xong một việc: `node tools/qa/streams.cjs release <tên> --done`.

**ĐIỂM DỪNG 30-12 chiều.** Blog (PRD-32), vòng 5 (PRD-37), PRD-38, PRD-39 đã commit cục bộ và merge vào `dev`; chưa push. Theme dev ĐÃ DỪNG, chưa bật lại (dòng JSON dưới).
- **Nhánh nộp `release/demo-02`** (người dùng "Đồng ý" 30-12): từ `dev`, ghi chú ≤ 2 dòng, JSON lấy theo `demo-02`; mở ở `../VN-003-release`. KHÔNG merge ngược về `dev`. Người dùng tự push.
- **Ghi chú ≤ 2 dòng chỉ cho nhánh nộp;** `dev` và nháp giữ đầy đủ (đã trả lại, khớp từng byte). Cách rút: `tools/qa/comment-lines.cjs apply`, bản đồ câu ngắn ở `tools/qa/.state/comments/map.json`.
- **CHỜ NGƯỜI DÙNG:** JSON ở bản chính (index, product, header-group, overlay-group, settings_data) còn setting đã bỏ, theme check 35 lỗi; đề xuất lấy theo `demo-02`. Chưa quyết thì KHÔNG bật theme dev.
- `demo-02` #193458077992 nay LIVE, đẩy phải hỏi. Nợ PRD-38, PRD-39: tài liệu C2, danh sách ở Lịch sử `docs/tasks/home-lifestyle.md`, `docs/tasks/product-info.md`.
- **Thiếu để nộp Theme Store:** `layout/password.liquid`, `templates/gift_card.liquid` (PRD-33) chưa có trong repo; `demo-02` đang dùng bản trống Shopify tự thêm.
- PRD-37 vòng 4 XONG-NỢ-KIỂM. Nợ, AC phải đối chiếu trước PR: `docs/tasks/home-feedback-4.md`, đầu Lịch sử. Vòng 5: `docs/tasks/home-feedback-5.md`, `docs/tasks/preload-near.md`.
- **SAU vòng 5 (người dùng đồng ý 29-12):** gộp bài trùng luật trong `lessons.md` (trần 30.000 ký tự, đang sát). AC: mỗi ID cũ còn tra được, 0 luật bị mất, `agents-lint`, `brief check`, `lessons-check --self-test` đạt.
- Dấu mờ của slideshow từ 48em: người dùng quyết 29-12 GIỮ KHÁC điện thoại, sẽ góp ý sau; không hỏi lại.
- Phạm vi và thứ tự người dùng chốt, dữ liệu demo: `docs/plans/review-build.md` mục 4, 4b. Theme `dev-test` và hai theme review cũ không còn trên cửa hàng.
- `docs/codebase-map.md` mới tới 1958d50a, chưa có PRD-32, 38, 39.

## Dở dang: từ 3 việc thì không giao việc code mới (người dùng "Đồng ý" 28-12)
| Xong code, chưa thử cửa hàng | Còn thiếu |
|---|---|
| PRD-32 | đã vào `dev`: AA, bình luận 01c (blog đang `CLOSED`), Perf |
| PRD-33, PRD-34 | ghép, thử cửa hàng |

## Hàng đợi (thứ tự là ưu tiên)
| Việc | Cỡ | Sửa | Đọc | Trang thật | Chờ việc | Chờ người dùng |
|---|---|---|---|---|---|---|
| `docs-c2-38-39` (tài liệu C2 của PRD-38, PRD-39, impact-map) | M | `docs/` | `docs/tasks/home-lifestyle.md` | không | - | người dùng duyệt `demo-02` |
