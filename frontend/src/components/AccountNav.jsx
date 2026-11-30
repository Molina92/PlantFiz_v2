import { NavLink } from "react-router-dom";

export const AccountNav = () => {
  return (
    <nav className="store-account-nav" aria-label="Secciones de mi cuenta">
      <NavLink to="/perfil" end>Resumen</NavLink>
      <NavLink to="/perfil/data">Mis datos</NavLink>
      <NavLink to="/perfil/addresses">Mis direcciones</NavLink>
      <NavLink to="/perfil/orders">Mis compras</NavLink>
    </nav>
  );
};
