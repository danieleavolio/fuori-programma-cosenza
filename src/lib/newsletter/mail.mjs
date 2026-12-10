// Testo e HTML delle mail. Solo dati presi dal sito: niente voti, prezzi o
// disponibilità inventati. HTML semplice con stili inline, più versione testo.

export const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const INK = '#18181b';
const MUTED = '#5f6368';
const LINE = '#e4e4e7';
const LINK = '#1d4ed8';

function shell({ preheader, body, footer }) {
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fuori programma</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;color:${INK};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<div style="max-width:560px;margin:0 auto;padding:20px 14px;">
  <div style="background:#ffffff;border:1px solid ${LINE};border-radius:12px;padding:22px 20px;">
    <p style="margin:0 0 14px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${MUTED};">Fuori programma · Cosenza e Rende</p>
    ${body}
  </div>
  <p style="margin:14px 6px 0;font-size:12px;line-height:1.5;color:${MUTED};">${footer}</p>
</div></body></html>`;
}

const button = (href, label) =>
  `<p style="margin:20px 0;"><a href="${esc(href)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:8px;">${esc(label)}</a></p>`;

export function renderConfirmEmail({ confirmUrl, origin, venueNames, typeLabels, frequencyLabel }) {
  const lines = [
    `Cinema: ${venueNames.join(', ')}`,
    `Avvisi: ${typeLabels.join(', ')}`,
    `Frequenza: ${frequencyLabel}`
  ];
  const html = shell({
    preheader: 'Conferma l’iscrizione per ricevere le novità dei cinema.',
    body: `<h1 style="margin:0 0 10px;font-size:22px;line-height:1.25;">Conferma la tua iscrizione</h1>
    <p style="margin:0 0 10px;font-size:15px;line-height:1.55;">Hai chiesto di ricevere le novità dei cinema di Cosenza e Rende. Per attivare la newsletter conferma il tuo indirizzo.</p>
    ${button(confirmUrl, 'Conferma iscrizione')}
    <p style="margin:0 0 6px;font-size:14px;line-height:1.55;color:${MUTED};">${lines.map(esc).join('<br>')}</p>
    <p style="margin:14px 0 0;font-size:13px;line-height:1.55;color:${MUTED};">Il link vale 3 giorni. Se non sei stato tu, ignora questa mail: senza conferma non riceverai nulla.</p>`,
    footer: `Fuori programma · <a href="${esc(origin)}" style="color:${MUTED};">${esc(origin.replace(/^https:\/\//, ''))}</a>`
  });
  const text = ['Conferma la tua iscrizione', '', 'Hai chiesto di ricevere le novità dei cinema di Cosenza e Rende.',
    `Per attivare la newsletter apri questo link: ${confirmUrl}`, '', ...lines, '',
    'Il link vale 3 giorni. Se non sei stato tu, ignora questa mail: senza conferma non riceverai nulla.'].join('\n');
  return { subject: 'Conferma l’iscrizione a Fuori programma', html, text };
}

/**
 * sections: [{ title, groups: [{ name, location, items: [{ title, url, poster, meta }] }] }]
 */
export function renderDigest({ sections, origin, manageUrl, unsubscribeUrl, subject, preheader }) {
  const body = sections.map((section) => `
    <h2 style="margin:22px 0 4px;font-size:18px;line-height:1.3;">${esc(section.title)}</h2>
    ${section.groups.map((group) => `
      <p style="margin:14px 0 6px;font-size:13px;font-weight:700;color:${MUTED};">${esc(group.name)}${group.location ? ` · ${esc(group.location)}` : ''}</p>
      ${group.items.map((item) => `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid ${LINE};"><tr>
        ${item.poster ? `<td width="64" valign="top" style="padding:10px 12px 10px 0;"><a href="${esc(item.url)}"><img src="${esc(item.poster)}" width="52" alt="" style="display:block;width:52px;height:auto;border-radius:4px;"></a></td>` : ''}
        <td valign="top" style="padding:10px 0;">
          <a href="${esc(item.url)}" style="color:${LINK};font-weight:700;font-size:15px;text-decoration:none;">${esc(item.title)}</a>
          ${item.meta ? `<div style="margin-top:3px;font-size:13px;line-height:1.5;color:${MUTED};">${esc(item.meta)}</div>` : ''}
        </td>
      </tr></table>`).join('')}`).join('')}`).join('');

  const html = shell({
    preheader,
    body: `${body}${button(origin, 'Apri la programmazione')}`,
    footer: `Ricevi questa mail perché ti sei iscritto a Fuori programma.<br>
      <a href="${esc(manageUrl)}" style="color:${MUTED};">Cambia cinema o frequenza</a> ·
      <a href="${esc(unsubscribeUrl)}" style="color:${MUTED};">Annulla l’iscrizione</a>`
  });

  const text = [
    ...sections.flatMap((section) => [section.title.toUpperCase(), '',
      ...section.groups.flatMap((group) => [`${group.name}${group.location ? ` (${group.location})` : ''}`,
        ...group.items.map((item) => `- ${item.title}${item.meta ? ` — ${item.meta}` : ''}\n  ${item.url}`), '']), '']),
    `Programmazione: ${origin}`, '',
    `Cambia cinema o frequenza: ${manageUrl}`,
    `Annulla l’iscrizione: ${unsubscribeUrl}`
  ].join('\n');
  return { subject, html, text };
}
