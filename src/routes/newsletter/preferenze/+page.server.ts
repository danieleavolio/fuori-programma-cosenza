import { fail } from '@sveltejs/kit';
import { siteOrigin } from '../../../lib/server/site';
import { venues } from '../../../lib/server/data';
import { newsletterConfig, venueIds } from '../../../lib/server/newsletter';
import { normalizePrefs, prefsFromAttributes, prefsToAttributes, verifyToken } from '../../../lib/newsletter/core.mjs';
import type { Actions, PageServerLoad } from './$types';

async function member(token: string | null) {
  const config = newsletterConfig();
  if (!config) return { config: null, email: null };
  const payload = await verifyToken(token, config.secret, 'manage');
  return { config, email: payload?.e as string | undefined ?? null };
}

export const load: PageServerLoad = async ({ url }) => {
  const base = { venues, canonical: `${siteOrigin}/newsletter/preferenze`, token: url.searchParams.get('d') || '' };
  const { config, email } = await member(url.searchParams.get('d'));
  if (!config) return { ...base, status: 'error' as const };
  if (!email) return { ...base, status: 'invalid' as const };
  try {
    const contact = await config.brevo.getContact(email);
    if (!contact || contact.emailBlacklisted) return { ...base, status: 'inactive' as const, email };
    return { ...base, status: 'ok' as const, email, prefs: prefsFromAttributes(contact.attributes, venueIds) };
  } catch {
    return { ...base, status: 'error' as const };
  }
};

export const actions: Actions = {
  save: async ({ request, url }) => {
    const { config, email } = await member(url.searchParams.get('d'));
    if (!config || !email) return fail(400, { error: 'Link non valido.' });
    const form = await request.formData();
    const checked = normalizePrefs({ venues: form.getAll('cinema'), types: form.getAll('tipo'), frequency: form.get('frequenza'), days: form.getAll('giorno') }, venueIds);
    if (checked.error) return fail(400, { error: checked.error });
    try {
      await config.brevo.updateContact(email, prefsToAttributes(checked.prefs!, venueIds));
    } catch {
      return fail(502, { error: 'Non siamo riusciti a salvare. Riprova più tardi.' });
    }
    return { saved: true };
  },
  unsubscribe: async ({ url }) => {
    const { config, email } = await member(url.searchParams.get('d'));
    if (!config || !email) return fail(400, { error: 'Link non valido.' });
    try {
      await config.brevo.blockContact(email);
    } catch {
      return fail(502, { error: 'Non siamo riusciti a completare la richiesta. Riprova più tardi.' });
    }
    return { unsubscribed: true };
  }
};
