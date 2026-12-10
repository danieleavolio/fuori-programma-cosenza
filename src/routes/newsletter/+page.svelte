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

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">Newsletter</h1>
  <p>Le novità dei cinema di Cosenza e Rende, solo quando ci sono</p>
</section>

{#if form?.sent}
  <section class="venue-schedule-block" role="status">
    <h2 class="done">Controlla la tua posta</h2>
    <p class="calendar-help">Ti abbiamo scritto{form.email ? ` a ${form.email}` : ''}: clicca il link nella mail per confermare l’iscrizione. Se non la trovi, guarda anche nello spam. Il link vale 3 giorni.</p>
  </section>
{:else if !data.enabled}
  <section class="venue-schedule-block">
    <p class="no-times-note">Le iscrizioni alla newsletter non sono ancora attive. Torna a trovarci fra qualche giorno.</p>
  </section>
{:else}
  <form
    method="POST"
    class="venue-schedule-block"
    use:enhance={() => {
      busy = true;
      return async ({ update }) => { await update({ reset: false }); busy = false; };
    }}
  >
    <PrefsFields venues={data.venues} venuesSelected={allVenues} types={DEFAULT_PREFS.types} frequency={DEFAULT_PREFS.frequency} />

    <fieldset class="group">
      <legend>4. La tua email</legend>
      <label class="sr-only" for="email">Indirizzo email</label>
      <input id="email" class="email" type="email" name="email" autocomplete="email" inputmode="email" required value={form?.email ?? ''} placeholder="nome@esempio.it" />
      <!-- Campo trappola per i bot: nascosto alle persone. -->
      <div class="trap" aria-hidden="true"><label>Non compilare<input type="text" name="sito" tabindex="-1" autocomplete="off" /></label></div>
      {#if data.turnstileSiteKey}
        <div class="cf-turnstile" data-sitekey={data.turnstileSiteKey}></div>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
      {/if}
    </fieldset>

    {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
    <button class="submit" type="submit" disabled={busy}>{busy ? 'Invio in corso…' : 'Iscriviti'}</button>
    <p class="calendar-help">Riceverai prima una mail di conferma. Puoi cambiare scelte o annullare l’iscrizione da ogni mail.</p>
  </form>
{/if}

<section class="venue-schedule-block" aria-labelledby="privacy-title">
  <h2 id="privacy-title" class="done">Come usiamo la tua email</h2>
  <ul class="calendar-help">
    <li><strong>Cosa conserviamo:</strong> solo il tuo indirizzo email, le scelte fatte qui e la data di conferma.</li>
    <li><strong>A cosa serve:</strong> inviarti gli avvisi che hai scelto. Nessuna pubblicità, nessun tracciamento delle aperture.</li>
    <li><strong>Base giuridica:</strong> il tuo consenso, che confermi dal link nella mail e puoi revocare in ogni momento.</li>
    <li><strong>Chi li tratta:</strong> il sito Fuori programma (titolare: Daniele Avolio) e Brevo, il servizio che spedisce le mail. Non cediamo i dati a nessun altro.</li>
    <li><strong>I tuoi diritti:</strong> puoi chiedere accesso, correzione o cancellazione rispondendo a una qualsiasi mail della newsletter. Annullando l’iscrizione smetti di ricevere messaggi.</li>
  </ul>
</section>

<style>
  .group { margin: 0 0 18px; padding: 0; border: 0; min-width: 0; }
  legend { margin: 0 0 8px; padding: 0; font-size: 14px; font-weight: 700; }
  .done { margin: 0 0 6px; font-size: 15px; }
  .email { width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); font-size: 16px; }
  .email:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .trap { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  .submit { min-height: 48px; padding: 10px 22px; border: 0; border-radius: 10px; background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 700; cursor: pointer; }
  .submit:disabled { opacity: .6; cursor: default; }
  .submit:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .error { margin: 0 0 12px; color: #b91c1c; font-size: 13px; font-weight: 600; }
  ul { padding-left: 18px; }
  li { margin: 6px 0; }
</style>
