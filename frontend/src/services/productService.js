const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const API_URL = `${API_BASE_URL}/api/products/search`;

/**
 * Calls the search endpoint with the current filters and page details.
 * Keeping fetch logic here leaves the React components focused on the UI.
 */
export async function searchProducts({ query, category, page, size, signal }) {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
    size: String(size),
  });

  if (category) params.set('category', category);

  const response = await fetch(`${API_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    let message = 'Something went wrong while searching. Please try again.';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      // Some reverse proxies return a non-JSON error page.
    }
    throw new Error(message);
  }
  return response.json();
}
