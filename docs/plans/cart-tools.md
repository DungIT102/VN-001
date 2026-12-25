# G2: công cụ trong giỏ hàng (ĐÃ CHỐT 2026-12-23)

Nguồn: `docs/plans/reference-home-cart.md` mục 1, 3, 5. Nền có sẵn: G1 (`docs/plans/cart-essentials.md`). Không có Figma: theo video và style giỏ hiện có.

## 0. Biên bản chốt
- 2026-12-24, người dùng: "ok. làm theo đề xuất": giữ CSS của bảng sửa ở +1,9 KB (vượt ước tính 1,4 KB) để có đủ trạng thái đang tải, báo lỗi và bố cục màn hẹp.
- 2026-12-24, người dùng: "ok. làm ngay bằng Opus được": PRD-20d theo phương án A (làm; chấp nhận có thể phải gỡ nếu Theme Store coi là chức năng của app). Làm sau FIX-49 vì cart-drawer, main-cart còn form viết tay mà Shopify từ chối.
- 2026-12-23, người dùng: "chốt" phương án A và cả ba mặc định:
  1. Mã giảm giá, ước tính vận chuyển, sửa màu và cỡ có ở **cả ngăn giỏ và trang giỏ**; phần nặng chỉ tải khi khách mở.
  2. Nhập được **nhiều mã**, mỗi mã có nút gỡ; Shopify quyết định mã nào dùng chung được.
  3. `cart_action_after_add` = "ở lại trang": hiện "Added to cart" cạnh nút và cập nhật số trên biểu tượng giỏ.
- Loại: B (ngăn giỏ chỉ ghi chú + mã: khác video, sửa cỡ phải sang trang giỏ); C (chỉ trang giỏ: khách mua qua ngăn giỏ không thấy tính năng).
- Cái mất đã nhận: nhiều việc hơn; ngăn giỏ đông hơn trên điện thoại nhỏ; hộp thoại chồng lên ngăn giỏ phải kiểm riêng trên WebKit; tắt JavaScript thì ba công cụ không chạy (khách nhập mã và xem phí ở bước thanh toán).
- Không thêm setting. Dùng `cart_note`, `cart_discounts`, `cart_shipping_calculator`, `cart_action_after_add`, `cart_action_custom_link` (đều có sẵn). Bút chì luôn hiện (quyết ở `reference-home-cart.md` câu 3).

- 2026-12-24, người dùng đưa video mới (Order note vs Est. shipping, desktop và mobile) và yêu cầu làm theo, bỏ mã giảm giá ở ngăn giỏ. Video: hai nút trong hàng công cụ mở bảng trắng ở đáy ngăn giỏ, che phần tổng tiền và nút; phần còn lại của ngăn mờ xám, đầu ngăn (BAG, X) không mờ; hiện dần khoảng 0,1–0,2 s; focus vào ô đầu tiên; có nút X. Est. shipping: Country, State / province, Postal code, nút Estimate; video KHÔNG cho thấy kết quả. **ĐÃ CHỐT 2026-12-24 ("ok"), thay phần tương ứng của PRD-20c ở mục 2:** xem mục 2b.

**Ba phần, làm và merge lần lượt:** PRD-20b mã giảm giá + sau khi thêm · PRD-20c vận chuyển · PRD-20d sửa biến thể.

## 1. Sự thật đã đo trên store dev (curl, 2026-12-23)
- `POST /cart/update.js {"discount":"A,B"}` THAY cả danh sách mã. Mã sai vẫn nằm lại trong `discount_codes` với `applicable:false`. `""` xóa hết. Cập nhật `note` không làm mất mã.
- `POST /cart/prepare_shipping_rates.json` (tham số trong query) trả 202, rồi `GET /cart/async_shipping_rates.json` có giá sau khoảng 1 s (`null` = chưa xong). Giá là chuỗi đơn vị chính ("30000"), khác `cart.total_price` (đơn vị nhỏ, ×100).
- Prepare trả 422 `{"zip":[…],"province":[…]}` khi thiếu; lúc đó async VẪN trả giá của địa chỉ trước.
- `/cart/change.js` không đổi được biến thể của một dòng.

## 2. Giải pháp
### PRD-20b
- **Hàng công cụ ở ngăn giỏ:** các `<details name>` bằng nhau trên một hàng (Note, Discount; PRD-20c thêm Shipping), mỗi lúc mở một ô; bảng mở ra rộng hết hàng, nằm dưới hàng nút, thứ tự DOM = thứ tự đọc. Gợi ý CSS: bảng rộng bằng N cột và lùi trái theo số cột đứng trước; không dùng `display: contents` trên `details`. Ghi chú vẫn dùng được khi tắt JS. Setting tắt thì không in nút đó, cột tự chia lại; tắt hết thì không in hàng.
- **Trang giỏ:** block `_cart-discount`, một `<details>`; merchant kéo thả.
- **Mã giảm giá:** ô nhập, nút Apply, danh sách mã đang dùng (mỗi mã một nút gỡ có tên "Remove discount code X"), chỗ báo lỗi. Danh sách mã đọc từ `/cart.js` khi mở (chỉ mã `applicable:true`), vì Liquid không có danh sách này. Gửi `mã đang dùng + mã mới`; mã mới về `applicable:false` thì gửi lại danh sách không có nó, báo lỗi, giữ chữ khách gõ. Nếu mã mới làm mã cũ mất hiệu lực thì nói rõ mã nào bị thay. Nhập trùng (không phân biệt hoa thường) hoặc rỗng thì báo, không gửi. Thành công thì vẽ lại giỏ bằng Section Rendering, đọc kết quả ở vùng live.
- **Sau khi thêm vào giỏ** (thẻ sản phẩm, quick view, trang sản phẩm, qua `productCardQuickAdd`):

| Giá trị | Khi thêm thành công |
|---|---|
| `drawer` | như hiện nay |
| `none` | làm mới ngăn giỏ và số giỏ, KHÔNG mở; báo "Added to cart" ở vùng trạng thái của nút; quick view giữ mở |
| `page` | sang `routes.cart_url` |
| `checkout` | sang trang thanh toán |
| `custom` | sang `cart_action_custom_link`; để trống thì như `drawer` |

  Đang đứng ở trang giỏ mà giá trị là `page` hoặc `none`: cập nhật tại chỗ, không tải lại trang. Thêm lỗi: không chuyển trang. Tắt JS hoặc không có ngăn giỏ: gửi form như hiện nay. "Buy it now" không đổi.

### PRD-20c
- Nút Shipping trong hàng công cụ và block `_cart-shipping`. Không in khi `cart.requires_shipping` sai.
- Danh sách quốc gia và bang tải bằng Section Rendering khi mở lần đầu, không nằm trong HTML mọi trang. Chọn sẵn quốc gia đang dùng. Ô bang chỉ hiện khi nước đó có.
- Prepare 422: DỪNG, gắn lỗi vào đúng ô, xóa giá cũ, không gọi async. Prepare 202: hỏi async, chờ giữa các lần, tối đa khoảng 10 lần, hết thì báo thử lại. Không có mức nào: nói rõ không giao tới. Giỏ đổi thì xóa giá đang hiện. Chỉ kết quả của lần bấm cuối được dùng.
- Giá định dạng theo tiền tệ mà API trả về; 0 in "Free".

### 2b. PRD-20c bản chốt 2026-12-24 (ngăn giỏ theo video)
- **Hàng công cụ** còn hai nút: Order note, Est. shipping. Mã giảm giá gỡ ở cả ngăn giỏ và trang giỏ (`docs/plans/remove-cart-discount.md`). Setting `cart_note`, `cart_shipping_calculator` tắt cái nào thì không in nút đó; tắt cả hai thì không in hàng. `cart.requires_shipping` sai thì không in Est. shipping.
- **Bảng** là `<dialog>` gốc mở bằng `showModal()`, nằm ở đáy ngăn giỏ, rộng bằng ngăn, che phần tổng tiền và nút. Vùng danh sách hàng mờ xám; đầu ngăn (tiêu đề, X) không mờ như video. Hiện và ẩn bằng CSS (`opacity`, có thể `transform`), khoảng 0,15–0,2 s; `prefers-reduced-motion` thì không chuyển động. JS chỉ mở, đóng.
- Focus vào ô đầu tiên; X, Esc và bấm vùng mờ đóng bảng, ngăn giỏ vẫn mở, focus về nút đã mở. Esc không được đóng ngăn giỏ. Khi bảng mở, phần còn lại không bấm được, gồm cả X của ngăn (đánh đổi của hộp thoại gốc).
- **Order note:** nhãn, ô nhiều dòng, chữ gợi ý. Tự lưu khi đóng bằng mọi cách; lưu lỗi thì giữ chữ và báo. Tắt JS vẫn dùng được ghi chú (đường lui cần task-planner nêu rõ).
- **Est. shipping:** Country, State / province (chỉ khi nước có), Postal code, nút Estimate. Danh sách nước và bang tải bằng Section Rendering khi mở lần đầu. Kết quả (tên và giá từng cách giao) hiện ngay TRÊN nút Estimate và được đọc ở vùng live. Lỗi thiếu bang, mã bưu chính gắn vào đúng ô. Luật gọi API giữ như mục PRD-20c ở trên.
- **Trang giỏ:** block `_cart-shipping`, khối xổ xuống như ghi chú hiện có (video chỉ quay ngăn giỏ).
- **Màn hình thấp (375×667, chữ 200 %):** bảng cao tối đa bằng ngăn, tự cuộn bên trong; nút Estimate luôn cuộn tới được; bàn phím ảo không che ô đang gõ.
- **Theme Store:** không nêu tên phần ước tính vận chuyển; Shopify có API giỏ hàng riêng cho việc này. Rủi ro thấp, chưa có câu nào nói rõ được phép (tra 2026-12-24).

### PRD-20d
- Bút chì trên dòng có sản phẩm nhiều biến thể; tên "Edit options of X". Không in cho sản phẩm một biến thể, gói bundle, thẻ quà tặng, sản phẩm không còn.
- Hộp thoại lấy bằng Section Rendering, dùng `overlay-dialog`, `variant-options`, `bindProductForm`; chọn sẵn biến thể của dòng.
- Lưu: THÊM biến thể mới (giữ số lượng, toàn bộ thuộc tính gồm `_…` lấy từ `/cart.js`, gói định kỳ nếu biến thể mới có), thành công rồi mới đưa dòng cũ về 0. Thêm lỗi: giữ nguyên dòng cũ, báo trong hộp thoại. Xóa dòng cũ lỗi: làm mới giỏ và báo rõ có cả hai món. Chọn lại biến thể cũ: đóng, không gửi gì. Trùng dòng có sẵn: Shopify gộp.
- Đóng: focus về bút chì. Lưu xong: focus về bút chì của dòng mới.

## 3. Module và trách nhiệm
| File | Trách nhiệm | Phần |
|---|---|---|
| `snippets/cart-tools.liquid` (mới) | Hàng công cụ của ngăn giỏ | 20b, c |
| `snippets/cart-discount.liquid` (mới) | Markup + CSS nhập mã; ngăn giỏ và block cùng gọi | 20b |
| `blocks/_cart-discount.liquid` (mới) | Đặt snippet vào trang giỏ | 20b |
| `assets/cart-discount.js` (mới, nạp lười) | Hành vi mã giảm giá | 20b |
| `assets/cart-drawer-update.js` | Hàng đợi duy nhất ghi vào giỏ; thêm cách cho module khác chạy việc trong hàng đợi, nạp module khi mở công cụ, giữ ô đang mở và chữ đang gõ khi vẽ lại | 20b |
| `assets/cart-page.js` | Thêm "mở công cụ" vào tín hiệu nạp module | 20b |
| `assets/product-card.js`, `product-form.js` | Đọc hành vi sau khi thêm từ `data-*` trên `<cart-drawer>` | 20b |
| `snippets/cart-shipping.liquid`, `blocks/_cart-shipping.liquid`, `sections/cart-shipping-fields.liquid`, `assets/cart-shipping.js` (mới) | Ước tính vận chuyển | 20c |
| `sections/cart-line-edit.liquid`, `assets/cart-line-edit.js` (mới); `snippets/cart-line-item.liquid` | Sửa biến thể | 20d |

Ràng buộc: khối công cụ ở trang giỏ nằm TRONG `<form>` của giỏ nên không lồng `<form>`: ô nhập gắn bằng `form="…"` vào một form rỗng ngoài form giỏ; Enter trong ô không bao giờ kích hoạt Checkout; ô không lọt vào dữ liệu gửi của giỏ. Mã, tên mức phí, lỗi server chỉ chèn bằng `textContent`. Tên theo `CLAUDE.md` §5.1.

## 4. AC của block
| Mã | Ngưỡng | Kiểm |
|---|---|---|
| N1 | Ngăn giỏ và trang giỏ: áp mã đúng, sai, trùng, rỗng, mã thứ hai, gỡ mã. Tổng tiền khớp `/cart.js`; sau mỗi lần, `discount_codes` không còn mã `applicable:false` | functional-qa |
| N2 | Năm giá trị `cart_action_after_add` × ba nơi thêm (thẻ, quick view, trang sản phẩm) đúng bảng mục 2; custom trống; lỗi 422 không chuyển trang | functional-qa |
| N3 | Vận chuyển: VN, FR, US thiếu rồi đủ bang và ZIP; sau 422 không bao giờ hiện giá của địa chỉ trước; giỏ đổi thì giá cũ mất | functional-qa |
| N4 | Sửa biến thể: giữ số lượng và thuộc tính (cả `_…`); hết hàng giữ dòng cũ; xóa dòng cũ lỗi có thông báo; gộp dòng | functional-qa |
| N5 | Ba setting tắt từng cái và tắt hết; số lượng, xóa, ghi chú, đồng bộ hai giỏ như trước | functional-qa |
| N6 | Đang gõ hoặc đang mở ô mà giỏ vẽ lại: ô vẫn mở, chữ còn nguyên, focus không mất | functional-qa |
| A1 | axe 0 mọi mức: từng ô mở, trạng thái lỗi, hộp thoại; ngăn giỏ và trang giỏ; 375 và 1440 | a11y-auditor |
| A2 | Toàn bộ bằng bàn phím; lỗi gắn với ô (`aria-describedby`, `aria-invalid`); mỗi kết quả đọc đúng một lần; Esc chỉ đóng hộp thoại trên cùng; vùng chạm ≥ 24 px, nút chính ≥ 44 px | a11y-auditor |
| A3 | 320 px, 375×667 và chữ 200 %: không cuộn ngang, Checkout luôn với tới, danh sách hàng còn cuộn được | a11y-auditor |
| P1 | Trang không mở giỏ: 0 request mới do theme lúc tải. CLS ≤ 0,1; LCP không tăng quá nhiễu | functional-qa, perf-auditor ở mốc |
| P2 | Ghi byte CSS, JS từng phần; CSS ước tính ≤ 2,5 KB min mỗi phần, chốt sau lần đo đầu | css-size, js-size |
| R1 | Theme check 0 error; `validate_theme` sạch; `naming.cjs` FAIL=0; stylesheet-comments 0; mọi chuỗi qua `t`; §0.5 | code-reviewer |
| R2 | Không sửa 12 file của người dùng (gồm `templates/cart.json`, `config/settings_data.json`) | code-reviewer |
| S1 | Mã, địa chỉ, lỗi chứa `<img onerror>`: không chạy, chỉ hiện chữ | functional-qa |

## 5. Dữ liệu thử và việc của người dùng
- Có sẵn: mã `QA-ORDER`, giảm giá tự động trên `qa-unit-price`, gói định kỳ trên `qa-price-range-rating`, phí VN 30.000₫ và quốc tế 520.000₫. Mã thứ hai `QA-ORDER-2` (−10.000₫) đã tạo 2026-12-23 theo lời người dùng; cả hai mã dùng chung được với nhau. Xóa trước khi phát hành.
- Trang giỏ kiểm bằng fixture `templates/cart.qa-cart-tools.json` (gitignored), vì `templates/cart.json` đang có thay đổi của người dùng. Trước khi đóng G2: xin người dùng thêm các block mới vào trang giỏ trong editor, hoặc cho phép lead sửa file.
- Setting toàn cục khi kiểm: chặn/sửa HTML trong Playwright hoặc fixture; không sửa `settings_data.json`.
- Chạm vùng dùng chung: `cart-drawer-update.js` (hai giỏ), `product-card.js`, `product-form.js` (mọi nơi thêm hàng); cập nhật `docs/impact-map.md`.

- 2026-12-24, **CHỜ NGƯỜI DÙNG: ước tính vận chuyển.** Tra Theme Store requirements mục 8 (compliance-auditor, 2026-12-24): không nêu tên, nhưng "If an app in the Shopify App Store offers a more complete solution for the same merchant need, that functionality should be left to apps", và App Store có app loại này (ShipCalc, FP1). Kết luận RỦI RO, thay dòng "rủi ro thấp" ở trên. Theme Baseline có setting tương tự (bằng chứng yếu, không rõ duyệt lúc nào). Lựa chọn: A không xây (được: không thêm rủi ro bị từ chối; mất: khách chỉ thấy phí ở bước thanh toán) · B hỏi Shopify Partner support trước · C xây rồi gỡ nếu bị từ chối. Lead đề xuất A. Trong lúc chờ chỉ làm t00 và phần Order note (bắt buộc ở trang giỏ, được phép ở ngăn giỏ), KHÔNG làm T03b và mọi thứ `cart-shipping`. Chọn A thì gỡ luôn setting `cart_shipping_calculator` (vùng nền tảng, xin quyền).
