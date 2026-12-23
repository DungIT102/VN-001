# custom-liquid.liquid (section và block) — lý do, giải pháp, ưu nhược điểm

File: `sections/custom-liquid.liquid`, `blocks/custom-liquid.liquid`
Liên quan: [apps-liquid.md](apps-liquid.md) · [_cart-apps-liquid.md](_cart-apps-liquid.md) · [home-liquid.md](home-liquid.md) · [main-product-liquid.md](main-product-liquid.md) · [en-default-json.md](en-default-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · `docs/plans/app-blocks.md` · `docs/tasks/app-blocks.md`

"Custom Liquid" (PRD-21a), viết tay: một ô để merchant dán mã (của ứng dụng, hoặc HTML/Liquid tự viết). Hai file trùng tên, cùng logic: section dùng khi cần một dải riêng, block dùng khi chèn vào chỗ của section khác.

## 0. Tóm tắt
| Hạng mục | Section | Block |
|---|---|---|
| Phần tử gốc | `div.s-custom-liquid` | `div.b-custom-liquid` (`"tag": null`) |
| Nơi dùng | Mọi template merchant thêm | `home` (qua `@theme`), `main-product`, `_cart-apps` |
| Setting | `custom_liquid` (kiểu `liquid`) | như section |
| JS | Không | Không |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: hai file. **Sửa logic thì sửa cả hai**: phần `liquid`, điều kiện bảng và khóa dịch giống nhau.
- Block là block **công khai** (tên không có `_`): mọi nơi khai `@theme` đều nhận nó. Hiện chỉ `sections/home.liquid` khai `@theme` (Grep 2026-12-23); thêm nơi mới thì nó tự xuất hiện ở đó.

## 1. Quyết định

### 1.1 In mã thẳng, không `escape`
- **Vấn đề.** `escape` biến mã thành chữ, ô này mất tác dụng.
- **Giải pháp.** `{{ custom_code }}`.
- **Ưu.** HTML, Liquid, script của ứng dụng chạy được.
- **Nhược.** Mã sai hay độc chạy thật trên trang.
- **Vì sao chấp nhận** (kế hoạch mục 9): mã do merchant tự nhập nên tin cậy như code theme. **Đừng đưa dữ liệu khách nhập vào đây.**

### 1.2 Ô trống thì không in gì
- **Vấn đề.** Khung rỗng tạo khoảng trống, và làm vùng ứng dụng trong giỏ tưởng là có nội dung.
- **Giải pháp.** `strip` giá trị, chỉ in khi khác rỗng. Không in chữ giữ chỗ trong editor (nó làm vùng giỏ khác rỗng chỉ trong editor). Setting không có `default`.
- **Nhược.** Khi trống, merchant chọn khối ở cây bên trái. **Mã chỉ có script** (không có gì nhìn thấy) vẫn được coi là có nội dung nên khung vẫn để lại khoảng trống.

### 1.3 Mã có bảng thì khung nhận focus
- **Vấn đề.** Bảng rộng làm cả trang cuộn ngang. Cho khung cuộn thì người dùng bàn phím phải tới được khung đó (axe `scrollable-region-focusable`).
- **Giải pháp.** CSS `:has(table) { overflow-x: auto; }`. Khi mã (đã `downcase`) chứa `<table`, Liquid thêm `tabindex="0" role="group" aria-label` = `custom_liquid.table_label` ("Table, scroll sideways to see more").
- **Ưu.** Đo máy chủ in hai bảng, 320 và 1440: axe 0, Tab tới được, mũi tên cuộn được (Lịch sử task).
- **Nhược.** **Thêm một điểm dừng Tab cả khi bảng không tràn.** Bảng do script chèn sau thì Liquid không thấy.
- **Vì sao `group`, không `region`:** `region` là landmark, hai bảng cùng trang sẽ trùng tên.

### 1.4 Chỉ lo bảng, không lo mọi thứ rộng
- `pre` đã cuộn và `iframe` đã được giới hạn trong `base.css`. Giới hạn `:has(table)` để không cắt vòng focus của nội dung khác.
- **Bẫy: `div` đặt độ rộng cố định (ví dụ `width: 900px`) làm trang cuộn ngang** ở màn hẹp. Theme không chặn.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Code · `custom_liquid` | Mã in ra | kiểu `liquid`, không mặc định | toàn bộ nội dung khung | Ngay |

## 3. Cấu trúc HTML
```
div.s-custom-liquid | div.b-custom-liquid [shopify_attributes ở block]
  [tabindex="0" role="group" aria-label]     (chỉ khi mã có <table)
  … mã của merchant
```

## 4. CSS: nhà của từng quy tắc
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 4 | `.s-custom-liquid`: cùng khung trang với `.s-apps` (`--stf-page-width`, `--stf-space-40`, `--stf-layout-padding`); không có kiểu tràn viền | section |
| 4 | `.b-custom-liquid`: `width: var(--stf-b-custom-liquid-width, 100%)`, `margin-block-start: var(--stf-b-custom-liquid-margin-top, 0)` | block |
| 4 | `:has(table) { overflow-x: auto }` | cả hai |

**Nút chỉnh công khai của block** (nơi khác được đặt, chỉ block đọc):

| Biến | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-b-custom-liquid-width` | Độ rộng khối | `100%` | `.home__wrapper` ([home-liquid.md](home-liquid.md)) |
| `--stf-b-custom-liquid-margin-top` | Khoảng cách trên | `0` | `.main-product__info` ([main-product-liquid.md](main-product-liquid.md)) |

Biến kế thừa xuống mọi phần tử con: nếu sau này block trong hai nơi đó lại chứa Custom Liquid, nó cũng nhận giá trị này.

## 5. JavaScript
Không có.

## 6. Khả năng truy cập
Ngoài điểm Tab của bảng (mục 1.3), khả năng truy cập phụ thuộc mã merchant dán.

## 7. Hiệu năng
Theme thêm 0 request, 0 script. Mã dán vào có thể nặng, ngoài tầm theme. CSS của hai file nằm trong tổng phần thêm 21a: 1.142 B (≤ 1.150 B).

## 8. Trạng thái
| Nội dung ô | Hiển thị |
|---|---|
| Trống hoặc chỉ khoảng trắng | 0 phần tử |
| `{{ 'qa' \| upcase }} <b>ok</b>` | Chữ `QA` và một `<b>` (AC-T01-02-N2) |
| Chỉ `<script>` | Khung có, không thấy gì, vẫn có khoảng cách |
| Có `<table` | Khung cuộn ngang và nhận focus |

## 9. Phạm vi ảnh hưởng
`_cart-apps`, `main-product` (khai đích danh), `home` (qua `@theme`), khóa `custom_liquid.table_label`. Xem [impact-map.md](impact-map.md). **Chưa kiểm:** Firefox, WebKit; mã của ứng dụng thật.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Để trống ở cả section và block: 0 phần tử, cao 0 px.
3. Dán `<p>Test</p>`: thấy chữ; ở trang sản phẩm khối rộng bằng accordion (±1 px).
4. Dán bảng rộng, 320 px: `scrollWidth` = 320; Tab tới khung đúng 1 lần, mũi tên cuộn được, axe 0.
5. Dán đoạn không có bảng: khung không có `tabindex`.
6. So hai file: điều kiện `custom_code_lower contains '<table'` giống nhau.

Cập nhật tài liệu này khi: đổi setting, nút chỉnh công khai, điều kiện bảng, hoặc có thêm section khai `@theme` / `custom-liquid`.
