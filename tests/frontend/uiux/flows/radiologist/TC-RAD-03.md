# TC-RAD-03 — Chỉnh sửa Mask Thủ công (Human-in-the-Loop Revision) & Tự động Tính lại Thể tích

P0 · UC · Not run · [TC-REV](../../../../backend/api-gateway/mask-revisions/README.md#tc-rev)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh chức năng vẽ sửa viền tổn thương tạo ra bản ghi revision mới và cập nhật đúng số đo thể tích.
* **Tiền điều kiện:** Ca bệnh đang ở trạng thái `AwaitingReview` với mask AI ban đầu có thể tích $V_1 = 20.0\,\text{mL}$.
* **Các bước thực hiện:**
  1. Chọn công cụ `[Brush Tool]` trên thanh Interactive Segmentation Studio.
  2. Vẽ thêm một vùng tổn thương trên 2 lát cắt liên tiếp.
  3. Nhấn nút `[Lưu bản chỉnh sửa]`.
  4. Nhập lý do điều chỉnh: *"Bổ sung ổ tổn thương nhỏ vùng vỏ não thùy đảo"*.
* **Kết quả mong đợi:**
  * Client gửi yêu cầu `POST /api/v1/masks/{id}/revisions`.
  * Cơ sở dữ liệu:
    * Bản ghi `SegmentationMask` gốc của AI giữ nguyên vẹn (`MaskType = 'AI_Prediction'`).
    * Tạo một bản ghi `SegmentationMask` mới với `ParentMaskID = MaskID_gốc`, `MaskType = 'Expert_GroundTruth'`.
    * Bảng `LesionMeasurement` mới được sinh ra với thể tích tăng lên tương ứng ($V_2 > 20.0\,\text{mL}$).
  * Trên giao diện: Thẻ chỉ số `LesionVolume` lập tức cập nhật giá trị mới; hiển thị huy hiệu `Revision 2`.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
