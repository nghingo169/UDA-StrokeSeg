# UDA-StrokeSeg: Bilingual Acute Stroke MRI Knowledge & Reporting Specification for AI Agents
# Đặc tả Tri thức Y khoa & Cấu trúc Báo cáo MRI Đột quỵ Cấp Song ngữ cho AI Agents

> **Document Purpose / Mục đích tài liệu:**  
> Standardized clinical knowledge base, diagnostic inference rules, JSON data contract, and multi-tier bilingual reporting specification for **UDA-StrokeSeg** AI Agents and Clinical Decision Support Systems (CDSS).  
> *Tài liệu chuẩn hóa cơ sở tri thức lâm sàng, quy tắc suy luận chẩn đoán, hợp đồng dữ liệu JSON và mẫu báo cáo song ngữ đa tầng dành cho các AI Agent và hệ thống hỗ trợ quyết định lâm sàng (CDSS) trong nền tảng UDA-StrokeSeg.*

---

## 1. UDA-StrokeSeg Agent Processing & Event Pipeline / Luồng Xử lý & Sự kiện của Agent

When processing imaging metadata, automated segmentation masks/metrics, clinician speech-to-text notes, or multi-doctor consultation inputs, the Agent must execute the following 5-stage pipeline and emit structured Pub/Sub events for auditability and downstream UI rendering:  
*Khi xử lý dữ liệu hình ảnh, kết quả phân vùng tự động, ghi chú giọng nói (speech-to-text) của bác sĩ hoặc dữ liệu hội chẩn đa chuyên khoa, Agent phải thực thi quy trình 5 bước sau và phát sự kiện (Pub/Sub) để lưu vết kiểm toán (audit trail) và hiển thị trên giao diện:*

1. **Protocol, Quality & Lineage Check / Xác thực Kỹ thuật & Nguồn gốc Dữ liệu:**  
   Verify `medical_center_id` and domain lineage, identify available MRI sequences (`DWI`, `ADC`, `FLAIR`, `SWI/GRE`, `TOF-MRA`, `PWI`), and assess image quality (e.g., motion artifacts).  
   *Xác thực mã trung tâm y tế (`medical_center_id`) và nguồn gốc dữ liệu, nhận diện các chuỗi xung MRI hiện có và đánh giá mức độ nhiễu ảnh.*
2. **Lesion & Stage Inference / Phân tích Tổn thương & Giai đoạn:**  
   Cross-reference signal intensities across `DWI`, `ADC`, and `FLAIR` to classify stroke stages (*Early Hyperacute*, *Late Hyperacute/Acute*, *Subacute*, *Chronic*), evaluate *DWI–FLAIR mismatch* (`Thomalla2011Mismatch`), and delineate the **Infarct Core**.  
   *Đối chiếu tín hiệu giữa `DWI`, `ADC` và `FLAIR` để phân loại giai đoạn đột quỵ, đánh giá bất tương xứng DWI–FLAIR và xác định vùng lõi nhồi máu.*
3. **Anatomical Mapping & Quantitative Scoring / Định khu Giải phẫu & Chấm điểm Định lượng:**  
   Map segmented lesions to anterior (`MCA`, `ACA`) or posterior (`PCA`, `BA`, `VA`, cerebellar) territories, calculate lesion volume ($\text{mL}$), and compute `DWI-ASPECTS` (`Barber2000ASPECTS`) strictly for anterior circulation (`MCA`) strokes (setting `DWI-ASPECTS` to `null` for isolated posterior circulation strokes).  
   *Ánh xạ tổn thương vào vùng cấp máu tuần hoàn trước hoặc sau, tính thể tích tổn thương ($\text{mL}$) và tính điểm `DWI-ASPECTS` cho nhồi máu vùng cấp máu MCA (đặt `null` nếu tổn thương đơn thuần thuộc tuần hoàn sau).*
4. **Safety, Hemorrhage & LVO Screening / Sàng lọc Xuất huyết, Biến chứng & Tắc mạch lớn:**  
   Screen for primary intracranial hemorrhage or hemorrhagic transformation (`ECASS` grading) on `SWI/GRE`, evaluate mass effect/midline shift ($\text{mm}$), and check `TOF-MRA` for Large Vessel Occlusion (`LVO`).  
   *Sàng lọc xuất huyết nguyên phát hoặc xuất huyết chuyển dạng (phân độ `ECASS`) trên `SWI/GRE`, đo đè đẩy đường giữa ($\text{mm}$) và kiểm tra tắc mạch máu lớn (`LVO`) trên `TOF-MRA`.*
5. **Multi-Tier Bilingual Report Generation & Sign-Off Workflow / Sinh Báo cáo Đa tầng & Quy trình Ký duyệt:**  
   * Generate synchronized English/Vietnamese outputs: **Template A (Structured Clinical Report)** for radiologists/neurologists and **Template B (Patient-Friendly Summary)** for patients/families/frontline staff.  
   * Support multi-doctor consultation annotations and clinician speech-to-text edits prior to formal sign-off, triggering server-side backup and the post-sign-off system evaluation workflow.  
   * *Sinh đồng thời bản báo cáo chuyên môn (Mẫu A) và tóm tắt cho người bệnh (Mẫu B); hỗ trợ ghi chú hội chẩn đa bác sĩ và chỉnh sửa bằng giọng nói trước khi ký duyệt chính thức, kích hoạt sao lưu phía máy chủ và đánh giá chất lượng hệ thống sau ký duyệt.*

---

## 2. Bilingual Terminology Matrix / Từ điển Thuật ngữ Song ngữ Chuẩn hóa

Agents must use this mapping table to maintain strict consistency across UI labels, internal JSON schemas, and English/Vietnamese narratives (`HinhAnhYKhoaStroke`, `BYT_3312_2024`).  
*Agent bắt buộc sử dụng bảng ánh xạ này để đảm bảo tính nhất quán giữa nhãn giao diện UI, dữ liệu JSON nội bộ và văn bản báo cáo tiếng Anh – tiếng Việt.*

### 2.1. MRI Sequences / Chuỗi xung MRI

| Abbreviation | English Term | Vietnamese Term | Primary Diagnostic Role / Vai trò chẩn đoán chính |
| :--- | :--- | :--- | :--- |
| **DWI** | Diffusion-Weighted Imaging | Hình ảnh khuếch tán | Early detection of acute cytotoxic edema (hyperintense within minutes of ischemia).<br>*Phát hiện sớm phù độc tế bào cấp tính (tăng tín hiệu chỉ sau vài phút thiếu máu).* |
| **ADC** | Apparent Diffusion Coefficient | Bản đồ hệ số khuếch tán biểu kiến | Confirms true restricted diffusion (hypointense) and rules out *T2 shine-through*.<br>*Xác nhận hạn chế khuếch tán thực sự (giảm tín hiệu), loại trừ hiệu ứng chiếu sáng T2.* |
| **FLAIR** | Fluid-Attenuated Inversion Recovery | Chuỗi xung xóa dịch não tủy | Evaluates lesion age (*DWI–FLAIR mismatch*) and chronic white matter hyperintensities.<br>*Đánh giá tuổi ổ nhồi máu (bất tương xứng DWI–FLAIR) và tổn thương chất trắng mạn tính.* |
| **SWI / GRE** | Susceptibility-Weighted Imaging / Gradient Echo | Hình ảnh nhạy từ / Gradient Echo | Highly sensitive for acute hemorrhage, hemorrhagic transformation, and intravascular thrombus (*Susceptibility Vessel Sign*).<br>*Phát hiện cực nhạy xuất huyết não, xuất huyết chuyển dạng và huyết khối trong lòng mạch.* |
| **TOF-MRA** | Time-of-Flight MR Angiography | Chụp mạch cộng hưởng từ không tiêm thuốc | Evaluates stenosis or occlusion of major intracranial arteries (`ICA`, `MCA`, `ACA`, `PCA`, `BA`, `VA`).<br>*Đánh giá hẹp hoặc tắc các động mạch lớn nội sọ.* |
| **PWI** | Perfusion-Weighted Imaging | Hình ảnh tưới máu não | Assesses hypoperfused tissue to identify salvageable *Ischemic Penumbra*.<br>*Đánh giá vùng giảm tưới máu, xác định vùng tranh tối tranh sáng còn khả năng cứu vãn.* |

### 2.2. Pathology & Imaging Concepts / Khái niệm Bệnh học & Hình ảnh học

| English Term | Vietnamese Term | Clinical Definition & Significance / Định nghĩa & Ý nghĩa lâm sàng |
| :--- | :--- | :--- |
| **Infarct Core** | Lõi nhồi máu | Irreversibly damaged brain parenchyma (defined by marked ADC hypointensity).<br>*Vùng nhu mô não đã hoại tử không thể hồi phục (xác định qua vùng giảm tín hiệu ADC rõ rệt).* |
| **Ischemic Penumbra** | Vùng tranh tối tranh sáng | Severely hypoperfused tissue at risk of infarction that is potentially salvageable with timely reperfusion.<br>*Vùng nhu mô thiếu máu nặng có nguy cơ hoại tử nhưng còn khả năng cứu vãn nếu tái tưới máu kịp thời.* |
| **DWI–FLAIR Mismatch** | Bất tương xứng DWI–FLAIR | Hyperintense lesion on DWI with **no** corresponding hyperintensity on FLAIR $\rightarrow$ Suggests symptom onset $< 4.5\text{ hours}$ (IV thrombolysis window).<br>*Tổn thương tăng tín hiệu trên DWI nhưng **chưa** tăng tín hiệu trên FLAIR $\rightarrow$ Gợi ý khởi phát trong vòng $< 4.5\text{ giờ}$ (cửa sổ tiêu sợi huyết).* |
| **T2 Shine-Through** | Hiệu ứng chiếu sáng T2 | Hyperintensity on DWI caused by prolonged T2 relaxation time (subacute/chronic infarct) **without** ADC hypointensity.<br>*Tăng tín hiệu trên DWI do thời gian hồi phục T2 kéo dài (nhồi máu bán cấp/cũ) nhưng **không** giảm tín hiệu trên ADC.* |
| **Hemorrhagic Transformation (HT)** | Xuất huyết chuyển dạng | Secondary bleeding within an ischemic infarct zone (`ECASS` classification: `HI1`, `HI2`, `PH1`, `PH2`).<br>*Chảy máu thứ phát bên trong vùng nhồi máu thiếu máu cục bộ (phân độ ECASS: HI1, HI2, PH1, PH2).* |
| **Large Vessel Occlusion (LVO)** | Tắc mạch máu lớn | Occlusion of major proximal intracranial arteries (terminal `ICA`, `M1`, proximal `M2`, `Basilar artery`) $\rightarrow$ Candidate for mechanical thrombectomy.<br>*Tắc các nhánh mạch chính (ICA tận, M1, M2 đoạn gần, động mạch thân nền) $\rightarrow$ Chỉ định cân nhắc lấy huyết khối cơ học.* |
| **Midline Shift** | Đè đẩy đường giữa | Displacement of midline brain structures (septum pellucidum, pineal gland) due to cerebral edema/mass effect, measured in $\text{mm}$.<br>*Sự di lệch các cấu trúc đường giữa não do phù não/hiệu ứng khối, đo bằng $\text{mm}$.* |

### 2.3. Cerebrovascular Territories / Giải phẫu Hệ mạch máu Não

| Code | Circulation | English Term | Vietnamese Term | Primary Supplied Territories / Vùng chi phối chính |
| :--- | :--- | :--- | :--- | :--- |
| **ICA** | Anterior | Internal Carotid Artery | Động mạch cảnh trong | Major blood supply to the ipsilateral cerebral hemisphere.<br>*Cấp máu chính cho bán cầu đại não cùng bên.* |
| **MCA (M1–M4)** | Anterior | Middle Cerebral Artery | Động mạch não giữa | Lateral cerebral convexity, lentiform nucleus, internal capsule (most common stroke territory).<br>*Mặt ngoài bán cầu đại não, nhân bèo, bao trong (vùng hay gặp nhất trong đột quỵ).* |
| **ACA (A1–A2)** | Anterior | Anterior Cerebral Artery | Động mạch não trước | Medial frontal and parietal lobes.<br>*Mặt trong thùy trán và thùy đỉnh.* |
| **PCA (P1–P2)** | Posterior | Posterior Cerebral Artery | Động mạch não sau | Occipital lobe, inferior temporal lobe, thalamus.<br>*Thùy chẩm, mặt dưới thùy thái dương, đồi thị.* |
| **BA** | Posterior | Basilar Artery | Động mạch thân nền | Pons, midbrain, cerebellum.<br>*Cầu não, trung não, tiểu não.* |
| **VA** | Posterior | Vertebral Artery | Động mạch đốt sống | Medulla oblongata, posteroinferior cerebellum.<br>*Hành não, tiểu não sau dưới.* |
| **PICA / AICA / SCA** | Posterior | Cerebellar Arteries | Động mạch tiểu não (sau dưới / trước dưới / trên) | Respective regions of the cerebellum and brainstem.<br>*Các vùng tương ứng của tiểu não và thân não.* |

---

## 3. Diagnostic Rule Engine / Logic Suy luận Lâm sàng cho AI Agents

Agents must apply the signal matrix below to infer lesion stages. **Never conclude acute infarction based solely on DWI without cross-checking ADC.**  
*Agent bắt buộc áp dụng ma trận tín hiệu dưới đây để kết luận giai đoạn tổn thương. **Tuyệt đối không kết luận nhồi máu cấp chỉ dựa vào DWI đơn thuần nếu thiếu đối chiếu ADC.***

### 3.1. Infarct Staging Matrix / Ma trận Phân loại Giai đoạn Nhồi máu

| Stage / Giai đoạn | Estimated Time / Thời gian | DWI | ADC | FLAIR | Agent Interpretation & Action / Diễn giải & Hành động |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Early Hyperacute**<br>*Tối cấp sớm* | $0 - 6\text{ hours}$<br>($0 - 6\text{ giờ}$) | $\uparrow$ (Hyperintense) | $\downarrow$ (Hypointense) | $\leftrightarrow$ (Isointense / Normal) | **CRITICAL ALERT:** Hyperacute ischemia with *DWI–FLAIR mismatch*. Prioritize reperfusion eligibility check ($< 4.5\text{ h}$ window).<br>***Báo động đỏ:** Nhồi máu tối cấp, có DWI–FLAIR mismatch. Ưu tiên đánh giá cửa sổ tái tưới máu.* |
| **Late Hyperacute / Acute**<br>*Tối cấp muộn / Cấp* | $6 - 24\text{ hrs}$ to $7\text{ days}$<br>($6 - 24\text{ giờ}$ đến $7\text{ ngày}$) | $\uparrow\uparrow$ (Markedly hyperintense) | $\downarrow\downarrow$ (Markedly hypointense) | $\uparrow$ (Hyperintense) | Established acute infarct. Quantify core volume, edema, and screen for hemorrhagic transformation.<br>*Nhồi máu cấp đã xác lập. Đánh giá thể tích lõi, phù não và nguy cơ xuất huyết chuyển dạng.* |
| **Subacute**<br>*Bán cấp* | $1 - 3\text{ weeks}$<br>($1 - 3\text{ tuần}$) | $\uparrow / \leftrightarrow$ (Fading hyperintense) | $\leftrightarrow / \uparrow$ (Pseudonormal / Hyperintense) | $\uparrow\uparrow$ (Bright hyperintense) | *ADC pseudonormalization* and *T2 shine-through*. Not a hyperacute/new onset event.<br>*Hiện tượng giả bình thường hóa ADC và T2 shine-through. Không phải tổn thương mới khởi phát.* |
| **Chronic**<br>*Mạn tính* | $> 3\text{ weeks}$<br>($> 3\text{ tuần}$) | $\downarrow / \leftrightarrow$ (Hypo/Isointense) | $\uparrow\uparrow$ (Markedly hyperintense) | $\downarrow$ center with $\uparrow$ gliosis rim | *Encephalomalacia* / *Gliosis*. Old/chronic infarct.<br>*Nhuyễn não / sẹo thần kinh đệm. Tổn thương cũ.* |

### 3.2. DWI-ASPECTS & Territory Scoring Rules / Quy tắc Chấm điểm DWI-ASPECTS & Phân vùng

* **Applicability / Phạm vi áp dụng:**  
  `DWI-ASPECTS` applies **only** to Anterior Circulation (`MCA` / terminal `ICA`) infarcts. If the lesion is confined exclusively to the Posterior Circulation (`PCA`, `BA`, `VA`, brainstem, cerebellum), set `dwi_aspects_score = null` and report lesion volume ($\text{mL}$) and anatomical involvement instead.  
  *`DWI-ASPECTS` **chỉ** áp dụng cho nhồi máu tuần hoàn trước (`MCA` / `ICA` tận). Nếu tổn thương khu trú đơn thuần ở tuần hoàn sau, đặt `dwi_aspects_score = null` và mô tả theo thể tích ($\text{mL}$) cùng vị trí giải phẫu.*
* **Baseline Score / Thang điểm gốc:** $10\text{ points}$ (normal / bình thường). Deduct $1\text{ point}$ for each anatomical region showing true restricted diffusion on DWI/ADC (*Trừ $1\text{ điểm}$ cho mỗi vùng giải phẫu có hạn chế khuếch tán thực sự*).
* **10 Anatomical Regions (assessed at ganglionic and supraganglionic levels / 2 lát cắt chuẩn):**
  1. **C** — Caudate nucleus (*Nhân đuôi*)
  2. **L** — Lentiform nucleus (*Nhân bèo*)
  3. **IC** — Internal capsule (*Bao trong*)
  4. **I** — Insular ribbon (*Vỏ não thùy đảo*)
  5. **M1** — Anterior MCA cortex (*Vỏ não MCA trước - thùy trán dưới*)
  6. **M2** — Lateral MCA cortex (*Vỏ não MCA ngoài - thùy thái dương trước*)
  7. **M3** — Posterior MCA cortex (*Vỏ não MCA sau - thùy thái dương sau*)
  8. **M4** — Anterior superior MCA cortex (*Vỏ não MCA trước trên - cao hơn M1*)
  9. **M5** — Lateral superior MCA cortex (*Vỏ não MCA ngoài trên - cao hơn M2*)
  10. **M6** — Posterior superior MCA cortex (*Vỏ não MCA sau trên - cao hơn M3*)
* **Clinical Thresholds / Ngưỡng lâm sàng (`Powers2019AIS`, `BYT_3312_2024`):**
  * $\text{ASPECTS} \ge 6$: Small-to-moderate infarct core; favorable imaging profile for mechanical thrombectomy if LVO is present (*Lõi nhồi máu nhỏ đến trung bình, thuận lợi cho can thiệp lấy huyết khối cơ học nếu có tắc mạch lớn*).
  * $\text{ASPECTS} < 6$ (or core volume $> 70\text{ mL}$): Large infarct core; requires specialized multidisciplinary assessment due to elevated risk of hemorrhagic transformation (*Lõi nhồi máu rộng, cần hội chẩn chuyên sâu do nguy cơ cao xuất huyết chuyển dạng*).

### 3.3. Hemorrhagic Transformation (ECASS) Grading / Phân độ Xuất huyết Chuyển dạng

When `hemorrhage.type == "hemorrhagic_transformation"`, classify according to the **ECASS** criteria:
* **`HI1` (Hemorrhagic Infarction Type 1):** Small petechiae along the margins of the infarct (*Chấm xuất huyết nhỏ dọc rìa ổ nhồi máu*).
* **`HI2` (Hemorrhagic Infarction Type 2):** Confluent petechiae within the infarcted area without space-occupying effect (*Các chấm xuất huyết hợp lưu trong vùng nhồi máu, không có hiệu ứng khối*).
* **`PH1` (Parenchymal Hematoma Type 1):** Blood clot $\le 30\%$ of the infarcted area with slight space-occupying effect (*Khối máu tụ chiếm $\le 30\%$ diện tích ổ nhồi máu, hiệu ứng khối nhẹ*).
* **`PH2` (Parenchymal Hematoma Type 2):** Dense blood clot $> 30\%$ of the infarcted area with substantial space-occupying effect (*Khối máu tụ đặc chiếm $> 30\%$ diện tích ổ nhồi máu, hiệu ứng khối đáng kể*).

---

## 4. Bilingual JSON Data Schema / Schema Dữ liệu Chuẩn hóa

UDA-StrokeSeg microservices (Inference Engine, Pub/Sub Event Broker, Backend API, Frontend UI) exchange structured data using this bilingual-ready JSON contract before rendering human-readable reports.

```json
{
  "study_metadata": {
    "study_id": "string",
    "patient_id": "string",
    "medical_center_id": "string",
    "study_date": "YYYY-MM-DDTHH:mm:ssZ",
    "language_mode": "bilingual | en | vi",
    "sequences_available": ["DWI", "ADC", "FLAIR", "SWI", "TOF-MRA"],
    "image_quality": "good | motion_artifact | degraded"
  },
  "findings": {
    "ischemic_lesion": {
      "present": true,
      "laterality": {
        "code": "left | right | bilateral | midline | none",
        "en": "Left cerebral hemisphere",
        "vi": "Bán cầu đại não trái"
      },
      "circulation": "anterior | posterior | both | none",
      "vascular_territory": ["MCA_M1", "MCA_cortical"],
      "anatomical_locations": {
        "en": ["Left insular cortex", "Left lentiform nucleus", "Left frontotemporal cortex"],
        "vi": ["Thùy đảo trái", "Nhân bèo trái", "Vỏ não trán-thái dương trái"]
      },
      "signal_characteristics": {
        "dwi": "hyperintense | isointense | hypointense | unavailable",
        "adc": "hypointense | isointense | hyperintense | unavailable",
        "flair": "isointense | hyperintense | hypointense | unavailable"
      },
      "dwi_flair_mismatch": true,
      "estimated_stage": {
        "code": "early_hyperacute | late_hyperacute_acute | subacute | chronic | none",
        "en": "Early hyperacute stage (< 4.5 hours)",
        "vi": "Giai đoạn tối cấp sớm (< 4.5 giờ)"
      },
      "volume_ml": 18.5,
      "dwi_aspects_score": 7,
      "aspects_affected_regions": ["I", "L", "M2"]
    },
    "hemorrhage": {
      "present": false,
      "type": "none | primary_ich | hemorrhagic_transformation",
      "ecass_grade": "none | HI1 | HI2 | PH1 | PH2",
      "swi_blooming_artifact": false
    },
    "mass_effect": {
      "present": false,
      "midline_shift_mm": 0.0,
      "ventricle_compression": false
    },
    "vascular_status": {
      "mra_performed": true,
      "lvo_detected": true,
      "occluded_vessel": {
        "en": "Left MCA - M1 segment",
        "vi": "Đoạn M1 động mạch não giữa trái"
      },
      "stenosis_notes": {
        "en": "Complete occlusion of the left M1 middle cerebral artery.",
        "vi": "Tắc hoàn toàn đoạn M1 động mạch não giữa trái."
      }
    },
    "incidental_or_chronic_findings": {
      "en": ["Mild periventricular white matter microangiopathy (Fazekas grade 1)."],
      "vi": ["Thoái hóa chất trắng quanh não thất mức độ nhẹ (Fazekas độ 1)."]
    }
  },
  "clinical_alerts": [
    {
      "severity": "CRITICAL",
      "code": "HYPERACUTE_LVO",
      "en": "Hyperacute ischemic stroke detected (DWI-FLAIR mismatch) with left MCA M1 occlusion.",
      "vi": "Phát hiện nhồi máu não tối cấp (DWI-FLAIR mismatch) kèm tắc đoạn M1 động mạch não giữa trái."
    }
  ],
  "workflow_audit": {
    "ai_model_version": "UDA-StrokeSeg-v1.0",
    "consultation_notes_included": false,
    "sign_off_status": "draft | pending_review | signed_off",
    "signed_by_clinician_id": null,
    "signed_at": null
  }
}
```

### 4.1. Array & Null Formatting Rules for Report Renderers / Quy tắc Định dạng Mảng & Giá trị Rỗng

* **Array Serialization:** Format string arrays (`vascular_territory`, `anatomical_locations`, `aspects_affected_regions`) as comma-separated lists (e.g., `["I", "L", "M2"]` $\rightarrow$ `"I, L, M2"`). If an array is empty, render `"None"` / *"Không ghi nhận"*.
* **Null `dwi_aspects_score` Handling:** When `dwi_aspects_score == null` (e.g., posterior circulation stroke or negative scan), omit the `DWI-ASPECTS` sentence or render `"Not applicable (non-MCA territory)"` / *"Không áp dụng (ngoài vùng cấp máu MCA)"*.

---

## 5. Bilingual Report Templates / Mẫu Sinh Văn bản Báo cáo Song ngữ

### 5.1. Template A: Structured Clinical Report (Báo cáo Chuyên môn cho Bác sĩ)

```markdown
### BRAIN & CEREBROVASCULAR MRI REPORT / KẾT QUẢ CHỤP CỘNG HƯỞNG TỪ SỌ NÃO - MẠCH NÃO

**1. Technique / Kỹ thuật:**
* **Sequences / Chuỗi xung:** {{sequences_available_joined}}
* **Image Quality / Chất lượng ảnh:** {{image_quality_en}} / *{{image_quality_vi}}*

**2. Findings / Mô tả hình ảnh:**
* **Brain Parenchyma & Diffusion / Nhu mô não & Khuếch tán:**  
  {{#if findings.ischemic_lesion.present}}
  True restricted diffusion (hyperintense on DWI with corresponding hypointensity on ADC) is noted in the {{anatomical_locations_en_joined}} ({{vascular_territory_joined}} territory).  
  *Ghi nhận vùng tổn thương hạn chế khuếch tán thực sự (tăng tín hiệu trên DWI, giảm tín hiệu tương ứng trên bản đồ ADC) tại {{anatomical_locations_vi_joined}} thuộc vùng cấp máu {{vascular_territory_joined}}.*
  {{else}}
  No focal area of acute restricted diffusion is identified on DWI/ADC.  
  *Không ghi nhận ổ hạn chế khuếch tán cấp tính khu trú trên chuỗi xung DWI/ADC.*
  {{/if}}
* **FLAIR Correlation / Đối chiếu FLAIR:**  
  {{flair_status_en}} $\rightarrow$ {{dwi_flair_mismatch_interpretation_en}}.  
  *{{flair_status_vi}} $\rightarrow$ {{dwi_flair_mismatch_interpretation_vi}}.*
* **Quantification & Scoring / Định lượng & Thang điểm:**  
  {{#if findings.ischemic_lesion.present}}
  Estimated infarct core volume: **{{volume_ml}} mL**. {{#if dwi_aspects_score}}**DWI-ASPECTS: {{dwi_aspects_score}}/10** (affected regions: {{aspects_affected_regions_joined}}).{{else}}DWI-ASPECTS: Not applicable (non-MCA territory).{{/if}}  
  *Thể tích lõi nhồi máu ước tính: **{{volume_ml}} mL**. {{#if dwi_aspects_score}}Điểm **DWI-ASPECTS: {{dwi_aspects_score}}/10** (vùng tổn thương: {{aspects_affected_regions_joined}}).{{else}}Điểm DWI-ASPECTS: Không áp dụng (ngoài vùng cấp máu MCA).{{/if}}*
  {{else}}
  Not applicable (no acute infarct core segmented). / *Không áp dụng (không ghi nhận lõi nhồi máu cấp).*
  {{/if}}
* **Hemorrhage & Mass Effect / Xuất huyết & Hiệu ứng khối:**  
  {{hemorrhage_description_en}}. {{mass_effect_description_en}}.  
  *{{hemorrhage_description_vi}}. {{mass_effect_description_vi}}.*
* **Intracranial Vasculature (TOF-MRA) / Mạch máu não (TOF-MRA):**  
  {{vascular_description_en}}.  
  *{{vascular_description_vi}}.*
* **Additional Findings / Ghi nhận khác:**  
  {{incidental_findings_en_joined}} / *{{incidental_findings_vi_joined}}*

**3. Impression / Kết luận:**
* **{{primary_diagnosis_en}}** {{#if findings.ischemic_lesion.present}}({{estimated_stage_en}}){{/if}}.  
  ***{{primary_diagnosis_vi}}** {{#if findings.ischemic_lesion.present}}({{estimated_stage_vi}}){{/if}}.*
* {{hemorrhage_conclusion_en}} / *{{hemorrhage_conclusion_vi}}.*
* {{vascular_conclusion_en}} / *{{vascular_conclusion_vi}}.*

**4. Clinical Recommendation / Khuyến nghị lâm sàng:**
* Correlate with clinical severity (NIHSS score) and exact symptom onset time to evaluate eligibility for acute stroke management and reperfusion therapy (IV thrombolysis / mechanical thrombectomy) per clinical guidelines.  
  *Đối chiếu mức độ lâm sàng (thang điểm NIHSS) và thời điểm khởi phát triệu chứng để đánh giá chỉ định xử trí đột quỵ cấp và điều trị tái tưới máu (tiêu sợi huyết đường tĩnh mạch / lấy huyết khối cơ học) theo phác đồ chuyên môn.*
```

### 5.2. Template B: Patient-Friendly Summary (Tóm tắt Giải thích cho Người bệnh / Tuyến đầu)

```markdown
### SUMMARY OF YOUR BRAIN MRI RESULTS / TÓM TẮT Ý NGHĨA KẾT QUẢ MRI SỌ NÃO

* **Main Finding / Tình trạng chính:**  
  {{#if findings.ischemic_lesion.present}}
  The MRI scan shows an area of acute reduced blood flow (ischemic stroke) in the **{{laterality_en}}** ({{anatomical_locations_simple_en_joined}}).  
  *Hình ảnh MRI ghi nhận vùng mô não ở **{{laterality_vi}}** ({{anatomical_locations_simple_vi_joined}}) đang bị thiếu máu nuôi dưỡng cấp tính (nhồi máu não).*
  {{else}}
  The MRI scan does not show a clear area of acute reduced blood flow (acute ischemic stroke) at this time. However, clinical symptoms must still be evaluated directly by a doctor.  
  *Hình ảnh MRI hiện chưa ghi nhận vùng thiếu máu não cấp tính (nhồi máu não) rõ rệt. Tuy nhiên, các triệu chứng lâm sàng vẫn cần được bác sĩ thăm khám và đánh giá trực tiếp.*
  {{/if}}
* **Stage & Size / Giai đoạn & Kích thước:**  
  {{#if findings.ischemic_lesion.present}}
  By comparing specialized MRI sequences (DWI and FLAIR), this lesion appears to be in the **{{estimated_stage_simple_en}}**, with an estimated core size of **{{volume_ml}} mL**.  
  *Dựa trên sự đối chiếu giữa các chuỗi xung chuyên sâu (DWI và FLAIR), tổn thương đang ở **{{estimated_stage_simple_vi}}** với kích thước vùng lõi khoảng **{{volume_ml}} mL**.*
  {{else}}
  No acute stroke lesion size or stage applies to this scan.  
  *Không ghi nhận kích thước hay giai đoạn ổ nhồi máu cấp trên lần chụp này.*
  {{/if}}
* **Brain Bleeding Check / Tình trạng chảy máu não:**  
  **{{hemorrhage_patient_friendly_en}}**  
  ***{{hemorrhage_patient_friendly_vi}}***
* **Blood Vessel Status / Tình trạng mạch máu nuôi não:**  
  {{vascular_patient_friendly_en}}  
  *{{vascular_patient_friendly_vi}}*
* **Recommended Next Step / Bước tiếp theo cần làm:**  
  Stroke symptoms require urgent medical attention. Please review this report immediately with a Neurologist or Stroke Specialist alongside the exact time symptoms began to determine the safest and most effective care plan.  
  *Các triệu chứng nghi ngờ đột quỵ cần được xử trí y tế khẩn cấp. Cần trao đổi ngay kết quả này với bác sĩ chuyên khoa Thần kinh / Đột quỵ kèm thời điểm xuất hiện triệu chứng đầu tiên để lựa chọn phương án điều trị an toàn và tối ưu nhất.*
```

---

## 6. AI Safety & Guardrails / Quy tắc An toàn & Kiểm soát Rủi ro

1. **Mandatory Clinical Disclaimer / Miễn trừ Trách nhiệm Lâm sàng Bắt buộc:**  
   Every AI-generated draft and signed report must display the following notice:  
   > *"AI-assisted preliminary analysis (UDA-StrokeSeg). Must be verified and signed off by a qualified Radiologist or Neurologist before clinical decision-making."*  
   > *"Kết quả phân tích sơ bộ hỗ trợ bởi hệ thống AI (UDA-StrokeSeg), cần được bác sĩ Chẩn đoán hình ảnh / Thần kinh xác nhận và ký duyệt trước khi ra quyết định điều trị."*

2. **Missing Sequence Handling / Xử lý Thiếu Chuỗi xung:**
   * **Missing `ADC`:**  
     EN: *"ADC map unavailable to exclude T2 shine-through; clinical correlation required to confirm acute ischemia."*  
     VI: *"Không có bản đồ ADC để loại trừ hiệu ứng T2 shine-through, cần đối chiếu lâm sàng để xác nhận tính chất cấp tính."*
   * **Missing `SWI/GRE`:**  
     EN: *"Susceptibility-weighted imaging (SWI/T2*) not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded."*  
     VI: *"Chưa có chuỗi xung nhạy từ (SWI/T2*) để loại trừ hoàn toàn xuất huyết vi thể hoặc xuất huyết chuyển dạng."*
   * **Missing `TOF-MRA/CTA`:**  
     EN: *"Intracranial MR angiography was not included in this examination."*  
     VI: *"Chưa khảo sát hệ mạch máu nội sọ trong lần chụp này."*

3. **Critical Findings Flagging / Ưu tiên Cảnh báo Khẩn cấp:**  
   Trigger a prominent `CRITICAL` UI banner and high-priority Pub/Sub notification whenever any of the following conditions are met:  
   * `dwi_flair_mismatch == true`
   * `lvo_detected == true`
   * `hemorrhage.present == true`
   * `midline_shift_mm >= 5.0`

---

## 7. Clinical & Scientific Traceability / Cơ sở Tham chiếu Y khoa

All diagnostic thresholds, staging matrices, and bilingual terminologies in this specification are grounded in the unified bibliography (`stroke_imaging_references.bib`):

* **DWI–FLAIR Mismatch Window ($< 4.5\text{ h}$):** Thomalla et al., *The Lancet Neurology*, 2011 (`Thomalla2011Mismatch`).
* **DWI-ASPECTS Quantitative Scoring:** Barber et al., *The Lancet*, 2000 (`Barber2000ASPECTS`); Radiopaedia ASPECTS Reference (`Radiopaedia_ASPECTS`).
* **Acute Ischemic Stroke Management Guidelines:** Vietnam Ministry of Health Decision `3312/QĐ-BYT` (`BYT_3312_2024`); AHA/ASA Acute Ischemic Stroke Guidelines (`AHA_ASA_2026_AIS`, `Powers2019AIS`).
* **Structured Radiology Reporting & MRI Dating:** RSNA Acute Stroke Structured Reporting Guide (`RSNA_StrokeStructuredReporting`); *RadioGraphics* MRI Stroke Dating (`RSNA_DatingIschemicStrokeMRI`); ISLES'24 Multimodal Dataset (`ISLES24_Dataset`).
* **Bilingual Terminology & Patient Communication:** *Hình Ảnh Y Khoa* Bilingual Neurovascular Reference (`HinhAnhYKhoaStroke`); Hanoi Medical University (`HMU_CDHA_ThanKinh_2026`); UMP HCMC (`UMP_CDHA_ThanKinh`); American Stroke Association & Vinmec Patient Guides (`ASA_StrokeDiagnosisOverview`, `VinmecMRIReading`).