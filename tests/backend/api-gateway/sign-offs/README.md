# Sign Offs · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-SIGN

P0 · DT · Not run · UC-10

**Setup and procedure** — Run TC-RPT-01, 04 and 06 on separate cases. Cross blank or valid impression with wrong or correct password. Only both valid permit release. Repeat with unseen, unchanged, edited, empty and unavailable masks. Compare feedback and immutable versions after a retry and correction.

**Expected results**

- **FR-31** — The system shall require a non-empty preliminary diagnostic impression, confirmed by the radiologist, before a case can be signed off.
- **FR-32** — The system shall allow the radiologist to mark the AI result as not used, with an optional reason; the option shall be off by default.
- **FR-33** — Unless the AI result is marked not used, the system shall record accepted unchanged when the final mask is identical to the original AI mask and accepted with adjustment when it differs. An AI result that was never turned on shall be recorded as not used.
- **FR-34** — The system shall create a feedback record containing the disposition, the original and final masks, the adjustments with any reasons, the Dice similarity coefficient between the two masks (1 when both are empty), the suggested text, the final text, and the edit level.
- **FR-35** — The system shall take the latest saved revision as the final mask when the disposition is not used.
- **FR-36** — The system shall record the disposition no AI result and the edit level not applicable when no AI result exists, and leave the mask and Dice-coefficient fields of the feedback record empty.
- **FR-37** — A signed-off result shall be read-only. The system shall reject and audit any attempt to edit it or return it to an unsigned state. A correction shall append a signed report version linked to the prior release after the signer reauthenticates. A replacement transfer is required when the source images themselves must be replaced.
- **FR-38** — The system shall require the radiologist to re-enter the password before a sign-off action, and shall reject the sign-off on a wrong password.
