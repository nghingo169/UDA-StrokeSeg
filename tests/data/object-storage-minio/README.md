# Object Storage Minio · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-STORE

P0 · BVA · Not run · UC-16

**Setup and procedure** — Hash the input bytes and each revision independently. Retrieve after editing and just before retention expiry. Attempt early removal on a disposable bucket. Expect identical hashes and preservation of linked audit and report records.

**Expected results**

- **DR-04** — The system shall store the original series exactly as received and every mask revision as a NIfTI volume on the native image grid, each with its checksum. NIfTI copies of the series may be created for processing.
- **DR-05** — The system shall keep case records, original received series, masks, reports, and audit records for a configured retention period and shall not delete them before it ends.
