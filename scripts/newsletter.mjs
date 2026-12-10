// Newsletter di Fuori programma: comandi per il bot e per l'uso locale.
//
//   node scripts/newsletter.mjs setup                 crea attributi e lista su Brevo (una tantum)
//   node scripts/newsletter.mjs detect [--wait-minutes N]   rileva le novità e aggiorna lo stato
//   node scripts/newsletter.mjs send [--dry-run] [--only email]   invia i riepiloghi dovuti
//   node scripts/newsletter.mjs preview --out dir [--now ISO]    scrive HTML di esempio, senza rete
//
// Variabili: BREVO_API_KEY, BREVO_LIST_ID, NEWSLETTER_SECRET, NEWSLETTER_FROM_EMAIL,
// NEWSLETTER_FROM_NAME, FP_SITE_URL, NEWSLETTER_MAX_PER_RUN (default 200).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ATTRIBUTES, createBrevo } from '../src/lib/newsletter/brevo.mjs';
import { parseDate, prefsFromAttributes, signToken, DEFAULT_PREFS } from '../src/lib/newsletter/core.mjs';
import { buildDigest } from './newsletter_digest.mjs';
import { detect, emptyState, promote } from './newsletter_events.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scheduleFile = path.join(root, 'data/schedule.json');
const stateFile = path.join(root, 'data/newsletter-state.json');
const origin = new URL(process.env.FP_SITE_URL || 'https://fuoriprogramma.dpdns.org').origin;
const [command = 'help', ...rest] = process.argv.slice(2);
const flag = (name) => rest.includes(`--${name}`);
const option = (name) => {
  const index = rest.indexOf(`--${name}`);
  return index >= 0 ? rest[index + 1] : undefined;
};

const readJson = async (file, fallback) => JSON.parse(await readFile(file, 'utf8').catch(() => 'null')) ?? fallback;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function brevo() {
  return createBrevo({ apiKey: process.env.BREVO_API_KEY, listId: process.env.BREVO_LIST_ID });
}

async function pageIsOnline(url) {
  try {
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
    return response.status === 200;
  } catch {
    return false;
  }
}

async function setup() {
  const client = brevo();
  for (const name of ATTRIBUTES) {
    const { status, data } = await client.call('POST', `/contacts/attributes/normal/${name}`, { type: 'text' }, { allow: [400] });
    console.log(`Attributo ${name}: ${status === 400 ? (data?.message || 'già presente') : 'creato'}`);
  }
  const { data } = await client.call('GET', '/contacts/lists?limit=50');
  let list = (data.lists || []).find((item) => item.name === 'Newsletter Fuori programma');
  if (!list) {
    const created = await client.call('POST', '/contacts/lists', { name: 'Newsletter Fuori programma', folderId: 1 });
    list = { id: created.data.id, name: 'Newsletter Fuori programma' };
  }
  console.log(`Lista "${list.name}": BREVO_LIST_ID=${list.id}`);
  const senders = await client.call('GET', '/senders');
  console.log('Mittenti:', (senders.data.senders || []).map((sender) => `${sender.email}${sender.active ? '' : ' (non attivo)'}`).join(', ') || 'nessuno');
}

async function runDetect() {
  const schedule = await readJson(scheduleFile, null);
  if (!schedule?.movies?.length) throw new Error('data/schedule.json vuoto: nessun rilevamento');
  const previous = await readJson(stateFile, emptyState());
  const result = detect(schedule, previous, { origin });
  let state = result.state;
  if (result.seeded) console.log('Primo rilevamento: stato inizializzato, nessuna mail per i film già presenti.');
  console.log(`Nuovi eventi in attesa: ${result.created.length}`);

  const waitUntil = Date.now() + Number(option('wait-minutes') || 0) * 60_000;
  for (;;) {
    const promoted = await promote(state, { origin, isReady: (event) => pageIsOnline(event.url) });
    state = promoted.state;
    if (!state.pending.length || Date.now() >= waitUntil) break;
    console.log(`In attesa che il sito pubblichi ${state.pending.length} schede: riprovo fra un minuto.`);
    await sleep(60_000);
  }
  console.log(`Pronti per l'invio: ${state.events.length} (in attesa: ${state.pending.length})`);
  const next = `${JSON.stringify(state, null, 2)}\n`;
  const current = await readFile(stateFile, 'utf8').catch(() => '');
  if (next !== current) await writeFile(stateFile, next);
}

async function runSend() {
  const secret = process.env.NEWSLETTER_SECRET;
  const dryRun = flag('dry-run');
  const only = option('only')?.toLowerCase();
  const max = Number(process.env.NEWSLETTER_MAX_PER_RUN || 200);
  const fromEmail = process.env.NEWSLETTER_FROM_EMAIL;
  if (!dryRun && !fromEmail) throw new Error('NEWSLETTER_FROM_EMAIL mancante');
  const schedule = await readJson(scheduleFile, null);
  const state = await readJson(stateFile, null);
  if (!schedule || !state?.seeded) throw new Error('Stato newsletter non inizializzato: esegui prima "detect"');
  const venues = schedule.venues;
  const venueIds = venues.map((venue) => venue.id);
  const client = brevo();
  const now = new Date();
  const contacts = await client.listContacts();
  let sent = 0;
  let skipped = 0;

  for (const contact of contacts) {
    const email = String(contact.email || '').toLowerCase();
    const attributes = contact.attributes || {};
    if (!email || contact.emailBlacklisted || (only && email !== only)) continue;
    if (!attributes.FP_FREQ && !attributes.FP_TYPES) continue; // contatto non della newsletter

    const consent = parseDate(attributes.FP_CONSENT_AT);
    let lastSent = parseDate(attributes.FP_LAST_SENT) || consent;
    let lastWeekend = parseDate(attributes.FP_LAST_WEEKEND) || consent;
    if (!lastSent || !lastWeekend) {
      // Iscritto senza date (inserito a mano): riparte da adesso, senza arretrati.
      lastSent ||= now; lastWeekend ||= now;
      if (!dryRun) await client.updateContact(email, { FP_LAST_SENT: lastSent.toISOString(), FP_LAST_WEEKEND: lastWeekend.toISOString() });
    }

    const prefs = prefsFromAttributes(attributes, venueIds);
    const manageToken = await signToken({ p: 'manage', e: email }, secret);
    const manageUrl = `${origin}/newsletter/preferenze?d=${manageToken}`;
    const unsubscribeUrl = `${origin}/newsletter/disiscrizione?d=${await signToken({ p: 'unsubscribe', e: email }, secret)}`;
    const digest = buildDigest({ subscriber: { prefs, lastSent, lastWeekend }, state, schedule, venues, origin, now, manageUrl, unsubscribeUrl });
    if (!digest) { skipped += 1; continue; }
    if (sent >= max) { console.log(`Limite di ${max} invii per giro raggiunto: il resto al prossimo.`); break; }

    if (dryRun) {
      console.log(`[dry-run] ${email}: "${digest.mail.subject}" (${digest.eventCount} eventi${digest.weekend ? ', weekend' : ''})`);
    } else {
      await client.sendEmail({
        from: { name: process.env.NEWSLETTER_FROM_NAME || 'Fuori programma', email: fromEmail },
        to: email, ...digest.mail, tags: ['digest'],
        // Solo il link: il POST "one-click" senza Origin è rifiutato dal controllo CSRF di SvelteKit.
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` }
      });
      const update = { FP_LAST_SENT: now.toISOString() };
      if (digest.weekend) update.FP_LAST_WEEKEND = now.toISOString();
      await client.updateContact(email, update);
    }
    sent += 1;
  }
  console.log(`Riepiloghi ${dryRun ? 'da inviare' : 'inviati'}: ${sent}; senza novità: ${skipped}`);
}

async function runPreview() {
  const out = path.resolve(option('out') || 'newsletter-preview');
  const now = option('now') ? new Date(option('now')) : new Date();
  const schedule = await readJson(scheduleFile, null);
  const state = await readJson(stateFile, emptyState());
  const venues = schedule.venues;
  // Anteprima senza rete: tutti i cinema, tutti i tipi, arretrato di 30 giorni.
  const prefs = { venues: venues.map((venue) => venue.id), types: ['now', 'soon', 'weekend'], frequency: option('frequency') || DEFAULT_PREFS.frequency };
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const digest = buildDigest({
    subscriber: { prefs, lastSent: since, lastWeekend: since }, state, schedule, venues, origin, now,
    manageUrl: `${origin}/newsletter/preferenze?d=ANTEPRIMA`, unsubscribeUrl: `${origin}/newsletter/disiscrizione?d=ANTEPRIMA`
  });
  await mkdir(out, { recursive: true });
  if (!digest) { console.log('Nessun contenuto per questa anteprima.'); return; }
  await writeFile(path.join(out, 'digest.html'), digest.mail.html);
  await writeFile(path.join(out, 'digest.txt'), digest.mail.text);
  console.log(`Oggetto: ${digest.mail.subject}\nScritto in ${out} (eventi: ${digest.eventCount}, weekend: ${digest.weekend})`);
}

const commands = { setup, detect: runDetect, send: runSend, preview: runPreview };
if (!commands[command]) {
  console.log('Comandi: setup | detect [--wait-minutes N] | send [--dry-run] [--only email] | preview --out dir');
  process.exit(command === 'help' ? 0 : 1);
}
commands[command]().catch((error) => {
  console.error(`newsletter ${command}: ${error.message}`);
  process.exit(1);
});
