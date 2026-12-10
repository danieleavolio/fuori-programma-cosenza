// Logica pura della newsletter: preferenze, token firmati, orari di invio.
// Niente accesso a rete, file o variabili d'ambiente: la usano sia le route
// SvelteKit (iscrizione, conferma, preferenze) sia gli script del bot.

export const TYPES = ['now', 'soon', 'last'];
export const TYPE_LABELS = {
  now: 'Nuovi film in programmazione',
  soon: 'Nuovi annunci in Prossimamente',
  last: 'Ultimo giorno: i film che stanno per lasciare le sale'
};
export const FREQUENCIES = ['instant', 'days'];
export const FREQUENCY_LABELS = {
  instant: 'Appena escono (a ogni aggiornamento, circa ogni 4 ore)',
  days: 'Nei giorni che scegli'
};
/** Giorni in ordine italiano; `id` è quello di Date.getUTCDay() (0 = domenica). */
export const WEEKDAYS = [
  { id: 1, short: 'Lun', name: 'lunedì' }, { id: 2, short: 'Mar', name: 'martedì' }, { id: 3, short: 'Mer', name: 'mercoledì' },
  { id: 4, short: 'Gio', name: 'giovedì' }, { id: 5, short: 'Ven', name: 'venerdì' }, { id: 6, short: 'Sab', name: 'sabato' },
  { id: 0, short: 'Dom', name: 'domenica' }
];
export const DEFAULT_PREFS = { types: [...TYPES], frequency: 'days', days: [4] };

const cleanDays = (value) => {
  const wanted = [].concat(value ?? []).filter((day) => day !== '').map(Number);
  return WEEKDAYS.map((day) => day.id).filter((id) => wanted.includes(id));
};

/** 'daily' e 'weekly' sono le vecchie frequenze: tutti i giorni e il giovedì. */
function readFrequency(value, days) {
  if (value === 'instant') return { frequency: 'instant', days: [] };
  if (value === 'daily') return { frequency: 'days', days: WEEKDAYS.map((day) => day.id) };
  if (value === 'weekly') return { frequency: 'days', days: [4] };
  return value === 'days' ? { frequency: 'days', days: cleanDays(days) } : null;
}

export function frequencyLabel(prefs) {
  if (prefs.frequency !== 'days') return FREQUENCY_LABELS.instant;
  if (prefs.days.length === WEEKDAYS.length) return 'Tutti i giorni';
  return `Il ${WEEKDAYS.filter((day) => prefs.days.includes(day.id)).map((day) => day.name).join(', ')}`;
}

const EMAIL = /^[^\s@<>"',;:()[\]\\]{1,64}@[^\s@<>"',;:()[\]\\]{1,255}\.[A-Za-z]{2,}$/;

/** Email in forma canonica o null se non plausibile. */
export function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

/**
 * Valida le preferenze ricevute da un form. `venueIds` sono i cinema esistenti.
 * Restituisce { prefs } oppure { error } con un messaggio da mostrare.
 */
export function normalizePrefs(raw, venueIds) {
  const venues = [...new Set([].concat(raw?.venues ?? []).map(String))].filter((id) => venueIds.includes(id));
  if (!venues.length) return { error: 'Scegli almeno un cinema.' };
  const types = TYPES.filter((type) => [].concat(raw?.types ?? []).includes(type));
  if (!types.length) return { error: 'Scegli almeno un tipo di avviso.' };
  const when = readFrequency(String(raw?.frequency || ''), raw?.days);
  if (!when) return { error: 'Scegli quando ricevere la mail.' };
  if (when.frequency === 'days' && !when.days.length) return { error: 'Scegli almeno un giorno.' };
  return { prefs: { venues: venues.sort(), types, ...when } };
}

/** "all" segue anche i cinema aggiunti in futuro; altrimenti un elenco di id. */
export function venuesToAttr(venues, venueIds) {
  return venueIds.every((id) => venues.includes(id)) ? 'all' : venues.join(',');
}

export function venuesFromAttr(value, venueIds) {
  const text = String(value || '').trim();
  if (!text || text === 'all') return [...venueIds];
  return text.split(',').map((id) => id.trim()).filter((id) => venueIds.includes(id));
}

/** Preferenze di un contatto Brevo (attributi FP_*), con valori sicuri di ripiego. */
export function prefsFromAttributes(attributes, venueIds) {
  const types = String(attributes?.FP_TYPES ?? '').split(',').map((type) => type.trim()).filter((type) => TYPES.includes(type));
  const [name, list] = String(attributes?.FP_FREQ ?? '').split(':');
  let when = readFrequency(name, list?.split(','));
  if (!when || (when.frequency === 'days' && !when.days.length)) when = { frequency: DEFAULT_PREFS.frequency, days: [...DEFAULT_PREFS.days] };
  return { venues: venuesFromAttr(attributes?.FP_VENUES, venueIds), types: types.length ? types : [...DEFAULT_PREFS.types], ...when };
}

export function prefsToAttributes(prefs, venueIds) {
  return { FP_VENUES: venuesToAttr(prefs.venues, venueIds), FP_TYPES: prefs.types.join(','), FP_FREQ: prefs.frequency === 'days' ? `days:${prefs.days.join(',')}` : prefs.frequency };
}

// --- Token firmati (HMAC-SHA256) per conferma, preferenze e disiscrizione ---

const encoder = new TextEncoder();
const toBase64Url = (bytes) => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (text) => {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};
const hmacKey = (secret, usage) => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);

/** payload: oggetto JSON; `x` (ms epoch) è la scadenza facoltativa. */
export async function signToken(payload, secret) {
  if (!secret || secret.length < 16) throw new Error('NEWSLETTER_SECRET mancante o troppo corto');
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Payload se la firma è valida, lo scopo `p` coincide e non è scaduto; altrimenti null. */
export async function verifyToken(token, secret, purpose, now = Date.now()) {
  try {
    const [body, signature] = String(token || '').split('.');
    if (!body || !signature || !secret) return null;
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret, 'verify'), fromBase64Url(signature), encoder.encode(body));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (payload.p !== purpose || !cleanEmail(payload.e)) return null;
    if (payload.x && now > payload.x) return null;
    return payload;
  } catch {
    return null;
  }
}

// --- Orari (fuso di Roma) ---

const ROME = 'Europe/Rome';
const romeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: ROME, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});

function romeParts(date) {
  const parts = Object.fromEntries(romeFormat.formatToParts(date).map((part) => [part.type, Number(part.value)]));
  return { y: parts.year, m: parts.month, d: parts.day, h: parts.hour, min: parts.minute };
}

function romeOffsetMs(date) {
  const p = romeParts(date);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(date.getTime() / 60000) * 60000;
}

/** Istante UTC di una data/ora locale di Roma (anno, mese 1-12, giorno, ora). */
export function romeLocalToDate(y, m, d, hour) {
  const guess = Date.UTC(y, m - 1, d, hour);
  const first = guess - romeOffsetMs(new Date(guess));
  return new Date(guess - romeOffsetMs(new Date(first)));
}

/** Data di Roma in formato YYYY-MM-DD. */
export function romeISODate(date) {
  const p = romeParts(date);
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

// Le mail "nei giorni che scegli" partono dalle 8 di Roma; il bot gira ogni 4 ore.
export const SEND_HOUR = 8;

/** True se l'iscritto può ricevere una mail adesso (al massimo una per giorno scelto). */
export function isDue(prefs, lastSent, now = new Date()) {
  if (prefs.frequency === 'instant') return true;
  const today = romeParts(now);
  if (!prefs.days.includes(new Date(Date.UTC(today.y, today.m - 1, today.d)).getUTCDay())) return false;
  const from = romeLocalToDate(today.y, today.m, today.d, SEND_HOUR);
  return now >= from && (!lastSent || lastSent < from);
}

export function parseDate(value) {
  const time = Date.parse(String(value || ''));
  return Number.isNaN(time) ? null : new Date(time);
}

/** Eventi nuovi per un iscritto: dopo l'ultimo invio, dei suoi cinema e tipi. */
export function selectEvents(events, prefs, lastSent) {
  return events.filter((event) =>
    prefs.types.includes(event.type)
    && prefs.venues.includes(event.venue)
    && (!lastSent || new Date(event.at) > lastSent));
}

/** "gg/mm/aaaa" → "aaaa-mm-gg". */
export function isoFromItalian(value) {
  const [d, m, y] = String(value).split('/');
  return y && m && d ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : '';
}

const nextDay = (iso) => new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/**
 * Film al loro ultimo giorno di programmazione, da `today` (ISO) in poi.
 * Stessa regola della card «Ultimo giorno»: lastShowDates() in app.js e in
 * legacy-cards.ts. Tenerle allineate.
 * Restituisce [{ movie, date, venues }].
 */
export function lastShowDays(movies, today) {
  const filmsByVenueDay = new Map();
  for (const movie of movies) {
    for (const group of movie.shows || []) {
      if (!(group.shows || []).length) continue;
      const key = `${group.venue}|${isoFromItalian(group.date)}`;
      if (!filmsByVenueDay.has(key)) filmsByVenueDay.set(key, new Set());
      filmsByVenueDay.get(key).add(movie.id);
    }
  }
  const films = (venue, date) => filmsByVenueDay.get(`${venue}|${date}`)?.size || 0;
  const result = [];
  for (const movie of movies) {
    const dates = [...(movie.announcedDates || []), ...(movie.shows || [])].map((item) => isoFromItalian(item.date)).sort();
    const date = dates.at(-1);
    if (!date || date < today || (movie.releaseDateIT && movie.releaseDateIT > date)) continue;
    const venues = [...new Set((movie.shows || [])
      .filter((group) => isoFromItalian(group.date) === date && (group.shows || []).length)
      .map((group) => group.venue))];
    if (venues.length && venues.every((venue) => films(venue, nextDay(date)) >= Math.min(2, films(venue, date)))) {
      result.push({ movie, date, venues });
    }
  }
  return result;
}
