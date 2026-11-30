import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AdminCatalog } from "../components/AdminCatalog";
import { AdminPaging } from "../components/AdminPaging";
import { ENDPOINT } from "../config/constants";
import { useAdminPage } from "../hooks/useAdminPage";

export const AdminCatalogPage = () => {
  const [page, setPage] = useState(1);
  const { state } = useLocation();
  const { result, reload } = useAdminPage(ENDPOINT.adminProducts, "productos", page);
  return (
    <section aria-labelledby="admin-products">
      <div className="admin-toolbar">
        <h2 id="admin-products">Productos</h2>
        <Link className="btn btn-primary" to="/admin/AdminAgregarProducto">Agregar producto</Link>
      </div>
      {state?.productMessage && <p className="alert alert-success" role="status">{state.productMessage}</p>}
      {!result ? <p role="status">Cargando productos…</p> : result.error ? (
        <p role="alert">{result.error} <button type="button" className="btn btn-outline-secondary" onClick={reload}>Reintentar</button></p>
      ) : (
        <>
          {!result.rows.length && <p>No hay productos en esta página.</p>}
          <div className="admin-card-list">
            {result.rows.map((product) => <AdminCatalog key={product.id} product={product} onDeleted={reload} />)}
          </div>
          {(page > 1 || result.next) && <AdminPaging page={page} next={result.next} onPage={setPage} />}
        </>
      )}
    </section>
  );
};
