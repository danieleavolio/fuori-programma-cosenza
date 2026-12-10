<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '../../../lib/Seo.svelte';
  import PrefsFields from '../../../lib/newsletter/PrefsFields.svelte';
  let { data, form } = $props();
</script>

<Seo title="Preferenze della newsletter" description="Cambia cinema, avvisi e frequenza della newsletter di Fuori programma." canonical={data.canonical} robots="noindex, nofollow" />

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">Preferenze newsletter</h1>
  {#if data.status === 'ok'}<p>{data.email}</p>{/if}
</section>

{#if form?.unsubscribed}
  <section class="venue-schedule-block" role="status">
    <p class="calendar-help">Iscrizione annullata: non riceverai altre mail. Puoi <a href="/newsletter">iscriverti di nuovo</a> quando vuoi.</p>
  </section>
{:else if data.status === 'ok'}
  <form method="POST" action="?/save&d={data.token}" class="venue-schedule-block" use:enhance={() => async ({ update }) => update({ reset: false })}>
    <PrefsFields venues={data.venues} venuesSelected={data.prefs.venues} types={data.prefs.types} frequency={data.prefs.frequency} days={data.prefs.days} />
    {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
    {#if form?.saved}<p class="saved" role="status">Preferenze salvate.</p>{/if}
    <button class="submit" type="submit">Salva</button>
  </form>
  <form method="POST" action="?/unsubscribe&d={data.token}" class="venue-schedule-block">
    <p class="calendar-help">Non vuoi più ricevere la newsletter?</p>
    <button class="text-button" type="submit">Annulla l’iscrizione</button>
  </form>
{:else if data.status === 'inactive'}
  <section class="venue-schedule-block">
    <p class="no-times-note">Questo indirizzo non è iscritto. <a href="/newsletter">Iscriviti</a> per ricevere le novità.</p>
  </section>
{:else if data.status === 'invalid'}
  <section class="venue-schedule-block">
    <p class="no-times-note">Link non valido. Usa quello in fondo a una mail della newsletter.</p>
  </section>
{:else}
  <section class="venue-schedule-block">
    <p class="no-times-note">Non riusciamo a caricare le preferenze. Riprova fra qualche minuto.</p>
  </section>
{/if}

<style>
  .submit { min-height: 48px; padding: 10px 22px; border: 0; border-radius: 10px; background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 700; cursor: pointer; }
  .submit:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .error { color: #b91c1c; font-size: 13px; font-weight: 600; }
  .saved { color: #166534; font-size: 13px; font-weight: 600; }
</style>
