export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const rawRepo = String(req.query?.github || '').trim();
  const rawLive = String(req.query?.live || '').trim();

  const repoMatch = rawRepo.match(/^https:\/\/github\.com\/(TanmayJain-dev\/[A-Za-z0-9._-]+)\/?$/i);
  const liveAllowed = /^https:\/\/[a-z0-9-]+\.(vercel\.app|onrender\.com)(\/.*)?$/i.test(rawLive);

  const [repoPublic, liveStatus] = await Promise.all([
    repoMatch ? checkGitHubPublic(repoMatch[1]) : Promise.resolve(false),
    liveAllowed ? checkLiveSite(rawLive) : Promise.resolve({ up: false, code: 0, reason: 'No live URL' }),
  ]);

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
      signal: AbortSignal.timeout(3500),
    });
    return r.status >= 200 && r.status < 300;
  } catch {
    return false;
  }
}

async function checkLiveSite(url) {
  try {
    const r = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'User-Agent': 'TanmayPortfolio-HealthCheck/1.0' },
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) {
      return { up: false, code: r.status, reason: `HTTP ${r.status}` };
    }
    const snippet = (await r.text()).slice(0, 6000);
    if (/DEPLOYMENT_NOT_FOUND|DEPLOYMENT_DISABLED|DEPLOYMENT_PAUSED/i.test(snippet)) {
      return { up: false, code: r.status, reason: 'Deployment paused or unavailable' };
    }
    return { up: true, code: r.status, reason: 'OK' };
  } catch (err) {
    return { up: false, code: 0, reason: err?.name === 'TimeoutError' ? 'Timed out' : 'Unreachable' };
  }
}
