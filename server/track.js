// Visit tracking. No cookies, no personal profiles: we keep the page, where the
// visitor came from, their approximate location and device, and a daily
// fingerprint (a one-way hash) so we can count unique visitors per day.
import { salt, sha256 } from './db.js';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|curl|wget|python|axios|node-fetch|go-http|monitor|uptime|scan|scrapy|httpclient|java\//i;
const OWN = /(^|\.)vellmarch\.com$|workers\.dev$/i;

export function isBot(ua) {
  return !ua || BOT.test(ua);
}

export function isPage(url, request) {
  if (request.method !== 'GET') return false;
  const p = url.pathname;
  if (p.startsWith('/admin') || p.startsWith('/api')) return false;
  if (p === '/' || p.endsWith('.html')) return true;
  return !/\.[a-z0-9]{2,5}$/i.test(p); // no file extension, e.g. /services
}

export function sourceOf(refHost, utmSource) {
  if (!refHost && !utmSource) return 'Direct';
  const h = (utmSource ? utmSource + '.' : refHost).toLowerCase();
  const map = [
    [/google\./, 'Google'], [/bing\./, 'Bing'], [/yahoo\./, 'Yahoo'], [/duckduckgo\./, 'DuckDuckGo'],
    [/linkedin\.|lnkd\.in/, 'LinkedIn'], [/facebook\.|fb\.|m\.me/, 'Facebook'], [/instagram\./, 'Instagram'],
    [/t\.co$|twitter\.|x\.com/, 'X / Twitter'], [/youtube\.|youtu\.be/, 'YouTube'], [/reddit\./, 'Reddit'],
    [/whatsapp\.|wa\.me/, 'WhatsApp'], [/mail\.|outlook\.|gmail/, 'Email'], [/chatgpt\.|openai\.|perplexity\.|claude\.ai|gemini\./, 'AI search'],
  ];
  for (const [re, name] of map) if (re.test(h)) return name;
  if (utmSource) return cap(utmSource);
  return h.replace(/^www\./, '');
}

function cap(s) { return String(s).slice(0, 40).replace(/^\w/, (c) => c.toUpperCase()); }

export function parseUA(ua = '') {
  const device = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /samsungbrowser/i.test(ua) ? 'Samsung'
    : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /windows/i.test(ua) ? 'Windows' : /iphone|ipad|ios/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android'
    : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  return { device, browser, os };
}

export function geo(request) {
  const cf = request.cf || {};
  return {
    country: cf.country || '', region: cf.region || '', city: cf.city || '',
    org: (cf.asOrganization || '').slice(0, 80),
    asn: cf.asn || null, tz: (cf.timezone || '').slice(0, 60),
  };
}

function cleanPath(pathname) {
  return (pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/').slice(0, 200);
}

async function visitorId(request, env, ua) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const day = new Date().toISOString().slice(0, 10);
  return (await sha256(ip + ua + day + (await salt(env)))).slice(0, 16);
}

export async function logVisit(request, env, url) {
  const ua = request.headers.get('user-agent') || '';
  if (isBot(ua)) return;
  const cookie = request.headers.get('cookie') || '';
  if (/(^|;\s*)vm_ignore=1/.test(cookie)) return; // the owner's own visits

  let refHost = '';
  const ref = request.headers.get('referer');
  if (ref) { try { refHost = new URL(ref).hostname; } catch (e) {} }
  if (OWN.test(refHost)) refHost = ''; // moving between our own pages
  const internal = ref && !refHost;

  const q = url.searchParams;
  const utm = { s: q.get('utm_source') || '', m: q.get('utm_medium') || '', c: q.get('utm_campaign') || '' };
  const visitor = await visitorId(request, env, ua);
  const g = geo(request);
  const u = parseUA(ua);
  const path = cleanPath(url.pathname);
  const lang = (request.headers.get('accept-language') || '').split(',')[0].trim().slice(0, 20);

  await env.DB.prepare(`INSERT INTO visits (ts, path, referrer, source, utm_source, utm_medium, utm_campaign,
      country, region, city, org, device, browser, os, visitor, asn, tz, lang) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(Date.now(), path, refHost.slice(0, 120), internal ? 'Internal' : sourceOf(refHost, utm.s),
      utm.s.slice(0, 60), utm.m.slice(0, 60), utm.c.slice(0, 80), g.country, g.region, g.city, g.org,
      u.device, u.browser, u.os, visitor, g.asn, g.tz, lang)
    .run();

  // Keep the database small: drop visits older than 400 days, now and then.
  if (Math.random() < 0.01) {
    await env.DB.prepare('DELETE FROM visits WHERE ts < ?').bind(Date.now() - 400 * 864e5).run();
  }
}

// The page reports back from inside the browser (js/main.js): it really loaded,
// how long it stayed open, how far it was scrolled, screen size, time zone.
// No cookies. It updates the visit that was just counted for this page.
export async function handleBeacon(request, env) {
  const ua = request.headers.get('user-agent') || '';
  if (isBot(ua)) return;
  const cookie = request.headers.get('cookie') || '';
  if (/(^|;\s*)vm_ignore=1/.test(cookie)) return;
  const text = (await request.text()).slice(0, 1000);
  let d;
  try { d = JSON.parse(text); } catch (e) { return; }
  const num = (x, max) => Math.max(0, Math.min(max, parseInt(x, 10) || 0));
  const str = (x, max) => String(x || '').replace(/[^\w\/+\-. x]/g, '').slice(0, max);
  const path = cleanPath(String(d.p || '/'));
  const visitor = await visitorId(request, env, ua);
  await env.DB.prepare(`UPDATE visits SET js = 1, secs = MAX(secs, ?), scroll = MAX(scroll, ?), screen = ?, ctz = ?, wd = ?,
      lang = COALESCE(NULLIF(?, ''), lang)
      WHERE id = (SELECT id FROM visits WHERE visitor = ? AND path = ? AND ts > ? ORDER BY ts DESC LIMIT 1)`)
    .bind(num(d.s, 7200), num(d.d, 100), str(d.w, 20), str(d.z, 60), d.wd ? 1 : 0, str(d.l, 20),
      visitor, path, Date.now() - 3 * 3600e3)
    .run();
}
