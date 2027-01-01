# TC-RAD-06 — Khảo sát Phản hồi Chất lượng AI & Ký duyệt Báo cáo (Sign-off)

P0 · UC · Not run · [TC-SIGN](../../../../backend/api-gateway/sign-offs/README.md#tc-sign)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh quy trình đánh giá AI và ký duyệt điện tử bước hai để đóng băng ca bệnh.
* **Tiền điều kiện:** Bác sĩ CĐHA đã hoàn thành đọc ảnh và nhập nhận định chẩn đoán.
* **Các bước thực hiện:**
  1. Nhấn nút `[Hoàn tất đọc ca]`.
  2. Trên Modal Feedback: Chọn Perceived Dice Score = *"Tốt"*, Clinical Utility Rating = `5 sao`, bấm `[Gửi phản hồi & Tiếp tục Ký duyệt]`.
  3. Trên Modal Sign-off: Xem bản PDF preview (đang có watermark mờ `DRAFT`).
  4. Tích xác nhận đã kiểm tra báo cáo. Nhập mật khẩu xác thực bước hai (Step-up PIN) và bấm `[Ký duyệt Báo cáo]`.
* **Kết quả mong đợi:**
  * Gửi yêu cầu `POST /api/v1/sign-offs/{id}`.
  * Cơ sở dữ liệu:
    * Bản ghi `ClinicalFeedback` được lưu với `ClinicalUtilityRating = 5`.
    * Ca bệnh chuyển trạng thái `CaseStatus = 'SignedOff'`.
    * Bảng `Report` được lưu với `SignedBy = UserID` của bác sĩ, sinh mã `ReportVersion`.
    * Cờ `SegmentationMask.ApprovalStatus` cập nhật thành `Accepted`.
  * File PDF chính thức được lưu vào `StorageObject`, xóa hoàn toàn chữ `DRAFT`, đóng dấu chữ ký số điện tử.
  * Ca bệnh chuyển sang trạng thái bất biến: Toàn bộ công cụ vẽ Brush/Eraser bị khóa; không thể sửa trực tiếp. Đính chính tạo phiên bản mới liên kết bản đã ký.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
