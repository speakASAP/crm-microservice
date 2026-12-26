import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { CrmStore, Account, Opportunity, Company } from "./store.js";
import { logDecision } from "./logger.js";

export interface StoreLike {
  ready(): Promise<void>;
  migrate(): Promise<void>;
  createCompany(input: Omit<Company,"sourceUpdatedAt">): Promise<Company>;
  listCompanies(): Promise<Company[]>;
  getCompany(id: string): Promise<Company | null>;
  updateCompany(id: string, patch: Partial<Pick<Company, "tenantId" | "brandId" | "name" | "registrationNumber">>): Promise<Company | null>;
  deleteCompany(id: string): Promise<"deleted" | "not_found" | "referenced">;
  createAccount(input: Omit<Account,"sourceUpdatedAt">): Promise<Account>;
  getAccount(id: string): Promise<Account | null>;
  updateAccount(id: string, patch: any): Promise<Account | null>;
  deleteAccount(id: string): Promise<"deleted" | "not_found" | "referenced">;
  listAccounts(filter: { tenantId?: string; appId?: string; brandId?: string; businessId?: string; environment?: string; accountId?: string; lifecycleStage?: string; cursor?: string; limit: number }): Promise<{items: Account[]; nextCursor: string|null}>;
  createOpportunity(input: Omit<Opportunity,"sourceUpdatedAt">): Promise<Opportunity>;
  getOpportunity(id: string): Promise<Opportunity | null>;
  updateOpportunity(id: string, patch: any): Promise<Opportunity | null>;
  deleteOpportunity(id: string): Promise<"deleted" | "not_found">;
  listOpportunities(filter: { tenantId?: string; appId?: string; brandId?: string; businessId?: string; environment?: string; accountId?: string; lifecycleStage?: string; cursor?: string; limit: number }): Promise<{items: Opportunity[]; nextCursor: string|null}>;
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
  return Number.isFinite(n) && n >= 1 ? Math.min(Math.floor(n), max) : fallback;
}

type SignalCursor = { phase: "accounts" | "opportunities"; after: string | null };

function encodeSignalCursor(cursor: SignalCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

function decodeSignalCursor(value: string): SignalCursor | undefined {
  try {
    const raw = Buffer.from(value, "base64url");
    if (raw.toString("base64url") !== value) return undefined;
    const cursor = JSON.parse(raw.toString("utf8"));
    if ((cursor.phase !== "accounts" && cursor.phase !== "opportunities") ||
        (!(typeof cursor.after === "string" && cursor.after.length > 0) && !(cursor.phase === "opportunities" && cursor.after === null))) return undefined;
    return cursor as SignalCursor;
  } catch { return undefined; }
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
    try {
      const company = await store.createCompany({ id:String(b.id),tenantId:String(b.tenantId),brandId:String(b.brandId),name:String(b.name),registrationNumber:b.registrationNumber ? String(b.registrationNumber) : undefined });
      res.status(201).json(company);
    } catch (error: any) {
      if (error?.code === "23505") return res.status(409).json({ error: "company_conflict", message: "Company id already exists." });
      throw error;
    }
  });
  app.get("/companies", requireServiceAuth(["internal:crm-microservice:operator"]), async (_req, res) => res.json({ items: await store.listCompanies() }));
  app.get("/companies/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const company = await store.getCompany((typeof req.params.id === "string" ? req.params.id : ""));
    if (!company) return res.status(404).json({ error: "company_not_found", message: "Company not found." });
    res.json(company);
  });
  app.patch("/companies/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b=req.body ?? {};
    const company=await store.updateCompany((typeof req.params.id === "string" ? req.params.id : ""),{ tenantId:b.tenantId ? String(b.tenantId) : undefined, brandId:b.brandId ? String(b.brandId) : undefined, name:b.name ? String(b.name) : undefined, registrationNumber:b.registrationNumber ? String(b.registrationNumber) : undefined });
    if (!company) return res.status(404).json({ error: "company_not_found", message: "Company not found." });
    res.json(company);
  });
  app.delete("/companies/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    let result: "deleted" | "not_found" | "referenced";
    try { result=await store.deleteCompany((typeof req.params.id === "string" ? req.params.id : "")); } catch (error: any) {
      if (error?.code === "23503") return res.status(409).json({ error: "company_referenced", message: "Company is referenced by CRM accounts." });
      throw error;
    }
    if (result === "not_found") return res.status(404).json({ error: "company_not_found", message: "Company not found." });
    if (result === "referenced") return res.status(409).json({ error: "company_referenced", message: "Company is referenced by CRM accounts." });
    res.status(204).send();
  });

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

  app.get("/accounts", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const tenantId=typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    const accountId=typeof req.query.accountId === "string" ? req.query.accountId : undefined;
    const lifecycleStage=typeof req.query.lifecycleStage === "string" ? req.query.lifecycleStage : undefined;
    const limit=typeof req.query.limit === "string" && Number(req.query.limit)>0 ? Math.min(Number(req.query.limit),1000) : 100;
    const result=await store.listAccounts({ tenantId, appId:typeof req.query.appId === "string" ? req.query.appId : undefined, accountId, lifecycleStage, cursor:typeof req.query.cursor === "string" ? req.query.cursor : undefined, limit });
    res.json({ items:result.items, nextCursor:result.nextCursor });
  });
  app.get("/accounts/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const account=await store.getAccount((typeof req.params.id === "string" ? req.params.id : ""));
    if (!account) return res.status(404).json({ error: "account_not_found", message: "Account not found." });
    res.json(account);
  });
  app.patch("/accounts/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b=req.body ?? {};
    const account=await store.updateAccount((typeof req.params.id === "string" ? req.params.id : ""),{ businessId:b.businessId ? String(b.businessId) : undefined, appIds:Array.isArray(b.appIds) ? b.appIds.map(String) : undefined, accountOwnerRef:b.accountOwnerRef ? String(b.accountOwnerRef) : undefined, lifecycleStage:b.lifecycleStage ? String(b.lifecycleStage) : undefined, healthStatus:b.healthStatus ? String(b.healthStatus) : undefined, healthScore:typeof b.healthScore === "number" ? b.healthScore : undefined, onboardingStatus:b.onboardingStatus ? String(b.onboardingStatus) : undefined, planTier:b.planTier ? String(b.planTier) : undefined, riskLevel:b.riskLevel ? String(b.riskLevel) : undefined, renewalDate:b.renewalDate ? String(b.renewalDate) : undefined, lastCustomerSuccessTouchAt:b.lastCustomerSuccessTouchAt ? String(b.lastCustomerSuccessTouchAt) : undefined, contactRefs:Array.isArray(b.contactRefs) ? b.contactRefs : undefined, relatedOpportunityIds:Array.isArray(b.relatedOpportunityIds) ? b.relatedOpportunityIds.map(String) : undefined, attributes: b.attributes && typeof b.attributes === "object" ? b.attributes : undefined });
    if (!account) return res.status(404).json({ error: "account_not_found", message: "Account not found." });
    res.json(account);
  });
  app.delete("/accounts/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    let result: "deleted" | "not_found" | "referenced";
    try { result=await store.deleteAccount((typeof req.params.id === "string" ? req.params.id : "")); } catch (error: any) {
      if (error?.code === "23503") return res.status(409).json({ error: "account_referenced", message: "Account is referenced by opportunities." });
      throw error;
    }
    if (result === "not_found") return res.status(404).json({ error: "account_not_found", message: "Account not found." });
    if (result === "referenced") return res.status(409).json({ error: "account_referenced", message: "Account is referenced by opportunities." });
    res.status(204).send();
  });

  app.get("/opportunities", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const limit=typeof req.query.limit === "string" && Number(req.query.limit)>0 ? Math.min(Number(req.query.limit),1000) : 100;
    const result=await store.listOpportunities({ tenantId:typeof req.query.tenantId === "string" ? req.query.tenantId : undefined, appId:typeof req.query.appId === "string" ? req.query.appId : undefined, accountId:typeof req.query.accountId === "string" ? req.query.accountId : undefined, lifecycleStage:typeof req.query.lifecycleStage === "string" ? req.query.lifecycleStage : undefined, cursor:typeof req.query.cursor === "string" ? req.query.cursor : undefined, limit });
    res.json({ items:result.items, nextCursor:result.nextCursor });
  });
  app.get("/opportunities/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const opportunity=await store.getOpportunity((typeof req.params.id === "string" ? req.params.id : ""));
    if (!opportunity) return res.status(404).json({ error: "opportunity_not_found", message: "Opportunity not found." });
    res.json(opportunity);
  });
  app.patch("/opportunities/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const b=req.body ?? {};
    const opportunity=await store.updateOpportunity((typeof req.params.id === "string" ? req.params.id : ""),{ businessId:b.businessId ? String(b.businessId) : undefined, opportunityStage:b.opportunityStage ? String(b.opportunityStage) : undefined, opportunityStatus:b.opportunityStatus ? String(b.opportunityStatus) : undefined, opportunityType:b.opportunityType ? String(b.opportunityType) : undefined, ownerRef:b.ownerRef ? String(b.ownerRef) : undefined, amount:typeof b.amount === "number" ? b.amount : undefined, currency:b.currency ? String(b.currency) : undefined, probability:typeof b.probability === "number" ? b.probability : undefined, expectedCloseDate:b.expectedCloseDate ? String(b.expectedCloseDate) : undefined, contactRefs:Array.isArray(b.contactRefs) ? b.contactRefs : undefined, attributes:b.attributes && typeof b.attributes === "object" ? b.attributes : undefined });
    if (!opportunity) return res.status(404).json({ error: "opportunity_not_found", message: "Opportunity not found." });
    res.json(opportunity);
  });
  app.delete("/opportunities/:id", requireServiceAuth(["internal:crm-microservice:operator"]), async (req, res) => {
    const result=await store.deleteOpportunity((typeof req.params.id === "string" ? req.params.id : ""));
    if (result === "not_found") return res.status(404).json({ error: "opportunity_not_found", message: "Opportunity not found." });
    res.status(204).send();
  });

  app.get("/marketing/account-signals", requireServiceAuth(["internal:crm-microservice:signal-read"]), async (req, res) => {
    const tenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    const appId = typeof req.query.appId === "string" ? req.query.appId : undefined;
    const brandId = typeof req.query.brandId === "string" ? req.query.brandId : undefined;
    const businessId = typeof req.query.businessId === "string" ? req.query.businessId : undefined;
    const environment = typeof req.query.environment === "string" ? req.query.environment : undefined;
    const accountId = typeof req.query.accountId === "string" ? req.query.accountId : undefined;
    const lifecycleStage = typeof req.query.lifecycleStage === "string" ? req.query.lifecycleStage : undefined;
    if (!tenantId || !appId || !brandId) return res.status(400).json({ error: "invalid_scope", message: "tenantId, appId and brandId are required." });
    const limit = positiveInteger(req.query.limit, 100, 1000);
    const cursor = typeof req.query.cursor === "string" ? decodeSignalCursor(req.query.cursor) : undefined;
    if (req.query.cursor !== undefined && !cursor) return res.status(400).json({ error: "invalid_cursor", message: "Invalid signal cursor." });
    const scope = { tenantId, appId, brandId, businessId, environment, accountId, lifecycleStage };
    const items: Array<ReturnType<typeof accountSignal> | ReturnType<typeof opportunitySignal>> = [];
    if (!cursor || cursor.phase === "accounts") {
      const accounts = await store.listAccounts({ ...scope, cursor: cursor?.after ?? undefined, limit });
      items.push(...accounts.items.map(accountSignal));
      if (accounts.nextCursor) return res.json({ schemaVersion: "marketing.crm_account_signals.v1", items, nextCursor: encodeSignalCursor({ phase: "accounts", after: accounts.nextCursor }) });
    }
    const remaining = limit - items.length;
    const opportunities = await store.listOpportunities({ ...scope, cursor: cursor?.phase === "opportunities" ? cursor.after ?? undefined : undefined, limit: Math.max(remaining, 1) });
    if (remaining === 0) {
      return res.json({ schemaVersion: "marketing.crm_account_signals.v1", items, nextCursor: opportunities.items.length ? encodeSignalCursor({ phase: "opportunities", after: null }) : null });
    }
    items.push(...opportunities.items.map(opportunitySignal));
    const nextCursor = opportunities.nextCursor ? encodeSignalCursor({ phase: "opportunities", after: opportunities.nextCursor }) : null;
    return res.json({ schemaVersion: "marketing.crm_account_signals.v1", items, nextCursor });
  });

  app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
    logDecision("crm_request_failed", { reason: error?.message || "internal_error" });
    res.status(500).json({ error: "internal_error", message: "CRM operation failed." });
  });
  return app;
}

if (process.env.NODE_ENV !== "test") {
  const port = positiveInteger(process.env.PORT, 4801, 65535);
  const store = new CrmStore(process.env.DATABASE_URL || undefined);
  await store.migrate().catch(error => logDecision("crm_migration_failed", { reason: error instanceof Error ? error.message : "unknown" }));
  const app = createApp(store);
  app.listen(port, () => logDecision("service_started", { port }));

  function shutdown(signal: string): void {
    logDecision("service_stopping", { signal });
    void store.close().finally(() => process.exit(0));
  }
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
