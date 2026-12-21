export default function Pagination({ page, totalPages, onPageChange, disabled }) {
  if (totalPages === 0) return null;

  return (
    <nav aria-label="Product result pages">
      <ul className="pagination pagination-sm mb-0 justify-content-center justify-content-md-end">
        <li className={`page-item ${page === 0 || disabled ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => onPageChange(page - 1)}
                  disabled={page === 0 || disabled}>Previous</button>
        </li>
        <li className="page-item disabled">
          <span className="page-link page-indicator">{page + 1} / {totalPages}</span>
        </li>
        <li className={`page-item ${page >= totalPages - 1 || disabled ? 'disabled' : ''}`}>
          <button type="button" className="page-link" onClick={() => onPageChange(page + 1)}
                  disabled={page >= totalPages - 1 || disabled}>Next</button>
        </li>
      </ul>
    </nav>
  );
}