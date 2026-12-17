import type { AppModule } from '../../common/types/app-module';
import { kycRouter } from './kyc.routes';

export const kycModule: AppModule = {
  name: 'kyc',
  routes: [{ path: '/kyc', router: kycRouter }],
};
