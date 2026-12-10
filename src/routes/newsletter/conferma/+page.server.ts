import { siteOrigin } from '../../../lib/server/site';
import { newsletterConfig, venueIds } from '../../../lib/server/newsletter';
import { normalizePrefs, prefsToAttributes, verifyToken } from '../../../lib/newsletter/core.mjs';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  const config = newsletterConfig();
  const base = { canonical: `${siteOrigin}/newsletter/conferma` };
  if (!config) return { ...base, status: 'error' as const };
  const payload = await verifyToken(url.searchParams.get('d'), config.secret, 'confirm');
  const checked = payload ? normalizePrefs(payload.pr, venueIds) : null;
  if (!payload || !checked?.prefs) return { ...base, status: 'invalid' as const };

  try {
    const now = new Date().toISOString();
    const existing = await config.brevo.getContact(payload.e);
    const active = existing && !existing.emailBlacklisted && existing.attributes?.FP_CONSENT_AT;
    // Chi è già iscritto aggiorna solo le preferenze; un nuovo iscritto parte da adesso, senza arretrati.
    const attributes = active
      ? prefsToAttributes(checked.prefs, venueIds)
      : { ...prefsToAttributes(checked.prefs, venueIds), FP_CONSENT_AT: now, FP_LAST_SENT: now, FP_LAST_WEEKEND: now };
    await config.brevo.upsertContact(payload.e, attributes, { unblock: Boolean(existing?.emailBlacklisted) });
    return { ...base, status: 'ok' as const };
  } catch (error) {
    console.error('newsletter: conferma fallita', error instanceof Error ? error.message : error);
    return { ...base, status: 'error' as const };
  }
};
