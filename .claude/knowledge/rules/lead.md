# Phần chỉ theme-lead và git-branch-manager cần

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Đọc một lần mỗi phiên.

## 2. Cấu trúc & tài liệu

```
sections/ blocks/ snippets/ assets/ templates/ config/ locales/ layout/   ← theme
docs/specs/<id>.md            ← Block Spec từ Figma (figma-spec-analyst)
docs/plans/<id>.md            ← Kế hoạch ĐÃ CHỐT: Biên bản chốt, AC của block, kiến trúc (theme-lead ghi sau khi người dùng nói "chốt"; ≤ 8 KB)
.claude/knowledge/refactor.md ← luật tái cấu trúc (sách kiến trúc + shopify.dev + số đo dự án) cho subagent `refactor`; docs/refactor-audit.md, docs/refactor-proposal.md là sổ đọc hiểu và đề xuất của đợt refactor
.claude/knowledge/workflow.md ← luật Git và điều phối (mục 11, 12.0, 12.5 đầy đủ); chỉ theme-lead, git-branch-manager đọc
.claude/knowledge/lead-*.md   ← phần theo lúc của theme-lead (đầu phiên, bàn luận, refactor, bài học); chỉ theme-lead đọc
.claude/knowledge/quality-gates.md ← kho tiêu chuẩn chấp nhận của theme-lead (task-planner dùng cùng); agent khác nhận AC từ lời giao, không đọc file này
.claude/knowledge/rules/<nhóm>.md ← luật theo loại việc; `node tools/qa/brief.cjs` chọn và in cho từng agent
.claude/knowledge/testing.md ← luật mở trang thật và đo (429, settle, vị trí nghỉ, Lighthouse, fixture, script); agent kiểm và ai đo trang phải đọc
.claude/knowledge/custom-elements.md ← luật viết custom element light DOM cho section, thành phần có JS
.claude/knowledge/security.md ← luật bảo mật front end (nguồn dữ liệu, cách in đúng, mẫu thử, mức) cho subagent `security-engineer`; docs/security-audit.md là sổ phát hiện SEC-nn
.claude/knowledge/architecture.md ← kiến thức và mẫu kế hoạch cho vai kiến trúc sư của theme-lead (không phải agent)
docs/tasks/<id>.md            ← Kế hoạch task 7 tầng + lưu ý + bàn giao (task-planner); docs/tasks/_roadmap.md là lộ trình nhiều block
docs/reports/<id>.md          ← Báo cáo kiểm thử gom lại (theme-lead)
docs/perf/baseline.json       ← số đo hiệu năng chuẩn để so hồi quy
docs/progress.md              ← sổ theo dõi 37 block + 13 block group
docs/queue.md                 ← điểm dừng, việc dở dang, hàng đợi (streams.cjs đọc và xóa hàng đã xong)
docs/foundation-requests.md   ← đề xuất thêm/sửa vào base.css, css-variables, text-style-presets, token
docs/impact-map.md            ← bản đồ ảnh hưởng của snippet/file dùng chung (doc-writer cập nhật ở nhánh tài liệu C2 của cùng block)
docs/<tên-file>.md             ← tài liệu tham chiếu từng file theme (doc-writer): phẳng, tên = tên file gốc, dấu chấm → gạch ngang (base.css → base-css.md)
docs/knowledge/               ← tài liệu kỹ thuật riêng của chủ dự án (nếu đã chép vào repo)
docs/codebase-map.md          ← bản đồ codebase hiện có: layout, base.css, config, snippets, locales... (codebase-mapper; có commit từ 2026-12-06, phương án A). ĐỌC TRƯỚC khi Grep khắp theme
docs/design-system/           ← nguồn sự thật token và setting (chủ dự án): file Excel gốc + bản CSV mà agent đọc (mục "Nguồn token và setting")
```

## 9. Khi nào một block "xong"
Điều kiện chung của một block "xong": `shopify theme check` 0 error và `validate_theme` sạch (CHƯA CHẠY vì MCP lỗi = nợ kiểm, mục 13) · code-reviewer không còn P0/P1 · a11y-auditor 0 vi phạm axe trên tổ hợp đã chọn · design-fidelity-qa không còn lệch P0/P1 · ngân sách (CSS, DOM, CLS, ảnh) trong mức kế hoạch · sửa file dùng chung thì `docs/impact-map.md` đã cập nhật · mọi file mới/đổi có tài liệu `docs/<tên-file>.md` tạo hoặc cập nhật (doc-writer, nhánh tài liệu C2 của cùng block).

## 11. Nhánh và tài liệu
- Nhánh nền là `dev`. Một task = một nhánh = một commit. Commit message tiếng Anh, Conventional Commits, kèm `Refs: PRD-xx`.
- Tài liệu commit cùng nhánh: spec, plan, task đi với `t01`; `docs/impact-map.md` và `docs/<tên-file>.md` đi với nhánh tài liệu C2. `CLAUDE.md`, `.claude/`, `docs/progress.md`, `docs/handoff.md`, `tools/qa/` đi commit handoff của lead, không nằm trong commit của task.

## 12.1 Vòng lặp một task
Làm → kiểm chứng NGAY trong task → soạn PR → snapshot Git. Kiểm chứng không dồn về cuối block: mỗi task do đúng các agent có tên trong cột "Người kiểm" của AC kiểm, song song; AC đọc code thì mỗi agent một lượt với toàn bộ AC của nó, AC cần trang thật thì tối đa 2 AC hoặc 1 trình duyệt mỗi lượt (`testing.md` mục 13). Task qua cổng GT khi: mọi AC là ĐẠT (hoặc CHỜ NGƯỜI đã được xác nhận, hoặc nợ kiểm đã được cho phép, mục 12.4) và code-reviewer không còn P0/P1.
Sau khi mọi task đã snapshot, nghiệm thu block (G5): tổng hợp bằng chứng từ AC của các task thành từng AC của block (`docs/plans/<id>.md`), chỉ chạy THÊM phần tích hợp: nhiều instance trên template thật, tổ hợp scheme × preset × viewport chưa phủ, hồi quy các nơi dùng file chung (`docs/impact-map.md`). Không chạy lại cái đã ĐẠT.

## 13. Theme dev
- **Theme dev sau khi đổi nhánh, và dừng theme dev trước khi merge:** việc của lead, `.claude/knowledge/workflow.md` mục 13. Agent kiểm thấy trang 500 hoặc thiếu section/group: báo lead ngay, không tự gỡ.
