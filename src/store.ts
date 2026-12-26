import pg from "pg";

const { Pool } = pg;

export interface Company {
  id: string;
  tenantId: string;
  brandId: string;
  name: string;
  registrationNumber?: string;
  sourceUpdatedAt: string;
}

export interface Account {
  id: string;
  tenantId: string;
  businessId?: string;
  appIds: string[];
  brandId: string;
  environment: string;
  companyId: string;
  accountOwnerRef?: string;
  lifecycleStage: string;
  healthStatus: string;
  healthScore?: number;
  onboardingStatus: string;
  planTier?: string;
  riskLevel?: string;
  renewalDate?: string;
  lastCustomerSuccessTouchAt?: string;
  contactRefs: Array<{ owner: string; ref: string; role: string }>;
  relatedOpportunityIds: string[];
  attributes: Record<string, unknown>;
  sourceUpdatedAt: string;
}

export interface Opportunity {
  id: string;
  tenantId: string;
  businessId?: string;
  appId: string;
  brandId: string;
  environment: string;
  accountId: string;
  companyId: string;
  opportunityStage: string;
  opportunityStatus: string;
  opportunityType: string;
  ownerRef?: string;
  amount?: number;
  currency?: string;
  probability?: number;
  expectedCloseDate?: string;
  contactRefs: Array<{ owner: string; ref: string; role: string }>;
  attributes: Record<string, unknown>;
  sourceUpdatedAt: string;
}

export class CrmStore {
  readonly pool: pg.Pool;

  constructor(databaseUrl?: string) {
    this.pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : new Pool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });
  }

  async ready(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async migrate(): Promise<void> {
    await this.pool.query(`CREATE TABLE IF NOT EXISTS companies (
      id text PRIMARY KEY,
      tenant_id text NOT NULL,
      brand_id text NOT NULL,
      name text NOT NULL,
      registration_number text,
      source_updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS accounts (
      id text PRIMARY KEY,
      tenant_id text NOT NULL,
      business_id text,
      app_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
      brand_id text NOT NULL,
      environment text NOT NULL DEFAULT 'production',
      company_id text NOT NULL REFERENCES companies(id),
      account_owner_ref text,
      lifecycle_stage text NOT NULL,
      health_status text NOT NULL DEFAULT 'unknown',
      health_score integer,
      onboarding_status text NOT NULL DEFAULT 'not_started',
      plan_tier text,
      risk_level text,
      renewal_date date,
      last_customer_success_touch_at timestamptz,
      contact_refs jsonb NOT NULL DEFAULT '[]'::jsonb,
      related_opportunity_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
      attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
      source_updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS opportunities (
      id text PRIMARY KEY,
      tenant_id text NOT NULL,
      business_id text,
      app_id text NOT NULL,
      brand_id text NOT NULL,
      environment text NOT NULL DEFAULT 'production',
      account_id text NOT NULL REFERENCES accounts(id),
      company_id text NOT NULL REFERENCES companies(id),
      opportunity_stage text NOT NULL,
      opportunity_status text NOT NULL,
      opportunity_type text NOT NULL,
      owner_ref text,
      amount numeric,
      currency text,
      probability numeric,
      expected_close_date date,
      contact_refs jsonb NOT NULL DEFAULT '[]'::jsonb,
      attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
      source_updated_at timestamptz NOT NULL DEFAULT now()
    )`);
  }

  async createCompany(input: Omit<Company, "sourceUpdatedAt">): Promise<Company> {
    const r = await this.pool.query(`INSERT INTO companies(id,tenant_id,brand_id,name,registration_number)
      VALUES($1,$2,$3,$4,$5) RETURNING id,tenant_id,brand_id,name,registration_number,source_updated_at`,
      [input.id,input.tenantId,input.brandId,input.name,input.registrationNumber ?? null]);
    return mapCompany(r.rows[0]);
  }

  async listCompanies(): Promise<Company[]> {
    const r = await this.pool.query(`SELECT id, tenant_id, brand_id, name, registration_number, source_updated_at FROM companies ORDER BY id LIMIT 1000`);
    return r.rows.map(mapCompany);
  }

  async getCompany(id: string): Promise<Company | null> {
    const r = await this.pool.query(`SELECT id, tenant_id, brand_id, name, registration_number, source_updated_at FROM companies WHERE id=$1`, [id]);
    return r.rows[0] ? mapCompany(r.rows[0]) : null;
  }

  async updateCompany(id: string, patch: Partial<Pick<Company, "tenantId" | "brandId" | "name" | "registrationNumber">>): Promise<Company | null> {
    const r = await this.pool.query(`UPDATE companies SET
      tenant_id=COALESCE($2, tenant_id), brand_id=COALESCE($3, brand_id), name=COALESCE($4, name),
      registration_number=COALESCE($5, registration_number), source_updated_at=now()
      WHERE id=$1
      RETURNING id, tenant_id, brand_id, name, registration_number, source_updated_at`,
      [id, patch.tenantId ?? null, patch.brandId ?? null, patch.name ?? null, patch.registrationNumber ?? null]);
    return r.rows[0] ? mapCompany(r.rows[0]) : null;
  }

  async deleteCompany(id: string): Promise<"deleted" | "not_found" | "referenced"> {
    const r = await this.pool.query(`DELETE FROM companies WHERE id=$1`, [id]);
    if (r.rowCount === 0) return "not_found";
    return "deleted";
  }

  async createAccount(input: Omit<Account, "sourceUpdatedAt">): Promise<Account> {
    const r = await this.pool.query(`INSERT INTO accounts(
      id,tenant_id,business_id,app_ids,brand_id,environment,company_id,account_owner_ref,lifecycle_stage,
      health_status,health_score,onboarding_status,plan_tier,risk_level,renewal_date,last_customer_success_touch_at,
      contact_refs,related_opportunity_ids,attributes)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      RETURNING *`, [input.id,input.tenantId,input.businessId ?? null,JSON.stringify(input.appIds),input.brandId,input.environment,
      input.companyId,input.accountOwnerRef ?? null,input.lifecycleStage,input.healthStatus,input.healthScore ?? null,
      input.onboardingStatus,input.planTier ?? null,input.riskLevel ?? null,input.renewalDate ?? null,
      input.lastCustomerSuccessTouchAt ?? null,JSON.stringify(input.contactRefs),JSON.stringify(input.relatedOpportunityIds),JSON.stringify(input.attributes)]);
    return mapAccount(r.rows[0]);
  }

  async getAccount(id: string): Promise<Account | null> {
    const r = await this.pool.query(`SELECT id, tenant_id, business_id, app_ids, brand_id, environment, company_id,
      account_owner_ref, lifecycle_stage, health_status, health_score, onboarding_status, plan_tier, risk_level,
      renewal_date, last_customer_success_touch_at, contact_refs, related_opportunity_ids, attributes, source_updated_at
      FROM accounts WHERE id=$1`, [id]);
    return r.rows[0] ? mapAccount(r.rows[0]) : null;
  }

  async updateAccount(id: string, patch: Partial<Pick<Account, "businessId" | "appIds" | "accountOwnerRef" | "lifecycleStage" | "healthStatus" | "healthScore" | "onboardingStatus" | "planTier" | "riskLevel" | "renewalDate" | "lastCustomerSuccessTouchAt" | "contactRefs" | "relatedOpportunityIds" | "attributes">>): Promise<Account | null> {
    const r = await this.pool.query(`UPDATE accounts SET
      business_id=COALESCE($2, business_id), app_ids=COALESCE($3, app_ids), account_owner_ref=COALESCE($4, account_owner_ref),
      lifecycle_stage=COALESCE($5, lifecycle_stage), health_status=COALESCE($6, health_status), health_score=COALESCE($7, health_score),
      onboarding_status=COALESCE($8, onboarding_status), plan_tier=COALESCE($9, plan_tier), risk_level=COALESCE($10, risk_level),
      renewal_date=COALESCE($11, renewal_date), last_customer_success_touch_at=COALESCE($12, last_customer_success_touch_at),
      contact_refs=COALESCE($13, contact_refs), related_opportunity_ids=COALESCE($14, related_opportunity_ids),
      attributes=COALESCE($15, attributes), source_updated_at=now()
      WHERE id=$1
      RETURNING *`, [id, patch.businessId ?? null, patch.appIds ? JSON.stringify(patch.appIds) : null,
      patch.accountOwnerRef ?? null, patch.lifecycleStage ?? null, patch.healthStatus ?? null, patch.healthScore ?? null,
      patch.onboardingStatus ?? null, patch.planTier ?? null, patch.riskLevel ?? null, patch.renewalDate ?? null,
      patch.lastCustomerSuccessTouchAt ?? null, patch.contactRefs ? JSON.stringify(patch.contactRefs) : null,
      patch.relatedOpportunityIds ? JSON.stringify(patch.relatedOpportunityIds) : null,
      patch.attributes ? JSON.stringify(patch.attributes) : null]);
    return r.rows[0] ? mapAccount(r.rows[0]) : null;
  }

  async deleteAccount(id: string): Promise<"deleted" | "not_found" | "referenced"> {
    const r = await this.pool.query(`DELETE FROM accounts WHERE id=$1`, [id]);
    if (r.rowCount === 0) return "not_found";
    return "deleted";
  }

  async listAccounts(filter: { tenantId?: string; appId?: string; brandId?: string; businessId?: string; environment?: string; accountId?: string; lifecycleStage?: string; cursor?: string; limit: number }): Promise<{items: Account[]; nextCursor: null|string}> {
    const r = await this.pool.query(`SELECT id, tenant_id, business_id, app_ids, brand_id, environment, company_id,
      account_owner_ref, lifecycle_stage, health_status, health_score, onboarding_status, plan_tier, risk_level,
      renewal_date, last_customer_success_touch_at, contact_refs, related_opportunity_ids, attributes, source_updated_at
      FROM accounts
      WHERE ($1::text IS NULL OR tenant_id=$1)
        AND ($2::text IS NULL OR id=$2)
        AND ($3::text IS NULL OR lifecycle_stage=$3)
        AND ($4::text IS NULL OR app_ids @> jsonb_build_array($4::text))
        AND ($5::text IS NULL OR brand_id=$5)
        AND ($6::text IS NULL OR business_id=$6)
        AND ($7::text IS NULL OR environment=$7)
        AND ($8::text IS NULL OR id > $8)
      ORDER BY id LIMIT $9`, [filter.tenantId ?? null, filter.accountId ?? null, filter.lifecycleStage ?? null,
      filter.appId ?? null, filter.brandId ?? null, filter.businessId ?? null, filter.environment ?? null, filter.cursor ?? null, filter.limit + 1]);
    const items = r.rows.slice(0, filter.limit).map(mapAccount);
    return { items, nextCursor: r.rows.length > filter.limit ? items[items.length - 1]?.id ?? null : null };
  }

  async createOpportunity(input: Omit<Opportunity, "sourceUpdatedAt">): Promise<Opportunity> {
    const r = await this.pool.query(`INSERT INTO opportunities(
      id,tenant_id,business_id,app_id,brand_id,environment,account_id,company_id,opportunity_stage,
      opportunity_status,opportunity_type,owner_ref,amount,currency,probability,expected_close_date,contact_refs,attributes)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *`,
      [input.id,input.tenantId,input.businessId ?? null,input.appId,input.brandId,input.environment,input.accountId,input.companyId,
      input.opportunityStage,input.opportunityStatus,input.opportunityType,input.ownerRef ?? null,input.amount ?? null,
      input.currency ?? null,input.probability ?? null,input.expectedCloseDate ?? null,JSON.stringify(input.contactRefs),JSON.stringify(input.attributes)]);
    return mapOpportunity(r.rows[0]);
  }

  async getOpportunity(id: string): Promise<Opportunity | null> {
    const r = await this.pool.query(`SELECT id, tenant_id, business_id, app_id, brand_id, environment, account_id,
      company_id, opportunity_stage, opportunity_status, opportunity_type, owner_ref, amount, currency,
      probability, expected_close_date, contact_refs, attributes, source_updated_at
      FROM opportunities WHERE id=$1`, [id]);
    return r.rows[0] ? mapOpportunity(r.rows[0]) : null;
  }

  async updateOpportunity(id: string, patch: Partial<Pick<Opportunity, "businessId" | "opportunityStage" | "opportunityStatus" | "opportunityType" | "ownerRef" | "amount" | "currency" | "probability" | "expectedCloseDate" | "contactRefs" | "attributes">>): Promise<Opportunity | null> {
    const r = await this.pool.query(`UPDATE opportunities SET
      business_id=COALESCE($2, business_id), opportunity_stage=COALESCE($3, opportunity_stage),
      opportunity_status=COALESCE($4, opportunity_status), opportunity_type=COALESCE($5, opportunity_type),
      owner_ref=COALESCE($6, owner_ref), amount=COALESCE($7, amount), currency=COALESCE($8, currency),
      probability=COALESCE($9, probability), expected_close_date=COALESCE($10, expected_close_date),
      contact_refs=COALESCE($11, contact_refs), attributes=COALESCE($12, attributes), source_updated_at=now()
      WHERE id=$1
      RETURNING *`, [id, patch.businessId ?? null, patch.opportunityStage ?? null, patch.opportunityStatus ?? null,
      patch.opportunityType ?? null, patch.ownerRef ?? null, patch.amount ?? null, patch.currency ?? null,
      patch.probability ?? null, patch.expectedCloseDate ?? null, patch.contactRefs ? JSON.stringify(patch.contactRefs) : null,
      patch.attributes ? JSON.stringify(patch.attributes) : null]);
    return r.rows[0] ? mapOpportunity(r.rows[0]) : null;
  }

  async deleteOpportunity(id: string): Promise<"deleted" | "not_found"> {
    const r = await this.pool.query(`DELETE FROM opportunities WHERE id=$1`, [id]);
    return r.rowCount === 0 ? "not_found" : "deleted";
  }

  async listOpportunities(filter: { tenantId?: string; appId?: string; brandId?: string; businessId?: string; environment?: string; accountId?: string; lifecycleStage?: string; cursor?: string; limit: number }): Promise<{items: Opportunity[]; nextCursor: null|string}> {
    const r = await this.pool.query(`SELECT id, tenant_id, business_id, app_id, brand_id, environment, account_id,
      company_id, opportunity_stage, opportunity_status, opportunity_type, owner_ref, amount, currency,
      probability, expected_close_date, contact_refs, attributes, source_updated_at
      FROM opportunities
      WHERE ($1::text IS NULL OR tenant_id=$1)
        AND ($2::text IS NULL OR app_id=$2)
        AND ($3::text IS NULL OR account_id=$3)
        AND ($4::text IS NULL OR brand_id=$4)
        AND ($5::text IS NULL OR business_id=$5)
        AND ($6::text IS NULL OR environment=$6)
        AND ($7::text IS NULL OR id > $7)
      ORDER BY id LIMIT $8`, [filter.tenantId ?? null, filter.appId ?? null, filter.accountId ?? null,
      filter.brandId ?? null, filter.businessId ?? null, filter.environment ?? null, filter.cursor ?? null, filter.limit + 1]);
    const items = r.rows.slice(0, filter.limit).map(mapOpportunity);
    return { items, nextCursor: r.rows.length > filter.limit ? items[items.length - 1]?.id ?? null : null };
  }

  async close(): Promise<void> { await this.pool.end(); }
}

function iso(value: unknown): string { return value instanceof Date ? value.toISOString() : String(value); }
function mapCompany(r: Record<string, any>): Company { return { id:r.id,tenantId:r.tenant_id,brandId:r.brand_id,name:r.name,registrationNumber:r.registration_number ?? undefined,sourceUpdatedAt:iso(r.source_updated_at) }; }
function mapAccount(r: Record<string, any>): Account { return { id:r.id,tenantId:r.tenant_id,businessId:r.business_id ?? undefined,appIds:r.app_ids ?? [],brandId:r.brand_id,environment:r.environment,companyId:r.company_id,accountOwnerRef:r.account_owner_ref ?? undefined,lifecycleStage:r.lifecycle_stage,healthStatus:r.health_status,healthScore:r.health_score ?? undefined,onboardingStatus:r.onboarding_status,planTier:r.plan_tier ?? undefined,riskLevel:r.risk_level ?? undefined,renewalDate:r.renewal_date ? String(r.renewal_date).slice(0,10) : undefined,lastCustomerSuccessTouchAt:r.last_customer_success_touch_at ? iso(r.last_customer_success_touch_at) : undefined,contactRefs:r.contact_refs ?? [],relatedOpportunityIds:r.related_opportunity_ids ?? [],attributes:r.attributes ?? {},sourceUpdatedAt:iso(r.source_updated_at) }; }
function mapOpportunity(r: Record<string, any>): Opportunity { return { id:r.id,tenantId:r.tenant_id,businessId:r.business_id ?? undefined,appId:r.app_id,brandId:r.brand_id,environment:r.environment,accountId:r.account_id,companyId:r.company_id,opportunityStage:r.opportunity_stage,opportunityStatus:r.opportunity_status,opportunityType:r.opportunity_type,ownerRef:r.owner_ref ?? undefined,amount:r.amount === null || r.amount === undefined ? undefined : Number(r.amount),currency:r.currency ?? undefined,probability:r.probability === null || r.probability === undefined ? undefined : Number(r.probability),expectedCloseDate:r.expected_close_date ? String(r.expected_close_date).slice(0,10) : undefined,contactRefs:r.contact_refs ?? [],attributes:r.attributes ?? {},sourceUpdatedAt:iso(r.source_updated_at) }; }
