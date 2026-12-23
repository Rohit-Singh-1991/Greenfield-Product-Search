import { useState } from 'react';
import Pagination from './components/Pagination.jsx';
import ProductTable from './components/ProductTable.jsx';
import SearchFilters from './components/SearchFilters.jsx';
import { useProductSearch } from './hooks/useProductSearch.js';

export default function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  // Keep the current page state here so every filter change can reset it.
  const [page, setPage] = useState(0);
  const { items, total, totalPages, loading, error } = useProductSearch(query, category, page);

  // A new search starts from the first page; the previous page may not exist.
  function updateQuery(value) {
    setQuery(value);
    setPage(0);
  }

  function updateCategory(value) {
    setCategory(value);
    setPage(0);
  }

  function clearFilters() {
    setQuery('');
    setCategory('');
    setPage(0);
  }

  return (
    <main className="app-shell">
      <div className="container py-4 py-lg-5">
        <header className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
          <div>
            <div className="brand-mark mb-2"><span className="brand-dot" /> SEARCHHUB</div>
            <h1 className="display-6 fw-semibold mb-1">Product catalog</h1>
            <p className="text-secondary mb-0">Find the right item across the catalog.</p>
          </div>
          <div className="catalog-meta">
            <span className="meta-label">PRODUCT SEARCH</span>
            <span className="meta-value">Live catalog</span>
          </div>
        </header>

        <SearchFilters query={query} category={category}
          onQueryChange={updateQuery} onCategoryChange={updateCategory} onClear={clearFilters} />

        <section className="results-card card border-0 shadow-sm mt-4" aria-labelledby="results-title">
          <div className="card-body p-0">
            <div className="results-heading d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 px-3 px-md-4 py-3">
              <div>
                <h2 id="results-title" className="h6 fw-semibold mb-1">Search results</h2>
                <p className="small text-secondary mb-0">
                  {loading ? 'Updating results…' : `${total.toLocaleString()} products found`}
                </p>
              </div>
              <span className="small text-secondary">Sorted by product name</span>
            </div>
            {error && <div className="alert alert-danger mx-3 mx-md-4 mt-2" role="alert">{error}</div>}
            {loading && items.length === 0 ? (
              <div className="py-5 text-center" role="status">
                <span className="spinner-border spinner-border-sm text-primary me-2" aria-hidden="true" />
                Loading products…
              </div>
            ) : <ProductTable items={items} />}
            <div className="results-footer d-flex flex-column flex-md-row align-items-center justify-content-between gap-3 px-3 px-md-4 py-3">
              <span className="small text-secondary">
                {total === 0 ? 'No results to display' : `Showing page ${page + 1} of ${totalPages}`}
              </span>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} disabled={loading} />
            </div>
          </div>
        </section>

        <footer className="text-center small text-secondary mt-4">
          SearchHub · Product search powered by Spring Boot and MongoDB
        </footer>
      </div>
    </main>
  );
}