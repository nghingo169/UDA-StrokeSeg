# Rbac · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-ROLE

P0 · DT · Not run · UC-03

**Setup and procedure** — Use the seven role pairs in security/rbac-matrix. Repeat each denied operation through the service with a valid wrong-role session. Compare before and after records for unexpected writes.

**Expected results**

- **FR-08** — The system shall enforce role-based access control at the service boundary for every operation on case data, deny by default, and record each denied attempt as an audit event.

## TC-MAINT

P0 · EP · Not run · UC-32

**Setup and procedure** — Inspect test client and PACS TLS negotiation and two synthetic accounts with equal passwords for distinct salted hashes. Search routine logs and non-report exports for seeded identifier QA-PHI-1. Review a temporary maintenance grant before, during and after expiry against its approved scope and audit entry.

**Expected results**

- **FR-80** — Maintenance access to the servers, databases, and storage that hold case data shall use least privilege, separate credentials, an approved purpose, and auditable temporary elevation.
- **NFR-02** — The system shall keep direct patient identifiers (patient name, date of birth, patient identifier, and accession number) out of routine application logs and exported artifacts other than the exported case report.
- **NFR-03** — The system shall protect all communication between clients and the system, and between the system and PACS, with TLS 1.2 or later, and shall store passwords only as salted hashes.
