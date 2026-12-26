
## 2026-12-26 CRM signal scope and pagination remediation

- Implemented scoped account/opportunity keyset pagination in an isolated worktree; the shared page limit applies across both signal types and invalid cursors fail closed.
- Validation: `npm run build`; `CRM_TEST_DATABASE_URL=... CRM_MARKETING_PROJECT_ROOT=... npm test` against a disposable, loopback-only PostgreSQL 16 container using synthetic data.
- A separate disposable-PostgreSQL HTTP smoke check passed company/account/opportunity create, read, update and delete, persistence across connections, and foreign-key conflict checks.
- The opt-in interoperability test uses Marketing's real source consumer against non-empty, cursor-paginated CRM HTTP responses; Auth and recipient data are synthetic fixtures. An anonymous signal request is rejected.
- Intent compliance: CRM remains the owner of account and opportunity signals; Auth and Leads remain the owners of identity, contact and consent; no campaign execution or notification delivery was performed.
- [MISSING: owner confirmation for live database migration apply] CRM runs `migrate()` at startup. Do not merge or deploy this code to production until the live database migration gate is resolved. No production data was modified.
- Live Marketing-to-CRM interoperability and full production PostgreSQL CRUD validation remain open; the synthetic test is not evidence about real identities or production data.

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
