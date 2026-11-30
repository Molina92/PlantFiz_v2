import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AdminLoadState } from "../components/AdminLoadState";
import { AdminPaging } from "../components/AdminPaging";
import { ENDPOINT } from "../config/constants";
import { useAdminPage } from "../hooks/useAdminPage";
import { useAdminRecord } from "../hooks/useAdminRecord";

const roleName = (role) => role === "admin" ? "Administrador" : role === "user" ? "Cliente" : role || "Sin rol";

export const AdminUsers = () => {
  const [params, setParams] = useSearchParams();
  const filter = params.get("q") || "";
  const [search, setSearch] = useState(filter);
  const [page, setPage] = useState(1);
  const { result, reload } = useAdminPage(ENDPOINT.adminUsers, "usuarios", page, "q", filter);
  return (
    <section aria-labelledby="admin-users-title">
      <p className="admin-kicker">Solo lectura</p>
      <h2 id="admin-users-title">Usuarios</h2>
      <form className="admin-search mb-3" onSubmit={(event) => {
        event.preventDefault();
        setPage(1);
        setParams(search.trim() ? { q: search.trim() } : {});
      }}>
        <div>
          <label className="form-label" htmlFor="user-search">Buscar por nombre o correo</label>
          <input className="form-control" id="user-search" type="search" value={search} maxLength={100}
            onChange={(event) => setSearch(event.target.value)} />
        </div>
        <button className="btn btn-primary" type="submit">Buscar</button>
        {filter && <button className="btn btn-outline-secondary" type="button" onClick={() => { setSearch(""); setPage(1); setParams({}); }}>Limpiar</button>}
      </form>
      {!result || result.error ? <AdminLoadState error={result?.error} retry={reload} /> : (
        <>
          {!result.rows.length && <p>No se encontraron usuarios.</p>}
          <ul className="admin-card-list">
            {result.rows.map((user) => (
              <li className="admin-card admin-record" key={user.id}>
                <div><h3>{user.nombre} {user.apellido}</h3><p className="mb-0">{user.correo}</p></div>
                <div className="admin-actions">
                  <span className="admin-badge">{roleName(user.rol)}</span>
                  <Link className="btn btn-outline-primary" to={{ pathname: `/admin/users/${user.id}`, search: params.toString() }}>Ver ficha</Link>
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

export const AdminUserDetail = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { result, reload } = useAdminRecord(ENDPOINT.adminUser(id), "usuario");
  const user = result?.record;
  return (
    <section aria-labelledby="admin-user-title">
      <Link className="admin-back" to={{ pathname: "/admin/users", search: params.toString() }}>← Volver a usuarios</Link>
      <h2 id="admin-user-title">Ficha de usuario</h2>
      {!user ? <AdminLoadState error={result?.error} retry={reload} /> : (
        <div className="admin-card">
          <h3>{user.nombre} {user.apellido}</h3>
          <dl className="admin-facts">
            <div><dt>Correo</dt><dd>{user.correo}</dd></div>
            <div><dt>Rol</dt><dd>{roleName(user.rol)}</dd></div>
            <div><dt>RUT</dt><dd>{user.rut || "No registrado"}</dd></div>
            <div><dt>Teléfono</dt><dd>{user.telefono || "No registrado"}</dd></div>
          </dl>
        </div>
      )}
    </section>
  );
};
