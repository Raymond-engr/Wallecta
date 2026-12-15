import type { AppModule } from '../../common/types/app-module';
import { walletRouter } from './wallet.routes';

export {
  createWallet,
  creditNow,
  debitNow,
  getBalances,
  getTransaction,
  listTransactions,
  openCredit,
  refundTransaction,
  registerStatusResolver,
  reserveDebit,
  settleTransaction,
  transferP2P,
} from './wallet.service';
export type {
  Balances,
  NewTransaction,
  ProviderOutcome,
  TransactionFilters,
} from './wallet.types';

export const walletModule: AppModule = {
  name: 'wallet',
  routes: [{ path: '/wallet', router: walletRouter }],
};
