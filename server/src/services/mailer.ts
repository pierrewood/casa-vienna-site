import type { PropertyConfig } from '../config/property.js';
import type { Booking } from './bookings.js';

interface MailerOptions {
  /** Chiave API Brevo (piano gratuito: 300 email al giorno). Se vuota, le email vanno solo nel log. */
  apiKey: string;
  senderEmail: string;
  senderName: string;
  ownerEmail: string;
  publicUrl: string;
}

type Lang = Booking['lang'];
const LOCALE: Record<Lang, string> = { it: 'it-IT', en: 'en-GB' };

const euro = (cents: number, lang: Lang = 'it') =>
  new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR' }).format(cents / 100);

const longDate = (iso: string, lang: Lang = 'it') =>
  new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

const STATUS_LABEL: Record<Lang, Record<Booking['status'], string>> = {
  it: { pending: 'in attesa di conferma', confirmed: 'confermata', cancelled: 'cancellata' },
  en: { pending: 'awaiting confirmation', confirmed: 'confirmed', cancelled: 'cancelled' },
};

export class Mailer {
  constructor(
    private readonly options: MailerOptions,
    private readonly property: PropertyConfig,
  ) {}

  private async send(to: string, subject: string, text: string): Promise<void> {
    if (!to) return;
    if (!this.options.apiKey || !this.options.senderEmail) {
      console.info(`[mail] (invio email non configurato) A: ${to} | ${subject}`);
      return;
    }
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': this.options.apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          sender: { email: this.options.senderEmail, name: this.options.senderName || this.property.name },
          to: [{ email: to }],
          subject,
          textContent: text,
        }),
      });
      if (!res.ok) console.error(`[mail] Invio fallito: HTTP ${res.status} ${await res.text()}`);
    } catch (err) {
      console.error('[mail] Invio fallito:', (err as Error).message);
    }
  }

  private summary(b: Booking, lang: Lang = 'it'): string {
    if (lang === 'en') {
      return [
        `Booking code: ${b.id}`,
        `Arrival: ${longDate(b.checkIn, 'en')} (from ${this.property.checkInFrom})`,
        `Departure: ${longDate(b.checkOut, 'en')} (by ${this.property.checkOutBy})`,
        `Nights: ${b.nights}`,
        `Guests: ${b.adults} adult${b.adults === 1 ? '' : 's'}${b.children ? `, ${b.children} child${b.children === 1 ? '' : 'ren'}` : ''}`,
        `Total: ${euro(b.totalCents, 'en')}`,
      ].join('\n');
    }
    return [
      `Codice prenotazione: ${b.id}`,
      `Arrivo: ${longDate(b.checkIn)} (dalle ${this.property.checkInFrom})`,
      `Partenza: ${longDate(b.checkOut)} (entro le ${this.property.checkOutBy})`,
      `Notti: ${b.nights}`,
      `Ospiti: ${b.adults} adulti${b.children ? `, ${b.children} bambini` : ''}`,
      `Totale: ${euro(b.totalCents)}`,
    ].join('\n');
  }

  private guestReceived(b: Booking): [string, string] {
    if (b.lang === 'en') {
      const status = b.status === 'confirmed' ? 'is confirmed' : 'has been received and is awaiting confirmation';
      return [
        `${this.property.name} - Booking ${b.id}`,
        [
          `Dear ${b.firstName},`,
          '',
          `thank you for choosing ${this.property.name}! Your booking ${status}.`,
          '',
          this.summary(b, 'en'),
          '',
          `You can check your booking here: ${this.options.publicUrl}/en/my-booking`,
          '',
          `Any questions? ${this.property.contactEmail} - ${this.property.contactPhone}`,
        ].join('\n'),
      ];
    }
    const status = b.status === 'confirmed' ? 'è confermata' : 'è stata ricevuta ed è in attesa di conferma';
    return [
      `${this.property.name} - Prenotazione ${b.id}`,
      [
          `Gentile ${b.firstName},`,
          '',
          `grazie per aver scelto ${this.property.name}! La tua prenotazione ${status}.`,
          '',
          this.summary(b),
          '',
          `Puoi controllare lo stato della prenotazione qui: ${this.options.publicUrl}/prenotazione`,
          '',
          `Per qualsiasi domanda: ${this.property.contactEmail} - ${this.property.contactPhone}`,
        ].join('\n'),
    ];
  }

  async bookingReceived(b: Booking): Promise<void> {
    const [subject, text] = this.guestReceived(b);
    await Promise.all([
      this.send(b.email, subject, text),
      this.send(
        this.options.ownerEmail,
        `Nuova prenotazione ${b.id} - ${b.firstName} ${b.lastName}`,
        [
          this.summary(b),
          '',
          `Ospite: ${b.firstName} ${b.lastName}`,
          `Email: ${b.email}`,
          `Telefono: ${b.phone}`,
          b.country ? `Paese: ${b.country}` : null,
          b.arrivalTime ? `Orario di arrivo previsto: ${b.arrivalTime}` : null,
          b.notes ? `Note: ${b.notes}` : null,
          `Lingua dell'ospite: ${b.lang === 'en' ? 'inglese' : 'italiano'}`,
          '',
          `Gestisci la prenotazione: ${this.options.publicUrl}/admin`,
        ]
          .filter((l) => l !== null)
          .join('\n'),
      ),
    ]);
  }

  async statusChanged(b: Booking): Promise<void> {
    if (b.lang === 'en') {
      const label = STATUS_LABEL.en[b.status];
      return this.send(
        b.email,
        `${this.property.name} - Booking ${b.id} ${label}`,
        [
          `Dear ${b.firstName},`,
          '',
          `your booking at ${this.property.name} is now ${label}.`,
          '',
          this.summary(b, 'en'),
          '',
          `Any questions? ${this.property.contactEmail} - ${this.property.contactPhone}`,
        ].join('\n'),
      );
    }
    await this.send(
      b.email,
      `${this.property.name} - Prenotazione ${b.id} ${STATUS_LABEL.it[b.status]}`,
      [
        `Gentile ${b.firstName},`,
        '',
        `la tua prenotazione presso ${this.property.name} è ora ${STATUS_LABEL.it[b.status]}.`,
        '',
        this.summary(b),
        '',
        `Per qualsiasi domanda: ${this.property.contactEmail} - ${this.property.contactPhone}`,
      ].join('\n'),
    );
  }
}
