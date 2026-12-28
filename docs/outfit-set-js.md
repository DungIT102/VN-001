# outfit-set.js — lý do, giải pháp, ưu nhược điểm

File: `assets/outfit-set.js`
Liên quan: [outfit-set-liquid.md](outfit-set-liquid.md) · [product-set-js.md](product-set-js.md) · [product-tabs-js.md](product-tabs-js.md) · [outfits-liquid.md](outfits-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 6 · task `docs/tasks/home-feedback-2.md`, `docs/tasks/home-feedback-3.md`

Custom element `<outfit-set>`: biến cột ảnh nhỏ (đang là link) thành tab để chọn khung sản phẩm, và gắn một khung quick view vào trang cho các kính lúp. Viết tay. Thêm giỏ và đổi giá **không** ở đây mà ở `product-set.js`.

**Trách nhiệm:** chọn khung sản phẩm nào đang hiện; kèm một việc phụ là gắn khung quick view (mục 2.6).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- `sections/outfits.liquid` in thẻ script của file này và `template[data-quick-view-template]`. Markup do `snippets/outfit-set.liquid` in.

```
outfit-set.liquid ──► <outfit-set data-tabs-src>
                          ├─ outfit-set.js ──import()──► product-tabs.js (connectTabs)
                          │        └─ sao template[data-quick-view-template] vào cuối body
                          └─ form[data-product-set] ──► product-set.js
```

## 1. Giao diện
| Đọc | Ý nghĩa |
|---|---|
| `data-tabs-src` | URL `product-tabs.js` |
| `[data-outfit-tabs]` | Hàng tab. Không có (bộ một sản phẩm) thì không làm tab |
| `a[data-panel]` | Tab; giá trị là `id` của khung |
| `template[data-quick-view-template]` | Khung quick view của section |
| `[data-quick-view-root]` | Đã có trong trang thì không gắn thêm |

| Ghi ra | Ở đâu |
|---|---|
| `role="tablist"`, `aria-orientation="vertical"` | hàng tab |
| `role="tab"`, `aria-controls`, `aria-selected`, `tabindex` 0 hoặc -1 | mỗi tab |
| `inert` (và `hidden = false`) | khung sản phẩm |
| `data-upgraded` | `<outfit-set>` |
| Bản sao khung quick view | cuối `body` |

Nghe `product-tabs:select` do `product-tabs.js` phát; nghe `click`, `keydown`, `focusin`. `disconnectedCallback` hủy listener bằng `AbortController`; không gỡ lại thuộc tính. Khi element được gắn lại (bị dời trong trang), tab đang `aria-selected="true"` được giữ.

## 2. Quyết định

### 2.1 `inert` thay cho `hidden`
- **Vấn đề:** `product-tabs.js` đặt `hidden` lên khung không chọn. `base.css` cho `[hidden]` là `display: none !important`, khung mất chiều cao và trang nhảy khi đổi tab.
- **Giải pháp:** `showSelected()` chạy ngay trong `product-tabs:select` (đồng bộ, trước khi trình duyệt vẽ): đặt lại `hidden = false`, đặt `inert` cho khung không chọn.
- **Ưu điểm:** khung cao bằng khung cao nhất. Ô chọn trong khung `inert` vẫn được form gửi đi.
- **Nhược điểm:** dựa vào việc `product-tabs.js` phát sự kiện đồng bộ. Đổi thành bất đồng bộ thì khung nháy.
- **Cách khác:** `hidden` như `product-tabs.js` làm sẵn: loại vì mất chiều cao.

### 2.2 Dùng lại `product-tabs.js`, bù phần thiếu
`connectTabs()` lo hành vi tab chung. File này thêm mũi tên **lên/xuống** và phím **Space** (link không phản hồi Space). Mũi tên tính vòng tròn bằng `%`.

**Nợ (P2):** khi chữ to, CSS đưa dải ảnh nhỏ xuống dưới thẻ và nằm ngang, nhưng `prepare()` vẫn đặt `aria-orientation="vertical"`. Cả bốn phím mũi tên đều chạy; chỉ thông tin hướng báo cho trình đọc màn hình là sai.

### 2.3 Click kèm phím phụ để trình duyệt xử lý
Listener `click` ở pha capture: có Ctrl, Meta, Shift, Alt thì `stopPropagation()` để hành vi tab không chạy và sản phẩm mở ở tab mới; không có thì `preventDefault()` để không rời trang.

### 2.4 Kéo tab đang focus vào khung nhìn
Mũi tên focus bằng `preventScroll`, nên tab có thể nằm ngoài màn hình (WCAG 2.4.11). `revealFocused()` gọi `scrollIntoView({ block: 'nearest' })` chỉ khi tab khớp `:focus-visible`. Bấm chuột thì trang không nhảy.

### 2.5 Hỏng thì không nâng cấp
`import()` lỗi, hoặc một `data-panel` không tìm thấy khung, thì không thêm gì cho tab: tab vẫn là link tới sản phẩm, "Add all" vẫn chạy.
- **Mất:** không đổi được khung; khi chưa `data-upgraded` chỉ khung đầu hiện (nếu trình duyệt báo `scripting: enabled`).

### 2.6 Khung quick view gắn từ `template`
- **Vấn đề:** kính lúp cần khung quick view; nhiều section `outfits` hoặc ngăn giỏ rỗng cũng có thể mang một khung, mà `id` không được trùng.
- **Giải pháp:** section in khung trong `<template>`. `addQuickViewShell()` chỉ chép một bản vào cuối `body` khi trang chưa có `[data-quick-view-root]`. Gọi trong `connectedCallback` (không ở cấp module), trước khi xét hàng tab, nên bộ một sản phẩm cũng gắn, và section thêm sau trong theme editor cũng được.
- **Được:** đúng một khung mỗi trang. **Mất:** file làm thêm một việc ngoài tab.
- **CHƯA KIỂM:** giỏ rỗng mở trước kính lúp, theme editor thêm/nạp lại `outfits`.

## 3. Byte và kết quả kiểm
| Đo | Giá trị |
|---|---|
| Byte riêng của file sau vòng 2, 3 | chưa đo (Task.03 vòng 2 chỉ ghi chung +837 B gzip cho ba file) |

| Hạng mục | Kết quả |
|---|---|
| Kính lúp: mở quick view, Esc, focus, thêm giỏ | `home-feedback-2.cjs` FAIL=0 (Chromium 1440 và 375, Firefox 1440, WebKit 1440 và 375) trên theme dev |
| a11y vòng 2 | PASS, axe 0 vi phạm, theme dev |
| Cmd+click, chuột giữa ở Safari thật | **CHƯA KIỂM** |

## 4. Tự kiểm tra khi sửa file này
1. `node --check assets/outfit-set.js`; `node tools/qa/home-feedback-2.cjs chromium 1440`: FAIL=0.
2. Đổi qua mọi tab ở 375 và 1440: chiều cao khung đổi 0 px.
3. Bàn phím: Tab chỉ dừng ở tab đang chọn; lên, xuống, trái, phải, Home, End giữ focus; không vào được khung ẩn.
4. Ctrl+click một tab: sản phẩm mở ở tab mới, khung đang chọn không đổi.
5. Chặn `product-tabs.js`: tab là link, "Add all" vẫn thêm được.
6. Hai section `outfits` cùng trang: đúng 1 `[data-quick-view-root]`.

Cập nhật tài liệu này khi: đổi `connectTabs` hoặc sự kiện `product-tabs:select`, markup tab hoặc khung, cách section in khung quick view, hoặc trả xong nợ `aria-orientation`.

## Câu hỏi mở
- Việc gắn khung quick view có nên tách ra file riêng không (`CLAUDE.md` §0.5)?
