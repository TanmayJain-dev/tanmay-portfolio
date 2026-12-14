const VERCEL_PROJECT_ID = 'prj_wL574tir4VDpwlS1heQ6wdPv3ZFM';
const VERCEL_TEAM_ID = 'team_Yd8keKh8OzPOh9modGqsEG4N';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const gaMeasurementId = (
    process.env.GA_MEASUREMENT_ID ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    ''
  ).trim();

  let vaEnabled = false;
  const vaToken = (process.env.VERCEL_ANALYTICS_TOKEN || process.env.VERCEL_API_TOKEN || '').trim();
  if (vaToken) {
    try {
      const probe = await fetch(
        `https://api.vercel.com/v1/query/web-analytics/visits/count?projectId=${VERCEL_PROJECT_ID}&teamId=${VERCEL_TEAM_ID}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${vaToken}` },
          signal: AbortSignal.timeout(2000),
        }
      );
      vaEnabled = probe.ok;
    } catch {
      vaEnabled = false;
    }
  }

  return res.status(200).json({
    ok: true,
    gaMeasurementId,
    vaEnabled,
  });
}
