// Testo e HTML delle mail. Solo dati presi dal sito: niente voti, prezzi o
// disponibilità inventati. HTML semplice con stili inline, più versione testo.

export const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Identità «biglietto del cinema»: carta crema, inchiostro, rosso sala.
const INK = '#17191f';
const MUTED = '#62646c';
const LINE = '#e6dfca';
const PAPER = '#faf7ed';
const RED = '#c9321f';
const NIGHT = '#0e1016';
const HEAD = "'Barlow Condensed','Arial Narrow','Roboto Condensed','Helvetica Neue',Arial,sans-serif";
const SANS = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function shell({ origin, preheader, body, footer }) {
  // La data nell'URL evita che i client mail tengano in cache il banner vecchio.
  const banner = `${origin}/og/newsletter-banner.jpg?v=${new Date().toISOString().slice(0, 10)}`;
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Fuori programma</title></head>
<body style="margin:0;padding:0;background:${NIGHT};color:${INK};font-family:${SANS};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<div style="background:${NIGHT};padding:20px 10px;">
<div style="max-width:560px;margin:0 auto;">
  <a href="${esc(origin)}" style="display:block;"><img src="${esc(banner)}" width="560" alt="Fuori programma · il cinema a Cosenza e Rende" style="display:block;width:100%;height:auto;border:0;border-radius:14px 14px 0 0;color:${PAPER};font-family:${HEAD};font-size:24px;"></a>
  <div style="background:${PAPER};border-radius:0 0 14px 14px;padding:26px 22px;">
    ${body}
  </div>
  <p style="margin:16px 8px 0;font-size:12px;line-height:1.6;color:#9aa0ad;text-align:center;">${footer}</p>
</div></div></body></html>`;
}

const button = (href, label) =>
  `<p style="margin:24px 0;text-align:center;"><a href="${esc(href)}" style="display:inline-block;background:${RED};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:15px 26px;border-radius:999px;">${esc(label)}</a></p>`;

const kicker = (label) =>
  `<p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:${RED};">${esc(label)}</p>`;

const title = (text, size = 28) =>
  `<h1 style="margin:0 0 12px;font-family:${HEAD};text-transform:uppercase;font-weight:700;font-size:${size}px;line-height:1.2;color:${INK};">${esc(text)}</h1>`;

export function renderConfirmEmail({ confirmUrl, origin, venueNames, typeLabels, frequencyLabel }) {
  const rows = [
    ['Sale', venueNames.join(', ')],
    ['In programma', typeLabels.join(', ')],
    ['Quando', frequencyLabel]
  ];
  const intro = 'Manca solo un clic: conferma l’indirizzo e le novità dei cinema di Cosenza e Rende ti trovano da sole.';
  const outro = 'Il link vale 3 giorni. Se non sei stato tu, ignora questa mail: senza conferma non riceverai nulla.';
  const html = shell({
    origin,
    preheader: 'Conferma l’iscrizione: il tuo posto è quasi riservato.',
    body: `${kicker('Ultimo passo prima dei titoli di testa')}
    ${title('Il tuo posto è quasi riservato')}
    <p style="margin:0;font-size:15px;line-height:1.6;">${esc(intro)}</p>
    ${button(confirmUrl, 'Conferma e prendi posto')}
    <div style="border:2px dashed ${LINE};border-radius:12px;background:#ffffff;padding:6px 18px 12px;">
      <p style="margin:10px 0 4px;font-family:${HEAD};text-transform:uppercase;font-weight:700;font-size:16px;">🎟️ Il tuo biglietto</p>
      ${rows.map(([name, value]) => `<p style="margin:10px 0 0;font-size:14px;line-height:1.5;"><span style="display:block;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${MUTED};">${esc(name)}</span>${esc(value)}</p>`).join('')}
    </div>
    <p style="margin:18px 0 0;font-size:14px;line-height:1.6;">Niente venti minuti di pubblicità prima dell’inizio, promesso: scriviamo solo quando c’è qualcosa da vedere. 🍿</p>
    <p style="margin:14px 0 0;font-size:12px;line-height:1.55;color:${MUTED};">${esc(outro)}</p>`,
    footer: `Fuori programma · <a href="${esc(origin)}" style="color:#9aa0ad;">${esc(origin.replace(/^https:\/\//, ''))}</a>`
  });
  const text = ['Il tuo posto è quasi riservato', '', intro, `Conferma qui: ${confirmUrl}`, '',
    ...rows.map(([name, value]) => `${name}: ${value}`), '', outro].join('\n');
  return { subject: 'Conferma l’iscrizione a Fuori programma', html, text };
}

// Scheda di un film: locandina a sinistra, titolo e una riga per cinema.
function card(item, compact) {
  const width = compact ? 56 : 104;
  const poster = item.poster
    ? `<td width="${width}" valign="top" style="padding:0 14px 0 0;"><a href="${esc(item.url)}"><img src="${esc(item.poster)}" width="${width}" alt="" style="display:block;width:${width}px;height:auto;border-radius:6px;"></a></td>`
    : '';
  const rows = item.rows.map((row) => `<div style="margin-top:6px;font-size:13px;line-height:1.5;"><strong>${esc(row.venue)}</strong><span style="color:${MUTED};"> · ${esc(row.detail)}</span></div>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:12px;background:#ffffff;border:1px solid ${LINE};border-radius:12px;"><tr><td style="padding:12px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>${poster}
      <td valign="top">
        <a href="${esc(item.url)}" style="color:${INK};font-family:${HEAD};font-weight:700;font-size:${compact ? 16 : 20}px;line-height:1.25;text-decoration:none;">${esc(item.title)}</a>
        ${item.meta ? `<div style="margin-top:4px;font-size:12px;line-height:1.5;color:${MUTED};">${esc(item.meta)}</div>` : ''}
        ${rows}
      </td>
    </tr></table>
  </td></tr></table>`;
}

/**
 * sections: [{ title, kicker, compact, items: [{ title, url, poster, meta, rows: [{ venue, detail }] }] }]
 */
export function renderDigest({ sections, origin, manageUrl, unsubscribeUrl, subject, preheader }) {
  const body = sections.map((section, index) => `
    <div style="${index ? `margin-top:30px;border-top:2px dashed ${LINE};padding-top:24px;` : ''}">
      ${kicker(section.kicker)}
      ${title(section.title, 24)}
      ${section.items.map((item) => card(item, section.compact)).join('')}
    </div>`).join('');

  const html = shell({
    origin,
    preheader,
    body: `${body}${button(origin, 'Apri la programmazione')}`,
    footer: `Ricevi questa mail perché ti sei iscritto a Fuori programma.<br>
      <a href="${esc(manageUrl)}" style="color:#9aa0ad;">Cambia cinema o frequenza</a> ·
      <a href="${esc(unsubscribeUrl)}" style="color:#9aa0ad;">Annulla l’iscrizione</a>`
  });

  const text = [
    ...sections.flatMap((section) => [section.title.toUpperCase(), '',
      ...section.items.flatMap((item) => [`- ${item.title}${item.meta ? ` — ${item.meta}` : ''}`,
        ...item.rows.map((row) => `  ${row.venue}: ${row.detail}`), `  ${item.url}`]), '']),
    `Programmazione: ${origin}`, '',
    `Cambia cinema o frequenza: ${manageUrl}`,
    `Annulla l’iscrizione: ${unsubscribeUrl}`
  ].join('\n');
  return { subject, html, text };
}
