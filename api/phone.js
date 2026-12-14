export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const intent = req.headers['x-contact-intent'];
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const ts = Number(body.ts || 0);
  const ageMs = Math.abs(Date.now() - ts);

  if (intent !== 'human-click' || body.intent !== 'call-reveal' || !Number.isFinite(ts) || ageMs > 300_000) {
    return res.status(403).json({ ok: false, error: 'Click verification required' });
  }

  const phone = (process.env.CONTACT_PHONE || '').trim();
  if (!phone) {
    return res.status(200).json({
      ok: false,
      configured: false,
      error: 'Direct number is currently unlisted here—check Resume PDF or send a Direct Ping below.',
    });
  }

  const normalized = phone.replace(/[^\d+]/g, '');
  return res.status(200).json({
    ok: true,
    configured: true,
    display: phone,
    tel: `tel:${normalized}`,
  });
}

function safeJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
