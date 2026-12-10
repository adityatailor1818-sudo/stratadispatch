# StrataDispatch — 24/7 Automated Global & India News Portal

**StrataDispatch** is a lightweight, mobile-first, SEO-engineered bilingual (**Global English** + **India Hindi**) news website built for instant loading (<1.5s on 3G/4G), Google News & AdSense readiness, and zero-cost 24/7 cloud automation via **GitHub Actions + Cloudflare Pages**.

## Architecture

- **Zero-Bloat Static Edge Build (`scripts/build.mjs`)**: Generates pre-rendered semantic HTML5 pages for every English (`/en/...`) and Hindi (`/hi/...`) article, category, search view, and compliance page, plus `sitemap.xml`, `news-sitemap.xml`, `robots.txt`, `rss.xml`, `rss-hi.xml`, and `search-index.json`.
- **Geo-Targeted Multilingual Auto-Switching (`functions/_middleware.js`)**: Automatically detects `CF-IPCountry` on Cloudflare Pages (`IN` -> `/hi/` Hindi edition with India-focused news prioritized; `US`/Global -> `/en/` Global English edition) with an instant one-tap **`EN | हिं`** header toggle.
- **24/7 Multi-Source Monitoring (`scripts/fetch-news.mjs`)**: Continuously monitors global & Indian news RSS/Atom feeds, official YouTube News Channel XML feeds, and public X (Twitter) news feeds with self-healing retries and Gemini AI rewriting (`GEMINI_API_KEY`).
- **Interactive 5-Star Reader Ratings (`functions/api/rate.js`)**: Captures article ratings & feedback with `AggregateRating` JSON-LD schema.
- **Self-Healing Health Validator (`scripts/health-check.mjs`)**: Validates generated HTML, sitemaps, JSON-LD structured data, internal links, and image fallbacks before every publish.
- **Optional Blogger API Syndication (`scripts/syndicate-blogger.mjs`)**: Cross-posts articles to Blogger when `BLOGGER_BLOG_ID` and `BLOGGER_ACCESS_TOKEN` secrets are provided.

## Quick Commands

```bash
npm run build      # Build static site + SEO sitemaps + RSS into dist/
npm run fetch      # Fetch live news from RSS, YouTube, X feeds (uses GEMINI_API_KEY if set)
npm run check      # Run self-healing SEO, schema & link integrity checks
npm run preview    # Launch local preview server at http://localhost:4321
```

## 24/7 Cloud Deployment (GitHub Actions + Cloudflare Pages)

Add these Repository Secrets in GitHub (`Settings -> Secrets and variables -> Actions`):
1. `GEMINI_API_KEY` — Google Gemini API key for 24/7 AI article rewriting in English & Hindi.
2. `CLOUDFLARE_API_TOKEN` — Cloudflare API token with *Cloudflare Pages: Edit* permission.
3. `CLOUDFLARE_ACCOUNT_ID` — Your Cloudflare Account ID.
4. *(Optional)* `BLOGGER_BLOG_ID` & `BLOGGER_ACCESS_TOKEN` — For automatic Blogger syndication.
