// Test della logica newsletter, senza rete: node scripts/test_newsletter.mjs
import assert from 'node:assert/strict';
import { buildDigest, compactDays } from './newsletter_digest.mjs';
import { detect, emptyState, promote } from './newsletter_events.mjs';
import {
  cleanEmail, isDue, latestSlot, normalizePrefs, prefsFromAttributes, prefsToAttributes,
  selectEvents, signToken, venuesFromAttr, verifyToken, weekendDates, weekendProgram
} from '../src/lib/newsletter/core.mjs';

const origin = 'https://example.test';
const venueIds = ['a', 'b', 'c'];
const SECRET = 'segreto-di-test-abbastanza-lungo';
let passed = 0;
const test = async (name, fn) => { await fn(); passed += 1; console.log(`ok - ${name}`); };

await test('email e preferenze', () => {
  assert.equal(cleanEmail('  Mario@Esempio.IT '), 'mario@esempio.it');
  assert.equal(cleanEmail('non-una-mail'), null);
  assert.equal(cleanEmail('a@b'), null);
  assert.match(normalizePrefs({ venues: [], types: ['now'], frequency: 'daily' }, venueIds).error, /cinema/);
  assert.match(normalizePrefs({ venues: ['a'], types: [], frequency: 'daily' }, venueIds).error, /tipo/);
  assert.match(normalizePrefs({ venues: ['a'], types: ['now'], frequency: 'ogni-minuto' }, venueIds).error, /ogni quanto/i);
  const ok = normalizePrefs({ venues: ['zzz', 'b', 'a', 'a'], types: ['soon', 'now', 'x'], frequency: 'weekly' }, venueIds);
  assert.deepEqual(ok.prefs, { venues: ['a', 'b'], types: ['now', 'soon'], frequency: 'weekly' });
});

await test('attributi Brevo: "all" segue i nuovi cinema', () => {
  assert.equal(prefsToAttributes({ venues: ['a', 'b', 'c'], types: ['now'], frequency: 'daily' }, venueIds).FP_VENUES, 'all');
  assert.deepEqual(venuesFromAttr('all', ['a', 'b', 'c', 'd']), ['a', 'b', 'c', 'd']);
  assert.deepEqual(venuesFromAttr('a,zzz,c', venueIds), ['a', 'c']);
  const prefs = prefsFromAttributes({ FP_VENUES: 'b', FP_TYPES: 'soon,boh', FP_FREQ: 'daily' }, venueIds);
  assert.deepEqual(prefs, { venues: ['b'], types: ['soon'], frequency: 'daily' });
  assert.equal(prefsFromAttributes({}, venueIds).frequency, 'weekly');
});

await test('token firmati: scopo, scadenza e manomissione', async () => {
  const token = await signToken({ p: 'confirm', e: 'a@b.it', x: Date.now() + 1000 }, SECRET);
  assert.equal((await verifyToken(token, SECRET, 'confirm')).e, 'a@b.it');
  assert.equal(await verifyToken(token, SECRET, 'manage'), null);
  assert.equal(await verifyToken(token, 'altro-segreto-molto-lungo', 'confirm'), null);
  assert.equal(await verifyToken(token, SECRET, 'confirm', Date.now() + 60_000), null);
  const [body, sig] = token.split('.');
  assert.equal(await verifyToken(`${body}x.${sig}`, SECRET, 'confirm'), null);
  assert.equal(await verifyToken('spazzatura', SECRET, 'confirm'), null);
  await assert.rejects(() => signToken({ p: 'x' }, 'corto'));
});

await test('orari di invio in ora di Roma (inverno ed estate)', () => {
  // Giovedì 10/12/2026 09:17 UTC = 10:17 a Roma (CET)
  const now = new Date('2026-12-10T09:17:00Z');
  assert.equal(latestSlot('daily', now).toISOString(), '2026-12-10T07:00:00.000Z');
  assert.equal(latestSlot('weekly', now).toISOString(), '2026-12-10T07:00:00.000Z');
  assert.equal(latestSlot('weekend', now).toISOString(), '2026-12-03T16:00:00.000Z');
  // Estate (CEST): giovedì 2026-07-09 alle 05:00 UTC = 07:00 a Roma, prima delle 8
  const early = new Date('2026-07-09T05:00:00Z');
  assert.equal(latestSlot('daily', early).toISOString(), '2026-07-08T06:00:00.000Z');
  assert.equal(latestSlot('weekly', early).toISOString(), '2026-07-02T06:00:00.000Z');
  assert.equal(latestSlot('instant', now), now);
});

await test('frequenza: quando è dovuto un invio', () => {
  const now = new Date('2026-12-10T09:17:00Z');
  assert.equal(isDue('daily', new Date('2026-12-10T06:00:00Z'), now), true);
  assert.equal(isDue('daily', new Date('2026-12-10T08:00:00Z'), now), false);
  assert.equal(isDue('weekly', new Date('2026-12-09T20:00:00Z'), now), true);
  assert.equal(isDue('weekly', new Date('2026-12-10T08:00:00Z'), now), false);
  assert.equal(isDue('instant', new Date('2026-12-10T09:00:00Z'), now), true);
  // Chi si iscrive di giovedì alle 14 non riceve subito il riepilogo settimanale
  assert.equal(isDue('weekly', new Date('2026-12-10T13:00:00Z'), new Date('2026-12-10T15:00:00Z')), false);
});

await test('weekend: date e programma', () => {
  assert.deepEqual(weekendDates(new Date('2026-12-10T12:00:00Z')), ['2026-12-11', '2026-12-12', '2026-12-13']);
  assert.deepEqual(weekendDates(new Date('2026-12-12T12:00:00Z')), ['2026-12-12', '2026-12-13']);
  const movies = [{ title: 'Beta', shows: [{ date: '12/12/2026', venue: 'a', shows: [{ time: '21:00' }] }, { date: '14/12/2026', venue: 'a', shows: [{ time: '21:00' }] }] },
    { title: 'Alfa', shows: [{ date: '11/12/2026', venue: 'a', shows: [{ time: '18:00' }, { time: '20:30' }] }, { date: '11/12/2026', venue: 'b', shows: [] }] }];
  const program = weekendProgram(movies, ['a', 'b'], new Date('2026-12-10T12:00:00Z'));
  assert.deepEqual(Object.keys(program), ['a']);
  assert.deepEqual(program.a.map((entry) => entry.movie.title), ['Alfa', 'Beta']);
  assert.deepEqual(program.a[1].days.map((day) => day.date), ['2026-12-12']);
});

const movie = (title, venue, date, extra = {}) => ({ id: title, title, year: '2026', shows: [{ date, venue, shows: [{ time: '21:00' }] }], ...extra });
const now = new Date('2026-12-10T09:17:00Z');

await test('rilevamento: la prima esecuzione non genera eventi', () => {
  const schedule = { movies: [movie('Film Uno', 'a', '11/12/2026')], comingSoon: [{ title: 'Futuro', venue: 'a', url: 'x' }] };
  const result = detect(schedule, null, { now, origin });
  assert.equal(result.seeded, true);
  assert.equal(result.created.length, 0);
  assert.equal(result.state.seeded, true);
  assert.equal(Object.keys(result.state.seen).length, 2);
});

await test('rilevamento: nuovi film e annunci, senza ripetizioni', async () => {
  const base = { movies: [movie('Film Uno', 'a', '11/12/2026')], comingSoon: [{ title: 'Futuro', venue: 'a', url: 'x' }] };
  let state = detect(base, null, { now, origin }).state;
  const next = {
    movies: [...base.movies, movie('Film Due', 'b', '12/12/2026'), movie('Futuro', 'a', '20/12/2026')],
    comingSoon: [...base.comingSoon, { title: 'Altro annuncio', venue: 'c', url: 'y', localDate: '2026-12-25' }]
  };
  const later = new Date(now.getTime() + 4 * 3_600_000);
  const result = detect(next, state, { now: later, origin });
  const kinds = result.created.map((event) => `${event.type}:${event.venue}:${event.title}`).sort();
  // "Futuro" è passato da annunciato a in programmazione: solo "now"
  assert.deepEqual(kinds, ['now:a:Futuro', 'now:b:Film Due', 'soon:c:Altro annuncio']);
  const again = detect(next, result.state, { now: later, origin });
  assert.equal(again.created.length, 0);
  // Il film "now" aspetta che la scheda sia online; l'annuncio parte subito
  const waiting = await promote(result.state, { now: later, origin, isReady: async () => false });
  assert.deepEqual(waiting.promoted.map((event) => event.type), ['soon']);
  assert.equal(waiting.state.pending.length, 2);
  const ready = await promote(waiting.state, { now: later, origin, isReady: async () => true });
  assert.equal(ready.state.events.length, 3);
  assert.equal(ready.state.pending.length, 0);
  assert.ok(ready.promoted.every((event) => event.at === later.toISOString()));
  // Dopo 3 giorni parte comunque, con il link alla home
  const stuck = await promote(waiting.state, { now: new Date(later.getTime() + 4 * 86_400_000), origin, isReady: async () => false });
  assert.equal(stuck.state.pending.length, 0);
  assert.ok(stuck.promoted.filter((event) => event.type === 'now').every((event) => event.url === origin));
});

await test('rilevamento: solo spettacoli da oggi in poi e titoli equivalenti', () => {
  const state = detect({ movies: [], comingSoon: [] }, null, { now, origin }).state;
  const schedule = { movies: [movie('Vecchio', 'a', '01/12/2026'), movie('L’Isola', 'a', '12/12/2026')], comingSoon: [] };
  const result = detect(schedule, state, { now, origin });
  assert.deepEqual(result.created.map((event) => event.title), ['L’Isola']);
  const apostrophe = detect({ movies: [movie("L'Isola", 'a', '12/12/2026')], comingSoon: [] }, result.state, { now, origin });
  assert.equal(apostrophe.created.length, 0, 'apostrofo dritto e tipografico sono lo stesso film');
});

await test('selezione per iscritto: cinema, tipi e cursore', () => {
  const events = [
    { type: 'now', venue: 'a', at: '2026-12-10T08:00:00Z' }, { type: 'now', venue: 'b', at: '2026-12-10T08:00:00Z' },
    { type: 'soon', venue: 'a', at: '2026-12-10T08:00:00Z' }, { type: 'now', venue: 'a', at: '2026-12-09T08:00:00Z' }
  ];
  const prefs = { venues: ['a'], types: ['now'], frequency: 'daily' };
  assert.equal(selectEvents(events, prefs, new Date('2026-12-09T12:00:00Z')).length, 1);
  assert.equal(selectEvents(events, prefs, new Date('2026-12-10T08:00:00Z')).length, 0);
});

await test('mail: contenuto, frequenza e nessuna mail vuota', () => {
  const venues = [{ id: 'a', name: 'Cinema A', location: 'Cosenza' }, { id: 'b', name: 'Cinema B', location: 'Rende' }];
  const schedule = { movies: [movie('Film <Uno>', 'a', '11/12/2026')], comingSoon: [] };
  const state = { ...emptyState(), seeded: true, events: [
    { type: 'now', venue: 'a', title: 'Film <Uno>', url: `${origin}/film/film-uno-2026`, at: '2026-12-10T08:00:00Z', detail: { from: '2026-12-11', days: 1, genres: ['Azione'], duration: '2h' } }
  ] };
  const links = { manageUrl: `${origin}/m`, unsubscribeUrl: `${origin}/u` };
  const build = (overrides) => buildDigest({ subscriber: { prefs: { venues: ['a'], types: ['now'], frequency: 'daily' }, lastSent: new Date('2026-12-09T20:00:00Z'), lastWeekend: now, ...overrides }, state, schedule, venues, origin, now, ...links });
  const digest = build();
  assert.equal(digest.mail.subject, 'Da oggi al cinema: Film <Uno>');
  assert.ok(digest.mail.html.includes('Film &lt;Uno&gt;') && !digest.mail.html.includes('Film <Uno>'), 'HTML con escape');
  assert.ok(digest.mail.html.includes(`${origin}/u`) && digest.mail.text.includes(`${origin}/m`));
  assert.equal(build({ lastSent: new Date('2026-12-10T08:30:00Z') }), null, 'niente di nuovo, niente mail');
  assert.equal(build({ prefs: { venues: ['b'], types: ['now'], frequency: 'daily' } }), null, 'altro cinema');
  const weekly = build({ prefs: { venues: ['a'], types: ['now', 'weekend'], frequency: 'weekly' }, lastSent: new Date('2026-12-03T10:00:00Z'), lastWeekend: new Date('2026-12-03T10:00:00Z') });
  assert.equal(weekly.weekend, true);
  assert.match(weekly.mail.html, /Il weekend al cinema/);
});

await test('weekend: giorni con gli stessi orari in un solo tratto', () => {
  assert.equal(compactDays([{ date: '2026-12-11', times: ['17:00'] }, { date: '2026-12-12', times: ['17:00'] }, { date: '2026-12-13', times: ['17:00'] }]), 'ven 11–dom 13: 17:00');
  assert.equal(compactDays([{ date: '2026-12-11', times: ['17:00'] }, { date: '2026-12-12', times: ['21:00'] }, { date: '2026-12-13', times: ['21:00'] }]), 'ven 11: 17:00 · sab 12–dom 13: 21:00');
  assert.equal(compactDays([{ date: '2026-12-11', times: ['17:00'] }, { date: '2026-12-13', times: ['17:00'] }]), 'ven 11: 17:00 · dom 13: 17:00');
});

console.log(`\n${passed} test superati`);
