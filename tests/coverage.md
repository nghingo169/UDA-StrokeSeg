# System coverage

Design coverage only. Each link opens the procedure and its acceptance criteria. UC-41 through UC-44 are diagram extensions. For the detailed report scenarios see [Appendix G](acceptance.md).

| Use case | Workflow | Cases |
|---|---|---|
| UC-01 | Log in | [TC-LOGIN](backend/api-gateway/auth/README.md#tc-login), [TC-IDLE](security/session-idle-lock/README.md#tc-idle), [TC-TOKEN](security/jwt/README.md#tc-token) |
| UC-02 | Log out | [TC-LOGOUT](backend/api-gateway/auth/README.md#tc-logout) |
| UC-03 | View assigned worklist | [TC-ROLE](backend/api-gateway/rbac/README.md#tc-role), [TC-LIST](backend/api-gateway/studies/README.md#tc-list), [TC-UX](performance/core-web-vitals/README.md#tc-ux), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| UC-04 | Review a study | [TC-PACS](integration/pacs-dicom/README.md#tc-pacs), [TC-INTAKE](backend/event-bus/study-intake/README.md#tc-intake), [TC-LIST](backend/api-gateway/studies/README.md#tc-list), [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view), [TC-SEED](data/fixtures/README.md#tc-seed), [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| UC-05 | Adjust image display | [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view), [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| UC-06 | View AI segmentation result | [TC-QUEUE](backend/event-bus/inference-queue/README.md#tc-queue), [TC-INFER](backend/workers/ai-inference/README.md#tc-infer), [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view), [TC-SLA](performance/sla-180s/README.md#tc-sla), [TC-TIMING](performance/api-latency/README.md#tc-timing), [TC-EMPTY](ai-ml/empty-mask/README.md#tc-empty), [TC-UDA](ai-ml/domain-adaptation/README.md#tc-uda) |
| UC-07 | Edit the lesion mask | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev), [TC-FK](data/erd-integrity/README.md#tc-fk), [TC-TIMING](performance/api-latency/README.md#tc-timing), [TC-GOLD](backend/workers/volumetry/README.md#tc-gold), [TC-HITL](ai-ml/mask-revision-hitl/README.md#tc-hitl), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| UC-08 | Report an AI issue | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| UC-09 | Write findings | [TC-NOTE](frontend/spa/components/README.md#tc-note), [TC-VOICE](frontend/spa/voice-dictation/README.md#tc-voice) |
| UC-10 | Sign off the report | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign), [TC-UX](performance/core-web-vitals/README.md#tc-ux), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| UC-11 | View patient worklist | [TC-RESULT](backend/api-gateway/treatment-plans/README.md#tc-result), [TC-UX](performance/core-web-vitals/README.md#tc-ux) |
| UC-12 | View a signed-off result | [TC-RESULT](backend/api-gateway/treatment-plans/README.md#tc-result), [TC-UX](performance/core-web-vitals/README.md#tc-ux), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| UC-13 | Add a comment | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| UC-14 | Send feedback to the radiologist | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| UC-15 | Record clinical assessment and treatment plan | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| UC-16 | Export a report | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export), [TC-STORE](data/object-storage-minio/README.md#tc-store), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| UC-17 | View consultation sessions | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| UC-18 | Create a consultation session | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| UC-19 | View consultation details | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room), [TC-REJOIN](frontend/spa/websocket-client/README.md#tc-rejoin) |
| UC-20 | Invite doctors to a consultation | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| UC-21 | Contribute an opinion | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close), [TC-EVENT](backend/event-bus/websocket-realtime/README.md#tc-event) |
| UC-22 | Finalize the consensus | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close) |
| UC-23 | View department dashboard | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| UC-24 | View department case list | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| UC-25 | View case details | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| UC-26 | Reassign a case | [TC-MOVE](backend/api-gateway/governance/README.md#tc-move) |
| UC-27 | View doctor list | [TC-ROSTER](backend/api-gateway/governance/README.md#tc-roster) |
| UC-28 | View doctor details | [TC-ROSTER](backend/api-gateway/governance/README.md#tc-roster) |
| UC-29 | Configure assignment policy | [TC-ROSTER](backend/api-gateway/governance/README.md#tc-roster) |
| UC-30 | Monitor system performance | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops) |
| UC-31 | Monitor the AI service | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops) |
| UC-32 | View user activity log | [TC-AUDIT](backend/api-gateway/audit-logs/README.md#tc-audit), [TC-MAINT](backend/api-gateway/rbac/README.md#tc-maint) |
| UC-33 | View user account list | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| UC-34 | Synchronize accounts from HRM | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| UC-35 | View account details | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| UC-36 | View model versions | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| UC-37 | View model version details | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| UC-38 | Import a model version | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| UC-39 | Enable a model version | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model), [TC-GATE](security/dual-gate/README.md#tc-gate) |
| UC-40 | Disable a model version | [TC-OFF](backend/api-gateway/operations/README.md#tc-off), [TC-BREAK](backend/event-bus/circuit-breaker/README.md#tc-break) |
| UC-41 | Reprocess quarantine | [TC-QC](integration/quarantine/README.md#tc-qc) |
| UC-42 | Monitor backups | [TC-RESTORE](data/postgresql/README.md#tc-restore) |
| UC-43 | Respond to invitation | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| UC-44 | Close meeting | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close) |

## Requirements

| Requirement | Cases |
|---|---|
| DR-01 | [TC-PACS](integration/pacs-dicom/README.md#tc-pacs) |
| DR-02 | [TC-PACS](integration/pacs-dicom/README.md#tc-pacs) |
| DR-03 | [TC-PACS](integration/pacs-dicom/README.md#tc-pacs), [TC-SEED](data/fixtures/README.md#tc-seed) |
| DR-04 | [TC-STORE](data/object-storage-minio/README.md#tc-store) |
| DR-05 | [TC-STORE](data/object-storage-minio/README.md#tc-store) |
| FR-01 | [TC-LOGIN](backend/api-gateway/auth/README.md#tc-login) |
| FR-02 | [TC-LOGIN](backend/api-gateway/auth/README.md#tc-login) |
| FR-03 | [TC-LOGIN](backend/api-gateway/auth/README.md#tc-login) |
| FR-04 | [TC-LOGIN](backend/api-gateway/auth/README.md#tc-login) |
| FR-05 | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| FR-06 | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| FR-07 | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| FR-08 | [TC-ROLE](backend/api-gateway/rbac/README.md#tc-role), [TC-TOKEN](security/jwt/README.md#tc-token), [TC-GATE](security/dual-gate/README.md#tc-gate) |
| FR-09 | [TC-AUDIT](backend/api-gateway/audit-logs/README.md#tc-audit) |
| FR-10 | [TC-AUDIT](backend/api-gateway/audit-logs/README.md#tc-audit) |
| FR-11 | [TC-IDLE](security/session-idle-lock/README.md#tc-idle), [TC-TOKEN](security/jwt/README.md#tc-token) |
| FR-12 | [TC-LOGOUT](backend/api-gateway/auth/README.md#tc-logout) |
| FR-13 | [TC-HRM](backend/api-gateway/auth/README.md#tc-hrm) |
| FR-14 | [TC-PACS](integration/pacs-dicom/README.md#tc-pacs) |
| FR-15 | [TC-INTAKE](backend/event-bus/study-intake/README.md#tc-intake), [TC-QC](integration/quarantine/README.md#tc-qc) |
| FR-16 | [TC-INTAKE](backend/event-bus/study-intake/README.md#tc-intake), [TC-QC](integration/quarantine/README.md#tc-qc) |
| FR-17 | [TC-QUEUE](backend/event-bus/inference-queue/README.md#tc-queue) |
| FR-18 | [TC-INFER](backend/workers/ai-inference/README.md#tc-infer), [TC-GOLD](backend/workers/volumetry/README.md#tc-gold), [TC-UDA](ai-ml/domain-adaptation/README.md#tc-uda) |
| FR-19 | [TC-INFER](backend/workers/ai-inference/README.md#tc-infer), [TC-EMPTY](ai-ml/empty-mask/README.md#tc-empty) |
| FR-20 | [TC-INFER](backend/workers/ai-inference/README.md#tc-infer), [TC-UDA](ai-ml/domain-adaptation/README.md#tc-uda) |
| FR-21 | [TC-LIST](backend/api-gateway/studies/README.md#tc-list) |
| FR-22 | [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view) |
| FR-23 | [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view) |
| FR-24 | [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view) |
| FR-25 | [TC-QUEUE](backend/event-bus/inference-queue/README.md#tc-queue) |
| FR-26 | [TC-QUEUE](backend/event-bus/inference-queue/README.md#tc-queue) |
| FR-27 | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| FR-28 | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev), [TC-FK](data/erd-integrity/README.md#tc-fk), [TC-HITL](ai-ml/mask-revision-hitl/README.md#tc-hitl) |
| FR-29 | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev), [TC-GOLD](backend/workers/volumetry/README.md#tc-gold), [TC-HITL](ai-ml/mask-revision-hitl/README.md#tc-hitl) |
| FR-30 | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev) |
| FR-31 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-32 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-33 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-34 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign), [TC-HITL](ai-ml/mask-revision-hitl/README.md#tc-hitl) |
| FR-35 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign), [TC-FK](data/erd-integrity/README.md#tc-fk), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| FR-36 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-37 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-38 | [TC-SIGN](backend/api-gateway/sign-offs/README.md#tc-sign) |
| FR-39 | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| FR-40 | [TC-NOTE](frontend/spa/components/README.md#tc-note), [TC-VOICE](frontend/spa/voice-dictation/README.md#tc-voice) |
| FR-41 | [TC-LIST](backend/api-gateway/studies/README.md#tc-list) |
| FR-42 | [TC-VIEW](frontend/spa/viewer-cornerstone/README.md#tc-view) |
| FR-43 | [TC-REV](backend/api-gateway/mask-revisions/README.md#tc-rev) |
| FR-44 | [TC-RESULT](backend/api-gateway/treatment-plans/README.md#tc-result) |
| FR-45 | [TC-RESULT](backend/api-gateway/treatment-plans/README.md#tc-result) |
| FR-46 | [TC-RESULT](backend/api-gateway/treatment-plans/README.md#tc-result), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| FR-47 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export) |
| FR-48 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export) |
| FR-49 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export) |
| FR-50 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export) |
| FR-51 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export) |
| FR-52 | [TC-EXPORT](backend/workers/pdf-signing/README.md#tc-export), [TC-CHAIN](integration/end-to-end/README.md#tc-chain) |
| FR-53 | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| FR-54 | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| FR-55 | [TC-PLAN](backend/api-gateway/treatment-plans/README.md#tc-plan) |
| FR-56 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| FR-57 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| FR-58 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| FR-59 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room) |
| FR-60 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room), [TC-REJOIN](frontend/spa/websocket-client/README.md#tc-rejoin) |
| FR-61 | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| FR-62 | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| FR-63 | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| FR-64 | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| FR-65 | [TC-INVITE](backend/api-gateway/consultations/README.md#tc-invite) |
| FR-66 | [TC-ROOM](backend/api-gateway/consultations/README.md#tc-room), [TC-EVENT](backend/event-bus/websocket-realtime/README.md#tc-event), [TC-REJOIN](frontend/spa/websocket-client/README.md#tc-rejoin) |
| FR-67 | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close), [TC-EVENT](backend/event-bus/websocket-realtime/README.md#tc-event) |
| FR-68 | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close) |
| FR-69 | [TC-CLOSE](backend/api-gateway/consultations/README.md#tc-close) |
| FR-70 | [TC-ROSTER](backend/api-gateway/governance/README.md#tc-roster) |
| FR-71 | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| FR-72 | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| FR-73 | [TC-OFF](backend/api-gateway/operations/README.md#tc-off) |
| FR-74 | [TC-OFF](backend/api-gateway/operations/README.md#tc-off), [TC-BREAK](backend/event-bus/circuit-breaker/README.md#tc-break) |
| FR-75 | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| FR-76 | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model), [TC-GATE](security/dual-gate/README.md#tc-gate) |
| FR-77 | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| FR-78 | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops) |
| FR-79 | [TC-RESTORE](data/postgresql/README.md#tc-restore) |
| FR-80 | [TC-MAINT](backend/api-gateway/rbac/README.md#tc-maint) |
| FR-81 | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| FR-82 | [TC-ROSTER](backend/api-gateway/governance/README.md#tc-roster) |
| FR-83 | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops) |
| FR-84 | [TC-MODEL](backend/api-gateway/model-versions/README.md#tc-model) |
| FR-85 | [TC-GOV](backend/api-gateway/governance/README.md#tc-gov) |
| FR-86 | [TC-MOVE](backend/api-gateway/governance/README.md#tc-move) |
| FR-87 | [TC-MOVE](backend/api-gateway/governance/README.md#tc-move) |
| FR-88 | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops), [TC-QC](integration/quarantine/README.md#tc-qc) |
| FR-89 | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| FR-90 | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| FR-91 | [TC-NOTE](frontend/spa/components/README.md#tc-note), [TC-VOICE](frontend/spa/voice-dictation/README.md#tc-voice) |
| FR-92 | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| FR-93 | [TC-NOTE](frontend/spa/components/README.md#tc-note) |
| FR-94 | [TC-OPS](backend/api-gateway/operations/README.md#tc-ops) |
| NFR-01 | [TC-QC](integration/quarantine/README.md#tc-qc) |
| NFR-02 | [TC-MAINT](backend/api-gateway/rbac/README.md#tc-maint) |
| NFR-03 | [TC-MAINT](backend/api-gateway/rbac/README.md#tc-maint) |
| NFR-04 | [TC-RESTORE](data/postgresql/README.md#tc-restore) |
| NFR-05 | [TC-SLA](performance/sla-180s/README.md#tc-sla) |
| NFR-06 | [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| NFR-07 | [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| NFR-08 | [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| NFR-09 | [TC-SLA](performance/sla-180s/README.md#tc-sla), [TC-TIMING](performance/api-latency/README.md#tc-timing) |
| NFR-10 | [TC-UX](performance/core-web-vitals/README.md#tc-ux) |
| NFR-11 | [TC-UX](performance/core-web-vitals/README.md#tc-ux) |
| NFR-12 | [TC-UX](performance/core-web-vitals/README.md#tc-ux) |
