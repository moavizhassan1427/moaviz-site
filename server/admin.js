// Private dashboard at /admin: login, stats API, leads API, CSV export.
import { buildIntel, aiBrief } from './intel.js';
import { randomHex } from './db.js';
import {
  hasPassword, setPassword, checkPassword, lockedOut, recordFail,
  createSession, validSession, endSession,
} from './auth.js';
import { dashboardHtml, loginHtml } from './ui.js';
import { classify, networkType, isReal } from './classify.js';

const DAY = 864e5;
const PK_OFFSET = 5 * 3600; // show days in Pakistan time

function headers(nonce, extra = {}) {
  return {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex, nofollow',
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'strict-transport-security': 'max-age=31536000',
    'content-security-policy': `default-src 'self'; script-src 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
    ...extra,
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' },
  });
}

function page(html, nonce, status = 200, cookies = []) {
  const h = new Headers(headers(nonce));
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(html, { status, headers: h });
}

function redirect(to, cookies = []) {
  const h = new Headers({ location: to, 'cache-control': 'no-store' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 303, headers: h });
}

function sameOrigin(request, url, env) {
  const site = request.headers.get('sec-fetch-site');
  if (site === 'same-origin') return true;
  if (site && site !== 'none') return false;
  const o = request.headers.get('origin') || '';
  if (o === url.origin) return true;
  if (/^https:\/\/(www\.)?vellmarch\.com$/.test(o)) return true;
  return env.DEV === '1' && /^http:\/\/localhost:\d+$/.test(o);
}

export async function handleAdmin(request, env, url) {
  const nonce = randomHex(16);
  const path = url.pathname.replace(/\/+$/, '') || '/admin';
  const isPost = request.method === 'POST';

  if (isPost && !sameOrigin(request, url, env)) return new Response('Forbidden', { status: 403 });

  // ---------- First-time setup: create the password (only once) ----------
  if (!(await hasPassword(env))) {
    if (path === '/admin/setup' && isPost) {
      const country = (request.cf && request.cf.country) || '';
      if (country !== 'PK' && env.DEV !== '1') return page(loginHtml(nonce, 'setup', 'Setup is only allowed from Pakistan.'), nonce, 403);
      const form = await request.formData();
      const pw = String(form.get('password') || '');
      const pw2 = String(form.get('password2') || '');
      if (pw.length < 10) return page(loginHtml(nonce, 'setup', 'Use at least 10 characters.'), nonce, 400);
      if (pw !== pw2) return page(loginHtml(nonce, 'setup', "The two passwords don't match."), nonce, 400);
      await setPassword(env, pw);
      return redirect('/admin', await createSession(env));
    }
    return page(loginHtml(nonce, 'setup'), nonce);
  }

  // ---------- Login / logout ----------
  if (path === '/admin/login' && isPost) {
    if (await lockedOut(env, request)) return page(loginHtml(nonce, 'login', 'Too many wrong tries. Wait 15 minutes.'), nonce, 429);
    const form = await request.formData();
    if (await checkPassword(env, String(form.get('password') || ''))) {
      return redirect('/admin', await createSession(env));
    }
    await recordFail(env, request);
    return page(loginHtml(nonce, 'login', 'Wrong password.'), nonce, 401);
  }
  if (path === '/admin/logout' && isPost) {
    return redirect('/admin', [await endSession(env, request)]);
  }

  const authed = await validSession(env, request);
  if (!authed) {
    if (path.startsWith('/admin/api') || path.endsWith('.csv')) return json({ error: 'Not logged in' }, 401);
    return page(loginHtml(nonce, 'login'), nonce, path === '/admin' ? 200 : 401);
  }

  // ---------- Logged in ----------
  if (path === '/admin') return page(dashboardHtml(nonce), nonce);
  if (path === '/admin/api/stats') return json(await stats(env, url));
  if (path === '/admin/api/leads') return json(await leads(env, url));
  if (path === '/admin/api/visitor') return json(await visitor(env, url));
  if (path === '/admin/api/lead' && isPost) return json(await updateLead(env, request));
  if (path === '/admin/password' && isPost) {
    const form = await request.formData();
    const pw = String(form.get('password') || '');
    if (!(await checkPassword(env, String(form.get('current') || '')))) return json({ ok: false, error: 'Current password is wrong.' }, 400);
    if (pw.length < 10) return json({ ok: false, error: 'Use at least 10 characters.' }, 400);
    await setPassword(env, pw);
    return json({ ok: true });
  }
  if (path === '/admin/leads.csv') return csv(env);
  if (path === '/admin/api/brief' && isPost) {
    const body = await request.json().catch(() => ({}));
    return json(await aiBrief(env, { range: String(body.range || '7 days').slice(0, 20), data: body.data || {}, force: !!body.force }));
  }
  return json({ error: 'Not found' }, 404);
}

function rangeOf(url) {
  const d = url.searchParams.get('days');
  if (d === 'today') {
    const now = Date.now() + PK_OFFSET * 1000;
    return { since: now - (now % DAY) - PK_OFFSET * 1000, days: 1 };
  }
  const n = Math.min(Math.max(parseInt(d, 10) || 7, 1), 400);
  return { since: Date.now() - n * DAY, days: n };
}

async function all(env, sql, ...args) {
  const r = await env.DB.prepare(sql).bind(...args).all();
  return r.results || [];
}

const ROW_COLS = `ts, visitor, path, source, referrer, utm_source, utm_campaign, country, region, city, org,
  device, browser, os, js, secs, scroll, screen, ctz, tz, lang, asn, wd`;

// Turn page-view rows into one entry per visitor, sorted into person / unverified / bot / you.
function groupVisitors(rows) {
  const by = new Map();
  for (const r of rows) {
    let v = by.get(r.visitor);
    if (!v) {
      v = { visitor: r.visitor, first: r.ts, last: r.ts, pages: 0, paths: [], source: '', referrer: '', campaign: '',
        city: '', region: '', country: '', org: '', asn: null, device: '', browser: '', os: '', js: 0, wd: 0,
        secs: 0, scroll: 0, screen: '', ctz: '', tz: '', lang: '' };
      by.set(r.visitor, v);
    }
    v.last = Math.max(v.last, r.ts); v.first = Math.min(v.first, r.ts); v.pages++; v.paths.push(r.path); (v.stamps = v.stamps || []).push(r.ts);
    if (!v.source && r.source && r.source !== 'Internal') v.source = r.source;
    if (!v.referrer && r.referrer) v.referrer = r.referrer;
    if (!v.campaign && (r.utm_campaign || r.utm_source)) v.campaign = [r.utm_source, r.utm_campaign].filter(Boolean).join(' / ');
    for (const k of ['city', 'region', 'country', 'org', 'asn', 'device', 'browser', 'os', 'screen', 'ctz', 'tz', 'lang']) if (!v[k] && r[k]) v[k] = r[k];
    v.js = v.js || r.js || 0; v.wd = v.wd || r.wd || 0;
    v.secs += r.secs || 0; v.scroll = Math.max(v.scroll, r.scroll || 0);
  }
  const list = [...by.values()];
  for (const v of list) {
    if (!v.source) v.source = 'Direct';
    const c = classify(v);
    v.type = c.type; v.label = c.label; v.reason = c.reason; v.net = networkType(v.org);
    // Seconds on site: measured in the browser when we have it, else time between first and last page.
    // Without a measurement, add up the gaps between pages, each capped at 5 minutes (a long gap means they left and came back).
    let gaps = 0;
    const st = (v.stamps || []).sort((x, y) => x - y);
    for (let i = 1; i < st.length; i++) gaps += Math.min(st[i] - st[i - 1], 5 * 60e3);
    v.time = v.secs || Math.round(gaps / 1000);
    delete v.stamps;
    v.journey = v.paths.join(' → ').slice(0, 300);
    v.pathList = v.paths;
    delete v.paths;
    // A 'ghost': counted as real, but one page, page never reported back, no time measured. Almost always a script.
    v.ghost = v.type === 'unverified' && v.pages <= 1 && !v.js && !v.secs;
  }
  return list;
}

function topList(list, keyFn, limit = 12) {
  const m = new Map();
  for (const v of list) { const k = keyFn(v); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, limit);
}

async function stats(env, url) {
  const { since, days } = rangeOf(url);
  const prev = since - (Date.now() - since);
  const one = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()) || {};

  const [rows, prevRows, leadCount, prevLeads, spamCount, allLeads] = await Promise.all([
    all(env, `SELECT ${ROW_COLS} FROM visits WHERE ts > ? ORDER BY ts LIMIT 60000`, since),
    all(env, `SELECT ${ROW_COLS} FROM visits WHERE ts > ? AND ts <= ? ORDER BY ts LIMIT 60000`, prev, since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND status != 'spam'", since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND ts <= ? AND status != 'spam'", prev, since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND status = 'spam'", since),
    one("SELECT COUNT(*) AS n FROM leads WHERE status != 'spam' AND name NOT LIKE '%Test%' AND business NOT LIKE '%Test%'"),
  ]);

  const everyone = groupVisitors(rows);
  const counted = everyone.filter((v) => isReal(v.type));
  const real = counted.filter((v) => !v.ghost);
  const prevReal = groupVisitors(prevRows).filter((v) => isReal(v.type) && !v.ghost);
  const counts = { person: 0, unverified: 0, bot: 0, you: 0 };
  for (const v of everyone) counts[v.type]++;
  counts.ghost = everyone.filter((v) => v.ghost).length;

  // Pages opened by real visitors only.
  const realIds = new Set(real.map((v) => v.visitor));
  const realRows = rows.filter((r) => realIds.has(r.visitor));

  const pkDay = (ts) => new Date(ts + PK_OFFSET * 1000).toISOString().slice(0, 10);
  const dayMap = new Map();
  for (const v of real) { const d = pkDay(v.first); const e = dayMap.get(d) || { day: d, visitors: 0, views: 0 }; e.visitors++; e.views += v.pages; dayMap.set(d, e); }
  const daily = [...dayMap.values()].sort((a, b) => a.day.localeCompare(b.day));

  const timed = real.filter((v) => v.time > 0);
  const engaged = real.filter((v) => v.pages >= 2 || v.secs >= 30 || v.scroll >= 50).length;

  const intel = buildIntel(counted, everyone, leadCount.n || 0, allLeads.n || 0);
  for (const v of everyone) delete v.pathList;
  return {
    intel,
    days, since,
    visitors: real.length, views: realRows.length,
    prevVisitors: prevReal.length, prevViews: prevReal.reduce((a, v) => a + v.pages, 0),
    leads: leadCount.n || 0, prevLeads: prevLeads.n || 0, spam: spamCount.n || 0,
    liveNow: real.filter((v) => v.last > Date.now() - 5 * 60e3).length,
    counts, engaged,
    avgTime: timed.length ? Math.round(timed.reduce((a, v) => a + v.time, 0) / timed.length) : 0,
    daily,
    sources: topList(real, (v) => v.source),
    pages: topList(realRows.map((r) => ({ p: r.path })), (x) => x.p),
    countries: topList(real, (v) => v.country),
    cities: topList(real, (v) => v.city && [v.city, v.region, v.country].join(', ')),
    orgs: topList(real, (v) => v.org),
    devices: topList(real, (v) => v.device),
    browsers: topList(real, (v) => v.browser + ' on ' + v.os, 8),
    recent: everyone.sort((a, b) => b.last - a.last).slice(0, 2000),
  };
}

async function leads(env, url) {
  const showSpam = url.searchParams.get('spam') === '1';
  const rows = await all(env, `SELECT id, ts, name, business, email, phone, industry, interest, message, source, landing,
      country, region, city, org, status, spam_reason, notes FROM leads
      WHERE ${showSpam ? "status = 'spam'" : "status != 'spam'"} ORDER BY ts DESC LIMIT 500`);
  return { leads: rows };
}

async function visitor(env, url) {
  const v = String(url.searchParams.get('v') || '').replace(/[^a-f0-9]/g, '').slice(0, 16);
  return { visits: await all(env, 'SELECT ts, path, source, referrer, utm_source, utm_campaign, js, secs, scroll FROM visits WHERE visitor = ? ORDER BY ts', v) };
}

const STATUSES = ['new', 'contacted', 'demo sent', 'won', 'lost', 'spam'];
async function updateLead(env, request) {
  const body = await request.json().catch(() => ({}));
  const id = parseInt(body.id, 10);
  if (!id) return { ok: false };
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return { ok: false };
    await env.DB.prepare('UPDATE leads SET status = ? WHERE id = ?').bind(body.status, id).run();
  }
  if (body.notes !== undefined) {
    await env.DB.prepare('UPDATE leads SET notes = ? WHERE id = ?').bind(String(body.notes).slice(0, 5000), id).run();
  }
  if (body.delete === true) {
    await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
  }
  return { ok: true };
}

async function csv(env) {
  const rows = await all(env, `SELECT id, datetime(ts/1000 + ${PK_OFFSET}, 'unixepoch') AS time_pkt, name, business, email, phone, industry,
      interest, message, source, landing, city, region, country, org, status, notes FROM leads WHERE status != 'spam' ORDER BY ts DESC`);
  const cols = rows.length ? Object.keys(rows[0]) : ['id'];
  const esc = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const out = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n');
  return new Response(out, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="vellmarch-leads.csv"',
      'cache-control': 'no-store',
    },
  });
}
