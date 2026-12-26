# rich-text.liquid (section) — lý do, giải pháp, ưu nhược điểm

File: `sections/rich-text.liquid`
**Trùng tên, khác file:** snippet `snippets/rich-text.liquid` có tài liệu riêng ở [rich-text-liquid.md](rich-text-liquid.md).
Liên quan: [header-text-liquid.md](header-text-liquid.md) · [faq-liquid.md](faq-liquid.md) · [css-variables-liquid.md](css-variables-liquid.md) · kế hoạch `docs/plans/home-h1.md`, task `docs/tasks/home-h1.md` (PRD-23) · `spacing`: `docs/tasks/store-pages.md` (PRD-31)

Section khối chữ để giới thiệu thương hiệu. Nó lo bố cục (bề rộng, căn giữa) và kiểu tô chữ in nghiêng trong tiêu đề. Nội dung đến từ block `header-text`, `header-button`, `text-link`, `custom-liquid`. Viết tay, 0 JS. Section này không gọi snippet `rich-text`. Commit `9c4295a` không thêm hay sửa snippet nào.

## 0. Trước khi sửa tay
Nguồn sự thật là file này; không có generator. Quyết định cuối: `docs/tasks/home-h1.md` mục 5.

| Đơn vị | Nơi dùng | JS | Ngân sách |
|---|---|---|---|
| Section; `disabled_on`: `header`, `footer`, `custom.overlay` | trang chủ, trang nội dung (merchant thêm); `404.json`, `page.about.json` đặt sẵn | Không | CSS 1.267 B min (`minify-stylesheet.cjs`, 2026-12-26). Trần ba file H1a 3.050 B là của đợt PRD-23, lúc đó đo 3.049 B |

## 1. Setting
| Setting | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `text_width` | Bề rộng cột chữ | `narrow` / **`medium`** / `wide` | 720px / 960px / 1336px | Ngay |
| `spacing` | Khoảng trống trên và dưới | `small` / **`medium`** / `large` | 40px / 64px / 100px (`--stf-space-40`, `-64`, `-100`, cỡ chữ gốc 16px); class `s-rich-text--spacing-small`, `--spacing-large` | Ngay |
| `highlight` | Kiểu tô chữ nghiêng trong tiêu đề | **`none`** / `background` / `underline` | `s-rich-text--highlight-*` | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<scheme>` | Ngay |

`medium` không có class riêng: `__inner` lấy mặc định `var(--stf-local-s-rich-text-max, var(--stf-container-md))`. Giá trị lạ cũng rơi về mặc định.

**`spacing` và dữ liệu cũ (PRD-31).** `medium` bằng đúng khoảng cách trước khi có setting, và không in class. Section đã lưu từ trước không có giá trị này nên cũng không có class: giao diện giữ nguyên. Đo trên trang thật bằng `section-snap.cjs` (A-N1, 2026-12-26): HTML chỉ khác khoảng trắng. `404.json` dùng `large`.

Preset: `header-text` + `header-button` (một `button`).

## 2. Cấu trúc và căn giữa
```
div.s-rich-text.color-<scheme>[--narrow|--wide][--spacing-small|--spacing-large][--highlight-background|--highlight-underline]
└ div.s-rich-text__inner   (grid một cột, gap --stf-space-24)
  └ các block
```
Gốc chỉ in khi block có nội dung, hoặc ở theme editor. Không có landmark vì khối không có tên (kế hoạch mục 5).

**Vấn đề.** Muốn mọi block mặc định căn giữa mà không bắt merchant chỉnh từng block.
**Giải pháp.** Gốc đặt `--stf-parent-align: center`; `header-text`, `header-button` có căn lề "inherit" đọc biến này.
**Ưu.** Block thêm sau tự căn giữa; merchant vẫn đổi được từng block.
**Nhược.** Là một ngoại lệ trong `tools/qa/naming.cjs` (`PARENT_CONTRACT`), dọn khi refactor.
**Cách khác.** Đặt `alignment: center` trong preset: 0 CSS, nhưng block thêm sau bị căn trái (task mục 1, đã đổi ở mục 5).

Con trực tiếp là `<a>` (block `text-link`) được `justify-self: center`: grid kéo link giãn hết cột, gạch chân sẽ chạy ngang cả cột.

## 3. Danh sách trong chữ căn giữa
**Vấn đề.** `text-align: center` căn giữa từng dòng `li`, nên các dấu đầu dòng lệch nhau, không thành cột (design-fidelity-qa P2-1).
**Giải pháp.**
```css
& :where(ul, ol):not(:where(li *)) {
  display: inline-block;
  padding-inline-start: var(--stf-space-20);
  text-align: start;
}
```
Cả danh sách co vừa nội dung và đi theo căn lề của khối **như một mảnh**; bên trong, các dòng cùng mép và dấu cùng cột. Đo Chromium và Firefox ở 1440/375/320: lệch tâm 0, cách đoạn trên 16px.
**Ưu.** Block được đổi sang căn trái/phải thì danh sách đi theo, không cần class.
**Nhược.** **Đừng bỏ `:not(:where(li *))`**: danh sách lồng phải giữ bố cục của trình duyệt. **Lưu ý:** theo cách `inline-block` hoạt động, hai danh sách ngắn liền nhau có thể đứng cạnh nhau; chưa thử.

Selector theo thẻ ở đây được duyệt vì nội dung do merchant nhập, không gắn class được (task mục 5).

## 4. Tô chữ nghiêng trong tiêu đề
Merchant in nghiêng vài chữ trong tiêu đề. Thẻ `em` do editor sinh, nên selector là `.s-rich-text--highlight-* :where(h1…h6) em`. Chỉ tiêu đề bị tô, đoạn văn thì không.

**Vì sao dùng font "Highlighted heading" và không nghiêng.** Theme đã có setting `type_heading_highlight_font` (Theme settings > Typography > Highlighted heading), in ra `--stf-ff-heading-highlight`, trước đó chưa nơi nào dùng (`CLAUDE.md` §0.2). Font tô chỉ nạp **nét thẳng**, nên `font-style: normal`; để `italic` thì trình duyệt tự làm xiên giả. `highlight: none` thì `em` chỉ nghiêng, giữ font tiêu đề.

| Kiểu | Cách làm | Bẫy |
|---|---|---|
| `background` | nền lấy `--stf-scheme-text`, chữ lấy `--stf-scheme-bg`; `box-decoration-break: clone` (kèm `-webkit-`) để mỗi dòng đều có đệm | link trong `em` phải `color: inherit`: màu nhấn chưa được kiểm trên nền đảo |
| `underline` | gạch dày `--stf-border-bold`, cách `--stf-space-4` | ở `forced-colors`, kiểu nền không được thêm gạch riêng (chữ vẫn đọc được) |

Đảo đúng cặp chữ/nền nên tỉ lệ tương phản bằng cặp gốc của scheme. AC N2 (≥ 4,5:1, scheme-1…4, Chromium/WebKit/Firefox) đạt; số từng scheme không được ghi lại. design-fidelity-qa còn thấy khe 1–3px giữa các dòng chữ tô (giữ nguyên).

## 5. Khả năng truy cập, hiệu năng
axe 0 vi phạm (a11y-auditor, Chromium và WebKit, 375 và 1440). Không có chuyển động, không ảnh, không JS. CLS 0,036 ở 320 khi đổi font với chuỗi thử rất dài: do font swap, theo dõi ở mốc template.

**Nợ kiểm của lô H1a:** theme editor · NVDA/VoiceOver (tiêu đề trong `summary`, thuộc `faq`) · Firefox cho A1/A2 · thứ tự Tab tới link trên WebKit.

## 6. Phạm vi ảnh hưởng
Sửa `header-text`, `header-button`, `text-link`, `custom-liquid` thì kiểm lại section này. CSS `em` và danh sách tác động cả nội dung `custom-liquid` nằm trong `__inner`.

## 7. Tự kiểm tra khi sửa
Fixture `templates/index.qa-home-h1.json` (không commit), mở `/?view=qa-home-h1`: `rt_medium`, `rt_narrow`, `rt_wide`, `rt_empty`.
1. Đếm `.s-rich-text`: đúng 3 ngoài editor.
2. Ở 1440, rộng `__inner`: narrow 720, medium 960, wide > 960 (±1).
3. `rt_medium`: chỉ `em` trong tiêu đề có nền; `rt_narrow`: `em` có gạch; chữ tô `font-style: normal`; `rt_wide`: chỉ nghiêng.
4. Danh sách của `rt_narrow`: dấu cùng một cột, lệch tâm 0.
5. 320, 375, 768: `scrollWidth ≤ clientWidth`. `spacing`: `padding-top` tính toán là 40, 64, 100px theo ba lựa chọn.
6. `node tools/qa/naming.cjs check sections/rich-text`: `FAIL=0`; `theme check --path .`: 0 error.

## Câu hỏi mở
- Hai danh sách liền nhau có đứng cạnh nhau không? Cần thử trên trang.

Cập nhật tài liệu này khi: đổi setting, block được phép, bề rộng container, khoảng cách `spacing`, template đặt sẵn section, hoặc cách tô chữ.
