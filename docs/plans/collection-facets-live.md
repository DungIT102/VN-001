# Kế hoạch đã chốt: collection-facets-live (PRD-22)
Lọc và sắp xếp tức thì ở trang collection. Nền: PRD-16 (`docs/plans/main-collection.md`). Nguồn: hai video `Desktop/test-iphone 8 plus themes/filter, sort__Collection page__{desktop,mobiles}.mp4`, ảnh `Desktop/Sources/collection page-03, 04_filter, 05_sort.png`. Không có Figma. Lead ghi 2026-12-23.

## 0. Biên bản chốt
- **2026-12-23, người dùng: "ok"** → **phương án A**: lọc và sắp xếp ngay, không tải lại trang; form GET hiện có làm đường lui khi JS hỏng. Loại B, chỉ đổi giao diện và vẫn tải lại trang (không đúng video).
- **Ba điểm khác video, đã nhận:** (1) nút "Show 12 products" ở đáy bảng lọc; (2) nền chỉ phủ tối, không làm nhòe; (3) lựa chọn count 0 giữ màu chữ hiện nay (đủ tương phản), không nhạt như video.
- **Ba mặc định:** (1) menu sắp xếp hiện mọi kiểu Shopify trả về, gồm "Most relevant" (đảo quyết định PRD-16); (2) không làm cỡ lưới thứ ba; (3) làm sau PRD-21a và FIX-43, trước PRD-20c.
- **Cái mất đã nhận:** thêm JS ở trang collection (phần nặng chỉ nạp khi khách chạm lọc hoặc sắp xếp); phải kiểm focus, nút Back, mạng chậm. Trang collection chậm đi rõ thì bàn lại.
- **Lead tự chọn, báo người dùng khi thử:** thẻ lọc đang chọn chuyển từ trang vào bảng, nút Filter hiện số đang chọn; ô màu giữ cạnh ô tick như hiện nay (video gộp làm một); số sản phẩm ẩn ở mobile như video vì đã có ở nút Show.

- **2026-12-23, lead làm rõ sau task-planner** (không đổi giải pháp; `docs/tasks/collection-facets-live.md` mục 4): menu sắp xếp neo dưới nút ở mọi bề rộng; loader cũng nghe `popstate`; ô đang focus chỉ bị `disabled` khi rời ô; thanh giá chạy thang 0–100; Enter ở ô giá thì lọc, bảng vẫn mở; không JS thì nút đáy ghi "Show results"; giữ chiều cao lưới cũ tới khi đóng bảng.
- **2026-12-23, người dùng:** thanh công cụ có **2 chế độ hiển thị lưới**, không làm 3 như video. Đặt sau nút sắp xếp như video, từ 48em; cỡ đang chọn không đổi khi lọc, sắp xếp, Back trong trang.
- **2026-12-23, người dùng: "Ok chốt A"** → Large = **2 cột**, Small = **số cột merchant đặt** (`columns_desktop` = N, mặc định 4); N = 2 thì Small = 4. Trang mở ở đúng N cột (N = 2: Large, còn lại: Small). Không setting mới; lưới trên điện thoại không đổi, nút cỡ vẫn ẩn. Loại B, giữ N và N + 1 (4 và 5 cột gần như không khác). Cái mất đã nhận: chế độ 2 cột tải ảnh lớn hơn khi khách chọn; thêm ít JS đổi `sizes` để ảnh không mờ; JS hỏng thì lưới vẫn đổi cột, ảnh có thể hơi mờ.
- **2026-12-23, người dùng đổi (thay số cột ở dòng trên):** desktop là **3 và 4 cột**, không phải 2 và 4; điện thoại vẫn ẩn nút. Luật: hai cỡ là 3 và N; N = 3 thì 3 và 4. Large = số cột ít hơn, Small = số cột nhiều hơn; trang mở ở N. Biểu tượng theo số cột: `grid-2`, `grid-3`, `grid-4` (5 cột dùng `grid-4`). Phần còn lại của dòng trên giữ nguyên.
- **2026-12-23, người dùng: "ok"** → trần CSS thêm là **4,5 KB min** (đo lần đầu +4358 B min, +988 B gzip; ước tính 1,8 KB của lead sai), giữ thanh kéo giá. Loại: bỏ thanh kéo, chỉ giữ hai ô số. Điều kiện: đo trước và sau, trang collection chậm đi rõ thì báo người dùng trước khi merge.

## 1. AC của block
| Mã | Tiêu chuẩn |
|-|-|
| N1 | Tick một lựa chọn trong bảng: lưới, số sản phẩm, count từng lựa chọn, thẻ đang chọn và URL đổi đúng như khi mở thẳng URL đó; 0 request tài liệu; bảng vẫn mở |
| N2 | Sắp xếp từ menu thả: menu đóng, lưới đúng thứ tự, dấu tick và chữ trên nút đổi, lọc đang chọn giữ nguyên; đổi lọc thì giữ sắp xếp |
| N3 | Giá: kéo từng đầu thanh hoặc gõ số đều lọc; hai đầu không vượt nhau; thanh và ô số luôn khớp. Kéo gửi 1 request khi thả |
| N4 | Gỡ một thẻ, "Clear all", Back và Forward: lưới, bảng, URL khớp nhau |
| N5 | Tick 3 lựa chọn liên tiếp khi mạng chậm: kết quả cuối đúng cả 3, không có kết quả cũ đè lên |
| N6 | Đường lui: module bị chặn, hoặc fetch lỗi → lọc và sắp xếp vẫn chạy bằng tải trang; module chưa nạp xong thì thao tác đầu không mất. Asset khác tên miền (editor) vẫn chạy |
| A1 | Sau mỗi lần cập nhật: node ô vừa tick vẫn là node cũ và còn focus, vị trí cuộn của bảng và nhóm đang mở/đóng giữ nguyên |
| A2 | Vùng live đọc số kết quả ở nơi trình đọc màn hình thấy: trong bảng khi bảng mở, ngoài trang khi sắp xếp. axe 0; toàn bộ dùng được bằng bàn phím; đóng bảng, menu thì focus về nút mở; 320 px không cuộn ngang |
| P1 | Lúc tải collection: tối đa +1 request JS nhỏ (`defer`), 0 `import()` trước khi khách chạm. Lighthouse Perf ≥ 91, A11y 100; LCP không tăng quá nhiễu đo; CLS ≤ 0,1 kể cả khi đổi kết quả |
| R1 | theme check 0 error, validate_theme sạch, 0 P0/P1; `overlay-dialog`, `localization-form` ở nơi khác 0 đổi; không setting mới, không đổi setting id |

## 2. File
| File | Việc |
|-|-|
| `sections/main-collection.liquid` | gốc thành `<collection-facets>`; thanh công cụ theo video; bảng `drawer-start`; vùng thay kết quả; vùng live |
| `snippets/facet-filters.liquid` | bỏ `select` sắp xếp (giữ `sort_by` bằng input ẩn), thẻ đang chọn, thanh giá |
| `snippets/facet-sort.liquid` (mới) | danh sách link sắp xếp, tên theo §5.1 (`sn-facet-sort`) |
| `snippets/overlay-dialog.liquid` | thêm biến thể `dropdown` (chỉ thêm luật, không đổi luật cũ) |
| `assets/collection-facets.js` (mới) | loader: nghe ý định, giữ và phát lại thao tác đầu, `import()` module |
| `assets/collection-facets-update.js` (mới, nạp lười) | lấy HTML, thay vùng, URL, focus, vùng live |
| `locales/en.default.json`, `en.default.schema.json` | chuỗi mới, sửa `info` nếu nhãn cũ sai nghĩa |

`facet-filters` và `main-collection` là file cũ: giữ kiểu tên cũ (§5.1 Hiệu lực). File mới theo tên mới.

## 3. Giao diện
- **Thanh công cụ:** nút Filter (icon, số đang chọn) · nút sắp xếp (tên kiểu hiện tại, mũi tên) · cỡ lưới (từ 48em, như cũ) · số sản phẩm bên phải. Mobile: Filter trái, sắp xếp phải.
- **Bảng lọc:** đầu bảng "2 selected", "Clear all", các thẻ gỡ; rồi các nhóm; đáy là nút "Show N products" dính.
- **Menu sắp xếp:** `overlay-dialog` biến thể `dropdown`, neo dưới nút như ô chọn quốc gia (`localization-form`): từ trình duyệt có anchor positioning, còn lại là bảng trượt. Mục đang chọn có dấu tick và `aria-current="true"`.
- **Đang tải:** `aria-busy="true"` trên vùng kết quả, thanh chạy 2 px bằng CSS ở mép trên (không làm mờ, xem Biên bản 12-24). Tôn trọng reduced-motion.

## 4. Hợp đồng DOM và JS
- Gốc `<collection-facets data-section-id data-update-src>`. JS chọn bằng `data-*`: `data-facets-form`, `data-facets-results` (lưới, phân trang, rỗng), `data-facets-count`, `data-facets-active`, `data-facets-status`, `data-facets-sort`, `data-facets-apply`, `data-filter`.
- Bổ sung sau Task 01 (đã in trong markup): `data-facets-status="page|drawer"`; `data-facets-selected` (số trên nút Filter), `data-facets-sort-label`, `data-facets-sort-input` (`sort_by` ẩn), `data-facets-apply-label`, `data-facets-price-hint`; `data-facets-range` (kèm `data-highest-price`, `data-currency`), `data-facets-thumb="min|max"`; `data-columns` trên radio cỡ lưới, `data-sizes-large`, `data-sizes-small` trên vùng kết quả. Biến CSS do JS ghi: `--stf-facet-filters-from`, `--stf-facet-filters-to`.
- Bổ sung sau Task 03a: `data-facets-chip` trên link gỡ từng thẻ, `data-facets-clear` trên mọi link "Clear all". Giao diện loader ↔ module: phần tử giữ `renderedUrl`, `targetUrl`, đọc `dataset.updateSrc`; module trả `commit(sort, keep)` (`keep`: ô giá đang gõ dở, giữ giá trị cũ trên URL), `restore()`, `sizes()`; module còn đọc `isPriceDirty`, `isLeaving` (khách đang rời trang: không đường lui nào được điều hướng) và gọi `syncPrice()` của phần tử (ghi thêm 12-24).
- **Sắp xếp là link** `<a href>` do Liquid dựng từ lọc đang bật (`param_name`, `value`, min, max) + `sort_by` + `view`: chạy không cần JS, không trùng tham số.
- **Lấy kết quả:** URL trang + `section_id`; `DOMParser`; HTML luôn từ máy chủ. Request mới hủy request cũ. Lỗi mạng hoặc HTML thiếu vùng → chuyển trang tới URL đó.
- **Bảng lọc cập nhật TẠI CHỖ:** ghép theo `name` + `value`, chỉ đổi `disabled`, count, giới hạn giá; không thay node ô đang focus. Nhóm mới hoặc mất thì thêm, bớt.
- **URL:** `pushState` mỗi lần đổi, bỏ `page` và `section_id`; `popstate` thì lấy lại và đồng bộ ô tick.
- **Nút Show:** module sẵn thì đóng bảng, cuộn tới đầu lưới nếu lưới đã trôi lên trên; chưa sẵn thì gửi form.
- **Cỡ lưới:** số cột đổi bằng CSS `:has()` như hiện nay, chạy không cần JS. Liquid in sẵn hai chuỗi `sizes` ở `data-*` của vùng kết quả; module gán chuỗi đúng cỡ cho ảnh thẻ khi khách đổi cỡ và sau mỗi lần thay lưới. Trình duyệt khôi phục radio khi Back về trang: loader thấy cỡ khác mặc định thì nạp module.
- `import(new URL(src, location.href))` (J1). Dọn bằng `AbortController`. Không sự kiện mới, không sửa JS khác.
- Lưới thay mới phải có `product-card.js`: mở thẳng URL 0 kết quả rồi bỏ lọc thì script chưa có trong trang, script chèn bằng HTML không tự chạy.

## 5. Thanh giá
Hai `<input type="range">` chồng nhau, KHÔNG có `name` (ô số mới gửi), mỗi cái có nhãn và `aria-valuetext` là giá đã định dạng. Ẩn khi custom element chưa định nghĩa. Phần tô giữa hai đầu bằng biến CSS do JS ghi. Ô số là cách thay thế cho kéo (WCAG 2.5.7).

## 6. Setting
Không thêm. Dùng lại `show_filters`, `show_sort`, `show_filter_count`, `show_filter_group_name`, `filters_open_default`, `filter_swatch_size`.

## 6b. Module và trách nhiệm
Section: dữ liệu và bố cục. `facet-filters`: form lọc, dùng lại được cho tìm kiếm (F09). `facet-sort`: danh sách sắp xếp. `overlay-dialog`: khung nổi. Loader: thời điểm nạp. Module: đồng bộ kết quả. Tách theo thời điểm nạp, +1 request nhỏ chỉ ở collection.
`localization-form` có luật menu thả riêng, trùng với biến thể mới: chuyển sang dùng chung ở đợt refactor (backlog), không sửa lần này.
- 2026-12-24, lead: thanh giá Ở LẠI loader, không tách `facet-price.js`. Được: thanh giá hiện ngay khi mở bảng, 0 request thêm. Mất: loader mang thêm khoảng 1 KB gzip (cả file khoảng 3,9 KB, vượt số ghi nhận ở mục 7) và lệch §0.5 luật 1. Xét lại ở đợt refactor hoặc khi T06-P1 trượt vì loader.
- 2026-12-24, lead (quyền tự chủ 24-12), Task.04: khi chờ KHÔNG làm mờ, thay bằng thanh chạy. Được: mọi chữ giữ tương phản (chữ phụ scheme 3 chỉ 4,63:1, thẻ vẫn bấm được khi chờ). Mất: khách đang ở cuối lưới không thấy thanh.

## 7. Ngân sách (chốt sau lần đo đầu)
CSS +4,5 KB min (chốt 12-23); loader ≤ ~0,6 KB gzip, module ≤ ~3 KB gzip (ghi nhận, không phải trần); DOM section tăng ≤ 120 node.

## 8. T0: thử trước khi xây
(1) `section_id` kèm `filter.*`, `sort_by`, `view` trả đúng lưới và `filters` như trang đầy đủ. (2) Thứ tự và số lựa chọn trong `filter.values` có đổi khi lọc không. (3) `sort_options` của collection trả những kiểu nào, `most-relevant` có tác dụng không.

## 9. Kiểm thử
`/collections/all` (có lọc availability, size, color, price), collection 0 sản phẩm, collection không lọc, `?view=qa-main-collection`. 1440, 768, 375, 320. Chromium, WebKit; Firefox là nợ. Mốc trước khi sửa: Lighthouse collection, byte, CLS, axe.
Bài học: J1, J2, J5, A1, C5, K1–K3, H2; thêm theo `lessons-check.cjs for`.

## 10. Ngoài phạm vi
Lọc ở trang tìm kiếm (F09), cỡ lưới thứ ba, thanh lọc cố định bên cạnh, cuộn vô hạn, phân trang không tải lại.
