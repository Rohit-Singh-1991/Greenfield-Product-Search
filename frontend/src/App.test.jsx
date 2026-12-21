import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';

vi.mock('./api/products.js', () => ({
  searchProducts: vi.fn()
}));

import { searchProducts } from './api/products.js';

describe('Product search page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchProducts.mockResolvedValue({
      content: [{ id: 'p1', name: 'Wireless Headphones', description: 'Bluetooth audio', category: 'Electronics', price: 2499, active: true }],
      page: 0, size: 12, totalElements: 1, totalPages: 1, first: true, last: true
    });
  });

  it('loads products and displays the result count', async () => {
    render(<App />);
    expect(await screen.findByText('Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('1 products found')).toBeInTheDocument();
  });

  it('sends category filters to the search API', async () => {
    render(<App />);
    await screen.findByText('Wireless Headphones');
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Electronics' } });
    await waitFor(() => expect(searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: 'Electronics', page: 0 }), expect.anything()
    ));
  });
});