import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/main.js";

function listen(app: any): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  return new Promise(resolve => {
    const server = app.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({ baseUrl: `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`, close: () => new Promise(r => server.close(() => r())) });
    });
  });
}

const fakeStore: any = {
  ready: async () => {}, migrate: async () => {}, close: async () => {},
  listCompanies: async () => [],
  getCompany: async (id: string) => id === "co-1" ? { id, tenantId:"tenant-1", brandId:"statex", name:"Acme", sourceUpdatedAt:new Date().toISOString() } : null,
  updateCompany: async (id: string, patch: any) => ({ id, tenantId:"tenant-1", brandId:"statex", name:"Acme", ...patch, sourceUpdatedAt:new Date().toISOString() }),
  deleteCompany: async (id: string) => id === "co-404" ? "not_found" : "deleted",
  createCompany: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
  createAccount: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
  getAccount: async (id: string) => id === "acct-1" ? { id, tenantId:"tenant-1", appIds:["runlayer"], brandId:"statex", environment:"production", companyId:"co-1", lifecycleStage:"renewal", healthStatus:"healthy", onboardingStatus:"complete", contactRefs:[{owner:"auth",ref:"auth:user:1",role:"admin"}], relatedOpportunityIds:["opp-1"], attributes:{}, sourceUpdatedAt:new Date().toISOString() } : null,
  updateAccount: async (id: string, patch: any) => ({ id, tenantId:"tenant-1", appIds:["runlayer"], brandId:"statex", environment:"production", companyId:"co-1", lifecycleStage:"renewal", healthStatus:"healthy", onboardingStatus:"complete", contactRefs:[{owner:"auth",ref:"auth:user:1",role:"admin"}], relatedOpportunityIds:["opp-1"], attributes:{}, ...patch, sourceUpdatedAt:new Date().toISOString() }),
  deleteAccount: async (id: string) => id === "acct-404" ? "not_found" : "deleted",
  listAccounts: async () => ({ items: [{ id:"acct-1", tenantId:"tenant-1", appIds:["runlayer"], brandId:"statex", environment:"production", companyId:"co-1", lifecycleStage:"renewal", healthStatus:"healthy", onboardingStatus:"complete", contactRefs:[{owner:"auth",ref:"auth:user:1",role:"admin"}], relatedOpportunityIds:["opp-1"], attributes:{}, sourceUpdatedAt:new Date().toISOString() }], nextCursor:null }),
  createOpportunity: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
  getOpportunity: async (id: string) => id === "opp-1" ? { id, tenantId:"tenant-1", appId:"runlayer", brandId:"statex", environment:"production", accountId:"acct-1", companyId:"co-1", opportunityStage:"proposal", opportunityStatus:"open", opportunityType:"renewal", contactRefs:[{owner:"auth",ref:"auth:user:1",role:"economic_buyer"}], attributes:{}, sourceUpdatedAt:new Date().toISOString() } : null,
  updateOpportunity: async (id: string, patch: any) => ({ id, tenantId:"tenant-1", appId:"runlayer", brandId:"statex", environment:"production", accountId:"acct-1", companyId:"co-1", opportunityStage:"proposal", opportunityStatus:"open", opportunityType:"renewal", contactRefs:[], attributes:{}, ...patch, sourceUpdatedAt:new Date().toISOString() }),
  deleteOpportunity: async (id: string) => id === "opp-404" ? "not_found" : "deleted",
  listOpportunities: async () => ({ items: [], nextCursor:null })
};

test("health and readyz", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const health = await fetch(server.baseUrl + "/health");
  const ready = await fetch(server.baseUrl + "/readyz");
  assert.equal(health.status, 200);
  assert.equal(ready.status, 200);
  await server.close();
});

test("Marketing signal envelope is read-only and scoped", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const response = await fetch(server.baseUrl + "/marketing/account-signals?tenantId=tenant-1&appId=runlayer&brandId=statex&limit=100");
  assert.equal(response.status, 200);
  const body = await response.json() as any;
  assert.equal(body.schemaVersion, "marketing.crm_account_signals.v1");
  assert.equal(body.items[0].accountId, "acct-1");
  assert.equal(body.items[0].contactRefs[0].owner, "auth");
  await server.close();
});

test("Marketing signal requires tenant/app/brand scope", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const response = await fetch(server.baseUrl + "/marketing/account-signals");
  assert.equal(response.status, 400);
  await server.close();
});


test("company get, patch and delete CRUD", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const get = await fetch(server.baseUrl + "/companies/co-1");
  assert.equal(get.status, 200);
  const patch = await fetch(server.baseUrl + "/companies/co-1", { method:"PATCH", headers:{"content-type":"application/json"}, body:JSON.stringify({ name:"Acme Updated" }) });
  assert.equal(patch.status, 200);
  assert.equal(((await patch.json()) as any).name, "Acme Updated");
  const remove = await fetch(server.baseUrl + "/companies/co-1", { method:"DELETE" });
  assert.equal(remove.status, 204);
  const missing = await fetch(server.baseUrl + "/companies/co-404", { method:"DELETE" });
  assert.equal(missing.status, 404);
  await server.close();
});

test("account get, patch and delete CRUD", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const get = await fetch(server.baseUrl + "/accounts/acct-1");
  assert.equal(get.status, 200);
  const patch = await fetch(server.baseUrl + "/accounts/acct-1", { method:"PATCH", headers:{"content-type":"application/json"}, body:JSON.stringify({ lifecycleStage:"active" }) });
  assert.equal(patch.status, 200);
  assert.equal(((await patch.json()) as any).lifecycleStage, "active");
  const missing = await fetch(server.baseUrl + "/accounts/acct-404", { method:"DELETE" });
  assert.equal(missing.status, 404);
  await server.close();
});

test("opportunity get, patch and delete CRUD", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const get = await fetch(server.baseUrl + "/opportunities/opp-1");
  assert.equal(get.status, 200);
  const patch = await fetch(server.baseUrl + "/opportunities/opp-1", { method:"PATCH", headers:{"content-type":"application/json"}, body:JSON.stringify({ probability:0.8 }) });
  assert.equal(patch.status, 200);
  assert.equal(((await patch.json()) as any).probability, 0.8);
  const remove = await fetch(server.baseUrl + "/opportunities/opp-1", { method:"DELETE" });
  assert.equal(remove.status, 204);
  await server.close();
});

test("account and opportunity collections return stable envelopes", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const app = createApp(fakeStore);
  const server = await listen(app);
  const accounts = await fetch(server.baseUrl + "/accounts?tenantId=tenant-1&limit=100");
  assert.equal(accounts.status, 200);
  const accountBody = await accounts.json() as any;
  assert.ok(Array.isArray(accountBody.items));
  assert.equal(accountBody.nextCursor, null);

  const opportunities = await fetch(server.baseUrl + "/opportunities?tenantId=tenant-1&limit=100");
  assert.equal(opportunities.status, 200);
  const opportunityBody = await opportunities.json() as any;
  assert.ok(Array.isArray(opportunityBody.items));
  assert.equal(opportunityBody.nextCursor, null);
  await server.close();
});

test("signal cursor pages across accounts and opportunities with one shared limit", async () => {
  process.env.CRM_REQUIRE_AUTH = "false";
  const account = await fakeStore.getAccount("acct-1");
  const opportunity = await fakeStore.getOpportunity("opp-1");
  const page = (rows: any[], filter: any) => {
    assert.equal(filter.tenantId, "tenant-1");
    assert.equal(filter.appId, "runlayer");
    assert.equal(filter.brandId, "statex");
    assert.equal(filter.businessId, "business-1");
    assert.equal(filter.environment, "test");
    const remaining = rows.filter(row => !filter.cursor || row.id > filter.cursor);
    const items = remaining.slice(0, filter.limit);
    return { items, nextCursor: remaining.length > filter.limit ? items[items.length - 1].id : null };
  };
  const store = {
    ...fakeStore,
    listAccounts: async (filter: any) => page([account, { ...account, id: "acct-2" }], filter),
    listOpportunities: async (filter: any) => page([opportunity, { ...opportunity, id: "opp-2" }], filter)
  };
  const server = await listen(createApp(store));
  try {
    const scope = "tenantId=tenant-1&appId=runlayer&brandId=statex&businessId=business-1&environment=test";
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < 5; i++) {
      const response = await fetch(`${server.baseUrl}/marketing/account-signals?${scope}&limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
      assert.equal(response.status, 200);
      const body = await response.json() as any;
      assert.equal(body.items.length, 1);
      seen.push(body.items[0].opportunityId || body.items[0].accountId);
      cursor = body.nextCursor;
      if (!cursor) break;
    }
    assert.equal(cursor, null);
    assert.deepEqual(seen, ["acct-1", "acct-2", "opp-1", "opp-2"]);
    const invalid = await fetch(`${server.baseUrl}/marketing/account-signals?${scope}&cursor=invalid`);
    assert.equal(invalid.status, 400);
  } finally {
    await server.close();
  }
});
