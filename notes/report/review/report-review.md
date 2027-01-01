# Rà soát báo cáo UDA-StrokeSeg

Đối chiếu [guidance.md](../guidance.md), bộ [sơ đồ thiết kế](diagram/), cách trình bày của IntelliDSA và mã nguồn trong workspace. Phạm vi gồm phần đầu báo cáo, tám chương, kế hoạch Capstone và các phụ lục được nạp từ [main.tex](main.tex). Bản nguồn dùng tiếng Anh kỹ thuật và giữ tóm tắt song ngữ.

| Phần | Thay đổi |
| --- | --- |
| Tóm tắt và Chương 1 | Thống nhất `ISLES-2022`. Mô tả mục tiêu sản phẩm qua việc đọc MRI, hiệu chỉnh mặt nạ và truy xuất báo cáo đã ký. Diễn đạt kết quả CPU như phép kiểm tra tái lập trên một ca, lấy mặt nạ dự đoán trước đó làm mốc đối chiếu. Chuyển tác động lên thời gian lập báo cáo và việc soạn biên bản từ bản chép lời về đúng phạm vi đánh giá và lộ trình phát triển. |
| Chương 2 và 3 | Giữ công thức, ký hiệu và các trích dẫn gốc. Chuẩn hóa tên bộ dữ liệu trong văn bản và caption. Phân biệt phép thử truy vết báo cáo với nghiên cứu trên người đọc khi diễn giải khoảng trống về bằng chứng. |
| Chương 4 | Bổ sung phân tích ngay sau bảng ngoại lệ, vai trò và yêu cầu chức năng. Chỉ rõ ranh giới giữa nguồn ảnh có thể đọc, ca cần chuyển lại, quyền ký và quyền giám sát. |
| Chương 5 | Đưa kiến trúc hệ thống về mục 5.1 và giữ lựa chọn công nghệ ở 5.2. Viết lại 13 tiểu mục theo vai trò kiến trúc, đặc điểm, bảng so sánh hai phương án và phân tích đánh đổi. Đối chiếu PostgreSQL, JWT, viewer, dictation, PDF và hạ tầng với mã nguồn. Thay hình mô hình đối kháng cũ trong bản biên dịch bằng sơ đồ TikZ mô tả pipeline UDA thực tế. Giữ nguyên tài nguyên màu hiện có. |
| Chương 6 | Diễn đạt rõ kiểm tra metadata đầu vào, công việc worker, phát hành phiên bản báo cáo và giới hạn của lần chạy checkpoint độc lập. Caption bảng kiểm thử dài nằm sau các dòng dữ liệu. Giữ các trạng thái và số liệu kiểm thử lịch sử theo phạm vi ghi trong chương. |
| Chương 7 | Giữ ngưỡng nghiệm thu, số đo và công thức. Bảng phân biệt kết quả đang chờ với điểm DSC validation được lưu trong checkpoint. Mô tả riêng bằng chứng hình học và phạm vi đánh giá theo cohort. |
| Chương 8 và kế hoạch Capstone | Heading dùng sentence case và tên mục phản ánh năng lực đã triển khai, bằng chứng và phần việc còn lại. Giữ kế hoạch 15 tuần, đặt caption sau dòng dữ liệu cuối và nêu hồ sơ bàn giao cần cho tái lập. |
| Phụ lục | Đặt caption dưới bảng hoặc hình, thêm diễn giải sau từng bảng đặc tả, sơ đồ sequence, sơ đồ lớp và sitemap. Chuẩn hóa tên class, trường dữ liệu và đường dẫn API dạng monospace. Đồng bộ yêu cầu sửa báo cáo với việc tạo phiên bản ký mới và đồng bộ fixture mặt nạ rỗng với yêu cầu lý do sửa. |

## Ví dụ biên tập

| Before | After |
| --- | --- |
| “It investigates how UDA improves cross-center segmentation …” | “It investigates whether UDA improves cross-center segmentation …” |
| “This workflow reduces repetitive manual delineation and measurement overhead …” | “The draft gives the radiologist a contour to verify or correct. Measuring the effect on reporting time and assessing patient outcomes require separate clinical studies.” |
| “UDA-StrokeSeg employs Redis as both an in-memory message broker and real-time pub/sub backbone …” | “The checked-in worker claims PostgreSQL tasks with `FOR UPDATE SKIP LOCKED`. The development Compose file includes Kafka, while broker delivery from intake remains an integration task.” |
| “3D U-Net segmentation architecture with adversarial Unsupervised Domain Adaptation” | “Training signals for the full UDA model.” Hình mới thể hiện dữ liệu có nhãn và chưa có nhãn, selective Fourier adaptation, EMA teacher và học tương phản có điều kiện khuếch tán. |

## Bằng chứng còn thiếu hoặc cần xác nhận

- **Dữ liệu và mô hình.** Xác nhận manifest và số ca thực tế của các tập D1, D2, D3. Lưu kết quả từng ca của bảy điều kiện, so sánh ghép cặp, phân tầng kích thước tổn thương và số đo thời gian, RAM, VRAM. Muốn quy riêng tác động cho boundary hard negatives cần một phép so sánh riêng với các điều kiện còn lại cố định.
- **Atlas và hình đánh giá.** Cần provenance cho template MNI152, brain mask, arterial atlas, affine và dữ liệu fallback. Đính kèm overlay Stage 7 và bảng đối chiếu kết quả nếu có. Hình ISLES-2022 hiện có thể hiện một mặt nạ dự đoán trên lưới DWI gốc. Checkpoint và tệp NIfTI đang có trong workspace, nhưng bản checkout mới cần kênh cung cấp hai tệp vì chúng thuộc nhóm bị Git bỏ qua.
- **Tích hợp và vận hành.** Lưu kết quả PostgreSQL đầy đủ trong môi trường có `livekit-api` và log nối PACS simulator, task, worker, API và viewer. Xác minh Pub/Sub, SLA timeout, manual fallback, đồng bộ HRM, dual-gate model activation và phục hồi dữ liệu. Xuất PDF còn trả HTTP 501. DICOM SR, server-side dictation và AI Notetaker cần xác nhận khi được triển khai.
- **Trình duyệt và lâm sàng.** Lưu Playwright trace, ảnh chụp đã khử định danh, kết quả đa người dùng với LiveKit, số đo tải, thời gian mở ca và lưu chỉnh sửa, số thao tác và kết quả thử nghiệm với người dùng lâm sàng. Cần xác nhận quyền truy cập, thời hạn lưu trữ và quy trình đánh giá với đơn vị sử dụng.
- **Hồ sơ nộp.** Xác nhận mốc lịch, người phụ trách Capstone và thông tin ký duyệt. Các sơ đồ raster dày chữ vẫn cần phóng to trên màn hình. Có thể dùng bản vector từ công cụ gốc nếu cần bản in dễ đọc hơn.

## Xác minh bản biên dịch

- Bản PDF đi qua pdfLaTeX và Biber. Kiểm tra nguồn xác nhận 45 tệp nội dung đang được nạp, 35 sơ đồ PNG trong thư mục chuẩn, 91 khóa trích dẫn và 168 đích tham chiếu được gọi. Bốn tệp nội dung có guard lịch sử nằm ngoài bản biên dịch.
- PDF có 247 trang vật lý. Phần đánh số trước phụ lục là 116 trang, gồm cả kế hoạch Capstone và tài liệu tham khảo. Mục 5.2 trải qua khoảng 14 trang theo vị trí bắt đầu các mục, dài hơn mốc 9–12 trang trong hướng dẫn vì giữ đủ 13 bảng so sánh và hình đi kèm.
- Danh mục có 74 hình và 95 bảng. Kiểm tra trực tiếp bản render ở trang kiến trúc, trang sơ đồ huấn luyện, trang sơ đồ lớp và trang cuối của một bảng kiểm thử nhiều trang. Caption nằm sau nội dung, có giải thích liền sau ở các mẫu đã kiểm tra.
