# Pacs Dicom · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-PACS

P0 · BVA · Not run · UC-04

**Setup and procedure** — Send DICOM by C-STORE and a preloaded BIDS triplet via simulator. Vary one file at limit minus one byte, limit and limit plus one byte. Repeat with ambiguous channel labels. Compare ordering clinician and case metadata to source. Only unambiguous in-limit sets pass.

**Expected results**

- **FR-14** — The system shall receive the DWI, ADC, and FLAIR series of an examination automatically from PACS. The PACS shall authenticate with a dedicated service account that is permitted only to submit studies.
- **DR-01** — The system shall accept the DWI, ADC, and FLAIR series of an examination from PACS as DICOM series received by C-STORE or, for research datasets sent by the PACS simulator, as NIfTI volumes, and shall reject a file larger than the configured size limit.
- **DR-02** — The system shall identify the DWI, ADC, and FLAIR channels from the DICOM series description and diffusion b-value or, for NIfTI volumes, from the BIDS file-name suffix, and shall record this identity with the study. A study whose channels cannot be identified unambiguously fails validation.
- **DR-03** — The system shall obtain the clinical context shown to the radiologist and the ordering stroke physician of each study from the DICOM header of the study. For NIfTI volumes sent by the PACS simulator, the system shall obtain the clinical context, the case summary, and the ordering stroke physician from records preloaded in the system database for that examination.
