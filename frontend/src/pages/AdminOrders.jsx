import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { AdminLoadState } from "../components/AdminLoadState";
import { AdminPaging } from "../components/AdminPaging";
import { ENDPOINT } from "../config/constants";
import { adminError, adminHeaders, useAdminPage } from "../hooks/useAdminPage";
import { useAdminRecord } from "../hooks/useAdminRecord";
import { useAuth } from "../hooks/useAuth";
import { formatOrderAddress, formatOrderDate } from "../utils/orderDisplay";
import { formatPrice } from "../utils/formatPrice";

const filters = [["", "Todos"], ["Pendiente", "Pendientes"], ["Despachado", "Despachados"], ["Entregado", "Entregados"]];

export const AdminOrders = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get("estado") || "";
  const [page, setPage] = useState(1);
  const { result, reload } = useAdminPage(ENDPOINT.adminOrders, "pedidos", page, "estado", status);

  return (
    <section aria-labelledby="admin-orders-title">
      <p className="admin-kicker">Gestión de despacho</p>
      <h2 id="admin-orders-title">Pedidos</h2>
      <div className="admin-actions mb-3" role="group" aria-label="Estado de despacho">
        {filters.map(([value, label]) => (
          <button type="button" className="btn btn-outline-secondary" aria-pressed={status === value}
            key={label} onClick={() => { setPage(1); setParams(value ? { estado: value } : {}); }}>{label}</button>
        ))}
      </div>
      {!result || result.error ? <AdminLoadState error={result?.error} retry={reload} /> : (
        <>
          {!result.rows.length && <p>No hay pedidos en este estado.</p>}
          <ul className="admin-card-list">
            {result.rows.map((order) => (
              <li className="admin-card admin-record" key={order.id}>
                <div>
                  <h3>Pedido #{order.id}</h3>
                  <p className="mb-0">{order.cliente.nombre} {order.cliente.apellido}</p>
                  <time dateTime={order.fecha}>{formatOrderDate(order.fecha)}</time>
                </div>
                <div className="admin-actions">
                  <span className={`admin-badge ${order.estadoDespacho === "Pendiente" ? "admin-badge-warn" : ""}`}>{order.estadoDespacho}</span>
                  <Link className="btn btn-outline-primary" to={{ pathname: `/admin/orders/${order.id}`, search: params.toString() }}>Ver pedido</Link>
                </div>
              </li>
            ))}
          </ul>
          {(page > 1 || result.next) && <AdminPaging page={page} next={result.next} onPage={setPage} />}
        </>
      )}
    </section>
  );
};

const OrderDetail = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { session } = useAuth();
  const { result, reload } = useAdminRecord(ENDPOINT.adminOrder(id), "pedido");
  const [tracking, setTracking] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const order = result?.record;
  const nextStatus = order?.estado === "Completado"
    ? { Pendiente: "Despachado", Despachado: "Entregado" }[order.estadoDespacho] : null;

  const advance = async (event) => {
    event.preventDefault();
    if (saving || !nextStatus) return;
    setSaving(true);
    setFeedback(null);
    try {
      await axios.patch(ENDPOINT.dispatchOrder(id), {
        estado: nextStatus,
        ...(nextStatus === "Despachado" && { seguimiento: tracking.trim() }),
      }, { headers: adminHeaders(session?.token) });
      reload();
      setTracking("");
      setFeedback({ message: nextStatus === "Despachado" ? "Pedido marcado como despachado." : "Pedido marcado como entregado." });
    } catch (error) {
      setFeedback({ message: adminError(error, "No pudimos actualizar el despacho."), error: true, stale: error.response?.status === 409 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="admin-order-title">
      <Link className="admin-back" to={{ pathname: "/admin/orders", search: params.toString() }}>← Volver a pedidos</Link>
      <h2 id="admin-order-title">Pedido #{id}</h2>
      {feedback && (
        <p className={`alert ${feedback.error ? "alert-warning" : "alert-success"}`} role={feedback.error ? "alert" : "status"}>
          {feedback.message} {feedback.stale && <button type="button" className="btn btn-outline-secondary" onClick={() => {
            setFeedback(null);
            reload();
          }}>Actualizar pedido</button>}
        </p>
      )}
      {!order ? <AdminLoadState error={result?.error} retry={reload} /> : (
        <div className="admin-detail-grid">
          <article className="admin-card">
            <div className="admin-toolbar">
              <h3>Productos</h3>
              <time dateTime={order.fecha}>{formatOrderDate(order.fecha)}</time>
            </div>
            <ul className="admin-record-list">
              {order.items.map((item) => (
                <li key={item.productoId}>
                  <div>{item.nombre} <small>× {item.cantidad} · {formatPrice(item.precioUnitario)} por unidad</small></div>
                  <strong>{formatPrice(item.cantidad * item.precioUnitario)}</strong>
                </li>
              ))}
            </ul>
            <p className="admin-price mt-3 mb-0">Total: {formatPrice(order.total)} <small>CLP</small></p>
          </article>
          <article className="admin-card">
            <h3>Despacho</h3>
            <p className={`admin-badge ${order.estadoDespacho === "Pendiente" ? "admin-badge-warn" : ""}`}>{order.estadoDespacho}</p>
            <dl className="admin-facts">
              <div><dt>Cliente</dt><dd>{order.cliente.nombre} {order.cliente.apellido}</dd><dd>{order.cliente.correo}</dd></div>
              <div><dt>Dirección</dt><dd>{formatOrderAddress(order.direccion)}</dd>
                {order.direccion.referencias && <dd>Referencias: {order.direccion.referencias}</dd>}
              </div>
              <div><dt>Compra simulada</dt><dd>{order.estado}</dd></div>
              {order.seguimiento && <div><dt>Seguimiento</dt><dd>{order.seguimiento}</dd></div>}
              {order.despachadoEn && <div><dt>Fecha de despacho</dt><dd>{formatOrderDate(order.despachadoEn)}</dd></div>}
              {order.entregadoEn && <div><dt>Fecha de entrega</dt><dd>{formatOrderDate(order.entregadoEn)}</dd></div>}
            </dl>
            {nextStatus && (
              <form className="mt-3" onSubmit={advance}>
                {nextStatus === "Despachado" && (
                  <div className="mb-3">
                    <label className="form-label" htmlFor="order-tracking">Seguimiento (opcional)</label>
                    <input id="order-tracking" className="form-control" maxLength={100} value={tracking}
                      onChange={(event) => setTracking(event.target.value)} disabled={saving} />
                  </div>
                )}
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? "Guardando…" : `Marcar como ${nextStatus.toLowerCase()}`}
                </button>
                <p className="admin-hint mb-0 mt-2">Actualización manual. No envía una solicitud al transportista.</p>
              </form>
            )}
          </article>
        </div>
      )}
    </section>
  );
};

export const AdminOrderDetail = () => {
  const { id } = useParams();
  return <OrderDetail key={id} />;
};
