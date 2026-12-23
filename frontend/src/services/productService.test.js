import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchProducts } from './productService.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('searchProducts', () => {
  it('sends query, category and paging values', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], page: 0, size: 20, total: 0, totalPages: 0 }),
    });
    const signal = new AbortController().signal;
    vi.stubGlobal('fetch', fetchMock);

    await searchProducts({
      query: 'alpha', category: 'TOOLS', page: 0, size: 20, signal,
    });

    const [requestUrl, requestOptions] = fetchMock.mock.calls[0];
    expect(requestUrl).toContain('q=alpha');
    expect(requestUrl).toContain('category=TOOLS');
    expect(requestUrl).toContain('size=20');
    expect(requestOptions.signal).toBe(signal);
  });

  it('uses the configured API origin in deployed environments', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://catalog-api.example.com/');
    vi.resetModules();

    const { searchProducts: searchWithConfiguredOrigin } = await import('./productService.js');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], page: 0, size: 20, total: 0, totalPages: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await searchWithConfiguredOrigin({
      query: '', category: '', page: 0, size: 20,
      signal: new AbortController().signal,
    });

    expect(fetchMock.mock.calls[0][0]).toMatch(
      /^https:\/\/catalog-api\.example\.com\/api\/products\/search\?/,
    );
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
