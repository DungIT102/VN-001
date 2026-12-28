# settings_schema.json — lý do, giải pháp, ưu nhược điểm (phần setting màu header / thanh thông báo)

File: `config/settings_schema.json`
Liên quan: [settings-data-json.md](settings-data-json.md) · [site-header-liquid.md](site-header-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [header-group-json.md](header-group-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

**Tài liệu CHƯA phủ toàn file.** Đây là file khai báo Theme settings (vùng nền tảng của chủ dự án, CLAUDE.md mục 4), viết tay. Tài liệu này chỉ ghi hai setting màu thêm ở FIX-SCHEME. Giá trị người dùng lưu nằm ở `config/settings_data.json`.

## 0. Trước khi sửa tay
- Nguồn sự thật: chính file; bảng `docs/design-system/theme-settings.csv` là của chủ dự án.
- **Chủ dự án cần thêm 2 dòng vào `theme-settings.csv`** (`header_color_scheme`, `announcement_color_scheme`); agent không sửa CSV (Biên bản FIX-SCHEME, `docs/plans/site-header.md`).
- Đổi `id` của hai setting này: Liquid đọc `settings.<id>` thiếu id không báo lỗi, chỉ ra rỗng (section mất class `color-<id>`).

## 1. Hai setting mới (nhóm Colors, ngay sau `color_schemes`)
| Setting · id | Kiểu | Mặc định | Nơi đọc (Grep) | Hiệu lực |
|---|---|---|---|---|
| `header_color_scheme` | `color_scheme` | **`scheme-1`** | `sections/site-header.liquid` (`settings.header_color_scheme.id`) | Ngay |
| `announcement_color_scheme` | `color_scheme` | **`scheme-3`** | `sections/announcement-bar.liquid` | Ngay |
| `countdown_color_scheme` (PRD-05c, 2026-12-01) | `color_scheme` | **`scheme-2`** (`settings_data.json`) | `sections/countdown-timer.liquid` (`settings.countdown_color_scheme.id`) | Ngay |
| `slideshow_color_scheme` (PRD-11, 2026-12-05; đặt ngay sau `countdown_color_scheme`) | `color_scheme` | **`scheme-2`** (cả schema `default` và `settings_data.json`) | `snippets/slide-frame.liquid` (`settings.slideshow_color_scheme.id` → class `color-<id>` trên mỗi slide); do `_slide-image`, `_slide-video` gọi. Chữ trắng như thiết kế; scheme-1 (chữ đen) trên lớp phủ tối trượt tương phản (Biên bản 2026-12-04). Thay `color_scheme` theo slide của `_slide` cũ (đã bỏ) | Ngay |
| `footer_color_scheme` (PRD-12a, 2026-12-06; đặt ngay sau `slideshow_color_scheme`) | `color_scheme` | **`scheme-2`** (cả schema `default` và `settings_data.json`) | `sections/trust-icons.liquid` (`settings.footer_color_scheme.id` → class `color-<id>`); dùng chung với `site-footer` (PRD-12b). Nền scheme-2 `#111111` thay `#1c1c1c` của ảnh (Câu hỏi mở của designer). Xem [trust-icons-liquid.md](trust-icons-liquid.md) | Ngay |
| `countdown_timezone` (nhóm riêng, có sẵn) | `select` `shop`/`local` | **`local`** | `sections/countdown-timer.liquid` + `assets/countdown-timer.js`; trước PRD-05c: Chưa nối | Ngay (PRD-05c nối; mốc "shop" dùng múi giờ store, Biên bản plan §0) |
Nhãn: khóa `settings.header_color_scheme`, `settings.announcement_color_scheme`, `settings.countdown_color_scheme`, `settings.slideshow_color_scheme`, `settings.footer_color_scheme` ([en-default-schema-json.md](en-default-schema-json.md)).

## 2. Vì sao là Theme setting, không phải setting của section
**Vấn đề.** Mỗi section "khung" (header, thanh thông báo) có `color_scheme` riêng thì merchant phải sửa từng nơi và `header-group.json` mang giá trị màu. **Giải pháp (người dùng "ok theo A", 2026-11-30, đổi hướng sau chốt).** Đặt `header_color_scheme` và `announcement_color_scheme` ở Theme settings cùng nhóm/kiểu với `drawer_color_scheme`; gỡ `color_scheme` khỏi hai section. Quy tắc áp cho header, thanh thông báo và mọi section khung về sau (footer, drawer…); section nội dung (slideshow, newsletter…) vẫn có `color_scheme` riêng.
**Ưu.** Một nơi đổi màu cho toàn khung; group JSON gọn. **Nhược.** Mọi instance của cùng một section dùng chung scheme (ví dụ nhiều thanh thông báo); dữ liệu `color_scheme` cũ trong theme đã có merchant bị bỏ (chưa xác minh). **Cách khác.** Giữ `color_scheme` ở section: bị loại theo Biên bản, lý do chi tiết ngoài Biên bản chưa ghi nhận.

## 3b. Thẻ sản phẩm (PRD-08, 2026-12-09)
Quyền sửa config CHỈ PRD-08 (Biên bản). Thêm vào nhóm `product_cards`: checkbox `card_secondary_image_hover` (true), checkbox `card_show_vendor` (false), range `card_title_max_lines` (0–3, bước 1, 0 = không giới hạn, đủ 4 bước), checkbox `card_show_rating` (true, `info` "chỉ khi có đánh giá"), và option `image_top_right` cho select `card_swatch_position` (default schema vẫn `top`). Lý do mỗi setting "không có sẵn": xem bảng §4 của `docs/plans/product-card.md`. Trạng thái hiệu lực: cả 4 **Ngay** (đọc trực tiếp ở `snippets/product-card.liquid`); bảng đầy đủ ở [product-card-liquid.md](product-card-liquid.md) mục 4. Khóa dịch: [en-default-schema-json.md](en-default-schema-json.md) mục 1h. ~~`card_image_hover_zones`~~ (nối ở PRD-08c, gỡ ở PRD-08d: xem mục 3d), `card_quick_add_icon`, `card_quick_view_icon` **Ngay** từ FIX-31 (2026-12-18, `snippets/product-card.liquid`; xem [product-card-liquid.md](product-card-liquid.md)). Checkbox `card_secondary_image_hover` ở đoạn trên cũng đã GỠ ở PRD-08d (mục 3d).

## 3c. Xóa `card_quick_view_action` (PRD-14, 2026-12-11)
- **Vấn đề:** setting select `card_quick_view_action` (`drawer` mặc định / `modal`) buộc quick view hỗ trợ hai dạng; thiết kế chỉ có modal.
- **Giải pháp:** người dùng yêu cầu quick view LUÔN là modal và cho phép sửa đúng phần này của vùng nền tảng (Biên bản `docs/plans/quick-view.md`, 2026-12-11). Xóa setting khỏi nhóm `product_cards` và 3 khóa schema: `settings.quick_view_action`, `options.open_quick_view_drawer`, `options.open_modal` ([en-default-schema-json.md](en-default-schema-json.md) mục 1k).
- **Còn lại trong nhóm:** `card_quick_view_show` (**Ngay**: `sections/main-collection.liquid` đọc), `card_quick_view_color_scheme` (**Ngay**: truyền vào vỏ), `card_quick_view_icon` (**Ngay** từ FIX-31: `snippets/product-card.liquid` đọc).
- **Ưu:** bỏ nhánh drawer ở `quick-view-dialog` và `main-collection`; bớt một lựa chọn khó hiểu cho merchant (CLAUDE §0.2).
- **Nhược:** `config/settings_data.json` trong repo không chứa khóa `card_quick_view_*` nào (Grep 2026-12-11), nên không có dữ liệu repo bị mồ côi; store đã lưu giá trị trong editor thì chưa kiểm. **Bảng nguồn `docs/design-system/theme-settings.csv` (dòng 126, "Quick view action") vẫn còn setting này** và thuộc chủ dự án: cần chủ dự án cập nhật (FR-QV-1 đã ghi "THAY THẾ").
- **Cách khác:** giữ setting và hỗ trợ cả drawer, đề xuất mặc định `modal` (FR-QV-1 ban đầu): Biên bản 12-11 thay bằng quyết định bỏ hẳn; lý do ngoài yêu cầu người dùng chưa ghi.

## 3d. Gộp hai checkbox ảnh hover thành select `card_image_hover` (PRD-08d, 2026-12-18)
Quyền sửa: người dùng cho phép agent sửa `config/settings_schema.json` CHỈ cho việc này (Biên bản `docs/plans/product-card-refine.md` §0).

**Tên cũ → mới. Code viết tay theo tên cũ KHÔNG báo lỗi, chỉ ra sai kết quả (Liquid đọc id thiếu ra rỗng/false):**
| Cũ | Mới |
|---|---|
| checkbox `card_secondary_image_hover` (default `true`) | select `card_image_hover` = `second_image` |
| checkbox `card_image_hover_zones` (default `true` trong schema) | select `card_image_hover` = `zones` |
| (cả hai tắt) | `card_image_hover` = `none` |

- **Vấn đề:** hai checkbox cho bật cả hai; zones thắng bằng code nên checkbox kia vô tác dụng.
- **Giải pháp:** một `select` `card_image_hover`, đặt cùng vị trí trong nhóm Images (ngay sau `card_image_ratio`), `label` `t:settings.image_on_hover`, `info` `t:info.image_on_hover`, 3 option (`none`, `second_image`, `zones`; nhãn `t:options.none`, `t:options.second_image`, `t:options.hover_zones`), **default `second_image`** (khớp hành vi đang chạy: secondary bật, zones tắt).
- **Hiệu lực:** **Ngay** (Grep: `snippets/product-card.liquid` đọc `settings.card_image_hover`; Grep id cũ trong `snippets/ sections/ blocks/ assets/ layout/ templates/` ra 0).
- **Ưu:** không có tổ hợp vô nghĩa; một setting thay hai.
- **Nhược:** **đổi id**: giá trị đã lưu của hai id cũ không chuyển. `config/settings_data.json` KHÔNG được sửa (có thay đổi editor chưa commit của người dùng), nên còn 2 khóa mồ côi (`card_secondary_image_hover: true`, `card_image_hover_zones: false`, Grep hiện tại). Giá trị khớp default mới, nên cửa hàng không đổi hành vi. Editor có bỏ khóa mồ côi khi lưu hay không: chưa kiểm chứng. `docs/design-system/theme-settings.csv` còn ghi hai checkbox: đã ghi `docs/foundation-requests.md` cho chủ dự án sửa CSV.
- **Cách khác:** giữ hai checkbox và loại trừ bằng code: loại (còn tổ hợp bật cả hai).
- Khóa dịch: [en-default-schema-json.md](en-default-schema-json.md) mục 1h. Nơi đọc: [product-card-liquid.md](product-card-liquid.md) mục 1.8, 4.

## 3. Tự kiểm tra
0. (PRD-14) Grep `card_quick_view_action` trong `config/` và `locales/`: 0 kết quả; Grep `card_quick_view` trong `config/settings_schema.json`: đúng 3 id (`_show`, `_color_scheme`, `_icon`). Editor: nhóm Product cards không còn "Quick view action".
0b. (PRD-08d) Grep `card_image_hover` trong `config/settings_schema.json`: 1 id, `type` select, 3 option, `default` `second_image`; Grep `card_secondary_image_hover\|card_image_hover_zones` trong `config/settings_schema.json`, `snippets/`, `sections/`, `blocks/`, `assets/`: 0 kết quả (còn trong `settings_data.json`, mồ côi). Editor: nhóm Product cards hiện "Image on hover" với None / Second image / Hover zones và dòng `info`; không khóa thô.
1. Grep `header_color_scheme` và `announcement_color_scheme` trong `config/settings_schema.json`: mỗi id 1 lần; trong `settings_data.json`: `scheme-1` và `scheme-3`.
2. Trang chủ: `<site-header>` có class `color-scheme-1`, `.announcement-bar` có `color-scheme-3` (nền computed `rgb(120, 92, 67)`).
3. Editor: nhóm Colors có hai picker, đổi header sang `scheme-2` thì header đổi, thanh không đổi (CHƯA kiểm editor thật).
4. `shopify theme check --path .`: 0 error (`ValidSchemaTranslations` cho hai nhãn).

## 3e. FIX-33 (2026-12-18): `info` cho `page_width`

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (mục 4 F2, dòng "có"). Quyền sửa: đúng 1 dòng `"info": "t:info.page_width"`. Mục THÊM, không đổi số mục cũ.

**Vấn đề:** nhãn `page_width` gợi ý độ rộng cả trang nhưng chỉ áp ở trang sản phẩm, danh sách collection, thanh thông báo (Biên bản mục 4).

**Giải pháp (phương án B):** sửa chữ `info` cho đúng phạm vi; không đổi hành vi. Giá trị: [en-default-schema-json.md](en-default-schema-json.md) mục 1o.

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| A: khung chung toàn trang | Setting đúng nghĩa nhãn | Chạm layout mọi trang, cần kế hoạch riêng | Hoãn: block riêng sau |
| B: sửa `info` (chọn) | 1 dòng, không đổi hành vi | Merchant vẫn không có độ rộng toàn trang | Có |

Trạng thái hiệu lực `page_width`: **Ngay** ở các nơi trên (theo báo cáo; chưa Grep lại toàn bộ trong lượt này).

Cập nhật tài liệu này khi: đổi id/mặc định hai setting, đổi giá trị của `card_image_hover`, thêm setting màu khung khác (footer…), hoặc chủ dự án đã thêm dòng vào `theme-settings.csv`.


## 3f. PRD-20a (2026-12-23): nhóm Cart

Mục THÊM. Một setting mới, còn lại là nối setting có sẵn.

| Setting · id | Kiểu | Mặc định | Nơi đọc (Grep) | Hiệu lực |
|---|---|---|---|---|
| `cart_free_shipping_product_international` (MỚI) | `product` | trống | `snippets/cart-free-shipping.liquid` | **Ngay** |
| `cart_free_shipping_product` | `product` | trống | như trên | **Ngay** |
| `cart_free_shipping_show` | có sẵn | xem schema | như trên | **Ngay** |
| `cart_empty_collections`, `cart_empty_products` | có sẵn | trống | `sections/main-cart.liquid` | **Ngay** |
| `cart_accelerated_checkout` | có sẵn | xem schema | `blocks/_cart-checkout-button.liquid` | **Ngay** (cần store có cổng ví) |

**Vì sao thêm ô quốc tế:** thanh một ngưỡng sai với khách quốc tế khi hai mức ship khác nhau; người dùng chốt cách A và cho phép sửa đúng ô này (Biên bản `docs/plans/cart-essentials.md`). Cách dùng cho chủ cửa hàng: [cart-free-shipping-liquid.md](cart-free-shipping-liquid.md) mục 1.

**Chủ dự án:** đối chiếu `docs/design-system/theme-settings.csv` và thêm dòng cho `cart_free_shipping_product_international` nếu chưa có (agent không sửa CSV).

**PRD-20b (2026-12-23), schema không đổi, hai setting nhóm Cart đổi trạng thái:**
| id | Mặc định | Nơi đọc | Hiệu lực |
|---|---|---|---|
| `cart_action_after_add` | `drawer` | `cart-drawer` | **Ngay** |
| `cart_action_custom_link` | trống | `cart-drawer` | **Ngay** |

`theme-settings.csv` còn ghi "Chưa nối" cho các dòng này; chủ dự án cập nhật. `cart_shipping_calculator` vẫn **Chưa nối** (ước tính vận chuyển chờ người dùng quyết, `docs/tasks/cart-tools-c.md` mục 7).

**PRD-20c (2026-12-24), schema ĐỔI** (nhóm Videos ở mục 3g bên dưới)**:** đã gỡ checkbox `cart_discounts` (mặc định cũ: bật) vì ô nhập mã giảm giá bị Theme Store cấm; người dùng cho phép sửa vùng nền tảng riêng cho việc này (`docs/plans/remove-cart-discount.md`). Giá trị đã lưu trong `settings_data.json` không bị sửa và không còn file theme nào đọc. `cart_note` giữ nguyên id và mặc định (bật); nay quyết nút và bảng ghi chú ở ngăn giỏ, block `_cart-note` ở `/cart`: **Ngay**.

## 3g. `home-feedback-4` (PRD-37, 2026-12-28): nhóm Videos, `video_sound`

Mục THÊM. Người dùng cho phép sửa `config/settings_schema.json` đúng cho việc này (FR-HF4-1, task `docs/tasks/home-feedback-4.md` Task.04). Nhóm "Videos" (`t:names.videos`) nằm sau "Animations", trước "Overlays".

| Setting · id | Kiểu | Mặc định | Nhãn, `info` | Hiệu lực |
|---|---|---|---|---|
| `video_sound` | `checkbox` | **`false`** (tắt) | `t:settings.play_videos_with_sound` ("Play videos with sound"), `t:info.play_videos_with_sound` | **Ngay** |

**Vấn đề.** Người dùng muốn mọi video bắt đầu tắt tiếng, và bật hay tắt nằm trong setting.

**Nơi đọc (Grep `video_sound`):** `sections/video.liquid`, `snippets/product-media-video.liquid`, `blocks/_product-videos.liquid`. `assets/product-videos.js` đọc gián tiếp qua thuộc tính `muted` mà block in.

**Bốn nơi chịu tác dụng** (tắt: bắt đầu tắt tiếng; bật: không tắt tiếng):
| Nơi | Cách | Đã kiểm |
|---|---|---|
| Section Video, chế độ `click` | có hay không `muted` trên `<video>` | tắt và bật: `video-sound.cjs` FAIL=0 |
| Video sản phẩm tải lên (trang sản phẩm, xem nhanh) | `muted:` của `video_tag` | tắt và bật: FAIL=0 |
| Video ngoài: YouTube `mute`, Vimeo `muted` | `external_video_url` | YouTube thật: cả hai FAIL=0. **Vimeo CHƯA KIỂM** |
| Hộp thoại video sản phẩm ("See it in action") | `muted:` trong `<template>`, JS chép theo | tắt: `prd19d-action.cjs dialog` FAIL=0. **Bật CHƯA KIỂM** |

**Nơi luôn tắt tiếng, không theo setting:** section Video chế độ `auto`, video nền slideshow (`_slide-video`), video trong cửa sổ bộ đồ, video rê chuột trên lưới bộ đồ. **Lý do:** các video này tự chạy, khách không bấm để phát (câu `info` và Task.04 T04-N3).

**Phương án (người dùng "Chọn A", 2026-12-28):**
| Lựa chọn | Được | Mất | Hợp dự án? |
|---|---|---|---|
| **A. Một checkbox ở Theme settings (chọn)** | một nơi cho cả bốn chỗ | không bật riêng từng video | Có |
| B. Checkbox riêng ở section Video | bật riêng cho từng section Video | video sản phẩm không theo checkbox đó | Không chọn |

Cái được và mất của B suy từ phạm vi của một setting cấp section; lý do người dùng chọn A chưa được ghi.

**Tự kiểm:**
1. Grep `video_sound` trong `config/settings_schema.json`: 1 lần, `default` `false`.
2. Editor: nhóm Videos có checkbox "Play videos with sound" và `info`, không khóa thô (CHƯA kiểm editor thật).
3. `QA_BASE=<theme dev> node tools/qa/video-sound.cjs off` rồi `on`: `FAIL=0`. Script không tự bật setting: trước bản `on` bạn đổi tạm `default` thành `true` trong schema, chạy xong trả lại `false` và xem lại `git diff`.

**Chủ dự án:** đối chiếu `docs/design-system/theme-settings.csv` và thêm dòng cho `video_sound` (agent không sửa CSV).
