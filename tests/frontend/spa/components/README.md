# Components · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-NOTE

P0 · ST · Not run · UC-08, UC-09

**Setup and procedure** — Send issue QA-8, save findings, then edit the generated impression with marker KEEP. Revise the mask, refresh and mark AI unused. Compare untouched and clinician-edited text with TC-SUG-01 through 04. Confirm only one issue reaches IT.

**Expected results**

- **FR-39** — The system shall allow the radiologist to send free-text feedback on an AI result.
- **FR-40** — The system shall save the findings, the impression, and the suggestion it started from as a draft until sign-off.
- **FR-89** — When the measurements of an AI result become available or are recalculated, the system shall generate a draft impression from them with a versioned template. No suggestion shall be generated when no AI result exists.
- **FR-90** — The system shall show the suggestion as editable text, labeled as a draft, only after the radiologist turns on the AI result.
- **FR-91** — The system shall not overwrite text that the radiologist has typed or edited; it shall show a newer suggestion beside it.
- **FR-92** — When the AI result is marked not used, the system shall remove unedited suggested text from the impression and require a new confirmation.
- **FR-93** — At sign-off, the system shall record the edit level of the final text relative to the suggested text: none, wording (main meaning preserved), major (main conclusion changed), or not applicable. None and wording count as accepted; major counts as needing attention.
