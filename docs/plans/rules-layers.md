# Luật 4 lớp: bảng "luật cũ → lớp mới"

> Trạng thái: **ĐÃ DUYỆT bảng (2026-12-26); đã tách mọi nhóm của `CLAUDE.md`** sang `.claude/knowledge/rules/` (mục 6, 7). `task-planner.md`, `lead-session.md` đã rút (mục 8). Bảng ở mục 4 là bản lúc duyệt; bản hiện tại: `node tools/qa/brief.cjs table`.
> Bảng do máy in từ `tools/qa/brief-map.cjs` (`node tools/qa/brief.cjs table`), nên bảng này và công cụ không lệch nhau. `brief.cjs check` ra FAIL=0: mọi đoạn luật đều đã có lớp.

## 1. Bốn lớp
| Lớp | Tên trong bảng | Ở đâu sau khi tách | Ai nạp, khi nào |
|---|---|---|---|
| 1. Luôn nạp | `core` | `CLAUDE.md`; phần riêng của agent ở lại file agent | mọi agent, mọi lượt |
| 2. Theo loại việc | `css`, `js`, `liquid`, `setting`, `image`, `data`, `naming`, `place`, `code`, `layout`, `test`, `plan`… | `.claude/knowledge/rules/<nhóm>.md` | `brief.cjs` chọn theo file được sửa và vai của agent |
| 3. Theo task | (đọc từ file task) | `docs/tasks/<id>.md` | `brief.cjs` lấy đúng Task.NN, AC của người kiểm đó, bài học khớp |
| 4. Lịch sử | `gone` là đoạn trùng, gỡ được | `docs/tasks/<id>-history.md`, `docs/reports/` | chỉ Grep khi cần |

`lead`: chuyển sang file chỉ theme-lead đọc.

## 2. Đo thử trên task thật (ký tự)
| Task · agent | Nay | Sau khi tách | Đổi |
|---|---|---|---|
| `home-h4a` · css-builder | 49772 | 35656 | -28 % |
| `home-h4a` · liquid-builder | 49772 | 36487 | -27 % |
| `home-h4a` · code-reviewer | 49772 | 41061 | -18 % |
| `home-h4a` · functional-qa | 49772 | 21563 | -57 % |
| `home-h3` Task.03-04 · js-builder | 72090 | 52852 | -27 % |
| `product-3d-media` · js-builder | 54599 | 46744 | -14 % |
| `slideshow` Task.02 · css-builder | 81929 | 39454 | -52 % |

- "Nay" = `CLAUDE.md` + cả file task. "Sau" = lớp `core` + gói của `brief.cjs`. Không tính file agent, spec, kế hoạch vì hai bên như nhau. "Sau" đã gồm bài học, "Nay" thì chưa.
- Đây là số ký tự nạp vào, **chưa phải chất lượng**: chưa agent nào chạy thật với gói này. `CLAUDE.md` còn nguyên thì agent vẫn nạp cả file, dùng gói lúc này chỉ thêm chữ.

## 3. Việc cần xử lý khi tách
1. **Quyết định kẹt ở Lịch sử.** Ví dụ `home-h4a.md`: AC R1 ghi trần CSS 2.600 B, lead đã chốt 2.700 B nhưng chỉ ghi ở Lịch sử. `brief.cjs audit` lọc theo từ khóa thấy 37 file task có dòng kiểu này (có thể gồm dòng không ảnh hưởng AC). Gói in các dòng đó ra; luật mới: đổi AC thì sửa ngay trong AC.
2. **Task code không ghi file được sửa:** công cụ DỪNG, không đoán; lead thêm `--files`.
3. **Chọn nhóm theo từ khóa** (`setting`, `image`, `data`) có thể sót. Vì vậy cuối gói luôn ghi nhóm không nạp, và agent gặp phần không có luật thì `HỎI LEAD`.

## 4. Bảng luật cũ → lớp mới
### CLAUDE.md

| Mục | Đoạn | Lớp mới | Ký tự | Ghi chú |
|---|---|---|---|---|
| CLAUDE.md — Quy ước chung của dự án theme Shopify | 2 | core | 223 | đầu file |
| 0. Triết lý dự án | 2 | core | 599 | thứ tự ưu tiên |
| 0.1 Đánh đổi phải phân tích rõ được và mất | 3 | core | 950 | giữ khuôn Được/Mất; danh sách "áp dụng cho ai" chuyển về từng agent |
| 0.2 Ưu tiên theme setting có sẵn | 2 | setting | 1535 |  |
| 0.3 Giao việc luôn kèm tiêu chí chấp nhận | 1 | core | 629 | giữ câu "thiếu AC thì HỎI LEAD"; phần dành cho lead bỏ vì đã có ở theme-lead.md |
| 0.4 Nhiều người, nhiều tài khoản Claude: mọi trạng thái nằm  | 1 | core | 318 | giữ một câu "không ghi bí mật vào file" |
| 0.5 Code sạch, module hóa, phân tách trách nhiệm | 7 | code | 2086 |  |
| 1. Mục tiêu chất lượng | 1 | core | 898 | bảng ngưỡng |
| 1. Mục tiêu chất lượng | 3 | test | 757 |  |
| 2. Cấu trúc & tài liệu | 1 | lead | 2633 | sơ đồ thư mục docs; agent khác nhận đường dẫn trong gói việc |
| Vị trí và tên file | 1 | place | 1060 |  |
| Quy tắc thư mục | 3 | place | 2061 | gộp với bảng trùng ở liquid-builder.md; hook path-guard đã chặn |
| 3. Kiến trúc CSS: 5 tầng, mỗi quy tắc có đúng một "nhà" | 3 | css | 1568 |  |
| Quy tắc từng thẻ | 9 | css | 2012 | gộp với mục cùng tên ở css-builder.md |
| Gợi ý thứ tự `<head>` trong `layout/theme.liquid` | 1 | layout | 282 |  |
| Khi cần CSS mà không phải của file mình | 1 | css | 297 |  |
| 4. Vùng nền tảng | 7 | core | 437 | vùng cấm sửa |
| Nguồn token và setting | 5 | css + setting + plan | 1157 |  |
| 5. Quy ước đặt tên | 1 | naming | 836 |  |
| 5.1 Tên biến CSS và class: nhìn tên biết ngay của ai | 13 | naming | 3764 | đoạn "Hiệu lực" về đợt refactor chuyển sang refactor.md |
| 6. Quy ước CSS | 6 | css | 783 |  |
| 6. Quy ước CSS | 2 | css + js | 1143 |  |
| 7. Quy ước Liquid, schema, JavaScript | 2 | liquid | 330 |  |
| 7. Quy ước Liquid, schema, JavaScript | 3 | liquid + js | 313 |  |
| 7. Quy ước Liquid, schema, JavaScript | 1 | image | 732 |  |
| 7. Quy ước Liquid, schema, JavaScript | 1 | data | 422 |  |
| 7. Quy ước Liquid, schema, JavaScript | 3 | js | 756 |  |
| 8. Quy ước khả năng truy cập | 6 | core | 670 | ưu tiên số 1 |
| 9. Quy trình theo tầng task | 2 | plan | 1393 |  |
| 9. Quy trình theo tầng task | 1 | lead | 486 |  |
| 9. Quy trình theo tầng task | 5 | core | 1167 | bốn trạng thái AC, mức P0–P2 |
| 9. Quy trình theo tầng task | 1 | plan + test | 430 |  |
| 9. Quy trình theo tầng task | 1 | code + test | 321 |  |
| 9. Quy trình theo tầng task | 1 | code | 253 |  |
| 10. Ngôn ngữ | 1 | core | 104 |  |
| 11. Git | 3 | core | 496 | dòng cấm lệnh Git |
| 11. Git | 2 | lead | 394 |  |
| 12.0 Chốt giải pháp trước khi xây | 1 | gone | 193 | có ở workflow.md 12.0 và ở "Đầu vào" của task-planner |
| 12.1 Vòng lặp một task | 2 | lead | 795 | chuyển vào workflow.md |
| 12.2 Cỡ việc S, M | 1 | gone | 166 | có ở workflow.md 12.2 |
| 12.3 Quay lại từ đâu khi kiểm chứng thấy lỗi | 1 | test | 281 | một câu nguyên nhân gốc → agent sửa |
| 12.4 Nợ kiểm | 1 | gone | 148 | có ở workflow.md 12.4 |
| 12.5 Hai luồng, và tiếp tục sau khi hết phiên | 1 | core | 463 | giữ câu "chỉ sửa đúng thư mục và danh sách được giao" |
| 12.6 Đường siêu nhanh | 1 | gone | 76 | có ở workflow.md 12.6 |
| 13. Kinh nghiệm đã kiểm chứng | 1 | code | 146 |  |
| 13. Kinh nghiệm đã kiểm chứng | 2 | core | 1445 | hook, MCP |
| 13. Kinh nghiệm đã kiểm chứng | 2 | liquid | 682 |  |
| 13. Kinh nghiệm đã kiểm chứng | 1 | liquid + setting | 342 |  |
| 13. Kinh nghiệm đã kiểm chứng | 1 | css | 126 |  |
| 13. Kinh nghiệm đã kiểm chứng | 1 | lead | 205 |  |
| 13. Kinh nghiệm đã kiểm chứng | 1 | test | 336 |  |
| 14. Hạ tầng kiểm thử dùng chung | 1 | test | 248 |  |
| 14. Hạ tầng kiểm thử dùng chung | 1 | plan | 172 |  |

Tổng: core 8399 · code 2806 · css 7086 · naming 4600 · liquid 1667 · setting 3034 · image 732 · data 422 · js 2212 · place 3121 · layout 282 · test 2373 · plan 3152 · lead 4513 · gone 583

### .claude/agents/task-planner.md

| Mục | Đoạn | Lớp mới | Ký tự | Ghi chú |
|---|---|---|---|---|
| (đầu file) | 9 | core | 644 |  |
| Bước 0: đủ thông tin mới làm, thiếu thì hỏi lại theme-lead | 10 | core | 1819 |  |
| Đầu vào | 4 | core | 492 |  |
| Chế độ | 1 | core | 215 |  |
| Chế độ A: các bước | 9 | core | 1478 |  |
| Khuôn `docs/tasks/<id>.md` | 1 | core | 1559 | chuyển khuôn thành file mẫu, chỉ mở khi tạo file mới |
| LƯU Ý: cách viết | 1 | core | 561 |  |
| Bẫy theo tầng | 7 | code | 1107 |  |
| AC của task | 16 | core | 4446 | đánh số lại 1–12 |
| AC của task | 2 | setting | 1116 |  |
| AC của task | 1 | code | 637 |  |
| AC của task | 1 | naming | 261 |  |
| AC của task | 1 | js | 527 |  |
| AC của task | 1 | liquid | 600 |  |
| AC của task | 1 | js + liquid | 817 |  |
| Ước tính | 1 | core | 164 |  |
| Chế độ B: lộ trình | 5 | roadmap | 586 |  |
| Chế độ C: một cụm refactor | 6 | refactor | 1467 |  |
| Quy tắc | 5 | core | 1150 |  |
| Tự kiểm | 1 | core | 504 | phần lớn lặp lại quy tắc ở trên, còn 3 dòng |
| Trả về cho lead | 1 | core | 206 |  |

Tổng: core 13238 · code 1744 · naming 261 · liquid 1417 · setting 1116 · js 1344 · roadmap 586 · refactor 1467

### .claude/knowledge/lead-session.md

| Mục | Đoạn | Lớp mới | Ký tự | Ghi chú |
|---|---|---|---|---|
| Đầu phiên, môi trường, compact, ghi sổ | 1 | lead | 250 |  |
| Việc đầu tiên mỗi phiên | 5 | gone | 1620 | trùng mục "Đầu phiên" ở theme-lead.md |
| Việc đầu tiên mỗi phiên | 4 | lead | 5515 |  |
| Trước khi giao việc cần storefront | 1 | lead | 907 |  |
| Quản lý ngữ cảnh | 6 | lead | 1084 |  |
| Bàn giao giữa người và tài khoản Claude khác | 1 | lead | 668 |  |
| Ghi sổ liên tục để phiên bị cắt vẫn tiếp tục được | 5 | gone | 719 | trùng mục "Ghi sổ và báo cáo" ở theme-lead.md |
| Ghi sổ liên tục để phiên bị cắt vẫn tiếp tục được | 1 | lead | 190 |  |

Tổng: lead 8614 · gone 2339

## 5. Cách áp dụng, nếu duyệt
1. Tách một nhóm trước (`css`), chạy một task thật, so phát hiện của code-reviewer với các task CSS gần đây.
2. Đạt thì tách các nhóm còn lại, `CLAUDE.md` còn lớp `core`; mọi đoạn `gone` soát lại bản còn giữ trước khi xóa.
3. Hạ trần trong `agents-lint.cjs` theo số thật sau khi tách; thêm `brief.cjs check` vào bước bắt buộc khi sửa luật.
4. Quay lui: luật cũ nguyên vẹn ở commit 7ea53772, nhánh `chore/handoff-20261226`.

## 6. Kết quả thử nhóm css (2026-12-26, code-reviewer, model mặc định sonnet, mỗi bản MỘT lượt)
| Lượt | Kết quả | File luật phải mở thêm |
|---|---|---|
| A: FIX-56 thật (docs/tasks/fix-sticky-zoom.md) | 0 P0, 0 P1, 2 P2; N1, A1, R1, R2, R3 ĐẠT bằng đọc code | không |
| B: bản sao cài sẵn 8 lỗi CSS, agent không được báo | bắt 8/8, nêu gói là nơi đọc luật; gồm viền 1,5 px, luật chỉ có ở rules/css.md | không |

Giới hạn: không có lượt đối chứng bằng luật cũ; code-reviewer.md tự chép phần lớn luật CSS nên chỉ ca viền 1,5 px chứng minh riêng cho gói; chưa thử css-builder VIẾT code bằng gói.
Đã sửa sau thử: gói in cả AC của người kiểm khác để tham chiếu. Gói dài hơn 30 KB bị cắt khi in ra màn hình: luôn dùng --out rồi cho agent Read.
Còn mở: rules/css.md ghi "container dùng px" nhưng code đang dùng rem/em trong @container để phản ứng theo cỡ chữ (sticky-buy, main-cart, product-set, product-model): người dùng đồng ý thêm ngoại lệ 2026-12-26, đã ghi vào rules/css.md.

## 7. Tách mọi nhóm còn lại (2026-12-26, người dùng đồng ý)
- CLAUDE.md 41.999 → 9.742 ký tự, trần agents-lint 10.500. Mười file ở rules/; số mục giữ nguyên, bảng tra ở CLAUDE.md §2.
- Gỡ vì đã có đủ ở workflow.md: 12.0, 12.2, 12.4, 12.6. Viết gọn lại: 0.1 (danh sách agent), 0.3, 0.4, 12.5. Các đoạn khác giữ nguyên văn.
- Nạp thật, ký tự (CLAUDE.md + file task lúc chưa tách → CLAUDE.md + gói): home-h4a css-builder 49.772 → 37.109, code-reviewer 49.772 → 43.955, functional-qa 49.772 → 24.196; home-h3 Task.03-04 js-builder 72.090 → 54.163; product-3d-media js-builder 54.599 → 48.055.
- Thử css-builder VIẾT code bằng gói (docs/tasks/fix-sticky-zoom.md N3): không mở file luật nào, số đo lead chạy lại khớp. Một lượt, chỉ trang tĩnh.
- Chưa thử: liquid-builder, js-builder, task-planner, functional-qa với gói.

## 8. Rút task-planner.md và lead-session.md (2026-12-26)
- task-planner.md 20.849 → 12.401 ký tự (trần 14.500). Quy tắc 6b, 6c, 6c2, 6c3, 6f, 6g, bẫy theo tầng, chế độ B, C sang rules/planner.md, chỉ planner nhận; khuôn file task sang planner-template.md. Số quy tắc giữ nguyên, không đánh số lại vì nơi khác đang trỏ tới.
- lead-session.md → 6.896 ký tự (trần 7.000). Gỡ các bước trùng mục "Đầu phiên", "Ghi sổ" của theme-lead.md; bảng cài công cụ sang lead-setup.md.
- Chưa thử task-planner thật với gói. Lần lập kế hoạch kế tiếp: soát ở G2a xem đủ các AC 6b–6g.
- Việc sau: đưa quyết định kẹt ở Lịch sử vào AC khi mở lại từng task (37 file, brief.cjs audit); trần cho file task.
