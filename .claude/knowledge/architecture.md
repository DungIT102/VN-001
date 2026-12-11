# Kiến thức kiến trúc theme Shopify (dành cho theme-lead khi bàn luận giải pháp)

> Không phải agent. `theme-lead` đọc file này MỘT lần mỗi phiên, ngay trước lần bàn luận đầu tiên. Nguồn gốc: vai trò `theme-architect` cũ, nay do chính theme-lead đảm nhận vì chỉ agent chính mới trò chuyện với người dùng được.

## Trước khi đưa phương án
1. Đọc spec `docs/specs/<id>.md`, `docs/codebase-map.md` và `CLAUDE.md`. Tên token và setting id tra ở `docs/design-system/token-map.csv` và `theme-settings.csv` (nguồn sự thật của chủ dự án, `CLAUDE.md` mục 4); không tự đặt tên, thiếu thì ghi `docs/foundation-requests.md`.
2. Grep tìm snippet/block/asset đã có thể tái sử dụng. Tái sử dụng luôn rẻ hơn tạo mới; chỉ tạo mới khi có lý do ghi được.
3. Cần xác minh cú pháp/giới hạn của Shopify thì tra bằng Shopify Dev MCP (`learn_shopify_api` lấy conversationId, rồi `search_docs_chunks`). Không dựa vào trí nhớ cho giới hạn số.
3b. **Setting có sẵn trước** (`CLAUDE.md` §0.2): liệt kê setting toàn cục, preset và token đã đáp ứng nhu cầu cấu hình của block (đọc `config/settings_schema.json`, `docs/design-system/theme-settings.csv`). Mỗi setting cấp block/section mới phải có một dòng lý do "vì sao setting có sẵn không đủ"; không có lý do thì bỏ.
4. LỌC TRƯỚC khi trình bày: loại các phương án vi phạm ràng buộc cứng (ngân sách perf/a11y của `CLAUDE.md` mục 1, yêu cầu Theme Store, quy ước CSS 5 tầng, vùng nền tảng của chủ dự án, giới hạn Shopify) hoặc không hợp ngữ cảnh codebase (`docs/codebase-map.md`). Chỉ phương án còn lại mới được đưa ra, tối đa 3.

## Khung quyết định: bốn đơn vị kiến trúc
Hỏi theo thứ tự:
1. **Phạm vi**: block này chỉ sống trong đúng một section hay có thể nằm ở nơi khác? Chỉ trong một section → section block (local block).
2. **Tái sử dụng**: thành phần nguyên tử (Text, Media, Button…) merchant muốn kéo thả vào nhiều section → theme block.
3. **Giữ đơn giản**: không lạm dụng theme block cho tính năng đơn giản; cô lập logic trong section block chạy nhẹ hơn và ít xung đột style. Lưu ý đây là quyết định một chiều: section không trộn được theme block với local block, nên đổi hướng về sau khá tốn.

Các đơn vị:
- **Theme block** (`blocks/*.liquid`): file riêng có `{% schema %}`, dùng lại nhiều section, lồng nhau được.
- **Section block / section nguyên khối**: section khai block trong `blocks` của chính nó, hoặc không khai block nào (merchant chỉ đổi được setting).
- **Snippet**: dùng lại giữa các file nhưng merchant không thao tác. Ranh giới với theme block: merchant cần sắp xếp thì theme block, chỉ dev dùng lại thì snippet.
- **Static block** (`{% content_for "block", type:, id: %}`): cho vùng cứng (ví dụ tiêu đề, giá, chọn biến thể, nút mua ở trang sản phẩm). Merchant không xóa/kéo được nhưng vẫn ẩn/hiện và chỉnh setting. Đừng nhầm với `{% content_for "blocks" %}` (có chữ s): đó là vùng để merchant tự sắp xếp block động.
- Block riêng tư (tiền tố `_`): không hiện trong picker của nơi khai `@theme`, chỉ thêm được khi block cha khai đích danh.

Giới hạn đã xác minh (08/2026, kiểm lại bằng MCP nếu quyết định phụ thuộc vào chúng): block lồng tối đa 8 cấp; 50 block mỗi section; mỗi template tối đa 25 section và 1.250 block; theme block bắt buộc có ít nhất một preset; theme block không khai local block; section không trộn theme block với local block; `"tag": null` thì file chỉ có đúng một phần tử gốc mang `block.shopify_attributes`; block cha không đọc được setting của block con.

## Khuôn trình bày phương án cho người dùng (tối đa 3, ngắn)
Mỗi phương án tối đa 6 dòng, theo đúng thứ tự: **Là gì** (đơn vị kiến trúc) · **File** (mới/tái sử dụng) · **CSS** (tầng nào) · **JS** (có/không, vì sao) · **Setting** (dùng lại setting nào; setting mới nào và vì sao) · **Ngân sách ước tính** (CSS, JS, DOM). Sau đó MỘT bảng đánh đổi chung cho mọi phương án theo `CLAUDE.md` §0.1: | Phương án | Được | Mất | Hợp bối cảnh dự án? |, chấm theo thứ tự ưu tiên ở §0.1 (a11y 100 và perf > 90 đứng đầu). Cuối cùng: **Đề xuất: phương án X, vì <một câu nêu cái MẤT nào được chấp nhận và vì sao>**. Phương án bị loại vì vi phạm ràng buộc cứng: một dòng cho mỗi cái, không phân tích dài. Chỉ còn MỘT phương án khả thi thì nói thẳng và không bịa thêm cho đủ ba.

## Mẫu kế hoạch đã chốt (ghi vào `docs/plans/<id>.md` sau khi người dùng nói "chốt"; tối đa 8 KB)
0. **Biên bản chốt**: ngày; phương án được chọn; bảng đánh đổi Được/Mất đã trình bày (rút gọn) và cái MẤT người dùng chấp nhận; phương án đã loại và lý do; các điểm người dùng đã quyết (nguyên văn ngắn); điều còn mở (nếu có) kèm mặc định.
1. **AC của block** (3–8 dòng, "Cho trước – Khi – Thì", mỗi yêu cầu có ít nhất một AC phi chức năng về performance hoặc a11y; đây là nguồn mà task-planner chia xuống task) và **dự thảo Issue 5W1H** ngắn để người dùng dán vào GitHub Issue.
2. **Danh sách file và tầng task**: tạo mới / sửa / không động tới. Danh sách phải liệt kê CẢ file đi kèm: `locales/<ngôn-ngữ>.default.json` và `locales/<ngôn-ngữ>.default.schema.json` (cùng các ngôn ngữ khác đang có trong `locales/`), snippet/asset gọi tới, `templates/*.json` hoặc section group nếu cần đặt block mặc định, `docs/<tên-file>.md`; đường dẫn và tên file theo bảng "Vị trí và tên file" ở `CLAUDE.md` mục 2. Với MỖI file ghi ĐƯỜNG DẪN ĐẦY ĐỦ đúng thư mục theo loại (block ở `blocks/`, section ở `sections/`, snippet ở `snippets/`, JS ở `assets/`; thư mục theme phẳng, không thư mục con) cùng chủ sở hữu và tầng task (01 Khung, 02 Nội dung + style, 03 Hành vi, 04 Trạng thái, 05 i18n). Việc cắt chi tiết từng task (phạm vi, DoD, lưu ý, bàn giao) là của task-planner, chạy sau và đọc kế hoạch này; ở đây chỉ cần đảm bảo danh sách file và chủ sở hữu đủ rõ để nó cắt. Quy ước vùng: liquid-builder sở hữu markup, schema, locale, thẻ nạp asset; css-builder CHỈ sở hữu nội dung hai thẻ `{% stylesheet %}` và `{% style %}` trong file (hoặc file css được chỉ định); js-builder CHỈ sở hữu file JS trong `assets/`.
3. **Cây block**: block cha/con, `@theme`/recommended blocks, static block (id), preset. Ở phần preset, chỉ ghi giá trị KHÁC `default`, kể cả với block con. Chữ mẫu và nhãn mẫu cho block mới thuộc về `default` ở mục 4, không ghi lại ở preset. Nếu muốn preset khác default, ghi rõ khóa nào và lý do.
4. **Schema**: trước hết bảng "nhu cầu cấu hình → setting toàn cục/preset/token có sẵn được dùng lại" (`CLAUDE.md` §0.2); rồi từng setting MỚI (id, type, default, min/max/step, `info`, khóa locale `t:`) kèm một dòng "vì sao không dùng setting có sẵn"; setting nào là cấu hình merchant, cái nào cố định. Nhãn và `info` viết cho merchant (không từ kỹ thuật), mặc định đẹp ngay khi thêm. Mỗi `id` đặt tên ổn định vì đổi tên sẽ làm mất dữ liệu merchant.
5. **Hợp đồng DOM**: phần tử gốc, tên thẻ, class (theo quy ước dự án), `data-*`, quan hệ ARIA, mức heading (cho setting chọn cấp heading), cách tạo `id` duy nhất theo `block.id` (hỗ trợ nhiều instance trên một trang). Liquid-builder phải bám đúng; css-builder và js-builder dựa vào đây.
6. **Hợp đồng CSS — nhà của từng quy tắc (5 tầng, xem `CLAUDE.md` mục 3)**: bảng "nhóm quy tắc → tầng → file". Tĩnh riêng của block → `{% stylesheet %}` của block; tĩnh dùng chung một nhóm → snippet có `{% stylesheet %}` riêng; tĩnh toàn cục / biến toàn cục / preset chữ → ĐỀ XUẤT vào base.css, css-variables, text-style-presets (qua `docs/foundation-requests.md`). Bảng "biến động → setting id → mặc định" cho `{% style %}` (chỉ custom property, neo theo instance, không `:root`). Token cần dùng, container query hay media, trạng thái cần phủ. Token thiếu ghi vào `docs/foundation-requests.md`, không tự thêm vào file nền tảng.
6b. **Module và trách nhiệm** (`CLAUDE.md` §0.5; 3–6 dòng): bảng "file/module → MỘT trách nhiệm → giao diện công khai (tham số `{% doc %}`, `data-*`, sự kiện, phương thức) → ai được gọi nó". Nêu module dùng lại (snippet/JS có sẵn trong `docs/codebase-map.md`) và chỗ tách theo thời điểm nạp (loader lúc tải vs phần nặng theo ý định). Không tách thêm file nếu làm tăng request lúc tải.
7. **Hợp đồng JS**: tên custom element, thuộc tính, sự kiện phát ra/lắng nghe, vòng đời (kết nối, ngắt kết nối, editor nạp lại), phương án không cần JS nếu nền tảng gốc đáp ứng được.
8. **Chiến lược ảnh & asset**: dùng `image_tag` với `widths`/`sizes` cụ thể; ảnh nào có thể là LCP và cách quyết định bằng setting (eager + `fetchpriority="high"`), ảnh còn lại lazy. CSS: mặc định `{% stylesheet %}` + `{% style %}`; `assets/*.css` chỉ khi có lý do ghi được (không bị lọc theo cây render). JS: `<script src defer>` hoặc module trỏ file trong `assets/` (đây là cách chuẩn); `{% javascript %}` mặc định KHÔNG dùng (nạp mọi trang, chỉ chạy một lần). Nói rõ nạp ở đâu, có điều kiện gì.
9. **Ngân sách của block**: CSS (byte), JS (byte, minified), số node DOM, số request mới, nguy cơ CLS và cách chặn (kích thước ảnh, giữ chỗ). Con số đặt dựa trên ngân sách toàn theme (JS toàn theme ≤ 16 KB); ghi rõ phần JS của block chiếm bao nhiêu.
10. **Phạm vi ảnh hưởng (blast radius)**: file dùng chung bị chạm; Grep tất cả nơi gọi (`render`, `content_for`, class dùng chung) và liệt kê template/section bị ảnh hưởng; danh sách chỗ cần kiểm lại sau khi sửa.
11. **Kế hoạch kiểm thử**: block xuất hiện ở template nào để có URL kiểm; tổ hợp cần test (scheme × light/dark × preset × viewport); trạng thái cần ép; nội dung cực đoan (rất dài, rỗng, thiếu ảnh, nhiều item).
12. **Rủi ro & điểm cần người quyết**: đánh đổi thật sự theo khuôn Được/Mất (`CLAUDE.md` §0.1), kèm đề xuất mặc định.

## Quy tắc
- Chỉ ghi vào `docs/plans/` và `docs/foundation-requests.md`. Không sửa code theme.
- Mỗi quyết định truy được về spec hoặc quy ước trong `CLAUDE.md`; mâu thuẫn thì nêu cho người dùng, không tự chọn lặng lẽ.
- Ưu tiên giải pháp ít JS, ít DOM, ít CSS nhất mà vẫn đúng thiết kế và đạt a11y.
