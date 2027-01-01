# Websocket Client · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-REJOIN

P0 · ST · Not run · UC-19

**Setup and procedure** — Disconnect a member, add an opinion elsewhere and reconnect. Expect one updated room without duplicate subscriptions. Return 401 on refresh. Polling stops until sign-in and old events never update a new session.

**Expected results**

- **FR-60** — The system shall show each doctor a list of the sessions they created or belong to, with the case, chair, form, status, and scheduled time.
- **FR-66** — The system shall show the case images, members, opinions, and status of a session only to its members.
