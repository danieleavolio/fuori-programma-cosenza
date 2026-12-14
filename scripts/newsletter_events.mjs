// Rilevamento delle novità per la newsletter (logica pura, testabile senza rete).
//
// Stato in data/newsletter-state.json (committato dal bot, nessun dato personale):
//   seen:    chiave → data di ultima conferma (evita di ripetere lo stesso annuncio)
//   pending: eventi "now" in attesa che la scheda film sia online
//   events:  eventi pronti da inviare (con `at`), il cursore degli iscritti è FP_LAST_SENT
import { titleToken } from './normalize_schedule.mjs';
import { filmSlug } from './update_archive.mjs';
import { isoFromItalian, lastShowDays, romeISODate } from '../src/lib/newsletter/core.mjs';

export const SEEN_REFRESH_DAYS = 7;
export const SEEN_EXPIRE_DAYS = 90;
export const EVENT_KEEP_DAYS = 21;
export const PENDING_MAX_DAYS = 3;

const DAY = 86_400_000;
const days = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;

export function emptyState() {
  return { version: 1, seeded: false, seen: {}, pending: [], events: [] };
}

/**
 * Confronta la programmazione con lo stato e produce nuovi eventi in attesa.
 * - Prima esecuzione (stato non seminato): registra tutto senza creare eventi.
 * - "now": il cinema ha, per la prima volta, spettacoli da oggi in poi per quel film.
 * - "soon": un annuncio nuovo nella sezione Prossimamente del cinema.
 * - "last": oggi è l'ultimo giorno del film (stessa regola della card sul sito).
 * - Un annuncio già visto da un altro cinema porta in `earlier` quei cinema,
 *   così chi li segue non lo riceve due volte.
 * - Un film che passa da annunciato a in programmazione nello stesso giro
 *   genera solo "now".
 */
export function detect(schedule, previous, { now = new Date(), origin }) {
  const state = structuredClone(previous || emptyState());
  const seeding = !state.seeded;
  const nowIso = now.toISOString();
  const today = romeISODate(now);
  const found = [];

  for (const movie of schedule.movies || []) {
    const token = titleToken(movie.title);
    if (!token) continue;
    const venues = new Set();
    for (const group of movie.shows || []) {
      if (isoFromItalian(group.date) >= today && (group.shows || []).length) venues.add(group.venue);
    }
    for (const venue of venues) {
      const dates = (movie.shows || [])
        .filter((group) => group.venue === venue && isoFromItalian(group.date) >= today && (group.shows || []).length)
        .map((group) => isoFromItalian(group.date)).sort();
      found.push({
        key: `now|${venue}|${token}`,
        event: {
          type: 'now', venue, title: movie.title, poster: movie.poster,
          url: `${origin}/film/${filmSlug(movie)}`,
          detail: { from: dates[0], days: dates.length, genres: movie.genres || [], duration: movie.duration || '' }
        }
      });
    }
  }

  const releaseByToken = new Map((schedule.movies || []).filter((movie) => movie.releaseDateIT).map((movie) => [titleToken(movie.title), movie.releaseDateIT]));
  for (const item of schedule.comingSoon || []) {
    const token = titleToken(item.title);
    if (!token || !item.venue) continue;
    found.push({
      key: `soon|${item.venue}|${token}`,
      event: {
        type: 'soon', venue: item.venue, title: item.title, poster: item.poster,
        url: `${origin}/prossimamente`,
        detail: { localDate: item.localDate || '', releaseDateIT: releaseByToken.get(token) || '' }
      }
    });
  }

  const lastDates = new Map();
  for (const { movie, date, venues } of lastShowDays(schedule.movies || [], today)) {
    const token = titleToken(movie.title);
    if (!token) continue;
    lastDates.set(token, date);
    // L'avviso nasce solo il giorno stesso: la mail elenca chi se ne va oggi.
    if (date !== today) continue;
    for (const venue of venues) {
      found.push({
        key: `last|${venue}|${token}|${date}`,
        event: { type: 'last', venue, title: movie.title, poster: movie.poster, url: `${origin}/film/${filmSlug(movie)}`, detail: { date } }
      });
    }
  }
  // Date aggiunte dopo l'avviso: quell'«ultimo giorno» non è più vero.
  const stillTrue = (event) => event.type !== 'last' || lastDates.get(titleToken(event.title)) === event.detail.date;
  state.events = state.events.filter(stillTrue);

  const known = new Map();
  for (const key of Object.keys(state.seen)) {
    const [kind, venue, token] = key.split('|');
    if (kind === 'last') continue;
    if (!known.has(token)) known.set(token, new Set());
    known.get(token).add(venue);
  }

  const nowKeys = new Set(found.filter((entry) => entry.event.type === 'now').map((entry) => entry.key.slice(4)));
  const queuedKeys = new Set(state.pending.map((event) => event.key));
  const created = [];

  for (const { key, event } of found) {
    const last = state.seen[key];
    if (last) {
      if (days(last, nowIso) >= SEEN_REFRESH_DAYS) state.seen[key] = nowIso;
      continue;
    }
    state.seen[key] = nowIso;
    if (seeding) continue;
    // Già in programmazione: l'annuncio non serve più.
    if (event.type === 'soon' && nowKeys.has(key.slice(5))) continue;
    if (queuedKeys.has(key)) continue;
    const earlier = event.type === 'soon' ? [...(known.get(key.split('|')[2]) || [])] : [];
    created.push({ ...event, ...(earlier.length ? { earlier } : {}), key, since: nowIso });
  }

  for (const key of Object.keys(state.seen)) {
    if (days(state.seen[key], nowIso) > SEEN_EXPIRE_DAYS) delete state.seen[key];
  }
  state.events = state.events.filter((event) => days(event.at, nowIso) <= EVENT_KEEP_DAYS);
  state.pending.push(...created);
  state.seeded = true;
  return { state, created, seeded: seeding };
}

/**
 * Sposta in `events` quelli pronti. `isReady(event)` è asincrona (la scheda risponde 200).
 * Gli eventi in attesa da troppo tempo partono comunque, con il link alla home.
 */
export async function promote(previous, { now = new Date(), isReady, origin }) {
  const state = structuredClone(previous);
  const nowIso = now.toISOString();
  const waiting = [];
  const promoted = [];
  for (const event of state.pending) {
    const ready = event.type !== 'now' || await isReady(event);
    if (ready) promoted.push({ ...event, at: nowIso });
    else if (days(event.since, nowIso) > PENDING_MAX_DAYS) promoted.push({ ...event, url: origin, at: nowIso });
    else waiting.push(event);
  }
  state.pending = waiting;
  state.events.push(...promoted);
  return { state, promoted, waiting };
}
