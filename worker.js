// Vellmarch website server (Cloudflare Worker).
// - Sends visitors on the old workers.dev address to vellmarch.com
// - /api/lead: the contact form (spam checks, saved to the dashboard, emailed to you)
// - /admin: your private dashboard (leads + visitors)
// - Counts page visits (no cookies) for the dashboard
// - Demos page: hides the call recording player until /demo-hvac-call.mp3 exists
import { ensureDb } from './server/db.js';
import { logVisit, isPage, handleBeacon } from './server/track.js';
import { handleLead } from './server/leads.js';
import { handleAdmin } from './server/admin.js';
import { skillPage, SKILL_PATH } from './server/skillpage.js';

const DOMAIN = 'https://vellmarch.com';
const AUDIO_PATH = '/demo-hvac-call.mp3';
const BLOCKED = /^\/(server|functions|\.git|wrangler|worker\.js|README|CHATBOT\.md|\.assetsignore|\.gitignore)/i;

const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'strict-transport-security': 'max-age=31536000',
  'permissions-policy': 'camera=(), geolocation=()',
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.hostname.endsWith('.workers.dev')) {
      return Response.redirect(DOMAIN + url.pathname + url.search, 301);
    }
    if (url.pathname === '/services' || url.pathname === '/services.html') {
      return Response.redirect(DOMAIN + '/pricing' + url.search, 301);
    }
    if (/^\/(library|skill|claude-skills\/all)(\.html|\/)?$/.test(url.pathname)) {
      return Response.redirect(DOMAIN + '/claude-skills' + url.search, 301);
    }
    if (BLOCKED.test(url.pathname)) return new Response('Not found', { status: 404 });

    const hasDb = !!env.DB;
    if (hasDb && (url.pathname.startsWith('/admin') || url.pathname === '/api/lead' || isPage(url, request))) {
      try { await ensureDb(env); } catch (e) { console.error('db init', e); }
    }

    if (url.pathname === '/api/v') {
      if (request.method !== 'POST' || !hasDb) return new Response(null, { status: 204 });
      try { await ensureDb(env); await handleBeacon(request, env); } catch (e) { console.error('beacon', e); }
      return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
    }

    if (url.pathname === '/api/lead') {
      if (request.method === 'OPTIONS') {
        const o = request.headers.get('origin') || '';
        const ok = /^https:\/\/((www\.)?vellmarch\.com|vellmarch\.whop\.site)$/.test(o);
        return new Response(null, { status: 204, headers: ok ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400', 'vary': 'Origin' } : {} });
      }
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!hasDb) return new Response(JSON.stringify({ ok: false, error: 'Not ready' }), { status: 503 });
      return handleLead(request, env, ctx);
    }

    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      if (!hasDb) return new Response('Dashboard database is not connected yet.', { status: 503 });
      return handleAdmin(request, env, url);
    }

    let page = request.method === 'GET' && SKILL_PATH.test(url.pathname) && !url.pathname.startsWith('/claude-skills/files/') ? await skillPage(url, env) : null;
    if (!page) page = await env.ASSETS.fetch(request);
    const type = page.headers.get('content-type') || '';
    const isHtml = page.ok && type.includes('text/html');

    if (isHtml && hasDb && isPage(url, request)) {
      ctx.waitUntil(logVisit(request, env, url).catch((e) => console.error('visit', e)));
    }

    if (isHtml && /^\/demos(\.html|\/)?$/.test(url.pathname)) {
      const audio = await env.ASSETS.fetch(new Request(new URL(AUDIO_PATH, request.url), { method: 'HEAD' }));
      if (!audio.ok) {
        page = new HTMLRewriter().on('[data-demo-audio]', { element(el) { el.remove(); } }).transform(page);
      }
    }

    if (!isHtml) return page;
    const res = new Response(page.body, page);
    for (const [k, v] of Object.entries(SECURITY)) res.headers.set(k, v);
    return res;
  },
};
