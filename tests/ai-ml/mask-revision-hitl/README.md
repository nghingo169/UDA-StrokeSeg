# Mask Revision Hitl · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-HITL

P0 · ST · Not run · UC-07

**Setup and procedure** — Remove block B from image A, save and compare Dice to 2/3. Remove A and verify zero volume. Compare two empty masks separately for Dice 1. Reopen each version to check immutability.

**Expected results**

- **FR-28** — The system shall record any change to the mask as a new immutable revision, retaining the original AI mask, the actor, the required revision reason, and the difference from the previous revision.
- **FR-29** — The system shall recompute the measurements that depend on a revised mask and regenerate the suggested impression from them.
- **FR-34** — The system shall create a feedback record containing the disposition, the original and final masks, the adjustments with any reasons, the Dice similarity coefficient between the two masks (1 when both are empty), the suggested text, the final text, and the edit level.
