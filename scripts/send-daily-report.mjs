import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const GMAIL_USER = (process.env.GMAIL_USER || 'adityataylor1818@gmail.com').trim();
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const TO_EMAIL = (process.env.REPORT_TO_EMAIL || 'adityataylor1818@gmail.com').trim();
const SITE_URL = (process.env.SITE_URL || 'https://stratadispatch.vercel.app').replace(/\/+$/, '');

function loadJson(rel, fallback) {
  try {
    const p = path.join(ROOT, rel);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (_) {}
  return fallback;
}

const REPORT_MODE = (process.env.REPORT_MODE || 'daily_seo').trim();

function buildReportBody() {
  const articles = loadJson('data/articles.json', []);
  const seo = loadJson('data/seo-keywords.json', { coreKeywords: [], updatedAt: '' });
  const now = new Date();
  const cutoff24h = now.getTime() - 24 * 3600 * 1000;
  const recent24h = articles.filter((a) => Date.parse(a.publishedAt) >= cutoff24h);
  const byCat = {};
  for (const a of articles) byCat[a.category] = (byCat[a.category] || 0) + 1;

  const catLines = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `  - ${k}: ${v}`)
    .join('\n');

  const latestHeadlines = articles
    .slice(0, 5)
    .map((a) => `  - ${a.en.title}\n    ${SITE_URL}/en/news/${a.slug}/`)
    .join('\n');

  const topKeywords = (seo.coreKeywords || []).slice(0, 10).join(', ');
  const subject = REPORT_MODE === 'live_update'
    ? `StrataDispatch Live Update — ${now.toISOString().slice(0, 16).replace('T', ' ')} UTC (${articles.length} Articles)`
    : `StrataDispatch Daily SEO & Live Report — ${now.toISOString().slice(0, 10)} (${articles.length} Articles)`;

  const body = [
    REPORT_MODE === 'live_update'
      ? `StrataDispatch Live Website Update Notification`
      : `StrataDispatch Daily Automated SEO & Website Report`,
    `Date (UTC): ${now.toISOString()}`,
    `Website URL: ${SITE_URL}`,
    ``,
    `1. LIVE CONTENT & ARCHIVE STATUS`,
    `- Total Bilingual Stories: ${articles.length} (${articles.length * 2} live EN+HI pages)`,
    `- New Stories Published (Last 24h): ${recent24h.length}`,
    `- Latest Story Timestamp: ${articles[0]?.publishedAt || 'N/A'}`,
    ``,
    `2. LATEST PUBLISHED HEADLINES`,
    latestHeadlines,
    ``,
    `3. DAILY SEO & DISCOVERY STATUS`,
    `- SEO Optimizer Last Run: ${seo.updatedAt || now.toISOString()}`,
    `- Active Trending Keywords: ${topKeywords || 'Core USA & Global News'}`,
    `- Sitemaps: ${SITE_URL}/sitemap.xml, ${SITE_URL}/news-sitemap.xml, ${SITE_URL}/video-sitemap.xml`,
    `- AI / GEO Index: ${SITE_URL}/llms.txt & ${SITE_URL}/llms-full.txt`,
    ``,
    `4. CATEGORY COVERAGE`,
    catLines,
    ``,
    `5. SECURITY & AUTOMATION`,
    `- Cloud Pipeline: GitHub Actions (15-Min Auto-News + Instant Update Email + Daily SEO + 3x Auto-Retry)`,
    `- Security Headers: CSP (form-action 'self'), HSTS, CORP (same-site), XFO, security.txt`,
    `- Status: Automated cloud operations running independently (no PC or Antigravity login required).`
  ].join('\n');

  return { subject, body };
}

function sendSmtpOnce({ user, pass, to, subject, body }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(465, 'smtp.gmail.com', { servername: 'smtp.gmail.com' });
    socket.setEncoding('utf8');
    let buffer = '';
    let step = 0;

    const fail = (err) => {
      try { socket.destroy(); } catch (_) {}
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    const sendLine = (line) => socket.write(`${line}\r\n`);

    const msg = [
      `From: "StrataDispatch Automation" <${user}>`,
      `To: <${to}>`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/plain; charset=UTF-8`,
      ``,
      body.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..'),
      `.`
    ].join('\r\n');

    const b64User = Buffer.from(user, 'utf8').toString('base64');
    const b64Pass = Buffer.from(pass, 'utf8').toString('base64');

    socket.on('error', fail);
    socket.setTimeout(15000, () => fail(new Error('SMTP connection timeout')));

    socket.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line || /^\d{3}-/.test(line)) continue;
        const code = Number(line.slice(0, 3));
        if (code >= 400) return fail(new Error(`SMTP ${code}: ${line}`));

        if (step === 0 && code === 220) {
          step = 1;
          sendLine('EHLO stratadispatch.local');
        } else if (step === 1 && code === 250) {
          step = 2;
          sendLine('AUTH LOGIN');
        } else if (step === 2 && code === 334) {
          step = 3;
          sendLine(b64User);
        } else if (step === 3 && code === 334) {
          step = 4;
          sendLine(b64Pass);
        } else if (step === 4 && code === 235) {
          step = 5;
          sendLine(`MAIL FROM:<${user}>`);
        } else if (step === 5 && code === 250) {
          step = 6;
          sendLine(`RCPT TO:<${to}>`);
        } else if (step === 6 && code === 250) {
          step = 7;
          sendLine('DATA');
        } else if (step === 7 && code === 354) {
          step = 8;
          socket.write(`${msg}\r\n`);
        } else if (step === 8 && code === 250) {
          step = 9;
          sendLine('QUIT');
          socket.end();
          resolve();
        }
      }
    });
  });
}

async function main() {
  const { subject, body } = buildReportBody();
  console.log('--- Daily SEO Report Preview ---');
  console.log(subject);
  console.log(body);

  if (!GMAIL_APP_PASSWORD) {
    console.warn('GMAIL_APP_PASSWORD secret is not set yet; skipping SMTP email send.');
    return;
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await sendSmtpOnce({ user: GMAIL_USER, pass: GMAIL_APP_PASSWORD, to: TO_EMAIL, subject, body });
      console.log(`Daily SEO report email sent successfully to ${TO_EMAIL} on attempt ${attempt}.`);
      return;
    } catch (err) {
      console.error(`Attempt ${attempt}/${maxAttempts} failed: ${err.message}`);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 5000));
      } else {
        process.exit(1);
      }
    }
  }
}

main();
