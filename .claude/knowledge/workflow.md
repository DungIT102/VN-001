# Luật Git và điều phối (tách từ CLAUDE.md ngày 2026-12-25, người dùng duyệt; số mục GIỮ NGUYÊN)

Người đọc: theme-lead, git-branch-manager. Agent khác không cần. Tài liệu nào ghi "CLAUDE.md mục 11, 12.0, 12.5" thì tra ở đây.

## 11. Git (chỉ cục bộ, người dùng tự đẩy và merge)

- Nhánh nền của MỌI công việc là `dev`: mỗi block bắt đầu chồng nhánh mới từ `dev`; không commit lên `dev`. Block cần block khác chưa merge vào `dev`: agent git dừng và báo lead; lead cho merge block kia trước theo "Ngoại lệ merge" dưới đây, chỉ hỏi người dùng khi block đó còn task dở.
- Chỉ `git-branch-manager` được tạo nhánh và commit. Mọi agent khác không chạy lệnh ghi của Git.
- Sau mỗi task qua cổng (DoD tầng + code-reviewer không còn P0/P1) tạo một nhánh XẾP CHỒNG lên nhánh task trước: `<loại>/<mã>-<mô tả>-tNN-<tầng>` (`t01-frame`, `t02-content-style`, `t03-behavior`, `t04-states`, `t05-i18n`; `perf/…-t06`, `a11y/…-t07`; tài liệu: `docs/<mã>-<mô tả>`). Một task = một nhánh = một commit; `git diff <nhánh-trước>..<nhánh-sau>` ra đúng phần việc của task.
- KHÔNG BAO GIỜ: push, pull, fetch, rebase, reset, restore, clean, stash, amend, `--no-verify`, xóa hoặc đổi tên nhánh, mở hoặc merge PR; merge nhánh chỉ theo "Ngoại lệ merge" ngay dưới. Hook `.claude/hooks/git-guard.mjs` (khai trong `.claude/settings.json`) chặn các lệnh này cho mọi agent và siết chặt hơn cho `git-branch-manager` (chỉ cho `git add <file cụ thể>`, `commit -m`, `switch`, `branch` tạo mới, các lệnh đọc).
- **Ngoại lệ merge vào `dev` (người dùng duyệt 2026-12-03; từ 2026-12-06 TỰ ĐỘNG, không chờ người dùng yêu cầu):** lead tự khởi động merge khi block đạt XONG/XONG-NỢ-KIỂM và nhánh tài liệu C2 đã snapshot, khi block FIX/siêu nhanh vừa snapshot nhánh cuối, khi block mới cần block cũ, hoặc khi người dùng yêu cầu; lead báo kết quả sau. Chỉ git-branch-manager, chỉ CỤC BỘ, chỉ khi đang đứng ở `dev`, đúng dạng `git merge --no-ff -m "merge: <PRD-xx> <mô tả> into dev" <nhánh cuối của block>` (hoặc `git merge --abort` khi xung đột). Quy trình hai bước do theme-lead điều phối: (1) git-branch-manager chế độ "kiểm merge" (chỉ đọc) trả CẦN / CHƯA CẦN / KHÔNG ĐƯỢC kèm bằng chứng; (2) CẦN thì git-branch-manager chế độ "merge" thực thi, lead chạy `shopify theme check --path .` trên `dev` sau merge. KHÔNG bao giờ merge vào `main`/`staging`/`production`/`release/*`, không push; xung đột hay theme check lỗi → `git merge --abort` (nếu còn dở) và báo người dùng, không tự giải xung đột. Nợ kiểm không chặn merge vào `dev` (trả ở mốc template trước `dev` → `staging`). Hook git-guard cưỡng chế các điều kiện trên.
- Commit message bằng tiếng Anh theo Conventional Commits, kèm `Refs: PRD-xx`. Không commit lên nhánh nền/bảo vệ (`main`, `staging`, `production`, `dev`, `release/*`).
- Tài liệu quy trình chia hai loại. (a) SỔ LÀM VIỆC, không commit, khai trong `.gitignore`: `docs/reports/`, `docs/perf/`, `docs/tasks/_roadmap.md`. (a') QUY TRÌNH VÀ SỔ CHUYỂN GIAO, có commit (phương án A, người dùng chốt 2026-12-06, để người khác/tài khoản khác tiếp tục): `CLAUDE.md`, `.claude/` (trừ `settings.local.json`), `tools/package*.json`, `tools/qa/*.cjs|*.mjs` + `README.md`, `README-detail.md` (không `.auth/`, `.state/`, ảnh, JSON kết quả), `docs/progress.md`, `docs/codebase-map.md`, `docs/handoff.md`. Không stage chúng trong commit của task; lead gom vào commit `chore(handoff): …` trên nhánh `chore/handoff-<YYYYMMDD>` tách từ `dev` ở điểm dừng an toàn (sau merge block), rồi merge vào `dev` theo luật merge tự động. Vì các file này tracked từ `dev` @handoff trở đi: KHÔNG `git switch` sang nhánh tạo TRƯỚC mốc đó trên thư mục đang làm (git sẽ gỡ CLAUDE.md/.claude/sổ khỏi cây hoặc từ chối switch); xem nhánh cũ bằng `git worktree add`. (b) TÀI LIỆU ĐỂ REVIEW, commit cùng nhánh: `docs/specs/<id>.md`, `docs/plans/<id>.md`, `docs/tasks/<id>.md` đi cùng nhánh `t01` của block; `docs/foundation-requests.md` đi cùng task đã sửa nó; `docs/impact-map.md` và `docs/<tên-file>.md` đi cùng nhánh tài liệu C2 (doc-writer). Hai loại này KHÔNG làm chế độ "chuẩn bị" dừng vì cây làm việc bẩn.
- Task.06/07 chỉ rà soát và không đổi file nào thì KHÔNG tạo nhánh; kết quả nằm trong `docs/reports/<id>.md` (sổ làm việc). Có đổi file (tối ưu, sửa a11y) thì tạo nhánh `perf/…-t06` hoặc `a11y/…-t07` như thường.
- Không stage file ngoài danh sách của task, file nền tảng chưa được phép, hay file rác/nhạy cảm (`.env`, log, báo cáo Lighthouse); báo lại cho người dùng.
- Muốn xem nhánh cũ khi agent đang làm: dùng `git worktree add ../<repo>-review-t01 <nhánh>` thay vì `git switch` trên thư mục đang làm.

## 13. Theme dev khi đổi nhánh và khi merge (việc của lead)
- **Theme dev sau khi đổi nhánh** (thử thật 2026-11-30, gặp 3 lần): `sections/*-group.json` có thể được tải lên TRƯỚC section mà nó tham chiếu → "Failed to upload file sections/header-group.json … does not refer to an existing section file", trang render thiếu group. Sau MỌI lần `git switch`/merge trên thư mục đang chạy theme dev: chạy `node qa/theme-dev-resync.cjs --log <log theme dev> --urls "/,<trang cần kiểm>"` (từ `tools/`; 2026-12-06, người dùng duyệt) — script đọc phần log mới, `touch` file lỗi và file bị tham chiếu theo thứ tự blocks → snippets → sections → templates → group, rồi probe; mã thoát 0 mới được đo hay kiểm chứng. Cũng xảy ra với template/section mới (merge PRD-11: `index.json` trước `slideshow`, `slideshow` trước `_slide-image`). Bản ghi instance cũ (`.shopify/dev/*.json` + `.lock`) có PID bị Windows tái dùng: KHÔNG `taskkill` theo gợi ý CLI; xóa `.lock`, đổi tên `.json` → `.json.stale` (cần người dùng cho phép).
- **Dừng theme dev trước khi merge vào `dev`** (người dùng "ok" 2026-12-18; Lỗi lặp 2 lần: 12-17, 12-18): theme dev chạy `--theme-editor-sync` khi git switch sang `dev` để merge thì tải bản JSON cũ lên rồi kéo ngược về, ghi đè `config/*.json`, `locales/*.json` vừa merge (1 s sau merge). Trước MỖI lần gọi git-branch-manager chế độ "merge" (block, handoff, tài liệu theo lô): lead TỰ dừng theme dev (đúng PID đang nghe cổng 9239, dòng lệnh đúng là theme dev của dự án; người dùng cho phép không cần hỏi, 2026-12-23) và sao lưu, ghi sha1 các file bẩn của người dùng; merge xong, lead chạy `git -C <repo> diff --quiet HEAD -- config locales` (sạch mới tiếp), so JSON trên store với máy (khác thì hỏi người dùng), rồi lead bật lại theme dev, probe trang và chạy `theme-dev-resync.cjs` như mục trên. Phiên tự động không có người: không merge, in `SESSION_STATUS=NEEDS_USER`.

## 12.0 Chốt giải pháp trước khi xây (bàn luận)
Mỗi block đi qua: (1) figma-spec-analyst đọc thiết kế và ghi spec (chỉ sự thật, không giải pháp); (2) **theme-lead bàn luận với người dùng** và chốt giải pháp; (3) chỉ SAU KHI người dùng nói rõ "chốt" mới ghi `docs/plans/<id>.md` và giao task-planner, builder. Lý do theme-lead (agent chính) làm việc này: subagent không giữ được cuộc trò chuyện với người dùng.
- Mỗi lượt bàn luận: tối đa 3 phương án tối ưu nhất theo ngữ cảnh block (đã lọc theo ràng buộc cứng ở `CLAUDE.md` mục 1, 3, 4 và bản đồ codebase), kèm một đề xuất; tối đa 3 câu hỏi, mỗi câu có mặc định; tối đa 3 lượt trước khi đề nghị chốt theo đề xuất. Quy tắc chi tiết nằm trong `lead-discussion.md`.
- Không có "chốt" thì không xây. Phiên chạy tự động (không có người) KHÔNG tự chốt: block chưa chốt dừng ở `CHỜ-CHỐT-GIẢI-PHÁP`.
- Đổi hướng sau khi chốt phải bàn lại với người dùng và ghi thêm một dòng vào Biên bản chốt.

## 12.5 Hai luồng, và tiếp tục sau khi hết phiên
Bối cảnh: gói Claude Pro tính hạn mức theo phiên 5 giờ và theo tuần; phiên có thể bị cắt giữa chừng. Quy tắc để cắt phiên không làm hỏng việc:
1. **Tối đa 3 luồng cùng lúc, tính cả luồng đang pause** (người dùng 2026-12-26; xem lại theo `docs/plans/stream-dispatch.md`), commit và merge mỗi lúc một luồng, miễn là không trùng file và không làm Shopify chặn 429: mỗi lúc chỉ MỘT luồng dùng storefront (lượt chuyển linh hoạt theo nhu cầu, `testing.md` mục 0), các luồng khác chỉ viết code, rà code, viết tài liệu; hai luồng cùng một thư mục nháp thì prompt nêu file của bên kia. "Luồng 2" ở dưới áp dụng cho mọi luồng ngoài luồng 1 (lead BẮT BUỘC xét ở đầu phiên, mỗi lần giao agent và mỗi lần commit, đủ điều kiện thì chạy, ghi vào mục "Luồng song song" của `docs/progress.md`). Hai block chạy cùng lúc chỉ khi: (a) danh sách file theme của hai bên KHÔNG trùng file nào (lead đối chiếu bằng `git diff --name-only` và "File được phép sửa" trước khi mở, và lại mỗi khi danh sách đổi; trùng, hoặc một bên cần kết quả của bên kia, thì làm tuần tự); (b) luồng 1 ở thư mục chính, là luồng duy nhất chạy theme dev và storefront; luồng 2 viết code ở thư mục nháp `../VN-003-<tên>` (`git worktree`, nhánh `…-draft` do git-branch-manager tạo), KHÔNG chạy theme dev, không commit ở đó; (c) tới lượt, lead chép đúng các file của task từ thư mục nháp vào thư mục chính, trên nhánh task chính thức, rồi mới kiểm trên storefront, qua đủ cổng và commit; (d) đo mốc "trước khi sửa" ở thư mục chính TRƯỚC khi chép; (e) merge vào `dev` từng block một. Trong một block, quy tắc song song ở `CLAUDE.md` mục 12.1 giữ nguyên.
1b. **File dùng chung, mỗi lúc chỉ MỘT luồng sửa (người dùng "ok" 2026-12-26):** `layout/theme.liquid`, `config/settings_schema.json`, `locales/*`, `assets/base.css`, `snippets/css-variables.liquid`, `snippets/text-style-presets.liquid`, và snippet nhiều nơi gọi: `icon`, `overlay-dialog`, `button`, `safe-rich-text`, `product-card`, `carousel`. Không agent nào tự sửa `config/settings_data.json` của người dùng.
2. **Ghi trạng thái cuối mỗi block** vào `docs/progress.md`: trạng thái (CHỜ-CHỐT-GIẢI-PHÁP | ĐÃ-CHỐT | ĐANG-LÀM | XONG | XONG-NỢ-KIỂM | DỪNG-DO-HẠN-MỨC | DỪNG-CHỜ-NGƯỜI), từng Task.01–07 (XONG/CHƯA/N-A), nhánh cuối cùng, số vòng sửa, nợ kiểm, việc kế tiếp, kèm dòng **Điểm dừng**: `<task đã XONG cuối> → <task kế tiếp> · nhánh <tên> · còn thay đổi chưa commit: có/không`.
3. **Cập nhật dòng "Điểm dừng" sau mỗi task qua cổng và đã snapshot** (không chờ hết block), để phiên bị cắt vẫn khôi phục được.
4. **Phiên mới tiếp tục từ đâu:** lead đọc `docs/progress.md`, thấy block ĐANG-LÀM hoặc DỪNG-DO-HẠN-MỨC thì làm tiếp từ task chưa XONG đầu tiên, sau khi đối chiếu nhánh và `git status`. Không khớp thì hỏi người dùng. Task bị cắt giữa chừng (chưa qua cổng) coi là chưa làm: builder đọc lại diff hiện có, hoàn thiện hoặc làm lại, không giả định phần dở là đúng.
5. **Quyền đã cấp** (chạy `shopify theme dev`, ghi nợ kiểm, đẩy lên theme dev) được ghi ở đầu `docs/progress.md` kèm phạm vi (cả dự án | block | chỉ phiên này) và ngày. Phiên mới đọc và dùng lại quyền phạm vi "cả dự án" hoặc đúng block đang làm, không hỏi lại. Quyền cấp "chỉ phiên này" hết hiệu lực khi phiên đóng.
6. **Tin sổ khi git khớp:** task đã XONG mà nhánh, commit và cây làm việc khớp sổ thì không thẩm tra lại nội dung; chỉ đối chiếu rẻ (nhánh, commit, `git status`, số AC nợ kiểm so với dòng `Unverified:`). Không khớp thì hỏi người dùng, không đoán.
7. **Phiên tự động chỉ chạy block đã chốt.** Block ở `CHỜ-CHỐT-GIẢI-PHÁP` chờ người dùng bàn luận ban ngày; ban đêm máy chỉ thực thi block `ĐÃ-CHỐT` hoặc `ĐANG-LÀM`. Thiếu Biên bản chốt trong `docs/plans/<id>.md` thì coi như chưa chốt.
8. `docs/progress.md` có commit từ 2026-12-06 (phương án A, mục 11): người tiếp nhận lấy bản mới nhất từ `dev` (lead commit sổ ở nhánh `chore/handoff-<ngày>` tại điểm dừng an toàn). Thay đổi chưa commit của sổ chỉ nằm trên máy đang làm: trước khi bàn giao, gom commit handoff.
9. **Sổ gọn (trần 15 KB).** Mỗi block chỉ giữ MỘT dòng Điểm dừng (thay tại chỗ, không thêm "(cũ)"). Khi block XONG hoặc sổ vượt 15 KB, lead chuyển nhật ký chi tiết của block đó sang `docs/reports/progress-history-<YYYY-MM-DD>.md` (gitignored), để lại một hàng trong bảng block. Lịch sử chỉ tra bằng Grep khi cần.

## 12.2 Cỡ việc và hai đường: nhanh, đầy đủ
**Lead xếp cỡ trước, theo RỦI RO, không theo số file (người dùng "ok" 2026-12-26); phân vân thì chọn cỡ lớn hơn:**
- **S:** chỉ chữ, nhãn, tài liệu (mục 12.6); hoặc lỗi đã tái hiện được mà không chạm file dùng chung (12.5 mục 1b; `locales/` thì được). Lead tự viết AC, không cần task-planner. Lỗi: lệnh tái hiện ra FAIL trước, PASS sau (U2). Sửa markup, CSS, JS thì người kiểm vẫn theo loại lỗi, không chỉ code-reviewer.
- **S+** (người dùng duyệt 2026-12-26): lỗi đã tái hiện được, chạm file dùng chung, không JS, không ảnh LCP. Như S, bỏ task-planner, nhưng BẮT BUỘC code-reviewer rà đủ và a11y-auditor; lead không tự chấm AC a11y.
- **M:** đúng mọi tiêu chí đường NHANH dưới đây.
- **L:** đường ĐẦY ĐỦ, gồm mọi việc có JS, có ảnh LCP, chạm file dùng chung (trừ S+), trang mới, nhiều section, refactor.
`streams.cjs claim --size` bắt khai cỡ khi sửa file theme và từ chối S, M nếu có file dùng chung.

task-planner phân loại từng block (ghi ở mục 0 của `docs/tasks/<id>.md` kèm lý do); lead duyệt; người dùng đổi được. Không chắc thì chọn đầy đủ.
Block đi đường NHANH khi đúng TẤT CẢ: (1) không JS (Task.03 N/A); (2) không sửa file dùng chung, chỉ gọi snippet/block có sẵn; (3) ≤ 5 setting trong schema của block VÀ ≤ 3 "trạng thái hiển thị" (đếm trạng thái làm GIAO DIỆN ĐỔI hình dạng/bố cục: mở/đóng, rỗng, lỗi, đang tải, hết hàng, đã chọn; KHÔNG đếm default, hover, focus-visible, active, disabled thông thường; mỗi biến thể màu/scheme không phải trạng thái); (4) không có ảnh có thể là LCP; (5) không nạp dữ liệu product/variant động. `TODO(xác nhận)`: ngưỡng này là mặc định tạm; chủ dự án chỉnh cho khớp thực tế.

| | Đầy đủ | Nhanh |
|---|---|---|
| Task | tách đến Task.01…05, mỗi task một nhánh | gộp 01+02 (nhánh `t01-02`), rồi 05; tối đa 2 nhánh code |
| Kiểm chứng | từng task: một lượt theo cột "Người kiểm" | code-reviewer mỗi nhánh; a11y-auditor + design-fidelity-qa MỘT lượt sau `t01-02`; bỏ functional-qa (không hành vi); AC nhóm P bằng đọc code và ngân sách byte |
| Nghiệm thu block (G5) | có | bỏ; gộp vào mốc template |
| Task.06 / 07 | cấp block khi cần, và mốc template | chỉ ở mốc template, chạy cho nhiều block cùng lúc |
| Tài liệu | ngay sau G5 | theo lô (cuối ngày, nhiều block), nhánh `docs/batch-YYYYMMDD` |
| KHÔNG đổi | DoD a11y/perf đạt ngay trong task; `theme check` sạch; tương phản đo bằng công thức; NVDA/VoiceOver ở mốc cuối; Git chỉ cục bộ | |

Đang làm mà phát hiện block vi phạm một tiêu chí nhanh: builder báo lead, task-planner cập nhật kế hoạch sang đường đầy đủ.

## 12.3 Quay lại từ đâu khi kiểm chứng thấy lỗi
Nguyên tắc: sửa ở TẦNG GÂY RA LỖI, không vá bù ở tầng sau (markup sai thì sửa markup, không bù bằng CSS). Người kiểm đề xuất nguyên nhân gốc cho từng AC KHÔNG ĐẠT; lead quyết.

| Nguyên nhân gốc | Quay lại | Chạy lại sau khi sửa |
|---|---|---|
| Markup, schema, locale, nội dung (kể cả lỗi lộ ra ở task sau) | liquid-builder (task sở hữu file đó) | code-reviewer + AC đã trượt + AC của task sau phụ thuộc vào phần vừa sửa |
| Style, trạng thái hiển thị | css-builder | như trên, cộng design-fidelity-qa hoặc a11y-auditor nếu AC của họ trượt |
| Hành vi | js-builder | như trên, cộng functional-qa và a11y-auditor |
| Hợp đồng DOM/JS thiếu, ngân sách sai | theme-lead bàn lại với người dùng (thêm dòng vào Biên bản chốt) → task-planner (sửa AC, ghi lịch sử thay đổi) | builder của task bị đổi |
| Spec sai, thiếu trạng thái, tương phản trượt từ thiết kế | figma-spec-analyst và designer (người) → theme-lead bàn lại với người dùng → task-planner | như trên |
| Thiếu token, lỗi ở file nền tảng | `docs/foundation-requests.md`, chủ dự án tự sửa; trong lúc chờ dùng tạm tầng 4, ghi `MOVE→base.css: <selector>` trong `{% comment %}` trên thẻ stylesheet | block cần nó |
| Perf rớt ở mốc template do nhiều block cộng lại | perf-auditor chỉ ra block vượt ngân sách | builder của block đó, không làm lại cả trang |
| Công cụ hay môi trường (URL, Lighthouse, axe) | lead và người dùng, không phải builder | AC đang CHƯA KIỂM |

Quy tắc đi kèm:
1. Task chưa snapshot: sửa trong cùng task. Đã snapshot: builder sửa, git-branch-manager tạo nhánh `fix/<mã>-<mô tả lỗi>` xếp chồng (không viết lại, không rebase); lead báo người dùng nhánh cũ còn lỗi ở đâu.
2. Gọi lại tối thiểu. Agent đã ĐẠT và không bị ảnh hưởng thì không gọi lại.
3. Tối đa 3 vòng mỗi cổng. Cùng một AC trượt 2 lần = nghi nguyên nhân gốc ở kế hoạch hoặc spec: dừng đổ cho builder: theme-lead bàn lại với người dùng rồi nhờ task-planner chỉnh task.
4. Mỗi vòng ghi vào `docs/progress.md`: AC trượt, nguyên nhân gốc, agent sửa, số vòng.

## 12.4 Nợ kiểm (khi chưa có môi trường kiểm)
Một số AC cần trang render (URL preview, Lighthouse, axe, Playwright). Lead kiểm môi trường ở đầu phiên và ghi vào `docs/progress.md`. Thiếu môi trường thì KHÔNG được báo ĐẠT. Nếu người dùng cho phép "ghi nợ kiểm" (hỏi một lần cho cả phiên hoặc cả block), task được snapshot với trạng thái **XONG-NỢ-KIỂM** khi: (a) mọi AC kiểm được bằng đọc code hoặc grep là ĐẠT; (b) danh sách AC nợ được ghi vào `docs/progress.md`, thân commit (dòng `Unverified: …`) và mô tả PR; (c) nợ phải được trả bằng kiểm thật ở mốc template, trước khi người dùng merge `dev` → `staging`. AC nợ vẫn là CHƯA KIỂM, không được đổi thành ĐẠT. Chưa được cho phép thì task đứng ở CHƯA KIỂM và lead báo người dùng cần gì.

## 12.6 Đường siêu nhanh (thay đổi chỉ ở chữ/tài liệu)
Thay đổi CHỈ gồm: chuỗi locale, `info`/nhãn schema, thứ tự option, tài liệu `docs/` → không cần spec/kế hoạch task mới (lead ghi một dòng Biên bản + một mục ngắn ≤ 10 dòng trong `docs/tasks/<id>.md`), builder sửa, CHỈ code-reviewer kiểm (2–4 AC), rồi snapshot. Có đổi markup/CSS/JS/setting id thì KHÔNG phải siêu nhanh.

## 14. Ngân sách CSS
- **Ngân sách CSS ước tính** (task-planner, lead): CSS gốc của block + số modifier tĩnh × ~60 B + 15% dư; ghi "trần ước tính, chốt sau lần đo đầu". **Vượt sau lần đo đầu ≤ 25 % và có lý do (a11y, chức năng): lead tự chốt trần mới, ghi số đo và lý do vào Lịch sử task, không hỏi người dùng, không coi là builder sai (người dùng duyệt 2026-12-25; trần cũ phải nâng ở hơn 8 kế hoạch).** Vượt hơn 25 %, hoặc lần nâng thứ hai của cùng file: hỏi người dùng. Cổng thật vẫn là Perf, LCP của trang; tổng CSS mỗi trang ghi ở Task.06 để thấy phình dần. Không bỏ phần a11y để vừa trần.
