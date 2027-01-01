# Consultations · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-ROOM

P0 · ST · Not run · UC-17, UC-18, UC-19

**Setup and procedure** — Create twice for the same case as an authorized doctor. Compare IDs, chair and case summary. Open the desk and details as chair, invited member and unrelated doctor. Only members see the room. Repeat with zero memberships.

**Expected results**

- **FR-56** — The system shall allow a doctor with access to a case to create a consultation session with a reason, the issues to be discussed, the form (inter-department, hospital-wide, inter-hospital, or other), the method (in person or remote), the location or meeting link, and the scheduled time.
- **FR-57** — The system shall record the creator of a session as session chair and proposer.
- **FR-58** — The system shall open the existing session when one is already open for the case, instead of creating a second one.
- **FR-59** — The system shall show in each session a case summary (patient identification, admission time, department, room and bed, diagnosis, and current condition).
- **FR-60** — The system shall show each doctor a list of the sessions they created or belong to, with the case, chair, form, status, and scheduled time.
- **FR-66** — The system shall show the case images, members, opinions, and status of a session only to its members.

## TC-INVITE

P0 · DT · Partial · UC-20, UC-43

TC-14 passed in test_consultation_lifecycle.py (test_invitation_response). The test covers the chair restriction, physician eligibility, acceptance, duplicate response, refusal and lobby access. The order-live browser run verified both decisions on signed studies, persisted membership and lobby access against FastAPI. Secretary replacement remains a separate check.

**Setup and procedure** — As chair then ordinary member invite a radiologist and a physician before and after release. Accept one invitation and decline another. Check recipient notification, membership, refusal of ineligible invites and replacement of the sole secretary by the chair.

**Expected results**

- **FR-61** — The system shall allow only the session chair to invite doctors of the hospital.
- **FR-62** — The system shall allow only the session chair to add participants from other units by name and unit, without giving them access to the system.
- **FR-63** — The system shall allow only the session chair to designate one member as secretary.
- **FR-64** — The system shall invite a stroke physician only to a session on a signed-off case.
- **FR-65** — The system shall notify the invited doctors.

## TC-CLOSE

P0 · ST · Not run · UC-21, UC-22, UC-44

**Setup and procedure** — Submit blank then valid opinions. Try closing as member, as chair without conclusion and as chair with conclusion C. Only the last closes. Reopen, attempt another opinion and compare the frozen minutes and member list.

**Expected results**

- **FR-67** — The system shall allow a member to submit an opinion visible to all members; the chair or secretary may enter it for a participant from another unit.
- **FR-68** — The system shall reject an empty opinion and an opinion on a finalized session.
- **FR-69** — The system shall allow only the session chair to finalize a session by recording a non-empty conclusion, after which the session shall be shown read-only with the conclusion, the chair, the secretary, and the members with their units.

## TC-15 | Reopen an active consultation (FR-58)

Run `.venv/Scripts/python.exe tests/run_isolated.py order-live spec` from the repository root. The physician repeats the request after acceptance and after refusal. Check the selected room, unchanged reason and members, HTTP 409 for the nonmember and HTTP 403 for a direct read by an unrelated clinician. The backend concurrency test submits two requests after closure and checks for one active session.
