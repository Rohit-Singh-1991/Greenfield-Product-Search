import { useEffect, useState } from 'react';
import { searchProducts } from '../services/productService.js';

/**
 * Loads one page of products when the search options change.
 * Debouncing avoids a request for every keystroke, and AbortController
 * prevents an older request from replacing results for a newer search.
 */
export function useProductSearch(query, category, page, size = 20) {
  const [result, setResult] = useState({
    items: [], page: 0, size, total: 0, totalPages: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let requestIsCurrent = true;

    setLoading(true);
    setError('');
    // Wait until typing pauses before sending the request.
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchProducts({
          query, category, page, size, signal: controller.signal,
        });
        if (requestIsCurrent) setResult(data);
      } catch (requestError) {
        if (requestIsCurrent && requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      } finally {
        if (requestIsCurrent) setLoading(false);
      }
    }, 300);

    return () => {
      requestIsCurrent = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, category, page, size]);

  return { ...result, loading, error };
}