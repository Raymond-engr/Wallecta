import { describe, expect, it } from 'vitest';
import type { OtpPurpose } from '../../../common/utils/otp';
import {
  renderAccountDeletionEmail,
  renderGenericEmail,
  renderOtpEmail,
  renderPinLockedEmail,
  renderSupportTicketEmail,
  renderWithdrawalCompletedEmail,
  renderWithdrawalQueuedEmail,
} from '../messages';
import { BRAND_COLOR } from '../styles';

const PURPOSES: OtpPurpose[] = [
  'VERIFY_EMAIL',
  'LOGIN_DEVICE',
  'PASSWORD_RESET',
  'WITHDRAWAL',
  'CRYPTO_PAYOUT',
];

describe('email templates', () => {
  it('uses the Wallecta brand colour', () => {
    expect(BRAND_COLOR).toBe('#2f2fe4');
    expect(renderPinLockedEmail({ firstName: 'Ada' }).html).toContain(
      '#2f2fe4'
    );
  });

  it.each(PURPOSES)(
    'the %s code email shows the code in the body, never in the subject',
    (purpose) => {
      const email = renderOtpEmail({
        purpose,
        firstName: 'Ada',
        code: '482913',
      });
      expect(email.html).toContain('482913');
      expect(email.text).toContain('482913');
      expect(email.subject).not.toContain('482913');
      expect(email.subject).toMatch(/Wallecta/);
      expect(email.html).toContain('10 minutes');
    }
  );

  it('gives each code purpose its own wording', () => {
    const subjects = PURPOSES.map(
      (purpose) =>
        renderOtpEmail({ purpose, firstName: 'Ada', code: '111111' }).subject
    );
    expect(new Set(subjects).size).toBe(PURPOSES.length);
  });

  it('shows the withdrawal amount and reference when they are known', () => {
    const queued = renderWithdrawalQueuedEmail({
      firstName: 'Ada',
      amount: '5000.00',
      reference: 'WLT-20261215-ABC234',
    });
    expect(queued.text).toContain('NGN 5000.00');
    expect(queued.text).toContain('WLT-20261215-ABC234');
    const completed = renderWithdrawalCompletedEmail({ firstName: 'Ada' });
    expect(completed.text).not.toContain('Amount:');
    expect(completed.subject).toContain('complete');
  });

  it('builds the deletion email around a button and no code', () => {
    const email = renderAccountDeletionEmail({
      firstName: 'Ada',
      url: 'https://wallecta.test/account/delete?token=abc',
    });
    expect(email.html).toContain('href="https://wallecta.test/account/delete');
    expect(email.html).toContain('30 minutes');
    expect(email.html).not.toContain('class="code"');
  });

  it('has a support ticket email for every status the user is told about', () => {
    for (const status of ['IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const) {
      const email = renderSupportTicketEmail({ firstName: 'Ada', status });
      expect(email.subject).toMatch(/support request/i);
    }
  });

  it('escapes names and text it is given', () => {
    const email = renderGenericEmail({
      firstName: '<b>Ada</b>',
      title: 'Hello',
      body: '<script>alert(1)</script>',
    });
    expect(email.html).not.toContain('<script>alert');
    expect(email.html).not.toContain('<b>Ada</b>');
    expect(email.html).toContain('&lt;script&gt;');
  });

  it('greets without a name when there is none', () => {
    expect(renderPinLockedEmail({ firstName: '  ' }).text).toContain('Hi,');
  });
});
