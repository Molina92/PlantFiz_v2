import { Link } from "react-router-dom";
import { AdminLoadState } from "../components/AdminLoadState";
import { ENDPOINT } from "../config/constants";
import { useAdminRecord } from "../hooks/useAdminRecord";
import { formatOrderDate } from "../utils/orderDisplay";

export const AdminDashboard = () => {
  const { result, reload } = useAdminRecord(ENDPOINT.adminSummary, "resumen");
  const summary = result?.record;
  return (
    <section aria-labelledby="admin-summary-title">
      <p className="admin-kicker">Vista general</p>
      <h2 id="admin-summary-title">Resumen</h2>
      {!summary ? <AdminLoadState error={result?.error} retry={reload} /> : (
        <>
          <div className="admin-metrics">
            <Link className="admin-card admin-metric" to="/admin/orders?estado=Pendiente"><strong>{summary.pendientes}</strong> Pedidos pendientes</Link>
            <Link className="admin-card admin-metric" to="/admin/products?stock=agotado"><strong>{summary.agotados}</strong> Productos sin stock</Link>
            <Link className="admin-card admin-metric" to="/admin/users"><strong>{summary.usuarios}</strong> Usuarios registrados</Link>
          </div>
          <div className="admin-card mt-4">
            <h3>Pedidos pendientes más antiguos</h3>
            {summary.prioritarios.length ? (
              <ul className="admin-record-list">
                {summary.prioritarios.map((item) => (
                  <li key={item.id}>
                    <Link to={`/admin/orders/${item.id}`}>Pedido #{item.id} · {item.cliente}</Link>
                    <time dateTime={item.fecha}>{formatOrderDate(item.fecha)}</time>
                  </li>
                ))}
              </ul>
            ) : <p className="mb-0">No hay pedidos pendientes.</p>}
          </div>
        </>
      )}
    </section>
  );
};
