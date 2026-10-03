/**
 * Outgoing email. The provider is not chosen yet (docs/persona-onboarding.md, open
 * question 2), so the service depends only on this interface.
 */
export type EmailMessage = { to: string; subject: string; text: string };

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/** Development sender: prints the message instead of sending it. Never use in production. */
export class ConsoleEmailSender implements EmailSender {
  async send(message: EmailMessage) {
    console.log(`[email:dev] to=${message.to} subject="${message.subject}"\n${message.text}`);
  }
}

/** Test sender: keeps messages in memory. */
export class MemoryEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];
  async send(message: EmailMessage) {
    this.sent.push(message);
  }
}

/** Minimal transport contract, so tests can stand in for SMTP. */
export interface MailTransport {
  sendMail(mail: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

export type SmtpConfig = {
  host: string;
  port: number;
  /** true for implicit TLS (port 465); false uses STARTTLS (port 587). */
  secure: boolean;
  user: string;
  pass: string;
  /** Sender shown to applicants, e.g. "Wearence <verify@wearence.com>". Defaults to the user. */
  from: string;
};

/**
 * SMTP settings from the environment. Defaults match Hostinger Email
 * (smtp.hostinger.com, SSL on 465; STARTTLS on 587 is the documented fallback).
 * Returns undefined when credentials are missing.
 */
export function smtpConfigFromEnv(env: Record<string, string | undefined> = process.env): SmtpConfig | undefined {
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;
  if (!user || !pass) return undefined;
  const port = Number(env.SMTP_PORT) || 465;
  return {
    host: env.SMTP_HOST?.trim() || 'smtp.hostinger.com',
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    user,
    pass,
    from: env.EMAIL_FROM?.trim() || user,
  };
}

/** Sends mail through an SMTP server (Hostinger Email in production). */
export class SmtpEmailSender implements EmailSender {
  private readonly transport: MailTransport;
  private readonly from: string;

  constructor(transport: MailTransport, from: string) {
    this.transport = transport;
    this.from = from;
  }

  static async fromConfig(config: SmtpConfig) {
    const { createTransport } = await import('nodemailer');
    const transport = createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    return new SmtpEmailSender(transport, config.from);
  }

  async send(message: EmailMessage) {
    await this.transport.sendMail({ from: this.from, to: message.to, subject: message.subject, text: message.text });
  }
}
