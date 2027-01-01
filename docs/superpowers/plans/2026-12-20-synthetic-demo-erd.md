# Synthetic data cho demo UDA-StrokeSeg — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Demo bốn vai trò trên cùng một bộ ca có thể tái lập, chứng minh đủ 24 thực thể conceptual, quan hệ Belongs_to và 25 bảng logical bằng truy vấn và thao tác thực tế.

**Architecture:** Sinh 36 ca mới theo kịch bản cố định trên database demo riêng đã chạy migration 015. Ghi qua nghiệp vụ backend hoặc repository dùng chung transaction ở app_runtime, để trigger đưa dữ liệu sang public. Giữ 219 ca hiện hữu làm nền nếu có, không phụ thuộc vào chúng để đạt chỉ tiêu.

**Tech Stack:** Python, psycopg, SQLAlchemy, PostgreSQL, pytest, FastAPI TestClient và kho file demo cục bộ.

**Spec:** [Chương 5 và từ điển cột](../../../notes/report/ch05-logical-database-design.md) · [Conceptual](../../../notes/report/assets/diagrams/ch05-erd.png) · [Logical DBML](../../../diagrams/logical/ch05-logical-overview.dbml) · [DDL](../../../sql/ch05-schema-full.sql) · [Migration 015](../../../ops/docker/postgres/init/015_public_erd.sql)

## Hiện trạng và đích nghiệm thu

Truy vấn COUNT(*) chỉ đọc ngày 20/12/2026 trên Supabase theo cấu hình backend. R là app_runtime, P là public. Đích tính theo khóa của bộ demo sau seed, trước đăng nhập thử, không cộng cả dữ liệu nền. Dấu ≥ chỉ ngưỡng tối thiểu. Dùng lại danh mục và tài khoản demo đã xác minh. Mọi con số đích là đề xuất cho buổi trình diễn, không phải phân bố bệnh học.

| Cụm | Bảng logical | R | P | Đích | Điều phải nhìn thấy hoặc kiểm chứng |
|---|---|---:|---:|---:|---|
| 1 | role | 4 | 4 | 4 | Radiologist, Stroke Physician, HoD, IT |
| 1 | app_user | 7 | 7 | ≥7 | Giữ tài khoản có sẵn, thêm một tài khoản đa vai trò riêng nếu cần |
| 1 | user_role | 7 | 7 | ≥9 | 7 liên kết gốc và 2 vai trò trên tài khoản thử riêng, không nâng quyền người dùng cũ |
| 1 | user_session | 0 | 0 | 8 | Mỗi vai trò 1 phiên hết hạn và 1 đã thu hồi, không có token dùng được |
| 2 | patient | 219 | 219 | 30 | 24 người một lần chụp, 6 người hai lần, MRN giả ổn định |
| 2 | site_source | 2 | 2 | 2 | Hai cơ sở, mỗi nơi 18 ca |
| 2 | scanner | 7 | 7 | 4 | Hai máy mỗi cơ sở, 9 ca/máy, đúng site |
| 2 | study | 219 | 219 | 36 | Đủ scanner_id, responsible_user_id, acquired_at, qc_status, accession và UID riêng |
| 2 | object_storage | 657 | 657 | 108 | Nguồn storage_object, file_url, file_type, checksum và file_size khớp file |
| 2 | series | 657 | 657 | 108 | Mỗi study có DWI, ADC, FLAIR, số series 1–3, storage_id hợp lệ |
| 2 | quarantine_log | 0 | 0 | 7 | 4 đang giữ, 2 ca đã gỡ gồm một ca bị giữ hai lần |
| 2 | reason | 2 | 0 | 7 | Một lý do gắn mỗi cặp study_id và log_number, tách khỏi danh mục runtime |
| 3 | model | 1 | 1 | 1 | Dùng chung mô hình demo |
| 3 | model_version | 2 | 2 | 3 | Một nguồn, hai đích khác nhau, đủ architecture và input_modalities |
| 3 | domain_adaptation_run | 1 | 1 | 2 | Hai lần so sánh có và không cải thiện, target riêng, ghi rõ số liệu giả |
| 3 | inference_task | 219 | 219 | 30 | 28 hoàn tất, 2 lỗi, mỗi study tối đa 1 task |
| 4 | segmentation_mask | 220 | 220 | 38 | 28 gốc, 8 chỉnh lần đầu, 2 chỉnh sau ký, 18 bản được duyệt |
| 4 | lesion_measurement | 220 | 220 | 38 | Một phép đo mỗi mask, measurement_no = 1, có ca thể tích 0 |
| 4 | clinical_feedback | 0 | 0 | 12 | Liên kết đúng mask của báo cáo mới nhất, có đồng ý và bất đồng |
| 4 | diagnostic_suggestion | 0 | 0 | 38 | Một gợi ý cho mỗi cặp mask_id và measurement_no |
| 5 | report | 0 | 0 | 18 | 16 bản v1, 2 bản v2, 18 approved_mask_id riêng |
| 5 | consultation_session | 1 | 0 | 6 | 2 đang diễn ra và 4 hoàn tất có consensus_mask_id cùng ca |
| 5 | consultation_member | 4 | 0 | 18 | 3 người khác nhau mỗi phiên, có chủ trì |
| 5 | consultation_minutes | 0 | 0 | 4 | Mỗi phiên hoàn tất có 1 biên bản, mode và nội dung kết luận |
| 6 | audit_log | 383 | 0 | ≥36 | Mỗi study có ít nhất 1 sự kiện truy vết được, kiểm tra thêm sự kiện tự sinh |

**Vì sao thiếu 10 bảng.** Sáu bảng trống ở cả hai schema gồm user_session, quarantine_log, clinical_feedback, diagnostic_suggestion, report và consultation_minutes. Hai reason runtime chưa tạo ra lý do theo lần cách ly. Phiên hội chẩn hiện tại thiếu consensus_mask_id nên cả phiên và bốn thành viên chưa xuất hiện ở public. Cả 383 audit runtime thiếu study_id. Không gán ngược các sự kiện này cho ca bất kỳ. Đã kiểm tra 25 trigger publish_record và 5 record_event đang bật. Chưa xác định lịch sử nạp dữ liệu cũ, không suy ra trigger hỏng từ số đếm.

## Global Constraints

- Giữ ERD và migrations 001–015. Seed 005 có 7 ca AIS và 3 phiên CON phục vụ test. Không chạy lại 005 trên public sau cutover. Không ghi trực tiếp public, tắt trigger, sửa dữ liệu gốc hay xóa lịch sử để chạy lại.
- Phương án chọn là bộ ca độc lập có khóa cố định. Sửa 219 ca tại chỗ dễ thay đổi lịch sử. Thêm dòng rời rạc vào 10 bảng thiếu sẽ không chứng minh được chuỗi ảnh → mask → ký → phản hồi.
- Chỉ dùng dữ liệu tự sinh. Tên dạng Demo BN 001, MRN SYN-P001, email example.invalid, địa chỉ mạng TEST-NET, chữ ký và PDF đánh dấu DEMO. Không dùng thông tin bệnh nhân, file ISLES hoặc token thật. Không gọi dịch vụ ngoài, không triển khai model, tạo backup thật hay gửi thông báo.
- Tách thời gian sự kiện nghiệp vụ khỏi thời gian ghi nhận của trigger. Chọn D là 09h00 Asia/Ho_Chi_Minh ngày demo, lưu UTC. Ca lịch sử từ D−30 ngày đến D−1 ngày, ca chờ trong ngày, lịch sắp tới D+1. Giờ ký không trước giờ tạo. Giữ nguyên D cho mỗi lần chạy lại.
- Các lệnh và file dưới đây là kế hoạch triển khai. Chưa chạy seed. Chỉ dùng UDA_TEST_DATABASE_URL cho pytest và UDA_DEMO_DATABASE_URL cho CLI riêng, không fallback sang URL mặc định.

## Danh sách ca có thể tìm trực tiếp

Tiền tố accession và external_id là SYN36-, hậu tố ba chữ số. Ca 001–030 dùng bệnh nhân cùng số. Ca 031–036 tái khám của 025–030, thời điểm sau lượt đầu. Chia cơ sở theo số lẻ/chẵn, luân phiên máy trong từng cơ sở.

| Mã | Số ca | Trạng thái đầu buổi | Thao tác hoặc bằng chứng |
|---|---:|---|---|
| 001–004 | 4 | QC đang giữ | 001–002 sai thông tin protocol, 003–004 lệch hướng ảnh giữa chuỗi, không có task |
| 005–006 | 2 | Đã tiếp nhận | Chờ khởi chạy AI, không tạo task giả đang chạy |
| 007–008 | 2 | Task lỗi | Timeout và lỗi xử lý, có chi tiết lỗi, không có mask |
| 009–016 | 8 | AI nháp | 009 cho sửa và ký trực tiếp, 010 mask rỗng, 011 nhiều vùng, 012 đã gỡ giữ 2 lần, 013 đã gỡ 1 lần |
| 017–020 | 4 | Đang xem xét | 017–018 đang hội chẩn với mask tham chiếu, 019–020 sẵn để mời, chưa ký |
| 021–024 | 4 | Đã hội chẩn và ký | Có ý kiến, biên bản, báo cáo, phản hồi và audit cùng study |
| 025–030 | 6 | Đã ký sau chỉnh | 025–026 ký lại v2, giữ v1 và lý do sửa, 027–030 chỉ v1 |
| 031–036 | 6 | Đã ký | Xem lịch sử tái khám, 033–036 còn chờ phản hồi |

Chỉnh lần đầu cho 019–020 và 025–030. Duyệt gốc cho 021–024, 031–036, duyệt bản chỉnh cho 025–030 và hai bản sửa tiếp. Phản hồi 021–032, chia 8 đồng ý và 4 bất đồng. Phân loại 16 báo cáo mới nhất theo ACCEPTED, REFINED, OVERRIDDEN lần lượt 6, 6, 4 bằng nội dung và quy tắc backend. Dùng 009 và 019 làm ca thao tác, giữ 021 và 025 làm ca đối chứng.

## Các bước triển khai

Thư mục mới `ops/scripts/demo36/` chứa generator và CLI. Các đường dẫn module dưới đây tương đối với thư mục này. Test tập trung ở `tests/backend/test_demo36.py`, dùng fixture seeded_db của `tests/conftest.py` với hai schema cô lập. Chạy từ root, dùng Python của dự án. Với mỗi task, thêm test trước, chạy lệnh chỉ định để thấy lỗi thiếu chức năng, triển khai rồi chạy lại đến PASS, không chấp nhận SKIPPED. Mỗi task kết thúc bằng một commit chỉ gồm module và test tương ứng.

### Task 1 — Chốt đối chiếu ERD và môi trường

- [ ] Thêm `test_inventory` so sánh tên bảng từ mục #### của Chương 5, Table trong overview DBML, CREATE TABLE của DDL và catalog đích. Assert đúng 25 tên, 24 sau khi bỏ user_role. Đối chiếu từng FK cả thứ tự cột ghép với pg_constraint, kiểm tra 25 publish_record, 5 record_event. Test thiếu migration phải dừng trước ghi.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k inventory -q`.
- [ ] Tạo `__init__.py`, `inventory.py` với `inventory(conn, runtime: str, canonical: str) -> dict`. Dùng psycopg.sql.Identifier, ánh xạ object_storage sang storage_object. Trả count hai phía, số dòng qua publish_* và lý do bị lọc. Tách reason và audit do trigger tạo. Chụp baseline theo khóa, không xuất payload, token, mật khẩu hay URL kết nối.
- [ ] Tạo `__main__.py` với `main(argv: list[str]) -> int`. Mặc định chỉ đọc. Chặn apply nếu thiếu UDA_DEMO_MODE=true, sai tên DB đã xác nhận, thiếu 015 hoặc trỏ DB dùng chung. Không suy luận môi trường từ hostname. Dùng kết nối test được truyền vào khi test. Chạy lại test và commit `test: inventory chapter 5 publication`.

### Task 2 — Khóa ổn định, đăng nhập và tiếp nhận

- [ ] Thêm `test_manifest`, `test_identity_intake`. Assert hai lần sinh cùng D giống nhau, 36 accession riêng, 6 bệnh nhân tái khám, 8 phiên không đăng nhập được, 4 ca hold mở, 7 cặp log và reason. Kiểm tra FK cặp không chấp nhận số log thuộc ca khác.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k "manifest or identity_intake" -q`.
- [ ] Tạo `manifest.py` với `build(anchor: datetime) -> dict` dùng UUIDv5(NAMESPACE_URL, "urn:uda:demo36:v1/<table>/<key>"), UID DICOM 2.25 cộng phần nguyên UUID theo chuẩn dấu chấm, version và ngày lưu trong manifest. Tham chiếu vai trò theo role_code, user theo username. Tạo user thử đa vai trò tách riêng, token_hash duy nhất từ giá trị ngẫu nhiên bị hủy. Không tạo phiên còn hạn sử dụng được.
- [ ] Tạo `intake.py` với `seed_intake(conn, plan: dict) -> None`. Theo thứ tự role → app_user → user_role → user_session → site_source → scanner → patient → study. Dùng mã định danh giả cho tên, ngày sinh, giới tính và vị trí khoa/phòng/giường. Gắn người phụ trách từ lúc insert. Tạo mã lý do danh mục trước quarantine_log, ghi log theo thứ tự thời gian, đóng lần trước khi tạo lần sau. Để 015 tạo public.reason theo quarantine_id. Tránh thêm lý do trùng.
- [ ] Chạy lại test và commit `feat: seed deterministic intake and QC histories`.

### Task 3 — File ảnh, AI và bằng chứng phân đoạn

- [ ] Thêm `test_imaging` và `test_evidence`. Assert đọc lại đủ 108 ảnh và 38 mask, checksum đúng, sai khác lưới chỉ ở ca QC chủ đích, 010 có volume = 0. Thử parent cùng thời điểm hoặc khác study trong savepoint phải bị từ chối. Xóa thử một file trong kho tạm của test phải làm verify thất bại.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k "imaging or evidence" -q`.
- [ ] Tạo `assets.py` với `stage(plan: dict, root: Path) -> dict`. Tham khảo `ops/scripts/ingest_isles_2022.py` về định dạng đọc, tự sinh phantom 3D có cấu trúc, 128×128×32, spacing 2×2×4 mm, DWI/ADC/FLAIR cùng affine trừ lỗi QC. Dùng mask hình học rỗng, đơn vùng và nhiều vùng. Tính mL = số voxel dương × 16 / 1000. Tính số vùng từ mask, không bốc số ngẫu nhiên. Đặt file theo ID trong thư mục demo, kiểm tra hash trước ghi DB.
- [ ] Tạo `imaging.py` với `seed_imaging(conn, plan: dict, assets: dict) -> None`. Theo mẫu runtime 005, tạo series rồi storage_object, kiểm tra trigger liên kết lại storage_id và public.series. Tạo model → version → adaptation → task. Hai bộ Dice giả 0.61→0.73 và 0.69→0.65. Không thay version đang phục vụ. Chia 28 ca hoàn tất đều cho nguồn và đích cải thiện. Dùng mã trạng thái thực tế mà backend nhận.
- [ ] Ghi mask từ cha đến con với created_at tăng ít nhất 1 phút, ghi đúng trạng thái cuối ngay lần đầu vì public append-only. Lưu snapshot, lưới, tác giả, lý do và diff cho bản chỉnh theo `008_mask_revision_snapshots.sql`. Sau mỗi mask ghi phép đo rồi suggestion. Truy vấn lại cặp khóa trước khi liên kết báo cáo. Chạy lại test và commit `feat: populate readable synthetic volumes and evidence`.

### Task 4 — Hội chẩn, ký, phản hồi, audit

- [ ] Thêm `test_consensus`, `test_release`, `test_trace`. Assert 6/18/4 phiên, thành viên, biên bản. Sai mask hội chẩn hoặc suggestion của bản cũ phải bị từ chối. Ca 025 có 2 mask đã ký riêng, feedback chỉ về v2. Thử sửa report v1 phải nhận SQLSTATE 55000. Kiểm tra 36 study có audit.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k "consensus or release or trace" -q`.
- [ ] Tạo `clinical.py` với `seed_clinical(conn, plan: dict, assets: dict) -> None`. Theo `apps/server/app/db/domain.py` và `tests/backend/test_public_erd.py`, ghi trigger_reason và consensus_mask_id ngay khi tạo phiên, member có user_id thật trong bộ demo, signed_at đi cặp digital_signature. Chỉ 4 phiên hoàn tất có biên bản và artifact. Lịch phiên mở có chủ trì và người tham gia.
- [ ] Tạo báo cáo SIGNED theo hợp đồng 009 và 011, có generated_at, signed_by, signed_at, final_text, approved_mask_id, suggestion_id, snapshot và PDF demo đọc được. Giữ chuỗi thời gian acquisition → AI → chỉnh → hội chẩn nếu có → ký → sửa và ký lại nếu có → phản hồi. Tạo 12 feedback với author là physician, mask_id cùng study, 6 tin nhắn report_message trên 3 ca 021–023.
- [ ] Ghi sự kiện tiếp nhận runtime có study_id cho mỗi ca. Kiểm tra thêm audit từ record_event trên 5 bảng, không nhân đôi sự kiện. Không kỳ vọng timestamp trigger trùng thời gian giả lập. Chạy lại test và commit `feat: connect consultation and signed evidence to feedback`.

### Task 5 — HoD, IT và kiểm tra xuyên vai trò

- [ ] Thêm `test_operations` và `test_roles`. Dùng TestClient đăng nhập 4 vai trò. Assert có ca phù hợp phân công, nghỉ đã duyệt loại khỏi phân công tại thời điểm xét, pending không loại, IT không ký được, physician không sửa mask. Đối chiếu quyền theo test hiện có.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k "operations or roles" -q`.
- [ ] Tạo `operations.py` với `seed_operations(conn, plan: dict) -> None`. Theo migrations 012, 013 và test HoD/IT. Tạo 36 study_responsibility, 6 hod_assignment, 3 hod_leave (đã duyệt, đang chờ, từ chối), 1 hod_policy demo, 3 maintenance_task lịch sử và 2 database_backup mô phỏng thành công/lỗi. Chọn khoảng nghỉ ngoài ca trực đã giao. Không bật maintenance, không để worker nhận việc. Kiểm tra study_report_link, study_audit_link và app_state theo đường đọc thực tế, tránh ghi đè trạng thái chung.
- [ ] Chạy lại test cùng `python -m pytest tests/backend/test_hod_governance.py tests/backend/test_it_admin.py tests/backend/test_public_erd.py tests/backend/test_signed_report_release.py -q`. Commit `feat: exercise four demo workspaces`.

### Task 6 — Chạy lại, khôi phục và bằng chứng demo

- [ ] Thêm `test_repeat`, `test_rollback`, `test_drift`. Assert lần hai thêm 0 dòng kể cả audit, 0 file mới. Lỗi giữa lúc ký phải để count và file gốc nguyên vẹn. Đổi anchor, trùng accession khác chủ, thiếu file, hoặc ca đã sửa trực tiếp phải báo drift và dừng ghi.
- [ ] Chạy `python -m pytest tests/backend/test_demo36.py -k "repeat or rollback or drift" -q`.
- [ ] Tạo `runner.py` với `run(conn, anchor: datetime, root: Path, mode: str) -> dict`. Khóa advisory theo demo36 trong transaction. Kiểm tra manifest và checksum trước mọi INSERT. Nếu trùng toàn bộ thì verify và thoát. Nếu có một phần thì in diff, rollback. Stage file tạm, chuyển sang đường dẫn chưa tồn tại trước commit, dọn đúng file vừa tạo nếu rollback. Dùng cùng connection cho mọi module, không gọi helper tự commit. Phục hồi sau demo bằng bản sao DB demo và kho file chụp ngay sau verify, không DELETE bảng append-only.
- [ ] Tạo `verify.py` với `verify(conn, plan: dict, root: Path) -> dict`. Xuất JSON và Markdown ở `.cache/demo36/` gồm baseline, số theo manifest, số lỗi theo từng FK, ca thiếu file, trạng thái và kết quả từng vai trò. Chỉ in ID giả. Trả exit 0 khi đạt toàn bộ chỉ tiêu, 1 khi lệch dữ liệu, 2 khi sai môi trường. Nối CLI ở Task 1 và ghi hướng dẫn vào `ops/scripts/demo36/README.md`.
- [ ] Chạy toàn bộ test trên DB test cô lập rồi chạy các lệnh sau trên bản sao demo riêng, thay ngày bằng ngày trình diễn thực tế. Chạy cả trên DB khởi tạo mới và bản sao có dữ liệu nền. So sánh khóa và nội dung ngoài manifest trước/sau, yêu cầu 0 thay đổi.

```powershell
python -m pytest tests/backend/test_demo36.py tests/backend/test_public_erd.py -q
python -m ops.scripts.demo36 inventory
python -m ops.scripts.demo36 plan --date 2026-12-20
python -m ops.scripts.demo36 apply --date 2026-12-20 --confirm-db uda_demo36
python -m ops.scripts.demo36 verify --date 2026-12-20
python -m ops.scripts.demo36 apply --date 2026-12-20 --confirm-db uda_demo36
```

- [ ] Chụp bản demo sạch, chạy kịch bản dưới đây trên bản sao, lưu kết quả vào README. Commit `feat: verify and replay demo36 safely`. Không commit dump, file nhị phân sinh ra hay thông tin kết nối.

## Kịch bản nghiệm thu trước buổi demo

| Thời lượng | Vai trò | Thao tác | Kết quả cần chứng minh |
|---|---|---|---|
| 1 phút | IT · alex.nguyen | Mở tình trạng hệ thống, lọc tác vụ lỗi 007, xem lịch sử bảo trì | Có lỗi mô phỏng, hệ thống vẫn thao tác được |
| 2 phút | HoD · thomas.nguyen | Xem tải công việc, lịch nghỉ, phân công 009 cho lena.morgan | Worklist đúng người, không xếp người đang nghỉ |
| 3 phút | Radiologist · lena.morgan | Mở 009, cuộn DWI/ADC/FLAIR, bật mask, sửa, lưu, ký | Mask gốc còn nguyên, thể tích thay đổi, PDF đúng phiên bản |
| 2 phút | Physician · maya.harris | Xem 025 v1/v2, mở 009 vừa ký, gửi feedback và tin nhắn | Phản hồi đúng bản ký, radiologist đọc được |
| 2 phút | Nhóm hội chẩn · priya.shah và các thành viên | Xem 017, đối chiếu phiên đã đóng 021, mở biên bản và audit | 3 thành viên, kết luận và mask cùng study. Gọi video chỉ kiểm tra riêng khi có LiveKit |
| 1 phút | Người trình bày | Mở báo cáo verify trước demo và truy vết 021 | 25/25 bảng có dữ liệu, không orphan, kết nối đầy đủ từ patient đến feedback |

## Review Focus

1. Dữ liệu runtime đủ nhưng public thiếu vì bộ lọc — test_inventory, test_identity_intake.
2. File có metadata nhưng viewer không đọc hoặc sai lưới — test_imaging và thao tác 009.
3. Mask, suggestion, consensus hoặc feedback trỏ nhầm phiên bản — test_evidence, test_consensus, test_release.
4. Đúng số lượng nhưng sai quyền, lịch nghỉ hoặc mất audit — test_roles, test_operations, test_trace.
5. Chạy lại sinh trùng hoặc làm mất lịch sử demo — test_repeat, test_rollback, test_drift.

**Hoàn thành khi** cả hai môi trường demo đạt ma trận 25/25, các test không bị skip, bốn vai trò đi hết kịch bản, lần chạy thứ hai không thêm dữ liệu và khôi phục được bản demo sạch. Không tính số dòng tăng sau thao tác trực tiếp vào chỉ tiêu cố định của seed.
