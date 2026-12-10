<script lang="ts">
  import Breadcrumb from '../../lib/Breadcrumb.svelte';
  import JsonLd from '../../lib/JsonLd.svelte';
  import Seo from '../../lib/Seo.svelte';
  import MovieCollection, { type CatalogEntry } from '../../lib/MovieCollection.svelte';
  import CatalogLayout from '../../lib/CatalogLayout.svelte';
  let { data } = $props();
  let layout = $state<'grid' | 'list'>('grid');

  const nationalEntries = $derived(data.upcoming.map((entry): CatalogEntry => ({
    id: entry.movie.id,
    title: entry.movie.title,
    poster: entry.movie.poster,
    href: entry.href,
    state: entry.releaseLabel,
    meta: [entry.movie.year, entry.movie.duration, ...(entry.movie.genres || [])].filter(Boolean).join(' · '),
    synopsis: entry.movie.synopsis,
    links: [
      { label: 'Scheda del film e orari →', href: entry.href },
      ...(entry.movie.trailer ? [{ label: 'Trailer ↗', href: entry.movie.trailer, external: true }] : [])
    ]
  })));

  const announcedEntries = $derived(data.announcements.map((film): CatalogEntry => ({
    id: film.id,
    title: film.title,
    poster: film.poster,
    href: film.href || film.url,
    external: !film.href,
    state: film.dateLabel ? `Dal ${film.dateLabel}` : 'Data da annunciare',
    meta: [film.venues.join(', '), film.originalToo ? 'anche in V.O.' : film.originalOnly ? 'in V.O.' : ''].filter(Boolean).join(' · '),
    links: [{ label: 'Annuncio ufficiale ↗', href: film.url, external: true }]
  })));
</script>

<Seo title={data.title} description="I film in arrivo nei cinema di Cosenza, Rende e Zumpano: locandine, date annunciate, sale e fonti ufficiali." canonical={data.canonical} image={data.ogImage} imageAlt="Prossimamente: film in arrivo nei cinema di Cosenza, Rende e Zumpano" />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<div class="coming-page">
<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />
<section class="page-heading coming-heading" aria-labelledby="page-title">
  <h1 id="page-title">Prossimamente</h1>
  <p>I film in arrivo nei cinema di Cosenza, Rende e Zumpano, con le sale che li annunciano. La data annunciata dal cinema non vuol dire che gli orari siano già prenotabili.</p>
</section>

<a class="nl-strip" href="/newsletter">
  <span><strong>Non perderti le uscite</strong>Una mail quando un film viene annunciato o arriva in sala.</span>
  <b>Iscriviti</b>
</a>

<CatalogLayout bind:layout />

<section class="cinema-section" aria-labelledby="announced">
  <div class="section-heading">
    <h2 id="announced">Annunciati dalle sale</h2>
  </div>
  {#if announcedEntries.length}
    <MovieCollection entries={announcedEntries} label="Film annunciati dalle sale" {layout} />
    <p class="sources">Fonti: {#each data.sources as source (source.url)}<a href={source.url} target="_blank" rel="noopener">{source.name} ↗</a>{/each}</p>
  {:else}
    <p class="no-times-note">Nessun annuncio disponibile nelle fonti ufficiali consultate.</p>
  {/if}
</section>

<section class="cinema-section" aria-labelledby="national-releases">
  <div class="section-heading">
    <h2 id="national-releases">Uscite con data italiana</h2>
    <p class="section-note">La data nazionale non conferma la programmazione in una sala.</p>
  </div>
  {#if nationalEntries.length}
    <MovieCollection entries={nationalEntries} label="Uscite con data italiana" {layout} />
  {:else}
    <p class="no-times-note">Nessuna uscita futura con data italiana confermata.</p>
  {/if}
</section>
</div>

<style>
  .coming-page { --ticket: #c9321f; --poster-head: var(--poster); }
  .coming-page :global(h1), .coming-page .section-heading h2 { font-family: var(--poster-head); font-weight: 800; text-transform: uppercase; line-height: 1.02; }
  .coming-page :global(h1) { font-size: clamp(36px, 9vw, 52px); }
  .coming-page .section-heading h2 { font-size: 26px; }
  .coming-page :global(.movie-state) { display: inline-block; max-width: 100%; padding: 3px 9px; border-radius: 4px; background: var(--ticket); color: #fff; font-weight: 700; }
  .nl-strip { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 16px; margin: 0 0 16px; padding: 14px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
  .nl-strip span { flex: 1 1 220px; color: var(--muted); font-size: 13px; line-height: 1.5; }
  .nl-strip strong { display: block; color: var(--ink); font: 800 20px/1.15 var(--poster-head); text-transform: uppercase; }
  .nl-strip b { padding: 10px 18px; border-radius: 8px; background: var(--ticket); color: #fff; font-size: 13px; }
  /* In griglia le sale restano visibili anche senza aprire la scheda. */
  .coming-page :global(.movie-grid .movie-catalog-card .movie-credits) { display: block; }
  .sources { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin: 12px 0 0; color: var(--muted); font-size: 12px; }
  .sources a { min-height: 32px; display: inline-flex; align-items: center; color: var(--link); }
  .coming-heading { flex-direction: column; align-items: flex-start; gap: 8px; }
  .coming-heading p { max-width: 760px; line-height: 1.6; }
  .section-heading { flex-wrap: wrap; gap: 8px 16px; }
</style>
