export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  if (body.hp) {
    return res.status(400).json({ ok: false, error: 'Invalid submission' });
  }

  const name = String(body.name || '').trim().slice(0, 80);
  const contact = String(body.contact || '').trim().slice(0, 120);
  const topic = String(body.topic || 'General Inquiry').trim().slice(0, 60);
  const message = String(body.message || '').trim().slice(0, 1500);

  if (name.length < 2 || contact.length < 3 || message.length < 5) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter your name, where Tanmay can reach you, and a short message.',
    });
  }

  const textSummary = [
    `[Portfolio Ping] ${topic}`,
    `From: ${name}`,
    `Reply via: ${contact}`,
    `Message: ${message}`,
  ].join('\n');

  const deliveries = [];

  // 1. WhatsApp via CallMeBot (free single-user alert)
  if (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) {
    const url = new URL('https://api.callmebot.com/whatsapp.php');
    url.searchParams.set('phone', process.env.CALLMEBOT_PHONE);
    url.searchParams.set('apikey', process.env.CALLMEBOT_APIKEY);
    url.searchParams.set('text', textSummary);
    deliveries.push(trySend('whatsapp', () => fetch(url.toString(), { method: 'GET' })));
  }

  // 2. Meta WhatsApp Cloud API (if configured)
  if (process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_RECIPIENT) {
    deliveries.push(
      trySend('whatsapp-cloud', () =>
        fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: process.env.WHATSAPP_RECIPIENT,
            type: 'text',
            text: { body: textSummary },
          }),
        })
      )
    );
  }

  // 3. Telegram Bot instant alert (optional free fallback)
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    deliveries.push(
      trySend('telegram', () =>
        fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: textSummary }),
        })
      )
    );
  }

  // 4. Generic Webhook (Make / Zapier / n8n WhatsApp relay)
  if (process.env.NOTIFY_WEBHOOK_URL) {
    deliveries.push(
      trySend('webhook', () =>
        fetch(process.env.NOTIFY_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, contact, topic, message, timestamp: new Date().toISOString() }),
        })
      )
    );
  }

  // 5. Email via Resend
  if (process.env.RESEND_API_KEY) {
    const to = process.env.CONTACT_EMAIL || 'jainptanmay@gmail.com';
    deliveries.push(
      trySend('email', () =>
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM || 'Portfolio Ping <onboarding@resend.dev>',
            to: [to],
            subject: `[Portfolio · ${topic}] ${name}`,
            text: textSummary,
          }),
        })
      )
    );
  }

  // 6. Push alert via ntfy (e.g. ntfy.sh private topic -> instant Android/iOS push)
  if (process.env.NTFY_TOPIC) {
    deliveries.push(
      trySend('ntfy', () =>
        fetch(`https://ntfy.sh/${encodeURIComponent(process.env.NTFY_TOPIC)}`, {
          method: 'POST',
          headers: {
            Title: `[Portfolio] ${topic} - ${name}`,
            Priority: 'high',
          },
          body: textSummary,
        })
      )
    );
  }

  // 7. Web3Forms email relay -> Gmail inbox
  if (process.env.WEB3FORMS_ACCESS_KEY) {
    deliveries.push(
      trySend('web3forms', () =>
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: process.env.WEB3FORMS_ACCESS_KEY,
            subject: `[Portfolio · ${topic}] ${name}`,
            from_name: name,
            message: `Reply via: ${contact}\n\n${message}`,
          }),
        })
      )
    );
  }

  if (deliveries.length === 0) {
    return res.status(200).json({
      ok: false,
      configured: false,
      error: 'Direct WhatsApp relay is awaiting your Vercel env keys — send right away via Gmail Web or LinkedIn below.',
    });
  }

  const results = await Promise.all(deliveries);
  const succeeded = results.filter((r) => r.ok).map((r) => r.channel);

  if (succeeded.length === 0) {
    return res.status(502).json({
      ok: false,
      configured: true,
      error: 'Notification relay did not accept the message. Please message Tanmay on LinkedIn instead.',
    });
  }

  return res.status(200).json({
    ok: true,
    configured: true,
    channels: succeeded,
  });
}

async function trySend(channel, fn) {
  try {
    const resp = await fn();
    return { channel, ok: resp.ok };
  } catch {
    return { channel, ok: false };
  }
}

function safeJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
