import { describe, expect, it, vi } from 'vitest';
import { paginate } from '../../../src/utils/pagination';

describe('auto-pagination iterator', () => {
  it('yields items across multiple pages until hasNextPage is false', async () => {
    const pages = [
      {
        data: ['a', 'b'],
        pagination: { page: 1, pageSize: 2, totalItems: 3, totalPages: 2, hasNextPage: true },
      },
      {
        data: ['c'],
        pagination: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2, hasNextPage: false },
      },
    ];
    const fetchPage = vi.fn(async ({ page = 1 }) => pages[page - 1]!);

    const collected: string[] = [];
    for await (const item of paginate(fetchPage, { pageSize: 2 })) {
      collected.push(item);
    }
    expect(collected).toEqual(['a', 'b', 'c']);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('stops when aborted mid-iteration or when page is empty', async () => {
    const controller = new AbortController();
    const fetchPage = vi.fn(async () => ({
      data: ['only'],
      pagination: { page: 1, pageSize: 1, totalItems: 10, totalPages: 10, hasNextPage: true },
    }));

    const out: string[] = [];
    for await (const item of paginate(fetchPage, { pageSize: 1 }, controller.signal)) {
      out.push(item);
      controller.abort();
    }
    expect(out).toEqual(['only']);
    expect(fetchPage).toHaveBeenCalledTimes(1);

    const emptyFetch = vi.fn(async () => ({
      data: [],
      pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1, hasNextPage: false },
    }));
    const emptyOut: string[] = [];
    for await (const item of paginate(emptyFetch)) {
      emptyOut.push(item);
    }
    expect(emptyOut).toEqual([]);
  });
});
