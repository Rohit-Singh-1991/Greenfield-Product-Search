import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchProducts } from './productService.js';

afterEach(() => vi.unstubAllGlobals());

describe('searchProducts', () => {
  it('sends query, category and paging values', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], page: 0, size: 20, total: 0, totalPages: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await searchProducts({
      query: 'alpha', category: 'TOOLS', page: 0, size: 20,
      signal: new AbortController().signal,
    });

    expect(fetchMock.mock.calls[0][0]).toContain('q=alpha');
    expect(fetchMock.mock.calls[0][0]).toContain('category=TOOLS');
    expect(fetchMock.mock.calls[0][0]).toContain('size=20');
  });

  it('shows validation detail returned by the API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, json: async () => ({ message: 'Invalid page number.' }),
    }));
    await expect(searchProducts({
      query: '', category: '', page: -1, size: 20,
      signal: new AbortController().signal,
    })).rejects.toThrow('Invalid page number.');
  });
});