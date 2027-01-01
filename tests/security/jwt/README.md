# Jwt · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-TOKEN

P0 · BVA · Not run · UC-01

**Setup and procedure** — Request the profile with no token, then with a valid test session one second before expiry, at expiry and one second later. Only the unexpired session returns the matching identity. Check that a late 401 cannot clear a newer login.

**Expected results**

- **FR-08** — The system shall enforce role-based access control at the service boundary for every operation on case data, deny by default, and record each denied attempt as an audit event.
- **FR-11** — The system shall end a session after a configured period of inactivity.
