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
  };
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
  const ip = request.headers.get('cf-connecting-ip') || '';
  const day = new Date().toISOString().slice(0, 10);
  const visitor = (await sha256(ip + ua + day + (await salt(env)))).slice(0, 16);
  const g = geo(request);
  const u = parseUA(ua);
  const path = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';

  await env.DB.prepare(`INSERT INTO visits (ts, path, referrer, source, utm_source, utm_medium, utm_campaign,
      country, region, city, org, device, browser, os, visitor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(Date.now(), path.slice(0, 200), refHost.slice(0, 120), internal ? 'Internal' : sourceOf(refHost, utm.s),
      utm.s.slice(0, 60), utm.m.slice(0, 60), utm.c.slice(0, 80), g.country, g.region, g.city, g.org,
      u.device, u.browser, u.os, visitor)
    .run();

  // Keep the database small: drop visits older than 400 days, now and then.
  if (Math.random() < 0.01) {
    await env.DB.prepare('DELETE FROM visits WHERE ts < ?').bind(Date.now() - 400 * 864e5).run();
  }
}
