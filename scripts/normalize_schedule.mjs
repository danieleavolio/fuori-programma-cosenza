import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Il bot pubblica dati grezzi: la stessa sala può annunciare un film con
// apostrofo tipografico (’) mentre un'altra lo elenca con l'apostrofo dritto
// ('). Senza questa normalizzazione nascono due schede: una con locandina e
// orari, l'altra vuota con "orari non ancora pubblicati".
//
// Il file normalizzato viene usato sia dal rendering SSR sia da app.js, che
// scarica /data/schedule.json nel browser.
//
// Lo stesso film arriva spesso con nomi diversi da sale diverse ("SHREK - 25°
// ANNIVERSARIO" / "SHREK - 25ESIMO ANNIVERSARIO", "... BRAND NEW DAY" /
// "... BRAND NEW DAY - V. O."). Il raggruppamento ha due livelli:
//   1. titleToken(): chiave canonica, senza accenti, punteggiatura, parentesi e
//      "rumore" di edizione (V.O., 3D, 4K, ried., ordinali dell'anniversario);
//      va tenuta allineata a title_key() in scripts/update_schedule.py;
//   2. sameTitle(): per le varianti che la chiave non prevede, similarità tra
//      n-grammi di caratteri, con vincoli che tengono distinti sequel e
//      remake (numeri, numeri romani, parole diverse come "due" / "tre").
const ORDINAL = /\b(\d+)\s*(?:esim[oa]|th|st|nd|rd|°|º|ª)(?![a-z])/g; // 25° / 25esimo / 25th -> 25
const NOISE = [
  /(?<![a-z0-9])v\.?\s*o\.?(?![a-z0-9])/g, // V.O. / V. O. / VO
  /\b(?:versione|lingua)\s+originale\b/g,
  /\bsub\s*(?:ita|eng)\b/g,
  /\b(?:3d|4k|imax|dolby|atmos)\b/g,
  /\b(?:ried|riedizione|re[- ]?release|ed\.?\s*rest(?:aurata)?|restaurato)(?![a-z])/g,
  /\b(?:oggi\s+)?sospeso\b/g,
];
const STOPWORDS = new Set([
  'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una', 'di', 'a', 'e', 'o', 'ed', 'da', 'in', 'con',
  'su', 'per', 'del', 'della', 'dei', 'delle', 'dello', 'al', 'alla', 'the', 'of', 'and',
]);

export function titleToken(value) {
  let text = String(value || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[’'`´‘]/g, ' ')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(ORDINAL, '$1')
    .replace(/\banniversary\b/g, 'anniversario');
  for (const pattern of NOISE) text = text.replace(pattern, ' ');
  return text.replace(/[^a-z0-9]+/g, ' ').trim();
}

const ROMAN_TOKEN = /^(?:i{1,3}|iv|v|vi{1,3}|ix|x)$/;
const significantTokens = (token) => token.split(' ').filter((word) => word && !STOPWORDS.has(word));

function editDistance(left, right) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[right.length];
}

const similarWords = (left, right) =>
  1 - editDistance(left, right) / Math.max(left.length, right.length) >= 0.7;

function ngrams(text, size = 3) {
  const padded = `  ${text} `;
  const grams = new Map();
  for (let i = 0; i + size <= padded.length; i += 1) {
    const gram = padded.slice(i, i + size);
    grams.set(gram, (grams.get(gram) || 0) + 1);
  }
  return grams;
}

/** Coefficiente di Dice sui trigrammi di caratteri (0..1). */
export function titleSimilarity(leftToken, rightToken) {
  const left = ngrams(leftToken);
  const right = ngrams(rightToken);
  let shared = 0;
  let total = 0;
  for (const count of left.values()) total += count;
  for (const count of right.values()) total += count;
  for (const [gram, count] of left) shared += Math.min(count, right.get(gram) || 0);
  return total ? (2 * shared) / total : 0;
}

/**
 * Due token di titolo (da titleToken) indicano lo stesso film?
 * Uguali, oppure molto simili senza differire in numeri, numeri romani o
 * parole che non siano semplici refusi ("Dune parte due" ≠ "Dune parte tre").
 */
export function sameTitle(leftToken, rightToken) {
  if (!leftToken || !rightToken) return false;
  if (leftToken === rightToken) return true;
  const left = significantTokens(leftToken);
  const right = significantTokens(rightToken);
  if (left.join('').length < 8 || right.join('').length < 8) return false;
  if (left.join('') === right.join('')) return true; // "Spider-Man" / "Spiderman"
  const rightPool = [...right];
  const onlyLeft = [];
  for (const word of left) {
    const at = rightPool.indexOf(word);
    if (at >= 0) rightPool.splice(at, 1);
    else onlyLeft.push(word);
  }
  if (!onlyLeft.length && !rightPool.length) return true; // stesse parole, articoli/ordine diversi
  if (onlyLeft.length !== rightPool.length) return false;
  const isFixed = (word) => /\d/.test(word) || ROMAN_TOKEN.test(word);
  for (const word of onlyLeft) {
    if (isFixed(word)) return false;
    const at = rightPool.findIndex((other) => !isFixed(other) && similarWords(word, other));
    if (at < 0) return false;
    rightPool.splice(at, 1);
  }
  return titleSimilarity(left.join(' '), right.join(' ')) >= 0.75;
}

// Le sale pubblicano quasi sempre i titoli in MAIUSCOLO: nei risultati di
// ricerca e nelle schede si leggono male. Un titolo tutto maiuscolo diventa
// "Title Case" all'italiana (articoli e preposizioni minuscoli, salvo in testa
// o dopo ":" / " - " / "("); i titoli già scritti con le minuscole restano.
// Lo slug non cambia: slugify() lavora sul minuscolo.
const MINOR_WORDS = new Set([
  'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'a', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra',
  'e', 'o', 'ed', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'al', 'allo', 'alla', 'ai', 'agli', 'alle',
  'dal', 'dallo', 'dalla', 'dai', 'dagli', 'dalle', 'nel', 'nello', 'nella', 'nei', 'negli', 'nelle', 'sul',
  'sullo', 'sulla', 'sui', 'sugli', 'sulle', 'col', 'coi', 'l', 'd', 'dell', 'nell', 'all', 'sull', 'dall',
  'of', 'the', 'and', 'an', 'to', 'on', 'at', 'for', 'or', 'vs',
]);
const ROMAN = /^(?:II|III|IV|VI|VII|VIII|IX|XI|XII)$/;

export function displayTitle(value) {
  const title = String(value || '').replace(/\s+/g, ' ').trim();
  if (!title || /\p{Ll}/u.test(title)) return title;
  return title.replace(/[\p{L}\p{N}]+/gu, (word, offset) => {
    const before = title.slice(0, offset);
    const after = title[offset + word.length] || '';
    const lower = word.toLocaleLowerCase('it');
    const capital = lower.charAt(0).toLocaleUpperCase('it') + lower.slice(1);
    if (ROMAN.test(word)) return word;
    if (word.length === 1 && after === '.') return word; // sigle come "V. O."
    const start = !before.trim() || /(?::|\s[-–]|\()\s*$/.test(before);
    if (/['’]$/.test(before)) return word.length === 1 ? lower : capital; // L'Alba, ma Lady's
    if (start) return capital;
    return MINOR_WORDS.has(lower) ? lower : capital;
  });
}

const showCount = (movie) => (movie.shows || []).reduce((total, group) => total + (group.shows || []).length, 0);

const yearsCompatible = (left, right) =>
  !left.year || !right.year || String(left.year) === String(right.year);

const uniquePush = (list, item, key) => {
  if (!list.some((existing) => key(existing) === key(item))) list.push(item);
};

function mergeShows(base, extra) {
  const shows = (base.shows || []).map((group) => ({ ...group, shows: [...(group.shows || [])] }));
  for (const group of extra.shows || []) {
    const key = `${group.date}|${group.venue}`;
    const target = shows.find((existing) => `${existing.date}|${existing.venue}` === key);
    if (!target) {
      shows.push({ ...group, shows: [...(group.shows || [])] });
      continue;
    }
    for (const show of group.shows || []) {
      uniquePush(target.shows, show, (item) => `${item.time}|${item.room || ''}|${item.url || ''}|${item.format || ''}`);
    }
  }
  return shows;
}

function mergeMovie(base, extra) {
  const merged = { ...base };
  for (const field of ['poster', 'url', 'duration', 'director', 'year', 'language', 'cast', 'trailer', 'synopsis', 'releaseDateIT']) {
    if (!merged[field] && extra[field]) merged[field] = extra[field];
  }
  merged.tags = [...new Set([...(base.tags || []), ...(extra.tags || [])])];
  merged.genres = [...new Set([...(base.genres || []), ...(extra.genres || [])])];
  merged.venueUrls = { ...(extra.venueUrls || {}), ...(base.venueUrls || {}) };
  merged.shows = mergeShows(base, extra);
  merged.announcedDates = [...(base.announcedDates || [])];
  for (const item of extra.announcedDates || []) {
    uniquePush(merged.announcedDates, item, (entry) => `${entry.date}|${entry.venue}`);
  }
  if (!merged.external && extra.external) merged.external = extra.external;
  const dates = [base.firstSeenAt, extra.firstSeenAt].filter(Boolean).sort();
  if (dates.length) merged.firstSeenAt = dates[0];
  return merged;
}

export function normalizeSchedule(schedule) {
  const source = Array.isArray(schedule.movies) ? schedule.movies : [];
  const clusters = [];
  for (const [index, movie] of source.entries()) {
    const token = titleToken(movie.title);
    const cluster = token
      ? [...clusters].reverse().find((item) => item.tokens.some((other) => sameTitle(other, token))
        && item.entries.every((entry) => yearsCompatible(entry.movie, movie)))
      : undefined;
    if (cluster) {
      cluster.entries.push({ movie, index });
      if (!cluster.tokens.includes(token)) cluster.tokens.push(token);
    } else clusters.push({ tokens: [token], entries: [{ movie, index }] });
  }
  const movies = clusters.map((cluster) => {
    if (cluster.entries.length === 1) return cluster.entries[0].movie;
    // La scheda con più spettacoli reali resta la principale: id, titolo e URL
    // non cambiano per chi ha già condiviso o salvato il film.
    const [primary, ...duplicates] = [...cluster.entries].sort((left, right) =>
      showCount(right.movie) - showCount(left.movie)
      || Number(Boolean(right.movie.poster)) - Number(Boolean(left.movie.poster))
      || left.index - right.index);
    return duplicates.reduce((merged, entry) => mergeMovie(merged, entry.movie), primary.movie);
  });
  return { ...schedule, movies };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const file = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'data/schedule.json');
  const original = JSON.parse(await readFile(file, 'utf8'));
  const merged = normalizeSchedule(original);
  const normalized = {
    ...merged,
    movies: merged.movies.map((movie) => ({ ...movie, title: displayTitle(movie.title) })),
    ...(Array.isArray(merged.comingSoon)
      ? { comingSoon: merged.comingSoon.map((item) => ({ ...item, title: displayTitle(item.title) })) }
      : {}),
  };
  const removed = (original.movies || []).length - normalized.movies.length;
  await writeFile(file, `${JSON.stringify(normalized, null, 2)}\n`);
  const skipped = normalized.movies.filter((movie) => showCount(movie) === 0).length;
  console.log(`Programmazione normalizzata: ${(normalized.movies || []).length} film (${removed} duplicati uniti, ${skipped} solo annunci).`);
}
