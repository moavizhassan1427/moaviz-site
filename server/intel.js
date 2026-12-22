// Visitor intelligence: buying-intent score, behaviour type, funnel, golden hours,
// channel quality, page leaks, achievements and a free AI daily briefing.
// Everything is worked out from real page-view data. Nothing is made up:
// scores and types are behaviour-based guesses and are labelled as guesses.

const TARGET = new Set(['US', 'CA']);
const PAGE_W = { '/pricing': 22, '/services': 22, '/contact': 26, '/demos': 16, '/faq': 8, '/about': 6 };

function pageWeight(p) {
  if (PAGE_W[p] != null) return PAGE_W[p];
  if (p.startsWith('/demos/')) return 18;   // opened a live demo bot
  if (p.startsWith('/guides/')) return 7;
  return 0;
}

// Score 0-100: how likely this visitor is to buy, from what they did.
export function scoreVisitor(v) {
  const sig = [];
  const up = new Set(v.pathList || []);
  v.sweep = up.size >= 6 && (up.has('/privacy') || up.has('/terms')) && v.time < 240;
  let s = 0;
  const paths = v.pathList || [];
  const uniq = [...new Set(paths)];
  let pw = 0; for (const p of uniq) pw += pageWeight(p);
  s += Math.min(pw, 50);
  if (uniq.includes('/pricing') || uniq.includes('/services')) sig.push('checked prices');
  if (uniq.some((p) => p.startsWith('/demos'))) sig.push('tried a demo');
  if (uniq.includes('/contact')) sig.push('opened the contact page');
  if (v.pages >= 3) { s += 8; sig.push(v.pages + ' pages'); }
  if (v.time >= 120) { s += 12; sig.push('stayed ' + Math.round(v.time / 60) + ' min'); }
  else if (v.time >= 40) { s += 6; }
  if (v.scroll >= 70) { s += 6; sig.push('read ' + v.scroll + '% of a page'); }
  if (TARGET.has(v.country)) { s += 8; } else if (v.country) { s -= 10; sig.push('outside USA/Canada'); }
  if (v.net === 'Home or office internet' && v.org && !/comcast|charter|spectrum|verizon|at&t|cox|frontier|centurylink|rogers|bell|telus|shaw|optimum|altice|windstream|mediacom|private customer/i.test(v.org)) {
    s += 6; sig.push('office network: ' + v.org);
  }
  if (/linkedin|facebook|google|bing|duckduckgo/i.test(v.source)) s += 4;
  if (v.type === 'person') s += 6;
  if (v.ghost) s -= 25;
  if (v.sweep) { s = Math.min(s, 15); sig.unshift('opened every page like a crawler'); }
  // Their local hour: business hours in their time zone = owner at work.
  const h = localHour(v.last, v.tz);
  if (h != null && h >= 8 && h <= 18) s += 3;
  s = Math.max(0, Math.min(100, Math.round(s)));
  const temp = s >= 70 ? 'On fire' : s >= 50 ? 'Hot' : s >= 30 ? 'Warm' : s >= 12 ? 'Cool' : 'Cold';
  return { score: s, temp, signals: sig.slice(0, 5) };
}

// Behaviour type: a guess at what the visitor was doing, from the pattern of pages.
export function persona(v) {
  const u = new Set(v.pathList || []);
  if (v.sweep) return { key: 'crawler', name: 'Site crawler', why: 'Opened almost every page, including Privacy and Terms, very fast. Usually a tool scanning the site, not a buyer.' };
  const demo = [...u].some((p) => p.startsWith('/demos'));
  if (v.ghost) return { key: 'ghost', name: 'Ghost', why: 'One page, no sign the page loaded in a real browser. Most likely a script.' };
  if (u.has('/contact') && (u.has('/pricing') || u.has('/services') || demo)) return { key: 'ready', name: 'Ready buyer', why: 'Looked at prices or a demo, then went to the contact page.' };
  if ((u.has('/pricing') || u.has('/services')) && !demo && !u.has('/contact')) return { key: 'price', name: 'Price checker', why: 'Checked prices but did not try a demo or get in touch. Price may be the doubt.' };
  if (demo && !u.has('/contact')) return { key: 'tester', name: 'Demo tester', why: 'Played with a live demo but did not reach out. Curious, needs a nudge.' };
  if ([...u].some((p) => p.startsWith('/guides/'))) return { key: 'learner', name: 'Researcher', why: 'Came to read a guide. Early stage, still learning.' };
  if (u.has('/about') || u.has('/faq')) return { key: 'checker', name: 'Trust checker', why: 'Read About or FAQ: checking if you are real and safe.' };
  if (v.pages === 1 && v.time < 10) return { key: 'bounce', name: 'Bouncer', why: 'Left within seconds from the first page.' };
  return { key: 'browser', name: 'Browser', why: 'Looked around without a clear goal.' };
}

export function localHour(ts, tz) {
  if (!tz) return null;
  try { return parseInt(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hour12: false }).format(new Date(ts)), 10) % 24; } catch (e) { return null; }
}
function localDay(ts, tz) {
  try { return new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', weekday: 'short' }).format(new Date(ts)); } catch (e) { return null; }
}

// Build the whole intelligence report from grouped visitors.
export function buildIntel(real, everyone, leadCount, allTimeLeads) {
  for (const v of everyone) { Object.assign(v, scoreVisitor(v)); const p = persona(v); v.persona = p.name; v.personaKey = p.key; v.personaWhy = p.why; }
  const humans = real.filter((v) => !v.ghost);
  const buyers = humans.filter((v) => !v.sweep);

  // Funnel: of real humans, how many reached each step.
  const reached = (fn) => humans.filter((v) => (v.pathList || []).some(fn)).length;
  const funnel = [
    { step: 'Arrived', n: humans.length },
    { step: 'Saw prices', n: reached((p) => p === '/pricing' || p === '/services') },
    { step: 'Tried a demo', n: reached((p) => p.startsWith('/demos')) },
    { step: 'Opened contact', n: reached((p) => p === '/contact') },
    { step: 'Sent the form', n: leadCount },
  ];

  // Golden hours: when real humans visit, in THEIR local time (weekday x 3-hour block).
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const heat = DAYS.map((d) => ({ d, h: [0, 0, 0, 0, 0, 0, 0, 0] }));
  for (const v of humans) {
    const z = v.ctz || v.tz; if (!z) continue; const h = localHour(v.last, z); const d = localDay(v.last, z);
    const row = heat.find((x) => x.d === d);
    if (row && h != null) row.h[Math.floor(h / 3)]++;
  }

  // Channel quality: which source sends people who actually engage.
  const ch = new Map();
  for (const v of real) {
    const k = v.source || 'Direct';
    const e = ch.get(k) || { source: k, visitors: 0, humans: 0, ghosts: 0, engaged: 0, score: 0, hot: 0, target: 0 };
    e.visitors++; if (v.ghost) e.ghosts++; else e.humans++;
    if (v.pages >= 2 || v.time >= 30 || v.scroll >= 50) e.engaged++;
    e.score += v.score; if (v.score >= 50) e.hot++; if (TARGET.has(v.country)) e.target++;
    ch.set(k, e);
  }
  const channels = [...ch.values()].map((e) => ({ ...e, avgScore: Math.round(e.score / e.visitors), engagedPct: Math.round(e.engaged / e.visitors * 100), targetPct: Math.round(e.target / e.visitors * 100) }))
    .sort((a, b) => b.avgScore * b.visitors - a.avgScore * a.visitors).slice(0, 10);

  // Page leaks: the page people were on when they left.
  const exits = new Map(), views = new Map();
  for (const v of humans) {
    const pl = v.pathList || [];
    for (const p of pl) views.set(p, (views.get(p) || 0) + 1);
    if (pl.length) { const last = pl[pl.length - 1]; exits.set(last, (exits.get(last) || 0) + 1); }
  }
  const leaks = [...views.entries()].filter(([, n]) => n >= 3)
    .map(([p, n]) => ({ page: p, views: n, exits: exits.get(p) || 0, exitPct: Math.round((exits.get(p) || 0) / n * 100) }))
    .sort((a, b) => b.exitPct - a.exitPct).slice(0, 8);

  // Behaviour mix.
  const mix = new Map();
  for (const v of real) mix.set(v.persona, (mix.get(v.persona) || 0) + 1);
  const personas = [...mix.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);

  // Hot list: humans worth acting on, best first.
  const hot = buyers.filter((v) => v.score >= 30).sort((a, b) => b.score - a.score).slice(0, 25)
    .map((v) => ({ visitor: v.visitor, score: v.score, temp: v.temp, persona: v.persona, why: v.personaWhy, signals: v.signals,
      when: v.last, city: v.city, region: v.region, country: v.country, org: v.org, source: v.source, journey: v.journey, time: v.time, tz: v.tz }));

  // Truth meter: how many "visitors" are really people.
  const truth = { counted: real.length, humans: humans.length, ghosts: real.length - humans.length,
    confirmed: real.filter((v) => v.type === 'person').length, target: humans.filter((v) => TARGET.has(v.country)).length };

  // Achievements: unlocked from real data only.
  const ach = [
    ['First real visitor', humans.length >= 1], ['10 real people', humans.length >= 10], ['100 real people', humans.length >= 100],
    ['Someone checked your prices', funnel[1].n >= 1], ['Someone tried a demo', funnel[2].n >= 1],
    ['A warm visitor', humans.some((v) => v.score >= 30)], ['A hot visitor', humans.some((v) => v.score >= 50)],
    ['A visitor "on fire"', humans.some((v) => v.score >= 70)], ['Found you on Google', real.some((v) => v.source === 'Google')],
    ['Came from LinkedIn', real.some((v) => /linkedin/i.test(v.source))], ['First lead', allTimeLeads >= 1], ['First client', false],
  ].map(([name, done]) => ({ name, done }));
  const xp = humans.length * 2 + humans.filter((v) => v.score >= 30).length * 10 + humans.filter((v) => v.score >= 50).length * 25 + allTimeLeads * 100;
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const next = Math.pow(level, 2) * 50;

  // Today's mission: the single most useful next move, picked from the data.
  let mission;
  if (funnel[2].n > 0 && funnel[3].n === 0) mission = 'People try demos but never open Contact. Add a "Get this on my site" button right inside every demo page.';
  else if (funnel[1].n > funnel[2].n * 2) mission = 'Many check prices without trying a demo. Put a "Try it free first" link right under each price.';
  else if (truth.target < truth.humans * 0.5) mission = 'Less than half your real visitors are in the USA/Canada. Share links in US groups and add ?utm_source= to every link.';
  else if (truth.humans < 20) mission = 'Too few real people to learn from yet. Today: share the new guide in 3 places with ?utm_source= tags.';
  else mission = 'Reply within 1 hour to anyone who reaches out. Speed wins first clients.';

  return { funnel, heat, channels, leaks, personas, hot, truth, achievements: ach, xp, level, nextLevelXp: next, mission };
}

// Free AI briefing (Cloudflare Workers AI). Cached once per day to stay inside the free limit.
export async function aiBrief(env, summary) {
  if (!env.AI) return { ok: false, text: 'AI is not switched on for this site yet.' };
  const day = new Date().toISOString().slice(0, 10);
  const key = 'brief:' + day + ':' + summary.range;
  try {
    const cached = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
    if (cached && cached.value && !summary.force) return { ok: true, text: cached.value, cached: true };
  } catch (e) {}
  const prompt = `You are a blunt growth advisor for a one-person agency that sells AI website chatbots ($79/month) to businesses in the USA and Canada. It has no clients yet.
Here is real data from its website for the last ${summary.range}:
${JSON.stringify(summary.data)}
Write exactly 5 short bullet points in simple English:
1) the single most important thing this data shows,
2) the biggest leak or problem,
3) which channel deserves more effort and which to stop,
4) one specific change to the website to try this week,
5) one specific outreach action for today.
No intro, no outro, no made-up numbers. If the data is too thin, say so.`;
  try {
    const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/google/gemma-3-12b-it', '@cf/meta/llama-3.2-3b-instruct'];
    let text = '', lastErr = '';
    for (const m of MODELS) {
      try {
        const r = await env.AI.run(m, { messages: [{ role: 'user', content: prompt }], max_tokens: 420 });
        text = String((r && (r.response || (r.result && r.result.response))) || '').trim().slice(0, 3000);
        if (text) break;
      } catch (e) { lastErr = String(e.message || e).slice(0, 100); }
    }
    if (!text && lastErr) throw new Error(lastErr);
    if (!text) return { ok: false, text: 'The AI returned nothing. Try again later.' };
    await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind(key, text).run();
    return { ok: true, text };
  } catch (e) {
    return { ok: false, text: 'The free AI is not available right now (' + String(e.message || e).slice(0, 120) + ').' };
  }
}
