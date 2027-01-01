# TC-ADM-02 — Xử lý Ca chụp Lỗi Cách ly (Quarantine Log Inspection)

P0 · UC · Not run · [TC-QC](../../../../integration/quarantine/README.md#tc-qc)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Kiểm tra kho lưu trữ các ca chụp bị từ chối từ cổng tiếp nhận PACS.
* **Tiền điều kiện:** PACS gửi một ca chụp thiếu chuỗi xung FLAIR.
* **Các bước thực hiện:**
  1. IT Admin truy cập `/admin/telemetry-events/quarantine-logs`.
  2. Bấm xem chi tiết ca chụp bị cách ly mới nhất.
* **Kết quả mong đợi:**
  * Hiển thị mã lỗi `Reason = 'Missing mandatory sequence: FLAIR'`.
  * Xem được chi tiết siêu dữ liệu DICOM Header và thời điểm nhận file.
  * Nút `[Yêu cầu KTV Chụp lại]` gửi thông báo phản hồi mã lỗi DICOM `0xC000` về trạm làm việc PACS.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
