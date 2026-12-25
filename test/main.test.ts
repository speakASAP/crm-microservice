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
  createCompany: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
  createAccount: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
  listAccounts: async () => ({ items: [{ id:"acct-1", tenantId:"tenant-1", appIds:["runlayer"], brandId:"statex", environment:"production", companyId:"co-1", lifecycleStage:"renewal", healthStatus:"healthy", onboardingStatus:"complete", contactRefs:[{owner:"auth",ref:"auth:user:1",role:"admin"}], relatedOpportunityIds:["opp-1"], attributes:{}, sourceUpdatedAt:new Date().toISOString() }], nextCursor:null }),
  createOpportunity: async (x: any) => ({ ...x, sourceUpdatedAt: new Date().toISOString() }),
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
