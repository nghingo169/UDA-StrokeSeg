# TC-PHY-01 — Ngăn chặn Truy cập Ca bệnh Chưa Ký duyệt (Draft Access Guardrail)

P0 · UC · Not run · [TC-RESULT](../../../../backend/api-gateway/treatment-plans/README.md#tc-result)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Đảm bảo bác sĩ điều trị lâm sàng tuyệt đối không xem được kết quả nháp của ca chưa ký.
* **Tiền điều kiện:** Ca bệnh $X$ đang ở trạng thái `Processing` hoặc `AwaitingReview`.
* **Các bước thực hiện:**
  1. Bác sĩ lâm sàng đăng nhập vào `/physician/cases`.
  2. Cố tình nhấn vào ca bệnh $X$ hoặc nhập trực tiếp URL `/physician/cases/{X_id}`.
* **Kết quả mong đợi:**
  * Theo FR-45, bác sĩ chỉ định xem được ảnh gốc. Hệ thống chặn kết quả AI, báo cáo nháp và mask.
  * Hiển thị thông báo trạng thái: *"Ca chụp đang trong quá trình phân tích hoặc chờ Bác sĩ CĐHA ký duyệt chính thức"*.
  * Tuyệt đối không xuất hiện nút tải PDF hoặc xem trước lát cắt có mask nháp.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
