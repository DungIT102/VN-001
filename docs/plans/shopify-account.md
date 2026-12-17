# Kế hoạch: shopify-account (PRD-04b)

## 0. Biên bản chốt
- 2026-12-17, phát hiện khi đối chiếu README: header dùng link `routes.account_url`, trong khi Theme Store yêu cầu `<shopify-account>` ở header, thấy được cả desktop và mobile. Người dùng: "tôi muốn đưa shopify-account vào nha", rồi "chốt" cách làm và ba mặc định.
- Cách làm: thay link tài khoản ở header bằng `<shopify-account>`. Chỉ một phương án hợp lệ theo tài liệu Shopify; giữ link thường không đạt yêu cầu Theme Store.
- Ba mặc định: (1) chưa đăng nhập: giữ biểu tượng tài khoản của theme; (2) cửa hàng tắt tài khoản khách hàng: ẩn biểu tượng; (3) link tài khoản trong menu mobile giữ nguyên.
- Được: đăng nhập ngay trên trang; đúng yêu cầu Theme Store; Shopify tự cập nhật; không setting mới.
- Mất (chấp nhận): bảng đăng nhập do Shopify viết, lỗi a11y bên trong theme không sửa được; có thể thêm script Shopify (đo trước/sau); chỉ chỉnh giao diện qua biến CSS.
- Thứ tự: làm sau FIX-25.

- 2026-12-17, đổi hướng sau khi đo (người dùng "ok" phương án A): component nạp sẵn form đăng nhập + nút Shop lúc tải làm home mobile 90–91 → 79–82 (Speed Index ~3 → ~21 s; LCP, TBT, CLS không đổi). Nay khách CHƯA đăng nhập thấy link tài khoản của theme; bấm thì JS đưa `<shopify-account>` (nằm sẵn trong `<template>`) vào chỗ link và mở bảng. Khách ĐÃ đăng nhập (Liquid `customer`): in component ngay để hiện avatar. Được: giữ điểm, tắt JS vẫn có link nên bỏ `<noscript>`. Mất: thêm một file JS nhỏ; không tự nhận diện Shop trước khi bấm; component không có trong header cho tới khi bấm nên PHẢI đối chiếu yêu cầu Theme Store ("must be visible in both the desktop and mobile header") và báo người dùng trước khi gộp.
- AC-B7 đổi: cho phép đúng một file JS `assets/account-loader.js`. AC-B6 giữ nguyên (> 90).
- 2026-12-17, người dùng "Ok": gộp vào `dev`, chấp nhận rủi ro Theme Store (khách chưa đăng nhập: component chỉ vào header khi rê, Tab tới hoặc bấm). Bị từ chối khi nộp thì chuyển sang in component ngay cho mọi khách, mobile còn khoảng 80.

## 1. AC của block
- AC-B1 (N) Cho trước tài khoản khách hàng đang bật, khi bấm biểu tượng tài khoản ở header (1440 và 375), thì bảng tài khoản của Shopify mở ngay trên trang, có lựa chọn đăng nhập và link menu.
- AC-B2 (N) Cửa hàng tắt tài khoản khách hàng: header không có biểu tượng và không để lại khoảng trống.
- AC-B3 (N) Menu của bảng lấy từ setting `customer_account_menu`; setting trống thì dùng `customer-account-main-menu`. Menu drawer không đổi.
- AC-B4 (A) Nút có tên truy cập, vùng chạm ≥ 44×44, mở bằng Enter/Space, Esc đóng, focus trả về nút; vòng focus thấy rõ; axe 0 trong phần theme. Lỗi bên trong bảng của Shopify ghi riêng.
- AC-B5 (A) Biểu tượng và chữ cái đại diện đủ tương phản trên header đặc và header trong suốt (sau FIX-24).
- AC-B6 (P) CLS 0 khi component khởi tạo (giữ chỗ 44×44 từ HTML); ghi số request và byte thêm; Perf của trang chủ vẫn > 90 theo cách đo ở `CLAUDE.md` §1.
- AC-B7 (R) Không setting mới, không JS của theme, không `style` tĩnh; theme check 0 error; `validate_theme` sạch.

## 2. File
| File | Việc | Agent |
|---|---|---|
| `sections/site-header.liquid` | markup trong `.site-header__icons`; CSS tầng 4 | liquid-builder, rồi css-builder |
| `locales/en.default.json` | chỉ khi cần chuỗi mới; ưu tiên dùng lại `site_header.account` | liquid-builder |
KHÔNG sửa: `snippets/menu-drawer.liquid`, JSON theme của người dùng, base.css.

## 3. Hợp đồng DOM và CSS
- Bọc bằng `{% if shop.customer_accounts_enabled %}`. Thuộc tính `menu` nhận HANDLE: setting `link_list` trả về object nên phải lấy `.handle`, trống thì `customer-account-main-menu`. Không thêm `default` vào schema: giá trị đó sẽ làm menu drawer tự hiện thêm link.
- Biểu tượng hiện tại đặt ở `slot="signed-out-avatar"` (`render 'icon', name: 'account'`). Xác nhận trên trang thật: tên truy cập do component hay do nội dung slot cung cấp, tránh đọc hai lần.
- Màu, font, bo góc của bảng truyền qua biến `--shopify-account-*` từ token `--stf-*`. Kiểm bảng không bị ảnh hưởng khi header trong suốt gán lại `--stf-scheme-text`.
- Biểu tượng có cùng hộp và chỉ báo hover như `.site-header__icon`.

## 4. Rủi ro cần thử sớm trên theme dev
1. Component có nạp được trên store dev đang khóa mật khẩu không; không được thì AC-B1 là nợ kiểm.
2. Không JS: component không khởi tạo. Kiểm trạng thái này; nếu mất đường vào tài khoản thì thêm link trong `<noscript>`.
3. Shopify dùng tài khoản kiểu cũ thì nút dẫn thẳng tới trang đăng nhập: hành vi đúng của component.
4. Bảng và `--shopify-account-dialog-position-top` khi header dính, có thanh thông báo, hoặc header đang ẩn do cuộn.

Kết quả thử 2026-12-17 (lead, trang thử `/?view=qa-account`, Chromium 1440):
- (1) Component nạp và mở được bảng trên store dev có mật khẩu: dialog "Sign in or create account", form email, link Orders, Profile. Không cần thẻ script trong theme.
- Nút nằm trong shadow DOM, có sẵn `aria-label="Account"`, `aria-haspopup="dialog"`, hộp 44×44. Icon trong slot phải là trang trí; KHÔNG thêm `site_header.account` vào slot (đọc hai lần).
- Style nút qua `::part(signed-out-avatar)`; CSS của `.site-header__icon` không xuyên vào shadow DOM.
- Request thêm thấy được: account.js + 3 module từ cdn.shopify.com, 1 request shop.app pre_auth. Byte và ảnh hưởng LCP/TBT đo ở AC-B6.
- Console trên store dev: cảnh báo menu `customer-account-main-menu` không có trong Storefront API (component tự dùng menu mặc định), 1 lỗi 400 và 1 lỗi 403. Phân biệt lỗi của store dev/proxy với lỗi theme khi nghiệm thu.
- Chưa thử: tắt JS, header dính/trong suốt, 375, Esc và trả focus.

## 5. Module (§0.5)
Một nơi dùng duy nhất nên để trong `site-header`; không tách snippet. Hành vi thuộc component của Shopify, theme chỉ cấu hình.

Nguồn: shopify.dev "Account component" (customer-engagement/account-component), "shopify-account" (storefront-web-components), "Theme store requirements"; tra 2026-12-17.
