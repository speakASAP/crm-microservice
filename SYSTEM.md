# System: crm-microservice

```yaml
id: SYSTEM-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - BUSINESS.md
  - docs/01_vision/VISION.md
downstream:
  - docs/06_architecture/INTEGRATION_CONTRACT.md
  - docs/11_tasks/TASK-001-bootstrap-service.md
```

## Purpose

crm-microservice owns CRM master data and exposes a fail-closed, read-only signal view for Marketing segmentation.

## Responsibilities

- Account and company CRUD.
- Opportunity and pipeline stage CRUD.
- Account owners, health, onboarding and renewal lifecycle fields.
- Stable source IDs and source-update timestamps.
- Read-only Marketing account/opportunity signal endpoint.
- Audit evidence for CRM changes and signal reads.

## Non-responsibilities

- Auth identity and registered-user contact/consent truth.
- Leads contact and consent truth.
- Marketing campaign, journey, run, consent or delivery state.
- Notification provider execution.
- Pricing, cart, checkout and order/payment truth.

## Inputs

- Authenticated operator CRUD requests.
- Authenticated machine read requests from Marketing.
- PostgreSQL persistence and ecosystem health inputs.

## Outputs

- Account, company and opportunity records.
- Cursor-paginated CRM signal envelopes.
- Stable validation and source-failure responses.
- Structured audit and operational logs.

## Dependencies

- PostgreSQL for CRM master data.
- Auth for operator and service identity validation.
- Logging for structured operational and audit logs.
- Monitoring for health probes.
- Docs-RAG for repository documentation ingestion.

## Validation criteria

- Build passes.
- CRM CRUD and signal contract tests pass.
- Health and readiness pass.
- Marketing receives no consent state or raw contact PII.

## upstream traceability

- BUSINESS.md BG-01 through BG-04.
- docs/01_vision/VISION.md CRM ownership vision.

## downstream artifacts

- docs/06_architecture/INTEGRATION_CONTRACT.md
- docs/11_tasks/TASK-001-bootstrap-service.md
- docs/21_execution_plans/EP-TASK-001-bootstrap-service.md
- docs/12_validation/VAL-TASK-001-bootstrap-service.md

## open questions

- Public CRM UI domain is not approved.
- Initial operator role names must be confirmed by the Auth owner.
- Production PostgreSQL database/schema and backup schedule require platform provisioning.
