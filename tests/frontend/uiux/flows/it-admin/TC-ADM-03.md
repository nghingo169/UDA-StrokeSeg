# TC-ADM-03 — Kiểm tra Tính Bất biến của Nhật ký Kiểm toán (Immutable Audit Trail)

P0 · UC · Not run · [TC-AUDIT](../../../../backend/api-gateway/audit-logs/README.md#tc-audit)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Tiền điều kiện:** IT đăng nhập, có một sự kiện ký duyệt trong kho kiểm thử.
* **Mục tiêu:** Đảm bảo mọi thao tác quan trọng đều được ghi vết và không thể bị chỉnh sửa/xóa.
* **Các bước thực hiện:**
  1. IT Admin truy cập `/admin/telemetry-events/audit-logs`.
  2. Lọc theo mã ca bệnh đã ký duyệt ở TC-RAD-06.
  3. Kiểm tra tính toàn vẹn của JSON Payload.
  4. Cố tình gửi lệnh API `DELETE /api/v1/audit`.
* **Kết quả mong đợi:**
  * Nhật ký hiển thị đầy đủ chuỗi hành động theo trình tự thời gian: `RECEIVED` $\to$ `VALIDATED` $\to$ `INFERENCE_COMPLETED` $\to$ `MASK_REVISED` $\to$ `REPORT_SIGNED`.
  * Ghi nhận chính xác địa chỉ IP, UserID và Device của người thực hiện.
  * Lệnh xóa bị máy chủ từ chối thẳng thừng với mã lỗi `405 Method Not Allowed` (Audit Log là bảng chỉ ghi Append-only).

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
