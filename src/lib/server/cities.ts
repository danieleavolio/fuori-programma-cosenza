import { breadcrumb, cinemaPath, dateISO, dateTimeISO, daysUntil, filmPath, isoDateLabel, movies, romeDateISO, venueDetails, venues } from './data';
import { ogForPage } from './og';
import { siteOrigin } from './site';

/**
 * Pagine per città (/cinema/cosenza, /cinema/rende): raccolgono le sale di una zona
 * con indirizzi, telefoni e i film del primo giorno con spettacoli. I testi usano
 * solo dati verificabili (indirizzi, servizi, orari pubblicati dalle sale).
 */
export type CityId = 'cosenza' | 'rende';

type CityDefinition = {
  id: CityId;
  name: string;
  title: string;
  description: string;
  heading: string;
  lead: string;
  venueIds: string[];
  nearbyIds: string[];
  nearbyNote: string;
  otherCity: CityId;
};

export const cities: Record<CityId, CityDefinition> = {
  cosenza: {
    id: 'cosenza', name: 'Cosenza', otherCity: 'rende',
    title: 'Cinema a Cosenza: sale, indirizzi e film in programmazione',
    description: 'Tutti i cinema di Cosenza: Citrigno e Cinema Teatro Italia in centro, più Andromeda River a Zumpano. Indirizzi, telefoni, film del giorno e orari aggiornati.',
    heading: 'Cinema a Cosenza',
    lead: 'In città il cinema si guarda in centro, al Citrigno di Via Adige e al Cinema Teatro Italia A. Tieri di Piazza Amendola. Poco fuori Cosenza, a Zumpano, c’è anche il multisala Andromeda River. Qui trovi indirizzi, telefoni e i film in programmazione, con il confronto degli orari tra le sale.',
    venueIds: ['citrigno', 'cinema-teatro-italia'],
    nearbyIds: ['andromeda-river'],
    nearbyNote: 'Nei dintorni di Cosenza'
  },
  rende: {
    id: 'rende', name: 'Rende', otherCity: 'cosenza',
    title: 'Cinema a Rende: sale, indirizzi e film in programmazione',
    description: 'I cinema di Rende: Garden in Via Torino e Unical Cinema nel campus di Arcavacata. Indirizzi, telefoni, film del giorno e orari aggiornati.',
    heading: 'Cinema a Rende',
    lead: 'A Rende ci sono il Cinema Garden di Via Torino e Unical Cinema, nel campus universitario di Arcavacata. Per scegliere la serata puoi confrontare qui i film in programmazione e gli orari, poi passare alla biglietteria ufficiale della sala.',
    venueIds: ['garden', 'unical'],
    nearbyIds: [],
    nearbyNote: ''
  }
};

/** Pagina città che raccoglie la sala (Andromeda River rientra in quella di Cosenza). */
export function cityIdFor(venueId: string): CityId | undefined {
  return (Object.values(cities).find((city) => city.venueIds.includes(venueId) || city.nearbyIds.includes(venueId)) as CityDefinition | undefined)?.id;
}

export function venueSummary(id: string, today = romeDateISO()) {
  const venue = venues.find((item) => item.id === id);
  if (!venue) return undefined;
  const info = venueDetails[id] || {};
  const dates = new Set<string>();
  const films = new Set<string>();
  for (const movie of movies) {
    for (const group of movie.shows) {
      if (group.venue !== id || !group.shows.length || dateISO(group.date) < today) continue;
      dates.add(dateISO(group.date));
      films.add(movie.id);
    }
  }
  const next = [...dates].sort()[0];
  const posters = movies.filter((movie) => movie.poster && movie.shows.some((group) => group.venue === id && group.shows.length && dateISO(group.date) === next))
    .slice(0, 6).map((movie) => ({ title: movie.title, poster: movie.poster! }));
  return {
    posters,
    id, name: venue.name, path: cinemaPath(venue), address: info.address, city: info.city || venue.location,
    phone: info.phone, phoneHref: info.phoneHref, mapsUrl: info.mapsUrl, features: info.features || [],
    filmCount: films.size, dayCount: dates.size,
    nextLabel: !next ? '' : next === today ? 'Spettacoli oggi' : `Dal ${isoDateLabel(next)}`
  };
}

/** Film del primo giorno (da oggi) con spettacoli non ancora iniziati nelle sale indicate. */
export function filmsForVenues(venueIds: string[], now = new Date()) {
  const today = romeDateISO(now);
  const byDay = new Map<string, Map<string, { title: string; href: string; poster?: string; meta: string; entries: Map<string, string[]> }>>();
  for (const movie of movies) {
    for (const group of movie.shows) {
      const iso = dateISO(group.date);
      if (iso < today || !venueIds.includes(group.venue)) continue;
      const times = group.shows
        .filter((show) => Date.parse(dateTimeISO(group.date, show.time)) >= now.getTime())
        .map((show) => show.time);
      if (!times.length) continue;
      const films = byDay.get(iso) || new Map();
      const film = films.get(movie.id) || {
        title: movie.title, href: filmPath(movie), poster: movie.poster,
        meta: [movie.year, movie.duration, (movie.genres || []).slice(0, 2).join(', ')].filter(Boolean).join(' · '),
        entries: new Map<string, string[]>()
      };
      film.entries.set(group.venue, [...(film.entries.get(group.venue) || []), ...times].sort());
      films.set(movie.id, film);
      byDay.set(iso, films);
    }
  }
  const day = [...byDay.keys()].sort()[0];
  if (!day) return { label: '', films: [] };
  const label = daysUntil(day, today) === 0 ? 'oggi' : daysUntil(day, today) === 1 ? 'domani' : isoDateLabel(day, { weekday: 'long', day: 'numeric', month: 'long' });
  const films = [...byDay.get(day)!.values()]
    .map((film) => ({
      ...film,
      entries: [...film.entries].map(([id, times]) => ({ venue: venues.find((item) => item.id === id)!, times }))
    }))
    .sort((a, b) => a.title.localeCompare(b.title, 'it'));
  return { label, films };
}

export function cityPage(id: CityId) {
  const city = cities[id];
  const today = romeDateISO();
  const summaries = (ids: string[]) => ids.map((item) => venueSummary(item, today)).filter((item) => item !== undefined);
  const canonical = `${siteOrigin}/cinema/${id}`;
  const own = summaries(city.venueIds);
  const nearby = summaries(city.nearbyIds);
  const { label, films } = filmsForVenues([...city.venueIds, ...city.nearbyIds]);
  return {
    city, canonical, ogImage: `${siteOrigin}${ogForPage(`cinema-${id}`)}`,
    venues: own, nearby, listLabel: label, films,
    other: { id: city.otherCity, name: cities[city.otherCity].name },
    schema: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${canonical}#page`, url: canonical,
      name: city.title, inLanguage: 'it-IT',
      about: { '@type': 'City', name: city.name },
      mainEntity: {
        '@type': 'ItemList', name: `Cinema a ${city.name}`,
        itemListElement: [...own, ...nearby].map((venue, index) => ({
          '@type': 'ListItem', position: index + 1,
          item: {
            '@type': 'MovieTheater', name: venue.name, url: `${siteOrigin}${venue.path}`,
            address: { '@type': 'PostalAddress', streetAddress: venue.address, addressLocality: venue.city, addressCountry: 'IT' },
            ...(venue.phone ? { telephone: venue.phone } : {})
          }
        }))
      }
    },
    crumb: breadcrumb([
      { name: 'Home', path: '/' },
      { name: 'Cinema', path: '/cinema' },
      { name: city.name }
    ], siteOrigin)
  };
}

export function cinemaHub() {
  const today = romeDateISO();
  const canonical = `${siteOrigin}/cinema`;
  const groups = (Object.keys(cities) as CityId[]).map((id) => ({
    city: cities[id],
    venues: [...cities[id].venueIds, ...cities[id].nearbyIds]
      .map((item) => venueSummary(item, today)).filter((item) => item !== undefined)
  }));
  const all = groups.flatMap((group) => group.venues);
  return {
    canonical, ogImage: `${siteOrigin}${ogForPage('cinema')}`, groups, venueCount: all.length,
    schema: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${canonical}#page`, url: canonical,
      name: 'Cinema a Cosenza, Rende e Zumpano', inLanguage: 'it-IT',
      mainEntity: {
        '@type': 'ItemList', name: 'Cinema di Cosenza, Rende e Zumpano',
        itemListElement: all.map((venue, index) => ({
          '@type': 'ListItem', position: index + 1,
          item: {
            '@type': 'MovieTheater', name: venue.name, url: `${siteOrigin}${venue.path}`,
            address: { '@type': 'PostalAddress', streetAddress: venue.address, addressLocality: venue.city, addressCountry: 'IT' },
            ...(venue.phone ? { telephone: venue.phone } : {})
          }
        }))
      }
    },
    crumb: breadcrumb([{ name: 'Home', path: '/' }, { name: 'Cinema' }], siteOrigin)
  };
}
