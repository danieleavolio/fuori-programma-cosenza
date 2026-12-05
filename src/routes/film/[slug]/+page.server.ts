import { error, redirect } from '@sveltejs/kit';
import { breadcrumb, dateISO, dateTimeISO, dateLabel, filmPath, isoDateLabel, lookupArchive, movies, romeDateISO, showUrl, venues, venueDetails } from '../../../lib/server/data';
import { ogDefault, ogForFilm } from '../../../lib/server/og';
import { siteOrigin } from '../../../lib/server/site';
import type { PageServerLoad } from './$types';

function durationMinutes(value = ''): number {
  const hours = Number(value.match(/(\d+)\s*h/i)?.[1] || 0);
  const minutes = Number(value.match(/(\d+)\s*(?:m|['’])/i)?.[1] || 0);
  return hours * 60 + minutes;
}

export const load: PageServerLoad = ({ params }) => {
  const movie = movies.find((item) => filmPath(item) === `/film/${params.slug}`);
  if (!movie) {
    // Film uscito dalle sale: la scheda resta raggiungibile (200) per chi arriva
    // da un link condiviso o dai risultati di ricerca; dopo sei mesi 410.
    const archived = lookupArchive(params.slug);
    if (archived.kind === 'redirect') redirect(301, archived.path);
    if (archived.kind === 'gone') error(410, 'Film non più in programmazione');
    if (archived.kind === 'missing') error(404, 'Film non trovato');
    const { film } = archived;
    const canonical = `${siteOrigin}/film/${params.slug}`;
    const today = romeDateISO();
    const ended = Boolean(film.lastDate && film.lastDate < today);
    return {
      ended: {
        film, ended,
        period: ended && film.firstDate
          ? film.firstDate === film.lastDate
            ? `Proiettato il ${isoDateLabel(film.firstDate, { day: 'numeric', month: 'long', year: 'numeric' })}`
            : `In sala dal ${isoDateLabel(film.firstDate)} al ${isoDateLabel(film.lastDate, { day: 'numeric', month: 'long', year: 'numeric' })}`
          : '',
        venues: film.venues.map((id) => venues.find((item) => item.id === id)).filter((item) => item !== undefined)
      },
      canonical,
      crumb: breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Oggi al cinema', path: '/programmazione/oggi' },
        { name: film.title }
      ], siteOrigin),
      ogImage: `${siteOrigin}${ogDefault}`
    };
  }

  const screenings = movie.shows.flatMap((group) => {
    const venue = venues.find((item) => item.id === group.venue);
    if (!venue) return [];
    return group.shows.map((show) => {
      const ticketUrl = showUrl(movie, venue.id, show);
      const start = dateTimeISO(group.date, show.time);
      const startDate = new Date(start);
      const endDate = new Date(startDate.getTime() + (durationMinutes(movie.duration) || 110) * 60_000);
      const googleDates = (value: Date) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
      const googleDetails = [`Film: ${movie.title}`, `Cinema: ${venue.name}`, show.room || '', ticketUrl].filter(Boolean).join('\n');
      const googleCalendar = `https://calendar.google.com/calendar/render?${new URLSearchParams({
        action: 'TEMPLATE', text: `${movie.title} — ${venue.name}`,
        dates: `${googleDates(startDate)}/${googleDates(endDate)}`, details: googleDetails,
        location: [venue.name, venueDetails[venue.id]?.address, venueDetails[venue.id]?.city].filter(Boolean).join(', ')
      })}`;
      const ics = `/evento.ics?${new URLSearchParams({
        title: movie.title, venue: venue.name, date: dateISO(group.date), time: show.time,
        room: show.room || '', url: ticketUrl, minutes: String(durationMinutes(movie.duration) || 110)
      })}`;
      return {
      date: group.date, dateISO: dateISO(group.date), label: dateLabel(group.date),
      startDate: start, ...show, venue, info: venueDetails[venue.id],
      url: ticketUrl, googleCalendar, ics
    };
    });
  }).sort((a, b) => `${a.dateISO} ${a.time}`.localeCompare(`${b.dateISO} ${b.time}`));

  const canonical = `${siteOrigin}${filmPath(movie)}`;
  // Altri film con spettacoli futuri nelle stesse sale (a pari merito, stesso genere): link interni utili a chi sceglie.
  const myVenues = new Set(movie.shows.map((group) => group.venue));
  const myGenres = new Set(movie.genres || []);
  const today = romeDateISO();
  const related = movies
    .filter((other) => other.id !== movie.id && other.shows.some((group) => group.shows.length && dateISO(group.date) >= today))
    .map((other) => ({
      title: other.title, href: filmPath(other), poster: other.poster,
      score: other.shows.filter((group) => myVenues.has(group.venue)).length + 3 * (other.genres || []).filter((genre) => myGenres.has(genre)).length
    }))
    .filter((item) => item.score > 0)
    .sort((x, y) => y.score - x.score || x.title.localeCompare(y.title, 'it'))
    .slice(0, 6)
    .map(({ title, href }) => ({ title, href }));
  return {
    ended: null, related,
    movie, screenings, canonical,
    crumb: breadcrumb([
      { name: 'Home', path: '/' },
      { name: 'Oggi al cinema', path: '/programmazione/oggi' },
      { name: movie.title }
    ], siteOrigin),
    ogImage: `${siteOrigin}${ogForFilm(params.slug)}`,
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Movie',
      '@id': `${canonical}#movie`,
      url: canonical,
      name: movie.title,
      ...(movie.year ? { dateCreated: movie.year } : {}),
      ...(movie.director ? { director: { '@type': 'Person', name: movie.director } } : {}),
      ...(movie.cast ? { actor: movie.cast.split(',').filter((name) => !/\.\.\.|…/.test(name)).map((name) => ({ '@type': 'Person', name: name.trim() })) } : {}),
      ...(movie.genres?.length ? { genre: movie.genres } : {}),
      ...(movie.synopsis ? { description: movie.synopsis } : {}),
      ...(movie.poster ? { image: new URL(movie.poster, siteOrigin).href } : {}),
      inLanguage: 'it-IT',
      subjectOf: screenings.map((item) => ({
        '@type': 'ScreeningEvent', name: `${movie.title} — ${item.venue.name}`,
        startDate: item.startDate,
        workPresented: { '@id': `${canonical}#movie` },
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'MovieTheater', name: item.venue.name, url: `${siteOrigin}/cinema/${item.venue.id}`, address: { '@type': 'PostalAddress', streetAddress: item.info?.address, addressLocality: item.info?.city || item.venue.location, addressCountry: 'IT' } },
        url: item.url
      }))
    }
  };
};
