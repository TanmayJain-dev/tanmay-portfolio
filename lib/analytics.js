import crypto from 'crypto';
import { list, put } from '@vercel/blob';

const VERCEL_PROJECT_ID = 'prj_wL574tir4VDpwlS1heQ6wdPv3ZFM';
const VERCEL_TEAM_ID = 'team_Yd8keKh8OzPOh9modGqsEG4N';
const EVENTS_PREFIX = 'telemetry/v1/';

const ALLOWED_TYPES = new Set([
  'pageview',
  'realm',
  'spread',
  'project',
  'outbound',
  'resume',
  'media',
  'contact',
]);

export function cleanSeg(val, maxLen = 40) {
  const s = String(val || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/__+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
  return s || 'none';
}

export function decodeSeg(seg) {
  if (!seg || seg === 'none') return '';
  return seg.replace(/_/g, ' ');
}

export function getIstDateStr(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {}
  return date.toISOString().slice(0, 10);
}

export function parseUserAgent(ua = '') {
  const s = String(ua);
  let device = 'Desktop';
  if (/ipad|tablet|playbook|silk/i.test(s)) device = 'Tablet';
  else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(s)) device = 'Mobile';

  let os = 'Other';
  if (/windows nt/i.test(s)) os = 'Windows';
  else if (/iphone|ipad|ipod/i.test(s)) os = 'iOS';
  else if (/android/i.test(s)) os = 'Android';
  else if (/mac os x|macintosh/i.test(s)) os = 'macOS';
  else if (/linux|x11/i.test(s)) os = 'Linux';

  let browser = 'Other';
  if (/edg\//i.test(s)) browser = 'Edge';
  else if (/opr\//i.test(s) || /opera/i.test(s)) browser = 'Opera';
  else if (/chrome|crios/i.test(s)) browser = 'Chrome';
  else if (/safari/i.test(s) && !/chrome|crios/i.test(s)) browser = 'Safari';
  else if (/firefox|fxios/i.test(s)) browser = 'Firefox';

  const isBot = /bot|crawl|spider|slurp|lighthouse|headless|curl|wget|python-requests/i.test(s);
  return { device, os, browser, isBot };
}

export async function recordTelemetryEvent({
  type,
  label = '',
  detail = '',
  sessionId = '',
  referrer = '',
  ip = '',
  ua = '',
  country = 'Unknown',
  city = 'Unknown',
}) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { recorded: false, reason: 'blob_not_configured' };
  }

  const eventType = ALLOWED_TYPES.has(type) ? type : 'pageview';
  const parsed = parseUserAgent(ua);
  if (parsed.isBot) {
    return { recorded: false, reason: 'bot_filtered' };
  }

  const now = new Date();
  const dayIst = getIstDateStr(now);
  const tsMs = now.getTime();
  const visitorHash = crypto
    .createHash('sha256')
    .update(`${ip}|${ua}|${dayIst}`)
    .digest('hex')
    .slice(0, 12);
  const sessionShort = cleanSeg(sessionId || visitorHash, 12);
  const rand = crypto.randomBytes(2).toString('hex');

  let refHost = 'Direct';
  if (referrer) {
    try {
      const u = new URL(referrer.startsWith('http') ? referrer : `https://${referrer}`);
      const h = u.hostname.replace(/^www\./, '');
      if (h && !h.includes('tanmayjain-dev.vercel.app')) refHost = h;
    } catch {
      refHost = referrer.slice(0, 32);
    }
  }

  const pathname = [
    `${EVENTS_PREFIX}${dayIst}/${tsMs}_${rand}`,
    visitorHash,
    sessionShort,
    eventType,
    cleanSeg(label, 38),
    cleanSeg(detail, 38),
    cleanSeg(country, 8),
    cleanSeg(city, 24),
    parsed.device,
    parsed.os,
    parsed.browser,
    cleanSeg(refHost, 36),
  ].join('__') + '.txt';

  await put(pathname, '1', {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: 'text/plain',
  });

  return { recorded: true, eventType, dayIst };
}

async function fetchVercelAnalyticsJson(path, params, token) {
  const qs = new URLSearchParams();
  qs.set('projectId', VERCEL_PROJECT_ID);
  qs.set('teamId', VERCEL_TEAM_ID);
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((item) => qs.append(k, item));
    else qs.set(k, v);
  }
  const res = await fetch(`https://api.vercel.com${path}?${qs.toString()}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(4500),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.code || data?.error?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

function readVaRows(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result?.data)) return payload.result.data;
  return [];
}

function readVaTotals(payload) {
  const target = payload?.data || payload?.result?.data || payload || {};
  return {
    visitors: Number(target.visitors ?? target.count ?? 0) || 0,
    pageviews: Number(target.pageviews ?? target.count ?? 0) || 0,
  };
}

export async function getVercelAnalyticsData() {
  const token = process.env.VERCEL_ANALYTICS_TOKEN || process.env.VERCEL_API_TOKEN;
  if (!token) return { configured: false, enabled: false };

  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const since7 = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const until = new Date(now.getTime() + 86400_000).toISOString();

  try {
    const [allRes, sevenRes, refRes, devRes, countryRes, dailyRes] = await Promise.all([
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/count', {}, token),
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/count', { since: since7, until }, token),
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/aggregate', { by: ['referrerHostname'], since: since30, until, limit: '8' }, token),
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/aggregate', { by: ['deviceType'], since: since30, until, limit: '5' }, token),
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/aggregate', { by: ['country'], since: since30, until, limit: '8' }, token),
      fetchVercelAnalyticsJson('/v1/query/web-analytics/visits/aggregate', { by: ['day'], since: since7, until, limit: '10' }, token),
    ]);

    return {
      configured: true,
      enabled: true,
      totals: readVaTotals(allRes),
      last7: readVaTotals(sevenRes),
      referrers: readVaRows(refRes).map((r) => ({ name: String(r.referrerHostname || 'Direct'), visitors: Number(r.visitors || 0), pageviews: Number(r.pageviews || 0) })),
      devices: readVaRows(devRes).map((r) => ({ name: String(r.deviceType || 'Unknown'), visitors: Number(r.visitors || 0), pageviews: Number(r.pageviews || 0) })),
      countries: readVaRows(countryRes).map((r) => ({ name: String(r.country || 'Unknown'), visitors: Number(r.visitors || 0), pageviews: Number(r.pageviews || 0) })),
      daily: readVaRows(dailyRes)
        .map((r) => ({ date: String(r.timestamp || r.day || '').slice(0, 10), visitors: Number(r.visitors || 0), pageviews: Number(r.pageviews || 0) }))
        .filter((d) => d.date)
        .sort((a, b) => a.date.localeCompare(b.date)),
    };
  } catch (err) {
    const code = err instanceof Error ? err.message : 'unavailable';
    return {
      configured: true,
      enabled: false,
      error: code,
    };
  }
}

export async function getBlobTelemetryEvents(days = 30) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { configured: false, events: [] };
  }

  const cutoff = getIstDateStr(new Date(Date.now() - days * 86400_000));
  const events = [];
  let cursor;

  do {
    const res = await list({ prefix: EVENTS_PREFIX, limit: 1000, cursor });
    for (const blob of res.blobs) {
      const rel = blob.pathname.slice(EVENTS_PREFIX.length);
      const slashIdx = rel.indexOf('/');
      if (slashIdx < 0) continue;
      const dayIst = rel.slice(0, slashIdx);
      if (dayIst < cutoff) continue;

      const leaf = rel.slice(slashIdx + 1).replace(/\.txt$/, '');
      const parts = leaf.split('__');
      if (parts.length < 12) continue;
      const [tsPart, visitorHash, sessionShort, type, rawLabel, rawDetail, country, rawCity, device, os, browser, rawRef] = parts;
      const tsMs = Number(tsPart.split('_')[0]) || blob.uploadedAt.getTime();

      events.push({
        dayIst,
        tsMs,
        iso: new Date(tsMs).toISOString(),
        visitorHash,
        sessionShort,
        type,
        label: decodeSeg(rawLabel),
        detail: decodeSeg(rawDetail),
        country: country === 'none' ? 'Unknown' : country,
        city: rawCity === 'none' ? '' : decodeSeg(rawCity),
        device,
        os,
        browser,
        referrer: rawRef === 'none' ? 'Direct' : rawRef,
      });
    }
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor);

  events.sort((a, b) => b.tsMs - a.tsMs);
  return { configured: true, events };
}

function incMap(map, key, amount = 1) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + amount);
}

function topEntries(map, limit = 10) {
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export async function getPortfolioAnalyticsSummary() {
  const [blobData, vercelVa] = await Promise.all([
    getBlobTelemetryEvents(30),
    getVercelAnalyticsData(),
  ]);

  const todayIst = getIstDateStr(new Date());
  const yesterdayIst = getIstDateStr(new Date(Date.now() - 86400_000));

  const events = blobData.events || [];
  const uniqueVisitors30 = new Set();
  const uniqueSessions30 = new Set();
  const uniqueVisitors7 = new Set();
  const uniqueVisitorsToday = new Set();
  const uniqueVisitorsYesterday = new Set();

  const cutoff7 = getIstDateStr(new Date(Date.now() - 6 * 86400_000));

  let pageviews30 = 0, pageviews7 = 0, pageviewsToday = 0, pageviewsYesterday = 0;
  let actionsToday = 0;

  const dailyMap = new Map();
  for (let i = 13; i >= 0; i--) {
    const d = getIstDateStr(new Date(Date.now() - i * 86400_000));
    dailyMap.set(d, { date: d, visitorsSet: new Set(), pageviews: 0, interactions: 0 });
  }

  const realmVisitors = {
    landing: new Set(),
    book_open: new Set(),
    orbit_3d: new Set(),
    spatial_wall: new Set(),
    index_2d: new Set(),
  };

  const projectViews = new Map();
  const projectOutbound = new Map();
  const refMap = new Map();
  const countryMap = new Map();
  const cityMap = new Map();
  const deviceMap = new Map();
  const osMap = new Map();
  const browserMap = new Map();

  const actions = {
    caseStudies: 0,
    resumeOpens: 0,
    resumeDownloads: 0,
    certViews: 0,
    stagePhotoViews: 0,
    phoneReveals: 0,
    contactModalOpens: 0,
    contactPings: 0,
    liveLaunches: 0,
    githubClicks: 0,
  };
  const actionsTodayBreakdown = {
    caseStudies: 0,
    resumeOpens: 0,
    phoneReveals: 0,
    contactPings: 0,
    liveLaunches: 0,
  };

  const sessionSeenForDims = new Set();

  for (const ev of events) {
    uniqueVisitors30.add(ev.visitorHash);
    uniqueSessions30.add(ev.sessionShort);
    if (ev.dayIst >= cutoff7) uniqueVisitors7.add(ev.visitorHash);
    if (ev.dayIst === todayIst) uniqueVisitorsToday.add(ev.visitorHash);
    if (ev.dayIst === yesterdayIst) uniqueVisitorsYesterday.add(ev.visitorHash);

    const dayBucket = dailyMap.get(ev.dayIst);
    if (dayBucket) dayBucket.visitorsSet.add(ev.visitorHash);

    if (!sessionSeenForDims.has(ev.sessionShort)) {
      sessionSeenForDims.add(ev.sessionShort);
      incMap(refMap, ev.referrer || 'Direct');
      incMap(countryMap, ev.country || 'Unknown');
      if (ev.city && ev.country !== 'Unknown') incMap(cityMap, `${ev.city}, ${ev.country}`);
      incMap(deviceMap, ev.device || 'Desktop');
      incMap(osMap, ev.os || 'Other');
      incMap(browserMap, ev.browser || 'Other');
    }

    if (ev.type === 'pageview') {
      pageviews30++;
      if (ev.dayIst >= cutoff7) pageviews7++;
      if (ev.dayIst === todayIst) pageviewsToday++;
      if (ev.dayIst === yesterdayIst) pageviewsYesterday++;
      realmVisitors.landing.add(ev.visitorHash);
      if (dayBucket) dayBucket.pageviews++;
    } else {
      if (ev.dayIst === todayIst) actionsToday++;
      if (dayBucket) dayBucket.interactions++;
    }

    if (ev.type === 'realm') {
      if (ev.label === 'book open') realmVisitors.book_open.add(ev.visitorHash);
      if (ev.label === '3d orbit') realmVisitors.orbit_3d.add(ev.visitorHash);
      if (ev.label === 'spatial gallery') realmVisitors.spatial_wall.add(ev.visitorHash);
      if (ev.label === '2d index') realmVisitors.index_2d.add(ev.visitorHash);
    } else if (ev.type === 'project') {
      actions.caseStudies++;
      if (ev.dayIst === todayIst) actionsTodayBreakdown.caseStudies++;
      incMap(projectViews, ev.label || 'Unknown');
    } else if (ev.type === 'outbound') {
      if (ev.label === 'live app') {
        actions.liveLaunches++;
        if (ev.dayIst === todayIst) actionsTodayBreakdown.liveLaunches++;
        incMap(projectOutbound, ev.detail || 'Live App');
      } else if (ev.label === 'github repo') {
        actions.githubClicks++;
        incMap(projectOutbound, ev.detail || 'GitHub');
      }
    } else if (ev.type === 'resume') {
      if (ev.label === 'download') actions.resumeDownloads++;
      else {
        actions.resumeOpens++;
        if (ev.dayIst === todayIst) actionsTodayBreakdown.resumeOpens++;
      }
    } else if (ev.type === 'media') {
      if (ev.label === 'cert') actions.certViews++;
      else if (ev.label === 'stage photo') actions.stagePhotoViews++;
    } else if (ev.type === 'contact') {
      if (ev.label === 'modal open') actions.contactModalOpens++;
      else if (ev.label === 'phone reveal') {
        actions.phoneReveals++;
        if (ev.dayIst === todayIst) actionsTodayBreakdown.phoneReveals++;
      } else if (ev.label === 'ping sent') {
        actions.contactPings++;
        if (ev.dayIst === todayIst) actionsTodayBreakdown.contactPings++;
      }
    }
  }

  const daily = [...dailyMap.values()].map((d) => ({
    date: d.date,
    visitors: d.visitorsSet.size,
    pageviews: d.pageviews,
    interactions: d.interactions,
  }));

  const projectBreakdown = [...projectViews.entries()]
    .map(([name, views]) => ({
      name,
      views,
      outbound: projectOutbound.get(name) || 0,
    }))
    .sort((a, b) => b.views - a.views);

  return {
    generatedAt: new Date().toISOString(),
    todayIst,
    yesterdayIst,
    sources: {
      blobConfigured: blobData.configured,
      vercelAnalytics: vercelVa,
      gaMeasurementIdConfigured: Boolean(process.env.GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    },
    kpis: {
      visitors30: uniqueVisitors30.size,
      sessions30: uniqueSessions30.size,
      pageviews30,
      events30: events.length,
      visitors7: uniqueVisitors7.size,
      pageviews7,
      visitorsToday: uniqueVisitorsToday.size,
      visitorsYesterday: uniqueVisitorsYesterday.size,
      pageviewsToday,
      pageviewsYesterday,
      actionsToday,
    },
    funnel: {
      landing: realmVisitors.landing.size,
      bookOpen: realmVisitors.book_open.size,
      orbit3d: realmVisitors.orbit_3d.size,
      spatialWall: realmVisitors.spatial_wall.size,
      index2d: realmVisitors.index_2d.size,
    },
    actions,
    actionsTodayBreakdown,
    daily,
    projects: projectBreakdown,
    referrers: topEntries(refMap, 8),
    countries: topEntries(countryMap, 8),
    cities: topEntries(cityMap, 8),
    devices: topEntries(deviceMap, 5),
    os: topEntries(osMap, 6),
    browsers: topEntries(browserMap, 6),
    recentEvents: events.slice(0, 45),
  };
}

export function buildTelegramDigestText(summary) {
  const k = summary.kpis;
  const va = summary.sources.vercelAnalytics;
  const delta = k.visitorsToday - k.visitorsYesterday;
  const deltaStr = delta > 0 ? `+${delta}` : String(delta);

  const topProjs = summary.projects.slice(0, 5)
    .map((p, i) => `  ${i + 1}. ${p.name} — ${p.views} view${p.views === 1 ? '' : 's'}${p.outbound ? ` (${p.outbound} clicks)` : ''}`)
    .join('\n') || '  No project opens recorded yet';

  const topRefs = summary.referrers.slice(0, 4)
    .map((r) => `${r.name} (${r.count})`)
    .join(', ') || 'Direct';

  const topLocs = summary.countries.slice(0, 4)
    .map((c) => `${c.name} (${c.count})`)
    .join(', ') || 'None yet';

  const a = summary.actionsTodayBreakdown;
  const funnelRate = k.visitors30 > 0 ? Math.round((summary.funnel.orbit3d / k.visitors30) * 100) : 0;

  const lines = [
    `📊 <b>Portfolio Daily Analytics (${summary.todayIst} IST)</b>`,
    ``,
    `<b>Today vs Yesterday</b>`,
    `• Unique Visitors: <b>${k.visitorsToday}</b> (${deltaStr} vs ${k.visitorsYesterday})`,
    `• Pageviews: <b>${k.pageviewsToday}</b> · Interactions: <b>${k.actionsToday}</b>`,
    ``,
    `<b>High-Intent Actions Today</b>`,
    `• Case Studies: ${a.caseStudies} · Live Launches: ${a.liveLaunches}`,
    `• Resume Opens: ${a.resumeOpens} · Phone Reveals: ${a.phoneReveals} · Pings: ${a.contactPings}`,
    ``,
    `<b>30-Day Rollup</b>`,
    `• Visitors: <b>${k.visitors30}</b> (7d: ${k.visitors7}) · Pageviews: <b>${k.pageviews30}</b>`,
    `• Monograph -> 3D Dive Rate: <b>${funnelRate}%</b>`,
    ``,
    `<b>Top Projects (30d)</b>`,
    topProjs,
    ``,
    `<b>Sources:</b> ${topRefs}`,
    `<b>Locations:</b> ${topLocs}`,
  ];

  if (va?.enabled) {
    lines.push(``, `<b>Vercel Web Analytics:</b> ${va.totals?.visitors || 0} visitors · ${va.totals?.pageviews || 0} views (30d)`);
  }

  lines.push(``, `🔗 <a href="https://tanmayjain-dev.vercel.app/stats">Open Full /stats Dashboard</a>`);
  return lines.join('\n');
}
