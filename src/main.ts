import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { CrmStore, Account, Opportunity, Company } from "./store.js";

export interface StoreLike {
  ready(): Promise<void>;
  migrate(): Promise<void>;
  createCompany(input: Omit<Company,"sourceUpdatedAt">): Promise<Company>;
  listCompanies(): Promise<Company[]>;
  createAccount(input: Omit<Account,"sourceUpdatedAt">): Promise<Account>;
  listAccounts(filter: { tenantId?: string; appId?: string; accountId?: string; lifecycleStage?: string; cursor?: string; limit: number }): Promise<{items: Account[]; nextCursor: string|null}>;
  createOpportunity(input: Omit<Opportunity,"sourceUpdatedAt">): Promise<Opportunity>;
  listOpportunities(filter: { tenantId?: string; appId?: string; accountId?: string; lifecycleStage?: string; limit: number }): Promise<{items: Opportunity[]; nextCursor: string|null}>;
  close(): Promise<void>;
}

function log(event: string, fields: Record<string, unknown> = {}): void {
  process.stdout.write(JSON.stringify({ event, timestamp: new Date().toISOString(), service: "crm-microservice", ...fields }) + "\n");
}

async function verifyServiceAuth(req: Request, allowedRoles: string[]): Promise<void> {
  if (process.env.CRM_REQUIRE_AUTH === "false") return;
  const header = req.headers.authorization;
  const token = typeof header === "string" && header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (!token) throw Object.assign(new Error("unauthorized"), { status: 401 });
  const base = (process.env.AUTH_SERVICE_URL || "").trim();
  if (!base) throw Object.assign(new Error("api_auth_not_configured"), { status: 503 });
  const path = process.env.AUTH_VALIDATE_PATH || "/auth/validate";
  const response = await fetch(base.replace(/\/$/, "") + (path.startsWith("/") ? path : `/${path}`), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
    signal: AbortSignal.timeout(Number(process.env.AUTH_VALIDATE_TIMEOUT_MS || 5000))
  });
  if (response.status === 401 || response.status === 403) throw Object.assign(new Error("unauthorized"), { status: 401 });
  if (!response.ok) throw Object.assign(new Error("api_auth_unavailable"), { status: 503 });
  const validation = await response.json() as { valid?: boolean; user?: { roles?: string[] } };
  const roles = Array.isArray(validation.user?.roles) ? validation.user.roles : [];
  const allowed = allowedRoles.length ? allowedRoles : (process.env.CRM_SERVICE_ROLES || "internal:crm-microservice:operator").split(",").map(v => v.trim()).filter(Boolean);
  if (validation.valid !== true) throw Object.assign(new Error("unauthorized"), { status: 401 });
  if (!roles.some(role => allowed.includes(role))) throw Object.assign(new Error("forbidden"), { status: 403 });
}

function requireServiceAuth(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
  void verifyServiceAuth(req, allowedRoles).then(() => next()).catch(error => {
    const status = typeof error?.status === "number" ? error.status : 503;
    res.status(status).json({ error: status === 503 ? "api_auth_unavailable" : (status === 403 ? "forbidden" : "unauthorized"), message: "CRM API access is denied or unavailable." });
  });
  };
}

function positiveInteger(value: unknown, fallback: number, max = 1000): number {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), max) : fallback;
}

function accountSignal(account: Account) {
  return {
    schemaVersion: "marketing.crm_account_signal.v1",
    accountId: account.id,
    companyId: account.companyId,
    tenantId: account.tenantId,
    businessId: account.businessId,
    appIds: account.appIds,
    brandId: account.brandId,
    environment: account.environment,
    accountOwnerId: account.accountOwnerRef,
    accountOwnerRef: account.accountOwnerRef,
    lifecycleStage: account.lifecycleStage,
    healthStatus: account.healthStatus,
    healthScore: account.healthScore,
    onboardingStatus: account.onboardingStatus,
    planTier: account.planTier,
    riskLevel: account.riskLevel,
    renewalDate: account.renewalDate,
    lastCustomerSuccessTouchAt: account.lastCustomerSuccessTouchAt,
    sourceUpdatedAt: account.sourceUpdatedAt,
    contactRefs: account.contactRefs,
    relatedOpportunityIds: account.relatedOpportunityIds,
    attributes: account.attributes
  };
}

function opportunitySignal(opportunity: Opportunity) {
  return {
    schemaVersion: "marketing.crm_opportunity_signal.v1",
    opportunityId: opportunity.id,
    accountId: opportunity.accountId,
    companyId: opportunity.companyId,
    tenantId: opportunity.tenantId,
    businessId: opportunity.businessId,
    appId: opportunity.appId,
    brandId: opportunity.brandId,
    environment: opportunity.environment,
    opportunityStage: opportunity.opportunityStage,
    opportunityStatus: opportunity.opportunityStatus,
    opportunityType: opportunity.opportunityType,
    ownerId: opportunity.ownerRef,
    ownerRef: opportunity.ownerRef,
    amount: opportunity.amount,
    currency: opportunity.currency,
    probability: opportunity.probability,
    expectedCloseDate: opportunity.expectedCloseDate,
    sourceUpdatedAt: opportunity.sourceUpdatedAt,
    contactRefs: opportunity.contactRefs,
    attributes: opportunity.attributes
  };
}

export function createApp(store: StoreLike): express.Express {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => res.status(200).json({ status: "ok", service: "crm-microservice" }));
  app.get("/readyz", async (_req, res) => {
    try { await store.ready(); res.status(200).json({ status: "ready", checks: { postgresql: "up" } }); }
    catch { res.status(503).json({ status: "not_ready", checks: { postgresql: "down" } }); }
  });

  app.post("/companies", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b = req.body ?? {};
    if (!b.id || !b.tenantId || !b.brandId || !b.name) return res.status(400).json({ error: "invalid_company", message: "id, tenantId, brandId and name are required." });
    const company = await store.createCompany({ id:String(b.id),tenantId:String(b.tenantId),brandId:String(b.brandId),name:String(b.name),registrationNumber:b.registrationNumber ? String(b.registrationNumber) : undefined });
    res.status(201).json(company);
  });
  app.get("/companies", requireServiceAuth(["internal:crm-microservice:operator"]), async (_req, res) => res.json({ items: await store.listCompanies() }));

  app.post("/accounts", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b = req.body ?? {};
    if (!b.id || !b.tenantId || !b.brandId || !b.companyId || !b.lifecycleStage) return res.status(400).json({ error: "invalid_account", message: "id, tenantId, brandId, companyId and lifecycleStage are required." });
    const account = await store.createAccount({ id:String(b.id),tenantId:String(b.tenantId),businessId:b.businessId ? String(b.businessId) : undefined,appIds:Array.isArray(b.appIds) ? b.appIds.map(String) : [],brandId:String(b.brandId),environment:b.environment ? String(b.environment) : "production",companyId:String(b.companyId),accountOwnerRef:b.accountOwnerRef ? String(b.accountOwnerRef) : undefined,lifecycleStage:String(b.lifecycleStage),healthStatus:b.healthStatus ? String(b.healthStatus) : "unknown",healthScore:typeof b.healthScore === "number" ? b.healthScore : undefined,onboardingStatus:b.onboardingStatus ? String(b.onboardingStatus) : "not_started",planTier:b.planTier ? String(b.planTier) : undefined,riskLevel:b.riskLevel ? String(b.riskLevel) : undefined,renewalDate:b.renewalDate ? String(b.renewalDate) : undefined,lastCustomerSuccessTouchAt:b.lastCustomerSuccessTouchAt ? String(b.lastCustomerSuccessTouchAt) : undefined,contactRefs:Array.isArray(b.contactRefs) ? b.contactRefs.map((r: any) => ({ owner:String(r.owner),ref:String(r.ref),role:String(r.role) })).filter((r: any) => r.owner && r.ref && r.role) : [],relatedOpportunityIds:Array.isArray(b.relatedOpportunityIds) ? b.relatedOpportunityIds.map(String) : [],attributes:b.attributes && typeof b.attributes === "object" ? b.attributes : {} });
    res.status(201).json(account);
  });

  app.post("/opportunities", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b = req.body ?? {};
    if (!b.id || !b.tenantId || !b.brandId || !b.appId || !b.accountId || !b.companyId || !b.opportunityStage || !b.opportunityStatus || !b.opportunityType) return res.status(400).json({ error: "invalid_opportunity", message: "Required opportunity fields are missing." });
    const opportunity = await store.createOpportunity({ id:String(b.id),tenantId:String(b.tenantId),businessId:b.businessId ? String(b.businessId) : undefined,appId:String(b.appId),brandId:String(b.brandId),environment:b.environment ? String(b.environment) : "production",accountId:String(b.accountId),companyId:String(b.companyId),opportunityStage:String(b.opportunityStage),opportunityStatus:String(b.opportunityStatus),opportunityType:String(b.opportunityType),ownerRef:b.ownerRef ? String(b.ownerRef) : undefined,amount:typeof b.amount === "number" ? b.amount : undefined,currency:b.currency ? String(b.currency) : undefined,probability:typeof b.probability === "number" ? b.probability : undefined,expectedCloseDate:b.expectedCloseDate ? String(b.expectedCloseDate) : undefined,contactRefs:Array.isArray(b.contactRefs) ? b.contactRefs.map((r: any) => ({ owner:String(r.owner),ref:String(r.ref),role:String(r.role) })).filter((r: any) => r.owner && r.ref && r.role) : [],attributes:b.attributes && typeof b.attributes === "object" ? b.attributes : {} });
    res.status(201).json(opportunity);
  });

  app.get("/marketing/account-signals", requireServiceAuth(["internal:crm-microservice:signal-read"]), async (req, res) => {
    const tenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    const appId = typeof req.query.appId === "string" ? req.query.appId : undefined;
    const brandId = typeof req.query.brandId === "string" ? req.query.brandId : undefined;
    const accountId = typeof req.query.accountId === "string" ? req.query.accountId : undefined;
    const lifecycleStage = typeof req.query.lifecycleStage === "string" ? req.query.lifecycleStage : undefined;
    if (!tenantId || !appId || !brandId) return res.status(400).json({ error: "invalid_scope", message: "tenantId, appId and brandId are required." });
    const limit = positiveInteger(req.query.limit, 100, 1000);
    const accounts = await store.listAccounts({ tenantId, appId, accountId, lifecycleStage, cursor: typeof req.query.cursor === "string" ? req.query.cursor : undefined, limit });
    const opportunities = await store.listOpportunities({ tenantId, appId, accountId, lifecycleStage, limit });
    const items = [...accounts.items.map(accountSignal), ...opportunities.items.map(opportunitySignal)].filter(item => {
      if ("brandId" in item && item.brandId !== brandId) return false;
      return true;
    });
    const schemaName = "marketing.crm_account_signals.v1";
    res.json({ schemaVersion: schemaName, items, nextCursor: accounts.nextCursor ?? opportunities.nextCursor });
  });

  app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
    log("crm_request_failed", { reason: error?.message || "internal_error" });
    res.status(500).json({ error: "internal_error", message: "CRM operation failed." });
  });
  return app;
}

if (process.env.NODE_ENV !== "test") {
  const port = positiveInteger(process.env.PORT, 4801, 65535);
  const store = new CrmStore(process.env.DATABASE_URL || undefined);
  await store.migrate().catch(error => log("crm_migration_failed", { reason: error instanceof Error ? error.message : "unknown" }));
  const app = createApp(store);
  app.listen(port, () => log("service_started", { port }));

  function shutdown(signal: string): void {
    log("service_stopping", { signal });
    void store.close().finally(() => process.exit(0));
  }
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
