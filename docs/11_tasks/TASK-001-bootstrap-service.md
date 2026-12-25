# Task: CRM Microservice Bootstrap

```yaml
id: TASK-001-bootstrap-service
status: validated
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - ../00_constitution/CONSTITUTION.md
  - ../01_vision/VISION.md
downstream:
  - ../21_execution_plans/EP-TASK-001-bootstrap-service.md
  - ../22_goal_impact/GOAL-IMPACT-TASK-001.md
  - ../12_validation/VAL-TASK-001-bootstrap-service.md
```

## objective

Create an ecosystem-integrated CRM service with PostgreSQL master data, Auth-protected CRUD, read-only Marketing signals and health/monitoring evidence.

## upstream links

- ../00_constitution/CONSTITUTION.md
- ../01_vision/VISION.md
- ../../BUSINESS.md
- ../../SYSTEM.md

## goal impact

Advances BG-01, BG-02, BG-03 and BG-04.

## project invariant impact

Protects CRM-INV-001 through CRM-INV-005.

## sensitive-data classification

CRM stores operator and CRM relationship metadata. Contact PII and consent truth remain outside this service.

## contract and schema impact

Adds account, company, opportunity and read-only signal contracts with PostgreSQL migrations.

## replay and determinism impact

No replay or RabbitMQ dependency exists in v1. CRUD operations use stable source IDs and idempotency where write APIs require it.

## scope

- Repository and IPS bootstrap.
- PostgreSQL CRM persistence.
- Account, company and opportunity CRUD.
- Read-only `/marketing/account-signals` endpoint.
- Auth, logging and monitoring integration.

## non-goals

- Marketing execution or Notifications delivery.
- Public landing or external commercialization.
- Contact/consent master data.

## acceptance criteria

- Planning and deployment validators pass.
- Build and tests pass.
- Health and readiness pass.
- CRM signal contract is read-only and fail-closed.

## required context

BUSINESS.md, SYSTEM.md, Marketing CRM contract, Auth service identity standard and ecosystem deployment standard.

## validation task

Run build/tests, planning/deployment validators and Kubernetes health smoke.

## required gates

- Planning validation passes.
- Deployment validation passes before rollout.
- Owner approval is required for production writes/public exposure.

## parallel workstream context

Bootstrap is complete; runtime implementation proceeds after planning validation, with shared write ownership disjoint from Marketing, Auth and Leads.

## validation matrix

| Scope | Command | Failure impact |
| --- | --- | --- |
| Application | npm ci && npm run build && npm test | Implementation regression |
| Integration | targeted Auth/PostgreSQL/signal tests | Broken required integration |
| Deployment | shared deploy preflight and rollout checks | Unsafe deployment |
