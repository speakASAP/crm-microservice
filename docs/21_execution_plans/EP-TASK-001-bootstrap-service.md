# Execution Plan: CRM Microservice Bootstrap

```yaml
id: EP-TASK-001-bootstrap-service
status: validated
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - ../11_tasks/TASK-001-bootstrap-service.md
  - ../22_goal_impact/GOAL-IMPACT-TASK-001.md
downstream:
  - ../12_validation/VAL-TASK-001-bootstrap-service.md
parallelization_strategy: single_agent
```

## upstream traceability

This plan implements `../11_tasks/TASK-001-bootstrap-service.md`, which advances `../22_goal_impact/GOAL-IMPACT-TASK-001.md`.

## scope

Implement runtime, PostgreSQL persistence, Auth-protected CRUD, read-only Marketing signal API and observability.

## non-goals

No Marketing delivery, notification sending, public landing or external production data.

## project invariants

CRM-INV-001 through CRM-INV-005.

## sensitive-data handling

No secrets or contact PII in Git or logs. Vault/ESO owns credentials; CRM signal contactRefs are relationship refs only.

## contract validation plan

Validate account/company/opportunity and Marketing signal contracts with stable errors and source freshness checks.

## replay and determinism plan

No replay or event broker behavior in v1. CRUD and signal reads must be deterministic and stable across retries.

## files to inspect

- BUSINESS.md
- SYSTEM.md
- README.md
- ips-adoption.json
- Marketing CRM signal contract
- Auth service identity standard
- deployment templates

## files to create

- Prisma schema/migrations or equivalent persistence migrations
- CRM route/controllers/services
- Tests and OpenAPI contract
- Runtime health/readiness endpoints

## files to modify

- package manifests
- .env.example
- K8s manifests
- catalog/connection identity docs
- monitoring registration

## files that must not be modified

- Marketing source delivery logic
- Auth/Leads contact truth
- Notifications provider implementation

## implementation steps

1. Pass planning validation.
2. Implement database schema and repositories.
3. Implement Auth-protected CRUD.
4. Implement read-only Marketing signal endpoint.
5. Add tests and observability.
6. Deploy and verify only after owner-approved infrastructure is ready.

## parallel execution

Single-owner sequential implementation to preserve shared schema and deployment ownership.

## blockers

- None for repository/bootstrap implementation.
- Production PostgreSQL, Auth role and Vault identity must be provisioned before deployment.

## test plan

- npm ci
- npm run build
- npm test
- focused CRUD/signal/Auth tests

## validation plan

Run planning/deployment validators, build/test suite and Kubernetes health smoke.

## gate commands

- python3 ../intent-preservation-system/scripts/validate_adoption_profile.py --root . --phase planning
- npm run build
- npm test

## documentation updates

Update TASKS.md, STATE.json and docs/orchestrator/STATUS.md after implementation sessions.

## rollback plan

Stop rollout and restore prior image/manifests; no production data rollback unless migration evidence authorizes it.

## handoff

The integration owner owns shared registry, Auth and K8s wiring after runtime implementation.

## completion checklist

- Planning validator passes.
- Build/tests pass.
- Deployment/health evidence passes.
- No direct delivery or contact ownership introduced.
