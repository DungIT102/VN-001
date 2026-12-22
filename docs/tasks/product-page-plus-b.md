# product-page-plus-b: thông tin sản phẩm (PRD-19b)
Nguồn: `docs/plans/product-page-plus.md`. Task-planner, 2026-12-22. ĐÃ DUYỆT G2a (lead, đối chiếu video 2026-12-22).

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (2) sửa `variant-options`, (3) 6 setting, (5) dữ liệu biến thể.
**Rủi ro perf:** (a) LCP: không đụng ảnh · (b) JS lúc tải: 0 file JS đổi · (c) xê dịch: CÓ, đổi biến thể làm nhãn, thanh, model hiện/mất · (d) dùng rộng: CÓ, `variant-options`, CSS vào bundle mọi trang → có perf-auditor.

| Task (≤ 1 ngày; chưa hiệu chỉnh) | Agent | Nhánh `feat/prd-19b-product-info-…` |
|---|---|---|
| B0 mốc, dữ liệu | lead, functional-qa | không |
| T01a nhãn, thuế, tồn kho | liquid-builder | `t01a-info-frame`, từ `dev` |
| T01b size chart, fit, model | liquid-builder | `t01b-picker-frame` |
| T02 style | css-builder | `t02-content-style` |
| T06, T07 | perf-auditor, a11y-auditor | chỉ khi đổi file |

N/A: T03 (JS sẵn có đã thay vùng `info`, `picker`; dialog mở bằng `command`), T04 (trạng thái ở T01, T02), T05 (chỉ `en`, khóa ở T01).

| Vế AC block | AC task |
|---|---|
| 19b nhãn; thuế + Shipping | T01a-N2; T01a-N3, N4 |
| 19b tồn kho, thanh số thật, không theo dõi | T01a-N1, N4, T02-N1 |
| 19b size chart bên phải, chỉ khi có Page | T01b-N1, A1, T02-N2 |
| 19b fit guide, model chỉ khi có dữ liệu | T01b-N1, N4 |
| 19-P Perf, A11y; CLS | T06-P1; T02-P1, T06-P1 |
| 19-A axe; focus dialog; 320px, bảng cuộn; không chỉ màu | T07-A1; T01b-A1; T02-A2; T01a-N1, T02-A1 |

## 1. Quy ước
- **CẤM ĐỤNG:** danh sách mục 1 của `product-page-plus-a.md`, thêm `product-card`, `product-price`, `sections/quick-view.liquid`, mọi JS.
- **M** = `tools/qa/prd19b-info.cjs <ca>` (B0 viết, dùng `preview.cjs`, thoát 0/1/2). Fixture **F** = `?view=qa-product-info`; **Foff** = `product.qa-product-info-off.json`, tắt 5 checkbox mới (lead tạo SAU T01b).
- **Đo:** trong `.main-product`, sau `settle()`. Không tính quick view kèm trong F, header, popup, gợi ý.
- **Bằng chứng:** như đợt a.
- **Bộ R:** `theme check --path .` 0 error; `validate_theme` sạch; `stylesheet-comments.cjs` thoát 0; `preset-dupes.cjs` = 0 (giá trị đặt ở `default`); §0.5 luật 1–5 không còn P1; 0 khai báo lặp `base.css` mục 7, 8 (trừ có lý do); diff chỉ gồm file được phép.
- **Storefront:** ≤ 2 AC mỗi lượt, mỗi lúc một agent.

### B0 (lead chạy; người dùng xác thực CLI nếu thiếu scope)
1. Bốn định nghĩa metafield theo kế hoạch §2: `size_chart`, `fit_guide` (min 1, max 5), `model_info` (Product, Variant).
2. Page "QA size chart": 1 đoạn chữ, bảng 8 cột × 10 hàng có `<th>`, 1 ảnh.
3. Sản phẩm tag `qa-test` (`qa-products.mjs` luôn đặt DENY + tracked, phải mở rộng cho QS):
   - **QS** `qa-stock-states` (mới, option Size, 1 ảnh): XS 50 · S 3, có giá so sánh, có model riêng · M 0, DENY, có giá so sánh · L không theo dõi · XL 0, CONTINUE · 2XL 20. Product: size chart, fit 3, model.
   - `qa-one-image` (1 biến thể): chỉ `size_chart`. `qa-six-sizes`: chỉ `fit_guide` = 1. `qa-three-options`: chỉ `model_info`. `qa-sold-out`, `qa-missing-combo`: không metafield.
4. Ghi store có Shipping policy không, `cart.taxes_included` là gì. Không tự tạo policy.
5. functional-qa lượt 1 viết M và bỏ vế `featured` của `main-product-variant-change.cjs` (đọc `data-featured-media-id`, T01b gỡ); lượt 2 lưu mốc `M base`: HTML vùng `info`, `picker` ở F; HTML `/products/<h>?section_id=quick-view` của **QV** = QS, `qa-ten-sizes`, `qa-missing-combo`, `qa-sold-out`, `strappy-back-midi-dress`. Mốc Lighthouse: T06 của 19a.

**Xong khi:** `base` hai lần 0 khác; các ca mới FAIL đúng lý do (U2).

## 2. Chi tiết
### Task.01a: vùng `info` (không CSS)
- **File:** `blocks/_product-info.liquid`, `snippets/product-stock.liquid` (mới), `snippets/product-badges.liquid` (mới, câu hỏi 1), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/product-page-plus.md`, `docs/tasks/product-page-plus-b.md`.
- **Làm:** (1) Setting `show_badges`, `show_tax_note`, `show_stock` (mặc định bật), `stock_full_at` 5–100 bước 5, mặc định 20. (2) `product-badges` (`product`, `variant`): in TRÊN tên sản phẩm (dưới vendor), theo biến thể: Sold out rồi tới giảm giá, hiện CẢ HAI khi cùng đúng (video); 0 nhãn thì không in thẻ bọc; theo `badge_soldout_show`, `badge_sale_show`, `badge_sale_type`; dùng lại khóa `product_card.*`. (3) Dòng thuế dưới giá: "Taxes included. Shipping calculated at checkout." ("Shipping" là link khi có policy; giá chưa gồm thuế thì câu không nói đã gồm). (4) `product-stock` (`variant`, `full_at`) cuối vùng `info`, xét theo thứ tự:

| Ca (dừng ở ca đúng đầu tiên) | Chữ | Thanh, màu chấm |
|---|---|---|
| Không có biến thể | không in gì, cũng không nhãn | không |
| `available` = false | Out of stock | không; chấm `--stf-status-danger` |
| `inventory_management` rỗng | In stock | không; chấm `--stf-status-success` |
| số ≤ 0 (CONTINUE) | Available on backorder | không; chấm `--stf-status-warning` |
| số ≥ `full_at` | In stock | 100%, `success` |
| 0 < số < `full_at` | Only {{ count }} left | số ÷ `full_at`, `warning` |

- **LƯU Ý:** (1) Biến thể không theo dõi: `inventory_quantity` trả số ĐÃ BÁN (tài liệu Shopify), không được in. (2) Dùng `cart.taxes_included` (bản `shop` đã bỏ); Theme Store bắt buộc báo khi giá gồm thuế. (3) Thanh `aria-hidden`; `style` chỉ mang `--stf-product-stock-level`. (4) KHÔNG `aria-live` ở tồn kho: node bị thay nên đọc thất thường, `[data-status]` đã báo "Updating product…". Mất: không tự đọc số mới, như giá hiện nay. (5) Setting tắt hết thì không in thẻ bọc mới.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01a-N1 | M `stock`, QS, F, mở bằng `?variant=`: XS "In stock" 100%; S "Only 3 left" 15%; M "Out of stock"; L "In stock"; XL "Available on backorder"; 2XL "In stock" 100%; M, L, XL 0 thanh. Bấm XS→S→L→XL: như mở thẳng | functional-qa |
| T01a-N2 | M `badges`, số nhãn trong vùng `info`: S một nhãn giảm giá (đúng `badge_sale_type`), M hai nhãn theo thứ tự "Sold out", giảm giá (B0: M cũng có giá so sánh), XS 0; nhãn đứng trước `h1`; `qa-missing-combo` Black/L: 0 nhãn, 0 dòng tồn kho | functional-qa |
| T01a-N3 | HTML QS: dòng thuế đúng giá trị B0.4; có policy thì đúng 1 link `shop.shipping_policy.url`, không thì 0 link | code-reviewer |
| T01a-N4 | Đọc code: đủ 6 ca theo thứ tự bảng; đủ 4 nhánh thuế × policy; số không bao giờ in khi không theo dõi | code-reviewer |
| T01a-P1 | Đọc code: ≤ 12 phần tử thêm trong vùng `info`, 0 script, 0 ảnh | code-reviewer |
| T01a-A1 | QS, 1440, đổi XS→S→L, MutationObserver: `.main-product__info` có đúng 1 vùng live; mỗi lần đổi chỉ "Updating product…" rồi rỗng; focus ở radio vừa chọn (4.1.3) | a11y-auditor |
| T01a-R1 | Bộ R; 4 setting đúng kế hoạch §4, 0 trùng nghĩa `settings_schema.json`, nhãn và `info` không từ kỹ thuật | code-reviewer |

**Bàn giao:** `.product-badges__badge--sale|--sold-out`, `.product-info__tax`, `.product-stock--in|--low|--out|--backorder`, `.product-stock__text`, `__bar`, `--stf-product-stock-level`.

### Task.01b: vùng `picker` (không CSS)
- **File:** `blocks/_product-variant-picker.liquid`, `snippets/variant-options.liquid`, `snippets/size-chart.liquid` (mới), `snippets/product-fit.liquid` (mới), hai file locale.
- **Làm:** (1) Setting `show_size_chart`, `show_fit_guide` (mặc định bật). (2) `variant-options` thêm `[size_action]` (HTML đã capture), in ngay sau `<legend>` của option tên "size" (`downcase`, như `product-card`); không có option đó hoặc chỉ 1 biến thể thì picker in nút dưới các nhóm. Nút: icon `size-guide.svg` có sẵn (`aria-hidden`) + chữ "Size chart". (3) `size-chart` (`page`, `id`): `overlay-dialog` `drawer-end`, tiêu đề "Size chart" (khóa dịch), tên Page là heading đầu trong thân; picker in cuối vùng `picker`, id theo `section.id`. (4) `product-fit` (`value`): chữ "Fit guide" nhìn thấy, 5 đoạn kẻ (đoạn đang chọn đậm), dưới là ba chữ Small / True to size / Large; thang và ba chữ `aria-hidden`, trình đọc nghe MỘT câu ẩn "Fit guide: <mức>" (5 mức chữ khác nhau). (5) Dòng "Model: …", chữ nghiêng, sau fit. (6) Gỡ `data-featured-media-id`, cả trong `{% doc %}`.
- **LƯU Ý:** (1) Không có `size_action` thì in như cũ (quick view dùng chung). (2) Nút đặt NGOÀI `<legend>`, không thì tên nhóm thành "Size: S Size chart". (3) Ảnh trong Page vẫn tải dù dialog đóng: thêm `loading="lazy"` vào `<img` của nội dung.
- **Thiếu dữ liệu:** `size_chart` rỗng, Page chưa đăng hoặc không nội dung → không nút, không dialog · `fit_guide` rỗng hoặc ngoài 1–5 → không khối fit · `model_info` biến thể → dùng của sản phẩm; thiếu cả hai → không dòng model.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01b-N1 | M `meta`, F, số nút/khối fit/dòng model: QS 1/1/1; `qa-one-image` 1/0/0; `qa-six-sizes` 0/1/0; `qa-three-options` 0/0/1; `qa-sold-out` 0/0/0. QS bấm S: model riêng; bấm XS: model của sản phẩm | functional-qa |
| T01b-N2 | M `quickview`: HTML quick view của 5 sản phẩm QV so mốc B0: 0 khác, chỉ bỏ qua khoảng trắng | functional-qa |
| T01b-N3 | M `off`, Foff, 5 sản phẩm QV: vùng `info`, `picker` so mốc: chỉ khác `data-featured-media-id`. Không tính dòng model | functional-qa |
| T01b-N4 | Đọc code: đủ mọi ca "Thiếu dữ liệu"; model escape một lần; fit có 5 chữ khác nhau | code-reviewer |
| T01b-P1 | QS, F, 1440, cache tắt, tới load + 2 s, chưa tương tác: 0 request ảnh của Page, 0 file JS mới so `dev`; mở dialog: ảnh tải | perf-auditor |
| T01b-A1 | M `dialog`, QS và `qa-one-image`, 375/1440, chuột và Enter: tên dialog = "Size chart"; Esc, nút đóng, bấm nền đều trả focus về nút (2.4.3); tên nhóm radio là "Size: …" không kèm chữ nút (1.3.1); 0 id trùng | a11y-auditor |
| T01b-R1 | Bộ R; 2 setting đúng §4; grep `featured-media-id` trong `blocks/ snippets/ sections/ assets/` = 0 | code-reviewer |

**Bàn giao:** `.product-variant-picker__size-chart` (nút), `__model`, `.size-chart`, `.product-fit__scale`, `__step--active`.

### Task.02: style
- **File** (chỉ stylesheet, CSS notes): 7 file `.liquid` của T01a, T01b.
- **Làm:** nhãn trên tên sản phẩm, xếp ngang, màu `--stf-badge-*`; chấm tròn trước chữ tồn kho và thanh mảnh hết bề rộng cột, màu `--stf-status-*` trên `--stf-scheme-border`; nút Size chart icon + chữ gạch chân, cuối hàng legend; thang fit; bảng có đệm ô, đường kẻ.
- **LƯU Ý:** (1) Legend chiếm hàng riêng: nút `position: absolute` góc trên cuối (fieldset đã `relative`), chừa chỗ cho legend dài. (2) Giữ chỗ cho thanh cả khi không in (`min-height`), không thì picker nhảy; phản hồi mất 510–710 ms (đo ở 19a) nên TÍNH vào CLS. (3) `.overlay-dialog__body` có `overflow-wrap: anywhere` làm vỡ chữ trong ô bảng: đặt `normal` cho ô. Thân dialog đã cuộn được, có `tabindex="0"`: dùng làm khung cuộn, không `display: block` trên `table` (mất ngữ nghĩa). (4) Forced-colors xóa nền: thanh, nấc fit cần viền hoặc màu hệ thống.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T02-N1 | M `layout`, QS, F, 375/768/1440: nhãn nằm trên `h1`, cùng mép trái ±1px; phần đầy ÷ thanh = 15% (S), 100% (XS) ±1%; nút Size chart cùng hàng legend, mép phải = mép fieldset ±1px, 0 giao nhau; chỉ nấc fit 3 đổi màu | design-fidelity-qa |
| T02-N2 | QS, dialog mở: 1440 sát mép phải, rộng 600 ±1px, cao bằng viewport; 375 rộng bằng viewport; 0 từ trong ô bảng bị ngắt | design-fidelity-qa |
| T02-P1 | M `shift`, QS, 375/1440, chặn font, XS→S→L→XL→XS: tổng MỌI `layout-shift` trong `.main-product` ≤ 0,1 mỗi lần đổi; mép trên `.product-variant-picker` lệch ≤ 1px | perf-auditor |
| T02-P2 | `css-size.cjs` 7 file so `dev`: thêm ≤ 2.100 B min (trần ước tính, chốt sau lần đo đầu) | code-reviewer |
| T02-A1 | Công thức, scheme-1 và 2: chữ, 2 nhãn ≥ 4,5:1 (1.4.3); phần đầy và chấm so nền trang, nấc fit, vòng focus ≥ 3:1 (1.4.11); nút Size chart cao ≥ 24px (2.5.8) | a11y-auditor |
| T02-A2 | QS, 320px, model 120 ký tự, tên option 30 ký tự (sửa DOM): trang không cuộn ngang, 0 chữ đè nhau; bảng cuộn tới cột 8 bằng phím mũi tên trong thân dialog (1.4.10, 2.1.1); forced-colors: thanh, nấc fit còn thấy | a11y-auditor |
| T02-R1 | Bộ R; 0 luật cũ của `variant-options` đổi; 0 hard-code màu, cỡ | code-reviewer |

### Task.06, 07: rà soát (không đổi file: không nhóm R)
| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06-P1 | `lighthouse-store-cookie.mjs`, `BLOCK=theme`, mobile, trung vị 5, `short-sequinned-strappy-dress` ở `qa-media-grid` và `qa-main-product`: Perf ≥ 91, A11y = 100, CLS ≤ 0,1. Desktop, LCP ghi tham khảo | perf-auditor |
| T06-N1 | `main-product-variant-change.cjs` và `quick-view-t03b-func.cjs` với tham số mặc định: đạt, 0 lỗi console | functional-qa |
| T07-A1 | axe mọi mức, QS và `qa-sold-out`, 375/1440, nghỉ, sau đổi biến thể, dialog mở: 0 vi phạm (`product-info-t07-a11y.cjs` + M `dialog`) | a11y-auditor |
| T07-A2 | QS ở `qa-media-grid`, 1440×500, Tab hết cột thông tin: đúng thứ tự nhìn, focus không bị header che (2.4.11) | a11y-auditor |
| T07-A3 | NVDA/VoiceOver; bật/tắt setting trong theme editor | người dùng |

## 3. Quyết định của lead (2026-12-22)
1. Nhãn: file mới `snippets/product-badges.liquid` (thêm vào §3 của kế hoạch). Mất: tạm hai bản luật nhãn với `product-card`, ghi backlog.
2. Câu chữ, thứ tự: theo video (khung 1,0 s và 8,5 s của bản desktop): nhãn, tên, giá, thuế, tồn kho, option, fit, model. Video chỉ ghi "In stock", không in số: chỉ hiện số khi sắp hết ("Only 3 left"), để thanh không là thông tin duy nhất và không lộ tồn kho lớn.
3. Mở Size chart trong ~0,7 s sau khi đổi biến thể thì dialog đóng: chấp nhận, ghi chung nợ zoom.
4. Năm công tắc bật sẵn.
5. Không tạo Shipping policy trên store; vế có link là nợ kiểm nếu store chưa có.

## 4. Lịch sử
- 2026-12-22: lập.
- 2026-12-22 (lead, G2a): sửa theo video: nhãn trên tên và hiện cả hai; chữ tồn kho; icon và tiêu đề Size chart; cách in fit guide.
- 2026-12-22 (lead): T01b xong. Tên Page là `h3` trong dialog; "Model: " là khóa dịch, metafield chỉ chứa nội dung. T02: nút Size chart có hai vị trí, `position: absolute` chỉ khi nằm trong `.variant-options__option`.
- 2026-12-22 (lead, T02 vòng 1): T02-P2 đo 4.230 B min (trần ước tính 2.100): giữ, cổng thật là T06-P1 (người dùng đã bỏ cổng byte cho JS, CSS báo số để chủ dự án biết). T02-P1: vế CLS ĐẠT (≤ 0,025); vế "mép trên picker lệch ≤ 1px" chỉ còn trượt 38px khi HÀNG NHÃN hiện/mất giữa các biến thể (thanh tồn kho 0px). Được khi giữ chỗ: size không nhảy; mất: khoảng trống 38px trên tên ở mọi sản phẩm có một size hết hàng. Mặc định của lead: không giữ chỗ, CHỜ người dùng chọn. T02-N1, N2: lead chạy lại `layout` và so ảnh với khung video thay design-fidelity-qa.
- 2026-12-22, người dùng: "Giữ như hiện tại, làm tiếp đi" ⇒ không giữ chỗ cho hàng nhãn; T02-P1 bỏ vế "mép trên picker lệch ≤ 1px" khi hàng nhãn hiện/mất, còn CLS ≤ 0,1: ĐẠT.
- 2026-12-22 (lead, T02 xong): "nấc fit ≥ 3:1" hiểu là CẢ 5 nấc: đổi sang `--stf-scheme-text-secondary`, đo 5,92 / 12,17. Luật đặt nút trong hàng Size nằm ở `variant-options` (chủ của `size_action`). CSS thêm 4.190 B min so `dev`: đã giữ, kiểm bằng T06-P1.
