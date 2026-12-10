import { breadcrumb, comingSoon, daysUntil, filmPath, isoDateLabel, movies, romeDateISO, venues } from '../../lib/server/data';
import { ogForPage } from '../../lib/server/og';
import { siteOrigin } from '../../lib/server/site';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  const today = romeDateISO();
  const upcoming = movies
    .filter((movie) => movie.releaseDateIT && movie.releaseDateIT >= today)
    .sort((a, b) => (a.releaseDateIT || '').localeCompare(b.releaseDateIT || ''))
    .map((movie) => {
      const releaseDate = movie.releaseDateIT as string;
      const days = daysUntil(releaseDate, today);
      return {
        movie,
        href: filmPath(movie),
        releaseDate,
        releaseLabel: days === 0 ? 'Oggi al cinema'
          : days === 1 ? 'Domani al cinema'
            : days === 2 ? 'Dopodomani al cinema'
              : `Dal ${isoDateLabel(releaseDate)}`,
        hasShows: movie.shows.some((group) => group.shows.length > 0)
      };
    });

  // Una scheda per film: le sale che lo annunciano e le versioni originali stanno insieme.
  const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('it').replace(/[^a-z0-9]+/g, ' ').trim();
  const originalVersion = /[\s\-–(]*\bv\.\s?o\.\)?\s*$/i;
  const films = new Map<string, typeof comingSoon>();
  for (const item of comingSoon) {
    const key = normalize(item.title.replace(originalVersion, ''));
    films.set(key, [...(films.get(key) || []), item]);
  }

  const announcements = [...films].map(([key, items]) => {
    const plain = items.filter((item) => !originalVersion.test(item.title));
    const main = plain[0] || items[0];
    const date = (plain.length ? plain : items).map((item) => item.localDate).filter(Boolean).sort()[0];
    const match = movies.find((movie) => normalize(movie.title) === key);
    return {
      id: key,
      title: main.title.replace(originalVersion, ''),
      poster: main.poster,
      url: main.url,
      href: match ? filmPath(match) : undefined,
      date,
      dateLabel: date ? isoDateLabel(date) : undefined,
      venues: venues.filter((venue) => items.some((item) => item.venue === venue.id)).map((venue) => venue.name),
      originalToo: plain.length > 0 && plain.length < items.length,
      originalOnly: !plain.length
    };
  }).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

  const sources = [...new Map(comingSoon.map((item) => [item.source, item.sourceName])).entries()]
    .map(([url, name]) => ({ url, name }));

  const title = 'Prossimamente al cinema a Cosenza e Rende';
  const canonical = `${siteOrigin}/prossimamente`;
  const crumb = breadcrumb([{ name: 'Home', path: '/' }, { name: 'Prossimamente' }], siteOrigin);
  return {
    title,
    canonical,
    ogImage: `${siteOrigin}${ogForPage('prossimamente')}`,
    upcoming,
    announcements,
    sources,
    crumb,
    schema: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: title,
      itemListElement: upcoming.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Movie',
          name: entry.movie.title,
           url: `${siteOrigin}${entry.href}`,
           releasedEvent: { '@type': 'PublicationEvent', startDate: entry.releaseDate, location: { '@type': 'Country', name: 'Italia' } },
           ...(entry.movie.poster ? { image: new URL(entry.movie.poster, siteOrigin).href } : {}),
          ...(entry.movie.genres?.length ? { genre: entry.movie.genres } : {}),
          ...(entry.movie.synopsis ? { description: entry.movie.synopsis } : {})
        }
      }))
    }
  };
};
