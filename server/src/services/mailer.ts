import nodemailer, { type Transporter } from 'nodemailer';
import type { PropertyConfig } from '../config/property.js';
import type { Booking } from './bookings.js';

interface MailerOptions {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  ownerEmail: string;
  publicUrl: string;
}

const euro = (cents: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);

const longDate = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

const STATUS_LABEL: Record<Booking['status'], string> = {
  pending: 'in attesa di conferma',
  confirmed: 'confermata',
  cancelled: 'cancellata',
};

/**
 * Invio email di notifica. Se SMTP non è configurato le email vengono solo
 * scritte nel log, così il sito funziona anche senza server di posta.
 */
export class Mailer {
  private transporter: Transporter | null;

  constructor(
    private readonly options: MailerOptions,
    private readonly property: PropertyConfig,
  ) {
    this.transporter = options.host
      ? nodemailer.createTransport({
          host: options.host,
          port: options.port,
          secure: options.secure,
          auth: options.user ? { user: options.user, pass: options.pass } : undefined,
        })
      : null;
  }

  private async send(to: string, subject: string, text: string): Promise<void> {
    if (!to) return;
    if (!this.transporter) {
      console.info(`[mail] (SMTP non configurato) A: ${to} | ${subject}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.options.from || this.options.user, to, subject, text });
    } catch (err) {
      console.error('[mail] Invio fallito:', (err as Error).message);
    }
  }

  private summary(b: Booking): string {
    return [
      `Codice prenotazione: ${b.id}`,
      `Arrivo: ${longDate(b.checkIn)} (dalle ${this.property.checkInFrom})`,
      `Partenza: ${longDate(b.checkOut)} (entro le ${this.property.checkOutBy})`,
      `Notti: ${b.nights}`,
      `Ospiti: ${b.adults} adulti${b.children ? `, ${b.children} bambini` : ''}`,
      `Totale: ${euro(b.totalCents)}`,
    ].join('\n');
  }

  async bookingReceived(b: Booking): Promise<void> {
    const status = b.status === 'confirmed' ? 'è confermata' : 'è stata ricevuta ed è in attesa di conferma';
    await this.send(
      b.email,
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
    );
    await this.send(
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
        '',
        `Gestisci la prenotazione: ${this.options.publicUrl}/admin`,
      ]
        .filter((l) => l !== null)
        .join('\n'),
    );
  }

  async statusChanged(b: Booking): Promise<void> {
    await this.send(
      b.email,
      `${this.property.name} - Prenotazione ${b.id} ${STATUS_LABEL[b.status]}`,
      [
        `Gentile ${b.firstName},`,
        '',
        `la tua prenotazione presso ${this.property.name} è ora ${STATUS_LABEL[b.status]}.`,
        '',
        this.summary(b),
        '',
        `Per qualsiasi domanda: ${this.property.contactEmail} - ${this.property.contactPhone}`,
      ].join('\n'),
    );
  }
}
