import type { AppModule } from '../../common/types/app-module';
import { receiptsRouter } from './receipts.routes';

export { getReceipt, renderReceiptPdf } from './receipts.service';
export { registerReceiptSource } from './receipts.sources';
export type { Receipt, ReceiptLine } from './receipts.service';
export type {
  ReceiptSource,
  ReceiptSourceResult,
  ReceiptTransaction,
} from './receipts.types';

export const receiptsModule: AppModule = {
  name: 'receipts',
  routes: [{ path: '/receipts', router: receiptsRouter }],
};
