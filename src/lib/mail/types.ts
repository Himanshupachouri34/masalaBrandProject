/** A file sent with an email, such as an invoice PDF. */
export interface MailAttachment {
  filename: string;
  content: string | Buffer;
  contentType: string;
}

/** One email, ready to send. */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  attachments?: MailAttachment[];
}

export interface SentMail {
  messageId: string;
}

/**
 * Anything that can send an email. App code gets one from `getMailer()`;
 * tests pass their own.
 */
export interface Mailer {
  send(message: MailMessage): Promise<SentMail>;
}
