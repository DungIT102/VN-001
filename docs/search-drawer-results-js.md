# search-drawer-results.js — lý do, giải pháp, ưu nhược điểm

File: `assets/search-drawer-results.js`
Liên quan: [search-drawer-js.md](search-drawer-js.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [predictive-search-liquid.md](predictive-search-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

ES module (không có custom element riêng) được [search-drawer-js.md](search-drawer-js.md) `import()` lần mở drawer đầu tiên. Xuất một hàm `attach(el, signal)`. Làm: debounce, gọi Predictive Search, hủy request cũ, chèn kết quả, điều khiển trạng thái, tab bàn phím, vùng `aria-live`. Viết tay. Không chứa chuỗi giao diện: mọi chữ lấy từ DOM.

## 0. Trước khi sửa tay
Nguồn: file. Phụ thuộc DOM do Liquid dựng; id đổi là gãy im lặng (mục 2). Byte: raw 4.899 B (`wc -c`); minified 2.479 B (T04, lead/js-builder); gzip của bản cuối **chưa đo** (bản 1.888 B có 971 B gzip). Trần 3.000 B min.

## 1. Quyết định
| Quyết định | Vấn đề | Giải pháp | Nhược / cách khác |
|---|---|---|---|
| Section response, không JSON | JSON → lặp markup, sai tiền tệ market | `fetch` `/search/suggest` + `section_id=predictive-search`, `DOMParser`, lấy `#shopify-section-predictive-search` (rơi về `doc.body`) | Phụ thuộc tên section; JSON bị loại (Biên bản §0) |
| Debounce 300 ms, hủy request cũ | Mỗi phím một request | `setTimeout 300`; `AbortController` mới mỗi truy vấn; `latest` tăng dần | Nhiều trạng thái đua phải bảo vệ bằng `id !== latest` |
| Tab bằng JS | Mẫu ARIA tabs cần roving tabindex | ủy quyền sự kiện trên `#SearchDrawer-Results` (sống sót khi nội dung bị thay) | thêm ~0,6 KB |
| `data-state` | CSS/JS cần một nguồn trạng thái | `el.dataset.state` = `empty` / `busy` / `results` / `error` điều khiển `hidden`, `aria-busy` | — |
| Nạp lười | Phần lớn trang không mở search | `import()` lần mở đầu | Gõ trước khi module xong: `attach` gọi `onInput()` nếu ô đã có chữ (P2 T03b, đã sửa) |
Lý do chọn 300 ms ngoài Biên bản (AC 2) chưa được ghi nhận.

## 2. Hợp đồng DOM
| Phần tử | Vai trò | Ai tạo |
|---|---|---|
| `#SearchDrawer-Input` | nguồn truy vấn; `input` listener | search-drawer.liquid |
| `#SearchDrawer-Results` | nhận kết quả; `aria-busy` khi busy; ủy quyền click/keydown tab | search-drawer.liquid |
| `#SearchDrawer-Status` | `aria-live="polite"`, ghi số kết quả/lỗi | search-drawer.liquid |
| `#SearchDrawer-Empty` | `hidden` khi state ≠ empty | search-drawer.liquid |
| `#SearchDrawer-Loading` | `hidden` khi state ≠ busy | search-drawer.liquid |
| `#SearchDrawer-Message` | dòng lỗi; `textContent = data-error-text` | search-drawer.liquid |
| `el.dataset.errorText` | chuỗi lỗi (đã dịch, `| escape`) | search-drawer.liquid |
| `[data-live-text]` trong kết quả | chuỗi live "N results"/"No results…" | predictive-search.liquid |
| `[role=tab][aria-controls]` + panel | chọn tab | predictive-search.liquid |
Thiếu `input` hoặc `results` → `attach` thoát im lặng. **Bẫy:** `data-live-text` từng là `data-results-live`; code viết tay theo tên cũ không báo lỗi, chỉ làm mất thông báo.

## 3. Trạng thái và live
| `data-state` | Hiển thị | Ghi chú |
|---|---|---|
| `empty` | Empty hiện; Results rỗng; live xóa | gõ rồi xóa hết: `latest++`, hủy request, không đọc gì |
| `busy` | Loading hiện; `aria-busy=true` | giữ kết quả cũ phía dưới (dải che hàng tab) |
| `results` | kết quả; live = `[data-live-text]` | |
| `error` | Message = `data-error-text`; Results xóa | không tự thử lại (T04-N2: 0 thử lại 3 s) |
- `say(text)`: xóa rỗng, rồi ghi sau 50 ms để cùng chuỗi hai lần liên tiếp vẫn được đọc; `state()` hủy `liveTimer` cũ.
- Gõ tiếp khi đang lỗi: Message ẩn ngay (≤ 1 ms, T04-N2).

## 4. Race và xử lý lỗi
`run(q)`: `id = ++latest`; sau `fetch` và sau `res.text()` đều kiểm `signal.aborted || c.signal.aborted || id !== latest` → bỏ. `catch`: `AbortError` hoặc đã lỗi thời → bỏ; còn lại → state `error`. `!res.ok` ném lỗi (500/429 cùng đường). Kết quả: race 60/60 (Chromium 40, Firefox 20), 0 lần hiện lỗi sai (T03b-N2, T04-N2).
URL: `(window.Shopify?.routes?.root ?? '/') + 'search/suggest?'` + 5 tham số: `q`, `section_id`, `resources[type]=product,collection,page`, `resources[limit]=8`, `resources[limit_scope]=each`.
**Bẫy bảo mật:** chèn bằng `replaceChildren(...src.childNodes)` từ HTML cùng nguồn; Liquid đã `escape` tiêu đề. Đã kiểm XSS 0 thực thi ở lỗi, kết quả, `/search` (T04-N2).

## 5. Vòng đời và dọn dẹp
Mọi listener gắn `{ signal }` từ `search-drawer`. `signal.addEventListener('abort', …)` hủy timer và request đang bay. Không có `disconnectedCallback` riêng (không phải custom element). Section bị gỡ: signal abort → module không còn tác động.

## 6. Hiệu năng (đo)
| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Debounce | 295–304 ms | T03b-N1, Chromium + Firefox |
| 10 ký tự gõ nhanh | 1 request | T03b-P1 |
| Response → DOM, 8 thẻ | trung vị 9,7 ms, max 12,1 ms, 0 long task | CPU ×4, 5 lượt Chromium |
| Mở drawer long task | max 94 ms (gồm `import` module) | CPU ×4, T06-P2 |
| CLS | 0 | mọi trạng thái, 1440/375 |
| Firefox live | **CHƯA KIỂM** (không bắt buộc) | T04-A1 |

## 7. Tự kiểm tra
1. `wc -c assets/search-drawer-results.js` ≈ 4.899 B raw; minified ≤ 3.000 B (2.479 B).
2. Mở drawer lần đầu: đúng 1 request module; trước đó 0.
3. Gõ "a" rồi dừng: đúng 1 request `/search/suggest` với 5 tham số, sau ~300 ms.
4. Gõ nhanh 10 ký tự: 1 request.
5. Xóa hết chữ: `data-state="empty"`, 0 request mới, live rỗng.
6. Chặn request (abort route): Message = "Something went wrong. Please try again.", Results rỗng, ô nhập giữ chữ.
7. Truy vấn lặp (cùng số kết quả hai lần): live đọc lại mỗi lần.
8. Tab: ←/→/Home/End vòng, đúng 1 tab trong thứ tự Tab, `aria-selected` đúng.

## Câu hỏi mở
1. Lý do chọn 300 ms: ngoài AC chưa ghi nhận (hỏi lead).
2. Gzip bản cuối 2.479 B: chưa đo.

Cập nhật tài liệu này khi: đổi id `SearchDrawer-*`, `data-live-text`, `data-error-text`, `data-state`, tham số API, hoặc byte vượt 3.000 B.
