# Kết quả chỉnh sửa theo Câu 4, 5 và 6

[Báo cáo hiện hành](../main.pdf) · [Bản in sơ đồ A4](../diagram-details.pdf) · [Tài liệu tham khảo](../refs/ref.bib)

## Kiểm tra sau chỉnh sửa

Bản chính có 251 trang. Trang PDF tính từ bìa. Các số sau chỉ vị trí caption. Với bảng dài, các dòng đầu có thể bắt đầu từ trang trước.

| Tiêu chí | Kết quả |
|---|---|
| Câu 4, mục 5.2 | Mỗi mục 5.2.1–5.2.13 có một bảng năm tiêu chí và đoạn biện luận cùng trang. Mục 5.2.2 và 5.2.3 làm rõ trách nhiệm đồng bộ phiên bản và kiểm soát quyền ở cấp dịch vụ. |
| Câu 4, mục 5.3.6 | Bảng 27, trang in 79 (PDF 98). Sáu quyết định tách lựa chọn kiến trúc khỏi lựa chọn kênh MRI. Phần sau bảng phân biệt các phép thử trong giao thức với đối chiếu cần chạy thêm. |
| Câu 5 | Bảng 37, trang in 111 (PDF 130). W1–W15 có người phụ trách và tiêu chí kiểm tra. Thiện phụ trách AI, Nghi phụ trách backend, hạ tầng và dữ liệu, Ngân phụ trách giao diện và kiểm thử người dùng. Người đứng đầu mỗi dòng điều phối tuần đó. |
| Câu 6 | Các bảng và hình có đủ 158 nhãn riêng và tham chiếu trong nội dung. Đã sửa viết hoa MRI và DWI trong danh mục. Biên dịch pdfLaTeX và Biber không báo thiếu trích dẫn, tham chiếu hoặc tràn khung. |

| Tình huống | Vị trí đã sửa |
|---|---|
| UC-08 | Bảng 45, trang in 132 (PDF 151) |
| UC-20 | Bảng 56, trang in 138 (PDF 157) |
| UC-24 | Bảng 60, trang in 140 (PDF 159) |
| Phân loại thay đổi nhận xét | Bảng 87, trang in 215 (PDF 234) |

Bản sơ đồ gồm 13 hình chia thành 99 tờ A4. Dùng mục lục PDF để chọn hình, in ở tỷ lệ 100%, ghép theo hàng từ trái qua phải với phần chồng 10 mm. Biên dịch lại bằng lệnh pdflatex diagram-details.tex hai lần trong notes/report/. Các hình gốc vẫn có trong bản chính.

Các nguồn trong ref.bib hỗ trợ lập luận về phương pháp. Bản chỉnh sửa không bổ sung kết quả thực nghiệm mới. Vai trò theo phân công đã cung cấp, thứ tự phối hợp theo tuần là đề xuất lập kế hoạch.

## Lưu vết đánh giá trước khi sửa

Bản trước khi chỉnh sửa gồm 250 trang. Số trang PDF tính từ bìa là 1. Sau phần đầu, trang in 1 tương ứng trang PDF 20. Các số trang và nhận xét dưới đây chỉ áp dụng cho bản cũ.

### Câu 4 — Lựa chọn giải pháp

[13 mục công nghệ](../sections/05-analysis-design/02-technology-solution/) nằm ở trang in 54–66, PDF 73–85. Mỗi trang có một bảng từ 13 đến 25, ba phương án, năm tiêu chí và đoạn biện luận ngay dưới bảng. Cả 13 mục đều nêu hai phương án thay thế và lý do không chọn. Độ cụ thể của đánh đổi khác nhau.

| Mục và lựa chọn | Phương án khác và lý do loại | Đánh đổi và kiểm soát trong báo cáo | Nhận xét |
|---|---|---|---|
| 5.2.1 React + TypeScript | Angular cần đổi vòng đời trình xem. Vue cần chuyển hooks. | Phản hồi muộn có thể lẫn ca. Kiểm tra ca và phiên bản mask. | Đủ |
| 5.2.2 Cornerstone3D | Canvas cần tự xử lý tọa độ. VTK.js cần lớp liên kết thao tác với phiên bản. | Kiểm tra hình học, lưới DWI và phiên bản cha để tránh lưu sai. | Nêu rõ chi phí tự quản lý đồng bộ và phiên bản khi nhúng thư viện. Sai lưới là rủi ro chung của cả ba. |
| 5.2.3 FastAPI | Django cần thay phụ thuộc dịch vụ. Express tách xử lý JavaScript khỏi Python. | Xác thực schema chưa bảo đảm quyền. Dịch vụ kiểm tra phân công và trạng thái khi ký. | Nêu rõ chi phí duy trì chính sách phân quyền trong dịch vụ và cách kiểm thử. Hạn chế schema áp dụng cho cả ba. |
| 5.2.4 PyTorch + NiBabel | Keras cần chuyển mạng và kiểm tra tương đương. ONNX Runtime cần logic khôi phục hình học riêng. | Tiền xử lý dùng chung dễ gây sai lệch đồng thời. Ghép cấu hình với checkpoint và đối chiếu dự đoán chuẩn. | Đủ |
| 5.2.5 UDA đầy đủ | Source-only không dùng miền đích. Mean Teacher đơn lẻ thiếu ghép cặp theo khuếch tán. | Nhiều hàm mất mát gây khó quy kết. Loại lần lượt Fourier và contrastive để kiểm tra. | Đủ ở cấp chiến lược. Thiếu biện luận từng mô-đun ở 5.3.6. |
| 5.2.6 Nhập giọng nói qua trình duyệt | faster-whisper cần dịch vụ xử lý âm thanh. Cloud Speech-to-Text đưa âm thanh tới bên ngoài. | Khó xác minh nơi xử lý. Chỉ bật khi xác nhận xử lý nội viện, cho nhập tay nếu không xác nhận được. | Đủ về thiết kế. Cần bằng chứng triển khai trước nghiệm thu. |
| 5.2.7 WebSocket + LiveKit | WebRTC ngang hàng cần quản lý thêm kết nối. Polling làm chậm cập nhật. | Mất âm thanh trong khi phiên vẫn mở. Tách trạng thái media và xác nhận kết luận qua API. | Đủ |
| 5.2.8 PostgreSQL + Kafka | Redis/Celery cần đối soát trạng thái. API đồng bộ giữ handler suốt tác vụ. | Chờ lấy việc và sự kiện cũ. Đo thời gian chờ, kiểm tra mã lần chạy dưới khóa. | Đủ. Kafka ở mức thiết kế. |
| 5.2.9 FastAPI session/RBAC | SSO cần ánh xạ tài khoản. Gateway thiếu ngữ cảnh ca. | Dịch vụ phải quản lý hết hạn. Giới hạn ngoại lệ khóa, kiểm tra lại phân công và mật khẩu khi ký. | Đủ. Khóa giao diện và hết hạn máy chủ là hai kiểm tra riêng. |
| 5.2.10 PostgreSQL | MySQL cần kiểm chứng lại khóa và migration. MongoDB cần thiết kế lại liên kết phiên bản. | Cạnh tranh khóa với worker. Dùng giao dịch ngắn và kiểm thử đọc lại bản ký. | Đủ |
| 5.2.11 Khóa đối tượng + SQL registry | Hệ tệp cục bộ lệ thuộc máy. Dịch vụ quản lý phụ thuộc chính sách nhà cung cấp. | Có thể khôi phục DB mà thiếu ảnh. Kiểm tra khóa, digest và mask đã ký. | Đủ |
| 5.2.12 API vận hành + watchdog | Prometheus/Grafana cần handler thay đổi trạng thái. Log tập trung cần tra DB để xác định lần chạy. | Mất kết nối DB làm mất quan sát. Kiểm tra kết nối riêng và đối soát trước khi chạy lại. | Đủ |
| 5.2.13 Git + Docker Compose | Cài trực tiếp phụ thuộc từng máy. Kubernetes cần cụm và chính sách lưu trữ. | Compose không chứa dữ liệu hoặc trọng số. Lưu digest và kiểm tra phục hồi theo phiên bản. | Đủ |

### 5.3.6 — Biện luận mô hình còn thiếu

[Mục thiết kế AI](../sections/05-analysis-design/03-design/06-ai-model-design.tex), trang in 77–79, PDF 96–98, giải thích cơ chế, hai hình 29–30 và cách tính thể tích. Bảng 17 giữ nguyên backbone nên không trả lời câu hỏi chọn kiến trúc. Rubric chỉ nhầm 5.2.3 (backend). Mục AI thực tế là 5.2.5. Báo cáo mô tả residual 3D U-Net, lớp ScientificStrokeNet3D. nnU-Net xuất hiện trong tổng quan. Không đổi tên mô hình nếu chưa có bằng chứng tương ứng.

Các đối chiếu dưới đây là gợi ý lập luận cần kiểm chứng, chưa phải kết quả thực nghiệm.

| Quyết định | Đối chiếu cần bổ sung | Đánh đổi và cách kiểm tra đề xuất |
|---|---|---|
| 3D và ba chuỗi | Tách câu hỏi U-Net 2D so với 3D khỏi DWI đơn kênh so với DWI/ADC/FLAIR. | Cân đối ngữ cảnh giữa lát và thông tin đa chuỗi với bộ nhớ, yêu cầu đủ chuỗi và căn chỉnh. So sánh cùng phân tập, ghi bộ nhớ đỉnh và lỗi QC. |
| Fourier chọn lọc | So với không chuyển phổ và chuyển cả ADC. Giải thích vì sao giữ thang ADC khi dùng ADC để chọn mẫu. | Đối chiếu điều kiện bỏ Fourier đã có. Không suy diễn tác động riêng của ADC từ phép thử này. |
| Mean Teacher | So với tự huấn luyện bằng nhãn giả cố định và UDA đối kháng. | Phân tích chi phí teacher và nguy cơ củng cố dự đoán sai. Nêu cách giám sát độ ổn định, tránh khẳng định đối thủ kém hơn nếu chưa đo. |
| Giám sát khoảng cách có dấu | So với chỉ tối ưu phân vùng và phương án nhấn trọng số vùng biên. | Nêu chi phí nhánh phụ và độ nhạy với biên nhãn. Đối chiếu DSC, HD95 nếu có thử nghiệm bỏ SDF. |
| Contrastive có điều kiện khuếch tán và mẫu âm khó ở biên | So với chọn mẫu không điều kiện và chọn âm ngẫu nhiên. | Làm rõ sai lệch lấy mẫu ở tổn thương nhỏ và cơ chế dự phòng trong Phụ lục F. Muốn quy kết cho mẫu âm khó, giữ loss và chỉ đổi cách lấy mẫu. |

Chương 6–7 có DSC 0.8015 ở epoch 57 trên validation D1 và kiểm tra CPU ca sub-strokecase0001 ở ngưỡng 0.40, 590 voxel, 4.72 mL, 15 thành phần. Đây là hai loại bằng chứng riêng. Chưa chứng minh ưu thế trên tập kiểm thử đa trung tâm hoặc đạt p95 180 giây.

### Câu 5 — Bảng 36

[Kế hoạch 15 tuần](../sections/08-conclusion/03-capstone-plan-15w.tex), trang in 108–109, PDF 127–128. Caption và diễn giải ở trang có W8–W15. Bốn cột hiện hữu là Weeks, Phase / focus, Key activities and deliverables, Criterion.

| Trường rubric | Kết quả | Việc cần làm |
|---|---|---|
| Nội dung | Có 15 đầu việc. W2, W6–7, W9 bao quát worker, dispatch, timeout và hiệu chỉnh. W4–5 nêu so sánh mô hình. | W8 chỉ nêu PDF. Bổ sung đối chiếu DICOM SR với cùng bản ký, W9 ghi rõ lưu mask và tính lại thể tích. |
| Thời gian | Đủ W1–W15, không trùng hoặc khuyết tuần. | Giữ nguyên. |
| Nhân sự | 0/15 dòng có người phụ trách. Bìa liệt kê Ngô Tiểu Nghi, Lê Phước Minh Thiện, Phạm Thanh Bảo Ngân. | Gộp Phase / focus với hoạt động để dành cột cho người phụ trách. Cần phân công thực tế, không suy ra từ thứ tự trên bìa. |
| Nghiệm thu | 15/15 dòng gắn mã L, bao phủ L1–L5. Cột Criterion chỉ chứa mã. Điều kiện định lượng nằm rải rác ngoài bảng. | Ghi kết quả kiểm chứng hoặc dẫn đúng NFR tại từng dòng. Không biến tiêu chí dự kiến thành kết quả đo. |

Ví dụ dùng dữ liệu đã có trong báo cáo

- W4–5, L1 — bảy điều kiện trên cùng các ca, xuất DSC và HD95 theo giao thức, đối chiếu ghép cặp.
- W7 và W12, L2 — tách kiểm thử tác vụ quá hạn khỏi phép đo NFR-05 p95 ≤ 180 giây từ nhận đủ ca tới có bản nháp. Ghi tải 10 người dùng đồng thời và 50 ca/ngày.
- W8–10, L3 và L4 — so mã phiên bản mask, kết quả tính lại và bản ký khi mở lại, kiểm tra từ chối truy cập sai quyền và đối chiếu digest sau khôi phục.
- W11, L5 — NFR-07 p95 ≤ 200 ms cho thao tác lát cắt, chuỗi, cửa sổ ảnh hoặc lớp phủ. Không áp ngưỡng này cho tải toàn bộ ảnh.
- W13, L5 — NFR-12 đạt ít nhất 90% lượt hoàn thành không trợ giúp với tối thiểu năm người dùng đại diện, hướng dẫn tối đa 15 phút.

### Câu 6 — Kiểm tra PDF

Đã kết xuất và xem lướt 250 trang, rà chữ trích xuất, mép trang, mục lục, nhãn và nhật ký biên dịch. Đã xác định đủ 95 caption bảng, 62 caption hình. Không thấy bảng tràn lề phải, kể cả Chương 5 và Phụ lục F. Bốn lỗi dưới đây cần kiểm tra lại sau mỗi lần phân trang.

| Bảng | Phụ lục | Trang in | Trang PDF | Lỗi |
|---|---|---|---|---|
| 44, UC-08 | C | 130–131 | 149–150 | Caption và phân tích sang trang sau toàn bộ dữ liệu. |
| 55, UC-20 | C | 136–137 | 155–156 | Caption và phân tích sang trang sau toàn bộ dữ liệu. |
| 59, UC-24 | C | 138–139 | 157–158 | Caption và phân tích sang trang sau toàn bộ dữ liệu. |
| 86, Impression suggestion and edit level | G | 213–214 | 232–233 | Trang cuối chỉ lặp tiêu đề cột trước caption và phân tích, không còn dòng dữ liệu. |

Ưu tiên giữ dòng dữ liệu cuối cùng với caption và diễn giải, hoặc chuyển cả bảng ngắn sang trang tiếp. Kiểm tra macro UseCaseTable ở 5.1.2 và bảng cuối Phụ lục G. Không có cảnh báo Overfull không bảo đảm caption đi cùng dữ liệu.

- 38 bảng 38–75 ở Phụ lục C thiếu nhãn riêng. Gắn nhãn theo UC và dẫn trong đoạn giới thiệu từng nhóm. 57 bảng có nhãn đều có tham chiếu. Cả 62 hình có nhãn. Các hình 44, 47–48, 51–52, 55–56 nằm trong dải số được dẫn, không có lệnh dẫn riêng.
- Các sơ đồ dày chữ ở PDF 90–92, 95, 184–191 và 197 cần xem ở cỡ in thực. Ưu tiên tách cụm hoặc dùng bản vector. Rà ảnh thu nhỏ không xác nhận được cỡ chữ từng nhãn. Trang PDF 98 mở đầu bằng phần cuối từ “selection” của bước 1.
- Hai cảnh báo Underfull ở đường dẫn checkpoint trong Phụ lục B và tiêu đề Phụ lục F. Không thấy caption hình bị tách khỏi hình.
- Trong nội dung chính không thấy giọng thử nghiệm bị cấm. Từ “prototype” ở PDF 131 là một phần tên bài báo. “ISLES 2022” ở PDF 132 thuộc tên tài liệu. Giữ nguyên tiêu đề gốc. PDF 133 có “mri” và “dwi” trong tiêu đề tài liệu, nên kiểm tra viết hoa được bảo vệ trong BibTeX. Tên tệp viết thường và tiêu đề bìa viết hoa không phải lỗi chính tả.
- Đối chiếu trước đó và nhật ký bản PDF xác nhận 91 khóa trích dẫn đều có trong refs/ref.bib. Đây là kiểm tra liên kết nội bộ, chưa xác minh độc lập nội dung từng nguồn hay độ đầy đủ của khai báo công cụ AI.
