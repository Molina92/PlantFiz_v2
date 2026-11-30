import { useState } from "react";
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
    <article className="admin-card admin-product-row">
      <PlantImage src={imagen_url} alt="" />
      <div>
        <h3>{nombre_planta}</h3>
        <p className="mb-2">{formatPrice(precio)} · Stock: {cantidad ?? "sin registrar"}</p>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="admin-actions">
          <Link className="btn btn-outline-primary" to={`/admin/AdminEditarInfoProducto/${id}`}>Editar producto</Link>
          {confirmation ? (
            <>
              <button className="btn btn-danger" type="button" onClick={remove} disabled={busy}>Confirmar eliminación</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => setConfirmation(false)} disabled={busy}>Cancelar</button>
            </>
          ) : <button className="btn btn-outline-danger" type="button" onClick={() => setConfirmation(true)}>Eliminar</button>}
        </div>
      </div>
    </article>
  );
};
