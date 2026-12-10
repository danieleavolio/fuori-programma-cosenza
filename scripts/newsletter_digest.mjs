// Costruisce la mail di un iscritto a partire da eventi e programmazione (logica pura).
import { titleToken } from './normalize_schedule.mjs';
import { isDue, selectEvents, romeISODate } from '../src/lib/newsletter/core.mjs';
import { renderDigest } from '../src/lib/newsletter/mail.mjs';

const longDate = (iso) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

// Una scheda per film, con una riga per ogni cinema (nell'ordine dei cinema).
function byFilm(items, venues) {
  const films = new Map();
  for (const venue of venues) {
    for (const item of items.filter((entry) => entry.venue === venue.id)) {
      const key = titleToken(item.title);
      const film = films.get(key) || { title: item.title, url: item.url, poster: item.poster, meta: item.meta, rows: [] };
      film.rows.push({ venue: venue.name, detail: item.detail });
      films.set(key, film);
    }
  }
  return [...films.values()];
}

/**
 * subscriber: { prefs, lastSent: Date }
 * Restituisce null se non c'è nulla da inviare adesso.
 */
export function buildDigest({ subscriber, state, venues, origin, now = new Date(), manageUrl, unsubscribeUrl }) {
  const { prefs, lastSent } = subscriber;
  const today = romeISODate(now);
  const sections = [];

  const events = (isDue(prefs, lastSent, now) ? selectEvents(state.events, prefs, lastSent) : [])
    // Annunci già arrivati da un altro cinema dell'iscritto, e ultimi giorni ormai passati.
    .filter((event) => !event.earlier?.some((venue) => prefs.venues.includes(venue)))
    .filter((event) => event.type !== 'last' || event.detail.date >= today);

  const nowEvents = events.filter((event) => event.type === 'now');
  if (nowEvents.length) {
    sections.push({
      kicker: 'Appena arrivati',
      title: 'Da oggi in programmazione',
      items: byFilm(nowEvents.map((event) => ({
        venue: event.venue, title: event.title, url: event.url, poster: event.poster,
        meta: [(event.detail?.genres || []).slice(0, 3).join(', '), event.detail?.duration].filter(Boolean).join(' · '),
        detail: event.detail?.from && event.detail.from > today ? `dal ${longDate(event.detail.from)}` : 'da oggi'
      })), venues)
    });
  }

  const soonEvents = events.filter((event) => event.type === 'soon');
  if (soonEvents.length) {
    sections.push({
      kicker: 'Segnateli',
      title: 'Prossimamente al cinema',
      items: byFilm(soonEvents.map((event) => ({
        venue: event.venue, title: event.title, url: event.url, poster: event.poster,
        meta: event.detail?.releaseDateIT ? `Uscita in Italia: ${longDate(event.detail.releaseDateIT)}` : '',
        detail: event.detail?.localDate ? `data indicata: ${longDate(event.detail.localDate)}` : 'annunciato dal cinema'
      })), venues)
    });
  }

  const lastEvents = events.filter((event) => event.type === 'last').sort((a, b) => a.detail.date.localeCompare(b.detail.date));
  if (lastEvents.length) {
    sections.push({
      kicker: 'Prima che sia tardi',
      title: 'Ultimo giorno in sala',
      compact: true,
      items: byFilm(lastEvents.map((event) => ({
        venue: event.venue, title: event.title, url: event.url, poster: event.poster,
        detail: event.detail.date === today ? 'oggi' : `il ${longDate(event.detail.date)}`
      })), venues)
    });
  }

  if (!sections.length) return null;

  const films = [...new Set(events.map((event) => event.title))];
  const SUBJECTS = { now: 'Da oggi al cinema', soon: 'Prossimamente', last: 'Ultimo giorno al cinema' };
  const kinds = new Set(events.map((event) => event.type));
  const subject = films.length === 1 && kinds.size === 1
    ? `${SUBJECTS[events[0].type]}: ${films[0]}`
    : `${films.length} novità nei tuoi cinema`;

  return {
    mail: renderDigest({ sections, origin, manageUrl, unsubscribeUrl, subject, preheader: films.slice(0, 4).join(', ') }),
    eventCount: events.length
  };
}
