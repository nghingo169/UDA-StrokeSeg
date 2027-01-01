# Voice Dictation · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-VOICE

P1 · EP · Not run · UC-09

**Setup and procedure** — Dictate synthetic phrase QA nine into a draft containing KEEP. Deny microphone permission and retry with transcription unavailable. No failure may erase KEEP or prevent manual entry. Save and reopen the edited note.

**Expected results**

- **FR-40** — The system shall save the findings, the impression, and the suggestion it started from as a draft until sign-off.
- **FR-91** — The system shall not overwrite text that the radiologist has typed or edited; it shall show a newer suggestion beside it.
