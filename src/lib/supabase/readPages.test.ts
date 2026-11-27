import { expect, it } from 'vitest';
import { readPages } from './readPages';

it('reads all records beyond the default API row cap using the last ID as cursor', async () => {
  const rows = Array.from({ length: 1001 }, (_, index) => ({
    id: String(index).padStart(4, '0'),
  }));
  const actual = await readPages(async (after, limit) => ({
    error: null,
    data: rows
      .filter(({ id }) => after === undefined || id > after)
      .slice(0, limit),
  }));
  expect(actual).toEqual(rows);
});
