import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/main.js";
import { CrmStore } from "../src/store.js";

const databaseUrl = process.env.CRM_TEST_DATABASE_URL;

test("PostgreSQL signal pages respect scope and cursor across record types", { skip: !databaseUrl }, async t => {
  const url = new URL(databaseUrl!);
  assert.equal(url.protocol, "postgresql:");
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.username, "crm_test");
  assert.equal(url.pathname, "/crm_test");

  assert.equal(url.password, "fixture_only");
  assert.equal(url.search, "");
  const store = new CrmStore(databaseUrl);
  t.after(() => store.close());
  await store.migrate();
  await store.createCompany({ id: "co", tenantId: "tenant", brandId: "brand", name: "Fixture" });
  const account = {
    tenantId: "tenant", businessId: "business", appIds: ["app"], brandId: "brand", environment: "test",
    companyId: "co", lifecycleStage: "active", healthStatus: "healthy", onboardingStatus: "complete",
    contactRefs: [{ owner: "auth", ref: "auth:user:fixture", role: "admin" }], relatedOpportunityIds: [], attributes: {}
  };
  await store.createAccount({ ...account, id: "00-wrong-app", appIds: ["other"] });
  await store.createAccount({ ...account, id: "01-wrong-brand", brandId: "other" });
  await store.createAccount({ ...account, id: "02-wrong-business", businessId: "other" });
  await store.createAccount({ ...account, id: "03-wrong-environment", environment: "other" });
  await store.createAccount({ ...account, id: "04-wrong-tenant", tenantId: "other" });
  await store.createAccount({ ...account, id: "acct-a" });
  await store.createAccount({ ...account, id: "acct-b" });
  const opportunity = {
    tenantId: "tenant", businessId: "business", appId: "app", brandId: "brand", environment: "test",
    accountId: "acct-a", companyId: "co", opportunityStage: "proposal", opportunityStatus: "open",
    opportunityType: "renewal", contactRefs: account.contactRefs, attributes: {}
  };
  await store.createOpportunity({ ...opportunity, id: "00-wrong-brand", brandId: "other" });
  await store.createOpportunity({ ...opportunity, id: "01-wrong-app", appId: "other" });
  await store.createOpportunity({ ...opportunity, id: "opp-a" });
  await store.createOpportunity({ ...opportunity, id: "opp-b" });

  await store.createOpportunity({ ...opportunity, id: "02-wrong-business", businessId: "other" });
  await store.createOpportunity({ ...opportunity, id: "03-wrong-environment", environment: "other" });
  process.env.CRM_REQUIRE_AUTH = "false";
  t.after(() => { delete process.env.CRM_REQUIRE_AUTH; });
  const server = createApp(store).listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/marketing/account-signals`;
  const scope = "tenantId=tenant&appId=app&brandId=brand&businessId=business&environment=test";

  for (const limit of [1, 2, 3, 4, 5]) {
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 8; page++) {
      const response = await fetch(`${base}?${scope}&limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
      assert.equal(response.status, 200);
      const body = await response.json() as { schemaVersion: string; items: Array<{ accountId?: string; opportunityId?: string; contactRefs: unknown[] }>; nextCursor: string | null };
      assert.equal(body.schemaVersion, "marketing.crm_account_signals.v1");
      assert.ok(body.items.length <= limit);
      assert.ok(body.items.every(item => item.contactRefs.length === 1));
      seen.push(...body.items.map(item => item.opportunityId || item.accountId!));
      cursor = body.nextCursor;
      if (!cursor) break;
    }
    assert.equal(cursor, null, "pagination must terminate");
    assert.deepEqual(seen, ["acct-a", "acct-b", "opp-a", "opp-b"]);
  }
  const invalid = await fetch(`${base}?${scope}&cursor=invalid`);
  assert.equal(invalid.status, 400);
  const filtered = await fetch(`${base}?${scope}&accountId=acct-b&limit=1`);
  const filteredBody = await filtered.json() as { items: Array<{ accountId: string }>; nextCursor: string | null };
  const fractional = await fetch(`${base}?${scope}&limit=0.5`);
  const fractionalBody = await fractional.json() as { items: unknown[] };
  assert.equal(fractionalBody.items.length, 4);
  assert.deepEqual(filteredBody.items.map(item => item.accountId), ["acct-b"]);
  assert.equal(filteredBody.nextCursor, null);
});
