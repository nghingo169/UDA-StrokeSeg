# physician · Smoke test

P0 · DT · Not run

1. Sign in with the seeded physician identity. Check the [workspace](../../flows/physician/README.md) and role in the profile.
2. Open released S2 and save a plan. Refresh and verify the same record and status.
3. Attempt to edit the signed mask. Expect no enabled control or successful service action. Confirm the record is unchanged.
4. Sign out and use Back. Protected content stays hidden. Record a redacted screenshot and response status.
