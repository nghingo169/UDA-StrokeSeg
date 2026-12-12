---
name: diagram-design
description: Audit, refactor, and design technical diagrams (class, sequence, ERD, C4, system architecture) in Mermaid or Draw.io. Use when reviewing existing diagrams, fixing syntax/layout issues, or syncing diagrams with actual repository code and schemas.
---

# Diagram Design & Audit Skill

## 1. Workflow (Read -> Audit -> Refactor -> Verify)
1. **Read & Ground**:
   - Read all existing diagram files (`.mmd`, `.md`, `.drawio`, `.puml`).
   - Inspect the ground-truth codebase (routes, services, DB migrations/ERD, state machines) before proposing changes. Never invent components, events, or attributes not backed by code unless explicitly marked `[Planned]`.
2. **Audit Checklist**:
   - **Code-to-Diagram Drift**: Flag mismatches in entity/table names, API endpoints, event payloads, cardinalities, or unimplemented stubs shown as active.
   - **Notation & Syntax Validity**: Check Mermaid syntax (`sequenceDiagram`, `classDiagram`, `erDiagram`, `architecture-beta`), unbalanced `activate`/`deactivate`, invalid arrow types, or broken IDs.
   - **Visual & Structural Clarity**: Flag spaghetti crossings, overcrowded nodes (>12-15 per view), mixed abstraction levels (e.g., UI buttons mixed with DB columns), and vague labels (`handleData`, `process`).
   - **Completeness of Flows**: Verify error/timeout/fallback branches, auth boundaries, and persistence steps.
3. **Refactor & Output**:
   - Output a concise **Audit Report** (Critical Drift / Syntax Errors / Layout & Clarity Improvements).
   - Provide the refactored diagram with clean grouping, orthogonal/clear flow direction (`TB` or `LR`), consistent naming matching code symbols, and concise labels.
4. **Verify**:
   - If `mmdc` (Mermaid CLI) is available, validate syntax before finishing.

## 2. Anti-Patterns to Eliminate ("Diagram Slop")
- Mixing C4 Context/Container level with low-level Class/SQL details in one diagram.
- Unbalanced lifelines or missing return arrows in sequence diagrams.
- Generic node labels instead of exact service/table/event names from the repo.
- Crossing edges caused by poor participant ordering (reorder participants by call order).