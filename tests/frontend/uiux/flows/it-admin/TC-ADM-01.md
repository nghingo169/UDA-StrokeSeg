# TC-ADM-01 — Quy trình Kích hoạt Mô hình AI Hai Lớp Duyệt (Dual-Authorization Gate)

P0 · UC · Not run · [TC-GATE](../../../../security/dual-gate/README.md#tc-gate)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh mô hình AI mới không thể được kích hoạt nếu thiếu một trong hai phê duyệt (Lâm sàng hoặc Kỹ thuật).
* **Tiền điều kiện:** Phiên bản mô hình mới `UDA-StrokeSeg-v2.1` vừa được import với trạng thái ban đầu `INACTIVE`.
* **Các bước thực hiện:**
  1. IT Administrator nhấn `[Kích hoạt Model (Deploy Active)]` khi chưa có phê duyệt lâm sàng.
  2. Trưởng khoa đăng nhập và thực hiện phê duyệt lâm sàng (`Clinical Gate Approved`).
  3. IT Administrator đăng nhập, thực hiện phê duyệt kỹ thuật (`Technical Gate Approved`) và bấm `[Kích hoạt Model (Deploy Active)]`.
* **Kết quả mong đợi:**
  * Tại Bước 1: Hệ thống trả về lỗi `400 Bad Request` với thông báo: *"Yêu cầu bắt buộc phải có đầy đủ phê duyệt từ cả Trưởng khoa lâm sàng và Quản trị viên kỹ thuật"*.
  * Tại Bước 3: Sau khi cả hai cổng đều duyệt thành công, model chuyển trạng thái `DeploymentStatus = 'Active'`.
  * AI Worker tải trọng số mới vào bộ nhớ GPU (Hot Reload); ghi vết kiểm toán `MODEL_ACTIVATED`.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
