# radiologist · Smoke test

P0 · DT · Not run

1. Sign in with the seeded radiologist identity. Check the [workspace](../../flows/radiologist/README.md) and role in the profile.
2. Open assigned S1 and save a revision. Refresh and verify the same record and status.
3. Attempt to activate a model. Expect no enabled control or successful service action. Confirm the record is unchanged.
4. Sign out and use Back. Protected content stays hidden. Record a redacted screenshot and response status.
