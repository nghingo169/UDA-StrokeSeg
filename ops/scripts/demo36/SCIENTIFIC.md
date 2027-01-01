# Demo inference trên 60 ca ISLES

Chạy ở thư mục gốc với môi trường Python có PyTorch CPU, các gói AI và backend.
Worker đọc cấu hình từ `apps/server/.env`. Chỉ tiến trình server/worker được đọc
`UDA_DATABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY`. Không đưa chúng vào Vite.
`VITE_ISLES_BASE_URL` phải trỏ tới bucket công khai isles-2022 chứa dữ liệu nghiên cứu.
Không dùng bucket này cho dữ liệu bệnh nhân thật.

## Demo trực tiếp

Từ thư mục gốc, chạy một lệnh trong PowerShell

```powershell
npm run dev
```

Lệnh này bật web, FastAPI, LiveKit và worker. Đợi dòng `[worker] Inference ready`
rồi mở http://localhost:8443. Dùng Ctrl+C để dừng cả nhóm sau khi task hoàn tất.
Worker chỉ xử lý hàng đợi. Khởi động lại không chạy lại 60 ca.

1. IT mở Model versions, chọn ca chưa ký và chưa có chỉnh sửa của bác sĩ, chọn Queue inference rồi xác nhận.
2. Theo dõi QUEUED, RUNNING và COMPLETED. Nếu máy không chạy worker, yêu cầu sẽ nằm trong hàng đợi. Worker kiểm tra tác vụ quá hạn 180 giây khi quét hàng đợi. Để xử lý một lượt rồi thoát, dùng `--once`.
3. Mở lại ca trong Reading Station sau khi hoàn tất. Kiểm tra phiên bản, mask, thể tích, số vùng và bản nháp. Trình soạn thảo đang mở được giữ nguyên để tránh mất nội dung.
4. Vẽ và lưu trên bản sao thử nghiệm. Backend tính lại chỉ số và gợi ý trên mask vừa chỉnh. Mạng chỉ nhận DWI, ADC, FLAIR. Chạy mạng lại trên ba ảnh đó không đưa nét vẽ vào mô hình. Bác sĩ phải kiểm tra bản nháp trước khi ký.

Checkpoint `scientific-e55d5fee7429` được giới hạn bằng danh sách 60 UUID. Chỉ dùng cho demo nghiên cứu. Gợi ý được tạo theo mẫu từ kết quả đo. Không suy diễn vùng cấp máu nếu thiếu atlas đã đăng ký theo không gian ảnh. Không dùng kết quả để ra quyết định lâm sàng.

## Kiểm chứng

```powershell
.venv/Scripts/python -m ops.scripts.demo36.scientific_batch --verify
$env:UDA_TARGET_STUDY='AIS-240913-079'
.venv/Scripts/python tests/e2e/scientific_web.py read
$env:UDA_CHECK_SIGNED='1'
.venv/Scripts/python tests/e2e/retained_web.py
```

Giữ tệp cục bộ `.cache/scientific-60/baseline.json` để đối chiếu với trạng thái trước batch.
Lệnh không tham số tạo baseline lần đầu và kiểm tra SHA-256 ảnh đầu vào. `--run 60`
chỉ dành cho lần nạp có kiểm soát, bỏ qua ca đã hoàn tất với cùng checkpoint.
Lệnh `--verify` đối chiếu baseline gốc nên các sửa đổi hợp lệ sau demo cũng có thể làm kiểm tra thất bại.

Đọc lịch sử chạy ở `app_runtime.inference_task` với `execution_queue='scientific-strokeseg'`.
ERD public giữ một task gốc cho mỗi study theo migration 015. Mỗi kết quả có
`output_metadata` chứa mode, SHA-256 checkpoint, đầu vào, mask và đường dẫn Storage.
Chế độ comparison không tạo mask mới trong hồ sơ. Chế độ primary ghi AI_DRAFT, phép đo
và gợi ý mới. Không thay đổi report đã ký.

E2E `queue` ghi yêu cầu thật. Chỉ chạy `brush` với `UDA_CLONE_DATABASE_URL` trỏ đến
PostgreSQL localhost cổng 59474, database uda_inference_clone.
