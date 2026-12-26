# product-blocks: task (PRD-30, F12)
Nguồn: `docs/plans/product-blocks.md`, 2026-12-25. Trạng thái: G2a ĐẠT (lead duyệt 2026-12-25).

## 0. Tóm tắt
**ĐẦY ĐỦ:** có JS (1), dữ liệu biến thể (5).
**Rủi ro perf:** (a) LCP: có, cùng section với ảnh LCP; (b) JS lúc tải: không, loader không sửa; (c) xê dịch: có, đổi biến thể; (d) file mọi trang: không → perf-auditor P1, P2.

|Task (≤ 1 ngày)|Agent|Nhánh `feat/PRD-30-product-blocks-…`|
|-|-|-|
|00 script, số gốc (code cũ)|js-builder, FN, PA|không commit theme|
|01-02 (gộp 05)|liquid, css; lead chuyển dữ liệu|`t01-02-frame-style`|
|03|js|`t03-behavior`|

04: N/A, không trạng thái mới (hết hàng, trống do máy chủ in). 06: P1, P2. 07: B-A1, C-A1. Điểm trang: mốc template. Ước tính chưa hiệu chỉnh: 0,5 + 1 + 0,25 ngày. Task.00: A-N2, A-P1 sau khi PRD-28, 29 commit (lead chốt 12-25).

## 1. Tra Shopify (12-25)
- Khối `_x`: section khai đích danh là thêm, kéo được; cần `presets` mới hiện ở bảng chọn.
- Preset: khối thường phải có trong `block_order`, static thì không.
- Static → thường: bỏ `"static": true`, thêm id vào `block_order`. Tài liệu ghi id chỉ chữ và số: `buy-buttons` đổi thành `buy_buttons`; `picker`, `description` giữ.
- Giới hạn số lượng: tài liệu chỉ ghi `limit` cho khối khai trong section; `max_blocks` tính tổng. → C1.
- Khối không có `"tag": null` bị bọc `div.shopify-block`.

## 2. Kế hoạch thiếu, sai
- **QĐ 5:** khối bị bọc không khớp `> [data-product-region]`: xem §3 (nút mua in hai gốc, cần thẻ bọc).
- **`product.json` ở HEAD không có khối nào**, sống nhờ khối static: không commit bản đã chuyển thì `dev` mất cả cột (C2). 7 fixture cũng vậy, đa số còn lại thiếu mô tả.

## 3. Hợp đồng
```
.main-product__info > p[data-status], rồi content_for 'blocks'
  .b-product-{vendor|badges|title|price|stock}[data-product-region="info"]  luôn in, tag null
  .shopify-block > [data-product-region="picker"|"buy"]
```
- `title`: `h1`. `price`: giá, dòng thuế, hoặc "Unavailable". Setting: `show_tax_note`, `stock_full_at` (bỏ `visible_if`).
- Khóa schema: `product_{vendor,badges,title,price,stock}.name`, `product_price.settings.show_tax_note.*`, `product_stock.settings.stock_full_at.*`, `product_{badges,stock}.paragraph`. Câu nhắc: `editor_repeated_block`. Ghép locale từng khóa, không chép đè.
- Lặp tiêu đề, picker, nút mua: chỉ in khối đầu ĐANG HIỆN; picker, nút mua lặp KHÔNG mang `data-product-region`; việc bỏ bản lặp làm ở `main-product.liquid` trên HTML đã `capture`, theo dấu `<!-- main-product:{title,picker,buy} -->` do ba khối in (sửa 12-26; KHÔNG dùng `sibling.type`: luôn là `@theme`, bài học L7).
- JS: `REQUIRED_REGIONS = ['picker']`; ghép theo thứ tự như cũ.

## 4. Chuyển dữ liệu (lead chạy)
Script `tools/qa/product-blocks-migrate.cjs` (`--root`, `--write`, `--verify <bản sao>`; không cờ thì chỉ in). Với mỗi section `main-product` trong `templates/product*.json`:
- `info` → `vendor`, `badges`, `title`, `price`, `stock`; hai setting còn lại chép sang; `show_*: false` hoặc `info` bị ẩn → `"disabled": true`.
- Ba khối kia: bỏ `static`, giữ nguyên phần còn lại (cả `disabled`).
- **Khối vắng mặt = đang hiện theo mặc định: phải thêm vào.** `media` không đụng.
- `block_order` = 8 khối + thứ tự cũ. Giữ chú thích đầu file, ký tự có dấu, xuống dòng.

|Bước|Việc|
|-|-|
|1|PRD-28, PRD-29 đã commit; Task.00 xong. Nhờ người dùng đóng theme editor tới hết bước 7|
|2|Kéo `templates/product*.json` từ cửa hàng về scratchpad (lead chốt 12-25), so với máy; khác: hỏi người dùng|
|3|**Tắt theme dev** (đúng PID cổng 9239). Chép `templates/product*.json` vào `tools/qa/.state/backup-<ngày>-f12/`, ghi sha1|
|4|Builder viết code; lead chạy script, `--write`, `--verify`|
|5|theme check|
|6|**Bật** `theme-dev-start.cjs --urls "/products/qa-action,/products/qa-action?view=qa-action"`; lỗi tải lên thì `theme-dev-resync.cjs`|
|7|Kéo lại `templates/product*.json`: nội dung bằng bản trên máy|

Hỏng: tắt theme dev, trả bản sao và code cũ. Theme thật: `--write` MỘT lần; ghi không nguyên tử: chấp nhận.
**Chứng minh `--verify`:** `JSON.stringify` từng phần bằng hệt bản sao: chú thích đầu file, section khác, `order`, setting của `main`, khối phụ, ba khối kia (trừ `static`); thứ tự cũ là đuôi của thứ tự mới. In `FAIL=0`.

## 5. Nơi phải sửa
|Nơi|Việc|
|-|-|
|`blocks/_product-info.liquid` (21–128)|xóa, chia sang năm khối|
|`sections/main-product.liquid:32-36`, `:137-188`|bỏ bốn khối static; thêm 8 loại vào `blocks`; preset kèm `block_order`|
|`assets/main-product.js:4-6`, `:24-25`|chú thích, `REQUIRED_REGIONS`; `:87-93` giữ|
|`locales/en.default.schema.json:67-88`|bỏ `product_info`, thêm khóa §3|
|`_product-variant-picker:5,11`, `_product-buy-buttons:3,8`, `_product-description:6`|chú thích "static"|
|`tools/qa/product-info-t05-x15.cjs:12,38,45`|đổi class|
|`tools/qa/prd19b-info.cjs:103`, `prd19c-support.cjs:138,615,619`, `prd19d-action.cjs:568`|đọc vùng `info` ĐẦU TIÊN: đổi sang mọi vùng|
|`docs/` (`_product-info-liquid`, `main-product-*`, `impact-map`, `sticky-buy-liquid`: không picker…)|doc-writer, nhánh tài liệu|

Không đọc vùng `info`: `product-form.js`, `sticky-buy.js`, `main-product-loader.js`, `quick-view.liquid`.

## 6. File được phép sửa
- **00:** `tools/qa/` (script mới, năm script §5), fixture `product.qa-*.json`.
- **01-02:** năm khối mới, `_product-info` (xóa), `main-product.liquid`, ba khối giữ lại, hai locale `en`, `templates/product.json` (chỉ qua script); kế hoạch, file này; `snippets/sticky-buy.liquid` (luật ẩn nút đổi lựa chọn, sau khi FIX-56 commit; lead chốt 12-25).
- **03:** `assets/main-product.js`.

**Không sửa:** `_product-media`, `_product-style-with`, snippet, loader, `product-form.js`, `sticky-buy.js`.
**Trần CSS ước tính (minified, chốt khi đo):** `main-product` tăng ≤ 0,5 KB so bản trước; `sticky-buy` tính riêng ≤ 0,15 KB, đo lại theo bản min (lead chốt 12-26 theo quyền tới 09:00, báo người dùng: gộp lại vượt trần cũ 25,2 %).

## 7. LƯU Ý
1. Đường kẻ (24 trên, 32 dưới) ở khối `info` CUỐI của mỗi cụm liền nhau, có phần tử theo sau; khối cuối có thể trống.
2. `p[data-status]` đứng ngay trước khối đầu: luật "`info` sau khối khác" phải loại nó, không thì đầu cột dư khoảng.
3. Picker, nút mua không có khoảng trên: bù ở `main-product`, chỉ khi đổi thứ tự.
4. Khoảng 8, 16, 12 của vendor, title, nhãn là margin gộp: gốc khối không đặt `padding`, `overflow`, `display: flex`.
5. JSON còn trỏ `_product-info` đã xóa: Shopify từ chối file, trang 500.
6. `section.blocks` KHÔNG gồm khối ẩn (trang thật 12-25).
7. Năm khối mới giữ mặc định cũ (`show_tax_note` true, `stock_full_at` 20): khối thêm mới có `settings: {}`.
8. Thứ tự khối đổi lúc khách đang mở trang: chấp nhận, tải lại là hết (lead chốt 12-25).

**Bài học:** L3 L6 C1 C2 J10 A1 A4 A5 K1 K2.

## 8. Thao tác × tình huống
|Thao tác|Nhìn, 0 lỗi|Đổi biến thể (lần 1, lần 2)|
|-|-|-|
|Kéo từng khối (8)|B-N3, B-N4|C-N1|
|Ẩn, xóa mô tả, từng khối `info`, cả năm|B-N4|C-N1|
|Ẩn, xóa picker (hết chỗ đổi, còn mua), nút mua|B-N4|C-N2|
|Thêm hai lần vendor, nhãn, giá, tồn kho, mô tả|B-N4|C-N1|
|Thêm hai lần tiêu đề, picker, nút mua|B-N6|C-N1|
|App giữa giá và picker, giữa hai khối `info`|B-N4|C-N3|
|Module đang tải, đổi nhanh, lỗi; editor nạp lại|–|C-N1|

## 9. AC
**Fixture (gitignored, Task.00 viết):** `product.qa-blocks-order` (picker, mô tả, nút mua, giá, tiêu đề, vendor, tồn kho, nhãn), `-bare` (không khối `info`), `-nopick`, `-nobuy`, `-twice` (mỗi khối hai lần), `-app` (`custom-liquid` ở hai chỗ giữa). Script `fixtures` sinh 7 (thêm `-twice-hidden`).
**Ai:** CR code-reviewer, FN functional-qa, FI design-fidelity-qa, AA a11y-auditor, PA perf-auditor. Mặc định 375 và 1440, `settle()`, sản phẩm `qa-action`. A, B, C = task 00, 01-02, 03; ngoặc = AC block. Lỗi console: không tính log của Shopify, trình duyệt.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|A-N1 (N1)|Script trên BẢN SAO: `--verify` FAIL=0 với mọi `product*.json`; chạy lần hai 0 byte đổi; sửa tay một ký tự nội dung thì FAIL ≥ 1. **ĐẠT 2026-12-25, đọc code**|log|CR|
|A-N2 (P1)|Số gốc bằng code cũ: ảnh, toạ độ mọi phần tử có chữ trong `.main-product__info`, HTML; mọi ca B-N2, B-N5|`.state/f12-before/`|FN|
|A-P1 (P1)|LCP gốc: `/products/qa-action`, mobile, `BLOCK=theme`, trung vị 5 lượt|`lighthouse-store-cookie.mjs` qua proxy 9242 (sửa 12-26: `lighthouse-store.mjs` không hiểu `BLOCK=theme`); kết quả ở `docs/perf/prd30-before`|PA|
|B-N1 (N1, R1)|`--verify` FAIL=0, 0 chuỗi `_product-info` ở mọi `templates/product*.json`; bước 7 bằng nhau|log, grep|CR|
|B-N2 (P1)|So A-N2: mọi toạ độ lệch ≤ 0,5 px, ảnh khác ≤ 0,1% điểm ảnh; 375, 768, 1440; slider (`product.json`, đo trên `qa-stock-states`, lead chốt 12-25) và lưới (`qa-action-grid`). Không tính nội dung app, ví|`product-blocks-page.cjs compare`|FI|
|B-N3 (N1, N2)|DOM `product.json` (trên `qa-stock-states`, như B-N2): vendor, badges, title, price, stock, picker, buy, description, hai accordion. Preset có cùng 8 khối đầu. `-order`: đúng thứ tự JSON|curl; đọc schema|FN|
|B-N4 (N2)|Sáu fixture, cộng ẩn từng khối bằng `disabled`: 0 lỗi console; hai khối kề nhau có nội dung cách ≥ 16 px (cặp trong cụm `info`: ≥ 8 px, lead chốt 12-25); mỗi cụm `info` một đường kẻ, không có khi đứng cuối cột; khối trống cao 0, trừ đường kẻ|rect, 320 thêm|FI|
|B-N5 (N4)|HTML cột thông tin như A-N2 (bỏ thẻ bọc, class đổi tên): `qa-sold-out`, `qa-over-250`, `qa-no-media`, `qa-missing-combo` ("Unavailable"), `qa-stock-states`, thẻ quà tặng (chưa có thì CHƯA KIỂM, lead chốt 12-25)|curl|FN|
|B-N6 (N2, A1)|`-twice` (theo C1): 1 `h1`, 1 picker, 1 form mua, 1 `sticky-buy`; 0 id trùng; ẩn khối đầu thì khối sau hiện|DOM|FN|
|B-A1 (A1)|Mặc định và `-order`: một `h1`; `-bare`: 0. axe 0 mọi mức trong `.main-product`; Tab đúng thứ tự nhìn thấy; 320 không cuộn ngang|bàn phím, axe|AA|
|C-N1 (N3)|Mặc định, `-order`, `-bare`, `-twice`: đổi hai lần, về lại: giá, nhãn, tồn kho ở MỌI khối, picker, nút mua, thanh dính, `?variant=` khớp HTML máy chủ của biến thể đó; số vùng không đổi; qua cả hết hàng. Module trễ 2 s, đổi 3 lần nhanh: theo lần cuối; lỗi 500: về lựa chọn cũ, có câu báo. `section:load` 3 lần: 1 lần đổi = 1 request|`product-blocks-page.cjs behave change, fast, error, reload`; thêm WebKit, Firefox, `qa-missing-combo` 375|FN|
|C-N2 (N3)|`-nopick`: Add to cart thêm biến thể đang chọn. `-nobuy`: đổi biến thể vẫn cập nhật khối còn lại. 0 `pageerror`. `-nopick`: thanh dính ẩn nút đổi lựa chọn, giữ tên, giá ở 375, không ghi tên biến thể. `-nobuy`: status không nói Sold out (lead chốt 12-25)|`/cart.js`; `cart:nopick` (GHI GIỎ), `change:nobuy`, `sticky:nopick` 375, 1440|FN|
|C-N3 (N3)|Đánh dấu node `custom-liquid` và `div.shopify-app-block` chèn tay: đổi biến thể 2 lần vẫn cùng node. Script FIX-50, FIX-51: PASS như bản trước|`product-app-selling-plan`, `product-app-sold-entry`|FN|
|C-A1 (A1)|Đổi biến thể ở mặc định, `-order`: focus còn ở ô vừa chọn; `[data-status]` nói đang tải, hết hàng như bản trước; axe 0|MutationObserver|AA|
|P1 (P1)|CLS ≤ 0,01 khi đổi biến thể 3 lần; mặc định, `-order`; chặn font|layout-shift gồm `hadRecentInput`|PA|
|P2 (P1)|LCP như cách đo A-P1: tăng ≤ 0,1 s; lúc tải: 0 file JS mới so bản trước|log mạng|PA|
|R1, mỗi task (R1)|theme check 0 lỗi mới so `dev` (thư mục nháp thiếu section thử nên có 2 lỗi sẵn; ở thư mục chính phải 0 error), `validate_theme` sạch; `naming.cjs` FAIL=0 ở năm khối (nháp: `NAMING_ROOT=../VN-003-product`); `stylesheet-comments` 0; grep `product_info`, `product-info__` ở thư mục theme ra 0, mọi khóa mới có nơi dùng. **ĐẠT 2026-12-25 (01-02, 03), đọc code**|lệnh|CR|
|R2, mỗi task|0 setting mới; preset 0 giá trị trùng default; 0 luật lặp `base.css`; §0.5 không P1; diff đúng §6. **ĐẠT 2026-12-25 (01-02, 03), đọc code**|đọc diff|CR|

Tối đa 2 AC mỗi lượt trên trang.

## 10. Câu hỏi đã chốt (12-25)
C1: §3. C2 (người dùng, "có"): commit `templates/product.json` đã chuyển cùng nhánh 01-02, không push. C3: ô tắt thành khối ẩn. C4: B-N5.

## CÒN PHẢI THỬ TRÊN TRANG THẬT
Lệnh: Lịch sử 22:46.
- **KHÔNG chép đè `snippets/sticky-buy.liquid`** (tra 2026-12-26): nháp cũ hơn 70ac0e1d, thiếu khối `@container (width < 15rem)` và chú thích của nó (FIX-56). Chỉ ghép hai luật PRD-30 (nháp dòng 188-190, 236) và chú thích (nháp dòng 104, 106); xong chạy lại `sticky-buy-zoom.cjs`.
- TRƯỚC khi chép code: A-N2 (FN), A-P1 (PA); đo nhiễu `compare --allow-old` phải PASS.
- B-N1 (CR); B-N2, N4 (FI); B-N3, N5, N6 (FN).
- Thử sớm: `sibling.type`, câu nhắc trong editor, gốc khối trống (`:empty`), thẻ bọc app block, CLS; đề xuất FN.
- C-N1 đến N3 (FN); B-A1, C-A1 (AA); P1, P2 (PA).
- FI xem (nợ P2): tồn kho đầu cột dư 16 px; đường kẻ thừa khi cụm `info` hoặc phần sau trống.
- CHỜ NGƯỜI: thao tác khối và app thật trong theme editor; NVDA/VoiceOver.

## Lịch sử
- 2026-12-25: bản đầu.
- 2026-12-25, lead duyệt G2a: C1 theo mặc định (chỉ in khối đầu ĐANG HIỆN; khối sau trống, editor có câu nhắc); C3 ẩn khối, không bỏ; C4 chưa có thẻ quà tặng thì vế đó CHƯA KIỂM. Quyết định 5 của kế hoạch sửa theo mục 2 của file này. Task.00 tách: phần script chuyển dữ liệu (A-N1) viết ngay, thử trên bản sao; phần fixture và số gốc (A-N2, A-P1) chờ PRD-28, PRD-29 commit.
- 2026-12-25, C2: người dùng trả lời "có": commit templates/product.json (bản đã chuyển, kèm nội dung họ đã nhập) cùng nhánh 01-02; chỉ cục bộ, không push.
- 2026-12-25, Task.00 phần script XONG (`tools/qa/product-blocks-migrate.cjs`; A-N1 tự đo ĐẠT, lead chạy lại, chờ CR). LƯU Ý cho 01-02: năm khối mới PHẢI giữ mặc định cũ (`show_tax_note` true, `stock_full_at` 20) vì khối thêm mới có `settings: {}`; trên theme thật chỉ chạy `--write` MỘT lần (section bị xóa cả tám khối trông như chưa chuyển).
- 2026-12-25, T01-02 phần Liquid XONG ở ../VN-003-product (chưa thử trang): theme check 0 lỗi mới, validate_theme 11/11, naming FAIL=0. Lead chốt: khối lặp của picker, nút mua KHÔNG mang data-product-region (bổ sung §3); chấp nhận vòng tìm bản lặp ~9 dòng ở ba khối (snippet Liquid không trả được giá trị, tách chỉ dài thêm). Còn: thêm paragraph giải thích ở khối badges, stock (thay hai câu info đã mất) ở lượt sửa Liquid kế; ba điều phải thử trước tiên trên cửa hàng: section.blocks có gồm khối ẩn không, sibling.type, câu nhắc trong editor. css-builder và js-builder đang chạy ở nháp.
- 2026-12-25 tối, T03 XONG ở ../VN-003-product (assets/main-product.js, 1 dòng code; gzip 1398 → 1399 B), chỉ thử trang tĩnh: JS mới 320 PASS, 0 FAIL ở ba trình duyệt; JS cũ FAIL=60 ở bố cục không có khối info (U2). Bản sao script: tools/qa/.state/f12-js/regions-test.cjs. Lead quyết: (1) ẩn nút đổi lựa chọn của thanh mua dính khi trang không có picker, bằng CSS, làm sau khi FIX-56 commit, thêm sticky-buy.liquid vào File được phép sửa của 01-02; (2) không có nút mua thì status không nói Sold out: giữ nguyên; (3) thứ tự khối đổi trong lúc khách đang mở trang: chấp nhận, tải lại là hết. CHƯA KIỂM trang thật: C-N1 đến C-N3, C-A1, P1.
- 2026-12-25 tối, T01-02 phần CSS XONG ở ../VN-003-product (main-product.liquid), chỉ thử trang tĩnh, ba trình duyệt: mặc định lệch 0 px so bản cũ; 2310 ca thứ tự, ẩn khối: 0 FAIL, khoảng nhỏ nhất 24 px; CSS +470 B/512. Lead nhận luật thêm: hai khối info có nội dung cách ít nhất 8 px. Bản sao script: tools/qa/.state/f12-css/. Phải đo trang thật: gốc khối trống có rỗng hẳn không (:empty), thẻ bọc app block, CLS. P2 ghi nợ, giao FI xem: tồn kho đứng đầu cột dư 16 px; đường kẻ còn hiện khi cả cụm info trống hoặc phần sau đều trống. validate_theme chạy lại sau khi đổi CSS.
- 2026-12-25 21:55, CR T01-02, T03: 0 P0; 1 P1 về cách GHÉP locale (nháp cũ hơn thư mục chính: chỉ ghép khóa editor_repeated_block, bỏ product_info, thêm product_{vendor,badges,title,price,stock}; KHÔNG chép đè). Lead quyết P2: sửa main-product.liquid:67-68 (tách > .shopify-app-block khỏi luật có :has, css-builder), thêm paragraph ở badges và stock (liquid-builder), bước 2 và 7 kéo cả templates/product*.json, ghi file không nguyên tử: chấp nhận vì đã sao lưu. C1 PHẢI THỬ TRƯỚC TIÊN: khối đầu disabled thì section.blocks có gồm nó không; có gồm thì trang mất h1, picker hoặc nút mua. AC A-N1, R1, R2 ĐẠT.
- 2026-12-25 22:05, C1 ĐÃ TRẢ LỜI trên trang thật (/?view=qa-slideshow-disabled: 4 khối, 1 disabled, trang đếm 3): section.blocks KHÔNG gồm khối ẩn, nên ẩn khối đầu thì khối sau vẫn được in. B-N6 vẫn phải thử bằng -twice. Đang sửa hai P2 ở nháp.
- 2026-12-25 tối, hai P2 ĐÃ SỬA ở nháp: luật .shopify-app-block tách riêng; paragraph ở badges, stock (khóa product_badges.paragraph, product_stock.paragraph). CSS +509/512 B: sát trần, luật ẩn nút thanh mua dính đặt ở sticky-buy.liquid, không ở main-product. Trang tĩnh Chromium 0 FAIL, theme check không lỗi mới, validate_theme sạch.
- 2026-12-25 22:46, script tools/qa/product-blocks-page.cjs XONG (P dưới đây; trang tĩnh ba trình duyệt, 4 bản hỏng đều FAIL, chưa chạy trang thật). Đặt QA_BASE=http://127.0.0.1:9239 (WebKit https://127.0.0.1:9242), STORE_PASSWORD; chạy lần lượt.
  1. TRƯỚC khi đổi code: P capture chromium <320|375|768|1440> <default|grid>, và P capture chromium 1440 html.
  2. TRƯỚC khi đổi code, đo nhiễu, phải PASS: cùng các ca với P compare … --allow-old.
  3. Sau bước 6 của §4: P fixtures templates (sinh 7 fixture qa-blocks-*; KHÔNG ghi sớm hơn, code cũ chưa có loại khối), rồi P compare … bỏ --allow-old (B-N2, B-N5).
  4. P behave chromium <320|375|1440> frame:<default|order|bare|nopick|nobuy|twice|twice-hidden|app> (B-N3, N4, N6).
  5. P behave chromium <320|375|1440> frame:hide-<vendor|badges|title|price|stock|picker|buy|description> (B-N4).
  6. P behave chromium <375|1440> <change|fast|error|reload>:<default|order|bare|twice>; change:default --product=qa-missing-combo ở 375; change:default, change:order với webkit, firefox (C-N1).
  7. P behave chromium 375 cart:nopick (GHI GIỎ, tự dọn), change:nobuy (C-N2). 8. app:app rồi product-app-selling-plan.cjs, product-app-sold-entry.cjs (C-N3). 9. sticky:default, sticky:nopick, sticky:nobuy, nojs:default, cls:default, cls:order.
  Lead ghi nhận: qa-action có template riêng, nên vế product.json của B-N2, B-N3 đo trên qa-stock-states. sticky:nopick FAIL tới khi sticky-buy.liquid có luật ẩn nút đổi lựa chọn.
- 2026-12-25 22:52, sticky-buy.liquid ở nháp XONG: không có vùng picker thì ẩn nút đổi lựa chọn và giữ tên, giá ở 375 (+132 B; trang tĩnh 74 PASS, trước sửa 36 FAIL; validate_theme sạch). Đang rà code. File ở nháp gồm cả FIX-56: FIX-56 phải commit trước, bằng bản ở thư mục chính. Trang thật: sticky:nopick ở 375 và 1440.
- 2026-12-25 22:53, sticky-buy.liquid: rà nhỏ 0 P0, P1, P2. Lead giữ: không có picker thì thanh không ghi tên biến thể (cột thông tin cũng không ghi). C2: thêm hành vi này vào docs/sticky-buy-liquid.md. naming.cjs cho thư mục nháp cần NAMING_ROOT=../VN-003-product.
- 2026-12-26, task-planner: đưa các chốt vào AC, LƯU Ý; thêm mục thử trang thật.
- 2026-12-26 12:21, bốn script §5 XONG (js-builder, HTML tĩnh): đọc mọi vùng info, bản cũ bỏ sót vùng thứ hai bị giữ, bản mới bắt được; chạy được cả code cũ. Mốc HTML cũ của prd19b, prd19c không so được với năm khối mới: dùng `product-blocks-page.cjs`. 
- 2026-12-26 12:19–12:29, Task.00 ĐẠT, code cũ trên `dev` 924da225: **A-N2** Chromium 320, 375, 768, 1440 × default, grid và HTML 11 biến thể; đo lại lệch 0 px, ảnh 0,000 % (số gốc `tools/qa/.state/f12-before`; một dòng 403 của khung lỗi Chrome ở 320 grid không lặp lại). **A-P1** `/products/qa-action`, theme dev + proxy, `BLOCK=theme`, 5/5 lượt hợp lệ: di động Perf 94, LCP 2.750 ms (2.747–3.501), CLS 0; máy tính Perf 98, LCP 915 ms, CLS 0,001; A11y 100. LCP di động > 2,5 s có sẵn: đợt refactor. §4 bước 2: JSON cửa hàng = máy 134/134. Bước 3: sao lưu `tools/qa/.state/backup-20261226-f12` (sha1.txt).
- 2026-12-26, §4 bước 4, 5 ĐẠT: liquid-builder ghép vào thư mục chính (10 file bằng nháp; `sticky-buy` chỉ 4 chỗ, giữ FIX-56; locale chỉ khóa PRD-30; validate_theme 13/13). Script `--write` 37/38 file, `--verify` FAIL=0, chạy lại 0 đổi, 0 chuỗi `_product-info`; theme check 276 file 0 lỗi.
- 2026-12-26 12:33, bước 6, 7 ĐẠT: theme dev bật, 6 trang 200, 0 lỗi tải lên; JSON cửa hàng = máy 141/141 (B-N1 ĐẠT). Code-reviewer phần ghép: B-N1, R1, R2, R3 (đọc code), R4 ĐẠT, 0 P0/P1. P2 còn mở: `prd19d-action.cjs:569` vẫn PASS khi mọi vùng info, buy biến mất, `prd19c` chưa bắt info 5 còn 4 (so số vùng trước, sau). C2 phải sửa: `impact-map.md:281, 415, 416, 455`, `codebase-map.md:64, 66, 108`.
- 2026-12-26 12:36, trang thật Chromium: **B-N2, B-N5 ĐẠT** (320, 375, 768, 1440 × default, grid: lệch ≤ 0,5 px, ảnh ≤ 0,1 %; HTML 11 biến thể như trước). **B-N3, B-N4 ĐẠT** ở 375, 1440, 320: default, order, bare, nopick, nobuy, twice-hidden, app (chưa chạy hide-*). **B-N6 KHÔNG ĐẠT, vòng 1:** `twice` ra 2 h1, 2 picker, 2 form, 2 sticky, id trùng ở cả ba bề rộng: so `sibling.type == '_product-…'` không khớp (title:20, picker:46, buy:32). 
- 2026-12-26 12:36–12:44, trang thật Chromium 375, 1440: **C-N1** change, fast, error, reload × default, order, bare ĐẠT, và `qa-missing-combo` 375; **C-N2** cart:nopick, change:nobuy, sticky default, nopick, nobuy ĐẠT; app:app, nojs, **P1** cls default, order ĐẠT. `twice` không chạy hết (cùng lỗi B-N6). Dòng 403 `chrome-error://` rải rác: có cả trên code cũ, chạy lại thì hết, 10 lượt dò không ra URL; không thuộc PRD-30.
- 2026-12-26 12:46, **nguyên nhân B-N6 (đo bằng khối thử tạm, đã xóa):** trong `section.blocks`, mọi theme block có `type` = `@theme`, `settings`, `name` rỗng, `increment` tách riêng từng khối; chỉ `id` dùng được. `"limit"` ở khối của section: Shopify từ chối ("'limit' is not a valid attribute"). Lead chốt cách làm C1 (hành vi giữ nguyên): `main-product.liquid` capture `content_for 'blocks'`, dùng dấu chú thích HTML quanh h1, picker, nút mua để giữ bản đầu, thay bản sau bằng câu nhắc; bỏ ba vòng tìm. Cách bị loại: đoán theo tiền tố `id` (mong manh, id do editor đặt); ẩn bằng CSS hoặc JS (id, form vẫn trùng trong HTML); cho phép lặp (id trùng, hai form, nới AC a11y).
- 2026-12-26 12:59, liquid-builder sửa B-N6 (bốn file): `twice` 375, 1440 còn 1 h1, 1 picker, 1 form, 1 sticky, 0 id trùng; change, fast, reload `twice` chạy hết, 0 FAIL; `twice-hidden`, compare 375 default, 1440 grid, html, frame:app, app:app 0 FAIL; 0 dấu trong HTML, cột 63.126 → 63.114 B; validate_theme 4/4. Còn 1 FAIL là lỗi SCRIPT (thẻ bọc rỗng của bản lặp bị gọi "other"): js-builder đang sửa. naming: FAIL có sẵn ở `main-product` (3), `_product-variant-picker` (5), chấp nhận: file cũ giữ tên cũ. Theme dev trả 500 khoảng 35 s (12:54:30) vì file thử của agent lên sai thứ tự, đã hết. Code-reviewer rà bản sửa: K1–K5 ĐẠT, 0 P0/P1. Đang chạy: a11y-auditor B-A1, C-A1. Script XONG 13:08 (nhận khối qua id thẻ bọc, đếm vùng trước và sau; bản cũ PASS sai ở ca vùng biến mất). **Lượt trang thật kế, sau a11y:** `frame:twice` 320, 375, 1440 · `frame:hide-*` 8 khối 375 · `prd19c-support.cjs pickup` · `prd19d-action.cjs barvariant` · change:default, change:order, change:twice WebKit (9242), Firefox · `sticky-buy-zoom.cjs bar` ba trình duyệt · C-N3 hai script app · P2 LCP (`docs/perf/prd30-after`) · editor thật qua Chrome.
- 2026-12-26 13:06, tài liệu C2 lượt 1 XONG (14 file, D1–D5 ĐẠT). **Lượt cuối trước khi commit tài liệu:** điền kết quả B-N6, B-A1, C-A1, P2, WebKit, Firefox, hide-* (dòng trạng thái năm tài liệu khối, cuối mục 3.6 `main-product-liquid.md`); nơi gọi cũ ở `product-badges-liquid.md:4, 19`, `product-price-liquid.md:70`, `product-stock-liquid.md:4, 18`, `en-default-json.md:253, 257`, `en-default-schema-json.md:218–227, 311`.
- 2026-12-26 13:22, a11y-auditor, trang thật Chromium, 6 bố cục × 375, 1440: **C-A1 ĐẠT** (64/64 focus ở ô vừa chọn, một câu trạng thái mỗi lần, axe 0). **B-A1 ĐẠT** theo AC gốc: một h1 (bare 0), 0 id trùng, axe 0 mọi mức, Tab hai chiều đúng thứ tự ở cao 600, 900, 0 điều khiển bị che hết, 320 không cuộn ngang. Vế lead thêm để dò, chữ 200 %: 1440 đạt; 320, 375 KHÔNG ĐẠT vì header (backlog dòng 146) và `.product-form__submit` (`product-form.liquid:173`), hai file PRD-30 không đổi, chưa đo lại trên code cũ → FIX-64. CHỜ NGƯỜI: NVDA/VoiceOver.
- 2026-12-26 13:48, lead chạy trang thật (theme dev, WebKit qua 9242): `frame:twice` 320, 375, 1440 PASS (script mới) · `hide-*` 8 khối ở 375, stock và title ở 1440 ĐẠT (hai ca có dòng 403 `chrome-error` là nhiễu có sẵn) · WebKit change default, order, twice × 375, 1440, frame:order, sticky:nopick PASS · Firefox cùng các ca: mọi phép hành vi PASS; phép "0 lỗi console" đỏ vì cookie và script của Shopify trên 127.0.0.1, dò riêng 4 trang (3 trang đổi 3 lần, nopick chỉ tải) 0 lỗi của theme · `sticky-buy-zoom bar` ALL PASS ba trình duyệt · C-N3: selling-plan, sold-entry PASS (Chromium) · `prd19c pickup`, `prd19d barvariant` FAIL=0.
- **P2 ĐẠT:** `/products/qa-action` di động, 15 lượt gộp (5 + 10; đợt đầu 5 lượt ra 2.908 nên đo thêm, cách tính chốt trước khi đo): LCP trung vị 2.770 ms so 2.750 (+20), CLS 0, A11y 100; hai đợt đầu trước/sau cùng 62 request, danh sách file như nhau, HTML +0,2 KB. Máy tính: 5 lượt đầu ra 1.018 so 915 (+103 ms, VƯỢT ngưỡng 100; lead ghi ĐẠT là sai, git-branch-manager phát hiện), đo thêm 10 lượt lúc 13:55, gộp 15 lượt: trung vị 968 ms (+53, 875–1.270), Perf 97, A11y 100: ĐẠT. Không đo xen kẽ. LCP di động > 2,5 s có sẵn, thuộc refactor.
- `unit-price.cjs places` FAIL 2 (giỏ, ngăn kéo giỏ: 21.600 thay vì 24.000): KHÔNG phải lỗi, giảm giá thử "QA product discount" 10 % đang bật, `/cart.js` trả đúng 21.600; script ghi cứng giá gốc.
- 2026-12-26 13:50, theme editor thật (lead, Chrome, template `qa-blocks-order`, rồi Undo hết, không Save): đủ tên khối, "Add block" có ảnh xem trước; thêm trùng tiêu đề, picker, nút mua: chỉ bản đầu ra trang, chỗ bản thừa hiện câu `editor_repeated_block`, chọn được bản thừa (khung nằm ở câu nhắc), xóa được; ẩn nút mua đầu thì bản sau lên thay; đổi Red ra Notify me, Out of stock, nhãn Sold out; 0 lỗi console của theme. Template `product` của qa-action: chỉ xem, đúng thứ tự. Kéo: công cụ không kéo được, CHỜ NGƯỜI.
- 2026-12-26 13:53, commit 33258459 (t01-02), d5dbbeb2 (t03), hai nhánh phải merge cùng nhau. **NỢ KIỂM:** B-N5 vế thẻ quà tặng: `/products.json` của cửa hàng không có sản phẩm thẻ quà tặng; cần người dùng tạo một sản phẩm, trả ở mốc template. Lead để nợ theo quyền "chọn theo đề xuất", báo người dùng.
- 2026-12-26, người dùng quyết: tên hãng GIỮ màu token như hiện nay, không theo `#74767A` của thiết kế ("được"). Câu hỏi đã đóng, không hỏi lại.
