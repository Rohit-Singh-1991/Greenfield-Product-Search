const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export async function searchProducts(params, signal) {
  const query = new URLSearchParams(params);
  const response = await fetch(`${API_URL}/api/products?${query}`, { signal });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Unable to load products. Please try again.');
  }
  return response.json();
}