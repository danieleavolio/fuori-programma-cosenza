import { createBrevo } from '../newsletter/brevo.mjs';
import { venues } from './data';

export const venueIds = venues.map((venue) => venue.id);

/** Configurazione della newsletter; null se manca qualcosa (es. preview senza chiavi). */
export function newsletterConfig() {
  const env = process.env;
  const { BREVO_API_KEY, BREVO_LIST_ID, NEWSLETTER_SECRET, NEWSLETTER_FROM_EMAIL, NEWSLETTER_FROM_NAME } = env;
  if (!BREVO_API_KEY || !BREVO_LIST_ID || !NEWSLETTER_SECRET || NEWSLETTER_SECRET.length < 16 || !NEWSLETTER_FROM_EMAIL) return null;
  return {
    secret: NEWSLETTER_SECRET,
    from: { name: NEWSLETTER_FROM_NAME || 'Fuori programma', email: NEWSLETTER_FROM_EMAIL },
    brevo: createBrevo({ apiKey: BREVO_API_KEY, listId: BREVO_LIST_ID }),
    turnstile: { siteKey: env.TURNSTILE_SITEKEY || '', secret: env.TURNSTILE_SECRET || '' }
  };
}

// Limiti per istanza: freno semplice contro chi usa il modulo per inondare una casella.
const hits = new Map<string, number[]>();
export function tooMany(key: string, max: number, windowMs: number, now = Date.now()) {
  const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((time) => now - time < windowMs)) hits.delete(k);
  return recent.length > max;
}

export async function turnstileOk(secret: string, token: string, ip: string) {
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000)
    });
    return Boolean((await response.json()).success);
  } catch {
    return false;
  }
}
