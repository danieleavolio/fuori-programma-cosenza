<script lang="ts">
  import Breadcrumb from '../../lib/Breadcrumb.svelte';
  import JsonLd from '../../lib/JsonLd.svelte';
  import Seo from '../../lib/Seo.svelte';
  import VenueCard from '../../lib/VenueCard.svelte';
  let { data } = $props();
  const names = $derived(data.groups.flatMap((group: any) => group.venues.map((venue: any) => venue.name)));
</script>

<Seo title="Cinema a Cosenza, Rende e Zumpano: elenco delle sale" description="Tutti i cinema di Cosenza, Rende e Zumpano: indirizzi, telefoni e programmazione di Citrigno, Teatro Italia, Garden, Unical Cinema e Andromeda River." canonical={data.canonical} image={data.ogImage} imageAlt="Cinema a Cosenza, Rende e Zumpano: elenco delle sale su Fuori programma" />
<svelte:head>
  <JsonLd schema={data.schema} />
</svelte:head>

<div class="hub-page">
<Breadcrumb schema={data.crumb.schema} trail={data.crumb.trail} />
<section class="page-heading hub-heading" aria-labelledby="page-title">
  <h1 id="page-title">Cinema a Cosenza, Rende e Zumpano</h1>
  <p>Le sale della zona con indirizzo, telefono e programmazione: {data.venueCount} cinema tra Cosenza, Rende e Zumpano, dal centro città al campus universitario di Arcavacata. Scegli una sala per vedere film e orari, oppure confronta tutto in <a href="/programmazione/oggi">Cinema oggi</a>.</p>
</section>

{#each data.groups as group (group.city.id)}
  <section class="cinema-section" aria-labelledby={`city-${group.city.id}`}>
    <div class="section-heading">
      <h2 id={`city-${group.city.id}`}>Cinema a {group.city.name}</h2>
      <a class="section-note city-link" href={`/cinema/${group.city.id}`}>Guida ai cinema di {group.city.name} →</a>
    </div>
    <div class="hub-grid">
      {#each group.venues as venue (venue.id)}<VenueCard {venue} />{/each}
    </div>
  </section>
{/each}

<section class="cinema-section" aria-labelledby="faq-title">
  <div class="section-heading"><h2 id="faq-title">Domande frequenti</h2></div>
  <dl class="hub-faq">
    <dt>Quanti cinema ci sono a Cosenza e Rende?</dt>
    <dd>Fuori programma segue {data.venueCount} sale: {names.join(', ')}. Citrigno e Cinema Teatro Italia sono a Cosenza, Garden e Unical Cinema a Rende, Andromeda River a Zumpano.</dd>
    <dt>Dove trovo gli orari di oggi?</dt>
    <dd>Nella pagina <a href="/programmazione/oggi">Cinema oggi a Cosenza e Rende</a>; per la sera c’è <a href="/programmazione/stasera">Cinema stasera</a> e per il fine settimana <a href="/programmazione/weekend">Cinema nel weekend</a>.</dd>
    <dt>Come compro i biglietti?</dt>
    <dd>Da ogni scheda cinema e da ogni orario si arriva alla biglietteria ufficiale della sala. Fuori programma è una guida indipendente e non vende biglietti.</dd>
    <dt>Posso vedere più film nella stessa serata?</dt>
    <dd>Sì: la <a href="/maratona">Maratona</a> propone le combinazioni di spettacoli compatibili tra loro, anche in sale diverse.</dd>
    <dt>Come seguo il cinema che frequento?</dt>
    <dd>Con la <a href="/newsletter">newsletter</a> ricevi una mail quando un film arriva nelle sale che scegli.</dd>
  </dl>
</section>
</div>

<style>
  .hub-page :global(h1), .hub-page .section-heading h2 { font-family: var(--poster); font-weight: 700; text-transform: uppercase; line-height: 1.05; }
  .hub-page :global(h1) { font-size: clamp(34px, 8vw, 48px); }
  .hub-page .section-heading h2 { font-size: 26px; }
  .hub-heading { flex-direction: column; align-items: flex-start; gap: 8px; }
  .hub-heading p { max-width: 780px; line-height: 1.65; }
  .hub-heading a, .hub-faq a { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  .hub-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; margin-top: 14px; }
  a.city-link { min-height: 32px; display: inline-flex; align-items: center; color: var(--link); font-size: 12px; font-weight: 600; }
  .hub-faq { margin: 14px 0 0; display: grid; gap: 4px; max-width: 820px; }
  .hub-faq dt { margin-top: 12px; font-weight: 700; }
  .hub-faq dd { margin: 0; line-height: 1.65; font-size: 14px; }
</style>
