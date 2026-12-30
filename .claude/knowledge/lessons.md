# Bài học từ lỗi đã gặp (người dùng yêu cầu 2026-12-23)

> Dùng cho: (1) subagent đọc ĐÚNG các bài khớp dấu hiệu của file đang làm (mục 0b); (2) đợt refactor rà lại TOÀN theme theo cột "Cách rà"; (3) lead quyết định nâng cấp subagent.
> Chỉ ghi lỗi đã xảy ra thật, có nguồn. Lỗi quy trình và công cụ đo lặp lại: bảng "Lỗi lặp" ở `docs/progress.md` và `CLAUDE.md` §13, không chép sang đây. Việc còn phải sửa: `docs/refactor-backlog.md`.

## 0. Cách dùng
| Phần | Ai có thể được giao |
|---|---|
| J (JavaScript) | js-builder, functional-qa, code-reviewer |
| L (Liquid, HTML, schema) | liquid-builder, code-reviewer |
| C (CSS) | css-builder, code-reviewer |
| A (trợ năng) | a11y-auditor, js-builder, liquid-builder |
| H (hiệu năng) | perf-auditor, js-builder, liquid-builder |
| K (kiểm thử) và quy trình 0c | mọi agent kiểm thử, task-planner, lead |
| Tất cả | `refactor` (chế độ 1, 2 và trước mỗi cụm ở chế độ 4) |

**Phân loại lỗi trước khi ghi (người dùng chốt 2026-12-23; lead quyết, trong lượt đóng lỗi):**
| Loại lỗi | Làm gì |
|---|---|
| Lẻ, khó lặp lại (gõ nhầm, sai một giá trị) | Chỉ sửa, không ghi |
| Có thể lặp lại, máy bắt được | Thêm ca vào `tools/qa/` + một dòng bài học ghi lý do |
| Có thể lặp lại, máy không bắt được | Bài học + dòng dấu hiệu ở mục 0b, giao đúng subagent khi khớp |
| Cùng một kiểu sót từ 2 lần | Lúc này mới sửa file subagent (agent gây lỗi, agent đáng lẽ phải bắt) |

Phân vân thì hỏi: "refactor viết lại đoạn này, người không biết chuyện có làm hỏng lại không?" Có thì ghi. Xếp nhầm thành lỗi lẻ mà lặp lại thì ghi ở lần sau. Mỗi bài một dòng đủ: chuyện gì, vì sao lọt, luật, cách rà. Trùng bài cũ thì sửa dòng cũ và tăng số lần. Trần 25 KB: quá thì gộp bài cùng luật.
**Trạng thái rà:** `ĐÃ RÀ <ngày>` = đã quét toàn theme; `CHƯA RÀ` = mới sửa chỗ gặp lỗi, đợt refactor phải quét.

## 0b. Dấu hiệu: bài nào áp dụng cho file nào (người dùng chốt 2026-12-23)
Lọc theo dấu hiệu trong CODE, không theo tên chức năng: cùng một nguyên nhân thường nằm ở nhiều chức năng (J1 lộ ở giỏ và tìm kiếm nhưng dính cả xem nhanh). `node tools/qa/lessons-check.cjs for <file…>` đọc khối dưới và in các bài khớp; lead chép vào phần giao việc. Không file nào khớp thì không phải đọc sổ. Rà đủ mọi bài chỉ ở đợt refactor.
Mỗi dòng: `ID ; mẫu file ; biểu thức chính quy (JS, cờ i)`. Bài mới phải có dòng ở đây. Nghi ngờ thì khai rộng.

```triggers
J1 ; assets/*.js ; \bimport\(
J2 ; assets/*.js ; \bcatch\b
J3 ; assets/*.js ; ^(const|let|class)\s
J4 ; assets/*.js ; cart/|data-key|line.?key
J5 ; assets/*.js ; \bimport\(
J6 ; assets/*.js ; \.open\(|showModal\(|cart:refresh
J7 ; assets/*.js ; submitter|addEventListener\('submit'
J8 ; assets/*.js ; location\.(reload|assign|replace)|\.submit\(
J9 ; assets/*.js ; disconnectedCallback
J10 ; assets/{main-product,quick-view,cart-drawer-update,cart-page}.js ; replaceWith|replaceChildren
J11 ; assets/*.js ; shopify:block:
L1 ; {sections,blocks,snippets,layout}/*.liquid ; \{%-?\s*(if|unless)[^%]*%\}\s*[a-z-]+=
L2 ; {sections,blocks,snippets}/*.liquid ; (append|prepend):\s*['"][?&]
L3 ; {sections,blocks}/*.liquid ; "presets"
L4 ; {sections,blocks,snippets,layout}/*.liquid ; \|\s*t\b[^}\n]*\|\s*escape
L5 ; {sections,blocks,snippets}/*.liquid ; metafield|richtext|\.properties|cart\.note|\.terms|page\.content|\.description
L6 ; {sections,blocks}/*.liquid ; "type":\s*"range"
L7 ; {sections,blocks,snippets}/*.liquid ; section\.blocks
C1 ; {sections,blocks,snippets}/*.liquid ; \{%-?\s*stylesheet
C2 ; {sections,blocks,snippets}/*.liquid ; \{%-?\s*stylesheet
C3 ; {sections,blocks,snippets}/*.liquid ; (max|min)-content|white-space:\s*nowrap
C4 ; {sections,blocks,snippets}/*.liquid ; <input|<textarea|<select
C5 ; assets/*.js ; replaceChildren|replaceWith|innerHTML|\.remove\(\)|\.hidden\b
C6 ; {sections,blocks,snippets}/*.liquid ; position-try|position-area|anchor-name
C7 ; {sections,blocks,snippets}/*.liquid ; swatch
C8 ; {sections,blocks,snippets}/*.liquid ; opacity
C9 ; {sections,blocks,snippets}/*.liquid ; aspect-ratio
C10 ; {sections,blocks,snippets}/*.liquid ; display: grid
C11 ; {sections,blocks,snippets}/*.liquid ; object-fit: cover
C13 ; {sections,blocks,snippets}/*.liquid ; position: sticky|svh -
C14 ; {sections,blocks,snippets}/*.liquid ; \| money|overflow: hidden
C15 ; {sections,snippets}/*.liquid ; overlay-dialog__body|max-height
C16 ; {assets,snippets,blocks}/* ; \.hidden = false|hidden$
C12 ; {sections,blocks,snippets}/*.liquid ; <video
C17 ; {sections,blocks,snippets}/*.liquid ; transition:[^;]*\s\d{4,}m?s
C18 ; {sections,blocks,snippets}/*.liquid ; overflow(-x)?: *(auto|scroll)|\bsafe (center|end)
A1 ; {assets/*.js,{sections,blocks,snippets}/*.liquid} ; aria-live|role="status"|cart/|showModal\(
A2 ; {assets/*.js,{sections,blocks,snippets}/*.liquid} ; iframe|video_tag|scroll-snap|product-model
A3 ; {sections,blocks,snippets}/*.liquid ; video_tag|media_tag
A4 ; assets/*.js ; \.focus\(|replaceChildren\(|replaceWith\(
A5 ; assets/*.js ; replaceChildren\(|replaceWith\(|setTimeout[^;]*textContent
A6 ; {snippets,sections}/*.liquid ; <dialog|overlay-dialog|cart-sheet
A7 ; {sections,blocks,snippets}/*.liquid ; alt: 
A8 ; {sections,blocks,snippets}/*.liquid ; focus-visible [^{]*__[a-z-]*(icon|disc)
A9 ; assets/*.js ; Arrow(Left|Right|Up|Down)|startsWith\('Arrow
H1 ; assets/*.js ; showModal\(|\.close\(
H2 ; {sections,blocks,snippets}/*.liquid ; image_tag|fetchpriority
H3 ; {sections,blocks,snippets}/*.liquid ; \bsizes\b
H4 ; assets/*.js ; \bfetch\(
H5 ; assets/*.js ; prefetch|preload|IntersectionObserver
H5 ; {sections,blocks,snippets}/*.liquid ; preload=|preload:|<video
K1 ; assets/*.js ; \bimport\(
K2 ; {sections,blocks,snippets}/*.liquid ; product\.variants|cart\.items|collection\.products|section\.blocks|product\.url
K3 ; tools/qa/*.{cjs,mjs} ; \.route\(
K6 ; tools/qa/*.{cjs,mjs} ; lighthouse|process\.exit\(0\)|performance\.now
K5 ; tools/qa/*.cjs ; tabIndex|waitUntil: .load|setTimeout
```
K4 dành cho lead khi chẩn đoán, không gắn file.

## 0c. Quy trình cho agent kiểm thử (người dùng yêu cầu 2026-12-23)
Bài học và test kiểm tra lẫn nhau: bài học chỉ ra ca thử còn thiếu, test giữ cho lỗi cũ không quay lại.
1. **Bài học thành ca thử.** Mỗi ID được giao có một dòng trong báo cáo: `<ID> · ca đã chạy (lệnh) · ĐẠT / KHÔNG ĐẠT / CHƯA KIỂM`. Chỉ chạy bài được giao, không chạy cả sổ.
2. **Test phải từng thấy lỗi.** Ca viết mới phải FAIL trên code lỗi (bản cũ bằng `git show`, hoặc bản sao đã bỏ dòng sửa trong scratchpad) rồi mới tính PASS. Không dựng được thì ghi "chưa chứng minh bắt được lỗi".
3. **Chống PASS giả.** Ca nào chặn request, giả lập môi trường hay lọc phần tử thì phải in số lần khớp; bằng 0 là CHƯA KIỂM.
4. **Gặp lỗi mới, trả lời "vì sao test cũ không bắt được?"** theo một trong bốn loại: môi trường (editor, tên miền, trình duyệt, thiết bị) · dữ liệu (quá sạch, quá ít) · trạng thái (chỉ thử lúc tải, một instance) · công cụ (axe, theme check không thấy).
5. **Nộp mục "Đề xuất bài học":** chuyện gì · vì sao lọt (loại ở điểm 4) · luật · cách rà · dòng dấu hiệu cho mục 0b · ca thử nên thêm vào `tools/qa/`. Không có lỗi mới thì ghi "không có", không bịa. Lead ghi sổ; agent kiểm không tự sửa file này.
6. **Nói rõ điểm mù:** liệt kê môi trường, dữ liệu, trạng thái CHƯA thử. Test xanh chỉ có nghĩa trong phạm vi đã thử.

## J. JavaScript
| ID | Chuyện gì (nguồn) | Vì sao lọt | Luật | Cách rà · trạng thái |
|---|---|---|---|---|
| J1 | Trong theme editor, giỏ không đổi được số lượng, tìm kiếm không ra kết quả (FIX-42). Editor nạp JS từ `cdn.shopify.com`; script thường khác tên miền gọi `import('//…')` thì không phân giải được URL | Mọi phép đo chạy ngoài editor | Script thường: `import(new URL(src, location.href))`. File `type="module"` không cần | `cross-origin-import.cjs cross`; `lessons-check.cjs scan` · ĐÃ RÀ 2026-12-23 |
| J2 | Lỗi J1 im lặng nhiều tuần vì `.catch(() => null)` nuốt hết | Không ai thấy dấu hiệu trong console | Bắt lỗi phải có đường lui nhìn thấy được, hoặc chú thích cạnh `catch` nói rõ vì sao bỏ qua là an toàn. Người kiểm thử nhánh hỏng: chặn file nạp lười rồi thao tác | Grep `catch(() =>` trong `assets/` (24 dòng, 2026-12-23) · CHƯA RÀ |
| J3 | Trang có hai header: `SyntaxError: … already been declared` (FIX-29) | Chỉ thử một instance | Không khai `const`, `let`, `class` ở cấp cao nhất của script thường; đặt trong `if (!customElements.get(…))` | `script-redeclare.cjs` · ĐÃ RÀ 2026-12-17 |
| J4 | Bấm +/− nhanh thì mất thao tác: giảm giá tự động làm khóa dòng giỏ đổi sau mỗi lần ghi (PRD-20b) | Chỉ thử giỏ không giảm giá | Không coi định danh do máy chủ cấp là cố định; lấy lại từ phản hồi. Thử giỏ có giảm giá tự động | `cart-line-key.cjs` · ĐÃ RÀ giỏ hàng |
| J5 | Cú bấm đầu tiên bị mất khi module nạp lười chưa sẵn (PRD-17c) | Người kiểm chờ trang yên rồi mới bấm | Loader giữ và phát lại thao tác đầu tiên; AC phải có ca "bấm ngay" cho MỌI thao tác làm được trước khi module gắn (phím, bấm, đổi giá trị), không chỉ thao tác vừa sửa | Xem từng loader: có giữ thao tác không · ĐÃ RÀ ô số lượng ngăn giỏ (FIX-43, 44); còn hở: backlog 12-23 · nơi khác CHƯA RÀ. Đồng bộ hay reset lúc load, pageshow cũng xóa được thao tác làm trước khi loader gắn (PRD-22: thay `form.reset()` bằng `autocomplete="off"`; thử sau tải lại, Back, BFCache). Bên PHÁT sự kiện phải xét bên nghe ở file `defer` khác chưa chạy hoặc hỏng (FIX-45) |
| J6 | Ngăn giỏ mở ra với nội dung cũ vì mở trước khi làm mới xong (PRD-08) | Mạng nhanh nên khó thấy | Chờ làm mới xong rồi mới mở và thông báo; thử với mạng chậm | Đọc các chỗ gọi `open()` sau `fetch` · CHƯA RÀ |
| J7 | Enter ở ô số lượng trong ngăn giỏ gửi thẳng tới thanh toán khi JS chưa nạp xong (FIX-43) | Trình duyệt gửi ngầm form bằng nút submit mặc định, nên `event.submitter` là nút Checkout; kiểm bằng `submitter` không phân biệt được, và chỉ thử khi module đã nạp | Form có nhiều ô và một nút submit mang hành động lớn: chặn Enter ở `keydown` ngay trong loader. Thử với module bị giữ và bị chặn | Tìm form có ô nhập mà nút submit mặc định không phải việc khách muốn khi nhấn Enter; ca mẫu: `cart-apps.cjs enter` · CHƯA RÀ |
| J8 | Tick lọc rồi bấm ngay vào sản phẩm: khách bị kéo về collection (PRD-22, trang thật, WebKit và Firefox) | Chromium chỉ hủy `fetch` khi trang mới đã về; Safari và Firefox hủy ngay khi điều hướng bắt đầu, `catch` tưởng là lỗi mạng và gọi `location.replace` đè cú bấm. Ca chặn request không bấm link lúc request đang chạy | Đường lui tự điều hướng (`location.*`, `form.submit()`) đặt sau `catch` phải tính trường hợp khách đang rời trang. Dọn ở `pagehide`/`pageshow` không dựa vào danh sách "đang gửi": Safari, Firefox hủy request TRƯỚC `pagehide`, danh sách đã rỗng (PRD-25); hủy cả việc đang hoãn | Thử hủy trước và sau `pagehide`; `leave-while-loading.cjs` trên Firefox, WebKit; Grep `location\.(reload\|assign\|replace)` sau `await` · ĐÃ RÀ collection; còn hở `cart-page.js` (backlog 12-24) · nơi khác CHƯA RÀ |
| J9 | Editor dời section đúng lúc tab đang tải: request bị hủy, tab B được chọn nhưng thẻ của A hiện mãi (PRD-24, code-reviewer thấy trước khi commit) | `disconnectedCallback` hủy việc đang dở, `connectedCallback` chỉ gắn lại listener; ca dời phần tử chỉ thử lúc trang đã yên | Thành phần có request: gắn lại thì đọc trạng thái từ DOM và chạy lại việc dở | Trễ request, thao tác, dời phần tử (`parent.append(root)`), so trạng thái với nội dung đang hiện; mẫu `collection-tabs.cjs reattach` · CHƯA RÀ |
| J10 | Khách chọn gói định kỳ, đổi cỡ, giỏ nhận mua một lần (FIX-50, app Shopify Subscriptions). Kèm: DOMParser biến noscript thành phần tử thật, form gửi hai ô id; script gộp bằng Set che lỗi | Đổi biến thể thay cả thẻ form nên mất listener và ô ẩn của app; mọi cổng chỉ thử trang không có app | Không thay phần tử mà app gắn vào (form mua, dòng giỏ): giữ phần tử, thay nội dung, giữ ô ẩn lạ, bắn change trên ô id. Vùng mua nên có form và ô id ở mọi trạng thái | product-app-selling-plan.cjs; Grep replaceWith và replaceChildren trong assets/ rồi xem có form bên trong · ĐÃ RÀ trang sản phẩm; CHƯA RÀ quick view, ngăn giỏ, trang giỏ khi có app thật |
| J11 | Chọn slide trong theme editor, khung xem trước đứng yên (FIX-52) | Theme block được Shopify bọc trong div.shopify-block và sự kiện shopify:block:* bắn vào thẻ bọc; ca giả lập bắn vào chính slide nên đạt giả (họ K3) | Tìm phần tử theo sự kiện editor phải xét cả hai chiều: phần tử chứa target, hoặc target chứa phần tử; ca thử bắn vào thẻ mang id shopify-block-… lấy từ HTML thật | Grep shopify:block trong assets/, so với markup thật có thẻ bọc hay không; carousel-editor-select.cjs · ĐÃ RÀ 2026-12-24 (collection-tabs dùng tag null nên không bị) |

## L. Liquid, HTML, schema
| ID | Chuyện gì (nguồn) | Vì sao lọt | Luật | Cách rà · trạng thái |
|---|---|---|---|---|
| L1 | Thuộc tính HTML dính nhau (`class="…"type="…"`) do `{%-` xóa khoảng trắng (FIX-10) | Trình duyệt tự sửa nên không thấy | Thuộc tính in theo điều kiện: dấu cách nằm TRONG nhánh | Tìm `"[a-z-]+=` ngay sau dấu nháy đóng trong HTML máy chủ in · CHƯA RÀ |
| L2 | Link biến thể sai vì ghép `?variant=` vào URL đã có `?` (FIX-20) | Chỉ thử URL sạch | Ghép tham số: chọn `?` hoặc `&` theo URL sẵn có | Grep `append: '?` · ĐÃ RÀ 2026-12-23 (còn một chỗ, URL gốc không có `?`) |
| L3 | Preset khai lại đúng giá trị `default` (FIX-04, 05) | Kế hoạch ra lệnh khai hai lần | Preset chỉ ghi giá trị khác `default` | `preset-dupes.cjs` · máy kiểm |
| L4 | Chữ hiện `&amp;amp;` do `t` rồi `escape` (CLAUDE §13) | Dữ liệu thử không có ký tự `&` | Khóa không đuôi `_html`: không thêm `escape` | Grep `\| t:.*\| escape` · CHƯA RÀ (còn `cart-drawer.liquid`, xem backlog) |
| L5 | HTML lạ trong metafield thành thẻ chạy được khi nối vào ô richtext (SEC-05, FIX-40); link file của shop khác trong giỏ (SEC-02, FIX-39) | Coi setting là dữ liệu tin cậy, quên nguồn động | Hỏi "ai ghi được giá trị này?" trước khi in; theo `security.md` mục 3 | Sổ `docs/security-audit.md` · đã rà lượt đầu 2026-12-23 |
| L6 | Schema `range` có 2 bước làm MỌI trang 500; theme check không bắt (CLAUDE §13) | Tin công cụ tĩnh | Section, block mới phải tải lên theme dev thành công | Theme dev không báo "Failed" · máy kiểm |
| L7 | Thêm khối tiêu đề, picker, nút mua hai lần thì cả hai cùng in: hai h1, hai form, trùng id (PRD-30, B-N6) | Đọc code tưởng đúng; trang tĩnh giả `type` là tên file. Trang thật: trong `section.blocks`, theme block có `type` = `@theme`, `settings` và `name` rỗng, `increment` tách từng khối; `"limit"` cho theme block bị từ chối | Chỉ tin `id` và số lượng của `section.blocks`; không rẽ nhánh theo `type`, `settings` của khối anh em. Cần xử lý khối lặp thì làm ở section, trên HTML đã `capture` | Grep `sibling.type`, `section.blocks` rồi xem đọc thuộc tính nào · ĐÃ RÀ 2026-12-26 (chỉ ba khối PRD-30; `_slide-image` chỉ dùng `id`) |

## C. CSS
| ID | Chuyện gì (nguồn) | Vì sao lọt | Luật | Cách rà · trạng thái |
|---|---|---|---|---|
| C1 | `margin: 0`, `box-sizing` lặp lại reset ở 5 file (FIX-03) | Checklist không so với `base.css` | Trước khi viết một khai báo, tra `base.css` | Mục "Lặp tầng thấp" của code-reviewer · CHƯA RÀ toàn theme |
| C2 | Mảnh chú thích sót `p */` làm hỏng khai báo đứng sau, mất căn lề trong slide (FIX-30) | Trình duyệt bỏ qua im lặng, theme check không báo | Sau khi sửa hàng loạt, tìm ký tự sót | `lessons-check.cjs scan` · ĐÃ RÀ 2026-12-23 |
| C3 | Hàng điều khiển `width: max-content` làm tràn ngang ở 320 px khi có 8 ảnh (FIX-17) | Chỉ thử ít ảnh | Bề rộng theo nội dung phải có trần và cho xuống dòng; thử số phần tử nhiều nhất ở 320 px | `lessons-check.cjs scan` · CHƯA RÀ |
| C4 | iPhone tự phóng to khi chạm ô nhập có chữ nhỏ hơn 16 px (FIX-41) | Giả lập Chromium không tái hiện | Ô nhập trên iOS ≥ 16 px (đã có luật chung ở `base.css`); ô hẹp phải chứa đủ số dài nhất | `ios-input-font.cjs` · ĐÃ RÀ 2026-12-23 |
| C5 | Xóa dòng giỏ cuối làm chân trang nhảy lên, CLS 0,284 (PRD-18) | CLS chỉ đo lúc tải trang | Đo CLS cả khi ĐỔI trạng thái (rỗng, lỗi, xóa hết), với chân trang NẰM TRONG màn hình (đo ở đầu trang thì code lỗi cũng PASS, PRD-22), và cả chuỗi co rồi phình | Kịch bản đổi trạng thái của từng thành phần · CHƯA RÀ |
| C6 | Menu neo (anchor positioning) lật lên dù dưới đủ chỗ, hoặc co lại mà không lật (PRD-22) | Chỉ thử một vị trí nút | Chromium chỉ thử tối đa 5 fallback; `max-height` theo % ở trạng thái gốc làm menu co thay vì lật: đặt nó trong `@position-try` cuối cùng | `collection-facets-layout.cjs menu` ở nhiều độ cao màn hình · ĐÃ RÀ collection (nơi duy nhất dùng) |
| C7 | Ô màu mất màu ở forced-colors, trông như ô tick thừa (PRD-22) | Chỉ kiểm chữ và viền | Màu là NỘI DUNG (swatch) thì `forced-color-adjust: none` | Bật forced-colors, xem mọi swatch · ĐÃ RÀ 2026-12-24 |
| C8 | Làm mờ vùng đang tải bằng opacity 0,75 kéo giá gạch xuống 3,42:1 (PRD-22) | Lead đặt ngưỡng 3:1 cho nội dung đang tải dù thẻ vẫn bấm được; axe chạy khi bảng modal mở nên không chấm nền phía sau | Chọn opacity theo màu chữ NHẠT NHẤT trong vùng trên mọi scheme; chữ phụ scheme 3 chỉ 4,63:1 nên gần như không làm mờ được, dùng chỉ báo khác | Grep `opacity` trên vùng có chữ; axe lúc đang chờ với mọi dialog đóng · CHƯA RÀ |
| C9 | Khung ảnh có `aspect-ratio` cộng `max-height` thì hẹp lại (540 trong ô 720), không cắt ảnh (PRD-23 H1b) | Thêm trần chiều cao sau lượt đo, không đo lại | Khung có `aspect-ratio` và trần chiều cao phải có `width: 100%`; sửa CSS sau lượt đo thì đo lại chính số đó | Tìm luật có cả `aspect-ratio` và `max-height`; đo khung so với ô cha ở 1440×900 và 1440×500 · ĐÃ RÀ 2026-12-24 (0 chỗ khác) |
| C10 | Đổi khối chữ sang `display: grid` để căn giữa: một từ dài (URL) kéo cột rộng 911 trong ô 353, trang cuộn ngang (PRD-23 H1b) | Fixture không có chữ dài liền; `overflow-wrap: break-word` không làm giảm min-content | Grid chứa chữ của merchant hoặc khách phải khai `grid-template-columns: minmax(0, 1fr)` | Tìm `display: grid` không có `grid-template-columns`/`grid-auto-columns`; thử từ 120 ký tự ở 375, 768, 1440 · ĐÃ TÌM 12-24, khoảng 25 chỗ CHƯA THỬ (backlog) |
| C11 | Ảnh ngang trong khung dọc tải thiếu pixel, chỉ được 0,42–0,50 số pixel cần (PRD-23 H1b) | `sizes` kiểm theo bề rộng cột nên PASS giả; `object-fit: cover` cần bề rộng nguồn bằng cao khung nhân tỉ lệ ảnh | Khung cắt ảnh: tính `sizes` theo pixel cần sau khi cắt, thử ảnh ngang trong khung dọc | Đo rộng file tải / max(rộng khung, cao khung × tỉ lệ ảnh) × DPR; xác nhận mọi ảnh fixture thật sự ra thẻ img · CHƯA RÀ nơi khác (thẻ sản phẩm, thẻ bộ sưu tập) |
| C13 | Cột ảnh dính: chữ dài đẩy link xuống dưới màn hình, Shift+Tab không thấy focus; sửa bằng `100svh - <rem>` thì ảnh co còn 0–28 px ở màn thấp + chữ 200 % (PRD-24) | Fixture chữ ngắn, chỉ đo màn 900 px | Khối dính chứa chữ của merchant phải vừa màn hình ở nội dung dài nhất, không thì không dính; phép trừ khỏi `svh` phải kèm điều kiện `min-height` (đơn vị em) | Tìm `position: sticky` và `svh -`; thử 1024×500, 844×390, chữ 200 %, Shift+Tab từ cuối khối · CHƯA RÀ nơi khác (main-product, collection-banner) |
| C14 | Giá trên thẻ tràn 76 px và bị che khi chữ 200 % (FIX-48, WCAG 1.4.4) | `scrollWidth` của trang không lộ vì thẻ có `overflow` ẩn; chưa ai so chữ với khung thẻ; padding rem to gấp đôi theo chữ | Chuỗi liền của dữ liệu (giá, mã, SKU) trong khung hẹp: `overflow-wrap: anywhere`; padding ngang trong khung hẹp chặn bằng `min(<token>, 10%)` | Chữ gốc 200 % ở 320 và 375, so Range của chữ với khung chứa (`card-text-zoom.cjs`) · CHƯA RÀ dòng giỏ, quick view, bảng lọc |
| C15 | Đáy khung ảnh xem nhanh bị cắt 64 px ở cửa sổ 1366x640, mất thanh điều khiển video (PRD-29) | height 100% không có tác dụng vì phần bọc giữa có chiều cao tự động và khung chỉ có max-height; mọi script chạy cửa sổ cao 900 | Hộp thoại khóa cuộn: hàng grid minmax(0, 1fr) từ khung tới nội dung | Đo ở cao 560–640 px, chữ 32 px, so đáy nội dung với hộp cắt nó (quick-view-video-a11y.cjs, ca short). Dời câu báo, lớp nổi: đo lại với MỌI control của hộp, cao 600 và 900, chữ 200 % (quick-view-3d-a11y.cjs, info200) · CHƯA RÀ hộp thoại khác |
| C16 | Nút in hidden, JS hiện sau load, đẩy tên và giá xuống 60 px (PRD-29, nút AR) | C5 chỉ nói tới đổi trạng thái do khách bấm | Chừa sẵn chỗ, hoặc đặt nơi không có gì bên dưới | Grep .hidden = false trong assets/, xem phần tử có nằm trên nội dung khác không · CHƯA RÀ |
| C12 | `<video controls preload="none">` không có `poster` là khối xám đặc trên Chromium, che ảnh bìa đặt bên dưới tới khi JS chạy (PRD-23 H1c) | Kế hoạch giả định video chưa tải thì trong suốt; ca thử chỉ xem `visibility` nên PASS | Ảnh bìa nằm dưới video thì video cần `poster` trong suốt (GIF 1×1 dạng data URI) | Chặn file JS, so màu điểm ảnh của khung với ảnh bìa đứng riêng · ĐÃ RÀ 2026-12-24 video.liquid; CHƯA RÀ _slide-video |
| C17 | `transition` hoãn (`0s 99999s`) trên thuộc tính bật bằng `:has()` giữ giá trị cũ ngay từ lúc tải: body không chừa chỗ, thanh mua dính che chân trang (FIX-80, P0) | Trang tĩnh có sẵn phần tử từ đầu; trên trang thật body được tính style trước khi phần tử đó được parse | Không đặt transition hoãn lên thuộc tính của phần tử cha đang phụ thuộc `:has()`; đặt lên hộp mới (`::after`) có giá trị đầu là 0 | Grep `99999s`; đọc computed value và `document.getAnimations()` sau khi tải trang THẬT · ĐÃ RÀ 2026-12-28 |
| C18 | iPhone 8 Plus: sản phẩm đầu nằm ngoài mép trái, không kéo tới được, vì `justify-content: safe center` trên khung cuộn (người dùng báo 2026-12-30) | Safari cũ vẫn canh giữa khi tràn; máy đo chỉ có trình duyệt mới | Khung cuộn canh giữa bằng lề `auto` ở mục đầu và mục cuối, không `justify-content` | `lessons-check.cjs scan`; `row-start.cjs` (mô phỏng Safari cũ) · ĐÃ RÀ 2026-12-30: 6 chỗ, sửa ở nháp PRD-38 |

## A. Trợ năng
| ID | Chuyện gì (nguồn) | Vì sao lọt | Luật | Cách rà · trạng thái |
|---|---|---|---|---|
| A1 | Thêm vào giỏ mà trình đọc màn hình không báo: vùng live nằm trong dialog đã đóng (FIX-19) | Axe không bắt được | Vùng live phải nằm ở nơi còn mở sau thao tác, và câu lỗi phải NHÌN THẤY mà không cuộn từ chỗ khách vừa bấm (PRD-25: notice cách tab 924 đến 1.198 px, script tự cuộn tới nên không lộ) | Liệt kê thao tác không chuyển focus, đọc vùng live của từng cái; đo khoảng cách từ control vừa bấm tới câu báo so với chiều cao màn hình, không cuộn trước khi đo; câu báo bám đáy phải đo cả trên trang có thanh cố định ở đáy (`sticky-buy` che câu báo, PRD-25) · ĐÃ RÀ `outfits`, nơi khác CHƯA RÀ |
| A2 | Tab vào iframe video (FIX-38), rồi nút 3D (FIX-66) ở slide đang khuất: không thấy focus, carousel nhảy, 3D đang mở tự đóng | Chỉ thử slide ảnh; thêm loại media mới mà không xét lại danh sách `inert` | Slide khuất có BẤT KỲ điều khiển nào thì `inert`; media mới vào carousel: thử Tab khi slide đó khuất, có ít nhất hai slide loại đó | `fix38-video-focus.cjs tab` · `product-model-static.cjs <engine> tab` · ĐÃ RÀ carousel |
| A3 | `video_tag` sinh `<img>` không có `alt` (FIX-38) | Đã vá ở một file, không quét file khác dùng cùng filter | Gặp lỗi của một filter thì Grep mọi nơi dùng filter đó trong cùng lượt | Grep `video_tag` · ĐÃ RÀ 2026-12-23 (2 block, đều đã xử lý) |
| A4 | Giỏ vẽ lại xong kéo focus về dòng vừa sửa, dù khách đã Tab sang nút khác (FIX-44) | Người kiểm đo focus ngay sau cú bấm, không chuyển focus trong lúc request đang chạy | Vẽ lại sau `await`: focus giữ ở control khách ĐANG đứng (tìm theo id hoặc khóa dòng); chỉ đặt lại khi focus không ở đâu (WebKit bấm chuột) hoặc control đã mất | Làm trễ request 1500 ms, chuyển focus đi nơi khác; mẫu: ca `a1-*` của `cart-apps.cjs steps` · ĐÃ RÀ giỏ, CHƯA RÀ nơi khác |
| A5 | Lưới bị thay trong lúc xem nhanh đang mở, đóng xem nhanh thì focus rơi về `body`; đóng bảng lọc trong 100 ms thì số sản phẩm được ghi vào vùng live đã đóng (PRD-22) | Người kiểm chờ yên rồi mới thao tác tiếp; đo focus ngay sau khi vẽ lại | Thay nội dung một vùng phải tính dialog đang mở hoặc đang tải từ control trong vùng; vùng live chọn lúc GHI, không phải lúc hẹn giờ | Mở dialog từ thẻ, thay lưới, đóng dialog, đọc `document.activeElement`; thao tác trong khoảng trễ · CHƯA RÀ nơi khác |
| A6 | WebKit: `<dialog>` mở bằng `showModal` nằm TRONG một dialog khác thì Tab lọt ra dialog ngoài, Enter xóa dòng giỏ (PRD-20c T03a) | Các ca focus chỉ xem lúc mở và lúc đóng, chỉ Tab trên Chromium | Dialog chồng nhau là anh em trong DOM, không lồng nhau; JS không dựa vào quan hệ lồng | Tìm dialog render trong `content`/`footer` của `overlay-dialog`; mở rồi Tab và Shift+Tab 10 lần trên WebKit, xem `elementFromPoint` của phần tử đang focus · ĐÃ RÀ 2026-12-24 (0 chỗ khác: bảng quốc gia, bảng size, xem nhanh đều không lồng) |
| A7 | Ảnh chưa nhập alt trong Files thì `image_tag: alt: image.alt` bỏ hẳn thuộc tính `alt`, axe `image-alt` critical (PRD-23 H1b) | Rà tĩnh chỉ thấy có tham số `alt`; chưa mở trang thật với ảnh không alt | Gán `image.alt` vào biến với filter `default` rỗng rồi mới truyền; trang thử phải có ảnh không alt | Grep `alt:` nhận thẳng `.alt`; đếm `img:not([alt])` = 0 · ĐÃ TÌM 2026-12-24: `newsletter-popup`, `collection-banner` đã sửa (FIX-46), 0 chỗ khác |
| A8 | Nút phủ cả khung lớn mà dấu focus chỉ vẽ ở phần tử con nhỏ: Firefox không cuộn khi nút đã ló một phần nên khách không thấy focus ở đâu; Firefox còn cho `<video>` không `controls` vào thứ tự Tab (PRD-23 H1c, WCAG 2.4.7, 2.4.3) | Chỉ thử Tab ở Chromium, nơi trình duyệt tự cuộn | Vẽ vòng focus trên cả khung của nút; `tabIndex = -1` cho video không có thanh điều khiển | Firefox 1440×900: Tab và Shift+Tab qua khung cao hơn nửa màn hình, chụp ảnh từng điểm dừng, đo riêng chiều Shift+Tab (kết quả khác hẳn chiều Tab) · ĐÃ RÀ 2026-12-24 video.liquid; CHƯA RÀ _slide-video |
| A9 | Mở mô hình 3D, Shift+Tab rồi bấm mũi tên: carousel đổi slide, mô hình đóng, focus về `body` (PRD-29, trang thật) | `stopPropagation` không ngăn trình duyệt tự cuộn vùng cuộn; ca thử chỉ bấm mũi tên khi focus đã ở điều khiển bên trong | Thành phần trong vùng cuộn muốn giữ phím mũi tên: chặn cả lan truyền lẫn thao tác mặc định; thành phần tự đóng thì chuyển focus đi trước khi gỡ | Thử hai chiều mũi tên ở MỌI điểm dừng Tab, ngay sau khi mở và sau Shift+Tab: `product-model.cjs … stops` · ĐÃ RÀ 2026-12-25 (Grep `stopPropagation`: `collection-tabs`, `section-tabs` chỉ chặn tổ hợp phím) |

## H. Hiệu năng
| ID | Chuyện gì (nguồn) | Vì sao lọt | Luật | Cách rà · trạng thái |
|---|---|---|---|---|
| H1 | Bấm thêm vào giỏ từ xem nhanh: đóng dialog này rồi mở dialog kia trong cùng một tác vụ, tính lại style hai lần, 207–223 ms ở CPU×4 (FIX-18) | Lighthouse chỉ đo lúc tải | Không đóng và mở lớp phủ trong cùng một tác vụ; đo tác vụ dài khi THAO TÁC, không chỉ lúc tải | Đọc các chỗ gọi `close()` rồi `showModal()` liền nhau · CHƯA RÀ |
| H2 | Hàng nhiều thẻ sản phẩm nạp ảnh `eager` cạnh tranh với ảnh LCP: LCP 2,56 → 3,59 s (CLAUDE §7) | Quy tắc theo vị trí section đúng cho một ảnh, sai cho hàng nhiều ảnh | Hàng nhiều ảnh: tối đa thẻ 1 `eager`; đo trang CHỨA section, không chỉ section đứng riêng | `image-priority.cjs`, Grep `loading` ở section có vòng lặp ảnh · CHƯA RÀ |
| H3 | Ảnh slide trên điện thoại tải bản 750 px trong khi 550 px đủ dùng: 77 → 42 KB (FIX-26, trước đó FIX-21) | `sizes` đúng về lý thuyết nhưng nặng với màn hình mật độ cao | Ảnh lớn dưới 48em xét `sizes` khoảng 75vw; đo byte thật ở 375, DPR cao | `img-requests.cjs "<path>"` · CHƯA RÀ |
| H4 | `fetch` tải sẵn mà không đọc thân trả về: kết nối treo, trang không bao giờ "rảnh", Perf mobile 93 → 79–83, desktop 98 → 88 (bản thử tải sẵn, 2026-12-29) | Nhìn trang không thấy gì khác | Mọi `fetch` đọc hết thân (`text()`, `json()`) hoặc hủy bằng `AbortController`, kể cả nhánh lỗi và lượt gọi chỉ để có sẵn | Grep `fetch(`, xem mọi nhánh; tab mạng: request phải `finished` · ĐÃ RÀ 2026-12-29: 3 chỗ POST nhỏ sau thao tác, ghi ở backlog |
| H5 | Tải sẵn đúng thứ thì bấm nhanh hơn 2–3 lần, điểm không đổi (`docs/plans/preload-near.md`): tab, video. `preload="auto"` tốn 2,4–8 MB, không nhanh hơn rõ `metadata`. Ảnh `lazy` trong hàng trượt ngang chỉ tải khi mục ló ra (Chrome desktop bộ 2: 1/7 ảnh), mỗi engine một kiểu (2026-12-30) | Chỉ đo lúc bấm tab, không đo lúc trượt trong tab | Chỉ sau `load` và lần cuộn đầu, cách ≤ 1 màn hình; bỏ khi `saveData`; mỗi thứ một lần; video chỉ `metadata`. Không nhanh hơn rõ thì bỏ | Chưa cuộn: 0 request; đo từ `pointerdown` tới kết quả · CHƯA RÀ |

## K. Kiểm thử
| ID | Chuyện gì (nguồn) | Luật |
|---|---|---|
| K1 | J1 qua hết các cổng vì theme editor thật luôn được ghi "chờ người" | Block có JS: chạy `cross-origin-import.cjs cross` (hoặc ca tương đương cho module mới); lead thử editor thật bằng Chrome khi có kết nối, không để dồn |
| K2 | Dữ liệu thử quá sạch: URL không có `?`, giỏ không giảm giá, ít ảnh, một instance (L2, J4, C3, J3) | AC nhóm N có ít nhất một ca "dữ liệu bẩn" hợp với block: URL có tham số, giá giảm tự động, số phần tử nhiều nhất, hai instance, chữ dài |
| K3 | Script giả lập có thể báo PASS khi phép giả lập không khớp gì (FIX-42, code-reviewer) | Script chặn, đổi request hay LỌC phần tử phải in số lần khớp, bằng 0 thì thoát 2 (lead lặp lại 2026-12-30: lọc sai tên, in rỗng); chạy một lần trên code lỗi để thấy FAIL |
| K4 | Lỗi chỉ xảy ra ở một môi trường bị đoán nguyên nhân nhiều vòng (FIX-42) | Lấy lỗi nguyên văn tại đúng môi trường đó trước, rồi mới lập giả thuyết |
| K5 | Ca thử luôn PASS hoặc FAIL giả (PRD-24): `div.tabIndex` không có thuộc tính vẫn là -1; Firefox hoãn `load` tới khi `import()` xong nên ca "trước khi nâng cấp" không thử được; "trễ 300 ms" cộng lên mạng thật thành 877 ms | Đọc thuộc tính bằng `getAttribute`; ca trước khi JS gắn mở bằng `domcontentloaded`; ca theo ngưỡng thời gian trả nội dung lấy sẵn; mỗi ca có một bản JS hỏng để thấy FAIL. Kiểm TRƯỚC lần bấm đầu và lần bấm THỨ HAI (PRD-25: `tabindex` sai bị che sau cú đầu; hash không đổi thì không có `hashchange`) |
| K6 | Công cụ đo dừng ở lượt 5 trên 18 mà vẫn thoát 0: `finally { process.exit(0) }` nuốt lỗi (`lighthouse-replay.mjs`, 2026-12-29). Lighthouse cũng không thấy độ trễ khi bấm | Script đo bắt lỗi, in ra, thoát khác 0; báo cáo ghi số lượt THẬT mỗi bản (`n=`), thiếu thì không kết luận. Đo riêng hai thứ: Lighthouse (lúc tải) và từ lúc bấm tới kết quả |
