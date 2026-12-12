# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary user:** the radiologist on shift (diagnostic imaging). Their job is the reading that creates the product's value: open the assigned worklist, read the case, adjust image display, inspect and edit the model-generated lesion mask, review and finalize the pre-populated clinical note, and sign off the report. The radiologist also joins multi-doctor consultation and is the one who finalizes the consensus.

**Stroke physician** (supporting): sees a case only after the radiologist has signed it off. Records the clinical assessment and treatment plan, sends feedback back to the radiologist, and may join consultation. Cannot edit a mask or sign a report.

**Head of Department** (supporting): runs the clinical operations view. Monitors the department dashboard, reassigns cases, and configures assignment policy. Does not sign an individual case.

**IT administrator** (supporting): runs the technical operations view. Monitors infrastructure and AI service performance, syncs accounts from HRM, and manages AI model versions. Has no clinical authority.

PACS and HRM are external systems the product is designed to meet. They are not users of the workspaces.

## Product Purpose

UDA-StrokeSeg is a human-in-the-loop clinical decision-support prototype: an assistive radiologist reading workstation for acute ischemic stroke lesion segmentation on multi-center MRI. It exists so a radiologist can review a domain-adapted draft, correct it, and release a signed result that a stroke physician can then use.

The prototype uses PostgreSQL for its role-based workflows. Demo instances can seed a separate database with synthetic accounts and studies.

## Positioning

The distinct mechanism is unsupervised domain adaptation for multi-center MRI. A segmentation model trained at one scanner or site can draft a lesion mask and measurements for a study acquired at another, where scanner vendor, field strength, and slice thickness would otherwise break a single-center model. The draft includes a suggested AI diagnosis. That suggestion stays assistive: the radiologist accepts, adjusts, or rejects it, and only their sign-off releases the case.

A neighboring viewer could show MRI. It could not truthfully claim this combination: a cross-site adapted draft, a suggested diagnosis that is not the signed result, and a sign-off gate that is the only way the case reaches the treating physician.

## Operating Context

The scene is acute ischemic stroke MRI, sequences DWI, ADC, and FLAIR, moving from intake to a signed report.

Specified path: a hospital PACS pushes the study in; intake checks it; inference drafts a mask, measurements, and a suggested diagnosis; the assigned radiologist reads and signs; the stroke physician reads only the signed result; disputed or complex cases can go to consultation, which the radiologist can close with a consensus. The Head of Department assigns and reassigns work. IT keeps the service and the model catalog running.

The demo adapter stands in for that hospital edge today: synthetic users (password only in demo mode), an in-memory or seeded API, and no live PACS or HRM. That adapter is meant to be replaced by DICOMweb/PACS, hospital SSO/HRM, and a live inference queue without redesigning the reading workflow or the data model.

Consultation can include a video room. Backup and restore of the system of record stay outside the web UI (command line / bastion), as specified.

## Capabilities and Constraints

Confirmed workflow:

- Radiologist: assigned worklist, case reading, display adjustment, mask review and edit, structured system-suggestion review, editable draft conclusion, report sign-off, consultation, consensus finalize. Imaging findings stay in the collapsible suggestion panel with citations beside each point of view; the draft conclusion opens prefilled and editable in that same panel. Typing or dictation marks it Editing, sign-off verifies and locks it, and dictation can append to or replace the draft. There is no separate Clinical Note block.
- Report quality is evaluated implicitly at sign-off: the initial draft is retained with the final note and classified as ACCEPTED, REFINED, or OVERRIDDEN; the original and final masks are retained with 3D Dice similarity and signed volume delta when mask data is available. The Reading Station does not ask for a manual system rating.
- Stroke physician: signed-off results only, clinical assessment and treatment plan, feedback to the radiologist, consultation.
- Head of Department: operations dashboard, case reassignment, assignment policy, clinical half of model release, authority to suspend the AI service.
- IT administrator: service and pipeline monitoring, HRM account sync, model-version catalog, technical half of model release, authority to suspend the AI service.

Case rule: a study moves Received → Processing → Awaiting review → Signed off, or Failed (validation or processing). It cannot skip from processing to signed off.

Binding constraints:

- Decision support only. The product still presents a suggested AI diagnosis with the draft mask and measurements. That suggestion is not an autonomous diagnosis, does not decide reperfusion eligibility, and does not claim a perfusion penumbra. An empty mask is model output, not proof of no stroke.
- Sign-off is final. A signed-off case is not reopened, edited, or signed again; a correction is a new study from intake. Any export before sign-off stays watermarked DRAFT.
- Dual gate. A model version goes live only when both the Head of Department (clinical) and IT (technical) approve. Either role can suspend the AI service.
- Inference has a 180-second limit. If it misses that, the case fails closed and goes to manual reading.
- Separation of duties stays strict, as in Users.
- The product UI is English. The written specification may stay bilingual.

Implementation state: many modules under `apps/web/src/features/` and `apps/web/src/components/` are still scaffolds. The running client is concentrated in `apps/web/src/App.tsx`. Specified capabilities above are the product, including where the screen is not built yet.

Not claimed, and not to be invented: a connected hospital, regulatory clearance, patient outcomes, or a named clearance regime. Traceability means the specification's record: who signed, which model version, which mask version, and an audit trail. No clearance standard was chosen.

## Brand Commitments

The product name is **UDA-StrokeSeg**. The interface language is English. No logo or voice guide was made binding.

The workstation uses a single dark scheme with opaque slate surfaces, quiet dividers and a black MRI well. Teal identifies active clinical controls and the segmentation overlay. The interface and its design tokens are documented in `DESIGN.md`.

## Evidence on Hand

- System specification: `notes/uda_strokeseg_system_context_specification.md`
- Use cases: `notes/use_case_uda_strokeseg.md`
- Repository blueprint: `notes/repo_structure.md`
- Demo role map and synthetic accounts: `README.md` (demo mode only)

Absent, and must not be fabricated: live hospital or PACS evidence, HRM directory data, outcome studies, testimonials, regulatory filings, and clearance marks.

## Product Principles

1. The radiologist's path from assigned case to signed report is the product. Other roles consume or govern that result and do not take the signature.
2. The AI suggests a diagnosis, a mask, and measurements. The radiologist decides what is released.
3. Safety rules are behavior: no skip to signed-off, signed cases stay immutable, unsigned exports stay draft, an empty mask is not a negative study, inference fails closed at 180 seconds, models need both gates, and duties stay separated.
4. The demo adapter is replaceable. A real PACS, hospital sign-in, HRM sync, and live inference queue must be able to attach without redesigning the reading workflow or the data model.
5. Show only what the specification and the running demo can support. Synthetic activity is not hospital evidence.
