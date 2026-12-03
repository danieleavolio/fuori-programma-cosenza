<script lang="ts">
  import Breadcrumb from '../../lib/Breadcrumb.svelte';
  import Seo from '../../lib/Seo.svelte';
  import MovieCollection, { type CatalogEntry } from '../../lib/MovieCollection.svelte';
  import CatalogLayout from '../../lib/CatalogLayout.svelte';
  let { data } = $props();
  let layout = $state<'grid' | 'list'>('grid');

  const toEntries = (films: typeof data.months[number]['films']): CatalogEntry[] => films.map((film) => ({
    id: film.id,
    title: film.title,
    poster: film.poster,
    href: film.href || '/archivio',
    state: film.period,
    meta: film.meta,
    links: film.gone ? [] : [{ label: 'Scheda del film →', href: film.href }]
  }));
</script>

<!-- Elenco dei film usciti dalle sale. L'elenco è indicizzabile, le singole schede «Non più in sala» restano noindex. -->
<Seo title={data.title} description="I film che sono stati nei cinema di Cosenza, Rende e Zumpano e ora non ci sono più, con il periodo in sala e la locandina." canonical={data.canonical} image={data.ogImage} imageAlt="Fuori programma: i cinema di Cosenza e Rende" />

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />
<section class="page-heading past-heading" aria-labelledby="page-title">
  <h1 id="page-title">Film passati</h1>
  <p>I film che sono stati nei cinema di Cosenza, Rende e Zumpano e ora non sono più in programmazione, dal più recente. Le date vanno dal primo all'ultimo giorno in cui li abbiamo visti in sala.</p>
</section>

{#if data.count}
  <CatalogLayout bind:layout hint={`${data.count} film non più in sala.`} />

  {#each data.months as month (month.label)}
    <section class="cinema-section" aria-labelledby={`month-${month.label.replace(/\s+/g, '-')}`}>
      <div class="section-heading">
        <h2 id={`month-${month.label.replace(/\s+/g, '-')}`}>{month.label}</h2>
        <p class="section-note">{month.films.length} film</p>
      </div>
      <MovieCollection entries={toEntries(month.films)} label={`Film usciti dalle sale a ${month.label}`} {layout} />
    </section>
  {/each}
{:else}
  <p class="no-times-note">Nessun film ha ancora lasciato le sale da quando teniamo l'archivio.</p>
{/if}

<p class="past-links"><a href="/programmazione/oggi">Cosa danno oggi</a> · <a href="/prossimamente">Prossimamente</a></p>

<style>
  .past-heading { flex-direction: column; align-items: flex-start; gap: 8px; }
  .past-heading p { max-width: 760px; line-height: 1.6; }
  .section-heading h2 { text-transform: capitalize; }
  .past-links { margin: 28px 0 0; color: var(--muted); font-size: 13px; }
  .past-links a { color: var(--link); }
</style>
