# account-loader.js — lý do, giải pháp, ưu nhược điểm

File: `assets/account-loader.js`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/shopify-account.md` · task `docs/tasks/shopify-account.md` (PRD-04b)

Custom element `<account-loader>` bọc nút tài khoản trong header. Khách chưa đăng nhập thấy một link thường; component nặng `<shopify-account>` của Shopify nằm trong `<template>` và chỉ được gắn khi khách có ý định (rê chuột, focus, bấm). Viết tay, không generator. Markup do `sections/site-header.liquid` in. Raw 5218 B, gzip 1737 B (đo `wc -c`, `gzip -c`, 2026-12-17).

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này và khối `account_component` / `account_link` trong `sections/site-header.liquid`.
- **Phụ thuộc nội bộ duy nhất:** nút (`button, a[href]`) trong `shadowRoot` của `<shopify-account>`. Shopify đổi cấu trúc này thì không báo lỗi, chỉ rơi về `href` (mục 3).
- Hằng số: `ACCOUNT_READY_TIMEOUT_MS` 4000, `ACCOUNT_QUIET_MS` 250, `ACCOUNT_QUIET_CAP_MS` 1500.
- FIX-29: hằng nằm trong khối `if (!customElements.get(…))`, vì trang có hai header in thẻ script hai lần; khai báo ở cấp cao nhất sẽ ném SyntaxError ở lần hai. Kiểm: `tools/qa/script-redeclare.cjs`.

## 1. Vì sao hoãn component
**Vấn đề.** Nạp sẵn `<shopify-account>` làm home mobile từ 90–91 xuống 79–82, do Speed Index ~3 s lên ~21 s: Lighthouse quay tới giây ~12 và thấy popup newsletter cùng slideshow tự chuyển.

**Giải pháp.** Đặt component trong `<template>`. Kết quả (đo 2026-12-17, trước lượt dọn code cuối): mobile 91 (khoảng 87–92), desktop 94 (93–96).

**Lưu ý nền tảng.** **`account.js` (và một module nhỏ của nó) VẪN do Shopify tự chèn và nạp lúc tải**, vì thẻ trong `<template>` vẫn được nhận ra. Cái được hoãn là form đăng nhập, bảng và nút Shop. `<shopify-store>` được Shopify chèn cạnh thẻ bên trong template, nên phải clone cả hai (`template.content.cloneNode(true)`).

**Ưu.** Giữ điểm perf. Không JS cho khách đã đăng nhập (mục 4).
**Nhược.** Thêm một file JS; lần mở đầu chậm 0,5–0,7 s (mục 3); dựa vào nút trong shadow DOM.

**Cách khác đã cân nhắc.**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Nạp sẵn component | Đúng hướng dẫn Shopify | Home mobile ~80 | Không (perf > 90) |
| Link thường tới trang tài khoản | Nhẹ nhất | Trượt yêu cầu Theme Store | Không |
| `<template>` + loader (chọn) | Perf đạt | JS thêm, phụ thuộc shadow DOM | Có |

Rủi ro Theme Store (component chỉ vào header khi có tương tác): người dùng chấp nhận 2026-12-17, ghi trong Biên bản của kế hoạch. Chuyển sang nạp sẵn: in `{{ account_component }}` cho mọi khách (bỏ nhánh loader).

## 2. Giao diện
| Mục | Giá trị |
|---|---|
| Thẻ | `<account-loader class="site-header__account-loader">` |
| Cần có bên trong | `a[href]` (link dự phòng) và `<template>` chứa `<shopify-account>` (+ `<shopify-store>`) |
| Thuộc tính đặt lên link | `role="button"`, `aria-haspopup="dialog"`, `aria-busy="true"` trong lúc chờ |
| Sự kiện nghe | `click` (chuột trái thuần; Ctrl/Meta/Shift/Alt giữ hành vi link), `keydown`/`keyup` phím Space, `pointerenter` và `focusin` (một lần, để mount sớm) |
| Phát sự kiện | Không |
| Gọi bởi | `sections/site-header.liquid` (chỉ khi `shop.customer_accounts_enabled` và khách chưa đăng nhập) |

## 3. Hành vi
1. Intent (`pointerenter`/`focusin`): `mount()` clone template, đặt `hidden` lên `<shopify-account>`, gắn vào. Link vẫn giữ ô 44x44 và focus.
2. Bấm: `open()` chờ `customElements.whenDefined('shopify-account')`, rồi chờ shadow DOM yên 250 ms (`MutationObserver`, trần 1500 ms). **Lý do chờ:** mở sớm hơn thì lần render dữ liệu đầu thay mất nút đang focus, focus rơi về `body`. Vì vậy mở lần đầu mất 0,5–0,7 s.
3. `swap()`: bỏ `hidden`, xóa link, focus nút của component, `button.click()`.
4. **Đường lui:** quá 4 s hoặc có lỗi thì `window.location.assign(link.href)` (đo 5,6–5,8 s gồm tải trang).
5. **Không dùng `AbortSignal.any`**: Safari < 17.4 không có, nút sẽ chết. Dùng một `AbortController` mỗi lần mở, hẹn giờ và `disconnectedCallback` cùng gọi `abort()`.
6. `disconnectedCallback`: abort listener, abort lần mở, `clearTimeout`.

## 4. Khách đã đăng nhập
Khối `customer` in `account_component` ngay, kèm `<noscript>` link; không dùng JS của theme (file loader chỉ nạp ở nhánh chưa đăng nhập). `account.js` của Shopify vẫn chạy như mục 1.

## 5. CSS liên quan
Nhà ở `sections/site-header.liquid` (xem [site-header-liquid.md](site-header-liquid.md) mục 4). **Màu bảng dùng cặp `--stf-input-*`, không dùng `--stf-scheme-text`**: header trong suốt gán lại biến đó thành trắng, ra chữ trắng trên bảng trắng.

## 6. Chưa kiểm
Avatar khi đã đăng nhập · tắt tài khoản ở cửa hàng · WebKit/iPhone · theme editor · NVDA/VoiceOver.

## 7. Tự kiểm tra
1. `node tools/qa/shopify-account.cjs` (cần storefront): mở panel khi chưa đăng nhập, focus nằm trong panel (không ở `body`), lần mở đầu 0,5–0,7 s.
2. Lighthouse home mobile ≥ 91 (đo 2026-12-17: 91, khoảng 87–92).
3. Chặn tải `account.js`: bấm vào thì tới `href` sau ~4 s.
4. Ctrl+bấm mở link ở tab mới, không mở panel.
5. `grep -n "AbortSignal.any" assets/account-loader.js` ra 0 dòng.

Cập nhật tài liệu này khi: đổi hằng số thời gian, Shopify đổi shadow DOM của `<shopify-account>`, hoặc chuyển sang nạp sẵn.
