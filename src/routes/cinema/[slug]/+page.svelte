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
  const next = $derived(data.screenings.find((item: { hasStarted: boolean }) => !item.hasStarted));

</script>

<Seo title={title} description={description} canonical={data.canonical} image={data.ogImage} imageAlt={`${data.venue.name}: film e orari su Fuori programma`} />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />

<section class="venue-hero" aria-labelledby="page-title">
  <div class="venue-main">
    <p class="venue-place">{place}</p>
    <h1 id="page-title">{data.venue.name}</h1>
    <p class="venue-address">{[data.info.address, data.info.city || data.venue.location].filter(Boolean).join(' · ')}</p>
    {#if data.info.features?.length}
      <ul class="venue-features">{#each data.info.features as feature}<li>{feature}</li>{/each}</ul>
    {/if}
    <div class="venue-actions">
      {#if data.venue.source}<a class="primary" href={data.venue.source} target="_blank" rel="noopener">Biglietteria ↗</a>{/if}
      {#if data.info.mapsUrl}<a href={data.info.mapsUrl} target="_blank" rel="noopener">Indicazioni ↗</a>{/if}
      {#if data.info.phone}<a href={`tel:${data.info.phoneHref || data.info.phone}`}>Chiama {data.info.phone}</a>{/if}
    </div>
  </div>
  <aside class="venue-board" aria-label={`In breve: ${cinemaName}`}>
    {#if next}
      <a class="venue-next" href={next.filmPath}>
        <span class="label">Prossimo spettacolo · {next.dateISO === data.today ? 'oggi' : next.dateLabel}</span>
        <strong>{next.show.time}</strong>
        <span class="film">{next.movie.title}</span>
      </a>
      <dl>
        <div><dt>Film in programma</dt><dd>{data.films.length}</dd></div>
        <div><dt>Giorni con orari</dt><dd>{data.dayCount}</dd></div>
      </dl>
    {:else}
      <p class="label">Al momento la sala non ha pubblicato nuovi spettacoli.</p>
    {/if}
  </aside>
</section>

{#if data.screenings.length}
  <CatalogLayout bind:layout hint="Film e orari pubblicati da oggi in poi." />
  <ScreeningCatalog screenings={data.screenings} today={data.today} {layout} showVenue={false} />
{:else}
  <p class="no-times-note">Non risultano spettacoli pubblicati da oggi in poi. <a href="/programmazione/oggi">Vedi gli orari delle altre sale</a>.</p>
{/if}

<section class="cinema-section venue-more" aria-labelledby="more-cinemas">
  <div class="section-heading"><h2 id="more-cinemas">Altri cinema</h2></div>
  <ul>
    {#each data.others as other (other.id)}
      <li><a href={other.path}><strong>{other.name}</strong><span>{other.city}</span></a></li>
    {/each}
  </ul>
  <nav class="venue-more-links" aria-label="Guide ai cinema">
    <a href="/cinema">Tutti i cinema</a>
    {#if data.cityGuide}<a href={`/cinema/${data.cityGuide.id}`}>Cinema a {data.cityGuide.name}</a>{/if}
    <a href="/programmazione/oggi">Cinema oggi</a>
    <a href="/programmazione/stasera">Stasera</a>
    <a href="/programmazione/weekend">Nel weekend</a>
  </nav>
</section>

<style>
  .venue-hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 300px); margin-bottom: 18px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); overflow: hidden; }
  .venue-main { min-width: 0; padding: 22px 24px; }
  .venue-place, .label { margin: 0; color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
  h1 { margin: 4px 0 8px; font: 700 clamp(30px, 6vw, 44px)/1.1 var(--poster); text-transform: uppercase; }
  .venue-address { margin: 0; font-size: 15px; }
  .venue-features { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; }
  .venue-features li { padding: 4px 10px; border-radius: 999px; background: var(--surface-alt); color: var(--muted); font-size: 12px; }
  .venue-features li::first-letter { text-transform: uppercase; }
  .venue-actions, .venue-more-links { display: flex; flex-wrap: wrap; gap: 8px; }
  .venue-actions { margin-top: 18px; }
  .venue-actions a, .venue-more-links a { display: inline-flex; align-items: center; min-height: 42px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; font-size: 13px; font-weight: 600; }
  .venue-actions a:hover, .venue-more-links a:hover { border-color: var(--link); color: var(--link); }
  .venue-actions a.primary { border-color: var(--ink); background: var(--ink); color: var(--on-ink); }
  .venue-board { display: flex; flex-direction: column; justify-content: center; gap: 16px; min-width: 0; padding: 22px 24px; border-left: 2px dashed var(--line); }
  .venue-next { display: block; }
  .venue-next strong { display: block; margin: 4px 0; font: 700 48px/1 var(--poster); }
  .venue-next .film { display: block; font-size: 14px; font-weight: 600; }
  .venue-next:hover .film { color: var(--link); }
  dl { display: flex; gap: 24px; margin: 0; }
  dl div { display: flex; flex-direction: column-reverse; }
  dt { color: var(--muted); font-size: 12px; }
  dd { margin: 0; font: 700 24px/1.2 var(--poster); }
  .venue-more ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: 8px; margin: 14px 0; padding: 0; list-style: none; }
  .venue-more li a { display: flex; flex-direction: column; gap: 2px; height: 100%; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); font-size: 14px; }
  .venue-more li a:hover { border-color: var(--link); }
  .venue-more li span { color: var(--muted); font-size: 12px; }
  @media (max-width: 700px) {
    .venue-hero { grid-template-columns: minmax(0, 1fr); }
    .venue-main, .venue-board { padding: 18px 16px; }
    .venue-board { border-left: 0; border-top: 2px dashed var(--line); }
  }
</style>
