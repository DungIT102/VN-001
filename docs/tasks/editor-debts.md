# Trả nợ kiểm bằng Chrome thật (người dùng yêu cầu 2026-12-24)

Lead chạy trên theme editor của theme 193003979048, không giao agent. Chỉ chạy khi không agent nào dùng storefront.
**Luật:** không Save, trừ ca ghi rõ; xong mỗi nhóm thì Undo tới khi nút Save tắt; so sha1 file người dùng trước, sau; dọn giỏ. Lỗi tìm ra: tái hiện hai lần rồi mới ghi FIX.
**Kết quả:** ĐẠT / KHÔNG ĐẠT / CHƯA KIỂM kèm điều nhìn thấy.

Mỗi ca "render lại" gồm: đổi một setting → section vẽ lại đúng, thao tác chính chạy, một lần bấm = một lần chạy (không nhân đôi), 0 lỗi console của theme.

| # | Ca | Nợ của | Kết quả |
|---|---|---|---|
| E1 | Announcement bar: thêm, kéo, xóa block; chọn block → hiện đúng slide | announcement-bar T04-N3, carousel AC-2 | **ĐẠT 12-24**: chọn khối 2 hiện khối 2; thêm khối, gõ tiêu đề đổi ngay; nút lùi về đúng khối; kéo thả đổi thứ tự; Undo sạch |
| E2 | Header: đổi bố cục, sticky, ẩn khi cuộn, lớp phủ → JS chạy lại | site-header T04-N3, header-layouts, shopify-account | |
| E3 | Menu drawer: đổi `drawer_style`, menu, mũi tên → mở lại, đi vào cấp con, Back | menu-drawer T04-N3, menu-drawer-styles T04-N3 | |
| E4 | Bộ chọn quốc gia: bật tắt toggle → hộp thoại mở, đóng | localization T04-N2, localization-dropdown | |
| E5 | Countdown timer: bật, đổi ngày, bố cục → đếm một nhịp mỗi giây | countdown-timer T04-N2 | |
| E6 | Cart drawer: sửa section → mở, +/− một lần đổi đúng 1; vùng App area nhận Custom Liquid | cart-drawer T03a-N2, app-blocks N4, cart-essentials, cart-tools, FIX-44 | Một phần ĐẠT 12-24: mở sau khi thêm, + một lần = +1, xóa đúng món. Còn: sửa section rồi thử lại, App area |
| E7 | Search drawer: sửa section → mở, gõ, có kết quả, không nhân đôi | search-drawer T03a-N2 | |
| E8 | Newsletter popup: chọn → mở, bỏ chọn → đóng, sửa khi đang mở | newsletter-popup T03-N4 | **ĐẠT 12-24** phần nhìn thấy: chọn thì mở, đổi scheme khi mở vẫn mở, bỏ chọn thì đóng, trang cuộn lại được. localStorage: chưa đọc |
| E9 | Overlay dialog bất kỳ mở trong editor rồi chọn section khác: đóng, không khóa cuộn | overlay-dialog T03-N4 | ĐẠT với popup (E8); còn thử với drawer |
| E10 | Home: slideshow đổi setting, chọn block slide → đúng slide; điều khiển chạy | slideshow, slideshow-controls | |
| E11 | Home H1: rich-text, faq, media-columns, image-with-text, video: thêm từng cái, 0 khóa thô, faq mở đóng | home-h1 a, b, c | |
| E12 | Home H2: collection-tabs đổi tab, sửa block, nạp lại; shop-the-image | home-h2 | |
| E13 | Home H3: outfits thêm, sửa, kéo bộ; trạng thái trống có hướng dẫn | home-h3 T01-02a | **ĐẠT 12-24** thêm section, 0 khóa thô, hướng dẫn ở bộ trống, đổi tab, chọn sản phẩm, đặt tên, Undo, 0 lỗi console. Kéo đổi thứ tự: CHƯA KIỂM. Chuyển sang Task.03-04: tên bộ ở sidebar, chọn khối thì mở tab |
| E14 | Collection: lọc, sắp xếp, "load more" trong editor; sửa section rồi lọc lại | collection-facets-live K1, main-collection | |
| E15 | Collection: thêm nhanh từ thẻ, quick view mở, đổi biến thể, thêm giỏ | quick-view, product-card, product-card-swatch, hover | |
| E16 | List collections: Outside ẩn `overlay_opacity`, Inside hiện; 0 khóa thô | main-list-collections T01-N3, T05-N2 | |
| E17 | Product: đổi biến thể, thêm giỏ sau khi sửa section; đổi kiểu gallery; thumbnail | main-product, product-page-plus a–e, unit-price, product-description, video-focus | |
| E18 | Product recommendations, tab đã xem: sửa section → còn nội dung | product-recommendations T03-04-N4, 19e T01b-N2 | |
| E19 | Trang giỏ: thêm, kéo, xóa 4 block; +/− chạy; biểu tượng giỏ ở header trên /cart | main-cart T01b-N3, FIX-45 | |
| E20 | Footer: 3 loại block, 0 khóa thô; theme settings: scheme-3, 4 có trong ô chọn; Product cards 0 khóa thô | site-footer T05-N2, fr-ab-colors N2, product-card T01-N3 | |
| E21 | Khối app thật ở Product page và Cart page (Subscriptions, Loox): thêm được, đứng đúng chỗ, không vỡ bố cục | app-blocks | Product page + Subscriptions: hiện đúng 12-24; đổi biến thể KHÔNG ĐẠT → FIX-50; sau sửa ĐẠT (S → M: app 250.000 / 237.500, giỏ có gói, 237.500). Còn: Cart page, Loox |

**Không trả được bằng Chrome:** NVDA/VoiceOver, iPhone và Safari thật, đặt hàng thật, avatar tài khoản đã đăng nhập (cần khách tự đăng nhập), nút ví (store chưa có cổng), menu 3 cấp và nhiều ngôn ngữ (chưa có dữ liệu store).
