import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, INDEXNOW_KEY } from './templates.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARTICLES_PATH = path.resolve(__dirname, '..', 'data', 'articles.json');

async function main() {
  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf8'));
  const urlList = [
    `${SITE_URL}/en/`,
    `${SITE_URL}/hi/`,
    `${SITE_URL}/en/page/2/`,
    `${SITE_URL}/en/page/3/`,
    `${SITE_URL}/hi/page/2/`,
    `${SITE_URL}/hi/page/3/`,
    `${SITE_URL}/en/category/usa/`,
    `${SITE_URL}/en/category/world/`,
    `${SITE_URL}/en/category/india/`,
    `${SITE_URL}/en/category/business/`,
    `${SITE_URL}/en/category/technology/`,
    `${SITE_URL}/en/category/science/`,
    `${SITE_URL}/en/category/sports/`,
    `${SITE_URL}/en/category/video/`,
    ...articles.slice(0, 100).flatMap((a) => [
      `${SITE_URL}/en/news/${a.slug}/`,
      `${SITE_URL}/hi/news/${a.slug}/`
    ])
  ];

  const host = new URL(SITE_URL).host;
  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList
  };

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    console.log(`IndexNow submission (${urlList.length} URLs): HTTP ${res.status}`);
  } catch (err) {
    console.warn('[Self-Heal] IndexNow ping skipped cleanly:', err.message);
  }
}

main();
