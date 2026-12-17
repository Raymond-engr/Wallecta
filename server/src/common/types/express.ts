import type { AuthContext } from './auth';

export type ValidatedParts = {
  body?: unknown;
  query?: unknown;
  params?: unknown;
};

declare module 'express-serve-static-core' {
  interface Request {
    requestId: string;
    auth?: AuthContext;
    validated?: ValidatedParts;
  }
}
