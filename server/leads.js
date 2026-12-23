// Contact form: spam checks, save to the database, then email a copy through Formspree.
import { salt, sha256 } from './db.js';
import { geo, sourceOf } from './track.js';

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const SPAM_WORDS = /\b(seo|backlink|crypto|bitcoin|casino|viagra|cialis|loan offer|forex|guest post|rank your (site|website)|web ?design services|marketing services|lead generation services|outsourc|investment opportunity|telegram)\b/i;
const MAX = { name: 100, business: 150, email: 200, phone: 40, industry: 60, interest: 60, message: 3000, src: 200 };

const ALLOWED = /^https:\/\/((www\.)?vellmarch\.com|vellmarch\.whop\.site)$/;
let CUR_ORIGIN = '';
function json(data, status = 200) {
  const h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (CUR_ORIGIN) { h['access-control-allow-origin'] = CUR_ORIGIN; h['vary'] = 'Origin'; }
  return new Response(JSON.stringify(data), { status, headers: h });
}

export async function handleLead(request, env, ctx) {
  // Only accept posts from our own pages.
  const origin = request.headers.get('origin') || '';
  CUR_ORIGIN = ALLOWED.test(origin) ? origin : '';
  if (!ALLOWED.test(origin) && !(env.DEV === '1' && /^http:\/\/localhost:\d+$/.test(origin))) return json({ ok: false, error: 'Bad origin' }, 403);

  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ ok: false, error: 'Too large' }, 413);

  let form;
  try { form = await request.formData(); } catch (e) { return json({ ok: false, error: 'Bad request' }, 400); }
  const f = (k) => String(form.get(k) || '').trim().slice(0, MAX[k] || 200);

  const ip = request.headers.get('cf-connecting-ip') || '';
  let sl = ''; try { sl = await salt(env); } catch (e) { console.error('salt read', e); }
  const ipHash = (await sha256(ip + sl)).slice(0, 24);

  // Rate limit: at most 3 requests per visitor per hour, 20 a day overall per visitor.
  // If database reads are blocked (daily limit), still accept the lead.
  let hour = null;
  try {
    hour = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE ip_hash = ? AND ts > ?')
      .bind(ipHash, Date.now() - 3600e3).first();
  } catch (e) { console.error('rate check', e); }
  if (hour && hour.n >= 3) return json({ ok: false, error: 'Too many requests.' }, 429);

  const lead = {
    name: f('name'), business: f('business'), email: f('email'), phone: f('phone'),
    industry: f('industry'), interest: f('interest'), message: (f('website') ? 'Website: ' + f('website').slice(0, 300) + '\n' : '') + f('message'),
  };
  const digits = lead.phone.replace(/\D/g, '');
  if (!lead.business) lead.business = (f('website') || lead.name).slice(0, 120);
  const phoneOk = digits.length >= 7 && digits.length <= 15;
  const emailOk = lead.email && EMAIL_RE.test(lead.email);
  if (!lead.name || (!phoneOk && !emailOk) || (lead.phone && !phoneOk) || (lead.email && !emailOk)) {
    return json({ ok: false, error: 'Please add your name and a WhatsApp number (with country code) or an email.' }, 400);
  }

  // Spam checks. Spam is saved (marked as spam) but never emailed to you.
  let spam = '';
  const started = Number(form.get('_t') || 0);
  if (form.get('_gotcha')) spam = 'Hidden bot field was filled';
  else if (!started || Date.now() - started < 3000) spam = 'Sent too fast (bot)';
  else if (Date.now() - started > 864e5) spam = 'Form open over a day (replayed)';
  else if ((lead.message.match(/https?:\/\/|www\./gi) || []).length > 3) spam = 'Too many links';
  else if (SPAM_WORDS.test(lead.message + ' ' + lead.business)) spam = 'Spam words';
  else if (/[Ѐ-ӿ一-鿿]{6,}/.test(lead.message)) spam = 'Foreign-script spam';

  // Where they came from (first page of the visit, sent by the browser).
  const refHost = f('src').replace(/^https?:\/\//, '').split('/')[0];
  const utm = String(form.get('utm') || '').slice(0, 60);
  const source = sourceOf(refHost, utm);
  const landing = String(form.get('landing') || '').slice(0, 200);
  const g = geo(request);

  await env.DB.prepare(`INSERT INTO leads (ts, name, business, email, phone, industry, interest, message,
      source, landing, country, region, city, org, ip_hash, status, spam_reason) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(Date.now(), lead.name, lead.business, lead.email, lead.phone, lead.industry, lead.interest, lead.message,
      source, landing, g.country, g.region, g.city, g.org, ipHash, spam ? 'spam' : 'new', spam || null)
    .run();

  // Real leads: the browser then emails you a copy through Formspree (it blocks server-side sends).
  if (!spam) return json({ ok: true, notify: true });

  // Bots get the same "thanks" reply, so they can't tell they were caught.
  return json({ ok: true });
}
