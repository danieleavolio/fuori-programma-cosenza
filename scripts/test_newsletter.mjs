// Test della logica newsletter, senza rete: node scripts/test_newsletter.mjs
import assert from 'node:assert/strict';
import { buildDigest } from './newsletter_digest.mjs';
import { detect, emptyState, promote } from './newsletter_events.mjs';
import {
  cleanEmail, isDue, normalizePrefs, prefsFromAttributes, prefsToAttributes,
  selectEvents, signToken, venuesFromAttr, verifyToken, lastShowDays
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
  assert.match(normalizePrefs({ venues: ['a'], types: ['now'], frequency: 'ogni-minuto' }, venueIds).error, /quando/i);
  const ok = normalizePrefs({ venues: ['zzz', 'b', 'a', 'a'], types: ['soon', 'now', 'x'], frequency: 'days', days: ['6', '1', '9'] }, venueIds);
  assert.deepEqual(ok.prefs, { venues: ['a', 'b'], types: ['now', 'soon'], frequency: 'days', days: [1, 6] });
  assert.match(normalizePrefs({ venues: ['a'], types: ['now'], frequency: 'days' }, venueIds).error, /giorno/);
});

await test('attributi Brevo: "all" segue i nuovi cinema', () => {
  assert.equal(prefsToAttributes({ venues: ['a', 'b', 'c'], types: ['now'], frequency: 'instant' }, venueIds).FP_VENUES, 'all');
  assert.deepEqual(venuesFromAttr('all', ['a', 'b', 'c', 'd']), ['a', 'b', 'c', 'd']);
  assert.deepEqual(venuesFromAttr('a,zzz,c', venueIds), ['a', 'c']);
  const prefs = prefsFromAttributes({ FP_VENUES: 'b', FP_TYPES: 'soon,boh', FP_FREQ: 'daily' }, venueIds);
  assert.deepEqual(prefs, { venues: ['b'], types: ['soon'], frequency: 'days', days: [1, 2, 3, 4, 5, 6, 0] });
  assert.deepEqual(prefsFromAttributes({ FP_FREQ: 'weekly' }, venueIds).days, [4]);
  assert.deepEqual(prefsFromAttributes({}, venueIds).days, [4]);
  const attributes = prefsToAttributes({ venues: ['a'], types: ['last'], frequency: 'days', days: [1, 3, 6] }, venueIds);
  assert.equal(attributes.FP_FREQ, 'days:1,3,6');
  assert.deepEqual(prefsFromAttributes(attributes, venueIds).days, [1, 3, 6]);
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

await test('invio solo nei giorni scelti, dalle 8 di Roma, uno al giorno', () => {
  const thursday = { frequency: 'days', days: [4] };
  // Giovedì 10/12/2026 09:17 UTC = 10:17 a Roma
  const now = new Date('2026-12-10T09:17:00Z');
  assert.equal(isDue(thursday, new Date('2026-12-03T10:00:00Z'), now), true);
  assert.equal(isDue(thursday, new Date('2026-12-10T08:00:00Z'), now), false, 'già inviata oggi');
  assert.equal(isDue(thursday, new Date('2026-12-03T10:00:00Z'), new Date('2026-12-11T09:00:00Z')), false, 'venerdì non è scelto');
  assert.equal(isDue(thursday, null, new Date('2026-07-09T05:00:00Z')), false, 'estate, prima delle 8');
  assert.equal(isDue({ frequency: 'instant', days: [] }, now, now), true);
});

await test('ultimo giorno: solo se le sale hanno già pubblicato il giorno dopo', () => {
  const show = (date) => ({ date, venue: 'a', shows: [{ time: '21:00' }] });
  const movies = [{ id: 'x', title: 'Esce', shows: [show('12/12/2026')] }, { id: 'y', title: 'Resta', shows: [show('12/12/2026'), show('13/12/2026')] }, { id: 'z', title: 'Anche', shows: [show('13/12/2026'), show('14/12/2026')] }];
  assert.deepEqual(lastShowDays(movies, '2026-12-10').map((entry) => [entry.movie.title, entry.date]), [['Esce', '2026-12-12']]);
  assert.deepEqual(lastShowDays([movies[0]], '2026-12-10'), [], 'giorno dopo non ancora pubblicato');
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
  const prefs = { venues: ['a'], types: ['now'] };
  assert.equal(selectEvents(events, prefs, new Date('2026-12-09T12:00:00Z')).length, 1);
  assert.equal(selectEvents(events, prefs, new Date('2026-12-10T08:00:00Z')).length, 0);
});

const venues = [{ id: 'a', name: 'Cinema A', location: 'Cosenza' }, { id: 'b', name: 'Cinema B', location: 'Rende' }];
const links = { manageUrl: `${origin}/m`, unsubscribeUrl: `${origin}/u` };
const build = (events, overrides = {}) => buildDigest({
  subscriber: { prefs: { venues: ['a'], types: ['now', 'soon', 'last'], frequency: 'instant', days: [] }, lastSent: new Date('2026-12-09T20:00:00Z'), ...overrides },
  state: { ...emptyState(), seeded: true, events }, venues, origin, now, ...links
});
const at = '2026-12-10T08:00:00Z';

await test('mail: contenuto, giorni scelti e nessuna mail vuota', () => {
  const events = [{ type: 'now', venue: 'a', title: 'Film <Uno>', url: `${origin}/film/film-uno-2026`, at, detail: { from: '2026-12-11', days: 1, genres: ['Azione'], duration: '2h' } }];
  const digest = build(events);
  assert.equal(digest.mail.subject, 'Da oggi al cinema: Film <Uno>');
  assert.ok(digest.mail.html.includes('Film &lt;Uno&gt;') && !digest.mail.html.includes('Film <Uno>'), 'HTML con escape');
  assert.ok(digest.mail.html.includes(`${origin}/u`) && digest.mail.text.includes(`${origin}/m`));
  assert.equal(build(events, { lastSent: new Date('2026-12-10T08:30:00Z') }), null, 'niente di nuovo, niente mail');
  assert.equal(build(events, { prefs: { venues: ['b'], types: ['now'], frequency: 'instant', days: [] } }), null, 'altro cinema');
  assert.equal(build(events, { prefs: { venues: ['a'], types: ['now'], frequency: 'days', days: [1] } }), null, 'giovedì non scelto');
});

await test('mail: annunci distinti e ultimo giorno', () => {
  const soon = (title) => ({ type: 'soon', venue: 'a', title, url: `${origin}/prossimamente`, at, detail: {} });
  const two = build([soon('Primo'), soon('Secondo')]);
  assert.ok(two.mail.text.includes('- Primo') && two.mail.text.includes('- Secondo'), 'stesso link, schede separate');
  const last = (date) => ({ type: 'last', venue: 'a', title: 'Esce', url: `${origin}/film/esce`, at, detail: { date } });
  assert.equal(build([last('2026-12-10')]).mail.subject, 'Ultimo giorno al cinema: Esce');
  assert.equal(build([last('2026-12-09')]), null, 'ultimo giorno passato');
  assert.equal(build([last('2026-12-11')]), null, 'solo chi se ne va oggi');
});

await test('prossimamente: un annuncio già visto non torna', () => {
  const first = detect({ movies: [], comingSoon: [{ title: 'Futuro', venue: 'a' }] }, null, { now, origin }).state;
  const result = detect({ movies: [], comingSoon: [{ title: 'Futuro', venue: 'a' }, { title: 'Futuro', venue: 'b' }] }, first, { now, origin });
  assert.deepEqual(result.created[0].earlier, ['a']);
  const events = result.created.map((event) => ({ ...event, at }));
  const prefs = (list) => ({ prefs: { venues: list, types: ['soon'], frequency: 'instant', days: [] } });
  assert.equal(build(events, prefs(['a', 'b'])), null);
  assert.ok(build(events, prefs(['b'])), 'chi segue solo il secondo cinema lo riceve');
});

console.log(`\n${passed} test superati`);
