# Findings

Problems noticed while doing something else: vulnerabilities, bugs, risky code, configuration drift. Agents and the shared pre-commit hook **append** here; nothing in this file is acted on automatically.

Rule: **notice, record, continue.** Do not investigate a finding in the session that noticed it. Each entry becomes its own task later. Boy-scout rule: a possible improvement or optimization of existing code is recorded here too, as kind `improvement` or `performance`.

Dependency vulnerabilities (osv-scanner) and outdated packages (npm outdated) are recorded by the pre-commit hook when a manifest or lockfile is staged, and at most once a day otherwise.

Record with `shared/scripts/hooks/record-finding.py --severity <critical|high|medium|low|info> --kind <security|vulnerable-dependency|outdated-dependency|bug|reliability|performance|improvement|automation|debt|config|docs|other> "file[:line]: what looks wrong"`. Never write secret values, tokens or customer data here.

## Entry format

```
- [ ] YYYY-MM-DD `severity` `kind` — location: what looks wrong (source)
```

Check the box when resolved or rejected, and say how in the same line. Findings from the hook are heuristics: verify before fixing.

## Open findings

<!-- appended below this line -->
- [x] 2026-12-25 `info` `improvement` — src/main.ts: console.* in service code — use the structured logger (hook:pre-commit) — resolved 2026-12-25: structured JSON stdout logging replaced console output
- [x] 2026-12-25 `info` `performance` — src/store.ts: SELECT * — select only needed columns (hook:pre-commit) — resolved 2026-12-25: explicit account/company/opportunity column lists used
- [x] 2026-12-25 `high` `security` — src/store.ts: SQL built by string interpolation (injection risk) (hook:pre-commit) — resolved 2026-12-25: fixed parameterized SQL and bind parameters used
- [x] 2026-12-26 `high` `bug` — src/main.ts:231 and src/store.ts:208,260: signal pagination ignores account cursor and opportunity cursor, combines two independently limited lists, and filters brand after pagination; pages may repeat, omit records, or exceed the requested limit. (agent) — 2026-12-26: fixed in b909f7a; scoped cursor pagination verified with isolated PostgreSQL and deployed
- [x] 2026-12-26 `high` `bug` — src/store.ts:208: account signal query accepts appId but does not apply it; records for other applications can be returned within the tenant. Filtering brand occurs only after the database limit. (agent) — 2026-12-26: fixed in b909f7a; scoped PostgreSQL regression passed and deployed
- [ ] 2026-12-26 `high` `debt` — CRM CRUD, scoped pagination and non-empty Marketing interoperability passed synthetic isolated-PostgreSQL validation; non-empty production interoperability has not been validated with approved data. Do not treat an empty live response as end-to-end readiness. (agent)
- [ ] 2027-01-01 `low` `docs` — [Claude Code A6](https://github.com/speakASAP/shared/blob/main/docs/plans/2026-12-26-ecosystem-deduplication.md#boundary-audit): docs/06_architecture/INTEGRATION_CONTRACT.md: confirm the read-only Marketing signal contract and failure behaviour with the CRM_ACCOUNT_SERVICE_URL consumer, which the graph missed. CRM is not campaign or consent authority. Copilot suggestions in the plan are optional. (agent)
