import { describe, expect, it } from 'vitest';
import { pageArgs, pageMeta, paginationSchema } from '../pagination';

describe('pagination', () => {
  it('defaults to page 1, 20 per page', () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it('reads query strings and caps the limit at 100', () => {
    expect(paginationSchema.parse({ page: '3', limit: '500' })).toEqual({
      page: 3,
      limit: 100,
    });
  });

  it.each([{ page: '0' }, { page: '-1' }, { limit: '0' }, { page: 'x' }])(
    'rejects %j',
    (query) => {
      expect(paginationSchema.safeParse(query).success).toBe(false);
    }
  );

  it('computes skip, take and meta', () => {
    const query = { page: 3, limit: 20 };
    expect(pageArgs(query)).toEqual({ skip: 40, take: 20 });
    expect(pageMeta(query, 45)).toEqual({
      page: 3,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
    expect(pageMeta(query, 0).totalPages).toBe(0);
  });
});
