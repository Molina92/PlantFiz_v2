import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AdminCatalog } from "../components/AdminCatalog";
import { AdminPaging } from "../components/AdminPaging";
import { ENDPOINT } from "../config/constants";
import { useAdminPage } from "../hooks/useAdminPage";

export const AdminCatalogPage = () => {
  const [page, setPage] = useState(1);
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const lowStock = params.get("stock") === "agotado";
  const { result, reload } = useAdminPage(ENDPOINT.adminProducts, "productos", page, "stock", lowStock ? "agotado" : "");
  return (
    <section aria-labelledby="admin-products">
      <div className="admin-toolbar">
        <h2 id="admin-products">Productos</h2>
        <Link className="btn btn-primary" to="/admin/AdminAgregarProducto">Agregar producto</Link>
      </div>
      <div className="admin-actions mb-3" role="group" aria-label="Filtro de stock">
        <button type="button" className="btn btn-outline-secondary" aria-pressed={!lowStock}
          onClick={() => { setPage(1); setParams({}); }}>Todos</button>
        <button type="button" className="btn btn-outline-secondary" aria-pressed={lowStock}
          onClick={() => { setPage(1); setParams({ stock: "agotado" }); }}>Sin stock</button>
      </div>
      {state?.productMessage && <p className="alert alert-success" role="status">{state.productMessage}</p>}
      {!result ? <p role="status">Cargando productos…</p> : result.error ? (
        <p role="alert">{result.error} <button type="button" className="btn btn-outline-secondary" onClick={reload}>Reintentar</button></p>
      ) : (
        <>
          {!result.rows.length && <p>No hay productos en esta página.</p>}
          <div className="admin-product-grid">
            {result.rows.map((product) => <AdminCatalog key={product.id} product={product} onDeleted={reload} />)}
          </div>
          {(page > 1 || result.next) && <AdminPaging page={page} next={result.next} onPage={setPage} />}
        </>
      )}
    </section>
  );
};
