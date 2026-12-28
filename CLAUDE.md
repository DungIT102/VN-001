# CLAUDE.md — Quy ước chung của dự án theme Shopify

> File này được MỌI subagent tự nạp. Chỉ ghi quy ước dùng chung; việc riêng của từng vai trò nằm trong `.claude/agents/<tên>.md`.
> Các chỗ đánh dấu `TODO(xác nhận)` là giả định — sửa cho khớp codebase thật trước khi dùng.

## 0. Triết lý dự án (người dùng yêu cầu 2026-12-06; MỌI agent áp dụng)

**Cốt lõi:** Lighthouse **Accessibility = 100** và **Performance > 90** (thang số nguyên: ≥ 91) trên home, collection, product, cả mobile và desktop. Khi một lựa chọn làm tụt một trong hai điểm này để đổi lấy độ trung thực thiết kế hay tính năng phụ, a11y và perf thắng, trừ khi người dùng quyết khác (ghi vào Biên bản chốt).

**Thứ tự khi hai điểm mâu thuẫn** (người dùng nêu 2026-12-17): nguyên tắc số 1 là **a11y**, số 2 là **performance**. Không bỏ tên truy cập, focus, vùng live hay tương phản để lấy byte hoặc mili giây; tìm cách khác, không có thì a11y thắng và ghi cái mất vào Biên bản chốt.

### 0.1 Đánh đổi phải phân tích rõ được và mất (design system và code)
Mọi đề xuất có từ hai lựa chọn trở lên phải trình bày theo khuôn dưới đây. Áp dụng cho mọi agent.

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|

Chấm "hợp bối cảnh" theo đúng thứ tự ưu tiên: (1) a11y 100 và perf > 90; (2) ràng buộc cứng (CSS 5 tầng §3, HTML/CSS trước JS, yêu cầu Theme Store); (3) dùng lại setting, token, snippet, block có sẵn (§0.2, `docs/codebase-map.md`); (4) merchant tự cấu hình được mà không cần dev; (5) chi phí bảo trì và hạn mức (ít file, ít task, ít JS). Kết thúc bằng **Đề xuất: X**, kèm một câu nêu rõ cái MẤT nào được chấp nhận và vì sao. Nếu một lựa chọn trội ở mọi mặt thì nói thẳng, không dựng bảng cho đủ thủ tục. Đánh đổi chạm điểm cốt lõi hay vùng nền tảng thì chỉ người dùng quyết.

### 0.3 Giao việc luôn kèm tiêu chí chấp nhận
Mọi lượt giao có AC (mã, ngưỡng, cách kiểm, người kiểm, bằng chứng), đủ để một agent KHÁC, ở phiên khác, kiểm lại được mà không cần hỏi. Thiếu AC hoặc dữ kiện thì DỪNG trước khi đổi file và trả về "HỎI LEAD" kèm đề xuất (Bước 0 trong file agent), không tự đặt AC. Báo cáo kết quả theo từng AC (§9).

### 0.4 Trạng thái nằm trong file
Quyết định, quyền, điểm dừng, lỗi lặp phải ghi vào file NGAY, không chỉ để trong hội thoại; người tiếp nhận bắt đầu từ `docs/handoff.md`. Không ghi bí mật (mật khẩu, token) vào file nào: chỉ ghi tên biến môi trường cần đặt.

## 1. Mục tiêu chất lượng (cổng nghiệm thu)

| Hạng mục | Mục tiêu dự án | Sàn bắt buộc của Theme Store |
|---|---|---|
| Lighthouse Performance (home / collection / product, mobile và desktop) | > 90 (≥ 91; từ 2026-12-06, trước đó ≥ 90) | ≥ 60 (trung bình ba trang, cả hai thiết bị) |
| Lighthouse Accessibility | = 100 (từ 2026-12-06; block đơn lẻ: 0 vi phạm axe mọi mức) | ≥ 90 (trung bình ba trang, cả hai thiết bị) |
| WCAG | 2.2 mức AA cho mọi component | — |
| JS | KHÔNG có trần byte (người dùng bỏ 2026-12-17; mọi trần JS trong kế hoạch, task, sổ cũ hết hiệu lực). Cổng là kết quả: Perf > 90, A11y = 100. Vẫn đo byte gzip và ghi báo cáo để lần ra nguyên nhân khi điểm tụt; "HTML/CSS trước, JS khi cần" (§7) và hiệu ứng CSS trước (§6) vẫn giữ | — |
| CSS | KHÔNG có trần byte từng file (người dùng bỏ 2026-12-28; mọi trần CSS trong kế hoạch, task, sổ cũ hết hiệu lực). Cổng là kết quả: Perf, LCP, CLS của trang. Vẫn đo bằng `tools/qa/css-size.cjs` và ghi báo cáo | — |
| Resource hint mỗi template | ≤ 2 (best practice) | — |
| CLS / LCP (lab, mỗi trang, mobile và desktop) | ≤ 0.1 / **mong muốn < 2.0 s, chấp nhận ≤ 2.5 s** (người dùng 2026-12-22) | — |

Điểm Lighthouse a11y 100 không chứng minh tuân thủ WCAG. Cách đo: `rules/test.md` mục 1.

## 2. Luật theo loại việc: nạp đúng phần đang cần

Lời giao có kèm gói việc thì đọc gói: luật đúng nhóm, bài học và AC đã in sẵn, không mở các file dưới. Không có gói thì tự tạo TRƯỚC khi làm: `node tools/qa/brief.cjs <id> --task <NN> --agent <tên bạn> --out <scratchpad>/brief.md` (việc không có file task: thay `<id>` bằng `-` và thêm `--files a,b`), rồi Read file đó. Vai không có trong công cụ thì mở file theo bảng. Tài liệu ghi "CLAUDE.md §x" mà mục đó không còn ở đây thì tra cột "Mục".

| File trong `.claude/knowledge/rules/` | Mục | Mở khi |
|---|---|---|
| `code.md` | 0.5, 9 (U2, U3), 13 theme check | viết, rà code |
| `css.md` | 3, 6, 13 viền lẻ | CSS, hiệu ứng |
| `liquid.md` | 3 thứ tự `<head>`, 7, 13 | Liquid, schema, ảnh, dữ liệu ngoài |
| `js.md` | 7 | JavaScript |
| `setting.md` | 0.2, 4 nguồn token | setting, ánh xạ token |
| `naming.md` | 5, 5.1 | đặt tên |
| `place.md` | 2 | tạo file mới, sửa locale |
| `test.md` | 1 cách đo, 9 (U1), 12.3, 13, 14 | kiểm, đo |
| `plan.md` | 9 bảng tầng, 14 ngân sách | lập kế hoạch |
| `planner.md` | quy tắc AC theo loại việc, chế độ B, C | chỉ task-planner |
| `lead.md` | 2 sơ đồ tài liệu, 9 "xong", 11, 12.1, 13 | chỉ theme-lead, git-branch-manager |

Tài liệu của block: spec `docs/specs/<id>.md`, kế hoạch đã chốt `docs/plans/<id>.md`, task `docs/tasks/<id>.md`; bản đồ codebase `docs/codebase-map.md` (đọc trước khi Grep khắp theme).

## 4. Vùng nền tảng (mặc định: chỉ ĐỀ XUẤT, không tự sửa)

Chủ dự án tự viết tay các file nền tảng. Chế độ hiện tại: **ĐỀ XUẤT** (đổi thành **TỰ SỬA** nếu muốn agent được sửa).

- `assets/base.css`
- `snippets/css-variables.liquid`
- `snippets/text-style-presets.liquid`
- `config/settings_schema.json`, `config/settings_data.json`
- Bộ token Figma gốc và `Theme setting.xlsx` (nay nằm ở `docs/design-system/`, xem mục "Nguồn token và setting")

`TODO(xác nhận)`: đường dẫn thật của các file trên.

## 8. Quy ước khả năng truy cập (tối thiểu cho mọi component)

- HTML ngữ nghĩa trước, ARIA sau; nút là `<button>`, điều hướng là `<a>`.
- Thao tác được 100% bằng bàn phím; `:focus-visible` rõ ràng; không `outline: none` nếu chưa có thay thế; không `tabindex` dương.
- Tương phản chữ ≥ 4.5:1 (chữ lớn ≥ 3:1); thành phần UI và focus ≥ 3:1; vùng chạm ≥ 24×24 CSS px (khuyến nghị 44×44).
- Tôn trọng `prefers-reduced-motion` và `forced-colors`; reflow ở 320px/zoom 400% không cuộn ngang.
- Mọi ảnh có `alt` đúng ngữ cảnh (trang trí: `alt=""`).
- Hộp thoại, ngăn kéo: mở thì focus vào trong, Esc đóng, focus về nút đã mở. Đổi biến thể, thêm giỏ, lỗi form: thông báo qua vùng live đúng một lần. Nội dung tự chạy có nút dừng (WCAG 2.2.2).

## 9. Tiêu chuẩn chấp nhận và mức phát hiện

**Tiêu chuẩn chấp nhận (AC) của task.** Mỗi task trong `docs/tasks/<id>.md` có bảng AC-Tnn-<nhóm><k> đo được, chia 4 nhóm: N nghiệp vụ · P performance · A a11y · R ranh giới (mỗi AC có cách kiểm, ngưỡng, người kiểm, bằng chứng). Mọi agent báo kết quả theo từng AC bằng một trong bốn trạng thái, kèm bằng chứng (lệnh và kết quả, số đo, file:dòng, ảnh chụp):
**ĐẠT** (có bằng chứng) · **KHÔNG ĐẠT** · **CHƯA KIỂM** (thiếu công cụ, URL hay điều kiện; nói rõ thiếu gì) · **CHỜ NGƯỜI** (chỉ người dùng kiểm được, ví dụ NVDA/VoiceOver).
Task xong khi mọi AC là ĐẠT (hoặc CHỜ NGƯỜI đã được người dùng xác nhận) VÀ điều kiện "xong" ở `rules/lead.md` mục 9 đạt. Không có bằng chứng thì không phải ĐẠT; CHƯA KIỂM không được tính là xong, trừ khi người dùng cho phép ghi nợ kiểm (mục 12.4). Vòng lặp kiểm chứng theo task, đường nhanh và cách quay lại sửa: mục 12. Không agent nào tự sửa, bỏ hay nới AC; AC sai thì báo lead để task-planner sửa.

Mức phát hiện thống nhất: **P0** chặn nghiệm thu · **P1** phải sửa trước khi merge · **P2** nên sửa/ghi nợ.

## 10. Ngôn ngữ

Báo cáo và trao đổi bằng tiếng Việt. Tên file, class, biến, khóa locale, commit message bằng tiếng Anh.

## 11. Git (chỉ cục bộ, người dùng tự đẩy và merge)

**Luật đầy đủ: `.claude/knowledge/workflow.md` mục 11. theme-lead và git-branch-manager PHẢI đọc; agent khác chỉ cần các dòng dưới.**
- Chỉ `git-branch-manager` được tạo nhánh và commit, chỉ cục bộ. MỌI agent khác chỉ chạy lệnh Git đọc (`status`, `diff`, `log`, `show`).
- KHÔNG BAO GIỜ: push, pull, fetch, rebase, reset, restore, clean, stash, amend, `--no-verify`, xóa hoặc đổi tên nhánh, mở hoặc merge PR; merge chỉ vào `dev`, chỉ git-branch-manager theo lệnh lead. Hook `git-guard.mjs` chặn.

## 12. Khi làm task
- Không có Biên bản chốt trong `docs/plans/<id>.md` (việc cỡ S thì có AC của lead) thì dừng và báo lead. Thiếu môi trường thì ghi CHƯA KIỂM kèm thiếu gì, không báo ĐẠT; chỉ người dùng cho phép ghi nợ. Đủ luật: `.claude/knowledge/workflow.md` mục 12.
- Có thể có NHIỀU luồng chạy cùng lúc. Chỉ sửa file trong ĐÚNG thư mục và danh sách ghi ở lời giao; thư mục nháp `../VN-003-<tên>` thì không theme dev, không commit. Việc dở của phiên trước coi là chưa làm: đọc lại diff, không giả định là đúng.

## 13. Kinh nghiệm đã kiểm chứng (đọc trước khi thử lại)

- **Hook chặn trong Bash:** chuyển hướng `>`/`<`, pipe `|` (với một số lệnh), `cd`, `$()`, `git check-ignore`, `sed -i`. Dùng `curl -s -o <scratchpad>/x.html URL`, `git -C "<repo>" …`, công cụ Edit/Write. File tạm chỉ ở scratchpad, KHÔNG trong thư mục theme khi `shopify theme dev` chạy.
- **MCP lỗi (một quy tắc cho mọi agent; thay các chỉ dẫn cũ).**
  - **Subagent** (không hỏi được người dùng): thử MỘT lần. Lỗi thì chép nguyên văn lỗi, làm nốt phần không cần MCP trong lượt đó, ghi phần cần MCP là CHƯA KIỂM (ví dụ "validate_theme: CHƯA CHẠY — <lỗi>") và báo lead ở dòng đầu báo cáo. Không lặp cảnh báo, không tự thay MCP bằng cách khác rồi báo ĐẠT. Riêng figma-spec-analyst: Figma lỗi thì dừng spec (không đoán từ trí nhớ).
  - **Lead:** nhận báo lỗi thì DỪNG trước bước kế tiếp, báo người dùng (server, lỗi nguyên văn, `/mcp` → Reconnect/Re-authenticate) và chờ, như kiểm đầu phiên. Riêng Figma lỗi: báo một dòng, chỉ chờ khi việc sắp làm cần Figma (người dùng "ok" 2026-12-26).
  - **DoD:** `theme check --path .` 0 error là bắt buộc. `validate_theme` CHƯA CHẠY không phải "sạch": chỉ được snapshot dưới dạng nợ kiểm (mục 12.4, ghi `Unverified: validate_theme`) và phải chạy bù khi MCP có lại.
  - **Phiên tự động:** MCP lỗi → `SESSION_STATUS=NEEDS_USER`. Ngoại lệ duy nhất: chỉ Figma lỗi mà việc còn lại của phiên không cần Figma (spec đã có, không có AC fidelity cần ảnh Figma mới) thì ghi một dòng vào `docs/progress.md` và chạy tiếp.
