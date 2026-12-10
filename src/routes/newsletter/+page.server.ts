import { fail } from '@sveltejs/kit';
import { ogForPage } from '../../lib/server/og';
import { siteOrigin } from '../../lib/server/site';
import { movies, venues } from '../../lib/server/data';
import { newsletterConfig, tooMany, turnstileOk, venueIds } from '../../lib/server/newsletter';
import { FREQUENCY_LABELS, TYPE_LABELS, cleanEmail, normalizePrefs, signToken } from '../../lib/newsletter/core.mjs';
import { renderConfirmEmail } from '../../lib/newsletter/mail.mjs';
import type { Actions, PageServerLoad } from './$types';

// I film con più spettacoli, per le locandine della pagina e l'esempio di mail.
function highlights() {
  const count = (movie: (typeof movies)[number]) => movie.shows.reduce((total, group) => total + group.shows.length, 0);
  return movies.filter((movie) => movie.poster && count(movie))
    .sort((a, b) => count(b) - count(a)).slice(0, 5)
    .map((movie) => ({
      title: movie.title,
      poster: movie.poster!,
      venue: venues.find((venue) => venue.id === movie.shows[0].venue)?.name ?? ''
    }));
}

export const load: PageServerLoad = () => {
  const config = newsletterConfig();
  return {
    venues,
    highlights: highlights(),
    enabled: Boolean(config),
    turnstileSiteKey: config?.turnstile.siteKey || '',
    canonical: `${siteOrigin}/newsletter`,
    ogImage: `${siteOrigin}${ogForPage('home')}`
  };
};

export const actions: Actions = {
  default: async ({ request, getClientAddress }) => {
    const config = newsletterConfig();
    if (!config) return fail(503, { error: 'Le iscrizioni non sono ancora attive. Riprova fra qualche giorno.' });

    const form = await request.formData();
    // Campo trappola: i bot lo compilano, le persone non lo vedono.
    if (String(form.get('sito') || '').trim()) return { sent: true, email: '' };

    const email = cleanEmail(form.get('email'));
    if (!email) return fail(400, { error: 'Controlla l’indirizzo email.' });
    const checked = normalizePrefs({
      venues: form.getAll('cinema'), types: form.getAll('tipo'), frequency: form.get('frequenza')
    }, venueIds);
    if (checked.error) return fail(400, { error: checked.error, email });
    const prefs = checked.prefs!;

    const ip = getClientAddress();
    if (tooMany(`ip:${ip}`, 6, 10 * 60_000) || tooMany(`mail:${email}`, 2, 10 * 60_000)) {
      return fail(429, { error: 'Troppi tentativi. Riprova fra qualche minuto.', email });
    }
    if (config.turnstile.secret && !(await turnstileOk(config.turnstile.secret, String(form.get('cf-turnstile-response') || ''), ip))) {
      return fail(400, { error: 'Verifica anti-spam non riuscita. Ricarica la pagina e riprova.', email });
    }

    // Le preferenze viaggiano nel link firmato: finché non conferma, nessun dato viene salvato.
    const token = await signToken({ p: 'confirm', e: email, pr: prefs, x: Date.now() + 3 * 86_400_000 }, config.secret);
    const mail = renderConfirmEmail({
      confirmUrl: `${siteOrigin}/newsletter/conferma?d=${token}`,
      origin: siteOrigin,
      venueNames: venues.filter((venue) => prefs.venues.includes(venue.id)).map((venue) => venue.name),
      typeLabels: prefs.types.map((type: string) => TYPE_LABELS[type as keyof typeof TYPE_LABELS]),
      frequencyLabel: FREQUENCY_LABELS[prefs.frequency as keyof typeof FREQUENCY_LABELS]
    });
    try {
      await config.brevo.sendEmail({ from: config.from, to: email, ...mail, tags: ['conferma'] });
    } catch (error) {
      console.error('newsletter: invio conferma fallito', error instanceof Error ? error.message : error);
      return fail(502, { error: 'Non siamo riusciti a inviare la mail di conferma. Riprova più tardi.', email });
    }
    return { sent: true, email };
  }
};
