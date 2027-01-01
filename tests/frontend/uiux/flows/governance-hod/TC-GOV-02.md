# TC-GOV-02 — Tạm dừng Khẩn cấp Dịch vụ AI (Circuit Breaker AI Suspension)

P0 · UC · Not run · [TC-BREAK](../../../../backend/event-bus/circuit-breaker/README.md#tc-break)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh chức năng ngắt mạch dừng toàn bộ hệ thống AI khi phát hiện nguy cơ sai lệch lâm sàng.
* **Các bước thực hiện:**
  1. Trưởng khoa nhấn nút `[Ngắt mạch Khẩn cấp Dịch vụ AI (Suspend AI Service)]`.
  2. Nhập lý do bắt buộc: *"Phát hiện tỷ lệ dương tính giả bất thường trên scanner 1.5T mới tiếp nhận"*.
  3. Bấm `[Xác nhận Dừng Dịch vụ]`.
* **Kết quả mong đợi:**
  * Gửi yêu cầu `POST /api/v1/operations/suspension`.
  * Trạng thái toàn cục chuyển sang `SUSPENDED`.
  * Mọi ca chụp mới từ PACS đẩy vào sẽ tự động gắn cờ `Manual Reading`, không đưa vào worker AI inference.
  * Biểu tượng trạng thái trên thanh điều hướng toàn hệ thống chuyển sang màu cam nhấp nháy: *"AI Service Suspended by Clinical Governance"*.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
