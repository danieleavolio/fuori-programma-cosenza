<script lang="ts">
  import Seo from '../../../lib/Seo.svelte';
  let { data } = $props();
  const view = $derived({
    ok: { kicker: 'Iscrizione confermata', title: 'Sei in lista', text: 'Da ora riceverai le novità dei cinema che hai scelto. In ogni mail trovi il link per cambiare scelte o annullare.', href: '/programmazione/oggi', action: 'Guarda cosa danno oggi' },
    invalid: { kicker: 'Link scaduto', title: 'Questo biglietto non vale più', text: 'Il link non è valido o è scaduto. Iscriviti di nuovo e te ne mandiamo uno nuovo.', href: '/newsletter', action: 'Iscriviti di nuovo' },
    error: { kicker: 'Qualcosa è andato storto', title: 'Iscrizione non completata', text: 'Riprova ad aprire il link della mail fra qualche minuto.', href: '/', action: 'Vai alla programmazione' }
  }[data.status]);
</script>

<Seo title="Conferma iscrizione alla newsletter" description="Conferma dell’iscrizione alla newsletter di Fuori programma." canonical={data.canonical} robots="noindex, nofollow" />

<section class="confirm" role="status" aria-labelledby="page-title">
  <div class="mark" class:ok={data.status === 'ok'} aria-hidden="true">
    <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      {#if data.status === 'ok'}<path d="M5 12.5l4.5 4.5L19 7.5" />{:else}<path d="M12 7v6M12 17h.01" />{/if}
    </svg>
  </div>
  <p class="kicker">{view.kicker}</p>
  <h1 id="page-title">{view.title}</h1>
  <p class="text">{view.text}</p>
  <a class="action" href={view.href}>{view.action}</a>
  {#if data.status === 'ok'}<a class="more" href="/prossimamente">Oppure scopri i film in arrivo</a>{/if}
</section>

<style>
  .confirm { max-width: 520px; margin: 32px auto; padding: 36px 24px 28px; display: flex; flex-direction: column; align-items: center; text-align: center; border: 1px solid var(--line); border-radius: 16px; background: var(--surface); }
  .mark { display: grid; place-items: center; width: 68px; height: 68px; margin-bottom: 18px; border-radius: 50%; border: 2px solid var(--line); color: var(--muted); }
  .mark.ok { border-color: transparent; background: #c9321f; color: #fff; }
  .kicker { margin: 0 0 6px; color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
  h1 { margin: 0 0 10px; font: 700 clamp(34px, 10vw, 48px)/1.05 var(--poster); text-transform: uppercase; text-wrap: balance; }
  .text { margin: 0 0 24px; max-width: 40ch; color: var(--muted); font-size: 15px; line-height: 1.6; }
  .action { min-height: 48px; display: inline-flex; align-items: center; padding: 10px 24px; border-radius: 10px; background: #c9321f; color: #fff; font: 700 19px var(--poster); letter-spacing: .04em; text-transform: uppercase; }
  .action:focus-visible, .more:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .more { margin-top: 14px; min-height: 32px; font-size: 13px; color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
</style>
