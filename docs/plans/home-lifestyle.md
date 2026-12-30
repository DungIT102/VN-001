# Trang chủ: "Complete the outfit" và "Shop our favorite looks" lấy dữ liệu từ metafield (ĐÃ CHỐT 29-12 khuya)

**Biên bản chốt, người dùng 29-12:** dán lại ba câu hỏi của lead rồi viết: "Đầu tiên hãy đẩy một bản theme đang làm lên theme store mới tên là demo-01. Rồi tiếp tục làm theo đề xuất đầu tiên này sẽ đẩy lên bản demo-02 nhé". Nghĩa là đồng ý đề xuất đầu tiên (mục 1 đến 5):
1. Outfit = một váy hoặc áo + "Style it with" của nó. Mỗi block là một tab lifestyle, tối đa 3 tab, mỗi tab tối đa 3 outfit; trượt ngang, chấm ở dưới, next/prev hai bên ẩn trên mobile; ảnh đổi theo outfit.
2. Favorite looks: hai setting nội dung, "Best sellers collection" và "Default looks" (tối đa 4), collection trống thì dùng Default looks, thiếu thì bù. MẤT chấp nhận: không có lượt xem, lượt tìm.
3. Cách A: block chỉ chọn sản phẩm, tên tab lấy từ Lifestyle; theme tự lọc: sản phẩm đầu có "Style it with" quyết định lifestyle, sản phẩm khác lifestyle hoặc không có "Style it with" thì ẩn, editor báo lý do kèm tên. MẤT chấp nhận: ô chọn vẫn hiện mọi sản phẩm (Shopify không cho lọc).
4. Thiếu Lifestyle avatar: ảnh đầu của sản phẩm, rồi ảnh mặc định của Shopify. Bỏ setting cũ, giữ tiêu đề và Color scheme. Đo, nặng thì tab 2, 3 tải khi cuộn gần tới.
5. Ghi dữ liệu demo cho 12 váy.

**Quyền (người dùng 29-12):** tạo hai theme mới chưa publish `demo-01` (bản đang làm), `demo-02` (bản có hai phần này); ghi metafield Lifestyle, Lifestyle avatar, Style it with, video của đúng 12 váy trong bảng. KHÔNG gồm: publish, theme khác, `dev-test`, xóa, sửa trường khác của sản phẩm.

Người dùng 29-12 khuya: yêu cầu nguyên văn trong hội thoại; ý chính:
- Trường của sản phẩm (váy, áo): Lifestyle avatar, Lifestyle, Style it with, See it in action videos (desktop, phone).
- Complete the outfit: mỗi lifestyle một block, tối đa 3 tab, mỗi tab tối đa 3 outfit; block chọn lifestyle và 3 sản phẩm; ảnh lấy ở Lifestyle avatar; outfit trượt ngang, có chấm, next/prev hai bên (ẩn trên mobile); bỏ các setting cũ.
- Shop our favorite looks: outfit được xem, tìm, mua nhiều nhất; chưa có dữ liệu thì người dùng chọn tối đa 4 bộ mặc định, ghi chú rõ; ảnh từ Lifestyle avatar, video đầu của See it in action (desktop, phone); bỏ các setting cũ.
- Thiếu Lifestyle avatar: ảnh mặc định. Việc đầu tiên: điền dữ liệu cho các váy.

**Trạng thái (29-12 23:2x):** `demo-01` = #193457619240, kéo về khớp 330/330 file, trang chủ 375 và 1440 hiện đủ 10 phần. Dữ liệu 12 váy đã ghi, đọc lại khớp 40/40. Mã: **PRD-38**, id `home-lifestyle`. Code viết ở thư mục nháp `../VN-003-lifestyle` (chép từ bản chính, gồm vòng 5 chưa commit), KHÔNG sửa code ở bản chính tới khi vòng 5 được commit.

## Kế hoạch kỹ thuật
**AC của block**
- B1 Mỗi block `_outfit` là một tab. Cho 3 sản phẩm cùng lifestyle, có Style it with: tab mang tên lifestyle, có 3 outfit, mỗi outfit gồm ảnh Lifestyle avatar và bộ `outfit-set` của váy cùng các món Style it with (ảnh đầu của từng sản phẩm).
- B2 Lọc: sản phẩm đầu tiên có Style it with (ít nhất một món hiện được) quyết định lifestyle; so tên không phân biệt hoa thường và khoảng trắng đầu cuối. Sản phẩm khác lifestyle, không có Style it with: không in ra; trong editor có một dòng cho mỗi sản phẩm bị ẩn, nêu tên và lý do. Khách không bao giờ thấy.
- B3 Trượt ngang bằng tay, chấm ở dưới, next/prev hai bên từ 48em, ẩn trên cảm ứng dưới 48em. Một outfit thì không có chấm, không có mũi tên. Mũi tên không đè ảnh, chữ, ảnh nhỏ hay ô chọn.
- B4 Favorite looks: có collection thì lấy tối đa 4 sản phẩm đầu có Style it with, theo thứ tự collection; thiếu thì bù từ Default looks, không trùng; collection trống thì chỉ Default looks. Ảnh: avatar, rồi ảnh đầu, rồi placeholder. Video: phần tử đầu của `action_videos` và `see_it_in_action_videos_mobile`. Cửa sổ look, tải sẵn, next/prev, video hoạt động y như vòng 5.
- B5 Collection không xếp "Best selling" (`default_sort_by`): editor nhắc một dòng.
- B6 A11y: axe 0 ở 375 và 1440, bàn phím đi hết, reflow 320, alt đúng. Perf: LCP, CLS ≤ 0,1, TBT, byte HTML trang chủ không xấu hơn `demo-01` quá nhiễu đo; HTML gzip tăng quá 30 KB thì tab 2, 3 chuyển sang tải khi cuộn gần tới.

**File (ở nháp)**
| File | Việc |
|---|---|
| `blocks/_outfit.liquid` | tab lifestyle: setting duy nhất `products` (giữ id, limit 3); lọc; render `scroll-row` (dots, arrows 'over') với mỗi `li` một outfit; bỏ `title`, `image` |
| `snippets/outfit-slide.liquid` (mới) | một outfit: ảnh + `outfit-set`; markup và CSS `.b-outfit` cũ chuyển vào đây |
| `sections/outfits.liquid` | bỏ `image_side`, `product_background`; `max_blocks` 3; ảnh vẫn qua `media-tokens` |
| `snippets/look-card.liquid` (mới) | chuyển từ `blocks/_gallery-image.liquid` (xóa block): tham số là sản phẩm chủ |
| `sections/shoppable-gallery.liquid` | setting `best_sellers` (collection), `default_looks` (product_list, limit 4), `color_scheme`; bỏ `columns_desktop`, `image_shape`, blocks; 4 cột từ 48em |
| `snippets/outfit-set.liquid` | chỉ sửa nếu cần nhận sản phẩm chủ riêng (Liquid có thể không nối được mảng) |
| `locales/en.default.json`, `en.default.schema.json` | chữ mới; xóa khóa không còn dùng |
| `templates/index.json` | dữ liệu demo (chỉ ở nháp) |
| `templates/*.qa-*.json` có `_gallery-image` hoặc block cũ | đổi theo schema mới; thêm `index.qa-home-lifestyle.json` |

**JS:** không file mới; dùng `scroll-row.js`, `section-tabs.js`, `outfit-set.js`, `shoppable-gallery.js`, `look-view.js`. Giữ nguyên mọi `data-*` mà chúng đọc. `scroll-row` dựng lại chấm khi tab ẩn hiện ra (ResizeObserver, `RowDots.build`).
**Setting mới:** `best_sellers`: không setting toàn cục nào chỉ collection bán chạy; `default_looks`: nội dung merchant chọn. Info phải nói rõ: Shopify không cho theme biết lượt xem, lượt tìm; collection cần xếp "Best selling"; sản phẩm cần điền Style it with; trường nào điền ở đâu.
**Dữ liệu cũ:** block `_outfit` giữ id `products`: danh sách cũ [váy, giày, túi] thành một outfit của chiếc váy, vì giày, túi không có Style it with. Ảnh, tên cũ mất (đã chốt).
**Góp ý phải báo người dùng:** bỏ `product_background` thì khung ảnh sản phẩm về nền phụ của scheme (#f9f9f9), ảnh sản phẩm nền #f0f0f0 nên thấy mép nhạt; chụp so sánh rồi hỏi có giữ lại setting này không.
**Kiểm trang thật:** trên theme `demo-02` (tạo từ nháp, chưa publish); fixture QA gỡ khỏi `demo-02` trước khi giao.

## Người dùng thêm (29-12, sau khi xem demo-01)
1. Nguyên văn: "các phần color schema tham chiếu về theme setting hết nha. Có thể chỉnh màu của color schema hoặc thêm màu để có màu phù hợp sử dụng nha. Cái này có thể đề xuất. Chứ hiện tại tôi thấy color schema ở các setting nhở hơi nhiều." Đếm trên bản chính: 21 section có ô chọn Color scheme riêng (demo không cái nào chọn khác mặc định); 6 ô màu rời: `outfits.product_background`, `site-header.transparent_text`, `slideshow.background`, `video.play_hover_color`, `_slide-image.overlay_color`, `_slide-video.overlay_color`. ĐANG CHỜ người dùng chọn phương án (vùng nền tảng `settings_schema.json`, `settings_data.json`), chưa sửa.
2. "Shop our favorite looks" không thêm được cả bộ: đúng, cửa sổ look chưa từng có nút này. Làm ở Task.04, `demo-02`.

3. Màu: người dùng ĐỒNG Ý gom về Theme settings cho `demo-02`, thêm điều kiện "ui của demo-2 không đổi so với demo-1". Look: "thêm cả bộ … chứ không phải thêm từng món … y như phần Complete the outfit" (Task.04b).
4. (30-12 0:0x) Người dùng hỏi: tab lấy theo COLLECTION merchant tạo (tên, ảnh collection), 3 sản phẩm trong đó, có bỏ được `lifestyle` và `lifestyle_avatar` không. Lead đề xuất: tab = collection, bỏ `lifestyle`, GIỮ `lifestyle_avatar` (một collection chỉ có một ảnh, mà mỗi tab có 3 outfit; Favorite looks cũng cần). **CHỐT 30-12:** "Đồng ý, tạo 3 collection và chuyển sang chọn collection nhé. Vậy hãy xóa luôn trường Lifestyle ở product metafield nhé." THAY mọi chỗ ở trên nói tab lấy tên theo `custom.lifestyle` hoặc chọn 3 sản phẩm.
   - Đã tạo (đọc lại khớp, thứ tự tay, hiện ở Online Store): `city-evening` 522633871656, `beach-day` 522633904424, `summer-party` 522633937192, mỗi cái 4 váy.
   - Xóa định nghĩa metafield `custom.lifestyle` (616542273832, 12 giá trị): người dùng xác nhận xóa vĩnh viễn (30-12); ĐÃ XÓA 30-12 sau khi `demo-02` chạy bằng collection, đọc lại: lifestyle 0, avatar 12, style_with 14. Giữ `lifestyle_avatar`, `style_with`.

## Đã thử trên Shopify thật (29-12 23:3x, theme `demo-02` #193458077992, section `qa-probe`, gỡ trước khi giao)
- `concat` mảng sản phẩm với `metafields.custom.style_with.value`: ra RỖNG. Nên `outfit-set` nhận thêm sản phẩm chủ, lặp hai lượt.
- `where: 'handle'` trên `collection.products`: được. `style_with.value.count`, `.size`: 2, đúng. Metafield trống: `.value == blank`.
- `lifestyle_avatar.value` in được bằng `image_url | image_tag`, có `aspect_ratio`, `alt`. `action_videos.value | first`: `media_type` video, `sources`, `preview_image` có.
- `collection.default_sort_by`: `best-selling`, `most-relevant`. `best-sellers` chỉ có 3 look trong 50 sản phẩm đầu, 2 là sản phẩm QA: demo để trống collection.
- Theme vừa tải lên xong thì lần mở đầu có thể ra trang chưa sẵn sàng: mở lại lần hai rồi mới kết luận.

## Dữ kiện đã tra (29-12 22:5x, chỉ đọc)
- Metafield có sẵn: `custom.lifestyle` (một dòng chữ, mỗi sản phẩm MỘT giá trị), `custom.lifestyle_avatar` (một ảnh), `custom.style_with` (danh sách sản phẩm), `custom.action_videos`, `custom.see_it_in_action_videos_mobile` (danh sách video). Chưa váy nào có dữ liệu; chỉ `qa-one-image`, `qa-action` có.
- `custom.style_with`, `custom.action_videos` đang được trang sản phẩm đọc (`_product-style-with.liquid:15`, `_product-videos.liquid:14`): điền dữ liệu thì trang sản phẩm của MỌI theme, kể cả `dev-test`, hiện theo.
- `_product-style-with` có nguồn dự phòng: sản phẩm bổ trợ của Search & Discovery.
- Liquid không có lượt xem, lượt tìm, số đã bán. Thứ tự bán chạy chỉ lấy được qua collection sắp xếp "Best selling"; store có sẵn `best-sellers` (BEST_SELLING, 78 sản phẩm).
- Setting metaobject trong theme nộp Theme Store chỉ được dùng định nghĩa chuẩn (shopify.dev, Theme Store requirements), nên không làm được ô chọn lifestyle từ metaobject tự tạo.
- `shopify store execute` đã có đăng nhập, đủ quyền `write_products`, `read_files`. CHƯA ghi gì.
- Hiện mọi outfit in sẵn trong HTML (`outfits.liquid`); 9 outfit × khoảng 4 món là khoảng 36 thẻ, phải đo.

## Dữ liệu demo đề xuất: xem bảng trong hội thoại 29-12, 12 váy
| Lifestyle | Váy (số thứ tự ảnh làm avatar) |
|---|---|
| City evening | long-dress-with-dots (4), satin-camisole-dress (3), satin-backless-strap-dress (3), mock-neck-midi-dress (5) |
| Beach day | halter-midi-dress (2), chiffon-halter-midi-dress (2), satin-midi-dress (5), floral-halterneck-midi-dress (2) |
| Summer party | long-satin-dress (3), draped-polka-dot-satin-dress (3), satin-polka-dot-backless-dress (3), satin-open-back-midi-dress (2) |
