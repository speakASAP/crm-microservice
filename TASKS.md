# Tasks: crm-microservice

## Active

- CRM signal scope and pagination remediation is validated in branch copilot/crm-signal-scope-pagination (commit 22c7af8); production has not received the fix.

## Ready next

- After the live database migration gate is resolved, integrate the signal fix and verify the actual rollout. Independently validate non-empty Marketing interoperability and full PostgreSQL CRUD.

## Blocked

- [MISSING: owner confirmation for live database migration apply] CRM runs schema-creation SQL on startup; no production deployment of the fix has been initiated.

## Completed

- 2026-12-25 repository and ecosystem identity scaffolded.
- 2026-12-25 runtime, PostgreSQL integration, Auth roles and Marketing signal pair deployed.

## Handoff

Owner approval is required before production data, public exposure or real integration activation.

### 2026-12-26 CRM signal scope and pagination
- Branch copilot/crm-signal-scope-pagination, commit 22c7af8, is pushed and tested against isolated PostgreSQL. Existing production readiness claims are not sufficient evidence for scoped non-empty integration.
