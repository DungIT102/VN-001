# site-footer.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/site-footer.liquid`
Liên quan: [newsletter-form-liquid.md](newsletter-form-liquid.md) · [social-icons-liquid.md](social-icons-liquid.md) · [footer-accordion-js.md](footer-accordion-js.md) · [localization-form-liquid.md](localization-form-liquid.md) · [newsletter-popup-liquid.md](newsletter-popup-liquid.md) · [footer-group-json.md](footer-group-json.md) · [trust-icons-liquid.md](trust-icons-liquid.md) · [theme-liquid.md](theme-liquid.md) · [base-css.md](base-css.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · spec `docs/specs/site-footer.md` · kế hoạch `docs/plans/site-footer.md` · task `docs/tasks/site-footer.md` · báo cáo `docs/reports/site-footer-t0*-pr.md`, `docs/reports/site-footer-t06/summary.md`, `docs/reports/site-footer-t07/`

Section "Site footer" (PRD-12b): chân trang gồm hàng trên (tối đa 4 block: Newsletter, Links, Text) và hàng dưới (chọn quốc gia/ngôn ngữ, mạng xã hội, bản quyền, logo thanh toán). Viết tay. Nó nằm trong section group `footer` (`sections/footer-group.json`, sau `trust-icons`), group này được `layout/theme.liquid` bọc trong thẻ `<footer>`. Ba snippet/asset đi kèm: form email, icon mạng xã hội, bộ chọn quốc gia; một JS nhỏ cho accordion. Người đọc: khách (trình duyệt, trình đọc màn hình) và merchant (editor).

```
layout/theme.liquid ─ <footer> ─▶ sections/footer-group.json ─▶ sections/trust-icons.liquid
                                                            └─▶ sections/site-footer.liquid
config: footer_color_scheme ───────────────────────────────────────┤  (class color-<id>)
config: social_*_link ──▶ snippets/social-icons.liquid ◀───────────┤
shop.enabled_payment_types ──▶ payment_type_svg_tag ◀──────────────┤
block newsletter ──▶ snippets/newsletter-form.liquid (variant inline) ◀─ dùng chung với sections/newsletter-popup.liquid
bottom ──▶ snippets/localization-form.liquid (part toggle + dialog, location footer)
block links (collapse) ──▶ <footer-accordion> ──▶ assets/footer-accordion.js (defer, có điều kiện)
```

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, 3 block khai LOCAL trong section (`newsletter` giới hạn 1, `links`, `text`), `max_blocks: 4`. Không phải theme block |
| Nơi dùng | `sections/footer-group.json` (khóa `site-footer`, `order`: `trust-icons`, `site-footer`). `enabled_on`: `templates: ["*"]`, `groups: ["footer"]` |
| Mã PRD | PRD-12b |
| JS | `assets/footer-accordion.js`: 679 B min / 385 B gzip; `<script defer>` chỉ in khi có block Links bật thu gọn (`sf_has_accordion`) |
| CSS | 2686 B min (đo 2026-12-16, sau khi PRD-18 chuyển CSS logo sang `snippets/payment-icons` 146 B; trước đó 2788 B) trong `{% stylesheet %}` (trần 2,8 KB = 2867 B, 1 KB = 1024 B) |
| Ngân sách khác | DOM ≤ 120 (đo 55 ở T01b, chưa tính dialog localization và nội dung SVG) · CLS 0 · 0 ứng viên LCP là ảnh · Liquid trung vị ~5,2 ms (xem mục 7) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này, rồi Biên bản chốt `docs/plans/site-footer.md` mục 0.
- **`sections/footer-group.json` có thể bị editor ghi đè** khi merchant sửa nội dung footer ([footer-group-json.md](footer-group-json.md) mục 0). Nội dung 3 block của group và `presets` trong schema phải khớp nhau. Giữ bản git làm bản đối chiếu.
- **Đổi `id` của block (`newsletter`, `links`, `text`) hoặc của setting (`heading`, `menu`, `title`, `content`…) làm mất dữ liệu merchant đã nhập, không báo lỗi.**
- Hợp đồng ba nơi giữa Liquid, CSS và JS: tên thẻ `footer-accordion`, class `site-footer__details`/`site-footer__summary`, thuộc tính `open` (xem [footer-accordion-js.md](footer-accordion-js.md)). Đổi một nơi, sửa cả ba.
- Hợp đồng với snippet: class `.localization-form__trigger--footer` (do `localization-form` in ra) được CSS của section này đặt `grid-area` (mục 4). Đổi tên class ở snippet thì hàng dưới ≥ 48em mất bố cục, không báo lỗi.

## 1. Vì sao chọn đơn vị kiến trúc này

### 1.1 Section với 3 block local, form dùng chung (phương án A)
**Vấn đề.** Footer cần form email giống popup, bộ chọn quốc gia giống header, và merchant phải sắp xếp được cột. Cần chọn đơn vị: section hay theme block, một form hay hai bản.
**Giải pháp** (Biên bản 2026-12-06, người dùng: "Chốt phương án A với 3 mặc định"). `sections/site-footer.liquid` với 3 local block như `trust-icons`; hàng dưới nằm trong section. Form tách thành `snippets/newsletter-form.liquid` dùng chung với popup; chọn quốc gia dùng lại `snippets/localization-form.liquid` với `location: 'footer'`; logo thanh toán dùng `payment_type_svg_tag` (từ PRD-18 qua `snippets/payment-icons`, xem mục 4); thêm `snippets/social-icons.liquid`.
**Ưu điểm.** Một form duy nhất, ít file (Biên bản). `max_blocks` hợp lệ ở section, còn theme block thì không (CLAUDE.md §13).
**Nhược điểm.** Sửa `newsletter-popup` đã merge nên phải kiểm hồi quy popup (Biên bản "MẤT (chấp nhận)"). Block khai local nên không dùng lại được ở section khác.
**Cách khác đã cân nhắc** (chép từ Biên bản):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: section + 3 block local + snippet form dùng chung** (chọn) | Một form duy nhất, ít file | Sửa popup đã merge, phải kiểm hồi quy | Có (người dùng chốt) |
| B: ba theme block trong `blocks/` | — (Biên bản chỉ ghi lý do loại) | Thêm file và schema, chưa nơi nào dùng lại | Đã loại |
| C: chép form inline vào footer | — | Hai bản form và CSS sẽ lệch nhau | Đã loại |

### 1.2 Hai form `customer` trên một trang
**Vấn đề.** `form.posted_successfully?` là trạng thái của CẢ TRANG: đo thật, `?customer_posted=true` làm cả footer lẫn popup hiện thành công (Biên bản 2026-12-06). Gửi ở footer có thể làm popup bật nhầm.
**Giải pháp đã chốt** ("ok. Chốt cách 1", 2026-12-06): action form có `#<form id>`; `assets/newsletter-popup.js` bỏ qua `data-posted` khi `location.hash` khác `#NewsletterPopup-Form` (+~80 B). Footer (variant `inline`) không `autofocus` khi lỗi.
**Tình trạng ở code HEAD.** Footer không `autofocus` đã có (`variant == 'popup'` mới in `autofocus`, xem [newsletter-form-liquid.md](newsletter-form-liquid.md)). Phần JS popup đã có từ Task.03b (@ae1a2c3, nhánh `fix/PRD-12b-site-footer-popup-hash`): xem [newsletter-popup-js.md](newsletter-popup-js.md). Nhánh `success` functional-qa ĐẠT; nhánh lỗi còn nợ kiểm.
**Ưu điểm (khi áp).** Footer và popup không đổi trạng thái của nhau; vẫn không cần `fetch`. **Nhược điểm.** Sửa JS popup đã merge; footer vẫn hiện trạng thái khi gửi ở popup (Biên bản "MẤT chấp nhận").
**Cách khác đã cân nhắc** (Biên bản): như Dawn (popup bật nhầm), footer gửi AJAX (+1 KB JS, trường hợp không JS vẫn lẫn). Cả hai đã loại.

### 1.3 Accordion mobile: `<details>` + JS giữ `open` ở desktop
**Vấn đề.** Link footer thu gọn ở mobile nhưng phải mở sẵn ở desktop. Nếu `<details>` đóng ở desktop thì danh sách link không vào cây truy cập (task, P2 từ a11y-auditor 2026-12-06), kể cả khi CSS hiện nó.
**Giải pháp** (Biên bản 2026-12-07, người dùng "Chọn A"). Giữ `<summary>` là nút gốc: từ 48em JS đặt `details.open = true`, `summary.tabIndex = -1`, chặn click. CSS hiện danh sách (`::details-content`) và ẩn chevron từ 48em. Chi tiết JS: [footer-accordion-js.md](footer-accordion-js.md).
**Ưu điểm.** axe sạch; 0 byte CSS thêm (site-footer sát trần 2,8 KB); 0 rủi ro CLS; không mở lại markup.
**Nhược điểm.** Trình đọc màn hình duyệt bằng con trỏ ảo nghe "nút, đã mở" nhưng không thao tác được ở desktop (Biên bản "MẤT chấp nhận"); NVDA/VoiceOver kiểm ở T07 (**CHỜ NGƯỜI**).
**Cách khác đã cân nhắc** (chép từ Biên bản; cột "Hợp" theo lý do ghi trong Biên bản):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: summary là nút, `tabindex=-1` + `open` ở desktop** (chọn) | axe sạch, 0 B CSS thêm, 0 rủi ro CLS | Con trỏ ảo nghe "nút, đã mở" không thao tác được | Có (người dùng chốt) |
| B: `role="generic"` trên summary | — | Trình duyệt bỏ qua `role` trên summary hoặc axe báo `aria-roles` | Đã loại |
| C1: in sẵn `<h2>` cho desktop, CSS ẩn/hiện | Không còn "nút, đã mở" | (Biên bản chỉ nói: chuyển sang C1 nếu phiền) | Dự phòng, chưa làm |
| C2: JS thay phần tử | — | Rủi ro CLS ở `/cart` | Đã loại |
| `inert` trên summary | — | Mất `<h2>` khỏi cây truy cập | Đã loại |

### 1.4 Tiêu đề cột là `<h2>`, block rỗng bỏ cả wrapper
- `<h2>` (không phải `<h3>`): lead, cùng lý do `heading-order` như [trust-icons-liquid.md](trust-icons-liquid.md): footer đi sau mọi template, trang chỉ có `<h1>` mà theo sau là `<h3>` thì axe `heading-order` trượt.
- Block Links hoặc Text rỗng bỏ cả wrapper `.site-footer__block` (lead, T01b): 0 DOM rỗng. **Cái giá:** trong canvas editor mất vùng highlight của block rỗng.
- Hàng trên chỉ in khi có nội dung: nội dung 3 block được `capture` vào `sf_blocks`, rồi `{% if sf_blocks != blank %}` mới in `.site-footer__blocks`.

### 1.5 Màu: theo scheme, ô email đảo màu, chú thích 80%
Biên bản "Mặc định 1": nền theo `footer_color_scheme` (scheme-2 `#111`, không phải `#1c1c1c` của ảnh); ô email đảo màu scheme (nền ô = `--stf-scheme-text`, chữ = `--stf-scheme-bg`), đủ tương phản ở 4 scheme; chú thích dùng `--stf-scheme-text-secondary` (80%) vì mức 60% ở scheme-3 chỉ đạt 3,37:1. **MẤT:** chú thích sáng hơn ảnh; nền lệch ảnh (Câu hỏi mở 3).

### 1.6 Trần CSS 2,8 KB
Trần ước tính ban đầu 1,8 KB; đo đầu 2676 B / 822 gzip (chevron ~350 B, `::details-content` ~100 B, vùng chạm 24). Người dùng "ok" 2026-12-07 nâng lên 2,8 KB. Số chốt T04: **2788 B** (trần 2867 B, còn 79 B). Sau PRD-18: 2686 B, còn 181 B. **Được:** giữ chevron mobile + vùng chạm 2.5.8. **MẤT chấp nhận:** ~+0,3 KB gzip nạp mọi trang. Đã loại: icon snippet (thêm vòng markup), bỏ chevron (mất dấu hiệu mở). **Bẫy:** dư ít; thêm luật nào cũng phải báo lead trước.

## 2. Setting và tham số
Hiệu lực: **Ngay** = section hoặc snippet nó gọi đọc trực tiếp. Mặc định in đậm. Toàn bộ chuỗi `t:` nằm ở [en-default-schema-json.md](en-default-schema-json.md) mục 1f.

**Theme setting dùng lại (không thêm mới)**
| Setting · id | Chỉnh gì | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|
| `footer_color_scheme` | Màu nền/chữ/kẻ | `sf_scheme = settings.footer_color_scheme.id` → class `color-<id>` trên `.site-footer` (cùng setting với `trust-icons`) | Ngay |
| `social_facebook_link`, `social_instagram_link`, `social_youtube_link`, `social_tiktok_link`, `social_twitter_link`, `social_pinterest_link`, `social_snapchat_link`, `social_tumblr_link`, `social_vimeo_link` | URL mạng xã hội | `snippets/social-icons.liquid` ghép tên `'social_' + <mạng> + '_link'` (xem [social-icons-liquid.md](social-icons-liquid.md)) | Ngay (khi `show_social` bật) |
| `type_heading_uppercase`, `type_body_uppercase` (preset chữ) | In hoa chữ | Class `heading-md`, `body-md`, `body-sm` của preset; code không ép `text-transform`. Store mặc định không in hoa như ảnh (Biên bản "Mặc định 3") | Ngay |

**Section**
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `show_social` | Hiện icon mạng xã hội | checkbox, **bật** | `sf_social` capture; không bật hoặc 0 link thì không in | Ngay |
| `show_payment_icons` | Hiện logo thanh toán | checkbox, **bật** | `render 'payment-icons'` → `<ul class="payment-icons site-footer__payment">`; snippet không in gì khi `shop.enabled_payment_types.size == 0` (điều kiện này nay nằm trong snippet) | Ngay |
| `show_powered_by` | Hiện "Powered by Shopify" | checkbox, **bật** | `{{ powered_by_link }}` nối sau bản quyền | Ngay |
| `show_country_selector` | Bộ chọn quốc gia/vùng | checkbox, **bật** | `sf_show_country` → tham số `show_country_selector` của `localization-form` | Ngay |
| `show_country_name` | Hiện tên nước | checkbox, **bật** | `show_country_name` của toggle | Ngay |
| `show_country_flag` | Hiện cờ | checkbox, **bật** | `show_country_flag` của toggle và dialog | Ngay |
| `show_language_selector` | Bộ chọn ngôn ngữ | checkbox, **bật** | `sf_show_language` → `show_language_selector` | Ngay |

**Block `newsletter`** (`limit: 1`)
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` | Tiêu đề | inline_richtext, **"Newsletter"** | `<h2 class="site-footer__heading heading-md">`; trống thì bỏ thẻ | Ngay |
| `text` | Mô tả | richtext, mặc định có | `.site-footer__text`; trống thì bỏ | Ngay |
| `button_label` | Chữ nút | text, **"Subscribe"** | `button_label` của snippet; trống thì rơi về khóa `newsletter_popup.button_fallback` | Ngay |
| `secondary_text` | Chú thích (privacy) | richtext, mặc định có | `.site-footer__secondary` (màu 80%) | Ngay |

**Block `links`**
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `menu` | Menu | link_list, **`footer`** | `sf_links = menu.links`; 0 link thì bỏ cả block. Chỉ cấp 1 (info: "This menu won't show dropdown items.") | Ngay |
| `collapse_on_mobile` | Thu gọn trên mobile | checkbox, **bật** | `sf_collapse` = bật VÀ `show_menu_title` bật VÀ có tiêu đề → dùng `<footer-accordion>` | Ngay |
| `show_menu_title` | Hiện tên menu | checkbox, **bật** | `<h2>` (hoặc `<summary>`) | Ngay |
| `title` | Tên thay thế | inline_richtext, trống | `sf_title`; trống thì dùng `menu.title`; cũng là `aria-label` của `<nav>` (đã `strip_html`) | Ngay |

**Block `text`**
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` | Tiêu đề | inline_richtext, **"About"** | `<h2>` | Ngay |
| `content` | Nội dung | richtext, mặc định có | `.site-footer__text` | Ngay |
| `show_follow_on_shop` | Nút Follow on Shop | checkbox, **bật** | `{{ shop | login_button: action: 'follow' }}`; Shopify chỉ in khi Shop Pay bật (kế hoạch §4). **Chưa xác minh** render thật | Ngay |

Mọi setting richtext và inline_richtext ở trên in qua `safe-rich-text` (7 chỗ, tiêu đề kèm `inline: true`); `aria-label` của `<nav>` vẫn dùng `strip_html`. Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Preset và group: 3 block theo thứ tự Newsletter, Links, Text; không ghi giá trị khác `default` (chữ mẫu ở `default` của schema).

### 2.1 Vì sao thêm setting mới (CLAUDE.md §0.2)
| Setting mới | Vì sao setting có sẵn không đáp ứng (kế hoạch §4) |
|---|---|
| 7 setting cấp section | Đúng các setting trong ảnh panel (Biên bản "Mặc định 3"). Lý do không dùng setting toàn cục: "footer khác header, và setting của section header không đọc được từ footer" |
| Block `newsletter` (4), `links` (4), `text` (3) | Giá trị khác nhau theo instance, không setting toàn cục tương ứng; `newsletter` giống nghĩa popup |
**Lệch có chủ ý so với spec:** `info` của Follow on Shop dùng "[Manage payments](/admin/settings/payments)" thay "Learn more": không có URL help xác thực, CLAUDE.md §7 cấm hard-code `http(s)` (lead, T01b).

## 3. Cấu trúc HTML
```
(layout) <footer>
  div.site-footer.color-<id>
    div.site-footer__blocks                       (chỉ khi sf_blocks != blank)
      div.site-footer__block--newsletter {{ block.shopify_attributes }}
        h2.site-footer__heading.heading-md · div.site-footer__text.body-md
        form.newsletter-form--inline (snippet newsletter-form)
        div.site-footer__secondary.body-md
      div.site-footer__block--links {{ block.shopify_attributes }}      (chỉ khi menu có link)
        nav.site-footer__nav[aria-label]
          collapse:   footer-accordion > details.site-footer__details > summary.site-footer__summary > h2 ; ul.site-footer__list[role=list]
          không:      h2 (nếu show_menu_title) ; ul.site-footer__list[role=list]
      div.site-footer__block--text {{ block.shopify_attributes }}       (chỉ khi có heading, content hoặc follow)
        h2 · div.site-footer__text · div.site-footer__follow
    div.site-footer__bottom
      localization toggle · ul.social-icons.site-footer__social · p.site-footer__copyright · ul.payment-icons.site-footer__payment[role=list][aria-label]
    dialog localization (render một lần, part: dialog)
  <script src=footer-accordion.js defer>          (chỉ khi sf_has_accordion)
```
| Chọn | Lý do |
|---|---|
| `<nav aria-label>` bọc mỗi menu | Landmark điều hướng có tên (kế hoạch §5). Nhiều block Links cùng tên thì axe `landmark-unique`: task ghi `info` nhắc đặt tiêu đề khác nhau (T05), nhưng `info` của schema hiện chỉ có "Replaces default menu title" (chưa xác minh đã nhắc) |
| `<details>`/`<summary>` | Thu gọn không cần JS cho mobile; Enter/Space do trình duyệt lo (kế hoạch AC-5) |
| `<h2>` nằm trong `<summary>` | Giữ tiêu đề trong cây truy cập |
| `role="list"` trên `<ul>` | Lý do chưa được ghi nhận (cùng chỗ với trust-icons, kế hoạch §5 chỉ ghi vào hợp đồng DOM) |
| `<p class="site-footer__copyright">` | `'site_footer.copyright' | t: year:, shop:` + `powered_by_link`. Năm lấy bằng `'now' | date: '%Y'` |
| `<ul aria-label>` logo thanh toán | Danh sách có nhãn ("Payment methods", khóa `site_footer.payment_methods`) |
| Dialog localization ngoài `.site-footer__bottom`, in một lần | Một dialog cho một toggle; chỉ in khi `sf_toggle != blank` (0 node khi bộ chọn tắt) |
| Capture rồi in | Để biết có nội dung hay không trước khi in wrapper: `sf_blocks`, `sf_toggle`, `sf_social` |

## 4. CSS: nhà của từng quy tắc
| Tầng | Có không | Nội dung |
|---|---|---|
| 1 `base.css` | Đọc | `.heading-md`, `.body-md`, `.visually-hidden`, reset `ul`/`a` (không lặp: Grep xác nhận ở T02b-R1) |
| 2a/2b | Đọc | Biến scheme (`--stf-scheme-bg/text/text-secondary/border`), `--stf-space-*`, `--stf-size-*`, `--stf-border-thin/bold`, `--stf-layout-padding` |
| 3 snippet | Đọc | `newsletter-form`, `social-icons`, `localization-form` mỗi cái tự có CSS (xem doc của từng snippet) |
| 4 `{% stylesheet %}` | **Có**, 2686 B min, không Liquid | Lưới hàng trên, hàng dưới, link, summary/chevron, logo thanh toán |
| 5 `{% style %}` | **Không** | Không có giá trị theo instance (màu đi qua class scheme) |

Bố cục (breakpoint `48em` = 768 px, `75em` = 1200 px; số đo T02b-N1, design-fidelity-qa):
| Khổ | Cột hàng trên | Hàng dưới |
|---|---|---|
| < 48em (375, 320) | 1 cột; Links thu gọn | Xếp dọc (`justify-items: start`) |
| 48em–74,99em (768, 1024) | 2 cột; Newsletter `grid-column: 1 / -1` | `auto minmax(0,1fr) auto`: quốc gia trái (span 2 hàng), social giữa, © và logo phải |
| ≥ 75em (1200, 1440) | `49fr 19fr 32fr` → 635 / 246 / 415 px ở 1440 và 1200 | như trên |
Form newsletter rộng tối đa 448 px (`calc(var(--stf-size-64) * 7)`) = cột footer theo thiết kế. Kẻ 1 px `--stf-scheme-border` tràn hết chiều ngang (đệm nằm trong hộp có viền).

Điểm cần biết:
- **Logo thanh toán qua `snippets/payment-icons` (PRD-18, Grep 2026-12-16).** Footer gọi `{% render 'payment-icons', label: payment_label, class: 'site-footer__payment', icon_class: 'site-footer__payment-icon' %}`. Hiển thị không đổi: footer đặt `--stf-payment-icons-gap: var(--stf-space-16)` (gap 16), snippet đặt chiều cao SVG `--stf-size-24` (logo 38x24). Đã bỏ khỏi stylesheet footer: `display: flex` của `.site-footer__payment`, rule `.site-footer__payment-icon` và `li.site-footer__payment-item` (nay `<li>` trần). **Footer KHÔNG truyền `id_suffix`:** id SVG giữ nguyên `pi-<loại>` như `payment_type_svg_tag` sinh. `/cart` có thêm một hàng logo (block `_cart-payment-icons` truyền `id_suffix: block.id`) nên id của hai hàng khác nhau. Bỏ class `site-footer__payment` hoặc đổi tên `--stf-payment-icons-gap`: mất gap 16, không báo lỗi. Kiểm bằng `tools/qa/payment-icons-footer.cjs`. Xem [impact-map.md](impact-map.md) mục PRD-18.
- **Bẫy: tỉ lệ 49/19/32.** Lý do chọn tỉ lệ này chưa được ghi riêng; chỉ biết kết quả đo khớp ảnh (T02b-N1 ĐẠT trừ social). Hỏi người dựng nếu muốn đổi.
- Padding trên ≥ 75em = `calc(var(--stf-space-64) + var(--stf-space-8))` = 72 thay `--stf-space-80` của kế hoạch, để khớp tâm tiêu đề 82 (T02b PR, lệch kế hoạch có báo).
- Khoảng 33/27/20/44 của ảnh làm tròn về token gần nhất (kế hoạch §6).
- Link cao tối thiểu 24 (`--stf-size-24`) để đạt 2.5.8 (dòng chữ chỉ cao 20). Lead chấp nhận nhịp link 24 thay 16,5 của ảnh: "2.5.8 thắng" (T02b).
- `list-style: none` ở `summary` là ngoại lệ có chú thích: base.css không phủ `summary`; thêm `::-webkit-details-marker { display: none }` cho Safari.
- Chevron vẽ bằng viền `currentcolor` xoay 45° (thấy được ở forced-colors), **không có transition** (an toàn reduced-motion, tiết kiệm byte).
- `::details-content { content-visibility: visible; display: block }` từ 48em: ép hiện danh sách dù `<details>` đóng (JS vẫn giữ `open` để cây truy cập đúng).
- Hover link: gạch chân dày hơn (`text-decoration-thickness: var(--stf-border-bold)`), chỉ trong `@media (hover: hover)`; dùng hình dạng thay vì màu để giữ tương phản.
- Cascade: bundle `{% stylesheet %}` nạp sau `base.css`; section dùng selector một class, không `!important`.

## 5. JavaScript
Chỉ một custom element `footer-accordion`, nạp có điều kiện: xem [footer-accordion-js.md](footer-accordion-js.md). Section chỉ in `<script src="{{ 'footer-accordion.js' | asset_url }}" defer>` khi có ít nhất một block Links thu gọn. Hai block thu gọn trên cùng trang in hai thẻ script; `customElements.get` chặn đăng ký hai lần (P2 chấp nhận).
Form newsletter, bộ chọn quốc gia và dialog không có JS riêng: form gửi thường, dialog do `overlay-dialog.js` (đã nạp mọi trang).

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện đo / nguồn |
|---|---|---|
| axe (gồm best-practice) | **0 vi phạm / 24 tổ hợp** | `/`, `/cart`, `/search?q=a` × 375, 1440 × scheme-1..4 (`docs/reports/site-footer-t07/axe-matrix.json`, `total` = 0 mọi ô) |
| Tương phản chữ | ≥ 4,63:1 scheme-1..4; ô email inline ≥ 6,16:1 (scheme-3 thấp nhất) | T02b-A1, T02a-A1 (a11y-auditor, công thức WCAG) |
| Chữ lỗi/thành công | 18,88 / 18,88 / 6,16 / 14,83 (scheme-1..4) | T04-A1 |
| Vùng chạm | Link 24; toggle, ô, nút 44 | T02b-A1 |
| Tab 1440 (`keyboard.json`) | 5 điểm dừng: ô email, nút Subscribe, link "Search" của menu, toggle quốc gia, "Powered by Shopify"; summary `tabindex=-1` (1 phần tử) | Chromium, dev store |
| Tab 375 | 5 điểm dừng: email, Subscribe, summary "Footer menu", toggle, Powered; ngược chiều khớp | Chromium |
| Dialog quốc gia | Enter mở modal, focus vào dialog; đóng thì focus về toggle FOOTER (`activeIsFooterToggle: true`) | `keyboard.json` |
| Reflow | 320×568 và 320×256 không cuộn ngang; chuỗi 1,5×: scrollWidth 305/320 và 360/375 | T02b-A1, T05-A1 |
| forced-colors | chevron và viền ô lỗi 2 px còn thấy | T04-A1 |
| reduced-motion | 0 transition (1133 phần tử) | T04-A1 |
| Lỗi form | chữ lỗi + `aria-invalid` + `aria-describedby`; không `autofocus` ở footer | T04, T07 (lỗi là GIẢ LẬP bằng tiêm DOM) |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (T07-A3): "nút, đã mở" ở desktop, đọc lỗi qua `aria-describedby`, nhãn ô, list logo | — |
- **Tab ở 375:** `keyboard.json` ghi `expectedTabbable: 6` còn `tabCount: 5`. Lý do (a11y-auditor T07): link trong menu `<details>` đang đóng ở mobile không hiển thị nên không nhận Tab. Đúng hành vi, không phải lỗi.
- **Ghi nhận P2:** viền ô lỗi inline trùng màu nền ô ở cả 4 scheme, lỗi chỉ nhận ra bằng chữ (đạt AA). Muốn viền/màu lỗi thì designer quyết (FR-CD-6).
- Chữ scheme-3 sát ngưỡng (4,63:1; trust-icons mô tả cũng 4,63).

## 7. Hiệu năng
| Hạng mục | Ngân sách | Số đo | Điều kiện / nguồn |
|---|---|---|---|
| CSS min `site-footer` | ≤ 2,8 KB (2867 B) | **2686 B** (2026-12-16, PRD-18; trước 2788 B, T02b đo 2693 B, T04 thêm lỗi/hover) | `qa/css-size.cjs`, T06-P1 |
| CSS gộp 4 file | ≤ 5801 B tăng | tăng gộp 4203 B (ròng 3677 B) | T06-P1 (xem bảng ở các doc snippet) |
| JS `footer-accordion.js` | ≤ 0,5 KB gzip | 679 B min / **385 B gzip** | T03-P1, T06-P1 |
| JS tổng theme | ≤ 12,49 KB gzip | **12378 B = 12,09 KB gzip** | T06-P1 |
| Request JS | 1/lần tải khi có accordion | 1 ở `/` và `/cart` (375, cache tắt, 3 lần/trang) | T06-P1; "0 request khi không collapse": **chỉ đọc code** |
| Long task (CPU ×4) | 0 do footer | **0/9** lần tải, 0/18 chu kỳ resize 375↔1440 có `footer-accordion.js`; `connectedCallback` 0,2–0,5 ms | `qa/site-footer-longtask.cjs` |
| DOM | ≤ 120 | 55 (T01b; trừ dialog localization và nội dung SVG) | T01b-P1 |
| CLS `.site-footer` | 0 | 0 (1440/375 ×2, chặn font, fixture + `/cart`; chuột thật mở/đóng ×3 ở 375) | T02b-P2, T04-P1 |
| LCP | 0 ứng viên ảnh/media | 0; chữ chấp nhận khi footer trong viewport đầu | T02b-P2 |
| Liquid (`shopify theme profile`, `/`) | trung vị ≤ 6 ms (người dùng chốt 2026-12-07, Biên bản `docs/plans/site-footer.md`) | trung vị ~5,2 ms (khoảng 3,5–11,4; 10 lần, 3 lần đầu lạnh): localization-form 2,13 · Liquid riêng 2,08 · newsletter-form 0,35 · social-icons 0,15 | T06-P2: ĐẠT theo ngưỡng đã chốt |
Lighthouse cả trang: ở mốc template, chưa đo. 4–7 long task/lần tải thuộc script khác, không do footer.

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi | Nguồn |
|---|---|---|
| 0 block | Không in `.site-footer__blocks`; hàng dưới vẫn in | code, fixture |
| Newsletter không heading/text/secondary | Bỏ từng khối; form vẫn in | code |
| Links: menu 0 link | Bỏ cả block | code |
| Links: `collapse_on_mobile` bật nhưng ẩn tiêu đề hoặc tiêu đề trống | Không thu gọn (không có summary): in `<h2>`/danh sách thường | code (`sf_collapse`) |
| Text: không heading, content, follow | Bỏ cả block | code, T01b |
| Hai block Links cùng tên | axe `landmark-unique` ở fixture | T03/T04 báo cáo ("có sẵn của fixture") |
| Chuỗi dài 1,5× | `overflow-wrap: anywhere` ở text/link/copyright; 0 tràn ở 320 | T02b-N2, T05-A1 |
| Nhãn nút newsletter dài hoặc chữ 200 % | Nút xuống dòng, ô và nút rộng hết hàng, câu lỗi ở hàng cuối; xem [newsletter-form-liquid.md](newsletter-form-liquid.md) mục 1.3 | FIX-70: chữ 200 % đạt trên trang thật ở 320 và 375 (Chromium, Firefox, WebKit); nhãn 30 ký tự đo trên trang tĩnh |
| Form thành công / lỗi | Xem [newsletter-form-liquid.md](newsletter-form-liquid.md) mục 8 | — |
| Không link social | `show_social` bật nhưng 0 link: snippet in 0 node. **Social render thật CHƯA KIỂM** (store chưa có link) | T01b, T02b nợ kiểm |
| 1 market + 1 ngôn ngữ | Toggle và dialog 0 node | [localization-form-liquid.md](localization-form-liquid.md) mục 8 |
| Không bật logo hoặc store chưa có `enabled_payment_types` | Không in `<ul>` thanh toán | code |
| `?customer_posted=true` | Footer hiện thành công; popup cũng bật nhầm (xem 1.2) | T01b (GET) |

## 9. Phạm vi ảnh hưởng
| File dùng chung | Việc | Kiểm lại |
|---|---|---|
| `layout/theme.liquid` + `sections/footer-group.json` | Group render mọi trang (R4) | `/`, `/cart`, `/search`: 1 `.site-footer` sau `.trust-icons`, trong `<footer>` |
| `snippets/newsletter-form.liquid` | Dùng chung với `sections/newsletter-popup.liquid` (R2) | Popup 3 trạng thái × 1440/375 không đổi pixel |
| `snippets/localization-form.liquid` | `location: 'footer'` mới; footer đặt `grid-area` cho `.localization-form__trigger--footer` | Header và drawer không đổi; footer toggle + dialog |
| `snippets/social-icons.liquid` | Nơi gọi duy nhất là footer | Có/không link × 1440/375 |
| `snippets/payment-icons.liquid` (PRD-18) | Footer và `blocks/_cart-payment-icons.liquid` | Footer 1440/375: gap 16, logo cao 24, nhãn "Payment methods" |
| `assets/footer-accordion.js` | Chỉ section này nạp | Resize 375↔1440, editor tải lại section |
| `locales/en.default.json`, `en.default.schema.json` | Khóa `site_footer.*`, `social_icons.*` | Editor không hiện khóa thô (CHỜ NGƯỜI) |
Chi tiết: [impact-map.md](impact-map.md) mục PRD-12b.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error (có 7 warning `UnusedDocParam` có sẵn ở snippet khác, T03).
2. Theme dev upload `sections/site-footer.liquid` và `sections/footer-group.json`: HTTP 200/302; sau `git switch` chạy `node qa/theme-dev-resync.cjs` (từ `tools/`).
3. `/`, `/cart`, `/search`: đúng 1 `.site-footer`, nằm trong `<footer>` sau `.trust-icons`; DOM preset ≈ 55 node (trừ dialog localization và SVG).
4. Cột hàng trên: 1440 = 635/246/415 px; 1200 cùng tỉ lệ; 1024 và 768 = 2 cột; 375 và 320 = 1 cột; 0 cuộn ngang ở 320.
5. Form newsletter ở 1440: rộng 448 px; ô 290,7 / nút 145,3 px (tỉ lệ 2,001:1), cao 44, cùng hàng.
6. Accordion: 1440 mọi `details` có `open`, Tab không dừng ở summary (0/150 lần); 375 đóng, Enter/Space mở/đóng.
7. `node tools/qa/css-size.cjs sections/site-footer.liquid` (từ `tools/`): 2686 B ±5%; vượt 2867 B thì dừng và báo lead (không tự cắt).
8. `footer-accordion.js` min ≈ 679 B, gzip ≈ 385 B; tổng JS theme gzip ≤ 12,49 KB.
9. axe `.site-footer` ở 375/1440 × scheme-1..4 × `/`, `/cart`, `/search?q=a`: 0 vi phạm (24 ô).
10. Tương phản chữ 4 scheme ≥ 4,5; thấp nhất scheme-3 (4,63 chữ, 6,16 ô email).
11. CLS `.site-footer` = 0 (chặn font); long task do `footer-accordion.js` = 0.
12. Đổi `footer_color_scheme` sang scheme-1: nền, chữ, kẻ và ô email đảo màu đổi theo.
13. Tắt cả `show_country_selector` lẫn `show_language_selector`: 0 node `.localization-form__trigger--footer` và `dialog.localization-dialog` của footer.

## Câu hỏi mở
1. (Hai câu cũ về `newsletter-popup.js` và ngưỡng Liquid đã giải quyết: Task.03b @ae1a2c3 và ngưỡng ≤ 6 ms người dùng chốt 2026-12-07. Số thứ tự bên dưới giữ nguyên.)
3. **Designer:** nền `#1c1c1c` của ảnh vs `#111` của scheme-2; panel Newsletter chưa có ảnh nên dùng setting như popup; viền/màu lỗi cho ô inline (FR-CD-6); chữ scheme-3 4,63:1 sát ngưỡng.
4. **Người dùng:** CHỜ NGƯỜI: NVDA/VoiceOver (T07-A3), editor thật (T05-N2: 0 khóa thô), POST thật (dev store trả 403).
5. (Đã trả lời, xem mục 6: chênh `expectedTabbable 6` / `tabCount 5`.)
6. **Chủ dự án:** lý do tỉ lệ cột 49/19/32 và lý do `role="list"` trên `<ul>` chưa được ghi nhận.
7. **Nợ kiểm:** social render thật (cần nhập 1 URL), product/collection (theme chưa có template), WebKit/cảm ứng, `info` Links nhắc đặt tiêu đề khác nhau cho nhiều block (chưa xác minh).

Cập nhật tài liệu này khi: đổi class `site-footer__*`, `id` block hoặc setting, đổi tỉ lệ cột/breakpoint, đổi trần CSS hoặc số đo, áp phần JS popup của Biên bản 2026-12-06 hoặc chuyển accordion sang phương án C1, người dùng xác nhận ngưỡng Liquid, hoặc đổi cách `localization-form`/`social-icons`/`newsletter-form` được gọi.
