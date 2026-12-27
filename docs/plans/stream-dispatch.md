# Nâng cấp điều phối luồng (NGƯỜI DÙNG DUYỆT 2026-12-26 21:36 tại phiên lead: phương án B, bước A trước, tối đa 3 luồng lúc đầu)

Người dùng nêu 2026-12-26 (nhắn qua agent css-builder): mỗi khi một việc xong thì lead xem lại danh sách và giao ngay việc không xung đột, không chờ xong cả lượt; và đề xuất nâng cấp subagent để đáp ứng được.

## Vì sao luật hiện có chưa đủ
- `.claude/agents/theme-lead.md`, mục "Điều phối luồng", đã có bước này nhưng dựa vào trí nhớ. Ngày 2026-12-26 tài liệu nhãn sản phẩm không cần trang thật mà vẫn phải chờ.
- `tools/qa/streams.cjs` chỉ kiểm việc lead đã chọn, không liệt kê việc giao được.
- Bảng Hàng đợi trong `docs/progress.md` không ghi file sửa, file đọc, nên máy không đối chiếu được.
- `streams.cjs` đọc rồi ghi đè JSON, không khóa: hai lệnh ghi cùng lúc có thể mất đăng ký (suy ra từ code, chưa tái hiện).
- File subagent không nhắc `turn`/`pause` (css-builder báo 0/16 file có nhắc `streams.cjs`).

## Lựa chọn
| Lựa chọn | Được | Mất |
|---|---|---|
| A. Công cụ và lead | Mỗi lần trả luồng, máy in ngay việc giao được và lý do việc chưa giao được | Hàng đợi phải ghi kỹ hơn |
| B. A, rồi thêm subagent | Thêm: agent trả trang thật sớm hơn, task có sẵn dữ kiện để xếp song song | Sửa thêm `brief.cjs` và khuôn task; phải thử lại các gói |
| C. Agent tự nhận việc, không qua lead | Ít thời gian chờ nhất | Dễ giao thiếu tiêu chuẩn chấp nhận, khó giữ một luồng Shopify |

**Đề xuất: B, làm hai bước.** Chấp nhận việc ghi hàng đợi kỹ hơn, vì đó là dữ kiện để máy kiểm xung đột.

## Bước A: công cụ và lead
1. Hàng đợi có cột: file sửa, file đọc, cần trang thật, chờ việc nào, chờ người dùng, cỡ.
2. `streams.cjs next` in việc giao được và lý do việc còn vướng; `release` tự chạy `next`.
3. Khóa ghi cho sổ đăng ký; commit và merge mỗi lúc một luồng.
4. `theme-lead.md`: thay bước đọc bảng bằng chạy `next`, giao hết việc mở được rồi mới trả lời người dùng.

## Bước B: subagent, sau khi A chạy ổn
1. Luật chung đặt một chỗ trong gói `brief.cjs`, không chép vào từng file agent.
2. Agent kiểm: chuẩn bị xong script mới xin lượt trang thật (`turn`); xong hoặc gặp lỗi thì nhường (`pause`).
3. task-planner: mỗi task ghi file sửa, file đọc, phụ thuộc, cần trang thật; tách phần viết và phần đo.
4. Cuối mỗi báo cáo có ba dòng: file đã sửa, còn cần trang thật không, mở khóa việc nào.

## Tiêu chuẩn chấp nhận
- D1: `next` không đưa ra việc trùng file, đang chờ việc khác hoặc chờ người dùng (ca mới trong `selftest`).
- D2: hai lệnh ghi cùng lúc không mất đăng ký.
- D3: `agents-lint.cjs` và `brief.cjs check` FAIL=0.

## Người dùng cần quyết
1. Duyệt B, làm A trước?
2. Trần số luồng: hiện không có trần (`workflow.md` 12.5). Đề xuất tối đa 3 luồng lúc đầu để đỡ hết hạn mức giữa chừng.

## Ý của người dùng, đã xác nhận ở phiên lead
- Chọn B; lead theo dõi và tiếp tục điều chỉnh khi có vấn đề.
- Trần: tối đa 3 luồng lúc đầu (lời chuyển sau cùng, bỏ con số 8 trước đó). Ghi số lần việc phải chờ vì đủ 3 luồng và số lần chạm hạn mức, rồi trình người dùng giữ hay đổi. Luồng đang pause có tính vào 3: đề xuất CÓ, vì vẫn giữ file.

## Theo dõi (lead ghi, mỗi dòng: giờ, chuyện gì, đã chỉnh gì)
- 2026-12-26 21:42: bước A xong. selftest 31/31; ba lệnh claim cùng lúc × 15 vòng: bản cũ mất 29/45 đăng ký, bản mới 0/45. Hàng đợi có 10 việc, 0 việc giao được: một việc trùng file với lượt đo, còn lại chờ việc trước hoặc chờ người dùng.
- 2026-12-26 21:42: lead chạy phép thử 90 tiến trình khi luồng khác đang đo Lighthouse: lượt đo desktop trang chủ hỏng, phải đo lại. streams.cjs chỉ chặn luồng mở trình duyệt, không chặn lệnh nặng của chính lead. Chỉnh: khi có luồng ĐANG-ĐO, lead chỉ sửa file, không chạy phép thử nặng; nếu lặp lại thì đề xuất máy chặn.
- 2026-12-26 22:52: bước B xong (người dùng cho tự nhận đề xuất tới 07:00 27-12; bước A đã chạy qua hơn 10 lần giao, trả luồng): brief.cjs mục 6 Chạy cùng luồng khác (một chỗ, mọi vai), planner.md dòng Điều phối của từng task, ba builder chạy gate.cjs trước khi nộp. selftest SAI 0, check và agents-lint FAIL=0. Số liệu bước A: 1 lần chặn nhầm vì hàng đợi ghi cả thư mục snippets/ (ghi đúng từng file thì chạy song song được), 1 lần merge dừng vì lead sửa docs sau khi commit, 0 lần phải chờ vì đủ 3 luồng.

- 2026-12-27 15:0x: người dùng: "Ở thời điềm này nhiều việc tôi cho nâng công việc song song lên 8 nha". Trần tạm 8, vẫn MỘT luồng Shopify và một luồng sửa locale. Hết đợt việc thì hỏi để hạ lại; theo dõi chạm hạn mức.
