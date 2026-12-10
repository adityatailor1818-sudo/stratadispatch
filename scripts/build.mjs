import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL,
  BRAND,
  CATEGORIES,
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
const DIST = path.join(ROOT, 'dist');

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

function sortArticlesForEdition(articles, lang) {
  return [...articles].sort((a, b) => {
    // In Hindi edition, prioritize India-region stories among breaking/recent news
    if (lang === 'hi') {
      if (a.isBreaking !== b.isBreaking) return a.isBreaking ? -1 : 1;
      const aIn = a.region === 'IN' ? 1 : 0;
      const bIn = b.region === 'IN' ? 1 : 0;
      if (aIn !== bIn && Math.abs(new Date(a.publishedAt) - new Date(b.publishedAt)) < 86400000) {
        return bIn - aIn;
      }
    }
    return new Date(b.publishedAt) - new Date(a.publishedAt);
  });
}

function renderShell({
  lang,
  title,
  description,
  canonicalPath,
  altEnPath,
  altHiPath,
  activeCat = '',
  ogType = 'website',
  ogImage = `${SITE_URL}/assets/covers/og-default.svg`,
  jsonLd = [],
  breakingArticles = [],
  bodyHtml
}) {
  const t = UI[lang];
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const enUrl = `${SITE_URL}${altEnPath}`;
  const hiUrl = `${SITE_URL}${altHiPath}`;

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
    .slice(0, 4)
    .map((a) => `<a href="/${lang}/news/${a.slug}/">${escapeHtml(a[lang].title)}</a>`)
    .join('<span aria-hidden="true">·</span>');

  const catLinksHtml = CATEGORIES.map((c) => {
    const active = activeCat === c.id ? 'active' : '';
    return `<a class="cat-link ${active}" href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="${lang}" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="hi" href="${hiUrl}">
  <link rel="alternate" hreflang="x-default" href="${enUrl}">
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} English RSS" href="${SITE_URL}/rss.xml">
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} Hindi RSS" href="${SITE_URL}/rss-hi.xml">

  <!-- Open Graph & Twitter Card -->
  <meta property="og:site_name" content="${BRAND.name}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:locale" content="${lang === 'hi' ? 'hi_IN' : 'en_US'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${ogImage}">

  <!-- Google Fonts with Devanagari Unicode Support -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700;6..72,800&family=Noto+Sans+Devanagari:wght@400;600;700;800&family=Noto+Serif+Devanagari:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/main.css">
  <script>
    (function(){try{var t=localStorage.getItem('sd_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();
  </script>
  ${schemasHtml}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="site-header">
    <div class="container header-row">
      <div class="header-left">
        <button id="open-menu-btn" class="icon-btn" type="button" aria-label="${t.menu}">☰</button>
        <button id="open-search-btn" class="icon-btn" type="button" aria-label="${t.search}">🔍</button>
      </div>
      <a class="brand-logo" href="/${lang}/">
        <span class="brand-mark">${BRAND.mark}</span>
        <span>${BRAND.name}</span>
        <span class="brand-edition">${t.editionBadge}</span>
      </a>
      <div class="header-right">
        <nav class="lang-pill" aria-label="Language Edition">
          <a href="${altEnPath}" data-set-lang="en" class="${lang === 'en' ? 'active' : ''}">EN</a>
          <a href="${altHiPath}" data-set-lang="hi" class="${lang === 'hi' ? 'active' : ''}">हिं</a>
        </nav>
        <button id="theme-toggle" class="icon-btn" type="button" aria-label="Toggle dark mode">🌙</button>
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
      <span class="live-badge"><span class="pulse-dot"></span>${t.breaking}</span>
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
        <p style="font-size:14px;color:#cbd5e1;margin:0 0 12px;">${t.footerDesc}</p>
        <p style="font-size:12px;color:#94a3b8;margin:0;">© 2026 ${BRAND.name}. All rights reserved.</p>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${t.sectionsTitle}</h3>
        <ul class="footer-links">
          ${CATEGORIES.slice(0, 6).map((c) => `<li><a href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${t.complianceTitle}</h3>
        <ul class="footer-links">
          ${COMPLIANCE_PAGES.map((p) => `<li><a href="/${lang}/${p.slug}/">${escapeHtml(p[lang].title)}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;">${t.distributionTitle}</h3>
        <ul class="footer-links">
          <li><a href="/rss.xml">English RSS Feed</a></li>
          <li><a href="/rss-hi.xml">हिन्दी RSS फ़ीड</a></li>
          <li><a href="/news-sitemap.xml">Google News Sitemap</a></li>
          <li><a href="/sitemap.xml">XML Sitemap</a></li>
          <li><a href="${BRAND.whatsappChannel}" target="_blank" rel="noopener">${t.whatsappBtn}</a></li>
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
      ${CATEGORIES.map((c) => `<li><a class="cat-link" href="/${lang}/category/${c.id}/">${escapeHtml(c[lang])}</a></li>`).join('')}
      <li style="border-top:1px solid var(--border);margin-top:8px;padding-top:8px;"></li>
      ${COMPLIANCE_PAGES.map((p) => `<li><a class="cat-link" href="/${lang}/${p.slug}/">${escapeHtml(p[lang].title)}</a></li>`).join('')}
    </ul>
  </aside>

  <!-- Instant Search Modal -->
  <div id="search-modal" class="search-modal" role="dialog" aria-modal="true" aria-label="${t.search}">
    <div class="search-panel">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
        <input id="search-input" type="search" placeholder="${t.searchPlaceholder}" style="flex:1;min-height:44px;padding:10px 14px;border:1px solid var(--border-strong);border-radius:8px;background:var(--bg);color:var(--ink);font-size:15px;">
        <button id="close-search-btn" class="icon-btn" type="button" aria-label="${t.close}">✕</button>
      </div>
      <div id="search-results"></div>
    </div>
  </div>

  <!-- DPDP Cookie Consent Banner -->
  <div id="cookie-banner" class="cookie-banner" role="region" aria-label="Cookie Consent">
    <p style="margin:0;font-size:13px;color:var(--ink-secondary);flex:1 1 280px;">${t.cookieText} <a href="/${lang}/privacy-policy/" style="text-decoration:underline;color:var(--link);">${lang === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</a></p>
    <button id="cookie-accept" class="btn-primary" type="button">${t.cookieBtn}</button>
  </div>

  <script src="/assets/app.js" defer></script>
</body>
</html>`;
}

function getArticleImage(a) {
  if (a.image && /^https?:\/\//i.test(a.image)) return a.image;
  if (a.videoId) return `https://i.ytimg.com/vi/${a.videoId}/hqdefault.jpg`;
  return '/assets/covers/fallback.svg';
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
  const lead = sorted[0];
  const secondary = sorted[1];
  const wireList = sorted.slice(2, 7);
  const moreStories = sorted.slice(2);

  const webSiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: `${SITE_URL}/${lang}/`,
    inLanguage: lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/${lang}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  const leadLoc = lead[lang];
  const secLoc = secondary[lang];

  const bodyHtml = `
    <div class="edition-strip">
      <span class="geo-chip">🌐 ${t.geoBanner}</span>
      <span>${formatDate(new Date().toISOString(), lang)}</span>
    </div>

    <section class="hero-section" aria-label="${t.topStories}">
      <div class="hero-grid">
        <article class="hero-lead story-card">
          ${renderThumbMedia(lead, lang, { width: 1280, height: 720, priority: true })}
          <h1 class="hero-title"><a href="/${lang}/news/${lead.slug}/">${escapeHtml(leadLoc.title)}</a></h1>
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

    <div class="ad-slot" aria-label="Advertisement">
      <span class="ad-label">${t.adNotice}</span>
      <span style="font-size:13px;color:var(--ink-muted);">728×90 / 320×100 Responsive Display Slot (Zero Above-The-Fold Intrusion)</span>
    </div>

    <section class="section-block" aria-label="Global & India Feed">
      <div class="section-header">
        <h2 class="section-title">${t.topStories}</h2>
        <a class="section-more" href="/${lang}/category/${lang === 'hi' ? 'india' : 'world'}/">${t.readMore} ${escapeHtml(getCatLabel(lang === 'hi' ? 'india' : 'world', lang))} →</a>
      </div>
      <div class="feed-grid">
        ${moreStories.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
    </section>

    ${renderNewsletterBand(lang)}
  `;

  return renderShell({
    lang,
    title: lang === 'hi'
      ? `${BRAND.name} हिन्दी — भारत और दुनिया की ताज़ा, सटीक खबरें 24/7`
      : `${BRAND.name} — 24/7 Global & India Breaking News`,
    description: lang === 'hi'
      ? 'भारत और दुनिया की ताज़ा खबरें, राजनीति, व्यापार, तकनीक, खेल और विज्ञान—मोबाइल और डेस्कटॉप पर तेज़ व स्पष्ट।'
      : 'Real-time verified global and Indian breaking news across World, Politics, Business, Tech, Sports, and Science.',
    canonicalPath: `/${lang}/`,
    altEnPath: '/en/',
    altHiPath: '/hi/',
    jsonLd: [webSiteSchema],
    breakingArticles: sorted.filter((a) => a.isBreaking).concat(sorted),
    bodyHtml
  });
}

function renderCategoryPage(articles, cat, lang) {
  const t = UI[lang];
  const filtered = sortArticlesForEdition(articles, lang).filter((a) => a.category === cat.id);
  const fallbackList = filtered.length > 0 ? filtered : sortArticlesForEdition(articles, lang).slice(0, 4);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.topStories, item: `${SITE_URL}/${lang}/` },
      { '@type': 'ListItem', position: 2, name: cat[lang], item: `${SITE_URL}/${lang}/category/${cat.id}/` }
    ]
  };

  const bodyHtml = `
    <section class="section-block">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/${lang}/">${t.topStories}</a> <span>/</span> <strong>${escapeHtml(cat[lang])}</strong>
      </nav>
      <div class="section-header">
        <h1 class="section-title" style="font-size:1.65rem;">${escapeHtml(cat[lang])}</h1>
      </div>
      <div class="feed-grid">
        ${fallbackList.map((a) => renderFeedCard(a, lang)).join('')}
      </div>
    </section>
    ${renderNewsletterBand(lang)}
  `;

  return renderShell({
    lang,
    title: `${cat[lang]} — ${BRAND.name}`,
    description: `${cat[lang]} breaking news, verified updates, and analysis on ${BRAND.name}.`,
    canonicalPath: `/${lang}/category/${cat.id}/`,
    altEnPath: `/en/category/${cat.id}/`,
    altHiPath: `/hi/category/${cat.id}/`,
    activeCat: cat.id,
    jsonLd: [breadcrumbSchema],
    breakingArticles: sortArticlesForEdition(articles, lang),
    bodyHtml
  });
}

function renderTagPage(articles, tagInfo, lang) {
  const t = UI[lang];
  const filtered = sortArticlesForEdition(articles, lang).filter((a) =>
    (a.tags || []).some((tg) => slugifyTag(tg) === tagInfo.slug)
  );
  const list = filtered.length > 0 ? filtered : sortArticlesForEdition(articles, lang).slice(0, 6);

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
    breakingArticles: sortArticlesForEdition(articles, lang),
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
    .slice(0, 3);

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
    author: {
      '@type': 'Person',
      name: article.author.name
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: BRAND.name,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/covers/og-default.svg` }
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: article.ratingValue || 4.8,
      reviewCount: article.ratingCount || 45,
      bestRating: 5,
      worstRating: 1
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

  const encodedUrl = encodeURIComponent(articleUrl);
  const encodedTitle = encodeURIComponent(loc.title);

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
            <span> · ${article.readMinutes} ${t.minRead}</span>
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
          <figcaption style="font-size:12.5px;color:var(--ink-muted);margin-top:6px;">
            ${t.source}: ${article.sourceUrl
              ? `<a href="${escapeHtml(article.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:var(--link);">${escapeHtml(article.source)} ↗</a>`
              : escapeHtml(article.source)}
          </figcaption>
        </figure>

        <section class="takeaways-box" aria-label="${t.keyTakeaways}">
          <h2>${t.keyTakeaways}</h2>
          <ul>
            ${loc.takeaways.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}
          </ul>
        </section>

        <div class="article-body">
          ${loc.body.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>

        <div class="tag-list" aria-label="Tags">
          ${(article.tags || []).map((tag) => `<a class="tag-chip" href="/${lang}/tag/${slugifyTag(tag)}/">#${escapeHtml(tag)}</a>`).join('')}
        </div>

        <div class="ad-slot" aria-label="Advertisement">
          <span class="ad-label">${t.adNotice}</span>
          <span style="font-size:13px;color:var(--ink-muted);">In-Article Responsive AdSense Slot</span>
        </div>

        <section id="rating-widget" class="rating-widget" data-slug="${article.slug}" aria-label="${t.rateTitle}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;">
            <h2 style="margin:0;font-size:1.1rem;">${t.rateTitle}</h2>
            <div style="font-size:14px;font-weight:700;">
              ★ <span id="rating-avg">${article.ratingValue}</span> / 5
              (<span id="rating-count">${article.ratingCount}</span>)
            </div>
          </div>
          <p style="margin:4px 0 10px;font-size:13.5px;color:var(--ink-muted);">${t.rateSubtitle}</p>
          <div class="rating-stars" role="group" aria-label="Star rating">
            ${[1, 2, 3, 4, 5].map((n) => `<button class="star-btn" type="button" data-star="${n}" aria-label="${n} stars">★</button>`).join('')}
          </div>
          <label class="sr-only" for="rating-feedback">Feedback</label>
          <textarea id="rating-feedback" placeholder="${t.ratePlaceholder}"></textarea>
          <button id="rating-submit" class="btn-primary" type="button">${t.rateSubmit}</button>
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

  return renderShell({
    lang,
    title: `${loc.title} — ${BRAND.name}`,
    description: loc.summary,
    canonicalPath: `/${lang}/news/${article.slug}/`,
    altEnPath: `/en/news/${article.slug}/`,
    altHiPath: `/hi/news/${article.slug}/`,
    activeCat: article.category,
    ogType: 'article',
    ogImage: absCover,
    jsonLd: [newsArticleSchema, breadcrumbSchema],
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
  <link rel="canonical" href="${SITE_URL}/en/">
  <link rel="alternate" hreflang="en" href="${SITE_URL}/en/">
  <link rel="alternate" hreflang="hi" href="${SITE_URL}/hi/">
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/en/">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('sd_lang');
        if (saved === 'hi' || saved === 'en') { window.location.replace('/' + saved + '/'); return; }
        var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        var navLang = (navigator.language || '').toLowerCase();
        if (tz.indexOf('Kolkata') !== -1 || tz.indexOf('Calcutta') !== -1 || navLang.startsWith('hi')) {
          window.location.replace('/hi/');
          return;
        }
      } catch (e) {}
      window.location.replace('/en/');
    })();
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
  const addPair = (enPath, hiPath, priority = '0.8', changefreq = 'hourly') => {
    const enUrl = `${SITE_URL}${enPath}`;
    const hiUrl = `${SITE_URL}${hiPath}`;
    for (const loc of [enUrl, hiUrl]) {
      urls.push(`  <url>
    <loc>${loc}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>
    <xhtml:link rel="alternate" hreflang="hi" href="${hiUrl}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`);
    }
  };

  addPair('/en/', '/hi/', '1.0', 'always');
  CATEGORIES.forEach((c) => addPair(`/en/category/${c.id}/`, `/hi/category/${c.id}/`, '0.85', 'hourly'));
  COMPLIANCE_PAGES.forEach((p) => addPair(`/en/${p.slug}/`, `/hi/${p.slug}/`, '0.5', 'monthly'));
  articles.forEach((a) => addPair(`/en/news/${a.slug}/`, `/hi/news/${a.slug}/`, '0.9', 'daily'));

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;
  writeOut('sitemap.xml', sitemapXml);

  // Google News XML Sitemap (articles within 48h or latest 20 if older)
  const cutoff = Date.now() - 48 * 3600 * 1000;
  const recent = articles.filter((a) => new Date(a.publishedAt).getTime() >= cutoff);
  const newsSet = recent.length > 0 ? recent : articles.slice(0, 20);
  const newsItems = newsSet.flatMap((a) => ['en', 'hi'].map((lang) => `  <url>
    <loc>${SITE_URL}/${lang}/news/${a.slug}/</loc>
    <news:news>
      <news:publication>
        <news:name>${BRAND.name}</news:name>
        <news:language>${lang}</news:language>
      </news:publication>
      <news:publication_date>${a.publishedAt}</news:publication_date>
      <news:title>${escapeHtml(a[lang].title)}</news:title>
    </news:news>
  </url>`)).join('\n');

  const newsSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsItems}
</urlset>`;
  writeOut('news-sitemap.xml', newsSitemap);

  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/news-sitemap.xml
`;
  writeOut('robots.txt', robotsTxt);

  // RSS Feeds
  for (const lang of ['en', 'hi']) {
    const items = sortArticlesForEdition(articles, lang).slice(0, 20).map((a) => `    <item>
      <title>${escapeHtml(a[lang].title)}</title>
      <link>${SITE_URL}/${lang}/news/${a.slug}/</link>
      <guid isPermaLink="true">${SITE_URL}/${lang}/news/${a.slug}/</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <description>${escapeHtml(a[lang].summary)}</description>
      <category>${escapeHtml(getCatLabel(a.category, lang))}</category>
    </item>`).join('\n');

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${BRAND.name} (${lang.toUpperCase()})</title>
    <link>${SITE_URL}/${lang}/</link>
    <description>${escapeHtml(UI[lang].footerDesc)}</description>
    <language>${lang === 'hi' ? 'hi-IN' : 'en-US'}</language>
    <atom:link href="${SITE_URL}/${lang === 'hi' ? 'rss-hi.xml' : 'rss.xml'}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;
    writeOut(lang === 'hi' ? 'rss-hi.xml' : 'rss.xml', rss);
  }

  // Client Search Index
  const searchIndex = articles.flatMap((a) => ['en', 'hi'].map((lang) => ({
    lang,
    slug: a.slug,
    url: `/${lang}/news/${a.slug}/`,
    title: a[lang].title,
    summary: a[lang].summary,
    categoryLabel: getCatLabel(a.category, lang),
    dateLabel: formatDate(a.publishedAt, lang),
    tags: a.tags || []
  })));
  writeOut('search-index.json', JSON.stringify(searchIndex));
}

function buildStaticAssets() {
  fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'main.css'), path.join(DIST, 'assets', 'main.css'));
  fs.copyFileSync(path.join(ROOT, 'src', 'scripts', 'app.js'), path.join(DIST, 'assets', 'app.js'));

  // Minimal fallback assets only used if an external news image fails to load
  writeOut('assets/covers/og-default.svg', generateSvgFallback('GLOBAL & INDIA NEWS'));
  writeOut('assets/covers/fallback.svg', generateSvgFallback('LIVE REPORT'));

  // AdSense ads.txt placeholder
  writeOut('ads.txt', '# Replace pub-0000000000000000 with your approved Google AdSense Publisher ID\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n');

  // Cloudflare Pages Security & Edge Cache Headers
  writeOut('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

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

function main() {
  const articles = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const tags = collectAllTags(articles);
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(path.join(DIST, 'assets', 'covers'));

  buildStaticAssets();
  writeOut('index.html', buildRootGeoRedirect());

  for (const lang of ['en', 'hi']) {
    writeOut(`${lang}/index.html`, renderHomePage(articles, lang));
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
  console.log(`Built StrataDispatch into ${DIST} (${articles.length} bilingual articles, 2 editions, ${CATEGORIES.length} categories, ${tags.length} tags, sitemaps & RSS).`);
}

main();
