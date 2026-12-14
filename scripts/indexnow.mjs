// Avvisa IndexNow (Bing e altri) dopo un aggiornamento della programmazione.
// Uso: node scripts/indexnow.mjs <archivio-precedente.json>
// I film nuovi sono le chiavi di data/film-archive.json assenti nell'archivio precedente.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'fuoriprogramma.dpdns.org';
const KEY = 'feca65fdc6dc404ca28a96851e134181'; // pubblica: è anche in static/<chiave>.txt
const ORIGIN = `https://${HOST}`;
const PAGES = ['/', '/programmazione/oggi', '/programmazione/stasera', '/programmazione/weekend'];

export const newFilmUrls = (before, after) =>
  Object.keys(after).filter((slug) => !before[slug]).map((slug) => `${ORIGIN}/film/${slug}`);

/** Le schede nuove esistono solo a build Vercel finita: aspetta che rispondano 200. */
async function published(urls, fetchImpl, attempts, delayMs) {
  let pending = urls;
  const ready = [];
  for (let attempt = 0; pending.length && attempt < attempts; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, delayMs));
    const statuses = await Promise.all(pending.map((url) => fetchImpl(url, { method: 'HEAD' })
      .then((response) => response.status, () => 0)));
    ready.push(...pending.filter((_, index) => statuses[index] === 200));
    pending = pending.filter((_, index) => statuses[index] !== 200);
  }
  if (pending.length) console.warn(`Non ancora online, non segnalate: ${pending.join(', ')}`);
  return ready;
}

export async function ping(before, after, { fetchImpl = fetch, attempts = 20, delayMs = 30_000 } = {}) {
  const films = await published(newFilmUrls(before, after), fetchImpl, attempts, delayMs);
  const urlList = [...PAGES.map((page) => `${ORIGIN}${page}`), ...films];
  const response = await fetchImpl('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList }),
  });
  if (response.status !== 200 && response.status !== 202) throw new Error(`IndexNow ha risposto ${response.status}`);
  console.log(`IndexNow ${response.status}: ${urlList.length} URL segnalati, ${films.length} film nuovi.`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = async (file) => JSON.parse(await readFile(file, 'utf8'));
  await ping(await read(process.argv[2]), await read(path.join(root, 'data/film-archive.json')));
}
