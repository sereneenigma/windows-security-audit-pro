import crypto from 'node:crypto';
import { ensureAuthSchema, publicUser, readJsonBody, verifyPassword } from '../_db.js';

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

  if (!username || !password) {
    return res.status(400).json({ detail: 'Username and password are required' });
  }

  const userRes = await pool.query('SELECT * FROM users WHERE username = $1 LIMIT 1', [username]);
  const user = userRes.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ detail: 'Invalid username or password' });
  }

  const token = crypto.randomBytes(32).toString('base64url');
  await pool.query(
    'INSERT INTO sessions (token, user_id, created_at) VALUES ($1, $2, $3)',
    [token, user.id, Date.now() / 1000],
  );

  return res.status(200).json({ token, user: publicUser(user) });
}
