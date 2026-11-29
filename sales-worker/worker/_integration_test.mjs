// 本地集成测试台：用 node:sqlite 伪造 D1，直接驱动 Worker bundle 的真实 fetch handler。
// 绕过 workerd（本机 VC++ 运行库过旧导致 workerd 崩溃），但实测的是真实路由+鉴权+DB 联动。
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// ---------- D1 桩（映射 node:sqlite -> Cloudflare D1 接口） ----------
class D1Stmt {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.params = [];
  }
  bind(...p) {
    this.params = p;
    return this;
  }
  async all() {
    const rows = this.db.prepare(this.sql).all(...this.params);
    return { results: rows };
  }
  async first() {
    const r = this.db.prepare(this.sql).get(...this.params);
    return r === undefined ? null : r;
  }
  async run() {
    this.db.prepare(this.sql).run(...this.params);
    return { success: true, meta: {} };
  }
}
class D1 {
  constructor(db) {
    this.db = db;
  }
  prepare(sql) {
    return new D1Stmt(this.db, sql);
  }
  async batch(statements) {
    this.db.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.db.exec('COMMIT');
      return results;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

// ---------- 建库 + 跑 schema ----------
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../schema/schema.sql', import.meta.url), 'utf8'));

// 种入 open 追踪所需的 FK 数据（contact / campaign / step / enrollment）
db.prepare(`INSERT INTO accounts (id, company_name, country) VALUES ('a1','Seed Acct','US')`).run();
db.prepare(
  `INSERT INTO contacts (id, account_id, full_name, email) VALUES ('c1','a1','Jane Doe','jane@seed.com')`,
).run();
db.prepare(`INSERT INTO campaigns (id, name, status) VALUES ('cmp1','Seed Campaign','active')`).run();
db.prepare(
  `INSERT INTO campaign_steps (id, campaign_id, step_order, type, subject, body) VALUES ('s1','cmp1',1,'email','Subj','Body')`,
).run();
db.prepare(
  `INSERT INTO campaign_enrollments (id, campaign_id, contact_id, account_id, status) VALUES ('e1','cmp1','c1','a1','active')`,
).run();

const env = {
  DB: new D1(db),
  RESEND_API_KEY: 'test-resend-key',
  EMAIL_FROM: 'sales@mint-gp.com',
  EMAIL_FROM_NAME: 'Mint Sales',
  APP_BASE_URL: 'https://www.mint-gp.com',
  GITHUB_CLIENT_ID: 'REPLACE',
  GITHUB_CLIENT_SECRET: 'REPLACE',
  SESSION_SECRET: 'test-session-secret',
  HUNTER_API_KEY: undefined,
};

const { default: worker } = await import('./_bundle.mjs');
const BASE = 'http://localhost';
const AUTH = {
  Authorization: 'Bearer test-session-secret',
  'Content-Type': 'application/json',
};

let pass = 0,
  fail = 0;
function check(name, cond, extra = '') {
  if (cond) {
    pass++;
    console.log('  ✓', name, extra);
  } else {
    fail++;
    console.log('  ✗ FAIL:', name, extra);
  }
}
async function call(method, p, body, headers = {}) {
  const req = new Request(BASE + p, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const res = await worker.fetch(req, env);
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  else data = await res.text();
  if (res.status >= 500) console.log('   [5xx 错误体]', JSON.stringify(data));
  return { status: res.status, ct, data };
}

console.log('=== 1. 公开端点：打开追踪像素 ===');
{
  const r = await call('GET', '/api/sales/tracking/open?e=e1&s=s1&c=c1');
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('content-type=image/gif', r.ct.includes('image/gif'), `(${r.ct})`);
  check('gif 字节数约 42', r.data.length >= 35 && r.data.length <= 50, `(len=${r.data.length})`);
  // 验证已落库 email_events (opened)
  const ev = db.prepare("SELECT COUNT(*) c FROM email_events WHERE event_type='opened' AND step_id='s1'").get();
  check('open 事件已落库', ev.c === 1, `(c=${ev.c})`);
}
console.log('=== 2. 公开端点：退订页 ===');
{
  const r = await call('GET', '/api/sales/unsubscribe?email=test@example.com');
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('返回 HTML', r.ct.includes('text/html'), `(${r.ct})`);
  // 退订会标记 contacts (无该邮箱则仅页面)，这里验证端点可用即可
}
console.log('=== 3. 受保护：lead-sources (期望 6) ===');
{
  const r = await call('GET', '/api/sales/lead-sources', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const arr = r.data?.data;
  check('6 个线索来源', Array.isArray(arr) && arr.length === 6, `(len=${Array.isArray(arr) ? arr.length : '?'})`);
}
console.log('=== 4. 受保护：scoring-model (权重和=100) ===');
{
  const r = await call('GET', '/api/sales/prospecting/scoring-model', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const sum = (r.data?.weights || []).reduce((a, f) => a + (f.max || 0), 0);
  check('权重和=100', sum === 100, `(sum=${sum})`);
}
console.log('=== 5. 受保护：analytics/summary ===');
{
  const r = await call('GET', '/api/sales/analytics/summary', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('含 total_leads 数', typeof r.data?.total_leads === 'number', `(total_leads=${r.data?.total_leads})`);
}
console.log('=== 6. 受保护：campaigns 列表 ===');
{
  const r = await call('GET', '/api/sales/campaigns', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('返回 campaigns 数组', Array.isArray(r.data?.data), `(len=${r.data?.data?.length})`);
}
console.log('=== 7. 受保护：prospecting/search (发现+评分) ===');
{
  const r = await call(
    'POST',
    '/api/sales/prospecting/search',
    { source: 'customs', filters: { country: 'US', product: 'laminated' } },
    AUTH,
  );
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const leads = r.data?.leads || [];
  check('返回线索数组', Array.isArray(leads) && leads.length > 0, `(len=${leads.length})`);
  if (Array.isArray(leads) && leads[0]) {
    check('线索带 score', typeof leads[0].score === 'number', `(score=${leads[0].score})`);
    check('线索带 tier', typeof leads[0].tier === 'string', `(tier=${leads[0].tier})`);
  }
}
console.log('=== 8. 受保护：prospecting/discover-emails ===');
{
  const r = await call(
    'POST',
    '/api/sales/prospecting/discover-emails',
    {
      website: 'acmehygiene.com',
      contacts: [
        {
          first_name: 'Jane',
          last_name: 'Doe',
          title: 'Procurement',
          seniority: 'senior',
        },
      ],
    },
    AUTH,
  );
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const em = r.data?.emails || r.data;
  check('返回邮箱数组', Array.isArray(em), '');
  if (Array.isArray(em))
    check(
      '含 guessed/verified 状态',
      em.every((x) => ['verified', 'guessed', 'invalid'].includes(x.status)),
      '',
    );
}
console.log('=== 9. 受保护：leads/import (去重导入) ===');
{
  const before = db.prepare('SELECT COUNT(*) c FROM accounts').get().c;
  const r = await call(
    'POST',
    '/api/sales/leads/import',
    {
      leads: [
        {
          company_name: 'Integration Test Buyer Ltd',
          country: 'Germany',
          country_code: 'DE',
          website: 'itb.example.com',
          industry: 'Medical',
          product_category: 'laminated',
          hs_code: '5603.93',
          source_type: 'customs',
          source_ref: 'customs_data',
          contacts: [
            {
              first_name: 'Hans',
              last_name: 'Mueller',
              title: 'Buyer',
              email: 'hans@itb.example.com',
            },
          ],
        },
      ],
    },
    AUTH,
  );
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('imported=1', r.data?.imported === 1, `(imported=${r.data?.imported}, skipped=${r.data?.skipped})`);
  const after = db.prepare('SELECT COUNT(*) c FROM accounts').get().c;
  check('accounts 行数 +1', after === before + 1, `(${before}->${after})`);
  const acct = db
    .prepare("SELECT id, lead_score, source FROM accounts WHERE company_name='Integration Test Buyer Ltd'")
    .get();
  check('导入行含自动评分', acct && typeof acct.lead_score === 'number', `(score=${acct?.lead_score})`);
  check('导入行含来源', acct && acct.source === 'customs', `(${acct?.source})`);
  const contact = db.prepare('SELECT COUNT(*) c FROM contacts WHERE account_id=?').get(acct.id);
  check('自动建联系人', contact.c === 1, `(c=${contact.c})`);
  const opp = db.prepare('SELECT COUNT(*) c FROM opportunities WHERE account_id=?').get(acct.id);
  check('自动建商机', opp.c === 1, `(c=${opp.c})`);
}
console.log('=== 10. 鉴权：lead-sources 已公开，无 token 应 200 ===');
{
  const r = await call('GET', '/api/sales/lead-sources');
  check('HTTP 200', r.status === 200, `(${r.status})`);
}
console.log('=== 11. 鉴权：受保护端点无 token 应 401 ===');
{
  const r = await call('GET', '/api/sales/accounts');
  check('HTTP 401', r.status === 401, `(${r.status})`);
}
console.log('=== 11b. 鉴权：受保护端点错误 token 应 401 ===');
{
  const r = await call('GET', '/api/sales/accounts', null, {
    headers: { Authorization: 'Bearer wrong' },
  });
  check('HTTP 401', r.status === 401, `(${r.status})`);
}
console.log('=== 12. 路由：未知路径应 404 ===');
{
  const r = await call('GET', '/api/sales/nope', null, AUTH);
  check('HTTP 404', r.status === 404, `(${r.status})`);
}
console.log('=== 13. Phase 4: analytics/trends ===');
{
  const r = await call('GET', '/api/sales/analytics/trends?days=30', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const s = r.data?.series;
  check('series 长度=30', Array.isArray(s) && s.length === 30, `(len=${Array.isArray(s) ? s.length : '?'})`);
  const keys = ['leads', 'sent', 'opened', 'clicked', 'replied', 'unsubscribed', 'opps', 'won'];
  check(
    '每点含全部 8 指标',
    s && keys.every((k) => typeof s[0][k] === 'number'),
    `(keys=${s ? Object.keys(s[0] || {}).join(',') : ''})`,
  );
  const leadsSum = Array.isArray(s) ? s.reduce((a, x) => a + (x.leads || 0), 0) : 0;
  check('30 天线索合计>=1 (含种子账号)', leadsSum >= 1, `(sum=${leadsSum})`);
}
console.log('=== 14. Phase 4: analytics/roi ===');
{
  const r = await call('GET', '/api/sales/analytics/roi', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('attribution=any-touch', r.data?.attribution === 'any-touch', `(${r.data?.attribution})`);
  check('data 为数组', Array.isArray(r.data?.data), `(len=${r.data?.data?.length})`);
  const t = r.data?.totals;
  check(
    'totals 含 cost/sent/replied/won_value',
    t && ['cost', 'sent', 'replied', 'won_count', 'won_value', 'roi'].every((k) => k in t),
    '',
  );
  const seed = (r.data?.data || []).find((d) => d.id === 'cmp1');
  check('种子序列 cmp1 在结果中', !!seed, `(found=${!!seed})`);
  check('cmp1 roi=null (cost=0)', seed && seed.roi === null, `(roi=${seed?.roi})`);
}
console.log('=== 15. Phase 4: analytics/sources ===');
{
  const r = await call('GET', '/api/sales/analytics/sources', null, AUTH);
  check('HTTP 200', r.status === 200, `(${r.status})`);
  const d = r.data?.data;
  check('data 为数组且非空', Array.isArray(d) && d.length > 0, `(len=${Array.isArray(d) ? d.length : '?'})`);
  check(
    '每来源含 total/avg_score/reply_rate/conversion_rate',
    d &&
      d.length > 0 &&
      ['total', 'avg_score', 'reply_rate', 'conversion_rate'].every((k) => typeof d[0][k] === 'number'),
    '',
  );
  const customs = (d || []).find((x) => x.source === 'customs');
  check('含 customs 来源 (导入测试产生)', !!customs, `(found=${!!customs})`);
}

console.log('=== 16. 官网点击归因 + 询盘自动进入工作台 ===');
{
  const attribution = {
    anonymous_id: 'anon-website-test',
    page_path: '/en/products/sms-nonwoven-fabric/',
    locale: 'en',
    product_slug: 'sms-nonwoven-fabric',
    source: 'google',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'medical-sms-test',
    referrer_host: 'google.com',
    landing_page: 'https://www.mint-gp.com/en/products/sms-nonwoven-fabric/?utm_source=google',
  };
  const click = await call('POST', '/api/sales/webhooks/contact-click', {
    channel: 'whatsapp',
    target: 'https://wa.me/8618053308111',
    attribution,
  });
  check('联系点击 HTTP 202', click.status === 202, `(${click.status})`);
  const clickRow = db
    .prepare("SELECT * FROM website_events WHERE anonymous_id='anon-website-test' AND event_type='contact_click'")
    .get();
  check('WhatsApp 点击已落库', clickRow && clickRow.channel === 'whatsapp', `(channel=${clickRow?.channel})`);

  const realFetch = globalThis.fetch;
  let notifiedTo = null;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.resend.com')) {
      try {
        notifiedTo = (JSON.parse(opts?.body || '{}').to || [])[0] || null;
      } catch {}
      return new Response(JSON.stringify({ id: 're_inquiry' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return realFetch(url, opts);
  };
  const inquiry = await call('POST', '/api/sales/webhooks/inquiry', {
    name: 'Website Buyer',
    company: 'Website Buyer GmbH',
    email: 'buyer@website-test.example',
    country: 'Germany',
    product: 'SMS Nonwoven Fabric',
    product_slug: 'sms-nonwoven-fabric',
    quantity: '50000 pcs',
    message: 'Please quote medical SMS fabric.',
    request_id: 'inquiry-test-1',
    attribution,
  });
  globalThis.fetch = realFetch;
  check('询盘 HTTP 201', inquiry.status === 201, `(${inquiry.status})`);
  check(
    '询盘通知邮件已发送',
    inquiry.data?.email_notified === true && notifiedTo === 'sales@mint-gp.com',
    `(to=${notifiedTo})`,
  );
  const account = db.prepare("SELECT * FROM accounts WHERE company_name='Website Buyer GmbH'").get();
  check('自动创建客户', !!account, `(id=${account?.id})`);
  check('客户来源=google', account?.source === 'google', `(source=${account?.source})`);
  const contact = db.prepare("SELECT * FROM contacts WHERE email='buyer@website-test.example'").get();
  check('自动创建联系人', !!contact, `(id=${contact?.id})`);
  const opp = account
    ? db.prepare('SELECT COUNT(*) c FROM opportunities WHERE account_id=?').get(account.id)
    : { c: 0 };
  check('自动创建商机', opp.c === 1, `(c=${opp.c})`);
  const activity = account
    ? db.prepare("SELECT COUNT(*) c FROM activities WHERE account_id=? AND type='inquiry'").get(account.id)
    : { c: 0 };
  check('自动创建询盘活动', activity.c === 1, `(c=${activity.c})`);
  const linked = db
    .prepare(
      "SELECT contact_id FROM website_events WHERE anonymous_id='anon-website-test' AND event_type='contact_click'",
    )
    .get();
  check('历史点击已关联联系人', linked?.contact_id === contact?.id, `(linked=${linked?.contact_id})`);
  const websiteAnalytics = await call('GET', '/api/sales/analytics/website?days=30', null, AUTH);
  check('官网归因接口 HTTP 200', websiteAnalytics.status === 200, `(${websiteAnalytics.status})`);
  check(
    '官网归因含 1 个询盘',
    websiteAnalytics.data?.summary?.inquiries === 1,
    `(${websiteAnalytics.data?.summary?.inquiries})`,
  );
  check(
    '官网归因含 WhatsApp 点击',
    websiteAnalytics.data?.summary?.whatsapp_clicks === 1,
    `(${websiteAnalytics.data?.summary?.whatsapp_clicks})`,
  );
}

console.log('=== 17. send-now 测试模式 (testTo) 不污染真实买家 ===');
{
  // 准备：让种子入组 e1 成为"到期待发"
  db.prepare(
    "UPDATE campaign_enrollments SET next_step_at = datetime('now','-1 hour'), current_step = 0, status='active' WHERE id='e1'",
  ).run();
  // 拦截 Resend：记录实际收件人，避免真实外发
  const realFetch = globalThis.fetch;
  let resendTo = null,
    resendCalls = 0;
  globalThis.fetch = async (url, opts) => {
    if (typeof url === 'string' && url.includes('api.resend.com')) {
      resendCalls++;
      try {
        const b = JSON.parse(opts?.body || '{}');
        resendTo = (b.to || [])[0];
      } catch {}
      return new Response(JSON.stringify({ id: 're_' + resendCalls }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return realFetch(url, opts);
  };
  const r = await call('POST', '/api/sales/campaigns/cmp1/send-now', { testTo: 'safe-test@mint-gp.com' }, AUTH);
  globalThis.fetch = realFetch; // 还原，避免影响后续
  check('HTTP 200', r.status === 200, `(${r.status})`);
  check('mode=test', r.data?.mode === 'test', `(mode=${r.data?.mode})`);
  check('testTo 回显', r.data?.testTo === 'safe-test@mint-gp.com', `(${r.data?.testTo})`);
  check('Resend 收件人=testTo (非真实买家)', resendTo === 'safe-test@mint-gp.com', `(to=${resendTo})`);
  check('sent=1', r.data?.sent === 1, `(sent=${r.data?.sent})`);
  // 真实买家序列未被推进：current_step 仍为 0，status 仍 active
  const e = db.prepare("SELECT current_step, status FROM campaign_enrollments WHERE id='e1'").get();
  check('真实入组步骤未推进', e.current_step === 0, `(step=${e.current_step})`);
  check('真实入组状态未变', e.status === 'active', `(status=${e.status})`);
  // 未写入 sent 事件（测试模式不记录，避免污染打开率/退订统计）
  const ev = db.prepare("SELECT COUNT(*) c FROM email_events WHERE event_type='sent' AND enrollment_id='e1'").get();
  check('测试模式未落 sent 事件', ev.c === 0, `(c=${ev.c})`);
}
// ===== 18. Dashboard GitHub OAuth 登录路由（与 Decap 同一 OAuth App）=====
console.log('=== 18. Dashboard GitHub OAuth 登录 ===');
async function rawCall(method, p, headers = {}) {
  const req = new Request(BASE + p, { method, headers });
  const res = await worker.fetch(req, env);
  return { status: res.status, headers: res.headers, body: await res.text() };
}
{
  const auth = await rawCall('GET', '/api/sales/auth?redirect=/sales/');
  check('GET /api/sales/auth 返回 302', auth.status === 302, `(${auth.status})`);
  const loc = auth.headers.get('Location') || '';
  check('跳转 GitHub 授权页', loc.includes('github.com/login/oauth/authorize'), `(${loc.slice(0, 46)}...)`);
  const sc = auth.headers.get('Set-Cookie') || '';
  check(
    'auth 写入 state cookie(HttpOnly)',
    sc.includes('sales_oauth_state=') && sc.includes('HttpOnly'),
    `(len=${sc.length})`,
  );

  const logout = await rawCall('GET', '/api/sales/logout');
  check('GET /api/sales/logout 返回 200', logout.status === 200, `(${logout.status})`);
  const lc = logout.headers.get('Set-Cookie') || '';
  check(
    'logout 清除 sales_session Cookie',
    lc.includes('sales_session=') && lc.includes('Max-Age=0'),
    `(${lc.slice(0, 28)}...)`,
  );

  // 用本地按 SESSION_SECRET 签名的有效会话 Cookie 访问受保护端点应 200
  const { createHmac } = await import('node:crypto');
  const payload = Buffer.from(JSON.stringify({ sub: 'tester', exp: Date.now() + 86400000 }))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const sig = createHmac('sha256', 'test-session-secret').update(payload).digest('hex');
  const cookie = payload + '.' + sig;
  const authed = await rawCall('GET', '/api/sales/accounts?limit=1', {
    Cookie: 'sales_session=' + cookie,
  });
  check('有效会话 Cookie 访问受保护端点 200', authed.status === 200, `(${authed.status})`);

  // 篡改签名的 Cookie 应被拒绝（401）
  const badCookie = payload + '.' + 'deadbeef';
  const bad = await rawCall('GET', '/api/sales/accounts?limit=1', {
    Cookie: 'sales_session=' + badCookie,
  });
  check('签名错误的 Cookie 被拒 401', bad.status === 401, `(${bad.status})`);

  // 完全无凭证应 401
  const none = await rawCall('GET', '/api/sales/accounts?limit=1');
  check('无凭证访问受保护端点 401', none.status === 401, `(${none.status})`);
}
console.log('=== 19. AI 客户智能体：产品项目→候选→客户池→开发信 ===');
let agentProjectId = null;
let agentCandidateId = null;
let agentDraftId = null;
{
  const project = await call(
    'POST',
    '/api/sales/agent/projects',
    {
      name: 'Integration Pet Pads',
      category: 'Super absorbent pet pads',
      hs_codes: '4818.90',
      keywords: 'pet pads, puppy training pads',
      target_countries: 'Germany, France',
      buyer_types: 'importers, pet brands, retail chains',
      exclusions: 'suppliers and nonwoven mills',
      value_proposition: 'OEM sizing, private label and stable lead times.',
      sender_name: 'Integration Sales',
      sender_company: 'Mint Test',
    },
    AUTH,
  );
  check('创建产品项目 HTTP 201', project.status === 201, '(' + project.status + ')');
  agentProjectId = project.data?.id;
  check('项目返回 ID', typeof agentProjectId === 'string' && agentProjectId.length > 8, '');
  const listing = await call('GET', '/api/sales/agent/projects', null, AUTH);
  check('项目列表 HTTP 200', listing.status === 200, '(' + listing.status + ')');
  check(
    '项目列表包含新项目',
    (listing.data?.data || []).some((x) => x.id === agentProjectId),
    '',
  );
  const connector = await call(
    'POST',
    '/api/sales/agent/jobs',
    {
      project_id: agentProjectId,
      query: 'German pet pad importers and brands',
      count: 25,
    },
    AUTH,
  );
  check(
    '无匹配数据时免费任务完成且不伪造候选',
    connector.status === 202 &&
      connector.data?.data?.status === 'completed' &&
      connector.data?.data?.provider === 'free-web',
    '(' + connector.data?.data?.status + '/' + connector.data?.data?.provider + ')',
  );
  check(
    '未配置连接器不伪造候选',
    db.prepare('SELECT COUNT(*) c FROM lead_candidates WHERE project_id=?').get(agentProjectId).c === 0,
    '',
  );
  const manual = await call(
    'POST',
    '/api/sales/agent/candidates',
    {
      project_id: agentProjectId,
      company_name: 'Agent Buyer GmbH',
      country: 'Germany',
      website: 'https://agent-buyer.example',
      industry: 'Pet products',
      contact_name: 'Anna Buyer',
      contact_title: 'Procurement Manager',
      email: 'anna@agent-buyer.example',
      phone: '+49 123 456 7890',
      fit_score: 82,
    },
    AUTH,
  );
  check('手工加入候选 HTTP 201', manual.status === 201, '(' + manual.status + ')');
  agentCandidateId = manual.data?.data?.id;
  check('候选自动分级 A', manual.data?.data?.priority === 'A', '(' + manual.data?.data?.priority + ')');
  const editedCandidate = await call(
    'PUT',
    '/api/sales/agent/candidates/' + agentCandidateId,
    {
      industry: 'Pet products importer',
      contact_title: 'Head of Procurement',
      linkedin_url: 'https://www.linkedin.com/in/anna-buyer',
    },
    AUTH,
  );
  check(
    '人工补充候选信息成功',
    editedCandidate.status === 200 && editedCandidate.data?.data?.contact_title === 'Head of Procurement',
    '(' + editedCandidate.status + ')',
  );
  check('人工补充记录来源', (editedCandidate.data?.data?.manual_fields_json || '').includes('"source":"human"'), '');
  const approved = await call(
    'POST',
    '/api/sales/agent/candidates/' + agentCandidateId + '/review',
    { decision: 'approved' },
    AUTH,
  );
  check(
    '候选审核通过',
    approved.status === 200 && approved.data?.status === 'approved',
    '(' + approved.data?.status + ')',
  );
  const promoted = await call('POST', '/api/sales/agent/candidates/' + agentCandidateId + '/promote', {}, AUTH);
  check(
    '导入客户池 HTTP 201',
    promoted.status === 201 && promoted.data?.imported === true,
    '(' + promoted.status + ')',
  );
  check(
    '自动创建客户/联系人/商机',
    Boolean(
      promoted.data?.account_id &&
        promoted.data?.contact_id &&
        db.prepare('SELECT COUNT(*) c FROM opportunities WHERE account_id=?').get(promoted.data.account_id).c === 1,
    ),
    '',
  );
  const draft = await call(
    'POST',
    '/api/sales/agent/candidates/' + agentCandidateId + '/draft',
    { language: 'en' },
    AUTH,
  );
  check('生成开发信草稿 HTTP 201', draft.status === 201, '(' + draft.status + ')');
  agentDraftId = draft.data?.data?.id;
  check(
    '草稿包含公司/收件人回显',
    draft.data?.data?.company_name === 'Agent Buyer GmbH' && draft.data?.data?.email === 'anna@agent-buyer.example',
    '',
  );
  check('邮件草稿包含个性化依据', (draft.data?.data?.personalization_json || '').includes('Head of Procurement'), '');
  const linkedin = await call('GET', '/api/sales/agent/candidates/' + agentCandidateId + '/linkedin-links', null, AUTH);
  check(
    'LinkedIn 核验链接可用',
    linkedin.status === 200 && (linkedin.data?.verified_profile || linkedin.data?.people_search),
    '',
  );
  const whatsapp = await call('POST', '/api/sales/agent/candidates/' + agentCandidateId + '/whatsapp', {}, AUTH);
  check(
    'WhatsApp 个性化触达可用',
    whatsapp.status === 200 && (whatsapp.data?.whatsapp_url || '').startsWith('https://wa.me/491234567890'),
    '(' + whatsapp.status + ')',
  );
  check(
    'WhatsApp 草稿进入统一触达记录',
    whatsapp.data?.draft?.channel === 'whatsapp',
    '(' + whatsapp.data?.draft?.channel + ')',
  );
  const realFetch = globalThis.fetch;
  let agentSentTo = null;
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('api.resend.com')) {
      agentSentTo = JSON.parse(opts?.body || '{}').to?.[0] || null;
      return new Response(JSON.stringify({ id: 're_agent_test' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return realFetch(url, opts);
  };
  const sent = await call('POST', '/api/sales/agent/drafts/' + agentDraftId + '/send', { approved: true }, AUTH);
  globalThis.fetch = realFetch;
  check('审批后发送 HTTP 200', sent.status === 200 && sent.data?.sent === true, '(' + sent.status + ')');
  check('开发信发送到候选邮箱', agentSentTo === 'anna@agent-buyer.example', '(' + agentSentTo + ')');
  check(
    '草稿状态=已发送',
    db.prepare('SELECT status FROM outreach_drafts WHERE id=?').get(agentDraftId)?.status === 'sent',
    '',
  );
  check(
    '发送事件进入邮件追踪',
    db
      .prepare("SELECT COUNT(*) c FROM email_events WHERE event_type='sent' AND metadata LIKE ?")
      .get('%' + agentDraftId + '%').c === 1,
    '',
  );
}

console.log('=== 19b. 内部海关数据直接供 AI 匹配 ===');
{
  const imported = await call(
    'POST',
    '/api/sales/agent/customs/import',
    {
      dataset_name: 'Integration customs source',
      records: [
        {
          company_name: 'Customs Pet Buyer GmbH',
          country: 'Germany',
          product_category: 'super absorbent pet pads',
          hs_code: '4818.90',
          import_activity: '18 shipments',
          origin_countries: 'China',
          last_shipment_date: '2026-10-01',
          import_quantity: '36 tons',
          website: 'https://customs-pet.example',
          contact_name: 'Klaus Buyer',
          contact_info: 'klaus@customs-pet.example',
          business_description: 'Pet pad importer and private-label brand',
          customer_segment: 'Pet products importer',
          source_ref: 'integration customs file',
          confidence: 'A-有提单依据',
          eligibility_status: 'eligible',
        },
        {
          company_name: 'Customs Supplier Factory',
          country: 'Germany',
          product_category: 'super absorbent pet pads',
          hs_code: '4818.90',
          import_activity: 'supplier only',
          contact_info: 'sales@supplier.example',
          business_description: 'Manufacturer and supplier',
          customer_segment: 'manufacturer',
          source_ref: 'integration customs file',
          confidence: 'A-有提单依据',
          eligibility_status: 'excluded',
        },
      ],
    },
    AUTH,
  );
  check(
    '海关数据集导入 HTTP 201',
    imported.status === 201 && imported.data?.imported === 2,
    '(' + imported.status + '/' + imported.data?.imported + ')',
  );
  const search = await call('GET', '/api/sales/agent/customs?q=pet', null, AUTH);
  check(
    '海关数据可查询',
    search.status === 200 && (search.data?.data || []).some((x) => x.company_name === 'Customs Pet Buyer GmbH'),
    '',
  );
  const job = await call('POST', '/api/sales/agent/jobs', { project_id: agentProjectId, count: 25 }, AUTH);
  check(
    '无外部引擎时海关任务完成',
    job.status === 202 && job.data?.data?.status === 'completed',
    '(' + job.data?.data?.status + ')',
  );
  check('海关任务 provider=free-web', job.data?.data?.provider === 'free-web', '(' + job.data?.data?.provider + ')');
  const localCandidate = db
    .prepare("SELECT * FROM lead_candidates WHERE project_id=? AND company_name='Customs Pet Buyer GmbH'")
    .get(agentProjectId);
  check(
    '海关数据自动进入候选池',
    !!localCandidate && localCandidate.source === 'customs_dataset',
    '(' + localCandidate?.source + ')',
  );
  check(
    '海关排除记录未进入候选池',
    !db
      .prepare("SELECT id FROM lead_candidates WHERE project_id=? AND company_name='Customs Supplier Factory'")
      .get(agentProjectId),
    '',
  );
  const overview = await call('GET', '/api/sales/agent/overview', null, AUTH);
  check('总览显示海关数据计数', overview.data?.customs?.count === 2 && overview.data?.customs?.eligible === 1, '');
}

console.log('=== 19c. 免费公开搜索与官网抓取 ===');
{
  const webProject = await call(
    'POST',
    '/api/sales/agent/projects',
    {
      name: 'Free Web Packaging Project',
      category: 'industrial packaging machine',
      keywords: 'packaging machine, packaging equipment',
      target_countries: 'France',
      buyer_types: 'importer, distributor, buyer, manufacturer',
      exclusions: 'peer manufacturer, supplier',
      language: 'en',
    },
    AUTH,
  );
  const webEnv = {
    ...env,
    REVOR_API_KEY: undefined,
    DISABLE_PUBLIC_WEB: undefined,
    SERP_PROVIDER: 'serper',
    SERP_API_KEY: 'test-serp-key',
  };
  const serperQueries = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes('google.serper.dev/search')) {
      serperQueries.push(JSON.parse(opts?.body || '{}').q || '');
      return new Response(
        JSON.stringify({
          organic: [
            {
              title: 'SERP Packaging Buyer France',
              link: 'https://serp-packaging.example',
              snippet: 'Importer and distributor of packaging machinery in France contact sales.',
            },
            {
              title: 'Packaging Machinery Manufacturer',
              link: 'https://nonwoven-mill.example',
              snippet: 'We are a packaging machine manufacturer and factory.',
            },
            {
              title: 'Packaging Buyer Requests Directory',
              link: 'https://buyer-requests.example',
              snippet: 'B2B export portal with importer requests for packaging machinery.',
            },
            {
              title: 'Hygiene Products Manufacturer',
              link: 'https://hygiene-manufacturer.example',
              snippet: 'Manufacturer of hygiene products. Our procurement team buys packaging machinery and materials.',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (u.includes('bing.com/search?format=rss')) {
      const xml =
        '<?xml version="1.0"?><rss><channel><item><title>PackagingBuyer SAS - packaging machines</title><link>https://www.packagingbuyer.example/about</link><description>Importer and distributor of industrial packaging machines in France.</description></item></channel></rss>';
      return new Response(xml, {
        status: 200,
        headers: { 'content-type': 'application/rss+xml' },
      });
    }
    if (u === 'https://www.packagingbuyer.example/' || u === 'https://packagingbuyer.example/') {
      const html =
        '<html><head><title>PackagingBuyer | Industrial packing</title><meta property="og:site_name" content="PackagingBuyer SAS"><meta name="description" content="Importer and distributor of industrial packaging machines in France."></head><body><a href="/contact">Contact us</a><p>Procurement: buyer@packagingbuyer.example +33 1 23 45 67 89</p></body></html>';
      return new Response(html, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    }
    if (u === 'https://www.packagingbuyer.example/contact' || u === 'https://packagingbuyer.example/contact') {
      return new Response('<html><body>Contact buyer@packagingbuyer.example</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    }
    if (u === 'https://serp-packaging.example/') {
      return new Response(
        '<html><head><title>SERP Packaging Buyer</title><meta property="og:site_name" content="SERP Packaging Buyer SAS"><meta name="description" content="Importer and distributor of packaging machinery in France"></head><body><a href="/contact">Contact</a><a href="https://www.linkedin.com/company/serp-packaging">LinkedIn</a> sales@serp-packaging.example Updated 2026.11.06, Tel: +33 1 98 76 54 32</body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } },
      );
    }
    if (u === 'https://serp-packaging.example/contact') {
      return new Response('<html><body>sales@serp-packaging.example</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    }
    if (u === 'https://nonwoven-mill.example/') {
      return new Response(
        '<html><head><title>Packaging Machinery Manufacturer</title><meta name="description" content="We are a packaging machine manufacturer and factory."></head><body>Our factory produces packaging machinery. Tel: +86 21 5555 8899</body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } },
      );
    }
    if (u === 'https://buyer-requests.example/') {
      return new Response(
        '<html><head><title>Packaging Buyer Requests Directory</title><meta name="description" content="B2B export portal and importer requests for packaging machinery."></head><body>Browse buyer requests and supplier listings.</body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } },
      );
    }
    if (u === 'https://hygiene-manufacturer.example/') {
      return new Response(
        '<html><head><title>Hygiene Products Manufacturer</title><meta name="description" content="We are a manufacturer of hygiene products. Our procurement team buys packaging machinery and materials."></head><body>Contact purchasing for supplier qualification.</body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } },
      );
    }
    return realFetch(url, opts);
  };
  const req = new Request(BASE + '/api/sales/agent/jobs', {
    method: 'POST',
    headers: AUTH,
    body: JSON.stringify({ project_id: webProject.data.id, count: 5 }),
  });
  const res = await worker.fetch(req, webEnv);
  const body = await res.json();
  check(
    '免费公开搜索任务完成',
    res.status === 202 && body.data?.status === 'completed',
    '(' + body.data?.status + '/' + (body.data?.error || '') + ')',
  );
  check('免费任务 provider=free-web', body.data?.provider === 'free-web', '(' + body.data?.provider + ')');
  check('第三方 SERP 已被调用', (body.data?.result_json || '').includes('"serp_queries":2'), '');
  check(
    '搜索查询包含同行与门户排除词',
    serperQueries.length > 0 && serperQueries.every((q) => q.includes('-factory') && q.includes('-supplier')),
    '',
  );
  const webCandidate = db
    .prepare("SELECT * FROM lead_candidates WHERE project_id=? AND source='free_web'")
    .get(webProject.data.id);
  const serpCandidate = db
    .prepare("SELECT * FROM lead_candidates WHERE project_id=? AND website='https://serp-packaging.example/'")
    .get(webProject.data.id);
  check('公开搜索企业进入候选池', !!webCandidate, '(' + webCandidate?.company_name + ')');
  check(
    '第三方 SERP 结果进入候选池',
    !!db
      .prepare("SELECT id FROM lead_candidates WHERE project_id=? AND company_name='SERP Packaging Buyer SAS'")
      .get(webProject.data.id),
    '',
  );
  check(
    '同行制造商被过滤',
    !db
      .prepare("SELECT id FROM lead_candidates WHERE project_id=? AND website='https://nonwoven-mill.example/'")
      .get(webProject.data.id),
    '',
  );
  check(
    'B2B 门户被过滤',
    !db
      .prepare("SELECT id FROM lead_candidates WHERE project_id=? AND website='https://buyer-requests.example/'")
      .get(webProject.data.id),
    '',
  );
  check(
    '下游制造企业可作为买家',
    !!db
      .prepare("SELECT id FROM lead_candidates WHERE project_id=? AND website='https://hygiene-manufacturer.example/'")
      .get(webProject.data.id),
    '',
  );
  check(
    '官网公开邮箱已提取',
    serpCandidate?.email === 'sales@serp-packaging.example',
    '(' + serpCandidate?.email + ')',
  );
  check('日期不会被误识别为电话', serpCandidate?.phone === '+33 1 98 76 54 32', '(' + serpCandidate?.phone + ')');
  check(
    '官网 LinkedIn 链接已提取',
    serpCandidate?.linkedin_url === 'https://www.linkedin.com/company/serp-packaging',
    '(' + serpCandidate?.linkedin_url + ')',
  );
  if (serpCandidate) {
    const enrichReq = new Request(BASE + '/api/sales/agent/candidates/' + serpCandidate.id + '/enrich', {
      method: 'POST',
      headers: AUTH,
      body: '{}',
    });
    const enrichRaw = await worker.fetch(enrichReq, webEnv);
    const enrichBody = await enrichRaw.json();
    check(
      '免费官网联系人补全可用',
      enrichRaw.status === 200 && enrichBody.source === 'free_web',
      '(' + enrichRaw.status + '/' + enrichBody.source + ')',
    );
  }
  globalThis.fetch = realFetch;
}

console.log('=== 20. REVOR AI 连接器：发现与联系人补全 ===');
{
  const providerEnv = {
    ...env,
    REVOR_API_KEY: 'test-revor-key',
    REVOR_BASE_URL: 'https://mock.revor.example',
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.endsWith('/api/v2/prospect-lists')) {
      return new Response(
        JSON.stringify({
          ok: true,
          webset: { id: 'ws-test', status: 'queued' },
          preparation_job: { id: 'job-test', status: 'queued' },
        }),
        { status: 202, headers: { 'content-type': 'application/json' } },
      );
    }
    if (u.endsWith('/api/v2/prospect-lists/ws-test')) {
      return new Response(
        JSON.stringify({
          ok: true,
          webset: { id: 'ws-test', status: 'completed' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (u.includes('/api/v2/prospect-lists/ws-test/prospects')) {
      return new Response(
        JSON.stringify({
          ok: true,
          webset_status: 'completed',
          items: [
            {
              id: 'item-1',
              entity: {
                name: 'Revor Match GmbH',
                website: 'https://revor-match.example',
                industry: 'Pet products',
                country: 'Germany',
              },
              match: { status: 'full', score: 91 },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (u.endsWith('/api/v2/research/contacts')) {
      return new Response(
        JSON.stringify({
          ok: true,
          job: {
            status: 'succeeded',
            result: {
              contacts: [
                {
                  email: 'buyer@revor-match.example',
                  status: 'valid',
                  position: 'Head of Procurement',
                  full_name: 'Eva Buyer',
                  linkedin_url: 'https://linkedin.com/in/eva',
                },
              ],
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    return realFetch(url, opts);
  };
  const req = new Request(BASE + '/api/sales/agent/jobs', {
    method: 'POST',
    headers: AUTH,
    body: JSON.stringify({ project_id: agentProjectId, count: 25 }),
  });
  const res = await worker.fetch(req, providerEnv);
  const body = await res.json();
  check('连接器任务 HTTP 202', res.status === 202, '(' + res.status + ')');
  check('连接器任务完成', body.data?.status === 'completed', '(' + body.data?.status + ')');
  const found = db
    .prepare("SELECT * FROM lead_candidates WHERE project_id=? AND company_name='Revor Match GmbH'")
    .get(agentProjectId);
  check('连接器结果写入候选池', !!found, '(' + found?.id + ')');
  check(
    '连接器评分映射 91/A',
    found?.fit_score === 91 && found?.priority === 'A',
    '(' + found?.fit_score + '/' + found?.priority + ')',
  );
  const enrichReq = new Request(BASE + '/api/sales/agent/candidates/' + found.id + '/enrich', {
    method: 'POST',
    headers: AUTH,
    body: '{}',
  });
  const enrichRaw = await worker.fetch(enrichReq, providerEnv);
  const enrichRes = { status: enrichRaw.status, data: await enrichRaw.json() };
  check(
    '联系人补全 HTTP 200',
    enrichRes.status === 200 && enrichRes.data?.status === 'completed',
    '(' + enrichRes.status + '/' + enrichRes.data?.status + ')',
  );
  const enriched = db
    .prepare('SELECT email, contact_name, contact_title FROM lead_candidates WHERE id=?')
    .get(found.id);
  check(
    '联系人字段自动回填',
    enriched?.email === 'buyer@revor-match.example' && enriched?.contact_name === 'Eva Buyer',
    '(' + enriched?.email + ')',
  );
  globalThis.fetch = realFetch;
}

// 清理 bundle（测试产物，不入库；safe-delete 钩子可能拦截 rm，用 try 包住避免影响总结）
import { rmSync } from 'node:fs';
try {
  rmSync(new URL('./_bundle.mjs', import.meta.url), { force: true });
} catch {
  /* 忽略清理失败 */
}

console.log(`\n=== 结果: ${pass} 通过, ${fail} 失败 ===`);
process.exit(fail === 0 ? 0 : 1);
