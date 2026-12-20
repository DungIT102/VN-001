# Kế hoạch: settings-audit (FIX-32) — kiểm thật theme setting toàn cục

## 0. Biên bản chốt
- 2026-12-18 · người dùng: "Kiểm tra lại tất cả các theme setting xem có apply được trên thực tế không?"; setting chưa có đối tượng áp dụng thì kiểm sau, khi code đối tượng đó.
- 2026-12-18 · người dùng "Có… hãy tự setting và kiểm tra": phương án B. Agent đẩy bản `dev` ĐÃ COMMIT (git archive, không lấy cây làm việc) kèm `config/settings_data.json` THỬ lên theme UNPUBLISHED 192388989224, đo qua `preview_theme_id`. KHÔNG đụng `config/settings_data.json` của người dùng, không đụng theme dev, không đụng theme đang bán.
- Block này CHỈ KIỂM, không sửa file theme. Setting trượt → block FIX riêng, bàn phương án với người dùng.

## 1. Phạm vi
143 setting toàn cục (`config/settings_schema.json` @dev f115dd6).
- Bỏ qua (CHƯA CÓ ĐỐI TƯỢNG, 28): back_to_top_enable/color_scheme/position/show_after/show_mobile (+ size/offset chỉ in biến, không có phần tử); badge_sale_in_price, badge_new_show, badge_new_period, badge_preorder_show, badge_custom_show/source/tag_prefix; badge_hot/new/preorder bg/text; cart_discounts, cart_installments, cart_accelerated_checkout, cart_shipping_calculator, cart_gift_wrapping, cart_empty_collections, cart_empty_products, cart_action_after_add, cart_action_custom_link, cart_free_shipping_show/product; search_empty_collection; animations_* (4).
- Đã kiểm thật ở FIX-31 (không lặp): radius_inputs/product_cards/product_badges/blocks, favicon, card_quick_add_icon, card_quick_view_icon.
- Còn lại kiểm thật, chia nhóm (mỗi nhóm một lượt agent):
  G1 Appearance/khung: icon_thickness, icon_sharpness, radius_buttons, page_width, button_input_height, listing_column_gap, theme_style, overlay_backdrop_blur/opacity.
  G2 Màu: header/announcement/countdown/slideshow/footer/drawer/modal color scheme, card_color_scheme, card_quick_add/view_color_scheme, badge_soldout/sale bg/text, cart_bubble bg/text, color_schemes (sửa một màu của scheme đang dùng).
  G3a Typography cơ bản: type_base_size(_mobile), heading/body font, uppercase, line_height, letter_spacing, heading_highlight_font.
  G3b Typography thành phần: subheading/button/card_title/card_price/badge/menu (font/source, size, weight, uppercase, letter_spacing).
  G4 Badge: badge_sale_show, badge_sale_type, badge_soldout_show, badge_card_direction/position/size.
  G5 Product card: card_image_ratio, card_image_hover, card_content_alignment, card_show_vendor, card_title_max_lines, card_swatches_* (6), card_show_price/compare_price/price_range/rating, card_quick_add_show, card_quick_view_show.
  G6 Khác: social_* (9), countdown_timezone, cart_note, cart_empty_message, cart_empty_button_label/link.

## 2. AC của block
- AC-1 Mọi setting trong phạm vi có một dòng trong `docs/reports/settings-audit.md`: id · giá trị thử · kỳ vọng · quan sát (computed style/DOM/ảnh, trang, viewport) · ĐẠT | KHÔNG ĐẠT | CHƯA CÓ ĐỐI TƯỢNG | CHƯA KIỂM (lý do).
- AC-2 Mỗi setting có ít nhất MỘT giá trị khác mặc định được đo trên storefront (375 và 1440 nếu setting có khác biệt theo viewport), so với mốc mặc định cùng trang.
- AC-3 KHÔNG ĐẠT có lệnh tái hiện (U2) và nguyên nhân gốc đề xuất (file:dòng).
- AC-4 Lượt đổi giá trị không làm phát sinh vi phạm axe mới ở các trang đo (axe 0 vi phạm như mốc, hoặc liệt kê vi phạm mới là KHÔNG ĐẠT của setting đó).
- AC-5 Sau cùng theme 192388989224 được đẩy lại `settings_data.json` mặc định (bản trong `dev`); `git status` của repo không đổi so với trước block (file người dùng nguyên vẹn).

## 3. Cách làm
- Lead: `git archive` dev → `<scratchpad>/audit-theme/`, đẩy đầy đủ một lần lên 192388989224.
- Mỗi nhóm: functional-qa sinh `settings_data.json` thử TỪ bản dev (chỉ đổi khóa của nhóm), `shopify theme push --theme 192388989224 --path <scratchpad>/audit-theme --only config/settings_data.json --store dev-somehow.myshopify.com --allow-live` không dùng; đo bằng `tools/qa/preview.cjs` (PREVIEW_THEME_ID=192388989224), mỗi lúc một agent, trần ~22 lượt.
- Trang đo: `/`, `/collections/all`, `/products/heeled-sandals`, `/cart` (có hàng), `/search?q=bag`.

## 4. Ngân sách / ảnh hưởng
Không đổi file theme → không có ngân sách byte. Rủi ro: 429 trên domain thật → luật CLAUDE §13 (thử lại tối đa 1 lần, báo CHƯA KIỂM).
