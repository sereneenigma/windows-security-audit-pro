import crypto from 'node:crypto';
import { ensureAuthSchema, hashPassword, publicUser, readJsonBody } from '../_db.js';

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  const pool = await ensureAuthSchema();
  if (!pool) {
    return res.status(503).json({
      detail: 'Cloud database not connected yet. Connect Neon Postgres in Vercel Dashboard -> Storage.',
    });
  }

  const body = await readJsonBody(req);
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  const fullName = String(body.full_name || '').trim() || username;

  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ detail: 'Username must be 3-32 characters (letters, numbers, _, ., -)' });
  }
  if (password.length < 6) {
    return res.status(400).json({ detail: 'Password must be at least 6 characters' });
  }

  const existing = await pool.query('SELECT id FROM users WHERE username = $1 LIMIT 1', [username]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ detail: 'Username already exists' });
  }

  const insertRes = await pool.query(
    `INSERT INTO users (username, full_name, role, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, username, full_name, role, created_at`,
    [username, fullName, 'Security Analyst', hashPassword(password), Date.now() / 1000],
  );
  const user = insertRes.rows[0];

  const token = crypto.randomBytes(32).toString('base64url');
  await pool.query(
    'INSERT INTO sessions (token, user_id, created_at) VALUES ($1, $2, $3)',
    [token, user.id, Date.now() / 1000],
  );

  return res.status(200).json({ token, user: publicUser(user) });
}
