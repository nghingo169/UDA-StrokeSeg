# Defense guide

Open output/UDA-StrokeSeg.pptx for editing or output/UDA-StrokeSeg-Defense.pdf for fixed layout. Install the three supplied Be Vietnam Pro TTF files in images/ if missing. Stop at 51. Slide 52 links to the appendix. Use output/UDA-StrokeSeg-20min.pdf for the talk alone. Other snapshots from earlier sessions are obsolete.

Use Script.md for spoken English and QnA.md for follow-up practice. The 20-minute budget includes 45 seconds of reserve. Rehearse with a timer. If running late, condense slides 13–14 and 19 and 20. Keep slides 42–48.
For the database walkthrough, use slide 23 as the overview. If time is short, jump to slides 27 and 28 to trace the corrected mask into the signed report, then resume at slide 30.


## Evidence map

- Slides 3–12 cover context, objectives and questions. Check the introduction and evaluation protocol for the split.
- Slides 13–15 and 49 cover papers, products and positioning. See the related work and bibliography.
- Slides 16–37 cover requirements and design alternatives through implementation. Check Chapters 4–6 and Appendix H. Use 59–78 for detailed questions.
- Slides 38–41 use Chapter 7, Tables 41–42 and the software checks. See 53–58 for methods and full results.
- Slides 42–48 use Chapter 8, including the limitations, future work and weekly coordinator table. Slide 64 shows the calendar. The expanded experiments are separate from reproducing the seven configurations.
- Slides 50–51 close the presentation. Preload authorized demo views. If unavailable, explain the inference diagram on slide 37 and the revision example on slide 36 and explicitly describe the intended release behavior.

## Presentation outline

| Section | Topic | Slides |
|---|---|---|
| 01 | Practical context | 3 |
| 02 | Existing problems | 4 |
| 03 | Project motivation | 5 |
| 04 | Project introduction | 6 |
| 05 | Project objectives | 7 |
| 06 | Practical and scientific significance | 8 |
| 07 | Research problems | 9 |
| 08 | Research questions | 10 |
| 09 | Research scope | 11–12 |
| 10 | Related studies and software systems | 13–14 |
| 11 | Research gaps and project positioning | 15 |
| 12 | Proposed solution | 16–37 |
| 13 | Evaluation of the proposed solution | 38–42 |
| 14 | Conclusion | 43 |
| 15 | Graduation project plan | 44–48 |
| 16 | References | 49 |
| 17 | Demo | 50 |
| 18 | Acknowledgements | 51 |

## Source and build

Run `python render_defense.py` with Pillow and pypdfium2 installed. Then run `node print_defense.cjs` with Playwright and Google Chrome installed. Run both commands from this directory. The renderer uses the supplied HCMUT logo, Be Vietnam Pro, and the login page MRI artwork, color filter and mark. Windows Segoe UI supplies missing symbols. In the project repository it refreshes the fonts and theme from apps/web.

Edit presentation.tex and contents/*.tex for the core material. The cover, outline, significance, demo, closing and selected appendix slides have dedicated content in render_defense.py. Keep both versions synchronized. Check the demo URL and QR code together before presenting.

For the separate Beamer edition, run .\build.ps1 with a configured pdfLaTeX installation. Run python export_powerpoint.py after the Chrome export to rebuild the editable deck and rehearsal PDFs. This step requires python-pptx, ReportLab and Pillow. It replaces direct PowerPoint edits. Keep a separate copy of manual revisions.


Run python diagram_details.py to export the original diagrams and screenshots with slide-number bookmarks. Open Diagram-details.pdf during questions and use the bookmarks to zoom into the original figures. Run python audit_deck.py to check the saved presentation with python-pptx, ReportLab, Pillow and pypdfium2. Desktop rendering depends on installed fonts.

## Title concordance

The numbered header identifies the section. Each slide title identifies the individual topic. The individual topics below also appear in the PowerPoint slide names. Diagram-details.pdf retains the original figures and individual bookmarks.

| Slide | Slide topic | Report section | Report heading |
|---|---|---|---|
| 3 | Acute ischemic stroke and MRI | 2.1.2 | Acute ischemic stroke and MRI |
| 4 | Cross-center domain shift | 2.3.1 | Cross-center domain shift |
| 5 | Motivation | 1.1 | Motivation |
| 6 | Problem domain and clinical context | 4.2 | Problem domain and clinical context |
| 7 | Objectives | 1.2 | Objectives |
| 8 | Significance of the project | 1.4 | Significance of the project |
| 9 | Cross-center domain shift and clinical review | 2.3.1 | Cross-center domain shift |
| 10 | Research questions | 1.2.3 | Research questions |
| 11 | Data and segmentation task | 1.3.1 | Data and segmentation task |
| 12 | System and clinical workflow scope | 1.3.3 | System and clinical workflow scope |
| 13 | Related scientific studies | 3.1 | Related scientific studies |
| 14 | Clinical stroke imaging systems | 3.2.1 | Clinical stroke imaging systems |
| 15 | Research gaps and evaluation priorities | 3.3 | Research gaps and evaluation priorities |
| 16 | System overview and clinical scope | 4.1 | System overview and clinical scope |
| 17 | Core clinical and review workflows | 4.4 | Core clinical and review workflows |
| 18 | System requirements | 4.8 | System requirements |
| 19 | Technology solution and design alternatives | 5.2 | Technology solution |
| 20 | Technology stack for the proposed system | 5.2 | Technology solution |
| 21 | System architecture | 5.3.1 | System architecture |
| 22 | Study processing and clinical review | 5.3.1 | System architecture |
| 23 | Database design | 5.3.5 | Database design |
| 24 | One account can hold several roles | Appendix E | Figure 87. Identity, authentication and access. |
| 25 | Each study links a patient, scanner and MRI series | Appendix E | Figure 88. Clinical records and imaging acquisition. |
| 26 | Each inference task records the model version | Appendix E | Figure 89. AI models and domain adaptation. |
| 27 | Each mask revision retains its measurement history | Appendix E | Figure 90. Segmentation, feedback and lesion measurements. |
| 28 | The signed report identifies the approved mask | Appendix E | Figure 91. Reporting and consultation. |
| 29 | Audit events refer to the original study | Appendix E | Figure 92. Governance and audit. |
| 30 | Study records and mask revisions | 5.3.5 | Database design |
| 31 | Sequence diagram for mask revision | 5.3.3 | Sequence diagrams |
| 32 | Revision checks and measurement updates | 5.3.3 | Sequence diagrams |
| 33 | Sequence diagram for clinical release | 5.3.3 | Sequence diagrams |
| 34 | Report signing and retrieval | 5.3.3 | Sequence diagrams |
| 35 | Voxel-wise prediction | 2.2.4 | Voxel-wise prediction |
| 36 | Concurrent review and report correction | 6.2.8.1 | Concurrent review and report correction |
| 37 | Integrated verification with the trained checkpoint | 6.2.6 | Integrated verification with the trained checkpoint |
| 38 | Master benchmark and ablation results | 7.1.4 | Master benchmark and ablation results |
| 39 | Overlap, volume, detection, and boundary accuracy | 2.4.2 | Overlap, volume, detection, and boundary accuracy |
| 40 | Qualitative overlays of stroke lesions | 7.1.5.3 | Stage 7 arterial territory stratification and qualitative overlays |
| 41 | Authentication, integration and workflow results | 6.2.4 | Authentication, integration and workflow results |
| 42 | Limitations | 8.2 | Limitations |
| 43 | Conclusion | 8 | Conclusion |
| 44 | Graduation project Gantt chart (2027) | 8.4 | System delivery and acceptance plan |
| 45 | Data preparation and model evaluation | 8.3.1 | Extend cross-center validation and test boundary sampling |
| 46 | Clinical workflow integration | 8.3.2 | Complete the clinical workflow |
| 47 | System and usability testing | 8.4.1 | Acceptance criteria |
| 48 | Acceptance review and handover | 8.4.3 | Weekly milestones |
| 50 | MRI review, reporting, and consultation | 6.1.6 | MRI review, reporting, and consultation |
| 53 | Signed distance supervision | 2.2.7 | Signed distance supervision |
| 54 | Selective Fourier adaptation and Mean Teacher | 2.3.3 and 2.3.4 | Thick-slice augmentation and selective Fourier adaptation, Mean Teacher consistency |
| 55 | Physics-gated contrastive alignment | 2.3.5 | Physics-gated contrastive alignment |
| 56 | Segmentation pipeline implementation | 6.1.5 | Segmentation pipeline implementation |
| 57 | Master benchmark and ablation results | 7.1.4 | Master benchmark and ablation results |
| 58 | Scoring methodology and statistical protocol | 7.1.3 | Scoring methodology and statistical protocol |
| 59 | Use case modeling | 5.1.2 | Use case modeling |
| 60 | Functional requirements | 4.8.1 | Functional requirements |
| 61 | Non-functional requirements | 4.8.2 | Non-functional requirements |
| 62 | Acceptance criteria | 8.4.1 | Acceptance criteria |
| 63 | Consultation and conclusion | 5.3.3 | Sequence diagrams |
| 64 | Task assignment and dependencies | 8.4.2 | Task assignment and dependencies |
| 65 | Delayed inference and manual review | 6.2.8.3 | Delayed inference and manual review |
| 66 | Specialist consultation and clinical documentation | 2.5.4 | Specialist consultation and clinical documentation |
| 67 | Persistence, storage, and monitoring | 6.1.7 | Persistence, storage, and monitoring |
| 68 | Sitemap design | 5.3.2 | Sitemap design |
| 69 | Class diagrams | 5.3.4 | Class diagrams |
| 70 | API design | 5.3.7 | API design |
| 71 | Test case design | 5.3.9 | Test case design |
| 72 | Processing and third-party policies | 5.3.10 | Processing and third-party policies |
| 73 | MRI review, reporting, and consultation | 6.1.6 | MRI review, reporting, and consultation |
| 74 | Segmentation pipeline implementation | 6.1.5 | Segmentation pipeline implementation |
| 75 | Data and segmentation task | 1.3.1 | Data and segmentation task |
| 76 | Training and inference | 5.3.6 | AI model design |
| 77 | Segmentation and UDA model architecture | 5.2.5 | Segmentation and UDA model architecture |
| 78 | UI/UX design | 5.3.8 | UI/UX design |
