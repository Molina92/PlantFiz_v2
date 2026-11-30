import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export const AdminNav = () => {
  const { handleLogout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const productForm = /^\/admin\/Admin(?:AgregarProducto|EditarInfoProducto)(?:\/|$)/.test(pathname);
  const close = () => setOpen(false);
  return (
    <div className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <Link to="/admin" className="admin-brand" onClick={close}>
          <img src="/images/logo_plantfiz.png" alt="" width="36" height="36" /> PlantFiz
        </Link>
        <button type="button" className="btn btn-outline-light admin-menu-toggle"
          aria-expanded={open} aria-controls="admin-navigation" onClick={() => setOpen(!open)}>Menú</button>
      </div>
      <nav id="admin-navigation" className="admin-navigation" data-expanded={open} aria-label="Administración">
        <div className="admin-nav-sections">
          <NavLink end to="/admin" onClick={close}>Resumen</NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => isActive || productForm ? "active" : undefined} onClick={close}>Productos</NavLink>
          <NavLink to="/admin/orders" onClick={close}>Pedidos</NavLink>
          <NavLink to="/admin/users" onClick={close}>Usuarios</NavLink>
        </div>
        <div className="admin-sidebar-footer">
          <Link to="/catalogo" onClick={close}>Ver tienda <span aria-hidden="true">↗</span></Link>
          <button type="button" onClick={() => { handleLogout(); navigate("/", { replace: true }); }}>Cerrar sesión</button>
        </div>
      </nav>
    </div>
  );
};
