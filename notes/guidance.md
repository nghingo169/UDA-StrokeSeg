# Quy chuẩn Format, Cấu trúc & Viết Báo cáo Kỹ thuật (*UDA-StrokeSeg*)

*(Tài liệu hợp nhất từ quy chuẩn báo cáo mẫu IntelliDSA và Writing Guide cho Section 5.2)*

---

## 1. Phân cấp (Hierarchy) & Quy ước Tiêu đề (Heading)

* **Cấu trúc phân tầng chuẩn:**
  * Chương: `1`, `2`, `3`, `5`...
  * Mục chính: `1.1`, `2.1`, `5.2`...
  * Tiểu mục: `2.1.1`, `5.2.1`, `5.2.2`...
* **Quy ước đặt tên tiêu đề:**
  * Sử dụng **sentence case** (chỉ viết hoa chữ cái đầu tiên, tên riêng và từ viết tắt kỹ thuật như *API*, *UDA*, *SLA*) đồng nhất cho toàn bộ các cấp tiêu đề.
  * Đảm bảo ánh xạ **1-1** với sơ đồ kiến trúc hệ thống (ví dụ: 4 lớp kiến trúc ở Section 5.1 *Web Application & Services*, *Event Backbone & Distribution*, *AI Processing Pipeline*, và *Data & Storage*).
* **Lỗi cần tránh:**
  * Không trộn lẫn số và chữ cái trong đánh số tiêu đề mục (tránh dùng `2.1.1.a` hoặc `(a), (b)`).
  * Kiểm tra kỹ lỗi chính tả, khoảng trắng và ngắt dòng trước khi xuất mục lục tự động (ví dụ: *choosing*, không viết *chosing*).

---

## 2. Phân đoạn (Paragraphing) & Nhịp điệu trình bày

* **Độ dài đoạn văn:** Duy trì mỗi đoạn từ **4–7 câu** (khoảng 60–120 từ), tránh để bất kỳ khối văn bản liên tục nào vượt quá 6–8 dòng.
* **Nhịp điệu luân phiên:** Xen kẽ hài hòa giữa các thành phần trình bày:
  > Đoạn văn mở đầu $\rightarrow$ Danh sách bullet đặc điểm $\rightarrow$ Bảng/Hình minh họa $\rightarrow$ Đoạn văn phân tích & kết luận.
* **Nguyên tắc chống "bảng/hình mồ côi":** Tuyệt đối không kết thúc một tiểu mục ngay sau bảng biểu hoặc hình ảnh. Luôn có ít nhất 1 đoạn phân tích, nhận xét hoặc chốt lựa chọn nằm ngay bên dưới.

---

## 3. Cách sử dụng Bullet & Danh sách

Tùy theo tính chất nội dung, áp dụng một trong ba định dạng sau:

1. **Bullet có cụm từ mở đầu in đậm (Lead-in Bold):** Dùng cho định nghĩa, tính năng cốt lõi, tiêu chí kiến trúc hoặc rủi ro kỹ thuật giúp người đọc quét nhanh ý chính:
   * **Tên thành phần / Tính năng:** Giải thích ngắn gọn vai trò và tác động kỹ thuật trực tiếp tới hệ thống.
2. **Bullet lồng nhau (Nested Bullets):** Dùng khi mô tả cấu trúc thư mục, phân lớp kiến trúc (layered architecture) hoặc nhóm chức năng con:
   * `User Management Service`
     * **API Facade Layer:** Tiếp nhận và xác thực định dạng request.
     * **Business Layer:** Xử lý nghiệp vụ phân quyền và trạng thái người dùng.
3. **Danh sách đánh số (`1., 2., 3.`):** Chỉ dùng cho **quy trình tuần tự**, **luồng xử lý theo thời gian (pipeline)** hoặc **các bước thực thi thuật toán**.

---

## 4. Văn phong Học thuật, In đậm & Format Kỹ thuật

* **Văn phong (Academic Tone & Register):**
  * Sử dụng văn phong kỹ thuật khách quan, ngôi thứ ba hoặc đại từ học thuật tập thể (*"our system"*, *"the proposed architecture"*, *"this project"*).
  * Tránh từ ngữ cảm thán, khẩu ngữ hoặc quảng cáo quá mức (*"revolutionary"*, *"the best ever"*).
  * Mọi nhận định cần gắn với thông số kỹ thuật cụ thể (ví dụ: *"180-second SLA timeout"*, *"15-minute idle session timeout"*, *"multi-sequence DWI, ADC, and FLAIR volumes"*).
* **Từ nối gợi ý (Discourse Markers):**
  * **Mở rộng ý:** *Furthermore, In addition to..., At its core, Specifically,*
  * **Đối chiếu & Đánh đổi:** *Unlike [Alternative A], Compared to [Alternative B], While [Alternative A] excels at..., In contrast, On the other hand,*
  * **Tổng hợp & Kết luận:** *Based on the comparative evaluation, Consequently, In summary, To mitigate this limitation,*
* **Quy tắc In đậm (Bolding):**
  * Dùng cho **nhãn mở đầu** trong bullet hoặc đầu đoạn ngắn (ví dụ: **System role and requirements:**, **Selection justification:**).
  * Dùng cho **tên công nghệ hoặc khái niệm trọng tâm** khi mới giới thiệu hoặc nhấn mạnh sự đối lập. Không in đậm cả câu dài.
* **Định dạng kỹ thuật:**
  * **Code / File / Đường dẫn / Biến:** Đặt trong cặp dấu backtick `` ` `` (ví dụ: `faster-whisper`, `App.tsx`, `/users/{user_id}`).
  * **Công thức toán học / Đánh giá:** Đặt trong khối LaTeX (`$$ ... $$`) và giải thích đầy đủ ký hiệu ngay bên dưới.
  * **Trích dẫn tài liệu:** Dùng định dạng `\cite{...}` (hoặc `[1]` tùy môi trường biên dịch) đồng bộ với danh mục *References*.

---

## 5. Quy tắc Bảng biểu (Tables) & Hình ảnh (Figures)

* **Vị trí đặt tên (Caption Position — BẮT BUỘC):**
  * **Cả tên bảng biểu (`Table X: ...`) và tên hình ảnh (`Figure X: ...`) đều phải đặt nằm NGAY PHÍA DƯỚI** bảng hoặc hình tương ứng.
  * Cập nhật đầy đủ danh sách vào *List of Tables* và *List of Figures* ở phần đầu báo cáo.
* **Cấu trúc bảng so sánh giải pháp công nghệ:**
  * So sánh giải pháp được chọn với **2 phương án thay thế thực tế** dựa trên **5–6 tiêu chí chuyên biệt** của bài toán (ví dụ: *Native AI & Medical Ecosystem*, *3D Volumetric Support*, *On-Premise Privacy Control*, *Concurrency & Async I/O*).
  * Cột đầu tiên là **Criteria**, các cột tiếp theo là từng phương án. Nội dung từng ô cần súc tích để tránh vỡ bố cục cột khi xuất PDF.
* **Tính nhất quán kiến trúc:** Đảm bảo giả định triển khai thống nhất xuyên suốt các bảng và đoạn văn (ví dụ: nếu hệ thống chạy on-premise/self-hosted để bảo mật dữ liệu bệnh nhân như local Whisper, local AI inference, MinIO thì không mâu thuẫn với dịch vụ cloud-only ở mục khác).

---

## 6. Cấu trúc chuẩn 4 bước cho mỗi tiểu mục (`5.2.1` – `5.2.13`)

Mở đầu mục **5.2. Technology solution** bằng **1 đoạn dẫn nhập (3–4 câu)** giải thích cách bộ công nghệ tổng thể bám sát 4 lớp kiến trúc ở Section 5.1. Sau đó, mỗi tiểu mục từ `5.2.1` đến `5.2.13` tuân thủ nghiêm ngặt **công thức 4 bước** sau (độ dài khoảng 0.7–1.0 trang / ~250–350 từ + 1 bảng):

### Bước 1: System role and requirements (2–3 câu)
* Xác định thành phần kiến trúc cụ thể mà công nghệ này đảm nhiệm trong *UDA-StrokeSeg* (gọi đúng tên các khối trong sơ đồ Section 5.1 như *Study Intake & Validation*, *Mask Review & Revision (HITL)*, *Circuit Breaker & Telemetry*).
* Nêu rõ các ràng buộc kỹ thuật hoặc lâm sàng bắt buộc (độ trễ thấp, xử lý thể tích 3D, bảo mật dữ liệu y tế, tuân thủ ngưỡng SLA 180 giây).

### Bước 2: Technology overview (1 đoạn ngắn + 3–4 bullet)
* Giới thiệu công nghệ được chọn (nguồn gốc, bối cảnh ra đời, kiến trúc lõi) kèm trích dẫn `\cite{...}`.
* Liệt kê 3–4 bullet dạng **Lead-in Bold** nêu bật các tính năng trực tiếp phục vụ bài toán.

### Bước 3: Comparative analysis (1 đoạn dẫn + 1 bảng có caption nằm dưới)
* Viết 1 câu dẫn chiếu tới bảng so sánh, sau đó trình bày bảng đối chiếu với 2 phương án thay thế qua 5–6 tiêu chí chuyên ngành và đặt `Table X: ...` ngay bên dưới bảng.

### Bước 4: Selection justification & trade-off mitigation (1 đoạn văn)
* **Loại trừ tường minh từng phương án thay thế:** Chỉ rõ điểm chưa phù hợp của từng đối thủ đối với *UDA-StrokeSeg*.
* **Khẳng định lựa chọn cuối cùng:** Tổng kết lý do công nghệ được chọn đạt sự cân bằng tối ưu.
* **Thừa nhận & khắc phục hạn chế (2 câu):** Nêu thẳng 1 điểm đánh đổi (trade-off) của công nghệ đã chọn và giải pháp kỹ thuật hệ thống dùng để kiểm soát hạn chế đó.

---

## 7. Danh mục 13 tiểu mục chuẩn cho Section 5.2 (*UDA-StrokeSeg*)

* **5.2.1. Frontend technology** *(ReactJS + TypeScript + Zustand vs. Angular, Vue.js)*
* **5.2.2. Medical image viewer and annotation** *(Cornerstone.js / OHIF hoặc custom HTML5 Canvas/NIfTI viewer vs. Custom HTML5 Canvas, VTK.js)*
* **5.2.3. Backend technology** *(FastAPI vs. Django, Node.js/Express)*
* **5.2.4. AI and medical imaging framework** *(PyTorch + MONAI + NiBabel/pydicom vs. TensorFlow, Keras)*
* **5.2.5. Segmentation and UDA model architecture** *(Backbone phân đoạn & chiến lược UDA được chọn vs. 3D U-Net, source-only baseline)*
* **5.2.6. Speech-to-text engine** *(Whisper / `faster-whisper` local vs. Google Cloud Speech-to-Text, Web Speech API)*
* **5.2.7. Real-time communication** *(Native FastAPI WebSockets / Socket.IO vs. WebRTC, HTTP long polling)*
* **5.2.8. Message broker and task queue** *(RabbitMQ / Redis Streams hoặc Pub/Sub vs. Apache Kafka, synchronous REST calls)*
* **5.2.9. API gateway and authentication** *(Kong / NGINX + JWT/RBAC với 15-min idle timeout & emergency read bypass vs. AWS API Gateway, Tyk)*
* **5.2.10. Relational database and audit storage** *(PostgreSQL với JSONB, immutable audit log, quarantine log vs. MySQL, MongoDB)*
* **5.2.11. Object storage and model registry** *(MinIO + MLflow cho DICOM, masks, signed PDFs, site-adapted model lineage vs. Local filesystem, AWS S3 + SageMaker)*
* **5.2.12. Monitoring, telemetry, and SLA handling** *(Prometheus + Grafana + 180s SLA timeout / circuit breaker vs. ELK Stack, Datadog)*
* **5.2.13. Version control and containerization** *(Git/GitHub + Docker / Docker Compose vs. GitLab, bare-metal deployment)*

*(Lưu ý: Điều chỉnh chính xác tên công cụ trong ngoặc sao cho khớp 100% với mã nguồn thực tế của dự án.)*

---

## 8. Template mẫu hoàn chỉnh (Model Subsection)

```markdown
### 5.2.3. Backend technology

**System role and requirements:** Within the Web Application & Services layer of *UDA-StrokeSeg*, the backend serves as the central orchestration service handling *Study Intake & Validation*, role-based access control, clinical report generation (PDF and DICOM SR), and asynchronous task dispatching to the Event Backbone. Because the system processes multi-sequence MRI studies and coordinates long-running deep learning pipelines, the backend framework must provide native Python compatibility, asynchronous I/O, and strict schema validation.

**Overview of FastAPI:** FastAPI is a modern, high-performance Python web framework built on Starlette for asynchronous request handling and Pydantic for runtime data validation \cite{fastapi_docs}. By leveraging standard Python type hints, it enforces data contracts and generates interactive OpenAPI documentation automatically. Key technical capabilities include:
- **Asynchronous execution:** Native `async/await` support enables non-blocking handling of concurrent study uploads and WebSocket connections.
- **Automatic schema validation:** Pydantic models validate incoming clinical metadata and study completeness before persistence.
- **Seamless Python ecosystem integration:** Direct interoperability with medical imaging and machine learning libraries without inter-process bridging.

**Comparative analysis:** Table X evaluates FastAPI against two widely adopted backend alternatives—Django and Node.js (Express)—across five criteria tailored to *UDA-StrokeSeg*.

| Criteria | FastAPI (Python) | Django (Python) | Node.js / Express |
| :--- | :--- | :--- | :--- |
| **Native AI & Medical Ecosystem** | High (direct access to PyTorch, MONAI, pydicom, NiBabel) | High (Python-native, though heavier framework footprint) | Low (requires external microservices or bridges for ML/DICOM) |
| **Concurrency & I/O Model** | High (native asynchronous event loop via ASGI/Uvicorn) | Moderate (synchronous WSGI by default; async requires extra setup) | High (event-driven, non-blocking I/O) |
| **Data Validation & API Docs** | Built-in automatic validation (Pydantic) and OpenAPI generation | Requires third-party packages (e.g., Django REST Framework) | Manual schema validation and documentation setup |
| **Architectural Modularity** | High (lightweight, service-oriented design) | Low–Moderate (monolithic structure with tightly coupled ORM) | High (minimalist and unopinionated) |
| **Learning Curve & Setup** | Low–Moderate (concise syntax using standard type hints) | Moderate–High (requires learning ORM, admin, and conventions) | Low–Moderate (flexible, requires manual architecture assembly) |

Table X: Comparison of backend frameworks for *UDA-StrokeSeg*.

**Selection justification:** Based on the comparison, FastAPI was selected as the backend framework for *UDA-StrokeSeg*. Although Node.js offers strong asynchronous I/O performance, its lack of native support for Python-based neuroimaging (`NiBabel`, `pydicom`) and deep learning (`PyTorch`, `MONAI`) libraries would introduce unnecessary serialization overhead. Conversely, while Django operates within the Python ecosystem, its monolithic structure and synchronous defaults add complexity that is ill-suited for a decoupled, event-driven diagnostic pipeline. FastAPI combines asynchronous concurrency with direct Python library integration. To compensate for FastAPI's lack of a built-in administrative interface compared to Django, system oversight and audit trails are explicitly implemented via the *Ops Dashboard* and PostgreSQL-backed *Audit Log Store*.
```

---

## 9. Checklist rà soát trước khi nộp (Pre-Submission Checklist)

* [ ] **Khớp kiến trúc 1-1:** Mọi khối chức năng chính trong sơ đồ kiến trúc ở Section 5.1 đều có tiểu mục tương ứng trong Section 5.2.
* [ ] **Sentence Case đồng nhất:** Toàn bộ tiêu đề `5.2.x` viết đúng quy tắc sentence case và không mắc lỗi chính tả.
* [ ] **Đủ 4 bước chuẩn:** Mỗi tiểu mục đều có đủ: *(1) System role*, *(2) Overview + Bullets*, *(3) Comparative table*, và *(4) Selection justification + Trade-off mitigation*.
* [ ] **Vị trí Caption chuẩn:** Toàn bộ tên bảng (`Table X: ...`) và tên hình (`Figure X: ...`) đều nằm **ngay phía dưới** bảng/hình tương ứng.
* [ ] **Đồng bộ liên chương:** Tên công cụ và thuật ngữ khớp hoàn toàn giữa Section 5.1 (System Architecture), Section 5.2 (Technology Solution), Chapter 6 (Implementation) và danh mục tài liệu tham khảo (`\cite{...}`).
* [ ] **Cân đối dung lượng:** Mỗi tiểu mục dài khoảng 0.7–1.0 trang (~250–350 từ + 1 bảng), giúp toàn bộ Section 5.2 gọn gàng trong khoảng 9–12 trang.