import { AppError } from '../../common/errors';
import { FakeControl } from '../fake';
import type { KycProvider, KycResult } from './types';

export class FakeKycProvider implements KycProvider {
  readonly control = new FakeControl();

  private decide(method: string, input: unknown): Promise<KycResult> {
    const behavior = this.control.behavior(method, input);
    const providerRef = `FAKE-KYC-${method}`;
    if (behavior === 'success')
      return Promise.resolve({ status: 'VERIFIED', providerRef });
    if (behavior === 'pending')
      return Promise.resolve({ status: 'PENDING', providerRef });
    if (behavior === 'unavailable')
      return Promise.reject(new AppError('PROVIDER_UNAVAILABLE'));
    return Promise.resolve({
      status: 'REJECTED',
      providerRef,
      reason: 'Details do not match',
    });
  }

  // Only non-personal fields are recorded in `control.calls`.
  verifyNin: KycProvider['verifyNin'] = (input) =>
    this.decide('verifyNin', { firstName: input.firstName });
  verifyBvn: KycProvider['verifyBvn'] = (input) =>
    this.decide('verifyBvn', { firstName: input.firstName });
  verifyDocument: KycProvider['verifyDocument'] = (input) =>
    this.decide('verifyDocument', { idType: input.idType });
}

export const fakeKyc = new FakeKycProvider();
