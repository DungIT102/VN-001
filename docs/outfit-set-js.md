# outfit-set.js — lý do, giải pháp, ưu nhược điểm

File: `assets/outfit-set.js`
Liên quan: [outfit-set-liquid.md](outfit-set-liquid.md) · [product-set-js.md](product-set-js.md) · [product-tabs-js.md](product-tabs-js.md) · [outfits-liquid.md](outfits-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 6 · task `docs/tasks/home-upgrade-10.md` (Task.05)

Custom element `<outfit-set>`: biến cột ảnh nhỏ (đang là link) thành tab dọc để chọn khung sản phẩm. Viết tay. Thêm giỏ và đổi giá **không** ở đây mà ở `product-set.js`.

**Trách nhiệm duy nhất:** chọn khung sản phẩm nào đang hiện.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- `sections/outfits.liquid` in thẻ script của file này khi có `data-product-set`. Markup do `snippets/outfit-set.liquid` in.

```
outfit-set.liquid ──► <outfit-set data-tabs-src>
                          ├─ outfit-set.js ──import()──► product-tabs.js (connectTabs)
                          └─ form[data-product-set] ──► product-set.js
```

## 1. Giao diện
| Đọc | Ý nghĩa |
|---|---|
| `data-tabs-src` | URL `product-tabs.js` |
| `[data-outfit-tabs]` | Hàng tab. Không có (bộ một sản phẩm) thì element không làm gì |
| `a[data-panel]` | Tab; giá trị là `id` của khung |

| Ghi ra | Ở đâu |
|---|---|
| `role="tablist"`, `aria-orientation="vertical"` | hàng tab |
| `role="tab"`, `aria-controls`, `aria-selected`, `tabindex` 0 hoặc -1 | mỗi tab |
| `inert` (và gỡ `hidden`) | khung sản phẩm |
| `data-upgraded` | `<outfit-set>` |

Nghe `product-tabs:select` do `product-tabs.js` phát; nghe `click`, `keydown`, `focusin`. `disconnectedCallback` hủy listener bằng `AbortController`; không gỡ lại thuộc tính. Khi element được gắn lại (bị dời trong trang), tab đang có `aria-selected="true"` được giữ.

## 2. Quyết định

### 2.1 `inert` thay cho `hidden`
- **Vấn đề:** `product-tabs.js` đặt `hidden` lên khung không chọn. `base.css` cho `[hidden]` là `display: none !important`, khung mất chiều cao và trang nhảy khi đổi tab.
- **Giải pháp:** `showSelected()` chạy ngay trong sự kiện `product-tabs:select` (đồng bộ, trước khi trình duyệt vẽ): đặt lại `hidden = false`, đặt `inert` cho khung không chọn. CSS của snippet cho `[inert]` là `visibility: hidden` và xếp mọi khung vào cùng một ô lưới.
- **Ưu điểm:** khung cao bằng khung cao nhất, đổi tab lệch 0 px (task, Task.05, ba engine, trang tĩnh). Ô chọn trong khung `inert` vẫn được form gửi đi.
- **Nhược điểm:** dựa vào việc `product-tabs.js` phát sự kiện đồng bộ. Đổi file đó thành bất đồng bộ thì khung nháy.
- **Cách khác:** `hidden` như `product-tabs.js` làm sẵn: loại vì mất chiều cao.

### 2.2 Dùng lại `product-tabs.js`, bù phần thiếu
`connectTabs()` lo hành vi tab chung. File này thêm hai thứ `product-tabs.js` không có: mũi tên **lên/xuống** cho hàng dọc, và phím **Space** (link không phản hồi Space). Mũi tên tính vòng tròn bằng `%`.

### 2.3 Click kèm phím phụ để trình duyệt xử lý
Listener `click` ở pha capture: có Ctrl, Meta, Shift, Alt thì `stopPropagation()` để hành vi tab không chạy và sản phẩm mở ở tab mới; không có thì `preventDefault()` để không rời trang.

### 2.4 Kéo tab đang focus vào khung nhìn
Mũi tên focus bằng `preventScroll`, nên tab có thể nằm ngoài màn hình (WCAG 2.4.11). `revealFocused()` gọi `scrollIntoView({ block: 'nearest' })` chỉ khi tab khớp `:focus-visible`, tức là đi bằng bàn phím. Bấm chuột thì trang không nhảy dưới con trỏ.

### 2.5 Hỏng thì không nâng cấp
`import()` lỗi, hoặc một `data-panel` không tìm thấy khung, thì không thêm gì: tab vẫn là link tới sản phẩm, "Add all" vẫn chạy.
- **Mất:** không đổi được khung; khi chưa `data-upgraded` chỉ khung đầu hiện (nếu trình duyệt báo `scripting: enabled`).

## 3. Byte và kết quả kiểm
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 4.499 B | `tools/qa/js-size.cjs`, commit 7b7afcb4, 2026-12-28 |
| Minified | 2.159 B | cùng lệnh |
| Minified + gzip | 982 B | cùng lệnh |

| Hạng mục | Kết quả |
|---|---|
| 05-N1, N2, N3, P1, A1 | ĐẠT trên trang tĩnh |
| Tab bộ đồ trên theme dev | 10-A1: 36/36, Chromium |
| Cmd+click, chuột giữa ở Safari thật | **CHƯA KIỂM** |

## 4. Tự kiểm tra khi sửa file này
1. `QA_PATH=/ node tools/qa/outfits-cart.cjs chromium 1440 tabs` (cách đặt biến ở đầu script): PASS.
2. Đổi qua mọi tab ở 375 và 1440: chiều cao khung đổi không quá 1 px.
3. Bàn phím: Tab chỉ dừng ở tab đang chọn; lên, xuống, Home, End giữ focus; không vào được khung ẩn.
4. Ctrl+click một tab: sản phẩm mở ở tab mới, khung đang chọn không đổi.
5. Chặn `product-tabs.js`: tab là link, nút "Add all" vẫn thêm được.

Cập nhật tài liệu này khi: đổi `connectTabs` hoặc sự kiện `product-tabs:select`, đổi markup tab hoặc khung.
