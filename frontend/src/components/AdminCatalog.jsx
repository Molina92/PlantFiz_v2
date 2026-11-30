import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ENDPOINT } from "../config/constants";
import { useAuth } from "../hooks/useAuth";
import { adminError, adminHeaders } from "../hooks/useAdminPage";
import { formatPrice } from "../utils/formatPrice";
import PlantImage from "./PlantImage";

// eslint-disable-next-line react/prop-types -- The catalog passes the plant record and a refresh callback.
export const AdminCatalog = ({ product: { id, nombre_planta, imagen_url, precio, cantidad }, onDeleted }) => {
  const { session } = useAuth();
  const [confirmation, setConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(precio);
  const [draftPrice, setDraftPrice] = useState(null);
  const [success, setSuccess] = useState("");
  const priceField = useRef(null);
  const priceButton = useRef(null);
  const restoreFocus = useRef(false);
  const editingPrice = draftPrice !== null;

  useEffect(() => {
    if (editingPrice) priceField.current?.focus();
    else if (restoreFocus.current) {
      priceButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [editingPrice]);

  const closePrice = () => {
    restoreFocus.current = true;
    setDraftPrice(null);
  };

  const savePrice = async (event) => {
    event.preventDefault();
    if (busy) return;
    const price = Number(draftPrice);
    if (!/^\d+$/.test(draftPrice) || !Number.isInteger(price) || price > 2147483647) {
      setError("Ingresa un precio entero válido.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.patch(ENDPOINT.editarPlanta(id), { precio: price }, { headers: adminHeaders(session?.token) });
      setCurrentPrice(data.data.precio);
      setSuccess("Precio actualizado.");
      closePrice();
    } catch (error) {
      setError(adminError(error, "No pudimos cambiar el precio."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await axios.delete(ENDPOINT.eliminarPlanta(id), { headers: adminHeaders(session?.token) });
      onDeleted();
    } catch (error) {
      setError(adminError(error, "No pudimos eliminar el producto."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="admin-card admin-product-card">
      <div className="admin-card-media"><PlantImage src={imagen_url} alt="" /></div>
      <div className="admin-product-body">
        <p className={`admin-badge ${cantidad > 0 ? "" : "admin-badge-warn"}`}>{cantidad > 0 ? `Stock: ${cantidad}` : "Sin stock"}</p>
        <h3>{nombre_planta}</h3>
        <p className="admin-price">{formatPrice(currentPrice)} <small>CLP</small></p>
        {editingPrice ? (
          <form onSubmit={savePrice} className="admin-price-form">
            <label htmlFor={`precio-${id}`} className="form-label">Nuevo precio en CLP</label>
            <input ref={priceField} id={`precio-${id}`} type="number" className="form-control mb-2" value={draftPrice}
              min="0" max="2147483647" step="1" required disabled={busy} onChange={(event) => setDraftPrice(event.target.value)} />
            <div className="admin-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar precio"}</button>
              <button className="btn btn-outline-secondary" type="button" disabled={busy} onClick={() => { setError(""); closePrice(); }}>Cancelar</button>
            </div>
          </form>
        ) : (
          <button ref={priceButton} type="button" className="btn btn-outline-secondary align-self-start" disabled={confirmation || busy} onClick={() => {
            setError("");
            setSuccess("");
            setDraftPrice(String(currentPrice));
          }}>Cambiar precio</button>
        )}
        {error && <p role="alert" className="text-danger">{error}</p>}
        {success && <p role="status" className="admin-success">{success}</p>}
        <div className="admin-actions admin-product-footer">
          <Link className="btn btn-outline-primary" to={`/admin/AdminEditarInfoProducto/${id}`}>Editar producto</Link>
          {confirmation ? (
            <>
              <button className="btn btn-danger" type="button" onClick={remove} disabled={busy}>Confirmar eliminación</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => setConfirmation(false)} disabled={busy}>Cancelar</button>
            </>
          ) : <button className="btn btn-outline-danger" type="button" disabled={editingPrice || busy} onClick={() => { setSuccess(""); setConfirmation(true); }}>Eliminar</button>}
        </div>
      </div>
    </article>
  );
};
