# section-tabs.js — lý do, giải pháp, ưu nhược điểm

File: `assets/section-tabs.js`
Liên quan: [outfits-liquid.md](outfits-liquid.md) · [_outfit-liquid.md](_outfit-liquid.md) · [product-tabs-js.md](product-tabs-js.md) · [collection-tabs-js.md](collection-tabs-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Custom element `<section-tabs>`. Nó biến một hàng link trỏ tới các khung trong cùng section thành tab ARIA (mẫu tab chuẩn cho trình đọc màn hình và bàn phím). Viết tay. File không biết gì về sản phẩm hay giỏ hàng, nên section khác dùng lại được.

**Trách nhiệm duy nhất:** nâng cấp hàng link thành tab và giữ đúng khung đang mở. Mũi tên, Home, End và việc đổi khung do `connectTabs` trong `product-tabs.js` làm.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật. Không có script sinh, không có bản minified trong repo.
- File dùng chung: nơi gọi nằm ở [impact-map.md](impact-map.md), mục PRD-25.
- **Bẫy:** các móc `data-*` ở mục 1 nằm trong file Liquid. Đổi tên một bên thì không có lỗi nào hiện ra, tab chỉ ở lại dạng link.
- Tên cũ → tên mới (2026-12-25, đổi trước khi commit). Code viết theo tên cũ **không báo lỗi**, chỉ không chạy:

| Tên cũ | Tên mới |
|---|---|
| `outfits.js`, `outfit-tabs.js` | `section-tabs.js` |
| `data-outfit-panel` | `data-section-tab-panel` |

## 1. Giao diện công khai
Markup tối thiểu (rút gọn từ `sections/outfits.liquid`):
```html
<section-tabs data-tabs-src="…/product-tabs.js">
  <div role="group" aria-label="…" data-section-tabs>
    <a id="OutfitTab-…" href="#Outfit-…" aria-current="true">Weekend</a>
    <a id="OutfitTab-…" href="#Outfit-…">Evening</a>
  </div>
  <div data-section-tab-panel id="Outfit-…">…</div>
  <div data-section-tab-panel id="Outfit-…">…</div>
</section-tabs>
```

| Móc đọc vào | Ở đâu | Ý nghĩa |
|---|---|---|
| `data-tabs-src` | thẻ gốc | URL của `product-tabs.js` |
| `data-section-tabs` | hàng tab | Không có hàng (chỉ một khung) thì file không làm gì |
| `href="#id"` | từng link | `id` của khung. Một link trỏ tới khung không tồn tại thì **cả hàng** không nâng cấp |
| `id` | từng link | `connectTabs` dùng để đặt `aria-labelledby` cho khung |
| `data-section-tab-panel` | từng khung | Dùng để tìm khung khi chọn block trong theme editor |

| Trạng thái ghi ra | Ở đâu |
|---|---|
| `data-upgraded` | thẻ gốc, khi nâng cấp xong. CSS dựa vào đây để biết ai đang điều khiển |
| `role="tablist"` | hàng tab |
| `role="tab"`, `aria-controls`, `aria-selected`, `tabindex` | từng tab; `aria-current` bị gỡ |
| `hidden` | khung không được chọn |

| Sự kiện nghe | Nơi nghe | Để làm gì |
|---|---|---|
| `shopify:block:select` | thẻ gốc | Mở tab của block đang chọn trong editor |
| `click` (pha capture) | thẻ gốc | Chặn điều hướng của link tab |
| `keydown` | hàng tab | Phím Space |
| `click` | `document` | Link khác trong trang trỏ tới một khung |
| `hashchange` | `window` | Back, Forward, sửa URL bằng tay |

File không phát sự kiện riêng và không có phương thức công khai.

## 2. Quyết định

### 2.1 Tab là link, JS chỉ nâng cấp
- **Vấn đề:** nếu tab là nút chỉ chạy bằng JS thì khi JS tắt hoặc hỏng, khách không tới được bộ thứ hai.
- **Giải pháp:** máy chủ in link `#id`. CSS của section dùng `:target` để mở khung (xem [outfits-liquid.md](outfits-liquid.md) mục 1.1). JS tải xong `product-tabs.js` mới đặt `hidden` và ARIA, rồi mới chặn điều hướng, cuối cùng đặt `data-upgraded`.
- **Ưu điểm:** một cơ chế cho cả hai ca JS tắt và JS hỏng. Nâng cấp không đổi hình: CLS đo được là 0 khi trễ `section-tabs.js` 2 giây (375 và 1440).
- **Nhược điểm:** khi không có JS, trang cuộn tới bộ được chọn và thêm một mục lịch sử. `aria-current` vẫn nằm ở tab đầu vì CSS không đổi được ARIA.
- **Cách khác đã cân nhắc:** in hết mọi bộ rồi để JS ẩn bớt. Được: không cần `:target`. Mất: trang co mạnh lúc nâng cấp. Loại. Dùng `hidden` kèm `<noscript>`: loại vì `base.css` ẩn `[hidden]` bằng `!important`, `:target` không mở lại được, và `<noscript>` không giúp gì khi JS bật mà file hỏng.

### 2.2 `import()` theo `data-tabs-src`
- **Giải pháp:** `import(new URL(this.dataset.tabsSrc, location.href))`. URL do Liquid in bằng `asset_url`. Lỗi tải được bỏ qua có chủ ý: chưa gì bị đổi nên mọi tab vẫn là link.
- **Ưu điểm:** dùng lại hành vi tab đã có, không viết bản thứ hai.
- **Nhược điểm:** hai file tải nối tiếp nhau (`section-tabs.js` rồi `product-tabs.js`).

### 2.3 Chọn tab đầu tiên càng muộn càng tốt
- **Vấn đề:** trong lúc `product-tabs.js` đang tải, khách có thể đã bấm một link, hoặc editor đã chọn một block.
- **Giải pháp:** `firstTab()` chỉ chạy ngay trước khi nâng cấp, theo thứ tự:

| Ưu tiên | Nguồn | Tình huống |
|---|---|---|
| 1 | `requestedTab` | Editor chọn block khi chưa nâng cấp |
| 2 | tab đang có `aria-selected="true"` | Phần tử bị dời trong trang, giữ tab cũ |
| 3 | tab trùng `location.hash` | Mở trang bằng URL có `#Outfit-…` |
| 4 | tab đầu | Mặc định |

### 2.4 Link ở nơi khác trong trang mở được một khung
- **Vấn đề:** nút "shop the look" ở đầu trang trỏ tới bộ b. Chỉ nghe `hashchange` thì bấm **lần hai** không mở, vì URL đã mang đúng hash nên không có sự kiện nào. Lead từng chấp nhận ca này, sau đổi thành sửa vì đây là cách dùng thường gặp.
- **Giải pháp:** nghe thêm `click` ở `document`. Khung được mở trước khi trình duyệt đi theo link, nên chính trình duyệt cuộn tới đó. `opensHere()` loại link sang trang khác, link có `target` khác `_self` và link tải xuống.
- **Ưu điểm:** đúng ở mọi lần bấm, đã kiểm ở ba trình duyệt.
- **Nhược điểm:** thêm một listener ở `document` cho mỗi section có tab.

### 2.5 Bấm kèm phím bổ trợ và phím Space
- Ctrl, Cmd, Shift, Alt + bấm: gọi `stopPropagation` ở pha capture, để trình duyệt mở tab hoặc cửa sổ mới và phần đổi tab không chạy.
- Space: link chỉ nhận Enter, còn tab phải nhận cả hai. `pressSpace` gọi `tab.click()`. Giữ phím không lặp lại vì có kiểm `event.repeat`.

## 3. Vòng đời và dọn dẹp
```
connectedCallback ─ có [data-section-tabs]? ─ không → dừng
   │ có
   ├─ nghe shopify:block:select
   └─ upgrade(): import product-tabs.js ─ lỗi, đã gỡ, hoặc thiếu khung → giữ nguyên link
                   └─ prepare() → connectTabs() → listen() → data-upgraded
disconnectedCallback → abort() gỡ MỌI listener, kể cả của connectTabs
```
Một `AbortController` cho mỗi lần gắn. Editor nạp lại section thì phần tử cũ bị gỡ, phần tử mới tự nâng cấp lại. `customElements.get` chặn định nghĩa hai lần.

Trong editor, chọn block `_outfit` thì tab của nó mở. Phần này mới kiểm bằng sự kiện giả lập; **theme editor thật CHƯA KIỂM** (nợ E27).

## 4. Byte và kết quả kiểm
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 5.150 B | `wc -c`, 2026-12-25 |
| Minified | 2.467 B | `node qa/js-size.cjs ../assets/section-tabs.js` (chạy từ `tools/`), 2026-12-25 |
| Minified + gzip | 1.057 B | cùng lệnh |
| `product-tabs.js` tải kèm, minified + gzip | 682 B | cùng lệnh |

| Hạng mục | Kết quả | Nguồn |
|---|---|---|
| Đổi tab, URL không đổi (N1) | ĐẠT: Chromium 375, WebKit 375 và 1440, Firefox 1440 | Lịch sử task |
| Chặn `section-tabs.js` hoặc `product-tabs.js` (N5) | ĐẠT: Chromium 375, WebKit 1440 | Lịch sử task |
| Link tới một khung, mọi lần bấm | ĐẠT ở ba trình duyệt | Lịch sử task, vòng sửa 3 và 4 |
| CLS lúc nâng cấp và khi đổi tab | 0 trong section | Lịch sử task, lượt a11y-auditor |
| NVDA, VoiceOver, iPhone, theme editor thật | **CHƯA KIỂM** | nợ ghi trong commit 96160c86 |

## 5. Tự kiểm tra khi sửa file này
1. `node tools/qa/outfits-cart.cjs chromium 1440 tabs`: đổi tab, URL không đổi.
2. Ở hàng tab bấm mũi tên phải, Home, End, Space: tab đổi đúng; đúng 1 tab có `tabindex="0"` và đúng 1 khung không có `hidden`.
3. Ctrl + bấm một tab: mở tab trình duyệt mới, trang cũ giữ nguyên khung đang mở.
4. Chặn `product-tabs.js` trong DevTools: thẻ gốc không có `data-upgraded`; bấm tab 2 thì bộ 2 hiện và bộ 1 ẩn.
5. `node tools/qa/outfits-resilience.cjs chromium 1440 links,editor`: bấm cùng một link hai lần, lần nào cũng mở đúng bộ; thay markup 3 lần thì 1 lần bấm chỉ gửi 1 POST.
6. Từ `tools/`: `node qa/js-size.cjs ../assets/section-tabs.js`: khoảng 1.057 B gzip. Số này để so sánh, không phải trần.

Cập nhật tài liệu này khi: đổi móc `data-*` ở mục 1, đổi chữ ký `connectTabs`, có section thứ hai dùng `<section-tabs>`, hoặc trả xong nợ kiểm ở mục 4.

## Câu hỏi mở
- `docs/refactor-backlog.md` (dòng PRD-26) ghi CSS hàng tab của `press-quotes` gần như bản sao của `outfits`. Tách snippet hàng tab dùng chung hay không: chờ đợt refactor.
