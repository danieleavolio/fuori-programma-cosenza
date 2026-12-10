// Costruisce la mail di un iscritto a partire da eventi e programmazione (logica pura).
import { filmSlug } from './update_archive.mjs';
import { isDue, selectEvents, weekendProgram, romeISODate } from '../src/lib/newsletter/core.mjs';
import { renderDigest } from '../src/lib/newsletter/mail.mjs';

const dayLabel = (iso) => new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
/** Giorni consecutivi con gli stessi orari in un solo tratto: "ven 11–dom 13: 17:00". */
export function compactDays(days) {
  const runs = [];
  for (const day of days) {
    const times = day.times.join(', ');
    const last = runs.at(-1);
    const gap = last && (Date.parse(`${day.date}T12:00:00Z`) - Date.parse(`${last.to}T12:00:00Z`)) / 86_400_000;
    if (last && last.times === times && gap === 1) last.to = day.date;
    else runs.push({ from: day.date, to: day.date, times });
  }
  return runs.map((run) => `${run.from === run.to ? dayLabel(run.from) : `${dayLabel(run.from)}–${dayLabel(run.to)}`}: ${run.times}`).join(' · ');
}

const longDate = (iso) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

// Una scheda per film, con una riga per ogni cinema (nell'ordine dei cinema).
function byFilm(items, venues) {
  const films = new Map();
  for (const venue of venues) {
    for (const item of items.filter((entry) => entry.venue === venue.id)) {
      const film = films.get(item.url) || { title: item.title, url: item.url, poster: item.poster, meta: item.meta, rows: [] };
      film.rows.push({ venue: venue.name, detail: item.detail });
      films.set(item.url, film);
    }
  }
  return [...films.values()];
}

/**
 * subscriber: { prefs, lastSent: Date, lastWeekend: Date }
 * Restituisce null se non c'è nulla da inviare adesso.
 */
export function buildDigest({ subscriber, state, schedule, venues, origin, now = new Date(), manageUrl, unsubscribeUrl }) {
  const { prefs, lastSent, lastWeekend } = subscriber;
  const today = romeISODate(now);
  const sections = [];

  const events = isDue(prefs.frequency, lastSent, now) ? selectEvents(state.events, prefs, lastSent) : [];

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

  let weekend = false;
  if (prefs.types.includes('weekend') && isDue('weekend', lastWeekend, now)) {
    const program = weekendProgram(schedule.movies || [], prefs.venues, now);
    const items = Object.entries(program).flatMap(([venue, list]) => list.map(({ movie, days }) => ({
      venue, title: movie.title, poster: movie.poster,
      url: `${origin}/film/${filmSlug(movie)}`,
      detail: compactDays(days)
    })));
    if (items.length) {
      weekend = true;
      sections.push({
        kicker: 'Da venerdì a domenica',
        title: 'Il weekend al cinema',
        compact: true,
        items: byFilm(items, venues).sort((a, b) => a.title.localeCompare(b.title, 'it'))
      });
    }
  }

  if (!sections.length) return null;

  const count = events.length;
  const only = events.length === 1 && !weekend ? events[0] : null;
  const subject = only
    ? (only.type === 'now' ? `Da oggi al cinema: ${only.title}` : `Prossimamente: ${only.title}`)
    : count
      ? `${count} novità nei tuoi cinema${weekend ? ' e il weekend' : ''}`
      : 'Il weekend al cinema a Cosenza e Rende';
  const preheader = [...new Set(events.map((event) => event.title))].slice(0, 4).join(', ') || 'Cosa c’è in programma da venerdì a domenica.';

  return {
    mail: renderDigest({ sections, origin, manageUrl, unsubscribeUrl, subject, preheader }),
    weekend,
    eventCount: count
  };
}
