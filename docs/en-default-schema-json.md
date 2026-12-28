# en.default.schema.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.schema.json`
Liên quan: [main-collection-liquid.md](main-collection-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [header-group-json.md](header-group-json.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md)

Chuỗi dùng TRONG schema (tên setting, `info`, tên block, giá trị `default`), tham chiếu bằng tiền tố `t:` (ví dụ `t:announcement_bar.name`). Khác `en.default.json` (chuỗi khách hàng thấy, dùng bằng filter `t`). Tên file theo CLAUDE.md mục 2: `<ngôn-ngữ>.default.schema.json`. Các mục 1 đến 1s ghi khóa theo từng khối hoặc nhóm, theo đợt PRD thêm vào (xem tiêu đề mục). Chưa rà để chắc mọi khóa trong file đều có mặt ở đây.

## 0. Trước khi sửa tay
- Đầu file có chú thích "auto-generated … may be overwritten" (mẫu của Shopify). Dự án sửa tay; **chưa xác minh** Shopify admin có ghi đè file này không. Giữ git làm bản đối chiếu.
- File có khối chú thích `/* … */` ở đầu (không phải JSON thuần); **đừng xóa** khi sửa, và công cụ JSON thường sẽ báo lỗi cú pháp trên file này.
- Locale ngôn ngữ khác: chỉ có `en.default.schema.json` trong `locales/` (Grep ngày ghi).

## 1. Khối `announcement_bar`
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `announcement_bar.name` | `Announcement bar` | Tên section và preset |
| `announcement_bar.group_name` | `Header` | Tên header group (`sections/header-group.json`) |
| ~~`announcement_bar.settings.color_scheme.label`~~ | (ĐÃ GỠ, FIX-SCHEME) | Setting `color_scheme` của section không còn; màu theo `settings.announcement_color_scheme` (mục 1c) |
| `announcement_bar.settings.autoplay.label` | `Auto-rotate announcements` | Setting `autoplay` |
| `announcement_bar.settings.autoplay.info` | `Applies when there are two or more announcements.` | Giải thích `autoplay` |
| `announcement_bar.settings.interval.label` | `Change every` | Setting `interval` |
| `announcement_bar.block.name` | `Announcement` | Tên block |
| `announcement_bar.block.heading.label` / `.default` | `Heading` / `Hassle-free returns` | Setting `heading` (default là chuỗi dịch được) |
| `announcement_bar.block.heading.info` | `Leave blank to hide this announcement.` | Giải thích `heading` (FIX-34): trống Heading thì thông báo không hiện ở đâu |
| `announcement_bar.block.text.label` / `.default` | `Text` / `30-day postage paid returns` | Setting `text` |
| `announcement_bar.block.link.label` | `Link` | Setting `link` |
| `announcement_bar.block.link_label.label` | `Link label` | Setting `link_label` |
| `announcement_bar.block.link_label.info` | `Shown in the list of all announcements. Leave blank to use "Shop now".` | Giải thích `link_label` |

## 1b. Khối `site_header` (PRD-04)
Dùng ở schema của `sections/site-header.liquid` ([site-header-liquid.md](site-header-liquid.md) mục 2).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `site_header.name` | `Header` | Tên section và preset |
| `site_header.headers.logo` / `.icons` / `.transparent` | `Logo` / `Icons` / `Transparent header` | Tiêu đề nhóm (`type: header`) |
| `site_header.paragraphs.transparent` | `To show a transparent header, add a compatible section (such as a slideshow) as the first section of the page.` | Đoạn hướng dẫn (`type: paragraph`) |
| `site_header.settings.sticky.label` | `Enable sticky header` | `sticky` |
| `site_header.settings.hide_on_scroll.label` / `.info` | `Hide on scroll` / `Hides the header when scrolling down and shows it when scrolling up. Works only when the sticky header is enabled.` | `hide_on_scroll` |
| `site_header.settings.mobile_layout.label` / `.info`, `desktop_layout.label` / `.info` | `Mobile layout` / `Desktop layout`; cả hai info: `More layouts will be available in a later update.` | `mobile_layout`, `desktop_layout` |
| ~~`site_header.settings.color_scheme.label`~~ | (ĐÃ GỠ, FIX-SCHEME) | Màu header nay theo `settings.header_color_scheme` (mục 1c) |
| `site_header.headers.navigation` | `Navigation` | Tiêu đề nhóm Navigation (PRD-05) |
| `site_header.settings.menu.label` | `Menu` | Setting `menu` |
| `site_header.settings.drawer_menu.label` / `.info` | `Drawer menu` / `Leave blank to use the menu above.` | `drawer_menu` |
| `site_header.settings.secondary_menu.label` / `.info` | `Secondary menu` / `This menu won't show dropdown items and will only be visible in drawer mode.` | `secondary_menu` |
| `site_header.settings.customer_account_menu.label` | `Customer account menu` | `customer_account_menu` |
| `site_header.settings.show_nested_arrow.label` | `Show arrow for nested menus` | `show_nested_arrow` |
| `site_header.settings.drawer_style.label` / `.info` (PRD-05b) | `Drop-down menus style` / `Below opens the drawer under the header, with a close (X) and Menu title. Sidebar opens a full-height panel that includes the logo.` | `drawer_style`. **Bẫy:** info nói Below mở "under the header", code đặt dialog từ top 0 với thanh trên đè header (xem [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 1.5) |
| `site_header.settings.logo.label` / `.info` | `Image` / `Use a wide logo (about 3:1). Taller logos are scaled down to fit the header. Leave blank to show the store name.` | `logo` |
| `site_header.settings.logo_width.label`, `logo_width_mobile.label`, `icon_size.label` | `Image width`, `Mobile image width`, `Icon size` | `logo_width`, `logo_width_mobile`, `icon_size` |
| `site_header.settings.transparent_text.label` | `Text` | `transparent_text` |
| `site_header.settings.transparent_logo.label` / `.info` | `Logo image` / `Shown on a transparent header instead of the main logo. Uses the same dimensions as the main logo. Shown only when a main logo image is set.` | `transparent_logo` |
| `site_header.settings.transparent_overlay.label` / `.info` | `Overlay opacity` / `Use at least 80% over light images so text and icons stay readable.` | `transparent_overlay` |
| `site_header.headers.country_selector` / `.country_selector_info` (PRD-06) | `Country/region selector` / `To add a country/region, go to your [markets settings](/admin/settings/markets).` | Tiêu đề nhóm + `info` của `header` (link quản trị) |
| `site_header.headers.language_selector` / `.language_selector_info` (PRD-06) | `Language selector` / `To add a language, go to your [language settings](/admin/settings/languages).` | Như trên |
| `site_header.settings.show_country_selector.label` / `show_country_name.label` / `show_country_flag.label` / `show_language_selector.label` (PRD-06) | `Show country/region selector` / `Show country name` / `Show country flag` / `Show language selector` | 4 setting cùng id; nhãn nguyên văn ảnh panel (Biên bản PRD-06) |
| `site_header.options.logo_left` / `.drawer` | `Logo left` / `Drawer` | Nhãn option của hai select |
| `site_header.options.below` / `.sidebar` (PRD-05b) | `Below` / `Sidebar` | Nhãn option của `drawer_style` |
**Bẫy.** (1) `info` của `transparent_overlay` nhúng con số **80%** (đo T04-A1 trên nền `#B29888`, 4,77:1); đổi `scrim` hoặc cách vẽ gradient thì phải đo lại và sửa chuỗi này, hệ thống không báo lệch. (2) Nhãn `logo_width` ("Image width") không ghi đơn vị: đơn vị `px` đến từ `unit` trong schema (chưa qua `t:`, giống `interval` của announcement-bar).

## 1c. Khóa setting Theme (FIX-SCHEME)
Nằm trong khối `settings` (cấp gốc, không phải `site_header.settings`); dùng ở `config/settings_schema.json` ([settings-schema-json.md](settings-schema-json.md)).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `settings.header_color_scheme` | `Header color scheme` | Nhãn setting `header_color_scheme` |
| `settings.announcement_color_scheme` | `Announcement bar color scheme` | Nhãn setting `announcement_color_scheme` |
| `settings.countdown_color_scheme` | `Countdown timer color scheme` | Nhãn setting `countdown_color_scheme` (PRD-05c) |
| `settings.slideshow_color_scheme` | `Slideshow color scheme` | Nhãn setting `slideshow_color_scheme` (PRD-11) |
| `settings.footer_color_scheme` | `Footer color scheme` | Nhãn setting `footer_color_scheme` (PRD-12a) |

**Khối `trust_icons` và `footer_group` (PRD-12a, 2026-12-06):**
- `footer_group.name` "Footer": `name` của `sections/footer-group.json`; **khóa trung tính dùng chung với PRD-12b, đừng xóa/đổi tên** (đổi thì editor hiện khóa thô). Tên cũ `trust_icons.group_name` đã xóa.
- `trust_icons.name` "Trust icons" (tên section + preset); `settings.heading_style.{label,options.heading|subheading,info}`; `blocks.item.name` "Item"; `blocks.item.settings.{icon,custom_icon,icon_width,icon_width_mobile,heading,content}` (`icon.options.*` 13 tùy chọn, khóa `gift_box` ứng với giá trị `gift-box`; `heading.default` "Worldwide delivery", `content.default` "Receive your order anywhere in the world."; `custom_icon.info` "128 × 128 px, .png or .svg, replaces the icon above."). Dùng ở `sections/trust-icons.liquid`; xem [trust-icons-liquid.md](trust-icons-liquid.md).
- **Bẫy:** `custom_icon.info` nhúng kích thước "128 × 128 px"; đổi cách hiển thị ảnh thì sửa chuỗi, hệ thống không báo lệch. Editor hiện đúng nhãn: CHƯA kiểm (T05-N2, CHỜ NGƯỜI).

**Khối `slideshow` và `slide` (PRD-11, 2026-12-05):**
- `slideshow.name` "Slideshow"; `slideshow.settings.*`: `limit_note.content`, `accessibility_info.{label,info}`, `image_size.{label,options.fit_screen|adapt}`, `controls_position.{label,info,options.end|bottom}` (`info` từ `home-feedback-4` 2026-12-28 nói: điện thoại luôn ở dưới và vuốt ngang, Right áp cho màn lớn hơn; "Applies on all screen sizes." từ PRD-11d 2026-12-18; trước đó "On small screens the controls are always at the bottom."; lý do: Controls position nay có tác dụng ở mọi viewport, Biên bản `docs/plans/slideshow-controls-all.md` mục 0) (PRD-11c 2026-12-17: gỡ `options.start`; nhãn `end` từ "End (vertical)" thành "Right"; `info` giữ nguyên), `autoplay.{label,info}`, `interval.label`, `transparent_header.{label,info}`, `background.{label,info}` (dùng ở `sections/slideshow.liquid`).
- `slide.image_name` "Image" và `slide.video_name` "Video": tên + tên preset của `_slide-image`, `_slide-video`.
- `slide.settings.*`: `media_header.content`, `image`, `mobile_image`, `video`, `mobile_video`, `poster` (label "Poster image", info "Shown before the video plays. Leave blank to use the video's preview image."), `link`, `content_header.content`, `content_width`, `content_position_desktop`, `content_position_mobile`, `overlay_header.content`, `overlay_color`, `overlay_opacity` (info: giữ ≥ 60% với ảnh sáng); `slide.positions.*` (9 vị trí). Hai block dùng chung các khóa này.
- **Khóa bị bỏ (từ `_slide` cũ):** `slide.name`, `slide.settings.color_scheme`. Còn tham chiếu thì editor hiện khóa thô, `theme check` không phải lúc nào cũng báo (chưa xác minh). Grep hiện không còn nơi dùng.
- Nhãn `t:options.width_*_px` của `content_width` dùng khối `options` có sẵn.
**Khối `countdown_timer` (PRD-05c, 2026-12-01):** tên "Countdown timer"; `settings` gồm `heading` (default "End of season soon"), `layout` (center/split), `timer_header`, `expiration_date` (info: "Use the format YYYY-MM-DD HH:MM (hours and minutes are optional)"), `expiry_behavior` (leave_zero/hide_timer/hide_section), `show_inline_timer`, `button_header`, `button_label` (default "Last chance"), `button_link`, `button_style` (outline/solid/link), `connect_with_heading`. **Bẫy:** `info` của `timer_header` nhúng chữ "Countdown timezone"; đổi khóa `settings.timezone`/`names.countdown_timezone` thì sửa cùng lúc, hệ thống không báo lệch.
**Bẫy.** Khóa `settings.color_scheme` (`Color scheme`) vẫn còn, các setting khác dùng chung; chỉ gỡ khóa riêng của section. Section còn tham chiếu khóa đã gỡ thì editor hiện khóa thô (loại lỗi `theme check` tương ứng: chưa xác minh).

## 1d. Khối `cart_drawer`, `main_cart` (PRD-07)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `cart_drawer.name` | `Cart drawer` | `name` schema của `sections/cart-drawer.liquid` |
| `overlay_group.name` (cũ: `cart_drawer.group_name`, đã xóa ở PRD-10 T05) | `Overlay` | `name` của `sections/overlay-group.json` ([overlay-group-json.md](overlay-group-json.md)). **Bẫy:** tham chiếu theo tên cũ không báo lỗi, chỉ hiện khóa thô |
| `newsletter_popup.name`, `newsletter_popup.settings.*` (PRD-10) | "Newsletter popup" và nhãn/`info`/mặc định của 10 setting + 2 `header` | `sections/newsletter-popup.liquid`; chi tiết [newsletter-popup-liquid.md](newsletter-popup-liquid.md) mục 2. `image.info` ghi "1000 x 1000px .jpg recommended" trong khi khung hiển thị 3:2 (N16, P2) |
| `main_cart.name` | `Cart page` | `name` schema của `sections/main-cart.liquid` |
| `main_cart.blocks.totals.name` / `note.name` / `checkout.name` / `payment_icons.name` (PRD-18) | `Totals` / `Cart note` / `Checkout button` / `Payment methods` | `name` và tên preset của `blocks/_cart-totals.liquid`, `_cart-note.liquid`, `_cart-checkout-button.liquid`, `_cart-payment-icons.liquid` |
Hai section này không có setting nên không có khóa nhãn khác; từ PRD-18 `main_cart` có thêm 4 khóa tên block (hàng trên).

## 1e. Khối `search_drawer`, `predictive_search`, `main_search` (PRD-09)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `search_drawer.name` | `Search drawer` | `name` schema của `sections/search-drawer.liquid` |
| `search_drawer.settings.color_scheme.label` | `Color scheme` | setting `color_scheme` |
| `search_drawer.settings.empty_header.content` / `.info` | `Empty search` / `Shown when the customer has not entered a search term yet.` | `header` ngăn nhóm |
| `search_drawer.settings.popular_searches_title.label` / `.default` | `Popular searches title` / `Popular searches` | `default` đi qua `t:` |
| `search_drawer.settings.popular_searches_menu.label` / `.info` | `Popular searches menu` / `Only top-level menu items are shown.` | `info` nhúng "top-level": phải khớp hành vi (`menu.links`) |
| `search_drawer.settings.featured_products_title.label` / `.default` | `Featured products title` / `Featured products` | |
| `search_drawer.settings.featured_products.label` | `Featured products` | `product_list`, `limit: 4` |
| `predictive_search.name` | `Predictive search` | `name` của `sections/predictive-search.liquid` (không setting) |
| `main_search.name` | `Search page` | `name` của `sections/main-search.liquid` (không setting) |
**Bẫy.** Khóa `predictive_search` ở file này (schema) cùng tên khối với `predictive_search` ở `en.default.json` nhưng là hai file khác; không lẫn. `info` "Only top-level menu items" đổi cùng lúc với vòng lặp `popular_menu.links` (không báo lệch).

## 1f. Khối `site_footer` (PRD-12b)
Nguồn: `git diff dev..HEAD -- locales/en.default.schema.json` (chèn trước `site_header`).
| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `site_footer.name` | `Footer` | tên section trong editor |
| `site_footer.headers.country_selector` / `_info` | `Country/region selector` / link markets | `header` ngăn nhóm |
| `site_footer.headers.language_selector` / `_info` | `Language selector` / link languages | `info` chứa link `/admin/settings/...` |
| `site_footer.settings.show_social` | `Show social media` (+ `info`) | |
| `show_payment_icons`, `show_powered_by`, `show_country_selector`, `show_country_name`, `show_country_flag`, `show_language_selector` | nhãn `Show …` | chỉ `label` |
| `site_footer.blocks.newsletter.name` + `settings.heading` / `text` / `button_label` / `secondary_text` | `Newsletter`; default `Newsletter`, `<p>Sign up to our newsletter to receive exclusive offers.</p>`, `Subscribe`, `<p>By signing up to our newsletter, you agree with our privacy policy.</p>` | `default` đi qua `t:` (mục 2) |
| `site_footer.blocks.links.name` + `settings.menu` (+ `info` "This menu won't show dropdown items."), `collapse_on_mobile`, `show_menu_title`, `title` (+ `info`) | `Links` | `info` "won't show dropdown" phải khớp hành vi menu |
| `site_footer.blocks.text.name` + `settings.heading` / `content` / `show_follow_on_shop` (+ `info`) | `Text`; default `About`, đoạn `<p>Use this text area …</p>` | `show_follow_on_shop` `info` nhắc Shop Pay |
**Bẫy.** Bản `site_footer.headers.*` trùng mẫu với `site_header.headers.*` (mục 1b) nhưng là khóa riêng: sửa một bên không đổi bên kia. Chi tiết setting ở [site-footer-liquid.md](site-footer-liquid.md).

## 1g. Khối `list_collections`, `collection_card` (PRD-13, 2026-12-09)
Nguồn: Grep `locales/en.default.schema.json` (chèn sau `predictive_search`, trước `main_search`).
| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `list_collections.name` | `Collection list page` | tên section và preset |
| `list_collections.settings.heading.label` / `.default` | `Heading` / `All collections` | `default` qua `t:` |
| `…header_layout.content`, `…header_cards.content` | `Layout`, `Collection cards` | `header` |
| `…columns_desktop.label` | `Columns on large screens` | |
| `…columns_mobile.label` + `options.one` / `two` | `Columns on small screens`; `1 column` / `2 columns` | |
| `…rows_per_page.label` / `.info` | `Rows per page`; "Collections per page = rows x columns…" | `info` khớp công thức page size |
| `…content_position.label` + `options.outside` / `inside` | `Collection name`; `Below the image` / `On the image` | |
| `…image_ratio.label` + `options.square` / `portrait_3_4` / `portrait_2_3` / `landscape_4_3` | `Image ratio`; `Square` / `Portrait 3:4` / `Portrait 2:3` / `Landscape 4:3` | |
| `collection_card.name` | `Collection card` | |
| `collection_card.settings.heading_size.label` / `.info` + `options.small` / `medium` / `large` | `Name size`; "Applies when the name is on the image."; `Small`/`Medium`/`Large` | |
| `collection_card.settings.overlay_opacity.label` / `.info` | `Image overlay`; "Darkens the image so the name stays readable…" | `info` nói "Shown when the name is on the image" khớp `visible_if` |
**Bẫy.** Tên option là `small/medium/large` còn `value` trong schema là `3xl/4xl/5xl`: đổi value không đổi khóa dịch. Editor chưa kiểm khóa thô (AC-T05-N2, CHỜ NGƯỜI). Chi tiết [main-list-collections-liquid.md](main-list-collections-liquid.md), [_collection-card-liquid.md](_collection-card-liquid.md).

## 1h. Khóa setting Theme của thẻ sản phẩm (PRD-08, 2026-12-09)
Nguồn: Grep `locales/en.default.schema.json`. Dùng trong `config/settings_schema.json` (nhóm Product cards).
| Khóa | Giá trị | Setting |
|---|---|---|
| `settings.image_on_hover` | `Image on hover` | nhãn của select `card_image_hover` (PRD-08d, MỚI) |
| `options.second_image` | `Second image` | option `second_image` của `card_image_hover` (MỚI) |
| `options.hover_zones` | `Hover zones` | option `zones` của `card_image_hover` (MỚI; option `none` dùng lại `options.none` có sẵn) |
| `info.image_on_hover` | `Second image swaps in on hover. Hover zones show up to 5 images as the pointer moves across.` | `info` của `card_image_hover` (MỚI) |
| ~~`settings.show_second_image_on_hover`~~, ~~`settings.image_hover_zones`~~ | ĐÃ XÓA (PRD-08d): checkbox `card_secondary_image_hover`, `card_image_hover_zones` đã gỡ khỏi schema. Khóa cũ trong locale mà không nơi nào dùng sẽ không báo lỗi, chỉ là chuỗi thừa | — |
| `settings.show_vendor` | `Show vendor` | `card_show_vendor` |
| `settings.title_maximum_lines` | `Title maximum lines` | `card_title_max_lines` |
| `settings.show_product_rating` | `Show product rating` | `card_show_rating` |
| `options.on_image_top_right` | `On image, top right` | option của `card_swatch_position` |
| `info.zero_means_no_limit` | `0 means no limit. Longer titles are cut with an ellipsis.` | `info` của `card_title_max_lines` |
| `info.rating_only_when_product_has_reviews` | `Shown only for products that have a review rating.` | `info` của `card_show_rating` |
Xem [product-card-liquid.md](product-card-liquid.md) mục 4. Ngôn ngữ khác: chỉ có `en.default.schema.json`.

## 1i. Khối `collection_banner` (PRD-15, 2026-12-10)
Nguồn: Grep `locales/en.default.schema.json` (chèn sau `main_search`, trước `slideshow`). Khớp 10 setting của [collection-banner-liquid.md](collection-banner-liquid.md) mục 2.
| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `collection_banner.name` | `Collection banner` | tên section và preset |
| `…layout_header`, `content_header`, `overlay_header`, `nav_header` (`.content`) | `Banner`, `Text`, `Colors`, `Quick navigation` | `header` |
| `…layout.label` + `options.background_image` / `plain` | `Layout`; `Background image` / `Plain background` | |
| `…image.label` / `.info` | `Image`; trống thì dùng ảnh collection | |
| `…image_ratio.label` / `.info` + `options.adapt` / `landscape_16_9` / `wide_21_9` | `Image shape`; `Adapt to image` / `Landscape 16:9` / `Wide 21:9` | P2: dễ nhầm với "Adapt to first image" của slideshow |
| ~~`…image_priority.label` / `.info`~~ | (đã xóa ở FIX-23, cùng khóa của `slideshow.settings`) | Setting bỏ; còn tham chiếu thì editor hiện khóa thô |
| `…transparent_header.label` / `.info` | `Transparent header`; `info` nêu điều kiện chữ sáng | khớp điều kiện code |
| `…show_description.label`, `…heading_size.label` + `options.medium` / `large` / `x_large` | `Show collection description`; `Heading size`; `Medium` / `Large` / `Extra large` | |
| `…content_position.label` | `Text position` | 9 option dùng khóa `slide.positions.*` của slideshow |
| `…color_scheme.label` / `.info` | `Background image scheme` | |
| `…menu.label` / `.info` | `Menu` | |
**Bẫy.** Option vị trí không có khóa riêng: đổi `slide.positions.*` ảnh hưởng cả slideshow. Editor chưa kiểm khóa thô (nợ).

## 1j. Khối `main_collection` (PRD-16, 2026-12-10)
Nguồn: Grep `locales/en.default.schema.json` (chèn sau `main_search`, trước `collection_banner`). Khớp 11 setting của [main-collection-liquid.md](main-collection-liquid.md) mục 2.
| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `main_collection.name` | `Collection products` | tên section trong editor |
| `…settings.color_scheme.label` | `Color scheme` | |
| `…header_grid.content` / `header_filters.content` | `Product grid` / `Filter and sort` | `header` ngăn nhóm |
| `…products_per_page.label` | `Products per page` | |
| `…columns_desktop.label` | `Columns on large screens` | |
| `…columns_mobile.label` + `options.one` / `two` | `Columns on small screens`; `1 column` / `2 columns` | |
| `…show_card_size_selector.label` | `Let shoppers choose the grid size` | |
| `…show_filters.label` / `.info` | `Show filters`; `Filters are set up in the Shopify Search & Discovery app.` | `info` nhắc app: khớp thực tế (filter không cấu hình trong theme) |
| `…show_sort.label` | `Show sorting` | |
| `…show_filter_count.label` | `Show number of products next to each filter value` | |
| `…show_filter_group_name.label` / `.info` | `Show filter name in active filters`; `Shows "Color: Red" instead of "Red".` | `info` nhúng ví dụ; phải khớp chip |
| `…filters_open_default.label` | `Open filter groups by default` | |
| `…filter_swatch_size.label` + `options.small` / `large` | `Color swatch size`; `Small` / `Large` | |
**Bẫy.** Tên option `one`/`two` ứng với `value` `"1"`/`"2"` trong schema; đổi value không đổi khóa. Editor chưa kiểm khóa thô (nợ, chưa có AC kiểm trong báo cáo).

## 1k. Khối `quick_view`, và 3 khóa Theme bị xóa (PRD-14, 2026-12-11)
Nguồn: `git diff dev..HEAD -- locales/en.default.schema.json`.
| Thay đổi | Khóa | Giá trị | Ghi chú |
|---|---|---|---|
| Thêm | `quick_view.name` | `Quick view` | `"name": "t:quick_view.name"` của `sections/quick-view.liquid`; chèn đầu file, trước `cart_drawer` |
| Xóa | `settings.quick_view_action` | `Quick view action` | nhãn của `card_quick_view_action` (đã xóa, xem [settings-schema-json.md](settings-schema-json.md) mục 3c) |
| Xóa | `options.open_quick_view_drawer` | `Open quick view drawer` | option của setting trên |
| Xóa | `options.open_modal` | `Open modal` | option của setting trên |
**Bẫy.** Khóa còn dùng ở chỗ khác vẫn phải giữ: Grep xác nhận không file nào ngoài tài liệu nhắc ba khóa đã xóa (2026-12-11). Giữ `settings.show_quick_view`, `settings.quick_view_color`, `settings.quick_view_icon` (setting còn lại).

## 1l. Khối `main_product`, `product_media` (PRD-17a, 2026-12-13)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `main_product.name` | `Product page` | tên section và tên preset, `sections/main-product.liquid` ([main-product-liquid.md](main-product-liquid.md)) |
| `main_product.settings.color_scheme.label` | `Color scheme` | nhãn setting `color_scheme` |
| `product_media.name` | `Product media` | tên block và tên preset, `blocks/_product-media.liquid` ([_product-media-liquid.md](_product-media-liquid.md)) |
| `product_media.settings.show_thumbnails.label` | `Show thumbnails` | nhãn setting `show_thumbnails` |
| `product_media.settings.show_thumbnails.info` | `Small previews along the bottom edge of the main image on large screens. Phones show dots instead. Only used when the product image layout is Slideshow.` | `info` (ngôn ngữ merchant, không thuật ngữ kỹ thuật) |
| `product_media.settings.enable_zoom.label` | `Enable zoom` | nhãn setting `enable_zoom` |
| `product_media.settings.enable_zoom.info` | `Lets shoppers open the images full screen.` | `info` (đổi ở PRD-19a) |
| `main_product.settings.media_layout.label` | `Product image layout` | PRD-19a, nhãn select `media_layout` |
| `main_product.settings.media_layout.info` | `The two-column grid shows on tablets and computers. Phones always swipe through the images.` | `info` |
| `main_product.settings.media_layout.options.carousel` | `Slideshow` | lựa chọn mặc định |
| `main_product.settings.media_layout.options.grid` | `Two-column grid` | lựa chọn lưới |
**Bẫy:** `info` của `show_thumbnails` nói "Phones show dots instead": đúng với code (thumbnail `display: none` dưới 48em, chấm hiện). Đổi breakpoint ở carousel thì sửa `info` này. Khối nằm giữa `main_cart` và `search_drawer` trong file (xếp theo alphabet id).

## 1m. Năm khối thông tin sản phẩm (PRD-30, 2026-12-26) và `product_variant_picker` (PRD-17b, 2026-12-14)
Nguồn: `locales/en.default.schema.json` và schema của từng khối. PRD-30 bỏ nhóm `product_info` (PRD-17b) và thay bằng năm nhóm `product_vendor`, `product_badges`, `product_title`, `product_price`, `product_stock`, đứng ngay trước `product_variant_picker`.
| Khóa | Giá trị en | Dùng ở (Grep 2026-12-26) |
|---|---|---|
| `product_vendor.name` | `Vendor` | `blocks/_product-vendor.liquid`: `"name"` schema và preset |
| `product_badges.name` | `Sold out and sale badges` | `blocks/_product-badges.liquid`: `"name"` schema và preset |
| `product_badges.paragraph` | `To change which badges show, their colors or their font, go to Theme settings: Product badges, Colors and Typography. Changes apply across your store.` | cùng file, đoạn `paragraph` |
| `product_title.name` | `Product title` | `blocks/_product-title.liquid`: `"name"` schema và preset |
| `product_price.name` | `Price` | `blocks/_product-price.liquid`: `"name"` schema và preset |
| `product_price.settings.show_tax_note.label` | `Show tax and shipping note` | cùng file, setting `show_tax_note` |
| `product_price.settings.show_tax_note.info` | `Shown under the price. Links to your shipping policy when you have one.` | như trên |
| `product_stock.name` | `Stock status` | `blocks/_product-stock.liquid`: `"name"` schema và preset |
| `product_stock.paragraph` | `Tells shoppers whether the variant they selected is in stock. It updates when they choose another one.` | cùng file, đoạn `paragraph` |
| `product_stock.settings.stock_full_at.label` | `Show how many are left below` | cùng file, setting `stock_full_at` |
| `product_stock.settings.stock_full_at.info` | `Below this quantity, shoppers see how many are left. At or above it, the stock bar is full.` | như trên |
| `product_variant_picker.name` | `Variant picker` | `blocks/_product-variant-picker.liquid`: `"name"` schema và preset |

Khóa dịch lệch tên gọi: tên file có gạch dưới đầu và gạch ngang (`_product-price`, block riêng tư) nhưng khóa dùng snake_case, không gạch dưới đầu (`product_price`). Chỉ có `en.default.schema.json` (không locale khác). Chuỗi storefront của chọn biến thể và chữ "Unavailable" nằm ở [en-default-json.md](en-default-json.md) mục 1r.
**Bẫy:** nhóm `product_badges` ở gốc file là của khối trang sản phẩm; ba khóa cùng tên `product_badges` ("Product badges") nằm trong `names`, `content`, `settings` không phải của khối này. Khóa `settings.show_vendor` (mục 1h) thuộc thẻ sản phẩm; ô "Show vendor" của trang sản phẩm đã bỏ ở PRD-30, muốn tắt tên hãng thì ẩn khối "Vendor".

## 1n. Khối `product_buy_buttons` (PRD-17c, 2026-12-14)
Nguồn: `git diff dev..HEAD -- locales/en.default.schema.json` (chèn giữa `product_variant_picker` và `product_media`). Dùng ở `blocks/_product-buy-buttons.liquid` (schema và preset). Khóa sâu tối đa 4 cấp.
| Khóa | Giá trị en | Dùng ở (Grep) |
|---|---|---|
| `product_buy_buttons.name` | `Buy buttons` | `"name"` của schema và của preset |
| `product_buy_buttons.settings.show_quantity.label` | `Show quantity selector` | nhãn setting `show_quantity` |
| `product_buy_buttons.settings.show_quantity.info` | `Hidden automatically when every variant is sold out.` | `info` của `show_quantity` |
| `product_buy_buttons.settings.show_dynamic_checkout.label` | `Show dynamic checkout buttons` | nhãn `show_dynamic_checkout` |
| `product_buy_buttons.settings.show_dynamic_checkout.info` | `Wallet buttons such as Shop Pay. Customers see the options their device and your payment settings support.` | `info` |
| `product_buy_buttons.settings.show_gift_card_recipient.label` | `Show recipient form for gift cards` | nhãn `show_gift_card_recipient` |
| `product_buy_buttons.settings.show_gift_card_recipient.info` | `Lets customers send a gift card to someone else, with a message. Wallet buttons are hidden for gift cards when this is on.` | `info` |

**Bẫy:** `info` của `show_gift_card_recipient` nói ví bị ẩn với gift card khi bật; khớp `snippets/product-form.liquid` (không in `payment_button` khi `product.gift_card?` và tham số bật). Đổi hành vi thì sửa `info`. Chuỗi storefront của form người nhận: [en-default-json.md](en-default-json.md) mục 1s. Chỉ có `en.default.schema.json`.

**Bẫy PRD-08d.** `options.none` ('None') là khóa dùng chung: đổi nghĩa là đổi nhãn mọi select dùng nó. `info.image_on_hover` ghi sẵn "up to 5 images": đổi `max_zones` trong `snippets/product-card.liquid` thì sửa cả chữ này (hệ thống không báo lệch).

## 1p. Khối PRD-19c
| Khóa | Dùng ở |
|---|---|
| `product_buy_buttons.settings.show_notify.{label,info}` | `blocks/_product-buy-buttons.liquid`; `info` nói email tới cửa hàng, không tự báo khách |
| `product_share.name` | `blocks/_product-share.liquid` |
| `product_pickup.name`, `.paragraph` | `blocks/_product-pickup.liquid` |
| `product_perks.name`, `.headers.item_1..4`, `.settings.icon.label`, `.settings.text.{label,info,default_1,default_2}`, `.options.{discount,tag}` | `blocks/_product-perks.liquid` (dùng lại `options.*`, `trust_icons.*`) |
| `product_accordion.name`, `.settings.{heading,content,open_by_default}` | `blocks/_product-accordion.liquid` |

**Bẫy:** `default_1`, `default_2` là chữ mẫu hứa với khách; đổi ở đây chỉ ảnh hưởng block thêm mới.

## 1q. Khối PRD-19d: `product_videos`, `product_style_with`, `show_sticky_bar`
| Khóa | Giá trị / nội dung | Dùng ở |
|---|---|---|
| `product_buy_buttons.settings.show_sticky_bar.label` / `.info` | `Show sticky buy bar` / thanh ở đáy màn hình, hiện sau khi khách cuộn qua nút mua | `blocks/_product-buy-buttons.liquid` |
| `product_videos.name` | `Product videos` | `blocks/_product-videos.liquid` |
| `product_videos.settings.heading.label` / `.info` / `.default` | `Heading` / cách tạo metafield `custom.action_videos` / **`See it in action @stylist`** | như trên, setting `heading` kiểu `inline_richtext` |
| `product_style_with.name` | `Style it with` | `blocks/_product-style-with.liquid` |
| `product_style_with.settings.heading.label` / `.info` / `.default` | `Heading` / hai cách chọn sản phẩm: (1) app Search & Discovery của Shopify, sản phẩm bổ sung (complementary), hiện tối đa 10; (2) danh sách riêng ở metafield `custom.style_with`; có cả hai thì danh sách riêng thắng (PRD-28) / `Style it with` | như trên, setting `heading` kiểu `text` |

**Vì sao mặc định của video không có `<em>`** (người dùng chốt 2026-12-22, `docs/plans/product-page-plus.md` mục 0). Bản đầu là `See it in action <em>@stylist</em>`. Chỉ vì chữ nghiêng đó mà trang tải thêm một file phông nghiêng 32 KB ở ưu tiên `VeryHigh`, trong phép đo LCP của đợt d (`docs/reports/product-page-plus-d.md`). Cái mất: khác kiểu nghiêng của bản mặc định cũ. Merchant vẫn tự in nghiêng được trong ô tiêu đề; khi đó phông nghiêng lại được tải. **Đừng thêm `<em>` trở lại vào mặc định.**

**`info` nói cần thêm gì, ở đâu:** sản phẩm chưa có metafield thì block không hiện gì, nên chữ `info` chỉ đường tạo metafield. Riêng `product_style_with` (từ PRD-28): sản phẩm trống metafield nhưng có sản phẩm bổ sung thì block vẫn hiện, nên `info` nêu cả hai cách.

## 1r. Khóa nhóm Cart (PRD-20a, 2026-12-23)
| Khóa | Đổi | Giá trị |
|---|---|---|
| `settings.free_shipping_threshold_product_international` | thêm | `Free shipping threshold product (international)` |
| `info.free_shipping_international_product` | thêm | Dùng cho khách từ nước khác nước của cửa hàng; để trống thì dùng sản phẩm ở ô trên; đặt giá khớp mức trong Settings > Shipping and delivery |
| `info.the_selected_product_price_is_used_as_the` | sửa chữ | Đặt giá sản phẩm khớp mức miễn phí trong Settings > Shipping and delivery; để trống thì ẩn thanh với khách ở nước của cửa hàng |

Cột "Giá trị" của hai dòng `info` là bản diễn lại tiếng Việt; chữ thật nằm trong file locale.

**Bẫy:** tên khóa `the_selected_product_price_is_used_as_the` giữ nguyên dù chữ đã khác; đừng suy nội dung từ tên khóa.

**Đã gỡ 2026-12-24 (PRD-20c):** `main_cart.blocks.discount.name` (PRD-20b) và `settings.allow_discounts_in_cart`, cùng block `_cart-discount` và setting `cart_discounts`.

## 1s. Khóa PRD-21a: `apps`, `cart_apps`, `custom_liquid` (2026-12-23)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `apps.name` | `Apps` | `sections/apps.liquid` (tên và preset) |
| `apps.settings.full_width.label` / `.info` | `Full width` / `Let the app reach both edges of the screen. Turn off to line it up with the rest of the page.` | setting `full_width` |
| `cart_apps.name` | `App area` | `blocks/_cart-apps.liquid` |
| `custom_liquid.name` | `Custom Liquid` | section và block `custom-liquid` (tên và preset) |
| `custom_liquid.settings.custom_liquid.label` / `.info` | `Code` / `Paste code from an app, or your own HTML or Liquid. Nothing shows on the page while this is empty.` | setting `custom_liquid` |

**Lưu ý:** `custom_liquid.table_label` (chuỗi cho khách) nằm ở `en.default.json`, không ở file này.

## 1t. Khóa PRD-20d: `cart_line_edit` (2026-12-25)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `cart_line_edit.name` | `Cart line options` | `name` của `sections/cart-line-edit.liquid`. Section không có preset nên merchant không thêm được vào trang |

## 2. Hai điểm cần biết
- **`default` dùng `t:`** (Biên bản PRD-03 2026-11-30, đường siêu nhanh): merchant ngôn ngữ khác không thấy chữ mẫu tiếng Anh cứng. Thêm ngôn ngữ mới thì thêm cả hai khóa `.default`.
- **`info` của `link_label` nhúng chữ "Shop now"** trong chuỗi. Phải đổi cùng khóa `announcement_bar.shop_now` của `en.default.json`. Hệ thống không báo lỗi nếu hai chỗ lệch nhau.
- `unit: "s"` của setting `interval` chưa đi qua `t:` (P2 đã biết).

## 3. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error (`ValidSchemaTranslations`, `MatchingTranslations`).
2. Editor: mở section "Announcement bar": nhãn hiện đủ, không hiện khóa thô `t:…`.
3. Thêm block mới: heading hiện "Hassle-free returns", text hiện "30-day postage paid returns".
4b. Editor: mở section "Header": ba nhóm "Logo", "Icons", "Transparent header" hiện đủ nhãn, không có khóa thô; `info` của "Overlay opacity" nói 80%.
4. Đổi giá trị `announcement_bar.shop_now` (nếu cần) và `info` của `link_label` cùng lượt.
10. (PRD-17c) Editor, template Product: block "Buy buttons" có 3 checkbox kèm `info`; không khóa thô; `theme check` không báo `ValidSchemaTranslations`/`MatchingTranslations` cho `product_buy_buttons.*`.
11. (PRD-08d) Editor, Theme settings > Product cards: "Image on hover" hiện None / Second image / Hover zones kèm `info`; không khóa thô; `theme check` không báo `ValidSchemaTranslations`/`MatchingTranslations`; Grep `image_hover_zones\|show_second_image_on_hover` trong `locales/` = 0.
9. (PRD-17b, sửa ở PRD-30) Editor, template Product: năm khối "Vendor", "Sold out and sale badges", "Product title", "Price" (1 checkbox "Show tax and shipping note"), "Stock status" (1 thanh trượt "Show how many are left below") và khối "Variant picker" hiện đúng tên; không khóa thô; `theme check` không báo `ValidSchemaTranslations`/`MatchingTranslations` cho `product_vendor.*`, `product_badges.*`, `product_title.*`, `product_price.*`, `product_stock.*`, `product_variant_picker.*`.
8. (PRD-17a) Editor, template Product: section "Product page" có "Color scheme"; section còn có "Product image layout" (Slideshow / Two-column grid) kèm `info`; static block "Product media" có "Show thumbnails" và "Enable zoom" kèm `info`; không khóa thô; `theme check` không báo `ValidSchemaTranslations`/`MatchingTranslations` cho `main_product.*`, `product_media.*`.
7. (PRD-14) Grep `quick_view_action\|open_quick_view_drawer\|open_modal` trong `locales/` và `config/`: 0 kết quả; `theme check` không báo `ValidSchemaTranslations`/`MatchingTranslations` cho `quick_view.name`.
6. (PRD-09) Editor: nhóm "Overlay" có "Search drawer" với 4 setting (menu, 2 tiêu đề, sản phẩm nổi bật), template Search có "Search page"; không khóa thô.
5. (PRD-07) Editor: nhóm "Overlay" có "Cart drawer"; template Cart có "Cart page"; không khóa thô.

## 1o. Khóa `info.page_width` (FIX-33, 2026-12-18)

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (mục 4). Mục THÊM, không đổi số mục cũ.

| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `info.page_width` | "Sets the maximum content width on product pages, the collection list page and the announcement bar." | `config/settings_schema.json`, setting `page_width` (`"info": "t:info.page_width"`) |

Lý do và phương án A/B: [settings-schema-json.md](settings-schema-json.md) mục 3e. **Bẫy:** nếu sau này `page_width` áp thêm nơi (phương án A), chữ này phải đổi cùng lúc, nếu không merchant đọc sai phạm vi. Chỉ có `en.default.schema.json`, không có ngôn ngữ khác cần dịch.

11. (PRD-19d) Editor, template Product: block "Product videos" có "Heading" mặc định "See it in action @stylist" (không nghiêng), block "Style it with" mặc định "Style it with", "Buy buttons" có "Show sticky buy bar"; 0 khóa thô.

12. (PRD-21a) Editor: thấy "Apps" ở tab Apps/Add section, "App area" ở Cart page và Cart drawer, "Custom Liquid" có ô "Code"; 0 khóa thô.

Cập nhật tài liệu này khi: thêm khóa hoặc ngôn ngữ, đổi giá trị `shop_now`, hoặc đã tài liệu hóa các khối còn lại.

(PRD-23, H1) Nhóm khóa mới: `rich_text`, `faq`, `faq_item`, `media_columns`, `media_column`, `image_with_text`, `image_text_row`, `video`; thêm khóa trong `featured_collections` (vị trí tiêu đề, chữ, link). Ý nghĩa từng khóa: tài liệu của section tương ứng.

## Câu hỏi mở
- (PRD-11d) Chuỗi `info` mới chỉ có ở `en.default.schema.json`; `locales/` hiện chỉ có `en.default.json` và `en.default.schema.json` (ls 2026-12-18), nên không có ngôn ngữ khác cần đồng bộ.
