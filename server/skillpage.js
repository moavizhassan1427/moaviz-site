// One page for every skill: /claude-skills/<maker>/<skill>
// The pages are not files. This builds each one from the library data when somebody opens it.
const SHELF = ['Writing', 'Social media', 'Marketing and sales', 'Daily work', 'Careers and hiring', 'Money and accounting', 'Business paperwork', 'Legal and compliance', 'Product and teams', 'Home and everyday life', 'Thinking and learning', 'Science and research', 'Video and animation', 'Pictures and art', 'Music and audio', 'Games and 3D', 'Website design', 'Design systems and tools', 'Data and AI', 'Coding and safety', 'Servers and security', 'Make your own skills'];
export const SKILL_PATH = /^\/claude-skills\/([a-z0-9][a-z0-9_-]*)\/([a-z0-9-]+)\/?$/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/^-+|-+$/g, '') || 'skill';
const hash = (x) => { let h = 0; for (let i = 0; i < x.length; i++) h = (Math.imul(h, 31) + x.charCodeAt(i)) >>> 0; return h % 256; };
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const address = (d, c) => '/claude-skills/' + c.r[d[3]].split('/')[0].toLowerCase() + '/' + slug(d[1]) + (d[8] ? '-' + d[8] : '');

export async function skillPage(url, env) {
  const m = url.pathname.match(SKILL_PATH);
  const get = async (p) => { const r = await env.ASSETS.fetch(new Request(new URL(p, url))); return r.ok ? r : null; };
  const json = async (p) => { const r = await get('/library/' + p + '.json'); return r ? r.json() : null; };
  const key = m[1] + '/' + m[2], index = await json('p/' + hash(key)), id = index && Object.hasOwn(index, key) ? index[key] : -1;
  if (id < 0) return null;
  const [chunk, meta, tpl] = await Promise.all([json('d/' + Math.floor(id / 100)), json('meta'), get('/skill').then((r) => r && r.text())]);
  if (!chunk || !meta || !tpl) return null;
  const d = chunk.i[id % 100], repo = chunk.r[d[3]], maker = repo.split('/')[0], lic = chunk.l[d[4]], at = d[6].split('|'), path = at.slice(1).join('|');
  const live = d[0] !== 'a'; // 'a': the maker moved or removed the file, so we use the saved copy and link to the project
  const home = 'https://github.com/' + repo, src = path && live ? home + '/blob/HEAD/' + enc(path) : home, folder = path ? home + '/tree/HEAD/' + enc(path.replace(/\/?[^/]*$/, '')) : home;
  const raw = d[0] === 'h' ? '/claude-skills/files/' + d[1] + '.zip' : 'https://raw.githubusercontent.com/' + (d[0] === 'a' ? 'majiayu000/claude-skill-registry-data/' + meta.sha + '/' + enc(at[0]) + '/SKILL.md' : repo + '/' + at[0] + '/' + enc(path));
  const shelf = SHELF[d[5]], more = [];
  for (let k = 1; k < 100 && more.length < 5; k++) { const o = chunk.i[(id % 100 + k) % chunk.i.length]; if (o && o !== d && o[5] === d[5]) more.push(o); }
  const big = d[7] && d[0] === 'b';
  const get1 = d[0] === 'h' ? `<a class="btn" id="sp-get" href="${esc(raw)}" download>Download ZIP</a>` : big ? `<a class="btn" href="${esc(folder)}" target="_blank" rel="noopener nofollow">Open on GitHub</a>` : '<button type="button" class="btn" id="sp-get">Download ZIP</button>';
  const step1 = big ? 'This skill needs its extra files. Open the maker’s folder on GitHub, download all of it, and put it in one ZIP file.' : 'Press Download. You get one ZIP file. Don’t unzip it.';
  const title = `${d[1]}: free Claude skill by ${maker}`;
  const data = { name: d[1], slug: slug(d[1]), maker, lic, src, raw, kind: d[0], big: !!big };
  const fill = {
    TITLE: esc(title), DESC: esc(d[2]), NAME: esc(d[1]), URL: esc('https://vellmarch.com' + address(d, chunk)), ROBOTS: d[0] === 'h' ? 'index, follow' : 'noindex, follow',
    SHELF: esc(shelf), SHELFSLUG: meta.names[d[5]], MAKER: esc(maker), MAKERURL: esc('https://github.com/' + maker), LIC: esc(lic), SRC: esc(src), GET: get1, STEP1: step1,
    MORE: more.map((o) => `<li><a href="${esc(address(o, chunk))}">${esc(o[1])}</a> <span>${esc(o[2])}</span></li>`).join(''), MOREHIDE: more.length ? '' : ' hidden',
    DATA: JSON.stringify(data).replace(/</g, '\\u003c'),
  };
  return new Response(tpl.replace(/\{\{([A-Z0-9]+)\}\}/g, (_, k) => fill[k] ?? ''), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
