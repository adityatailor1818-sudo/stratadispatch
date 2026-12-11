import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REPORT_PATH = path.join(ROOT, 'data', 'analytics-report.json');

const PROPERTY_ID = (process.env.GA4_PROPERTY_ID || '').trim();
const SA_JSON_RAW = (process.env.GA4_SERVICE_ACCOUNT_JSON || '').trim();

function base64Url(input) {
  return Buffer.from(input).toString('base64url');
}

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  }));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(sa.private_key, 'base64url');
  const jwt = `${header}.${claim}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(jwt)}`
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed: HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function runGa4Report(token, body) {
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(PROPERTY_ID)}:runReport`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    throw new Error(`GA4 Data API failed: HTTP ${res.status}`);
  }
  return res.json();
}

async function main() {
  if (!PROPERTY_ID || !SA_JSON_RAW) {
    console.log('GA4 Data API skipped (GA4_PROPERTY_ID / GA4_SERVICE_ACCOUNT_JSON not yet configured).');
    return;
  }

  const sa = JSON.parse(SA_JSON_RAW);
  const token = await getAccessToken(sa);

  const [overview, countries, topPages, sources] = await Promise.all([
    runGa4Report(token, {
      dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }]
    }),
    runGa4Report(token, {
      dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      limit: 10
    }),
    runGa4Report(token, {
      dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }],
      limit: 15
    }),
    runGa4Report(token, {
      dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'sessionSourceMedium' }],
      metrics: [{ name: 'sessions' }],
      limit: 10
    })
  ]);

  const mapRows = (resp) => (resp.rows || []).map((r) => ({
    dims: (r.dimensionValues || []).map((d) => d.value),
    vals: (r.metricValues || []).map((m) => Number(m.value))
  }));

  const ovRow = mapRows(overview)[0]?.vals || [0, 0, 0];
  const report = {
    updatedAt: new Date().toISOString(),
    last7Days: {
      activeUsers: ovRow[0] || 0,
      pageViews: ovRow[1] || 0,
      sessions: ovRow[2] || 0
    },
    topCountries: mapRows(countries).map((r) => ({ country: r.dims[0], users: r.vals[0], views: r.vals[1] })),
    topPages: mapRows(topPages).map((r) => ({ path: r.dims[0], views: r.vals[0] })),
    trafficSources: mapRows(sources).map((r) => ({ source: r.dims[0], sessions: r.vals[0] }))
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(`GA4 Report updated: ${report.last7Days.activeUsers} users, ${report.last7Days.pageViews} views (7d).`);
}

main().catch((err) => {
  console.warn('[Self-Heal] GA4 report skipped cleanly:', err.message);
  process.exit(0);
});
