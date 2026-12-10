<script lang="ts">
  type VenueSummary = {
    id: string; name: string; path: string; address?: string; city?: string; phone?: string; phoneHref?: string;
    mapsUrl?: string; features: string[]; filmCount: number; nextLabel: string;
    posters?: { title: string; poster: string }[];
  };
  let { venue }: { venue: VenueSummary } = $props();
</script>

<article class="venue-card">
  <h3><a href={venue.path}>{venue.name}</a></h3>
  <p class="venue-card-address">{[venue.address, venue.city].filter(Boolean).join(' · ')}</p>
  {#if venue.features.length}
    <div class="venue-card-features">{#each venue.features as feature (feature)}<span>{feature}</span>{/each}</div>
  {/if}
  {#if venue.posters?.length}
    <a class="venue-card-posters" href={venue.path} aria-label={`Film in programma: ${venue.posters.map((film) => film.title).join(', ')}`}>
      {#each venue.posters as film (film.title)}<img src={film.poster} alt="" width="52" height="78" loading="lazy" />{/each}
    </a>
  {/if}
  <p class="venue-card-status">
    {#if venue.filmCount}{venue.nextLabel} · {venue.filmCount} film in programmazione{:else}Nessuno spettacolo pubblicato al momento{/if}
  </p>
  <div class="venue-card-links">
    <a class="primary" href={venue.path}>Film e orari →</a>
    {#if venue.mapsUrl}<a href={venue.mapsUrl} target="_blank" rel="noopener">Indicazioni ↗</a>{/if}
    {#if venue.phone}<a href={`tel:${venue.phoneHref || venue.phone}`}>{venue.phone}</a>{/if}
  </div>
</article>

<style>
  .venue-card { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
  .venue-card h3 { margin: 0; font: 700 26px/1.1 var(--poster); text-transform: uppercase; }
  .venue-card-posters { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin-top: 4px; }
  .venue-card-posters img { width: 100%; height: auto; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 5px; }
  .venue-card h3 a:hover { color: var(--link); }
  .venue-card p { margin: 0; }
  .venue-card-address { color: var(--muted); font-size: 13px; line-height: 1.5; }
  .venue-card-features { display: flex; flex-wrap: wrap; gap: 4px; }
  .venue-card-features span { padding: 2px 7px; border: 1px solid var(--line); background: var(--paper); color: var(--muted); font-size: 10px; letter-spacing: .04em; text-transform: uppercase; }
  .venue-card-status { font-size: 13px; font-weight: 700; }
  .venue-card-links { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: auto; padding-top: 6px; font-size: 12px; font-weight: 600; }
  .venue-card-links a { min-height: 32px; display: inline-flex; align-items: center; text-decoration: underline; text-underline-offset: 3px; }
  .venue-card-links a.primary { color: var(--link); }
</style>
