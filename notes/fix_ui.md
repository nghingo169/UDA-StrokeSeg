# Emergency Healthcare Dashboard Views · Bàn giao UI · PR6 radiologist-schedule

Cập nhật ngày 30/12/2026 theo giờ Việt Nam. Các round bên dưới giữ nguyên UTC của manifest.

**PR1–PR5 đã được người dùng duyệt. PR5 được duyệt ngoại lệ số lượng nút theo dữ liệu ở Home. Đã ghi baseline 5913/952. PR6 đang khảo sát radiologist-schedule.**

Người dùng tự chạy mọi lệnh terminal. Agent sửa file trong phạm vi được giao, đọc ảnh và báo cáo. Đưa lệnh cho người dùng khi cần. Không suy ra quyền cập nhật baseline hoặc bắt đầu PR mới từ một kết quả PASS.

## 1. Tiếp tục đúng mốc

- Đọc phần hiện hành này trước. Phụ lục A giữ bản bàn giao gốc đến Step 5 của PR1. Phụ lục B giữ toàn bộ yêu cầu Phase 2 từ `fix_ui.txt`. Các chỉ dẫn chờ PR2, số liệu “hiện tại” và câu hỏi cũ trong phụ lục A thuộc thời điểm PR1. Quyết định mới hơn dưới đây thay thế các mốc đó. Các safeguard còn hiệu lực.
- Đọc [AGENTS.md](../AGENTS.md), [PRODUCT](../apps/web/PRODUCT.md), [DESIGN](../apps/web/DESIGN.md), [design tokens](../apps/web/.impeccable/design-tokens.md), [design skills](../docs/design-skills.md), [verification](../docs/ui-verification.md), [fix plan](../docs/ui-fix-plan.md), [Step 5](../docs/ui-step5.md), [parity triage](../docs/ui-parity-triage.md) và [review log](../docs/ui-review-log.md). Đối chiếu artifact cùng round. Không chạy lại toàn bộ gate chỉ để tiếp nhận phiên.
- PR4 đã ghi baseline qua script. SHA-256 `ae412a63c23f896db456adb54482aa5ab5e2c0329f798546e4b7f40a8c2347be`. Hai lượt đo trước cập nhật cùng **6.018 ERROR / 952 WARN**. Đối chiếu totals và review-status sau cập nhật. Không chạy lại --update cho PR4.
- Giữ nguyên ảnh, manifest và log đã khớp. Đối chiếu quy trình downward-only rồi để người dùng chạy từ root lệnh cập nhật bên dưới. Chỉ ghi nhận cập nhật khi có dòng `Baseline updated artifacts/ui/baseline.json SHA-256 ...`, đúng tổng dự kiến, không regression và đã kiểm tra lại review-status. Nếu chỉ có `Comparison only`, baseline chưa được ghi. Đưa baseline giảm vào cùng PR. Không sửa tay, không tăng ngưỡng, không dùng baseline mới để che lỗi.

```powershell
node --experimental-strip-types scripts/ui-ratchet.ts --update
npm run ui:review-status
```

Lệnh Node trực tiếp đã ghi thành công ở PR2 và PR3. Trong môi trường này `npm run ui:ratchet -- --update` từng chỉ so sánh. Không chạy cả hai cách liên tiếp. Nếu kết quả thay đổi, dừng, giữ bằng chứng và điều tra trước khi chốt.

### PR7 · hod-home · Chuẩn bị đo trước sửa

Đo sau sửa, vòng 2026-12-30T15:43:55.866Z. Ratchet giảm 5532/952 xuống 5482/942, hod-home giảm đủ 50 ERROR, các route khác delta ERROR bằng 0. Lint 0, Login khớp pixel cả bốn kích thước. Baseline giữ nguyên. Bộ quy tắc gốc còn 8548 ERROR, 942 WARN và 474 regression, cần tách theo route trước khi kết luận nguyên nhân.

Đã xem contact sheet và 28 PNG gốc sau sửa. Cả bốn ảnh error chỉ còn một Retry. Tại 1024 và 390 các nhóm xếp dọc đều nhau. 1280 long vẫn có tên ở sidebar kéo xuống dưới khung. Trạng thái many vẫn ghi 1 open và 18 overdue. Chưa xác minh tương tác khi chỉ một nguồn lỗi. Parity buttons vẫn ERROR, chưa có ngoại lệ.

Trước sửa, 28 ảnh trong artifacts/ui/hod-home, 50 ERROR và 38 WARN. Đối chiếu Home của HoD, giữ thứ tự tiêu đề, bốn KPI, ca trễ và tải bác sĩ bên trái, hội chẩn, nghỉ phép và lịch bên phải.

| PNG | Quan sát trước sửa |
|---|---|
| 1440x900-default.png | Hai cột, một ca trễ và một bác sĩ. Hai nút cuối thẻ chỉ có vùng bấm cao 40px. |
| 1440x900-loading.png | Chỉ có Loading department trong nội dung, sidebar còn số 0 hội chẩn. |
| 1440x900-empty.png | Các KPI bằng 0 hoặc gạch ngang, thẻ lịch còn nút mở lịch. |
| 1440x900-error.png | Hai nút Retry tách xa nhau. |
| 1440x900-long.png | Tên xuống hai dòng ở tiêu đề, nhiều dòng ở sidebar. |
| 1440x900-one.png | Một phiên Chair - Live xuất hiện ở cả hội chẩn và lịch. |
| 1440x900-many.png | Ba dòng Reassign, KPI 18 overdue trong khi Open cases là 1. |
| 1280x720-default.png | Open my schedule sát cuối vùng nhìn, vai trò ở sidebar bị rút gọn. |
| 1280x720-loading.png | Không có KPI, Home vẫn được chọn. |
| 1280x720-empty.png | Không có đơn nghỉ, View consultations vẫn hiện. |
| 1280x720-error.png | Hai Retry và thông báo mất cập nhật escalation ở sidebar. |
| 1280x720-long.png | Tên ở sidebar kéo xuống dưới màn hình, lịch chạm đáy. |
| 1280x720-one.png | Một ca chờ 1h 42m, bác sĩ có 31 open. |
| 1280x720-many.png | Ba dòng ca trễ, sidebar hiển thị 18 hội chẩn. |
| 1024x768-default.png | Các thẻ xếp dọc sau hàng bốn KPI. |
| 1024x768-loading.png | Trạng thái tải nằm dưới thanh menu thu gọn. |
| 1024x768-empty.png | Bốn thẻ nội dung trống hiện tới Leave requests. |
| 1024x768-error.png | Hai thông báo lỗi căn giữa, mỗi thông báo một Retry. |
| 1024x768-long.png | Tiêu đề hai dòng, View consultations còn trong khung. |
| 1024x768-one.png | Khoảng cách trước Consultations nhỏ hơn khoảng giữa hai thẻ đầu. |
| 1024x768-many.png | Ba ca và một bác sĩ đẩy Join xuống sát đáy. |
| 390x844-default.png | KPI 2×2, nhãn Waiting for reassignment xuống dòng. |
| 390x844-loading.png | Loading department bên dưới thanh menu, không có thẻ. |
| 390x844-empty.png | Nút View consultations rộng hết phần trong thẻ. |
| 390x844-error.png | Hai Retry xếp dọc gây khó phân biệt. |
| 390x844-long.png | Tên dài đẩy KPI xuống dưới. |
| 390x844-one.png | Nút Reassign bên cạnh thời gian, NIHSS xuống dòng. |
| 390x844-many.png | KPI 1 open và 18 overdue cần đối chiếu dữ liệu. |

Sketch deviations — Sidebar 248px và padding 32px khớp. Số nút phụ thuộc ca chưa phân công, danh sách bác sĩ và đơn Pending. Mẫu default có một ca đã phân công, một bác sĩ và không có đơn chờ. Chưa duyệt ngoại lệ. Giữ nguyên dữ liệu và bộ đo.

Người dùng đã duyệt PR6 và chạy cập nhật baseline. Đã xác nhận artifacts/ui/baseline.json có 5532 ERROR / 952 WARN, SHA-256 d51ae76cdb509d48cad65c7e34943e55eac3f250801b0f6864128084eee54f12. Sau cập nhật, review vẫn đủ 812/812 (47 full, 765 inherited). PR7 chỉ xử lý hod-home. Mốc 50 lỗi trong kế hoạch cần đối chiếu với số đo hiện tại.

### PR6 · radiologist-schedule · Đã duyệt

#### 2026-12-30T15:00:09.533Z · Đã xác minh 812/812

- Người dùng chạy ui:review-status sau khi ghi log, xác nhận 812/812 gồm 47 full, 0 thumb, 765 inherited, 0 unreviewed. Đã mở và ghi 47 ảnh gốc 1280×720 trong docs/ui-review-log.md, mỗi dòng có SHA-256 và nhận xét riêng. Kết quả này thay số pending lúc chụp.
- Phạm vi 28 ảnh Schedule ở 1440×900, 1280×720, 1024×768 và 390×844 với default, loading, empty, error, long, one, many. Theo current rules, 381 → 0 ERROR, 28 WARN. Sidebar 248, padding 32, detail 392 px đều delta 0. Thứ tự header, toolbar, content khớp. Giữ hai nút chuyển tháng đã duyệt.
- Tổng hợp kiểm tra PR6 từ các lần người dùng chạy. Typecheck, build, ui:test, ui:roles 16/16 và HoD primitives 28/28 đạt. Build có cảnh báo url và kích thước chunk. Mobile 18/18 phiên trùng giờ có vùng chạm riêng, Join consultation đạt 9.64:1 ở summary và drawer. Không coi ui:check toàn dự án là PASS vì original rules còn lỗi. Chưa cập nhật baseline, chưa bắt đầu PR7.
- artifacts/ui/radiologist-schedule/1280x720-error.png có một Retry cạnh thông báo lỗi, lưới tuần trống hiện một phần thứ Năm ở mép cuộn, ngày 26 được chọn và cả hai bộ lọc bật. Ngoại lệ hai nút chuyển tháng đã được duyệt.
- Ngoài PR6, HoD Assignment báo ngưỡng dưới 0 khi ô nhập là 45. IT Home và Models lặp Unavailable unavailable. IT Home ngắt Open và Details. Worklist ngắt Priority và NIHSS. Consultation cắt Schedule. Ảnh radiologist-in-person chỉ lộ mép trên các nút cuối hộp thoại, cần kiểm tra khả năng cuộn tới nút khi xử lý route này.

- Sau khi đặt viewport trước khi tải Login và gọi settle sau hover trong scripts/ui-login.ts, người dùng chạy ui:login và ui:check. Login khớp pixel 4/4 ở cả hai lần. Chưa xác định nguyên nhân chênh lệch trước đó. Ảnh đầu tiên vẫn quyết định kết quả, ảnh bổ sung chỉ dùng để chẩn đoán.
- ui:lint 0, ui:test cả hai bộ PASS, HoD primitives 28/28. Ratchet 5913 → 5532 ERROR (−381 ở radiologist-schedule, các route khác delta 0), 952 WARN, parity 55. Original rules 8568 ERROR, 952 WARN, 473 regressions. ui:check vẫn có điều kiện trả mã lỗi theo original rules.
- Manifest mới đủ 812 key, 765 inherited và 47 pending gồm 10 HoD, 26 IT, 11 Radiologist (1 Schedule). Giữ manifest này để review. Baseline vẫn 5913/952. Chưa sang PR7.

#### 2026-12-30T14:39:07.666Z · Sau sửa contrast · BLOCKED

**Xác minh tiếp theo trên cùng manifest** — Người dùng đã chạy ui:review-status, xác nhận 812/812 (43 full, 0 thumb, 769 inherited, 0 unreviewed). Ba lần ui:login độc lập đều exit 0, khớp từng pixel ở cả bốn viewport (12/12). Chỉ còn điều tra chênh lệch Login 1440×900 trong ui:check. Chưa xác định nguyên nhân và chưa cập nhật baseline.

- Mốc mới nhất thay cho kết quả trước. Người dùng duyệt ngoại lệ parity hai nút chuyển tháng. Chưa duyệt PR6. Giữ baseline PR5 5913 ERROR / 952 WARN.
- Người dùng chạy typecheck, build, ui:test và ui:roles (16/16) thành công. Build cảnh báo url externalized và chunk lớn. Lint 0, HoD primitives 28/28. Ratchet 5913 → 5532 (−381, toàn bộ ở radiologist-schedule), WARN 952, parity tổng 55. Original rules 8568 ERROR / 952 WARN, 473 regressions.
- Mobile 390×844 thứ Bảy 14:30 đạt 18/18 vùng chạm riêng 147.9375 × 44 px. Join consultation đạt 9.64:1 ở summary và drawer phiên 1, 9, 18. Đã xem và ghi 7 ảnh bổ sung trong artifacts/ui/checks/schedule-mobile, ngoài manifest.
- Đã ghi nhận xét full cho 43 PNG mới (10 HoD, 19 IT, 14 Radiologist gồm 9 Schedule) trong docs/ui-review-log.md. Đã xác minh 43 full, 769 inherited, 0 pending.
- Login 1440×900 changed trong ui:check, ba viewport còn lại khớp. Hai ảnh thẻ 474×519 khác 309 pixel, chênh tối đa 2 mức mỗi kênh RGB. Chưa xác định nguyên nhân. Lưu ảnh lỗi trước khi chạy riêng ui:login. Giữ so sánh tuyệt đối.
- Theo dõi ngoài PR6 ở 1280×720. HoD Assignment hiển thị 45 phút nhưng báo dưới 0. IT Home ngắt chữ Open, IT Audit và Schedule vẫn trống trong many ở vùng thấy được. Radiologist Worklist ngắt Priority và NIHSS, Consultation cắt tiêu đề Schedule.

#### Sau kiểm tra mobile · chờ xác minh drawer

- 390×844, thứ Bảy 14:30, 18/18 lần chạm đúng mã theo thuộc tính DOM. Mỗi nút 147,9375 × 44px. Contrast Join ở summary và drawer cùng đạt 9,64:1. Typecheck, build, ui:test, ui:roles 16/16 đạt, lint 0 trước sửa drawer.
- Đã xem 5 ảnh riêng ngoài manifest. Drawer có chữ viết tắt và các nút sát nhau, tiêu đề chỉ có mã ca. Đã thêm gap 8px và mã phiên hiển thị, thay kiểm tra thuộc tính DOM bằng kiểm tra nhãn hiển thị của cả 18 phiên. Chờ chạy lại mobile, các test và full gate. Chưa cập nhật baseline.

#### Sau round 2026-12-30T14:02:54.762Z · chờ kiểm tra tương phản và thao tác chạm

- Người dùng xác nhận 812/812 (76 full, 736 inherited, 0 pending) trước sửa màu và duyệt riêng ngoại lệ parity cho hai mũi tên chuyển tháng. Giữ kết quả comparator. Chưa duyệt baseline PR6.
- Đã sửa màu primary ở summary và drawer trong radiologist-portal.css, dùng rad-primary và cung cấp mã phiên của drawer trong ShiftCalendar.tsx. Chưa có số đo sau sửa.
- Chạy `node --experimental-strip-types scripts/ui-schedule-mobile.ts` từ thư mục gốc. Kiểm tra 18 phiên thứ Bảy 14:30 trong many, vùng bấm, mã phiên sau chạm và tương phản. Xem ảnh riêng tại artifacts/ui/checks/schedule-mobile trước khi chạy lại các gate. Giữ baseline PR5.

#### 2026-12-30T14:02:54.762Z · chờ xác minh review và sửa tương phản

- Người dùng chạy ratchet 5913 → 5532 ERROR, 952 WARN giữ nguyên. Toàn bộ −381 ở radiologist-schedule. 28 ảnh (1440×900, 1280×720, 1024×768, 390×844 × default/loading/empty/error/long/one/many) còn 0 ERROR, 28 WARN. Original rules riêng 8568 ERROR, 952 WARN, 473 regressions. Giữ baseline PR5.
- Đã xem và ghi 76 ảnh gốc vào docs/ui-review-log.md (8 HoD, 23 IT, 45 Radiologist). Chạy ui:review-status trước khi chụp lại để xác nhận 76 full, 736 inherited, 0 pending. Lượt 13:22 đã xác nhận 3 full, 61 thumb, 748 inherited, 0 pending.
- Người dùng đã báo typecheck, build, ui:test, ui:roles 16/16 và lint 0. Login chạy riêng khớp 4/4 sau lần lệch 1440. Đoạn log mới nhất không có kết quả Login của lượt 14:02.
- Sketch deviations — sidebar 248, padding 32, detail 392 đều delta 0. Order không còn báo lỗi. Buttons vẫn ERROR do hai nút chuyển tháng sau năm nút đúng thứ tự. Đề xuất giữ điều hướng tháng, chưa được duyệt. Không đổi comparator.
- Open questions — 1440x900-default.png có chữ Join consultation sáng trên nền xanh nhạt. Kiểm tra cascade và dùng token chữ tối của primary. 390x844-many.png cùng hash với one và default, chỉ thấy thứ Hai và một phần thứ Ba. Cần xem sau khi cuộn đến thứ Bảy 14:30 để xác minh các phiên trùng giờ. Theo dõi riêng Worklist ngắt chữ và Consultation cắt tiêu đề Schedule ở 1280.

**Cập nhật xác minh lượt 2** — Người dùng xác nhận typecheck, build, ui:lint (0), ui:test (synthetic và ratchet), ui:roles (16/16, gồm Schedule keyboard và drawer focus) đều PASS. Build vẫn cảnh báo module url và kích thước chunk. ui:login độc lập khớp pixel 4/4, chưa xác định nguyên nhân lệch 1440 ở lượt trước. Review round 2026-12-30T13:22:25.549Z xác nhận 812/812 (3 full, 61 thumb, 748 inherited, 0 pending) cho lượt 1. Chờ ui:check, ui:ratchet so sánh, parity và review round mới sau thay đổi panel. Baseline giữ 5913/952.

- Round 2026-12-30T13:22:25.549Z, đã xem và ghi 64 ảnh vào docs/ui-review-log.md (3 full, 61 thumb). Chờ ui:review-status xác nhận hash trước khi chụp tiếp. Login 1440×900 có 309 pixel RGB khác trên thẻ 474×519, độ lệch kênh tối đa 2/255. SHA-256 ảnh thực tế e3c2fff87bb2ecbc9d5130f2cf361f4ba0b8d20e55ef91b070d9c9b39add5f43. Chưa rõ nguyên nhân, giữ kiểm tra tuyệt đối và ảnh chuẩn.
- Sketch deviations — notes/sketch/UDA-StrokeSeg - Radiologist/My schedule.png có 5 ngày và dòng thời gian phiên Live bị cắt. Giữ 7 ngày, cuộn nội vùng, lịch tháng, bộ lọc, drawer và dữ liệu thật. Có summary khi ngày được chọn có phiên, ưu tiên Live. Join consultation ở summary chỉ cho phiên Live. Open MRI study chỉ hiện khi có hồ sơ trong danh sách đã tải thành công. Không mô phỏng quyền nếu thiếu ca. Cần kiểm tra thêm các nút lịch tháng trong parity.
- Đã sửa ShiftCalendar.tsx, RadiologistPortal.tsx, radiologist-portal.css, WeekGrid.tsx và scripts/ui-roles.ts. Dùng --ds-detail-width cho cột desktop, gắn header/toolbar/detail, thay ký tự tuần bằng nhãn chữ, bổ sung ID sự kiện và tên truy cập chứa ID ca, sửa Back to worklist về Worklist. Chờ typecheck, build, lint, ui:test, ui:roles, Login và đo lại. Chưa cập nhật baseline.

#### PR6 · lượt 1

**2026-12-30T13:22:25.549Z** — Người dùng xác nhận 28/28 capture Radiologist Schedule có tổng 0 ERROR và 28 WARN. Ratchet 5913 → 5532 ERROR, 952 WARN, chỉ radiologist-schedule giảm 381. HoD và IT Schedule giữ 0 ERROR, Physician Schedule giữ 297. Lint 0. Original rules riêng có 8520 ERROR, 952 WARN và 473 regressions. Baseline vẫn 5913/952.

- Login 1440×900 changed, ba viewport khác khớp pixel. Giữ ảnh so sánh trước khi chạy lại. Chưa xác định nguyên nhân. Chưa có output ui:roles sau thay đổi trong lượt này.
- 748 inherited, 64 pending, 0 missing keys. Đã xem contact sheet Schedule và ảnh gốc 1440x900-default (ngày 26 được chọn trên lịch tháng, lưới chỉ hiện tới một phần thứ Sáu), 1024x768-many (đã thấy Sat 26 · today), 390x844-error (Retry tách khỏi lưới). Chờ đối chiếu hash để ghi log.
- Parity còn thiếu detail và toolbar, danh sách nút khác board. Sidebar 248 và padding 32 đúng. Chưa duyệt ngoại lệ. Không thay đổi quyền mở MRI hoặc tham gia hội chẩn.

- Trước sửa, ui:roles 16/16 PASS gồm Tab qua 7 ngày, Enter mở chi tiết, Escape trả focus. TSV phân loại đủ 381 lỗi gồm 147 control và 147 target của week-date, 84 control của week-entry và 3 target của Retry.
- ShiftCalendar.tsx dùng WeekGrid timetable để tách slot theo thời lượng khỏi nút mở sự kiện. WeekGrid.tsx và week-grid.css hỗ trợ tiêu đề tương tác với nhãn bám khi cuộn, control dùng --workspace-control và mở rộng vùng bấm theo token trên desktop. Retry dùng rad-head-actions và khoảng cách trạng thái trong radiologist-portal.css. Giữ nguyên dữ liệu, điều kiện tham gia, đo lường và baseline.
- Chạy lại typecheck, build, ui:lint, ui:test, ui:roles và đo bằng ui:check. Kiểm tra các route dùng chung WeekGrid, nhất là HoD, trục giờ và ngày khi cuộn, 18 lịch trùng giờ, vùng bấm và focus. Chưa kết luận số lỗi sau sửa. Parity toolbar, detail và action vẫn mở. Chưa duyệt PR6.

- Người dùng xác nhận `node --experimental-strip-types scripts/ui-ratchet.ts --update` đã hạ baseline từ 6018/952 xuống 5913/952. SHA-256 `cdd516248c651c45c84b1655600cd1bc6d6a75981dbc6aff99816536d6c57fce`. Review sau cập nhật 812/812, 53 full, 759 inherited. Lần gọi qua npm trước đó chỉ so sánh.
- TSV trước sửa gồm 231 control và 150 target. Mẫu week-date rộng 152, cao 41,1875 so với vùng bấm yêu cầu 44. Cần tách theo selector để xác nhận các nhóm còn lại. Parity sidebar 248 và padding 32 delta 0, thiếu detail 392 và toolbar, khác các nút điều hướng và hành động hội chẩn. Chưa thay đổi ứng dụng hay comparator.
- Ảnh artifacts/ui/radiologist-schedule/1280x720-error.png có Retry sát đầu lưới. 1024x768-many.png có viền chọn sau thứ Sáu, nhãn thứ Bảy chưa hiện trong vùng nhìn thấy. Đã thêm kiểm thử Tab, Enter, Escape và trả focus trong scripts/ui-roles.ts, chờ người dùng chạy.
- Mốc trước sửa là 381 ERROR và 28 WARN trên 28 ảnh. Đã xem artifacts/ui/contact/radiologist-schedule.png, sau đó artifacts/ui/radiologist-schedule/1440x900-default.png và 390x844-error.png trong cùng thư mục route. Desktop hiện trọn thứ Hai đến thứ Năm, một phần thứ Sáu, ngày 26 được chọn ở lịch tháng bên phải. Mobile có hai ngày đầu tuần, nút Retry sát tiêu đề lưới. Cần đo khả năng cuộn tới ngày và giờ còn lại, đối chiếu TSV, parity và board trước khi kết luận.

### PR5 · radiologist-home · đã duyệt

#### PR5 · 2026-12-30T02:16:01.759Z · Đã duyệt ngoại lệ theo dữ liệu và cho phép hạ baseline

Người dùng chạy `npm run ui:roles` và xác nhận 15/15 PASS. Hai ca bổ sung trong `scripts/ui-roles.ts` chỉ thay phản hồi GET danh sách studies trong từng trang test, mỗi ca có thêm một hồ sơ không phải draft. Cả hai hiện 3 Review và 3 Continue. Với 3 draft, không có View all drafts và Continue thứ hai mở đúng ID trong reading mode. Với 4 draft, View all drafts mở Worklist với ô tìm kiếm trống và đúng 4 ID draft. Không sửa dữ liệu audit, không chụp lại ảnh. Hai ca này xác minh hành vi, không đo lại parity hay layout khi có draft.

Phạm vi PR5 chỉ gồm radiologist-home. RadiologistPortal.tsx và radiologist-portal.css đã thay action lịch ở header bằng Open my schedule trong Next on my schedule, đổi Join meeting thành Join, gom Retry và phân biệt lỗi tải với danh sách draft trống. Giữ vùng bấm theo token và padding sẵn có của main. scripts/ui-test.ts bổ sung kiểm tra vùng bấm label. Không sửa measure.ts. Bằng chứng ảnh nằm trong docs/ui-review-log.md. Tương phản tính từ token muted #C4C6C3 trên #161719 là 10,43:1. Chưa có xác nhận kiểm tra bàn phím riêng cho hai hành động draft. Ngoại lệ chỉ áp dụng số lượng Review, Continue và View all drafts theo dữ liệu, giữ kết quả parity gốc.

Latest handoff supersedes the earlier round below. User ran the checks. Current ratchet passed, 6018 → 5913 errors (−105), warnings unchanged at 952. Baseline unchanged. Original rules diagnostic reported 8604 errors, 952 warnings and 474 regressions. Lint 0, Login pixel-identical at all four widths, overall parity count 55.

Each Radiologist route below has 28 captures and 28 warnings across 1440×900, 1280×720, 1024×768 and 390×844, covering default, loading, empty, error, long, one and many.

| Route | Errors | Delta |
| --- | ---: | ---: |
| radiologist-home | 0 | −21 |
| radiologist-worklist | 0 | 0 |
| radiologist-reports | 141 | −68 |
| radiologist-consultation | 192 | −16 |
| radiologist-schedule | 381 | 0 |

**Sketch deviations** — Worklist PASS with sidebar 248, padding 32 and detail 360, all deltas zero. Home sidebar 248 and padding 32 also match. Home buttons remain ERROR. The board shows three Review, three Continue, View all drafts, Join, View consultations and Open my schedule. The default capture shows one Review and the last three actions. It has one pending study and zero drafts. The many Worklist also shows zero drafts despite 18 pending. The separate 3- and 4-draft tests passed. Proposed deviation covers only the data-dependent action counts. Keep the comparator and real action conditions intact.

**Visual review PASS** — User confirmed ui:review-status for 2026-12-30T02:16:01.759Z. All 812 captures accounted for, 53 full, 0 thumb, 759 inherited, 0 unreviewed. The full observations in docs/ui-review-log.md cover 12 HoD, 21 IT and 20 Radiologist captures under artifacts/ui/<route>/<viewport>-<state>.png. Baseline remains at PR4.


**Open questions** — Worklist at 1280×720 breaks words in default, one, long and many despite zero measured errors. Priority and NIHSS fit at 1440×900 many. Consultation cuts the schedule header at the table edge. Check HoD assignment validation against the displayed 45-minute threshold and the message about values below zero. Review IT table wrapping. Keep unresolved findings open.

#### Sau review 2026-12-30 · PR5 vẫn BLOCKED

- Đã ghi nhận xét cho 73 PNG của round 2026-12-29T18:26:46.483Z trong docs/ui-review-log.md. Chạy ui:review-status trước khi chụp lại để xác nhận hash. Giữ baseline PR4 6018 lỗi / 952 cảnh báo.
- TSV Home có 28 lỗi edge trên cả 4 viewport × 7 trạng thái. Đã chuyển data-ui-region="content" từ grid không padding lên main có padding. Không thêm lớp padding thứ hai.
- Đính chính số liệu Worklist theo TSV hiện có. 5 capture có 106 viewport, 5 alignment-X và 1 target (search 42/44 ở 1280×720 many). Ratchet báo 13 regression toàn bộ, cần đối chiếu lại theo key. Root lệch lên 121–351px. Đã reset cuộn khi đổi trang Radiologist để kiểm chứng giả thuyết giữ vị trí cuộn. Đo lại cả Reports vì ảnh bị cắt đầu trang.
- Sketch deviations — Worklist PASS. Home sidebar 248 và padding 32 đều delta 0. Buttons vẫn ERROR vì default chỉ có một ca Review và không có draft, trong khi board có ba Review, ba Continue và View all drafts. Giữ hành động theo dữ liệu thật. Kiểm tra lại với nhiều draft trước khi chốt.
- Open questions — IT có chữ Open bị ngắt và Unavailable unavailable. Theo dõi riêng. Chưa chạy gate sau sửa, chưa đổi baseline hoặc quy tắc đo.

#### 2026-12-29T18:26:46.483Z · BLOCKED

- Người dùng đã chạy lại ui:test thành công ở cả hai bộ test. ui:roles 13/13, lint 0, Login khớp pixel 4/4, HoD primitives 28/28.
- ui:check và ui:ratchet cùng ghi nhận 6018 → 6137 ERROR, 952 WARN, 13 trường hợp tăng lỗi. Home tăng 7 ở 390×844, Worklist tăng 112 ở 6 trường hợp. Các route còn lại có delta tổng bằng 0. Parity toàn bộ 55. Original rules 8827 ERROR, 952 WARN, 481 regressions.
- 812 ảnh, 739 kế thừa, 73 chờ duyệt gồm 28 Home của Radiologist và 45 ảnh khác. Không thiếu key. Giữ baseline PR4.
- Worklist 1280×720 default bắt đầu ở phần triage, tiêu đề trang ngoài khung và Priority, NIHSS bị ngắt giữa chữ. Home 390×844 default có lưới 2×2, nút View consultations nằm một phần dưới mép ảnh. Cần đối chiếu rule, selector và số đo trước khi kết luận nguyên nhân.

- Sau sửa, typecheck PASS sau khi chỉnh bộ lọc lịch. Home kiểm tra thành viên theo user ID hoặc employee ID, bỏ invitation chưa chấp nhận, phiên hủy và khoảng thời gian không hợp lệ. Build, lint và roles 13/13 đã qua ở lượt trước chỉnh lịch. Cần xác minh lại bản cuối.
- ui:test từng đo search 160×42 trên ngưỡng 44. Probe y=51.5 thuộc label kế tiếp bắt đầu ở y=52 theo hit-test. Fixture có thêm khoảng đệm dưới để probe nằm trong label. Giữ measure.ts và giới hạn cộng 2px mỗi phía. Bỏ trace tạm, thêm ca âm 42px và click mép dưới. Đang chờ người dùng chạy lại, chưa chốt PR5.

- Người dùng yêu cầu tiếp tục PR5 ngày 30/12/2026. TSV có 21 lỗi target ở View consultations [149.53125,40,44]. Sidebar 248 và padding 32 PASS. Parity buttons ERROR. Board có Review ×3, Continue ×3, View all drafts, Join, View consultations và Open my schedule. App đang có My schedule, Review, Join meeting và View consultations. Tách chênh lệch dữ liệu khỏi lỗi caption và thứ tự. Không chèn ca hoặc draft giả, không đổi gate.
- Đã xem `artifacts/ui/contact/radiologist-home.png` (28 capture), ảnh gốc `1440x900-default.png` và `390x844-error.png` trong thư mục route. Desktop có 4 chỉ số, Priority cases và Pending drafts bên trái, Consultations, Recently signed và Physician feedback bên phải. 1024px xếp các panel thành một cột. Mobile chia chỉ số thành hai cột.
- Trước sửa, desktop hiện hai khối Retry và trên mobile Priority cases chiếm nhiều chiều cao. Pending drafts báo “No unfinished drafts.” dù studies tải lỗi. Đã xem thêm ảnh gốc 1440x900-error.png.
- PR4 đã xác nhận totals 6.018 ERROR và 952 WARN sau update. PR5 đang chờ kiểm tra local. Đã sửa RadiologistPortal.tsx và radiologist-portal.css trong phạm vi Home. Dùng nhóm action có sẵn cho vùng bấm, đổi Join, chuyển Open my schedule vào Next on my schedule, dùng một Retry cho các nguồn lỗi, giữ phần thành công. Kiểm tra kiểu status và invitation_status, đối chiếu điều kiện lịch với ShiftCalendar, kiểm tra các test tìm caption cũ. Chưa có số đo sau sửa. Không đổi fixture, parity hay baseline để bù số lượng Review/Continue theo dữ liệu.

## 2. Quyết định xuyên suốt từ Step 0 đến Step 5

Step 0 lập kế hoạch theo nguyên nhân chung, kiểm kê override, tạo contact sheet, manifest, review-status và ratchet theo từng key. Step 1 giữ môi trường offline. Step 2 là mốc đo trước sửa. Người dùng đã duyệt triage Step 3 và 4. Step 5 sửa theo thứ tự measure, shell, controls, states, viewer. Bảng đo từng bước và danh sách route thuộc PR2–PR13+ nằm tại phụ lục A, mục 4–7.

### Các quyết định triage đã duyệt

- **Selection** dùng chung `--ds-selection-fill` và `--ds-selection-edge`. Kiểm tra nguồn khai báo CSS và chỉ chấp nhận tham chiếu token đã khai báo. Giá trị màu tình cờ trùng không đủ.
- **Radius** của sidebar nav và control là 6px, context card và panel 8px. Chỉ nút Review trong context card của sidebar được dùng 999px. Control có border 1px.
- **Panel** chỉ dùng token 360 / 392 / 400px. Consultation desk và meeting rail 400px. Chuẩn hóa Reading station clinical panel từ 424,08px về 400px. Sidebar desktop 248px.
- **Overlap** tính phần thực sự nhìn thấy sau khi cắt theo vùng cuộn. Tách painted rect và hit area. Giữ kiểm tra 16 popup thông báo đè tab, 4 nút hiện mật khẩu đè input và đo lại 28 cặp chưa tái hiện. Không loại lỗi chỉ vì nằm trong vùng scroll.
- **Touch target** giữ visual 40px desktop, 44px ở ≤390px hoặc coarse pointer. Sửa spacing trước khi mở rộng vùng bấm bằng `::after` trên fine pointer. Đo cả `hit-overlap`. Từng có phương án làm va chạm tăng từ 77 lên 756.
- **Parity** sửa mapping và cách trích xuất khi đo sai. Giữ lỗi lệch cấu trúc thật như sidebar thiếu ở HoD Minutes và cột Action dư ở IT Ops. So width, padding, thứ tự region, cột, nội dung tab và nút với tolerance 4px cho kích thước. Pixel diff sketch chỉ gợi ý. Login vẫn phải pixel-identical.
- **Mobile** dùng drawer ở ≤1024px có focus trap, Escape và trả focus. Bảng và lịch tuần cuộn nội bộ với dấu hiệu còn nội dung bên phải. Không cuộn ngang toàn trang. Giữ gate `unreachable-y` cho nội dung bị cắt không thể tới được, đặc biệt Home, danh sách, lịch và hội chẩn ở 390px.

### Safeguard và giới hạn triển khai

- Chỉ dùng mock offline, localhost được phép, frozen clock, font sẵn sàng, reduced motion, scrollbar ổn định và Playwright Chromium có guard. Giữ `scripts/ui-network.ts`, `scripts/ui-preflight.ts`, `scripts/ui-env.mjs`. PowerShell cha cần có `POWERSHELL_TELEMETRY_OPTOUT=1` và `DO_NOT_TRACK=1` trước khi mở shell chạy preflight. Không tự retry lệnh bị chặn, bật telemetry, đổi sandbox, firewall, allowlist hay cho phép `dc.services.visualstudio.com`. Không chạy xác minh nếu browser hoặc dữ liệu cần thiết không khả dụng.
- Thứ tự bằng chứng là số đo render và ảnh đã xem, DESIGN/PRODUCT, sketch tương ứng, sau cùng mới đến lời khuyên skill. Không sửa sketch. Ghi lỗi board vào Sketch deviations và xung đột vào Open questions. Không đoán khi có xung đột.
- Giữ token, type scale, sidebar và hành vi lâm sàng ở phụ lục A mục 2 và phụ lục B. Không tự sửa token toàn cục, font stack hay sidebar template. Be Vietnam Pro 400/500/600, số liệu dùng tabular numerals và slashed zero. Chỉ dùng spacing 4/8/12/16/24/32/48/64/96, flex/grid gap, border 1px và component chung. Không inline layout, magic number, margin hack, absolute layout, màu thô, `!important`, hiệu ứng trang trí hay component trùng.
- Chuyển động workspace chỉ fade GSAP 180ms power2.out cho panel, notice, drawer. Đăng ký plugin một lần, scope context/matchMedia, cleanup bằng revert, reduced motion hiển thị ngay. Không animate MRI, overlay, slice, sequence, nhập liệu hoặc phép đo.
- Không đổi rule, fixture, selector, coverage hoặc tolerance để biến lỗi thật thành PASS. Giữ riêng kết quả current rules và original rules. Không reset, clean, stage hàng loạt hoặc ghi đè thay đổi khác của người dùng.

## 3. Lịch sử xác minh và quyết định từng PR

| Mốc | Current ERROR | WARN | Parity toàn bộ | Original rules ERROR / regressions | Duyệt |
| --- | ---: | ---: | ---: | --- | --- |
| PR1 viewer, ui:check | 6.809 | 962 | 57 | 9.209 / chưa xác nhận | Đã duyệt theo ngoại lệ Mục 8 |
| PR2 | 6.613 | 952 | 57 | 9.118 / 458 | Đã duyệt |
| PR3 | 6.282 | 952 | 56 | 8.891 / 452 | Đã duyệt |
| PR4 | 6.018 | 952 | 55 | 8.688 / 470 | Đã duyệt, đã ghi baseline |

PR1 viewer có lượt ratchet riêng 6.808/962. Baseline thực tế đầu PR2 là 6.809/952 theo output người dùng. Giữ riêng các mốc này. Không có bằng chứng về SHA của baseline trung gian đó. Mốc 74.903/1.913 và SHA trong phụ lục A là baseline gốc.

### PR1 · Shared foundation

Người dùng chốt theo ngoại lệ Mục 8 và cho phép mở PR2. Gallery đầy đủ chưa có bằng chứng đạt tiêu chí ban đầu. Bộ HoD primitives 28 capture được báo cáo riêng. Các lỗi đặc thù còn lại đã giao theo PR trong fix plan. Ngoại lệ chỉ áp dụng cho PR1. Từ PR2, mỗi route thuộc phạm vi phải đạt 0 ERROR ở toàn bộ viewport và state. Các điểm tồn tại ở mục 8.5 phụ lục A vẫn cần đối chiếu khi đến PR sở hữu.

### PR2 · hod-cases · đã chốt ngày 29/12/2026

- Phạm vi Department cases và flow Reassign. HoD chỉ được đổi người đọc trước sign-off. Giữ draft và mask revision, kiểm tra đủ form trong dialog mobile. `hod-cases` 28 ảnh và `hod-reassign` 4 ảnh đều 0 ERROR, parity PASS.
- Hit testing nhãn search/select liên kết được chụp ngay trước khi mở native modal. Chỉ dùng lại một lần cho cùng field, label, viewport và tọa độ không đổi. Thiếu snapshot, thay hoặc di chuyển element, hay có vật cản trước dialog thì vẫn fail. Giữ nguyên original rules. Sửa select mobile.
- Lượt 04:43:23.906Z ngày 29/12 đo 6.618/952, ui:check ghi `hod-decision` 390×844 tăng 26 → 27 dù ratchet riêng không báo. TSV chỉ ra focus ring textarea ở hai Decision tại 390/1024/1440. Sửa focus tức thì cho textarea trong vote panel gồm cả poll composer và conclusion, bỏ class conclusion dư. Giữ focus cho password cả khi reveal ở sign-off. Bổ sung ngữ cảnh field cho keyboard diagnostics, không nới điều kiện. Ảnh resting không chứng minh focus bàn phím.
- Round `2026-12-29T05:02:49.089Z` có 1 full, 28 thumb, 783 inherited, 0 unreviewed. Hai lượt current rules cùng 6.613/952, không regression. Delta `hod-cases` −107, `hod-reassign` −81, `hod-decision` −3, `radiologist-decision` −4, `radiologist-sign-off` −1, còn lại 0.
- Typecheck, build, ui:test được người dùng xác nhận PASS. Login 4/4, roles 13/13, HoD primitives 0/28 lỗi, lint 0. Đã cập nhật baseline, SHA-256 `d2b5df321d22847d136297c64bfd051bf6ec88cfd391db340bcbe84b085b2786`.

### PR3 · radiologist-worklist · đã chốt ngày 29/12/2026

- Người dùng chọn khớp sketch, bỏ nút Refresh studies và thao tác mở trực tiếp khi click một lần vào mã ca. Chọn ca để preview, mở bằng Start reviewing hoặc double-click. Giữ Filter worklist, retry, reload khi quay lại, search, sort, phân trang và các trạng thái dữ liệu. Không xóa Refresh ở màn khác theo quyết định này.
- Khi sửa hoặc chạy e2e, kiểm tra các tham chiếu cũ `.rad-study-link` ở consultation-desk.cjs, report-display.cjs, report-workspaces.cjs, retained_web.cjs. Xác minh chọn đúng ca và mở đúng ca với `.rad-study-select` và Start reviewing hoặc double-click. Không suy ra các script riêng này đã chạy chỉ từ ui:roles.
- Ban đầu 331 lỗi gồm 103 target, 80 numerals, 120 control, 28 edge. Sửa vùng bấm, tab, pager, số và padding kết quả. Round 05:44:26.704Z còn 30 lỗi ở triage 390×844 gồm 15 uneven-Y, 15 scale-Y với gap [4, 9.5]. Parity đã PASS.
- Round `2026-12-29T06:04:30.735Z` xác nhận 28 ảnh, 0 ERROR, parity PASS. Hai lượt cùng 6.282/952, chỉ route này −331. Lint 0, Login 4/4. Ban đầu 775 inherited và 37 pending. Người dùng xác nhận 0 unreviewed rồi duyệt PR3. Baseline đã ghi, SHA-256 `f852ef7c3063811628e82a6a75affd750df36931bfee668fd19274b46d03eb89`.

### PR4 · hod-schedule · đã xác minh, đã duyệt, đã ghi baseline

- Phạm vi lịch HoD. Giữ hành vi WeekGrid ở Physician, IT và Radiologist. Giữ chọn lịch, thời lượng, các lane khi trùng lịch, Today, Previous week, Next week, Selected, Upcoming, Join consultation và Open MRI study chỉ đọc. Khi quay lại từ MRI giữ luồng lịch. Phân biệt loading, error có retry, empty và có dữ liệu.
- Trước sửa 264 lỗi gồm control 168, target 24, covered 12 và spacing 60 (uneven-X 16, scale-X 16, scale-Y 16, uneven-Y 12). Parity sai vì thiếu toolbar trong thứ tự vùng và Upcoming bị tính như action bổ sung. Mục tiêu header → toolbar → content, sidebar 248px, padding 32px, detail 392px. Giữ chức năng chọn sự kiện.
- Round `2026-12-29T06:45:20.745Z` parity PASS nhưng hai lượt đo 6.315/952, +33, 14 regression theo key. Không chốt. Chi tiết 17 unreachable-y ở trục giờ, 42 container-clip-Y, 154 container-clip-X ở hàng ngày và 84 control ở Upcoming. Sau sửa cuộn và cấu trúc appointment, còn 84 numerals ở `.hd-appointment > button`, gồm 1 ở mỗi default/long/one và 18 ở many trên mỗi viewport. Kiểm tra số tabular và slashed zero. Không sửa audit để bỏ qua clip.
- Round cuối `2026-12-29T17:00:16.010Z` có 28/28 capture của `hod-schedule` tổng 0 ERROR, parity PASS. Cả ui:check và ratchet riêng cùng 6.282 → 6.018 ERROR, 952 → 952 WARN, không regression theo current rules. Chỉ `hod-schedule` −264, các route khác 0. Original rules báo riêng 8.688 ERROR, 952 WARN, 470 regressions. Toàn ứng dụng vẫn có 55 parity findings.
- Người dùng xác nhận typecheck, build, ui:test PASS. Lint 0, Login 4/4 pixel-identical, roles 13/13, HoD primitives 28 capture không lỗi. Không tuyên bố toàn ứng dụng sạch lỗi.
- Bằng chứng tại `artifacts/ui/contact/hod-schedule.png` và `artifacts/ui/hod-schedule/<viewport>-<state>.png`. Ảnh 1440x900-default có sự kiện thứ Bảy 14:30 khớp Upcoming, nhãn ngày đầu và 09:00 bị cắt một phần ở mép cuộn. 1280x720-default cắt một phần thứ Năm bên trái, hai action và lý do vẫn vừa. 390x844-many thấy một phần lane thứ hai. Phân biệt mép cuộn với nội dung không thể truy cập. Ảnh tĩnh không kiểm chứng thao tác cuộn.
- Review-status ban đầu 782 inherited, 30 pending. Sau sự cố log, 812 missing review cùng round. Người dùng đã xác nhận lại sau khi dựng log **812 tổng, 2 full, 810 thumb, 0 inherited, 0 unreviewed**. Hai ảnh full là `hod-schedule/1440x900-default.png` và `hod-schedule/1280x720-default.png`. Không cộng số liệu từ các lần review khác nhau.

## 4. Checklist bắt buộc cho từng PR tiếp theo

1. Chốt phạm vi một PR. Xem board, ảnh và số đo trước sửa. Ghi cấu trúc, critique, audit, anti-slop, ưu tiên lỗi, nguyên nhân chung. Dùng component sẵn có. Đánh dấu vùng sidebar, header, toolbar, content, detail, dialog, footer bằng `data-ui-region`. Chỉ dùng `data-ui-ignore` khi có ngoại lệ được ghi rõ.
2. Đo bằng trình duyệt với fixture cố định. Chạy ui:audit, ui:shots và ui:parity theo quy trình repo. Kiểm tra 1440×900, 1280×720, 1024×768, 390×844. Giữ default/loading/empty/error/long/one/many, 0/1/nhiều hàng, tên dài, dialog, drawer, panel và toàn bộ flow theo config. Mốc hiện có 24 route × 28 + 35 route × 4 = 812 key, 59 route. Parity so 60 cặp board ở 1440×900. Không giảm coverage.
3. Mở contact sheet từng route, ảnh gốc 1440×900 rồi các viewport/state còn lại cạnh board. Ghi lỗi trước sửa, sửa một nguyên nhân chung rồi đo lại. Kiểm tra keyboard, contrast thực tế, focus, clipping, hit area, scroll lock và layout shift. Dialog/drawer không đẩy trang. Panel docked chỉ thu vùng content đúng chiều rộng panel. Đối chiếu cả route dùng chung. Khi không đủ bằng chứng, báo thiếu.
4. Trước khi hoàn tất thay đổi apps/web, người dùng chạy typecheck và build trong apps/web theo AGENTS.md. Tại root dùng các script npm bên dưới theo quy trình repo. Không tự chạy lại các lệnh này cho việc khôi phục tài liệu. Nếu một gate lỗi, ghi rõ và điều tra trước khi cập nhật baseline.

```powershell
npm run typecheck
npm run build
npm run ui:lint
npm run ui:test
npm run ui:login
npm run ui:roles
npm run ui:check
npm run ui:ratchet
npm run ui:review-status
```

5. Đối chiếu `artifacts/ui/check.json`, TSV từng route, `parity.json` và cả hai lượt ratchet. Route đã chạm phải 0 ERROR cho từng key. Không tăng tổng lỗi hoặc bất kỳ key nào, kể cả key từng bằng 0. Không mất key âm thầm. WARN tăng trên 2 mỗi key phải có giải trình theo quy tắc gốc. Không sửa baseline bằng tay. Mọi sai lệch parity phải được liệt kê và giải thích riêng. Giữ Login pixel-identical và phân quyền đủ 4 vai trò.
6. Review mọi ảnh thay đổi. Ưu tiên 10 màn tệ nhất, mọi route đã chạm và mẫu ít nhất 10 màn chưa chạm mỗi role theo yêu cầu gốc. Ghi đúng phạm vi thực tế. Dòng log dùng ngày review, đường dẫn chính xác, SHA-256 PNG, nhận xét cụ thể sau khi xem, resolution và round UTC từ manifest. Không tự tạo ghi chú từ tên state, hash hoặc số audit. Không dùng nhận xét chung chung. Ảnh gốc dùng full, ảnh xem trên contact sheet dùng thumb. Inherited chỉ khi hash thật, manifest và log khớp theo script.
7. Kiểm tra `artifacts/ui/unreviewed.json`, `review-totals.json`, `review-status.json`. Sau khi ghi log chỉ chạy lại `npm run ui:review-status` để xác nhận 0 missing và 0 unreviewed. `summary.json` có thể còn số pending từ trước review. Nếu chụp lại, đối chiếu round và hash mới trước khi dùng kết quả.
8. Báo cáo đủ PER-PR ACCEPTANCE ở phụ lục B, gồm file sửa/xóa, kết quả từng lệnh, số trước/sau và delta, coverage, ảnh kèm nhận xét, ngoại lệ, Sketch deviations, Open questions, skill đã dùng và lý do chấp nhận/từ chối. Ghi xung đột theo mẫu `rejected: <skill> <advice> <reason>`. Dừng chờ duyệt. Chỉ cập nhật giảm theo mục 1 và xác minh trước khi chuyển PR.

## 5. Nguồn dựng lại tài liệu và giới hạn bằng chứng

Sau lần máy tắt đột ngột, bản log 590.063 byte được kiểm tra có toàn byte NUL. Không xác định nguyên nhân. Không có lịch sử dùng được từ lần kiểm tra recovery và OneDrive theo người dùng. [Bản dự phòng log](../docs/recovery/ui-review-log-170016.md) là bản dựng lại cho round PR4. Các số liệu review PR trước được giữ theo biên bản và output cũ, không phải các dòng lịch sử đã phục hồi. Không tái tạo lịch sử giả, không sửa hash để làm xanh gate.

Tài liệu này kết hợp hai bản đã gửi trước đây, quyết định của người dùng và output PowerShell qua PR4. Giữ nguyên nội dung nguồn trong hai khối dưới để đối chiếu ngay cả khi file TXT cục bộ không đọc được. Các lệnh và yêu cầu mở PR trong khối lịch sử phải đọc theo trạng thái hiện hành ở đầu file. Không có bằng chứng đợt quét source sau sự cố đã hoàn tất. Lỗi truy cập dưới `.cache` chưa đủ để kết luận các file nguồn khác hỏng hay an toàn.

## Phụ lục A · Bản bàn giao lần đầu sau PR1 Step 5, trước quyết định Mục 8

````markdown
# Emergency Healthcare Dashboard Views · bàn giao phiên UI

**PR1 Step 5 đã hoàn tất phần kiểm tra `viewer` và tổng hợp xác minh · Chờ quyết định về các điểm mở để chốt PR1 hoặc tiếp tục từ PR2 (`hod-cases`) theo [fix_ui.txt](fix_ui.txt).** Xem [số đo Step 5](../docs/ui-step5.md), [kế hoạch đã duyệt](../docs/ui-fix-plan.md) và [review log](../docs/ui-review-log.md). Giữ nguyên toàn bộ safeguard, coverage và quy tắc ở `notes/fix_ui.txt`. Không sửa sketch; không tự nhảy sang PR2/PR3+ khi chưa được người dùng xác nhận.

## 1. Mở phiên mới (tiếp tục từ PR2)

1. Làm việc tại root Git repo trên Windows PowerShell. Đọc [AGENTS.md](../AGENTS.md), [DESIGN.md](../apps/web/DESIGN.md), [PRODUCT.md](../apps/web/PRODUCT.md), [design-tokens.md](../apps/web/.impeccable/design-tokens.md), [quy trình verification](../docs/ui-verification.md), [design skills](../docs/design-skills.md) và [fix_ui.txt](fix_ui.txt). Chỉ dẫn mới nhất của người dùng ưu tiên khi có khác biệt.
2. Kiểm tra `git status --short` và các file hiện có. Workspace có nhiều thay đổi chưa commit từ PR1 và ngoài phạm vi UI. Giữ nguyên công việc cũ, không reset, clean hay stage hàng loạt.
3. Đọc [ui-step5.md](../docs/ui-step5.md), phần đầu [ui-fix-plan.md](../docs/ui-fix-plan.md) (trước Historical inventory), [ui-parity-triage.md](../docs/ui-parity-triage.md) và [ui-review-log.md](../docs/ui-review-log.md).
4. Kiểm tra các điểm mở ở Mục 8 bên dưới với người dùng (hoặc áp dụng quyết định của người dùng trong prompt mở phiên) trước khi sửa code PR2 (`hod-cases`) hay cập nhật `artifacts/ui/baseline.json`.
5. Nếu thiếu workspace, browser hoặc dữ liệu cần thiết, dừng và báo chính xác. Chỉ chạy xác minh offline qua tooling có sẵn. Không tự chạy lại full gate chỉ để tiếp nhận phiên khi `docs/ui-step5.md` và `artifacts/ui/` đã khớp.

## 2. Những quyết định đã chốt (bất biến)

- Login là chuẩn. Action/focus `#7CC4F2`, hover `#A5D8F8`, ink `#10151A`, canvas `#0E0F11`, surface `#161719`, raised `#202124`, divider `#3A3B3E`, control border `#777A81`, text `#F2F4F1`, muted `#C4C6C3`, warning `#F5C451`, urgent `#E1A29B`, success `#A9C5AD`, mask `#61B8BE`. Be Vietnam Pro 400/500/600. Dùng trực tiếp token `--ds-*` trong `apps/web/src/styles/design-tokens.css`, không tạo lớp alias mới, không thay cỡ chữ toàn cục hay làm rò class. Glass/blur chỉ ở Login/Landing. Giữ pixel-identical Login tại cả 4 viewport.
- Sidebar `248px` (`--ds-sidebar-width`). Panel dùng `--ds-side-width` (`360px`), `--ds-detail-width` (`392px`), `--ds-meeting-width` (`400px` cho meeting, desk và reading rail mở rộng). Spacing chỉ `4/8/12/16/24/32/48/64/96`. Không thêm màu thô, `!important`, inline layout hoặc component trùng.
- Board ở [notes/sketch](sketch/), mapping dùng `notes/sketch/sketch_web.html` với 60 frame `1440×900`. Không sửa board. Chỉ dùng structure, vùng, kích thước và copy; không sao chép màu/khoảng cách/radius lỗi của sketch. Tách sanity lỗi của sketch khỏi parity cấu trúc. Không hạ gate, tolerance (`4px`), số route (`59` route / `812` key), state, viewport hoặc rule. Pixel diff board chỉ để tham khảo.
- Giữ Cornerstone3D, hành vi lâm sàng, modal, keyboard, permissions. Không motion trên ảnh MRI, overlay, điều khiển lát cắt, đo đạc hay nhập liệu. Giữ flow và role tại BEHAVIOR RULES trong `notes/fix_ui.txt` (Finalized chỉ đọc, finalize không ký report, requester không mặc định là chair, physician chỉ xem kết quả đã ký, IT không có clinical actions, không viết “AI” trong UI, status phải có chữ, không sparklines).

## 3. Step 1 · offline và safeguard

- Từng bị từ chối vì `dc.services.visualstudio.com` (PowerShell 7.7.0 ApplicationInsights). Kiểm tra process bằng `Get-ChildItem Env:POWERSHELL_TELEMETRY_OPTOUT,Env:DO_NOT_TRACK -ErrorAction SilentlyContinue`; cả hai phải là `1` ở shell cha nếu cần chạy `npm run ui:preflight`.
- Trong phiên bàn giao vừa qua, shell sandbox của agent không kế thừa `POWERSHELL_TELEMETRY_OPTOUT=1` từ process cha nên **không** tự chạy lại `ui:preflight`; các script Node dùng `scripts/ui-env.mjs` để thiết lập biến opt-out cho process con. Lần `ui:preflight` được cho phép trước đó đã PASS.
- Giữ guard Playwright trong `scripts/ui-network.ts` và `scripts/ui-preflight.ts`. Không bật telemetry, không sửa allowlist/firewall, không tắt sandbox hay tự retry lệnh bị network block.

## 4. Số liệu hiện tại sau Step 5 (PR1)

Phạm vi đo: 59 route, 812 key (`route × viewport × state` tại `1440×900`, `1280×720`, `1024×768`, `390×844` với `default`, `loading`, `empty`, `error`, `long`, `one`, `many` và các flow dialog/drawer).

| Mốc | Captures | Current ERROR | WARN | Original ERROR | Parity fail | Standalone ratchet ERROR | Regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline v1 trước sửa | 812 | — | 1,913 | 74,903 | — | — | — |
| Before Step 5 (Step 2) | 812 | 4,362 | 1,513 | 12,175 | 60 | — | — |
| Step 5 · `measure` | 812 | 16,034 | 1,513 | 12,187 | 57 | 16,022 | 4 |
| Step 5 · `shell` | 812 | 14,086 | 961 | 9,347 | 57 | 14,065 | 3 |
| Step 5 · `controls` | 812 | 6,764 | 961 | 9,035 | 57 | 6,765 | 0 |
| Step 5 · `states` | 812 | 6,823 | 964 | 9,223 | 57 | 6,822 | 0 |
| Step 5 · `viewer` (hiện tại) | 812 | **6,809** | **962** | **9,209** | **57** | **6,808** | **0** |

Các kiểm tra đã chạy **PASS** sau lần sửa cuối cùng (`viewer`):
- `npm run typecheck` (`tsc --noEmit`) — **PASS**
- `npm run build` (`vite build`) — **PASS**
- `npm run ui:lint` — **PASS** (`0` Stylelint/ESLint violations)
- `npm run ui:test` — **PASS** (`scripts/ui-test.ts` + `scripts/ui-ratchet.test.ts`)
- `npm run ui:login` — **PASS** (4/4 viewport pixel-identical)
- `npm run ui:roles` — **PASS** (13/13 kịch bản phân quyền 4 vai trò)
- `node --experimental-strip-types scripts/ui-shell-test.ts` — **PASS** (drawer `<=1024px`, focus trap, Escape, focus return, `[data-more-right]`, reading rail `400px`)
- `node --experimental-strip-types scripts/ui-step5-test.ts states` — **PASS** (`0` hit-overlap, `0` overlap trên `radiologist-decision`, `16/16` nút Retry phát sinh API `/api/v1/`)
- `npm run ui:ratchet` (độc lập) — **PASS** (`74,903 -> 6,808` ERROR, `1,913 -> 962` WARN, `0` regressions)
- `npm run ui:review-status` — **PASS** (`round: 2026-12-28T17:15:54.374Z`, `total: 812`, `full: 10`, `thumb: 59`, `inherited: 743`, `unreviewed: 0`). Ghi chú: `artifacts/ui/summary.json` vẫn ghi `unreviewed: 69` vì được `ui:check` ghi trước khi log 69 ảnh mới vào `docs/ui-review-log.md`.

`artifacts/ui/baseline.json` **không bị sửa tay hay update**, SHA-256 vẫn giữ nguyên:
`3168e75f6883e4c8e5c0a79d6b9d9b4674a107e6d0bc379b91fb959301876491`

## 5. Tóm tắt thay đổi đã hoàn thành ở Step 5 (PR1)

1. **Gate integrity (`measure`)**: Kiểm tra nguồn token chọn `--ds-selection-fill/edge`, rule `control` 40/6/1 (44px ở `<=390px`/coarse, ngoại lệ pill `999px` chỉ ở `.rad-nav .rad-shift > button.rad-primary`), tách painted rect và hit area (`hit-overlap`), visible intersection trong scroll container, `unreachable-y`, cập nhật mapping parity trong `ui-parity.json` (loại lỗi cũ 60 → 57).
2. **Shell & panel (`shell`)**: Drawer điều hướng modal ở `<=1024px` có focus trap, Escape, trả focus; dấu hiệu cuộn ngang cạnh phải `[data-more-right]` cho bảng và `WeekGrid`; đồng bộ `--ds-side-width` (`360px`), `--ds-detail-width` (`392px`), `--ds-meeting-width` (`400px`). Đạt `0` `document-overflow` và `0` `unreachable-y`.
3. **Spacing & hit area (`controls`)**: Chừa khoảng trống giữa các control lân cận trước khi mở rộng hit target qua `::after` trên fine pointer; tách nút eye mật khẩu ra cột riêng, đưa thông báo vào layout flow. Xóa sạch `hit-overlap` (`40 -> 0`).
4. **States & MRI fixture (`states`)**: Dùng shared `ErrorState` căn giữa với 1 nút Retry; Physician Consultation không còn hiện song song lỗi và empty state; nạp chuỗi NIfTI giả lập DWI/ADC/FLAIR (`tests/e2e/ui-series.cjs`, `STU-2026-0042`) qua mock `tests/e2e/sketch-service.cjs`.
5. **Viewer & capture timing (`viewer`)**: Dành thêm chiều cao vùng ảnh trên màn hẹp (`apps/web/src/features/consultation/meeting.css`) để tách nhãn `DWI/ADC/FLAIR` khỏi ký hiệu `R/L`, cho phép cảnh báo vàng trong hộp thoại ký báo cáo xuống dòng (`apps/web/src/features/radiologist/reading-station.css`), và chờ Cornerstone tải xong trên `radiologist-reports` + `physician-result` (`scripts/app.ts`). Đưa `overlap` từ `504 -> 15 -> 0`.

## 6. Step 4 · parity hiện trạng

`artifacts/ui/parity.json` (`ui:check` mới nhất): **60** cặp `1440×900`, **57** FAIL, **3** PASS (`physician-status`, `hod-cases`, `hod-reassign`). Xem chi tiết phân tích từng board trong [ui-parity-triage.md](../docs/ui-parity-triage.md) và `artifacts/ui/reach/parity-triage.json`. Không tự miễn lỗi nào ngoài tolerance `4px`.

## 7. Phân bổ 6.809 lỗi hiện tại theo PR tiếp theo

Toàn bộ `6,809` ERROR trong `artifacts/ui/check.json` (chủ yếu `target`: 3,504; `control`: 1,730; `uneven-Y`: 294; `viewport`: 288; `numerals`: 216; `edge`: 208; `scale-Y`: 174; `scale-X`: 131; `uneven-X`: 55; `backdrop`: 44; `layout-shift`: 38; `covered`: 24; `grid-width`: 22; `text-clip`: 16; `footer`: 12; `alignment-X`: 9; `focus-ring`: 8; `token-backgroundColor`: 8; `scroll-lock`: 8; `focus-trap`: 8; `focus-return`: 4; `alignment-Y`: 4; `container-clip-Y`: 3; `container-clip-X`: 1; `overlap`: 0; `hit-overlap`: 0; `unreachable-y`: 0; `document-overflow`: 0) đều đã gán chủ sở hữu trong [ui-fix-plan.md](../docs/ui-fix-plan.md):

| PR | Phạm vi route | Current ERROR |
|---|---|---:|
| **PR2** | `hod-cases` | 107 |
| **PR3** | `radiologist-worklist` | 331 |
| **PR4** | `hod-schedule` | 264 |
| **PR5** | `radiologist-home` | 21 |
| **PR6** | `radiologist-schedule` | 381 |
| **PR7** | `hod-home` | 50 |
| **PR8** | `physician-worklist` | 57 |
| **PR9** | `hod-doctors` | 197 |
| **PR10** | `radiologist-reports` | 209 |
| **PR11** | `physician-consultation` | 184 |
| **PR12** | Consultation & roles (28 route hội chẩn/phòng họp/dialog) | 3,264 |
| **PR13+** | 21 route còn lại (`it-models`: 0, `it-schedule`: 0; `physician-schedule`: 297, `radiologist-sign-off`: 173, `physician-cases`: 165, `it-quarantine`: 153, `radiologist-reading-station`: 146, `hod-assignment`: 145, `it-enable`: 111, `hod-reassign`: 81, `it-home`: 81, `hod-dashboard`: 72, `it-restore`: 67, `it-audit`: 45, `hod-leave`: 42, `it-accounts`: 42, `hod-org-chart`: 31, `physician-home`: 30, `physician-result`: 28, `it-ops`: 20, `physician-status`: 15) | 1,744 |

## 8. Các điểm mở cần chốt / xử lý khi sang PR2+

1. **Gallery PR1 chưa được dựng và chưa xác minh**: `notes/fix_ui.txt` nêu tiêu chí Gallery 0 ERROR tại 4 viewport mọi state cho 20 shared primitives (`Button`, `IconButton`, `Input`, `Select`, `TabChips`, `StatusChip`, `Dialog`, `SidePanel`, `DataTable`, `StatCard`, `KPI card`, `Stepper`, `Timeline`, charts, `ToolRail`, `PersonRow`, `Toast`, `Sidebar`, `PageHeader`), nhưng repo chưa có harness Gallery (`No Storybook config found`). Cần chốt: dựng trang/script Gallery hay miễn để chốt PR1.
2. **Xung đột giữa quy tắc 0 ERROR trên route đã chạm và phạm vi PR1**: `notes/fix_ui.txt` yêu cầu `ui:check` đạt 0 ERROR trên mọi route đã chạm, trong khi PR1 chỉ sửa shared foundation nên 57/59 route vẫn còn 6,809 ERROR đặc thù từng màn (đã gán PR2–PR13+). Cần xác nhận giữ việc xử lý các lỗi tuyến đó ở PR2–PR13+ (từ PR2 trở đi, mỗi route thuộc PR đó bắt buộc đạt **0 ERROR** trên cả 4 viewport và mọi state).
3. **Cập nhật `artifacts/ui/baseline.json`**: File vẫn giữ baseline gốc (`74,903` ERROR). Trước hoặc khi mở PR2, xác nhận có chạy `npm run ui:ratchet -- --update` (chỉ được hạ xuống `6,808`/`6,809` bằng script, không sửa tay) hay giữ baseline gốc làm mốc so sánh.
4. **Preflight trên Windows PowerShell**: `ui:preflight` cần shell cha đặt sẵn `POWERSHELL_TELEMETRY_OPTOUT=1` và `DO_NOT_TRACK=1` trước khi khởi động PowerShell.
5. **Lỗi tuyến / fixture đã ghi nhận khi review ảnh (gắn vào PR sở hữu)**:
   - **Home & Worklist multi-API error**: `physician-home`, `physician-worklist`, `radiologist-home` có thể xếp chồng nhiều khối Retry khi nhiều request API cùng lỗi đồng thời (xử lý ở PR5/PR8/PR13+ hoặc gộp ở loader trang).
   - **`hod-minutes` thiếu sidebar** (`PR12`): đang render full-width dưới top strip thay vì nằm trong shell portal.
   - **`it-ops` dư cột `Action`** (`PR13+`): parity `columns` fail trên bảng `Failed jobs`.
   - **`it-audit` và `it-schedule` ở state `many`** (`PR13+`): dữ liệu hiển thị còn thưa/trống; cần kiểm tra fixture trong `tests/e2e/sketch-service.cjs` và `scripts/app.ts` trước khi kết luận khả năng xử lý danh sách dài.
   - **`physician-result` `390x844` `default`** (`PR13+`): phát sinh `1` lỗi `container-clip-Y` (`div.scan` trong `div.scan-grid`, `[324.5, 847.765625, 324.5, 688.25]`) sau khi ảnh Cornerstone render đầy đủ.
   - **Mobile scroll offset (`390x844`)**: `physician-status` (`-87px`) và `radiologist-consultation` (`-6px`) còn lỗi `viewport` do vị trí cuộn dọc (`PR13+` / `PR12`).
   - **Shared `Dialog` chưa bọc một số dialog riêng lẻ**: `it-enable` và `it-restore` (`PR13+`) vẫn dùng `<dialog>` riêng thiếu `scroll-lock` / `focus-trap`; `hod-assign-chair` (`PR12`) còn `focus-return`.

## 9. Quy trình tiếp tục từ PR2 (`hod-cases`) theo `notes/fix_ui.txt`

Khi bắt đầu PR2 (chỉ triển khai sau khi người dùng xác nhận các điểm mở hoặc cho phép mở PR2):
1. Đọc cấu trúc/copy board `hod-cases` trong `notes/sketch/sketch_web.html` (đối chiếu [ui-parity-triage.md](../docs/ui-parity-triage.md) — `hod-cases` hiện đã PASS parity ở `1440×900`, còn **107 ERROR** audit).
2. Mở contact sheet + ảnh `1440×900` + các state/viewport hiện tại của `hod-cases` và thực hiện `critique` + `audit` + `anti-slop` (AGENTS.md + `docs/design-skills.md`), liệt kê khiếm khuyết trước khi sửa.
3. Sửa `hod-cases` bằng shared components và `--ds-*` tokens (không hex/rgb thô, không `!important`, không inline layout, spacing theo scale `4..96`, không thêm component trùng). Đảm bảo mọi state (`default`, `loading`, `empty`, `error`, `long`, `one`, `many`) và 4 viewport đạt **0 ERROR** cho `hod-cases`.
4. Xác minh đầy đủ sau sửa: `npm run typecheck`, `npm run build`, `npm run ui:lint`, `npm run ui:test`, `npm run ui:login`, `npm run ui:roles`, `npm run ui:check`, `npm run ui:ratchet` (`0` regressions trên mọi route khác).
5. Mở contact sheet mới + ảnh `1440×900` + toàn bộ viewport/state của `hod-cases` (và mẫu tối thiểu các route untouched cùng role để kiểm tra hồi quy), ghi nhận ngày, path, SHA-256, nhận xét cụ thể, `resolution: full`/`thumb` và `round` mới vào `docs/ui-review-log.md`, chạy `npm run ui:review-status` đến `unreviewed: 0`.
6. Báo cáo đầy đủ theo mục `PER-PR ACCEPTANCE` trong [fix_ui.txt](fix_ui.txt) (routes/viewports/states, audit before/after, ratchet deltas, review coverage, screenshot paths + observations, parity deltas, skill commands accepted/rejected, legacy code removed, sketch deviations, open questions) và **dừng chờ duyệt trước khi sang PR3 (`radiologist-worklist`)**.
````

## Phụ lục B · Yêu cầu Phase 2 ban đầu từ fix_ui.txt

````text
TASK: PHASE 2 - FIX THE UI, SCREEN BY SCREEN, WITH MEASUREMENT GATES

CONTEXT (already done, do not redo)
- Tooling exists: ui:sanity, ui:audit, ui:shots, ui:parity, ui:lint, ui:test, ui:check, CI gate. Docs: AGENTS.md, docs/design-skills.md, docs/ui-verification.md, docs/sketch-sanity.md, docs/ui-baseline.md, artifacts/ui/.
- Login is the canonical color reference. Tokens are final: action/focus #7CC4F2, hover #A5D8F8, action ink #10151A, canvas #0E0F11, surface #161719, raised #202124, divider #3A3B3E, control border #777A81, text #F2F4F1, muted #C4C6C3, warning #F5C451. Semantic tones from DESIGN.md stay: urgent #E1A29B, success #A9C5AD, mask #61B8BE. Be Vietnam Pro 400/500/600. Glass and blur stay scoped to Login/Landing.
- Login screenshots must remain pixel-identical at all four viewports. Make this a permanent visual-regression test if it is not one already.

DECISIONS (apply, do not re-ask; log if you disagree)
1. Sketches (<path>/*.dc.html) are the reference for LAYOUT, STRUCTURE, REGION SIZES AND COPY only. All 60 boards failed token and spacing checks and none qualified for strict parity, so never copy a sketch's colors, greys, radii or spacing literals. Colors come from the tokens above; spacing from the scale (4, 8, 12, 16, 24, 32, 48, 64, 96).
2. Color mapping when reading sketches: sketch #0E0F11 = canvas; #161719 = surface; sketch #26272B / #1F2126 / #2A2B2F / #33363C used as a card, hover or chip fill = raised (#202124) or a defined token, never a new hex; #3A3B3E = divider; #777A81 = control border. Sketch periwinkle buttons (#8DB6EA / #A9C1F0) and slate-blue tints (#1F2A3B, #4C6A94, #232C3F, #1B2331) are NOT tokens: primary buttons, focus and links use #7CC4F2; active nav, the sidebar bottom context card and callouts are derived from tokens (for example color-mix of action blue at low opacity over canvas plus a 1px action-blue border at reduced opacity). Compare the result with the implemented radiologist sidebar screenshot; if it differs visibly, add ONE documented token pair and use it everywhere.
3. Meeting/consultation right panel: 400px (the sketch value; four tabs need the width). One token or constant, never a per-page number.
4. Parity scope: ui:parity gates STRUCTURE only: sidebar width (248), page padding, right-panel and detail-panel widths, header/toolbar/content ordering, table column sets, button and tab captions. Remove color and pixel diff from the gate (keep the diff image as a hint). Update ui-parity.json accordingly and note it in docs/ui-verification.md.
5. Sketch flaws: 19 boards have clipping and all have off-scale spacing. When the sketch itself is broken, do not copy it; fix it in the app and list it under "Sketch deviations".

=====================================================================
STEP 0 (before editing any product screen)
=====================================================================
0a. Fix plan
- Read docs/ui-baseline.md and docs/sketch-sanity.md. Write docs/ui-fix-plan.md with: the 10 worst screens; root causes grouped by shared component or token (not by screen); every screen-specific color override still in the code (file, selector, value); the PR sequence below with the ERROR counts you expect each PR to clear.

0b. Review coverage (the previous run only inspected a subset of ~812 screenshots; fix that process gap)
- Extend ui:shots to also generate, per route, one contact sheet PNG (artifacts/ui/contact/<route>.png) laying out all viewports and key states in a labeled grid (label = route, viewport, state), plus a manifest artifacts/ui/manifest.json listing every screenshot (route, viewport, state, path, hash).
- Create docs/ui-review-log.md and a script ui:review-status that reads the manifest and the log and prints: total screenshots, reviewed, unreviewed, per route. A screenshot counts as reviewed only if the log has an entry with its path, the date, and a one-line description of what you saw (layout, defects, or "no defect found").
- Rules: you may only write a log entry for an image you actually opened. Never claim a screen was reviewed from audit numbers alone. For every screen you touch: open the contact sheet, then the full-size 1440x900 screenshot, then the other required viewports and states, and log each. Screens you did not touch must be reported as "not reviewed" rather than "ok".
- Priority for review: the 10 worst screens, then every screen in a PR you touch, then a sample of at least 10 untouched screens per role to check for regressions. State the coverage numbers in every PR description.

0c. Ratchet (no regressions)
- Create artifacts/ui/baseline.json from the current ui:audit output with this shape: { generatedAt, commit, totals: { error, warn }, routes: { "<route>|<viewport>|<state>": { error, warn, byRule: { "<rule>": n } } } }.
- Add `npm run ui:ratchet`, included in ui:check and CI: run the audit and compare with baseline.json. FAIL if total ERRORs rise, if any route/viewport/state key has more ERRORs than its baseline entry, if a key that had zero ERRORs now has any, or if a previously present key disappeared without a matching change in ui-audit.config.ts (coverage must not silently shrink). WARN counts may not rise by more than 2 per key without justification.
- Baseline updates: `npm run ui:ratchet -- --update` may only LOWER counts (it refuses to write higher numbers). Adding new routes or states is allowed and recorded with their initial counts. Commit baseline.json in the same PR that reduces errors. Never edit baseline.json by hand to hide errors.
- Every PR description must include the ratchet output: before and after totals, and the per-route deltas for the routes touched.
- Touched screens must reach zero ERRORs at all four viewports and every state; untouched screens must not get worse.

=====================================================================
PR SEQUENCE (one PR per item; stop and report after each)
=====================================================================
PR1 - Shared foundation. Fix at the source, not per page:
  - AppShell and sidebar template (248px; logo; nav items with icon, label and right-aligned count; active state; bottom context card with pill button; Settings; Help & support; user row with sign-out), per-role nav config including Home and My schedule for every actor (left nav item plus a button on each Home page).
  - Shared components: PageHeader, StatCard (no sparklines), KPI card, DataTable with selected-row and detail panel, TabChips with count badges, StatusChip (always label plus tone), Dialog (focus trap, Esc, pinned footer, max-height with internal scroll, 16px viewport margin), SidePanel/DetailPanel (fixed width, own scroll, never shifts the page), Toast, PersonRow, Stepper, Timeline, charts (SVG, aria-labels, token colors), ToolRail (shared by Reading Station and consultation room; no "Narrow" button).
  - Purge: delete screen-specific color overrides, duplicate components, dead CSS and old tokens found in the baseline. Replace with shared pieces. Log every deletion.
  - Turn the AGENTS.md lint rules into errors.
  Gate: ui:lint clean; Login pixel-identical; ratchet not violated.
PR2..PR11 - The 10 worst screens, one per PR, worst first. For each: follow the per-screen loop in AGENTS.md (context, plan with critique/anti-slop on the existing screen and its screenshot, build with shared components, measure, look, polish, evidence). Match the sketch for structure and copy.
PR12 - Consultation flow: list (status table with Case, Chair, Form, Status, Scheduled, Members, Action; Invitations tab with badge; notifications; empty state), request dialog (all fields; no chair field; "Take chair for this emergency consultation" only for a stroke physician requesting a Critical case), HoD assign-chair dialog, invitation accept/decline, session details and join check, room with Chat/Opinions/Decision/People, invite clinician, add external participant, assign secretary, end meeting, finalize, finalized read-only minutes, duplicate-session handling. Role-based tests: chair-only actions are Start meeting, End meeting, Finalize consensus, Invite clinician, Add external participant, Assign secretary.
PR13+ - Remaining screens by baseline severity, in batches (physician, HoD, IT, radiologist additions: triage card, request dialog, schedule).

=====================================================================
PER-PR ACCEPTANCE (all required)
=====================================================================
- ui:check passes: zero ERRORs on every route, viewport and state you touched (1440x900, 1280x720, 1024x768, 390x844; default, loading, empty, error, dialogs/drawers, long content, 0/1/many rows); ui:ratchet passes; baseline.json updated downward in the same PR.
- ui:review-status shows every screenshot of the touched routes as reviewed, each with a log line you wrote after opening the image.
- Opening a dialog, drawer or right panel causes zero layout shift in the page beneath, except a docked panel resizing the content region by exactly its width.
- Structure parity within tolerance, or each deviation justified.
- Login visual regression passes.
- No new hex, rgb, !important, inline layout style or off-scale spacing; no new component when a shared one exists.
- Typecheck, build and tests pass. Role-based tests prove each role sees only its permitted actions.
- PR description contains: routes/viewports/states checked; audit summary before and after; ratchet output; review coverage numbers; screenshot paths with one-line descriptions; parity deltas; skill commands run (accepted or rejected with reasons); legacy code removed; sketch deviations; open questions.

SKILL USAGE (rules in docs/design-skills.md stay)
- Allowed: audit, critique, polish (scale-only), design-tokens/system, states/interactive, responsive, a11y (contrast computed with the project tokens on dark surfaces), anti-slop, visual-hierarchy, typography (hierarchy and tabular numerals only), color-and-surface (existing tokens and 1px hairlines only), motion (180 ms GSAP fades with power2.out for panels, notices, drawers only).
- Restricted or rejected: layout recomposition, new palettes or accents, font pairing, glass/glow/gradients/shadows in the workspace, any motion on MRI pixels, slice/sequence controls, overlays, typing or measurements.
- A skill verdict is never evidence; measurements and viewed screenshots are.

BEHAVIOR RULES (must hold in the implementation)
- Consultation states: Waiting for chair -> Assigned -> Live -> Awaiting conclusion -> Finalized (the chair may also finalize while Live). Finalized is read-only everywhere. Waiting for chair never shows a chair name. Show created, scheduled and actual start times separately.
- Session roles (Requester, Chair, Secretary, Member, External) are per session; Requester is not chair by default. One secretary per session. External participants are name and unit only, no account.
- Invitations: Pending, Accepted, Declined, Expired, Withdrawn; unaccepted invitees see only invitation details; no required decline reason; a stroke physician can only be invited after the report is signed. Duplicate active session: members open it, non-members get a notice.
- Finalizing a consultation does not sign the diagnostic report.
- Physician sees signed results only; HoD case view is read-only except Reassign before sign-off; IT admin has no clinical actions; Enable model needs a passed readiness check; Export signed PDF may return a backend error, so keep an explicit error state.
- Never write "AI" in the UI; status is never color-only; no sparklines anywhere; only HoD and IT have analytic dashboards.

STOP CONDITIONS
- If a browser run is not possible, stop and say so.
- If any decision above conflicts with DESIGN.md, do not guess: finish the current PR without that part and list it under Open questions.
- After each PR, post the report and wait. Do not start the next PR until the previous gate passes.
````
