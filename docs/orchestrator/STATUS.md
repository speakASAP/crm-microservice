
## 2026-12-25 CRM runtime and Marketing signal activation

- Commit `6968017` deployed as `localhost:5000/crm-microservice:6968017`.
- Pod `crm-microservice-5db7dd4467-vp677` is Running/ready with PostgreSQL up.
- ExternalSecret `crm-microservice-secret` is Ready=True and synced.
- Auth roles `internal:crm-microservice:operator` and `internal:crm-microservice:signal-read` exist.
- Pair credential `svc-marketing-microservice--crm-microservice@internal.alfares.cz` calls the protected signal endpoint successfully with HTTP 200.
- No real campaign or recipient execution was performed.

## 2026-12-25 CRM runtime and Marketing signal activation

- Commit `6968017` deployed as `localhost:5000/crm-microservice:6968017`.
- Pod `crm-microservice-5db7dd4467-vp677` is Running/ready with PostgreSQL up.
- ExternalSecret `crm-microservice-secret` is Ready=True and synced.
- Auth roles `internal:crm-microservice:operator` and `internal:crm-microservice:signal-read` exist.
- Pair credential `svc-marketing-microservice--crm-microservice@internal.alfares.cz` calls the protected signal endpoint successfully with HTTP 200.
- No real campaign or recipient execution was performed.

## 2026-12-25 CRM complete CRUD implementation

- Added collection and item CRUD routes for companies, accounts and opportunities.
- Added PATCH and DELETE behavior with 404/409 safety and operator Auth role enforcement.
- Added account/opportunity collection pagination envelopes.
- Validation: build passed; 7/7 node:test cases passed.
