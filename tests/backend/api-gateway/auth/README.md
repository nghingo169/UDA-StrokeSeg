# Auth · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-LOGIN

P0 · EP · Not run · UC-01

**Setup and procedure** — Use four active accounts, an inactive user, a user without a role and an unknown name. Submit each once and repeat an active login with a wrong password. Compare visible errors, sessions and audit counts.

**Expected results**

- **FR-01** — The system shall authenticate every user with individual credentials before granting access to any case data and open the home page of the user's role.
- **FR-02** — The system shall deny sign-in to an inactive account or an account without a role.
- **FR-03** — The system shall return the same generic message for every cause of a denied sign-in.
- **FR-04** — The system shall record every sign-in attempt in the audit log.

## TC-LOGOUT

P0 · ST · Not run · UC-02

**Setup and procedure** — With an unsaved note, cancel logout, then confirm it. Use Back and request the selected case with the ended session. Check that cancellation kept the note and confirmation cleared protected state.

**Expected results**

- **FR-12** — The system shall close the session and return to the sign-in page when the user logs out, and shall ask for confirmation first when there are unsaved changes.

## TC-HRM

P1 · EP · Not run · UC-33, UC-34, UC-35

**Setup and procedure** — As IT open a user profile. Sync a synthetic directory containing a new hire, a changed job and a departure. Run scheduled sync again unchanged. Reconcile summary, account list, detail, roles and login eligibility against the directory. Expect no duplicate accounts.

**Expected results**

- **FR-05** — The system shall synchronize user accounts from HRM on a schedule and on request of the IT administrator, creating, updating, and deactivating accounts.
- **FR-06** — The system shall set the role of each account from the job title and leave an account with an unknown job title without a role.
- **FR-07** — The system shall show a summary of the changes after each synchronization.
- **FR-13** — The system shall present the IT administrator with the list of user accounts with their role, status, and last synchronization, highlighting accounts without a role, and shall show for a selected account its HRM data, role, status, and recent activity.
