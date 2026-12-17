export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type EmailProvider = {
  /** Throws PROVIDER_UNAVAILABLE when the message could not be handed to the mail server. */
  send(message: EmailMessage): Promise<void>;
};
