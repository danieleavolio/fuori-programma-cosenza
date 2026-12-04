import { archivePoster, breadcrumb, isoDateLabel, pastFilms, venues } from '../../lib/server/data';
import { ogDefault } from '../../lib/server/og';
import { siteOrigin } from '../../lib/server/site';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  const films = pastFilms();
  const lastYear = (iso: string) => iso.slice(0, 4);
  const entries = films.map((film) => {
    const sameYear = lastYear(film.firstDate) === lastYear(film.lastDate);
    const from = isoDateLabel(film.firstDate, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
    const to = isoDateLabel(film.lastDate, { day: 'numeric', month: 'short', year: 'numeric' });
    const names = film.venues.map((id) => venues.find((item) => item.id === id)?.name).filter(Boolean);
    return {
      id: film.slug,
      title: film.title,
      poster: archivePoster(film.poster),
      href: film.gone ? '' : `/film/${film.slug}`,
      period: film.firstDate === film.lastDate ? `Solo il ${to}` : `Dal ${from} al ${to}`,
      meta: [film.year, film.duration, names.join(', ')].filter(Boolean).join(' · '),
      month: film.lastDate.slice(0, 7),
      gone: film.gone
    };
  });
  const months = new Map<string, { label: string; films: typeof entries }>();
  for (const entry of entries) {
    if (!months.has(entry.month)) {
      months.set(entry.month, { label: isoDateLabel(`${entry.month}-01`, { month: 'long', year: 'numeric' }), films: [] });
    }
    months.get(entry.month)!.films.push(entry);
  }
  return {
    title: 'Film non più in sala a Cosenza',
    canonical: `${siteOrigin}/archivio`,
    ogImage: `${siteOrigin}${ogDefault}`,
    count: entries.length,
    months: [...months.values()],
    crumb: breadcrumb([{ name: 'Home', path: '/' }, { name: 'Film passati' }], siteOrigin)
  };
};
