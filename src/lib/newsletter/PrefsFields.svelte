<script lang="ts">
  import { FREQUENCIES, FREQUENCY_LABELS, TYPES, TYPE_LABELS } from './core.mjs';
  type Venue = { id: string; name: string; location: string };
  let { venues, venuesSelected, types, frequency }: {
    venues: Venue[]; venuesSelected: string[]; types: string[]; frequency: string;
  } = $props();
</script>

<fieldset class="group">
  <legend>1. Quali cinema?</legend>
  <div class="venue-choice-grid">
    {#each venues as venue (venue.id)}
      <label class="venue-choice">
        <input type="checkbox" name="cinema" value={venue.id} checked={venuesSelected.includes(venue.id)} />
        <span><strong>{venue.name}</strong><small>{venue.location}</small></span>
      </label>
    {/each}
  </div>
</fieldset>

<fieldset class="group">
  <legend>2. Cosa vuoi ricevere?</legend>
  <div class="options">
    {#each TYPES as type (type)}
      <label class="option"><input type="checkbox" name="tipo" value={type} checked={types.includes(type)} /><span>{TYPE_LABELS[type as keyof typeof TYPE_LABELS]}</span></label>
    {/each}
  </div>
</fieldset>

<fieldset class="group">
  <legend>3. Ogni quanto?</legend>
  <div class="options">
    {#each FREQUENCIES as option (option)}
      <label class="option"><input type="radio" name="frequenza" value={option} checked={frequency === option} /><span>{FREQUENCY_LABELS[option as keyof typeof FREQUENCY_LABELS]}</span></label>
    {/each}
  </div>
  <p class="hint">Non mandiamo mai mail vuote: se non c’è niente di nuovo, non ricevi nulla.</p>
</fieldset>

<style>
  .group { margin: 0 0 18px; padding: 0; border: 0; min-width: 0; }
  legend { margin: 0 0 8px; padding: 0; font-size: 14px; font-weight: 700; }
  .options { display: grid; gap: 8px; }
  .option { min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); font-size: 13px; cursor: pointer; }
  .option:has(input:checked) { border-color: var(--link); background: var(--surface-alt); }
  .option input { width: 18px; height: 18px; margin: 0; flex: 0 0 auto; accent-color: var(--blue); }
  .hint { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
</style>
