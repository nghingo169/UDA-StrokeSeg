# TC-PHY-02 — Xem Kết quả Hình ảnh Ký duyệt & Đánh giá Phác đồ Can thiệp (r-tPA / EVT)

P0 · UC · Not run · [TC-PLAN](../../../../backend/api-gateway/treatment-plans/README.md#tc-plan)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh bác sĩ lâm sàng tiếp nhận đầy đủ thông số đã duyệt để ra quyết định điều trị.
* **Tiền điều kiện:** Ca bệnh $Y$ đã được ký duyệt (`CaseStatus = 'SignedOff'`).
* **Các bước thực hiện:**
  1. Bác sĩ điều trị mở ca bệnh $Y$ tại `/physician/cases/{Y_id}`.
  2. Chuyển sang tab `/treatment-plan`.
  3. Kiểm tra các tiêu chuẩn: Thời gian khởi phát $< 4.5\,\text{h}$, không có chống chỉ định xuất huyết.
  4. Tích chọn `[Chỉ định Tiêu sợi huyết r-tPA]`.
  5. Chọn `TreatmentDecision = 'Thrombolysis'`.
  6. Nhấn `[Lưu phác đồ điều trị]`.
* **Kết quả mong đợi:**
  * Màn hình hiển thị đúng `ApprovedMask` và các chỉ số thể tích tổn thương do Radiologist đã ký.
  * Phác đồ can thiệp được lưu vào bảng `ClinicalFeedback` gắn với ca bệnh.
  * Cho phép bấm `[Tải Báo cáo Y khoa Chính thức (Signed PDF)]` để tải về bản PDF chuẩn có chữ ký số.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
