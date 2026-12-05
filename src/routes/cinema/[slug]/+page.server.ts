import { error } from '@sveltejs/kit';
import { breadcrumb, cinemaPath, dateISO, dateLabel, dateTimeISO, filmPath, movies, romeDateISO, showUrl, venues, venueDetails } from '../../../lib/server/data';
import { cities, cityIdFor } from '../../../lib/server/cities';
import { ogForPage } from '../../../lib/server/og';
import { siteOrigin } from '../../../lib/server/site';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
  const venue = venues.find((item) => item.id === params.slug);
  if (!venue) error(404, 'Cinema non trovato');
  const info = venueDetails[venue.id] || {};
  const now = new Date();
  const today = romeDateISO(now);
  const screenings = movies.flatMap((movie) => movie.shows.filter((group) => group.venue === venue.id && dateISO(group.date) >= today)
    .flatMap((group) => group.shows.map((show) => ({
      movie, show, venue, dateISO: dateISO(group.date), dateLabel: dateLabel(group.date),
      hasStarted: Date.parse(dateTimeISO(group.date, show.time)) < now.getTime(),
      filmPath: filmPath(movie), url: showUrl(movie, venue.id, show)
    })))).sort((a, b) => `${a.dateISO} ${a.show.time}`.localeCompare(`${b.dateISO} ${b.show.time}`));
  const canonical = `${siteOrigin}${cinemaPath(venue)}`;
  const ogImage = `${siteOrigin}${ogForPage(venue.id)}`;
  const schema = {
    '@context': 'https://schema.org', '@type': 'MovieTheater', '@id': `${canonical}#cinema`, name: venue.name,
    url: canonical, image: ogImage, address: { '@type': 'PostalAddress', streetAddress: info.address, addressLocality: info.city || venue.location, addressCountry: 'IT' },
    ...(info.phone ? { telephone: info.phone } : {}),
    sameAs: [venue.source, info.mapsUrl].filter(Boolean)
  };
  // Film distinti, nell'ordine del primo spettacolo, per il testo introduttivo e i link alle schede.
  const films = [...new Map(screenings.map((item) => [item.movie.id, { title: item.movie.title, href: item.filmPath }])).values()];
  const cityGuide = cityIdFor(venue.id);
  return { venue, info, screenings, films, today, canonical, ogImage, schema,
    dayCount: new Set(screenings.map((item) => item.dateISO)).size,
    cityGuide: cityGuide ? { id: cityGuide, name: cities[cityGuide].name } : undefined,
    others: venues.filter((item) => item.id !== venue.id).map((item) => ({
      id: item.id, name: item.name, path: cinemaPath(item), city: (venueDetails[item.id]?.city || item.location).replace(/\s*\([A-Z]{2}\)$/, '')
    })),
    crumb: breadcrumb([
      { name: 'Home', path: '/' },
      { name: 'Cinema', path: '/cinema' },
      ...(cityGuide ? [{ name: cities[cityGuide].name, path: `/cinema/${cityGuide}` }] : []),
      { name: venue.name }
    ], siteOrigin)
  };
};
