import type { AppModule } from '../../common/types/app-module';
import { cardsRouter } from './cards.routes';

export const cardsModule: AppModule = {
  name: 'cards',
  routes: [{ path: '/cards', router: cardsRouter }],
};
