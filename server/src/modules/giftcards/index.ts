import type { AppModule } from '../../common/types/app-module';
import { giftcardsRouter } from './giftcards.routes';

export const giftcardsModule: AppModule = {
  name: 'giftcards',
  routes: [{ path: '/giftcards', router: giftcardsRouter }],
};
