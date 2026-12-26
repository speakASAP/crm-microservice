# Tasks: crm-microservice

## Active

- CRM signal scope and pagination remediation and synthetic interoperability validation are in branch copilot/crm-signal-scope-pagination (head f94f680); production has not received the fix.

## Ready next

- After the live database migration gate is resolved, integrate the signal fix and verify the actual rollout and live pair readiness. Synthetic Marketing interoperability and PostgreSQL CRUD checks have passed; they do not prove production behavior.

## Blocked

- [MISSING: owner confirmation for live database migration apply] CRM runs schema-creation SQL on startup; no production deployment of the fix has been initiated.

## Completed

- 2026-12-25 repository and ecosystem identity scaffolded.
- 2026-12-25 runtime, PostgreSQL integration, Auth roles and Marketing signal pair deployed.

## Handoff

Owner approval is required before production data, public exposure or real integration activation.

### 2026-12-26 Synthetic CRM integration validation
- Branch copilot/crm-signal-scope-pagination at f94f680 passes 10 tests with isolated PostgreSQL, fixture Auth and the real Marketing source consumer. A separate disposable-PostgreSQL HTTP CRUD smoke check passed; no production data was used.

### 2026-12-26 CRM signal scope and pagination
- Branch copilot/crm-signal-scope-pagination, commit 22c7af8, is pushed and tested against isolated PostgreSQL. Existing production readiness claims are not sufficient evidence for scoped non-empty integration.
