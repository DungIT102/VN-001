# cart-line-edit.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-line-edit.js`
Liên quan: [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md) · [cart-line-edit-liquid.md](cart-line-edit-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-page-js.md](cart-page-js.md) · [product-form-js.md](product-form-js.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-tools.md` · `docs/tasks/cart-tools-d.md`

ES module (PRD-20d) điều khiển hộp thoại "Edit options": khách bấm bút chì ở một dòng giỏ, chọn màu hoặc cỡ khác, bấm Save. Viết tay, nạp lười: `cart-drawer-update.js` `import()` nó khi hộp thoại mở lần đầu. Dùng cho cả ngăn giỏ và trang `/cart`.

Trách nhiệm duy nhất: hộp thoại sửa một dòng, gồm việc lưu. Nó không tự gửi request vào giỏ mà xếp việc vào hàng đợi của `cart-drawer-update.js`; việc đổi tùy chọn giao cho `product-form.js`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật, rồi mục 7 của `docs/tasks/cart-tools-d.md`. Mục 2 của file task (H1–H10) là bản trước khi làm; chỗ nào khác mục 7 thì tin mục 7.
- **Đừng bỏ bước xác nhận** ở mục 3.2 vì "trông thừa": bỏ nó thì khách có thể mất cả món cũ lẫn món mới.
- Chữ hiện cho khách nằm ở `data-text-*` của [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md), không nằm trong JS.

## 1. Luồng dữ liệu
```
bấm bút chì [data-line-edit]          (cart-line-item.liquid)
  ├─ trình duyệt mở <dialog> ngay     (command="show-modal")
  └─ loader ghi data-edit-key, data-edit-url lên dialog   (cart-drawer.js | cart-page.js)
       └─ cart-drawer-update.js ─import()─► cart-line-edit.js ─import()─► product-form.js
            ├─ enqueue: đọc /cart.js ──────► dòng đang sửa (biến thể, thuộc tính, gói)
            └─ GET <url dòng>&section_id=cart-line-edit ──► tùy chọn, nút Save
Save ─► enqueue(một job) ─► giỏ vẽ lại ─► đóng, focus về bút chì của dòng mới
```
Tùy chọn hiện ra mà không chờ đọc xong dòng; chỉ việc lưu mới phải chờ.

## 2. Hợp đồng
| Mục | Giá trị |
|---|---|
| Export | `attach(el, api, signal)` trả `{ submit() }` |
| Ai gọi | `bindTools` trong `cart-drawer-update.js`. `submit` được gọi khi gửi `form[data-cart-tool-form]` |
| `api` cần có | `enqueue(job, key)`, `say(text)`, `reportLine(key, text)` ([cart-drawer-update-js.md](cart-drawer-update-js.md) mục 15) |
| Trong job | `post(path, body, heir)`, `readCart(change)`, `lineKey()`, `sectionId` |
| Từ `product-form.js` | `fetchHtml`, `productSectionUrl`, `installStyle`, `bindProductForm` |
| Sự kiện nghe | `overlay:open`, `overlay:close` của đúng hộp thoại này; `click` trong vùng nội dung |
| Sự kiện phát | không |

| Thuộc tính | Ai ghi | Module dùng để |
|---|---|---|
| `dialog[data-cart-tool="line-edit"]` | `cart-sheet` | tìm hộp thoại |
| `data-edit-url` | loader, mỗi lần bấm | URL lấy tùy chọn |
| `data-edit-key` | loader; `cart-drawer-update.js` dời theo mỗi lần vẽ lại | biết đang sửa dòng nào |
| `data-product-form-src` | `cart-line-edit-dialog` | `import()` `product-form.js` |
| `data-state` | module này và loader | trạng thái cho CSS: `loading`, `error`, `both`, `unknown`; không có là đã tải xong |
| `aria-busy` trên `[data-line-edit-content]` | module này và `product-form.js` | báo đang tải |
| `data-variant-id`, `data-selling-plans`, `data-requires-plan` | section | biến thể đang chọn và gói của nó |
| `data-plan-missing`, `data-plan-lost` trên `[data-line-edit-product]` | module này (`applyPlan`) | nhớ gói bị thiếu hay bị mất, để `noteOf` chọn câu |

**Bẫy.** `aria-busy` chỉ nằm trên vùng nội dung, không nằm trên khung chứa hai dòng chữ báo. Trình đọc màn hình có thể giữ lại câu nằm trong phần tử đang bận.

## 3. Lưu một dòng

### 3.1 Vì sao là "thêm món mới rồi xóa món cũ"
- **Vấn đề.** `/cart/change.js` không đổi được biến thể của một dòng (đo 2026-12-23, `docs/plans/cart-tools.md` mục 1).
- **Giải pháp.** Thêm biến thể mới với cùng số lượng, toàn bộ thuộc tính (cả khóa bắt đầu `_`) và gói định kỳ nếu biến thể mới có gói đó. Thêm xong mới đưa dòng cũ về 0.
- **Ưu.** Thêm lỗi thì dòng cũ còn nguyên.
- **Nhược.** Có lúc giỏ chứa cả hai món. Khách rời trang đúng lúc đó thì giỏ giữ cả hai (ngoài phạm vi, `docs/tasks/cart-tools-d.md` mục 3).

### 3.2 Vì sao có bước xác nhận bằng `change.js`
- **Vấn đề.** Nhìn qua thì `add.js` trả 200 là thêm được. **Không đúng.** Đo thật ngày 2026-12-25 (sản phẩm `qa-stock-states`): `add.js` trả 200 cho cả biến thể đã hết hàng hoặc số lượng vượt tồn, và `/cart.js` vẫn liệt kê đủ. Phải tới lần `change.js` kế tiếp máy chủ mới cắt.
- **Ví dụ.** Dòng cũ L × 5, cỡ S còn 3. Thêm S × 5: 200, giỏ ghi đủ 5. Nếu xóa L ngay thì chính lệnh xóa đó làm máy chủ cắt món S, và khách mất cả hai.
- **Giải pháp.** Trước khi xóa, gửi `change.js` cho dòng MỚI với **đúng số lượng nó đang có**. Lệnh này không đổi gì, nhưng buộc máy chủ kiểm tồn kho. Thiếu hàng thì máy chủ trả 422, module trả giỏ về như trước (`giveUp`, `takeBack`).

| Bước | Request | Để làm gì |
|---|---|---|
| 1 | GET `cart.js` | biết giỏ trước khi thêm: dòng cũ, số lượng, món mới đã có bao nhiêu |
| 2 | POST `cart/add.js` | thêm món mới |
| 3 | GET `cart.js` | món mới tăng đủ chưa |
| 4 | POST `cart/change.js`, số lượng giữ nguyên | **xác nhận còn hàng** |
| 5 | GET `cart.js` | sau xác nhận có còn đủ không |
| 6 | POST `cart/change.js`, số lượng 0, kèm `sections` | xóa dòng cũ, lấy luôn HTML giỏ mới |

Vậy một lần lưu thuận lợi là đúng 1 `add.js` và 2 `change.js`.

- **Ưu.** Không xóa món cũ khi món mới chưa chắc còn hàng.
- **Nhược.** Mỗi lần lưu thêm 1 POST và 1 GET, khách chờ lâu hơn (chưa đo thời gian).
- **Cách khác.** Kế hoạch ban đầu (H8) xóa dòng cũ ngay sau khi `/cart.js` báo đủ. Bỏ sau phép đo trên; lead chấp nhận lệch kế hoạch 2026-12-25.

### 3.3 `/cart.js` quyết định, không phải mã trả về
Mất phản hồi không có nghĩa là lệnh chưa được ghi. Vì vậy `addLine`, `confirmLine` nuốt lỗi mạng rồi đọc lại giỏ.

- So bằng **số lượng của các món giống nhau** (`countOf`): cùng biến thể, cùng thuộc tính (không kể thứ tự khóa), cùng gói. Ví dụ giỏ đã có M × 1, đang sửa dòng × 2: thêm xong phải thấy ít nhất 3.
- Không so bằng khóa dòng. Khóa của món có giảm giá tự động đổi khi số lượng của nó đổi (đo M3).
- `takeBack` chỉ lấy lại tối đa bằng số lượng của lần lưu này. Món khách thêm từ tab khác trong lúc đó được giữ.

### 3.4 Bốn kết cục
| Kết cục | Nghĩa | Khách thấy | Thử lại |
|---|---|---|---|
| **saved** | món mới vào giỏ, món cũ đã ra | Hộp thoại đóng, focus ở bút chì của dòng mới, vùng live đọc "Options updated" | Không cần |
| **failed** | giỏ được biết là như trước | Câu của máy chủ nếu 422 có `description` hoặc `message`, không thì "Couldn't save your change. Please try again." Tùy chọn và Save còn nguyên | **Ngay**, trong cùng hộp thoại |
| **both** | món mới (hoặc một phần) đã vào nhưng món cũ chưa ra | "The new option was added, but the old one couldn't be removed. Your cart has both." Tùy chọn và Save bị ẩn, focus ở nút X | Phải đóng rồi mở lại |
| **unknown** | một lệnh ghi không có trả lời dùng được, và giỏ cũng không đọc được; hoặc món mới bị cắt sau khi đã xác nhận | "We couldn't confirm your change. Check your cart before trying again." Tùy chọn và Save bị ẩn, focus ở nút X | Phải đóng rồi mở lại |

**Vì sao `both` và `unknown` khóa việc thử lại.** Món mới có thể đã nằm trong giỏ. Cho bấm Save lần nữa là có thể thêm thừa. Lần mở sau, biến `staleText` (khác rỗng) buộc giỏ vẽ lại TRƯỚC khi hiện tùy chọn; vẽ lại không được thì hộp thoại báo lỗi tải, vẫn không cho lưu.

**`staleText` là gì.** Một câu, vừa là cờ "giỏ trên màn hình có thể là bản cũ", vừa là lý do. Sau `both`, `unknown` nó là câu của kết cục đó; sau khi lưu được mà vẽ lại hỏng nó là câu `saved_stale`. Module gửi câu này cho hàng đợi, nên lần mở sau mà vẽ lại vẫn hỏng thì dòng hàng vẫn ghi đúng lý do. Đọc được dòng và vẽ lại xong thì nó về rỗng. **Giới hạn:** nó thuộc cả giỏ, không theo dòng; khách mở bút chì của dòng khác lúc giỏ còn cũ mà vẽ lại hỏng thì câu hiện ở dòng đó (`docs/refactor-backlog.md`).

**Vì sao có `unknown` riêng** (lead chốt 2026-12-25):

| Lựa chọn | Được | Mất |
|---|---|---|
| **Thêm kết cục `unknown`** (chọn) | Câu báo đúng sự thật | Thêm một khóa locale |
| Dùng chung `both` | Không thêm khóa | Nói sai khi chưa có gì được thêm |
| Nhớ số lượng ban đầu qua các lần mở | Có thể cho lưu lại ngay | Có thể làm mất hàng |

Hai trường hợp không gửi lệnh ghi nào:
- Chọn lại đúng biến thể cũ: đóng, 0 POST.
- Mã lỗi nội bộ `plan`: khách bấm Save trước khi module đọc xong dòng, và món sẽ mất gói. Module dừng, hiện ghi chú về gói để khách đọc; bấm Save lần nữa thì lưu.

**Lưu được nhưng vẽ lại giỏ hỏng hai lần:** vẫn tính là saved. Hộp thoại đóng, dòng hàng hiện "Options updated, but the cart couldn't be refreshed. Reload the page." (`saved_stale`) vì giỏ trên màn hình còn là bản cũ. Lúc này vùng live KHÔNG đọc "Options updated" (`isDrawn` là `false`): trước Task.07 khách nghe hai câu trái nhau. Cái mất: thêm một khóa locale. Lần vẽ lại thứ hai được thì `enqueue` resolve như thường, và vùng live đọc "Options updated".

### 3.5 Đóng hộp thoại khi đang lưu
Việc lưu chạy tiếp, vì nó không dùng `signal` của lần mở. Module không kéo focus. Nếu lỗi, `api.reportLine` ghi câu lỗi ở chính dòng hàng. `sheet.open` và `opening === current` được kiểm trước khi chạm vào hộp thoại, vì khách có thể đã mở bút chì của dòng khác.

## 4. Mở và chọn
| Điểm | Vì sao |
|---|---|
| URL đọc lại từ `data-edit-url` mỗi lần mở | Module gắn một lần cho mọi dòng |
| Có `if (sheet.open) open()` ở cuối `attach` | Hộp thoại mở được trước khi module về |
| Dòng đọc qua `enqueue` | Một lệnh `+` đang bay có thể đổi khóa, số lượng của dòng |
| Không đọc được dòng thì báo lỗi như không tải được tùy chọn | Không có dòng thì không lưu được gì |
| Focus vào radio đang chọn chỉ khi focus còn ở nút X | Khách đã chuyển đi thì không giật lại |
| Đóng thì hủy request và xóa ruột | Ở `/cart` có hai hộp thoại cùng loại (ngăn giỏ, trang); ruột của chúng dùng chung `id` |
| Đang lưu thì chặn `click` trong vùng nội dung | Lựa chọn phải giữ đúng cái đã gửi. Phím mũi tên trên radio cũng sinh `click` nên cũng bị chặn |

**Gói định kỳ (`applyPlan`):**

| Biến thể mới | Hiện gì | Save |
|---|---|---|
| Có gói của dòng | không gì | mở |
| Không có gói đó | "This option has no subscription. It will be a one-time purchase." | mở |
| Chỉ bán kèm gói, dòng không có gói phù hợp | "This option is only sold with a subscription." | khóa |

Người dùng chọn cho lưu khi mất gói. Được: khách không bị kẹt. Mất: dễ bỏ sót việc mất gói.

**Câu ở dòng status khi không có request nào chạy (`noteOf`, Task.07).** `say()` ghi câu này ngay khi hết trạng thái tải:

| Thứ tự xét | Điều kiện | Câu |
|---|---|---|
| 1 | chưa có tùy chọn, hoặc đang `both`/`unknown` | rỗng |
| 2 | `data-plan-missing` | `data-text-plan-required` |
| 3 | `data-plan-lost` | `data-text-plan-note` |
| 4 | Save bị khóa | nhãn của Save: "Sold out" hoặc "Unavailable" |
| 5 | còn lại | rỗng |

- **Vấn đề.** Đổi sang lựa chọn hết hàng thì chỉ có nhãn Save đổi, trình đọc màn hình không báo (WCAG 4.1.3). Câu mất gói trước đây là một thẻ `p` trong section, cũng không được báo.
- **Giải pháp.** Ghi cả hai vào `[data-line-edit-status]`, vùng live có sẵn trong trang.
- **Nhược.** Đổi cỡ có thể nghe "Sold out" hai lần. Câu mất gói nằm dưới nút Save; đo ở Chromium, câu nằm trọn khung khi focus tới Save.
- **Cách khác.** `aria-disabled` cho Save: vẫn không báo. Thêm `role="status"` vào `p` trong section: vùng live vừa chèn thường không được đọc.

## 5. Vì sao nạp lười, và vì sao cần JS
- **Vấn đề.** Phần lớn lượt xem trang không sửa dòng giỏ. Ngăn giỏ lại có ở mọi trang.
- **Giải pháp.** Lúc tải trang: 0 request cho file này và cho section tùy chọn (AC T03a-P1). Biên bản chốt: "phần nặng chỉ tải khi khách mở".
- **Ưu.** Không thêm việc lúc tải trang ngoài vài dòng ở hai loader.
- **Nhược.** Lần mở đầu phải chờ chuỗi module rồi tới section. Hộp thoại mở ngay và hiện "Loading options…" để khách biết.
- **Không có JS thì sao.** Lưu cần nhiều request nối nhau, form thường không làm được. Bút chì vẫn in trong HTML nhưng bị ẩn bằng `@media (scripting: none)`, để không có nút bấm mà không làm gì ([cart-line-item-liquid.md](cart-line-item-liquid.md) mục 4.9).
- **Có JS nhưng module hỏng:** hộp thoại vẫn mở và hiện "Something went wrong. Please try again."; nút X vẫn đóng được.

## 6. Khả năng truy cập
- Đang tải, đang lưu, hết hàng, ghi chú về gói: `[data-line-edit-status]` (`role="status"`). Lỗi: `[data-cart-tool-error]` (`role="alert"`). Cả hai nằm TRONG hộp thoại, vì vùng live của giỏ bị khóa khi có hộp thoại đang mở.
- Focus được đưa về nút X trước khi tùy chọn bị ẩn, nên không rơi về `body`.
- Kết quả Task.07, đo trên trang thật 2026-12-25 (`docs/tasks/cart-tools-d.md` mục 7):

| AC | Kết quả | Phạm vi |
|---|---|---|
| T07-A1 axe | 48/48 đạt, 0 vi phạm | 12 trạng thái, ngăn giỏ và `/cart`, 375 và 1440 |
| T07-A2 bàn phím, vùng live | đạt, trừ một ca ở ngăn giỏ | ca đó: đóng cả ngăn khi đang lưu thì câu kết quả nằm trong vùng live của dialog đã đóng (`docs/refactor-backlog.md`) |
| T07-A3 màn hình hẹp | đạt, kể cả focus phải thấy được ở chữ 200 % | 320×640, 375×667, 375 chữ 200 % |
| T07-A4 NVDA, VoiceOver, iPhone, theme editor, gói thật | CHỜ NGƯỜI | |

- Nợ nhỏ: ở chữ 200 %, dòng lỗi dính che một phần ô màu đang focus; bút chì 32×32 px (đạt mức tối thiểu 24, mong 44).

## 7. Bảo mật
Thuộc tính dòng và câu lỗi của máy chủ là dữ liệu không do theme viết: chỉ ghi bằng `textContent`. HTML của section được đọc bằng `DOMParser`, script bên trong không chạy. AC T03b-S1 đạt.

## 8. Hiệu năng
| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 19.425 B | `wc -c`, 2026-12-25, sau Task.07 |
| Minified | 7.097 B | `tools/qa/js-size.cjs`, như trên |
| Minified + gzip | 2.977 B (trước Task.07: 2.871 B) | như trên |

Task.06 (2026-12-25), Lighthouse chặn script nền tảng Shopify, trung vị 5 lượt; `/cart` có 2 dòng:

| Trang | Thiết bị | Performance | Accessibility | LCP | CLS |
|---|---|---|---|---|---|
| `/` | mobile | 93 | 100 | 2.775 ms | 0 |
| `/cart` | mobile | 95 | 100 | 2.582 ms | 0 |
| `/` | desktop | 93 | 100 | 1.444 ms | 0,001 |
| `/cart` | desktop | 99 | 100 | 580 ms | 0,001 |

LCP mobile của hai trang trên mức 2,5 s, xử lý ở đợt refactor. Trang chủ bằng mốc trước tính năng này (2,78 s, PRD-24); `/cart` không có mốc cũ để so.

CLS từ lúc bấm bút chì tới khi lưu xong, chặn font, section và `add.js` trễ 1 s: 1440 px 0; 375 px 0,022 (vỏ bảng đổi chiều cao), ở cả ngăn giỏ và `/cart`. Lệnh: `node qa/cart-line-edit-cls.cjs`.

## 9. Giới hạn đã chấp nhận
| Giới hạn | Vì sao chấp nhận |
|---|---|
| `add.js` đứt mạng, giỏ đọc được mà chưa thấy món, rồi máy chủ mới ghi: bấm Save lại thì thừa hàng | Đổi lấy việc khách lưu lại được khi mạng đứt |
| WebKit, bấm chuột bút chì ở `/cart` trước khi script chạy: hộp thoại tự đóng, focus về danh sách giỏ | Chỉ xảy ra trong khoảng trước khi script chạy; bấm lần nữa là được |
| Rời trang giữa lúc thêm và xóa: giỏ có cả hai | Ngoài phạm vi |
| Kết cục `both` hoặc `unknown` mà vẽ lại cũng hỏng: số in trên dòng là số cũ, bấm `+` có thể mất 1 món | Hiếm, ghi ở `docs/refactor-backlog.md` |
| Theme Store có thể coi đây là chức năng của app | Người dùng chọn làm (phương án A, 2026-12-24), chấp nhận có thể phải gỡ |

## 10. Đã kiểm và chưa kiểm
Nguồn: `docs/tasks/cart-tools-d.md` mục 7. Task.03b qua cổng 2026-12-25: N1 (ngăn giỏ và `/cart`; Chromium, WebKit), N2, N3, N4, S1 đạt.

Task.07 qua cổng cùng ngày, xem mục 6.

**Chưa kiểm:** theme editor, Firefox, trình đọc màn hình, iPhone, giảm giá tự động đổi khóa dòng giữa lúc lưu, sản phẩm thật bắt buộc gói, N2 ở `/cart` và ở WebKit.

## 11. Tự kiểm tra khi sửa file này
Chạy từ `tools/`, cần theme dev và `STORE_PASSWORD`; cách dùng ở đầu mỗi script.
1. `node qa/cart-line-edit.cjs open`, rồi `pick`, `redraw`, `load`: mã thoát 0. `load`: 0 request `cart-line-edit`, `product-form.js`, `cart-drawer-update.js` lúc tải `/` và `/cart`.
2. `node qa/cart-line-edit-save.cjs save`: mã thoát 0. Một lần lưu = 1 `add.js`, 2 `change.js`.
3. `node qa/cart-line-edit-fail.cjs fail` rồi `race`: mã thoát 0. Bấm Save hai lần nhanh: 1 `add.js`. Chọn lại biến thể cũ: 0 POST.
4. Tay: dòng × 3 có thuộc tính `Note` và `_ref`, đổi cỡ, Save: `/cart.js` có 1 dòng mới × 3 đủ hai thuộc tính, dòng cũ mất.
5. `node qa/js-size.cjs ../assets/cart-line-edit.js`: gzip khoảng 2.977 B (ghi nhận, không phải trần).
6. `node qa/cart-line-edit-a11y.cjs a1`, `a2`, `a3`: chỉ còn FAIL đã biết ghi ở `tools/qa/README.md` (ca `closed-saving` ở ngăn giỏ; ca `unknown` ở `/cart`, phép kiểm `othersExposed`).
7. Chọn một lựa chọn hết hàng: dòng status ghi "Sold out". Chọn lại lựa chọn còn hàng: dòng status rỗng.

Cập nhật tài liệu này khi: đổi thứ tự các bước lưu, thêm hoặc bớt kết cục, đổi `data-*` ở mục 2, đổi câu mà `noteOf` chọn, đổi `api` của `cart-drawer-update.js`.

## Câu hỏi mở
- T07-A4: chờ người dùng thử tay.
- Một lần lưu mất bao lâu trên mạng chậm: chưa đo.
- File chứa cả phần tính toán giỏ (`replaceLine` và các hàm quanh nó) lẫn phần hộp thoại. Có nên tách ở đợt refactor không? Hỏi lead.
- Bundle, dòng cha con, thẻ quà tặng, sản phẩm bắt buộc gói: chưa thử bằng hàng thật.
