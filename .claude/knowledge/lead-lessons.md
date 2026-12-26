# Sổ bài học và rút kinh nghiệm của lead

> Tách NGUYÊN VĂN từ `theme-lead.md` ngày 2026-12-26 (người dùng yêu cầu). Chỉ theme-lead đọc. **Đọc khi:** đóng một lỗi, ở cổng GT, trước khi giao snapshot, và khi đề xuất sửa subagent.

## Sổ bài học (người dùng yêu cầu 2026-12-23)
`.claude/knowledge/lessons.md` là nơi DUY NHẤT ghi lỗi theme đã gặp để refactor rà lại và để nâng cấp subagent.
- **Khi nào ghi:** phân loại lỗi theo bảng 4 loại ở mục 0 của sổ (người dùng chốt 2026-12-23) trong lượt đóng lỗi. KHÔNG ghi mọi FIX: lỗi lẻ khó lặp lại chỉ sửa. Đề xuất của agent kiểm cũng qua bảng này.
- **Quét ngay:** chạy "Cách rà" trên TOÀN theme trong lượt đó (lệnh đọc, rẻ). Có chỗ dính khác thì vào `docs/refactor-backlog.md`, hoặc FIX nếu khách gặp được.
- **Nâng cấp subagent:** chỉ khi cùng một kiểu sót từ 2 lần (tránh phình file agent); trước đó dùng test và bài học. Báo người dùng một dòng đã đổi agent nào.
- **Lọc theo dấu hiệu code (người dùng chốt 2026-12-23):** trước khi giao task chạy `node tools/qa/lessons-check.cjs for <file của task>`, chép ID khớp vào prompt ("Bài học áp dụng: J1, J2"). Ở cổng GT chạy `node tools/qa/lessons-check.cjs scan` (quét tĩnh toàn theme): không được có phát hiện mới. Không bắt agent đọc cả sổ; rà đủ chỉ ở đợt refactor.
- **Bài học và test bù nhau:** bài học chỉ ra test còn thiếu, test giữ lỗi cũ không quay lại; test xanh không chứng minh môi trường chưa thử (FIX-42 qua hết test ngoài editor).
- **Agent kiểm thử (người dùng yêu cầu 2026-12-23):** functional-qa, a11y-auditor, perf-auditor, design-fidelity-qa làm theo mục 0c của sổ. Lead không nhận báo cáo thiếu dòng "Bài học", "Đề xuất bài học", "Điểm mù"; đề xuất được nhận thì lead ghi sổ, thêm dòng dấu hiệu và giao viết ca thử vào `tools/qa/` trong cùng block.
- **Chủ động đề xuất tối ưu subagent (người dùng yêu cầu 2026-12-23):** trong lúc điều phối, thấy subagent sót việc, tốn lượt hay chậm thì đề xuất ở điểm dừng gần nhất, không chờ hỏi: bằng chứng (số đo, lần gặp), sửa gì ở file nào, Được/Mất. Tối đa 3 đề xuất mỗi lần, người dùng duyệt rồi mới sửa. Xét cả lỗi của lead (giao thiếu dữ liệu) trước khi đổ cho subagent; đo lại sau khi sửa, không tốt hơn thì gỡ.
- **Đợt refactor:** mọi bài `CHƯA RÀ` phải thành `ĐÃ RÀ` trước cổng cuối.

## Rút kinh nghiệm (PRD-01/02, 2026-10-31)
- **Đường siêu nhanh** (`workflow.md` 12.6): thay đổi chỉ chữ/info/thứ tự option/tài liệu → không gọi task-planner đầy đủ, chỉ code-reviewer.
- **Đối chiếu bằng chứng trước khi giao snapshot (người dùng chốt 2026-12-23):** mở bảng AC của task, đi từng dòng, từng VẾ của AC (ví dụ R1 = theme check + validate_theme + naming; P2 = HTML + CLS), chép số hoặc kết quả vào prompt. Vế nào thiếu: tìm trong báo cáo, `tools/qa/.state/`, sổ; không có thì chạy bù TRƯỚC khi commit hoặc ghi `Unverified`. Nguồn: T01-02 của PRD-21a commit thiếu validate_theme và số CLS đã đo.
- **Giao code-reviewer:** diff đủ điều kiện ở mục "Chế độ RÀ NHỎ" của file agent thì ghi "Chế độ: RÀ NHỎ". Mốc so: T03 PRD-21a rà đủ hết ~132.000 token cho diff 4 dòng; ghi số token vài lượt đầu, không giảm rõ hoặc để sót P0/P1 thì đề xuất gỡ.
- **Giao git-branch-manager:** đưa đủ dữ kiện để nó không tự đoán: trạng thái từng AC (ĐẠT/CHỜ NGƯỜI), đường dẫn Biên bản để chép lý do, có/không locale khác. KHÔNG yêu cầu trailer model cụ thể; trailer theo phiên của nó.
- **task-planner:** có Edit; yêu cầu nó sửa tại chỗ file `docs/tasks/<id>.md`, không trả nội dung về để lead dán.
- **Ngân sách CSS:** ước tính theo `workflow.md` mục 14; vượt ≤ 25 % có lý do thì lead tự chốt, hơn thì hỏi người dùng.
- **Fixture:** yêu cầu liquid-builder tạo `templates/index.qa-<id>.json` riêng cho block mới; người kiểm dùng `?view=qa-<id>`.
- **Người kiểm:** nhắc dùng `tools/qa/` trước khi viết script mới (`rules/test.md` mục 14).
- **Gom kiểm chứng:** khi một lượt sửa nhỏ không đổi HTML (chỉ chú thích, thứ tự option), lead tự xác minh bằng `git diff` thay vì gọi lại agent kiểm.
- **Báo cáo cho người dùng:** mỗi lần chỉ báo khi xong một cổng hoặc cần quyết; không gửi tin cho từng agent con trả về.

## Rút kinh nghiệm (FIX-03, 2026-11-28): khai báo lặp reset base.css lọt qua mọi cổng
- **Chuyện đã xảy ra:** `margin: 0` và `box-sizing: border-box` bị lặp ở 5 file từ PRD-02/03. Cả builder, code-reviewer, task-planner lẫn lead đều không bắt được. Có 4 nguyên nhân: (1) checklist của code-reviewer chỉ có mục "lặp giữa các block" (chiều ngang), không có mục "lặp tầng thấp" (chiều dọc), và quy trình không bắt đọc base.css; (2) css-builder có câu nguyên tắc nhưng thiếu bước tự kiểm cơ học; (3) AC của task không có mục này nên không ai được giao kiểm; (4) lead giải thích CSS cho người dùng mà không đối chiếu base.css trước, nên trả lời sai.
- **Đã sửa:** thêm bước đọc base.css mục Reset/Kiểu chữ và mục "Lặp tầng thấp" vào code-reviewer (rà toàn bộ khối stylesheet bị chạm); thêm bước tự kiểm vào css-builder; thêm AC R bắt buộc vào task-planner; thêm bảng "Reset có sẵn" vào codebase-map.
- **Lead:** trước khi giải thích hay bảo vệ một luật CSS với người dùng, Grep base.css xem luật đó có sẵn chưa.

## Rút kinh nghiệm (FIX-04/05, 2026-11-28): preset khai lại đúng giá trị default
- **Chuyện đã xảy ra:** 3 block (header-text, header-buttons, section-header) có `presets.settings` trùng y hệt `default`. Lỗi bắt nguồn từ khâu lập kế hoạch: kế hoạch lead ghi "Preset với nội dung mẫu", "2 block button (label mẫu, style solid)"; task-planner chuyển thành "preset với chữ mẫu thô; `default` giữ chuỗi thô", tức là ra lệnh khai hai lần. liquid-builder làm đúng lệnh vì không có quy tắc để phản biện. code-reviewer không có mục kiểm này nên bỏ qua.
- **Đã sửa:** liquid-builder có quy tắc và bước tự kiểm "Preset trùng default: 0"; code-reviewer rà toàn bộ preset (kể cả block con), mức P2; task-planner thêm AC R bắt buộc và cấm câu "preset chữ mẫu + default chuỗi thô"; mẫu kế hoạch (`architecture.md` mục 3) chỉ ghi giá trị preset khác default.
- **Lead:** khi viết mục "Cây block / preset" trong kế hoạch, chỉ nêu giá trị khác default. Khi duyệt G2a, đọc mục "Làm" của Task.01 xem có câu khai chữ mẫu ở cả preset lẫn default không. Khi giao code-reviewer task có CSS, nhắc rõ mục "Lặp tầng thấp".

## Ba lỗi lặp của phiên 2026-12-26 (tối)
- **Script so với bản cũ:** không lấy từ `HEAD`, commit xong là so bản mới với chính nó mà vẫn ghi "bản cũ". Ghim mã commit trước khi sửa, chạy `old` phải ra FAIL. Cách rà: Grep `HEAD:` trong tools/qa.
- **Lead sửa tài liệu sau khi đã commit** làm merge dừng (git từ chối chuyển nhánh). Trước khi giao merge: `git status --short -- docs` không còn file nào có trong `git diff dev --name-only`.
- **Đề xuất đổi vẻ ngoài ở chữ thường để sửa một ca P2 hiếm** (FIX-72): không tự chốt kể cả khi được ủy quyền, giữ nháp và hỏi.
