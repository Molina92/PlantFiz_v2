// eslint-disable-next-line react/prop-types -- Status component accepts an error message and retry callback.
export const AdminLoadState = ({ error, retry }) => error ? (
  <div className="admin-card">
    <p role="alert">{error}</p>
    <button type="button" className="btn btn-outline-secondary" onClick={retry}>Reintentar</button>
  </div>
) : <p role="status">Cargando…</p>;
