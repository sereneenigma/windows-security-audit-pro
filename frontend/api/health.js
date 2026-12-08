import { getDatabaseUrl, ensureAuthSchema } from './_db.js';

export default async function handler(req, res) {
  const hasUrl = Boolean(getDatabaseUrl());
  if (!hasUrl) {
    return res.status(200).json({
      status: 'ok',
      service: 'Windows Security Audit Pro Cloud API',
      database: 'not-configured',
    });
  }
  try {
    await ensureAuthSchema();
    return res.status(200).json({
      status: 'ok',
      service: 'Windows Security Audit Pro Cloud API',
      database: 'postgres',
    });
  } catch (err) {
    return res.status(500).json({
      status: 'error',
      database: 'error',
      detail: err.message,
    });
  }
}
