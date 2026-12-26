# product-complementary: task (PRD-28, F07)
Nguồn: `docs/plans/product-complementary.md` mục 0, "Đổi cách, 2026-12-26" (cách D). Trạng thái: ĐÃ DUYỆT 2026-12-25; bảng AC viết lại cho cách D, lead DUYỆT 2026-12-26 07:12 (câu hỏi mở theo mặc định).

## 0. Tóm tắt
Khối "Style it with" in danh sách tay `custom.style_with`; không có món nào in được thì in metafield complementary của Shopify, tối đa 10 thẻ, ngay ở máy chủ.
**ĐẦY ĐỦ, một task gộp**, nhánh `feat/PRD-28-complementary-t01-05`. Xét lại 12.2: (1) không JS mới, đạt; (2) không sửa snippet dùng chung, đạt; (3) 1 setting, 2 trạng thái (có hàng, trống), đạt; (4) thẻ đều `lazy`, đạt; (5) in dữ liệu sản phẩm động: TRƯỢT.
|Đường|Được|Mất|
|-|-|-|
|**Đầy đủ, gộp một task (chọn)**|Còn functional-qa: thứ tự món, thêm nhanh thử trên dữ liệu thật|Thêm lượt trang thật|
|Nhanh|Ít lượt|Bỏ functional-qa, đúng chỗ chưa chứng minh (Liquid đọc metafield)|

**Rủi ro perf:** (a) ảnh LCP: không, nhưng ảnh `lazy` gần màn hình vẫn tranh mạng với ảnh LCP; (b) JS lúc tải: không file mới, song trang trước đây trống nay nạp `product-card.js`, `scroll-row.js` có sẵn; (c) xê dịch: thẻ có sẵn trong HTML, còn mũi tên ẩn hoặc hiện khi `scroll-row.js` chạy; (d) file mọi trang: không → perf-auditor: P1, P2.
**Tầng:** 01, 02, 05 xong ở nháp, đã rà; 03: N/A, không JS; 04: N/A, máy chủ in; 06: P1, P2; 07: A1.
**Nơi đặt:** chỉ `main-product` nhận khối: cột thông tin kiểu slide và media `grid` (P1), hai khối cùng trang (N2), dưới 48em (N4, A1).
**AC block → task:** N1→N1; N2→N2, N4; N3→N3 (vế lỗi mạng hết đối tượng); N4→N2, editor thật CHỜ NGƯỜI; A1→A1; P1→P1, P2 (vế request hết đối tượng); S1, R1→R1.

## 1. Hợp đồng
- Lượt 1 danh sách tay, lượt 2 `metafields['shopify--discovery--product_recommendation'].complementary_products`. Lượt 2 chỉ chạy khi lượt 1 không in được thẻ nào; món không có `title` bị bỏ, không tính vào 10.
- Có thẻ: `div.product-style-with#ProductStyleWith-{block.id}` > `scroll-row#ProductStyleWithRow-{block.id}` > `li` > `product-card`, như trước. Không thẻ: không in gì.
- Đã chấp nhận (kế hoạch mục 0): metafield không tự bỏ món hết hàng, giá 0, thẻ quà tặng, món đã trong giỏ như API.

## 2. Fixture và dữ liệu thử
- `?view=qa-complementary`, `-grid`: đã có trong `templates/` (gitignored), cùng nội dung bản gốc ở `tools/qa/.state/fixtures/`. `style_a` tiêu đề mặc định, `style_b` tiêu đề trống.
- `product.qa-complementary-none.json`: lead tạo, bản sao `qa-complementary` bỏ `style_a`, `style_b` (cả ở `block_order`); chỉ cho P2.
- **TAY** = `/products/qa-action` (4 món nhập tay, có `qa-sold-out`). **GỢI Ý** = `/products/qa-stock-states`.
- **MF** = `node tools/qa/complementary-metafield.mjs <read|set …|delete>`, chạy từ gốc repo, chỉ lead. Giá trị thử: `set qa-sold-out,qa-one-image,qa-ten-sizes` (khác thứ tự tên). Chỉ được ghi vào `qa-stock-states`.
- `tools/qa/complementary-products.cjs` với cách D: **còn chạy** `n1save`, `n1` (= `n1html`, `n1net`). **Không dùng** mọi ca `n2*`, `n3*`, `n4*`, `selftest`: chúng đòi `[data-complementary]` hoặc request gợi ý của bản cũ. Giữ file: `press-quotes.cjs` dùng khung chạy.

## 3. Task.01-05
**File:** `blocks/_product-style-with.liquid`, `locales/en.default.schema.json` (chỉ GIÁ TRỊ `product_style_with.settings.heading.info`), `docs/plans/product-complementary.md`, `docs/tasks/product-complementary.md`.
**Làm:** chép khối từ `../VN-003-product/blocks/`; thay giá trị `info` bằng câu ở nháp; chạy các bước ở mục cuối.
**Không làm:** chép file hay khóa nào khác của nháp; sửa `scroll-row`, `product-card`, `templates/product.json`; thêm setting, CSS, JS; lọc món hết hàng.
**Bài học:** L3 L5 C5 H3 K2.
**LƯU Ý**
1. Lưu HTML gốc TRƯỚC khi chép khối; chép rồi thì mất bản để so N1. Dùng file BASELINE mới, không dùng bản lưu cũ.
2. `en.default.schema.json` ở thư mục chính có khóa chưa commit của việc khác: sửa đúng một giá trị, không chép đè file.
3. `set` xong mà 0 thẻ: Liquid không đọc được metafield. `delete`, DỪNG, trình người dùng (điều kiện chốt của kế hoạch).
4. Dừng giữa chừng vì bất cứ lý do gì sau `set`: `delete` trước khi trả lượt.
5. Trần 10 và món ẩn không thử được với 3 món được phép: chứng minh bằng đọc code (R1).

**Ai:** FN functional-qa; AA a11y-auditor; PA perf-auditor; CR code-reviewer; L lead. Tiền tố lệnh, từ `tools/`: `MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239` (WebKit `https://127.0.0.1:9242`). N2, N4, A1, P2 và số "sau" của P1 đo khi metafield đang có 3 món.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|N1|TAY `?view=qa-complementary`: HTML hai khối giống từng ký tự bản lưu trước khi chép (không tính số `v=`); cuộn hết trang 0 request có `section_id=complementary-products`|`BASELINE=<file> node qa/complementary-products.cjs chromium 1440 n1`: FAILED 0, thoát 0|FN|
|N2|GỢI Ý `?view=qa-complementary`, TẮT JS: mỗi khối đúng 3 thẻ, thứ tự `qa-sold-out`, `qa-one-image`, `qa-ten-sizes`, khối cao > 0; `h2` "Style it with" ở `style_a`, 0 `h2` ở `style_b`; 0 `id` trong hai khối trùng `id` khác trên trang. Thẻ `qa-sold-out`, `qa-ten-sizes` giống thẻ cùng món ở TAY; ghi nhận thẻ hết hàng hiện gì (huy hiệu, nút, link)|`product-card-html-snap.cjs --url … --out …` cho GỢI Ý và TAY, rồi `--diff`: `compared` 2, thoát 0; đếm `id`, `h2` trên trang tắt JS, Chromium 1440|FN|
|N3|GỢI Ý, `qa-complementary` và `-grid`, hai lần: trước `set`, và sau `delete` khi MF `read` in `"metafield": null`: 0 byte HTML của khối (0 chuỗi `product-style-with`, `ProductStyleWith` trong HTML trang; không tính file CSS)|curl ra file, Grep; bản in của MF|L|
|N4|GỢI Ý, `style_a`, thẻ `qa-one-image`: một lần bấm nút "+" ra đúng 1 POST `/cart/add`, `/cart.js` có 1 dòng, đúng biến thể, số lượng 1. Bấm mũi tên sau rồi trước: `scrollLeft` tăng rồi giảm. 0 `pageerror`|Chromium 1440 (rê chuột vào thẻ), WebKit 375 (chạm); chép phép đo của ca `n2add`, `n2arrow`; giỏ trống trước và sau|FN|
|A1|GỢI Ý: axe 0 vi phạm mọi mức (include `.product-style-with`) ở 375, 1440, sau `settle()`; Tab qua hết hai khối: điểm dừng nào cũng thấy focus, không kẹt; 320: trang không cuộn ngang|axe, Tab thật, `scrollWidth`; Chromium|AA|
|P1|CLS do khối ≤ 0,01 ở từng ca (kiểu slide, `-grid`) × (375, 1440): CLS cả trang sau `set` trừ trước `set`, trung vị 3 lượt, chặn font, khối nằm trong màn hình lúc tải|`node qa/main-product-cls.cjs "/products/qa-stock-states?view=…#ProductAccordion-<block.id của acc_2>" 1 3 <out>` (dấu `#` đưa trang tới ngay trên khối); số `median.total`, kèm rect chứng minh khối trong màn hình|PA|
|P2|LCP `qa-complementary` ≤ `-none` + 0,15 s (nhiễu đo, như `home-h4a` P2), mobile và desktop. Ghi điểm Perf, phần tử LCP|`lighthouse-interleave.cjs <out> mobile,desktop 3 3 none=… co=…`, `BLOCK=theme`, cùng sản phẩm GỢI Ý, không chạy trình duyệt khác|PA|
|R1|theme check 0 error, `validate_theme` sạch; diff theme chỉ gồm khối và một giá trị `info`; 0 JS, CSS, setting, khóa mới; `naming.cjs` không tăng so với 2 lỗi cũ (giữ class cũ, lead chốt 12-25); `preset-dupes`, `stylesheet-comments` 0 dòng; `info` nêu cả hai cách chọn, danh sách tay thắng; chỉ ra dòng code của trần 10 và bỏ món ẩn; §0.5 không P1|lệnh, đọc diff|CR|

**Bàn giao:** doc-writer sửa `docs/_product-style-with-liquid.md` (dòng 6, 9, 28, mục 8) và `docs/impact-map.md` (`product-card`, `scroll-row`).

## 4. Câu hỏi mở (lead; mặc định)
1. P1 hoặc P2 vượt? Dừng, báo lead kèm số; không tự sửa snippet dùng chung.
2. Lọc món hết hàng ở lượt 2 cho giống API? Không: giữ đúng lựa chọn của người bán, giống hàng nhập tay.

## CÒN PHẢI THỬ TRÊN TRANG THẬT
Mỗi bước tối đa 2 AC hoặc 1 trình duyệt; xin lượt bằng `streams.cjs turn <tên luồng lead đặt>`. Trong lúc đo không sửa file theme ở thư mục chính.
1. L: MF `read`, `metafield` và `styleWith` đều `null`; tạo fixture `-none`; ba view trả 200.
2. FN: **lưu bản gốc khi CHƯA chép code**: `BASELINE=<file mới>`, ca `n1save`, Chromium 1440.
3. L: chép khối, sửa `info`; theme dev không lỗi tải lên, trang trả 200; theme check, `validate_theme`. CR: R1 (không cần trang).
4. FN: `n1` với đúng BASELINE đó (N1).
5. L: N3 lần một. PA: số "trước" của P1, bốn ca.
6. L: MF `set qa-sold-out,qa-one-image,qa-ten-sizes`; chờ HTML có 6 thẻ (LƯU Ý 3).
7. FN: N2, N4 Chromium. Lượt riêng: N4 WebKit 375.
8. PA: số "sau" của P1. Lượt riêng: P2.
9. AA: A1.
10. L: MF `delete`, `read` ra `null`, N3 lần hai; giỏ trống; ghi ĐÃ DÙNG ở dòng quyền trong `docs/progress.md`.

**Nợ kiểm, CHỜ NGƯỜI:** app Search & Discovery thật có ghi vào metafield này, đúng thứ tự; NVDA/VoiceOver; iPhone; theme editor thật (E29 ở `editor-debts.md`).

## Lịch sử
- 2026-12-25: bản đầu.
- 2026-12-25: phần Liquid xong ở thư mục nháp. Lead duyệt lệch §2: thẻ `<script type="module">` nằm TRONG khung chờ, sau `<template>` (khối `"tag": null` cần đúng một phần tử gốc, như `_product-share`). Không có sản phẩm: không in gì.
- 2026-12-25: JS xong, trang tĩnh đạt ở ba trình duyệt, 13 bản hỏng đều FAIL. Lead chấp nhận: Firefox tải trước `scroll-row.js` nằm trong `<template>` (1 file nhỏ khi khối trống; sửa thì phải đụng snippet dùng chung). Locale đã ghép ở thư mục nháp; khi chép sang thư mục chính thì ghép từng khóa.
- Locale cần ghép vào `en.default.schema.json` sau khi PRD-25 commit: chép hai khóa từ thư mục nháp `VN-003-product/locales/en.default.schema.json`: `product_style_with.settings.heading.info` và khóa gốc `complementary_products.name`.
- **2026-12-25, code-reviewer:** 0 P0; P1 duy nhất (tên section 27 ký tự, trần 25; lỗi từ kế hoạch lead duyệt) đã sửa thành "Complementary products"; `info` viết lại cho người không rành. Lead quyết: hai class cũ `.product-style-with__*` giữ nguyên (§5.1, file cũ); logic trùng với `collection-tabs.js`, `product-recommendations.js` để đợt refactor. FN thêm một ca vào N3: trễ request 2 s, sang trang khác, Back → ghi nhận hàng có hiện không, không lỗi console; đo CLS lúc hàng chèn khi khối đang trong màn hình, gồm bố cục media `grid`. Không gộp hai file PRD-27 vào commit PRD-28.
- 2026-12-25 22:41, script tools/qa/complementary-products.cjs XONG (trang giả: bản đúng PASS, 21/21 bản hỏng FAIL). THỨ TỰ BẮT BUỘC trên trang thật: (1) chép hai fixture ở tools/qa/.state/fixtures/ vào templates/; (2) chạy n1save TRƯỚC khi chép code PRD-28 (chép rồi thì mất bản gốc để so N1); (3) chép code; (4) n1; n2 (chromium 1440, webkit 375; n2add GHI GIỎ, tự dọn); n3a; n3b; n3c; n3cls,n3clsgrid (1440, 375); n4. Chạy từ tools/: MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 (WebKit https://127.0.0.1:9242) BASELINE=<file.json> node qa/complementary-products.cjs <trình duyệt> <bề rộng> <ca>. Chưa xác nhận trên cửa hàng: qa-stock-states có đủ gợi ý related.
- 2026-12-26, task-planner: đưa các chốt vào AC, LƯU Ý; thêm mục thử trang thật.
- **2026-12-26 03:40, trang thật (qa-stock-states, trả lời giả từ thẻ thật):** N1, N2 (Chromium 1440, WebKit 375), N3, N4 ĐẠT (ca n3back có cảnh báo của shop_events_listener, script Shopify, không tính). theme check 0, validate_theme 4/4 VALID, JS 867 B gzip. **P2 KHÔNG ĐẠT** khi khối đang trong màn hình lúc chèn: CLS 0,147 (1440), 0,139 (1440 grid), 0,239 (375), 0,482 (375 grid), trần 0,1. Mặc định "chỉ chèn khi ngoài màn hình" bị lead BỎ: khối nằm sẵn trong màn hình sẽ không bao giờ hiện. Hướng mới (điều kiện Đổi ý của kế hoạch): Liquid đọc thẳng metafield chuẩn shopify--discovery--product_recommendation.complementary_products (list.product_reference, storefront PUBLIC_READ, định nghĩa ĐÃ CÓ trên dev-somehow, chưa sản phẩm nào có giá trị): không JS, không request, CLS 0. CHỜ NGƯỜI DÙNG: cho ghi giá trị thử vào một sản phẩm qa-test để xác nhận Liquid đọc được. Đã gỡ code khỏi thư mục chính; bản JS đầy đủ ở ../VN-003-product.
- 2026-12-26: liquid-builder viết bản KHÔNG JS ở ../VN-003-product/blocks/_product-style-with.liquid (danh sách tay trước, rồi metafield complementary, tối đa 10 món hiện được; một vòng for source in (1..2)). validate_theme VALID, theme check 0 error, 0 JS/CSS/setting mới; info giữ câu ở nháp. CHƯA CHỨNG MINH: Liquid đọc được namespace có gạch ngang, .value giữ thứ tự, app thật có ghi vào metafield này. Bỏ khi chốt: complementary-products.js, sections/complementary-products.liquid, khóa complementary_products.name, tools/qa/complementary-products.cjs. CÒN: code-reviewer; N1 so HTML trước/sau trên trang thật; phần còn lại CHỜ NGƯỜI DÙNG cho ghi giá trị thử.
- 2026-12-26: code-reviewer rà bản không JS: 0 P0/P1, 2 P2. (1) docs/_product-style-with-liquid.md dòng 6, 9, 28 phải sửa ở C2; (2) khi chép sang thư mục chính CHỈ lấy file khối và khóa product_style_with.settings.heading.info, không lấy file/khóa bản JS. AC các task 01-05 còn tả bản JS: task-planner cập nhật khi chốt. CHƯA KIỂM: trang thật.
- 2026-12-26: GIỮ tools/qa/complementary-products.cjs khi chốt: press-quotes.cjs dùng khung chạy của nó.
- 2026-12-26, task-planner: viết lại mục 0–4, bảng AC và các bước trang thật theo cách D (không JS). AC của bản JS (N1–N4, A1, P1, P2, R1) hết hiệu lực; kết quả đo 03:40 không dùng cho bản này. Chờ lead duyệt.
- 2026-12-26 07:20, trang thật, lead chạy: bước 1-4 XONG. MF read: metafield null, styleWith null. N1 ĐẠT (n1html 31.639 và 31.589 byte giống từng ký tự; n1net 0 request gợi ý, 143 request, đã cuộn hết trang; Chromium 1440). N3 lần một ĐẠT (GỢI Ý, qa-complementary và -grid: 0 chuỗi product-style-with, ProductStyleWith trong HTML). R1: khối giống từng ký tự bản nháp đã được code-reviewer rà; theme check 272 file 0 lỗi. Kế: bước 5 (P1 trước), chờ luồng 3D nhả trình duyệt.
- 2026-12-26 07:51: BẮT ĐẦU GHI giá trị thử vào qa-stock-states. Phiên bị cắt mà chưa có dòng "ĐÃ XÓA": chạy node tools/qa/complementary-metafield.mjs delete. P1 trước (tổng CLS trung vị 3 lượt, chặn font): slide 1440 0,00234, 375 0,00516; grid 1440 0,00218, 375 0,00516.
- 2026-12-26 07:53, trang thật, metafield đang có 3 món: Liquid ĐỌC ĐƯỢC, đúng thứ tự, mỗi khối 3 thẻ (trang cập nhật trễ vài giây sau khi ghi). P1 sau: slide 1440 0,00066, 375 0,00041; grid 1440 0,00059, 375 0,00041: không ca nào tăng. Đang đo P2. N2, N4, A1: tools/qa/style-with-metafield.cjs (mới).
- 2026-12-26 08:10, ĐÃ XÓA giá trị thử, MF read ra null, N3 lần hai ĐẠT (0 chuỗi ở hai view). P2 ĐẠT, valid 9/9 (theme dev, proxy H2, BLOCK=theme): mobile none → co Perf 94 → 94, LCP 2.640 → 2.717 ms (+77); desktop 98 → 98, 892 → 828 ms; A11y 100. P1 ĐẠT bốn ca (hàng thẻ nằm trong màn hình: mép trên 145 px). N2 ĐẠT tắt JS, 0 id trùng; hai thẻ chung với hàng nhập tay giống nhau (compared 2, khác 0); thẻ hết hàng hiện huy hiệu Sold out và link, không nút thêm. N4 ĐẠT Chromium 1440, WebKit 375, giỏ dọn về 0. A1 ĐẠT: axe 0 ở 375, 1440; Tab 32 điểm dừng ở 1440 đều thấy focus, không kẹt; 320 không cuộn ngang. MỌI AC ĐẠT. Lead tự chạy N2, N4, A1, P1, P2 bằng script (người dùng muốn kết phiên), chưa có agent kiểm độc lập. NỢ, CHỜ NGƯỜI: app Search & Discovery thật có ghi vào metafield này; NVDA/VoiceOver; iPhone; editor thật.
