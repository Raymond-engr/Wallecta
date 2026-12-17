import type { AppModule } from '../common/types/app-module';
import { adminModule } from './admin';
import { authModule } from './auth';
import { billsModule } from './bills';
import { cardsModule } from './cards';
import { cryptoModule } from './crypto';
import { esimsModule } from './esims';
import { flightsModule } from './flights';
import { giftcardsModule } from './giftcards';
import { kycModule } from './kyc';
import { notificationsModule } from './notifications';
import { receiptsModule } from './receipts';
import { supportModule } from './support';
import { usersModule } from './users';
import { walletModule } from './wallet';
import { setWebhookHandlerSource, webhooksModule } from './webhooks';

/**
 * Every module, from day one, so module agents never edit this file. Loaded by app.ts,
 * server.ts and worker.ts only; no module imports it.
 */
export const modules: AppModule[] = [
  authModule,
  usersModule,
  kycModule,
  walletModule,
  billsModule,
  giftcardsModule,
  esimsModule,
  flightsModule,
  cardsModule,
  cryptoModule,
  receiptsModule,
  notificationsModule,
  supportModule,
  adminModule,
  webhooksModule,
];

setWebhookHandlerSource(() =>
  modules.flatMap((module) => module.webhooks ?? [])
);
