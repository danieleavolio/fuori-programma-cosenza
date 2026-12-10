// Logica pura della newsletter: preferenze, token firmati, orari di invio.
// Niente accesso a rete, file o variabili d'ambiente: la usano sia le route
// SvelteKit (iscrizione, conferma, preferenze) sia gli script del bot.

export const TYPES = ['now', 'soon', 'weekend'];
export const TYPE_LABELS = {
  now: 'Nuovi film in programmazione',
  soon: 'Nuovi annunci in Prossimamente',
  weekend: 'Il weekend al cinema (ogni giovedì)'
};
export const FREQUENCIES = ['instant', 'daily', 'weekly'];
export const FREQUENCY_LABELS = {
  instant: 'Appena escono (a ogni aggiornamento, circa ogni 4 ore)',
  daily: 'Un riepilogo al giorno',
  weekly: 'Un riepilogo a settimana (giovedì)'
};
export const DEFAULT_PREFS = { types: [...TYPES], frequency: 'weekly' };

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
  const frequency = String(raw?.frequency || '');
  if (!FREQUENCIES.includes(frequency)) return { error: 'Scegli ogni quanto ricevere la mail.' };
  return { prefs: { venues: venues.sort(), types, frequency } };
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
  const frequency = FREQUENCIES.includes(attributes?.FP_FREQ) ? attributes.FP_FREQ : DEFAULT_PREFS.frequency;
  return { venues: venuesFromAttr(attributes?.FP_VENUES, venueIds), types: types.length ? types : [...DEFAULT_PREFS.types], frequency };
}

export function prefsToAttributes(prefs, venueIds) {
  return { FP_VENUES: venuesToAttr(prefs.venues, venueIds), FP_TYPES: prefs.types.join(','), FP_FREQ: prefs.frequency };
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

// Gli orari di invio sono in ora di Roma; il bot gira ogni 4 ore e recupera i ritardi.
export const SLOTS = {
  daily: { hour: 8 },
  weekly: { hour: 8, weekday: 4 }, // giovedì
  weekend: { hour: 17, weekday: 4 }
};

/** Ultimo orario di invio già passato per una frequenza ('instant' = adesso). */
export function latestSlot(kind, now = new Date()) {
  if (kind === 'instant') return now;
  const slot = SLOTS[kind];
  if (!slot) throw new Error(`Frequenza sconosciuta: ${kind}`);
  const today = romeParts(now);
  for (let back = 0; back <= 7; back += 1) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d - back));
    if (slot.weekday !== undefined && day.getUTCDay() !== slot.weekday) continue;
    const at = romeLocalToDate(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), slot.hour);
    if (at <= now) return at;
  }
  return now;
}

/** True se dall'ultimo invio è passato l'orario previsto dalla frequenza. */
export function isDue(kind, lastSent, now = new Date()) {
  return !lastSent || lastSent < latestSlot(kind, now);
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

/** Date (ISO) del prossimo weekend: venerdì, sabato e domenica ancora da vivere. */
export function weekendDates(now = new Date()) {
  const today = romeParts(now);
  const dates = [];
  for (let ahead = 0; ahead <= 7 && dates.length < 3; ahead += 1) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + ahead));
    const weekday = day.getUTCDay();
    if (weekday === 5 || weekday === 6 || weekday === 0) dates.push(day.toISOString().slice(0, 10));
    else if (dates.length) break;
  }
  return dates;
}

/**
 * Film in programma nel weekend per cinema.
 * Restituisce { [venueId]: [{ movie, days: [{ date, times[] }] }] } solo con spettacoli reali.
 */
export function weekendProgram(movies, venueIds, now = new Date()) {
  const dates = weekendDates(now);
  const program = {};
  for (const venue of venueIds) {
    const list = [];
    for (const movie of movies) {
      const days = [];
      for (const group of movie.shows || []) {
        if (group.venue !== venue) continue;
        const date = isoFromItalian(group.date);
        const times = (group.shows || []).map((show) => show.time).filter(Boolean);
        if (dates.includes(date) && times.length) days.push({ date, times });
      }
      if (days.length) list.push({ movie, days: days.sort((a, b) => a.date.localeCompare(b.date)) });
    }
    if (list.length) program[venue] = list.sort((a, b) => a.movie.title.localeCompare(b.movie.title, 'it'));
  }
  return program;
}
