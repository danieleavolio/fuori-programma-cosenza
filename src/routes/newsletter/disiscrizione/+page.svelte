<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '../../../lib/Seo.svelte';
  let { data, form } = $props();
</script>

<Seo title="Annulla l’iscrizione alla newsletter" description="Annulla l’iscrizione alla newsletter di Fuori programma." canonical={data.canonical} robots="noindex, nofollow" />

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">Annulla l’iscrizione</h1>
</section>

<section class="venue-schedule-block">
  {#if form?.unsubscribed}
    <p class="calendar-help" role="status">Iscrizione annullata: non riceverai altre mail. Se è stato un errore puoi <a href="/newsletter">iscriverti di nuovo</a>.</p>
  {:else if !data.valid}
    <p class="no-times-note">Questo link non è valido. Usa il link in fondo a una mail della newsletter.</p>
  {:else}
    <p class="calendar-help">Vuoi smettere di ricevere le mail di Fuori programma? Puoi anche <a href="/newsletter">cambiare cinema e frequenza</a> con il link in fondo alle mail.</p>
    <form method="POST" use:enhance>
      {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
      <button class="submit" type="submit">Annulla l’iscrizione</button>
    </form>
  {/if}
</section>

<style>
  .submit { min-height: 48px; padding: 10px 22px; border: 0; border-radius: 10px; background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 700; cursor: pointer; }
  .submit:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .error { color: #b91c1c; font-size: 13px; font-weight: 600; }
</style>
