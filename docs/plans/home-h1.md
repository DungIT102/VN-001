# home-h1 (PRD-23): section trang chủ đợt H1

## 0. Biên bản chốt
- Nguồn đã chốt: `docs/plans/reference-home-cart.md` mục 2, 5, 6 (người dùng 2026-12-23: "Chốt theo đề xuất nhé", section `video` "ok"). File này chỉ cụ thể hóa.
- 2026-12-24, lead chốt theo quyền tự quyết trong ngày 24-12: H1 làm TRƯỚC PRD-20d. Lý do: 20d có rủi ro Theme Store chưa rõ, chờ người dùng (`docs/tasks/cart-tools-d.md`); H1 là file mới, không chạm file đang sửa. Mất: khách chưa sửa được biến thể trong giỏ cho tới khi có câu trả lời.
- H1 chia ba lô, mỗi lô merge riêng: **H1a** `rich-text`, `faq` (không JS) → **H1b** `media-columns`, `image-with-text` (ảnh có thể là LCP) → **H1c** `video`, `featured-collections` thêm "Heading position". File này chi tiết H1a; H1b, H1c bổ sung trước khi làm.
- Theme Store (tra 2026-12-24): section chữ và câu hỏi thường gặp là nội dung thông thường, không thuộc danh sách cấm ở mục 8 requirements.

| Cách đặt tiêu đề của `faq` | Được | Mất |
|-|-|-|
| **A. Static block `header-text` + `content_for 'blocks'` cho câu hỏi (chọn)** | Bố cục hai cột bằng CSS grid; tiêu đề luôn ở đầu DOM | Merchant không kéo tiêu đề xuống dưới câu hỏi (chỉ ẩn được) |
| B. `header-text` là block thường, trộn với câu hỏi | Kéo thả tự do | Bố cục "tiêu đề bên trái" vỡ khi thứ tự lạ |

## 1. AC của block (H1a)
- N1: Merchant thêm `Rich text`: có ngay tiêu đề, đoạn chữ, nút mẫu; đổi độ rộng Narrow / Medium / Wide thấy khác ở 1440.
- N2: Chữ in nghiêng trong tiêu đề được tô nền hoặc gạch chân theo setting; None thì chỉ nghiêng; tô nền đủ tương phản 4,5:1 (chữ lớn 3:1) ở mọi bảng màu, xuống dòng vẫn đẹp.
- N3: `FAQ`: mỗi câu hỏi mở và đóng được bằng chuột, bàn phím, khi tắt JS; setting "Open first question"; bố cục giữa hoặc tiêu đề bên trái (từ 1200 px).
- N4: Section hoặc block trống nội dung: ngoài trang thật không in khung trống; trong editor còn chỗ để chọn.
- A1: axe 0 vi phạm; câu hỏi là `<summary>` có tên, cấp tiêu đề đúng thứ tự; focus thấy được; vùng bấm ≥ 44 px; `forced-colors`, `prefers-reduced-motion`; 320 px không cuộn ngang.
- P1: 0 JS; CLS khi tải ≤ 0,01; CSS ≤ 2,5 KB min cho cả hai (trần ước tính, chốt sau lần đo đầu).
- R1: theme check 0 error; `validate_theme` sạch; naming FAIL=0; không sửa file dùng chung ngoài hai file locale `en`.

**Issue:** Merchant cần giới thiệu thương hiệu và trả lời câu hỏi thường gặp ngay trên trang chủ và trang nội dung mà không cần ứng dụng.

## 2. File (H1a)
| File | Việc | Chủ | Task |
|-|-|-|-|
| `sections/rich-text.liquid` | mới | liquid-builder; CSS: css-builder | 01-02 |
| `sections/faq.liquid` | mới | như trên | 01-02 |
| `blocks/_faq-item.liquid` | mới | như trên | 01-02 |
| `locales/en.default.schema.json`, `locales/en.default.json` (nếu cần) | thêm khóa | liquid-builder | 01-02 |
| `templates/index.qa-home-h1.json` | fixture, gitignored | liquid-builder | 01-02 |
Không đặt vào `templates/index.json` (file của người dùng đang sửa). Không động tới `base.css`, `css-variables`, `config/`.

## 3. Cây block
- `rich-text`: `blocks: header-text, header-button, text-link, custom-liquid`; preset: `header-text` + `header-button` (một nút). Chỉ ghi giá trị khác default.
- `faq`: static block `header-text` (id `heading`) + `_faq-item` (tối đa theo Shopify); preset 4 `_faq-item`, câu hỏi mẫu khác nhau ở preset vì mỗi câu một nội dung.
- `_faq-item`: chỉ `faq` khai.

## 4. Schema
Dùng lại: `color_scheme` (kiểu sẵn có của theme), kiểu chữ, khoảng cách từ token; căn lề và cấp tiêu đề nằm trong `header-text`.

| Setting mới | Kiểu, mặc định | Vì sao không dùng setting có sẵn |
|-|-|-|
| `rich-text`: `text_width` "Text width" | select Narrow / **Medium** / Wide | Khác nhau từng section |
| `rich-text`: `highlight` "Highlight italic text" | select **None** / Background / Underline; `info`: "Italicize words in the heading to highlight them." | Không có setting toàn cục tương đương |
| `faq`: `layout` "Layout" | select **Centered** / Heading on the left; `info`: "On phones, the heading always sits on top." | Như trên |
| `faq`: `open_first` "Open first question" | checkbox, **tắt** | Như trên |
| `_faq-item`: `question` text; `answer` richtext | có mẫu ở `default` | Nội dung |

## 5. Hợp đồng DOM
- Gốc `rich-text`: `<div class="s-rich-text color-…">`, không landmark nếu không có tên. Biến thể `s-rich-text--narrow|wide`, `s-rich-text--highlight-background|underline`.
- `faq`: gốc `s-faq`, `s-faq--split`; danh sách câu hỏi là các `<details class="b-faq-item">` liền nhau, `<summary>` chứa heading (`h3`, hoặc cấp dưới của tiêu đề section) và icon trang trí; câu trả lời qua `safe-rich-text`. Mở nhiều câu cùng lúc được (không dùng `name`): khách so được hai câu trả lời, và trang không nhảy khi mở câu khác.
- `open_first`: chỉ câu đầu CÓ nội dung mang `open`. Block con không đọc setting của cha: section truyền qua cách mà Shopify cho phép; không làm được thì task-planner nêu phương án khác kèm Được/Mất.
- `{{ block.shopify_attributes }}` ở gốc block. Không id cứng; nhiều instance trên một trang vẫn chạy.

## 6. CSS (5 tầng)
Tất cả tầng 4 (`{% stylesheet %}` của từng file); không cần `{% style %}` nếu biến thể đủ bằng class. Tô nền: đảo màu chữ và nền của bảng màu, `box-decoration-break: clone`. Selector `em` chỉ trong phạm vi class của section (thẻ do merchant nhập, không phải class của file khác). Mở `<details>`: chuyển động bằng CSS (`::details-content` + `interpolate-size`) như nâng cấp dần; trình duyệt không hỗ trợ thì mở ngay; giảm chuyển động thì tắt.

## 6b. Module
| Module | Trách nhiệm | Ai gọi |
|-|-|-|
| `sections/rich-text` | bố cục khối chữ, kiểu tô chữ nghiêng | merchant |
| `sections/faq` | bố cục tiêu đề và danh sách | merchant |
| `blocks/_faq-item` | một câu hỏi, một câu trả lời | `faq` |
| `safe-rich-text`, `icon`, `header-text`, `header-button` | dùng lại, không sửa | |

## 7. JS
Không có.

## 8–9. Ảnh, ngân sách
Không ảnh. 0 request mới. DOM ≤ 12 node mỗi câu hỏi.

## 10–11. Ảnh hưởng, kiểm thử
Không sửa file dùng chung. Fixture `/?view=qa-home-h1`: `rich-text` ×3 (ba kiểu tô, ba độ rộng), `faq` ×2 (hai bố cục, một có `open_first`), một instance trống. 320, 375, 768, 1440; Chromium, WebKit, Firefox; mọi scheme của cửa hàng; nội dung dài, HTML merchant nhập, 1 và 12 câu hỏi.

## 12. Rủi ro
Tên `rich-text` trùng snippet cùng tên: khác thư mục, class khác tiền tố (`s-` và `sn-`), nhưng tài liệu phải đặt `docs/rich-text-section-liquid.md`. Chấp nhận, vì tên đã được người dùng duyệt.
