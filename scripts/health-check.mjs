import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function assert(cond, msg, errors) {
  if (!cond) errors.push(msg);
}

function main() {
  const errors = [];
  assert(fs.existsSync(DIST), 'dist/ directory missing. Run npm run build first.', errors);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }

  const requiredFiles = [
    'index.html',
    'en/index.html',
    'hi/index.html',
    'en/search/index.html',
    'hi/search/index.html',
    'sitemap.xml',
    'news-sitemap.xml',
    'video-sitemap.xml',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'rss.xml',
    'rss-hi.xml',
    'search-index.json',
    'archive-en.json',
    'archive-hi.json',
    'latest.json',
    'ads.txt',
    '404.html',
    'favicon.ico',
    'favicon.svg',
    '_headers',
    'assets/main.css',
    'assets/app.js'
  ];

  for (const rel of requiredFiles) {
    assert(fs.existsSync(path.join(DIST, rel)), `Missing required output file: ${rel}`, errors);
  }

  const htmlFiles = walkHtml(DIST);
  let checkedJsonLd = 0;
  let checkedLinks = 0;
  const existsCache = new Map();
  const pathExists = (p) => {
    if (!existsCache.has(p)) existsCache.set(p, fs.existsSync(p));
    return existsCache.get(p);
  };

  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file);
    if (rel === 'index.html' || rel === '404.html') continue;
    const html = fs.readFileSync(file, 'utf8');

    assert(html.includes('<meta name="viewport"'), `Missing viewport meta in ${rel}`, errors);
    assert(html.includes('rel="canonical"'), `Missing canonical tag in ${rel}`, errors);
    assert(html.includes('hreflang="en"') && html.includes('hreflang="hi"'), `Missing bilingual hreflang tags in ${rel}`, errors);

    assert(!/<a\b[^>]*href\s*=\s*["']\s*["']/i.test(html), `Empty href="" anchor found in ${rel}`, errors);

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    for (const m of ldMatches) {
      try {
        const parsed = JSON.parse(m[1]);
        assert(
          !(parsed['@type'] === 'NewsArticle' && parsed.aggregateRating),
          `Unsupported aggregateRating on NewsArticle in ${rel}`,
          errors
        );
        checkedJsonLd += 1;
      } catch (e) {
        errors.push(`Invalid JSON-LD in ${rel}: ${e.message}`);
      }
    }

    // Verify all internal links resolve cleanly (zero 404s)
    const linkMatches = [...html.matchAll(/href="(\/[^"#?]*)"/g)];
    for (const m of linkMatches) {
      const target = m[1];
      if (target === '/') continue;
      const cleanRel = target.slice(1);
      const diskPath = target.endsWith('/')
        ? path.join(DIST, cleanRel, 'index.html')
        : path.join(DIST, cleanRel);
      assert(pathExists(diskPath), `Broken internal link ${target} in ${rel}`, errors);
      checkedLinks += 1;
    }

    // Verify local asset references exist (strip ?v= cache-buster query string)
    const srcMatches = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)(?:\?[^"]*)?"/g)];
    for (const m of srcMatches) {
      const assetPath = path.join(DIST, m[1].slice(1));
      assert(pathExists(assetPath), `Broken asset link ${m[1]} in ${rel}`, errors);
    }
  }

  if (errors.length > 0) {
    console.error(`Health check FAILED (${errors.length} issues):\n` + errors.join('\n'));
    process.exit(1);
  }

  console.log(`Health check PASSED: ${htmlFiles.length} HTML pages, ${checkedJsonLd} JSON-LD schemas, ${checkedLinks} internal links, sitemaps, RSS feeds, and assets verified.`);
}

main();
