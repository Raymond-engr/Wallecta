import axios, { type AxiosInstance } from 'axios';
import type { z } from 'zod';
import { AppError } from '../../common/errors';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { createVendorClient, toOutcomeFromError } from '../http';
import type { ProviderOutcome } from '../types';
import {
  banksResponse,
  customerResponse,
  dedicatedAccountResponse,
  fromKobo,
  initializeResponse,
  recipientResponse,
  resolveResponse,
  toKobo,
  toPaymentStatus,
  toTransferOutcome,
  toTransferReference,
  transferResponse,
  verifyResponse,
} from './paystack.helpers';
import type { PaymentsProvider } from './types';

const MAX_BANK_PAGES = 10;

/** A vendor that says "no" is PROVIDER_REJECTED. A timeout, a 5xx or an unreadable answer is PROVIDER_UNAVAILABLE. */
function asAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const outcome = toOutcomeFromError(error);
  if (outcome.status === 'failed')
    return new AppError('PROVIDER_REJECTED', outcome.reason);
  return new AppError('PROVIDER_UNAVAILABLE');
}

async function call<S extends z.ZodType>(
  request: () => Promise<{ data: unknown }>,
  schema: S
): Promise<z.output<S>> {
  let response: { data: unknown };
  try {
    response = await request();
  } catch (error) {
    throw asAppError(error);
  }
  const parsed = schema.safeParse(response.data);
  if (!parsed.success) {
    logger.error('Paystack answered in an unexpected shape');
    throw new AppError('PROVIDER_UNAVAILABLE');
  }
  return parsed.data;
}

// "Reference already exists" on a transfer means the first call got through. Not a failure.
const looksLikeDuplicate = (error: unknown): boolean =>
  axios.isAxiosError(error) &&
  typeof (error.response?.data as { message?: unknown } | undefined)
    ?.message === 'string' &&
  /reference/i.test((error.response?.data as { message: string }).message) &&
  /(exist|duplicate|already)/i.test(
    (error.response?.data as { message: string }).message
  );

export function createPaystackProvider(
  client?: AxiosInstance
): PaymentsProvider {
  const secret = env.PAYSTACK_SECRET_KEY;
  if (!client && !secret) {
    throw new AppError(
      'INTERNAL_ERROR',
      'PAYSTACK_SECRET_KEY must be set to use Paystack'
    );
  }
  const http =
    client ??
    createVendorClient({
      name: 'paystack',
      baseURL: env.PAYSTACK_BASE_URL,
      headers: { Authorization: `Bearer ${secret}` },
    });
  // Paystack's test mode has its own bank for dedicated accounts.
  const preferredBank = secret?.startsWith('sk_test')
    ? 'test-bank'
    : 'wema-bank';

  const provider: PaymentsProvider = {
    async initializeCheckout(input) {
      const body = await call(
        () =>
          http.post('/transaction/initialize', {
            email: input.email,
            amount: toKobo(input.amount),
            currency: 'NGN',
            reference: input.reference,
            channels: ['card', 'bank', 'ussd', 'bank_transfer'],
            ...(input.callbackUrl && { callback_url: input.callbackUrl }),
          }),
        initializeResponse
      );
      return {
        authorizationUrl: body.data.authorization_url,
        accessCode: body.data.access_code,
        reference: body.data.reference,
      };
    },

    async verifyTransaction(reference) {
      const { data } = await call(
        () => http.get(`/transaction/verify/${encodeURIComponent(reference)}`),
        verifyResponse
      );
      return {
        reference: data.reference,
        status: toPaymentStatus(data.status),
        amount: fromKobo(data.amount),
        currency: data.currency,
        channel: data.authorization?.channel ?? data.channel ?? 'unknown',
        feeNgn: fromKobo(data.fees ?? 0),
        providerRef: data.id,
        customerCode: data.customer?.customer_code ?? undefined,
        receiverAccountNumber:
          data.authorization?.receiver_bank_account_number ?? undefined,
      };
    },

    async createDedicatedAccount(input) {
      let customerCode: string;
      try {
        customerCode = (
          await call(
            () =>
              http.post('/customer', {
                email: input.email,
                first_name: input.firstName,
                last_name: input.lastName,
                phone: input.phone,
              }),
            customerResponse
          )
        ).data.customer_code;
      } catch (error) {
        if (!(error instanceof AppError) || error.code !== 'PROVIDER_REJECTED')
          throw error;
        // The customer may already exist from an earlier attempt.
        customerCode = (
          await call(
            () => http.get(`/customer/${encodeURIComponent(input.email)}`),
            customerResponse
          )
        ).data.customer_code;
      }
      const { data } = await call(
        () =>
          http.post('/dedicated_account', {
            customer: customerCode,
            preferred_bank: preferredBank,
          }),
        dedicatedAccountResponse
      ).catch((error: unknown) => {
        // Paystack may assign the account later and say so with no account in the answer.
        if (error instanceof AppError && error.code === 'PROVIDER_UNAVAILABLE')
          throw new AppError(
            'PROVIDER_UNAVAILABLE',
            'Your account number is being created. Check again shortly'
          );
        throw error;
      });
      return {
        bankName: data.bank.name,
        accountNumber: data.account_number,
        accountName: data.account_name,
        providerRef: customerCode,
      };
    },

    async listBanks() {
      const banks: { name: string; code: string }[] = [];
      let next: string | undefined;
      for (let page = 0; page < MAX_BANK_PAGES; page += 1) {
        const body = await call(
          () =>
            http.get('/bank', {
              params: {
                country: 'nigeria',
                currency: 'NGN',
                perPage: 100,
                use_cursor: true,
                ...(next && { next }),
              },
            }),
          banksResponse
        );
        for (const bank of body.data) {
          if (bank.active === false || bank.is_deleted) continue;
          banks.push({ name: bank.name, code: bank.code });
        }
        next = body.meta?.next ?? undefined;
        if (!next) break;
      }
      return banks;
    },

    async resolveBankAccount(input) {
      const { data } = await call(
        () =>
          http.get('/bank/resolve', {
            params: {
              account_number: input.accountNumber,
              bank_code: input.bankCode,
            },
          }),
        resolveResponse
      );
      return {
        accountName: data.account_name,
        accountNumber: data.account_number,
      };
    },

    async createTransferRecipient(input) {
      const { data } = await call(
        () =>
          http.post('/transferrecipient', {
            type: 'nuban',
            name: input.accountName,
            account_number: input.accountNumber,
            bank_code: input.bankCode,
            currency: 'NGN',
          }),
        recipientResponse
      );
      return { recipientCode: data.recipient_code };
    },

    async transfer(input): Promise<ProviderOutcome> {
      const reference = toTransferReference(input.reference);
      // Nothing has been sent yet, so this is a definite no.
      if (!reference)
        return {
          status: 'failed',
          reason: 'The payout reference is not valid',
        };
      let kobo: number;
      try {
        kobo = toKobo(input.amount);
      } catch {
        return { status: 'failed', reason: 'The payout amount is not valid' };
      }
      try {
        const recipient =
          input.recipientCode ??
          (await provider.createTransferRecipient(input)).recipientCode;
        const response = await http.post('/transfer', {
          source: 'balance',
          amount: kobo,
          recipient,
          reference,
          reason: (input.reason ?? 'Wallecta payout').slice(0, 100),
        });
        const parsed = transferResponse.safeParse(response.data);
        if (!parsed.success) return { status: 'pending' };
        if (parsed.data.data.status === 'otp') {
          logger.error(
            'Paystack is asking for an OTP on transfers. Turn that off in the Paystack dashboard, or payouts cannot finish'
          );
        }
        return toTransferOutcome(
          parsed.data.data.status,
          parsed.data.data.transfer_code ?? undefined
        );
      } catch (error) {
        if (error instanceof AppError) {
          // Recipient step: no transfer was started.
          return error.code === 'PROVIDER_REJECTED'
            ? { status: 'failed', reason: error.message }
            : { status: 'pending' };
        }
        if (looksLikeDuplicate(error)) return { status: 'pending' };
        return toOutcomeFromError(error);
      }
    },

    async verifyTransfer(reference): Promise<ProviderOutcome> {
      const lower = toTransferReference(reference);
      if (!lower) return { status: 'pending' };
      try {
        const response = await http.get(
          `/transfer/verify/${encodeURIComponent(lower)}`
        );
        const parsed = transferResponse.safeParse(response.data);
        if (!parsed.success) return { status: 'pending' };
        return toTransferOutcome(
          parsed.data.data.status,
          parsed.data.data.transfer_code ?? undefined
        );
      } catch {
        // Asking again must never decide a failure: only an explicit status in an answer can.
        return { status: 'pending' };
      }
    },
  };
  return provider;
}
