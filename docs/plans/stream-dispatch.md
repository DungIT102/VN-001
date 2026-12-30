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
- 2026-12-27 19:10: người dùng chốt lại 3 luồng. Lần đầu một việc phải chờ vì đủ 3 luồng (`sua-css-tk`).
- 2026-12-27 19:15, lead đề xuất, người dùng "Đồng ý với 3 đề xuất nâng cấp" 27-12 19:2x; làm SAU đợt việc đang chạy, thứ tự 1, 2, 3: (1) `preflight.cjs` chạy trước mỗi lượt cửa hàng: fixture có thật, từ khóa thử đúng, setting cần cho AC đã đặt, code trên trang đúng bản; bằng chứng một tối: `?view=` không tồn tại vẫn trả 200, K4 sai, `search_empty_collection` trống, script so giá sai. (2) Tách phần "đang chạy, hàng đợi" khỏi `progress.md`, và bảng trạng thái từng AC do máy kiểm; bằng chứng: sổ vượt trần 6 lần, mỗi lần gọt vài chữ; T01b-P1, P2, R1, R2 không ai ghi. (3) Hành vi có chờ mạng phải có bảng thao tác × khoảng chờ TRƯỚC khi viết code; agent ghi báo cáo dở ra file; bằng chứng: FIX-79 bốn vòng, `sua-loader-3` mất báo cáo. Kèm: mật khẩu cửa hàng nên đặt sẵn ở biến môi trường, vì nay nó nằm trong lời giao nên có trong nhật ký phiên.

- 2026-12-27 21:5x: người dùng: "Có thể cho tối đa 5 công việc chạy song song không xung đột". Trần 5 (thay 3), Shopify vẫn MỘT luồng.
- 2026-12-27 20:03: đủ 3 luồng (`fix80`, `fix82`, `tim-kiem-lcp`), `fix81-lq` phải chờ; ưu tiên `tim-kiem-lcp` vì chặn merge PRD-35 và cửa hàng đang rảnh.

## Nâng cấp đã duyệt 28-12 khuya (người dùng "Đồng ý"; XONG 29-12 sáng, lead làm, chưa commit)
**Kết quả 29-12:**
- NT-1 ĐẠT: `tools/qa/shared-fixtures.cjs` (bảng) và `preflight.cjs`. Trên `home-feedback-4`: bản cũ FAIL=0, bản mới nhắc `qa-slideshow-video` và 7 trang khác. selftest 20/20. Giới hạn: chỉ đọc file sửa từ dòng "File:", "File được sửa:", "Sửa: …"; task ghi kiểu khác thì chỉ in NHẮC, hoặc sót nếu một phần task ghi khác khuôn.
- TT-1 ĐẠT: `ledger-check.cjs` FAIL khi dòng ngoài bảng của `queue.md` quá 220 ký tự (bản cũ 11 FAIL, nay 0). Chi tiết đã chuyển sang `home-feedback-4`, `perf-mobile-home`, `review-build` mục 4 và 4b, `blog-article`, `tools/qa/README.md`.
- HK-1 ĐẠT: `git-guard-test.cjs` 29/29 (bản cũ FAIL 5 ca cần cho qua). Nhận scratchpad của MỌI phiên Claude trong thư mục tạm, không riêng phiên này. Heredoc (`<<`) vẫn bị chặn.
- `stream-guard.mjs` đã CHẶN THẬT một lượt giao thiếu tên luồng (29-12, codebase-mapper).

Phạm vi được duyệt: sửa `tools/qa/preflight.cjs`, sửa `.claude/hooks/git-guard.mjs` để cho ghi vào thư mục tạm, gọn cách ghi sổ. Bằng chứng: `docs/plans/agent-watch.md`, dòng 28-12 vòng 4.
1. **Máy nhắc tình huống.** Bảng "file dùng chung → trang thử `qa-*`"; task sửa file trong bảng thì `preflight.cjs` in các trang thử và FAIL khi file task chưa nêu từng trang hoặc lý do bỏ.
   - NT-1: chạy trên `home-feedback-4` với `snippets/carousel.liquid` phải nhắc `qa-slideshow-video`; bản trước không nhắc (U2). Task nêu đủ: 0 FAIL. Trang thử trong bảng mà không còn file: FAIL.
3. **Trạng thái một nơi.** Chi tiết và kết quả ở file task; `docs/queue.md` mỗi việc một dòng trỏ tới; `progress.md`, `handoff.md` không chép lại.
   - TT-1: `ledger-check.cjs` FAIL khi một dòng điểm dừng trong `queue.md` dài quá mức đặt ra; không mất dữ kiện nào, phần bỏ đi phải còn ở file task.
2. **Hook cho ghi vào thư mục tạm.** `git-guard.mjs` cho chuyển hướng `>` khi MỌI đích nằm trong scratchpad của phiên; còn lại vẫn chặn, gồm `$()`, backtick, `sed -i`, agent git-branch-manager.
   - HK-1: ca thử: ghi scratchpad qua; ghi repo, đường dẫn có `..`, biến chưa rõ, hai đích mà một ở repo đều bị chặn.
Kèm theo: thử hook `stream-guard.mjs` bằng một lượt giao thật thiếu tên luồng, phải bị chặn (tới nay mới đạt 10/10 ca thử, chưa thấy chặn thật).

## Nâng cấp 28-12 (người dùng "Đồng ý" 07:13; XONG 28-12 07:3x, lead làm)
Thay thứ tự và mốc "sau đợt việc" của ba đề xuất 27-12. Đề xuất (3) 27-12 (bảng thao tác × khoảng chờ) và bảng AC do máy kiểm giữ nguyên, làm sau ba việc này.
1. **`tools/qa/preflight.cjs`** (nội dung đã duyệt 27-12), thêm hai phép kiểm: task có AC "không kém mốc" thì thư mục mốc phải có trước khi viết code; ngưỡng trong AC khớp `CLAUDE.md` §1.
   - PF-1: chạy trên `search-facets` ra FAIL "thiếu mốc T00-P1"; task giả ghi trần byte JS ra FAIL; task đúng ra 0 FAIL.
   - PF-2: `?view=` không tồn tại, từ khóa sai, setting trống, code trên trang khác bản trên máy: mỗi ca FAIL, nói rõ thiếu gì. Chạy lúc điều kiện chưa có phải FAIL (U2).
   - PF-3: không in mật khẩu; không gọi cửa hàng khi chỉ kiểm giấy tờ. Bước chạy ghi vào `theme-lead.md` và `testing.md`.
2. **`streams.cjs release <tên> --done`** xóa luôn hàng của việc đó khỏi Hàng đợi; tách phần đang chạy và hàng đợi khỏi `docs/progress.md`; `docs/handoff.md` mục 4 còn ≤ 15 dòng, trỏ tới nơi giữ trạng thái, không chép lại.
   - ST-1: sau `release --done`, `next` không còn đưa việc vừa xong và mở đúng việc chờ nó; `release` không có `--done` giữ hàng. Ca mới trong `selftest`, bản trước FAIL.
   - ST-2: `ledger-check.cjs` vẫn FAIL=0 với chỗ mới. Nội dung bỏ khỏi handoff phải còn ở file khác hoặc chuyển nguyên văn sang `docs/reports/`.
3. **Giới hạn 3 việc dở dang:** từ 3 việc đã xong code mà chưa thử trên cửa hàng thì không giao việc code mới; sửa lỗi của chính các việc đó, rà, đo, ghép, tài liệu vẫn chạy. Ghi ở `theme-lead.md` và `workflow.md` 12.5; `streams.cjs next` in số việc dở dang.
   - WP-1: `agents-lint.cjs` và `brief.cjs check` FAIL=0. Hiện đã vượt 3 (FIX-79 đến 83, PRD-33, 34, 36): ưu tiên ghép và thử trước.

**Kết quả 28-12 07:3x:**
- PF-1 ĐẠT: `search-facets` FAIL "thiếu mốc T00-P1"; trần byte JS và ngưỡng sai FAIL, task đúng 0 FAIL (selftest 12/12). Khai mốc bằng dòng "Mốc AC-T00-P1:" kèm đường dẫn trong dấu backtick, trong file task.
- PF-2 ĐẠT trên theme dev: template không có, từ khóa sai số kết quả, setting trống, code khác bản, trang 404 đều FAIL và nói rõ thiếu gì; đủ điều kiện 0 FAIL.
- PF-3 ĐẠT: không đọc mật khẩu; phần giấy tờ không gọi mạng.
- ST-1 ĐẠT: bản cũ giữ hàng của việc đã xong, bản mới xóa và mở việc chờ nó. ST-2 ĐẠT: `ledger-check.cjs` FAIL=0, đọc thêm `docs/queue.md` và chặn handoff mục 4 quá 15 dòng; bản nguyên văn ở `docs/reports/` (`handoff-2026-12-28-truoc-khi-rut.md`, `progress-2026-12-28-truoc-khi-tach.md`).
- WP-1 ĐẠT: `agents-lint.cjs`, `brief.cjs check` FAIL=0. Dở dang lúc này 7/3.
- Để vừa trần chữ của `agents-lint`, bỏ ở `theme-lead.md` danh sách "tính là gọi Shopify" (còn ở đầu `streams.cjs`) và câu trùng về tách lượt sửa, lượt đo.
