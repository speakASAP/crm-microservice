# crm-microservice

CRM master-data and B2B lifecycle service for Alfares. It owns accounts, companies, opportunities, owners, health, onboarding and renewal state; Marketing consumes an explicit read-only signal contract.

## Status

- Lifecycle: pilot
- Port: 4801
- Health: `/health`
- Readiness: `/readyz`
- Production CRM signal activation is disabled until deployment configuration and service identity are approved.

## interfaces

- `POST/PATCH/GET /accounts`, `POST/PATCH/GET /companies`, `POST/PATCH/GET /opportunities`
- `GET /marketing/account-signals`
- `GET /health`, `GET /readyz`

## capabilities

- Internal CRM CRUD for accounts, companies and opportunities.
- Cursor-paginated read-only Marketing signal endpoint: `GET /marketing/account-signals`.
- CRM never accepts or returns Marketing consent state.

## Commands

```bash
npm ci
npm run build
npm test
npm run dev
npm start
```

## Configuration

Names only: `DATABASE_URL`, `DB_*`, `AUTH_SERVICE_URL`, `CRM_SERVICE_TOKEN`, `LOGGING_SERVICE_URL`, `LOGGING_SERVICE_TOKEN`, `PORT`, `NODE_ENV`.

## Ownership

crm-microservice owns CRM master data. Auth owns identity/contact/consent for registered users; Leads owns lead contact/consent; Marketing owns campaigns and campaign decisions; Notifications owns provider delivery.

## documentation authority

- `BUSINESS.md` for approved scope and goals.
- `SYSTEM.md` for implementation boundaries.
- `docs/06_architecture/INTEGRATION_CONTRACT.md` for ecosystem contracts.

## configuration

Documented by this repository and the ecosystem planning baseline.

## deployment

Documented by this repository and the ecosystem planning baseline.

## health and observability

Documented by this repository and the ecosystem planning baseline.

## development

Documented by this repository and the ecosystem planning baseline.
