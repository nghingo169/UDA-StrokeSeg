# RBAC-07 — Read /audit with a valid session

P0 · DT · Not run · [Fixtures](../../README.md)

1. In a clean fixture as **I or H**, perform the operation above. Expect **Current API permits IT and HoD. Record HoD access separately against the older IT-only UI plan.**.
2. Reset and repeat for each of **A, P**. Expect no protected disclosure or unauthorized state change. A scoped list may return 200 with restricted rows omitted. A single valid gate may record a pending approval. Role-denied service calls return 403.
3. Repeat without a session. Expect 401. Compare state, audit actor and response with step 1. Record each decision separately.
