# Integration Contract: crm-microservice

## purpose

crm-microservice owns CRM master data and provides read-only account/opportunity signals to Marketing.

## capability decisions

- PostgreSQL: required.
- Auth: required.
- Logging: required.
- Monitoring: required.
- Redis, notifications, AI, payments, catalog, orders, warehouse, invoices, object storage and RabbitMQ: not applicable in v1.

## data ownership

CRM owns accounts, companies, opportunities, owners, health, onboarding and lifecycle fields. Auth owns registered identity/contact/consent. Leads owns lead identity/contact/consent. Marketing owns campaigns and decisions.

## authentication and authorization

Human operator and machine API calls use canonical Auth validation. Production writes require CRM-admin/service role authorization.

## synchronous dependencies

- PostgreSQL for persistence.
- Auth for operator and service identity validation.
- Logging for structured audit evidence.
- Monitoring for health probes.

## asynchronous dependencies

No asynchronous domain-event dependency is required in v1.

## degraded operation

PostgreSQL outages fail readiness and protected operations. Auth outages reject protected operations. Logging outage must not expose credentials and must leave local operational failure evidence.

## validation

Validate CRUD, signal freshness, stale/malformed responses, Auth denial and readiness behavior with build/tests and Kubernetes smoke.
