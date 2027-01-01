# Inference Queue · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-QUEUE

P0 · ST · Not run · UC-06

**Setup and procedure** — Record receipt time at the last series. Deliver the same ready event twice with AI on and repeat on a fresh study with AI off. Verify one logical job when enabled and none when disabled. Check terminal review state in both runs.

**Expected results**

- **FR-17** — The system shall automatically process a valid study from preprocessing through mask generation and measurement computation.
- **FR-25** — The system shall place a received study in the awaiting review state once validation and processing have finished, unless either has failed.
- **FR-26** — The system shall place a study received while the AI service is off in the awaiting review state once validation has finished, unless validation has failed.
