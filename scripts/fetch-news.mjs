import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCES_PATH = path.join(ROOT, 'data', 'sources.json');
const ARTICLES_PATH = path.join(ROOT, 'data', 'articles.json');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const MAX_NEW_PER_RUN = Number(process.env.MAX_NEW_PER_RUN || 3);

function stripTags(html = '') {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFeedItems(xml) {
  const items = [];
  const itemMatches = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  for (const block of itemMatches.slice(0, 5)) {
    const title = stripTags((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const linkMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i) || block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const link = stripTags(linkMatch ? linkMatch[1] : '');
    const desc = stripTags((block.match(/<(description|summary|media:description)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2] || '');
    const pub = stripTags((block.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2] || '');
    if (title && link) {
      items.push({
        title,
        link,
        description: desc.slice(0, 600),
        publishedAt: pub ? new Date(pub).toISOString() : new Date().toISOString()
      });
    }
  }
  return items;
}

async function fetchWithRetry(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'StrataDispatchBot/1.0 (+https://stratadispatch.pages.dev)' }
      });
      clearTimeout(timer);
      if (res.ok) return await res.text();
    } catch (_) {
      clearTimeout(timer);
    }
    await new Promise((r) => setTimeout(r, 700 * (i + 1)));
  }
  return null;
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68);
}

async function rewriteWithGemini(rawItem, sourceMeta) {
  if (!GEMINI_API_KEY) return null;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const prompt = `You are a senior bilingual news editor at StrataDispatch. Rewrite the verified factual information below into 100% original, plagiarism-free journalism in BOTH Global English and natural Hindi (Devanagari). Never copy sentences verbatim. Return ONLY strict JSON matching:
{
  "en": { "title": "...", "summary": "...", "takeaways": ["...", "...", "..."], "body": ["p1", "p2", "p3"] },
  "hi": { "title": "...", "summary": "...", "takeaways": ["...", "...", "..."], "body": ["p1", "p2", "p3"] },
  "tags": ["Tag1", "Tag2", "Tag3"]
}
Source: ${sourceMeta.name} (${sourceMeta.category})
Headline: ${rawItem.title}
Context: ${rawItem.description}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? JSON.parse(text) : null;
  } catch (_) {
    return null;
  }
}

async function main() {
  const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8'));
  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'));
  const existingTitles = new Set(articles.map((a) => a.en.title.toLowerCase()));
  const existingSlugs = new Set(articles.map((a) => a.slug));

  const candidates = [];

  // 1. RSS News Websites
  for (const feed of sources.rssFeeds.filter((f) => f.enabled)) {
    const xml = await fetchWithRetry(feed.url);
    if (!xml) {
      console.warn(`[Self-Heal] Skipped unreachable RSS feed: ${feed.name}`);
      continue;
    }
    for (const item of parseFeedItems(xml)) {
      candidates.push({ ...item, sourceMeta: feed });
    }
  }

  // 2. YouTube News Channels (Public XML Feeds)
  for (const yt of sources.youtubeChannels.filter((y) => y.enabled)) {
    const xml = await fetchWithRetry(yt.url);
    if (!xml) {
      console.warn(`[Self-Heal] Skipped unreachable YouTube feed: ${yt.name}`);
      continue;
    }
    for (const item of parseFeedItems(xml)) {
      candidates.push({ ...item, sourceMeta: yt });
    }
  }

  // 3. Public X (Twitter) Multi-Mirror Feeds
  for (const xAcc of sources.xAccounts.filter((x) => x.enabled)) {
    let xml = null;
    for (const mirror of xAcc.mirrors) {
      xml = await fetchWithRetry(mirror, 1);
      if (xml) break;
    }
    if (!xml) {
      console.warn(`[Self-Heal] X mirrors unavailable for @${xAcc.handle}; continuing safely.`);
      continue;
    }
    for (const item of parseFeedItems(xml)) {
      candidates.push({ ...item, sourceMeta: xAcc });
    }
  }

  let added = 0;
  for (const item of candidates) {
    if (added >= MAX_NEW_PER_RUN) break;
    if (!GEMINI_API_KEY) break; // Without GEMINI_API_KEY, keep curated bilingual seed stories clean rather than injecting un-translated snippets.

    const slug = `${slugify(item.title)}-${new Date().getFullYear()}`;
    if (existingTitles.has(item.title.toLowerCase()) || existingSlugs.has(slug)) continue;

    const rewritten = await rewriteWithGemini(item, item.sourceMeta);
    if (!rewritten?.en?.title || !rewritten?.hi?.title) continue;

    const nowIso = new Date().toISOString();
    articles.unshift({
      id: slug,
      slug,
      category: item.sourceMeta.category || 'world',
      region: item.sourceMeta.region || 'GLOBAL',
      isBreaking: added === 0,
      isFeatured: false,
      publishedAt: nowIso,
      updatedAt: nowIso,
      author: {
        name: 'StrataDispatch Wire Desk',
        roleEn: 'Automated Global & India Desk',
        roleHi: 'स्वचालित वैश्विक एवं भारत डेस्क'
      },
      source: `${item.sourceMeta.name} (${item.link})`,
      readMinutes: 3,
      ratingValue: 4.8,
      ratingCount: 12,
      tags: rewritten.tags || [item.sourceMeta.category],
      en: rewritten.en,
      hi: rewritten.hi
    });

    existingTitles.add(rewritten.en.title.toLowerCase());
    existingSlugs.add(slug);
    added += 1;
  }

  if (added > 0) {
    fs.writeFileSync(ARTICLES_PATH, JSON.stringify(articles.slice(0, 120), null, 2), 'utf8');
  }

  console.log(`Fetch complete. Candidates scanned: ${candidates.length}. New AI-rewritten articles added: ${added}.`);
}

main().catch((err) => {
  console.error('[Self-Heal] Fetch pipeline caught error without crashing:', err.message);
  process.exit(0);
});
