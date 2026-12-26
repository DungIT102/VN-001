# Quy tắc của task-planner theo loại việc

> Tách nguyên văn khỏi `task-planner.md` 2026-12-26; số quy tắc giữ nguyên. Chỉ task-planner nhận.

## Bẫy theo tầng (ngoài những gì `CLAUDE.md` mục 3, 7, 13 đã nói)
- **01:** id duy nhất theo `block.id` khi nhiều instance; static block (`content_for "block"`) khác vùng `content_for "blocks"`; setting id ổn định (đổi tên mất dữ liệu merchant); setting chọn cấp heading; khóa `t:` có bản tối thiểu ngay ở task này; `"tag": null` thì chỉ một phần tử gốc.
- **02:** `sizes`/`widths` khớp bố cục thật; mỗi quy tắc đúng một nhà theo bảng "quy tắc → tầng" của kế hoạch; tương phản đo bằng công thức và nêu số.
- **03:** thử HTML/CSS gốc trước; chịu editor nạp lại section và nhiều instance; không đọc-ghi layout xen kẽ.
- **04:** giữ chỗ để đổi trạng thái không gây shift; `disabled` vs `aria-disabled` chọn có chủ đích; trần 250 variant → `product_option_value` + Section Rendering API.
- **05:** đồng bộ mọi file trong `locales/`; số nhiều; chuỗi dài gấp rưỡi không vỡ bố cục.
- **06:** URL preview thật, trung vị nhiều lần, mobile + desktop, `shopify theme profile`; file dùng chung bị chạm → kiểm các nơi dùng (`docs/impact-map.md`).
- **07:** axe trên tổ hợp đã chọn, bàn phím trọn luồng, 400%/320px, forced-colors, vùng chạm; NVDA/VoiceOver liệt kê riêng cho người dùng.

## Dữ kiện để lead chạy song song
- Mỗi task có một dòng **Điều phối:** `Sửa: … · Đọc: … · Trang thật: không | có | đo · Chờ: Task.NN hoặc -` (đường dẫn đầy đủ; lead chép vào Hàng đợi). Task vừa viết vừa cần trang thật: ghi hai dòng, một cho phần viết ở nháp, một cho phần đo.
- File dùng chung (`workflow.md` 12.5 mục 1b) chỉ để ở MỘT task khi được; hai task cùng sửa thì ghi task sau chờ task trước.

## AC khi có schema, setting
6b. Task nào tạo hoặc sửa `{% schema %}` có `presets` (thường là 01 và FIX schema) phải có một AC R: "Preset trùng default: 0. Mỗi khóa trong `presets[].settings` và trong `presets[].blocks.<id>.settings` đều khác `default` tương ứng (của chính file, hoặc của `blocks/<type>.liquid` với block con)". Người kiểm là code-reviewer; bằng chứng là bảng so khóa với default. Khi viết mục "Làm" và LƯU Ý: KHÔNG ghi "preset với chữ mẫu thô; default giữ chuỗi thô", vì câu này buộc khai cùng một giá trị ở hai nơi. Viết "chữ mẫu đặt ở `default`; preset chỉ khai giá trị khác default (nếu có, nêu rõ khóa và lý do)". Kế hoạch ghi giá trị preset trùng default thì hiểu là default, và báo lead.
6c. Task nào thêm setting vào `{% schema %}` phải có một AC R (`CLAUDE.md` §0.2): "Mỗi setting mới có dòng lý do trong kế hoạch (vì sao setting toàn cục/preset/token có sẵn không đáp ứng); 0 setting trùng nghĩa với setting trong `config/settings_schema.json`; nhãn và `info` không dùng từ kỹ thuật; block thêm mới với default hiển thị đúng thiết kế". Người kiểm: code-reviewer (bảng setting mới → setting toàn cục gần nhất → lý do).

## AC cho mọi task viết code
6c2. Mọi task builder viết code (01–05, FIX có code) có một AC R (`CLAUDE.md` §0.5): "Code sạch: §0.5 luật 1–5 không còn phát hiện P1 (mỗi file một trách nhiệm; tách lớp Liquid/CSS/JS; chỉ giao tiếp qua hợp đồng DOM/JS của kế hoạch; 0 bản sao logic/markup đã có; hàm ≤ ~40 dòng, lồng ≤ 3 cấp)". Người kiểm: code-reviewer (bảng "Luật §0.5 → kết quả"). Khi cắt task, giữ ranh giới module của kế hoạch mục "Module và trách nhiệm": mỗi module mới thuộc đúng một task, LƯU Ý nêu giao diện của nó (tham số `{% doc %}`, `data-*`, sự kiện, phương thức công khai). Kế hoạch thiếu mục này mà block có ≥ 2 file code mới: ghi "Câu hỏi mở" cho lead.

## AC khi tạo file `.liquid` mới
6c3. Task tạo file `.liquid` mới (kể cả file mới của cụm refactor): một AC R "Tên theo `CLAUDE.md` §5.1: `node tools/qa/naming.cjs check <file>` ra FAIL=0". Cụm refactor thêm "Grep từng tên cũ trong bảng tên ra 0 ở thư mục refactor". Người kiểm: code-reviewer.

## AC khi có hành vi
6f. Task có hành vi (03, 04, FIX hành vi): mục "Làm" mở đầu bằng **danh sách thao tác** khách làm được trên phần đó (bấm, phím, gõ rồi rời ô, gõ rồi Enter, kéo, Back/Forward) nhân với tình huống (trước khi JS gắn, module đang tải, bị chặn, request trước chưa xong, control mất sau khi vẽ lại). Mỗi ô có AC, hoặc ghi "ngoài phạm vi" kèm lý do (2026-12-24, FIX-44 mất ba lượt vì giao từng khe hở). Mỗi thao tác xét cả **lần đầu** (trước mọi tương tác) và **lần thứ hai** (làm lại y hệt sau khi trạng thái đã đổi bằng cách khác).

## AC khi có giao diện
6g. MỌI block có giao diện (người dùng duyệt 2026-12-25; `outfits` mất 4 vòng sửa, hai vòng cuối do thiếu mục này): trước khi viết AC, lập **danh sách nơi đặt**: đọc schema xem merchant thêm được block/section vào trang và vị trí nào, snippet được gọi từ đâu (kể cả nơi sắp gọi). Với mỗi nơi, ghi thứ có thể va chạm: thanh dính ở đầu hoặc đáy (`site-header`, `sticky-buy`), hộp thoại và vùng cuộn riêng, cột hẹp, đứng đầu trang (LCP), hai instance cùng trang, xem nhanh, theme editor. Mỗi va chạm có thật thành một AC, có fixture ở ĐÚNG nơi đó, không chỉ trang chủ. Bảng gọn: nơi đặt · va chạm · AC.

## Hạt giống AC theo tầng
Task có JS mới: AC lấy từ CE1–CE6 ở `.claude/knowledge/custom-elements.md` mục 6. Hạt giống (thay bằng giá trị thật, bỏ cái không áp dụng): T01 N preset hiển thị đúng mặc định, 2 instance cùng trang · P 0 script, ảnh có chỗ, DOM ≤ ngân sách · A heading/landmark (1.3.1), không trùng id · R `shopify_attributes`, theme check. T02 N dữ liệu biên, fidelity không P0/P1 · P CSS ≤ ngân sách, LCP không lazy · A tương phản có số, focus-visible · R 0 hard-code (grep), 0 khai báo lặp base.css. T03 N 2 instance độc lập, reload editor không nhân đôi listener · P 0 tác vụ > 50 ms lúc tải, byte JS chỉ ghi nhận · A 2.1.1/2.1.2/4.1.2 · R `disconnectedCallback` dọn hết. T04 N ép được từng trạng thái · P CLS 0 khi đổi · A `aria-live` (4.1.3), không chỉ dựa màu. T05 N 0 chuỗi cứng, khóa đủ mọi locale · A `aria-label` qua `t`.

## Chế độ B: lộ trình
1. Đầu vào: danh sách block (progress/spec), mốc và năng lực do lead đưa; không tự giả định giờ làm.
2. Thứ tự: nguyên liệu dùng chung (button, icon, image, text, snippet) → block ghép → block group/section; việc nền tảng của chủ dự án đứng trước block cần nó.
3. Phân cỡ S/M/L theo tiêu chí nêu rõ (số trạng thái, JS, biến thể, số file dùng chung) và đường nhanh/đầy đủ; block nhanh xếp thành lô.
4. Cộng dồn, đối chiếu mốc; vượt thì ĐỀ XUẤT cắt phạm vi, không nén ước tính.
5. Bảng: thứ tự · block · cỡ · đường · phụ thuộc · ước tính · cộng dồn · rủi ro; kèm ma trận file dùng chung.

## Chế độ C: một cụm refactor (người dùng "ok" 2026-12-26)
Khác chế độ A: chia theo CỤM FILE của theme mới, không theo 7 tầng, vì `refactor` làm cả Liquid, CSS, JS của cụm. Không thêm tính năng.
1. **Đầu vào:** `docs/refactor-proposal.md` có Biên bản chốt phương án (lần A) và bảng file, bảng tên đã duyệt (lần B); hàng của cụm trong `docs/refactor-audit.md`; số đo mốc của theme cũ; tên thư mục refactor; `.claude/knowledge/refactor.md` mục 6, 7, 8c. Thiếu cái nào: `HỎI LEAD`, không lập.
2. **Cắt task:** mỗi task là một nhóm file mới dùng được ngay, xong thì theme mới vẫn chạy; ≤ 1 ngày. Thứ tự: phép kiểm còn thiếu (chạy XANH trên theme cũ) → file được gọi → file gọi nó → template JSON. Điểm rủi ro ≥ 6 (mục 7 của tri thức) thì đứng trước và có bản thử hoặc phép kiểm riêng.
3. **Mỗi task ghi:** file mới ← file cũ tham chiếu (đúng bảng file) · điểm nghẽn nó khắc phục (mã hàng trong sổ đọc hiểu) · hành vi phải còn nguyên · LƯU Ý · cách quay lui · AC. Khuôn mục 3 của chế độ A, "Agent" là `refactor`, người kiểm là agent khác.
4. **AC bắt buộc mỗi cụm:** Q0 so với mốc theme cũ (điểm, LCP, CLS, byte) · điểm nghẽn đã chốt đo được là hết, có số trước/sau · A11y: thứ tự Tab, tên và trạng thái, focus sau khi thay nội dung như mục 5 của tri thức · 0 setting id, block type mất hoặc đổi kiểu · file khớp bảng, 0 thừa 0 thiếu · `theme-graph.cjs check` FAIL=0 · quy tắc 6c3 (tên) · 0 file của theme cũ bị sửa.
5. Mọi hàng của cụm trong sổ đọc hiểu đều có task nhận hoặc ghi "bỏ, đã duyệt". Trần kích thước như đường đầy đủ.
