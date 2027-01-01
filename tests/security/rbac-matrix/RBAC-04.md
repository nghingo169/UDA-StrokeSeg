# RBAC-04 — Save plan P1 on S2

P0 · DT · Not run · [Fixtures](../../README.md)

1. In a clean fixture as **P**, perform the operation above. Expect **P1 survives refresh on S2**.
2. Reset and repeat for each of **A, Q, H, I**. Expect no protected disclosure or unauthorized state change. A scoped list may return 200 with restricted rows omitted. A single valid gate may record a pending approval. Role-denied service calls return 403.
3. Repeat without a session. Expect 401. Compare state, audit actor and response with step 1. Record each decision separately.
