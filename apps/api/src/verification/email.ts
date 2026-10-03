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
