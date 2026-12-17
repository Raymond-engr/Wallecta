import { describe, expect, it } from 'vitest';
import { NOTIFICATION_TYPES, resolveChannels } from '../notifications.catalog';
import { renderNotificationEmail } from '../notifications.email';

describe('resolveChannels', () => {
  it('sends the known types everywhere', () => {
    for (const type of Object.values(NOTIFICATION_TYPES))
      expect(resolveChannels(type)).toEqual(['in_app', 'push', 'email']);
  });

  it('keeps an unknown type in the app: list, live event and push, no email', () => {
    expect(resolveChannels('SOMETHING_NEW')).toEqual(['in_app', 'push']);
    // A type that is a property of Object.prototype must not count as known.
    expect(resolveChannels('toString')).toEqual(['in_app', 'push']);
  });

  it('lets the sender choose, without duplicates', () => {
    expect(resolveChannels('PIN_LOCKED', ['email'])).toEqual(['email']);
    expect(resolveChannels('X', ['push', 'push', 'in_app'])).toEqual([
      'push',
      'in_app',
    ]);
    expect(resolveChannels('X', [])).toEqual(['in_app', 'push']);
  });
});

describe('renderNotificationEmail', () => {
  const base = { firstName: 'Ada', title: 'Hello', body: 'Body text' };

  it('uses the template of a known type', () => {
    expect(
      renderNotificationEmail({ ...base, type: 'PIN_LOCKED' }).subject
    ).toContain('PIN is locked');
    const queued = renderNotificationEmail({
      ...base,
      type: 'WITHDRAWAL_QUEUED',
      data: { amount: '5000.00', reference: 'WLT-20261216-ABC234' },
    });
    expect(queued.text).toContain('NGN 5000.00');
    expect(queued.text).toContain('WLT-20261216-ABC234');
  });

  it('picks the support wording from the ticket status', () => {
    const resolved = renderNotificationEmail({
      ...base,
      type: 'SUPPORT_TICKET_UPDATED',
      data: { status: 'RESOLVED' },
    });
    expect(resolved.subject).toContain('resolved');
    // An unknown status falls back to the title and body the sender wrote.
    const odd = renderNotificationEmail({
      ...base,
      type: 'SUPPORT_TICKET_UPDATED',
      data: { status: 'WHATEVER' },
    });
    expect(odd.subject).toBe('Hello');
  });

  it('ignores a data value that is not text', () => {
    const email = renderNotificationEmail({
      ...base,
      type: 'WITHDRAWAL_COMPLETED',
      data: { amount: 5000, reference: null },
    });
    expect(email.text).not.toContain('Amount:');
    expect(email.text).not.toContain('Reference:');
  });

  it('sends any other type as its title and body', () => {
    const email = renderNotificationEmail({ ...base, type: 'SOMETHING_NEW' });
    expect(email.subject).toBe('Hello');
    expect(email.text).toContain('Body text');
  });
});
