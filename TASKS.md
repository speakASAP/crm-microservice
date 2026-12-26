# Tasks: crm-microservice

## Active

- Owner approved the CRM startup schema SQL and deployment on 2026-12-26; integrate the signal fix and verify the rollout.

## Ready next

- Deploy the validated CRM signal fix and verify image identity, readiness and the authenticated Marketing pair without creating production records or executing campaigns.

## Blocked

- Real campaigns, production test data and public CRM exposure require their separate owner approvals.

## Completed

- 2026-12-25 repository and ecosystem identity scaffolded.
- 2026-12-25 runtime, PostgreSQL integration, Auth roles and Marketing signal pair deployed.

## Handoff

Owner approval is required before production data, public exposure or real integration activation.

### 2026-12-26 Synthetic CRM integration validation
- Branch copilot/crm-signal-scope-pagination at f94f680 passes 10 tests with isolated PostgreSQL, fixture Auth and the real Marketing source consumer. A separate disposable-PostgreSQL HTTP CRUD smoke check passed; no production data was used.

### 2026-12-26 CRM signal scope and pagination
- Branch copilot/crm-signal-scope-pagination, commit 22c7af8, is pushed and tested against isolated PostgreSQL. Existing production readiness claims are not sufficient evidence for scoped non-empty integration.
