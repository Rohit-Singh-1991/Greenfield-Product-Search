import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProductTable from './ProductTable.jsx';

describe('ProductTable', () => {
  it('shows product details and formats cents as USD', () => {
    render(<ProductTable items={[
      { id: 'FIX-001', name: 'Alpha Drill', category: 'TOOLS', priceCents: 10000 },
    ]} />);
    expect(screen.getByText('Alpha Drill')).toBeInTheDocument();
    expect(screen.getByText('TOOLS')).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('shows a useful empty state', () => {
    render(<ProductTable items={[]} />);
    expect(screen.getByText('No products found')).toBeInTheDocument();
  });
});