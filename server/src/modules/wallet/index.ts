import type { AppModule } from '../../common/types/app-module';
import { walletRouter } from './wallet.routes';

export {
  beginProviderCall,
  createWallet,
  creditNow,
  debitNow,
  getBalances,
  getTransaction,
  listTransactions,
  openCredit,
  refundTransaction,
  registerStatusResolver,
  requestBankPayout,
  reserveDebit,
  settleTransaction,
  transferP2P,
} from './wallet.service';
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
};
