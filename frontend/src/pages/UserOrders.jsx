import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import { ENDPOINT } from "../config/constants";
import { useAuth } from "../hooks/useAuth";
import { formatPrice } from "../utils/formatPrice";
import { formatOrderAddress } from "../utils/orderDisplay";
import "./Purchase.css";

const dateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeStyle: "short" });

export const UserOrders = () => {
  const { session } = useAuth();
  const { state } = useLocation();
  const [history, setHistory] = useState({ status: "loading", orders: [] });
  const [attempt, setAttempt] = useState(0);
  const token = session?.token;

  useEffect(() => {
    const controller = new AbortController();
    axios.get(ENDPOINT.myOrders, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setHistory({ status: "ready", orders: data.pedidos });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setHistory({ status: error.response?.status === 401 ? "expired" : "error", orders: [] });
        }
      });
    return () => controller.abort();
  }, [token, attempt]);

  const retry = () => {
    setHistory({ status: "loading", orders: [] });
    setAttempt((current) => current + 1);
  };

  return (
    <section aria-labelledby="account-orders">
      <p className="store-kicker">Historial de pedidos</p>
      <h2 id="account-orders">Mis compras</h2>
      {state?.confirmedOrder && (
        <p className="store-purchase-confirmed" role="status">
          <strong>Compra confirmada:</strong> tu pedido #{state.confirmedOrder} quedó registrado. No se realizó ningún cobro.
        </p>
      )}
      {history.status === "loading" && <p role="status">Cargando tus compras…</p>}
      {history.status === "expired" && <p role="alert">Tu sesión venció. <Link to="/login">Vuelve a iniciar sesión</Link>.</p>}
      {history.status === "error" && (
        <div className="store-account-card">
          <p role="alert">No pudimos cargar tu historial de compras.</p>
          <button className="store-button store-button-outline" type="button" onClick={retry}>Volver a intentar</button>
        </div>
      )}
      {history.status === "ready" && (history.orders.length ? (
        <ol className="store-purchase-history">
          {history.orders.map((order) => (
            <li key={order.id}>
              <article className="store-account-card">
                <header className="store-purchase-order-header">
                  <div>
                    <h3>Pedido #{order.id}</h3>
                    <time dateTime={order.fecha}>{dateFormat.format(new Date(order.fecha))}</time>
                  </div>
                  <span className="store-purchase-status">{order.estado}</span>
                </header>
                <ul className="store-purchase-items" aria-label="Productos comprados">
                  {order.items.map((item) => (
                    <li key={item.productoId}>
                      <span>{item.nombre} <small>× {item.cantidad} · {formatPrice(item.precioUnitario)} por unidad</small></span>
                      <strong>{formatPrice(item.precioUnitario * item.cantidad)}</strong>
                    </li>
                  ))}
                </ul>
                <dl className="store-purchase-order-footer">
                  <div>
                    <dt>Dirección de despacho</dt>
                    <dd>{formatOrderAddress(order.direccion)}</dd>
                    {order.direccion.referencias && <dd>Referencias: {order.direccion.referencias}</dd>}
                  </div>
                  {order.estadoDespacho && (
                    <div>
                      <dt>Estado de despacho</dt>
                      <dd>{order.estadoDespacho}</dd>
                      {order.seguimiento && <dd>Seguimiento: {order.seguimiento}</dd>}
                      {order.despachadoEn && <dd>Despachado: {dateFormat.format(new Date(order.despachadoEn))}</dd>}
                      {order.entregadoEn && <dd>Entregado: {dateFormat.format(new Date(order.entregadoEn))}</dd>}
                    </div>
                  )}
                  <div>
                    <dt>Total del pedido</dt>
                    <dd><strong>{formatPrice(order.total)}</strong></dd>
                  </div>
                </dl>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <div className="store-account-card">
          <p>Aún no tienes compras registradas.</p>
          <Link to="/catalogo" className="store-button">Explorar el catálogo</Link>
        </div>
      ))}
    </section>
  );
};
