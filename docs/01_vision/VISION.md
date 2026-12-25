# Vision: crm-microservice

> Protected intent baseline. Human approval is required before scope changes.

```yaml
id: VISION-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - ../00_constitution/CONSTITUTION.md
downstream:
  - ../../BUSINESS.md
  - ../17_governance/PROJECT_INVARIANTS.md
```

## one-sentence vision

CRM-microservice provides one authoritative B2B account and opportunity lifecycle source while preserving Auth, Leads, Marketing and Notifications ownership boundaries.

## problem statement

B2B account and opportunity state has no dedicated ecosystem owner. CRM data must be separated from campaign orchestration and contact/consent truth.

## target users

- Sales operators
- Account owners
- Customer-success operators
- Marketing segmentation consumers

## core user need

Operators need durable account/opportunity state and a stable read-only lifecycle contract for approved downstream use.

## key outcomes

- Account and company master records.
- Opportunity and pipeline records.
- Owner, health and onboarding lifecycle state.
- Read-only Marketing signal output with freshness guards.

## non-goals

- Direct message sending.
- Consent or unsubscribe ownership.
- Lead/registered-user contact master data.
- Pricing, cart or checkout ownership.

## success criteria

- PostgreSQL CRUD survives restarts.
- Signal validation rejects malformed/stale data.
- Auth and audit protect all operations.
- Marketing consumes refs only.

## approval

Status: approved
Approved by: project owner
Approval evidence: owner-confirmation: crm-microservice-creation
