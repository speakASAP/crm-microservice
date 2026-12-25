# Roadmap: crm-microservice

```yaml
id: ROADMAP-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
valid_until: 2027-03-25
completeness_level: validated
upstream:
  - ../../BUSINESS.md
  - ../01_vision/VISION.md
downstream:
  - ../11_tasks/
```

## purpose

Preserve the CRM master-data and signal-source expansion path.

## current state

Planning bootstrap complete; runtime implementation not yet deployed.

## phases

- Phase 1: account/company/opportunity persistence and CRUD.
- Phase 2: Auth, logging, monitoring and Marketing signal API.
- Phase 3: operator UI and production rollout.

## out of scope

Marketing delivery, notification providers, contact/consent truth and external commercialization remain outside CRM.

## dependencies

- PostgreSQL
- Auth
- Logging
- Monitoring
- Marketing read-only consumer contract

## traceability

- BUSINESS.md
- SYSTEM.md
- Marketing CRM contract

## review cadence

Re-review before public exposure, production data activation or a material schema ownership change.

## approval

Status: approved
Approved by: project owner
Approval evidence: owner-confirmation: crm-microservice-creation
