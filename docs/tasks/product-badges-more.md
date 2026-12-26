# product-badges-more — kế hoạch task (mã PRD/FIX: lead cấp)
Nguồn: `docs/plans/product-badges-more.md` (chốt 2026-12-26); không spec, không Figma. task-planner, 2026-12-26. Trạng thái: ĐÃ DUYỆT (lead).

## 0. Tóm tắt
**Đường: đầy đủ, cỡ L.** Sửa snippet dùng chung (thẻ có 8 nơi gọi), đọc dữ liệu product/variant, nhãn đổi theo biến thể (trần file 20 KB); không JS.
**Rủi ro perf:** (a) ảnh LCP: không, nhãn chỉ phủ lên ảnh, không đổi ảnh hay `loading` · (b) JS lúc tải: không, 0 dòng JS · (c) xê dịch: CÓ, đổi biến thể làm dòng "% giảm" hiện/mất, hàng giá có thể xuống dòng · (d) nạp mọi trang: CÓ, CSS vào bundle chung, thẻ in tới 24 lần mỗi trang → perf-auditor: **có**, chỉ ở Task.06.

| Task | Áp dụng | Agent | File chính | Ước tính* | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 (gồm 05) | có | liquid-builder | 2 snippet nhãn, card, giá, 2 nơi gọi, locale | 0,5 ngày | không | `feat/<mã>-product-badges-more-t01` |
| 02 | có | css-builder | stylesheet của 3 snippet | 0,25–0,5 ngày | 01 | `…-t02` |
| 03 | N/A | | HTML máy chủ đã thay cả vùng khi đổi biến thể (mục 2) | | | |
| 04 | N/A | | không trạng thái mới phía trình duyệt; ca đổi biến thể kiểm ở T01-N2 | | | |
| 05 | gộp vào 01 | | 2 khóa locale, chỉ có một ngôn ngữ (`en.default.json`) | | | |
| 06, 07 | có | perf-auditor, a11y-auditor | không sửa code | 1 lượt mỗi agent | 02 | |

*Ước tính ban đầu, chưa hiệu chỉnh.

**Cách dùng chung** (`render` chỉ in ra, nhưng `capture` bọc `render` thì nhận được chữ):

| Lựa chọn | Được | Mất |
|---|---|---|
| **A. Mở rộng `product-badges` cho cả thẻ + snippet mới `sale-label` chỉ in chữ giảm giá (chọn)** | một phép tính cho 4 chỗ (nhãn và giá, ở thẻ và trang sản phẩm); `product-card.liquid` ngắn đi khoảng 25 dòng, bớt nhánh `if/case` | thêm 1 file; mỗi thẻ thêm 2–3 lần `render` |
| B. Viết riêng ở thẻ | ít file | bản sao thứ hai của New, tag, metafield; thẻ đang ở LiquidComplexity 120/120 (`docs/refactor-backlog.md:38`), thêm là có cảnh báo |

## 1. AC block → AC task
| AC block | AC task |
|---|---|
| B1 | T01-N1, N2, N3, N4 |
| B2 | T01-N5, T02-N1, N2 |
| B3 | T02-N1, A1, T07-A1, A2 |
| B4 | T02-P1, P2, T06-P1, P2 |

## 2. Nơi in và nơi cập nhật (Grep 2026-12-26, khớp `docs/impact-map.md:653`)
| Nơi | Cập nhật thế nào | AC |
|---|---|---|
| Thẻ: `main-collection:208`, `main-cart:149`, `product-recommendations:69`, `recently-viewed:11`, `collection-tabs:92`, `collection-tab-cards:14`, `shop-the-image:78`, `_product-style-with:46` | HTML máy chủ. Đổi màu (`product-card.js:149-161`) chỉ thay ảnh, link, lưới cỡ; giá và nhãn tính theo `product` nên đứng yên là ĐÚNG | N3 |
| Trang sản phẩm: `_product-badges:16`, `_product-price:31` | `main-product.js` thay từng vùng `data-product-region="info"` theo THỨ TỰ | N2, R2 |
| Quick view: `quick-view:131` | `quick-view.js` `render()` thay cả nội dung; không có nhãn ở đây | N2 |
| `sticky-buy:63`, `cart-line-edit:46` | cũng gọi `product-price`; kế hoạch không nêu → KHÔNG hiện (mục 5, câu 1) | N4 |
| Tìm kiếm nhanh: `search-result-card:37` | thẻ riêng, không giá gốc, không nhãn: ngoài phạm vi | |

**Va chạm trên thẻ:** ô màu ở góc trên phải ảnh (cấu hình cửa hàng: `card_swatch_position: image_top_right`) · nút "+", kính lúp ở góc dưới phải · khung ảnh `overflow: hidden` cắt nhãn quá cao · hàng giá hẹp ở 320 → T02-N1, N2, A1.

## 3. Chi tiết

### Task.01 (gồm 05) — Liquid, chữ
**Vào:** kế hoạch mục 1.
**Làm:**
- `snippets/sale-label.liquid` (mới): tham số `item` (variant hoặc product), `type` (`percentage`, `amount`, `text`, `off`). Chỉ in chữ, dùng khóa `badge_percent_off`, `badge_amount_off`, `badge_sale`. Không giảm, `off`, hoặc phần trăm làm tròn ra 0: không in gì.
- `product-badges.liquid`: thêm `product` (bắt buộc), `item` (thay `variant`), `is_card`. Thứ tự: Sold out, Sale → tùy chỉnh → New; thẻ tối đa 2 nhãn tổng cộng, trang sản phẩm in đủ. `is_card` giữ đúng HTML thẻ hôm nay (`div.product-card__badges…`, `span.product-card__badge…`, hết hàng thì bỏ Sale); trang sản phẩm vẫn in cả hai. Modifier mới: `--new`, `--custom`.
- `product-card.liquid`: `:89-106` và `:379-389` thay bằng một `capture` + `render`; "% giảm" trong `.product-card__price`, sau giá gốc, chỉ ở nhánh không phải "From …".
- `product-price.liquid`: tham số `show_saving` (mặc định tắt); chỉ `_product-price` và `quick-view` bật.
- Khóa mới: `product_card.badge_new` = "New"; `product_card.discount` = "Discount" (nhãn ẩn trước "-20%", cùng kiểu "Regular price"). Đã grep: cả hai chưa có trong `en.default.json`.

**KHÔNG:** CSS (task 02), JS, `config/`, `badge_preorder_show`, gộp giá của thẻ vào `product-price`.
**File được phép sửa:** `snippets/sale-label.liquid` (mới), `snippets/product-badges.liquid`, `snippets/product-card.liquid`, `snippets/product-price.liquid`, `blocks/_product-badges.liquid`, `blocks/_product-price.liquid`, `sections/quick-view.liquid`, `locales/en.default.json`, `docs/plans/product-badges-more.md`, `docs/tasks/product-badges-more.md`.

**LƯU Ý:**
1. Rút gọn chữ (`truncate: 24`) TRƯỚC, `escape` SAU; ngược lại sẽ cắt giữa `&amp;` (L5, `security.md` mục 3).
2. So tiền tố bằng `slice` từ đầu chuỗi, hai vế `downcase`, `strip`; `contains` sẽ nhận nhầm `my-badge:x`. Tiền tố trống mà không chặn thì MỌI tag thành nhãn.
3. Metafield: chỉ nhận `type` là `single_line_text_field` hoặc `list.single_line_text_field`, đọc `.value` (kiểu list trả về mảng). Kiểu khác không in gì.
4. `published_at` là chuỗi thời gian (tài liệu Shopify): đổi cả hai vế sang giây `%s`; trống hoặc ở tương lai thì không New.
5. Vùng `info` ghép theo thứ tự: gốc `.b-product-badges` luôn được in, kể cả khi tổ hợp không có biến thể (`item` trống: không Sold out, Sale, New; nhãn tùy chỉnh vẫn hiện).
6. Không mở thẻ HTML trong `if` rồi đóng ở `if` khác: `capture` các `span` trước, rồi in trọn từng nhánh.

**Cách thử không sửa dữ liệu cửa hàng:** sản phẩm có tag `badge:`, metafield `custom.badge`: CHƯA TRA.
- *Setting thật:* `tools/qa/settings-audit-push.cjs` đẩy setting thử lên theme chưa xuất bản, repo không đổi. Đặt tiền tố `QA-` thì mọi sản phẩm tag `qa-test` ra nhãn "test".
- *Dữ liệu bẩn:* `sections/qa-badges.liquid` (gitignored) = bản sao máy sinh từ hai snippet nhãn, chỉ thay `product.tags`, `type`/`value` của metafield và `settings.badge_*` bằng giá trị thử. Phần còn lại phải trùng từng dòng (nộp diff).
- *Giá:* `qa-unit-price` có `500 ml` 120.000 (gốc 150.000, giảm 20 %); `1 L` không giảm.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Mỗi setting đổi được kết quả ở thẻ (`/collections/qa-test`) VÀ trang sản phẩm | Setting thật, đổi từng cái: New bật/tắt; số ngày 100 rồi 1 với sản phẩm đăng 2–99 ngày trước (có, rồi mất); tùy chỉnh bật/tắt; nguồn tag ra "test", metafield ra 0 (sản phẩm chưa có metafield); tiền tố `QA-` ra "test", trống ra 0; cạnh giá của `qa-unit-price`: "-20%", "Save …", không có. `qa-sold-out`: có Sold out, 0 New. Sai 0 | functional-qa | bảng lượt × nơi | B1 |
| AC-T01-N2 | N | `qa-unit-price`, trang sản phẩm và quick view, đổi `1 L` → `500 ml` → `1 L` → `500 ml`: "-20%" không có, có, không có, có | Setting mặc định; đọc `.product-price` sau mỗi lần thay vùng; 4/4 bước đúng ở cả hai nơi, 0 lỗi console | functional-qa | nhật ký từng bước | B1 |
| AC-T01-N3 | N | Cùng một sản phẩm có cùng nhãn và "% giảm" ở lưới bộ sưu tập, tab vừa bấm của collection-tabs, "Recently viewed"; bấm ô màu khác trên thẻ thì hai chuỗi đó không đổi | So `textContent` của khối nhãn và khối giá; 0 khác. Không tính: thẻ tìm kiếm nhanh | functional-qa | bảng chuỗi | B1 |
| AC-T01-N4 | N | Ba setting New, tùy chỉnh, cạnh giá đều tắt: HTML thẻ, `.b-product-badges`, `.product-price` như bản trước | Setting thật; `product-card-html-snap.cjs --diff` trên `/collections/all`: 0 thẻ khác. Hai khối kia ở 3 sản phẩm (giảm, hết hàng, thường), gộp khoảng trắng: 0 khác. Setting mặc định: thanh dính và hộp sửa dòng giỏ có 0 "% giảm" | functional-qa | đầu ra diff | B1 |
| AC-T01-N5 | N | Tag và metafield luôn in thành chữ, tối đa 2 nhãn, mỗi nhãn ≤ 24 ký tự (tính cả "...") | Fixture `qa-badges`, mỗi ca một lượt in: `badge:<svg onload=alert(1)>`, `badge:"A" & 'B'`, `BADGE:  Best seller `, `badge:`, `my-badge:x`, tag 255 ký tự liền; metafield chuỗi, mảng 3 phần tử, trống, kiểu `json`. 0 phần tử lạ trong nhãn, 0 hộp thoại, 0 `&amp;amp;`; `badge:`, `my-badge:x`, `json` ra 0 nhãn | security-engineer | HTML từng ca, diff bản sao | B2 |
| AC-T01-A1 | A | Mỗi "-N%" cạnh giá có nhãn ẩn "Discount" đứng ngay trước (1.3.1); Sale và New là chữ, không chỉ màu (1.4.1) | Đọc code + HTML ở thẻ, trang sản phẩm, quick view: 3/3 | code-reviewer | file:dòng | B3 |
| AC-T01-P1 | P | Thẻ không nặng thêm về logic | `product-card.liquid` < 1.171 dòng, số cảnh báo `theme check` của file không tăng so với HEAD; vòng tag `break` khi đủ 2 nhãn, không chạy khi tùy chỉnh tắt; 0 vòng qua `variants` thêm mới | code-reviewer | số trước/sau, file:dòng | B4 |
| AC-T01-R1 | R | Một nơi tính: `compare_at_price \| round` chỉ còn trong `sale-label.liquid` (snippets, blocks, sections); luật §0.5 mục 1–5 không có P1 | grep + bảng luật | code-reviewer | grep | DoD |
| AC-T01-R2 | R | Đúng phạm vi: chỉ file trong danh sách; `config/` 0 thay đổi mới; tên file mới FAIL=0; `theme check` 0 lỗi; mỗi biến thể có cùng số phần tử `data-product-region="info"` | `git diff --stat`, `naming.cjs check snippets/sale-label.liquid`, `theme check`, `validate_theme`, đọc hai block | code-reviewer | đầu ra lệnh | DoD |

**Lượt kiểm:** code-reviewer, security-engineer → functional-qa. **Bàn giao:** class `product-card__badge--new/--custom`, `product-badges__badge--new/--custom`, `product-card__price-saving`, `product-price__saving`; fixture `qa-badges`.

### Task.02 — CSS
**Vào:** class của task 01.
**Làm:**
- Màu `--new` (`--stf-badge-new-*`) và `--custom` (`--stf-badge-hot-*`): MỘT luật cho cả hai class (thẻ, trang sản phẩm), đặt ở `product-badges.liquid`.
- Nhãn dài xuống dòng trong khung; nhãn và ô màu góc trên phải không đè nhau.
- "% giảm": dùng màu chữ của khối giá, không tự đặt màu.

**KHÔNG:** đổi markup, `base.css`, gộp luật nhãn chung (FR-PB-1 chờ chủ dự án), đổi cỡ ô màu hay nút.
**File được phép sửa:** `snippets/product-badges.liquid`, `snippets/product-card.liquid`, `snippets/product-price.liquid` (chỉ stylesheet và ghi chú CSS), `docs/tasks/product-badges-more.md`.

**LƯU Ý:**
1. Nhãn và ô màu cùng `position: absolute`, cùng `max-width: calc(100% - 2 × inset)` (`:698-707`, `:760-765`): thêm New là chạm nhau. Gợi ý: chia đôi bề rộng khi thẻ có ô màu trên ảnh.
2. `.product-card__media` cắt phần tràn: nhãn quá cao mất chữ mà không báo lỗi (C3, C14: `overflow-wrap: anywhere`).
3. Hàng giá đã `flex-wrap`. Ước tính ở 320 px, 2 cột, còn khoảng 112 px cho chữ: "% giảm" thường xuống dòng, thẻ cao thêm một dòng chữ. Chấp nhận; thẻ cùng hàng tự cao bằng nhau, không ép một dòng.
4. Không dùng màu nền nhãn làm màu chữ "% giảm": trượt tương phản ở scheme tối.

"Bộ đủ nhãn" (đổi 2026-12-26: thẻ tối đa 2) = hai ca: Sale + "Best seller"; Sale + nhãn 24 ký tự có dấu cách: script Playwright chèn các `span` (class của task 01) vào khối nhãn của thẻ thật ở `/collections/all`; ghi handle thẻ đã dùng. T02-N2, A1 chèn cùng cách.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | Bộ đủ nhãn, chữ 100 %, nhãn góc trên trái: không đè ô màu, nút "+", kính lúp; không bị khung ảnh cắt | 320, 375, 1440 (hover ở 1440) × ngang, dọc × nhỏ, vừa; thẻ có 3 ô màu trên ảnh. Phần giao giữa các hộp = 0 px²; mọi nhãn nằm trọn trong `.product-card__media`. Không tính: nhãn góc trên phải cùng ô màu góc trên phải (đã đè từ trước) | design-fidelity-qa | bảng số + ảnh | B2, B3 |
| AC-T02-N2 | N | Nhãn 24 ký tự liền không dấu cách và "% giảm" không làm vỡ thẻ | 320: `scrollWidth ≤ clientWidth` ở thẻ, khối nhãn, khối giá; trang 0 cuộn ngang; đáy các thẻ cùng hàng lệch ≤ 1 px | design-fidelity-qa | số đo + ảnh | B2 |
| AC-T02-P1 | P | CSS thêm ≤ 1,5 KB, đo bằng css-size.cjs, đã nén (người dùng duyệt 2026-12-26 21:36; QC7) | `node tools/qa/css-size.cjs` trước/sau | code-reviewer | hai số | B4 |
| AC-T02-P2 | P | Khối nhãn và giá tự gây CLS ≤ 0,01 lúc tải (QC1) | `/collections/qa-test` và `/products/qa-unit-price`, 375 và 1440, `gate.cjs` | design-fidelity-qa | đầu ra lệnh | B4 |
| AC-T02-A1 | A | Chữ gốc 200 % ở 375, và 320, thẻ không có ô màu trên ảnh, Sale + "Best seller", cỡ nhỏ và vừa: 0 chữ bị cắt, 0 px² chữ bị nút "+" che (1.4.4); tâm nút "+" vẫn trả về nút | `card-text-zoom.cjs zoom --vw=375`, so hộp chữ từng nhãn với `.product-card__media`; `elementFromPoint` | a11y-auditor | số đo + ảnh | B3 |
| AC-T02-R1 | R | 0 khai báo lặp `base.css` (mục 7, 8) hoặc luật nhãn có sẵn; 0 mã màu viết cứng; markup không đổi; `theme check` 0 lỗi | bảng đối chiếu khai báo, `git diff` | code-reviewer | bảng | DoD |

**Lượt kiểm:** code-reviewer → design-fidelity-qa → a11y-auditor (chung lượt với 07). **Bàn giao:** hai bản trước/sau cho 06.

### Task.06 — perf (perf-auditor)
- **AC-T06-P1:** home, collection, product × mobile, desktop, trung vị 5 lượt đo xen kẽ trước/sau (`lighthouse-ab-local.cjs`), setting mặc định: mỗi ô Performance ≥ 91, hoặc không thấp hơn bản trước quá nhiễu đo (Q0); CLS mỗi ô không tăng quá 0,005. Bằng chứng: bảng 6 ô. (B4)
- **AC-T06-P2:** đổi biến thể `1 L` ↔ `500 ml` ở `/products/qa-unit-price`, 375 và 1440: tổng `layout-shift` (tính cả lần có `hadRecentInput`) ≤ bản trước + 0,01 (QC1). Bằng chứng: số từng lần đổi. (B4)

### Task.07 — a11y (a11y-auditor)
- **AC-T07-A1:** axe 0 vi phạm mọi mức trong `.product-card`, `.b-product-badges`, `.product-price` ở collection, product, quick view, 375 và 1440. (B3)
- **AC-T07-A2:** tương phản đo từ computed style (1.4.3, QC2) ≥ 4,5:1: New, tùy chỉnh ở màu mặc định (tính tay khoảng 6,9 và 7,0); "% giảm" trên mọi color scheme. (B3)
- **AC-T07-A3** (CHỜ NGƯỜI, mốc template): NVDA/VoiceOver đọc giá theo thứ tự giá giảm, giá gốc, Discount. (B3)

## 4. Rủi ro
- **2 nhãn tùy chỉnh ở chữ 200 % có thể cao hơn ảnh thẻ** (ước tính khoảng 220 so với 206 px ở 375, chưa đo) nên A1 dùng 1 nhãn. Muốn chắc chắn với 2: câu 2.
- New tính lúc máy chủ dựng trang; bộ nhớ đệm có thể làm nhãn mất chậm hơn mốc ngày.
- Giá trên thẻ lấy giá thấp nhất và giá gốc thấp nhất của các biến thể (tài liệu Shopify). Hai số có thể khác biến thể, nên "% giảm" khớp hai số đang hiện, không chắc khớp một biến thể. Có từ trước với nhãn Sale.

## 5. Câu hỏi mở (lead trả lời; không trả lời thì theo mặc định)
1. "% giảm" ở thanh mua dính và hộp sửa dòng giỏ? Mặc định: không (kế hoạch chỉ nêu trang sản phẩm, quick view).
2. Trên thẻ dưới 48em chỉ hiện 1 nhãn tùy chỉnh? Mặc định: vẫn 2, theo kế hoạch.
3. Thẻ hiện "From …" (`card_show_price_range`) có in "% giảm"? Mặc định: không.
4. Phần trăm làm tròn ra 0: mặc định không in ở giá, và nhãn Sale kiểu phần trăm cũng thôi in "-0%" (đổi nhỏ so với hôm nay).
5. Sửa chữ trong `en.default.schema.json`: `:1395` "For example badge best seller" không nói rõ cú pháp, không nhắc `custom.badge`; `:71` block tên "Sold out and sale badges" sẽ thiếu nghĩa. Đề xuất: làm ở đường siêu nhanh sau task 01. Mặc định: chưa làm.

## Lịch sử
- 2026-12-26: tạo.
- 2026-12-26 17:13: lead duyệt; câu 1–4 theo mặc định; câu 5 chờ người dùng (chữ trong locales schema). Chấp nhận Task.01 dài hơn trần: tách nhãn và giá sẽ sửa cùng file hai lần. Thử setting: chạy theme dev từ thư mục nháp, KHÔNG dùng settings-audit-push.cjs (theme 193039761704 đã bị gỡ).
- 2026-12-26 17:19: Task.01 builder xong ở nháp (product-card.liquid 1.171 → 1.150 dòng; validate_theme 8/8). Lead giữ: "% giảm" vẫn hiện khi tắt giá gốc trên thẻ và khi hết hàng, vì có setting riêng để tắt. Đang chạy: code-reviewer (bản chụp scratchpad/badges-t01), css-builder Task.02.
- 2026-12-26 17:23: code-reviewer Task.01: 0 P0/P1. Sửa sau khi css-builder trả file (cùng product-badges.liquid): bỏ `| compact` ở nhánh metafield (for lặp được chuỗi đơn), chú thích số 255, sinh lại fixture. Không làm: lọc trước vòng tag (chưa đo thấy chậm; T06-P1 đo), gộp khối "% giảm" hai nơi (thêm một render mỗi thẻ). Chi phí: tối đa 3 render mỗi thẻ, 72 mỗi trang 24 thẻ.
- 2026-12-26 17:27: css-builder Task.02 vòng 1: L1, L2, L4 đạt trên trang tĩnh. Lead trả lại: (1) chia chỗ với ô màu CHỈ khi thẻ có từ 2 nhãn hoặc có nhãn tùy chỉnh, thẻ chỉ có Sale hay Sold out giữ như cũ; (2) chữ 200 %, 375: nút "+" không che chữ nhãn (WCAG 1.4.4). CSS +1.082 byte, trần 0,7 KB: chốt sau vòng 2.
- 2026-12-26 17:33: Task.02 vòng 2: V1, V2, V3, V5 đạt trên trang tĩnh. CSS +1.372 byte (trần 717). Còn: 320 px, chữ 200 %, Sale + New + "Best seller": nút "+" che 645–681 px² chữ (nhỏ), 2.216–2.225 (vừa); 4 nhãn ở 375, 200 %: đè 385–825 px². Lead DỪNG sửa CSS: gốc là số nhãn trên thẻ (tối đa 4). Đề xuất người dùng: thẻ tối đa 2 nhãn, ưu tiên Sold out/Sale → tùy chỉnh → New; trang sản phẩm vẫn in đủ. CHỜ NGƯỜI DÙNG.
- 2026-12-26 17:35: người dùng chọn A (thẻ tối đa 2 nhãn). Đổi thứ tự, bộ thử, A1. Task.02 vòng 3: làm lại CSS theo giới hạn mới.
- 2026-12-26 17:49: Task.02 vòng 3 (thẻ tối đa 2 nhãn): W1, W2, W3, W6 đạt trên trang tĩnh; W4 mới đọc code, chưa render. CSS +1.365 byte thô, +216 gzip (trần 717 thô): chia chỗ với ô màu 717, chữ phóng to 345, màu 283. CHỜ NGƯỜI DÙNG duyệt trần 1,4 KB. Còn hở ở chữ 200 %: 320 px có 3 ô màu góc trên phải, Sale + "Best seller": "+" che 681 px² (nhỏ), 302 (vừa, 1 chữ bị cắt); nhãn 24 ký tự: 651–908 px² ở 375, tới 3.116 ở 320.
- 2026-12-26 17:51: người dùng "Đồng ý" nâng trần CSS lên 1,4 KB thô (đo 1.365). T02-P1 dùng trần này. Đã báo hai chỗ còn hở ở chữ 200 % (320 px có 3 ô màu góc trên phải; nhãn dài 24 ký tự); a11y-auditor chấm mức ở lượt trang thật.
- 2026-12-26 17:53: code-reviewer Task.02 vòng 3: 0 P0/P1, 3 P2 (chú thích thứ tự luật sai; @container chưa đặt tên; câu {% doc %} dễ hiểu nhầm), đang sửa. validate_theme 3/3. Liquid mới đọc code: W4/H1–H3 phải render ở lượt trang thật bằng fixture qa-badges. Impact-map (C2): sửa dòng product-badges (:416), thêm sale-label (R3), product-card thành size container khi có 2 nhãn (R3).
- 2026-12-26 17:57: đã sửa 3 P2; trang tĩnh ba trình duyệt như vòng 3; CSS +1.388 byte. Gộp vào scratchpad/draft-all cùng ba block kia. Chờ lượt trang thật.
- 2026-12-26 18:07: TẠM DỪNG theo yêu cầu người dùng trước lượt trang thật. Code đã rà, đã gộp: tools/qa/.state/drafts-20261226 (README trong đó).
- 2026-12-26 20:21: trang thật (Chromium). AC-T01-N1 ĐẠT: 13/13 lượt setting, 19 thẻ và 2 trang sản phẩm mỗi lượt, đủ hai lần đọc liền đúng. Thẻ in From (khoảng giá bật, nhiều mức giá) không có % giảm, theo kế hoạch dòng 52; tắt khoảng giá thì ra -20% và Save 30.000₫. AC-T01-N4 ĐẠT: ba setting tắt, 24 thẻ và 9 khối ở 3 sản phẩm khác 0 (bản cũ và mới đều xác nhận bằng CSS đang phục vụ); setting mặc định: thanh dính và hộp sửa dòng giỏ 0 % giảm, trang sản phẩm có -20% làm đối chứng. Script bf-run.cjs, which-leg.cjs (scratchpad). Đang chạy N2, N3.
- 2026-12-26 20:26: functional-qa: N2 ĐẠT (4/4 bước × trang sản phẩm và quick view × Chromium, Firefox; bấm nhanh vẫn đúng; 0 lỗi console của theme). N3 ĐẠT (Chromium): 40 sản phẩm chung lưới và tab, 5 sản phẩm chung cả Recently viewed, 0 khác; 16 lần bấm ô màu không đổi chuỗi. Ca hết hàng ở tab phải thêm sort_by vào request vì qa-sold-out không nằm trong 12 thẻ đầu: lead chấp nhận, HTML vẫn do máy chủ in. P2 chuyển Task.07: chuỗi DOM dính liền SaleNew, 150.000₫Discount, cần xem trình đọc màn hình có đọc dính không.
- 2026-12-26 20:36: AC-T01-N5 ĐẠT (security-engineer, lead chạy 10 ca bổ sung): 20/20 ca, 0 phần tử lạ, 0 hộp thoại, cắt chữ cạnh ký hiệu và không cắt giữa thực thể, chữ tiếng Việt đúng, thẻ tối đa 2 nhãn đúng thứ tự; bộ kiểm bắt 6/6 lỗi cố ý. 0 P0/P1. P2: đưa 10 ca bổ sung (scratchpad/qa-badges-more.liquid) vào qa_badges_gen.py nếu giữ fixture. Còn: T02 (fidelity, a11y), T06, T07.
- 2026-12-26 20:52: design-fidelity-qa trang thật (Chromium): T02-N1 ĐẠT 72/72 lượt × 24 thẻ, giao 0 px²; N2 ĐẠT 24/24, 0 tràn, đáy lệch 0; P2 ĐẠT, CLS do hai khối 0,0000. P2 ghi nợ: 1440, hướng ngang, cỡ vừa, ô màu góc trên phải: Sale + Best seller vẫn xếp dọc vì trần 120 px ở product-card.liquid:757; không sửa (CSS đã 1.388 trên trần 1.400 byte, không mất chữ). Đang chạy a11y T02-A1, T07-A1, A2.
- 2026-12-26 21:10: a11y-auditor trang thật (Chromium): T07-A1 ĐẠT (axe 0 ở bộ sưu tập, sản phẩm, quick view, 375 và 1440; cây trợ năng đọc Sale New tách nhau, giá đúng thứ tự, P2 dính chữ đóng). T07-A2 ĐẠT (New 6,93; tùy chỉnh 6,97; % giảm thấp nhất 6,16; forced-colors đạt). T02-A1: 375 ĐẠT, 320 KHÔNG ĐẠT (P1): chữ 200 %, nút + che trọn Best seller 2.529 đến 2.943 px²; hỏng từ 320 đến 360. Chỗ hở (i) 3 ô màu và (ii) nhãn 24 ký tự: P2. Lead đề xuất D: trong @container hẹp cho khung ảnh min-height theo rem; css-builder thử ở nháp, trần CSS chờ người dùng.
- 2026-12-26 21:19: css-builder thử D ở nháp (scratchpad/badges-fix): trong @container hẹp, .product-card__media thêm width 100 % và min-height var(--stf-size-120). Trang tĩnh ba trình duyệt: 36/36 ca hết bị + che (bản cũ FAIL ở 320, 360); chữ 100 % lệch 0 px; nhãn 24 ký tự hết mất chữ; 3 ô màu góc trên phải còn hở 912 đến 1.100 px² ở 320 (trước 1.984 đến 2.491). Mất: chữ 200 % khung ảnh thẻ 2 nhãn cao hơn thẻ cạnh 66 đến 100 px, đáy thẻ vẫn bằng. CSS 1.388 lên 1.485 byte thô, CHỜ người dùng nâng trần. Còn: rà code, đo lại trang thật.
- 2026-12-26 21:21: T06-P2 ĐẠT: đổi biến thể 4 lần ở 375 và 1440, layout-shift 0 mỗi lần.
- 2026-12-26, sau 21:21: code-reviewer rà bản sửa T02-A1 (nháp badges-fix): 0 P0, 0 P1, 3 P2; theme check 0 lỗi, validate_theme VALID. P2-1: chữ 100 %, thẻ 2 nhãn hẹp dưới 128 px (gợi ý sản phẩm 2 cột ở 320, lưới ở 320 khi khoảng cách cột từ 32) có ảnh 1:1 hoặc 3:2 cao hơn thẻ cạnh 4 đến 64 px; cửa hàng hiện không dính; lead chấp nhận, vì hạ sàn xuống size-100 thì chữ 200 % lại bị che. P2-2: câu ghi chú dòng 639 sai, PHẢI sửa trước khi chép vào theme, thành: at 100% it is 120px, so it only acts where the ratio gives less: landscape under 128px, square under 120px, 4:5 under 96px. P2-3: ảnh thẻ 2 nhãn mờ hơn ở chữ 200 %, ghi nợ. Trần CSS T02-P1 vẫn 1,4 KB, CHỜ người dùng. Còn đo trang thật: T02-A1 ở 320, 360, 375 và collection 320 chữ 100 %.
- 2026-12-26, sau 21:25: SỬA SỐ: CSS sau bản sửa T02-A1 là 1.451 byte đã nén (1.388 + 63), không phải 1.485 (css-builder cộng 97 byte thô); doc-writer đo lại bằng css-size.cjs. Tài liệu lô 1 xong: product-badges, sale-label, product-card, product-price, impact-map. Không commit tài liệu trước khi chép code.
- 2026-12-26, sau 21:27: tài liệu lô 2 xong (_product-badges, _product-price, quick-view, search-result-card, codebase-map: N93 còn 6 setting chưa nối). Câu hỏi mở: tên khối trong editor vẫn là Sold out and sale badges dù nay in cả New và nhãn tùy chỉnh.
- 2026-12-26 21:33: T02-A1 ĐẠT trên trang thật với bản sửa (Chromium, chữ 200 %, 320, 360, 375 × nhỏ, vừa × ngang, dọc: 12/12, 24 thẻ, 0 px² bị + che, 0 chữ cắt, tâm nút 10/10); gỡ @container thì hỏng lại 2.326 px². Nhãn 24 ký tự cạnh Sale: 0 px². Còn hở (P2): nhãn 24 ký tự đứng một mình; 3 ô màu góc trên phải + 2 nhãn ở 320 (1.112 px², nhỏ) và 360 (218 px²). Chờ trần CSS 1,5 KB.
- 2026-12-26 21:34: chữ 100 % với bản sửa, trang thật: N1 6/6 (320, 375, 1440; ngang, nhỏ), khung ảnh giữ đúng 4:5 (136×170 ở 320).
- 2026-12-26 21:36: NGƯỜI DÙNG đồng ý nâng trần CSS T02-P1 từ 1,4 lên 1,5 KB (đang 1.451 byte đã nén), giữ bản sửa min-height.
- 2026-12-26 21:45: Lighthouse / mobile, 5 lượt mỗi bản, trung vị trước và sau: Perf 93 và 93, A11y 100 và 100, LCP 2.781 và 2.778 ms, TBT 0 và 28, CLS 0 và 0. LCP quá 2,5 s ở CẢ hai bản; phân rã một lượt bản sau: TTFB 1.141 ms, chờ tải 79, tải ảnh 128, chờ vẽ 79; ảnh LCP đã eager và fetchpriority high. Đo qua theme dev và proxy nên TTFB chưa đại diện cho cửa hàng thật. Desktop / (92 và 91) bị nhiễu, đo lại.
- 2026-12-26 22:39: T06-P1 ĐẠT: xem số ở docs/tasks/reveal-on-scroll.md (đo chung 4 block). Mọi AC ĐẠT trừ T07-A3 CHỜ NGƯỜI (NVDA, VoiceOver).
