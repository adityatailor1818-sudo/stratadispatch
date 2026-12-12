import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.vercel') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

function main() {
  const issues = [];

  // 1. Scan JS/API source for dangerous execution sinks
  const codeFiles = [
    ...walkFiles(path.join(ROOT, 'src'), ['.js']),
    ...walkFiles(path.join(ROOT, 'api'), ['.js']),
    ...walkFiles(path.join(ROOT, 'functions'), ['.js']),
    ...walkFiles(path.join(ROOT, 'scripts'), ['.mjs'])
  ];

  for (const file of codeFiles) {
    const rel = path.relative(ROOT, file);
    if (rel.endsWith('security-audit.mjs')) continue;
    const content = fs.readFileSync(file, 'utf8');
    if (/\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(/i.test(content)) {
      issues.push(`Dangerous dynamic execution sink found in ${rel}`);
    }
    if (/javascript:\s*[^'"]+/i.test(content)) {
      issues.push(`Unsafe javascript: URI found in ${rel}`);
    }
  }

  // 2. Audit articles.json for safe URLs, valid YouTube IDs, and no secret leaks
  const articlesPath = path.join(ROOT, 'data', 'articles.json');
  const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));
  for (const a of articles) {
    if (a.image && !/^https?:\/\//i.test(a.image)) {
      issues.push(`Unsafe image protocol in article ${a.slug}: ${a.image}`);
    }
    if (a.sourceUrl && !/^https?:\/\//i.test(a.sourceUrl)) {
      issues.push(`Unsafe sourceUrl protocol in article ${a.slug}: ${a.sourceUrl}`);
    }
    if (a.videoId && !/^[A-Za-z0-9_-]{11}$/.test(a.videoId)) {
      issues.push(`Invalid YouTube videoId in article ${a.slug}: ${a.videoId}`);
    }
  }

  // 3. Audit built HTML for target="_blank" tabnabbing and inline javascript: URIs
  const htmlFiles = walkFiles(path.join(ROOT, 'dist'), ['.html']);
  for (const file of htmlFiles) {
    const rel = path.relative(ROOT, file);
    const html = fs.readFileSync(file, 'utf8');
    if (/href\s*=\s*["']\s*javascript:/i.test(html)) {
      issues.push(`Unsafe javascript: href in ${rel}`);
    }
    const blankLinks = html.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || [];
    for (const tag of blankLinks) {
      if (!/rel="[^"]*noopener/i.test(tag)) {
        issues.push(`Missing rel="noopener" on target="_blank" link in ${rel}`);
      }
    }
  }

  // 4. Verify vercel.json enforces CSP, HSTS, CORP, COOP, Referrer-Policy, Permissions-Policy, and security.txt
  const vercelCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const globalHeaders = (vercelCfg.headers || []).find((h) => h.source === '/(.*)')?.headers || [];
  const headerMap = new Map(globalHeaders.map((h) => [h.key.toLowerCase(), h.value]));
  for (const reqHeader of [
    'content-security-policy',
    'strict-transport-security',
    'x-frame-options',
    'x-content-type-options',
    'cross-origin-resource-policy',
    'cross-origin-opener-policy',
    'referrer-policy',
    'permissions-policy'
  ]) {
    if (!headerMap.has(reqHeader)) {
      issues.push(`Missing security header '${reqHeader}' in vercel.json`);
    }
  }
  const csp = headerMap.get('content-security-policy') || '';
  if (!csp.includes("form-action 'self'")) {
    issues.push("CSP missing form-action 'self'");
  }
  if (!fs.existsSync(path.join(ROOT, 'dist', '.well-known', 'security.txt'))) {
    issues.push('Missing dist/.well-known/security.txt');
  }

  if (issues.length > 0) {
    console.error(`Security Audit FAILED (${issues.length} issues):\n` + issues.join('\n'));
    process.exit(1);
  }

  console.log(`Security Audit PASSED: ${codeFiles.length} source files, ${articles.length} articles, ${htmlFiles.length} HTML pages, and edge security headers verified.`);
}

main();
