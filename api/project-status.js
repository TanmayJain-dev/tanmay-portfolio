export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const rawRepo = String(req.query?.github || '').trim();
  const rawLive = String(req.query?.live || '').trim();

  const repoMatch = rawRepo.match(/^https:\/\/github\.com\/(TanmayJain-dev\/[A-Za-z0-9._-]+)\/?$/i);
  const liveAllowed = /^https:\/\/[a-z0-9-]+\.(vercel\.app|onrender\.com)(\/.*)?$/i.test(rawLive);

  const [repoPublic, liveStatus] = await Promise.all([
    repoMatch ? checkGitHubPublic(repoMatch[1]) : Promise.resolve(false),
    liveAllowed ? checkLiveWithRetry(rawLive) : Promise.resolve({ up: false, code: 0, reason: 'No live URL' }),
  ]);

  // Never cache failures on CDN edge — only cache healthy checks so blips/cold-starts recover immediately
  if (liveStatus.up) {
    res.setHeader('Cache-Control', 'public, s-maxage=180, stale-while-revalidate=300');
  } else {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
  }

  return res.status(200).json({
    ok: true,
    repoPublic,
    liveUp: liveStatus.up,
    liveCode: liveStatus.code,
    liveReason: liveStatus.reason,
  });
}

async function checkGitHubPublic(slug) {
  try {
    const r = await fetch(`https://github.com/${slug}`, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': 'TanmayPortfolio-HealthCheck/1.0' },
      signal: AbortSignal.timeout(4500),
    });
    return r.status >= 200 && r.status < 300;
  } catch {
    return false;
  }
}

async function checkLiveWithRetry(url) {
  const first = await probeLive(url);
  if (first.up || (first.code >= 400 && first.code < 500)) {
    return first;
  }
  return probeLive(url);
}

async function probeLive(url) {
  try {
    let r = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': 'TanmayPortfolio-HealthCheck/1.0' },
      signal: AbortSignal.timeout(6500),
    });

    if (r.status === 405 || r.status === 501) {
      r = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'TanmayPortfolio-HealthCheck/1.0' },
        signal: AbortSignal.timeout(6500),
      });
    }

    const vercelErr = r.headers.get('x-vercel-error') || '';
    if (/DEPLOYMENT_NOT_FOUND|DEPLOYMENT_DISABLED|DEPLOYMENT_PAUSED|NOT_FOUND/i.test(vercelErr)) {
      try { await r.body?.cancel(); } catch {}
      return { up: false, code: r.status, reason: vercelErr };
    }

    if (!r.ok) {
      try { await r.body?.cancel(); } catch {}
      return { up: false, code: r.status, reason: `HTTP ${r.status}` };
    }

    // Cancel body immediately on 2xx so large/streaming HTML never stalls or hits timeout
    try { await r.body?.cancel(); } catch {}
    return { up: true, code: r.status, reason: 'OK' };
  } catch (err) {
    return { up: false, code: 0, reason: err?.name === 'TimeoutError' ? 'Timed out' : 'Unreachable' };
  }
}
