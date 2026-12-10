// Client minimo per l'API REST di Brevo (https://developers.brevo.com).
// Gli iscritti vivono come contatti di una lista Brevo, con attributi FP_*:
// niente database nostro. La chiave API non compare mai nel repository.

const API = 'https://api.brevo.com/v3';

export const ATTRIBUTES = ['FP_VENUES', 'FP_TYPES', 'FP_FREQ', 'FP_LAST_SENT', 'FP_LAST_WEEKEND', 'FP_CONSENT_AT'];

export class BrevoError extends Error {
  constructor(status, body) {
    super(`Brevo ${status}: ${body?.message || body?.code || 'errore'}`);
    this.status = status;
    this.body = body;
  }
}

// Gmail rifiuta come spam (550-5.7.1) le mail del dominio gratuito: per quei
// destinatari si usa il mittente di riserva. Il rifiuto arriva solo dopo l'invio,
// quindi non si può ritentare: si sceglie prima, in base all'indirizzo.
const GMAIL = /@(gmail|googlemail)\.com$/i;

export function createBrevo({ apiKey, listId, fetchImpl = fetch, gmailFrom = globalThis.process?.env.NEWSLETTER_GMAIL_FROM_EMAIL }) {
  if (!apiKey) throw new Error('BREVO_API_KEY mancante');

  // Brevo risponde a volte 401 "unrecognised IP" quando la restrizione degli IP è stata
  // appena disattivata o gli IP di GitHub/Vercel cambiano: qualche tentativo in più basta.
  const transientAuth = (response, data) => response.status === 401 && /authorised_ips|unrecognised IP/i.test(data?.message || '');

  async function call(method, path, body, { allow = [] } = {}) {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetchImpl(`${API}${path}`, {
        method,
        headers: { 'api-key': apiKey, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000)
      });
      const text = await response.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = { message: text.slice(0, 200) }; }
      if (transientAuth(response, data) && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        continue;
      }
      if (!response.ok && !allow.includes(response.status)) throw new BrevoError(response.status, data);
      return { status: response.status, data };
    }
  }

  const contactPath = (email) => `/contacts/${encodeURIComponent(email)}?identifierType=email_id`;

  return {
    call,

    /** Crea o aggiorna un contatto e lo mette nella lista della newsletter. */
    async upsertContact(email, attributes, { unblock = false } = {}) {
      await call('POST', '/contacts', {
        email, attributes, listIds: listId ? [Number(listId)] : undefined, updateEnabled: true
      });
      // Un contatto disiscritto che si iscrive di nuovo (con conferma) torna attivo.
      if (unblock) await call('PUT', contactPath(email), { emailBlacklisted: false });
    },

    /** Contatto con attributi e stato, o null se non esiste. */
    async getContact(email) {
      const { status, data } = await call('GET', contactPath(email), undefined, { allow: [404] });
      return status === 404 ? null : data;
    },

    async updateContact(email, attributes) {
      await call('PUT', contactPath(email), { attributes });
    },

    /** Disiscrizione: il contatto resta, bloccato, così non si reinserisce da solo. */
    async blockContact(email) {
      await call('PUT', contactPath(email), { emailBlacklisted: true }, { allow: [404] });
    },

    /** Tutti i contatti della lista, a pagine. */
    async listContacts() {
      const contacts = [];
      for (let offset = 0; ; offset += 500) {
        const { data } = await call('GET', `/contacts/lists/${Number(listId)}/contacts?limit=500&offset=${offset}`);
        contacts.push(...(data.contacts || []));
        if ((data.contacts || []).length < 500) return contacts;
      }
    },

    /**
     * Mail transazionale. `headers` ammette List-Unsubscribe.
     * @param {{ from: { name: string, email: string }, to: string, subject: string, html: string, text: string, headers?: Record<string, string>, tags?: string[] }} message
     */
    async sendEmail({ from, to, subject, html, text, headers, tags }) {
      const { data } = await call('POST', '/smtp/email', {
        sender: gmailFrom && GMAIL.test(to) ? { ...from, email: gmailFrom } : from, to: [{ email: to }], subject, htmlContent: html, textContent: text, headers, tags
      });
      return data;
    }
  };
}
