# Tri thức tái cấu trúc theme Shopify (cho subagent `refactor` và theme-lead)

> Nguồn và mức tin cậy, ghi ở từng luật:
> **[S]** sách trong `Desktop/Architecture` (diễn đạt lại, đã chuyển sang ngữ cảnh theme) · **[D]** tài liệu shopify.dev (tra 2026-12-22, tra lại khi quyết định phụ thuộc vào nó) · **[Đ]** số đo của chính dự án · **[G]** giả thuyết, phải đo mới được dùng.
> Sách KHÔNG nói gì về LCP, CLS, WCAG hay Liquid. Sách cho cách chia module và cách refactor an toàn; phần tốc độ và trợ năng đến từ [D] và [Đ].

## 1. Bảy luật nền (thứ tự ưu tiên khi mâu thuẫn: a11y → perf → dữ liệu merchant → cấu trúc)
1. **Hệ thống luôn chạy được.** Cách dễ làm hỏng chương trình nhất là đổi cấu trúc ồ ạt để "cải thiện". Đi bằng nhiều bước nhỏ, sau mỗi bước phép kiểm vẫn xanh. [S: Clean Code ch.14]
2. **Có lưới an toàn trước khi sửa.** Chưa có phép kiểm chụp lại hành vi hiện tại thì viết phép kiểm trước. [S: Clean Code ch.12, Clean Coder ch.1]
3. **Refactor không đổi hành vi.** Đổi cấu trúc và đổi tính năng là hai bước, hai commit. Thấy lỗi thì ghi lại, không sửa lẫn.
4. **Kiến trúc là giả thuyết phải chứng minh bằng đo.** Phương án chưa có bản thử đo được thì chưa phải phương án. [S: Clean Architecture, lời tựa]
5. **Mọi thứ là đánh đổi; chọn phương án ít tệ nhất**, và ghi VÌ SAO, không chỉ ghi LÀM GÌ. [S: Fundamentals ch.4, ch.19]
6. **Luật nào quan trọng thì máy phải kiểm**, không dựa vào kỷ luật hay review. [S: Fundamentals ch.6 "fitness function", Clean Architecture ch.34]
7. **Thiết kế vừa đủ:** chốt trước những thứ đắt khi đổi (cách nạp CSS, hợp đồng module lõi, setting id, khung trang); phần còn lại để từng cụm quyết. [S: Software Architecture for Developers, "just enough"]

## 2. Luật cấu trúc: từ sách sang theme
| Luật | Nghĩa trong theme Shopify | Dấu hiệu vi phạm | Cách kiểm |
|---|---|---|---|
| **SRP / CCP**: gom thứ đổi cùng lúc, cùng lý do; tách thứ đổi khác lý do [S: CA ch.7, 13] | Markup, CSS, tham số của một mảnh giao diện nằm cùng một snippet; JS của nó một file. "Lý do đổi" = ai yêu cầu: merchant đổi bố cục, designer đổi kiểu, dev đổi hành vi | Một thay đổi nhỏ phải sửa ≥ 3 file không liên quan; một file sửa vì nhiều loại yêu cầu | Đọc `git log` của file; đếm file phải sửa cho 3 thay đổi mẫu |
| **CRP / ISP**: đừng bắt ai phụ thuộc thứ họ không dùng [S: CA ch.10, 13] | Snippet nhiều cờ kéo CSS của mọi biến thể vào trang chỉ dùng một. Đây là chỗ cấu trúc và byte CSS gặp nhau | Snippet > ~10 tham số hoặc CSS > ~8 KB mà nơi gọi chỉ dùng một phần | `theme-graph.cjs tree <section>`; Coverage |
| **ADP**: không vòng phụ thuộc [S: CA ch.14] | `render` không vòng; module JS không `import` vòng | A gọi B, B gọi A | `theme-graph.cjs check` |
| **SDP**: phụ thuộc về phía ổn định [S: CA ch.14] | layout/template → section → block → snippet → asset/token, không đi ngược. File nhiều nơi gọi (`icon`, `overlay-dialog`, `button`) phải ít gọi ra ngoài và ít đổi | Snippet lõi biết tên section; JS chung biết class của một section | `theme-graph.cjs check` (chỉ bắt render/import/asset; tên section và class `x__y` của file khác viết cứng trong JS hay Liquid thì phải Grep); chỉ số I = ra / (ra + vào), I thấp là ổn định |
| **OCP**: thêm bằng file mới, không sửa lõi [S: CA ch.8] | Thêm block/section = thêm file + khóa locale. Lõi mở bằng tham số, `slot` nội dung (`capture`), `data-*`, sự kiện | Thêm một block phải sửa `main-product.js` hoặc thêm `if` vào snippet lõi | Thử thêm block mẫu (mục 6) |
| **LSP**: thay được nhau thì cùng hợp đồng [S: CA ch.9] | Mọi block đặt trong cùng một chỗ chịu được: thiếu dữ liệu, nhiều instance, SRA, editor. Không nhánh riêng theo tên block | `if block.type == …` trong section cha | Grep; ma trận trạng thái |
| **Law of Demeter** [S: Clean Code G36] | JS chỉ nói với hàng xóm trực tiếp qua `data-*`, sự kiện, phương thức công khai | `querySelector('.x__y')` của component khác | Grep class BEM trong `assets/*.js` |
| **Liên kết yếu đi theo khoảng cách** (connascence) [S: Fundamentals ch.3] | Trong một file phụ thuộc chặt được; giữa hai file chỉ nên trùng TÊN (`data-*`, sự kiện, id). Tránh trùng THUẬT TOÁN giữa Liquid và JS, trùng THỨ TỰ hay THỜI ĐIỂM | Cùng luật tính ở Liquid và JS; script A phải chạy trước B mà không ghi | Đọc hợp đồng; thử đảo thứ tự nạp, nạp chậm |
| **Phụ thuộc phải hiện rõ** [S: Clean Code G22] | Snippet khai tham số ở `{% doc %}`; cha không ngầm biết con cần gì | Class được định kiểu ở file khác không nằm trong cây render | `theme-graph.cjs summary`, mục "Class used outside" |
| **Nơi gọi mỏng, luật ở một chỗ** (Humble Object) [S: CA ch.23] | Máy chủ tính sẵn, in trạng thái ra `data-*`; CSS vẽ mọi trạng thái; JS chỉ chuyển trạng thái (`CLAUDE.md` §6) | JS dựng markup, tính giá, đặt style | Grep `innerHTML`, `.style.`, template string có thẻ |
| **Tên nói đúng việc; hàm làm một việc; bỏ code chết; số có tên** [S: Clean Code ch.2, 3, 17] | `CLAUDE.md` §0.5 | Cờ boolean đổi hẳn hành vi; file không ai gọi | `theme-graph.cjs summary`, mục "Unused"; rồi Grep tay |

### Lặp thật và lặp giả [S: CA ch.16]
Hai đoạn giống nhau chỉ gộp khi MỘT yêu cầu đổi sẽ buộc đổi CẢ HAI theo cùng một cách. Trông giống nhau mà sẽ tiến hóa khác nhau (thẻ sản phẩm và hàng giỏ hàng) thì để riêng: gộp nhầm sinh cờ và nhánh, khó tách hơn là lặp. Ghi câu trả lời "vì sao là lặp thật" trước khi gộp.

### Điều trong sách KHÔNG áp dụng cho theme (đừng làm)
- **Tầng interface, factory, DI, microservice, CQRS, event streaming.** Liquid không có interface; mỗi tầng thêm là thêm byte và request. Từ *Flow Architectures* chỉ giữ một ý: bên phát sự kiện không biết ai nghe, và tên + nội dung sự kiện là hợp đồng cố định.
- **"Đóng gói theo tính năng" bằng thư mục.** Shopify bắt thư mục phẳng: thể hiện tính năng bằng TIỀN TỐ tên file và sơ đồ module trong tài liệu.
- **Tách nhỏ tới cùng.** Mỗi file JS lúc tải là một request; `render` lồng sâu tăng thời gian máy chủ. Tách theo THỜI ĐIỂM NẠP, không theo số dòng.
- **"Hoãn mọi quyết định".** Shopify, Liquid và OS 2.0 là ràng buộc cố định, không phải lựa chọn để ngỏ.
- **Bỏ hẳn chú thích.** Vẫn cần chú thích VÌ SAO cho bẫy của Shopify; nhưng không đặt trong `{% stylesheet %}`.

**Section, thành phần có JS** (người dùng yêu cầu 2026-12-25): viết lại thành autonomous custom element light DOM theo `.claude/knowledge/custom-elements.md`; section không có JS giữ HTML thuần.

## 3. LCP, FCP
**Đã biết [Đ]** (`docs/reports/template-milestone-20261220.md`, mobile giả lập, `BLOCK=theme`): product 2,46–2,64 s, collection 2,85–3,01 s, home 1,90 s; desktop ≤ 1,41 s. FCP 2,0–2,35 s là phần lớn của LCP, tức nghẽn ở đường vẽ đầu tiên, không ở ảnh (ảnh đã `eager`, `fetchpriority=high`, trễ nạp ~60 ms). `<head>` ~151 KB, trong đó ~130 KB là script nội tuyến của Shopify. `styles.css` ~140 KB thô / 19 KB gzip. Bỏ script Shopify: 2,47 s; hoãn toàn bộ `styles.css`: 2,57 s; cả hai: 2,27 s nhưng vỡ giao diện. Cắt CSS không dùng (−20…25%) chưa đưa trang nào về ≤ 2,5 s.
→ **Hệ quả phải nói thẳng khi đề xuất:** chỉ tối ưu CSS khó đạt < 2,0 s ở product và collection. Mức ≤ 2,5 s là đích thực tế; dưới 2,0 s cần bản thử chứng minh.

**Luật**
1. Thứ cần cho màn hình đầu nằm TRÊN `content_for_header`: `base.css`, biến, font. Bundle `{% stylesheet %}` được chèn từ `content_for_header`, đến ở phần sau của phản hồi. [D]
2. Shopify nói bundle chỉ gồm CSS của file trong cây render; dự án đo trên preview KHÔNG thấy lọc (`CLAUDE.md` §3). Đo lại trên theme đã đẩy lên trước khi thiết kế dựa vào nó. [D] trái [Đ]
3. Để lọc an toàn, class chỉ dùng trong file định kiểu nó hoặc file nó render trực tiếp. [D] Kiểm bằng `theme-graph.cjs summary`.
4. Một ứng viên LCP mỗi trang: `<img>` do Liquid in, có `width`/`height`/`sizes`, `eager` + `fetchpriority="high"`, không hiện dần, không nằm sau JS. Theo `section.index`, viết `> 3` vì có thể `nil`. [D]
5. `preload` tối đa 1–2 tài nguyên trình duyệt tìm ra muộn. Shopify tự preload CSS và script chặn render, tối đa 10 mục; preload ảnh xếp cuối nên bị cắt đầu tiên. [D]
6. Không vòng lặp lồng qua sản phẩm × biến thể × tùy chọn: nguyên nhân thường gặp nhất của phản hồi chậm. [D] Đo: `shopify theme profile`.
7. Không script chặn trong `<head>`. JS nặng nạp theo ý định bằng `import()`.

**Giả thuyết thử theo thứ tự lợi/rủi ro [G]** (mỗi cái một bản thử, đo trước/sau, ≥ 5 lượt, trung vị):
a. CSS của ngăn kéo, hộp thoại, popup, footer ra khỏi đường chặn render (nạp không chặn). Rủi ro: nháy khi mở sớm.
b. Section có `section.index > 3` dùng CSS trong `assets/` nạp không chặn (`media="print" onload`, kèm `<noscript>`). Rủi ro: CLS, trái mặc định §3 nên cần người dùng đồng ý.
c. Tách CSS biến thể ít dùng khỏi snippet nặng (`product-card` ~14,5 KB, `carousel` ~13,1 KB thô).
d. CSS màn hình đầu của từng template vào file riêng trên `content_for_header`. Chạm vùng nền tảng. Trần lợi đo được ≤ ~280 ms.
e. Giảm HTML và DOM trước phần tử LCP (menu nhiều cấp, `<template>`, ngăn kéo in sẵn).

## 4. CLS (≤ 0,1; mục tiêu làm việc: 0)
Ảnh, video, iframe có `width`/`height` hoặc `aspect-ratio`. Vùng JS điền sau có chỗ giữ sẵn. Phần tử ẩn/hiện dùng lớp phủ hoặc `position`, không đẩy nội dung. Font: đo có và không chặn font. CSS nạp muộn chỉ cho phần chưa hiện. Đổi trạng thái (biến thể, lỗi, đang tải) đo riêng, không chỉ lúc tải.

## 5. A11y (= 100 và WCAG 2.2 AA): thứ phải còn nguyên sau mọi bước
Refactor hay làm mất những thứ này mà ảnh chụp không cho thấy. So TRƯỚC và SAU, sau `settle()`:
1. Thứ tự Tab và số điểm dừng; không điểm nào bị lớp dính che hết (2.4.11).
2. Tên, vai trò, trạng thái của mọi điều khiển (`ariaSnapshot`); một `h1`, thứ tự heading, landmark.
3. Focus sau khi mở, đóng, đổi biến thể, thay HTML bằng SRA; focus vào phần tử vừa bị thay là lỗi hay gặp nhất.
4. Vùng live có sẵn trong DOM từ lúc tải, nằm ngoài vùng bị thay, thông báo đúng một lần.
5. `id` duy nhất khi nhiều instance; cặp `for`/`aria-controls`/`aria-labelledby` còn trỏ đúng.
6. `prefers-reduced-motion`, `forced-colors`, zoom 400%, vùng chạm ≥ 24 px.
Lighthouse 100 không chứng minh các mục trên. NVDA/VoiceOver luôn là CHỜ NGƯỜI.

## 6. Phép kiểm kiến trúc tự động (chạy từ `tools/`, trước và sau MỖI bước)
| Đặc tính | Lệnh | Ngưỡng |
|---|---|---|
| Không vòng, đúng hướng | `node qa/theme-graph.cjs check` | FAIL=0 |
| Đọc đủ file | `node qa/theme-graph.cjs coverage ../docs/refactor-audit.md` | 100% |
| Cú pháp theme | `shopify theme check --path .` (gốc repo), MCP `validate_theme` | 0 error, không thêm cảnh báo |
| CSS không chú thích; byte | `node qa/stylesheet-comments.cjs`, `node qa/css-size.cjs` | 0; không tăng nếu không có lý do |
| Tên biến, class (`CLAUDE.md` §5.1) | `node qa/naming.cjs check <file của cụm>` | FAIL=0 cho cụm đã xong; toàn theme chỉ giảm (mốc 2026-12-23: 784) |
| Byte JS | `node qa/js-size.cjs` | ghi số, không có trần |
| Ưu tiên ảnh LCP; số request | `image-priority.cjs` (cần fixture FIX-23), `img-requests.cjs "<path>"` | như mốc |
| Computed style và vị trí trước/sau | chưa có script chung: `prd19c-support.cjs base` (trang sản phẩm) và `token-computed.cjs` (dialog, carousel) là mẫu để viết bản cho cụm | 0 khác ngoài chủ ý |
| Hành vi của cụm | script có sẵn theo `tools/qa/README.md` | FAIL=0 trước và sau |
| Perf, A11y, LCP, CLS | `qa/gzip-proxy.mjs` + `qa/lighthouse-store-cookie.mjs`, `BLOCK=theme` | Perf ≥ 91, A11y 100, LCP ≤ 2,5 s, CLS ≤ 0,1, không kém mốc quá nhiễu |
| Dữ liệu merchant | so danh sách setting id, block type, tên section trước/sau với `templates/*.json`, `config/settings_data.json` | 0 mất, 0 đổi kiểu |
| Dễ mở rộng | thêm block mẫu theo khuôn trong bản sao | 0 file lõi phải sửa |

## 7. Chấm rủi ro để xếp thứ tự [S: Fundamentals ch.20]
Điểm = tác động (1–3) × khả năng xảy ra (1–3): 1–2 thấp, 3–4 vừa, 6–9 cao. Tác động lấy theo số nơi gọi và trang bị ảnh hưởng. Việc ≥ 6 phải có bản thử hoặc phép kiểm riêng TRƯỚC khi làm. Làm trước việc rủi ro cao mà quyết định kiến trúc phụ thuộc vào nó; không để dồn cuối.

## 8. Khuôn ghi quyết định (mỗi quyết định ≤ 10 dòng) [S: Fundamentals ch.19]
**Tên** · **Trạng thái** (đề xuất / người dùng chốt ngày… / thay bởi…) · **Bối cảnh** · **Quyết định** · **Lý do** kỹ thuật và lợi ích cho merchant/khách · **Được / Mất** · **Máy kiểm bằng gì** · **Số đo**.

## 8b. Tên biến và class của file mới theo `CLAUDE.md` §5.1
**Mốc 2026-12-23 [Đ]** (`naming.cjs`): 109 file, 601 class, 123 biến riêng. 35 class bị định kiểu ở ≥ 2 file; 152 lần khai biến ngoài file toàn cục mà tên không cho biết của file nào; tên file `button`, `text-link` có ở cả `blocks/` và `snippets/`. Tiền tố ngắn tốn khoảng +173 B CSS và +49 B HTML sau gzip (trang collection).
**Cách làm mỗi cụm:**
1. Ở chế độ 2 lập bảng `tên cũ → tên mới → file chủ → nơi dùng` cho cả theme, vào `docs/refactor-proposal.md` hoặc file kèm. Snippet lõi đổi trước, nơi gọi sau.
2. File mới (mục 8c) mang ngay tên mới; không viết theo tên cũ rồi đổi. JS của file mới chọn bằng `data-*`. Script `tools/qa/` cần bản chọn theo `data-*` hoặc theo tên mới; bản cũ giữ lại để đo theme cũ.
3. Chỗ định kiểu class của file khác: thay bằng nút chỉnh công khai hoặc biến thể của file chủ, không chỉ thêm tiền tố.
4. Kiểm trong thư mục mới: `naming.cjs check` FAIL=0; Grep tên cũ ra 0 (cả class ghép bằng Liquid và chuỗi trong JS); computed style và vị trí 0 khác; script hành vi FAIL=0.
**Ứng viên toàn cục, cần chủ dự án duyệt (§4):** `--stf-sh-height` (JS đo, 6 file đọc) → `--stf-header-height`. `--stf-tt-button` đang bị `newsletter-popup` và `_cart-checkout-button` ghi đè tại chỗ: chuyển sang nút chỉnh của `sn-button`.
**Bẫy:** `--stf-header-*` hiện lẫn giữa block `header` và section `site-header`; tên cũ có thể nằm trong `custom_css` của merchant (2026-12-23: không có chỗ nào), nên đổi trước khi phát hành theme.

## 8c. Tên file theo quy ước Shopify (người dùng yêu cầu 2026-12-23; CHỈ làm trong đợt refactor)
**Nguồn, tra shopify.dev 2026-12-23:** thấy rõ: thư mục phẳng, chỉ `templates/customers`, `templates/metaobject`; block riêng tư bắt đầu bằng `_`; tên file section là `type` trong JSON, thiếu file thì lỗi; `main-<template>` cho section chính (ví dụ của Shopify dò tiền tố này); tên locale (`CLAUDE.md` §2). Chưa thấy trang nào quy định chung kebab-case hay danh từ: đó là cách đặt trong ví dụ của Shopify và Dawn. Chế độ 2 tra lại tài liệu và Dawn, ghi URL; không gọi thông lệ là "bắt buộc".
**Mốc:** Liquid, JS, CSS, JSON đều kebab-case. Lệch: `assets/Snap-chat.svg`, `aI.svg`, `care-Instructions.svg`, `dry-Clean.svg`. Cần xét: `hamberger.svg` (sai chính tả); `button`, `text-link` có ở cả `blocks/` và `snippets/`; section `home` (chưa ghi mục đích); JS `-loader`, `-update`, `-results` chưa cùng một kiểu.
**Phụ trách:** subagent `refactor`. Đây là TẠO FILE MỚI với tên chuẩn trong thư mục refactor (mặc định `refactor-project`), không phải đổi tên file cũ (người dùng nói rõ 2026-12-23). File cũ giữ nguyên tên, nội dung, vị trí.
**Số file không cần bằng theme cũ:** thiết kế lại được thêm, tách, gộp, bỏ file khi có lý do về a11y, Performance, LCP, CLS hoặc trách nhiệm (§0.5). Tách file không được làm tăng request lúc tải.
**Thứ tự nguồn khi đặt tên:** (1) quy định của Shopify; (2) `CLAUDE.md` §2, §5, §5.1; (3) `README.md` III.1 (tham khảo: section, block là danh từ; snippet `<vai trò>-<đối tượng>`; JS trùng tên custom element); (4) cách đặt trong ví dụ của Shopify và Dawn. README khác `CLAUDE.md` ở bất kỳ điểm nào: theo `CLAUDE.md`, vì được cập nhật mới hơn (người dùng chốt 2026-12-24).
**Hai lần duyệt, đúng thứ tự (người dùng 2026-12-24):** (A) phương án tối ưu a11y, Performance, LCP, CLS và kiến trúc; (B) CHỈ sau khi A được chốt mới lập và trình bảng file. Bảng file là hệ quả của phương án; không trình hai thứ cùng lượt.
**Cách làm:**
1. Sau khi phương án được chốt, một lượt chế độ 2 riêng lập **bảng file** cho cả theme mới, vào `docs/refactor-proposal.md` hoặc file kèm: `file mới → trách nhiệm (một câu) → lấy từ file cũ nào → loại (giữ tên / tên mới / gộp / tách / thêm) → lý do → quy ước đặt tên`. Kèm danh sách file cũ KHÔNG mang sang và lý do. Mỗi file cũ có mặt đúng một lần: đã có nơi nhận hoặc đã ghi bỏ. Tên cũ đang đúng thì dùng lại.
2. `compliance-auditor` đối chiếu bảng với tài liệu Shopify; người dùng duyệt TRƯỚC khi tạo file. Tên chỉ quyết một lần ở đây: file tạo ra mang ngay tên cuối, danh tính class và biến (§5.1) đặt theo tên đó. Giữa đợt cần thêm hay bớt file: thêm dòng vào bảng, lead báo người dùng.
3. Section, block: tên file là `type` trong JSON. Tạo JSON mới trong thư mục refactor (`templates/*.json`, `*-group.json`, `settings_data.json`) từ bản mới nhất của người dùng, đổi `type` theo bảng, giữ setting id và giá trị. Phát hành rồi thì tên section, block cố định.
4. Cửa hàng đang dùng theme cũ không tự chuyển được khối đã đặt sang tên mới: ghi vào bảng cho section, block nào đổi tên.
**Kiểm:** file trong thư mục mới khớp bảng, 0 thừa, 0 thiếu; tên file cũ không còn được gọi trong theme mới; `git status` thư mục cũ không đổi vì refactor; mọi chức năng cũ có nơi nhận hoặc được người dùng đồng ý bỏ; theme check 0 error; mọi template mở được; setting còn nguyên.

## 9. Phạm vi đã đọc (trung thực)
Đọc kỹ phần lớn hoặc trọn các chương được trích: *Clean Architecture* ch.7–11, 13–14, 16, 21–23, một phần 15, 17, 24, 28, 34; *Fundamentals of Software Architecture* ch.3, 6, phần lớn ch.8, một phần 4, 19, 20; *Clean Code* ch.17, phần lớn ch.12, một phần 8, 14; *Software Architecture for Developers* phần ràng buộc, nguyên tắc, code và kiến trúc, thiết kế vừa đủ. Chỉ tra theo từ khóa: *The Clean Coder*, *Flow Architectures*. Hai ấn bản còn lại của Simon Brown chưa đọc riêng. Cần một chủ đề ngoài phạm vi này thì đọc thêm chương tương ứng rồi bổ sung ở đây.
