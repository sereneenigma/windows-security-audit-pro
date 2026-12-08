import crypto from 'node:crypto';
import { Pool } from 'pg';

let _pool = null;
let _schemaReady = false;

export function getDatabaseUrl() {
  const direct =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    '';
  if (direct) return direct;

  for (const [key, val] of Object.entries(process.env)) {
    if (
      val &&
      (key.endsWith('_DATABASE_URL') || key.endsWith('_POSTGRES_URL')) &&
      (val.startsWith('postgres://') || val.startsWith('postgresql://'))
    ) {
      return val;
    }
  }
  return '';
}

export function getPool() {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!_pool) {
    _pool = new Pool({
      connectionString: url,
      ssl: url.includes('localhost') || url.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return _pool;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const digest = crypto.pbkdf2Sync(password, salt, 120000, 32, 'sha256');
  return `${salt.toString('hex')}:${digest.toString('hex')}`;
}

export function verifyPassword(password, storedHash) {
  try {
    const [saltHex, digestHex] = String(storedHash).split(':', 2);
    if (!saltHex || !digestHex) return false;
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(digestHex, 'hex');
    const actual = crypto.pbkdf2Sync(password, salt, 120000, 32, 'sha256');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function ensureAuthSchema() {
  const pool = getPool();
  if (!pool) return null;
  if (_schemaReady) return pool;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Security Analyst',
      password_hash TEXT NOT NULL,
      created_at DOUBLE PRECISION NOT NULL
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at DOUBLE PRECISION NOT NULL
    )
  `);

  const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
  if (countRes.rows[0].cnt === 0) {
    await pool.query(
      'INSERT INTO users (username, full_name, role, password_hash, created_at) VALUES ($1, $2, $3, $4, $5)',
      ['admin', 'Anushka Pachori', 'Security Administrator', hashPassword('admin123'), Date.now() / 1000],
    );
  }

  _schemaReady = true;
  return pool;
}

export function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    created_at: row.created_at,
  };
}

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (!String(auth).toLowerCase().startsWith('bearer ')) return null;
  return String(auth).slice(7).trim();
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}
