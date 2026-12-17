/** Queue and job names are constants (CONTRACTS section 10). A module adding a queue names it after itself. */
export const QUEUES = {
  webhooks: 'webhooks',
  settlement: 'settlement',
  notifications: 'notifications',
  maintenance: 'maintenance',
} as const;

export const JOBS = {
  webhooks: { process: 'process', sweep: 'sweep' },
  settlement: { requery: 'requery', sweep: 'sweep' },
  notifications: { send: 'send' },
  maintenance: {
    resetReviewSandbox: 'reset-review-sandbox',
    cleanup: 'cleanup',
  },
} as const;
