# TC-RAD-05 — Thu âm Nhận định Lâm sàng bằng Giọng nói (Ambient Voice Dictation)

P1 · UC · Not run · [TC-VOICE](../../../../frontend/spa/voice-dictation/README.md#tc-voice)

Kịch bản UI theo testing_uiux.md §3. Dùng tài khoản thử nghiệm tương ứng. Đối chiếu tiêu chí báo cáo ở liên kết trên khi khác cấu hình.

* **Tiền điều kiện:** Mở ghi chú nháp với micro thử nghiệm và dữ liệu giả lập.
* **Mục tiêu:** Kiểm tra tính năng chuyển đổi giọng nói thành văn bản thời gian thực.
* **Các bước thực hiện:**
  1. Bấm vào biểu tượng `[Microphone]` trong phân vùng Diagnostic Reporting Studio.
  2. Bác sĩ đọc câu: *"Ghi nhận nhồi máu não cấp bán cầu trái vùng cấp máu động mạch não giữa MCA thể tích ba mươi tư mililit"*.
  3. Nhấn `[Tự động điền số liệu]`.
* **Kết quả mong đợi:**
  * Khung text `Diagnostic Impression` hiển thị đúng văn bản được nhận dạng.
  * Các số liệu định lượng từ `LesionMeasurement` tự động chèn vào trường văn bản chuẩn hóa.

**Bằng chứng** — Ghi trạng thái trước và sau, ảnh đã che dữ liệu và mã yêu cầu vào [nhật ký](../../../../reports/execution-logs/README.md).
