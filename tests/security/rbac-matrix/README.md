# Role decisions

[Fixture identities](../../README.md) · P0 · DT · Not run

| Case | Operation | Allow | Deny |
|---|---|---|---|
| [RBAC-01](RBAC-01.md) | Open A’s assigned queue | A | B, P, H, I |
| [RBAC-02](RBAC-02.md) | Save a brush revision on S1 | A | B, P, H, I |
| [RBAC-03](RBAC-03.md) | Sign S1 with valid impression, attestation and own password | A | B, P, H, I |
| [RBAC-04](RBAC-04.md) | Save plan P1 on S2 | P | A, Q, H, I |
| [RBAC-05](RBAC-05.md) | Suspend AI with a test reason | H or I | A, P |
| [RBAC-06](RBAC-06.md) | Approve the same ready candidate in both gates | H then I | H alone, I alone, A, P |
| [RBAC-07](RBAC-07.md) | Read /audit with a valid session | I or H | A, P |
