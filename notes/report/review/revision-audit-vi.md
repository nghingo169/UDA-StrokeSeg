# UDA-StrokeSeg — Biên bản rà soát báo cáo

Đã sửa 34 tệp LaTeX và một tệp BibTeX. Số chương theo thứ tự nạp trong `main.tex`. Mục tiêu SLA và tiêu chí nghiệm thu được trình bày riêng với số đo thực nghiệm. Lần rà soát tài liệu này không chạy lại mô hình, kiểm thử tải hay nghiên cứu lâm sàng.

## Tệp và phạm vi thay đổi

| Phạm vi | Tệp | Thay đổi |
|---|---|---|
| Toàn báo cáo | [`main.tex`](main.tex) | Dùng APA với Biber, đặt dấu hai chấm sau số bảng và hình. Giữ nhận xét cùng hình, bảng hoặc phần cuối của bảng dài. |
| Chương 1 | [`1.2.Goals.tex`](sections/01-introduction/02-objectives.tex)<br>[`1.3.Scope.tex`](sections/01-introduction/03-scope.tex) | Chuẩn hóa ISLES-2022 và liên kết phạm vi xác minh với L1–L5. |
| Chương 2 | [`chapter2.tex`](sections/02-background-knowledge/01-clinical-and-imaging-background.tex) | Chuẩn hóa tên bộ dữ liệu, giữ diễn giải nền tảng kỹ thuật cùng hình và bảng. |
| Chương 3 | [`related_work.tex`](sections/03-related-work/01-papers-and-studies.tex) | Gắn nhận xét về nghiên cứu liên quan và đối chứng với bảng và hình. |
| Chương 4 | [`4.1.Business-context.tex`](sections/04-proposed-system/01-business-context.tex)<br>[`4.2.System-description.tex`](sections/04-proposed-system/02-system-description.tex)<br>[`4.3.User-requirements.tex`](sections/04-proposed-system/03-user-requirements.tex) | Xác định vùng dữ liệu bệnh viện, phân biệt sử dụng lâm sàng với xuất dữ liệu nghiên cứu. Đồng bộ phê duyệt model và phân tích luồng nghiệp vụ. |
| Chương 5 | [`ai-model-design.tex`](sections/05-analysis-design/03-design/06-ai-model-design.tex)<br>[`api-design.tex`](sections/05-analysis-design/03-design/07-api-design.tex)<br>[`business-process.tex`](sections/05-analysis-design/01-analysis/01-business-process.tex)<br>[`class-design.tex`](sections/05-analysis-design/03-design/04-class-design.tex)<br>[`database-design.tex`](sections/05-analysis-design/03-design/05-database-design.tex)<br>[`processing-policies.tex`](sections/05-analysis-design/03-design/10-processing-policies.tex)<br>[`sequence-design.tex`](sections/05-analysis-design/03-design/03-sequence-design.tex)<br>[`sitemap-design.tex`](sections/05-analysis-design/03-design/02-sitemap-design.tex)<br>[`system-architecture.tex`](sections/05-analysis-design/03-design/01-system-architecture.tex)<br>[`technology-solution.tex`](sections/05-analysis-design/02-technology-solution/01-frontend.tex)<br>[`testcase-design.tex`](sections/05-analysis-design/03-design/09-test-case-design.tex)<br>[`ui-ux-design.tex`](sections/05-analysis-design/03-design/08-ui-ux-design.tex)<br>[`use-case-modeling.tex`](sections/05-analysis-design/01-analysis/02-use-case-modeling.tex) | Ánh xạ bốn lớp, chuẩn hóa 13 quyết định công nghệ. Giải thích quyền, sửa mask, ký và đính chính. Gắn phân tích với sơ đồ và bảng so sánh. |
| Chương 6 | [`chapter.tex`](sections/06-implementation-testing/01-implementation.tex) | Tách kết quả đã ghi nhận khỏi điều kiện nghiệm thu. Ghi rõ mã 501, 503 và giới hạn của kiểm thử media mô phỏng. |
| Chương 7 | [`chapter.tex`](sections/07-system-evaluation/01-frontend-evaluation.tex) | Phân biệt phép đo, mục tiêu và bằng chứng theo L1–L5. |
| Chương 8 | [`chapter.tex`](sections/08-conclusion/01-achievements.tex) | Giới hạn kết luận theo phạm vi kiểm chứng và liên kết với lịch nghiệm thu. |
| Kế hoạch | [`plan.tex`](sections/08-conclusion/03-capstone-plan-15w.tex) | Giữ diễn giải lịch 15 tuần ngay dưới bảng. |
| A | [`appendix.tex`](appendices/appendix-a-requirements-traceability.tex) | Đối chiếu ma trận truy vết với năm nhóm nghiệm thu. |
| C | [`design-use-cases.tex`](appendices/appendix-c-design-use-cases.tex) | Bổ sung hệ quả và phép kiểm cho 38 ca sử dụng. Tách khóa trình duyệt khỏi hết hạn phía máy chủ. Yêu cầu hai phê duyệt khi kích hoạt model. |
| D | [`design-diagrams.tex`](appendices/appendix-d-design-diagrams.tex) | Phân tích quyền, phiên bản, kết nối lại và khôi phục ngay dưới 27 sơ đồ. |
| E | [`design-data-model.tex`](appendices/appendix-e-design-data-model.tex) | Phân biệt khóa cục bộ, tham chiếu đầu vào và mã giả danh đề xuất. Dùng tên quan hệ SQL hiện hữu. |
| F | [`design-contracts.tex`](appendices/appendix-f-design-contracts.tex) | Điều chỉnh độ rộng bảng API, mã HTTP, khóa phiên, vùng dữ liệu bệnh viện và mốc L2, L4. |
| G | [`design-tests.tex`](appendices/appendix-g-design-tests.tex) | Tách phép thử hết hạn máy chủ khỏi khóa trình duyệt. Giữ nhận xét cùng bảng kiểm thử. |
| Danh mục yêu cầu | [`requirements-catalog.tex`](appendices/appendix-h-requirements-catalog.tex) | Đồng bộ US-10 với FR-37 về đính chính bằng phiên bản ký mới. Giữ nhận xét ở cuối bảng. |
| References | [`ref.bib`](refs/ref.bib) | Thống nhất tên kỷ yếu MICCAI, giữ nguyên tác giả, khóa trích dẫn, DOI và năm có trong nguồn. |
| Nguồn lưu trữ | [`key-user-groups.tex`](sections/04-proposed-system/source-notes/key-user-groups.tex)<br>[`clinical-workflow.tex`](sections/04-proposed-system/source-notes/clinical-workflow.tex) | Điều chỉnh phần nhận xét và cách mô tả quy trình ở hai tệp không được nạp trong bản PDF. |

## Before → After

Ví dụ đầu lấy từ bản `main.pdf` cũ. Các dòng còn lại đối chiếu nguồn trước và sau lần rà soát này.

| Vị trí | Trước | Sau |
|---|---|---|
| Phạm vi | “a research prototype” | “The baseline release verifies mask validation, selected access rules and the association between a signed report and its reviewed mask.” L1–L5 xác định phạm vi nghiệm thu. |
| 5.2.8 | Quyết định về hàng đợi chưa tách rõ vai trò của hai thành phần | “The design selects a PostgreSQL queue with Kafka notifications.” PostgreSQL lưu lần xử lý. Kafka báo thay đổi. Kiểm tra mã lần xử lý trước khi công bố kết quả giúp kiểm soát phát lại. |
| 5.2.12 | Hai phương án đối chứng dùng chung một nhận xét | Phân tích riêng yêu cầu tích hợp khi dùng Prometheus và Grafana cùng giới hạn của việc chỉ đọc nhật ký. Đối chiếu trạng thái tác vụ trước khi phục hồi điều phối. |
| 5.3 và phụ lục C | Đoạn sau UC-07 chỉ có một câu và có thể tách khỏi bảng | Phân tích phiên bản cha, xung đột, tính lại số đo, bảo toàn ghi chú và kiểm tra khi mở lại. Đưa đoạn này vào phần cuối của bảng dài. |
| 6.1 và phụ lục F | “HTTP 503 because worker control is disconnected” | Giữ `\texttt{HTTP 503}` như bằng chứng có phạm vi xác định. L2 yêu cầu quan sát được thay đổi trạng thái điều phối trước khi chấp nhận thao tác tạm dừng. |
| US-10 và FR-37 | Sửa kết quả bằng cách gửi lại ca từ PACS | Bác sĩ xác thực lại và tạo phiên bản ký mới có liên kết đến bản trước. Gửi lại ảnh là luồng tiếp nhận riêng. |
| Phiên đăng nhập | Tham gia hội chẩn được mô tả là tự duy trì phiên | Giao diện kiểm tra ca đang chọn ở trạng thái `Critical`. Khóa sau 15 phút và thời gian mở khóa 5 phút là hai điều kiện riêng. |

## NEED_DATA

| Mốc | Bằng chứng cần có để kết luận |
|---|---|
| L1 | Danh sách ca D1–D3 và phân hoạch thực tế, kết quả từng ca cho bảy điều kiện, so sánh ghép cặp, nguồn atlas. Điểm validation và một lần tái tạo mask không xác định độ chính xác liên trung tâm. |
| L2 | Dấu thời gian từ lúc nhận đủ chuỗi đến công bố kết quả, log phát lại sự kiện, bằng chứng xử lý quá hạn 180 giây, tạm dừng và chuyển đọc thủ công. |
| L3 | Nhật ký nhiều phiên thật cho sửa mask, tính lại thể tích, kết nối lại, cấp quyền LiveKit và xác nhận kết luận. Đối chiếu phiên bản khi mở lại. |
| L4 | Cấu hình mạng bệnh viện, cơ chế sinh mã giả danh và tách bảng ánh xạ, mẫu kiểm tra DICOM và sự kiện đã loại định danh. Bằng chứng hết hạn phía máy chủ, hai phê duyệt cùng digest, tệp PDF và DICOM SR khớp bản ký và thử phục hồi dữ liệu. |
| L5 | Nhật ký thời gian, tải, lỗi và tài nguyên dưới cấu hình xác định. Đánh giá với người dùng lâm sàng cần phê duyệt và số lần hoàn thành thực tế. |
| Thư mục | Cần ngày công bố hoặc cập nhật có thể kiểm chứng nếu muốn thay `n.d.`. Không lấy năm truy cập hoặc hậu tố khóa trích dẫn làm năm xuất bản. |

## Căn cứ và kiểm tra

- `apps/server/app/db/domain.py` tạo tham chiếu từ accession. Tham chiếu này chưa chứng minh dữ liệu đã được khử định danh. `patient_pseudo_id` là tên trong hợp đồng tiếp nhận đề xuất, ánh xạ tới `external_patient_ref`.
- `apps/web/src/App.tsx` và `useSessionTimeout.ts` xác định điều kiện giữ phiên và khóa màn hình. Phép thử FR-11 kiểm tra riêng thời hạn phía máy chủ.
- `ops/docker/postgres/init/` định nghĩa `audit_log`, `domain_adaptation_run` và `report`. Không gán mốc kích hoạt cho thực thể giả định khi không có migration hoặc log tương ứng.
- pdfLaTeX và Biber tạo 251 trang, 62 hình, 95 bảng. Cả 91 khóa trích dẫn có trong thư mục. Log cuối không có tham chiếu chưa xác định hoặc cảnh báo tràn khung. Đã kiểm tra trực quan mẫu bảng 18, 25 và 79. Mỗi bảng công nghệ có bốn gạch đầu dòng, ba phương án, năm tiêu chí và đoạn chốt 5–6 câu trên cùng trang với bảng.
- Giữ nguyên cụm “prototype-based contrastive learning” và cách viết “ISLES 2022” trong nhan đề công bố gốc. Không đổi nhan đề để khớp thuật ngữ trong phần nội dung.


**Các khóa đang trích dẫn thiếu trường năm hoặc ngày xuất bản trong nguồn BibTeX (32)**

`rapidai2026`, `brainomix2026`, `vizindications2026`, `dicom_ps31`, `dicomprofile`, `ohifdocs2026`, `cornerstonedocs2026`, `reactdocs2026`, `fastapidocs2026`, `pytorchdocs2026`, `simpleitkdocs2026`, `nibabeldocs2026`, `typescriptdocs`, `vitedocs`, `webspeechdocs`, `websocketdocs`, `kafkadocs`, `postgresdocs`, `miniodocs`, `prometheusdocs`, `grafanadocs`, `gitdocs`, `dockerdocs`, `nifti1`, `redisdocs`, `celerydocs`, `livekitdocs`, `fasterwhisperdocs`, `weasyprintdocs`, `nhlbiStroke`, `dicomRetrieve`, `nistRbac`.
