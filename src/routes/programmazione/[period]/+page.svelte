<script lang="ts">
  import JsonLd from '../../../lib/JsonLd.svelte';
  import Seo from '../../../lib/Seo.svelte';
  import ScreeningCatalog from '../../../lib/ScreeningCatalog.svelte';
  import CatalogLayout from '../../../lib/CatalogLayout.svelte';
  let { data } = $props();
  let layout = $state<'grid' | 'list'>('grid');

</script>

<Seo title={data.title} description={data.description} canonical={data.canonical} image={data.ogImage} imageAlt={`${data.title}: film, locandine e orari`} />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">{data.title}</h1>
  <p>{data.screenings.length} {data.screenings.length === 1 ? 'spettacolo pubblicato' : 'spettacoli pubblicati'}</p>
</section>

<CatalogLayout bind:layout />

{#if data.screenings.length}
  <ScreeningCatalog screenings={data.screenings} {layout} />
{:else}
  <p class="no-times-note">{data.period === 'stasera' ? 'Nessuno spettacolo serale (dalle 20 in poi) risulta pubblicato per oggi: le sale aggiornano gli orari durante la giornata.' : 'Le sale non hanno ancora pubblicato spettacoli per questo periodo. Gli orari compaiono qui quando disponibili.'}</p>
{/if}

<section class="cinema-section period-more" aria-labelledby="period-more-title">
  <div class="section-heading"><h2 id="period-more-title">Cinema a Cosenza, Rende e Zumpano</h2></div>
  <p>
    Gli orari arrivano dalle biglietterie ufficiali delle sale:
    <a href="/cinema/citrigno">Cinema Citrigno</a> e <a href="/cinema/cinema-teatro-italia">Cinema Teatro Italia</a> a Cosenza,
    <a href="/cinema/garden">Cinema Garden</a> e <a href="/cinema/unical">Unical Cinema</a> a Rende,
    <a href="/cinema/andromeda-river">Andromeda River</a> a Zumpano.
    Guarda anche le guide ai <a href="/cinema/cosenza">cinema di Cosenza</a> e ai <a href="/cinema/rende">cinema di Rende</a>.
  </p>
  <p class="period-links">
    {#if data.period !== 'oggi'}<a href="/programmazione/oggi">Cinema oggi</a>{/if}
    {#if data.period !== 'stasera'}<a href="/programmazione/stasera">Cinema stasera</a>{/if}
    {#if data.period !== 'weekend'}<a href="/programmazione/weekend">Cinema nel weekend</a>{/if}
    <a href="/prossimamente">Prossimamente</a>
    <a href="/maratona">Maratona</a>
  </p>
</section>

<style>
  .period-more p { max-width: 820px; margin: 12px 0 0; font-size: 14px; line-height: 1.7; }
  .period-more a { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  .period-links { display: flex; flex-wrap: wrap; gap: 6px 16px; font-weight: 600; }
</style>
