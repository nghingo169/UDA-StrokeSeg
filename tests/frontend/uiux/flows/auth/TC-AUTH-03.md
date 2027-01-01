# TC-AUTH-03 — Cơ chế Miễn trừ Khóa phiên khi Đang đọc Ca Cấp cứu (Emergency Bypass)

P0 · UC · Not run · [TC-IDLE](../../../../security/session-idle-lock/README.md#tc-idle)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Đảm bảo bác sĩ không bị ngắt quãng khi đang mở xem ca bệnh đột quỵ cấp cứu khẩn cấp.
* **Tiền điều kiện:** Bác sĩ CĐHA đang mở Workspace một ca chụp có cờ `IsEmergency = True` hoặc đang trong thời gian $180\,\text{s}$ SLA.
* **Các bước thực hiện:**
  1. Để nguyên màn hình không di chuột trong hơn $15\,\text{phút}$.
* **Kết quả mong đợi:**
  * Hệ thống phát hiện ca cấp cứu đang mở và tự động kích hoạt cơ chế Keep-Alive.
  * Màn hình không bị khóa; xuất hiện banner cảnh báo màu vàng: *"Ca cấp cứu đang kích hoạt - Cơ chế khóa phiên tự động tạm thời được hoãn"*.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
