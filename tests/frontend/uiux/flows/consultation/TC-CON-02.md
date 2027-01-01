# TC-CON-02 — Biểu quyết Ý kiến Đồng thuận & Ký Biên bản Hội chẩn

P0 · UC · Not run · [TC-CLOSE](../../../../backend/api-gateway/consultations/README.md#tc-close)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Tiền điều kiện:** Phiên đang mở có chủ tọa và hai thành viên đã tham gia.
* **Mục tiêu:** Xác minh quy trình bỏ phiếu biểu quyết và ký biên bản đồng thuận cuối cùng.
* **Các bước thực hiện:**
  1. Từng thành viên hội đồng tích chọn biểu quyết trên panel: Chọn `AgreementWithAI = 'Agree'` hoặc `'Disagree'`.
  2. Thư ký ghi chép tóm tắt diễn tiến vào ô `ConsensusNotes`.
  3. Chủ tọa nhấn `[Ký duyệt Đồng thuận Hội chẩn]` $\to$ Nhập mã xác thực bước hai.
* **Kết quả mong đợi:**
  * Từng phiếu biểu quyết được ghi vào `ConsultationMember.AgreementWithAI`.
  * Cập nhật `Consultationession.Status = 'FINALIZED'`, lưu `ConsensusNotes`.
  * Biên bản kết luận hội chẩn tự động đồng bộ sang hồ sơ bệnh án của Bác sĩ điều trị tại FLOW 2.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
