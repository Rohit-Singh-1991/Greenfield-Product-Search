import { useEffect, useMemo, useState } from 'react';
import { searchProducts } from './api/products.js';

const EMPTY_PAGE = { content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 };

export default function App() {
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [direction, setDirection] = useState('asc');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(EMPTY_PAGE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await searchProducts({
          q: term.trim(), category, activeOnly, sortBy, direction, page, size: 12
        }, controller.signal);
        setResult(data);
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, term ? 300 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, category, activeOnly, sortBy, direction, page]);

  const categories = useMemo(
    () => ['Accessories', 'Electronics', 'Fashion', 'Fitness', 'Home', 'Stationery'],
    []
  );

  function updateFilter(setter, value) {
    setter(value);
    setPage(0);
  }

  function resetFilters() {
    setTerm('');
    setCategory('');
    setActiveOnly(false);
    setSortBy('name');
    setDirection('asc');
    setPage(0);
  }

  return (
    <main className="app-shell">
      <nav className="navbar navbar-expand-lg bg-white border-bottom">
        <div className="container py-2">
          <a className="navbar-brand fw-bold brand" href="/">greenfield<span>.</span></a>
          <span className="small text-secondary">Product catalogue</span>
        </div>
      </nav>

      <section className="container py-5">
        <div className="hero mb-4">
          <p className="eyebrow mb-2">DISCOVER YOUR NEXT FAVOURITE</p>
          <h1 className="display-5 fw-semibold mb-2">Find the right product.</h1>
          <p className="text-secondary mb-0">Search the catalogue, narrow your results and compare products.</p>
        </div>

        <div className="search-panel card border-0 shadow-sm mb-4">
          <div className="card-body p-3 p-md-4">
            <label htmlFor="product-search" className="form-label fw-semibold">Search products</label>
            <input id="product-search" className="form-control form-control-lg"
              placeholder="Start typing a product name..." value={term}
              onChange={(event) => updateFilter(setTerm, event.target.value)} />
            <div className="row g-3 mt-1 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="category" className="form-label">Category</label>
                <select id="category" className="form-select" value={category}
                  onChange={(event) => updateFilter(setCategory, event.target.value)}>
                  <option value="">All categories</option>
                  {categories.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label htmlFor="sort" className="form-label">Sort by</label>
                <select id="sort" className="form-select" value={`${sortBy}-${direction}`}
                  onChange={(event) => {
                    const [field, order] = event.target.value.split('-');
                    setSortBy(field); setDirection(order); setPage(0);
                  }}>
                  <option value="name-asc">Name: A to Z</option>
                  <option value="name-desc">Name: Z to A</option>
                  <option value="price-asc">Price: Low to high</option>
                  <option value="price-desc">Price: High to low</option>
                  <option value="createdAt-desc">Newest first</option>
                </select>
              </div>
              <div className="col-12 col-md-4 d-flex justify-content-between align-items-center gap-2">
                <div className="form-check">
                  <input id="active-only" className="form-check-input" type="checkbox"
                    checked={activeOnly} onChange={(event) => updateFilter(setActiveOnly, event.target.checked)} />
                  <label className="form-check-label" htmlFor="active-only">Active products only</label>
                </div>
                <button className="btn btn-link text-decoration-none px-0" onClick={resetFilters}>Reset</button>
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 mb-0">Products</h2>
          <span className="small text-secondary" aria-live="polite">
            {loading ? 'Updating results…' : `${result.totalElements} products found`}
          </span>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {!error && !loading && result.content.length === 0 && (
          <div className="empty-state text-center py-5">
            <h3 className="h5">No products found</h3>
            <p className="text-secondary mb-3">Try a different search term or clear your filters.</p>
            <button className="btn btn-outline-dark" onClick={resetFilters}>Clear filters</button>
          </div>
        )}

        <div className="row g-3">
          {result.content.map((product) => (
            <div className="col-12 col-sm-6 col-lg-4" key={product.id}>
              <article className="card product-card h-100">
                <div className="product-art"><span>{product.category}</span></div>
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between gap-2 align-items-start mb-2">
                    <h3 className="h6 fw-semibold mb-0">{product.name}</h3>
                    <span className={`badge ${product.active ? 'text-bg-success' : 'text-bg-secondary'}`}>
                      {product.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-secondary small flex-grow-1">{product.description}</p>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold fs-5">₹{Number(product.price).toLocaleString('en-IN')}</span>
                    <span className="small text-secondary">{product.category}</span>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>

        {result.totalPages > 1 && (
          <nav className="d-flex justify-content-center align-items-center gap-3 mt-4" aria-label="Product pages">
            <button className="btn btn-outline-secondary btn-sm" disabled={result.first || loading}
              onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button>
            <span className="small text-secondary">Page {result.page + 1} of {result.totalPages}</span>
            <button className="btn btn-outline-secondary btn-sm" disabled={result.last || loading}
              onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </section>
      <footer className="border-top bg-white py-3 text-center small text-secondary">
        Greenfield Product Search · Product catalogue demo
      </footer>
    </main>
  );
}