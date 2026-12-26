# main-page.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-page.liquid`
Liên quan: [rich-text-liquid.md](rich-text-liquid.md) · [rich-text-section-liquid.md](rich-text-section-liquid.md) · [contact-form-liquid.md](contact-form-liquid.md) · [faq-liquid.md](faq-liquid.md) · kế hoạch `docs/plans/store-pages.md`, task `docs/tasks/store-pages.md` (PRD-31, Task C)

Section in tiêu đề và nội dung mà merchant gõ ở Online Store > Pages. Viết tay, không JS.

**Trách nhiệm duy nhất:** đặt `page.title` và `page.content` vào đúng bề rộng. Làm HTML của merchant dễ đọc (bảng, ảnh, iframe) là việc của snippet [`rich-text`](rich-text-liquid.md). File không có nút chỉnh công khai.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, `enabled_on` chỉ template `page` |
| JS | Không |
| CSS | 432 B minified, 216 B gzip (`tools/qa/minify-stylesheet.cjs`, đo lại 2026-12-26); trần 500 B |

**Trước khi sửa tay:** nguồn sự thật là file này. **Nội dung trang nằm trong admin, không nằm trong theme.** Các file `templates/page*.json` có thể bị theme editor ghi đè khi merchant bấm lưu.

## 1. Dùng với từng template
| Template | Thứ tự section | `show_title` | `h1` đến từ |
|---|---|---|---|
| `page.json` | `main-page` | bật (mặc định) | `main-page` |
| `page.about.json` | `slideshow`, `image-with-text`, `rich-text`, `contact-form`, `main-page` | tắt | tiêu đề trên banner |
| `page.contact.json` | `slideshow`, `trust-icons`, `contact-form`, `main-page` | tắt | tiêu đề trên banner |
| `page.faq.json` | `faq`, `main-page` | tắt | tiêu đề của FAQ |

`404.json` không dùng section này: trang 404 không có đối tượng `page`. Nó dùng section [`rich-text`](rich-text-section-liquid.md) với `h1`, `spacing` là `large`, và nút tới trang mọi sản phẩm.

- **Vấn đề:** ba template sau đã có `h1` ở section đầu; in thêm `page.title` thì trang có hai `h1`.
- **Giải pháp:** tắt `show_title` nhưng vẫn giữ `main-page` ở cuối, để chữ merchant gõ trong admin luôn hiện ra.
- **Nhược điểm:** tiêu đề trang trong admin không hiện ở ba template này; muốn đổi `h1` phải sửa trong theme editor.
- **Bẫy:** `h1` merchant tự gõ trong nội dung vẫn được in. Task chấp nhận và không tính vào luật "một `h1`" (C5).

Cách merchant dùng: Pages > Add page, chọn Theme template `about`, `contact` hoặc `faq`.

## 2. Setting
| Nhãn · id | Giá trị (mặc định đậm) | Tác dụng | Hiệu lực |
|---|---|---|---|
| Show page title · `show_title` | **bật** / tắt | in `h1` từ `page.title`. `info` nhắc chỉ tắt khi section khác có tiêu đề chính | Ngay |
| Text width · `text_width` | `narrow` 720px / **`medium`** 960px / `wide` 1336px | bề rộng tối đa của tiêu đề và nội dung | Ngay |
| `color_scheme` | **`scheme-1`** | class `color-<scheme>` | Ngay |

Ba bề rộng dùng cùng giá trị với section `rich-text` để hai nơi khớp nhau. Section có preset để merchant thêm lại khi lỡ xóa.

**Khóa locale:** `main_page.editor_empty` (`en.default.json`); `main_page.name`, `main_page.settings.show_title.*`, `main_page.settings.text_width.*` (`en.default.schema.json`).

## 3. Cấu trúc HTML và trạng thái biên
```
div.s-main-page.color-<scheme>[.s-main-page--narrow | --wide]
└ div.s-main-page__inner
  ├ h1.s-main-page__title.heading-5xl     khi show_title bật
  └ div.sn-rich-text                      khi có nội dung
```
| Tiêu đề | Nội dung | Trang khách | Theme editor |
|---|---|---|---|
| bật | có | tiêu đề và nội dung | như trang khách |
| bật | trống | chỉ tiêu đề, không có khoảng hở thừa bên dưới | như trang khách |
| tắt | có | chỉ nội dung | như trang khách |
| tắt | trống | **section không in gì** | câu nhắc `.s-main-page__hint` |

Hàng cuối là để ba template ở mục 1 không có khoảng trắng ở cuối khi merchant chưa gõ gì. "Trống" do snippet `rich-text` quyết: không có chữ, ảnh, iframe hay video.

## 4. CSS và bẫy
Toàn bộ ở tầng 4. Class `--narrow`, `--wide` chỉ đặt biến nội bộ `--stf-local-s-main-page-max`; `__inner` đọc biến đó, mặc định `--stf-container-md`. Vì vậy `medium` không in class.

**Bẫy:** cột lưới là `minmax(0, 1fr)`, không phải `1fr`. Với `1fr`, bảng rộng có thể đẩy cột ra khỏi màn hình thay vì cuộn trong khung của nó.

## 5. Khả năng truy cập và hiệu năng
Bảng nằm trong vùng cuộn có tên và Tab tới được, do snippet `rich-text` in.

| Việc (trang thật, 2026-12-26) | Trạng thái |
|---|---|
| Đúng thứ tự section, một `h1` trong `main` (C-N1) | đạt |
| Ba bề rộng, bảng 8 cột và ảnh ở 320, tiêu đề tắt và nội dung trống (C-N2) | đạt |
| iframe ở 320 | **CHƯA KIỂM**: nội dung thử chưa có iframe |
| axe 0 vi phạm trong `main` ở 320 và 1440 (C-A1) | đạt |
| Tab hết trang, `forced-colors` (A7); LCP, CLS (P1, P2) | **CHƯA KIỂM** |
| Trình đọc màn hình | **CHỜ NGƯỜI** |

`validate_theme` sạch, `theme check` không lỗi, code-reviewer 0 P0/P1 (Lịch sử task).

## 6. Phạm vi ảnh hưởng
Sửa snippet `rich-text` thì section này và phần mô tả sản phẩm cùng đổi. Đổi id section hay setting thì sửa cả bốn `templates/page*.json`.

## 7. Tự kiểm tra khi sửa file này
Bước 3 đến 5 đã đạt ngày 2026-12-26, trừ iframe. Fixture không commit: `?view=qa-plain`, `?view=qa-plain-empty` trên một trang có sẵn.
1. `shopify theme check --path .`: 0 error. `node tools/qa/naming.cjs check sections/main-page.liquid`: `FAIL=0`.
2. `node tools/qa/minify-stylesheet.cjs sections/main-page.liquid`: `minBytes` ≤ 500.
3. Bốn template ở mục 1: đúng 1 `h1` trong `main`, cả khi có và không có nội dung.
4. Ở 1440, cỡ chữ gốc 16px: `__inner` rộng 720, 960, 1336px theo ba lựa chọn.
   Chữ nội dung 16/24px ở 1440, 14/22px ở 375; h1, h2 gõ trong nội dung 18/26 và 16/24px (người dùng chốt 2026-12-26). Cỡ này đến từ class `sn-rich-text--large` truyền cho snippet `rich-text`; mô tả sản phẩm không dùng class này nên giữ 13/12px.
5. Bảng 8 cột, ảnh và iframe ở 320px: trang không cuộn ngang, chỉ bảng cuộn. Tắt tiêu đề và để trống nội dung: 0 phần tử `.s-main-page`.

Cập nhật tài liệu này khi: có số đo LCP, CLS, thêm template `page.*`, hoặc đổi setting.

## Câu hỏi mở
- Lý do chọn `medium` làm mặc định chưa được ghi nhận. Cần hỏi lead.
- Chuỗi `main_page.*` mới có tiếng Anh.
