import type { AppModule } from '../../common/types/app-module';
import { authRouter } from './auth.routes';

// Used by the users module (account deletion, phone change). Nothing else should need them.
export { forgetDevices } from './auth.devices';
export { queueSecurityAlert, sendOtpEmail } from './auth.mail';
export type { OtpRecipient } from './auth.mail';
export { revokeAllSessions } from './auth.sessions';
export { emailSchema, nameSchema } from './auth.schema';

export const authModule: AppModule = {
  name: 'auth',
  routes: [{ path: '/auth', router: authRouter }],
};
