# Erd Integrity · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-FK

P0 · EP · Not run · UC-07

**Setup and procedure** — Insert a revision referencing a missing parent in a disposable transaction. Expect rejection and no orphan measurement. Save a valid revision and follow the report link to its exact mask after a later correction.

**Expected results**

- **FR-28** — The system shall record any change to the mask as a new immutable revision, retaining the original AI mask, the actor, the required revision reason, and the difference from the previous revision.
- **FR-35** — The system shall take the latest saved revision as the final mask when the disposition is not used.
