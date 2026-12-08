import { ensureAuthSchema, extractBearerToken } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  const pool = await ensureAuthSchema();
  if (!pool) {
    return res.status(200).json({ ok: true });
  }

  const token = extractBearerToken(req);
  if (token) {
    await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
  }
  return res.status(200).json({ ok: true });
}
