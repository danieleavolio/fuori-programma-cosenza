<script lang="ts">
  let { email = '' } = $props();
</script>

<section class="booth" role="status">
  <div class="slot" aria-hidden="true"></div>
  <div class="chute">
    <div class="ticket">
      <div class="main">
        <span class="brand">Fuori programma</span>
        <h1 id="page-title">Biglietto emesso</h1>
        <p class="film"><span>Spettacolo</span>Tutte le prossime uscite</p>
        <dl>
          <div><dt>Sala</dt><dd>La tua posta</dd></div>
          <div><dt>Fila</dt><dd>1</dd></div>
          <div><dt>Prezzo</dt><dd>€ 0,00</dd></div>
        </dl>
      </div>
      <div class="stub" aria-hidden="true"><span>Ingresso 1</span><i></i></div>
      <span class="stamp" aria-hidden="true">Da convalidare</span>
    </div>
  </div>
  <p class="next">Convalidalo dal link che ti abbiamo mandato{email ? ' a ' : ''}<strong>{email}</strong>.</p>
  <p class="hint">Non c’è? Guarda nello spam. Il link vale 3 giorni.</p>
  <a href="/">Torna ai film</a>
</section>

<style>
  .booth { --print: "Courier Prime", "Courier New", ui-monospace, monospace; max-width: 420px; margin: 0 auto; padding: 48px 0 40px; text-align: center; }
  .slot { position: relative; z-index: 1; height: 14px; border-radius: 999px; background: var(--ink); box-shadow: inset 0 -4px 0 rgba(0, 0, 0, .35); }
  /* Il biglietto esce dalla fessura: tutto ciò che sta sopra resta nascosto. */
  .chute { margin-top: -7px; padding: 0 14px 34px; clip-path: inset(0 -40px -60px); }
  .ticket { position: relative; display: flex; background: #faf7ed; color: #17191f; border-radius: 0 0 14px 14px; filter: drop-shadow(0 14px 18px rgba(0, 0, 0, .22)); transform-origin: 50% 0; animation: print 1.7s cubic-bezier(.3, .55, .25, 1) .15s both, swing 1.5s ease-in-out 1.55s both; }
  .main { flex: 1; min-width: 0; padding: 26px 16px 24px; }
  .stub { position: relative; display: flex; justify-content: center; gap: 6px; width: 74px; padding: 22px 0 20px; border-left: 2px dashed #c9bfa2; }
  /* Tacche dello strappo, in fondo alla linea tratteggiata. */
  .stub::after { content: ''; position: absolute; left: -11px; bottom: -10px; width: 20px; height: 20px; border-radius: 50%; background: var(--paper); }
  .stub span { writing-mode: vertical-rl; text-align: center; font: 700 11px var(--print); letter-spacing: .18em; text-transform: uppercase; }
  .stub i { width: 26px; background: repeating-linear-gradient(#17191f 0 2px, transparent 2px 4px, #17191f 4px 5px, transparent 5px 8px, #17191f 8px 11px, transparent 11px 13px); }
  .film { margin: 0; padding: 10px 0; border-block: 1px solid #ddd4ba; font: 700 15px/1.35 var(--print); text-transform: uppercase; }
  .film span, dt { display: block; margin-bottom: 2px; color: #7a7464; font: 400 10px var(--print); letter-spacing: .16em; text-transform: uppercase; }
  dl { display: flex; justify-content: space-between; gap: 8px; margin: 10px 0 0; }
  dd { margin: 0; font: 700 13px var(--print); text-transform: uppercase; white-space: nowrap; }
  .brand { display: block; color: #c9321f; font-size: 11px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; }
  h1 { margin: 10px 0; font-family: var(--poster); font-size: clamp(30px, 9vw, 42px); line-height: 1.05; text-transform: uppercase; }
  .stamp { position: absolute; right: 56px; bottom: -22px; padding: 4px 12px; border: 3px solid #c9321f; border-radius: 6px; background: #faf7ed; color: #c9321f; font: 700 17px var(--poster); letter-spacing: .08em; text-transform: uppercase; transform: rotate(-9deg); animation: stamp .5s cubic-bezier(.34, 1.4, .64, 1) 2.3s both; }
  .next { margin: 0 0 6px; font-size: 16px; line-height: 1.5; overflow-wrap: anywhere; }
  .hint { margin: 0 0 18px; color: var(--muted); font-size: 13px; }
  a { display: inline-block; min-height: 44px; line-height: 44px; color: var(--link); }
  .next, .hint, a { animation: show .8s ease-out 2.4s both; }
  @keyframes print { from { transform: translateY(-105%); } to { transform: none; } }
  @keyframes swing { 0%, 100% { rotate: 0deg; } 28% { rotate: 1.6deg; } 58% { rotate: -.8deg; } 82% { rotate: .3deg; } }
  @keyframes stamp { from { opacity: 0; transform: rotate(-9deg) scale(2.4); } }
  @keyframes show { from { opacity: 0; transform: translateY(6px); } }
  @media (prefers-reduced-motion: reduce) { .ticket, .stamp, .next, .hint, a { animation: none; } }
</style>
