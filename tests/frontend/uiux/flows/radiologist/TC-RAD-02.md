# TC-RAD-02 — Đồng bộ Khung nhìn Đa chuỗi xung (Synchronized Multi-slice Scrolling)

P1 · UC · Not run · [TC-VIEW](../../../../frontend/spa/viewer-cornerstone/README.md#tc-view)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Kiểm tra tính năng đồng bộ lát cắt giữa các chuỗi xung DWI, ADC và FLAIR trong Workspace.
* **Tiền điều kiện:** Mở một ca bệnh tại `/radiologist/workspace/:study_id`.
* **Các bước thực hiện:**
  1. Đặt con trỏ chuột vào khung nhìn chuỗi xung DWI.
  2. Dùng con lăn cuộn từ lát cắt $z = 10$ đến lát cắt $z = 25$.
  3. Nhấn phím cách (`Spacebar`).
* **Kết quả mong đợi:**
  * Khung nhìn của chuỗi xung ADC và FLAIR tự động cuộn lát cắt đồng bộ chính xác theo trục $z$ của DWI.
  * Khi nhấn `Spacebar`, lớp phủ `SegmentationMask` màu đỏ bán trong suốt do AI dự đoán lập tức ẩn/hiện mượt mà trên cả 3 khung nhìn.
  * Con trỏ chuột chữ thập (Crosshair) hiển thị chính xác tọa độ vật lý 3D $(x, y, z)$ tính theo `VoxelSpacing` và `AffineMatrix` của `Series`.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
