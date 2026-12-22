import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL,
  GA_MEASUREMENT_ID,
  GOOGLE_SITE_VERIFICATION,
  INDEXNOW_KEY,
  BRAND,
  CATEGORIES,
  CATEGORY_SEO,
  UI,
  COMPLIANCE_PAGES,
  escapeHtml,
  formatDate,
  slugifyTag,
  generateSvgFallback
} from './templates.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'articles.json');
const KEYWORDS_PATH = path.join(ROOT, 'data', 'seo-keywords.json');
const DIST = path.join(ROOT, 'dist');
const BUILD_ID = new Date().toISOString();
const ASSET_VER = Date.now().toString(36);

let seoKeywordStore = {
  coreKeywords: ['US breaking news today', 'world news live updates', 'USA politics', 'Wall Street economy', 'AI technology news', 'global breaking news 24/7'],
  categoryKeywords: {}
};
try {
  if (fs.existsSync(KEYWORDS_PATH)) {
    seoKeywordStore = { ...seoKeywordStore, ...JSON.parse(fs.readFileSync(KEYWORDS_PATH, 'utf8')) };
  }
} catch (_) {}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeOut(relPath, content) {
  const full = path.join(DIST, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, 'utf8');
}

function getCatLabel(catId, lang) {
  const cat = CATEGORIES.find((c) => c.id === catId);
  return cat ? cat[lang] : catId.toUpperCase();
}

function truncateHeadline(text = '', maxLen = 68) {
  const clean = String(text).trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > 24 ? cut.slice(0, lastSpace) : cut}…`;
}

function getArticleImage(a) {
  if (a.image && /^https?:\/\//i.test(a.image)) return a.image;
  if (a.videoId) return `https://i.ytimg.com/vi/${a.videoId}/hqdefault.jpg`;
  return '/assets/covers/fallback.svg';
}

function sortArticlesForEdition(articles, lang) {
  return [...articles].sort((a, b) => {
    const diff = Math.abs(new Date(a.publishedAt) - new Date(b.publishedAt));
    if (lang === 'hi') {
      const aIn = a.region === 'IN' || a.category === 'india' ? 1 : 0;
      const bIn = b.region === 'IN' || b.category === 'india' ? 1 : 0;
      if (aIn !== bIn && diff < 12 * 3600 * 1000) return bIn - aIn;
    } else {
      const aUs = a.region === 'US' || a.category === 'usa' || a.category === 'world' ? 1 : 0;
      const bUs = b.region === 'US' || b.category === 'usa' || b.category === 'world' ? 1 : 0;
      if (aUs !== bUs && diff < 6 * 3600 * 1000) return bUs - aUs;
    }
    return new Date(b.publishedAt) - new Date(a.publishedAt);
  });
}

function pickSection(pool, usedIds, predicate, count) {
  const matched = [];
  for (const a of pool) {
    if (matched.length >= count) break;
    if (!usedIds.has(a.id) && predicate(a)) {
      matched.push(a);
      usedIds.add(a.id);
    }
  }
  if (matched.length < count) {
    for (const a of pool) {
      if (matched.length >= count) break;
      if (predicate(a) && !matched.some((m) => m.id === a.id)) {
        matched.push(a);
      }
    }
  }
  return matched;
}

function renderShell({
  lang,
  title,
  description,
  canonicalPath,
  altEnPath,
  altHiPath,
  activeCat = '',
  keywords = [],
  ogType = 'website',
  ogImage = `${SITE_URL}/assets/covers/og-default.svg`,
  robotsMeta = 'index, follow, max-image-preview:large, max-snippet:-1',
  extraMetaHtml = '',
  jsonLd = [],
  breakingArticles = [],
  bodyHtml
}) {
  const t = UI[lang];
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const enUrl = `${SITE_URL}${altEnPath}`;
  const hiUrl = `${SITE_URL}${altHiPath}`;
  const metaKeywords = (keywords.length ? keywords : seoKeywordStore.coreKeywords).slice(0, 12).join(', ');

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: BRAND.name,
    url: SITE_URL,
    logo: `${SITE_URL}/assets/covers/og-default.svg`,
    publishingPrinciples: `${SITE_URL}/${lang}/editorial-policy/`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'editorial',
      email: BRAND.email
    }
  };

  const schemasHtml = [orgSchema, ...jsonLd]
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join('\n  ');

  const breakingHtml = breakingArticles
    .slice(0, 6)
    .map((a) => `<a href="/${lang}/news/${a.slug}/">${escapeHtml(a[lang].title)}</a>`)
    .join('<span aria-hidden="true">·</span>');

  const catLinksHtml = CATEGORIES.map((c) => {
    const active = activeCat === c.id ? 'active' : '';
    return `<a class="cat-link ${active}" href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a>`;
  }).join('');

  const gaSnippet = GA_MEASUREMENT_ID
    ? `<!-- Google Analytics 4 (GA4 · DPDP Act 2023 Consent-Aware) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    (function(){
      var optedOut = false;
      try { optedOut = localStorage.getItem('sd_cookie_ok') === '0'; } catch(e) {}
      gtag('consent', 'default', {
        analytics_storage: optedOut ? 'denied' : 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    })();
    gtag('js', new Date());
    gtag('config', '${escapeHtml(GA_MEASUREMENT_ID)}', { edition: '${lang}', anonymize_ip: true });
  </script>`
    : `<!-- GA4 ready: set GA_MEASUREMENT_ID env var or gaMeasurementId in data/site-config.json -->`;

  return `<!DOCTYPE html>
<html lang="${lang}" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="sd-build" content="${BUILD_ID}">
  <title>${escapeHtml(title)}</title>
  ${gaSnippet}
  <meta name="description" content="${escapeHtml(description)}">
  ${GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${escapeHtml(GOOGLE_SITE_VERIFICATION)}">` : ''}
  <meta name="geo.region" content="${lang === 'hi' ? 'IN' : 'US'}">
  <meta name="robots" content="${robotsMeta}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="apple-touch-icon" href="/assets/covers/apple-touch-icon.svg">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="alternate" hreflang="en-us" href="${enUrl}">
  <link rel="alternate" hreflang="en-gb" href="${enUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="hi-in" href="${hiUrl}">
  <link rel="alternate" hreflang="hi" href="${hiUrl}">
  <link rel="alternate" hreflang="x-default" href="${enUrl}">
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} English RSS" href="${SITE_URL}/rss.xml">
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} Hindi RSS" href="${SITE_URL}/rss-hi.xml">

  <meta property="og:site_name" content="${BRAND.name}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:locale" content="${lang === 'hi' ? 'hi_IN' : 'en_US'}">
  <meta property="og:locale:alternate" content="${lang === 'hi' ? 'en_US' : 'hi_IN'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${ogImage}">
  ${extraMetaHtml}

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700;6..72,800&family=Noto+Sans+Devanagari:wght@400;600;700;800&family=Noto+Serif+Devanagari:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/main.css?v=${ASSET_VER}">
  <script>
    (function(){try{var r=document.documentElement;var m=localStorage.getItem('sd_theme_mode')||localStorage.getItem('sd_theme')||'light';if(m==='dark'||(m==='auto'&&window.matchMedia('(prefers-color-scheme:dark)').matches))r.setAttribute('data-theme','dark');var f=localStorage.getItem('sd_font');if(f)r.setAttribute('data-font',f);var d=localStorage.getItem('sd_density');if(d)r.setAttribute('data-density',d);var tk=localStorage.getItem('sd_ticker');if(tk)r.setAttribute('data-ticker',tk);}catch(e){}})();
  </script>
  ${schemasHtml}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <div id="google_translate_element" style="display:none;" aria-hidden="true"></div>

  <button id="live-refresh-toast" class="live-refresh-toast" type="button">
    <span class="pulse-dot"></span> ${t.liveToast}
  </button>

  <header class="site-header">
    <div class="container header-row">
      <div class="header-left">
        <button id="open-menu-btn" class="icon-btn" type="button" aria-label="${t.menu}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
      <a class="brand-logo" href="/${lang}/">
        <span class="brand-mark">${BRAND.mark}</span>
        <span>${BRAND.name}</span>
        <span class="brand-edition">${t.editionBadge}</span>
      </a>
      <div class="header-right">
        <form class="header-search-form" action="/${lang}/search/" method="get" role="search">
          <label class="sr-only" for="header-search-input">${t.search}</label>
          <input id="header-search-input" class="header-search-input" name="q" type="search" autocomplete="off" placeholder="${t.searchPlaceholder}">
          <button class="header-search-submit" type="submit" aria-label="${t.searchBtn}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>
          </button>
          <div id="header-search-dropdown" class="header-search-dropdown"></div>
        </form>
        <div class="settings-wrap">
          <button id="settings-btn" class="icon-btn" type="button" aria-label="Settings" aria-expanded="false" aria-controls="settings-panel">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>
          </button>
          <div id="settings-panel" class="settings-panel" role="dialog" aria-label="${lang === 'hi' ? 'सेटिंग्स' : 'Reader Settings'}">
            <div class="settings-group">
              <span class="settings-label" style="display:flex;align-items:center;gap:6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                ${lang === 'hi' ? 'भाषा चुनें (Language)' : 'Language'}
              </span>
              <div class="seg-row" style="margin-bottom:8px;">
                <a class="seg-btn ${lang === 'en' ? 'active' : ''}" href="${altEnPath}" data-set-lang="en" style="display:inline-flex;align-items:center;justify-content:center;">English</a>
                <a class="seg-btn ${lang === 'hi' ? 'active' : ''}" href="${altHiPath}" data-set-lang="hi" style="display:inline-flex;align-items:center;justify-content:center;">हिन्दी (Hindi)</a>
              </div>
              <label class="sr-only" for="world-lang-select">All World Languages</label>
              <select id="world-lang-select" class="world-lang-select" style="width:100%;max-width:100%;height:36px;border-radius:8px;padding:0 10px;" aria-label="All World Languages">
                <option value="en">English (Default)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="es">Español (Spanish)</option>
                <option value="fr">Français (French)</option>
                <option value="de">Deutsch (German)</option>
                <option value="ar">العربية (Arabic)</option>
                <option value="zh-CN">中文 (Chinese)</option>
                <option value="ja">日本語 (Japanese)</option>
                <option value="pt">Português (Portuguese)</option>
                <option value="ru">Русский (Russian)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="ur">اردو (Urdu)</option>
                <option value="ko">한국어 (Korean)</option>
                <option value="it">Italiano (Italian)</option>
                <option value="tr">Türkçe (Turkish)</option>
                <option value="id">Bahasa Indonesia</option>
                <option value="nl">Nederlands (Dutch)</option>
              </select>
            </div>
            <div class="settings-group">
              <span class="settings-label" style="display:flex;align-items:center;gap:6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
                ${lang === 'hi' ? 'थीम (Theme)' : 'Appearance'}
              </span>
              <div class="seg-row">
                <button class="seg-btn" type="button" data-pref="sd_theme_mode" data-val="light" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/></svg>
                  ${lang === 'hi' ? 'लाइट' : 'Light'}
                </button>
                <button class="seg-btn" type="button" data-pref="sd_theme_mode" data-val="dark" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                  ${lang === 'hi' ? 'डार्क' : 'Dark'}
                </button>
                <button class="seg-btn" type="button" data-pref="sd_theme_mode" data-val="auto" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                  Auto
                </button>
              </div>
            </div>
            <div class="settings-group">
              <span class="settings-label" style="display:flex;align-items:center;gap:6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
                ${lang === 'hi' ? 'फ़ॉन्ट आकार (Font Size)' : 'Text Size'}
              </span>
              <div class="seg-row">
                <button class="seg-btn" type="button" data-pref="sd_font" data-val="md">A</button>
                <button class="seg-btn" type="button" data-pref="sd_font" data-val="lg">A+</button>
                <button class="seg-btn" type="button" data-pref="sd_font" data-val="xl">A++</button>
              </div>
            </div>
            <div class="settings-group">
              <span class="settings-label" style="display:flex;align-items:center;gap:6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                ${lang === 'hi' ? 'लेआउट (Layout Density)' : 'Layout Density'}
              </span>
              <div class="seg-row">
                <button class="seg-btn" type="button" data-pref="sd_density" data-val="comfortable">${lang === 'hi' ? 'आरामदायक' : 'Standard'}</button>
                <button class="seg-btn" type="button" data-pref="sd_density" data-val="compact">${lang === 'hi' ? 'सघन' : 'Compact'}</button>
              </div>
            </div>
            <div class="settings-group">
              <span class="settings-label" style="display:flex;align-items:center;gap:6px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                ${lang === 'hi' ? 'ऑन-डिवाइस गोपनीयता (DPDP)' : 'On-Device Privacy (DPDP)'}
              </span>
              <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted);line-height:1.45;">
                ${lang === 'hi' ? 'आपकी पसंद केवल आपके डिवाइस पर सुरक्षित है (हमारे सर्वर पर नहीं)।' : 'Preferences stay 100% on your own device (zero server PII).'}
              </p>
              <button id="clear-local-data-btn" class="seg-btn" type="button" style="width:100%;display:inline-flex;align-items:center;justify-content:center;gap:6px;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                ${lang === 'hi' ? 'मेरा लोकल डेटा हटाएं' : 'Delete My On-Device Data'}
              </button>
              <p id="clear-local-status" style="margin:6px 0 0;font-size:12px;color:var(--success);"></p>
            </div>
          </div>
        </div>
      </div>
    </div>
    <nav class="category-nav-wrap" aria-label="Primary News Categories">
      <div class="category-nav">
        <a class="cat-link ${activeCat === '' ? 'active' : ''}" href="/${lang}/">${t.topStories}</a>
        ${catLinksHtml}
      </div>
    </nav>
  </header>

  <div class="breaking-bar" role="region" aria-label="${t.breaking}">
    <div class="container breaking-inner">
      <span class="live-badge">
        <span class="pulse-dot"></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12a10 10 0 0 1 18-6"/><path d="M5 12a7 7 0 0 1 12.6-4.2"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>
        ${t.breaking}
      </span>
      <div class="breaking-scroll">${breakingHtml}</div>
    </div>
  </div>

  <main id="main-content" class="container">
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <div class="brand-logo" style="color:#fff;margin-bottom:10px;">
          <span class="brand-mark">${BRAND.mark}</span>
          <span>${BRAND.name}</span>
        </div>
        <p style="font-size:14px;color:#cbd5e1;margin:0 0 10px;">${t.footerDesc}</p>
        <p style="font-size:13px;color:#e2e8f0;margin:0 0 10px;">${lang === 'hi' ? 'संपर्क और ब्रांड कैंपेन:' : 'Contact & Brand Campaigns:'} <a href="mailto:${BRAND.email}" style="color:#93c5fd;text-decoration:underline;">${BRAND.email}</a></p>
        <p style="font-size:12px;color:#94a3b8;margin:0;">© 2026 ${BRAND.name}. All rights reserved.</p>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${t.sectionsTitle}</h3>
        <ul class="footer-links">
          ${CATEGORIES.slice(0, 7).map((c) => `<li><a href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${t.complianceTitle}</h3>
        <ul class="footer-links">
          ${COMPLIANCE_PAGES.map((p) => `<li><a href="/${lang}/${p.slug}/">${escapeHtml(p[lang].title)}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${lang === 'hi' ? 'अन्वेषण और संग्रह' : 'Explore &amp; Archives'}</h3>
        <ul class="footer-links">
          <li><a href="/${lang}/search/">${t.searchPageTitle}</a></li>
          <li><a href="/${lang}/page/2/">${lang === 'hi' ? 'समाचार संग्रह — पेज 2' : 'News Archive — Page 2'}</a></li>
          <li><a href="/${lang}/page/3/">${lang === 'hi' ? 'समाचार संग्रह — पेज 3' : 'News Archive — Page 3'}</a></li>
          <li><a href="/${lang}/category/video/">${escapeHtml(getCatLabel('video', lang))}</a></li>
          <li><a href="/${lang}/category/business/">${escapeHtml(getCatLabel('business', lang))}</a></li>
          <li><a href="/${lang}/category/technology/">${escapeHtml(getCatLabel('technology', lang))}</a></li>
        </ul>
      </div>
    </div>
  </footer>

  <!-- Slide-over Navigation Drawer -->
  <div id="drawer-backdrop" class="drawer-backdrop"></div>
  <aside id="nav-drawer" class="nav-drawer" aria-hidden="true" aria-label="Navigation Menu">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
      <strong>${BRAND.name}</strong>
      <button id="close-menu-btn" class="icon-btn" type="button" aria-label="${t.close}">✕</button>
    </div>
    <ul style="list-style:none;padding:0;margin:0;display:grid;gap:6px;">
      <li><a class="cat-link" href="/${lang}/">${t.topStories}</a></li>
      <li><a class="cat-link" href="/${lang}/search/">🔍 ${t.searchPageTitle}</a></li>
      ${CATEGORIES.map((c) => `<li><a class="cat-link" href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a></li>`).join('')}
    </ul>
  </aside>

  <!-- Instant Search Modal (Mobile & Quick Search) -->
  <div id="search-modal" class="search-modal" role="dialog" aria-modal="true" aria-label="${t.search}">
    <div class="search-panel">
      <form action="/${lang}/search/" method="get" style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
        <input id="search-input" name="q" type="search" autocomplete="off" placeholder="${t.searchPlaceholder}" style="flex:1;min-height:44px;padding:10px 14px;border:1px solid var(--border-strong);border-radius:8px;background:var(--bg);color:var(--ink);font-size:15px;">
        <button class="btn-primary" type="submit">${t.searchBtn}</button>
        <button id="close-search-btn" class="icon-btn" type="button" aria-label="${t.close}">✕</button>
      </form>
      <div id="search-results"></div>
    </div>
  </div>

  <!-- DPDP Cookie Consent Banner -->
  <div id="cookie-banner" class="cookie-banner" role="region" aria-label="Cookie Consent">
    <p style="margin:0;font-size:13px;color:var(--ink-secondary);flex:1 1 280px;">${t.cookieText} <a href="/${lang}/privacy-policy/" style="text-decoration:underline;color:var(--link);">${lang === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</a></p>
    <button id="cookie-accept" class="btn-primary" type="button">${t.cookieBtn}</button>
  </div>

  <script src="/assets/app.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

function renderThumbMedia(a, lang, { width = 640, height = 360, priority = false } = {}) {
  const coverUrl = getArticleImage(a);
  const title = escapeHtml(a[lang].title);
  const videoBadge = a.videoId ? `<span class="video-badge">▶ ${lang === 'hi' ? 'वीडियो' : 'VIDEO'}</span>` : '';
  return `<a class="thumb-16x9" href="/${lang}/news/${a.slug}/">
    <img src="${escapeHtml(coverUrl)}" alt="${title}" loading="${priority ? 'eager' : 'lazy'}" ${priority ? 'fetchpriority="high"' : ''} referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='/assets/covers/fallback.svg'" width="${width}" height="${height}">
    ${videoBadge}
  </a>`;
}

function renderFeedCard(a, lang) {
  const t = UI[lang];
  const loc = a[lang];
  const catLabel = getCatLabel(a.category, lang);
  return `<article class="feed-card story-card">
    ${renderThumbMedia(a, lang)}
    <div>
      <h3><a href="/${lang}/news/${a.slug}/">${escapeHtml(loc.title)}</a></h3>
      <p class="feed-summary">${escapeHtml(loc.summary)}</p>
      <div class="story-meta">
        <span class="meta-cat">${escapeHtml(catLabel)}</span>
        <span>·</span>
        <time data-relative datetime="${a.publishedAt}">${formatDate(a.publishedAt, lang)}</time>
        <span>·</span>
        <span>${a.readMinutes} ${t.minRead}</span>
      </div>
    </div>
  </article>`;
}

function renderSectionBand(title, catId, items, lang) {
  if (!items.length) return '';
  const t = UI[lang];
  return `<section class="section-block" aria-label="${escapeHtml(title)}">
    <div class="section-header">
      <h2 class="section-title">${escapeHtml(title)}</h2>
      ${catId ? `<a class="section-more" href="/${lang}/category/${catId}/">${t.readMore} ${escapeHtml(getCatLabel(catId, lang))} →</a>` : ''}
    </div>
    <div class="feed-grid">
      ${items.map((a) => renderFeedCard(a, lang)).join('')}
    </div>
  </section>`;
}

function renderNewsletterBand(lang) {
  const t = UI[lang];
  return `<section class="newsletter-band" aria-label="${t.newsletterTitle}">
    <div>
      <h2 style="margin:0 0 6px;font-family:var(--font-serif);font-size:1.35rem;">${t.newsletterTitle}</h2>
      <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:0.95rem;">${t.newsletterDesc}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button id="push-optin-btn" class="btn-outline" type="button">🔔 ${t.pushBtn}</button>
        <a class="btn-outline" href="${BRAND.whatsappChannel}" target="_blank" rel="noopener">💬 ${t.whatsappBtn}</a>
      </div>
    </div>
    <div>
      <form class="newsletter-form">
        <label class="sr-only" for="nl-email-${lang}">Email</label>
        <input id="nl-email-${lang}" type="email" required placeholder="you@example.com">
        <button class="btn-primary" type="submit">${t.newsletterBtn}</button>
      </form>
      <p class="newsletter-msg" style="margin:8px 0 0;font-size:13px;color:var(--success);"></p>
    </div>
  </section>`;
}

function renderHomePage(articles, lang) {
  const t = UI[lang];
  const sorted = sortArticlesForEdition(articles, lang);
  const used = new Set();

  const lead = sorted[0];
  const secondary = sorted[1] || sorted[0];
  if (lead) used.add(lead.id);
  if (secondary) used.add(secondary.id);

  const wireList = sorted.slice(2, 10);
  wireList.forEach((a) => used.add(a.id));

  const topDesk = pickSection(sorted, used, () => true, 6);
  const indiaDesk = pickSection(sorted, used, (a) => a.category === 'india' || a.region === 'IN', 6);
  const usaDesk = pickSection(sorted, used, (a) => a.category === 'usa' || a.region === 'US', 6);
  const videoDesk = pickSection(sorted, used, (a) => Boolean(a.videoId) || a.category === 'video', 6);
  const regionDesk = pickSection(
    sorted,
    used,
    (a) => ['usa', 'africa', 'asia-pacific', 'europe', 'americas', 'developing-nations', 'world'].includes(a.category),
    6
  );
  const bizTechDesk = pickSection(sorted, used, (a) => ['business', 'technology'].includes(a.category), 6);
  const sciSportDesk = pickSection(sorted, used, (a) => ['science', 'sports', 'entertainment'].includes(a.category), 6);
  const mostReadList = [...sorted].sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0)).slice(0, 10);

  // Continuous archive starts with remaining + full sorted depth
  const remaining = sorted.filter((a) => !used.has(a.id));
  const archiveInitial = (remaining.length >= 12 ? remaining : sorted).slice(0, 12);

  const webSiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: `${SITE_URL}/${lang}/`,
    inLanguage: lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/${lang}/search/?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  const leadLoc = lead[lang];
  const secLoc = secondary[lang];

  const regionDesks = ['usa', 'africa', 'asia-pacific', 'europe', 'americas', 'developing-nations'];

  const bodyHtml = `
    <div class="edition-strip">
      <span class="geo-chip">🌐 ${t.geoBanner}</span>
      <span>${formatDate(new Date().toISOString(), lang)}</span>
    </div>

    <section class="hero-section" aria-label="${t.topStories}">
      <div class="hero-grid">
        <article class="hero-lead story-card">
          ${renderThumbMedia(lead, lang, { width: 1280, height: 720, priority: true })}
          <h1 class="hero-title"><a href="/${lang}/news/${lead.slug}/">${escapeHtml(truncateHeadline(leadLoc.title, 68))}</a></h1>
          <p class="hero-deck">${escapeHtml(leadLoc.summary)}</p>
          <div class="takeaways-mini">
            <strong>${t.keyTakeaways}</strong>
            <ul>${leadLoc.takeaways.slice(0, 2).map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>
          </div>
          <div class="story-meta">
            <span class="meta-cat">${escapeHtml(getCatLabel(lead.category, lang))}</span>
            <span>·</span>
            <span>${escapeHtml(lead.author.name)}</span>
            <span>·</span>
            <time data-relative datetime="${lead.publishedAt}">${formatDate(lead.publishedAt, lang)}</time>
          </div>
        </article>

        <article class="story-card">
          ${renderThumbMedia(secondary, lang)}
          <h2 class="hero-secondary-title"><a href="/${lang}/news/${secondary.slug}/">${escapeHtml(secLoc.title)}</a></h2>
          <p class="hero-secondary-deck">${escapeHtml(secLoc.summary)}</p>
          <div class="story-meta">
            <span class="meta-cat">${escapeHtml(getCatLabel(secondary.category, lang))}</span>
            <span>·</span>
            <time data-relative datetime="${secondary.publishedAt}">${formatDate(secondary.publishedAt, lang)}</time>
          </div>
        </article>

        <aside class="wire-rail" aria-label="${t.liveWire}">
          <h2 class="rail-heading">● ${t.liveWire}</h2>
          ${wireList.map((a) => `
            <a class="wire-item" href="/${lang}/news/${a.slug}/">
              <div class="story-meta" style="margin-bottom:4px;">
                <span class="meta-cat">${escapeHtml(getCatLabel(a.category, lang))}</span>
                <span>·</span>
                <time data-relative datetime="${a.publishedAt}">${formatDate(a.publishedAt, lang)}</time>
              </div>
              <h3>${escapeHtml(a[lang].title)}</h3>
            </a>
          `).join('')}
        </aside>
      </div>
    </section>

    ${renderSectionBand(t.topStories, 'world', topDesk, lang)}
    ${renderSectionBand(getCatLabel('india', lang), 'india', indiaDesk, lang)}
    ${renderSectionBand(t.usaDesk, 'usa', usaDesk, lang)}

    <section class="video-showcase" aria-label="${t.videoDesk}">
      <div class="section-header">
        <h2 class="section-title">▶ ${t.videoDesk}</h2>
        <a class="section-more" href="/${lang}/category/video/" style="color:#f87171;">${t.readMore} ${escapeHtml(getCatLabel('video', lang))} →</a>
      </div>
      <div class="feed-grid">
        ${videoDesk.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
    </section>

    <section class="section-block" aria-label="${t.regionsDesk}">
      <div class="split-editorial">
        <div>
          <div class="section-header">
            <h2 class="section-title">${t.regionsDesk}</h2>
            <a class="section-more" href="/${lang}/category/developing-nations/">${t.readMore} ${escapeHtml(getCatLabel('developing-nations', lang))} →</a>
          </div>
          <div class="region-pills">
            ${regionDesks.map((id) => `<a class="region-pill" href="/${lang}/category/${id}/">${escapeHtml(getCatLabel(id, lang))}</a>`).join('')}
          </div>
          <div class="feed-grid">
            ${regionDesk.map((a) => renderFeedCard(a, lang)).join('')}
          </div>
        </div>
        <aside>
          <div class="section-header">
            <h2 class="section-title">${t.mostRead}</h2>
          </div>
          <ol class="most-read-list">
            ${mostReadList.map((a) => `
              <li>
                <a href="/${lang}/news/${a.slug}/">
                  <div>
                    <h3>${escapeHtml(a[lang].title)}</h3>
                    <div class="story-meta" style="margin-top:4px;">
                      <span class="meta-cat">${escapeHtml(getCatLabel(a.category, lang))}</span>
                    </div>
                  </div>
                </a>
              </li>
            `).join('')}
          </ol>
        </aside>
      </div>
    </section>

    ${renderSectionBand(t.businessTechDesk, 'business', bizTechDesk, lang)}
    ${renderSectionBand(t.scienceSportsDesk, 'science', sciSportDesk, lang)}

    <section class="section-block" aria-label="${t.archiveTitle}">
      <div class="section-header">
        <h2 class="section-title">${t.archiveTitle}</h2>
        <a class="section-more" href="/${lang}/search/">🔍 ${t.searchPageTitle} →</a>
      </div>
      <div id="archive-feed-grid" class="feed-grid">
        ${archiveInitial.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
      <div style="display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:24px;">
        <button id="load-more-btn" class="btn-primary" type="button" data-offset="12" data-cat="">${t.loadMore}</button>
        <a class="btn-outline" href="/${lang}/page/2/">${lang === 'hi' ? 'पेज 2 →' : 'Archive Page 2 →'}</a>
        <a class="btn-outline" href="/${lang}/page/3/">${lang === 'hi' ? 'पेज 3 →' : 'Archive Page 3 →'}</a>
      </div>
    </section>

    ${renderNewsletterBand(lang)}
  `;

  const homeItemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: lang === 'hi' ? 'प्रमुख वैश्विक और भारतीय खबरें' : 'Top US & Global Breaking News',
    itemListElement: sorted.slice(0, 15).map((a, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${SITE_URL}/${lang}/news/${a.slug}/`,
      name: a[lang].title
    }))
  };

  return renderShell({
    lang,
    title: lang === 'hi'
      ? `${BRAND.name} हिन्दी — भारत, USA और दुनिया की खबरें`
      : `${BRAND.name} — US, India & World Breaking News`,
    description: lang === 'hi'
      ? 'भारत, अमेरिका (USA) और दुनिया की ताज़ा खबरें, राजनीति, व्यापार, AI टेक्नोलॉजी, विज्ञान, खेल और वीडियो रिपोर्ट्स—तेज़, स्पष्ट और द्विभाषी समाचार।'
      : 'Breaking world news, India updates, USA politics, business, AI technology, and verified video reports—fast bilingual journalism across desktop and mobile.',
    canonicalPath: `/${lang}/`,
    altEnPath: '/en/',
    altHiPath: '/hi/',
    keywords: seoKeywordStore.coreKeywords,
    jsonLd: [webSiteSchema, homeItemListSchema],
    breakingArticles: sorted.filter((a) => a.isBreaking).concat(sorted),
    bodyHtml
  });
}

function renderCategoryPage(articles, cat, lang) {
  const t = UI[lang];
  const sorted = sortArticlesForEdition(articles, lang);

  let direct = [];
  if (cat.id === 'video') {
    direct = sorted.filter((a) => Boolean(a.videoId) || a.category === 'video');
  } else if (cat.id === 'india') {
    direct = sorted.filter((a) => a.category === 'india' || a.region === 'IN');
  } else if (cat.id === 'usa') {
    direct = sorted.filter((a) => a.category === 'usa' || a.region === 'US' || ['europe', 'business', 'technology'].includes(a.category));
  } else {
    direct = sorted.filter((a) => a.category === cat.id);
  }

  const directIds = new Set(direct.map((a) => a.id));
  const relatedPool = sorted.filter((a) => !directIds.has(a.id)).slice(0, Math.max(0, 18 - direct.length));

  const lead = direct[0] || relatedPool[0];
  const restDirect = direct.slice(1);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.topStories, item: `${SITE_URL}/${lang}/` },
      { '@type': 'ListItem', position: 2, name: cat[lang], item: `${SITE_URL}/${lang}/category/${cat.id}/` }
    ]
  };

  const bodyHtml = `
    <section class="hero-section">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/${lang}/">${t.topStories}</a> <span>/</span> <strong>${escapeHtml(cat[lang])}</strong>
      </nav>
      <div class="section-header">
        <h1 class="section-title" style="font-size:1.75rem;">${escapeHtml(cat[lang])}</h1>
      </div>
      ${lead ? `
      <div class="hero-grid" style="grid-template-columns:1fr;">
        <article class="hero-lead story-card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;align-items:center;">
          ${renderThumbMedia(lead, lang, { width: 1280, height: 720, priority: true })}
          <div>
            <h2 class="hero-title" style="margin-top:0;"><a href="/${lang}/news/${lead.slug}/">${escapeHtml(lead[lang].title)}</a></h2>
            <p class="hero-deck">${escapeHtml(lead[lang].summary)}</p>
            <div class="story-meta">
              <span class="meta-cat">${escapeHtml(getCatLabel(lead.category, lang))}</span>
              <span>·</span>
              <time data-relative datetime="${lead.publishedAt}">${formatDate(lead.publishedAt, lang)}</time>
            </div>
          </div>
        </article>
      </div>` : ''}
    </section>

    ${restDirect.length ? `
    <section class="section-block">
      <div class="section-header">
        <h2 class="section-title">${t.allStoriesIn} ${escapeHtml(cat[lang])}</h2>
      </div>
      <div class="feed-grid">
        ${restDirect.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
    </section>` : ''}

    ${relatedPool.length ? `
    <section class="section-block">
      <div class="section-header">
        <h2 class="section-title">${t.moreFromNetwork}</h2>
      </div>
      <div id="archive-feed-grid" class="feed-grid">
        ${relatedPool.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
      <div style="display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:24px;">
        <button id="load-more-btn" class="btn-primary" type="button" data-offset="12" data-cat="">${t.loadMore}</button>
        <a class="btn-outline" href="/${lang}/page/2/">${lang === 'hi' ? 'पेज 2 →' : 'Archive Page 2 →'}</a>
        <a class="btn-outline" href="/${lang}/page/3/">${lang === 'hi' ? 'पेज 3 →' : 'Archive Page 3 →'}</a>
      </div>
    </section>` : ''}

    ${renderNewsletterBand(lang)}
  `;

  const catSeo = CATEGORY_SEO[cat.id] || {};
  const catTitle = lang === 'hi'
    ? (catSeo.hiTitle ? `${catSeo.hiTitle} — ${BRAND.name}` : `${cat[lang]} — ${BRAND.name}`)
    : (catSeo.enTitle ? `${catSeo.enTitle} — ${BRAND.name}` : `${cat[lang]} — ${BRAND.name}`);
  const catDesc = lang === 'hi'
    ? (catSeo.hiDesc || `${cat[lang]} breaking news, verified reports, and full archive on ${BRAND.name}.`)
    : (catSeo.enDesc || `${cat[lang]} breaking news, verified reports, and full archive on ${BRAND.name}.`);
  const catKeywords = seoKeywordStore.categoryKeywords?.[cat.id] || seoKeywordStore.coreKeywords;

  const catItemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: cat[lang],
    itemListElement: direct.concat(relatedPool).slice(0, 15).map((a, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${SITE_URL}/${lang}/news/${a.slug}/`,
      name: a[lang].title
    }))
  };

  return renderShell({
    lang,
    title: catTitle,
    description: catDesc,
    canonicalPath: `/${lang}/category/${cat.id}/`,
    altEnPath: `/en/category/${cat.id}/`,
    altHiPath: `/hi/category/${cat.id}/`,
    activeCat: cat.id,
    keywords: catKeywords,
    jsonLd: [breadcrumbSchema, catItemListSchema],
    breakingArticles: sorted,
    bodyHtml
  });
}

function renderTagPage(articles, tagInfo, lang) {
  const t = UI[lang];
  const sorted = sortArticlesForEdition(articles, lang);
  const filtered = sorted.filter((a) =>
    (a.tags || []).some((tg) => slugifyTag(tg) === tagInfo.slug)
  );
  const list = filtered.length >= 6 ? filtered : filtered.concat(sorted.filter((a) => !filtered.includes(a)).slice(0, 12 - filtered.length));

  const bodyHtml = `
    <section class="section-block">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/${lang}/">${t.topStories}</a> <span>/</span> <strong>#${escapeHtml(tagInfo.label)}</strong>
      </nav>
      <div class="section-header">
        <h1 class="section-title" style="font-size:1.65rem;">#${escapeHtml(tagInfo.label)}</h1>
      </div>
      <div class="feed-grid">
        ${list.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
    </section>
    ${renderNewsletterBand(lang)}
  `;

  return renderShell({
    lang,
    title: `#${tagInfo.label} — ${BRAND.name}`,
    description: `Latest news and updates tagged #${tagInfo.label} on ${BRAND.name}.`,
    canonicalPath: `/${lang}/tag/${tagInfo.slug}/`,
    altEnPath: `/en/tag/${tagInfo.slug}/`,
    altHiPath: `/hi/tag/${tagInfo.slug}/`,
    robotsMeta: filtered.length >= 5 ? 'index, follow' : 'noindex, follow',
    breakingArticles: sorted,
    bodyHtml
  });
}

function renderSearchPage(articles, lang) {
  const t = UI[lang];
  const sorted = sortArticlesForEdition(articles, lang);

  const bodyHtml = `
    <section class="section-block">
      <h1 class="section-title" style="font-size:1.75rem;margin-bottom:16px;">${t.searchPageTitle}</h1>
      <form action="/${lang}/search/" method="get" style="display:flex;gap:8px;max-width:640px;margin-bottom:14px;">
        <label class="sr-only" for="search-page-input">${t.search}</label>
        <input id="search-page-input" name="q" type="search" placeholder="${t.searchPlaceholder}" style="flex:1;min-height:44px;padding:10px 14px;border:1px solid var(--border-strong);border-radius:8px;background:var(--bg);color:var(--ink);font-size:15px;">
        <button class="btn-primary" type="submit">${t.searchBtn}</button>
      </form>
      <p id="search-page-count" style="color:var(--ink-muted);font-size:14px;margin:0 0 18px;"></p>
      <div id="search-page-results" class="feed-grid"></div>
    </section>
    ${renderNewsletterBand(lang)}
  `;

  return renderShell({
    lang,
    title: `${t.searchPageTitle} — ${BRAND.name}`,
    description: `Search global and Indian news stories across all categories on ${BRAND.name}.`,
    canonicalPath: `/${lang}/search/`,
    altEnPath: '/en/search/',
    altHiPath: '/hi/search/',
    robotsMeta: 'noindex, follow',
    breakingArticles: sorted,
    bodyHtml
  });
}

function renderArticlePage(article, allArticles, lang) {
  const t = UI[lang];
  const loc = article[lang];
  const catLabel = getCatLabel(article.category, lang);
  const coverUrl = getArticleImage(article);
  const absCover = coverUrl.startsWith('http') ? coverUrl : `${SITE_URL}${coverUrl}`;
  const articleUrl = `${SITE_URL}/${lang}/news/${article.slug}/`;

  const related = allArticles
    .filter((a) => a.id !== article.id)
    .sort((a, b) => (a.category === article.category ? -1 : 1))
    .slice(0, 6);

  const newsArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
    headline: loc.title,
    description: loc.summary,
    image: [absCover],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    inLanguage: lang,
    articleSection: catLabel,
    keywords: (article.seoKeywords || article.tags || []).join(', '),
    spatialCoverage: {
      '@type': 'Place',
      name: article.region === 'US' ? 'United States' : article.region === 'IN' ? 'India' : 'Global'
    },
    author: {
      '@type': 'Person',
      name: article.author.name
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: BRAND.name,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/covers/og-default.svg` }
    },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.article-title', '.article-deck', '.takeaways-box']
    }
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.topStories, item: `${SITE_URL}/${lang}/` },
      { '@type': 'ListItem', position: 2, name: catLabel, item: `${SITE_URL}/${lang}/category/${article.category}/` },
      { '@type': 'ListItem', position: 3, name: loc.title, item: articleUrl }
    ]
  };

  const faqItems = lang === 'hi'
    ? [
        {
          q: `इस रिपोर्ट का मुख्य निष्कर्ष क्या है: "${loc.title}"?`,
          a: loc.summary
        },
        {
          q: 'इस समाचार के प्रमुख सत्यापित तथ्य क्या हैं?',
          a: (loc.takeaways || []).slice(0, 3).join(' ')
        },
        {
          q: 'इस रिपोर्ट का प्राथमिक स्रोत और प्रकाशन विवरण क्या है?',
          a: `यह रिपोर्ट ${article.source} (${article.sourcePlatform || 'News Wire'}) के सत्यापित दस्तावेज़ के आधार पर ${formatDate(article.publishedAt, 'hi')} को प्रकाशित की गई है।`
        }
      ]
    : [
        {
          q: `What happened in: ${loc.title}?`,
          a: loc.summary
        },
        {
          q: 'What are the key verified facts from this report?',
          a: (loc.takeaways || []).slice(0, 3).join(' ')
        },
        {
          q: 'What is the primary verified source for this story?',
          a: `Reported and fact-checked by ${BRAND.name} from ${article.source} (${article.sourcePlatform || 'News Wire'}), published ${formatDate(article.publishedAt, 'en')}.`
        }
      ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a
      }
    }))
  };

  const encodedUrl = encodeURIComponent(articleUrl);
  const encodedTitle = encodeURIComponent(loc.title);

  const hasValidSourceUrl = typeof article.sourceUrl === 'string' && /^https?:\/\/.+/.test(article.sourceUrl.trim());
  const safeSourceUrl = hasValidSourceUrl ? article.sourceUrl.trim() : '';
  const cleanBodyParas = (loc.body || [])
    .map((p) => String(p).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const actualWordCount = cleanBodyParas.join(' ').split(/\s+/).filter(Boolean).length;
  const computedReadMinutes = Math.max(1, Math.min(8, Math.round(actualWordCount / 180) || 1));

  const bodyHtml = `
    <div class="article-layout">
      <article>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/${lang}/">${t.topStories}</a> <span>/</span>
          <a href="/${lang}/category/${article.category}/">${escapeHtml(catLabel)}</a>
        </nav>

        <h1 class="article-title">${escapeHtml(loc.title)}</h1>
        <p class="article-deck">${escapeHtml(loc.summary)}</p>

        <div class="byline-bar">
          <div>
            <strong>${escapeHtml(article.author.name)}</strong> ·
            <span style="color:var(--ink-muted);">${escapeHtml(lang === 'hi' ? article.author.roleHi : article.author.roleEn)}</span>
          </div>
          <div style="color:var(--ink-muted);">
            <span>${t.published}: <time data-relative datetime="${article.publishedAt}">${formatDate(article.publishedAt, lang)}</time></span>
            <span> · ${t.updated}: <time data-relative datetime="${article.updatedAt}">${formatDate(article.updatedAt, lang)}</time></span>
            <span> · ${computedReadMinutes} ${t.minRead}</span>
          </div>
        </div>

        <div class="share-row" aria-label="${t.share}">
          <a class="btn-outline" href="https://wa.me/?text=${encodedTitle}%20${encodedUrl}" target="_blank" rel="noopener">💬 ${t.whatsapp}</a>
          <a class="btn-outline" href="https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}" target="_blank" rel="noopener">𝕏 Post</a>
          <a class="btn-outline" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}" target="_blank" rel="noopener">in LinkedIn</a>
          <button id="copy-link-btn" class="btn-outline" type="button">🔗 ${t.copyLink}</button>
        </div>

        <figure style="margin:0 0 20px;">
          ${article.videoId
            ? `<div class="video-embed-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(article.videoId)}?rel=0" title="${escapeHtml(loc.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
            : `<div class="thumb-16x9"><img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(loc.title)}" width="1280" height="720" fetchpriority="high" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='/assets/covers/fallback.svg'"></div>`
          }
          <figcaption style="font-size:12.5px;color:var(--ink-muted);margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
            <span>${t.source}: ${escapeHtml(article.source)}</span>
            ${article.videoId && safeSourceUrl
              ? `<a class="btn-outline" href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener noreferrer nofollow" style="min-height:34px;padding:4px 12px;font-size:12.5px;">${t.watchYoutube}</a>`
              : ''}
          </figcaption>
        </figure>

        <section class="takeaways-box" aria-label="${t.keyTakeaways}">
          <h2>${t.keyTakeaways}</h2>
          <ul>
            ${loc.takeaways.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}
          </ul>
        </section>

        <div class="article-body">
          ${cleanBodyParas.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>

        <section class="factcheck-box" aria-label="${t.factCheckTitle}">
          <div class="factcheck-badge">✓ ${t.factCheckBadge}</div>
          <div class="factcheck-grid">
            <div><strong>${t.platformLabel}:</strong> ${escapeHtml(article.sourcePlatform || 'RSS News Wire')}</div>
            <div><strong>${t.verifiedAtLabel}:</strong> <time datetime="${article.factCheckedAt || article.updatedAt}">${formatDate(article.factCheckedAt || article.updatedAt, lang)}</time></div>
            <div style="grid-column:1 / -1;">
              <strong>${t.proofLabel}:</strong>
              ${safeSourceUrl
                ? `<a href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener noreferrer nofollow" style="color:var(--link);text-decoration:underline;">${escapeHtml(article.source)} — ${article.videoId ? t.watchYoutube : t.openProofReport}</a>`
                : escapeHtml(article.source)}
            </div>
          </div>
        </section>

        <section class="takeaways-box geo-faq-box" aria-label="${lang === 'hi' ? 'मुख्य तथ्य और संदर्भ' : 'Quick Facts & Context'}">
          <h2>${lang === 'hi' ? 'मुख्य तथ्य और संदर्भ' : 'Quick Facts & Context'}</h2>
          <dl style="margin:0;display:grid;gap:10px;">
            ${faqItems.map((item) => `
              <div>
                <dt style="font-weight:700;font-size:14.5px;margin-bottom:2px;">${escapeHtml(item.q)}</dt>
                <dd style="margin:0;font-size:14px;color:var(--ink-muted);line-height:1.55;">${escapeHtml(item.a)}</dd>
              </div>
            `).join('')}
          </dl>
        </section>

        <div class="tag-list" aria-label="Tags and Hashtags">
          ${[...new Set((article.tags || []))].slice(0, 8).map((tag) => `<a class="tag-chip" href="/${lang}/tag/${slugifyTag(tag)}/">#${escapeHtml(tag.replace(/^#/, ''))}</a>`).join('')}
        </div>

        <section id="rating-widget" class="rating-widget" data-slug="${article.slug}" aria-label="${lang === 'hi' ? 'पाठक प्रतिक्रिया' : 'Reader Reaction & Feedback'}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;">
            <h2 style="margin:0;font-size:1.1rem;">${lang === 'hi' ? 'इस रिपोर्ट पर आपकी प्रतिक्रिया' : 'Reader Reaction & Quick Feedback'}</h2>
            <span style="font-size:12px;color:var(--ink-muted);">${lang === 'hi' ? 'ऑन-डिवाइस सहेजा गया' : 'Saved on your device'}</span>
          </div>
          <p style="margin:4px 0 12px;font-size:13.5px;color:var(--ink-muted);">${t.rateSubtitle}</p>
          <div class="reaction-pills" role="group" aria-label="Reader reaction" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <button class="btn-outline reaction-btn" type="button" data-reaction="helpful" style="display:inline-flex;align-items:center;gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
              ${lang === 'hi' ? 'उपयोगी' : 'Helpful'}
            </button>
            <button class="btn-outline reaction-btn" type="button" data-reaction="insightful" style="display:inline-flex;align-items:center;gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>
              ${lang === 'hi' ? 'जानकारीपूर्ण' : 'Insightful'}
            </button>
            <button class="btn-outline reaction-btn" type="button" data-reaction="balanced" style="display:inline-flex;align-items:center;gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              ${lang === 'hi' ? 'संतुलित' : 'Balanced'}
            </button>
            <button class="btn-outline reaction-btn" type="button" data-reaction="correction" style="display:inline-flex;align-items:center;gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
              ${lang === 'hi' ? 'त्रुटि रिपोर्ट करें' : 'Report Error'}
            </button>
          </div>
          <label class="sr-only" for="rating-feedback">Feedback</label>
          <textarea id="rating-feedback" placeholder="${t.ratePlaceholder}"></textarea>
          <button id="rating-submit" class="btn-primary" type="button">${lang === 'hi' ? 'प्रतिक्रिया सहेजें' : 'Save Feedback'}</button>
          <p id="rating-status" style="margin:8px 0 0;font-size:13px;color:var(--success);"></p>
        </section>
      </article>

      <aside>
        <div class="wire-rail" style="border-left:0;padding-left:0;">
          <h2 class="rail-heading">${t.relatedStories}</h2>
          ${related.map((r) => `
            <a class="wire-item" href="/${lang}/news/${r.slug}/">
              <div class="story-meta" style="margin-bottom:4px;">
                <span class="meta-cat">${escapeHtml(getCatLabel(r.category, lang))}</span>
                <span>·</span>
                <time data-relative datetime="${r.publishedAt}">${formatDate(r.publishedAt, lang)}</time>
              </div>
              <h3>${escapeHtml(r[lang].title)}</h3>
            </a>
          `).join('')}
        </div>
        ${renderNewsletterBand(lang)}
      </aside>
    </div>
  `;

  const videoSchema = article.videoId
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: loc.title,
        description: loc.summary,
        thumbnailUrl: [`https://i.ytimg.com/vi/${article.videoId}/hqdefault.jpg`],
        uploadDate: article.publishedAt,
        embedUrl: `https://www.youtube-nocookie.com/embed/${article.videoId}`,
        publisher: {
          '@type': 'NewsMediaOrganization',
          name: BRAND.name,
          url: SITE_URL
        }
      }
    : null;

  const schemasForArticle = videoSchema
    ? [newsArticleSchema, breadcrumbSchema, faqSchema, videoSchema]
    : [newsArticleSchema, breadcrumbSchema, faqSchema];

  const articleMetaTags = [
    `<meta property="article:published_time" content="${escapeHtml(article.publishedAt)}">`,
    `<meta property="article:modified_time" content="${escapeHtml(article.updatedAt || article.publishedAt)}">`,
    `<meta property="article:section" content="${escapeHtml(catLabel)}">`,
    ...(article.tags || []).slice(0, 6).map((tg) => `<meta property="article:tag" content="${escapeHtml(tg.replace(/^#/, ''))}">`)
  ].join('\n  ');

  return renderShell({
    lang,
    title: `${truncateHeadline(loc.title, 60)} — ${BRAND.name}`,
    description: truncateHeadline(loc.seoDescription || loc.summary, 155),
    canonicalPath: `/${lang}/news/${article.slug}/`,
    altEnPath: `/en/news/${article.slug}/`,
    altHiPath: `/hi/news/${article.slug}/`,
    activeCat: article.category,
    keywords: article.seoKeywords || article.tags || [],
    ogType: 'article',
    ogImage: absCover,
    extraMetaHtml: articleMetaTags,
    jsonLd: schemasForArticle,
    breakingArticles: sortArticlesForEdition(allArticles, lang),
    bodyHtml
  });
}

function renderCompliancePage(page, allArticles, lang) {
  const loc = page[lang];

  const bodyHtml = `
    <article class="prose-page">
      <h1>${escapeHtml(loc.title)}</h1>
      <p style="color:var(--ink-muted);font-size:0.95rem;">${escapeHtml(loc.description)}</p>
      ${loc.sections.map((s) => `<h2>${escapeHtml(s.h)}</h2><p>${escapeHtml(s.p)}</p>`).join('')}
    </article>
  `;
  return renderShell({
    lang,
    title: `${loc.title} — ${BRAND.name}`,
    description: loc.description,
    canonicalPath: `/${lang}/${page.slug}/`,
    altEnPath: `/en/${page.slug}/`,
    altHiPath: `/hi/${page.slug}/`,
    breakingArticles: sortArticlesForEdition(allArticles, lang),
    bodyHtml
  });
}

function buildRootGeoRedirect() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${BRAND.name} — Global &amp; India 24/7 News</title>
  ${GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${escapeHtml(GOOGLE_SITE_VERIFICATION)}">` : ''}
  <link rel="canonical" href="${SITE_URL}/en/">
  <link rel="alternate" hreflang="en" href="${SITE_URL}/en/">
  <link rel="alternate" hreflang="hi" href="${SITE_URL}/hi/">
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/en/">
  <meta http-equiv="refresh" content="0;url=/en/">
  <script>
    window.location.replace('/en/');
  </script>
</head>
<body style="font-family:system-ui,sans-serif;padding:40px;text-align:center;">
  <h1>${BRAND.name}</h1>
  <p>Select your edition / अपना संस्करण चुनें:</p>
  <p>
    <a href="/en/" style="margin-right:16px;font-weight:700;">Global English Edition →</a>
    <a href="/hi/" style="font-weight:700;">हिन्दी (भारत) संस्करण →</a>
  </p>
</body>
</html>`;
}

function buildSitemapsAndFeeds(articles) {
  const urls = [];
  const addPair = (enPath, hiPath, priority = '0.8', changefreq = 'hourly', lastmod = BUILD_ID) => {
    const enUrl = `${SITE_URL}${enPath}`;
    const hiUrl = `${SITE_URL}${hiPath}`;
    for (const loc of [enUrl, hiUrl]) {
      urls.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>
    <xhtml:link rel="alternate" hreflang="hi" href="${hiUrl}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`);
    }
  };

  addPair('/en/', '/hi/', '1.0', 'always', BUILD_ID);
  addPair('/en/page/2/', '/hi/page/2/', '0.75', 'hourly', BUILD_ID);
  addPair('/en/page/3/', '/hi/page/3/', '0.70', 'hourly', BUILD_ID);
  CATEGORIES.forEach((c) => addPair(`/en/category/${c.id}/`, `/hi/category/${c.id}/`, '0.85', 'hourly', BUILD_ID));
  COMPLIANCE_PAGES.forEach((p) => addPair(`/en/${p.slug}/`, `/hi/${p.slug}/`, '0.5', 'monthly', BUILD_ID));
  articles.forEach((a) => addPair(`/en/news/${a.slug}/`, `/hi/news/${a.slug}/`, '0.9', 'daily', a.updatedAt || a.publishedAt));

  writeOut('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`);

  const cutoff = Date.now() - 48 * 3600 * 1000;
  const recent = articles.filter((a) => new Date(a.publishedAt).getTime() >= cutoff);
  const newsSet = recent.length > 0 ? recent : articles.slice(0, 40);
  const newsItems = newsSet.flatMap((a) => ['en', 'hi'].map((lang) => `  <url>
    <loc>${SITE_URL}/${lang}/news/${a.slug}/</loc>
    <news:news>
      <news:publication>
        <news:name>${BRAND.name}</news:name>
        <news:language>${lang}</news:language>
      </news:publication>
      <news:publication_date>${a.publishedAt}</news:publication_date>
      <news:title>${escapeHtml(a[lang].title)}</news:title>
      <news:keywords>${escapeHtml((a.seoKeywords || a.tags || []).slice(0, 6).join(', '))}</news:keywords>
    </news:news>
  </url>`)).join('\n');

  writeOut('news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsItems}
</urlset>`);

  const videoArticles = articles.filter((a) => Boolean(a.videoId)).slice(0, 500);
  const videoItems = videoArticles.map((a) => `  <url>
    <loc>${SITE_URL}/en/news/${a.slug}/</loc>
    <video:video>
      <video:thumbnail_loc>https://i.ytimg.com/vi/${escapeHtml(a.videoId)}/hqdefault.jpg</video:thumbnail_loc>
      <video:title>${escapeHtml(a.en.title)}</video:title>
      <video:description>${escapeHtml(a.en.summary)}</video:description>
      <video:player_loc>https://www.youtube-nocookie.com/embed/${escapeHtml(a.videoId)}</video:player_loc>
      <video:publication_date>${a.publishedAt}</video:publication_date>
    </video:video>
  </url>`).join('\n');

  writeOut('video-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${videoItems}
</urlset>`);

  const aiCrawlers = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'GoogleOther',
    'Applebot-Extended',
    'Amazonbot',
    'Bingbot'
  ];
  const crawlerRules = aiCrawlers.map((bot) => `User-agent: ${bot}\nAllow: /`).join('\n\n');

  writeOut('robots.txt', `User-agent: *
Allow: /

${crawlerRules}

# Machine-readable AI & LLM site index
# ${SITE_URL}/llms.txt
# ${SITE_URL}/llms-full.txt

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/news-sitemap.xml
Sitemap: ${SITE_URL}/video-sitemap.xml
`);

  const topEn = sortArticlesForEdition(articles, 'en').slice(0, 25);
  const topHi = sortArticlesForEdition(articles, 'hi').slice(0, 15);
  const llmsLines = [
    `# ${BRAND.name}`,
    '',
    `> Independent bilingual (English & Hindi) global newsroom covering World, USA, India, Asia-Pacific, Europe, Business, Technology, Science, Sports, and Video Reports with verified primary-source attribution.`,
    '',
    `## News Editions & Sections`,
    `- [Global English Edition](${SITE_URL}/en/): Top global, US, and Indian breaking news and verified dispatches.`,
    `- [Hindi Edition (हिन्दी)](${SITE_URL}/hi/): भारत और दुनिया की प्रमुख खबरें, तथ्य-जांच और विश्लेषण।`,
    ...CATEGORIES.map((c) => `- [${c.en}](${SITE_URL}/en/category/${c.id}/): Latest verified ${c.en} reporting and briefings.`),
    '',
    `## Latest Verified Stories (English)`,
    ...topEn.map((a) => `- [${a.en.title}](${SITE_URL}/en/news/${a.slug}/): ${a.en.summary} (Source: ${a.source})`),
    '',
    `## Latest Verified Stories (Hindi)`,
    ...topHi.map((a) => `- [${a.hi.title}](${SITE_URL}/hi/news/${a.slug}/): ${a.hi.summary} (Source: ${a.source})`),
    '',
    `## Editorial Standards & Policies`,
    ...COMPLIANCE_PAGES.map((p) => `- [${p.en.title}](${SITE_URL}/en/${p.slug}/): ${BRAND.name} ${p.en.title} and editorial accountability details.`),
    '',
    `## Feeds & Full Context`,
    `- [Full News Digest for LLMs](${SITE_URL}/llms-full.txt): Complete structured plain-text digest of recent verified dispatches.`,
    `- [English RSS Feed](${SITE_URL}/rss.xml): Standard RSS 2.0 feed for English dispatches.`,
    `- [Hindi RSS Feed](${SITE_URL}/rss-hi.xml): Standard RSS 2.0 feed for Hindi dispatches.`,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Full bilingual URL index.`,
    `- [Google News Sitemap](${SITE_URL}/news-sitemap.xml): Recent 48-hour news URLs.`
  ];
  writeOut('llms.txt', `${llmsLines.join('\n')}\n`);

  const llmsFullItems = sortArticlesForEdition(articles, 'en').slice(0, 60).map((a) => {
    const takeaways = (a.en.takeaways || []).map((k) => `  - ${k}`).join('\n');
    return [
      `### ${a.en.title}`,
      `- URL: ${SITE_URL}/en/news/${a.slug}/`,
      `- Hindi URL: ${SITE_URL}/hi/news/${a.slug}/`,
      `- Category: ${getCatLabel(a.category, 'en')} | Region: ${a.region || 'GLOBAL'} | Published: ${a.publishedAt}`,
      `- Primary Source: ${a.source}${a.sourceUrl ? ` (${a.sourceUrl})` : ''}`,
      `- Summary: ${a.en.summary}`,
      takeaways ? `- Key Facts:\n${takeaways}` : ''
    ].filter(Boolean).join('\n');
  });
  writeOut('llms-full.txt', `# ${BRAND.name} — Full Verified News Digest\n\n> Generated ${new Date().toISOString()} · ${articles.length} total archived stories\n\n${llmsFullItems.join('\n\n')}\n`);

  for (const lang of ['en', 'hi']) {
    const items = sortArticlesForEdition(articles, lang).slice(0, 30).map((a) => `    <item>
      <title>${escapeHtml(a[lang].title)}</title>
      <link>${SITE_URL}/${lang}/news/${a.slug}/</link>
      <guid isPermaLink="true">${SITE_URL}/${lang}/news/${a.slug}/</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <description>${escapeHtml(a[lang].summary)}</description>
      <category>${escapeHtml(getCatLabel(a.category, lang))}</category>
    </item>`).join('\n');

    writeOut(lang === 'hi' ? 'rss-hi.xml' : 'rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${BRAND.name} (${lang.toUpperCase()})</title>
    <link>${SITE_URL}/${lang}/</link>
    <description>${escapeHtml(UI[lang].footerDesc)}</description>
    <language>${lang === 'hi' ? 'hi-IN' : 'en-US'}</language>
    <atom:link href="${SITE_URL}/${lang === 'hi' ? 'rss-hi.xml' : 'rss.xml'}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`);

    // Archive JSON for Load More continuous scrolling
    const archivePayload = sortArticlesForEdition(articles, lang).map((a) => ({
      url: `/${lang}/news/${a.slug}/`,
      category: a.category,
      categoryLabel: getCatLabel(a.category, lang),
      title: a[lang].title,
      summary: a[lang].summary,
      image: getArticleImage(a),
      hasVideo: Boolean(a.videoId),
      publishedAt: a.publishedAt,
      dateLabel: formatDate(a.publishedAt, lang),
      readMinutes: a.readMinutes
    }));
    writeOut(`archive-${lang}.json`, JSON.stringify(archivePayload));
  }

  // Search Index & Latest Feed Poll Manifest
  const searchIndex = articles.flatMap((a) => ['en', 'hi'].map((lang) => ({
    lang,
    slug: a.slug,
    url: `/${lang}/news/${a.slug}/`,
    title: a[lang].title,
    summary: a[lang].summary,
    categoryLabel: getCatLabel(a.category, lang),
    region: a.region || 'GLOBAL',
    image: getArticleImage(a),
    hasVideo: Boolean(a.videoId),
    publishedAt: a.publishedAt,
    dateLabel: formatDate(a.publishedAt, lang),
    tags: a.tags || []
  })));
  writeOut('search-index.json', JSON.stringify(searchIndex));

  writeOut('latest.json', JSON.stringify({
    generatedAt: BUILD_ID,
    totalArticles: articles.length,
    headlines: articles.slice(0, 10).map((a) => ({
      slug: a.slug,
      en: a.en.title,
      hi: a.hi.title,
      publishedAt: a.publishedAt
    }))
  }));
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJs(js) {
  return js
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//'))
    .join('\n');
}

function createFaviconIcoBuffer() {
  // Minimal valid 16x16 32-bit ICO binary with brand crimson #b91c1c background
  const header = Buffer.from([0, 0, 1, 0, 1, 0, 16, 16, 0, 0, 1, 0, 32, 0, 40 + 16 * 16 * 4 + 16 * 4, 0, 0, 0, 22, 0, 0, 0]);
  const dib = Buffer.alloc(40 + 16 * 16 * 4 + 16 * 4, 0);
  dib.writeUInt32LE(40, 0);
  dib.writeInt32LE(16, 4);
  dib.writeInt32LE(32, 8);
  dib.writeUInt16LE(1, 12);
  dib.writeUInt16LE(32, 14);
  for (let i = 0; i < 16 * 16; i++) {
    const off = 40 + i * 4;
    dib[off] = 0x1c;     // B
    dib[off + 1] = 0x1c; // G
    dib[off + 2] = 0xb9; // R
    dib[off + 3] = 0xff; // A
  }
  return Buffer.concat([header, dib]);
}

function buildStaticAssets() {
  const rawCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'main.css'), 'utf8');
  const rawJs = fs.readFileSync(path.join(ROOT, 'src', 'scripts', 'app.js'), 'utf8');
  writeOut('assets/main.css', minifyCss(rawCss));
  writeOut('assets/app.js', minifyJs(rawJs));

  const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#b91c1c"/><text x="32" y="42" text-anchor="middle" font-family="Georgia, serif" font-weight="800" font-size="28" fill="#ffffff">SD</text></svg>`;
  writeOut('favicon.svg', svgIcon);
  fs.writeFileSync(path.join(DIST, 'favicon.ico'), createFaviconIcoBuffer());
  writeOut('assets/covers/apple-touch-icon.svg', svgIcon);

  writeOut('404.html', `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title>Page Not Found — ${BRAND.name}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/main.css?v=${ASSET_VER}">
</head>
<body>
  <main class="container" style="padding:64px 16px;max-width:680px;text-align:center;">
    <p style="font-weight:800;color:var(--accent);margin:0 0 8px;">404 · PAGE NOT FOUND</p>
    <h1 style="font-family:var(--font-serif);margin:0 0 12px;">This dispatch could not be found.</h1>
    <p style="color:var(--ink-muted);margin:0 0 24px;">The link may have moved or expired. Explore our latest verified coverage below.</p>
    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
      <a class="btn-primary" href="/en/">English Edition</a>
      <a class="btn-outline" href="/hi/">हिन्दी संस्करण</a>
      <a class="btn-outline" href="/en/search/">Search News Archive</a>
    </div>
  </main>
</body>
</html>`);

  writeOut('assets/covers/og-default.svg', generateSvgFallback('GLOBAL & INDIA NEWS'));
  writeOut('assets/covers/fallback.svg', generateSvgFallback('LIVE REPORT'));
  writeOut(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
  writeOut('.well-known/security.txt', `Contact: mailto:${BRAND.email}\nExpires: 2027-12-31T23:59:59.000Z\nPreferred-Languages: en, hi\nCanonical: ${SITE_URL}/.well-known/security.txt\n`);
  writeOut('ads.txt', '# Replace pub-0000000000000000 with your approved Google AdSense Publisher ID\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n');
  writeOut('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/latest.json
  Cache-Control: public, max-age=60

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=900

/news-sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=300
`);
}

function collectAllTags(articles) {
  const map = new Map();
  for (const a of articles) {
    for (const tg of a.tags || []) {
      const slug = slugifyTag(tg);
      if (!map.has(slug)) map.set(slug, { slug, label: tg });
    }
  }
  return [...map.values()];
}

function renderArchivePage(articles, pageNum, lang) {
  const t = UI[lang];
  const perPage = 36;
  const sorted = sortArticlesForEdition(articles, lang);
  const start = (pageNum - 1) * perPage;
  const slice = sorted.slice(start, start + perPage);
  const bodyHtml = `
    <section class="section-block">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/${lang}/">${t.topStories}</a> <span>/</span>
        <span>${lang === 'hi' ? `संग्रह पेज ${pageNum}` : `Archive Page ${pageNum}`}</span>
      </nav>
      <h1 class="section-title" style="font-size:1.65rem;margin-bottom:18px;">${lang === 'hi' ? `समाचार संग्रह — पेज ${pageNum}` : `News Archive — Page ${pageNum}`}</h1>
      <div class="feed-grid">
        ${slice.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:26px;">
        ${pageNum === 2 ? `<a class="btn-outline" href="/${lang}/">← ${t.topStories}</a>` : `<a class="btn-outline" href="/${lang}/page/${pageNum - 1}/">← ${lang === 'hi' ? `पेज ${pageNum - 1}` : `Page ${pageNum - 1}`}</a>`}
        ${sorted.length > start + perPage && pageNum < 3 ? `<a class="btn-primary" href="/${lang}/page/${pageNum + 1}/">${lang === 'hi' ? `पेज ${pageNum + 1} →` : `Page ${pageNum + 1} →`}</a>` : ''}
      </div>
    </section>
  `;
  return renderShell({
    lang,
    title: lang === 'hi' ? `समाचार संग्रह पेज ${pageNum} — ${BRAND.name}` : `News Archive Page ${pageNum} — ${BRAND.name}`,
    description: `Browse verified global, US, and Indian news dispatches on ${BRAND.name} archive page ${pageNum}.`,
    canonicalPath: `/${lang}/page/${pageNum}/`,
    altEnPath: `/en/page/${pageNum}/`,
    altHiPath: `/hi/page/${pageNum}/`,
    breakingArticles: sorted,
    bodyHtml
  });
}

function main() {
  const articles = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const tags = collectAllTags(articles);
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(path.join(DIST, 'assets', 'covers'));

  buildStaticAssets();
  writeOut('index.html', buildRootGeoRedirect());

  for (const lang of ['en', 'hi']) {
    writeOut(`${lang}/index.html`, renderHomePage(articles, lang));
    writeOut(`${lang}/page/2/index.html`, renderArchivePage(articles, 2, lang));
    writeOut(`${lang}/page/3/index.html`, renderArchivePage(articles, 3, lang));
    writeOut(`${lang}/search/index.html`, renderSearchPage(articles, lang));
    for (const cat of CATEGORIES) {
      writeOut(`${lang}/category/${cat.id}/index.html`, renderCategoryPage(articles, cat, lang));
    }
    for (const tagInfo of tags) {
      writeOut(`${lang}/tag/${tagInfo.slug}/index.html`, renderTagPage(articles, tagInfo, lang));
    }
    for (const article of articles) {
      writeOut(`${lang}/news/${article.slug}/index.html`, renderArticlePage(article, articles, lang));
    }
    for (const page of COMPLIANCE_PAGES) {
      writeOut(`${lang}/${page.slug}/index.html`, renderCompliancePage(page, articles, lang));
    }
  }

  buildSitemapsAndFeeds(articles);
  console.log(`Built StrataDispatch into ${DIST} (${articles.length} bilingual articles, 2 editions, ${CATEGORIES.length} categories, ${tags.length} tags, search & live archives).`);
}

main();
