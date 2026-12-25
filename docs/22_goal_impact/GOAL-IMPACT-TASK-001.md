# Goal Impact: CRM Microservice Bootstrap

```yaml
id: GOAL-IMPACT-TASK-001
primary_goal: "BG-01"
secondary_goals:
  - "BG-02"
  - "BG-03"
  - "BG-04"
status: validated
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - ../11_tasks/TASK-001-bootstrap-service.md
downstream:
  - ../21_execution_plans/EP-TASK-001-bootstrap-service.md
```

## goal

Advances BG-01 (account and company master records), BG-02 (opportunities), BG-03 (read-only Marketing signals), and BG-04 (freshness/audit/source boundaries).

## contribution

The bootstrap establishes an ecosystem-integrated CRM repository and makes account/opportunity ownership explicit instead of leaving CRM state in Marketing.

## success metric

Account, company and opportunity records persist across restarts; signal reads expose only relationship refs and stale/malformed data is rejected before Marketing recipient resolution.

## invariant compatibility

Fully compatible with CRM-INV-001 through CRM-INV-005.

## upstream and downstream links

- Upstream task: `../11_tasks/TASK-001-bootstrap-service.md`
- Downstream execution plan: `../21_execution_plans/EP-TASK-001-bootstrap-service.md`

## validation method

Planning and deployment validators pass, build/tests pass, and Kubernetes health/readiness evidence proves the owning service is reachable and durable.
