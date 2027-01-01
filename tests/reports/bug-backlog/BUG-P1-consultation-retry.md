# BUG-P1 · Consultation password retry loses the session

Open · TC-CON-02 · Windows / headless Chrome · [18 December execution](../execution-logs/TR-20261218-isolated.md)

## Reproduce

1. Run `.venv/Scripts/python.exe tests/run_isolated.py consultation-retry` from the repository root.
2. The script signs in a chair and a member. They enter the same LiveKit room, exchange media and vote.
3. The chair ends the meeting, supplies a conclusion and signs with an incorrect step-up password.

## Expected

Reject the signature, leave the case unchanged, display an error in the signing dialog and allow the chair to retry with a valid password.

## Observed

The conclusion request returned HTTP 401. The member verified that the room remained AWAITING_CONCLUSION and no case addendum was written. The test timed out after 30 seconds waiting for the alert in the signing dialog. Both votes and the request to end the meeting had returned HTTP 200. The in-place retry did not run.

The [step-up verifier](../../../apps/server/app/services/auth_service.py) uses 401 for an incorrect password. The [workspace client](../../../apps/web/src/services/workspaceApi.ts) clears the active session on an authenticated 401. The [application](../../../apps/web/src/App.tsx) then resets to the expired-session state. Distinguish a failed step-up from a rejected session while preserving expiry handling.

## Retest

Require both authenticated expiry and incorrect-password tests to pass. Verify a single addendum after a successful retry and no addendum before it.
