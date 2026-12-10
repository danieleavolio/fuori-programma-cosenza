import { fail } from '@sveltejs/kit';
import { siteOrigin } from '../../../lib/server/site';
import { newsletterConfig } from '../../../lib/server/newsletter';
import { verifyToken } from '../../../lib/newsletter/core.mjs';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  const config = newsletterConfig();
  const payload = config ? await verifyToken(url.searchParams.get('d'), config.secret, 'unsubscribe') : null;
  return { canonical: `${siteOrigin}/newsletter/disiscrizione`, valid: Boolean(payload), enabled: Boolean(config) };
};

export const actions: Actions = {
  // Il GET mostra solo il pulsante: gli scanner dei client mail non devono disiscrivere nessuno.
  default: async ({ url }) => {
    const config = newsletterConfig();
    const payload = config ? await verifyToken(url.searchParams.get('d'), config.secret, 'unsubscribe') : null;
    if (!config || !payload) return fail(400, { error: 'Link non valido o scaduto.' });
    try {
      await config.brevo.blockContact(payload.e);
    } catch {
      return fail(502, { error: 'Non siamo riusciti a completare la richiesta. Riprova più tardi.' });
    }
    return { unsubscribed: true };
  }
};
