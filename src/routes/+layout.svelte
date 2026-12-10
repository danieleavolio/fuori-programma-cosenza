<script lang="ts">
  import '@fontsource/barlow-condensed/700.css';
  import { page } from '$app/state';
  import { afterNavigate, onNavigate } from '$app/navigation';

  let { children } = $props();
  const isHome = $derived(page.url.pathname === '/');
  const current = (path: string) => (page.url.pathname.startsWith(path) ? 'page' : undefined);


  // Movimento di pagina uguale ovunque. Dove il browser supporta le view
  // transition tra documenti (Chrome, Safari 18.2+) ci pensa @view-transition in
  // styles.css. Altrove (Firefox, Safari più vecchi) la home e le altre pagine
  // senza router sono caricamenti completi: qui l'uscita e l'ingresso sono
  // simulati con due classi su <html> (fp-leave, fp-arrive). fp-intro tiene
  // accesa per un attimo la comparsa scaglionata dei blocchi.
  // Lo script è inline per girare anche sulla home, che non viene idratata.
  const pageMotion = `(function(){
    var d=document.documentElement;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var vt='onpagereveal' in window;
    var clear=function(c,ms){setTimeout(function(){d.classList.remove(c)},ms)};
    d.classList.add('fp-intro');clear('fp-intro',1100);
    if(vt){addEventListener('pagereveal',function(e){if(!e.viewTransition){d.classList.add('fp-arrive');clear('fp-arrive',400)}})}
    else{d.classList.add('fp-arrive');clear('fp-arrive',400);
      addEventListener('click',function(e){
        var a=e.target&&e.target.closest&&e.target.closest('a[href]');
        if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        if((a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
        var u=new URL(a.href,location.href);
        if(u.origin!==location.origin||(u.pathname===location.pathname&&u.search===location.search))return;
        e.preventDefault();d.classList.add('fp-leave');
        setTimeout(function(){location.assign(u.href)},150);
      });
      addEventListener('pageshow',function(e){if(e.persisted)d.classList.remove('fp-leave')});
    }
  })();`;

  // Mobile: la testata si ritira scorrendo giù e torna appena si risale (lo stile
  // è sotto, solo sotto i 700px). Inline per la stessa ragione di pageMotion.
  // Il limite in basso evita che il rimbalzo di iOS la faccia riapparire.
  const mastheadScroll = `(function(){
    var last=0;
    addEventListener('scroll',function(){
      var h=document.querySelector('.masthead');
      if(!h)return;
      var y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
      if(Math.abs(y-last)<8)return;
      h.classList.toggle('is-hidden',y>last&&y>h.offsetHeight);
      last=y;
    },{passive:true});
    // Barra delle sezioni scorrevole: la voce corrente deve essere in vista.
    window.fpNav=function(){
      var n=document.querySelector('.section-nav'),a=n&&n.querySelector('[aria-current]');
      if(n)n.scrollLeft=a?a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2:0;
    };
    addEventListener('DOMContentLoaded',window.fpNav);
  })();`;

  // Cambio pagina dal router: i blocchi della nuova pagina compaiono in sequenza.
  afterNavigate(({ from, to }) => {
    (window as Window & { fpNav?: () => void }).fpNav?.();
    if (!from || from.url.pathname === to?.url.pathname || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrapper = document.querySelector('.page-enter');
    wrapper?.classList.add('is-new');
    setTimeout(() => wrapper?.classList.remove('is-new'), 1100);
  });

  onNavigate((navigation) => {
    if (navigation.from?.url.pathname === navigation.to?.url.pathname
      || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return new Promise<void>((resolve) => {
      const transition = document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
      transition.types?.add('route');
      // Se si cambia pagina mentre la transizione è in corso le promise vengono
      // rifiutate (InvalidStateError): non è un errore da mostrare.
      for (const promise of [transition.ready, transition.updateCallbackDone, transition.finished]) promise.catch(() => {});
    });
  });
</script>

<svelte:head>
  {@html `<script>${pageMotion}</script>`}
  {@html `<script>${mastheadScroll}</script>`}
  <link rel="stylesheet" href="/styles.css?v=20261210c" />
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" sizes="any" />
  <link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192" />
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="application-name" content="Fuori programma" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Fuori programma" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="theme-color" content="#f5f5f5" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#15191e" media="(prefers-color-scheme: dark)" />
  <meta property="og:site_name" content="Fuori programma" />
  <meta property="og:locale" content="it_IT" />
  <link rel="preconnect" href="https://cdn.18tickets.net" />
</svelte:head>

<a class="skip-link" href="#programmazione">Vai alla programmazione</a>

<header class="masthead">
  <div class="masthead-brand">
    <a class="wordmark" href="/" data-sveltekit-reload aria-label="Fuori programma, home">
      <span class="mark">fp</span>
      <span class="wordmark-text">fuori<br />programma</span>
    </a>
    <span class="masthead-location">Cosenza e Rende</span>
  </div>

  <!-- Stessa barra in tutte le pagine: sulla home le prime due voci cambiano vista senza ricaricare. -->
  <nav class="view-switcher section-nav" aria-label="Programmazione">
    {#if isHome}
      <div class="view-tabs" role="tablist" aria-label="Modalità di visualizzazione">
        <button class="view-pill active" id="btn-view-movies" role="tab" aria-selected="true" data-view="movies">Per Film</button>
        <button class="view-pill" id="btn-view-schedule" role="tab" aria-selected="false" data-view="schedule">Per Giorno</button>
      </div>
    {:else}
      <a class="view-pill" href="/" data-sveltekit-reload>Per Film</a>
      <a class="view-pill" href="/?view=schedule" data-sveltekit-reload>Per Giorno</a>
    {/if}
    <a class="view-pill section-pill" href="/prossimamente" aria-current={current('/prossimamente')}>Prossimamente</a>
    <a class="view-pill section-pill" href="/maratona" aria-current={current('/maratona')}>Maratona</a>
    <a class="view-pill section-pill" href="/cinema" aria-current={current('/cinema')}>Cinema</a>
  </nav>

  <div class="masthead-actions">
    <nav class="masthead-links" aria-label="Sezioni">
      <a class="top-link coming-soon-link" href="/prossimamente" aria-current={current('/prossimamente')}>Prossimamente</a>
      <a class="top-link" href="/maratona" aria-current={current('/maratona')}>Maratona</a>
      <a class="top-link" href="/cinema" aria-current={current('/cinema')}>Cinema</a>
    </nav>
    <a class="fav-badge-btn history-btn" href="/archivio" aria-label="Film passati, non più in sala" title="Film passati" aria-current={current('/archivio')}>
      <svg class="icon-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l3 2"></path></svg>
    </a>
    <a class="calendar-btn newsletter-link" href="/newsletter" aria-label="Newsletter: ricevi le novità via mail" aria-current={current('/newsletter')}>
      <svg class="icon-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 7l9 6 9-6"></path></svg>
      <span class="calendar-label">Newsletter</span>
    </a>
    {#if isHome}
      <button class="fav-badge-btn" id="fav-toggle-btn" type="button" aria-label="Film salvati" title="Film salvati" aria-pressed="false">
        <svg class="icon-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
        <span class="fav-count" id="fav-count">0</span>
      </button>
    {:else}
      <a class="fav-badge-btn" href="/?view=favorites" data-sveltekit-reload aria-label="Film salvati" title="Film salvati">
        <svg class="icon-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
      </a>
    {/if}
  </div>
</header>

<main id="programmazione">
  {#key page.url.pathname}
    <div class="page-enter">
      {@render children()}
    </div>
  {/key}
</main>

<footer>
  <div class="footer-top">
    <span class="footer-mark">fuori programma</span>
    <a class="footer-report" href="mailto:danieleavolio14@gmail.com?subject=Segnalazione%20Fuori%20Programma">Segnala un errore &rarr;</a>
  </div>
  <nav class="footer-nav" aria-label="Guide e cinema">
    <div>
      <h2>Programmazione</h2>
      <a href="/programmazione/oggi">Cinema oggi</a>
      <a href="/programmazione/stasera">Cinema stasera</a>
      <a href="/programmazione/weekend">Cinema nel weekend</a>
      <a href="/prossimamente">Prossimamente</a>
      <a href="/archivio">Film passati</a>
      <a href="/newsletter">Newsletter</a>
    </div>
    <div>
      <h2>Cinema a Cosenza e Rende</h2>
      <a href="/cinema">Tutti i cinema</a>
      <a href="/cinema/cosenza">Cinema a Cosenza</a>
      <a href="/cinema/rende">Cinema a Rende</a>
      <a href="/cinema/citrigno">Cinema Citrigno</a>
      <a href="/cinema/cinema-teatro-italia">Cinema Teatro Italia</a>
    </div>
    <div>
      <h2>Altre sale</h2>
      <a href="/cinema/garden">Cinema Garden, Rende</a>
      <a href="/cinema/unical">Unical Cinema, Arcavacata</a>
      <a href="/cinema/andromeda-river">Andromeda River, Zumpano</a>
      <a href="/maratona">Maratona di film</a>
    </div>
  </nav>
</footer>

<style>
  /* Movimento: ingresso e uscita di pagina senza view transition tra documenti,
     comparsa scaglionata dei blocchi, stati hover/premuto con transizione. */
  @keyframes -global-fp-rise { from { opacity: 0; transform: translateY(14px); } }
  @media (prefers-reduced-motion: no-preference) {
    :global(html.fp-arrive .page-enter) { animation: page-arrive 280ms var(--ease) both; }
    :global(html.fp-leave main) { opacity: 0; transform: translateY(-6px); transition: opacity 150ms ease, transform 150ms var(--ease); }
    /* Il primo caricamento accende fp-intro su <html>; ai cambi pagina del router
       il wrapper nuovo .page-enter riceve is-new (la classe su <html> a metà
       transizione fa abortire la view transition). */
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new) > *),
    :global(:is(html.fp-intro, .page-enter.is-new) :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block) > *) {
      animation: fp-rise 420ms var(--ease) both;
      animation-delay: calc(var(--fp-i, 0) * 55ms);
    }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(1)) { --fp-i: 0; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(2)) { --fp-i: 1; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(3)) { --fp-i: 2; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(4)) { --fp-i: 3; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(5)) { --fp-i: 4; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(6)) { --fp-i: 5; }
    :global(:is(html.fp-intro .page-enter, .page-enter.is-new, html.fp-intro :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block), .page-enter.is-new :is(.movies-catalog-grid, .movies-catalog, .hub-grid, .airing-grid, .posters, .cinema-section, .venue-schedule-block)) > :nth-child(n + 7)) { --fp-i: 6; }
    /* Anche gli stati hover/premuto/focus si muovono invece di scattare. */
    :global(a), :global(button), :global(summary), :global(label.chip span), :global(.movie-catalog-card), :global(.venue-card), :global(.airing-item) {
      transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, box-shadow 200ms ease, transform 160ms var(--ease), opacity 160ms ease;
    }
    :global(button:active:not(:disabled)), :global(a.today-cta:active), :global(a.film-action:active), :global(summary:active) { transform: scale(.97); }
    @media (hover: hover) {
      :global(.venue-card:hover), :global(.airing-item:hover) { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(0, 0, 0, .08); }
      :global(.movie-catalog-card:hover) { box-shadow: 0 6px 18px rgba(0, 0, 0, .08); }
    }
  }
  @media (max-width: 699px) and (prefers-reduced-motion: no-preference) {
    :global(.masthead) { transition: transform 220ms var(--ease); }
  }
  :global(.masthead .newsletter-link) { border-color: #c9321f; }
  :global(.masthead .newsletter-link .calendar-label) { display: inline; }
  :global(:root) { --poster: 'Barlow Condensed', 'Arial Narrow', var(--display); }
  /* Header: link di sezione come testo, azioni come pulsanti-icona. */
  :global(.masthead .view-switcher) { border-radius: 10px; }
  :global(.masthead .view-pill) { border-radius: 8px; }
  :global(.masthead .view-tabs) { display: contents; }
  :global(.masthead a.view-pill) { display: inline-flex; align-items: center; justify-content: center; }
  :global(.masthead .masthead-actions) { gap: 6px; }
  :global(.masthead .masthead-links) { display: flex; align-items: center; gap: 2px; margin-right: 6px; }
  :global(.masthead .masthead-actions .top-link) { border: 0; border-radius: 8px; background: transparent; padding: 7px 11px; font-size: 13px; color: var(--muted); }
  :global(.masthead .masthead-actions .top-link:hover) { background: var(--green); color: var(--ink); }
  :global(.masthead .masthead-actions .top-link[aria-current='page']) { color: var(--ink); box-shadow: inset 0 -2px 0 var(--ink); border-radius: 8px 8px 2px 2px; }
  :global(.masthead .masthead-actions .calendar-btn), :global(.masthead .masthead-actions .fav-badge-btn) { border-radius: 10px; }
  :global(.masthead .masthead-actions .history-btn[aria-current='page']) { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  /* Footer: link interni alle guide e alle sale, in colonne sotto i titoli. */
  :global(footer) { flex-direction: column; align-items: stretch; gap: 18px; padding-top: 24px; padding-bottom: 24px; }
  :global(footer .footer-top) { display: flex; align-items: center; gap: 12px; }
  :global(footer .footer-report) { min-height: 44px; display: inline-flex; align-items: center; margin-left: auto; font-size: 11px; font-weight: 700; }
  :global(footer .footer-nav) { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 18px 24px; }
  :global(footer .footer-nav div) { display: flex; flex-direction: column; gap: 2px; }
  :global(footer .footer-nav h2) { margin: 0 0 4px; color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
  :global(footer .footer-nav a) { min-height: 32px; display: inline-flex; align-items: center; font-size: 13px; color: var(--ink); }
  :global(footer .footer-nav a:hover) { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  @media (max-width: 1100px) {
    :global(.masthead .masthead-location), :global(.masthead .calendar-label) { display: none; }
  }
  /* Con l'icona della cronologia l'header è al limite tra tablet e desktop stretto. */
  @media (min-width: 700px) and (max-width: 899px) {
    :global(.masthead .masthead-links) { margin-right: 0; }
    :global(.masthead .masthead-actions .top-link) { padding: 7px 7px; }
    :global(.masthead .masthead-actions) { gap: 4px; }
    :global(.masthead .masthead-links a[href='/cinema']) { display: none; }
  }
  /* I pulsanti Griglia/Lista seguono lo stesso raggio dello switcher dell'header. */
  :global(.schedule-layout-switch) { border-radius: 10px; padding: 2px; overflow: hidden; }
  :global(.schedule-layout-switch .layout-button) { border-radius: 8px; }
  :global(.airing-now) { border-radius: 14px; overflow: hidden; }
  :global(.masthead a.view-pill.section-pill) { display: none; }
  /* Mobile: riga 1 = logo + icone; riga 2 = switcher (home) o sezioni (pagine
     interne), scorrevole e con la sezione corrente evidenziata. Prima il link
     "Prossimamente" andava a capo e lo switcher delle pagine interne non
     aveva nessuna voce attiva. */
  @media (max-width: 699px) {
    :global(.masthead) { align-items: center; }
    /* Resta sticky, si sposta solo con transform: il contenuto non salta.
       Con il focus da tastiera dentro resta visibile. */
    :global(.masthead.is-hidden:not(:has(:focus-visible))) { transform: translateY(-100%); }
    :global(.masthead .masthead-brand) { flex: 1 1 auto; min-width: 0; }
    :global(.masthead .masthead-links) { display: none; }
    :global(.masthead .masthead-actions) { flex: 0 0 auto; margin-left: 0; }
    :global(.masthead .view-switcher) { flex: 1 0 100%; }
    :global(.masthead .section-nav) { overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
    :global(.masthead .section-nav::-webkit-scrollbar) { display: none; }
    /* Sfumatura sul bordo destro: fa capire che la barra scorre. Lo spazio in
       coda evita che resti sfumata l'ultima voce. */
    :global(.masthead .section-nav) { padding-right: 28px; }
    :global(.masthead .section-nav) { mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
    :global(.masthead .section-nav .view-pill) { flex: 0 0 auto; padding-inline: 14px; white-space: nowrap; }
    :global(.masthead .section-nav .view-pill.section-pill) { display: inline-flex; }
    :global(.masthead .section-nav .view-pill[aria-current='page']) { background: var(--ink); color: var(--on-ink); }
  }
</style>
