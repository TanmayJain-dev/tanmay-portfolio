import { recordTelemetryEvent } from '../lib/analytics.js';

function getHeader(req, name) {
  const val = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(val) ? val[0] : (val || '');
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = await parseJsonBody(req);
    const fwd = getHeader(req, 'x-forwarded-for');
    const ip = fwd.split(',')[0].trim() || getHeader(req, 'x-real-ip') || '';
    const ua = getHeader(req, 'user-agent');
    const country = getHeader(req, 'x-vercel-ip-country');
    const city = getHeader(req, 'x-vercel-ip-city');

    const result = await recordTelemetryEvent({
      type: body.type,
      label: body.label,
      detail: body.detail,
      sessionId: body.sessionId,
      referrer: body.referrer || getHeader(req, 'referer'),
      ip,
      ua,
      country,
      city,
    });

    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    return res.status(200).json({
      ok: false,
      recorded: false,
      error: err instanceof Error ? err.message : 'track failed',
    });
  }
}
