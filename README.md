# StrataDispatch — 24/7 Automated Global & India News Portal (Vercel + GitHub Edition)

**StrataDispatch** is a full-length, mobile-first, SEO-engineered bilingual (**Global English** + **India Hindi**) news portal built for instant edge delivery on **Vercel**, **15-minute 24/7 cloud updates via GitHub Actions**, persistent non-destructive archiving, and native **Google Analytics 4 (GA4)** tracking.

## Live Architecture

- **Vercel Edge Hosting (`vercel.json`)**: Serves `/en/` and `/hi/` static editions with `x-vercel-ip-country` India auto-routing, cookie override (`sd_lang`), security headers, and `/api/rate` + `/api/subscribe` serverless endpoints.
- **Persistent Append-Only 15-Minute Pipeline (`.github/workflows/auto-publish.yml`)**: Runs every 15 minutes (`*/15 * * * *`) even when your PC is off, fetching RSS wires, YouTube channels, and social bridges (`scripts/fetch-news.mjs`), preserving all previously published stories/media, rebuilding, verifying links (`scripts/health-check.mjs`), and pushing to `main` to trigger automatic Vercel deployment.
- **Google Analytics 4 (GA4)**: Set your Measurement ID (`G-XXXXXXXXXX`) in `data/site-config.json` (`gaMeasurementId`) OR as a Vercel/GitHub Environment Variable (`GA_MEASUREMENT_ID`).

## Quick Local Commands

```bash
npm run fetch      # Append newly fetched live stories without deleting existing archive
npm run build      # Build static site + SEO sitemaps + RSS + GA4 into dist/
npm run check      # Validate HTML, JSON-LD schemas, and every internal link
npm run preview    # Launch local preview server at http://127.0.0.1:4321
```
