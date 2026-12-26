import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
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

  await t.test("Marketing resolves non-empty CRM signals through authenticated HTTP", { skip: !process.env.CRM_MARKETING_PROJECT_ROOT }, async child => {
    const auth = createServer((req, res) => {
      let body = "";
      req.setEncoding("utf8");
      req.on("data", chunk => { body += chunk; });
      req.on("end", () => {
        const valid = req.method === "POST" && req.url === "/auth/validate" && JSON.parse(body).token === "fixture-crm-token";
        res.writeHead(valid ? 200 : 401, { "content-type": "application/json" });
        res.end(JSON.stringify({ valid, user: { roles: ["internal:crm-microservice:signal-read"] } }));
      });
    }).listen(0, "127.0.0.1");
    await new Promise<void>(resolve => auth.once("listening", resolve));
    child.after(() => new Promise<void>((resolve, reject) => auth.close(error => error ? reject(error) : resolve())));
    const authAddress = auth.address();
    assert.ok(authAddress && typeof authAddress === "object");
    const settings: Record<string, string> = {
      CRM_REQUIRE_AUTH: "true",
      AUTH_SERVICE_URL: `http://127.0.0.1:${authAddress.port}`,
      CRM_ACCOUNT_SERVICE_URL: `http://127.0.0.1:${address.port}`,
      CRM_ACCOUNT_SERVICE_TOKEN: "fixture-crm-token",
      CRM_ACCOUNT_SIGNAL_LIMIT: "1",
      CRM_ACCOUNT_SIGNAL_MAX_PAGES: "10",
      CRM_ACCOUNT_SIGNAL_MAX_AGE_SECONDS: "3600",
      MARKETING_USE_TEST_RECIPIENT_FIXTURES: "true"
    };
    const previous = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
    Object.assign(process.env, settings);
    child.after(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
    const anonymous = await fetch(`${base}?${scope}`);
    assert.equal(anonymous.status, 401);
    const moduleUrl = pathToFileURL(resolve(process.env.CRM_MARKETING_PROJECT_ROOT!, "src/sources.ts")).href;
    const imported = await import(moduleUrl);
    const marketing = imported.resolveSegmentRecipients ? imported : imported.default;
    marketing.setTestRecipientFixtureProviderForTest(() => [
      { id: "fixture", owner: "auth", email: "fixture@example.invalid", preferredChannel: "email", fallbackChannels: [], consent: { marketing: true, unsubscribed: false } },
      { id: "other", owner: "auth", email: "other@example.invalid", preferredChannel: "email", fallbackChannels: [], consent: { marketing: true, unsubscribed: false } }
    ]);
    child.after(() => marketing.setTestRecipientFixtureProviderForTest(undefined));
    const segment = { segmentId: "synthetic-segment", sourceTypes: ["crm_accounts", "auth_users"], rules: {} };
    const campaign = { campaignId: "synthetic-campaign", tenantId: "tenant", appId: "app", brandId: "brand", businessId: "business", environment: "test" };
    const result = await marketing.resolveSegmentRecipients(segment, campaign);
    assert.deepEqual(result.failures, []);
    assert.deepEqual(result.recipients.map((recipient: { id: string }) => recipient.id), ["fixture"]);
  });
});
