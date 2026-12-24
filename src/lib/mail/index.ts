import nodemailer from "nodemailer";
import { getEnv } from "@/lib/env";
import { assertLocalSmtpHost, guardMailer } from "./guard";
import type { Mailer } from "./types";

export type { MailAttachment, MailMessage, Mailer, SentMail } from "./types";
export { isSampleAddress, UnsafeEmailError } from "./guard";

/**
 * Sends through SMTP to Mailpit, the local mail catcher (inbox at
 * http://localhost:8025). Refuses any SMTP host that isn't on this laptop.
 */
export function createSmtpMailer(options: { host: string; port: number; from: string }): Mailer {
  assertLocalSmtpHost(options.host);
  const transport = nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: false,
    ignoreTLS: true,
  });
  return {
    async send(message) {
      const info = await transport.sendMail({ from: options.from, ...message });
      return { messageId: info.messageId };
    },
  };
}

let cached: Mailer | undefined;

/** The app's mailer: Mailpit over SMTP, with the sample-address guard. */
export function getMailer(): Mailer {
  if (!cached) {
    const env = getEnv();
    cached = guardMailer(
      createSmtpMailer({ host: env.SMTP_HOST, port: env.SMTP_PORT, from: env.MAIL_FROM }),
    );
  }
  return cached;
}
