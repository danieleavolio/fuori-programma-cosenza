<script lang="ts">
  import { DEFAULT_PREFS, FREQUENCIES, FREQUENCY_LABELS, TYPES, TYPE_LABELS, WEEKDAYS } from './core.mjs';
  type Venue = { id: string; name: string; location: string };
  let { venues, venuesSelected, types, frequency, days }: {
    venues: Venue[]; venuesSelected: string[]; types: string[]; frequency: string; days: number[];
  } = $props();
  const selectedDays = $derived(days.length ? days : DEFAULT_PREFS.days);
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
  <legend>3. Quando?</legend>
  <div class="options">
    {#each FREQUENCIES as option (option)}
      <label class="option"><input type="radio" name="frequenza" value={option} checked={frequency === option} /><span>{FREQUENCY_LABELS[option as keyof typeof FREQUENCY_LABELS]}</span></label>
    {/each}
  </div>
  <div class="days" role="group" aria-label="Giorni in cui ricevere la mail">
    {#each WEEKDAYS as day (day.id)}
      <label class="day"><input type="checkbox" name="giorno" value={day.id} checked={selectedDays.includes(day.id)} /><span aria-hidden="true">{day.short}</span><span class="sr">{day.name}</span></label>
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
  .days { display: none; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-top: 8px; }
  .group:has(input[value='days']:checked) .days { display: grid; }
  .day { position: relative; min-height: 44px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); font-size: 13px; cursor: pointer; }
  .day input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  .day:has(input:checked) { border-color: var(--blue); background: var(--blue); color: #fff; font-weight: 700; }
  .day:has(input:focus-visible) { outline: 2px solid var(--focus); outline-offset: 2px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .hint { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
</style>
