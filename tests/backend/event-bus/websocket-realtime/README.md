# Websocket Realtime · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-EVENT

P0 · DT · Not run · UC-21

**Setup and procedure** — Open rooms X and Y. Send an opinion and cursor event from X. Verify only X members receive the correct sender and room. Disconnect and verify persistent opinions survive while transient cursors clear.

**Expected results**

- **FR-66** — The system shall show the case images, members, opinions, and status of a session only to its members.
- **FR-67** — The system shall allow a member to submit an opinion visible to all members; the chair or secretary may enter it for a participant from another unit.
