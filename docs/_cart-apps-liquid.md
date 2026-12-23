# _cart-apps.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_cart-apps.liquid`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [custom-liquid-liquid.md](custom-liquid-liquid.md) · [apps-liquid.md](apps-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/app-blocks.md` · `docs/tasks/app-blocks.md`

"App area": vùng đặt ứng dụng ở trang giỏ và ngăn giỏ (PRD-21a), viết tay. Đây là `static block` (khối đặt cứng bằng `content_for 'block'`, merchant không xóa hay dời được), riêng tư (tên bắt đầu bằng `_`). Con của nó là khối ứng dụng và Custom Liquid.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, `"tag": null`, không preset |
| Nơi dùng | `sections/main-cart.liquid`, `sections/cart-drawer.liquid` (cùng `type: '_cart-apps'`, `id: 'cart-apps'`) |
| Mã PRD | PRD-21a |
| JS | Không có JS riêng; `assets/cart-drawer.js` có một điều kiện đọc `data-cart-apps` |
| Setting | Không |
| Con nhận | `@app`, `custom-liquid` |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật, rồi Biên bản chốt `docs/plans/app-blocks.md`.
- **Hai tên là hợp đồng:** `data-cart-apps` (JS và CSS của ngăn giỏ đọc) và `id: 'cart-apps'` (nội dung merchant đã thêm lưu trong JSON theo id này). Đổi id thì khối đã thêm không còn hiện, không có lỗi nào báo.

## 1. Vì sao vùng này nằm ngoài phần giỏ bị vẽ lại
- **Vấn đề.** Mỗi lần giỏ đổi, `cart-drawer-update.js` thay cả `[data-cart-content]` (trang giỏ), `#CartDrawer-Content` và chân ngăn giỏ. Ứng dụng nằm trong đó mất DOM và trạng thái JS. Nằm trong `<form>` giỏ thì form của ứng dụng cũng hỏng (form lồng form).
- **Giải pháp.** Đặt static block NGOÀI các phần đó:

```
Trang giỏ                          Ngăn giỏ (thân dialog)
cart-page                          p#CartDrawer-Live
  [data-cart-content]  bị thay     div#CartDrawer-Content   bị thay
</cart-page>                       div[data-cart-apps]      GIỮ NGUYÊN
div[data-cart-apps]    GIỮ NGUYÊN  (.overlay-dialog__footer bị thay)
```
- **Ưu.** Đổi số lượng, xóa dòng, áp mã: vùng vẫn là cùng một node.
- **Nhược.** Ở trang giỏ, `.main-cart` cao tối thiểu bằng màn hình nên giỏ ít món thì vùng nằm dưới màn hình đầu, có khoảng trống phía trên (câu hỏi 1 của task, lead giữ mặc định).
- **Cách khác.** `content_for 'blocks'` của section: một section chỉ có một vùng, và ở `main-cart` vùng đó đang nằm trong phần bị thay.

**Vì sao trong luồng trang, không ở lớp nổi:** người dùng chốt 2026-12-23. Nổi lên thì che nội dung. Cái mất: ứng dụng nạp muộn có thể đẩy phần bên dưới. Ứng dụng nổi dùng `app embed`. Bảng đủ: [apps-liquid.md](apps-liquid.md) mục 1.

## 2. Tham số và setting
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `placement` | chuỗi | không | trống | `'page'` ở trang giỏ: thêm class `b-cart-apps--page`. Ngăn giỏ không truyền |

```liquid
{% content_for 'block', type: '_cart-apps', id: 'cart-apps', placement: 'page' %}
```
Không có setting.

## 3. Cấu trúc HTML và khung rỗng
- **Vấn đề.** Vùng chưa có gì mà vẫn in một `div` thì trang giỏ có khoảng trống, và CSS `:has()` của ngăn giỏ tưởng là có ứng dụng.
- **Giải pháp.** `capture` kết quả `content_for 'blocks'`, `strip`, chỉ in khung khi khác rỗng:
```
div.b-cart-apps[.b-cart-apps--page][data-cart-apps]  + block.shopify_attributes
  … khối ứng dụng / custom-liquid
```
- `"tag": null` là bắt buộc ở block này và ở `custom-liquid`: thiếu nó Shopify tự bọc một `div`.
- **Nhược.** Vùng trống thì trong khung xem trước không có gì để bấm vào; chọn "App area" ở cây bên trái.

## 4. CSS
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 4 | `.b-cart-apps`: `display: grid`, `gap` và `margin-block-start` = `--stf-space-24` | file này |
| 4 | `.b-cart-apps--page`: `width: min(100% - 2 * var(--stf-layout-padding), var(--stf-size-1200))`, canh giữa, `padding-block-end: var(--stf-space-32)` | file này |
| 4 | `.cart-drawer__content:has(+ [data-cart-apps]) { min-height: 0 }` | `sections/cart-drawer.liquid` |

**Bẫy:** `.b-cart-apps--page` chép lại biểu thức độ rộng của `.main-cart`. Đổi độ rộng trang giỏ thì đổi cả hai.

## 5. JavaScript và hợp đồng cho ứng dụng

### 5.1 Ứng dụng tự đổi giỏ
Theme không thêm API mới. Dùng hai sự kiện sẵn có, đều trên `document`. **Ứng dụng đổi giỏ phải phát CẢ HAI:**

| Sự kiện | Chiều | Ai nghe / ai phát | Kết quả |
|---|---|---|---|
| `cart:refresh` | ứng dụng **phát** sau khi đổi giỏ | `cart-drawer.js` nghe | Chỉ ngăn giỏ và số trên header được làm mới |
| `cart:updated` | ứng dụng **phát** sau khi đổi giỏ, và **nghe** | `cart-page.js` nghe để vẽ lại bảng ở `/cart` khi `detail.source` khác `id` của nó; theme cũng phát sau khi giỏ đổi, `detail.source` là `id` của `<cart-drawer>`, của `<cart-page>`, hoặc `'product-card'` | Bảng ở `/cart` vẽ lại; ứng dụng tính lại theo giỏ mới |

```js
// sau khi ứng dụng đổi giỏ: phát cả hai
document.dispatchEvent(new Event('cart:refresh'));
document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: 'my-app' } }));

// nghe thay đổi của theme (sự kiện do chính ứng dụng phát cũng tới đây: lọc theo source)
document.addEventListener('cart:updated', (event) => { /* event.detail.source */ });
```
`cart:updated` không phát khi theme chỉ vẽ lại (`refresh()`).

`'my-app'` là tên ví dụ: đặt `source` riêng, không trùng `id` của `<cart-page>` và `'product-card'`. Vì sao cần cả hai: `cart-page.js` không nghe `cart:refresh`, còn `cart-drawer.js` không nghe `cart:updated`. Đã chạy thử thật ở `/cart`, 1440, Chromium: ĐẠT, không lặp vô hạn. **CHƯA KIỂM:** trình duyệt khác, ứng dụng thật.

### 5.2 Tên ứng dụng phải tránh trong ngăn giỏ
Vùng này nằm bên trong `<cart-drawer>`, nơi `cart-drawer-update.js` nghe sự kiện theo tên. Dùng trùng tên thì phần tử của ứng dụng bị xử lý như của giỏ (kế hoạch mục 8, lead quyết ghi tài liệu, không sửa):

| Tên | Hậu quả (đọc code) |
|---|---|
| `data-key` | Phần tử bị coi là một dòng giỏ |
| `data-quantity-field` | Enter bị chặn; `change` bị xử lý như ô số lượng |
| `.cart-line-item__remove` | Bên trong `[data-key]`: bấm là xóa "dòng" đó |
| `data-cart-tool`, `data-cart-tool-form`, `data-cart-tool-src` | Mở thì theme nạp module công cụ; submit của form công cụ bị chặn |
| id `CartDrawer-Note` | Bị lưu làm ghi chú đơn hàng |

`data-cart-count` cũng nên tránh ở mọi nơi trên trang: khi giỏ đổi, mọi phần tử có thuộc tính này bị thay bằng bong bóng số lượng.

### 5.3 Form của ứng dụng trong ngăn giỏ
`cart-drawer.js` chặn mọi `submit` không phải nút Checkout. Với form nằm trong `[data-cart-apps]` thì handler thoát sớm nên form gửi được ([cart-drawer-js.md](cart-drawer-js.md) mục 3.1). Kết quả kiểm (functional-qa, d5d3245): AC-T03-N1 ĐẠT 6/6, N2 ĐẠT 4/4, Chromium và WebKit; code cũ FAIL 4 ca trong ngăn giỏ; +70 B gzip. Ở trang giỏ, vùng nằm ngoài `<cart-page>` nên không bị chặn.

## 6. Khả năng truy cập
Khung không có landmark hay tên. Thứ tự Tab trong ngăn giỏ: dòng giỏ, vùng ứng dụng, chân, Checkout. Đo (AC-T01-02-A1, a11y-auditor): axe 0 ở ngăn giỏ, trang giỏ ở 1440 và 320; Checkout thấy được ở 320×640. Vùng được chèn bằng kịch bản đo với Custom Liquid, chưa phải ứng dụng thật.

## 7. Hiệu năng
0 request thêm. Chưa có ứng dụng: HTML hai section trùng bản trước (AC-T01-02-P2), CLS `/cart` 2 dòng 1440 và 375: 0 trước, 0 sau (Lịch sử task, Chromium).

## 8. Trạng thái
| Trạng thái | Hiển thị |
|---|---|
| Chưa có khối con | Không in gì; ngăn giỏ giữ `min-height: 100%` |
| Có khối con | Khung `data-cart-apps`; nội dung giỏ không còn lấp đầy thân dialog |
| Giỏ trống | Vùng vẫn hiện (static block nằm ngoài nhánh có hàng) |
| Nội dung rộng không tự cuộn | Có thể làm các khối cùng vùng giãn theo; xem lại khi thử ứng dụng thật (Lịch sử task) |

## 9. Theme editor
**Phải mở ngăn giỏ trong khung xem trước mới thấy ứng dụng.** Chọn khối ở cây bên trái không tự mở ngăn (muốn tự mở cần thêm JS, ngoài điều đã chốt). Người dùng đã thử thêm Custom Liquid ở cả hai nơi: chữ hiện và còn sau khi tải lại (AC-T01-02-N4).

**CHỜ NGƯỜI:** ứng dụng thật (AC-T03-N4, gồm đo CLS khi khối nạp muộn). **CHƯA KIỂM:** Firefox, theme editor thật cho T03, WebKit của T01-02.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Chưa thêm khối: 0 `[data-cart-apps]` ở `/cart` và ngăn giỏ.
3. Thêm Custom Liquid `<p>Test</p>` ở hai nơi: mỗi giỏ đúng 1 `[data-cart-apps]`.
4. Đổi số lượng, xóa dòng, áp mã: node `[data-cart-apps]` vẫn là node cũ (`node qa/cart-apps.cjs survive`, từ `tools/`).
5. Ngăn giỏ: mép trên vùng cách nội dung giỏ 24 px; `#CartDrawer-Content` có `min-height` 0.
6. 320 px: `scrollWidth` = 320.

Cập nhật tài liệu này khi: đổi `data-cart-apps`, id `cart-apps`, danh sách con, vị trí vùng, hoặc `cart-drawer-update.js` nghe thêm tên mới.

## Câu hỏi mở
- `docs/plans/app-blocks.md` mục 5 còn ghi ứng dụng chỉ gọi `cart:refresh`; cách đúng là phát cả hai (mục 5.1). Lead cập nhật kế hoạch nếu cần.
- Ứng dụng dùng trùng tên ở mục 5.2: chỉ ghi tài liệu; xem lại khi thử ứng dụng thật.
