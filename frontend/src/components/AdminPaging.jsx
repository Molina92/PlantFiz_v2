// eslint-disable-next-line react/prop-types -- Pagination receives primitive values and a callback.
export const AdminPaging = ({ page, next, onPage }) => (
  <nav className="admin-actions" aria-label="Paginación">
    <button type="button" className="btn btn-outline-secondary" disabled={page === 1} onClick={() => onPage(page - 1)}>Anterior</button>
    <span>Página {page}</span>
    <button type="button" className="btn btn-outline-secondary" disabled={!next} onClick={() => onPage(page + 1)}>Siguiente</button>
  </nav>
);
