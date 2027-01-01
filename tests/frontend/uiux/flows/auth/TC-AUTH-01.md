# TC-AUTH-01 — Đăng nhập thành công và Phân hướng theo Vai trò (Role-Based Redirect)

P0 · UC · Not run · [TC-LOGIN](../../../../backend/api-gateway/auth/README.md#tc-login)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Mục tiêu:** Xác minh quá trình đăng nhập cấp phát đúng JWT Token và điều hướng đúng Workspace chuyên môn.
* **Dữ liệu đầu vào:**
  * User A: `rad_user01` / `<test-password>` (Role: `Radiologist`).
  * User B: `phys_user01` / `<test-password>` (Role: `Stroke_Physician`).
  * User C: `hod_user01` / `<test-password>` (Role: `Head_Of_Department`).
  * User D: `admin_user01` / `<test-password>` (Role: `IT_Administrator`).
* **Các bước thực hiện:**
  1. Truy cập URL `/auth/login`.
  2. Nhập thông tin đăng nhập tương ứng của từng người dùng.
  3. Nhấn nút `[Sign In]`.
* **Kết quả mong đợi:**
  * Xác thực thành công: Nhận JWT Bearer Token có thời hạn $900\,\text{s}$ ($15\,\text{phút}$).
  * Điều hướng tự động:
    * User A $\to$ `/radiologist/worklist/emergency`.
    * User B $\to$ `/physician/dashboard`.
    * User C $\to$ `/governance/clinical-overview`.
    * User D $\to$ `/admin/telemetry-events/event-bus`.
  * Cơ sở dữ liệu: Sinh một bản ghi mới trong bảng `AuditLog` với `Action = 'LOGIN'`, lưu kèm IP và User-Agent.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
