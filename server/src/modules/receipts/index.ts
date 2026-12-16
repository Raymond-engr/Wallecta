import type { AppModule } from '../../common/types/app-module';
import { receiptsRouter } from './receipts.routes';

export { getReceipt, renderReceiptPdf } from './receipts.service';
export type { Receipt } from './receipts.service';

export const receiptsModule: AppModule = {
  name: 'receipts',
  routes: [{ path: '/receipts', router: receiptsRouter }],
};
