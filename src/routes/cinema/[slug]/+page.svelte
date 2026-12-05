<script lang="ts">
  import Breadcrumb from '../../../lib/Breadcrumb.svelte';
  import JsonLd from '../../../lib/JsonLd.svelte';
  import Seo from '../../../lib/Seo.svelte';
  import CatalogLayout from '../../../lib/CatalogLayout.svelte';
  import ScreeningCatalog from '../../../lib/ScreeningCatalog.svelte';
  let { data } = $props();
  let layout = $state<'grid' | 'list'>('grid');
  const city = $derived((data.info.city || data.venue.location).replace(/\s*\([A-Z]{2}\)$/, ''));
  const cinemaName = $derived(data.venue.id === 'cinema-teatro-italia' ? 'Cinema Italia Tieri'
    : ['citrigno', 'garden'].includes(data.venue.id) ? `Cinema ${data.venue.name}` : data.venue.name);
  // Il campus di Arcavacata è nel comune di Rende; Zumpano è un comune a pochi chilometri da Cosenza.
  const place = $derived(city.startsWith('Arcavacata') ? 'Rende (Arcavacata)' : city === 'Zumpano' ? 'Zumpano, vicino Cosenza' : city);
  const title = $derived(`${cinemaName} a ${place}: programmazione e orari`);
  const description = $derived(`${cinemaName} a ${place}: film in programmazione, orari aggiornati, indirizzo, telefono e biglietteria ufficiale.`);

</script>

<Seo title={title} description={description} canonical={data.canonical} image={data.ogImage} imageAlt={`${data.venue.name}: film e orari su Fuori programma`} />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">{data.venue.name}</h1>
  <p>{place}</p>
</section>

<section class="venue-schedule-block" aria-label="Informazioni sulla sala">
  <div class="venue-info-row">
    <p class="venue-info-address">{[data.info.address, data.info.city || data.venue.location].filter(Boolean).join(' · ')}</p>
    <div class="venue-info-actions">
      {#if data.info.mapsUrl}<a href={data.info.mapsUrl} target="_blank" rel="noopener">Indicazioni ↗</a>{/if}
      {#if data.info.phone}<a href={`tel:${data.info.phoneHref || data.info.phone}`}>{data.info.phone}</a>{/if}
      {#if data.venue.source}<a href={data.venue.source} target="_blank" rel="noopener">Biglietteria ↗</a>{/if}
    </div>
  </div>
  {#if data.info.features?.length}
    <div class="cinema-features">{#each data.info.features as feature}<span>{feature}</span>{/each}</div>
  {/if}
</section>

<section class="venue-about" aria-label={`Informazioni su ${data.venue.name}`}>
  <p>
    {cinemaName} si trova {data.info.address ? `in ${data.info.address}, ` : 'a '}{place}.
    {#if data.info.features?.length}Caratteristiche: {data.info.features.join(', ').toLowerCase()}.{/if}
    {#if data.films.length}
      Da oggi sono pubblicati spettacoli in {data.dayCount} {data.dayCount === 1 ? 'giorno' : 'giorni'}, per {data.films.length} film:
      {#each data.films.slice(0, 6) as film, index (film.href)}<a href={film.href}>{film.title}</a>{index < Math.min(data.films.length, 6) - 1 ? ', ' : ''}{/each}{data.films.length > 6 ? ' e altri' : ''}.
    {:else}
      Al momento la sala non ha pubblicato nuovi spettacoli.
    {/if}
  </p>
</section>

{#if data.screenings.length}
  <CatalogLayout bind:layout hint="Film e orari pubblicati da oggi in poi." />
  <ScreeningCatalog screenings={data.screenings} today={data.today} {layout} showVenue={false} />
{:else}
  <p class="no-times-note">Non risultano spettacoli pubblicati da oggi in poi. <a href="/programmazione/oggi">Vedi gli orari delle altre sale</a>.</p>
{/if}

<section class="cinema-section venue-more" aria-labelledby="more-cinemas">
  <div class="section-heading"><h2 id="more-cinemas">Altri cinema e guide</h2></div>
  <ul>
    {#each data.others as other (other.id)}
      <li><a href={other.path}>{other.name}</a> · {other.city}</li>
    {/each}
  </ul>
  <p class="venue-more-links">
    <a href="/cinema">Tutti i cinema di Cosenza e Rende</a>
    {#if data.cityGuide} · <a href={`/cinema/${data.cityGuide.id}`}>Cinema a {data.cityGuide.name}</a>{/if}
    · <a href="/programmazione/oggi">Cinema oggi</a> · <a href="/programmazione/stasera">Cinema stasera</a> · <a href="/programmazione/weekend">Cinema nel weekend</a>
  </p>
</section>

<style>
  .venue-about { margin: 0 0 18px; max-width: 820px; line-height: 1.7; font-size: 14px; }
  .venue-about p { margin: 0; }
  .venue-about a, .venue-more a { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  .venue-more ul { margin: 12px 0 8px; padding-left: 18px; display: grid; gap: 4px; font-size: 14px; }
  .venue-more-links { margin: 8px 0 0; color: var(--muted); font-size: 13px; line-height: 1.8; }
  .venue-info-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
  .venue-info-address { margin: 0; }
  .venue-info-actions { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; font-weight: 600; }
  .venue-info-actions a { text-decoration: underline; text-underline-offset: 3px; }
</style>
