// Private dashboard at /admin: login, stats API, leads API, CSV export.
import { randomHex } from './db.js';
import {
  hasPassword, setPassword, checkPassword, lockedOut, recordFail,
  createSession, validSession, endSession,
} from './auth.js';
import { dashboardHtml, loginHtml } from './ui.js';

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

async function stats(env, url) {
  const { since, days } = rangeOf(url);
  const prev = since - (Date.now() - since);
  const one = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()) || {};

  const [totals, prevTotals, leadCount, prevLeads, spamCount, daily, sources, pages, countries, cities, orgs, devices, browsers, recent, live] = await Promise.all([
    one('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE ts > ?', since),
    one('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE ts > ? AND ts <= ?', prev, since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND status != 'spam'", since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND ts <= ? AND status != 'spam'", prev, since),
    one("SELECT COUNT(*) AS n FROM leads WHERE ts > ? AND status = 'spam'", since),
    all(env, `SELECT date(ts/1000 + ${PK_OFFSET}, 'unixepoch') AS day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
              FROM visits WHERE ts > ? GROUP BY day ORDER BY day`, since),
    all(env, "SELECT source AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? AND source != 'Internal' GROUP BY k ORDER BY n DESC LIMIT 12", since),
    all(env, 'SELECT path AS k, COUNT(*) AS n FROM visits WHERE ts > ? GROUP BY k ORDER BY n DESC LIMIT 12', since),
    all(env, "SELECT country AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? AND country != '' GROUP BY k ORDER BY n DESC LIMIT 12", since),
    all(env, "SELECT city || ', ' || region || ', ' || country AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? AND city != '' GROUP BY k ORDER BY n DESC LIMIT 12", since),
    all(env, "SELECT org AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? AND org != '' GROUP BY k ORDER BY n DESC LIMIT 12", since),
    all(env, 'SELECT device AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? GROUP BY k ORDER BY n DESC', since),
    all(env, 'SELECT browser || \' on \' || os AS k, COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ? GROUP BY k ORDER BY n DESC LIMIT 8', since),
    all(env, `SELECT visitor, MIN(ts) AS first, MAX(ts) AS last, COUNT(*) AS pages,
                (SELECT source FROM visits v2 WHERE v2.visitor = v.visitor AND v2.source != 'Internal' ORDER BY ts LIMIT 1) AS source,
                (SELECT referrer FROM visits v2 WHERE v2.visitor = v.visitor AND v2.referrer != '' ORDER BY ts LIMIT 1) AS referrer,
                MAX(city) AS city, MAX(region) AS region, MAX(country) AS country, MAX(org) AS org,
                MAX(device) AS device, MAX(browser) AS browser, MAX(os) AS os,
                GROUP_CONCAT(path, ' → ') AS journey
              FROM (SELECT * FROM visits WHERE ts > ? ORDER BY ts) v GROUP BY visitor ORDER BY last DESC LIMIT 60`, since),
    one('SELECT COUNT(DISTINCT visitor) AS n FROM visits WHERE ts > ?', Date.now() - 5 * 60e3),
  ]);

  return {
    days, since,
    visitors: totals.visitors || 0, views: totals.views || 0,
    prevVisitors: prevTotals.visitors || 0, prevViews: prevTotals.views || 0,
    leads: leadCount.n || 0, prevLeads: prevLeads.n || 0, spam: spamCount.n || 0,
    liveNow: live.n || 0,
    daily, sources, pages, countries, cities, orgs, devices, browsers, recent,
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
  return { visits: await all(env, 'SELECT ts, path, source, referrer, utm_source, utm_campaign FROM visits WHERE visitor = ? ORDER BY ts', v) };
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
