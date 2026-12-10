import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARTICLES_PATH = path.join(ROOT, 'data', 'articles.json');

const BLOG_ID = process.env.BLOGGER_BLOG_ID || '';
const ACCESS_TOKEN = process.env.BLOGGER_ACCESS_TOKEN || '';
const SITE_URL = process.env.SITE_URL || 'https://stratadispatch.pages.dev';

async function main() {
  if (!BLOG_ID || !ACCESS_TOKEN) {
    console.log('Blogger syndication skipped (BLOGGER_BLOG_ID / BLOGGER_ACCESS_TOKEN not configured).');
    return;
  }

  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'));
  const latest = articles[0];
  if (!latest) return;

  const content = `
    <p><strong>${latest.en.summary}</strong></p>
    <ul>${latest.en.takeaways.map((k) => `<li>${k}</li>`).join('')}</ul>
    ${latest.en.body.map((p) => `<p>${p}</p>`).join('')}
    <p><em>Originally published on <a href="${SITE_URL}/en/news/${latest.slug}/">StrataDispatch</a></em></p>
  `;

  const res = await fetch(`https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(BLOG_ID)}/posts/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      kind: 'blogger#post',
      title: latest.en.title,
      content,
      labels: latest.tags || [latest.category]
    })
  });

  if (!res.ok) {
    console.warn(`Blogger syndication returned HTTP ${res.status} — continuing safely.`);
    return;
  }
  const created = await res.json();
  console.log(`Syndicated latest story to Blogger: ${created.url || created.id}`);
}

main().catch((err) => {
  console.warn('Blogger syndication warning:', err.message);
});
