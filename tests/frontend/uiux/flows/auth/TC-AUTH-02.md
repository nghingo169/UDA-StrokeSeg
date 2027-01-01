# TC-AUTH-02 — Khóa phiên làm việc tự động sau 15 phút không tương tác (Idle Timeout)

P0 · UC · Not run · [TC-IDLE](../../../../security/session-idle-lock/README.md#tc-idle)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh màn hình tự động làm mờ và khóa phiên khi không có thao tác bàn phím/chuột.
* **Tiền điều kiện:** Người dùng đang đăng nhập tại bất kỳ màn hình nào (không thuộc hàng đợi cấp cứu).
* **Các bước thực hiện:**
  1. Để nguyên giao diện không phát sinh tương tác chuột/bàn phím trong $15\,\text{phút}$.
* **Kết quả mong đợi:**
  * Màn hình overlay làm mờ kích hoạt (`/auth/session-lock`).
  * Dữ liệu y tế nhạy cảm bị che giấu hoàn toàn.
  * Hiển thị ô nhập mật khẩu/mã PIN để mở khóa lại phiên.
  * Nếu sau thêm $5\,\text{phút}$ không mở khóa $\to$ Hủy token và điều hướng về `/auth/login`.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
