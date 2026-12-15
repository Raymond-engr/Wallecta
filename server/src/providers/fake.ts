import { AppError } from '../common/errors';
import type { ProviderOutcome } from './types';

/**
 * What a fake adapter does on its next call.
 * `success`, `failed`, `pending` drive paid calls. For lookups, `failed` and `rejected` throw
 * PROVIDER_REJECTED, and `pending` and `unavailable` throw PROVIDER_UNAVAILABLE.
 */
export type FakeBehavior =
  'success' | 'failed' | 'pending' | 'rejected' | 'unavailable';

/** Remote control for one fake adapter: script the next answers, read the calls, settle a pending order. */
export class FakeControl {
  readonly calls: { method: string; input: unknown }[] = [];
  private queue: FakeBehavior[] = [];
  private fallback: FakeBehavior = 'success';
  private readonly settled = new Map<string, ProviderOutcome>();

  /** The next calls behave like this, one entry per call; after that the default applies. */
  queueNext(...behaviors: FakeBehavior[]): void {
    this.queue.push(...behaviors);
  }

  setDefault(behavior: FakeBehavior): void {
    this.fallback = behavior;
  }

  /** Decides what a later `requery(reference)` returns, for example to finish a `pending` order. */
  settle(reference: string, outcome: ProviderOutcome): void {
    this.settled.set(reference, outcome);
  }

  reset(): void {
    this.calls.length = 0;
    this.queue = [];
    this.fallback = 'success';
    this.settled.clear();
  }

  /** For a paid call: records it and answers success, failed or pending. */
  outcome(
    method: string,
    input: { reference?: string; [key: string]: unknown },
    successData?: Record<string, unknown>
  ): ProviderOutcome {
    const behavior = this.behavior(method, input);
    const providerRef = `FAKE-${input.reference ?? method}`;
    let result: ProviderOutcome;
    if (behavior === 'success')
      result = {
        status: 'success',
        providerRef,
        ...(successData && { data: successData }),
      };
    else if (behavior === 'failed' || behavior === 'rejected')
      result = {
        status: 'failed',
        reason: 'Declined by the fake provider',
        providerRef,
      };
    else result = { status: 'pending', providerRef };
    if (input.reference) this.settled.set(input.reference, result);
    return result;
  }

  /** For a lookup that moves no money: resolves with `value`, or rejects like a real adapter would (never a synchronous throw). */
  lookup<T>(method: string, input: unknown, value: () => T): Promise<T> {
    const behavior = this.behavior(method, input);
    if (behavior === 'success') return Promise.resolve(value());
    if (behavior === 'failed' || behavior === 'rejected')
      return Promise.reject(new AppError('PROVIDER_REJECTED'));
    return Promise.reject(new AppError('PROVIDER_UNAVAILABLE'));
  }

  /** What a re-query of this reference says. Unknown references stay `pending`. */
  requery(method: string, reference: string): ProviderOutcome {
    this.calls.push({ method, input: reference });
    return (
      this.settled.get(reference) ?? {
        status: 'pending',
        providerRef: `FAKE-${reference}`,
      }
    );
  }

  /** Records the call and returns what it should do. For adapters whose answer is not an outcome. */
  behavior(method: string, input: unknown): FakeBehavior {
    this.calls.push({ method, input });
    return this.queue.shift() ?? this.fallback;
  }
}
