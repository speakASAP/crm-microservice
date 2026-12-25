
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

## 2026-12-25 CRM CRUD rollout

- Commit `1a9329f` deployed as `localhost:5000/crm-microservice:1a9329f`.
- Pod `crm-microservice-6c464ffcfc-29rb5` started at `2026-12-25T21:15:56Z` and is Running/ready.
- `/health` returned `{"status":"ok","service":"crm-microservice"}`.
- `/readyz` returned `{"status":"ready","checks":{"postgresql":"up"}}`.
- The Marketing pair returned HTTP 200 from `/marketing/account-signals`.
- Collection and item CRUD implementation is covered by 7/7 node:test cases.

## 2026-12-25 CRM structured logging wiring

- Added redacted structured stdout and forwarding to `logging-microservice` `/api/logs`.
- Added `LOGGING_SERVICE_URL`, `LOGGING_SERVICE_PATH` and Vault-backed `LOGGING_SERVICE_TOKEN` wiring.
- Validation: build passed; 7/7 node:test cases passed.

## 2026-12-25 CRM observability wiring

- Added redacted structured stdout logging and centralized forwarding to `logging-microservice` `/api/logs`.
- The CRM→Logging pair credential is mounted and authenticated POST ingest returned HTTP 201.
- Monitoring probe `/readyz` checks PostgreSQL and returned 200.
- Monitoring registry verification returned `MONITORED` for `crm-microservice`.
- Validation: build passed; 7/7 node:test cases passed; monitoring registry build and 31 focused tests passed.
