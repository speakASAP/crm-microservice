# Business: crm-microservice

> Protected business baseline. Human approval is required before changes to approved scope.

```yaml
id: BUSINESS-crm-microservice
status: approved
owner: project owner
created: 2026-12-25
last_updated: 2026-12-25
completeness_level: validated
upstream:
  - docs/01_vision/VISION.md
  - docs/00_constitution/CONSTITUTION.md
downstream:
  - SYSTEM.md
  - docs/08_roadmap/ROADMAP.md
```

## Problem

Alfares needs a CRM/application source of truth for companies, accounts, opportunities, funnel stages, account owners, health, onboarding and customer-success lifecycle state. Marketing must not become the editable CRM master database.

## Users and stakeholders

- CRM operators and account owners manage accounts, opportunities and lifecycle state.
- Marketing reads CRM lifecycle signals to build approved, consent-safe campaigns.
- Leads owns non-registered lead contact and consent truth.
- Auth owns registered identity and consent truth.
- B2B sales and customer-success teams own account and opportunity workflow.

## Value

CRM creates one owned model for B2B accounts and opportunities while preserving external ownership boundaries for identity, consent and campaign execution.

## Goals

- BG-01: Provide authoritative account and company master records.
- BG-02: Provide opportunity and pipeline records with stable source IDs.
- BG-03: Provide a read-only Marketing signal contract for segmentation.
- BG-04: Preserve audit, freshness and source-owner boundaries.

## Scope boundaries

In scope: account/company CRUD, opportunity CRUD, owners, health, onboarding, renewal and related lifecycle fields, and a read-only Marketing signal endpoint.

Out of scope: Marketing campaign execution, notification delivery, contact truth, consent enforcement, pricing, carts, checkout, order/payment ownership and public campaign landing content.

## Success criteria

- Accounts, companies and opportunities survive PostgreSQL restarts.
- CRM writes and read-only Marketing signals are authenticated and audited.
- Stale or malformed source data fails safely.
- Marketing never receives consent state or raw contact PII from CRM.

## Constraints and risks

- CRM must not become Marketing or notification execution engine.
- CRM must not own Auth/Leads contact or consent truth.
- Production data requires owner approval, least-privilege identities and migration evidence.

| Risk | Severity | Mitigation |
| --- | --- | --- |
| CRM becomes a second contact store | High | Store relationship refs only; resolve contacts through Auth/Leads |
| Stale lifecycle data drives campaigns | High | SourceUpdatedAt freshness guard and fail-closed signal validation |
| Unauthorized CRM writes | High | Canonical Auth RBAC and service identity |

## Approval

Status: approved
Approved by: project owner
Approval evidence: owner-confirmation: crm-microservice-creation

## target users and stakeholders

B2B account owners, sales operators, customer-success operators, Marketing operators and ecosystem service owners.

## target market

Alfares internal business services and approved tenants that require an owned account/opportunity lifecycle source separate from marketing and lead identity.

## commercial opportunity

CRM is an internal B2B operating plane. Commercialization remains deferred until ownership, authentication and operational evidence are approved.

## value proposition

CRM provides a stable account/opportunity truth source for sales and customer-success workflows while allowing Marketing to consume only approved lifecycle signals.

## differentiators

- Explicit source-of-truth boundaries with Auth, Leads and Marketing.
- Read-only Marketing signal contract with freshness and schema guards.
- PostgreSQL persistence and audit evidence.

## delivery models

Initial delivery is a Kubernetes internal API and operator UI, followed by ecosystem service integration.

## success metrics

- 100% of account/opportunity writes attributed to an authenticated actor.
- 100% stale or malformed signal reads rejected before recipient resolution.
- Zero raw contact PII or consent truth returned by CRM signals.

## non-goals

- Marketing delivery execution.
- Auth/Leads contact ownership.
- Payment, catalog or order truth.

## business constraints

- Production writes require owner approval.
- Marketing delivery remains approval-gated and delegated to Notifications.
- CRM contact relationships are refs only.

## risks and mitigations

| Risk | Severity | Mitigation |
| --- | --- | --- |
| Identity duplication | High | CRM stores relationship refs, not Auth/Leads contact master data |
| Lifecycle widening | Medium | Explicit enum and schema validation |
| Unauthorized CRUD | High | Auth RBAC and audit evidence |
