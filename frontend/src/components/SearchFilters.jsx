export default function SearchFilters({ query, category, onQueryChange, onCategoryChange, onClear }) {
  return (
    <div className="search-panel card border-0 shadow-sm">
      <div className="card-body p-3 p-md-4">
        <div className="row g-3 align-items-start">
          <div className="col-12 col-md-7">
            <label htmlFor="product-query" className="form-label fw-semibold">Product name</label>
            <div className="input-group input-group-lg">
              <span className="input-group-text bg-white border-end-0" aria-hidden="true">⌕</span>
              <input
                id="product-query"
                className="form-control border-start-0 ps-1"
                type="search"
                placeholder="Search by name prefix..."
                value={query}
                maxLength={80}
                onChange={(event) => onQueryChange(event.target.value)}
              />
            </div>
            <div className="form-text">Search matches the beginning of a product name.</div>
          </div>
          <div className="col-12 col-md-3">
            <label htmlFor="product-category" className="form-label fw-semibold">Category</label>
            <select
              id="product-category"
              className="form-select form-select-lg"
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
            >
              <option value="">All categories</option>
              <option value="TOOLS">Tools</option>
              <option value="OFFICE">Office</option>
              <option value="ELECTRONICS">Electronics</option>
            </select>
          </div>
          <div className="col-12 col-md-2 d-grid filter-actions">
            <button type="button" className="btn btn-outline-secondary btn-lg" onClick={onClear}>
              Clear filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
