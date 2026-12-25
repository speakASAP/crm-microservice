# Project Constitution: crm-microservice

> Protected document. Human approval is required. Agents may draft only from approved source material.

```yaml
id: CONSTITUTION-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream: []
downstream:
  - ../01_vision/VISION.md
  - ../17_governance/PROJECT_INVARIANTS.md
```

## purpose

This constitution protects CRM as a master-data service for accounts, companies and opportunities, without duplicating identity, consent or delivery ownership.

## constitutional principles

### intent preservation
Every implementation artifact must trace to the approved CRM ownership boundary.

### human-controlled change
Production writes, public exposure and schema expansion require owner approval.

### scope boundaries
CRM owns CRM master data. It does not own Auth/Leads contact truth, Marketing campaign state or provider delivery.

### data and security
- Secrets and credentials remain in Vault/ESO.
- CRM signals expose relationship refs only.
- Stale or malformed source data fails closed.

### validation
No task is complete without build, test and deployment evidence against acceptance criteria.

## amendment process

Propose, review, obtain owner approval, update affected artifacts and rerun validation.

## approval

Status: approved
Approved by: project owner
Approval evidence: owner-confirmation: crm-microservice-creation
