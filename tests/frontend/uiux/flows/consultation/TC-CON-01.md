# TC-CON-01 — Khởi tạo Phiên Hội chẩn & Đồng bộ Canvas Nhiều Người Dùng

P0 · UC · Not run · [TC-ROOM](../../../../backend/api-gateway/consultations/README.md#tc-room)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Kiểm tra khả năng tạo phòng hội chẩn trực tuyến và đồng bộ thao tác giữa các bác sĩ.
* **Tiền điều kiện:** Ca bệnh phức tạp cần ý kiến đa khoa.
* **Các bước thực hiện:**
  1. Bác sĩ điều trị bấm `[Yêu cầu Triệu tập Hội chẩn Khẩn cấp]` $\to$ Nhập lý do: *"Mismatch lâm sàng - hình ảnh không tương thích, nguy cơ xuất huyết cao"*.
  2. Bác sĩ CĐHA (vai trò Member) và Trưởng khoa (vai trò Chair) cùng truy cập vào `Consultation/session/:consultation_id`.
  3. Bác sĩ Chủ tọa (Chair) phóng to vùng tổn thương trên ảnh DWI và cuộn lát cắt.
* **Kết quả mong đợi:**
  * Cơ sở dữ liệu: Sinh bản ghi `Consultationession` với `TriggerReason` tương ứng; bảng `ConsultationMember` ghi nhận đầy đủ các bác sĩ tham gia kèm vai trò `Chair`, `Member`.
  * Trên Canvas: Vị trí con trỏ chuột của từng bác sĩ hiển thị kèm tên; thao tác phóng to và cuộn lát cắt của Chủ tọa được đồng bộ thời gian thực qua WebSocket đến màn hình của tất cả thành viên khác.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
