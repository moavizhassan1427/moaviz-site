// Database tables. Created automatically the first time the site runs.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL, path TEXT, referrer TEXT, source TEXT,
    utm_source TEXT, utm_medium TEXT, utm_campaign TEXT,
    country TEXT, region TEXT, city TEXT, org TEXT,
    device TEXT, browser TEXT, os TEXT, visitor TEXT)`,
  `CREATE INDEX IF NOT EXISTS visits_ts ON visits(ts)`,
  `CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL, name TEXT, business TEXT, email TEXT, phone TEXT,
    industry TEXT, interest TEXT, message TEXT,
    source TEXT, landing TEXT, country TEXT, region TEXT, city TEXT, org TEXT,
    ip_hash TEXT, status TEXT DEFAULT 'new', spam_reason TEXT, notes TEXT DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS leads_ts ON leads(ts)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_fails (ip TEXT, ts INTEGER)`,
];

// Columns added later. Each runs once; "duplicate column" errors mean it's already there.
const ADD_COLUMNS = [
  'asn INTEGER', 'tz TEXT', 'lang TEXT',            // from the network: provider number, time zone, language
  'js INTEGER DEFAULT 0', 'secs INTEGER DEFAULT 0', // from the page itself: it really loaded, seconds open
  'scroll INTEGER DEFAULT 0', 'screen TEXT', 'ctz TEXT', 'wd INTEGER DEFAULT 0', // scroll %, screen, browser time zone, automated
];

let ready = false;
export async function ensureDb(env) {
  if (ready) return;
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  for (const col of ADD_COLUMNS) {
    try { await env.DB.prepare('ALTER TABLE visits ADD COLUMN ' + col).run(); } catch (e) { /* already added */ }
  }
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS visits_visitor ON visits(visitor, ts)').run();
  ready = true;
}

export async function getSetting(env, key) {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  return row ? row.value : null;
}

export async function setSetting(env, key, value) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, value).run();
}

// A per-site random salt, so visitor and IP fingerprints can't be reversed.
export async function salt(env) {
  let s = await getSetting(env, 'salt');
  if (!s) {
    s = randomHex(32);
    await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind('salt', s).run();
    s = await getSetting(env, 'salt');
  }
  return s;
}

export function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
