// Genera immagini Open Graph 1200x630 per home, pagine e film. Il manifest
// contiene URL versionati in base ai byte generati. Un CDN non raggiungibile
// lascia una card film con titolo e brand, senza locandina.
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const schedule = JSON.parse(readFileSync(path.join(root, 'data/schedule.json'), 'utf8'));
const outDir = path.join(root, 'static/og');
const manifestPath = path.join(root, 'src/lib/og-manifest.json');

const WIDTH = 1200;
const HEIGHT = 630;
const ACCENT = '#d93a2b';
const TEXT = '#f2f4f7';
const MUTED = '#9aa4b2';
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "Consolas, 'Liberation Mono', monospace";

const escapeXml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
}[char]));

const slugify = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const filmSlug = (movie) => `${slugify(movie.title)}-${movie.year || movie.id}`;

/** Spezza il testo in righe che stanno dentro `maxWidth` px. */
function wrap(text, fontSize, maxWidth, maxLines = 3) {
  const perChar = fontSize * 0.53;
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length * perChar > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  const joined = lines.join(' ');
  if (joined.length < String(text).length - 1) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[,;:\s]+$/, '')}…`;
  }
  return lines;
}

const backdrop = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1d232b"/>
      <stop offset="100%" stop-color="#0c0f14"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#ffffff" stroke-opacity="0.035" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)"/>
  <rect x="0" y="0" width="${WIDTH}" height="7" fill="${ACCENT}"/>`;

function svgFrame(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${backdrop}${inner}</svg>`;
}

const mark = (x, y) => `
  <rect x="${x}" y="${y}" width="84" height="84" rx="6" fill="none" stroke="${TEXT}" stroke-opacity="0.35" stroke-width="2"/>
  <text x="${x + 42}" y="${y + 54}" font-family="${SANS}" font-size="34" font-weight="700" fill="${TEXT}" text-anchor="middle" letter-spacing="-1">fp</text>`;

const venueNames = 'ANDROMEDA RIVER · CITRIGNO · ITALIA TIERI · GARDEN · UNICAL';

function defaultSvg() {
  return svgFrame(`
    <rect x="86" y="176" width="7" height="150" fill="${ACCENT}"/>
    <text x="120" y="238" font-family="${SANS}" font-size="84" font-weight="700" fill="${TEXT}" letter-spacing="-3">fuori</text>
    <text x="120" y="322" font-family="${SANS}" font-size="84" font-weight="700" fill="${TEXT}" letter-spacing="-3">programma</text>
    <text x="122" y="392" font-family="${SANS}" font-size="30" fill="${MUTED}">Orari dei cinema a Cosenza, Rende e Zumpano</text>
    ${mark(1030, 92)}
    <line x1="86" y1="520" x2="1114" y2="520" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/>
    <text x="86" y="566" font-family="${MONO}" font-size="18" fill="${MUTED}" letter-spacing="1">${escapeXml(venueNames)}</text>`);
}

function pageSvg(title, description) {
  const lines = wrap(title, 66, 1000, 3);
  const copyY = 220 + lines.length * 76;
  return svgFrame(`
    <text x="86" y="110" font-family="${SANS}" font-size="28" font-weight="700" fill="${TEXT}">fuori programma</text>
    <text x="86" y="150" font-family="${MONO}" font-size="18" fill="${ACCENT}" letter-spacing="2">CINEMA A COSENZA, RENDE E ZUMPANO</text>
    ${lines.map((line, index) => `<text x="86" y="${240 + index * 76}" font-family="${SANS}" font-size="66" font-weight="700" fill="${TEXT}" letter-spacing="-1">${escapeXml(line)}</text>`).join('')}
    ${wrap(description, 27, 1000, 2).map((line, index) => `<text x="88" y="${copyY + 44 + index * 36}" font-family="${SANS}" font-size="27" fill="${MUTED}">${escapeXml(line)}</text>`).join('')}
    <line x1="86" y1="538" x2="1114" y2="538" stroke="#ffffff" stroke-opacity="0.12"/>
    <text x="86" y="580" font-family="${MONO}" font-size="18" fill="${MUTED}">FILM · ORARI · BIGLIETTERIE UFFICIALI</text>`);
}

async function publish(filename, bytes) {
  await writeFile(path.join(outDir, filename), bytes);
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  return `/og/${filename}?v=${version}`;
}

function filmSvg(movie) {
  const titleLines = wrap(movie.title, 56, 660, 3);
  const startY = titleLines.length > 2 ? 194 : 220;
  const title = titleLines.map((line, index) => (
    `<text x="86" y="${startY + index * 66}" font-family="${SANS}" font-size="56" font-weight="700" fill="${TEXT}" letter-spacing="-1.5">${escapeXml(line)}</text>`
  )).join('');
  const metaY = startY + titleLines.length * 66 + 22;
  const meta = [movie.year, movie.duration, (movie.genres || []).slice(0, 3).join(' · ')].filter(Boolean).join('  ·  ');
  return svgFrame(`
    <rect x="86" y="150" width="7" height="${Math.max(120, titleLines.length * 66 + 70)}" fill="${ACCENT}"/>
    <text x="86" y="130" font-family="${MONO}" font-size="18" fill="${ACCENT}" letter-spacing="3">FILM E ORARI</text>
    ${title}
    ${wrap(meta, 22, 650, 2).map((line, index) => `<text x="88" y="${metaY + index * 30}" font-family="${SANS}" font-size="22" fill="${MUTED}">${escapeXml(line)}</text>`).join('')}
    <text x="86" y="560" font-family="${SANS}" font-size="28" font-weight="700" fill="${TEXT}" letter-spacing="-1">fuori programma</text>
    <text x="86" y="594" font-family="${MONO}" font-size="17" fill="${MUTED}" letter-spacing="2">CINEMA A COSENZA E RENDE</text>`);
}

async function download(url, budget) {
  const response = await fetch(url, { signal: AbortSignal.timeout(budget) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function buildFilm(movie) {
  const slug = filmSlug(movie);
  const base = await sharp(Buffer.from(filmSvg(movie))).png().toBuffer();
  let cover;
  try {
    const poster = movie.poster ? await download(movie.poster, 12000) : null;
    if (poster) cover = await sharp(poster).resize(420, HEIGHT, { fit: 'cover', position: 'attention' })
      .modulate({ brightness: 0.96 }).jpeg({ quality: 86 }).toBuffer();
  } catch {
    // Mantiene una card con il titolo del film anche senza CDN della sala.
  }
  const composed = await sharp(base)
    .composite(cover ? [
      { input: cover, left: 780, top: 0 },
      { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="4" height="${HEIGHT}"><rect width="4" height="${HEIGHT}" fill="#000000" fill-opacity="0.45"/></svg>`), left: 780, top: 0 }
    ] : [])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  return publish(`${slug}.jpg`, composed);
}

async function pool(items, size, worker) {
  const results = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      results.push({ item, result: await worker(item) });
    }
  }));
  return results;
}

// Banner delle mail: le locandine in sala, a ventaglio. Nome fisso perché le
// mail lo richiamano per URL (static/og/newsletter-banner.jpg).
async function buildBanner() {
  const W = 1120;
  const H = 440;
  const showCount = (movie) => (movie.shows || []).reduce((total, group) => total + (group.shows?.length || 0), 0);
  const candidates = (schedule.movies || []).filter((movie) => movie.poster && showCount(movie))
    .sort((a, b) => showCount(b) - showCount(a)).slice(0, 14);
  const covers = [];
  for (const movie of candidates) {
    if (covers.length === 7) break;
    try {
      covers.push(await sharp(await download(movie.poster, 12000)).resize(210, 315, { fit: 'cover', position: 'attention' }).toBuffer());
    } catch {
      // Locandina non raggiungibile: si usa la successiva.
    }
  }
  const layers = [];
  for (let index = 0; index < covers.length; index += 1) {
    const offset = index - (covers.length - 1) / 2;
    const framed = await sharp(covers[index])
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: '#faf7ed' }).png().toBuffer();
    // Due passaggi: in uno solo sharp ruoterebbe prima di aggiungere la cornice.
    const tile = await sharp(framed).rotate(offset * 6, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const { width, height } = await sharp(tile).metadata();
    layers.push({
      input: tile,
      left: Math.round(W / 2 + offset * 150 - width / 2),
      top: Math.round(200 + offset * offset * 9 - height / 2)
    });
  }
  const holes = (y) => Array.from({ length: 28 }, (_, i) => `<rect x="${12 + i * 40}" y="${y}" width="18" height="12" rx="3" fill="#faf7ed" fill-opacity="0.75"/>`).join('');
  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><radialGradient id="light" cx="50%" cy="35%" r="70%"><stop offset="0%" stop-color="#2c3a57"/><stop offset="100%" stop-color="#0e1016"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#light)"/></svg>`;
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="35%" stop-color="#0e1016" stop-opacity="0"/><stop offset="82%" stop-color="#0e1016" stop-opacity="0.96"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#fade)"/>
    <rect width="${W}" height="30" fill="#0e1016"/><rect y="${H - 30}" width="${W}" height="30" fill="#0e1016"/>${holes(9)}${holes(H - 21)}
    <text x="${W / 2}" y="364" font-family="Georgia, 'Times New Roman', serif" font-size="60" font-style="italic" font-weight="700" fill="#faf7ed" text-anchor="middle">Fuori programma</text>
    <text x="${W / 2}" y="394" font-family="${MONO}" font-size="17" fill="#ff8a7d" letter-spacing="4" text-anchor="middle">IL CINEMA A COSENZA E RENDE</text></svg>`;
  await writeFile(path.join(outDir, 'newsletter-banner.jpg'), await sharp(Buffer.from(base))
    .composite([...layers, { input: Buffer.from(overlay), left: 0, top: 0 }])
    .jpeg({ quality: 82, mozjpeg: true }).toBuffer());
}

await mkdir(outDir, { recursive: true });
await buildBanner();

const defaultImage = await publish('default.png', await sharp(Buffer.from(defaultSvg())).png({ compressionLevel: 9 }).toBuffer());

const pageDefinitions = [
  ['oggi', 'Cinema oggi', 'Film in sala e orari pubblicati dalle biglietterie ufficiali.'],
  ['stasera', 'Cinema stasera', 'Cosa vedere dalle 20: film, sale e orari a confronto.'],
  ['weekend', 'Al cinema nel weekend', 'Film e spettacoli di venerdì, sabato e domenica.'],
  ['prossimamente', 'Prossimamente', 'I film in arrivo: locandine, date annunciate e fonti ufficiali.'],
  ['calendario', 'Il cinema in agenda', 'Segui le tue sale con un calendario aggiornabile.'],
  ['cinema', 'Cinema a Cosenza e Rende', 'Tutte le sale della zona: indirizzi, telefoni, film e orari.'],
  ['cinema-cosenza', 'Cinema a Cosenza', 'Citrigno, Cinema Teatro Italia e Andromeda River: sale, film e orari.'],
  ['cinema-rende', 'Cinema a Rende', 'Garden e Unical Cinema: sale, film e orari a confronto.'],
  ['maratona', 'Più film di fila', 'Scegli i film del giorno e scopri quali riesci a vedere uno dopo l’altro.'],
  ...(schedule.venues || []).map((venue) => [venue.id, venue.name, `Film, orari e informazioni sulla sala a ${venue.location}.`])
];
const pages = {};
for (const [key, title, description] of pageDefinitions) {
  pages[key] = await publish(`page-${key}.jpg`, await sharp(Buffer.from(pageSvg(title, description))).jpeg({ quality: 88, mozjpeg: true }).toBuffer());
}

const films = {};
const candidates = (schedule.movies || []).filter((movie) => movie.title);
const built = await pool(candidates, 4, async (movie) => {
  try {
    return await buildFilm(movie);
  } catch {
    return null;
  }
});
for (const { item, result } of built) {
  if (result) films[filmSlug(item)] = result;
}

await writeFile(manifestPath, `${JSON.stringify({ default: defaultImage, pages, films }, null, 2)}\n`);
console.log(`og: default.png + ${Object.keys(pages).length} pagine + ${Object.keys(films).length}/${candidates.length} film`);
