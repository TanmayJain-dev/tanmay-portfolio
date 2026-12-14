import { getPortfolioAnalyticsSummary, buildTelegramDigestText } from '../lib/analytics.js';

function getHeader(req, name) {
  const val = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(val) ? val[0] : (val || '');
}

function isAuthorized(req) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const auth = getHeader(req, 'authorization');
  if (cronSecret && auth === `Bearer ${cronSecret}`) return true;
  if (!cronSecret && getHeader(req, 'x-vercel-cron')) return true;

  if (req.method === 'POST' && getHeader(req, 'x-stats-trigger') === '1') {
    const host = getHeader(req, 'host').toLowerCase();
    const origin = getHeader(req, 'origin').toLowerCase();
    const referer = getHeader(req, 'referer').toLowerCase();
    if (!origin && !referer) return true;
    if (host && (origin.includes(host) || referer.includes(host))) return true;
  }
  return false;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized digest trigger' });
  }

  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!botToken || !chatId) {
    return res.status(503).json({
      ok: false,
      error: 'Telegram credentials not configured on Vercel',
    });
  }

  try {
    const summary = await getPortfolioAnalyticsSummary();
    const text = buildTelegramDigestText(summary);

    const tgResp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const tgData = await tgResp.json().catch(() => ({}));
    if (!tgResp.ok || !tgData.ok) {
      return res.status(502).json({
        ok: false,
        error: tgData.description || `Telegram HTTP ${tgResp.status}`,
      });
    }

    return res.status(200).json({
      ok: true,
      sentAt: new Date().toISOString(),
      messageId: tgData.result?.message_id ?? null,
      todayIst: summary.todayIst,
      visitorsToday: summary.kpis?.visitorsToday ?? 0,
      pageviewsToday: summary.kpis?.pageviewsToday ?? 0,
      actionsToday: summary.kpis?.actionsToday ?? 0,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to send daily digest',
    });
  }
}
