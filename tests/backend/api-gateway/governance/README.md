# Governance · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-GOV

P1 · EP · Not run · UC-23, UC-24, UC-25

**Setup and procedure** — As HoD select a period with two local cases and one external case, then an empty period. Reconcile chart totals to visible rows, open a local detail read-only and check that editing is blocked.

**Expected results**

- **FR-71** — The system shall present the Head of Department with a dashboard of the number of cases, MRI studies per staff member, turnaround time, and cases per service for a selected period, showing zero values when there are no data.
- **FR-72** — The system shall show the Head of Department only department management information.
- **FR-81** — The system shall present the Head of Department with all cases of the department, with their status, assigned radiologist, and waiting time, highlighting overdue cases.
- **FR-85** — The system shall allow the Head of Department to open a case read-only, seeing the patient and study information, the assigned radiologist, the status, and the time of each step.

## TC-ROSTER

P1 · BVA · Not run · UC-27, UC-28, UC-29

**Setup and procedure** — Open the roster and a doctor with two assignments. Compare detail to both studies. Save a valid assignment policy then submit a negative threshold and reload. The valid policy remains active.

**Expected results**

- **FR-70** — The system shall allow the Head of Department to set the assignment method and the escalation threshold for overdue studies, shall validate the policy before activating it, and shall keep the previous policy active when the new one is invalid.
- **FR-82** — The system shall present the Head of Department with the doctors of the department, with their role, specialty, and current workload, and, for a selected doctor, the profile, assigned cases, and turnaround time.

## TC-MOVE

P0 · DT · Not run · UC-26

**Setup and procedure** — Reassign A’s draft with note KEEP and mask v2 to B first without then with a reason. Repeat on a signed case. Only the reasoned draft move succeeds. Verify both inboxes, new owner, preserved history and old owner write denial.

**Expected results**

- **FR-86** — The system shall allow the Head of Department to reassign a case that is not signed off to another radiologist with a stated reason, and shall notify both radiologists.
- **FR-87** — The system shall keep the previous radiologist's draft findings and mask revisions with a reassigned case.
