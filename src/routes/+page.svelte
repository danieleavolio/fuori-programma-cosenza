<script lang="ts">
  import JsonLd from '../lib/JsonLd.svelte';
  import Seo from '../lib/Seo.svelte';
  let { data } = $props();
</script>

<svelte:head>
  <meta name="google-site-verification" content="pcJ4_jepxpSEoTyEsHGYJ2XLyoelCmPYbdCb5JisBgE" />
  <JsonLd schema={data.schema} />
  {@html `<script>window.__FP_FILM_PATHS__=${JSON.stringify(data.paths).replace(/</g, '\\u003c')};window.__FP_POSTERS__=${JSON.stringify(data.posters).replace(/</g, '\\u003c')}</script>`}
  <script src="/app.js?v=20261210b" defer></script>
</svelte:head>

<Seo title={data.title} description="Scopri cosa c’è al cinema oggi a Cosenza, Rende e Zumpano. Confronta film e orari di Andromeda River, Citrigno, Italia Tieri, Garden e Unical." canonical={data.canonical} image={data.ogImage} imageAlt="Fuori programma: film e orari dei cinema a Cosenza, Rende e Zumpano" />

<section class="page-heading home-heading" aria-labelledby="page-title">
  <div class="home-heading-copy">
    <h1 id="page-title">Cinema a Cosenza e Rende</h1>
    <p>Film, orari e biglietti · anche a Zumpano</p>
  </div>
  <div class="home-ctas">
    <a class="today-cta" href="/programmazione/oggi">
      <span class="cta-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
      <span class="cta-text"><strong>Oggi in sala</strong><small>Tutti gli orari di oggi</small></span>
      <span class="cta-arrow" aria-hidden="true">→</span>
    </a>
    <a class="today-cta marathon-cta" href="/maratona">
      <span class="cta-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="7" height="12" rx="1.5"/><rect x="14" y="6" width="7" height="12" rx="1.5"/><path d="M10 12h4"/></svg></span>
      <span class="cta-text"><strong>Maratona</strong><small>Più film nella stessa sera</small></span>
      <span class="cta-arrow" aria-hidden="true">→</span>
    </a>
    <a class="today-cta marathon-cta soon-cta" href="/prossimamente">
      <span class="cta-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/></svg></span>
      <span class="cta-text"><strong>Prossimamente</strong><small>Le prossime uscite</small></span>
      <span class="cta-arrow" aria-hidden="true">→</span>
    </a>
  </div>
</section>

<section class="airing-now" id="airing-now" aria-labelledby="airing-now-title" hidden>
  <div class="airing-now-head">
    <h2 class="airing-now-title" id="airing-now-title"><span class="airing-dot" aria-hidden="true"></span>Ora in sala</h2>
    <span class="airing-now-status" id="airing-now-status"></span>
  </div>
  <div class="airing-now-body" id="airing-now-body"></div>
</section>

<section class="saved-updates" id="saved-updates" aria-labelledby="saved-updates-title" hidden>
  <div class="saved-updates-copy">
    <p class="saved-updates-kicker">Nei tuoi salvati</p>
    <h2 id="saved-updates-title">Novità nei tuoi salvati</h2>
    <p class="saved-updates-text" id="saved-updates-text"></p>
  </div>
  <div class="saved-updates-actions">
    <button type="button" class="saved-updates-primary" id="saved-updates-view">Vedi i film</button>
    <button type="button" class="saved-updates-dismiss" id="saved-updates-dismiss">Chiudi</button>
  </div>
</section>

<section class="schedule-controls" aria-label="Filtri programmazione">
  <div class="controls-shared">
    <div class="search-box">
      <svg class="search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
      <input id="search" type="search" placeholder="Cerca un film…" autocomplete="off" aria-label="Cerca un film, un regista o un cinema" />
    </div>

    <div class="filter-row">
      <div class="filter-dropdown" id="venue-filter-control">
        <label for="venue-filter">Cinema</label>
        <select id="venue-filter" aria-label="Filtra per cinema">
          <option value="all">Tutte le sale</option>
        </select>
      </div>

      <div class="filter-dropdown">
        <label for="genre-filter">Genere</label>
        <select id="genre-filter" aria-label="Filtra per genere">
          <option value="all">Tutti i generi</option>
        </select>
      </div>
      <div class="filter-dropdown sort-control">
        <label for="movie-sort">Ordina per</label>
        <select id="movie-sort">
          <option value="release">Ultime uscite</option>
          <option value="added">Ultime aggiunte</option>
          <option value="next">Prossimo spettacolo</option>
          <option value="rating">Più votati</option>
          <option value="title">Titolo A–Z</option>
        </select>
      </div>
    </div>
    <details class="venue-preferences" id="venue-preferences">
      <summary>I miei cinema <span id="preferred-venue-count"></span></summary>
      <p>Scegli le sale che frequenti. Le ricorderemo su questo dispositivo.</p>
      <div class="venue-choice-grid" id="preferred-venues"></div>
      <button type="button" class="preference-apply" id="preferred-venues-apply">Mostra i miei cinema</button>
    </details>
  </div>
  <div class="controls-view" id="controls-per-film">
    <span class="view-hint">Scegli un film, poi la sala e l’orario.</span>
    <div class="schedule-layout-switch movie-layout-switch" role="group" aria-label="Visualizzazione dei film">
      <button class="layout-button active" id="movie-layout-grid" type="button" aria-pressed="true" data-movie-layout="grid">Griglia</button>
      <button class="layout-button" id="movie-layout-list" type="button" aria-pressed="false" data-movie-layout="list">Lista</button>
    </div>
  </div>

  <div class="controls-view" id="controls-per-day" hidden>
    <div class="days-strip-container">
      <span class="days-strip-label">Scegli la data:</span>
      <div class="days-nav-strip" id="days-nav-strip" role="tablist" aria-label="Seleziona giorno di programmazione"></div>
      <div class="schedule-layout-switch" role="group" aria-label="Visualizzazione della programmazione">
        <button class="layout-button active" id="day-layout-grid" type="button" aria-pressed="true" data-layout="grid">Griglia</button>
        <button class="layout-button" id="day-layout-list" type="button" aria-pressed="false" data-layout="list">Lista</button>
      </div>
    </div>
  </div>
</section>

<div class="schedule-meta-bar">
  <p id="result-summary" class="result-summary" aria-live="polite"><strong>{data.filmCount}</strong> film in cartellone <span>&middot;</span> <strong>{data.showCount}</strong> spettacoli totali</p>
  <div class="meta-right">
    <span id="updated-at" class="updated-at">{data.updatedLabel}</span>
    <button class="refresh-btn" id="refresh" type="button" title="Ricarica orari aggiornati" aria-label="Ricarica orari aggiornati">
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
      <span>Ricarica</span>
    </button>
  </div>
</div>

<div id="view-container">
  <section class="movies-catalog-grid" id="movies-grid" aria-label="Catalogo film in programmazione">{@html data.gridHtml}</section>
  <section class="film-list" id="film-list" aria-label="Programmazione orari per giorno" hidden></section>
</div>

<section class="empty-state" id="empty-state" hidden>
  <h2>Nessun film trovato</h2>
  <p id="empty-msg">Nessuna proiezione corrisponde ai filtri selezionati.</p>
  <button type="button" id="clear-filters">Azzera ricerca</button>
</section>

<section class="cinema-section" id="cinema" aria-labelledby="cinema-title">
  <div class="section-heading">
    <h2 id="cinema-title">Le sale</h2>
    <p class="section-note">Cosenza, Rende e Zumpano</p>
  </div>
  <div class="venue-directory" id="cinema-list" data-ssr>
    {#each data.venues as venue (venue.id)}
      <a class="venue-tile" href={venue.path}>
        <span class="venue-tile-name"><b>{venue.name}</b> <span aria-hidden="true">→</span></span>
        <span class="venue-tile-address">{[venue.address, venue.city || venue.location].filter(Boolean).join(' · ')}</span>
        <span class="venue-tile-today" data-venue-today={venue.id}></span>
        {#if venue.status === 'stale' || venue.status === 'unavailable'}
          <span class="venue-tile-today">{venue.status === 'stale' ? 'Dati non aggiornati' : 'Fonte non disponibile'}</span>
        {/if}
      </a>
    {/each}
  </div>
  <nav class="venue-shortcuts" aria-label="Guide ai cinema">
    <a href="/programmazione/oggi">Cinema oggi</a>
    <a href="/programmazione/stasera">Stasera</a>
    <a href="/programmazione/weekend">Nel weekend</a>
    <a href="/cinema/cosenza">Cinema a Cosenza</a>
    <a href="/cinema/rende">Cinema a Rende</a>
    <a href="/cinema">Indirizzi e telefoni</a>
  </nav>
  <details class="venue-source-note">
    <summary>Da dove arrivano gli orari?</summary>
    <p>Fuori programma confronta gli orari pubblicati dalle sale di Cosenza, Rende e Zumpano. È una guida indipendente: orari e disponibilità si confermano sulla biglietteria ufficiale del cinema.</p>
    <p>Se una fonte non risponde, manteniamo gli ultimi dati disponibili. Le date degli annunci senza orario sono in <a href="/prossimamente">Prossimamente</a>.</p>
  </details>
</section>

<div class="showtime-menu" id="showtime-menu" role="menu" aria-label="Azioni per questo orario" hidden>
  <div class="showtime-menu-head">
    <strong id="showtime-menu-time"></strong>
    <span id="showtime-menu-meta"></span>
  </div>
  <button class="showtime-menu-item" type="button" role="menuitem" data-time-action="open">
    <span class="showtime-menu-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
    </span>
    <span id="showtime-ticket-label">Biglietti per questo spettacolo</span>
    <svg class="menu-go" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
  </button>
  <button class="showtime-menu-item" type="button" role="menuitem" data-time-action="share">
    <span class="showtime-menu-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
    </span>
    <span>Condividi</span>
  </button>
  <button class="showtime-menu-item" type="button" role="menuitem" data-time-action="calendar">
    <span class="showtime-menu-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="7"></line><line x1="8" y1="2" x2="8" y2="7"></line><line x1="3" y1="10" x2="21" y2="10"></line><line x1="12" y1="13" x2="12" y2="19"></line><line x1="9" y1="16" x2="15" y2="16"></line></svg>
    </span>
    <span>Aggiungi evento al calendario</span>
  </button>
</div>


<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>

<noscript>I film e gli orari pubblicati sono consultabili anche senza JavaScript. I filtri interattivi e i salvati richiedono JavaScript.</noscript>

<style>
  .home-ctas { display: flex; flex-wrap: wrap; gap: 10px; }
  :global(.home-ctas .today-cta) { position: relative; justify-content: flex-start; gap: 12px; min-height: 58px; padding: 9px 14px 9px 10px; border-radius: 14px; text-align: left; transition: transform 160ms var(--ease), box-shadow 160ms ease, background-color 160ms ease; }
  :global(.home-ctas .today-cta:hover) { transform: translateY(-1px); box-shadow: 0 8px 22px rgb(0 0 0 / .18); border-color: var(--blue); background: var(--blue); color: var(--on-blue); }
  :global(.home-ctas .cta-icon) { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; background: rgb(255 255 255 / .16); }
  :global(.home-ctas .cta-text) { display: grid; gap: 1px; line-height: 1.15; }
  :global(.home-ctas .cta-text strong) { font-size: 15px; }
  :global(.home-ctas .cta-text small) { font-size: 12px; font-weight: 500; opacity: .85; }
  :global(.home-ctas .cta-arrow) { margin-left: 6px; font-size: 18px; transition: transform 160ms var(--ease); }
  :global(.home-ctas .today-cta:hover .cta-arrow) { transform: translateX(3px); }
  :global(.home-ctas .marathon-cta) { border-color: var(--line); background: var(--surface); color: var(--ink); }
  :global(.home-ctas .marathon-cta .cta-icon) { background: linear-gradient(135deg, #c25a1c, #8250c4); color: #fff; }
  :global(.home-ctas .marathon-cta:hover) { border-color: var(--ink); background: var(--surface); color: var(--ink); }
  /* Su mobile il link «Prossimamente» non sta più nell'header: qui è visibile. */
  :global(.home-ctas .soon-cta) { display: none; }
  @media (max-width: 699px) {
    :global(.home-ctas .soon-cta) { display: flex; grid-column: 1 / -1; }
    .home-ctas { display: grid; grid-template-columns: 1fr 1fr; align-self: stretch; gap: 8px; }
    :global(.home-ctas .today-cta) { padding: 8px 10px 8px 8px; gap: 9px; }
    :global(.home-ctas .cta-icon) { width: 32px; height: 32px; }
    :global(.home-ctas .cta-text small), :global(.home-ctas .cta-arrow) { display: none; }
  }
  .venue-directory { margin-top: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); overflow: hidden; }
  .venue-tile { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) auto; grid-template-areas: 'name today arrow' 'address today arrow'; align-content: center; align-items: center; gap: 2px 20px; min-height: 72px; padding: 12px 18px; }
  .venue-tile + .venue-tile { border-top: 1px solid var(--line); }
  .venue-tile:hover { background: var(--surface-alt); }
  .venue-tile:focus-visible { outline: 2px solid var(--focus); outline-offset: -3px; }
  .venue-tile-name { display: contents; }
  .venue-tile-name b { grid-area: name; font: 700 21px/1.2 var(--poster); text-transform: uppercase; }
  .venue-tile-name span { grid-area: arrow; color: var(--link); font-size: 18px; }
  .venue-tile-address { grid-area: address; color: var(--muted); font-size: 13px; }
  .venue-tile-today { grid-area: today; font-size: 13px; }
  .venue-tile-today:empty { display: none; }
  .venue-shortcuts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .venue-shortcuts a { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; font-size: 13px; font-weight: 600; }
  .venue-shortcuts a:hover { border-color: var(--link); color: var(--link); }
  @media (max-width: 640px) {
    .venue-tile { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'name arrow' 'address arrow' 'today arrow'; padding: 12px 14px; }
    .venue-tile-today { margin-top: 4px; }
  }
  .venue-source-note { margin-top: 16px; max-width: 720px; color: var(--muted); font-size: 13px; line-height: 1.6; }
  .venue-source-note summary { min-height: 44px; align-content: center; cursor: pointer; }
  .venue-source-note a { color: var(--link); text-decoration: underline; }
</style>
