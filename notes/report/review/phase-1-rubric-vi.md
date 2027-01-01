# Đối chiếu báo cáo UDA-StrokeSeg với barem Phase 1

Đánh giá này dựa trên nguồn LaTeX, PDF, đặc tả, mã kiểm soát quyền và kết quả thử nghiệm đã ghi trong báo cáo. Không chạy lại thí nghiệm hoặc chấm thay hội đồng. Sáu tiêu chí đầu chiếm 80 điểm. Thuyết trình chiếm 20 điểm riêng.

| Câu | Nhận định | Bằng chứng và giới hạn |
|---|---|---|
| 1 · Mục tiêu · 10 | Có cơ sở hướng tới A | Mục 1.1–1.4 đặt ba câu hỏi về khả năng chuyển miền và một câu hỏi về truy vết kết quả. Mục 7.1 và 8.1 đối chiếu với kết quả. Đóng góp giới hạn ở hỗ trợ đọc ảnh và ghi nhận kết quả. |
| 2 · Yêu cầu · 10 | Có cơ sở hướng tới A, cần phân biệt đặc tả và nghiệm thu | Mục 4.7–4.8 và Phụ lục H có 29 user story, 94 FR, 12 NFR và 5 DR. Cả 111 đặc tả có mã kiểm chứng. Đây là độ phủ về cấu trúc. Đánh giá trên 80% rõ ràng và khả thi cần ít nhất 89 đặc tả được thẩm định nếu lấy 111 làm mẫu số. Chưa có kết quả thẩm định độc lập. |
| 3 · Tổng quan · 10 | Đủ ngưỡng định lượng của A | Mục 3.1–3.3 phân tích phân đoạn có giám sát, khác biệt giữa trung tâm, thích nghi miền và học tương phản. Các công trình gồm U-Net, DeepMedic và nnU-Net. Phần so sánh công cụ bổ sung góc nhìn về quy trình duyệt ảnh. |
| 4 · Giải pháp · 30 | Có cơ sở hướng tới A | Mục 5.2 so sánh phương án ở 13 nhóm công nghệ. Mục 5.3 nối yêu cầu, thiết kế và phép kiểm tra. Mục 7.1 đối chiếu bảy cấu hình. Mô hình đầy đủ đạt HD95 8,74 mm và F1 theo tổn thương 0,7375. Biến thể bỏ contrastive đạt Dice 0,8005. Lý do chọn cấu hình phụ thuộc tiêu chí biên và khả năng chuyển miền. |
| 5 · Kế hoạch · 10 | Có đủ bốn thành phần của A | Mục 8.3–8.6 có 15 tuần làm việc từ 11/01 đến 09/05/2027, nghỉ W4–W5. Thiện phụ trách AI, Nghi phụ trách dữ liệu, backend và hạ tầng, Ngân phụ trách giao diện và thử nghiệm người dùng. Lịch ghi đầu ra, phụ thuộc và điều kiện nghiệm thu. |
| 6 · Báo cáo · 10 | Cấu trúc và bằng chứng hỗ trợ A | Tám chương có Summary. Chương 5 giữ UC-07 và UC-18, các đặc tả khác ở Phụ lục C. Các hình chi tiết ở D, E và I. Caption bảng ở trên, hình ở dưới. Danh sách đối chiếu hình nằm trong diagram-coverage.csv. Kiểm tra tự động không đánh giá được mọi lỗi chính tả hoặc độ dễ đọc khi in. |
| 7 · Thuyết trình · 20 | Chưa thể chấm | Cần quan sát buổi trình bày, mức độ tự tin, mạch chuyển giữa người nói và thời gian thực tế. |

## Kết quả rà soát bản PDF cuối

- Bản [main.pdf](../main.pdf) có 297 trang PDF, 115 hình và 123 bảng đánh số. Đối chiếu 1.178 liên kết nội bộ với đích trong PDF, không có đích thiếu. Lần biên dịch cuối không báo tham chiếu chưa xác định hay tràn khung. Số trang dưới đây là số in trên trang.
- [Danh sách hình](diagram-coverage.csv) đối chiếu 75 PNG và một hình LaTeX với nhật ký biên dịch, số hình và trang. Tám tệp Mermaid là nguồn của tám PNG lớp. Phụ lục E có sơ đồ logic chung và sáu nhóm riêng. Các sơ đồ tuần tự có nhiều nhãn nhỏ nên dùng bản phóng to khi trình bày.
- Mục 5.1 giữ đặc tả UC-07 và UC-18 ở trang 48–49. Mục 5.2 có 13 bảng so sánh công nghệ. Mục 5.3 mở đầu bằng bảng nối yêu cầu với quyết định thiết kế và cách kiểm chứng. Cả 10 tiểu mục có hình hoặc bảng kèm phân tích. Bảng 29, trang 72, nối tám nhóm lớp với các hình 74–81 ở Phụ lục D.
- Phụ lục H có đủ 111 mã yêu cầu hệ thống khác nhau, mỗi dòng ghi vai trò và phương pháp kiểm chứng. Có 64 mã T, 42 mã D và 5 mã I. Các con số này thống kê cách kiểm chứng dự kiến. Khi thẩm định Câu 2, cần xét thêm hành vi quan sát được, điều kiện áp dụng và khả năng triển khai. Đặc biệt cần xác nhận giao diện HRM và PACS, cấu hình máy đo độ trễ, tải theo ngày và khả năng tiếp cận người dùng lâm sàng.
- UC-18 và FR-57 tách người đề xuất khỏi chủ tọa được phân công. Với ca khẩn, bác sĩ điều trị tạo yêu cầu có thể tự nhận vai trò chủ tọa. UC-20, UC-43 và FR-65 phân biệt lời mời đang chờ với tư cách thành viên. FR-64 vẫn yêu cầu ca đã ký khi mời bác sĩ điều trị.
- FR-58 đã được kiểm tra trong TC-15 (trang 97–99). Hai yêu cầu đồng thời trả cùng mã phiên. Chrome mở lại phiên cho thành viên và giữ nguyên lý do cùng danh sách tham gia. Người đã từ chối nhận HTTP 409 khi yêu cầu mở lại. Bác sĩ ngoài phòng không thấy phiên trong danh sách và nhận HTTP 403 khi truy xuất trực tiếp.

## Đối chiếu phiên bản và bằng chứng

| Nội dung | Tài liệu đối chiếu | Kết luận |
|---|---|---|
| API | FastAPI OpenAPI 0.1.0 và Phụ lục F | Khớp cả phương thức, đường dẫn và tên của 81 thao tác HTTP trên 78 đường dẫn. WebSocket được mô tả riêng. |
| Phân quyền | Tóm tắt song ngữ, mục 4.7, UC-18, FR-45, FR-57, FR-58, FR-65 và TC-02, TC-14, TC-15 | Người đề nghị và chủ tọa có quyền khác nhau. Bác sĩ chỉ định được xem ảnh gốc trước ký. Việc chấp nhận lời mời và việc mở lại phiên là hai thao tác riêng. |
| Kết quả kiểm thử | [Node](node-run.txt), [pytest](pytest-run.txt), [Playwright](spec-run.txt), [Chrome với API thật](order-invitation-live.json) | Khớp số liệu Chương 6. Luồng Chrome bổ sung được báo cáo riêng để tránh đếm trùng. |
| Cách trình bày | Chương 1–8, Phụ lục A–I và danh mục bảng, hình | Caption bảng ở trên, caption hình ở dưới. Phần phân tích biểu đồ tải worklist nằm ngay sau hình. Logo ở bìa không đánh số. |

### Cách đánh giá Câu 2

Mẫu số 111 gồm các yêu cầu hệ thống. 29 user story diễn đạt nhu cầu của người dùng và có thể liên kết với nhiều yêu cầu nên không cộng vào mẫu số này. Khi rà từng mã, kiểm tra chủ thể, điều kiện áp dụng, kết quả quan sát được và nguồn lực để thực hiện. Ba nhóm cần đặc biệt lưu ý khi bảo vệ gồm

- FR-05–07, FR-14 và DR-01–03 phụ thuộc vào quyền truy cập HRM, PACS và chất lượng dữ liệu nguồn. Cần phân biệt thử nghiệm với dữ liệu công khai và tích hợp tại bệnh viện.
- FR-79 và NFR-04 cần bằng chứng phục hồi dữ liệu theo hai giới hạn thời gian. Bản sao lưu tồn tại chưa chứng minh được khả năng phục hồi.
- NFR-05–09 và NFR-12 cần cấu hình máy, tải thực tế và người dùng phù hợp. Một lượt chạy nén 50 ca chưa xác nhận kết quả vận hành cả ngày.

Đây là các điều kiện cần kiểm tra, không phải danh sách yêu cầu bị đánh trượt. Hội đồng có thể đánh giá tính khả thi của giải pháp Phase 1 qua thiết kế và kế hoạch nghiệm thu trước khi triển khai thực địa.

## Các điểm cần nói rõ khi bảo vệ

- TC-02 đã xác nhận BR-07 và FR-45 trên PostgreSQL cô lập. Bác sĩ chỉ định xem được DWI, ADC và FLAIR trước ký, không kèm mask nháp. TC-14 kiểm tra quyền phản hồi và truy cập sau khi nhận hoặc từ chối lời mời. Chrome đã tải đủ ba tệp MRI khớp từng byte với ISLES 2022 và hiển thị lát 37. Với hai ca đã ký, API phòng chờ trả 200 sau khi nhận lời và 403 sau khi từ chối. Xem [kết quả E2E](order-invitation-live.json).
- Đủ 44 đặc tả từ UC-01 đến UC-44. Chương 5 trình bày UC-07 và UC-18, 42 ca còn lại ở Phụ lục C. TC-QC, TC-RESTORE, TC-INVITE và TC-CLOSE là các ca nghiệm thu tương ứng với UC-41–44. Đặc tả không thay thế kết quả chạy thử.
- Mục 6.2 phân biệt bộ hồi quy đạt 27 + 80 + 6 với lỗi thử lại hội chẩn trong đợt riêng. Mục 7.4 phân biệt 50 nghiên cứu trong một lượt tải nén với vận hành đủ ngày. Chưa có căn cứ khẳng định hiệu quả lâm sàng.
- Có thể đề nghị hội đồng xem xét điểm thưởng cho so sánh loại bỏ thành phần, đánh giá zero-shot trên 45 ca và kiểm tra đường đi từ checkpoint tới lớp phủ trên ba chuỗi MRI. Hội đồng quyết định mức thưởng, tổng tối đa 100.

## Gợi ý diễn tập câu 7

Dành 10% thời gian cho vấn đề và mục tiêu, 15% cho khoảng trống nghiên cứu, 25% cho lựa chọn thiết kế, 20% cho minh họa UC-07 và UC-18, 20% cho kết quả và 10% cho giới hạn và kế hoạch. Ghi thời gian thực tế từng phần. Khi minh họa, chỉ ra phiên bản mask trước và sau chỉnh sửa, sau đó giải thích vì sao kết luận của chủ tọa không thay đổi báo cáo đã ký. Chuẩn bị hình dự phòng nếu demo trực tiếp gián đoạn.
