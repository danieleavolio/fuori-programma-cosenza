<script lang="ts">
  import Breadcrumb from '../../../lib/Breadcrumb.svelte';
  import JsonLd from '../../../lib/JsonLd.svelte';
  import Seo from '../../../lib/Seo.svelte';
  let { data } = $props();

  const byVenue = $derived.by(() => {
    if (data.ended) return [];
    const venues = new Map<string, { venue: typeof data.screenings[number]['venue']; info: typeof data.screenings[number]['info']; days: Map<string, typeof data.screenings> }>();
    for (const item of data.screenings) {
      const entry = venues.get(item.venue.id) || { venue: item.venue, info: item.info, days: new Map() };
      const day = entry.days.get(item.dateISO) || [];
      day.push(item);
      entry.days.set(item.dateISO, day);
      venues.set(item.venue.id, entry);
    }
    return [...venues.values()];
  });
</script>

<svelte:head>
  {#if !data.ended}<JsonLd schema={data.schema} />{/if}
</svelte:head>

{#if data.ended}
{@const film = data.ended.film}
<!-- Film uscito dalle sale: pagina utile per chi arriva da un link, ma fuori dall'indice. -->
<Seo title={`${film.title}: non più in sala a Cosenza`} description={`${film.title} non è più in programmazione nei cinema di Cosenza, Rende e Zumpano. Guarda cosa danno oggi e i prossimi film in arrivo.`} canonical={data.canonical} image={data.ogImage} imageAlt="Fuori programma: i cinema di Cosenza e Rende" robots="noindex, follow" />

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />

<section class="page-heading" aria-labelledby="page-title">
  <p class="ended-kicker">Non più in sala</p>
  <h1 id="page-title">{film.title}</h1>
  <p>{[film.year, film.duration, (film.genres || []).join(' · ')].filter(Boolean).join(' · ')}</p>
</section>

<article class="venue-schedule-block film-summary">
  {#if film.poster}
    <!-- Locandina esterna (feed della sala): se non risponde più, la scheda resta pulita. -->
    <img class="film-summary-poster" src={film.poster} alt={`Locandina di ${film.title}`} width="300" height="450" loading="lazy" referrerpolicy="no-referrer"
      onerror={(event) => (event.currentTarget as HTMLImageElement).remove()} />
  {/if}
  <div class="film-summary-copy">
    <p><strong>Al momento nessun cinema di Cosenza, Rende e Zumpano ha questo film in programmazione.</strong></p>
    {#if data.ended.period}<p class="movie-credits">{data.ended.period}{data.ended.venues.length ? ` · ${data.ended.venues.map((venue) => venue.name).join(', ')}` : ''}</p>{/if}
    {#if film.director}<p class="movie-credits">Regia: {film.director}</p>{/if}
    {#if film.synopsis}<p class="film-synopsis">{film.synopsis}</p>{/if}
    <div class="film-summary-actions">
      <a class="film-action primary" href="/programmazione/oggi">Cosa danno oggi</a>
      <a class="film-action" href="/prossimamente">Prossimamente</a>
      <a class="film-action" href="/calendario">Segui i cinema nel calendario</a>
      <a class="film-action" href="/cinema">Tutti i cinema</a>
      <a class="film-action" href="/archivio">Altri film passati</a>
    </div>
  </div>
</article>
{:else}
<Seo title={`${data.movie.title} al cinema a Cosenza: orari e biglietti`} description={`Trama, cast e spettacoli di ${data.movie.title} nei cinema di Cosenza, Rende e Zumpano. Consulta gli orari pubblicati e le biglietterie ufficiali.`} canonical={data.canonical} image={data.ogImage} imageAlt={`Locandina e scheda di ${data.movie.title} su Fuori programma`} type="video.movie" />

<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />

<section class="page-heading" aria-labelledby="page-title">
  <h1 id="page-title">{data.movie.title}</h1>
  <p>{[data.movie.year, data.movie.duration, (data.movie.genres || []).join(' · ')].filter(Boolean).join(' · ')}</p>
</section>

<article class="venue-schedule-block film-summary">
  {#if data.movie.poster}
    <img class="film-summary-poster" src={data.movie.poster} alt={`Locandina di ${data.movie.title}`} width="300" height="450" fetchpriority="high" />
  {/if}
  <div class="film-summary-copy">
    <p class="movie-credits">
      {#if data.movie.director}Regia: {data.movie.director}{/if}{#if data.movie.year}{data.movie.director ? ' · ' : ''}{data.movie.year}{/if}
    </p>
    {#if data.movie.synopsis}<p class="film-synopsis">{data.movie.synopsis}</p>{/if}
    {#if data.movie.cast}<p class="movie-cast"><strong>Con</strong> {data.movie.cast}</p>{/if}
    {#if data.movie.external?.rating}
      <p class="movie-rating"><span class="rating-value"><span aria-hidden="true">★</span> {data.movie.external.rating.toFixed(1)}<small>/5</small></span><span class="rating-source">MYmovies</span></p>
    {/if}
    <div class="film-summary-actions">
      {#if data.movie.trailer}<a class="film-action" href={data.movie.trailer} target="_blank" rel="nofollow noopener">Trailer ↗</a>{/if}
      <a class="film-action" href="/calendario">Segui i cinema nel calendario</a>
    </div>
  </div>
</article>

<section class="cinema-section" aria-labelledby="screenings-title">
  <div class="section-heading">
    <h2 id="screenings-title">Orari e cinema</h2>
    <p class="section-note">{data.screenings.length} spettacoli pubblicati</p>
  </div>

  {#if byVenue.length}
    {#each byVenue as group (group.venue.id)}
      <section class="venue-schedule-block" aria-label={group.venue.name}>
        <header class="venue-schedule-head">
          <div>
            <h5><a href={`/cinema/${group.venue.id}`}>{group.venue.name}</a></h5>
            <p>{[group.info?.address, group.info?.city || group.venue.location].filter(Boolean).join(' · ')}</p>
          </div>
          <a href={`/cinema/${group.venue.id}`}>Scheda del cinema ↗</a>
        </header>
        {#each [...group.days.entries()] as [iso, shows] (iso)}
          <div class="venue-date-row">
            <h6>{shows[0].label}</h6>
            <div class="times-buttons">
              {#each shows as show (show.time + show.url)}
                <div class="show-entry">
                  <a class="showtime" href={show.url} target="_blank" rel="nofollow noopener" aria-label={`Biglietti per ${data.movie.title} alle ${show.time} da ${group.venue.name}`}>
                    <strong>{show.time}</strong>
                    <span class="showtime-room">{show.room || 'Biglietti'}</span>
                  </a>
                  <div class="show-entry-links">
                    <a href={show.googleCalendar} target="_blank" rel="noopener">Google</a>
                    <a href={show.ics}>.ics</a>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </section>
    {/each}
  {:else}
    <p class="no-times-note">Al momento non risultano spettacoli pubblicati.</p>
  {/if}
</section>

{#if data.related?.length}
  <section class="cinema-section" aria-labelledby="related-title">
    <div class="section-heading">
      <h2 id="related-title">Altri film al cinema a Cosenza e Rende</h2>
      <a class="section-note related-all" href="/programmazione/oggi">Cinema oggi →</a>
    </div>
    <ul class="related-films">
      {#each data.related as item (item.href)}<li><a href={item.href}>{item.title}</a></li>{/each}
    </ul>
    <p class="related-links"><a href="/cinema">Tutti i cinema di Cosenza e Rende</a> · <a href="/programmazione/stasera">Cinema stasera</a> · <a href="/programmazione/weekend">Cinema nel weekend</a></p>
  </section>
{/if}
{/if}

<style>
  .related-films { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 10px; padding: 0; list-style: none; }
  .related-films a { min-height: 44px; display: inline-flex; align-items: center; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 13px; font-weight: 600; }
  .related-films a:hover { border-color: var(--ink); }
  .related-links { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.8; }
  .related-links a, a.related-all { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  .film-summary { display: grid; grid-template-columns: 180px 1fr; gap: 18px; align-items: start; }
  .film-summary-poster { width: 100%; height: auto; aspect-ratio: 2 / 3; object-fit: cover; display: block; border: 1px solid var(--line); border-radius: 8px; }
  .film-summary-copy p { margin: 0 0 10px; }
  .film-summary-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .film-action { border-radius: 10px; min-height: 44px; display: inline-flex; align-items: center; padding: 8px 12px; border: 1px solid var(--line); background: var(--surface); font-size: 12px; font-weight: 600; }
  .film-action:hover { background: var(--green); }
  .film-action.primary { background: var(--blue); border-color: var(--blue); color: var(--on-blue); }
  .film-action.primary:hover { background: var(--blue); text-decoration: underline; }
  .film-summary:not(:has(.film-summary-poster)) { grid-template-columns: 1fr; }
  .page-heading .ended-kicker { flex-basis: 100%; margin: 0; color: var(--live); font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
  .show-entry { display: flex; flex-direction: column; gap: 4px; }
  .show-entry-links { display: flex; gap: 8px; justify-content: center; font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
  .show-entry-links a:hover { color: var(--ink); text-decoration: underline; }
  a { color: inherit; }
  @media (max-width: 620px) {
    .film-summary { grid-template-columns: 110px 1fr; gap: 8px 12px; }
    .film-summary-copy p { font-size: 14px; }
    .film-summary-actions { flex-direction: column; align-items: stretch; }
    /* Accanto alla locandina solo regia, voto e pulsanti; trama e cast, che sono
       lunghi, scorrono a tutta larghezza sotto invece che in una colonna stretta. */
    .film-summary:has(.film-summary-poster) {
      grid-template-rows: auto auto 1fr auto auto;
      grid-template-areas: 'poster credits' 'poster rating' 'poster actions' 'synopsis synopsis' 'cast cast';
    }
    .film-summary:has(.film-summary-poster) .film-summary-copy { display: contents; }
    .film-summary:has(.film-summary-poster) .film-summary-poster { grid-area: poster; }
    .film-summary:has(.film-summary-poster) .movie-credits { grid-area: credits; margin: 0; }
    .film-summary:has(.film-summary-poster) .movie-rating { grid-area: rating; margin: 0; }
    .film-summary:has(.film-summary-poster) .film-summary-actions { grid-area: actions; align-self: end; margin-top: 0; }
    .film-summary:has(.film-summary-poster) .film-synopsis { grid-area: synopsis; margin: 6px 0 0; font-size: 15px; line-height: 1.6; }
    .film-summary:has(.film-summary-poster) .movie-cast { grid-area: cast; margin: 0; }
  }
</style>
