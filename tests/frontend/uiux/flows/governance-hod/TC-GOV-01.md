# TC-GOV-01 — Giám sát SLA 180s & Điều phối Khẩn cấp Ca Quá hạn (Manual Fallback Reassignment)

P0 · UC · Not run · [TC-MOVE](../../../../backend/api-gateway/governance/README.md#tc-move)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Kiểm tra khả năng phát hiện ca vượt ngưỡng SLA và điều phối cưỡng bức ca bệnh.
* **Tiền điều kiện:** Một ca chụp gặp sự cố worker AI chạy quá $180\,\text{s}$ dẫn đến ngắt mạch Circuit Breaker.
* **Các bước thực hiện:**
  1. Trưởng khoa mở `/governance/sla-monitor`.
  2. Kiểm tra danh sách tại mục `Emergency Fallback Queue (>180s Timeout)`.
  3. Nhấn nút `[Điều phối khẩn (Reassign)]` trên ca bệnh bị quá hạn.
  4. Chọn Bác sĩ CĐHA trực thay thế từ danh sách Reviewer Roster và bấm `[Xác nhận Chuyển ca]`.
* **Kết quả mong đợi:**
  * Ca bệnh quá hạn hiển thị viền đỏ cảnh báo vi phạm SLA $180\,\text{s}$.
  * Thao tác điều phối cập nhật lại `PrimaryDoctorID` của ca bệnh sang bác sĩ mới.
  * Worklist của bác sĩ mới lập tức nhận thông báo đẩy qua WebSocket yêu cầu đọc thủ công khẩn cấp.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
