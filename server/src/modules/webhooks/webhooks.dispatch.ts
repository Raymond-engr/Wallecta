import type { AppModule } from '../../common/types/app-module';

export type WebhookRegistration = NonNullable<AppModule['webhooks']>[number];

let source: () => WebhookRegistration[] = () => [];

/**
 * `modules/index.ts` points this at the handlers of every module. The webhooks module cannot
 * import that list itself: it is part of it, and a module must not import the registry.
 */
export function setWebhookHandlerSource(
  next: () => WebhookRegistration[]
): void {
  source = next;
}

export function getWebhookHandlers(): WebhookRegistration[] {
  return source();
}
