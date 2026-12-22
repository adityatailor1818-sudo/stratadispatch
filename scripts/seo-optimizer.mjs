import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARTICLES_PATH = path.join(ROOT, 'data', 'articles.json');
const KEYWORDS_PATH = path.join(ROOT, 'data', 'seo-keywords.json');
const ANALYTICS_PATH = path.join(ROOT, 'data', 'analytics-report.json');

const CORE_USA_GLOBAL_KEYWORDS = [
  'US breaking news today',
  'world news live updates',
  'USA politics and policy',
  'Wall Street and US economy',
  'global breaking news 24/7',
  'AI technology news USA',
  'Washington DC news',
  'international headlines today',
  'verified global journalism',
  'India US global news'
];

const CATEGORY_SEED_KEYWORDS = {
  usa: ['USA breaking news today', 'US politics live', 'Washington DC updates', 'American economy news', 'US national headlines'],
  world: ['world news today', 'international breaking news', 'global headlines live', 'geopolitics news', 'UN global updates'],
  india: ['India breaking news today', 'New Delhi news', 'India US relations', 'Indian economy updates', 'भारत ताज़ा खबरें'],
  business: ['Wall Street news today', 'US economy and inflation', 'global markets live', 'stock market updates', 'business headlines'],
  technology: ['AI news today', 'US tech industry news', 'Silicon Valley updates', 'cybersecurity breaking news', 'big tech regulation'],
  science: ['NASA space news', 'climate science updates', 'medical breakthroughs 2026', 'space exploration news'],
  sports: ['global sports news', 'US sports highlights', 'cricket world news', 'international tournaments'],
  europe: ['Europe breaking news', 'UK and EU politics', 'European economy updates'],
  americas: ['Americas breaking news', 'North and South America updates', 'Canada and US headlines'],
  'asia-pacific': ['Asia Pacific news', 'Indo Pacific updates', 'East Asia geopolitics'],
  'developing-nations': ['developing nations news', 'UN humanitarian updates', 'global south economy'],
  entertainment: ['Hollywood and global cinema', 'entertainment news today', 'arts and culture headlines'],
  video: ['live news video reports', 'breaking news broadcasts', 'global news video updates']
};

async function fetchTrendsRss(geo) {
  const url = `https://trends.google.com/trending/rss?geo=${geo}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; StrataDispatchSEOBot/1.0)' }
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    const titles = [...xml.matchAll(/<item>[\s\S]*?<title><!\[CDATA\[(.*?)\]\]><\/title>|<item>[\s\S]*?<title>(.*?)<\/title>/gi)]
      .map((m) => (m[1] || m[2] || '').trim())
      .filter((t) => t && t.length > 2);
    return [...new Set(titles)].slice(0, 20);
  } catch (_) {
    clearTimeout(timer);
    return [];
  }
}

function extractArticleKeywords(article, usTrends, globalTrends) {
  const catSeeds = CATEGORY_SEED_KEYWORDS[article.category] || CORE_USA_GLOBAL_KEYWORDS.slice(0, 4);
  const titleWords = (article.en?.title || '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !/^(with|from|that|this|have|after|over|says|amid|into|will|more|about|their|than|they|what|when|where)$/i.test(w));

  const matchedTrends = [];
  const textLower = `${article.en?.title || ''} ${article.en?.summary || ''}`.toLowerCase();
  for (const trend of [...usTrends, ...globalTrends]) {
    const tLow = trend.toLowerCase();
    if (tLow.length >= 3 && textLower.includes(tLow)) {
      matchedTrends.push(trend);
    }
  }

  const combined = [
    ...matchedTrends,
    ...(article.tags || []),
    ...catSeeds.slice(0, 3),
    titleWords.slice(0, 3).join(' ')
  ].filter(Boolean);

  return [...new Set(combined)].slice(0, 10);
}

async function main() {
  const articles = fs.existsSync(ARTICLES_PATH)
    ? JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'))
    : [];

  const [usTrends, gbTrends, inTrends] = await Promise.all([
    fetchTrendsRss('US'),
    fetchTrendsRss('GB'),
    fetchTrendsRss('IN')
  ]);

  const globalTrends = [...new Set([...usTrends, ...gbTrends, ...inTrends])];
  let topSlugs = new Set();
  try {
    if (fs.existsSync(ANALYTICS_PATH)) {
      const report = JSON.parse(fs.readFileSync(ANALYTICS_PATH, 'utf8'));
      for (const p of report.topPages || []) {
        const m = String(p.path || '').match(/\/news\/([^/]+)\//);
        if (m) topSlugs.add(m[1]);
      }
    }
  } catch (_) {}
  let updatedCount = 0;

  for (const article of articles) {
    const seoKeywords = extractArticleKeywords(article, usTrends, globalTrends);
    const hasTrendMatch = seoKeywords.some((k) => usTrends.includes(k));
    const isUsaOrGlobal = article.region === 'US' || article.category === 'usa' || article.category === 'world';
    const isTopGaPage = topSlugs.has(article.slug);

    const prevJson = JSON.stringify(article.seoKeywords || []);
    const prevTags = JSON.stringify(article.tags || []);
    article.seoKeywords = seoKeywords;

    const catTagMap = {
      world: ['World News', 'Global Affairs'],
      india: ['India News', 'New Delhi'],
      usa: ['US News', 'USA Politics'],
      europe: ['Europe News', 'EU Politics'],
      'asia-pacific': ['Asia Pacific', 'Indo Pacific'],
      americas: ['Americas News', 'Western Hemisphere'],
      africa: ['Africa News', 'African Affairs'],
      'developing-nations': ['Global South', 'Developing Nations'],
      business: ['Business', 'Global Economy'],
      technology: ['Technology', 'AI & Tech'],
      science: ['Science', 'Space & Research'],
      sports: ['Sports', 'Global Sports'],
      entertainment: ['Entertainment', 'Culture'],
      video: ['Video Report', 'Watch News']
    };
    const baseTags = catTagMap[article.category] || ['World News'];
    const richTags = [...new Set([
      ...(article.tags || []),
      ...baseTags,
      article.videoId ? 'Video News' : 'Breaking News',
      ...seoKeywords.filter((k) => k.length >= 3 && k.length <= 28).slice(0, 3)
    ])].slice(0, 7);
    article.tags = richTags;
    article.hashtags = richTags.map((tg) => `#${tg.replace(/[^a-zA-Z0-9\u0900-\u097F]+/g, '')}`).filter((h) => h.length > 2);

    article.trendingScore = (hasTrendMatch ? 50 : 0) + (isUsaOrGlobal ? 20 : 0) + (isTopGaPage ? 30 : 0) + (article.videoId ? 10 : 0) + (article.ratingCount || 0);

    // Ensure crisp, high-CTR SEO summary length (120-160 chars preferred for Google SERPs)
    if (!article.en.seoDescription || article.en.seoDescription.length < 60) {
      article.en.seoDescription = `${article.en.summary}`.slice(0, 158);
    }
    if (!article.hi.seoDescription || article.hi.seoDescription.length < 40) {
      article.hi.seoDescription = `${article.hi.summary}`.slice(0, 158);
    }

    if (JSON.stringify(article.seoKeywords) !== prevJson || JSON.stringify(article.tags) !== prevTags) updatedCount += 1;
  }

  const seoData = {
    updatedAt: new Date().toISOString(),
    primaryMarket: 'USA & Global',
    usTrendingKeywords: usTrends,
    globalTrendingKeywords: globalTrends.slice(0, 30),
    coreKeywords: [...new Set([...usTrends.slice(0, 10), ...CORE_USA_GLOBAL_KEYWORDS])],
    categoryKeywords: CATEGORY_SEED_KEYWORDS
  };

  fs.writeFileSync(KEYWORDS_PATH, JSON.stringify(seoData, null, 2), 'utf8');
  if (articles.length > 0) {
    fs.writeFileSync(ARTICLES_PATH, JSON.stringify(articles, null, 2), 'utf8');
  }

  console.log(`SEO Optimizer complete. US Trends fetched: ${usTrends.length}. Global Trends: ${globalTrends.length}. Articles SEO-enriched: ${articles.length} (changed: ${updatedCount}).`);
}

main().catch((err) => {
  console.warn('[Self-Heal] SEO optimizer skipped cleanly:', err.message);
  process.exit(0);
});
