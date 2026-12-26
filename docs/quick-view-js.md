# quick-view.js — lý do, giải pháp, ưu nhược điểm

File: `assets/quick-view.js`
Liên quan: [quick-view-liquid.md](quick-view-liquid.md) · [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [product-card-js.md](product-card-js.md) · [product-form-js.md](product-form-js.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [product-media-video-liquid.md](product-media-video-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md` §6b/§7 · báo cáo `docs/reports/quick-view.md`

ES module (không phải custom element) điều khiển MỘT phiên quick view: lấy HTML sản phẩm từ SRA, chèn vào hộp thoại, mở/đóng, thông báo trạng thái. **Từ PRD-17r, đổi biến thể, nút −/+ số lượng và gửi giỏ nằm ở `assets/product-form.js`** ([product-form-js.md](product-form-js.md)); file này gọi `bindProductForm` mỗi lần mở (mục 2.8). Nạp LƯỜI: không có thẻ `<script>` nào in nó; `product-card.js` `import()` nó khi khách có ý định (hover, focus hoặc click nút "Choose options"). Viết tay. Trách nhiệm duy nhất: phiên quick view. Gọi cart drawer CHỈ qua `window.productCardQuickAdd` (kế hoạch §6b).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator, không bản minified trong repo.
- Phụ thuộc ngầm (đổi là gãy mà không báo lỗi): mọi hợp đồng DOM ở [quick-view-liquid.md](quick-view-liquid.md) mục 0 và [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) mục 0; `window.productCardQuickAdd.{drawer, add}` ([product-card-js.md](product-card-js.md) mục 2.5); sự kiện `overlay:close` của [overlay-dialog-js.md](overlay-dialog-js.md); `script[src*="carousel-slider"]` trong phản hồi.
- **Trần byte đã nới (Biên bản 2026-12-11 T04, người dùng "ok"):** 5 KB minified / 2 KB gzip (từ 4 KB / 1,8 KB, rồi 4.096/1.843). Đo T04b: 4.914/1.982; báo cáo nghiệm thu: 4.914 min / 1.979 gzip (khi còn MỘT file). **Mất:** tổng JS theme ~15,5/16 KB gzip, còn ~0,9 KB cho PRD-08c.
- **Sau PRD-17r (báo cáo `docs/reports/product-form-core.md`):** `quick-view.js` 1.150 B gzip, `product-form.js` 1.050 B gzip, cộng 2.200 B = trần kế hoạch (`docs/tasks/product-form-core.md` AC-T03-P1). Hai file đều lười, không tính vào 16 KB lúc tải. Các số "Raw/Minified" ở mục 5 là của bản MỘT file, **đã cũ**.
- **PRD-17b (2026-12-14) đã đổi:** import tĩnh `./product-form.js` bị thay bằng `import(src)` với `src` = `[data-quick-view-root]` `dataset.productFormSrc` (URL `asset_url`, có `?v=`). Xem mục 2.9. Phần còn lại của mục 2.8 và 5 viết trước ngày này: đọc kèm mục 2.9.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Cách nạp | `import(src)` từ `product-card.js`, `src` = `[data-quick-view-root]` `dataset.quickViewSrc` |
| Export | `prefetch(link)` → `Promise<string>` (HTML, có cache theo URL); `open(link, detail)` → mở dialog |
| Import (17b) | `import(src)` động, `src` = `dataset.productFormSrc` của `[data-quick-view-root]`; lấy `bindProductForm`, `fetchHtml`, và từ PRD-20d `productSectionUrl`, `installStyle` từ module. Thiếu `src` thì reject `product-form src missing` |
| Thuộc tính `data-*` đọc | `[data-quick-view-root]`, `[data-quick-view-content]`, `[data-quick-view-status]` (+ `data-loading/error/adding/failed`, đọc trong `sayInto`); `[data-media-type]` trên slide video (mục 2.10); `[data-model-open]`, `data-src` và `data-state` của `<product-model>` (mục 2.11). Các hook `data-product-form`, `data-option-input`, `data-quantity-*` giờ do `product-form.js` đọc |
| Thuộc tính ghi | `aria-busy` trên link mở; `data-state` trên vùng status; `data-state` = `loading` hoặc `error` trên `<product-model>` (mục 2.11); `data-section-stylesheet` trên thẻ `<style>` chèn; `aria-labelledby` của dialog. `aria-busy` trên `[data-quick-view-content]`, `data-loading` + `aria-disabled` trên nút Add: do `product-form.js` ghi (Grep: `aria-busy`, `data-loading`, `aria-disabled` đều nằm trong `assets/product-form.js`; xem [product-form-js.md](product-form-js.md)) |
| Sự kiện nghe | `overlay:close` (từ dialog, `once`); `shopify:section:load/unload` và `cart:updated` (PRD-20b) đều xóa cache; `click` trên `[data-quick-view-content]` để nạp trình xem 3D (mục 2.11). Các sự kiện `change`, `click`, `submit`, `formdata` do `bindProductForm` gắn |
| Sự kiện phát | Không |
| API gọi ngoài | `bindProductForm(content, { signal, sectionUrl, render, say, opener, onAdded })`; `window.productCardQuickAdd` do `product-form.js` gọi (không còn gọi trực tiếp từ file này) |

## 2. Quyết định
### 2.1 Nạp lười theo ý định (Biên bản "A")
- **Vấn đề:** quick view ~5 KB min không được cộng vào JS lúc tải của mọi trang collection.
- **Giải pháp:** loader nhỏ trong `product-card.js` (mục 2.6 của [product-card-js.md](product-card-js.md)); `prefetch` chạy khi hover/focus, `open` chạy khi click. Cache theo URL trong `Map`; request lỗi bị xóa khỏi cache.
- **Ưu:** 0 B và 0 request quick view lúc tải: trang thật idle 0 module/0 HTML; hover nút 1 module + 1 HTML; hover lại 0 request thêm (C1-I3).
- **Nhược:** **Tab qua 14 nút = 14 request HTML** (mỗi nút 1 lần, "đã biết" trong báo cáo C1-I3). Ý định tính theo NÚT, không theo thẻ: hover thẻ không kích hoạt.
- **Cách khác:** gói JSON biến thể (Biên bản B, loại); xem [quick-view-liquid.md](quick-view-liquid.md) 1.1.

### 2.2 Markup luôn do máy chủ trả về
`render()` chỉ `DOMParser` → `importNode` vào `[data-quick-view-content]`. JS không dựng chuỗi HTML (CLAUDE §0.5 luật 2). `DOMParser` tạo tài liệu inert: `<script>` trong phản hồi không chạy; riêng `carousel-slider` được `import()` thủ công nếu `customElements.get` chưa có.

> **PRD-17r:** các mục 2.3, 2.4, 2.5, 2.6 mô tả hành vi vẫn đúng với quick view, nhưng mã đã chuyển sang `assets/product-form.js` (tên hàm `changeVariant`, `submitForm`, `restoreChecked`, `restoreQuantity`, `ctx.pending` trong mô tả là bản MỘT file; hiện còn `stepQuantity`, `dropOptionFields` ở `product-form.js`). Lý do và đánh đổi chi tiết: [product-form-js.md](product-form-js.md). Hành vi được báo cáo `docs/reports/product-form-core.md` (B7) xác nhận không đổi.

### 2.3 Đổi biến thể: fetch lại, chỉ phản hồi cuối thắng
- **Vấn đề:** đổi Color/Size nhanh liên tiếp; phản hồi cũ đến sau không được ghi đè.
- **Giải pháp:** `changeVariant` hủy request trước bằng `AbortController` (`ctx.pending`); `aria-busy="true"` trên nội dung; sau khi chèn, khôi phục số lượng (`restoreQuantity`, kẹp theo `max`) và giữ focus ở control khách đang đứng, chỉ về radio khi focus bị mất (PRD-20d, [product-form-js.md](product-form-js.md) mục 5d).
- **Lỗi:** `restoreChecked` trả radio về lựa chọn tốt gần nhất, hiện trạng thái `error`, nội dung cũ vẫn dùng được.
- **Nhược:** mỗi lần đổi chờ ~150–300 ms (Biên bản); trong lúc chờ `submitForm` chặn gửi (variant id đã cũ) và nói lý do qua live region.

### 2.4 Thêm giỏ dùng chung với thẻ sản phẩm (Biên bản 2026-12-11)
- **Vấn đề:** luồng "POST `/cart/add.js` → `load()` → `refresh()` → mở drawer" đã có ở thẻ. Chép sang quick view là lặp (§0.5 luật 4).
- **Giải pháp:** `product-card.js` lộ `window.productCardQuickAdd.add`; `submitForm` gọi nó với `beforeOpen` = xóa cache + `dialog.close()`. Add thành công: dialog đóng rồi drawer mở. Lỗi: `add` reject với payload của `/cart/add.js`; quick view hiện `error.description` trong live region, dialog mở, nút dùng lại được (`setAdding(false)` trong `finally`).
- **Ưu:** một luồng cho hai nơi; mất vài chục byte JS lúc tải (người dùng chấp nhận).
- **Nhược:** quick view phụ thuộc vào `product-card.js` đã nạp. Không có `productCardQuickAdd` hoặc `drawer()` null thì submit thường (trang không có cart drawer) — `submitForm` return mà không `preventDefault`.
- **Bẫy:** Buy it now (`submitter.name === 'return_to'`) luôn submit thường tới checkout, kể cả khi quick view đang thêm.

**PRD-20b (2026-12-23).** `onAdded` nay chỉ `dialog.close()` và chỉ chạy khi `outcome` là `drawer`. Với setting "ở lại trang", hộp thoại giữ mở và `product-form.js` ghi câu `data-added` vào `[data-quick-view-status]`. Vì `onAdded` không chạy, việc xóa cache (tồn kho đã đổi) chuyển sang nghe `cart:updated` trên `document`. Được: cache đúng với mọi nguồn đổi giỏ. Mất: đổi giỏ ở ngăn giỏ cũng xóa cache, lần hover sau tải lại.

### 2.5 `aria-disabled` thay vì `disabled` khi đang thêm
Nút Add dùng `aria-disabled="true"` + `data-loading` để focus ở lại nút (không nhảy mất). CSS làm mờ và đổi con trỏ; kèm chữ trạng thái (không chỉ màu).

### 2.6 Bỏ trường option khỏi dữ liệu gửi
Radio `quick-view-option-*` nằm trong form giỏ để dùng được bàn phím; listener `formdata` xóa chúng khỏi mọi lần gửi (kể cả submit thường), chỉ `id` và `quantity` còn lại.

### 2.7 Thẻ style chèn trước `showModal()`
`installStyle` lấy `style[data-section-stylesheet]` của phản hồi, tạo thẻ mới `textContent` và `prepend` vào root (thay nếu nội dung khác). Chỉ một thẻ. Từ PRD-20d hàm này nằm ở `product-form.js` (`ctx.form.installStyle`), dùng chung với hộp thoại sửa dòng giỏ. Lý do cơ chế: [quick-view-liquid.md](quick-view-liquid.md) mục 1.2. **Rủi ro:** phản hồi không có thẻ này (local dev) → không style; chỉ preview online xác nhận.

### 2.8 Tách lõi form sang `product-form.js` (PRD-17r)
- **Vấn đề:** trang product (17a–17d) cần cùng logic đổi biến thể/stepper/gửi giỏ; chép lại là lặp (§0.5 luật 4).
- **Giải pháp:** `quick-view.js` giữ phần của riêng nó (cache, `render`, `say`, dialog; dựng URL section từ PRD-20d dùng `productSectionUrl` của `product-form.js`) và, sau khi chèn markup, gọi `bindProductForm(content, { signal: controller.signal, sectionUrl, render, say: ctx.say, opener: link, onAdded })` MỖI LẦN MỞ; `onAdded` gọi `dialog.close()` (xóa cache nay nằm ở listener `cart:updated`, mục 2.4). `endSession` abort `controller` nên hủy luôn request đang chờ của form.
- **Nhược:** import tĩnh +1 RTT, không `?v=` (xem mục 0); phụ thuộc `window.productCardQuickAdd` giữ nguyên.
- **Cách khác:** chưa có ghi nhận phương án khác ở nguồn đã đọc; 17b cân nhắc `import(src)` (backlog).

### 2.10 Video: dừng khi đóng, không nhận Tab khi khuất (PRD-29 T03b, 2026-12-25)
**Vấn đề.** Từ T03b xem nhanh có video ([quick-view-liquid.md](quick-view-liquid.md) mục 1.4). Hai chuyện xảy ra nếu không làm gì: (1) `<dialog>` đã đóng vẫn phát tiếng; (2) phím Tab rơi vào `<video controls>` ở slide đang khuất, khách không thấy focus ở đâu.

**Giải pháp 1, `stopMedia(content)`** (tên cũ `stopVideos`, đổi ở PRD-29 T03c vì nay dừng cả mô hình 3D). Chạy khi đóng (`overlay:close`) và ngay trước khi thay nội dung (`render`, tức cả khi đổi biến thể).
| Loại | Cách dừng | Vì sao |
|---|---|---|
| `<video>` | `pause()`, gỡ mọi `<source>` và `src`, gọi `load()` | chỉ `pause()` thì trình duyệt vẫn tải tiếp file video |
| `<iframe>` (YouTube, Vimeo) | gỡ khỏi DOM | trình phát thuộc trang khác; gỡ là cách duy nhất chạy được với mọi nhà cung cấp |
| `<product-model>` | thay bằng ảnh bìa của nó (mục 2.11) | rời DOM thì `product-model.js` tự gỡ trình xem |

Mở lại vẫn phát được, vì mỗi lần mở đều render markup mới từ `cache`.

**Giải pháp 2, giao slide khuất cho `carousel-slider.js` (FIX-57, commit c02e5854).** File này không còn canh slide. `carousel-slider.js` đặt `inert` cho slide khuất có trình phát hoặc mô hình 3D (FIX-66), dừng video khi khách chuyển slide và đưa focus về track ([carousel-slider-js.md](carousel-slider-js.md) mục 16).

| Tên cũ (T03b) | Nay |
|---|---|
| `guardHiddenVideos`, `SHOWN_RATIO`, `ctx.videoGuard` | đã bỏ khỏi `quick-view.js`; việc này do `setMediaInert`, `leaveMedia` và `pausePlayer` của `carousel-slider.js` làm |

**Ưu.** Trang sản phẩm và xem nhanh dùng chung một cơ chế, ngưỡng 0,6 chỉ còn một nơi.
**Nhược.** Hai file phụ thuộc nhau: bản mới của chúng phải lên **cùng lúc**. Sửa `carousel-slider.js` thì kiểm lại xem nhanh.
**Bẫy:** slide video vẫn phải có `data-media-type`. Mất thuộc tính này thì `stopMedia` bỏ qua video của slide, đóng hộp thoại mà tiếng vẫn phát, không báo lỗi.

**Nợ đã biết:** trên WebKit, phím mũi tên bên trong trình phát vẫn đổi slide (như bản cũ); trình phát Vimeo thật chưa thử.

**Kiểm.** AC C-N1, C-N2, C-A1, A-N5 đạt (Lịch sử `docs/tasks/product-3d-media.md`). **CHƯA KIỂM:** đóng khi YouTube đang phát, Space dừng video ở WebKit, NVDA/VoiceOver, iPhone, theme editor (E31).

### 2.11 Mô hình 3D: nạp khi bấm, gỡ khi đóng (PRD-29 T03c, 2026-12-26)
**Vấn đề.** Mở xem nhanh mà chưa bấm 3D thì không được tải gì của 3D (AC C3-P1). Trang collection cũng không có `main-product-loader.js` để nạp hộ.

**Giải pháp 1, `loadModel(event)`.** Nghe `click` trên `[data-quick-view-content]`, gắn mỗi lần mở với `signal` của phiên. Khi khách bấm `[data-model-open]`:
1. Bỏ qua nếu mô hình đang `loading`, hoặc `product-model` đã được định nghĩa (khi đó phần tử tự xử lý cú bấm).
2. Đặt `data-state="loading"`, rồi `import()` địa chỉ ở `data-src`. Phần tử được nâng cấp khi đang `loading` thì tự mở, nên cú bấm đầu không mất.
3. Lỗi: `data-state="error"` hiện câu lỗi, nút mở bấm lại được. Lần sau thêm `?quick-view-retry=<số lần lỗi>`, vì trình duyệt có thể nhớ lần `import()` hỏng của địa chỉ cũ.

Trang có sẵn `main-product-loader.js`: loader đó nghe trên `document` nên chạy sau, thấy `data-state="loading"` thì bỏ qua. Mô hình chỉ được nạp một lần.

**Giải pháp 2, trong `stopMedia`.** Mỗi `<product-model>` được thay bằng ảnh bìa (`:scope > img`) thay vì xóa hẳn: hộp thoại còn đang mờ dần, slide phải giữ chiều cao. Mô hình còn chờ module thì không bao giờ mở, vì đã rời trang.

**Video và 3D không cùng chạy.** File này không có sự kiện riêng để dừng video khi mở 3D. Mỗi thứ nằm ở một slide: rời slide thì `carousel-slider.js` dừng video, còn mô hình tự đóng khi khuất ([carousel-slider-js.md](carousel-slider-js.md) mục 16.5, [product-model-js.md](product-model-js.md) mục 2.5).

**Ưu.** Mở xem nhanh mà chưa bấm 3D: 0 request 3D.
**Nhược.** `loadModel` lặp khoảng 10 dòng với `main-product-loader.js`: đổi quy ước `data-state` thì sửa cả hai. **Cách khác:** tách module chung, loại vì thêm một request (lead chấp nhận lặp).

| Kiểm (`docs/tasks/product-3d-media.md`, Lịch sử 2026-12-26) | Kết quả |
|---|---|
| Trang thật, Chromium 1440: mở, đổi slide, đổi biến thể (khối ảnh giả), X, Esc, bấm nền; module, trình xem, `.glb` hỏng; CLS | C3-N1, C3-N2, C3-N3, C3-P1 đạt; CLS 0 |
| Trang thật, Chromium 1440 và 768: bàn phím, axe (C3-A1) | đạt sau FIX-66; axe 0 |
| Sản phẩm có video tải lên mà không có 3D: HTML như trước | **CHƯA KIỂM** |
| Trang thật, Firefox và WebKit | đạt 2026-12-26 (`quick-view-3d.cjs`, 1440 và 768). Safari máy thật: **CHỜ NGƯỜI** |
| NVDA, VoiceOver | **CHỜ NGƯỜI** |

**Giới hạn và nợ.** Script trình xem bị treo thì bấm lại vẫn báo lỗi, tải lại trang mới hết (lead chấp nhận). P2 chưa tái hiện: `tabindex` thừa trong `product-model.js` ([carousel-slider-js.md](carousel-slider-js.md) mục 16.8).

## 3. Luồng
```
hover/focus nút [data-quick-view]  → import(src) → prefetch(link)  → cache Map<url, Promise<html>>
click (không Ctrl/Meta/Shift/giữa) → preventDefault → open(link)
 open: link[aria-busy] chặn lặp → session cũ endSession → prefetch → render:
         parseSection → stopMedia (nội dung cũ) → replaceChildren → installStyle → loadCarousel
       → aria-labelledby = QuickViewTitle-<id> → nghe click (loadModel) → bindProductForm(content, {...}) → showModal()
 bấm [data-model-open] → loadModel → data-state="loading" → import(data-src) → mô hình tự mở | lỗi: data-state="error"
 trong lúc mở (mã ở product-form.js):
   change radio → fetch ?option_values (qua sectionUrl) → render → giữ focus (keepFocus)
   click [data-quantity-action] → stepQuantity (min, max, ±1)
   submit → Buy it now? / không drawer? → submit thường
          → đang chờ|đang thêm? chặn + nói lý do
          → productCardQuickAdd.add(...) → 'drawer': onAdded (dialog.close) → drawer mở | 'stay': dialog mở, báo "added"
 overlay:close → abort mọi thứ, stopMedia, say(), aria-labelledby về tiêu đề tạm, link.focus()
 mọi lỗi mở dialog → location.assign(link.href)  (rơi về trang sản phẩm)
```

## 4. Vòng đời, dọn dẹp, editor
Không custom element nên không `connectedCallback`. Dọn bằng một `AbortController` mỗi phiên (`session.controller`), `signal` truyền vào `bindProductForm` (gắn mọi listener của form) và vào listener `overlay:close`; `overlay:close` abort cả `ctx.pending`, xóa status, gỡ `aria-busy`, trả focus về link (`{ focusVisible: false }` nếu `detail > 0`, tức chuột). Một phiên mỗi lúc (`session`). Editor: `shopify:section:load/unload` xóa `cache` (markup prefetch cũ). Hành vi trong editor thật: **chưa kiểm** (nợ báo cáo).
Trạng thái (Task.04): `loading` (đang nạp biến thể), `error` (nạp lỗi), `adding`, `failed` (thêm lỗi). `added` (PRD-20b) đọc `data-added` qua `sayInto` khi thêm xong mà hộp thoại còn mở.

### 2.9 Nạp `product-form.js` qua `data-product-form-src` (PRD-17b, 2026-12-14)
- **Vấn đề:** import tĩnh `./product-form.js` có URL khác URL `asset_url` mà trang sản phẩm dùng; trang có cả hai sẽ chạy hai bản module. Cũng không có `?v=`.
- **Giải pháp:** hàm `loadForm()` giữ MỘT promise `formModule` mỗi trang, tạo bằng `import(src)`; lỗi thì đặt lại `null` để lần sau thử lại. `prefetch` gọi `loadForm()` rồi `fetchHtml(productSectionUrl(url, SECTION_ID))` (cache theo `link.href`); `open` chờ `Promise.all([prefetch(link), loadForm()])` rồi gọi `bindProductForm`. Prefetch đầu tiên đã khởi động import nên lúc mở không chờ thêm.
- **Ưu:** 1 bản module/trang (T03b-P1: `product-form.js` 1 request, 1 URL, `docs/reports/product-info.md` AC-6); có `?v=`.
- **Nhược:** `fetch` HTML giờ chạy TUẦN TỰ sau khi import xong (trước đây cũng là import tĩnh nạp trước rồi mới fetch, nên không chậm hơn). Lead chấp nhận. Thêm một hợp đồng ngầm `data-product-form-src` ([quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) mục 2.4).
- **Cách khác:** giữ import tĩnh: loại vì khác URL. Fetch HTML song song với import: chưa được ghi nhận là đã cân nhắc, hỏi lead nếu muốn tối ưu thêm.

## 5. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| **Sau PRD-29 T03c (2026-12-26):** `quick-view.js` | raw 8.270 B, min 3.179 B, gzip 1.353 B | `node tools/qa/js-size.cjs assets/quick-view.js`. Tăng do phần 3D (mục 2.11) |
| **Sau FIX-57 (2026-12-25):** `quick-view.js` | raw 6.594 B, min 2.686 B, gzip 1.188 B | `node tools/qa/js-size.cjs assets/quick-view.js`. Giảm vì phần canh slide khuất chuyển sang `carousel-slider.js` |
| **Sau PRD-29 T03b (2026-12-25):** `quick-view.js` | raw 7.628 B, min 3.190 B, gzip 1.400 B | raw: bản đã commit; min và gzip: `node tools/qa/js-size.cjs assets/quick-view.js`. Tăng do phần video (mục 2.10) |
| **Sau PRD-20d (2026-12-25):** `quick-view.js` | raw 5.676 B, min 2.435 B, gzip 1.098 B | `node qa/js-size.cjs`; nhỏ đi vì `installStyle` và phần dựng URL chuyển sang `product-form.js` (gzip 1.567 B) |
| **Sau PRD-17r:** `quick-view.js` gzip | 1.150 B | báo cáo `docs/reports/product-form-core.md` (B5) |
| **Sau PRD-17r:** `product-form.js` gzip | 1.050 B | cùng báo cáo; tổng 2.200 B = trần kế hoạch |
| **Sau PRD-17b (2026-12-14):** `quick-view.js` gzip | 1.224 B | gzip của bản minify (esbuild); `node qa/js-size.cjs ../assets/quick-view.js` 2026-12-14: raw 6.302, min 2.806, gzip 1.224 |
| Raw (bản MỘT file, cũ) | 10.559 B | `wc -c assets/quick-view.js`, 2026-12-11 |
| Raw gzip (bản MỘT file, cũ) | 3.567 B | `gzip -c`, có chú thích, 2026-12-11 |
| Minified (bản MỘT file, cũ) | 4.914 B | Báo cáo nghiệm thu (T04b) |
| Minified + gzip (bản MỘT file, cũ) | 1.979 B (T04b ghi 1.982) | báo cáo nghiệm thu; tài liệu này chưa tự minify |
Điều kiện của hai số sau PRD-17r (gzip của min hay raw) báo cáo không nêu: ghi "chưa xác minh". Trần (Biên bản, cho bản MỘT file): **5 KB min / 2 KB gzip**; trần mới cho cặp file: 2.200 B gzip (kế hoạch task). `product-card.js`: +240 B gzip lúc tải so với `dev` (báo cáo T06; trần Biên bản +0,6 KB). JS toàn theme ~15,5/16 KB gzip.

## 6. Hiệu năng (báo cáo T06, `docs/reports/quick-view.md`)
| Chỉ số | Kết quả | Điều kiện |
|---|---|---|
| Lighthouse Perf `/collections/all` mobile, A/B xen kẽ | dev 89 [82–92] n=8; quick view 91 [85–92] n=7; p=0,51; TBT p=0,86 | preview online; **tính ĐẠT theo "không hồi quy"** (Biên bản 2026-12-11 T06, người dùng "ok" phương án A) |
| Lighthouse Perf desktop | 100 | báo cáo |
| Lighthouse A11y | 100 | báo cáo |
| DOM lúc tải | +12 | báo cáo |
| Request thêm lúc tải | 0 | báo cáo |
| CLS khi mở dialog | 0 | T04-P1 |
**Nợ dự án:** collection mobile chưa ổn định ≥ 91 (TBT ~350 ms do Web Pixels/shop-js và lưới ~1.720 DOM) → việc perf riêng ở mốc template, sau PRD-08c.

## 7. Rủi ro và trạng thái biên
| Tình huống | Hành vi |
|---|---|
| Fetch lỗi khi mở | `location.assign(link.href)` (trang sản phẩm) |
| Không có vỏ | `open` rơi về `location.assign`; loader không chạy khi không có `[data-quick-view-root]` (B6) |
| Click lặp khi đang tải | `link[aria-busy]` bỏ qua |
| Mở thẻ khác khi phiên cũ còn | `endSession` hủy phiên cũ |
| Sản phẩm hết hàng | Server in "Sold out" disabled, không submit |
| Phụ thuộc `cart-drawer` | Không có drawer → submit thường |
| Treo `load()`/`refresh()` | Kế thừa P2 của thẻ ([product-card-js.md](product-card-js.md) 2.2) |
| Status lỗi ở 375 | Che ~12% track carousel (không trượt WCAG; P2 dời) |

## 8. Tự kiểm tra / Checklist khi sửa
1. Trang collection idle (Network): 0 request `quick-view.js`, 0 request `section_id=quick-view`.
2. Hover MỘT nút "Choose options": đúng 1 module + 1 HTML; hover lại: 0 request thêm; rê ngang thẻ (không vào nút): 0.
3. Click nút (không phím bổ trợ): dialog modal mở, tên = tiêu đề sản phẩm; Esc đóng và focus về đúng nút; Ctrl/Meta/Shift+click mở tab/trang mới bình thường.
4. Đổi Color: Network 1 request có `option_values`; đổi hai lần nhanh: request đầu bị hủy; giá, ảnh đầu, nút khớp biến thể; focus ở radio vừa chọn (đã Tab đi thì ở nguyên chỗ mới); số lượng giữ nguyên (kẹp theo `max`).
5. Add to cart: đúng 1 POST `/cart/add.js`, dialog đóng, cart drawer mở; `/cart.js` đúng variant (C1-I1c: 68445958471976 trên store dev).
6. Ép lỗi thêm giỏ (số lượng vượt tồn): dialog mở, live region đọc `error.description`, Add dùng lại được.
7. Buy it now: chuyển checkout, không qua `add.js`.
8. Đóng dialog giữa lúc fetch: không lỗi console, `aria-busy` của link gỡ.
9. Đo gzip: `quick-view.js` 1.353 B (sau PRD-29 T03c), `product-form.js` 1.567 B (sau PRD-20d) (ghi nhận; trần 2.200 B cũ đã hết hiệu lực); `product-card.js` +≤ 0,6 KB gzip lúc tải (hiện +240 B). Collection: JS lúc tải 7.496 B gzip = baseline (báo cáo T03-P1).
10b. Mở dialog: Network có `quick-view.js` rồi `product-form.js` (hai request tuần tự); đóng mở lại: `bindProductForm` được gắn lại, đổi biến thể vẫn chạy đúng 1 request.
10. CLS khi mở = 0; axe 0 vi phạm ở vị trí nghỉ (sau `settle()`).
11. Phát video rồi đóng bằng X, Esc và bấm nền: `<video>` dừng, 0 `<iframe>` trong nội dung, không còn byte mp4 tải thêm; mở lại phát được. Script: `tools/qa/quick-view-video.cjs`, 0 dòng `FAIL`.
12. Tab trọn vòng từ mỗi slide: không dừng ở video đang khuất. Script: `tools/qa/quick-view-video-a11y.cjs`, ca `tab`.
13. Phát video rồi bấm nút sang slide khác: tiếng dừng, slide video có `inert` (do `carousel-slider.js`).
14. Mở xem nhanh có mô hình 3D, chưa bấm: 0 request `product-model.js`, `model-viewer`, `.glb`. Bấm nút 3D: một trình xem; X, Esc hai nhịp, bấm nền: mô hình đóng, mở lại được. Trang tĩnh: `node tools/qa/quick-view-3d-static.cjs chromium`, mã thoát 0; trang thật: `tools/qa/quick-view-3d.cjs`.

Cập nhật tài liệu này khi: đổi export/`data-*`/sự kiện ở mục 1, đổi chữ ký `productCardQuickAdd`, đổi trần byte, PRD-08c đổi điểm mở (icon), tách file, đổi cách canh slide của `carousel-slider.js`, đổi quy ước `data-state` của `product-model` (mục 2.11), hoặc trả nợ WebKit và Vimeo ở mục 2.10.

## Câu hỏi mở
- 17b: `fetch` HTML tuần tự sau import có cần song song không? Lead đã chấp nhận hiện trạng; cần lead xác nhận nếu muốn ghi thành quyết định.
- 17b: `sayInto` ở đây lặp với `sayInto` trong `assets/main-product.js` (P2 dời 17c, `docs/reports/product-info.md`).
- Cách tính ngân sách JS theo trang (Biên bản T04: "thiếu thì hỏi lại"): tổng 16 KB tính toàn theme hay theo trang; người dùng quyết trước PRD-08c.
- Số 4.914 B min và 1.979/1.982 gzip lệch nhau 3 B giữa hai nguồn; tài liệu chưa tự minify. Cần perf-auditor chạy `node qa/js-size.cjs` lại.
- Tab qua mọi nút = N request HTML (đã biết): chưa có quyết định giới hạn (ví dụ chỉ hover/focus bằng chuột). Cần lead/chủ dự án.
- Long task mở quick view ~180–196 ms ở CPU×4 (báo cáo PRD-17r, có sẵn từ baseline): FIX perf riêng, chưa có người nhận.
- File làm nhiều nhóm việc (câu này viết trước PRD-17r; nay hành vi form đã tách sang `product-form.js`, phần còn lại: tải, cache, render, dialog) (tải, biến thể, giỏ, trạng thái) trong 1 file ~245 dòng: kế hoạch §6b cố ý không tách (mỗi file là một request); ghi để review sau PRD-08c.
