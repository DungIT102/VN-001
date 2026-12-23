# apps.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/apps.liquid`
Liên quan: [_cart-apps-liquid.md](_cart-apps-liquid.md) · [custom-liquid-liquid.md](custom-liquid-liquid.md) · [home-liquid.md](home-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md) · `docs/plans/app-blocks.md` · `docs/tasks/app-blocks.md`

Section "Apps" (PRD-21a), viết tay. Nó chỉ làm một việc: cho merchant đặt khối của ứng dụng (`app block`: khối do ứng dụng cài vào store cung cấp) thành một section riêng, có lề khớp với phần còn lại của theme. Shopify đọc nó khi merchant chọn Add section, tab Apps.

## 0. Tóm tắt
| Hạng mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, có preset, chỉ nhận `@app` |
| Nơi dùng | Mọi template JSON mà merchant thêm vào; theme không đặt sẵn ở đâu |
| Mã PRD | PRD-21a |
| JS | Không |
| Setting | 1 (`full_width`) |
| Ngân sách CSS | Nằm trong tổng phần thêm của 21a: ≤ 1.150 B min, đo 1.142 B (Lịch sử `docs/tasks/app-blocks.md`) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: file thật, rồi Biên bản chốt ở `docs/plans/app-blocks.md` mục 1. Không generator.
- Ràng buộc cứng của Shopify (kế hoạch mục 3): schema phải có `@app` và một preset; **không được có `templates`**, kể cả trong `enabled_on` hay `disabled_on`; `@app` không nhận `limit`.

## 1. Vì sao có section này
- **Vấn đề.** Không có `apps.liquid` thì khi merchant đặt ứng dụng thành section, Shopify dùng khung bọc của nền tảng, không theo lề theme.
- **Giải pháp.** Section riêng, vòng lặp `{% render block %}` trong `div.s-apps`. Không có block thì không in gì, kể cả khung.
- **Ưu.** Lề và khoảng cách giống các section khác; khung rỗng không tạo khoảng trống.
- **Nhược.** Giá trị lề lặp với `.s-custom-liquid` ([custom-liquid-liquid.md](custom-liquid-liquid.md)); đã ghi đề xuất FR-PRD21a-1.
- **Cách khác** (Biên bản): cho mọi section nhận `@app`. Loại vì dễ vỡ bố cục, nhiều chỗ phải kiểm mà ít dùng.

**Vì sao ứng dụng nằm trong luồng trang, không ở lớp nổi riêng** (người dùng chốt 2026-12-23):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Trong luồng trang** | Không che gì; merchant kéo thả như mọi section | Ứng dụng nạp muộn ở trang chủ, trang sản phẩm, section Apps có thể đẩy phần bên dưới | **Chọn** |
| Nổi lên trên | Không đẩy bố cục | Che nội dung, có thể che nút mua | Loại |
| Setting chừa sẵn chiều cao | Giảm xê dịch nếu đặt đúng | Merchant khó hiểu, dễ đặt sai | Loại |
| Khung cao cố định, cuộn bên trong | Không xê dịch | Cuộn lồng nhau, cắt nội dung | Loại |

Ứng dụng dạng nổi (chat, popup) dùng `app embed` (phần nhúng toàn trang, bật trong Theme settings), không dùng section này. CLS (độ xê dịch bố cục) với ứng dụng thật **chưa đo**; nếu > 0,1 thì bàn lại việc chừa chiều cao.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Full width · `full_width` | Ứng dụng có chạm hai mép màn hình không | checkbox, mặc định **tắt** | class `s-apps--full` trên khung | Ngay |

Lý do có setting (kế hoạch mục 6): ứng dụng dạng dải cần tràn viền, dạng nội dung thì không; không setting toàn cục nào nói được điều đó.

## 3. Cấu trúc HTML
```
div.s-apps[.s-apps--full]          (chỉ khi section.blocks.size > 0)
  … markup do ứng dụng in (render block)
```
`div` vì section không biết bên trong là gì; ngữ nghĩa do ứng dụng quyết.

## 4. CSS: nhà của từng quy tắc
| Tầng | Quy tắc | Nhà |
|---|---|---|
| 4 | `.s-apps`: `max-width: var(--stf-page-width, var(--stf-container-xl))`, canh giữa, `padding: var(--stf-space-40) var(--stf-layout-padding)` | `{% stylesheet %}` của file |
| 4 | `.s-apps--full`: `max-width: none; padding-inline: 0` (vẫn giữ khoảng cách dọc) | như trên |
| 5 | Không có `{% style %}` | — |

## 5. JavaScript
Không có. Ứng dụng tự mang script của nó.

## 6. Khả năng truy cập
Khung không thêm landmark, tên hay điểm Tab. Khả năng truy cập bên trong khối là của ứng dụng, ngoài tầm theme.

## 7. Hiệu năng
0 request, 0 script. Ứng dụng có thể làm tụt điểm tốc độ, ngoài tầm theme (Biên bản).

## 8. Trạng thái
| Trạng thái | Hiển thị |
|---|---|
| Không có block | 0 phần tử, cao 0 px (AC-T01-02-N2) |
| Ứng dụng in rỗng | Khung vẫn có, cao bằng khoảng cách dọc (đọc code: điều kiện xét số block, không xét chữ in ra) |

## 9. Phạm vi ảnh hưởng
Không file nào khác gọi section này. **Chưa kiểm:** ứng dụng thật (AC-T03-N4 chờ người dùng), Firefox, WebKit.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Thêm section Apps không block: 0 `.s-apps` trên trang.
3. Có block, Full width tắt, 1440 px: lề trái, phải trong khung = `--stf-layout-padding`.
4. Bật Full width: khung có `s-apps--full`, lề ngang 0.
5. 320 px: `scrollWidth` = 320.
6. Schema: 0 khóa `templates`; `blocks` chỉ có `@app`.

Cập nhật tài liệu này khi: đổi setting, đổi lề khung, hoặc FR-PRD21a-1 được áp dụng.
