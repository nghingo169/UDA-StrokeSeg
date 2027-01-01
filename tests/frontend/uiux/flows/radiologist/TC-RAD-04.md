# TC-RAD-04 — Xử lý Mặt nạ Dự đoán Rỗng (Empty Mask Warning)

P0 · UC · Not run · [TC-EMPTY](../../../../ai-ml/empty-mask/README.md#tc-empty)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Đảm bảo hệ thống cảnh báo đúng mức khi AI không tìm thấy tổn thương ($0.0\,\text{mL}$).
* **Tiền điều kiện:** AI inference hoàn tất với kết quả mask không có voxel dương tính ($0\,\text{voxel}$).
* **Các bước thực hiện:**
  1. Bác sĩ mở ca bệnh có kết quả rỗng.
* **Kết quả mong đợi:**
  * Trạng thái ca bệnh vẫn là `AwaitingReview` (không được tự ý kết luận âm tính).
  * Panel số liệu hiển thị `TotalLesionVolume = 0.000 mL`.
  * Xuất hiện hộp cảnh báo viền vàng bắt buộc: *"Mặt nạ rỗng là kết quả của model, KHÔNG PHẢI bằng chứng loại trừ đột quỵ. Yêu cầu bác sĩ rà soát toàn bộ lát cắt"*.
  * Bác sĩ vẫn có toàn quyền dùng `[Brush Tool]` để tự vẽ vùng tổn thương nếu phát hiện AI bỏ sót.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
