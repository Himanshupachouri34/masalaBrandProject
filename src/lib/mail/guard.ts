import type { Mailer } from "./types";

/**
 * Safety rails for the dummy build: emails must never reach real people.
 *
 * 1. Recipients must be sample addresses: the part before the @ starts with
 *    "SAMPLE-" and the domain ends in ".invalid" (a top-level domain that is
 *    reserved and can never deliver mail), e.g. SAMPLE-asha@sample.invalid.
 * 2. Mail only goes to a mail catcher on this laptop (Mailpit), never to a
 *    real mail server.
 *
 * Remove or replace these only when real email sending is set up for
 * production.
 */

const LOCAL_SMTP_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "mailpit"]);

export class UnsafeEmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafeEmailError";
  }
}

export function isSampleAddress(address: string): boolean {
  const at = address.lastIndexOf("@");
  if (at <= 0) return false;
  const local = address.slice(0, at);
  const domain = address.slice(at + 1).toLowerCase();
  return /^SAMPLE-/i.test(local) && /^([a-z0-9-]+\.)*invalid$/.test(domain);
}

export function assertSampleRecipient(address: string): void {
  if (!isSampleAddress(address)) {
    throw new UnsafeEmailError(
      `Refusing to email "${address}": the dummy build only emails sample addresses ` +
        `like SAMPLE-name@sample.invalid`,
    );
  }
}

export function assertLocalSmtpHost(host: string): void {
  if (!LOCAL_SMTP_HOSTS.has(host.toLowerCase())) {
    throw new UnsafeEmailError(
      `Refusing to use SMTP host "${host}": the dummy build only sends to the local ` +
        `mail catcher (localhost)`,
    );
  }
}

/** Wraps a mailer so every message is checked before it goes out. */
export function guardMailer(inner: Mailer): Mailer {
  return {
    async send(message) {
      assertSampleRecipient(message.to);
      if (message.bcc) assertSampleRecipient(message.bcc);
      return inner.send(message);
    },
  };
}
