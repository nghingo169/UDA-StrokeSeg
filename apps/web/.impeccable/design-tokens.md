# UDA-StrokeSeg — Design tokens

Hệ token dùng chung cho landing, đăng nhập và các workspace trong `apps/web/src/`. [DESIGN.md](../DESIGN.md) mô tả giao diện hiện hành.

Landing giới thiệu phần mềm hỗ trợ đọc MRI đột quỵ và dẫn đến đăng nhập. Workspace ưu tiên ảnh, ngữ cảnh ca bệnh, trạng thái và thao tác tiếp theo theo từng vai trò. Hai bề mặt dùng cùng nền obsidian, font và nhịp spacing. Spotlight thuộc hình ảnh landing.

## Màu và vai trò

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| `--ds-canvas` | `#0E0F11` | Nền mặc định của trang và workspace. |
| `--ds-canvas-edge` | `#101113` | Mép tối của vignette landing và nền ngoài vùng nội dung. |
| `--ds-surface` | `#161719` | Sidebar, panel, bảng và biểu mẫu. |
| `--ds-surface-raised` | `#202124` | Menu, dialog và bề mặt cần tách khỏi panel. |
| `--ds-scan` | `#000000` | Nền vùng ảnh MRI. |
| `--ds-text` | `#F2F4F1` | Chữ, giá trị dữ liệu và icon chính. |
| `--ds-text-secondary` | `#C4C6C3` | Metadata, nhãn phụ và nội dung hỗ trợ. |
| `--ds-divider` | `#3A3B3E` | Đường phân vùng và hàng bảng không mang thông tin tương tác. |
| `--ds-control-border` | `#777A81` | Viền trường nhập và control khi cần thấy ranh giới để thao tác. |
| `--ds-amber` | `#F5C451` | Chỉ dùng cho cảnh báo. |
| `--ds-focus-ring` | `#7CC4F2` | Vòng focus bàn phím 2px, offset 2px. |
| `--ds-selected-bg` | `#33363C` | Nền trung tính cho item được chọn, kết hợp nhãn hoặc dấu chỉ vị trí. |
| `--ds-action-bg` | `#7CC4F2` | Hành động chính, điều hướng và focus trên landing và workspace. |
| `--ds-action-bg-hover` | `#A5D8F8` | Hover của nút chính. |
| `--ds-action-ink` | `#10151A` | Chữ trên nút nền sáng. |
| `--ds-status-warning` / `--ds-status-warning-bg` | `#F5C451` / `#332D24` | Cảnh báo có nhãn và icon, ví dụ quá hạn. |
| `--ds-status-critical` / `--ds-status-critical-bg` | `#E1A29B` / `#38292B` | Lỗi hoặc trạng thái cần can thiệp có nhãn và icon. |
| `--ds-status-success` / `--ds-status-success-bg` | `#A9C5AD` / `#243229` | Xác nhận đã hoàn tất hoặc ký, có nhãn và icon. |
| `--ds-mask-contour` / `--ds-mask-rim` | `#61B8BE` / `#57969B` | Giữ màu contour và rim trong viewer. Áp dụng teal cho công tắc hiển thị overlay khi trạng thái đó cần liên hệ trực tiếp với ảnh. Mọi thay đổi lên ảnh/overlay cần kiểm riêng trong viewer. |

Xanh lam dùng cho hành động chính, điều hướng và focus. Amber chỉ dùng cho cảnh báo. Trạng thái lâm sàng có nhãn hiển thị, với icon khi cần phân biệt ở mật độ cao. Cùng một trạng thái dùng cùng vai trò màu giữa danh sách và màn hình chi tiết. KPI trung tính dùng màu chữ và một nhãn, với màu trạng thái dành cho tín hiệu cần chú ý.

Landing và đăng nhập dùng trực tiếp token `--ds-*`. Nút đăng nhập bị vô hiệu hóa pha 40% màu nhấn vào màu nền. Mô tả bề mặt kính và chuyển động nằm trong [DESIGN.md](../DESIGN.md#public-landing-hero).

**Tương phản trên màu đặc.** Mục tiêu cho chữ thường là **≥ 4,5:1**, ranh giới control cần thiết và focus **≥ 3:1**. Kiểm trực tiếp từng cặp màu trên nền thực tế và kiểm chữ đặt trên ảnh ở từng crop trước khi chốt số đo.

## Typography

| Vai trò | Giá trị |
| --- | --- |
| `--ds-font-sans` | `"Be Vietnam Pro", "Segoe UI", sans-serif`. Dùng cho tiêu đề, văn bản, nhãn và nút. Hệ chỉ dùng ba mức 400 / 500 / 600. |
| `--ds-font-mono` | `"Be Vietnam Pro", ui-monospace, monospace`. Dùng cho mã ca, mã nghiên cứu và số liệu cần đối chiếu. Bật `tabular-nums slashed-zero` cho dữ liệu. |
| `--ds-type-display` | `clamp(2.5rem, 5.5vw, 6rem)`, line-height `1.04`, weight `600`, tracking `-0.04em`. Chỉ dùng cho hero. |
| `--ds-type-page` | `24px / 32px`, weight `600`. Tiêu đề trang và vùng nghiệp vụ chính. |
| `--ds-type-section` | `18px / 26px`, weight `600`. Tiêu đề panel, bảng hoặc dialog. |
| `--ds-type-body` | `16px / 26px`, weight `400`. Nội dung landing và đoạn văn đọc liên tục. |
| `--ds-type-compact` | `14px / 22px`, weight `400` hoặc `500`. Hàng bảng, trường nhập và nội dung ngắn trong workspace. |
| `--ds-type-label` | `13px / 20px`, weight `500`. Điều hướng, nút, bộ lọc và metadata. |
| `--ds-type-data` | `13px / 20px`, mono `400`. Ví dụ `ST-0241`, `12.40 mL`. Chỉ số nổi bật có thể tăng lên `--ds-type-page`. |

Dùng một quy tắc trình bày dữ liệu cho danh sách, trang đọc, báo cáo và hội chẩn. Căn phải các cột số. Giữ số và đơn vị `mL` trên cùng dòng, giữ độ chính xác và trạng thái thiếu dữ liệu theo nguồn. Các nhãn như “Unavailable” và nội dung giải thích dùng sans. Font Be Vietnam Pro đã có các tệp WOFF2 400, 500, 600 trong thư mục font landing.

## Spacing, viền và control

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| `--ds-space-{4,8,12,16,24,32,48,64,96}` | `4, 8, 12, 16, 24, 32, 48, 64, 96px` theo hậu tố | 4–8px cho icon và nhãn, 12–16px cho hàng và padding panel, 24–32px giữa nhóm nghiệp vụ, 48–96px giữa các vùng landing. |
| `--ds-gutter-landing` | `clamp(24px, 5vw, 96px)` | Dùng cùng một mép cho header, nội dung và footer landing. |
| `--ds-gutter-workspace` | `clamp(16px, 2vw, 32px)` | Mép nội dung workspace, dùng nhất quán theo viewport. |
| `--ds-border-width` | `1px` | Hairline cho panel, hàng, nút và trường nhập. Vị trí focus dùng ring riêng. |
| `--ds-radius-control` / `--ds-radius-panel` | `6px` / `8px` | Control và panel. CTA pill và nút tròn là biến thể riêng của hero. |
| `--ds-control-min` / `--ds-control-touch` | `40px` / `44px` | Kích thước control chính trong workspace và vùng chạm trên landing hoặc thiết bị cảm ứng. |

Ưu tiên nhóm bằng khoảng cách, đường viền và căn lề. Dùng một cấp panel cho mỗi nhóm công việc. Tách vị trí focus, trạng thái được chọn và trạng thái nghiệp vụ bằng dấu hiệu riêng. Landing có một lần xuất hiện chữ và một hiệu ứng ánh sáng nhẹ. Workspace dùng chuyển động ngắn cho thay đổi trạng thái. Giữ toàn bộ nội dung và phản hồi khi giảm chuyển động.

Khi tải dữ liệu, phân biệt `loading`, `error`, `empty` và `success`. Chỉ hiển thị `0` hoặc thông báo hàng đợi trống khi phản hồi thành công. Nếu giữ dữ liệu cũ sau lỗi làm mới, hiển thị thời điểm cập nhật và trạng thái của dữ liệu.

## Motion

Workspace dùng GSAP fade 180 ms với `power2.out` cho thay đổi vùng nội dung và drawer. Focus ring hiện ngay. Ảnh MRI, lớp mask, tab chuỗi ảnh và số lát cắt cập nhật trực tiếp. Landing dùng ScrollTrigger cho workflow, Flip khi đổi bước và 250 ms cho câu trả lời FAQ. Khi form đăng nhập nhận focus, hiệu ứng di chuyển ảnh theo con trỏ dừng. GSAP dùng `matchMedia` để áp dụng trạng thái ngay khi bật reduced motion và thu hồi tween khi unmount.

## Áp dụng và kiểm tra

1. Khai báo các token đích một lần trong stylesheet dùng chung. Cho các alias như `--bg`, `--surface`, `--ink`, `--line`, `--line-strong` và `--font-sans` trỏ về vai trò tương ứng sau khi kiểm đối chiếu từng bề mặt. Dùng token ngữ nghĩa dành cho trạng thái nghiệp vụ và MRI overlay.
2. Chuẩn hóa token trước, sau đó hợp nhất các lớp dùng chung cho button, trạng thái, bảng và `.data-figure`. Đặt họ font của `.data-figure` ở một nơi và để từng bề mặt chọn cỡ theo vai trò.
3. Xác nhận thứ tự thao tác theo vai trò. Với bác sĩ đọc ảnh, kiểm worklist → Reading Station → ký báo cáo. Với bác sĩ điều trị, kiểm báo cáo đã ký và trạng thái thiếu số đo. Với hội chẩn và vận hành, kiểm trạng thái phòng, lượt quyết định và các hàng cần xử lý.
4. So sánh giao diện ở 1440, 1024, 768 và 390px, có bàn phím và chế độ giảm chuyển động. Kiểm tương phản của state ngay trên nền thực và kiểm hình ảnh MRI bằng dữ liệu demo. Giá trị đích thay đổi tại tài liệu này trước khi thay đổi các consumer.