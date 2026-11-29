/**
 * Product-agnostic AI prospecting workbench.
 *
 * The workbench owns projects, candidates, review state and outreach drafts.
 * REVOR AI is an optional discovery/contact-enrichment provider. No search
 * results are invented when the provider is not configured.
 */

export interface AgentEnv {
  DB: D1Database;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  EMAIL_FROM_NAME?: string;
  APP_BASE_URL?: string;
  REVOR_API_KEY?: string;
  REVOR_BASE_URL?: string;
  SERP_PROVIDER?: string;
  SERP_API_KEY?: string;
  SERP_API_URL?: string;
  DISABLE_PUBLIC_WEB?: string;
}

const JSON_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function text(value: unknown, max = 500): string {
  return typeof value === 'string'
    ? value
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .trim()
        .slice(0, max)
    : '';
}

function jsonText(value: unknown, max = 30000): string {
  try {
    const raw = JSON.stringify(value);
    return raw.length > max ? raw.slice(0, max) : raw;
  } catch {
    return '{}';
  }
}

function normalizeCompany(value: string): string {
  const suffixes = [
    'coltd',
    'limitedltd',
    'limited',
    'corporation',
    'company',
    'holdings',
    'group',
    'llc',
    'inc',
    'gmbh',
    'sas',
    'spa',
    'plc',
    'fze',
    'bv',
  ];
  let key = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
  for (const suffix of suffixes) {
    if (key.endsWith(suffix)) {
      key = key.slice(0, -suffix.length);
      break;
    }
  }
  return key || value.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 180);
}

function websiteDomain(website: unknown): string {
  const raw = text(website, 500);
  if (!raw) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return raw
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .split('/')[0]
      .toLowerCase();
  }
}

function priorityOf(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 80) return 'A';
  if (score >= 65) return 'B';
  if (score >= 50) return 'C';
  return 'D';
}

function projectQuery(project: Record<string, unknown>): string {
  const parts = [
    text(project.category, 240),
    text(project.keywords, 600),
    text(project.target_countries, 500) && `目标国家/地区：${text(project.target_countries, 500)}`,
    text(project.buyer_types, 500) && `目标客户类型：${text(project.buyer_types, 500)}`,
    text(project.hs_codes, 300) && `相关 HS 编码：${text(project.hs_codes, 300)}`,
    text(project.exclusions, 500) && `排除条件：${text(project.exclusions, 500)}`,
  ].filter(Boolean);
  return (parts.join('；') || text(project.name, 240)).slice(0, 2000);
}

function providerConfigured(env: AgentEnv): boolean {
  return Boolean(env.REVOR_API_KEY);
}

function providerBase(env: AgentEnv): string {
  return (env.REVOR_BASE_URL || 'https://revor.ai').replace(/\/+$/, '');
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = await request.json();
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function providerFetch(
  env: AgentEnv,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; data: Record<string, unknown> }> {
  if (!env.REVOR_API_KEY) throw new Error('REVOR_API_KEY is not configured');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);
  try {
    const response = await fetch(`${providerBase(env)}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${env.REVOR_API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(init.headers || {}),
      },
    });
    let data: Record<string, unknown> = {};
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      data = {};
    }
    if (!response.ok) {
      const error = data.error as Record<string, unknown> | undefined;
      const message =
        text(error?.message || data.message || data.error, 400) || `REVOR AI request failed (${response.status})`;
      throw new Error(message);
    }
    return { status: response.status, data };
  } finally {
    clearTimeout(timeout);
  }
}

async function listProjects(env: AgentEnv, url: URL): Promise<Response> {
  const search = text(url.searchParams.get('q'), 160);
  const params: string[] = [];
  let where = '1=1';
  if (search) {
    where += ' AND (p.name LIKE ? OR p.category LIKE ? OR p.keywords LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const result = await env.DB.prepare(
    `SELECT p.*,
       (SELECT COUNT(*) FROM lead_candidates c WHERE c.project_id = p.id) AS candidate_count,
       (SELECT COUNT(*) FROM lead_candidates c
          WHERE c.project_id = p.id AND c.status = 'pending_review') AS pending_count,
       (SELECT COUNT(*) FROM lead_candidates c
          WHERE c.project_id = p.id AND c.status = 'imported') AS imported_count
     FROM product_projects p
     WHERE ${where}
     ORDER BY p.updated_at DESC`,
  )
    .bind(...params)
    .all();
  return json({ data: result.results });
}

async function createProject(request: Request, env: AgentEnv): Promise<Response> {
  const body = await readJson(request);
  const name = text(body.name, 160);
  if (!name) return json({ error: '项目名称必填' }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO product_projects
      (id, name, category, hs_codes, keywords, target_countries, buyer_types,
       exclusions, value_proposition, language, sender_name, sender_company)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      name,
      text(body.category, 240) || null,
      text(body.hs_codes, 500) || null,
      text(body.keywords, 1200) || null,
      text(body.target_countries, 800) || null,
      text(body.buyer_types, 800) || null,
      text(body.exclusions, 800) || null,
      text(body.value_proposition, 3000) || null,
      ['zh', 'en'].includes(text(body.language, 8)) ? text(body.language, 8) : 'en',
      text(body.sender_name, 160) || 'Mint Sales Team',
      text(body.sender_company, 200) || env.EMAIL_FROM_NAME || 'Mint Group',
    )
    .run();
  return json({ id, ...body }, 201);
}

async function updateProject(request: Request, env: AgentEnv, id: string): Promise<Response> {
  const body = await readJson(request);
  const fields = [
    'name',
    'category',
    'hs_codes',
    'keywords',
    'target_countries',
    'buyer_types',
    'exclusions',
    'value_proposition',
    'language',
    'sender_name',
    'sender_company',
    'status',
  ];
  const updates: string[] = [];
  const params: unknown[] = [];
  for (const field of fields) {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`);
      params.push(text(body[field], field === 'value_proposition' ? 3000 : 1200) || null);
    }
  }
  if (!updates.length) return json({ id });
  updates.push(`updated_at = datetime('now')`);
  params.push(id);
  await env.DB.prepare(`UPDATE product_projects SET ${updates.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();
  return json({ id, updated: true });
}

async function overview(env: AgentEnv): Promise<Response> {
  const [projects, jobs, candidates, drafts, customs] = await Promise.all([
    env.DB.prepare(
      `SELECT COUNT(*) AS count,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active
       FROM product_projects`,
    ).first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS count,
              SUM(CASE WHEN status IN ('queued','running') THEN 1 ELSE 0 END) AS active
       FROM agent_jobs`,
    ).first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS count,
              SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status = 'imported' THEN 1 ELSE 0 END) AS imported
       FROM lead_candidates`,
    ).first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS count,
              SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft,
              SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent
       FROM outreach_drafts`,
    ).first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS count,
              SUM(CASE WHEN eligibility_status = 'eligible' THEN 1 ELSE 0 END) AS eligible,
              SUM(CASE WHEN eligibility_status = 'review' THEN 1 ELSE 0 END) AS review,
              SUM(CASE WHEN eligibility_status = 'excluded' THEN 1 ELSE 0 END) AS excluded
       FROM customs_records`,
    ).first(),
  ]);
  return json({
    provider: {
      name: 'REVOR AI',
      configured: providerConfigured(env),
      base_url: providerBase(env),
      serp: {
        provider: text(env.SERP_PROVIDER, 40) || 'serper',
        configured: Boolean(env.SERP_API_KEY),
      },
    },
    projects: projects || {},
    jobs: jobs || {},
    candidates: candidates || {},
    drafts: drafts || {},
    customs: customs || {},
  });
}

async function createDiscoveryJob(request: Request, env: AgentEnv, ctx?: ExecutionContext): Promise<Response> {
  const body = await readJson(request);
  const projectId = text(body.project_id, 100);
  if (!projectId) return json({ error: 'project_id required' }, 400);
  const project = (await env.DB.prepare('SELECT * FROM product_projects WHERE id = ?')
    .bind(projectId)
    .first()) as Record<string, unknown> | null;
  if (!project) return json({ error: 'Product project not found' }, 404);

  const query = text(body.query, 2000) || projectQuery(project);
  const requestedCount = Number(body.count) || 25;
  const count = [25, 100, 500, 1000].includes(requestedCount) ? requestedCount : 25;
  const jobId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO agent_jobs
      (id, project_id, type, provider, status, prompt, request_json)
     VALUES (?, ?, 'discovery', ?, 'queued', ?, ?)`,
  )
    .bind(
      jobId,
      projectId,
      providerConfigured(env) ? 'hybrid' : 'free-web',
      query,
      jsonText({
        query,
        count,
        target_kind: 'company',
        locale: project.language === 'zh' ? 'zh' : 'en',
      }),
    )
    .run();

  const work = runDiscoveryJob(env, jobId);
  if (ctx?.waitUntil) ctx.waitUntil(work);
  else await work;
  const job = await env.DB.prepare('SELECT * FROM agent_jobs WHERE id = ?').bind(jobId).first();
  return json({ data: job }, 202);
}

async function runDiscoveryJob(env: AgentEnv, jobId: string): Promise<void> {
  const job = (await env.DB.prepare('SELECT * FROM agent_jobs WHERE id = ?').bind(jobId).first()) as Record<
    string,
    unknown
  > | null;
  if (!job || job.status === 'completed' || job.status === 'failed') return;
  await env.DB.prepare(
    `UPDATE agent_jobs SET status = 'running', started_at = datetime('now'), error = NULL WHERE id = ?`,
  )
    .bind(jobId)
    .run();
  try {
    const request = JSON.parse(text(job.request_json, 10000) || '{}') as Record<string, unknown>;
    const project = (await env.DB.prepare('SELECT * FROM product_projects WHERE id = ?')
      .bind(job.project_id)
      .first()) as Record<string, unknown> | null;
    if (!project) throw new Error('Product project not found');
    const customsCount = await importCustomsCandidates(
      env,
      text(project.id, 100),
      jobId,
      project,
      Number(request.count) || 25,
    );
    if (!providerConfigured(env)) {
      const requested = Math.max(1, Math.min(Number(request.count) || 25, 500));
      const web =
        customsCount >= requested
          ? { count: 0, skipped: true }
          : await runFreeWebDiscovery(env, project, jobId, requested - customsCount);
      const webCount = Number(web.count) || 0;
      const total = customsCount + webCount;
      await env.DB.prepare(
        `UPDATE agent_jobs
         SET provider = 'free-web', status = 'completed', result_json = ?, error = ?, completed_at = datetime('now')
         WHERE id = ?`,
      )
        .bind(
          jsonText({
            customs_candidates: customsCount,
            web_candidates: webCount,
            web_diagnostics: web,
          }),
          total > 0 ? null : '内部海关数据和公开网络搜索均未找到匹配企业。',
          jobId,
        )
        .run();
      return;
    }
    await env.DB.prepare("UPDATE agent_jobs SET provider = 'hybrid' WHERE id = ?").bind(jobId).run();
    const result = await providerFetch(env, '/api/v2/prospect-lists', {
      method: 'POST',
      headers: { 'Idempotency-Key': `mint-agent-${jobId}` },
      body: JSON.stringify({
        query: text(request.query, 2000),
        title: text(project?.name, 200) || 'AI prospect list',
        count: Number(request.count) || 25,
        target_kind: 'company',
        locale: request.locale === 'zh' ? 'zh' : 'en',
      }),
    });
    const webset = (result.data.webset || {}) as Record<string, unknown>;
    const preparation = (result.data.preparation_job || {}) as Record<string, unknown>;
    const resourceId = text(webset.id, 200);
    if (!resourceId) throw new Error('REVOR AI did not return a prospect list id');
    await env.DB.prepare(
      `UPDATE agent_jobs
       SET remote_resource_id = ?, remote_job_id = ?, status = 'running',
           last_synced_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(resourceId, text(preparation.id, 200) || null, jobId)
      .run();
    await syncDiscoveryJob(env, jobId, true);
  } catch (error) {
    await env.DB.prepare(
      `UPDATE agent_jobs SET status = 'failed', error = ?, completed_at = datetime('now') WHERE id = ?`,
    )
      .bind(text(error instanceof Error ? error.message : error, 1000), jobId)
      .run();
  }
}

function countryMatches(target: string, actual: string): boolean {
  const map: Record<string, string[]> = {
    'united states': ['united states', 'usa', 'us', '美国'],
    germany: ['germany', 'deutschland', '德国'],
    france: ['france', '法国'],
    turkey: ['turkey', 'türkiye', '土耳其'],
    india: ['india', '印度'],
    brazil: ['brazil', 'brasil', '巴西'],
    mexico: ['mexico', 'méxico', '墨西哥'],
    vietnam: ['vietnam', 'việt nam', '越南'],
    indonesia: ['indonesia', '印度尼西亚'],
    poland: ['poland', '波兰'],
    spain: ['spain', 'españa', '西班牙'],
    japan: ['japan', '日本'],
    china: ['china', '中国'],
    canada: ['canada', '加拿大'],
    italy: ['italy', 'italia', '意大利'],
    netherlands: ['netherlands', 'holland', '荷兰'],
    'united kingdom': ['united kingdom', 'uk', '英国'],
  };
  const t = target.toLowerCase();
  const v = actual.toLowerCase();
  for (const aliases of Object.values(map)) {
    if (aliases.some((x) => t.includes(x)) && aliases.some((x) => v.includes(x))) return true;
  }
  return Boolean(v && t.includes(v));
}

async function importCustomsCandidates(
  env: AgentEnv,
  projectId: string,
  jobId: string,
  project: Record<string, unknown>,
  requestedCount: number,
): Promise<number> {
  const rows = await env.DB.prepare(
    `SELECT * FROM customs_records
     WHERE eligibility_status = 'eligible'
     ORDER BY last_shipment_date DESC LIMIT 500`,
  ).all();
  if (!rows.results.length) return 0;
  const targetCountries = text(project.target_countries, 800);
  const searchText = [project.category, project.keywords, project.hs_codes, project.name]
    .map((value) => text(value, 1200))
    .join(' ')
    .toLowerCase();
  const terms = [
    ...new Set(
      (searchText.match(/[a-z0-9]{3,}|[\u4e00-\u9fff]{2,}/g) || []).filter(
        (term) =>
          ![
            'and',
            'the',
            'for',
            'with',
            'target',
            'market',
            'product',
            'industrial',
            'equipment',
            'solution',
            'solutions',
            'service',
            'services',
          ].includes(term),
      ),
    ),
  ];
  const hsCodes = [...new Set(searchText.match(/\d{4,10}/g) || [])];
  const exclusionTerms = text(project.exclusions, 800).match(/[a-z]{4,}|[\u4e00-\u9fff]{2,}/g) || [];
  if (!terms.length && !hsCodes.length) return 0;

  const scored: Array<{
    row: Record<string, unknown>;
    score: number;
    matched: string[];
  }> = [];
  for (const row of rows.results as Array<Record<string, unknown>>) {
    const hay = [row.company_name, row.product_category, row.hs_code, row.business_description, row.customer_segment]
      .map((value) => text(value, 4000))
      .join(' ')
      .toLowerCase();
    if (exclusionTerms.some((term) => hay.includes(term.toLowerCase()))) continue;
    const matched = terms.filter((term) => hay.includes(term)).slice(0, 12);
    const hsDigits = text(row.hs_code, 500).replace(/\D/g, '');
    const hsMatched = hsCodes.some((code) => hsDigits.includes(code));
    if (!matched.length && !hsMatched) continue;
    const countryHit = countryMatches(targetCountries, text(row.country, 160));
    const contactHit = /@|\+\d|\d{2,}[\s-]\d{2,}/.test(text(row.contact_info, 1000));
    const confidenceBonus = text(row.confidence, 100).startsWith('A')
      ? 12
      : text(row.confidence, 100).startsWith('B')
        ? 6
        : 0;
    const score = Math.min(
      100,
      15 +
        Math.min(38, matched.length * 9) +
        (hsMatched ? 20 : 0) +
        (countryHit ? 15 : 0) +
        (contactHit ? 10 : 0) +
        confidenceBonus,
    );
    if (score >= 50) scored.push({ row, score, matched });
  }
  scored.sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, Math.max(1, Math.min(requestedCount, 100)));
  if (!selected.length) return 0;

  const statements: D1PreparedStatement[] = [];
  for (const item of selected) {
    const row = item.row;
    const companyName = text(row.company_name, 240);
    const website = text(row.website, 500);
    const contactInfo = text(row.contact_info, 1200);
    const email = (contactInfo.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i) || [''])[0].toLowerCase();
    const contactName = text(row.contact_name, 160) || null;
    const dedupe = websiteDomain(website) || normalizeCompany(companyName);
    statements.push(
      env.DB.prepare(
        `INSERT INTO lead_candidates
          (id, project_id, job_id, company_name, normalized_name, country, website,
           industry, company_type, description, source, source_url, evidence_json,
           contact_name, email, fit_score, priority, dedupe_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'customs_dataset', ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(project_id, dedupe_key) DO UPDATE SET
           job_id = CASE WHEN lead_candidates.status IN ('imported','contacted')
             THEN lead_candidates.job_id ELSE excluded.job_id END,
           company_name = excluded.company_name,
           country = COALESCE(NULLIF(excluded.country, ''), lead_candidates.country),
           website = COALESCE(NULLIF(excluded.website, ''), lead_candidates.website),
           industry = COALESCE(NULLIF(excluded.industry, ''), lead_candidates.industry),
           company_type = COALESCE(NULLIF(excluded.company_type, ''), lead_candidates.company_type),
           description = COALESCE(NULLIF(excluded.description, ''), lead_candidates.description),
           evidence_json = CASE WHEN lead_candidates.source = 'revor'
             THEN lead_candidates.evidence_json ELSE excluded.evidence_json END,
           contact_name = COALESCE(NULLIF(lead_candidates.contact_name, ''), excluded.contact_name),
           email = COALESCE(NULLIF(lead_candidates.email, ''), excluded.email),
           fit_score = MAX(lead_candidates.fit_score, excluded.fit_score),
           priority = CASE WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 80 THEN 'A'
             WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 65 THEN 'B'
             WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 50 THEN 'C' ELSE 'D' END,
           updated_at = datetime('now')`,
      ).bind(
        crypto.randomUUID(),
        projectId,
        jobId,
        companyName,
        normalizeCompany(companyName),
        text(row.country, 160) || null,
        website || null,
        text(row.product_category, 240) || null,
        text(row.customer_segment, 240) || null,
        text(row.business_description || row.sales_notes, 3000) || null,
        text(row.source_ref, 500) || null,
        jsonText({
          source: 'customs_dataset',
          customs_record_id: row.id,
          matched_terms: item.matched,
          product_category: row.product_category,
          hs_code: row.hs_code,
          import_activity: row.import_activity,
          origin_countries: row.origin_countries,
          last_shipment_date: row.last_shipment_date,
          import_quantity: row.import_quantity,
          confidence: row.confidence,
          gap_notes: row.gap_notes,
        }),
        contactName,
        email || null,
        item.score,
        priorityOf(item.score),
        dedupe,
      ),
    );
  }
  await env.DB.batch(statements);
  return selected.length;
}

function decodeWebEntities(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(value) {
  return decodeWebEntities(
    String(value || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  ).trim();
}

function safePublicUrl(value) {
  try {
    const u = new URL(String(value || ''));
    return ['http:', 'https:'].includes(u.protocol) ? u.toString() : '';
  } catch {
    return '';
  }
}

async function fetchPublicText(url, maxBytes) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'MintSalesResearch/1.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.5',
      },
    });
    if (!res.ok) return '';
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (type && !/(text|html|xml|json)/.test(type)) return '';
    const raw = await res.text();
    return raw.slice(0, Math.max(50000, maxBytes || 240000));
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function parseBingResults(xml) {
  const out = [];
  for (const m of String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = m[1];
    const take = (tag) => {
      const r = new RegExp('<' + tag + '>([\\s\\S]*?)<\\/' + tag + '>', 'i').exec(item);
      return stripHtml(r ? r[1] : '');
    };
    const url = safePublicUrl(take('link'));
    if (url) {
      out.push({ title: take('title'), url, snippet: take('description') });
    }
  }
  return out;
}

function normalizeDetectedPhone(raw: unknown): string {
  const value = text(raw, 40).replace(/\s+/g, ' ');
  if (!value || value.length > 32) return '';
  const digits = value.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return '';
  const compact = value.replace(/\s+/g, '');
  const dateLike = /^(?:(?:19|20)\d{2}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-](?:19|20)?\d{2,4})$/;
  if (dateLike.test(compact)) return '';
  if (/(?:19|20)\d{2}/.test(value) && !/^(?:\+|00)/.test(value) && !/^0/.test(value)) return '';
  if (!/[+().\-\s]/.test(value)) return '';
  return value;
}

function extractDetectedPhones(rawText: unknown): string[] {
  const source = String(rawText || '');
  const phones: string[] = [];
  for (const match of source.matchAll(/(?:\+|00)?\(?\d(?:[\d\s().-]{6,}\d)/g)) {
    const candidate = normalizeDetectedPhone(match[0]);
    if (!candidate) continue;
    const startsLikePhone = /^(?:\+|00|0|\()/.test(candidate);
    const context = source
      .slice(Math.max(0, (match.index || 0) - 70), (match.index || 0) + candidate.length + 20)
      .toLowerCase();
    const hasPhoneLabel =
      /(?:tel|telephone|phone|mobile|whatsapp|fax|call|tlf|téléphone|telefon|telefono|telefone|телефон|电话|電話|전화|هاتف|الهاتف)/i.test(
        context,
      );
    if (!startsLikePhone && !hasPhoneLabel) continue;
    if (!phones.includes(candidate)) phones.push(candidate);
    if (phones.length >= 4) break;
  }
  return phones;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assessPublicBuyerFit(haystack: string, productTerms: string[], buyerTypes: string, exclusions: string) {
  const hay = String(haystack || '').toLowerCase();
  const buyerPatterns: Array<[string, RegExp]> = [
    ['importer', /\bimport(?:er|ers|ing|ed)?\b/i],
    ['distributor', /\bdistribut(?:or|ors|ion)\b/i],
    ['wholesaler', /\bwholesal(?:e|er|ers)\b/i],
    ['procurement', /\bprocurement\b/i],
    ['purchasing', /\bpurchas(?:e|er|ers|ing)\b/i],
    ['sourcing', /\bsourcing\b/i],
    ['buyer', /\bbuyer(s)?\b/i],
    ['retail', /\bretail(?:er|ers|chain)?\b/i],
    ['brand owner', /\bbrand owner\b/i],
    ['reseller', /\breseller(s)?\b/i],
    ['trader', /\btrader(s)?\b/i],
    ['stockist', /\bstockist(s)?\b/i],
    ['德语买家词', /\bimporteur|großhändler|grosshaendler|einkauf|beschaffung|händler|haendler\b/i],
    ['法语买家词', /\bimportateur|distributeur|acheteur|grossiste|approvisionnement\b/i],
    ['西语买家词', /\bimportador|distribuidor|comprador|mayorista\b/i],
    ['意语买家词', /\bimportatore|distributore|acquirente|grossista\b/i],
    ['荷语买家词', /\bimporteur|groothandel|inkoper|distributeur\b/i],
    ['葡语买家词', /\bimportador|distribuidor|comprador|atacadista\b/i],
    ['中东买家词', /مستورد|موزع|مشتري|الجملة/],
  ];
  const supplierPatterns: Array<[string, RegExp]> = [
    ['manufacturer', /\bmanufactur(?:er|ers|ing)\b/i],
    ['factory', /\bfactor(?:y|ies)\b/i],
    ['mill', /\bmill(s)?\b/i],
    ['producer', /\bproducer(s)?\b/i],
    ['exporter', /\bexporter(s)?\b/i],
    ['self-declared production', /\bwe (?:manufacture|produce|make)\b|\bour factory\b|\bcontract manufacturer\b/i],
  ];
  const portalPatterns: Array<[string, RegExp]> = [
    ['b2b portal', /\b(?:b2b|export)\s+(?:portal|platform|marketplace)\b/i],
    ['directory', /\b(?:company|supplier|buyer|trade)\s+(?:directory|listing|guide)\b/i],
    ['importer requests', /\bimporter requests?\b/i],
    ['yellow pages', /\byellow pages\b/i],
  ];
  const buyerSignals = buyerPatterns.filter(([, pattern]) => pattern.test(hay)).map(([label]) => label);
  const supplierSignals = supplierPatterns.filter(([, pattern]) => pattern.test(hay)).map(([label]) => label);
  const portalSignals = portalPatterns.filter(([, pattern]) => pattern.test(hay)).map(([label]) => label);
  const productMatched = productTerms.some((term) => term && hay.includes(term.toLowerCase()));
  const anchors = productTerms
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length >= 4 && !/^(?:and|the|for|with|company|product|supplier|manufacturer)$/.test(term))
    .slice(0, 8);
  const productAnchor = anchors.length
    ? anchors.map(escapeRegExp).join('|')
    : escapeRegExp(productTerms.find((term) => term.length >= 3) || '');
  const peerManufacturer = Boolean(
    productMatched &&
      productAnchor &&
      new RegExp(
        `(?:manufactur\\w*|factory|factories|mill|producer|maker|exporter)\\s+(?:of\\s+)?(?:[a-z0-9-]+\\s+){0,2}(?:${productAnchor})|(?:${productAnchor})(?:\\s+[a-z0-9-]+){0,2}\\s+(?:manufactur\\w*|factory|factories|mill|producer|maker|exporter)`,
        'i',
      ).test(hay),
  );
  const allowsManufacturingBuyer = /(?:manufacturer|factory|加工商|制造商|生产商|工厂)/i.test(buyerTypes);
  const excludesManufacturingPeer = /(?:manufacturer|factory|mill|同行|工厂|制造商|生产商)/i.test(exclusions);
  let reason = '';
  if (!productMatched) reason = 'product_mismatch';
  else if (portalSignals.length) reason = 'b2b_directory_or_portal';
  else if (peerManufacturer && (excludesManufacturingPeer || buyerSignals.length === 0))
    reason = 'peer_manufacturer_or_factory';
  else if (!buyerSignals.length && !(allowsManufacturingBuyer && supplierSignals.length)) reason = 'no_buyer_signal';
  const accepted = !reason;
  const buyerStrength = Math.min(18, buyerSignals.length * 6);
  const manufacturerBuyerStrength = !buyerSignals.length && allowsManufacturingBuyer && supplierSignals.length ? 10 : 0;
  const score = accepted
    ? Math.min(
        100,
        30 +
          Math.min(28, productTerms.filter((term) => hay.includes(term.toLowerCase())).length * 7) +
          buyerStrength +
          manufacturerBuyerStrength,
      )
    : 0;
  return {
    accepted,
    reason,
    score,
    productMatched,
    buyerSignals,
    supplierSignals,
    portalSignals,
    peerManufacturer,
  };
}

function extractPublicPageInfo(html, pageUrl) {
  const source = String(html || '');
  const title = stripHtml((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(source) || [])[1] || '');
  const siteName = decodeWebEntities(
    (/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)/i.exec(source) || [])[1] || '',
  );
  const description = decodeWebEntities(
    (/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i.exec(source) || [])[1] || '',
  );
  const text = stripHtml(source).slice(0, 12000);
  const emails = [
    ...new Set((text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || []).map((x) => x.toLowerCase())),
  ].slice(0, 5);
  const phones = extractDetectedPhones(text);
  const base = new URL(pageUrl);
  const links = [];
  const linkedinUrls = [];
  for (const m of source.matchAll(/href=["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(decodeWebEntities(m[1]), base);
      if (/linkedin\.com\/(company|in)\//i.test(u.hostname + u.pathname) && !linkedinUrls.includes(u.toString()))
        linkedinUrls.push(u.toString());
      if (
        u.hostname.replace(/^www\./, '') === base.hostname.replace(/^www\./, '') &&
        /(contact|kontakt|about|imprint|impressum|company|关于|联系)/i.test(u.pathname) &&
        !links.includes(u.toString())
      )
        links.push(u.toString());
    } catch {}
  }
  return {
    title,
    siteName,
    description,
    text,
    emails,
    phones,
    linkedinUrls: linkedinUrls.slice(0, 5),
    contactLinks: links.slice(0, 2),
  };
}

async function serpSearch(
  env: AgentEnv,
  query: string,
  market: { country: string; language: string },
  diagnostics?: { errors: unknown[] },
): Promise<Array<{ title: string; url: string; snippet: string }>> {
  if (!env.SERP_API_KEY) return [];
  const provider = (env.SERP_PROVIDER || 'serper').toLowerCase();
  let response: Response;
  let payload: Record<string, unknown> = {};
  let items: Array<Record<string, unknown>> = [];

  if (provider === 'serper') {
    response = await fetch(env.SERP_API_URL || 'https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': env.SERP_API_KEY,
        'User-Agent': 'MintSalesResearch/1.0',
      },
      body: JSON.stringify({
        q: query.slice(0, 220),
        num: 10,
        gl: market.country || 'us',
        hl: market.language || 'en',
      }),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      diagnostics?.errors.push({
        provider,
        operation: 'search',
        status: response.status,
        detail,
      });
    }
    payload = response.ok ? ((await response.json()) as Record<string, unknown>) : {};
    items = Array.isArray(payload.organic) ? (payload.organic as Array<Record<string, unknown>>) : [];
  } else if (provider === 'serpapi') {
    const params = new URLSearchParams({
      engine: 'google',
      q: query.slice(0, 220),
      num: '10',
      api_key: env.SERP_API_KEY,
      gl: market.country || 'us',
      hl: market.language || 'en',
    });
    response = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MintSalesResearch/1.0',
      },
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      diagnostics?.errors.push({
        provider,
        operation: 'search',
        status: response.status,
        detail,
      });
    }
    payload = response.ok ? ((await response.json()) as Record<string, unknown>) : {};
    items = Array.isArray(payload.organic_results) ? (payload.organic_results as Array<Record<string, unknown>>) : [];
  } else if (provider === 'tavily') {
    response = await fetch(env.SERP_API_URL || 'https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MintSalesResearch/1.0',
      },
      body: JSON.stringify({
        api_key: env.SERP_API_KEY,
        query: query.slice(0, 220),
        max_results: 10,
        search_depth: 'advanced',
      }),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      diagnostics?.errors.push({
        provider,
        operation: 'search',
        status: response.status,
        detail,
      });
    }
    payload = response.ok ? ((await response.json()) as Record<string, unknown>) : {};
    items = Array.isArray(payload.results) ? (payload.results as Array<Record<string, unknown>>) : [];
  } else if (provider === 'brave') {
    const params = new URLSearchParams({ q: query.slice(0, 220), count: '10' });
    response = await fetch(`https://api.search.brave.com/res/v1/web/search?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': env.SERP_API_KEY,
        'User-Agent': 'MintSalesResearch/1.0',
      },
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      diagnostics?.errors.push({
        provider,
        operation: 'search',
        status: response.status,
        detail,
      });
    }
    payload = response.ok ? ((await response.json()) as Record<string, unknown>) : {};
    const web = payload.web as Record<string, unknown> | undefined;
    items = web && Array.isArray(web.results) ? (web.results as Array<Record<string, unknown>>) : [];
  } else {
    return [];
  }

  if (!items.length)
    diagnostics?.errors.push({
      provider,
      operation: 'empty_result',
      status: response.status,
    });
  return items
    .map((item) => ({
      title: stripHtml(item.title || item.name),
      url: safePublicUrl(item.link || item.url),
      snippet: stripHtml(item.snippet || item.description || item.content),
    }))
    .filter((item) => item.url);
}

function parseJinaBingResults(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^###\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)/.exec(lines[i].trim());
    if (!m) continue;
    const url = safePublicUrl(m[2]);
    if (!url) continue;
    let snippet = '';
    for (let j = i + 1; j < Math.min(i + 7, lines.length); j++) {
      const x = lines[j].trim();
      if (!x || /^\[https?:\/\//.test(x) || /^[A-Z][a-z]{2},/.test(x)) continue;
      snippet = stripHtml(x);
      if (snippet) break;
    }
    out.push({ title: stripHtml(m[1]), url, snippet });
  }
  return out;
}

function discoverySearchNegatives(project: Record<string, unknown>): string {
  const excluded = text(project.exclusions, 800).toLowerCase();
  const terms = ['dictionary', 'wikipedia', 'directory', 'marketplace', 'export portal'];
  if (/(?:manufacturer|factory|同行|工厂|制造商|生产商)/i.test(excluded)) {
    terms.push('manufacturer', 'factory');
  }
  if (/(?:supplier|供应商|同行)/i.test(excluded)) {
    terms.push('supplier', 'exporter');
  }
  return [...new Set(terms)].map((term) => `-${term.includes(' ') ? `"${term}"` : term}`).join(' ');
}

function localizedSearchQueries(primary: string, countries: string[], negatives = '-dictionary -wikipedia'): string[] {
  const locales: Record<string, { country: string; terms: string }> = {
    germany: {
      country: 'Deutschland',
      terms: 'Importeur OR Großhändler OR Einkauf OR Vertriebspartner',
    },
    france: {
      country: 'France',
      terms: 'importateur OR distributeur OR acheteur OR grossiste',
    },
    spain: {
      country: 'España',
      terms: 'importador OR distribuidor OR comprador OR mayorista',
    },
    italy: {
      country: 'Italia',
      terms: 'importatore OR distributore OR acquirente OR grossista',
    },
    netherlands: {
      country: 'Nederland',
      terms: 'importeur OR groothandel OR inkoper OR distributeur',
    },
    poland: {
      country: 'Polska',
      terms: 'importer OR hurtownik OR kupiec OR dystrybutor',
    },
    turkey: {
      country: 'Türkiye',
      terms: 'ithalatçı OR toptancı OR satın alma OR distribütör',
    },
    brazil: {
      country: 'Brasil',
      terms: 'importador OR distribuidor OR comprador OR atacadista',
    },
    mexico: {
      country: 'México',
      terms: 'importador OR distribuidor OR comprador OR mayorista',
    },
    japan: { country: '日本', terms: '輸入商社 OR 卸売 OR 購買 OR 販売代理店' },
    'south korea': {
      country: '대한민국',
      terms: '수입업체 OR 도매상 OR 구매 OR 유통업체',
    },
    korea: {
      country: '대한민국',
      terms: '수입업체 OR 도매상 OR 구매 OR 유통업체',
    },
    vietnam: {
      country: 'Việt Nam',
      terms: 'nhà nhập khẩu OR nhà phân phối OR người mua OR bán buôn',
    },
    indonesia: {
      country: 'Indonesia',
      terms: 'importir OR distributor OR pembeli OR grosir',
    },
    russia: {
      country: 'Россия',
      terms: 'импортёр OR дистрибьютор OR закупщик OR оптовик',
    },
    'saudi arabia': {
      country: 'السعودية',
      terms: 'مستورد OR موزع OR مشتري OR تجارة الجملة',
    },
    'united arab emirates': {
      country: 'الإمارات',
      terms: 'مستورد OR موزع OR مشتري OR تجارة الجملة',
    },
  };
  const first = countries[0] || '';
  const locale = locales[first.toLowerCase()];
  const queries: string[] = [];
  if (locale) {
    queries.push(`"${primary}" (${locale.terms}) "${locale.country}" ${negatives}`);
  }
  queries.push(
    first
      ? `"${primary}" (importer OR distributor OR buyer OR procurement) "${first}" ${negatives}`
      : `"${primary}" (importer OR distributor OR buyer OR procurement) ${negatives}`,
  );
  return queries;
}

function searchMarket(country: string): { country: string; language: string } {
  const key = country.toLowerCase();
  const markets: Record<string, [string, string]> = {
    germany: ['de', 'de'],
    france: ['fr', 'fr'],
    spain: ['es', 'es'],
    italy: ['it', 'it'],
    netherlands: ['nl', 'nl'],
    poland: ['pl', 'pl'],
    turkey: ['tr', 'tr'],
    brazil: ['br', 'pt'],
    mexico: ['mx', 'es'],
    japan: ['jp', 'ja'],
    'south korea': ['kr', 'ko'],
    korea: ['kr', 'ko'],
    vietnam: ['vn', 'vi'],
    indonesia: ['id', 'id'],
    russia: ['ru', 'ru'],
    'saudi arabia': ['sa', 'ar'],
    'united arab emirates': ['ae', 'ar'],
    'united states': ['us', 'en'],
    'united kingdom': ['uk', 'en'],
  };
  const market = markets[key] || ['us', 'en'];
  return { country: market[0], language: market[1] };
}

async function runFreeWebDiscovery(env, project, jobId, maxResults) {
  const diagnostics = {
    queries: 0,
    serp_queries: 0,
    search_results: 0,
    jina_fallbacks: 0,
    unique_domains: 0,
    fetched_pages: 0,
    rejected: 0,
    rejected_reasons: {} as Record<string, number>,
    errors: [],
  };
  if (env.DISABLE_PUBLIC_WEB === '1') return { count: 0, ...diagnostics };
  const product = text(project.category, 180) || text(project.name, 180);
  if (!product) return { count: 0, ...diagnostics };
  const keywordList = text(project.keywords, 600)
    .split(/[,，;；]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 6);
  const englishKeywords = keywordList.filter((x) => /[a-z]{3,}/i.test(x)).slice(0, 3);
  const englishFromProduct = (product.match(/[A-Za-z][A-Za-z0-9+./-]*/g) || []).join(' ');
  const primary = (englishKeywords.join(' ') || englishFromProduct || product).slice(0, 180);
  const countries = text(project.target_countries, 400)
    .split(/[,，;；]+/)
    .map((x) => x.trim())
    .filter((x) => x && !/(全球|worldwide|global|any)/i.test(x))
    .slice(0, 2);
  const queryList = localizedSearchQueries(primary, countries, discoverySearchNegatives(project));
  const searchResults = [];
  for (const query of queryList.slice(0, 2)) {
    diagnostics.queries++;
    let parsed = await serpSearch(env, query, searchMarket(countries[0] || ''), diagnostics);
    if (parsed.length) diagnostics.serp_queries++;
    if (parsed.length === 0) {
      const url = 'https://www.bing.com/search?format=rss&q=' + encodeURIComponent(query);
      let xml = await fetchPublicText(url, 180000);
      parsed = xml ? parseBingResults(xml) : [];
    }
    if (parsed.length === 0) {
      const jinaUrl = 'https://r.jina.ai/http://www.bing.com/search?q=' + encodeURIComponent(query);
      const markdown = await fetchPublicText(jinaUrl, 220000);
      const fallback = markdown ? parseJinaBingResults(markdown) : [];
      if (fallback.length) {
        parsed = fallback;
        diagnostics.jina_fallbacks++;
      }
    }
    diagnostics.search_results += parsed.length;
    searchResults.push(
      ...parsed.slice(0, 10).map((r, index) => ({
        ...r,
        query,
        rank: index + 1,
        country: countries[0] || '',
      })),
    );
  }
  const excludedDomains =
    /(bing\.com|microsoft\.com|linkedin\.com|facebook\.com|instagram\.com|youtube\.com|wikipedia\.org|dictionary\.cambridge\.org|merriam-webster\.com|answers\.com|weblio\.jp|baike\.baidu\.com|dictionary\.com|britannica\.com|reddit\.com|pinterest\.com|xing\.com|alibaba\.com|made-in-china\.com|globalsources\.com|tradekey\.com|ec21\.com|ecplaza\.net|exportersindia\.com|turkishexporter\.net|europages\.|tradeindia\.com|go4worldbusiness\.com|kompass\.com|yellowpages\.|dnb\.com|opencorporates\.com|crunchbase\.com|zoominfo\.com|apollo\.io|rocketreach\.co|leadiq\.com|amazon\.)/i;
  const unique = [];
  const seen = new Set();
  for (const result of searchResults.sort((a, b) => a.rank - b.rank)) {
    const domain = websiteDomain(result.url);
    if (!domain || excludedDomains.test(domain) || seen.has(domain)) continue;
    seen.add(domain);
    unique.push({ ...result, domain });
    if (unique.length >= Math.min(Math.max(maxResults || 8, 3), 8)) break;
  }
  diagnostics.unique_domains = unique.length;
  const terms = [
    ...new Set(
      (primary.toLowerCase().match(/[a-z0-9]{3,}|[\u4e00-\u9fff]{2,}/g) || []).filter(
        (x) => !['and', 'the', 'for', 'with', 'company', 'product', 'supplier', 'manufacturer'].includes(x),
      ),
    ),
  ].slice(0, 15);
  const leads = await Promise.all(
    unique.map(async (result) => {
      const root = 'https://' + result.domain + '/';
      let html = await fetchPublicText(root, 240000);
      if (!html) html = await fetchPublicText(result.url, 240000);
      if (html) diagnostics.fetched_pages++;
      let info = extractPublicPageInfo(html, html ? root : result.url);
      if (!info.emails.length && info.contactLinks.length) {
        const extras = await Promise.all(info.contactLinks.map((u) => fetchPublicText(u, 180000)));
        const merged = extras.join(' ');
        if (merged) {
          diagnostics.fetched_pages += extras.filter(Boolean).length;
          info = extractPublicPageInfo(html + ' ' + merged, root);
        }
      }
      const hay = [result.title, result.snippet, info.title, info.siteName, info.description, info.text]
        .join(' ')
        .toLowerCase();
      const matched = terms.filter((term) => hay.includes(term));
      const fit = assessPublicBuyerFit(hay, matched, text(project.buyer_types, 800), text(project.exclusions, 800));
      if (!fit.accepted) {
        diagnostics.rejected++;
        diagnostics.rejected_reasons[fit.reason] = (diagnostics.rejected_reasons[fit.reason] || 0) + 1;
        return null;
      }
      const score = Math.min(
        100,
        fit.score +
          (info.emails.length ? 12 : 0) +
          (info.phones.length ? 8 : 0) +
          (info.contactLinks.length ? 5 : 0) +
          (result.country ? 5 : 0),
      );
      if (score < 50) {
        diagnostics.rejected++;
        return null;
      }
      const cleanTitle = (info.siteName || result.title || result.domain)
        .split(/[|–—:]/)[0]
        .replace(/\b(contact|home|official site)\b/gi, '')
        .trim();
      return {
        company_name: cleanTitle.slice(0, 240) || result.domain,
        country: result.country || '',
        website: root,
        source_url: result.url,
        description: (info.description || result.snippet || info.text).slice(0, 3000),
        email: info.emails[0] || null,
        phone: info.phones[0] || null,
        linkedin_url: info.linkedinUrls[0] || null,
        score,
        matched,
        buyerSignal: fit.buyerSignals.length > 0,
        evidence: {
          search_title: result.title,
          search_snippet: result.snippet,
          search_rank: result.rank,
          query: result.query,
          matched_terms: matched,
          buyer_signals: fit.buyerSignals,
          supplier_signals: fit.supplierSignals,
          portal_signals: fit.portalSignals,
          peer_manufacturer: fit.peerManufacturer,
          official_page: (info.description || info.text).slice(0, 500),
          emails: info.emails,
          phones: info.phones,
          linkedin_urls: info.linkedinUrls,
          contact_urls: info.contactLinks,
        },
      };
    }),
  );
  const valid = leads.filter(Boolean);
  if (!valid.length) return { count: 0, ...diagnostics };
  const statements = [];
  for (const lead of valid) {
    const dedupe = websiteDomain(lead.website) || normalizeCompany(lead.company_name);
    statements.push(
      env.DB.prepare(
        "INSERT INTO lead_candidates (id, project_id, job_id, company_name, normalized_name, country, website, industry, company_type, description, source, source_url, evidence_json, contact_name, contact_title, email, phone, linkedin_url, fit_score, priority, dedupe_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'free_web', ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(project_id, dedupe_key) DO UPDATE SET job_id = CASE WHEN lead_candidates.status IN ('imported','contacted') THEN lead_candidates.job_id ELSE excluded.job_id END, company_name = excluded.company_name, country = COALESCE(NULLIF(excluded.country, ''), lead_candidates.country), website = COALESCE(NULLIF(excluded.website, ''), lead_candidates.website), industry = COALESCE(NULLIF(excluded.industry, ''), lead_candidates.industry), description = COALESCE(NULLIF(excluded.description, ''), lead_candidates.description), evidence_json = CASE WHEN lead_candidates.source IN ('revor','customs_dataset') THEN lead_candidates.evidence_json ELSE excluded.evidence_json END, email = COALESCE(NULLIF(lead_candidates.email, ''), excluded.email), phone = COALESCE(NULLIF(lead_candidates.phone, ''), excluded.phone), linkedin_url = COALESCE(NULLIF(lead_candidates.linkedin_url, ''), excluded.linkedin_url), fit_score = MAX(lead_candidates.fit_score, excluded.fit_score), priority = CASE WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 80 THEN 'A' WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 65 THEN 'B' WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 50 THEN 'C' ELSE 'D' END, updated_at = datetime('now')",
      ).bind(
        crypto.randomUUID(),
        text(project.id, 100),
        jobId,
        lead.company_name,
        normalizeCompany(lead.company_name),
        lead.country || null,
        lead.website,
        text(project.category, 240) || null,
        lead.buyerSignal ? 'public buyer signal' : 'prospect',
        lead.description,
        lead.source_url,
        jsonText({ ...lead.evidence, diagnostics }),
        '公开联系页',
        lead.email,
        lead.phone || null,
        lead.linkedin_url,
        lead.score,
        priorityOf(lead.score),
        dedupe,
      ),
    );
  }
  await env.DB.batch(statements);
  return { count: valid.length, ...diagnostics };
}

async function syncDiscoveryJob(env: AgentEnv, jobId: string, force = false): Promise<void> {
  const job = (await env.DB.prepare('SELECT * FROM agent_jobs WHERE id = ?').bind(jobId).first()) as Record<
    string,
    unknown
  > | null;
  const customsCountRow = job
    ? ((await env.DB.prepare('SELECT COUNT(*) AS count FROM lead_candidates WHERE job_id = ? AND source = ?')
        .bind(jobId, 'customs_dataset')
        .first()) as { count?: number } | null)
    : null;
  if (!job || !job.remote_resource_id || !providerConfigured(env)) return;
  const lastSynced = Date.parse(String(job.last_synced_at || '').replace(' ', 'T') + 'Z');
  if (!force && Number.isFinite(lastSynced) && Date.now() - lastSynced < 3500) return;
  try {
    const resourceId = text(job.remote_resource_id, 200);
    let remoteStatus = '';
    try {
      const detail = await providerFetch(env, `/api/v2/prospect-lists/${encodeURIComponent(resourceId)}`);
      const webset = (detail.data.webset || detail.data) as Record<string, unknown>;
      remoteStatus = text(webset.status, 40);
    } catch {
      // Older API deployments expose list state through the items response.
    }
    const itemsResult = await providerFetch(
      env,
      `/api/v2/prospect-lists/${encodeURIComponent(resourceId)}/prospects?match=verified&detail=full&limit=10`,
    );
    remoteStatus = text(itemsResult.data.webset_status, 40) || remoteStatus;
    const items = Array.isArray(itemsResult.data.items)
      ? (itemsResult.data.items as Array<Record<string, unknown>>)
      : [];
    await upsertProviderItems(env, text(job.project_id, 100), jobId, items);

    let status = 'running';
    let error: string | null = null;
    if (remoteStatus === 'completed' || remoteStatus === 'ready') {
      status = 'completed';
    } else if (remoteStatus === 'failed' || remoteStatus === 'cancelled') {
      status = 'failed';
      error = `REVOR AI job ${remoteStatus}`;
    }
    await env.DB.prepare(
      `UPDATE agent_jobs
       SET status = ?, last_synced_at = datetime('now'), result_json = ?, error = ?,
           completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END
       WHERE id = ?`,
    )
      .bind(
        status,
        jsonText({
          remote_status: remoteStatus,
          item_count: items.length,
          customs_candidates: Number(customsCountRow?.count || 0),
          items_revision: itemsResult.data.items_revision || null,
          has_more: Boolean(itemsResult.data.has_more),
        }),
        error,
        status,
        jobId,
      )
      .run();
  } catch (error) {
    await env.DB.prepare(`UPDATE agent_jobs SET error = ?, last_synced_at = datetime('now') WHERE id = ?`)
      .bind(text(error instanceof Error ? error.message : error, 1000), jobId)
      .run();
  }
}

async function upsertProviderItems(
  env: AgentEnv,
  projectId: string,
  jobId: string,
  items: Array<Record<string, unknown>>,
): Promise<void> {
  if (!projectId || !items.length) return;
  const statements: D1PreparedStatement[] = [];
  for (const item of items) {
    const entity = (item.entity || {}) as Record<string, unknown>;
    const match = (item.match || {}) as Record<string, unknown>;
    const companyName = text(entity.name || item.name, 240);
    if (!companyName) continue;
    const website = text(entity.website || item.website, 500);
    const score = Math.max(0, Math.min(100, Number(match.score) || 0));
    const dedupe = websiteDomain(website) || normalizeCompany(companyName);
    const evidence = {
      provider_item_id: text(item.id, 200),
      match_status: text(match.status, 40),
      match_score: score,
      provisional: Boolean(item.provisional),
      entity,
      match: item.match || null,
      criteria: item.criteria || null,
      evaluations: item.evaluations || item.evaluation || null,
    };
    statements.push(
      env.DB.prepare(
        `INSERT INTO lead_candidates
          (id, project_id, job_id, company_name, normalized_name, country, website,
           industry, company_type, description, source, source_url, evidence_json,
           fit_score, priority, dedupe_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'revor', ?, ?, ?, ?, ?)
         ON CONFLICT(project_id, dedupe_key) DO UPDATE SET
           job_id = CASE
             WHEN lead_candidates.status IN ('imported','contacted') THEN lead_candidates.job_id
             ELSE excluded.job_id END,
           company_name = excluded.company_name,
           country = COALESCE(NULLIF(excluded.country, ''), lead_candidates.country),
           website = COALESCE(NULLIF(excluded.website, ''), lead_candidates.website),
           industry = COALESCE(NULLIF(excluded.industry, ''), lead_candidates.industry),
           company_type = COALESCE(NULLIF(excluded.company_type, ''), lead_candidates.company_type),
           description = COALESCE(NULLIF(excluded.description, ''), lead_candidates.description),
           source_url = COALESCE(NULLIF(excluded.source_url, ''), lead_candidates.source_url),
           evidence_json = excluded.evidence_json,
           fit_score = MAX(lead_candidates.fit_score, excluded.fit_score),
           priority = CASE
             WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 80 THEN 'A'
             WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 65 THEN 'B'
             WHEN MAX(lead_candidates.fit_score, excluded.fit_score) >= 50 THEN 'C'
             ELSE 'D' END,
           updated_at = datetime('now')`,
      ).bind(
        crypto.randomUUID(),
        projectId,
        jobId,
        companyName,
        normalizeCompany(companyName),
        text(entity.country || item.country, 160) || null,
        website || null,
        text(entity.industry || item.industry, 240) || null,
        text(entity.company_type || entity.type, 120) || null,
        text(entity.description, 3000) || null,
        text(entity.url || entity.source_url, 500) || null,
        jsonText(evidence),
        score,
        priorityOf(score),
        dedupe,
      ),
    );
  }
  if (statements.length) await env.DB.batch(statements);
}

async function listJobs(env: AgentEnv, url: URL): Promise<Response> {
  const projectId = text(url.searchParams.get('project_id'), 100);
  let sql = 'SELECT * FROM agent_jobs';
  const params: string[] = [];
  if (projectId) {
    sql += ' WHERE project_id = ?';
    params.push(projectId);
  }
  sql += ' ORDER BY created_at DESC LIMIT 30';
  const result = await env.DB.prepare(sql)
    .bind(...params)
    .all();
  return json({ data: result.results });
}

async function getJob(env: AgentEnv, id: string, refresh: boolean): Promise<Response> {
  if (refresh) await syncDiscoveryJob(env, id, true);
  const row = await env.DB.prepare('SELECT * FROM agent_jobs WHERE id = ?').bind(id).first();
  return row ? json({ data: row }) : json({ error: 'Job not found' }, 404);
}

async function listCandidates(env: AgentEnv, url: URL): Promise<Response> {
  const projectId = text(url.searchParams.get('project_id'), 100);
  const status = text(url.searchParams.get('status'), 60);
  let sql = `SELECT c.*, p.name AS project_name
    FROM lead_candidates c JOIN product_projects p ON p.id = c.project_id
    WHERE 1=1`;
  const params: string[] = [];
  if (projectId) {
    sql += ' AND c.project_id = ?';
    params.push(projectId);
  }
  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY c.fit_score DESC, c.created_at DESC LIMIT 200';
  const result = await env.DB.prepare(sql)
    .bind(...params)
    .all();
  return json({ data: result.results });
}

async function createManualCandidate(request: Request, env: AgentEnv): Promise<Response> {
  const body = await readJson(request);
  const projectId = text(body.project_id, 100);
  const companyName = text(body.company_name, 240);
  if (!projectId || !companyName) return json({ error: 'project_id and company_name required' }, 400);
  const project = await env.DB.prepare('SELECT id FROM product_projects WHERE id = ?').bind(projectId).first();
  if (!project) return json({ error: 'Product project not found' }, 404);
  const website = text(body.website, 500);
  const id = crypto.randomUUID();
  const dedupe = websiteDomain(website) || normalizeCompany(companyName);
  const score = Math.max(0, Math.min(100, Number(body.fit_score) || 50));
  await env.DB.prepare(
    `INSERT INTO lead_candidates
      (id, project_id, company_name, normalized_name, country, website, industry,
       contact_name, contact_title, email, phone, linkedin_url, source,
       source_url, evidence_json, fit_score, priority, dedupe_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?, ?, ?)
     ON CONFLICT(project_id, dedupe_key) DO UPDATE SET
       company_name = excluded.company_name,
       country = COALESCE(NULLIF(excluded.country, ''), lead_candidates.country),
       website = COALESCE(NULLIF(excluded.website, ''), lead_candidates.website),
       industry = COALESCE(NULLIF(excluded.industry, ''), lead_candidates.industry),
       contact_name = COALESCE(NULLIF(excluded.contact_name, ''), lead_candidates.contact_name),
       contact_title = COALESCE(NULLIF(excluded.contact_title, ''), lead_candidates.contact_title),
       email = COALESCE(NULLIF(excluded.email, ''), lead_candidates.email),
       phone = COALESCE(NULLIF(excluded.phone, ''), lead_candidates.phone),
       linkedin_url = COALESCE(NULLIF(excluded.linkedin_url, ''), lead_candidates.linkedin_url),
       updated_at = datetime('now')`,
  )
    .bind(
      id,
      projectId,
      companyName,
      normalizeCompany(companyName),
      text(body.country, 160) || null,
      website || null,
      text(body.industry, 240) || null,
      text(body.contact_name, 160) || null,
      text(body.contact_title, 200) || null,
      text(body.email, 240).toLowerCase() || null,
      text(body.phone, 80) || null,
      text(body.linkedin_url, 500) || null,
      text(body.source_url, 500) || null,
      jsonText({ source: 'manual' }),
      score,
      priorityOf(score),
      dedupe,
    )
    .run();
  return json(
    {
      id,
      data: await env.DB.prepare('SELECT * FROM lead_candidates WHERE project_id = ? AND dedupe_key = ?')
        .bind(projectId, dedupe)
        .first(),
    },
    201,
  );
}

async function updateCandidate(request: Request, env: AgentEnv, id: string): Promise<Response> {
  const body = await readJson(request);
  const current = (await env.DB.prepare('SELECT * FROM lead_candidates WHERE id = ?').bind(id).first()) as Record<
    string,
    unknown
  > | null;
  if (!current) return json({ error: 'Candidate not found' }, 404);
  const allowed = [
    'company_name',
    'country',
    'website',
    'industry',
    'company_type',
    'description',
    'contact_name',
    'contact_title',
    'email',
    'phone',
    'linkedin_url',
  ];
  const updates: string[] = [];
  const params: unknown[] = [];
  const changed: string[] = [];
  for (const field of allowed) {
    if (body[field] === undefined) continue;
    let value = text(body[field], field === 'description' ? 5000 : 500);
    if (field === 'email') {
      value = value.toLowerCase();
      if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        return json({ error: '邮箱格式不正确' }, 400);
      }
    }
    updates.push(`${field} = ?`);
    params.push(value || null);
    changed.push(field);
  }
  if (!updates.length) return json({ error: 'No editable fields supplied' }, 400);
  let manual: Record<string, unknown> = {};
  try {
    manual = JSON.parse(text(current.manual_fields_json, 20000) || '{}') as Record<string, unknown>;
  } catch {
    manual = {};
  }
  manual.fields = changed;
  manual.updated_at = new Date().toISOString();
  manual.source = 'human';
  updates.push('manual_fields_json = ?', `updated_at = datetime('now')`);
  params.push(jsonText(manual), id);
  await env.DB.prepare(`UPDATE lead_candidates SET ${updates.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();
  return json({
    data: await env.DB.prepare('SELECT * FROM lead_candidates WHERE id = ?').bind(id).first(),
    updated_fields: changed,
  });
}

async function reviewCandidate(request: Request, env: AgentEnv, id: string): Promise<Response> {
  const body = await readJson(request);
  const decision = text(body.decision, 20);
  if (!['approved', 'rejected', 'pending_review'].includes(decision)) {
    return json({ error: 'decision must be approved, rejected or pending_review' }, 400);
  }
  await env.DB.prepare(`UPDATE lead_candidates SET status = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(decision, id)
    .run();
  return json({ id, status: decision });
}

async function enrichCandidate(env: AgentEnv, id: string): Promise<Response> {
  const candidate = (await env.DB.prepare('SELECT * FROM lead_candidates WHERE id = ?').bind(id).first()) as Record<
    string,
    unknown
  > | null;
  if (!candidate) return json({ error: 'Candidate not found' }, 404);
  const domain = websiteDomain(candidate.website);
  if (!domain) return json({ error: '该候选没有可用的企业官网域名' }, 400);
  if (!providerConfigured(env)) {
    const root = 'https://' + domain + '/';
    const html = await fetchPublicText(root, 240000);
    let info = extractPublicPageInfo(html, root);
    if (!info.emails.length && info.contactLinks.length) {
      const extraPages = await Promise.all(info.contactLinks.map((u) => fetchPublicText(u, 180000)));
      if (extraPages.join(' ')) info = extractPublicPageInfo(html + ' ' + extraPages.join(' '), root);
    }
    const hasContact = info.emails.length > 0 || info.phones.length > 0 || info.linkedinUrls.length > 0;
    await env.DB.prepare(
      `UPDATE lead_candidates
       SET email = COALESCE(NULLIF(?, ''), email),
           phone = COALESCE(NULLIF(?, ''), phone),
           linkedin_url = COALESCE(NULLIF(?, ''), linkedin_url),
           contact_title = CASE WHEN ? = 1 THEN COALESCE(contact_title, '公开联系页') ELSE contact_title END,
           enrichment_status = ?, research_json = ?, enriched_at = datetime('now'),
           enrichment_error = NULL, updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(
        info.emails[0] || '',
        info.phones[0] || '',
        info.linkedinUrls?.[0] || '',
        hasContact ? 1 : 0,
        hasContact ? 'completed' : 'no_result',
        jsonText({
          source: 'free_web',
          website: root,
          description: info.description,
          emails: info.emails,
          phones: info.phones,
          linkedin_urls: info.linkedinUrls,
          contact_urls: info.contactLinks,
        }),
        id,
      )
      .run();
    return json({
      status: hasContact ? 'completed' : 'no_result',
      source: 'free_web',
      emails: info.emails,
      phones: info.phones,
    });
  }

  try {
    let result: Record<string, unknown> | null = null;
    const existingJob = text(candidate.enrichment_job_id, 200);
    if (existingJob && candidate.enrichment_status === 'running') {
      const poll = await providerFetch(env, `/api/v2/jobs/${encodeURIComponent(existingJob)}`);
      const jobItem = (poll.data.item || poll.data.job || poll.data) as Record<string, unknown>;
      const status = text(jobItem.status, 40);
      if (['succeeded', 'complete', 'completed', 'done'].includes(status)) {
        result = (jobItem.result || jobItem.output || jobItem) as Record<string, unknown>;
      } else if (['failed', 'cancelled'].includes(status)) {
        throw new Error(text(jobItem.error || jobItem.message, 500) || `REVOR AI job ${status}`);
      } else {
        return json({ status: 'running', job_id: existingJob });
      }
    } else {
      await env.DB.prepare(
        `UPDATE lead_candidates
         SET enrichment_status = 'running', enrichment_error = NULL, updated_at = datetime('now')
         WHERE id = ?`,
      )
        .bind(id)
        .run();
      const contactResult = await providerFetch(env, '/api/v2/research/contacts', {
        method: 'POST',
        headers: {
          Prefer: 'wait=20',
          'Idempotency-Key': `mint-contact-${id}-${Date.now()}`,
        },
        body: JSON.stringify({
          domain,
          positions: ['procurement', 'purchasing', 'supply chain', 'buyer', 'owner', 'director'],
          limit: 20,
          locale: 'en',
        }),
      });
      const job = (contactResult.data.job || contactResult.data.item || {}) as Record<string, unknown>;
      if (contactResult.status === 202) {
        const remoteJobId = text(job.id, 200);
        await env.DB.prepare(
          `UPDATE lead_candidates SET enrichment_job_id = ?, updated_at = datetime('now') WHERE id = ?`,
        )
          .bind(remoteJobId, id)
          .run();
        return json({ status: 'running', job_id: remoteJobId }, 202);
      }
      result = (job.result || contactResult.data.result || contactResult.data) as Record<string, unknown>;
    }

    const contacts = Array.isArray(result?.contacts) ? (result.contacts as Array<Record<string, unknown>>) : [];
    const best =
      contacts.slice().sort((a, b) => {
        const av = ['valid', 'verified'].includes(text(a.status, 30).toLowerCase()) ? 2 : 0;
        const bv = ['valid', 'verified'].includes(text(b.status, 30).toLowerCase()) ? 2 : 0;
        return bv - av;
      })[0] || null;
    if (!best) {
      await env.DB.prepare(
        `UPDATE lead_candidates
         SET enrichment_status = 'no_result', research_json = ?, enriched_at = datetime('now'),
             enrichment_job_id = NULL, updated_at = datetime('now')
         WHERE id = ?`,
      )
        .bind(jsonText(result), id)
        .run();
      return json({ status: 'no_result', data: result });
    }
    await env.DB.prepare(
      `UPDATE lead_candidates
       SET contact_name = ?, contact_title = ?, email = ?, linkedin_url = ?,
           enrichment_status = 'completed', research_json = ?, enriched_at = datetime('now'),
           enrichment_job_id = NULL, updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(
        text(best.full_name, 160) || null,
        text(best.position || best.title, 200) || null,
        text(best.email, 240).toLowerCase() || null,
        text(best.linkedin_url, 500) || null,
        jsonText(result),
        id,
      )
      .run();
    return json({ status: 'completed', contact: best });
  } catch (error) {
    const message = text(error instanceof Error ? error.message : error, 1000);
    await env.DB.prepare(
      `UPDATE lead_candidates
       SET enrichment_status = 'failed', enrichment_error = ?, updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(message, id)
      .run();
    return json({ error: message }, 502);
  }
}

async function promoteCandidate(env: AgentEnv, id: string): Promise<Response> {
  const candidate = (await env.DB.prepare('SELECT * FROM lead_candidates WHERE id = ?').bind(id).first()) as Record<
    string,
    unknown
  > | null;
  if (!candidate) return json({ error: 'Candidate not found' }, 404);
  if (candidate.imported_account_id) {
    return json({
      account_id: candidate.imported_account_id,
      contact_id: candidate.imported_contact_id,
      already_imported: true,
    });
  }
  const project = (await env.DB.prepare('SELECT * FROM product_projects WHERE id = ?')
    .bind(candidate.project_id)
    .first()) as Record<string, unknown> | null;
  if (!project) return json({ error: 'Project not found' }, 404);

  const company = text(candidate.company_name, 240);
  const email = text(candidate.email, 240).toLowerCase();
  const website = text(candidate.website, 500);
  let account = (await env.DB.prepare(
    `SELECT a.id FROM accounts a
     LEFT JOIN contacts c ON c.account_id = a.id
     WHERE lower(a.company_name) = lower(?)
        OR (? <> '' AND lower(COALESCE(a.website, '')) = lower(?))
        OR (? <> '' AND lower(COALESCE(c.email, '')) = lower(?))
     LIMIT 1`,
  )
    .bind(company, website, website, email, email)
    .first()) as { id?: string } | null;
  const accountId = account?.id || crypto.randomUUID();
  if (!account) {
    await env.DB.prepare(
      `INSERT INTO accounts
        (id, company_name, country, website, industry, description, source,
         source_ref, lead_score, status, tags)
       VALUES (?, ?, ?, ?, ?, ?, 'revor', ?, ?, 'active', ?)`,
    )
      .bind(
        accountId,
        company,
        text(candidate.country, 160) || null,
        website || null,
        text(candidate.industry, 240) || null,
        text(candidate.description, 3000) || null,
        `project:${candidate.project_id}`,
        Number(candidate.fit_score) || 0,
        `ai-${candidate.priority || 'C'}`,
      )
      .run();
  }

  let contact = email
    ? ((await env.DB.prepare('SELECT id FROM contacts WHERE account_id = ? AND lower(email) = lower(?) LIMIT 1')
        .bind(accountId, email)
        .first()) as { id?: string } | null)
    : null;
  const contactId = contact?.id || crypto.randomUUID();
  if (!contact) {
    await env.DB.prepare(
      `INSERT INTO contacts
        (id, account_id, full_name, title, email, phone, linkedin_url, email_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        contactId,
        accountId,
        text(candidate.contact_name, 160) || null,
        text(candidate.contact_title, 200) || null,
        email || null,
        text(candidate.phone, 80) || null,
        text(candidate.linkedin_url, 500) || null,
        candidate.enrichment_status === 'completed' ? 'verified' : 'unknown',
      )
      .run();
  }

  const existingOpp = await env.DB.prepare(
    `SELECT id FROM opportunities
     WHERE account_id = ? AND title LIKE ? LIMIT 1`,
  )
    .bind(accountId, `%${text(project.name, 80)}%`)
    .first();
  if (!existingOpp) {
    await env.DB.prepare(
      `INSERT INTO opportunities
        (id, account_id, primary_contact_id, stage_id, title, product_category, hs_code)
       VALUES (?, ?, ?, 'stage_new', ?, ?, ?)`,
    )
      .bind(
        crypto.randomUUID(),
        accountId,
        contactId,
        `${text(project.name, 160)} - AI 新线索`,
        text(project.category, 240) || null,
        text(project.hs_codes, 240) || null,
      )
      .run();
  }
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO activities
        (id, account_id, contact_id, type, subject, body, direction, metadata)
       VALUES (?, ?, ?, 'lead_discovered', 'AI 智能体候选线索',
               ?, 'in', ?)`,
    ).bind(
      crypto.randomUUID(),
      accountId,
      contactId,
      `由产品项目「${text(project.name, 160)}」导入`,
      jsonText({
        candidate_id: id,
        project_id: candidate.project_id,
        fit_score: candidate.fit_score,
        provider: candidate.source,
      }),
    ),
    env.DB.prepare(
      `UPDATE lead_candidates
       SET status = 'imported', imported_account_id = ?, imported_contact_id = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(accountId, contactId, id),
  ]);
  return json({ account_id: accountId, contact_id: contactId, imported: true }, 201);
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || 'there';
}

type DraftPersonalization = {
  variant: number;
  company: string;
  country: string;
  industry: string;
  role: string;
  product: string;
  evidence: string[];
};

function draftCopy(
  project: Record<string, unknown>,
  candidate: Record<string, unknown>,
  language: string,
): { subject: string; body: string; personalization: DraftPersonalization } {
  const product = text(project.category || project.name, 180);
  const country = text(candidate.country, 100);
  const industry = text(candidate.industry, 160);
  const contact = text(candidate.contact_name, 160);
  const company = text(candidate.company_name, 160);
  const role = text(candidate.contact_title, 160);
  const sender = text(project.sender_name, 100) || 'Mint Sales Team';
  const senderCompany = text(project.sender_company, 160) || text(project.name, 160);
  const value =
    text(project.value_proposition, 1200) ||
    `We can support ${product} requirements with specification matching, samples and delivery planning.`;
  let evidence: Record<string, unknown> = {};
  try {
    evidence = JSON.parse(text(candidate.evidence_json, 30000) || '{}') as Record<string, unknown>;
  } catch {
    evidence = {};
  }
  const evidenceLines = [
    text(evidence.import_activity, 240) && `import activity: ${text(evidence.import_activity, 240)}`,
    text(evidence.product_category, 240) && `current product scope: ${text(evidence.product_category, 240)}`,
    text(evidence.origin_countries, 240) && `existing sourcing: ${text(evidence.origin_countries, 240)}`,
    text(evidence.last_shipment_date, 80) && `latest shipment: ${text(evidence.last_shipment_date, 80)}`,
  ].filter(Boolean) as string[];
  const fingerprint = [...company].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const variant = fingerprint % 3;
  const evidenceText = evidenceLines.length ? evidenceLines.slice(0, 2).join('; ') : text(candidate.description, 260);
  const personalization: DraftPersonalization = {
    variant,
    company,
    country,
    industry,
    role,
    product,
    evidence: evidenceLines.slice(0, 4),
  };
  if (language === 'zh') {
    const hook = evidenceText
      ? `公开资料显示，贵公司目前涉及${industry || product}，${evidenceText}。`
      : `我们了解到贵公司在${country ? `${country}的` : ''}${industry || '相关'}领域开展业务。`;
    const subjects = [
      `关于 ${product} 合作的初步沟通`,
      `${company} 的 ${product} 供应方案`,
      `想和您确认 ${product} 的采购需求`,
    ];
    return {
      subject: subjects[variant],
      body: `${contact || '您好'}：\n\n${hook}\n\n我们目前提供 ${product} 的产品与供应支持。${value}\n\n${role ? `考虑到您负责${role}相关工作，` : ''}如果您方便，我可以根据您的规格、目标数量和交付市场，整理一份针对性的产品与报价建议。请问目前哪类规格最适合你们？\n\n顺祝商祺\n${sender}\n${senderCompany}`,
      personalization,
    };
  }
  const opening = evidenceText
    ? `Public information indicates that ${company} works with ${industry || product}. I also noticed ${evidenceText}.`
    : `I came across ${company} while researching ${industry || 'relevant'} companies${country ? ` in ${country}` : ''}.`;
  const subjects = [
    `A quick idea for ${product} at ${company}`,
    `Question about ${company}'s ${product} requirements`,
    `${product} supply for ${company}`,
  ];
  return {
    subject: subjects[variant],
    body: `Hi ${firstName(contact)},\n\nI’m ${sender} from ${senderCompany}. ${opening}\n\n${value}\n\n${role ? `As ${role}, y` : 'Y'}ou may be evaluating the right specification, quantity and delivery model. I can send a tailored ${product} proposal for your target market. What format or quantity are you currently considering?\n\nBest regards,\n${sender}\n${senderCompany}`,
    personalization,
  };
}

function normalizeWhatsAppNumber(phone: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  return digits.length >= 8 && digits.length <= 15 ? digits : '';
}

function whatsappCopy(project: Record<string, unknown>, candidate: Record<string, unknown>, language: string): string {
  const product = text(project.category || project.name, 180);
  const company = text(candidate.company_name, 160);
  const contact = firstName(text(candidate.contact_name, 160));
  const sender = text(project.sender_name, 100) || 'Mint Sales Team';
  const senderCompany = text(project.sender_company, 160) || text(project.name, 160);
  const value = text(project.value_proposition, 500);
  if (language === 'zh') {
    return `${contact === 'there' ? '您好' : contact + '，您好'}，我是 ${senderCompany} 的 ${sender}。我们关注到 ${company} 的 ${product} 业务，希望确认一下目前的采购规格、数量和目标市场。${value ? `\n\n${value}` : ''}\n\n如果方便，我可以整理一份针对性的产品与报价建议。`;
  }
  return `Hi ${contact === 'there' ? 'there' : contact}, this is ${sender} from ${senderCompany}. I’m reaching out regarding ${company}’s ${product} requirements. Could you share the specification, target quantity and delivery market you are considering?${value ? `\n\n${value}` : ''}\n\nI can prepare a tailored specification and quotation for you.`;
}

async function prepareWhatsApp(env: AgentEnv, candidateId: string): Promise<Response> {
  const candidate = (await env.DB.prepare(
    `SELECT c.*, p.name AS project_name, p.category, p.value_proposition,
            p.sender_name, p.sender_company, p.language AS project_language
     FROM lead_candidates c JOIN product_projects p ON p.id = c.project_id
     WHERE c.id = ?`,
  )
    .bind(candidateId)
    .first()) as Record<string, unknown> | null;
  if (!candidate) return json({ error: 'Candidate not found' }, 404);
  if (!candidate.imported_account_id || !candidate.imported_contact_id) {
    return json({ error: '请先把候选线索导入客户池' }, 409);
  }
  const number = normalizeWhatsAppNumber(text(candidate.phone, 80));
  if (!number) return json({ error: '该候选没有可用的国际电话号码' }, 409);
  const language = candidate.project_language === 'zh' ? 'zh' : 'en';
  const message = whatsappCopy(candidate, candidate, language);
  let draft = (await env.DB.prepare(
    `SELECT * FROM outreach_drafts
     WHERE candidate_id = ? AND channel = 'whatsapp' AND status = 'draft'
     ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(candidateId)
    .first()) as Record<string, unknown> | null;
  if (!draft) {
    const id = crypto.randomUUID();
    const subject = `WhatsApp - ${text(candidate.company_name, 160)}`;
    await env.DB.prepare(
      `INSERT INTO outreach_drafts
        (id, project_id, candidate_id, account_id, contact_id, channel, language,
         subject, body, personalization_json, status)
       VALUES (?, ?, ?, ?, ?, 'whatsapp', ?, ?, ?, ?, 'draft')`,
    )
      .bind(
        id,
        candidate.project_id,
        candidateId,
        candidate.imported_account_id,
        candidate.imported_contact_id,
        language,
        subject,
        message,
        jsonText({
          source: 'evidence_based_whatsapp',
          company: candidate.company_name,
          contact: candidate.contact_name,
          product: candidate.category || candidate.project_name,
        }),
      )
      .run();
    draft = (await env.DB.prepare('SELECT * FROM outreach_drafts WHERE id = ?').bind(id).first()) as Record<
      string,
      unknown
    >;
  }
  await env.DB.prepare(
    `INSERT INTO activities
      (id, account_id, contact_id, type, subject, body, direction, metadata)
     VALUES (?, ?, ?, 'whatsapp_opened', ?, ?, 'out', ?)`,
  )
    .bind(
      crypto.randomUUID(),
      candidate.imported_account_id,
      candidate.imported_contact_id,
      `WhatsApp outreach prepared for ${text(candidate.company_name, 160)}`,
      message,
      jsonText({
        draft_id: draft.id,
        channel: 'whatsapp',
        delivery_confirmation: 'manual',
      }),
    )
    .run();
  return json({
    draft,
    whatsapp_url: `https://wa.me/${number}?text=${encodeURIComponent(text(draft.body, 4000))}`,
    note: '打开 WhatsApp 后需人工确认并发送；系统只记录已准备和已打开。',
  });
}

async function candidateLinkedInLinks(env: AgentEnv, candidateId: string): Promise<Response> {
  const candidate = (await env.DB.prepare(
    `SELECT c.company_name, c.contact_name, c.contact_title, c.linkedin_url,
            p.name AS project_name, p.category
     FROM lead_candidates c JOIN product_projects p ON p.id = c.project_id
     WHERE c.id = ?`,
  )
    .bind(candidateId)
    .first()) as Record<string, unknown> | null;
  if (!candidate) return json({ error: 'Candidate not found' }, 404);
  const company = text(candidate.company_name, 160);
  const person = text(candidate.contact_name, 160);
  return json({
    verified_profile: text(candidate.linkedin_url, 500) || null,
    company_search: `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(company)}`,
    people_search: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent([person, company, candidate.contact_title].filter(Boolean).join(' '))}`,
    note: 'LinkedIn 需登录后人工核验。系统不会自动抓取或伪装登录。',
  });
}

async function createDraft(request: Request, env: AgentEnv, candidateId: string): Promise<Response> {
  const body = await readJson(request);
  const candidate = (await env.DB.prepare(
    `SELECT c.*, p.name AS project_name, p.category, p.value_proposition,
            p.sender_name, p.sender_company
     FROM lead_candidates c JOIN product_projects p ON p.id = c.project_id
     WHERE c.id = ?`,
  )
    .bind(candidateId)
    .first()) as Record<string, unknown> | null;
  if (!candidate) return json({ error: 'Candidate not found' }, 404);
  if (!candidate.imported_account_id || !candidate.imported_contact_id) {
    return json({ error: '请先把候选线索导入客户池' }, 409);
  }
  if (!text(candidate.email, 240)) {
    return json({ error: '该候选没有邮箱，请先补全联系人' }, 409);
  }
  const language = ['zh', 'en'].includes(text(body.language, 8)) ? text(body.language, 8) : 'en';
  const generated = draftCopy(candidate, candidate, language);
  const subject = text(body.subject, 300) || generated.subject;
  const draftBody = text(body.body, 12000) || generated.body;
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO outreach_drafts
      (id, project_id, candidate_id, account_id, contact_id, channel, language,
       subject, body, personalization_json, status)
     VALUES (?, ?, ?, ?, ?, 'email', ?, ?, ?, ?, 'draft')`,
  )
    .bind(
      id,
      candidate.project_id,
      candidateId,
      candidate.imported_account_id,
      candidate.imported_contact_id,
      language,
      subject,
      draftBody,
      jsonText(generated.personalization),
    )
    .run();
  const saved = await env.DB.prepare(
    `SELECT d.*, c.company_name, c.contact_name, c.email
     FROM outreach_drafts d JOIN lead_candidates c ON c.id = d.candidate_id
     WHERE d.id = ?`,
  )
    .bind(id)
    .first();
  return json({ data: saved }, 201);
}

async function updateDraft(request: Request, env: AgentEnv, id: string): Promise<Response> {
  const body = await readJson(request);
  const updates: string[] = [];
  const params: unknown[] = [];
  if (body.subject !== undefined) {
    const subject = text(body.subject, 300);
    if (!subject) return json({ error: 'subject cannot be empty' }, 400);
    updates.push('subject = ?');
    params.push(subject);
  }
  if (body.body !== undefined) {
    const draftBody = text(body.body, 12000);
    if (!draftBody) return json({ error: 'body cannot be empty' }, 400);
    updates.push('body = ?');
    params.push(draftBody);
  }
  if (!updates.length) return json({ id });
  updates.push(`updated_at = datetime('now')`);
  params.push(id);
  await env.DB.prepare(`UPDATE outreach_drafts SET ${updates.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();
  return json({
    data: await env.DB.prepare('SELECT * FROM outreach_drafts WHERE id = ?').bind(id).first(),
  });
}

async function listDrafts(env: AgentEnv, url: URL): Promise<Response> {
  const projectId = text(url.searchParams.get('project_id'), 100);
  let sql = `SELECT d.*, c.company_name, c.contact_name, c.email
    FROM outreach_drafts d JOIN lead_candidates c ON c.id = d.candidate_id WHERE 1=1`;
  const params: string[] = [];
  if (projectId) {
    sql += ' AND d.project_id = ?';
    params.push(projectId);
  }
  sql += ' ORDER BY d.created_at DESC LIMIT 100';
  const result = await env.DB.prepare(sql)
    .bind(...params)
    .all();
  return json({ data: result.results });
}

function emailHtml(body: string, email: string, baseUrl: string): string {
  const paragraphs = body
    .replace(
      /[<>&"']/g,
      (char) =>
        ({
          '<': '&lt;',
          '>': '&gt;',
          '&': '&amp;',
          '"': '&quot;',
          "'": '&#39;',
        })[char] || char,
    )
    .split(/\n{2,}/)
    .map((part) => `<p>${part.replace(/\n/g, '<br>')}</p>`)
    .join('');
  const unsubscribe = `${baseUrl.replace(/\/+$/, '')}/api/sales/unsubscribe?email=${encodeURIComponent(email)}`;
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1c2b22;max-width:640px">${paragraphs}
    <p style="margin-top:28px;font-size:11px;color:#7b8b84">If you do not wish to receive future messages,
    <a href="${unsubscribe}">unsubscribe here</a>.</p></div>`;
}

async function sendDraft(request: Request, env: AgentEnv, id: string): Promise<Response> {
  const body = await readJson(request);
  if (body.approved !== true) {
    return json({ error: '发送前必须明确审批 approved=true' }, 400);
  }
  const draft = (await env.DB.prepare(
    `SELECT d.*, c.email AS candidate_email, c.company_name, c.contact_name
     FROM outreach_drafts d JOIN lead_candidates c ON c.id = d.candidate_id
     WHERE d.id = ?`,
  )
    .bind(id)
    .first()) as Record<string, unknown> | null;
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (draft.channel !== 'email') return json({ error: 'Only email drafts can be sent through this endpoint' }, 409);
  if (draft.status === 'sent') return json({ error: 'Draft already sent' }, 409);
  const recipient = text(draft.candidate_email, 240).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return json({ error: '候选人缺少有效邮箱' }, 409);
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return json({ error: '邮件发送器尚未配置' }, 503);
  }
  const baseUrl = env.APP_BASE_URL || 'https://www.mint-gp.com';
  const fromName = (env.EMAIL_FROM_NAME || 'Mint Sales').replace(/["\r\n]/g, '');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${env.EMAIL_FROM}>`,
      to: [recipient],
      subject: text(draft.subject, 300),
      html: emailHtml(text(draft.body, 12000), recipient, baseUrl),
      text: `${text(draft.body, 12000)}\n\nUnsubscribe: ${baseUrl}/api/sales/unsubscribe?email=${encodeURIComponent(recipient)}`,
      tags: [
        { name: 'type', value: 'agent_outreach' },
        { name: 'project_id', value: text(draft.project_id, 50) },
      ],
    }),
  });
  const result = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const error = text(result.message || result.error, 1000) || `Resend ${response.status}`;
    await env.DB.prepare(`UPDATE outreach_drafts SET error = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(error, id)
      .run();
    return json({ error }, 502);
  }
  const messageId = text(result.id, 200);
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE outreach_drafts
       SET status = 'sent', approved_at = datetime('now'), sent_at = datetime('now'),
           message_id = ?, error = NULL, updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(messageId || null, id),
    env.DB.prepare(
      `UPDATE lead_candidates SET status = 'contacted', updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(draft.candidate_id),
    env.DB.prepare(
      `INSERT INTO email_events
        (id, contact_id, event_type, message_id, recipient, subject, metadata)
       VALUES (?, ?, 'sent', ?, ?, ?, ?)`,
    ).bind(
      crypto.randomUUID(),
      draft.contact_id,
      messageId || null,
      recipient,
      text(draft.subject, 300),
      jsonText({
        source: 'agent_draft',
        draft_id: id,
        project_id: draft.project_id,
        candidate_id: draft.candidate_id,
      }),
    ),
    env.DB.prepare(
      `INSERT INTO activities
        (id, account_id, contact_id, type, subject, body, direction, metadata)
       VALUES (?, ?, ?, 'email', ?, ?, 'out', ?)`,
    ).bind(
      crypto.randomUUID(),
      draft.account_id,
      draft.contact_id,
      text(draft.subject, 300),
      text(draft.body, 3000),
      jsonText({ source: 'agent_draft', draft_id: id, recipient }),
    ),
  ]);
  return json({ sent: true, message_id: messageId || null });
}

async function listCustomsData(env: AgentEnv, url: URL): Promise<Response> {
  const q = text(url.searchParams.get('q'), 160);
  const country = text(url.searchParams.get('country'), 120);
  const eligibility = text(url.searchParams.get('eligibility'), 20);
  const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit')) || 100, 500));
  let sql = `SELECT r.*, d.name AS dataset_name FROM customs_records r
    JOIN customs_datasets d ON d.id = r.dataset_id WHERE 1=1`;
  const params: unknown[] = [];
  if (q) {
    sql +=
      ' AND (r.company_name LIKE ? OR r.product_category LIKE ? OR r.hs_code LIKE ? OR r.business_description LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (country) {
    sql += ' AND r.country = ?';
    params.push(country);
  }
  if (eligibility) {
    sql += ' AND r.eligibility_status = ?';
    params.push(eligibility);
  }
  sql += ' ORDER BY r.last_shipment_date DESC LIMIT ?';
  params.push(limit);
  const data = await env.DB.prepare(sql)
    .bind(...params)
    .all();
  const datasets = await env.DB.prepare(
    `SELECT d.*,
       SUM(CASE WHEN r.eligibility_status = 'eligible' THEN 1 ELSE 0 END) AS eligible_count,
       SUM(CASE WHEN r.eligibility_status = 'review' THEN 1 ELSE 0 END) AS review_count,
       SUM(CASE WHEN r.eligibility_status = 'excluded' THEN 1 ELSE 0 END) AS excluded_count
     FROM customs_datasets d LEFT JOIN customs_records r ON r.dataset_id = d.id
     GROUP BY d.id ORDER BY d.updated_at DESC`,
  ).all();
  return json({ data: data.results, datasets: datasets.results });
}

async function importCustomsDataset(request: Request, env: AgentEnv): Promise<Response> {
  const body = await readJson(request);
  const records = Array.isArray(body.records) ? (body.records as Array<Record<string, unknown>>) : [];
  if (!records.length || records.length > 5000) {
    return json({ error: 'records must contain between 1 and 5000 rows' }, 400);
  }
  const datasetId = text(body.dataset_id, 100) || crypto.randomUUID();
  const datasetName = text(body.dataset_name, 200) || 'Customs import';
  await env.DB.prepare(
    `INSERT INTO customs_datasets (id, name, source_file, record_count, metadata, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, source_file = excluded.source_file,
       record_count = excluded.record_count, metadata = excluded.metadata, updated_at = datetime('now')`,
  )
    .bind(datasetId, datasetName, text(body.source_file, 500) || null, records.length, jsonText(body.metadata || {}))
    .run();
  const statements: D1PreparedStatement[] = [];
  for (const row of records) {
    const companyName = text(row.company_name, 240);
    if (!companyName) continue;
    const eligibility = ['eligible', 'review', 'excluded'].includes(text(row.eligibility_status, 20))
      ? text(row.eligibility_status, 20)
      : 'review';
    statements.push(
      env.DB.prepare(
        `INSERT INTO customs_records
          (id, dataset_id, company_name, normalized_name, country, product_category, hs_code,
           import_activity, origin_countries, last_shipment_date, import_quantity, priority, website,
           contact_name, contact_info, sales_notes, business_description, customer_segment, source_ref,
           confidence, eligibility_status, gap_notes, evidence_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(dataset_id, normalized_name) DO UPDATE SET
           company_name = excluded.company_name, country = excluded.country,
           product_category = excluded.product_category, hs_code = excluded.hs_code,
           import_activity = excluded.import_activity, origin_countries = excluded.origin_countries,
           last_shipment_date = excluded.last_shipment_date, import_quantity = excluded.import_quantity,
           priority = excluded.priority, website = excluded.website, contact_name = excluded.contact_name,
           contact_info = excluded.contact_info, sales_notes = excluded.sales_notes,
           business_description = excluded.business_description, customer_segment = excluded.customer_segment,
           source_ref = excluded.source_ref, confidence = excluded.confidence,
           eligibility_status = excluded.eligibility_status, gap_notes = excluded.gap_notes,
           evidence_json = excluded.evidence_json`,
      ).bind(
        crypto.randomUUID(),
        datasetId,
        companyName,
        normalizeCompany(companyName),
        text(row.country, 160) || null,
        text(row.product_category, 500) || null,
        text(row.hs_code, 500) || null,
        text(row.import_activity, 1000) || null,
        text(row.origin_countries, 500) || null,
        text(row.last_shipment_date, 80) || null,
        text(row.import_quantity, 500) || null,
        text(row.priority, 100) || null,
        text(row.website, 500) || null,
        text(row.contact_name, 240) || null,
        text(row.contact_info, 1200) || null,
        text(row.sales_notes, 5000) || null,
        text(row.business_description, 5000) || null,
        text(row.customer_segment, 1000) || null,
        text(row.source_ref, 500) || null,
        text(row.confidence, 160) || null,
        eligibility,
        text(row.gap_notes, 1000) || null,
        jsonText(row),
      ),
    );
  }
  if (statements.length) await env.DB.batch(statements);
  return json({ dataset_id: datasetId, imported: statements.length }, 201);
}

export async function resumeAgentJobs(env: AgentEnv): Promise<void> {
  const queued = await env.DB.prepare(
    `SELECT id FROM agent_jobs WHERE type = 'discovery' AND status = 'queued'
     ORDER BY created_at LIMIT 3`,
  ).all();
  for (const row of queued.results as Array<{ id: string }>) {
    await runDiscoveryJob(env, row.id);
  }
  const running = await env.DB.prepare(
    `SELECT id FROM agent_jobs
     WHERE type = 'discovery' AND status = 'running' AND remote_resource_id IS NOT NULL
       AND (last_synced_at IS NULL OR last_synced_at < datetime('now', '-20 seconds'))
     ORDER BY created_at LIMIT 5`,
  ).all();
  for (const row of running.results as Array<{ id: string }>) {
    await syncDiscoveryJob(env, row.id, true);
  }
}

export async function handleAgentRoute(
  request: Request,
  env: AgentEnv,
  path: string,
  method: string,
  ctx?: ExecutionContext,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (path === '/api/agent/overview' && method === 'GET') return overview(env);
  if (path === '/api/agent/customs' && method === 'GET') return listCustomsData(env, url);
  if (path === '/api/agent/customs/import' && method === 'POST') return importCustomsDataset(request, env);
  if (path === '/api/agent/provider' && method === 'GET') {
    return json({
      provider: 'revor',
      configured: providerConfigured(env),
      base_url: providerBase(env),
    });
  }
  if (path === '/api/agent/projects' && method === 'GET') return listProjects(env, url);
  if (path === '/api/agent/projects' && method === 'POST') return createProject(request, env);
  const projectMatch = path.match(/^\/api\/agent\/projects\/([\w-]+)$/);
  if (projectMatch && method === 'PUT') return updateProject(request, env, projectMatch[1]);

  if (path === '/api/agent/jobs' && method === 'GET') return listJobs(env, url);
  if (path === '/api/agent/jobs' && method === 'POST') return createDiscoveryJob(request, env, ctx);
  const jobMatch = path.match(/^\/api\/agent\/jobs\/([\w-]+)$/);
  if (jobMatch && method === 'GET') return getJob(env, jobMatch[1], false);
  const jobRefreshMatch = path.match(/^\/api\/agent\/jobs\/([\w-]+)\/refresh$/);
  if (jobRefreshMatch && method === 'POST') return getJob(env, jobRefreshMatch[1], true);

  if (path === '/api/agent/candidates' && method === 'GET') return listCandidates(env, url);
  if (path === '/api/agent/candidates' && method === 'POST') return createManualCandidate(request, env);
  const candidateEditMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)$/);
  if (candidateEditMatch && method === 'PUT') return updateCandidate(request, env, candidateEditMatch[1]);
  const reviewMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/review$/);
  if (reviewMatch && method === 'POST') return reviewCandidate(request, env, reviewMatch[1]);
  const enrichMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/enrich$/);
  if (enrichMatch && method === 'POST') return enrichCandidate(env, enrichMatch[1]);
  const promoteMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/promote$/);
  if (promoteMatch && method === 'POST') return promoteCandidate(env, promoteMatch[1]);
  const draftMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/draft$/);
  if (draftMatch && method === 'POST') return createDraft(request, env, draftMatch[1]);
  const whatsappMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/whatsapp$/);
  if (whatsappMatch && method === 'POST') return prepareWhatsApp(env, whatsappMatch[1]);
  const linkedinMatch = path.match(/^\/api\/agent\/candidates\/([\w-]+)\/linkedin-links$/);
  if (linkedinMatch && method === 'GET') return candidateLinkedInLinks(env, linkedinMatch[1]);

  if (path === '/api/agent/drafts' && method === 'GET') return listDrafts(env, url);
  const draftIdMatch = path.match(/^\/api\/agent\/drafts\/([\w-]+)$/);
  if (draftIdMatch && method === 'PUT') return updateDraft(request, env, draftIdMatch[1]);
  const sendMatch = path.match(/^\/api\/agent\/drafts\/([\w-]+)\/send$/);
  if (sendMatch && method === 'POST') return sendDraft(request, env, sendMatch[1]);

  return null;
}
