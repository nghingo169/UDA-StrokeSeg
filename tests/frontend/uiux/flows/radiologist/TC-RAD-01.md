# TC-RAD-01 — Giám sát Hàng đợi Cấp cứu và Đếm ngược SLA 180s thời gian thực

P0 · UC · Not run · [TC-SLA](../../../../performance/sla-180s/README.md#tc-sla)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh Worklist cấp cứu hiển thị chính xác bộ đếm thời gian thực và cảnh báo màu.
* **Tiền điều kiện:** PACS vừa đẩy ca chụp mới hợp lệ lên hệ thống; hệ thống bắt đầu chạy suy luận AI.
* **Các bước thực hiện:**
  1. Bác sĩ CĐHA truy cập `/radiologist/worklist/emergency`.
  2. Quan sát hàng đợi ca bệnh vừa tiếp nhận.
* **Kết quả mong đợi:**
  * Ca bệnh hiển thị huy hiệu cấp cứu đỏ nhấp nháy, đi kèm các thông số: `AccessionNo`, `SymptomOnsetTime`, `TimeFromOnset_Hours`.
  * Thanh đếm ngược thời gian $180\,\text{s}$ SLA hoạt động giật lùi qua WebSocket:
    * Thời gian $> 60\,\text{s}$: Màu xanh lá.
    * Thời gian $30\,\text{s} - 60\,\text{s}$: Màu vàng cam.
    * Thời gian $< 30\,\text{s}$: Màu đỏ cảnh báo.
  * Khi AI hoàn tất trước $180\,\text{s}$: Trạng thái đổi thành `AwaitingReview`, nút `[Vào đọc ca]` sáng lên.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
