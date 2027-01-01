# Session Idle Lock · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-IDLE

P0 · BVA · Not run · UC-01

**Setup and procedure** — Freeze the client clock outside critical reading. Check at 899, 900 and 901 seconds for a 900 s policy. Expect unlocked, locked, locked. Repeat with input at 899 s to reset the timer. Test server expiry independently.

**Expected results**

- **FR-11** — The system shall end a session after a configured period of inactivity.
