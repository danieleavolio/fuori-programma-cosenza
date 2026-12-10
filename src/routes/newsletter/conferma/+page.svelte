<script lang="ts">
  import Seo from '../../../lib/Seo.svelte';
  let { data } = $props();
</script>

<Seo title="Conferma iscrizione alla newsletter" description="Conferma dell’iscrizione alla newsletter di Fuori programma." canonical={data.canonical} robots="noindex, nofollow" />

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">{data.status === 'ok' ? 'Iscrizione confermata' : 'Conferma iscrizione'}</h1>
</section>

<section class="venue-schedule-block" role="status">
  {#if data.status === 'ok'}
    <p class="calendar-help">Fatto: da ora riceverai le novità dei cinema che hai scelto. In ogni mail trovi il link per cambiare scelte o annullare.</p>
    <p class="calendar-help"><a href="/">Vai alla programmazione</a></p>
  {:else if data.status === 'invalid'}
    <p class="no-times-note">Questo link non è valido o è scaduto. <a href="/newsletter">Iscriviti di nuovo</a> per riceverne uno nuovo.</p>
  {:else}
    <p class="no-times-note">Non siamo riusciti a completare l’iscrizione. Riprova ad aprire il link fra qualche minuto.</p>
  {/if}
</section>
