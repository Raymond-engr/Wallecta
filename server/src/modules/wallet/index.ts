import type { AppModule } from '../../common/types/app-module';
import './wallet.receipts';
import { startWalletWorkers } from './wallet.jobs';
import { walletAdminRouter } from './wallet.admin.routes';
import { walletRouter } from './wallet.routes';
import { handlePaystackEvent } from './wallet.webhooks';

export { notifyWalletChange } from './wallet.events';
export { transferP2P } from './wallet.p2p';
export { requestBankPayout } from './wallet.payout';
export { getWithdrawalFee } from './wallet.settings';
export { registerStatusResolver } from './wallet.resolvers';
export { refundTransaction } from './wallet.refund';
export {
  createWallet,
  creditNow,
  debitNow,
  getBalances,
  getTransaction,
  getTransactionByReference,
  listTransactions,
  openCredit,
  reserveDebit,
} from './wallet.service';
export { beginProviderCall, settleTransaction } from './wallet.settlement';
export type {
  Balances,
  BankPayoutRequest,
  NewTransaction,
  ProviderOutcome,
  TransactionFilters,
} from './wallet.types';

export const walletModule: AppModule = {
  name: 'wallet',
  routes: [{ path: '/wallet', router: walletRouter }],
  adminRoutes: [{ path: '/wallet', router: walletAdminRouter }],
  webhooks: [{ provider: 'PAYSTACK', handle: handlePaystackEvent }],
  startWorkers: startWalletWorkers,
};
