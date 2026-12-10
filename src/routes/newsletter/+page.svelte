<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '../../lib/Seo.svelte';
  import PrefsFields from '../../lib/newsletter/PrefsFields.svelte';
  import { DEFAULT_PREFS } from '../../lib/newsletter/core.mjs';
  let { data, form } = $props();
  let busy = $state(false);
  const allVenues = $derived(data.venues.map((venue: { id: string }) => venue.id));
</script>

<Seo title="Newsletter: i film nei cinema di Cosenza e Rende" description="Ricevi una mail quando un film arriva in programmazione o viene annunciato nei cinema di Cosenza e Rende. Scegli i cinema e ogni quanto riceverla." canonical={data.canonical} image={data.ogImage} imageAlt="Newsletter Fuori programma: le novità dei cinema di Cosenza e Rende" />

<div class="nl">
  <header class="hero">
    <div class="fan" aria-hidden="true">
      {#each data.highlights as film, index (film.title)}
        <img src={film.poster} alt="" width="120" height="180" style="--i: {index - (data.highlights.length - 1) / 2}" />
      {/each}
    </div>
    <p class="kicker">La newsletter di Fuori programma</p>
    <h1 id="page-title">Il prossimo film te lo diciamo noi</h1>
    <p class="lead">Le novità dei cinema di Cosenza e Rende nella tua posta, solo quando ci sono.</p>
  </header>

  {#if form?.sent}
    <section class="ticket" role="status">
      <h2>Controlla la tua posta 🎟️</h2>
      <p class="small">Ti abbiamo scritto{form.email ? ` a ${form.email}` : ''}: clicca il link nella mail per confermare l’iscrizione. Se non la trovi, guarda anche nello spam. Il link vale 3 giorni.</p>
    </section>
  {:else if !data.enabled}
    <section class="ticket">
      <p class="small">Le iscrizioni alla newsletter non sono ancora attive. Torna a trovarci fra qualche giorno.</p>
    </section>
  {:else}
    <form
      method="POST"
      class="ticket"
      use:enhance={() => {
        busy = true;
        return async ({ update }) => { await update({ reset: false }); busy = false; };
      }}
    >
      <label class="email-label" for="email">Dove ti mandiamo il biglietto?</label>
      <div class="signup">
        <input id="email" class="email" type="email" name="email" autocomplete="email" inputmode="email" required value={form?.email ?? ''} placeholder="nome@esempio.it" />
        <button class="submit" type="submit" disabled={busy}>{busy ? 'Invio in corso…' : 'Iscriviti'}</button>
      </div>
      <!-- Campo trappola per i bot: nascosto alle persone. -->
      <div class="trap" aria-hidden="true"><label>Non compilare<input type="text" name="sito" tabindex="-1" autocomplete="off" /></label></div>
      {#if data.turnstileSiteKey}
        <div class="cf-turnstile" data-sitekey={data.turnstileSiteKey}></div>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
      {/if}
      {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
      <p class="small">Prima arriva una mail di conferma. Esci quando vuoi, da qualsiasi mail.</p>

      <details class="prefs" open={Boolean(form?.error)}>
        <summary>
          <span><strong>Scegli sale e avvisi</strong><small>Di base: tutti i cinema, tutti gli avvisi, il giovedì</small></span>
        </summary>
        <PrefsFields venues={data.venues} venuesSelected={allVenues} types={DEFAULT_PREFS.types} frequency={DEFAULT_PREFS.frequency} />
      </details>
    </form>
  {/if}

  {#if data.highlights.length >= 2}
    <section class="preview" aria-labelledby="preview-title">
      <h2 id="preview-title">Cosa ti arriva</h2>
      <div class="letter">
        <p class="kicker">Esempio di mail</p>
        <p class="letter-title">Il weekend al cinema</p>
        {#each data.highlights.slice(0, 2) as film (film.title)}
          <div class="letter-card">
            <img src={film.poster} alt="" width="52" height="78" loading="lazy" />
            <p><strong>{film.title}</strong><span>{film.venue} · con tutti gli orari</span></p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <details class="privacy">
    <summary>Come usiamo la tua email</summary>
<ul class="calendar-help">
    <li><strong>Cosa conserviamo:</strong> solo il tuo indirizzo email, le scelte fatte qui e la data di conferma.</li>
    <li><strong>A cosa serve:</strong> inviarti gli avvisi che hai scelto. Nessuna pubblicità, nessun tracciamento delle aperture.</li>
    <li><strong>Base giuridica:</strong> il tuo consenso, che confermi dal link nella mail e puoi revocare in ogni momento.</li>
    <li><strong>Chi li tratta:</strong> il sito Fuori programma (titolare: Daniele Avolio) e Brevo, il servizio che spedisce le mail. Non cediamo i dati a nessun altro.</li>
    <li><strong>I tuoi diritti:</strong> puoi chiedere accesso, correzione o cancellazione rispondendo a una qualsiasi mail della newsletter. Annullando l’iscrizione smetti di ricevere messaggi.</li>
  </ul>
  </details>
</div>

<style>
  .nl { --serif: var(--poster); --red-ticket: #c9321f; max-width: 620px; margin: 0 auto; }
  .hero { padding: 8px 0 4px; text-align: center; }
  .fan { display: flex; justify-content: center; padding: 14px 0 38px; }
  .fan img { width: clamp(72px, 20vw, 120px); height: auto; aspect-ratio: 2 / 3; object-fit: cover; margin: 0 -9px; border: 3px solid #faf7ed; border-radius: 8px; box-shadow: 0 10px 26px rgba(0, 0, 0, .28); transform: translateY(calc(var(--i) * var(--i) * 5px)) rotate(calc(var(--i) * 6deg)); }
  .kicker { margin: 0 0 8px; color: var(--red-ticket); font-size: 11px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; }
  h1 { margin: 0 0 10px; font-family: var(--serif); font-weight: 700; text-transform: uppercase; font-size: clamp(34px, 9vw, 52px); line-height: 1.12; text-wrap: balance; }
  .lead { margin: 0 0 22px; color: var(--muted); font-size: 15px; }
  .ticket { position: relative; display: block; margin-bottom: 30px; padding: 22px 20px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); box-shadow: 0 14px 34px rgba(0, 0, 0, .08); }
  .ticket h2 { margin: 0 0 8px; font-family: var(--serif); font-weight: 700; text-transform: uppercase; font-size: 22px; }
  .email-label { display: block; margin-bottom: 10px; font-family: var(--serif); font-weight: 700; text-transform: uppercase; font-size: 22px; }
  .signup { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .email { flex: 1 1 220px; min-width: 0; min-height: 50px; padding: 10px 16px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); font-size: 16px; }
  .submit { flex: 1 0 auto; min-height: 50px; padding: 10px 26px; border: 0; border-radius: 999px; background: var(--red-ticket); color: #fff; font: 700 20px var(--poster); letter-spacing: .04em; text-transform: uppercase; cursor: pointer; }
  .submit:disabled { opacity: .6; cursor: default; }
  .email:focus-visible, .submit:focus-visible, summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .small { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.55; }
  .trap { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  .error { margin: 0 0 12px; color: var(--status-error); font-size: 13px; font-weight: 600; }
  summary { cursor: pointer; }
  .prefs { margin-top: 18px; border-top: 2px dashed var(--line); padding-top: 14px; }
  .prefs summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; list-style: none; }
  .prefs summary::-webkit-details-marker { display: none; }
  .prefs summary::after { content: '+'; font-size: 24px; line-height: 1; }
  .prefs[open] summary { margin-bottom: 16px; }
  .prefs[open] summary::after { content: '−'; }
  .prefs summary strong { display: block; font-size: 14px; }
  .prefs summary small { display: block; color: var(--muted); font-size: 12px; }
  .preview { margin-bottom: 26px; }
  .preview h2 { margin: 0 0 12px; font-family: var(--serif); font-weight: 700; text-transform: uppercase; font-size: 22px; text-align: center; }
  .letter { max-width: 420px; margin: 0 auto; padding: 18px; border-radius: 14px; background: #faf7ed; color: #17191f; box-shadow: 0 14px 34px rgba(0, 0, 0, .18); transform: rotate(-1.2deg); }
  .letter-title { margin: 0 0 4px; font-family: var(--serif); font-weight: 700; text-transform: uppercase; font-size: 20px; }
  .letter-card { display: flex; gap: 12px; align-items: center; margin-top: 10px; padding: 10px; border: 1px solid #e6dfca; border-radius: 10px; background: #fff; }
  .letter-card img { flex: 0 0 52px; width: 52px; height: 78px; object-fit: cover; border-radius: 5px; }
  .letter-card p { margin: 0; min-width: 0; font-family: var(--serif); font-size: 18px; text-transform: uppercase; }
  .letter-card span { display: block; margin-top: 4px; font-family: var(--body); font-size: 12px; color: #62646c; text-transform: none; }
  .privacy { margin-bottom: 20px; color: var(--muted); font-size: 13px; }
  .privacy summary { min-height: 44px; display: flex; align-items: center; justify-content: center; text-decoration: underline; }
  ul { padding-left: 18px; line-height: 1.55; }
  li { margin: 6px 0; }
</style>
