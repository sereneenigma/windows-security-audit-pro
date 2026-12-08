import { ensureAuthSchema, extractBearerToken, publicUser } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  const pool = await ensureAuthSchema();
  if (!pool) {
    return res.status(503).json({
      detail: 'Cloud database not connected yet. Connect Neon Postgres in Vercel Dashboard -> Storage.',
    });
  }

  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ detail: 'Not authenticated' });
  }

  const result = await pool.query(
    `SELECT u.id, u.username, u.full_name, u.role, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = $1
     LIMIT 1`,
    [token],
  );

  if (result.rows.length === 0) {
    return res.status(401).json({ detail: 'Session expired or invalid' });
  }

  return res.status(200).json({ user: publicUser(result.rows[0]) });
}
