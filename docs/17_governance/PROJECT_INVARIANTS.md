# Project Invariants: crm-microservice

```yaml
id: PROJECT-INVARIANTS-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - BUSINESS.md
  - SYSTEM.md
  - docs/01_vision/VISION.md
downstream:
  - docs/12_validation/VAL-TASK-001-bootstrap-service.md
```

## purpose

These invariants protect CRM source ownership and signal safety.

## applicability

They apply to CRM CRUD, signal reads, persistence and deployment readiness.

## invariants

- CRM-INV-001: CRM owns account, company, opportunity and lifecycle master data.
- CRM-INV-002: CRM stores relationship refs, not raw Auth/Leads contact truth.
- CRM-INV-003: CRM must not infer consent or execute notifications.
- CRM-INV-004: Signal envelopes require schema and source freshness validation.
- CRM-INV-005: Service and operator access uses canonical Auth identity and RBAC.

## exceptions

Exceptions require explicit project-owner approval and a documented validation record.

## review cadence

Review invariants at public exposure, new data ownership, schema migration or cross-service delivery changes.
