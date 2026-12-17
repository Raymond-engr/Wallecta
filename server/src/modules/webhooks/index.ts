import type { AppModule } from '../../common/types/app-module';
import { startWebhookWorkers } from './webhooks.jobs';

export { sweepWebhookEvents } from './webhooks.jobs';
export { setWebhookHandlerSource } from './webhooks.dispatch';
export { webhookIngressRouter } from './webhooks.routes';
export {
  registerWebhookVerifier,
  type WebhookVerifier,
} from './webhooks.verifiers';

/** Handlers of other modules arrive through `AppModule.webhooks`; this module only receives and dispatches. */
export const webhooksModule: AppModule = {
  name: 'webhooks',
  startWorkers: startWebhookWorkers,
};
