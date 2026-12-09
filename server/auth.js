// Login for the private dashboard: password hashed with PBKDF2, sessions in the
// database, HttpOnly cookie, lockout after repeated wrong passwords.
import { getSetting, setSetting, randomHex, sha256 } from './db.js';

const ITER = 100000;
const SESSION_DAYS = 14;
const COOKIE = 'vm_s';

async function pbkdf2(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function hasPassword(env) {
  return !!(await getSetting(env, 'pw_hash'));
}

export async function setPassword(env, password) {
  const s = randomHex(16);
  await setSetting(env, 'pw_salt', s);
  await setSetting(env, 'pw_hash', await pbkdf2(password, s));
  await env.DB.prepare('DELETE FROM sessions').run(); // sign out everywhere
}

export async function checkPassword(env, password) {
  const s = await getSetting(env, 'pw_salt');
  const h = await getSetting(env, 'pw_hash');
  if (!s || !h) return false;
  return same(await pbkdf2(password, s), h);
}

function ipOf(request) { return request.headers.get('cf-connecting-ip') || 'unknown'; }

export async function lockedOut(env, request) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_fails WHERE ip = ? AND ts > ?')
    .bind(await sha256(ipOf(request)), Date.now() - 15 * 60e3).first();
  return row && row.n >= 5;
}

export async function recordFail(env, request) {
  await env.DB.prepare('INSERT INTO login_fails (ip, ts) VALUES (?, ?)').bind(await sha256(ipOf(request)), Date.now()).run();
  await env.DB.prepare('DELETE FROM login_fails WHERE ts < ?').bind(Date.now() - 864e5).run();
}

export async function createSession(env) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token, expires) VALUES (?, ?)')
    .bind(await sha256(token), Date.now() + SESSION_DAYS * 864e5).run();
  return [
    `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`,
    // Stops your own visits from being counted while you're logged in on this browser.
    `vm_ignore=1; Path=/; Secure; SameSite=Lax; Max-Age=${365 * 86400}`,
  ];
}

export async function validSession(env, request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  if (!m) return false;
  const row = await env.DB.prepare('SELECT expires FROM sessions WHERE token = ?').bind(await sha256(m[1])).first();
  return !!row && row.expires > Date.now();
}

export async function endSession(env, request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  if (m) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha256(m[1])).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
