function formatPrice(priceCents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
    .format(priceCents / 100);
}

export default function ProductTable({ items }) {
  if (items.length === 0) {
    return (
      <div className="empty-state text-center py-5">
        <div className="empty-icon mb-3" aria-hidden="true">⌕</div>
        <h2 className="h5 mb-1">No products found</h2>
        <p className="text-secondary mb-0">Try a different name or category.</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Category</th>
            <th scope="col" className="text-end">Price</th>
          </tr>
        </thead>
        <tbody>
          {items.map((product) => (
            <tr key={product.id}>
              <td>
                <div className="fw-semibold">{product.name}</div>
                <small className="text-secondary">{product.id}</small>
              </td>
              <td><span className="category-pill">{product.category}</span></td>
              <td className="text-end fw-semibold">{formatPrice(product.priceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}