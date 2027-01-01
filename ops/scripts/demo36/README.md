# Demo UDA-StrokeSeg với 60 ca đã chọn

Bộ đang dùng trên Supabase là **60 ca ISLES đã có trong public.study**. Danh sách này thay thế phương án thêm 36 ca của kế hoạch ban đầu. Không chạy seed 005, migration 015 hay trình tạo 36 ca trên Supabase.

## Kiểm tra trước khi demo

Chạy [check_retained.sql](check_retained.sql) bằng tài khoản quản trị ứng dụng trong SQL Editor. Script chỉ đọc. Kết quả kiểm tra ngày 26/12/2026 sau nạp như sau.

| Kiểm tra | Kết quả |
|---|---:|
| Study public và app_runtime | 60 và 60 |
| Khóa khác nhau, ca thiếu DWI/ADC/FLAIR | 0 và 0 |
| Bảng logical có dữ liệu | 25/25 |
| Bệnh nhân, series, object_storage | 60, 180, 180 |
| Task, mask, phép đo, gợi ý | 60, 79, 79, 78 |
| Báo cáo, ca đã ký, bản có dữ liệu khớp DWI | 18, 16, 18 |
| Feedback, tin nhắn | 12, 6 |
| Hội chẩn, thành viên, biên bản | 6, 18, 4 |
| Lần kiểm tra QC đã đóng, lý do | 7, 7 |
| Ca có audit | 60 |

Trạng thái sẽ thay đổi khi thao tác. Dùng truy vấn cuối để tìm ca thay thế khi ca mẫu đã được ký. Ảnh nằm ở Supabase Storage, PostgreSQL giữ khóa, checksum và thông tin lưới. Đã đối chiếu từng byte qua SHA-256 cho 180 MRI và 60 mask với file ISLES trong workspace. Một mask rỗng hợp lệ. Những mask gốc này là dữ liệu tham chiếu ISLES đã đăng ký dưới loại AI_DRAFT. Không dùng chúng để tuyên bố hiệu năng inference. Các nhận xét, chữ ký, phản hồi và sự kiện QC được tạo cho demo.

## Kịch bản trình diễn

1. **HoD** mở Department cases, tìm ca chưa ký và kiểm tra phân công. Không thay đổi chính sách thật khi chỉ trình diễn.
2. **Radiologist** mở AIS-2022-0197, kiểm tra ba chuỗi, thử sửa trên bản sao nếu muốn giữ nguyên trạng thái. Đã mở và hiển thị được cả ba chuỗi trong Chrome.
3. **Physician** mở AIS-2022-0123 để so sánh hai phiên bản báo cáo. Xem phản hồi và tải PDF theo phiên bản. Mở AIS-2022-0086 để đối chiếu biên bản.
4. **Hội chẩn** kiểm tra AIS-2022-0067. Trạng thái LIVE trong dữ liệu demo không chứng minh có phòng media hoạt động. Video cần LiveKit đã cấu hình.
5. **IT** kiểm tra audit, lịch sử QC và dịch vụ. Không tạo backup giả, lịch nghỉ hay kích hoạt policy mới trên Supabase dùng chung.

Giữ tài khoản và mật khẩu hiện có. Backend cần các dependency ở apps/server/requirements.txt, bao gồm ReportLab. Frontend dùng API hiện có. Sau khi thay mã trên máy đang chạy, khởi động lại tiến trình ứng dụng nếu không tự reload.

## Bảo toàn dữ liệu

- Đã sao lưu hai schema trong PostgreSQL custom archive trước khi dọn. Bản sao lưu chứa dữ liệu nội bộ, lưu ngoài repo. Không đưa vào Git. Khi thử khôi phục trên PostgreSQL 17 cục bộ, bỏ tùy chọn cột pg_attver riêng của máy chủ nguồn khỏi luồng SQL, giữ nguyên file dump gốc.
- [cleanup.py](cleanup.py) chỉ chấp nhận mốc 219 runtime và 60 public có khóa trùng nhau. Dừng nếu có báo cáo, audit hoặc dữ liệu lâm sàng mới phụ thuộc nhóm ngoài danh sách. Đã xóa 159 study cùng 159 patient không dùng chung, 477 series và dữ liệu phụ thuộc, một phòng và bốn thông báo liên quan.
- [existing_images.py](existing_images.py) xác minh lưới, kích thước và nội dung NIfTI. [retained.py](retained.py) kiểm tra bản sao, thực hiện transaction và để trigger xuất dữ liệu. Các bản ký dùng SIGNED_SNAPSHOT riêng. Giữ 60 mask gốc và bản chỉnh sửa cũ. Chạy lại ngay trên bản sao đã nạp cho kết quả 0 ca bị xóa thêm. Không nạp lại sau khi bác sĩ đã thao tác.
- Khôi phục vào DB riêng để đối chiếu. Không ghi đè DB dùng chung vì sẽ mất lịch sử phát sinh sau sao lưu.

## Kiểm thử cô lập

Bộ 36 ca trong thư mục này chỉ phục vụ kiểm thử hồi quy trên DB riêng. CLI yêu cầu tên DB uda_demo36, UDA_DEMO_MODE=true và UDA_DEMO_DATABASE_URL riêng. Đặt UDA_TEST_DATABASE_URL tới DB test độc lập trước khi chạy pytest. Không dùng URL Supabase cho pytest.

```powershell
$env:PYTHONPATH = 'apps/server;.'
python -m pytest tests/backend/test_demo36.py tests/backend/test_demo36_roles.py tests/backend/test_demo36_clinical.py tests/backend/test_demo36_imaging.py tests/backend/test_session_persistence.py tests/backend/test_public_erd.py tests/backend/test_signed_report_release.py tests/backend/test_it_admin.py tests/backend/test_hod_governance.py -q
```

## Kiểm tra trực tiếp trên Supabase 60 ca

### Ghi chú lâm sàng tiếng Anh

Đợt chuẩn hóa nhóm 60 ca đã cập nhật 78 gợi ý, 18 phiên bản báo cáo synthetic của 16 ca và chuẩn hóa các bản nháp cũ. Ghi chú có bốn phần Technique, Findings, Impression và Recommendation. Số đo trong báo cáo dựa trên mask đã ký của từng phiên bản. Dữ liệu dùng để minh họa và chưa được bác sĩ xác nhận độc lập.

Hai migration một lần [normalize_notes.py](normalize_notes.py) và [normalize_panel_text.py](normalize_panel_text.py) chỉ áp dụng cho bộ seed gốc. Không chạy lại trên dữ liệu sau demo. Bản gốc nằm trong các file cục bộ `.cache/retained-notes-*.bak` và `.cache/retained-panel-*.bak`. Không đưa vào Git. Giao dịch khóa bảng, giữ kiểm tra bằng chứng và audit, bật lại trigger lịch sử trước commit. Không dùng quy trình này cho hồ sơ thực.

Để kiểm tra các ghi chú với Chrome, dùng PowerShell ở thư mục gốc. Chế độ này chỉ đọc nội dung ca, có ghi phiên đăng nhập và điều hướng.

```powershell
$env:UDA_CHECK_SIGNED = '1'
try { .venv/Scripts/python tests/e2e/retained_web.py radiologist }
finally { Remove-Item Env:UDA_CHECK_SIGNED }
```

Runner so sánh dữ liệu 60 ca, mở một phiên đã hoàn tất trong Consultation và kiểm tra bảy trường Findings với cùng ca tại Reading Station. Không bắt đầu cuộc gọi mới.

Từ thư mục gốc, dùng Chrome, Playwright và Python của dự án. Đặt `UDA_DATABASE_URL` và `UDA_E2E_PASSWORD` trong `apps/server/.env` riêng của máy. Tránh đưa file này, ảnh chụp màn hình và log vào Git.

```powershell
.venv/Scripts/python tests/e2e/retained_web.py
```

Runner kiểm tra hai tập khóa study ở public và app_runtime, khởi động API và Vite trên loopback, rồi đăng nhập bằng form thật. Có thể thêm tên vai trò như `physician` để chạy riêng. Quá trình này ghi phiên đăng nhập, trạng thái điều hướng và audit. Radiologist cũng ghi rồi xóa một bản nháp yêu cầu hội chẩn riêng sau khi kiểm tra reload. Nếu ca đã có nháp, bài kiểm tra dừng trước khi ghi. Chỉ dùng tài khoản demo đang rảnh.

| Vai trò | Phạm vi trên web |
| --- | --- |
| Radiologist | 60 mã ca, Worklist sau reload, Reports, Consultation, Schedule, mở MRI và khôi phục ghi chú hội chẩn |
| Physician | 60 mã ca, Patient worklist sau reload, Cases, Consultation và My schedule |
| HoD | Department cases sau reload, Dashboard, Doctors, Assignment policy, Consultation và My schedule |
| IT | Ops dashboard sau reload, Accounts, Model versions, Quarantine & backups, Audit log và My schedule |

Chạy [check_retained.sql](check_retained.sql) ở chế độ chỉ đọc để kiểm tra 25 bảng logic. Quan hệ nhiều-nhiều giữa User và Role trong ERD được ánh xạ qua user_role. Lần đối soát có 60 ca khớp khóa, 180 chuỗi MRI, 79 mask và 79 phép đo, 18 phiên bản báo cáo trên 16 ca khớp bằng chứng, 6 phiên hội chẩn và 4 biên bản. Dữ liệu mẫu dùng mask tham chiếu ISLES. Các bản ghi inference không chứng minh mô hình đã chạy trên 60 ca.

Các thao tác làm thay đổi hồ sơ như chỉnh mask, ký báo cáo, phản hồi, phân công và quản trị được kiểm thử riêng bằng API trên DB cô lập. Mở một trang chỉ kiểm tra điều hướng và tải dữ liệu, chưa bao phủ mọi nút trên trang. Chưa thử cuộc gọi LiveKit, khôi phục backup qua giao diện IT hoặc chạy lại model trên Supabase. Ghi nhận phát hiện khẩn trong DB không gửi thông báo ra hệ thống bên ngoài.
