import { resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeEmail } from './fake';
import { createSmtpEmailProvider } from './smtp';
import type { EmailProvider } from './types';

export { fakeEmail } from './fake';
export { createSmtpEmailProvider } from './smtp';
export type { EmailMessage, EmailProvider } from './types';

export function getEmailProvider(context?: ProviderContext): EmailProvider {
  return resolveProvider<EmailProvider>(
    'email',
    fakeEmail,
    () => createSmtpEmailProvider(),
    context
  );
}
