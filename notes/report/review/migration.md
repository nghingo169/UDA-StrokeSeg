# UDA-StrokeSeg — Biên bản chỉnh lý báo cáo

[Cây thư mục](tree.txt) · [Bảng ánh xạ](path-map.md) · [Kiểm kê trước](inventory-before.txt) · [Kiểm kê sau](inventory-after.txt) · [PDF](../main.pdf)

## Phạm vi

Giữ vị trí notes/report/ của dự án. Các tệp trong review/ có từ trước là hồ sơ lịch sử. Số mục trong các hồ sơ đó phản ánh thời điểm rà soát. Khi tra cứu bản hiện hành, dùng mục lục PDF và bảng ánh xạ.

- Chương 2 có sáu mục. Chương 3 kết thúc bằng khoảng trống nghiên cứu và ưu tiên đánh giá. Chương 8 giữ hai mục đã có và kế hoạch 15 tuần dưới dạng phần không đánh số trước tài liệu tham khảo.
- Chương 5 chuyển phân tích lên 5.1, giữ 13 lựa chọn công nghệ ở 5.2, đưa kiến trúc vào 5.3.1 và giữ chín mục thiết kế tiếp theo. Phần tổng kết là 5.4. Cấp dưới tiểu mục vẫn có tiêu đề, không đánh số thêm.
- Tóm tắt tiếng Việt được tách sang frontmatter/abstract-vi.tex. Tệp này, bảng thuật ngữ cũ và ba bản đối chiếu trong source-notes/ không tham gia biên dịch. Giữ nguyên các dấu kết thúc đầu vào của những bản lưu để tránh trùng nhãn.
- Dùng bốn lớp Web Application & Services, Event Backbone & Distribution, AI Processing Pipeline và Data & Storage. Kafka thuộc thiết kế tích hợp. Hàng đợi PostgreSQL lưu trạng thái tác vụ. Việc phát thông báo không thay thế kiểm tra quyền trên từng ca.

## Ví dụ trước và sau

| Vị trí | Trước | Sau |
|---|---|---|
| 4.2 | Held-out benchmarking will assess segmentation agreement with reference masks | The evaluation protocol reserves held-out masks for measuring segmentation agreement. |
| 5.2.3 | Schemas / Documentation / Python services | Intake schemas / API contracts / Python imaging |
| 5.2.5, sau bảng | The source-only model measures transfer without target images. | The source-only model measures transfer without target images, so it cannot test target alignment. |
| 5.3.10, sau bảng | The distinction in Table … determines what survives recovery. | Resetting a counter cannot resolve a quarantined transfer or revoke a signed finding. |
| Chương 6 | Exceed the designed 180-second inference limit. | Exceed 180 seconds from complete receipt without a draft. |
| Ghi chú mô hình | Laterality và territory là giá trị điền sẵn | The worker stores default values for laterality and territory. These fields do not establish anatomical localization. |

Nguồn TeX ban đầu không có từ prototype ở phần mô tả hệ thống. Giữ riêng kết quả chạy thực tế và tiêu chí nghiệm thu. Các bảng dài đặt chú thích và phân tích ở chân trang cuối hoặc sau dòng dữ liệu cuối. Hình chính dùng phần phân tích bên dưới chú thích. Logo bìa và danh sách viết tắt thuộc phần đầu, không đánh số như hình hoặc bảng chuyên môn.

## NEED_DATA

| Mốc | Bằng chứng cần bổ sung hoặc đối chiếu |
|---|---|
| L1, Chương 7 và Phụ lục B | Đối chiếu số ca khác nhau giữa tổng quan giao thức và Stage 1 bằng danh sách phân tập thực sau lọc. Cần dữ liệu theo ca cho bảy cấu hình, DSC, HD95, so sánh ghép cặp và khoảng bất định. Một lần chạy CPU tái lập mặt nạ đã lưu không đo độ chính xác liên trung tâm. |
| L1, Stage 7 | Xác minh mẫu MNI152 T2, mặt nạ não, atlas và affine hoặc nguồn gốc dữ liệu vùng cấp máu thay thế. Không diễn giải các giá trị mặc định là kết quả định vị. |
| L2 | Cần dấu thời gian từ lúc nhận đủ ca đến khi có bản nháp, gồm chờ hàng đợi, đọc ảnh và khôi phục lưới. Kiểm tra cảnh báo quá hạn, đường đọc thủ công và kết quả đến muộn. 180 giây là mục tiêu p95 của NFR-05. |
| L3 | Đối chiếu lại TC-02 và TC-09 có lỗi thu thập kiểm thử tại Chương 6. Cần bằng chứng phiên hội chẩn kết nối lại và truy xuất đúng phiên bản ký trong môi trường tích hợp. |
| L4 | Kiểm tra ánh xạ patient_pseudo_id sang external_patient_ref, tách dữ liệu định danh, chặn truy cập sai ca, khóa trình duyệt và hết hạn phía máy chủ. Xác nhận vị trí xử lý âm thanh, quyền xuất và đối chiếu mã băm sau khôi phục. |
| L5 | Cần nhật ký tải, độ trễ thao tác và tỷ lệ hoàn thành không trợ giúp của người dùng đại diện. Kiểm thử bằng dữ liệu mô phỏng không cung cấp tỷ lệ hoàn thành lâm sàng. |

## Tái biên dịch

Chạy trong notes/report/ với pdfLaTeX và Biber. Sau khi đổi mục lục hoặc bảng dài, chạy thêm pdfLaTeX nếu nhật ký yêu cầu.

    pdflatex -interaction=nonstopmode -halt-on-error main.tex
    biber main
    pdflatex -interaction=nonstopmode -halt-on-error main.tex
    pdflatex -interaction=nonstopmode -halt-on-error main.tex


## Kết quả kiểm tra

- pdfLaTeX và Biber tạo PDF 250 trang. Danh mục hình giữ 62 mục và danh mục bảng giữ 95 mục. Bảng đầu tiên mang số 1. Không có cảnh báo tràn khung, trùng nhãn hoặc tham chiếu chưa giải quyết trong lượt cuối.
- Toàn bộ nguồn giữ 201 lệnh đặt nhãn, 253 lệnh tham chiếu và 171 lệnh trích dẫn. Cả 91 khóa trích dẫn đều có trong 150 mục thư mục. Kiểm tra này xác nhận khóa và liên kết nội bộ, chưa thẩm định nội dung từng nguồn bên ngoài.
- Các mục 5.2.1–5.2.13 bắt đầu ở trang 54–66 theo số in trên trang. Mỗi mục có bốn bước, bốn ý tổng quan và năm tiêu chí so sánh ba phương án. Kiến trúc hệ thống ở 5.3.1.
- Hai cảnh báo Underfull hbox liên quan đến dòng chứa tên checkpoint ở Phụ lục B và tiêu đề dài của Phụ lục F. Nên xem lại khoảng cách chữ khi duyệt bản in. Không ép các câu dẫn, ghi chú và đoạn phân tích ngắn thành bốn câu nếu chỉ làm lặp ý.
- Các tệp ảnh, sơ đồ, notebook, checkpoint, mặt nạ và thư mục BibTeX khớp từng byte với bản trước. Bản gốc cục bộ ở ../../.cache/uda-before-1612/.
