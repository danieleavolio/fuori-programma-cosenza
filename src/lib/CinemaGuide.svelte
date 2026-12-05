<script lang="ts">
  import Breadcrumb from './Breadcrumb.svelte';
  import JsonLd from './JsonLd.svelte';
  import Seo from './Seo.svelte';
  import VenueCard from './VenueCard.svelte';
  let { data }: { data: any } = $props();
</script>

<Seo title={data.city.title} description={data.city.description} canonical={data.canonical} image={data.ogImage} imageAlt={`${data.city.heading}: sale, film e orari su Fuori programma`} />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />
<section class="page-heading guide-heading" aria-labelledby="page-title">
  <h1 id="page-title">{data.city.heading}</h1>
  <p>{data.city.lead}</p>
</section>

<section class="cinema-section" aria-labelledby="venues-title">
  <div class="section-heading">
    <h2 id="venues-title">Le sale di {data.city.name}</h2>
    <p class="section-note">{data.venues.length} cinema</p>
  </div>
  <div class="guide-grid">
    {#each data.venues as venue (venue.id)}<VenueCard {venue} />{/each}
  </div>
  {#if data.nearby.length}
    <h3 class="guide-sub">{data.city.nearbyNote}</h3>
    <div class="guide-grid">
      {#each data.nearby as venue (venue.id)}<VenueCard {venue} />{/each}
    </div>
  {/if}
</section>

<section class="cinema-section" aria-labelledby="films-title">
  <div class="section-heading">
    <h2 id="films-title">Film in programmazione {data.listLabel ? `a ${data.city.name}, ${data.listLabel}` : `a ${data.city.name}`}</h2>
    <p class="section-note">Orari delle sale di zona</p>
  </div>
  {#if data.films.length}
    <ul class="guide-films">
      {#each data.films as film (film.href)}
        <li>
          <a class="guide-film-title" href={film.href}>{film.title}</a>
          {#if film.meta}<span class="guide-film-meta">{film.meta}</span>{/if}
          <span class="guide-film-times">
            {#each film.entries as entry (entry.venue.id)}
              <span><a href={`/cinema/${entry.venue.id}`}>{entry.venue.name}</a>: {entry.times.join(' · ')}</span>
            {/each}
          </span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="no-times-note">Le sale non hanno ancora pubblicato nuovi spettacoli: gli orari compaiono qui appena disponibili.</p>
  {/if}
</section>

<section class="cinema-section guide-links" aria-labelledby="more-title">
  <div class="section-heading"><h2 id="more-title">Altre guide per andare al cinema</h2></div>
  <ul>
    <li><a href="/programmazione/oggi">Cinema oggi a Cosenza e Rende</a>: tutti gli orari della giornata.</li>
    <li><a href="/programmazione/stasera">Cinema stasera</a>: gli spettacoli dalle 20 in poi.</li>
    <li><a href="/programmazione/weekend">Cinema nel weekend</a>: venerdì, sabato e domenica.</li>
    <li><a href={`/cinema/${data.other.id}`}>Cinema a {data.other.name}</a>: le sale dell’altra città.</li>
    <li><a href="/maratona">Maratona</a>: più film nella stessa serata, uno dopo l’altro.</li>
    <li><a href="/prossimamente">Prossimamente</a> e <a href="/calendario">calendario dei cinema</a> per seguire le sale che frequenti.</li>
  </ul>
  <p class="no-times-note">Fuori programma è una guida indipendente: gli orari sono quelli pubblicati dalle sale e si confermano sempre sulla biglietteria ufficiale.</p>
</section>

<style>
  .guide-heading { flex-direction: column; align-items: flex-start; gap: 8px; }
  .guide-heading p { max-width: 760px; line-height: 1.65; }
  .guide-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; margin-top: 14px; }
  .guide-sub { margin: 22px 0 0; font-size: 14px; color: var(--muted); font-weight: 600; }
  .guide-sub + .guide-grid { margin-top: 10px; }
  .guide-films { list-style: none; margin: 0; padding: 0; }
  .guide-films li { display: flex; flex-direction: column; gap: 3px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  .guide-film-title { font-weight: 700; font-size: 15px; }
  .guide-film-title:hover { color: var(--link); }
  .guide-film-meta { color: var(--muted); font-size: 12px; }
  .guide-film-times { display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: 13px; }
  .guide-film-times a { text-decoration: underline; text-underline-offset: 3px; }
  .guide-links ul { margin: 12px 0; padding-left: 18px; display: grid; gap: 6px; line-height: 1.6; font-size: 14px; }
  .guide-links ul a { color: var(--link); font-weight: 600; }
</style>
